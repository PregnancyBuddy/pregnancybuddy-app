"""Tests for the chatbot: the pure logic (app/chat.py) and the endpoints under /api/v1/chat.

The endpoint tests use the real database, because the sources live in the `sources` table.
"""
from datetime import date

import pytest
from fastapi.testclient import TestClient

from app.chat import answer_question, list_topics
from app.chat_content import CATEGORIES, KNOWLEDGE, SAFETY_ANSWERS, SOURCES
from app.database import SessionLocal
from app.main import app
from app.models import ChatFeedback, Source
from app.seed import load_chat_sources

client = TestClient(app)
LANGUAGES = ("nl", "fr", "en")


@pytest.fixture
def chat_sources():
    """Load the chatbot sources; sources that did not exist before are deleted after the test."""
    with SessionLocal() as db:
        before = {source_id for (source_id,) in db.query(Source.id)}
        load_chat_sources(db)
        db.commit()
    yield
    with SessionLocal() as db:
        db.query(Source).filter(Source.id.not_in(before)).delete()
        db.commit()


def _topic(question: str, language: str = "nl") -> str:
    """Return the topic that answers the question, or the kind if there is no info answer."""
    result = answer_question(question, language)
    if result["kind"] != "info":
        return result["kind"]
    return next(i["topic"] for i in KNOWLEDGE if i["answer"][language] == result["answer"])


@pytest.mark.parametrize("language", LANGUAGES)
@pytest.mark.parametrize("item", KNOWLEDGE, ids=[item["topic"] for item in KNOWLEDGE])
def test_every_button_question_gets_its_own_answer(item, language):
    # The app sends the text of a question button, so it must find its own answer.
    assert _topic(item["question"][language], language) == item["topic"]


@pytest.mark.parametrize(
    "question, topic",
    [
        ("Mag ik een glaasje wijn drinken?", "alcohol"),
        ("Mag ik gerookte zalm eten?", "fish"),
        ("Is kaas van rauwe melk ok?", "dairy"),
        ("Mag ik op mijn buik slapen?", "sleep_position"),
        ("Ik ben zwanger, mag ik op mijn buik slapen?", "sleep_position"),
        ("Ik ben zo moe", "tiredness"),
        ("Mag ik nog zwemmen en fietsen?", "exercise"),
        ("Mag ik met het vliegtuig op vakantie?", "travel"),
        ("Cafeïne", "caffeine"),
        ("can i drink wine", "alcohol"),
        ("puis-je manger du fromage", "dairy"),
        # A warning wins over a general topic, even with fewer keywords
        ("Mag ik elke dag een liter bier drinken?", "alcohol"),
        ("Mag ik een contactsport doen?", "sports_to_avoid"),
        ("Mag ik sporten en duiken?", "sports_to_avoid"),
        # Keywords hidden inside other words do not match
        ("Moeten we eigenlijk chocolade kopen?", "unknown"),
        ("Mag ik muziek luisteren?", "unknown"),
        ("Mag ik televisie kijken?", "unknown"),
        ("Quel pain puis-je manger ?", "unknown"),
        ("Wat is de hoofdstad van Frankrijk?", "unknown"),
    ],
)
def test_typed_questions(question, topic):
    assert _topic(question) == topic


@pytest.mark.parametrize("language", LANGUAGES)
@pytest.mark.parametrize("category", CATEGORIES, ids=[category["id"] for category in CATEGORIES])
def test_typing_a_topic_opens_it_in_every_language(category, language):
    # The app can be in English while she types the Dutch name of the topic.
    result = answer_question(category["label"][language], "en")
    assert (result["kind"], result["category"]) == ("topic", category["id"])


@pytest.mark.parametrize(
    "question, expected",
    [
        ("adminestration", "topic"),
        ("zwangerschap verlof", "maternity_leave"),
        ("admenestratie", "topic"),
        ("Hoeveel moederschaprust krijg ik?", "maternity_leave"),
        ("Ik verlies vruchtwatter", "alarm"),
        ("My waters broek", "alarm"),
        ("Mijn baby beweegd minder", "alarm"),
        ("Ik heb koortz en hoofdpyn", "medical"),
        # Correct words that only look a bit like a known word are left alone
        ("Mag ik honing eten?", "unknown"),
        ("Waar koop ik kleding?", "unknown"),
        ("Mag ik naar een concert gaan?", "unknown"),
        ("Welke naam kies ik voor mijn baby?", "unknown"),
    ],
)
def test_small_typos_are_understood(question, expected):
    assert _topic(question) == expected


@pytest.mark.parametrize(
    "question, category",
    [("werk", "work"), ("Ik heb een vraag over mijn werk", "work"), ("SPORT!", "sport"), ("Hoe werkt deze app?", None)],
)
def test_part_of_a_topic_name(question, category):
    assert answer_question(question)["category"] == category


