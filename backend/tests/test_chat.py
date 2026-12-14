"""Tests for the chatbot: the pure logic (app/chat.py) and POST /api/v1/chat.

No database is needed: the chatbot does not store anything.
"""
import pytest
from fastapi.testclient import TestClient

from app.chat import CATEGORIES, KNOWLEDGE, answer_question
from app.main import app

client = TestClient(app)


@pytest.mark.parametrize("item", KNOWLEDGE, ids=[item["topic"] for item in KNOWLEDGE])
def test_every_button_question_gets_its_own_answer(item):
    # The app sends the text of a question button, so it must find its own answer.
    result = answer_question(item["question"])
    assert result["kind"] == "info"
    assert result["answer"] == item["answer"]
    assert result["source"] == item["source"]


@pytest.mark.parametrize(
    "question, topic",
    [
        ("Mag ik een glaasje wijn drinken?", "alcohol"),
        ("Mag ik gerookte zalm eten?", "fish"),
        ("Is kaas van rauwe melk ok?", "dairy"),
        ("Mag ik op mijn buik slapen?", "sleep_position"),
        ("Ik ben zo moe", "tiredness"),
        ("Mag ik nog zwemmen en fietsen?", "exercise"),
        ("Mag ik met het vliegtuig op vakantie?", "travel"),
    ],
)
def test_typed_questions_get_a_sourced_answer(question, topic):
    expected = next(item for item in KNOWLEDGE if item["topic"] == topic)
    assert answer_question(question)["answer"] == expected["answer"]


@pytest.mark.parametrize(
    "question",
    ["Ik heb bloedverlies", "Mijn baby beweegt minder dan gisteren", "Ik verlies vruchtwater"],
)
def test_alarm_signs_go_to_112(question):
    result = answer_question(question)
    assert result["kind"] == "alarm"
    assert "112" in result["answer"]
    assert result["source"] is None


@pytest.mark.parametrize(
    "question", ["Mag ik paracetamol nemen?", "Ik heb buikpijn na het sporten", "Ik heb koorts"]
)
def test_medical_questions_are_refused(question):
    result = answer_question(question)
    assert result["kind"] == "medical"
    assert "vroedvrouw" in result["answer"]


def test_unknown_question():
    assert answer_question("Wat is de hoofdstad van Frankrijk?")["kind"] == "unknown"


def test_short_keywords_do_not_match_inside_other_words():
    # "ei" (eigenlijk), "moe" (moeten), "pil" (pilates), "cola" (chocolade) must not match.
    assert answer_question("Moeten we eigenlijk chocolade kopen?")["kind"] == "unknown"
    assert answer_question("Mag ik pilates doen?")["kind"] == "unknown"


def test_every_answer_has_a_source_and_a_known_category():
    category_ids = {category["id"] for category in CATEGORIES}
    for item in KNOWLEDGE:
        assert item["source"]["partner"] and item["source"]["guideline_name"]
        assert item["category"] in category_ids


def test_topics_endpoint():
    response = client.get("/api/v1/chat/topics")
    assert response.status_code == 200
    body = response.json()
    assert [category["id"] for category in body] == [category["id"] for category in CATEGORIES]
    assert all(category["questions"] for category in body)


def test_chat_endpoint():
    response = client.post("/api/v1/chat", json={"question": "Mag ik alcohol drinken?"})
    assert response.status_code == 200
    body = response.json()
    assert body["kind"] == "info"
    assert body["source"]["url"].startswith("https://www.druglijn.be")


def test_chat_endpoint_rejects_empty_question():
    assert client.post("/api/v1/chat", json={"question": ""}).status_code == 422
