"""Tests for is_brussels() in app/regions.py (pure Python, no database)."""
import pytest

from app.regions import BRUSSELS_MUNICIPALITIES, is_brussels, is_brussels_municipality


@pytest.mark.parametrize("postal_code", ["1000", "1070", "1299"])
def test_brussels_postal_codes(postal_code):
    assert is_brussels(postal_code, None) is True


@pytest.mark.parametrize("postal_code", ["0999", "1300", "9400", "2000"])
def test_other_postal_codes(postal_code):
    assert is_brussels(postal_code, None) is False


def test_postal_code_wins_over_municipality():
    assert is_brussels("9400", "Anderlecht") is False
    assert is_brussels("1070", "Ninove") is True


@pytest.mark.parametrize(
    "municipality",
    ["Anderlecht", "Sint Gillis ", "saint-gilles", "IXELLES", "Molenbeek-Saint-Jean", "Watermaal Bosvoorde"],
)
def test_brussels_municipalities_without_postal_code(municipality):
    assert is_brussels(None, municipality) is True


def test_accents_are_ignored():
    assert is_brussels_municipality("Sint-Gillis") is True
    assert is_brussels_municipality("Saint-Gill\u00e8s") is True  # typed with an accent by mistake


@pytest.mark.parametrize("municipality", ["Ninove", "Gent", "Halle", "", None])
def test_other_or_empty_municipality(municipality):
    assert is_brussels(None, municipality) is False


def test_invalid_postal_code_falls_back_to_municipality():
    assert is_brussels("10", "Jette") is True
    assert is_brussels("abcd", "Gent") is False


def test_all_19_municipalities_are_in_the_list():
    dutch_names = [
        "anderlecht", "oudergem", "sint-agatha-berchem", "brussel", "etterbeek", "evere", "vorst",
        "ganshoren", "elsene", "jette", "koekelberg", "sint-jans-molenbeek", "sint-gillis",
        "sint-joost-ten-node", "schaarbeek", "ukkel", "watermaal-bosvoorde",
        "sint-lambrechts-woluwe", "sint-pieters-woluwe",
    ]
    assert len(dutch_names) == 19
    assert all(name in BRUSSELS_MUNICIPALITIES for name in dutch_names)
