"""Simple chatbot logic (Marwan): answers everyday pregnancy questions from checked sources.

First version, without AI: the question is matched on keywords against a fixed list of
answers (KNOWLEDGE). Every answer was written from one trusted source and always shows it.
The bot never judges symptoms:
  - alarm signs        -> call 112 / go to the emergency room or maternity ward
  - medical questions  -> ask your midwife, GP or gynaecologist
Pure logic, no database, so it is easy to test.

shortcut: keyword matching misses synonyms and typos; replace with RAG (pgvector) once the
chatbot tables and the AI model are chosen (build step 6).
"""

# --- Trusted sources (same fields as the `sources` table) -----------------------

GEZOND_LEVEN_FOOD = {
    "partner": "Vlaams Instituut Gezond Leven",
    "guideline_name": "Voedingsadvies bij kinderwens en zwangerschap",
    "url": "https://www.gezondleven.be/themas/voeding/voedingsadvies-op-maat/levensfase/voedingsadvies-bij-kinderwens-en-zwangerschap",
}
GEZOND_LEVEN_CAFFEINE = {
    "partner": "Vlaams Instituut Gezond Leven",
    "guideline_name": "Cafeïne",
    "url": "https://www.gezondleven.be/themas/voeding/focus-op-voeding-niet-voedingsstoffen/voedingsstoffen/cafe%C3%AFne",
}
DRUGLIJN_ALCOHOL = {
    "partner": "De DrugLijn (VAD)",
    "guideline_name": "Kennistest Alcohol & zwangerschap",
    "url": "https://www.druglijn.be/test-jezelf/alcohol/kennistest-alcohol-zwangerschap/",
}
KIND_EN_GEZIN_HEALTHY = {
    "partner": "Kind en Gezin (Opgroeien)",
    "guideline_name": "Gezond zwanger zijn",
    "url": "https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/zwangerschap/gezond-zwanger-zijn",
}
KIND_EN_GEZIN_DISCOMFORT = {
    "partner": "Kind en Gezin (Opgroeien)",
    "guideline_name": "Ongemakken en kwaaltjes",
    "url": "https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/zwangerschap/ongemakken-en-kwaaltjes",
}
GEZONDHEID_EN_WETENSCHAP = {
    "partner": "Gezondheid en Wetenschap",
    "guideline_name": "Begeleiding van een zwangerschap",
    "url": "https://www.gezondheidenwetenschap.be/richtlijnen/zwangerschapsbegeleiding",
}
SPE_HEAT = {
    "partner": "Studiecentrum voor Perinatale Epidemiologie (SPE)",
    "guideline_name": "Perinatale gezondheid in Vlaanderen 2024 (hitte-advies)",
    "url": None,
}

# --- Fixed answers ------------------------------------------------------------------
# Keywords are lowercase parts of words ("pijn" also matches "buikpijn"), so avoid very short
# keywords that hide inside other words ("ei" is in "eigenlijk").
KNOWLEDGE = [
    {
        "topic": "alcohol",
        "keywords": ["alcohol", "wijn", "bier", "cocktail", "glaasje", "drank", "cava", "champagne"],
        "answer": "Drink geen alcohol tijdens je zwangerschap. Er is geen bewezen veilige "
        "hoeveelheid: alcohol gaat via de placenta naar je baby.",
        "source": DRUGLIJN_ALCOHOL,
    },
    {
        "topic": "caffeine",
        "keywords": ["koffie", "cafeïne", "cafeine", "thee", "energiedrank", "espresso"],
        "answer": "Beperk cafeïne. Zwangere vrouwen nemen bij voorkeur niet meer dan 100 mg "
        "cafeïne per dag. Een gemiddelde tas koffie bevat ongeveer 80 mg. Ook thee, cola en "
        "energiedranken bevatten cafeïne.",
        "source": GEZOND_LEVEN_CAFFEINE,
    },
    {
        "topic": "fish",
        "keywords": ["vis", "zalm", "sushi", "tonijn", "mossel", "oester", "garnaal", "scampi"],
        "answer": "Eet 1 tot 2 keer per week vis. Eet geen rauwe vis (zoals sushi) en geen "
        "voorverpakte, gerookte vis, omdat daar bacteriën zoals listeria in kunnen zitten.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "raw_food",
        "keywords": ["rauw", "kaas", "eieren", "rauw ei", "eitje", "filet americain", "carpaccio", "lever", "paté",
                     "pate", "salami", "groenten", "listeria", "toxoplasm"],
        "answer": "Vermijd rauw vlees, rauwe vis, gerookte vis, rauw ei en kaas van rauwe melk, "
        "want daarin kunnen bacteriën zitten. Kaas van gepasteuriseerde melk mag wel. Was rauwe "
        "groenten goed. Eet ook geen lever of leverproducten: die bevatten te veel vitamine A.",
        "source": GEZOND_LEVEN_FOOD,
    },
    {
        "topic": "folic_acid",
        "keywords": ["foliumzuur", "vitamine", "supplement"],
        "answer": "Neem elke dag 0,4 mg foliumzuur, vanaf je kinderwens tot het einde van de "
        "eerste 3 maanden van je zwangerschap. Neem andere vitamines of supplementen nooit op "
        "eigen houtje: vraag het eerst aan je vroedvrouw of arts.",
        "source": GEZOND_LEVEN_FOOD,
    },
    {
        "topic": "water",
        "keywords": ["water", "drinken", "dorst", "vocht"],
        "answer": "Drink ongeveer 1,5 liter water per dag. Drink 's avonds niet te veel, zodat "
        "je minder vaak moet plassen tijdens de nacht.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "heat",
        "keywords": ["hitte", "warm", "hittegolf", "zomer", "zonnen", "in de zon"],
        "answer": "Drink op warme dagen 2 tot 3 liter water. Blijf binnen of in de schaduw "
        "tijdens de warmste uren van de dag en vermijd inspanning in de hitte.",
        "source": SPE_HEAT,
    },
    {
        "topic": "sport",
        "keywords": ["sport", "bewegen", "beweging", "wandelen", "fietsen", "zwemmen", "fitness",
                     "lopen", "joggen", "yoga", "duiken", "oefening"],
        "answer": "Elke dag een half uurtje wandelen, fietsen of zwemmen is ideaal. Doe af en toe "
        "zachte spier- en stretchoefeningen. Vermijd contactsporten, sporten met harde impact, "
        "duiken, bewegen in de hitte en op grote hoogte. Twijfel je? Vraag raad aan je arts of "
        "vroedvrouw.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "sleep",
        "keywords": ["slapen", "slaap", "ben moe", "zo moe", "moeheid", "vermoeid", "dutje", "rust", "nacht"],
        "answer": "Vermoeidheid is normaal, vooral in de eerste 3 maanden. Rust voldoende en "
        "probeer een middagdutje te doen. Vermijd cafeïne (koffie, thee, cola) en drink 's avonds "
        "geen grote hoeveelheden water.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "sauna",
        "keywords": ["sauna", "stoombad", "jacuzzi", "bubbelbad"],
        "answer": "Een saunabezoek wordt afgeraden tijdens de zwangerschap.",
        "source": GEZONDHEID_EN_WETENSCHAP,
    },
    {
        "topic": "travel",
        "keywords": ["reizen", "reis", "vliegen", "vliegtuig", "auto", "gordel", "vakantie"],
        "answer": "Draag in de auto een driepuntsgordel: het ene deel boven en het andere deel "
        "onder je buik, nooit over je buik. Draag bij lange vliegreizen steunkousen om het "
        "risico op trombose te verkleinen.",
        "source": GEZONDHEID_EN_WETENSCHAP,
    },
]

