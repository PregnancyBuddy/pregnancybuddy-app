"""Tests for the chatbot: the pure logic (app/chat.py) and POST /api/v1/chat.

No database is needed: the chatbot does not store anything.
"""
import pytest
from fastapi.testclient import TestClient

from app.chat import KNOWLEDGE, answer_question
from app.main import app

client = TestClient(app)


@pytest.mark.parametrize(
    "question, topic",
    [
        ("Mag ik een glaasje wijn drinken?", "alcohol"),
        ("Hoeveel koffie mag ik per dag?", "caffeine"),
        ("Mag ik sushi eten?", "fish"),
        ("Is kaas van rauwe melk ok?", "raw_food"),
        ("Hoeveel water moet ik drinken?", "water"),
        ("Mag ik nog zwemmen en fietsen?", "sport"),
        ("Ik ben zo moe, hoe kan ik beter slapen?", "sleep"),
        ("Mag ik op vakantie met het vliegtuig?", "travel"),
    ],
)
def test_everyday_questions_get_a_sourced_answer(question, topic):
    result = answer_question(question)
    expected = next(item for item in KNOWLEDGE if item["topic"] == topic)
    assert result["kind"] == "info"
    assert result["answer"] == expected["answer"]
    assert result["source"]["partner"]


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


def test_every_answer_has_a_source():
    for item in KNOWLEDGE:
        assert item["source"]["partner"] and item["source"]["guideline_name"]


def test_chat_endpoint():
    response = client.post("/api/v1/chat", json={"question": "Mag ik alcohol drinken?"})
    assert response.status_code == 200
    body = response.json()
    assert body["kind"] == "info"
    assert body["source"]["url"].startswith("https://www.druglijn.be")


def test_chat_endpoint_rejects_empty_question():
    assert client.post("/api/v1/chat", json={"question": ""}).status_code == 422
