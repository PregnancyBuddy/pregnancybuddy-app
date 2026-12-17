"""Which region a pregnant woman lives in (task 18).

Some rules (e.g. the birth premium, Kind en Gezin vs ONE) differ in Brussels, so the app
needs to know if she lives there. We do not store "brussels" in the database: it follows
from the postal code or the municipality, with is_brussels().

The same list of the 19 municipalities is in the frontend (frontend/src/utils/gemeenten.ts).
"""
import re
import unicodedata

# The 19 municipalities of the Brussels-Capital Region, in Dutch and French.
BRUSSELS_MUNICIPALITIES = (
    "anderlecht",
    "oudergem", "auderghem",
    "sint-agatha-berchem", "berchem-sainte-agathe",
    "brussel", "bruxelles", "brussels", "stad brussel", "ville de bruxelles",
    "etterbeek",
    "evere",
    "vorst", "forest",
    "ganshoren",
    "elsene", "ixelles",
    "jette",
    "koekelberg",
    "sint-jans-molenbeek", "molenbeek-saint-jean", "molenbeek",
    "sint-gillis", "saint-gilles",
    "sint-joost-ten-node", "saint-josse-ten-noode",
    "schaarbeek", "schaerbeek",
    "ukkel", "uccle",
    "watermaal-bosvoorde", "watermael-boitsfort",
    "sint-lambrechts-woluwe", "woluwe-saint-lambert",
    "sint-pieters-woluwe", "woluwe-saint-pierre",
)


def normalize(name: str) -> str:
    """"Sint Gillis " and "saint-gilles" style input: lower case, no accents, spaces as dashes."""
    without_accents = "".join(
        char for char in unicodedata.normalize("NFD", name) if not unicodedata.combining(char)
    )
    return re.sub(r"[\s-]+", "-", without_accents.strip().lower())


_BRUSSELS = {normalize(name) for name in BRUSSELS_MUNICIPALITIES}


def is_brussels_municipality(municipality: str | None) -> bool:
    """True if the name is one of the 19 Brussels municipalities (nl or fr, any case or accents)."""
    return bool(municipality) and normalize(municipality) in _BRUSSELS


def is_brussels(postal_code: str | None, municipality: str | None) -> bool:
    """Does she live in the Brussels-Capital Region?

    A valid postal code decides (1000-1299 = Brussels). Without one (the app fills it in
    later), the municipality decides.
    """
    if postal_code and re.fullmatch(r"[0-9]{4}", postal_code):
        return 1000 <= int(postal_code) <= 1299
    return is_brussels_municipality(municipality)