# --- Safety: the bot never judges symptoms ---------------------------------------------
ALARM_KEYWORDS = [
    "bloedverlies", "bloed", "vruchtwater", "weeën", "weeen", "beweegt minder",
    "beweegt niet", "voel mijn baby niet", "voel de baby niet", "hevige pijn", "wazig",
    "flauw", "bewusteloos", "stuip", "ademnood", "niet ademen", "gevallen", "ongeval",
]
MEDICAL_KEYWORDS = [
    "medicijn", "medicatie", "geneesmiddel", "pillen", "de pil", "paracetamol", "ibuprofen", "antibiotica",
    "koorts", "pijn", "kramp", "braken", "overgeven", "ziek", "infectie", "zwelling",
    "hoofdpijn", "jeuk", "afscheiding", "diagnose", "is dit normaal",
]

ALARM_ANSWER = (
    "Dit kan een alarmsignaal zijn. Bel meteen 112 of ga naar de spoeddienst of de "
    "materniteit. Ik kan niet beoordelen hoe ernstig dit is."
)
MEDICAL_ANSWER = (
    "Dit is een medische vraag en daar kan ik geen advies over geven. Vraag het aan je "
    "vroedvrouw, huisarts of gynaecoloog. Bij twijfel of als het ernstig lijkt: bel 112."
)
UNKNOWN_ANSWER = (
    "Daar heb ik nog geen betrouwbare informatie over. Ik beantwoord vragen over voeding, "
    "alcohol, koffie, drinken, sport, slaap en reizen. Voor andere vragen kan je terecht bij "
    "je vroedvrouw, huisarts of gynaecoloog."
)


def _contains_any(text: str, keywords: list[str]) -> bool:
    """True if one of the keywords appears in the text."""
    return any(keyword in text for keyword in keywords)


def answer_question(question: str) -> dict:
    """Return {"kind", "answer", "source"} for a question.

    kind is "alarm", "medical", "info" or "unknown". Safety comes first: alarm and medical
    words win over everyday topics ("pijn na het sporten" is medical, not sport).
    """
    text = question.lower()
    if _contains_any(text, ALARM_KEYWORDS):
        return {"kind": "alarm", "answer": ALARM_ANSWER, "source": None}
    if _contains_any(text, MEDICAL_KEYWORDS):
        return {"kind": "medical", "answer": MEDICAL_ANSWER, "source": None}

    # The topic with the most matching keywords wins; no match -> unknown.
    best = max(KNOWLEDGE, key=lambda item: sum(keyword in text for keyword in item["keywords"]))
    if not _contains_any(text, best["keywords"]):
        return {"kind": "unknown", "answer": UNKNOWN_ANSWER, "source": None}
    return {"kind": "info", "answer": best["answer"], "source": best["source"]}
