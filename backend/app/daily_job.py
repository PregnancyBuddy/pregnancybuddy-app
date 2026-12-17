"""Daily job: plan today's reminders, send the pushes and delete old data.

Run it once a day (locally by hand, on Azure later as a Container Apps Job):
    docker compose exec api python -m app.daily_job

Steps:
1. plan_reminders(): a notification for every open task that needs a reminder today;
2. send every notification that is not sent yet: ONE generic push per user and kind
   (three open tasks = one message, not three), then mark them as sent;
3. delete the devices whose app was removed (Expo says DeviceNotRegistered);
4. delete_expired_pregnancies(): delete pregnancies 12 months after the due date.
"""
from collections import defaultdict
from datetime import date, datetime, timezone

from sqlalchemy.orm import Session

from app.cleanup import delete_expired_pregnancies
from app.database import SessionLocal
from app.models import Device, Notification, User
from app.push import send_push, text_for
from app.reminders import plan_reminders


def run_daily_job(db: Session, today: date | None = None, send=send_push) -> dict:
    """Do the four steps and return a short summary (numbers only, no personal data).

    send is the function that sends pushes (the tests give a fake one).
    Only flushes: the caller commits.
    """
    today = today or date.today()
    summary = {"planned": len(plan_reminders(db, today)), "pushes": 0, "devices_removed": 0}

    # 2. Unsent notifications, grouped per user and kind.
    unsent = (
        db.query(Notification)
        .filter(Notification.sent_at.is_(None), Notification.send_on <= today)
        .all()
    )
    groups = defaultdict(list)
    for notification in unsent:
        groups[(notification.user_id, notification.kind)].append(notification)

    now = datetime.now(timezone.utc)
    invalid_tokens = set()
    for (user_id, kind), notifications in groups.items():
        tokens = [token for (token,) in db.query(Device.push_token).filter(Device.user_id == user_id)]
        if not tokens:
            continue  # no phone yet: keep them, they are sent once the app registers a phone
        user = db.get(User, user_id)
        title, body = text_for(kind, user.language if user else None)
        result = send(tokens, title, body)
        summary["pushes"] += result.sent
        invalid_tokens.update(result.invalid_tokens)
        for notification in notifications:
            notification.sent_at = now

    # 3. Phones where the app was removed.
    if invalid_tokens:
        summary["devices_removed"] = (
            db.query(Device)
            .filter(Device.push_token.in_(invalid_tokens))
            .delete(synchronize_session=False)
        )

    # 4. Old data.
    summary["pregnancies_deleted"] = delete_expired_pregnancies(db, today)
    db.flush()
    return summary


def main() -> None:
    """Command line entry: run the job in one transaction and print the summary."""
    with SessionLocal() as db:
        summary = run_daily_job(db)
        db.commit()
    print(f"Daily job done: {summary}")


if __name__ == "__main__":
    main()