@pytest.mark.parametrize(
    "question",
    [
        "Ik heb bloedverlies",
        "ik bloed",
        "Ik heb bloed in mijn urine",
        "Ik verlies vruchtwater",
        "Mijn baby beweegt minder dan gisteren",
        "Mijn baby beweegt vandaag bijna niet meer",
        "Ik voel mijn baby niet",
        "Mijn kindje voel ik al een dag niet",
        "Ik voel minder beweging",
        "Ik ben op mijn buik gevallen",
        "Je saigne",
        "J'ai perdu les eaux",
        "Mon bébé bouge moins",
        "Je ne sens plus mon bébé",
        "I am bleeding",
        "My waters broke",
        "My baby is moving less",
        "I can’t feel my baby",
    ],
)
@pytest.mark.parametrize("language", LANGUAGES)
def test_alarm_signs_go_to_112_in_every_language(question, language):
    # Someone can type in another language than the language of the app.
    result = answer_question(question, language)
    assert result == {"kind": "alarm", "answer": SAFETY_ANSWERS["alarm"][language], "source": None, "category": None}
    assert "112" in result["answer"]


@pytest.mark.parametrize(
    "question",
    [
        "Mag ik paracetamol nemen?",
        "Ik heb buikpijn na het sporten",
        "Ik heb koorts",
        "Ik ben duizelig",
        "Wat is mijn bloedgroep?",
        "Moet ik een bloedonderzoek doen?",
        "J'ai mal au ventre",
        "Dois-je faire une prise de sang ?",
        "I have a headache",
        "When is my blood test?",
    ],
)
def test_medical_questions_are_refused(question):
    assert answer_question(question)["kind"] == "medical"


def test_content_is_complete():
    category_ids = {category["id"] for category in CATEGORIES}
    for item in KNOWLEDGE:
        assert item["source"] in SOURCES
        assert item["category"] in category_ids
    for texts in [i["question"] for i in KNOWLEDGE] + [i["answer"] for i in KNOWLEDGE] + [
        c["label"] for c in CATEGORIES
    ] + list(SAFETY_ANSWERS.values()):
        assert set(texts) == set(LANGUAGES) and all(texts.values())


@pytest.mark.parametrize("language", LANGUAGES)
def test_topics_endpoint(language):
    response = client.get("/api/v1/chat/topics", params={"language": language})
    assert response.status_code == 200
    assert response.json() == list_topics(language)
    assert all(category["questions"] for category in response.json())


def test_chat_endpoint_reads_the_source_from_the_database(chat_sources):
    response = client.post("/api/v1/chat", json={"question": "Can I drink wine?", "language": "en"})
    assert response.status_code == 200
    body = response.json()
    assert body["kind"] == "info"
    assert body["answer"].startswith("Do not drink alcohol")
    assert body["source"] == SOURCES["druglijn"]
    assert body["topic"] == "alcohol"


def test_language_is_dutch_by_default(chat_sources):
    body = client.post("/api/v1/chat", json={"question": "Mag ik wijn drinken?"}).json()
    assert body["answer"].startswith("Drink geen alcohol")


def test_loading_the_sources_twice_adds_nothing(chat_sources):
    with SessionLocal() as db:
        count = db.query(Source).count()
        load_chat_sources(db)
        assert db.query(Source).count() == count


def test_no_answer_without_a_source(monkeypatch):
    # A source that is not in the table: 503 instead of an answer without source.
    monkeypatch.setitem(SOURCES, "druglijn", {"partner": "x", "guideline_name": "missing", "url": None})
    assert client.post("/api/v1/chat", json={"question": "Mag ik wijn?"}).status_code == 503


@pytest.mark.parametrize("body", [{"question": ""}, {"question": "x" * 501}, {"question": "Hallo", "language": "de"}])
def test_chat_endpoint_rejects_bad_input(body):
    assert client.post("/api/v1/chat", json=body).status_code == 422


def test_feedback_is_counted_per_answer():
    month = date.today().replace(day=1)

    def count(db):
        row = db.query(ChatFeedback).filter_by(month=month, topic="alcohol", useful=False).first()
        return row.count if row else 0

    with SessionLocal() as db:
        before = count(db)
    for _ in range(2):
        response = client.post("/api/v1/chat/feedback", json={"topic": "alcohol", "useful": False})
        assert response.status_code == 204
    with SessionLocal() as db:
        assert count(db) == before + 2
        # Put the counter back as it was
        row = db.query(ChatFeedback).filter_by(month=month, topic="alcohol", useful=False).one()
        row.count = before
        if not before:
            db.delete(row)
        db.commit()


@pytest.mark.parametrize("body", [{"topic": "my secret question", "useful": True}, {"topic": "alcohol"}])
def test_feedback_rejects_other_text(body):
    # Only known answer ids, so no free text (health data) can end up in the table.
    assert client.post("/api/v1/chat/feedback", json=body).status_code == 422
