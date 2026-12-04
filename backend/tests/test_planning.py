from datetime import date, timedelta

import pytest

from app.planning import (
    days_left,
    days_pregnant,
    due_date_from_last_period,
    last_period_from_due_date,
    pregnancy_week,
    progress,
    task_deadline,
    task_start,
    trimester,
)

DUE_DATE = date(2027, 6, 1)
LAST_PERIOD = date(2026, 8, 25)  # DUE_DATE - 280 days


def test_due_date_and_last_period_are_280_days_apart():
    assert last_period_from_due_date(DUE_DATE) == LAST_PERIOD
    assert due_date_from_last_period(LAST_PERIOD) == DUE_DATE


def test_week_0_on_first_day_of_last_period():
    assert pregnancy_week(DUE_DATE, LAST_PERIOD) == 0


def test_week_changes_after_7_days():
    assert pregnancy_week(DUE_DATE, LAST_PERIOD + timedelta(days=6)) == 0
    assert pregnancy_week(DUE_DATE, LAST_PERIOD + timedelta(days=7)) == 1


def test_week_40_on_due_date():
    assert pregnancy_week(DUE_DATE, DUE_DATE) == 40


def test_date_before_pregnancy_raises_error():
    with pytest.raises(ValueError):
        pregnancy_week(DUE_DATE, LAST_PERIOD - timedelta(days=1))


@pytest.mark.parametrize(
    "week, expected",
    [(0, 1), (13, 1), (14, 2), (27, 2), (28, 3), (40, 3)],
)
def test_trimester(week, expected):
    assert trimester(week) == expected


def test_task_window_for_ultrasound_weeks_11_to_13():
    start = task_start(DUE_DATE, 11)
    deadline = task_deadline(DUE_DATE, 13)
    assert pregnancy_week(DUE_DATE, start) == 11
    assert pregnancy_week(DUE_DATE, deadline) == 13
    assert pregnancy_week(DUE_DATE, deadline + timedelta(days=1)) == 14


def test_days_pregnant_and_days_left_on_first_day():
    assert days_pregnant(DUE_DATE, LAST_PERIOD) == 0
    assert days_left(DUE_DATE, LAST_PERIOD) == 280


def test_days_left_is_0_after_due_date():
    assert days_left(DUE_DATE, DUE_DATE) == 0
    assert days_left(DUE_DATE, DUE_DATE + timedelta(days=5)) == 0


@pytest.mark.parametrize(
    "days, expected",
    [(0, 0), (101, 36), (140, 50), (280, 100), (290, 100)],
)
def test_progress(days, expected):
    assert progress(DUE_DATE, LAST_PERIOD + timedelta(days=days)) == expected
