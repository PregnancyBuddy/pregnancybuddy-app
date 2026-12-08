"""Tasks of a pregnancy: turn the general task_rules into personal user_tasks.

Two layers, so the rules can be tested without a database:
- tasks_to_create(): pure logic, decides which rules become a task and with which deadline.
- generate_user_tasks(): reads the rules from the database and saves the new tasks.

Hassan calls generate_user_tasks() in POST /pregnancies, so a new pregnancy gets its tasks at once.
"""
from datetime import date

from sqlalchemy.orm import Session

from app.models import Pregnancy, TaskRule, UserTask
from app.planning import due_date_from_last_period, task_deadline


def tasks_to_create(
    rules: list[TaskRule],
    due_date: date,
    today: date,
    existing_rule_ids: set,
) -> list[tuple[TaskRule, date]]:
    """Return (rule, deadline) for every rule that must become a task.

    A rule is skipped when:
    - it is for after the birth (those get a date from birth_date later, not from due_date);
    - this pregnancy already has a task for it (so calling this twice creates nothing new);
    - its deadline has already passed and it is not important.
    Important rules with a passed deadline are kept: the app shows them as overdue.
    """
    result = []
    for rule in rules:
        if rule.after_birth:
            continue
        if rule.id in existing_rule_ids:
            continue
        deadline = task_deadline(due_date, rule.week_to)
        if deadline < today and not rule.important:
            continue
        result.append((rule, deadline))
    return result


def generate_user_tasks(db: Session, pregnancy: Pregnancy, today: date | None = None) -> list[UserTask]:
    """Create the missing tasks for this pregnancy and return the new ones.

    Only adds them to the session (db.flush): the caller does db.commit(),
    so creating the pregnancy and its tasks is one transaction.
    Raises ValueError if the pregnancy has no due date and no last period date.
    """
    today = today or date.today()

    due_date = pregnancy.due_date
    if due_date is None and pregnancy.last_period_date is not None:
        due_date = due_date_from_last_period(pregnancy.last_period_date)
    if due_date is None:
        raise ValueError("Pregnancy has no due date or last period date")

    rules = db.query(TaskRule).all()
    existing_rule_ids = {
        rule_id
        for (rule_id,) in db.query(UserTask.task_rule_id).filter_by(pregnancy_id=pregnancy.id)
    }

    new_tasks = [
        UserTask(
            user_id=pregnancy.user_id,
            pregnancy_id=pregnancy.id,
            task_rule_id=rule.id,
            deadline=deadline,
        )
        for rule, deadline in tasks_to_create(rules, due_date, today, existing_rule_ids)
    ]
    db.add_all(new_tasks)
    db.flush()  # gives the tasks their ids; the caller commits
    return new_tasks
