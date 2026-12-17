"""Tests for app/push.py. Expo is never called: httpx.post is replaced by a fake."""
import httpx
import pytest

from app import push
from app.push import send_push, text_for


class FakeResponse:
    """Looks like an httpx response with the JSON that Expo sends back."""

    def __init__(self, tickets):
        self._tickets = tickets

    def raise_for_status(self):
        pass

    def json(self):
        return {"data": self._tickets}


@pytest.fixture
def calls(monkeypatch):
    """Replace httpx.post: remember every request and answer 'ok' for every message."""
    made = []

    def fake_post(url, json, headers, timeout):
        made.append(json)
        return FakeResponse([{"status": "ok"} for _ in json])

    monkeypatch.setattr(push.httpx, "post", fake_post)
    return made


def test_no_tokens_sends_nothing(calls):
    assert send_push([], "t", "b").sent == 0
    assert calls == []


def test_same_message_to_every_token(calls):
    result = send_push(["ExponentPushToken[a]", "ExponentPushToken[b]"], "Title", "Body")

    assert result.sent == 2
    assert [m["to"] for m in calls[0]] == ["ExponentPushToken[a]", "ExponentPushToken[b]"]
    assert all(m["title"] == "Title" and m["body"] == "Body" for m in calls[0])


def test_batches_of_100(calls):
    send_push([f"ExponentPushToken[{i}]" for i in range(250)], "t", "b")
    assert [len(batch) for batch in calls] == [100, 100, 50]


def test_removed_app_gives_invalid_token(monkeypatch):
    def fake_post(url, json, headers, timeout):
        return FakeResponse([
            {"status": "ok"},
            {"status": "error", "details": {"error": "DeviceNotRegistered"}},
        ])

    monkeypatch.setattr(push.httpx, "post", fake_post)
    result = send_push(["ExponentPushToken[ok]", "ExponentPushToken[gone]"], "t", "b")

    assert result.sent == 1
    assert result.invalid_tokens == ["ExponentPushToken[gone]"]


def test_expo_unreachable_raises(monkeypatch):
    def fake_post(url, json, headers, timeout):
        raise httpx.ConnectError("no network")

    monkeypatch.setattr(push.httpx, "post", fake_post)
    with pytest.raises(httpx.HTTPError):
        send_push(["ExponentPushToken[a]"], "t", "b")


def test_texts_are_generic_and_translated():
    title, body = text_for("task_reminder", "fr")
    assert "Ouvrez" in body
    assert "Open the app" in text_for("booking_request", "en")[1]  # English since registration allows "en"
    assert text_for("task_reminder", None) == text_for("task_reminder", "nl")  # Dutch by default
    assert text_for("booking_request", "de") == text_for("booking_request", "nl")  # unknown -> Dutch
