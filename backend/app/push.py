"""Send push notifications to phones with the Expo Push API.

The app (Expo) gives every phone a push token (saved with POST /devices). We send a short
message to Expo, and Expo delivers it to the phone (Apple or Google).

Privacy: the text is ALWAYS generic ("open the app"), never a task title or health data,
because it is shown on the lock screen where others can read it.

Docs: https://docs.expo.dev/push-notifications/sending-notifications/
"""
import os
from dataclasses import dataclass, field

import httpx

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
BATCH_SIZE = 100  # Expo accepts at most 100 messages per request

# Generic texts per kind of notification and language (nl, fr or en). Never health data.
TEXTS = {
    "task_reminder": {
        "nl": ("PregnancyBuddy", "Je hebt een taak die binnenkort afloopt. Open de app."),
        "fr": ("PregnancyBuddy", "Vous avez une tâche qui arrive bientôt à échéance. Ouvrez l'app."),
        "en": ("PregnancyBuddy", "You have a task that is due soon. Open the app."),
    },
    "booking_request": {
        "nl": ("PregnancyBuddy", "Je hebt een nieuwe aanvraag. Open de app."),
        "fr": ("PregnancyBuddy", "Vous avez une nouvelle demande. Ouvrez l'app."),
        "en": ("PregnancyBuddy", "You have a new request. Open the app."),
    },
}


def text_for(kind: str, language: str | None) -> tuple[str, str]:
    """(title, body) for this kind of notification in the user's language (Dutch if unknown)."""
    texts = TEXTS[kind]
    return texts.get(language or "nl", texts["nl"])


@dataclass
class PushResult:
    """What happened: how many messages Expo accepted, and which tokens no longer work."""

    sent: int = 0
    # Phones where the app was removed: their device rows can be deleted.
    invalid_tokens: list[str] = field(default_factory=list)


def send_push(tokens: list[str], title: str, body: str) -> PushResult:
    """Send the same message to all these tokens (in batches of 100) and return the result.

    An EXPO_ACCESS_TOKEN in the environment is used when set (optional, more secure).
    Raises httpx.HTTPError if Expo cannot be reached; the daily job then tries again tomorrow.
    """
    result = PushResult()
    if not tokens:
        return result

    headers = {"Accept": "application/json", "Content-Type": "application/json"}
    access_token = os.environ.get("EXPO_ACCESS_TOKEN")
    if access_token:
        headers["Authorization"] = f"Bearer {access_token}"

    for start in range(0, len(tokens), BATCH_SIZE):
        batch = tokens[start:start + BATCH_SIZE]
        messages = [{"to": token, "title": title, "body": body, "sound": "default"} for token in batch]
        response = httpx.post(EXPO_PUSH_URL, json=messages, headers=headers, timeout=10)
        response.raise_for_status()

        # Expo answers one ticket per message, in the same order: status "ok" or "error".
        for token, ticket in zip(batch, response.json().get("data", [])):
            if ticket.get("status") == "ok":
                result.sent += 1
            elif ticket.get("details", {}).get("error") == "DeviceNotRegistered":
                result.invalid_tokens.append(token)
    return result
