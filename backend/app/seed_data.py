"""Example content for the app: task rules and week info. TEST DATA ONLY.

Loaded by the seed script (python -m app.seed), so the frontend has something to show.
The real content must be written by the team and approved by a midwife (approved_by)
before it goes online. Texts are in Dutch (and one week in French), field names in English.

Weeks are "completed weeks" like in the planning engine: week 14 = day 98-104.
"""

# One source for all example content, so the app can already show where info comes from.
SOURCE = {
    "partner": "PregnancyBuddy team",
    "guideline_name": "Voorbeelddata (nog niet goedgekeurd door een vroedvrouw)",
    "url": None,
}

# type: exam, vaccine, admin or preparation
# important: still created when the user registers after week_to (shown as overdue)
TASK_RULES = [
    {"title": "Eerste afspraak bij vroedvrouw of gynaecoloog", "type": "exam", "week_from": 6, "week_to": 10, "important": True},
    {"title": "Bloedafname eerste trimester", "type": "exam", "week_from": 8, "week_to": 12, "important": True},
    {"title": "Eerste echo", "type": "exam", "week_from": 11, "week_to": 13, "important": True},
    {"title": "Beslissen over NIPT-test", "type": "exam", "week_from": 11, "week_to": 14, "important": False},
    {"title": "Werkgever informeren over je zwangerschap", "type": "admin", "week_from": 12, "week_to": 20, "important": False},
    {"title": "Tweede echo (morfologische echo)", "type": "exam", "week_from": 18, "week_to": 22, "important": True},
    {"title": "Kraamzorg regelen", "type": "preparation", "week_from": 20, "week_to": 30, "important": False},
    {"title": "Suikertest (glucosetest)", "type": "exam", "week_from": 24, "week_to": 28, "important": True},
    {"title": "Vaccin tegen kinkhoest", "type": "vaccine", "week_from": 24, "week_to": 32, "important": True},
    {"title": "Startbedrag Groeipakket aanvragen", "type": "admin", "week_from": 24, "week_to": 34, "important": False},
    {"title": "Derde echo", "type": "exam", "week_from": 30, "week_to": 34, "important": True},
    {"title": "Ziekenhuistas klaarmaken", "type": "preparation", "week_from": 32, "week_to": 36, "important": False},
    {"title": "Streptokokkentest (GBS)", "type": "exam", "week_from": 35, "week_to": 37, "important": True},
]

# Approximate size of the baby; one row per week and language (week + language is unique).
WEEK_INFO = [
    {"week": 12, "language": "nl", "fruit": "limoen", "length_cm": 5.4, "weight_g": 14,
     "baby_text": "Alle organen zijn aangelegd en de baby kan al bewegen, al voel je dat nog niet.",
     "body_text": "Bij veel vrouwen wordt de misselijkheid nu minder."},
    {"week": 13, "language": "nl", "fruit": "perzik", "length_cm": 7.4, "weight_g": 23,
     "baby_text": "De vingertjes krijgen vingerafdrukken.",
     "body_text": "Het eerste trimester is bijna voorbij."},
    {"week": 14, "language": "nl", "fruit": "citroen", "length_cm": 8.7, "weight_g": 43,
     "baby_text": "De baby kan al fronsen en met de oogjes knipperen achter de gesloten oogleden.",
     "body_text": "Je hebt vaak weer meer energie in het tweede trimester."},
    {"week": 15, "language": "nl", "fruit": "appel", "length_cm": 10.1, "weight_g": 70,
     "baby_text": "De baby oefent met ademhalen door vruchtwater in en uit te ademen.",
     "body_text": "Je buik begint voor anderen zichtbaar te worden."},
    {"week": 15, "language": "fr", "fruit": "pomme", "length_cm": 10.1, "weight_g": 70,
     "baby_text": "Le bébé s'entraîne à respirer en inspirant et expirant du liquide amniotique.",
     "body_text": "Ton ventre commence à se voir."},
    {"week": 16, "language": "nl", "fruit": "avocado", "length_cm": 11.6, "weight_g": 100,
     "baby_text": "De spieren worden sterker en de baby beweegt veel.",
     "body_text": "Sommige vrouwen voelen nu de eerste kleine bewegingen."},
    {"week": 17, "language": "nl", "fruit": "ui", "length_cm": 13.0, "weight_g": 140,
     "baby_text": "Er wordt vet aangemaakt onder de huid.",
     "body_text": "Je baarmoeder groeit en kan wat trekkende pijn geven."},
    {"week": 18, "language": "nl", "fruit": "paprika", "length_cm": 14.2, "weight_g": 190,
     "baby_text": "De oortjes zitten op hun plaats en de baby kan geluiden horen.",
     "body_text": "Binnenkort volgt de tweede echo."},
    {"week": 19, "language": "nl", "fruit": "mango", "length_cm": 15.3, "weight_g": 240,
     "baby_text": "Er groeit een beschermend laagje op de huid.",
     "body_text": "Rugpijn komt vaker voor nu je buik groeit."},
    {"week": 20, "language": "nl", "fruit": "banaan", "length_cm": 16.4, "weight_g": 300,
     "baby_text": "Halverwege! De baby slikt en heeft een slaap-waakritme.",
     "body_text": "Je voelt de bewegingen van de baby steeds duidelijker."},
]

# Example vzw and buddy, so the buddy endpoints have test data (recognition is simulated).
ORGANISATION = {"name": "Voorbeeld-vzw (testdata)", "contact_email": "info@vzw.pregnancybuddy.test"}
BUDDY = {"first_name": "Testbuddy", "postal_code": "9400", "help_types": ["groceries", "accompaniment"]}
