"""Tests for app/tasks.py.

The first tests check the pure rules (tasks_to_create) without a database.
The last test uses the real database, so run everything inside Docker:
    docker compose exec api pytest
"""
import uuid
from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models import Pregnancy, TaskRule, User, UserTask
from app.security import create_access_token
from app.tasks import generate_user_tasks, tasks_to_create

client = TestClient(app)


def log_in(user: User) -> None:
    """Send the login token of this user with every request of this test (reset after the test)."""
    client.headers["Authorization"] = f"Bearer {create_access_token(user)}"

# Due date 1 June 2027 -> pregnancy started 25 August 2026.
DUE_DATE = date(2027, 6, 1)


def rule(week_from, week_to, important=False, after_birth=False):
    """A TaskRule object in memory only (not saved), for the pure tests."""
    return TaskRule(
        id=uuid.uuid4(),
        title=f"Test rule weeks {week_from}-{week_to}",
        type="exam",
        week_from=week_from,
        week_to=week_to,
        important=important,
        after_birth=after_birth,
    )


def test_future_rule_becomes_task_with_deadline():
    r = rule(18, 22)
    # Today = week 14, so weeks 18-22 are still to come.
    result = tasks_to_create([r], DUE_DATE, today=date(2026, 12, 4), existing_rule_ids=set())
    # Deadline = last day of week 22 = start + 23 weeks - 1 day.
    assert result == [(r, date(2026, 8, 25) + timedelta(weeks=23, days=-1))]


def test_passed_rule_is_skipped_when_not_important():
    r = rule(11, 13)
    result = tasks_to_create([r], DUE_DATE, today=date(2026, 12, 4), existing_rule_ids=set())
    assert result == []


def test_passed_rule_is_kept_when_important():
    r = rule(11, 13, important=True)
    result = tasks_to_create([r], DUE_DATE, today=date(2026, 12, 4), existing_rule_ids=set())
    assert len(result) == 1  # shown as overdue in the app


def test_after_birth_rule_is_skipped():
    r = rule(0, 2, after_birth=True)
    result = tasks_to_create([r], DUE_DATE, today=date(2026, 12, 4), existing_rule_ids=set())
    assert result == []


def test_existing_task_is_not_created_twice():
    r = rule(18, 22)
    result = tasks_to_create([r], DUE_DATE, today=date(2026, 12, 4), existing_rule_ids={r.id})
    assert result == []


def test_generate_user_tasks_saves_tasks_once():
    """Real database: tasks are saved, and a second call creates nothing new."""
    with SessionLocal() as db:
        user = User(
            id=uuid.uuid4(),
            email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
            password_hash="not-a-real-hash",
            role="pregnant",
            language="nl",
            status="active",
        )
        # Due date in 179 days = today is week 14.
        pregnancy = Pregnancy(
            id=uuid.uuid4(),
            user_id=user.id,
            due_date=date.today() + timedelta(days=179),
            status="active",
            born=False,
        )
        future_rule = rule(30, 32)
        db.add_all([user, future_rule])
        db.flush()  # user first (foreign key)
        db.add(pregnancy)
        db.flush()
        try:
            first = generate_user_tasks(db, pregnancy)
            second = generate_user_tasks(db, pregnancy)

            mine = [t for t in first if t.task_rule_id == future_rule.id]
            assert len(mine) == 1
            assert mine[0].pregnancy_id == pregnancy.id
            assert second == []  # nothing new the second time
        finally:
            # Never commit: rollback removes the user, pregnancy, rule and tasks again.
            db.rollback()


# --- Endpoints: GET /pregnancies/{id}/tasks and PATCH /tasks/{id} ---------------

@pytest.fixture
def pregnancy_with_tasks():
    """Saved user + pregnancy (week 14) + 2 rules + their tasks, logged in; all deleted after the test."""
    with SessionLocal() as db:
        user = User(
            id=uuid.uuid4(),
            email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
            password_hash="not-a-real-hash",
            role="pregnant",
            language="nl",
            status="active",
        )
        pregnancy = Pregnancy(
            id=uuid.uuid4(),
            user_id=user.id,
            due_date=date.today() + timedelta(days=179),  # today = week 14
            status="active",
            born=False,
        )
        late_rule = rule(11, 13, important=True)  # passed, but important -> overdue task
        next_rule = rule(18, 22)
        db.add_all([user, late_rule, next_rule])
        db.flush()
        db.add(pregnancy)
        db.flush()
        # Only our two rules: other rules in the database (seed data) are not used here.
        for r in (late_rule, next_rule):
            db.add(UserTask(
                user_id=user.id,
                pregnancy_id=pregnancy.id,
                task_rule_id=r.id,
                deadline=tasks_to_create([r], pregnancy.due_date, date.today(), set())[0][1],
            ))
        db.commit()
        ids = (user.id, pregnancy.id, late_rule.id, next_rule.id)
        log_in(user)

    yield ids[1]

    client.headers.pop("Authorization", None)
    user_id, pregnancy_id, *rule_ids = ids
    with SessionLocal() as db:
        db.delete(db.get(Pregnancy, pregnancy_id))  # the database deletes its tasks (CASCADE)
        db.flush()
        for rule_id in rule_ids:
            db.delete(db.get(TaskRule, rule_id))
        db.delete(db.get(User, user_id))
        db.commit()


