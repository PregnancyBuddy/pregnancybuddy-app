"""Task endpoints: list the tasks of a pregnancy and change a task (tick, hide, postpone, other date).

The tasks themselves are created by generate_user_tasks() (app/tasks.py).
Login needed: only the owner sees and changes her tasks (404 for someone else's).
"""
import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Pregnancy, User, UserTask
from app.schemas.tasks import UserTaskRead, UserTaskUpdate
from app.security import get_current_user

router = APIRouter(tags=["tasks"])


def _to_read(task: UserTask, today: date) -> UserTaskRead:
    """Combine the personal task with its rule (title, type, weeks) for the app."""
    rule = task.task_rule
    return UserTaskRead(
        id=task.id,
        title=rule.title,
        type=rule.type,
        week_from=rule.week_from,
        week_to=rule.week_to,
        deadline=task.deadline,
        important=rule.important,
        done=task.done,
        done_at=task.done_at,
        overdue=not task.done and task.deadline < today,
        hidden=task.hidden,
        snoozed_until=task.snoozed_until,
    )


@router.get("/pregnancies/{pregnancy_id}/tasks", response_model=list[UserTaskRead])
def list_tasks(
    pregnancy_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[UserTaskRead]:
    """Return all tasks of this pregnancy, the first deadline first.

    401 without login. 404 if the pregnancy does not exist or is not hers.
    An empty list means no tasks yet. Hidden tasks are in the list too (hidden=true):
    the app filters them, so she can put them back.
    """
    pregnancy = db.get(Pregnancy, pregnancy_id)
    if pregnancy is None or pregnancy.user_id != user.id:
        raise HTTPException(status_code=404, detail="Pregnancy not found")

    tasks = (
        db.query(UserTask)
        .options(joinedload(UserTask.task_rule))  # load the rules in the same query
        .filter(UserTask.pregnancy_id == pregnancy_id)
        .order_by(UserTask.deadline)
        .all()
    )
    today = date.today()
    return [_to_read(task, today) for task in tasks]


@router.patch("/tasks/{task_id}", response_model=UserTaskRead)
def update_task(
    task_id: uuid.UUID,
    body: UserTaskUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserTaskRead:
    """Change a task: done, hidden ("not for me"), snoozed_until ("later") or deadline ("other date").

    Only the fields that are sent change.

    401 without login. 404 if the task does not exist or is not hers. 422 for an empty body.
    """
    task = db.get(UserTask, task_id)
    if task is None or task.user_id != user.id:
        raise HTTPException(status_code=404, detail="Task not found")

    changes = body.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(task, field, value)
    if "done" in changes:
        # Remember when it was done; clear it again when the user unticks the task.
        task.done_at = datetime.now(timezone.utc) if task.done else None
    db.commit()
    db.refresh(task)
    return _to_read(task, date.today())
