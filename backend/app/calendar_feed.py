"""Build the iCal (.ics) text for a calendar feed. Pure logic, no database.

iCal is a plain text format (RFC 5545) that Google, Outlook and Apple Calendar all read.
Every open task becomes one all-day event on its deadline.
"""
from datetime import date, datetime, timedelta, timezone

# Data we need per task: (task id, title, deadline). Kept simple so this is easy to test.
TaskLine = tuple[str, str, date]

PRODUCT_ID = "-//PregnancyBuddy//Tasks//NL"


def _escape(text: str) -> str:
    """Escape the characters that have a special meaning in iCal text."""
    return (
        text.replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\n", "\\n")
    )


def _fold(line: str) -> str:
    """iCal lines may be at most 75 bytes: longer lines continue on a new line starting with a space."""
    parts = []
    current = ""
    for char in line:
        if len((current + char).encode("utf-8")) > 75:
            parts.append(current)
            current = " " + char
        else:
            current += char
    parts.append(current)
    return "\r\n".join(parts)


def build_ics(tasks: list[TaskLine], now: datetime | None = None) -> str:
    """Return the full .ics text: one all-day event per task, on its deadline.

    iCal wants CRLF line endings (\\r\\n). DTEND of an all-day event is the next day.
    UID is fixed per task, so the calendar app updates an event instead of duplicating it.
    """
    now = now or datetime.now(timezone.utc)
    stamp = now.strftime("%Y%m%dT%H%M%SZ")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        f"PRODID:{PRODUCT_ID}",
        "CALSCALE:GREGORIAN",
        "X-WR-CALNAME:PregnancyBuddy",
    ]
    for task_id, title, deadline in tasks:
        lines += [
            "BEGIN:VEVENT",
            f"UID:{task_id}@pregnancybuddy",
            f"DTSTAMP:{stamp}",
            f"DTSTART;VALUE=DATE:{deadline.strftime('%Y%m%d')}",
            f"DTEND;VALUE=DATE:{(deadline + timedelta(days=1)).strftime('%Y%m%d')}",
            f"SUMMARY:{_escape(title)}",
            "END:VEVENT",
        ]
    lines.append("END:VCALENDAR")
    return "\r\n".join(_fold(line) for line in lines) + "\r\n"
