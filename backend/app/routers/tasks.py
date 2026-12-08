"""Task endpoints: list the tasks of a pregnancy and mark a task as done.

The tasks themselves are created by generate_user_tasks() (app/tasks.py).
"""
import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Pregnancy, UserTask
from app.schemas.tasks import UserTaskRead, UserTaskUpdate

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
    )


@router.get("/pregnancies/{pregnancy_id}/tasks", response_model=list[UserTaskRead])
def list_tasks(pregnancy_id: uuid.UUID, db: Session = Depends(get_db)) -> list[UserTaskRead]:
    """Return all tasks of this pregnancy, the first deadline first.

    404 if the pregnancy does not exist. An empty list means no tasks yet.
    """
    if db.get(Pregnancy, pregnancy_id) is None:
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
    task_id: uuid.UUID, body: UserTaskUpdate, db: Session = Depends(get_db)
) -> UserTaskRead:
    """Tick (done=true) or untick (done=false) a task. 404 if the task does not exist."""
    task = db.get(UserTask, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    task.done = body.done
    # Remember when it was done; clear it again when the user unticks the task.
    task.done_at = datetime.now(timezone.utc) if body.done else None
    db.commit()
    db.refresh(task)
    return _to_read(task, date.today())
