"""Checks on the example content in app/seed_data.py (no database needed)."""
from app.seed_data import TASK_RULES, WEEK_INFO

TASK_TYPES = {"exam", "vaccine", "admin", "preparation"}


def test_task_rules_are_valid():
    titles = [rule["title"] for rule in TASK_RULES]
    assert len(titles) == len(set(titles))  # the seed script uses the title to skip existing rules
    for rule in TASK_RULES:
        assert rule["type"] in TASK_TYPES
        assert 0 <= rule["week_from"] <= rule["week_to"] <= 42
        assert isinstance(rule["important"], bool)


def test_week_info_is_unique_per_week_and_language():
    keys = [(info["week"], info["language"]) for info in WEEK_INFO]
    assert len(keys) == len(set(keys))  # same rule as the database (uq_week_info_week_language)
    for info in WEEK_INFO:
        assert info["language"] in {"nl", "fr"}
        assert 0 <= info["week"] <= 42