def test_list_tasks_sorted_by_deadline(pregnancy_with_tasks):
    response = client.get(f"/pregnancies/{pregnancy_with_tasks}/tasks")

    assert response.status_code == 200
    tasks = response.json()
    assert [t["week_to"] for t in tasks] == [13, 22]  # first deadline first
    assert tasks[0]["overdue"] is True  # weeks 11-13 have passed
    assert tasks[1]["overdue"] is False


def test_list_tasks_unknown_pregnancy_gives_404(make_account):
    response = client.get(f"/pregnancies/{uuid.uuid4()}/tasks", headers=make_account().headers)
    assert response.status_code == 404


def test_tick_and_untick_task(pregnancy_with_tasks):
    task_id = client.get(f"/pregnancies/{pregnancy_with_tasks}/tasks").json()[0]["id"]

    ticked = client.patch(f"/tasks/{task_id}", json={"done": True})
    assert ticked.status_code == 200
    assert ticked.json()["done"] is True
    assert ticked.json()["done_at"] is not None
    assert ticked.json()["overdue"] is False  # done tasks are never overdue

    unticked = client.patch(f"/tasks/{task_id}", json={"done": False})
    assert unticked.json()["done"] is False
    assert unticked.json()["done_at"] is None


def test_update_unknown_task_gives_404(make_account):
    response = client.patch(f"/tasks/{uuid.uuid4()}", json={"done": True}, headers=make_account().headers)
    assert response.status_code == 404


# --- PATCH /tasks/{id}: hide, postpone, other date (screen V04) --------------------


def first_task(pregnancy_id) -> dict:
    return client.get(f"/pregnancies/{pregnancy_id}/tasks").json()[0]


def test_hide_task_and_put_it_back(pregnancy_with_tasks):
    task = first_task(pregnancy_with_tasks)
    assert task["hidden"] is False

    response = client.patch(f"/tasks/{task['id']}", json={"hidden": True})
    assert response.status_code == 200
    assert response.json()["hidden"] is True
    assert response.json()["done"] is False  # the other fields do not change
    assert first_task(pregnancy_with_tasks)["hidden"] is True  # still in the list

    assert client.patch(f"/tasks/{task['id']}", json={"hidden": False}).json()["hidden"] is False


def test_postpone_task_and_stop_postponing(pregnancy_with_tasks):
    task = first_task(pregnancy_with_tasks)
    day = (date.today() + timedelta(days=3)).isoformat()

    postponed = client.patch(f"/tasks/{task['id']}", json={"snoozed_until": day}).json()
    assert postponed["snoozed_until"] == day
    assert postponed["deadline"] == task["deadline"]  # "later" does not move the deadline

    again = client.patch(f"/tasks/{task['id']}", json={"snoozed_until": None})
    assert again.status_code == 200
    assert again.json()["snoozed_until"] is None


def test_other_date_changes_the_deadline(pregnancy_with_tasks):
    task = first_task(pregnancy_with_tasks)
    assert task["overdue"] is True
    day = (date.today() + timedelta(days=10)).isoformat()

    changed = client.patch(f"/tasks/{task['id']}", json={"deadline": day}).json()
    assert changed["deadline"] == day
    assert changed["overdue"] is False


def test_done_at_stays_when_another_field_changes(pregnancy_with_tasks):
    task = first_task(pregnancy_with_tasks)
    done_at = client.patch(f"/tasks/{task['id']}", json={"done": True}).json()["done_at"]

    changed = client.patch(f"/tasks/{task['id']}", json={"hidden": True}).json()
    assert changed["done"] is True
    assert changed["done_at"] == done_at


@pytest.mark.parametrize("body", [{}, {"done": None}, {"hidden": None}, {"deadline": None}])
def test_empty_change_gives_422(pregnancy_with_tasks, body):
    task = first_task(pregnancy_with_tasks)
    assert client.patch(f"/tasks/{task['id']}", json=body).status_code == 422
    assert first_task(pregnancy_with_tasks) == task  # nothing changed


# --- POST /pregnancies creates the tasks at once ---------------------------------


def test_create_pregnancy_also_creates_tasks():
    """A new pregnancy (week 14) gets a task for a rule that is still to come."""
    with SessionLocal() as db:
        user = User(
            id=uuid.uuid4(),
            email=f"test-{uuid.uuid4()}@pregnancybuddy.test",
            password_hash="not-a-real-hash",
            role="pregnant",
            language="nl",
            status="active",
        )
        future_rule = rule(30, 32)
        db.add_all([user, future_rule])
        db.commit()
        user_id, rule_id = user.id, future_rule.id

    pregnancy_id = None
    try:
        with SessionLocal() as db:
            token = create_access_token(db.get(User, user_id))
        response = client.post(
            "/pregnancies",
            json={"due_date": (date.today() + timedelta(days=179)).isoformat()},
            headers={"Authorization": f"Bearer {token}"},
        )
        assert response.status_code == 201
        pregnancy_id = response.json()["id"]

        tasks = client.get(
            f"/pregnancies/{pregnancy_id}/tasks", headers={"Authorization": f"Bearer {token}"}
        ).json()
        assert any(t["week_to"] == 32 and t["week_from"] == 30 for t in tasks)
    finally:
        with SessionLocal() as db:
            if pregnancy_id:
                db.delete(db.get(Pregnancy, uuid.UUID(pregnancy_id)))  # tasks go too (CASCADE)
                db.flush()
            db.delete(db.get(TaskRule, rule_id))
            db.delete(db.get(User, user_id))
            db.commit()
