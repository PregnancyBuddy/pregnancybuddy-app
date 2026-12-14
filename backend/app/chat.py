"""Simple chatbot logic (Marwan): answers everyday pregnancy questions from checked sources.

First version, without AI. The user can:
  - tap a category and then one of its questions (CATEGORIES + the "question" of each answer), or
  - type a question: it is matched on keywords against the fixed answers (KNOWLEDGE).
Every answer was written from one trusted source and always shows it.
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
GEZOND_LEVEN_EXERCISE = {
    "partner": "Vlaams Instituut Gezond Leven",
    "guideline_name": "Hoeveel beweeg je best als je zwanger of pas bevallen bent?",
    "url": "https://www.gezondleven.be/themas/beweging-sedentair-gedrag/beweegadvies-voor-zwangere-en-pas-bevallen-vrouwen/hoeveel-beweeg-je-best-als-je-zwanger-of-pas-bevallen-bent",
}
GEZOND_LEVEN_SMOKING = {
    "partner": "Vlaams Instituut Gezond Leven",
    "guideline_name": "Rookvrije start: veelgestelde vragen",
    "url": "https://www.gezondleven.be/projecten/rookvrije-start/veelgestelde-vragen",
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

# --- Categories, shown as buttons in the app (in this order) -----------------------------
CATEGORIES = [
    {"id": "food", "label": "Voeding"},
    {"id": "drinks", "label": "Drinken"},
    {"id": "sport", "label": "Sport en bewegen"},
    {"id": "sleep", "label": "Slaap"},
    {"id": "discomfort", "label": "Kwaaltjes"},
    {"id": "lifestyle", "label": "Leefstijl en reizen"},
]

# --- Fixed answers ------------------------------------------------------------------
# "question" is shown as a button; tapping it sends that text, so it must match its own answer
# (checked by a test). Keywords are lowercase parts of words ("pijn" also matches "buikpijn"),
# so avoid short keywords that hide inside other words ("zon" is in "zonder").
# When two answers match equally well, the one higher in this list wins.
KNOWLEDGE = [
    # Food
    {
        "topic": "fish",
        "category": "food",
        "question": "Mag ik vis en sushi eten?",
        "keywords": ["vis", "zalm", "sushi", "tonijn", "garnaal", "scampi", "mossel", "oester"],
        "answer": "Eet 1 tot 2 keer per week vis. Eet geen rauwe vis (zoals sushi) en geen "
        "voorverpakte, gerookte vis, omdat daar bacteriën zoals listeria in kunnen zitten.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "dairy",
        "category": "food",
        "question": "Welke kaas en melk mag ik?",
        "keywords": ["kaas", "melk", "zuivel", "yoghurt", "au lait cru", "brie", "camembert"],
        "answer": "Melk, kaas en yoghurt van gepasteuriseerde, gesteriliseerde of UHT-melk mogen. "
        "Eet geen producten van rauwe melk en geen zachte kazen van rauwe melk ('au lait cru'), "
        "omdat daar listeria in kan zitten. Ongeveer 4 glazen melk (600 ml) per dag is goed.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "eggs",
        "category": "food",
        "question": "Mag ik eieren eten?",
        "keywords": ["eieren", "eitje", "rauw ei", "mayonaise", "tiramisu", "mousse"],
        "answer": "Hardgekookte en goed gegaarde eieren mogen. Eet geen rauwe eieren of "
        "bereidingen met rauw ei (zoals zelfgemaakte mayonaise of mousse), door het risico op "
        "salmonella. Eet maximum 6 eieren per week, bereidingen inbegrepen.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "raw_meat",
        "category": "food",
        "question": "Mag ik rauw vlees eten?",
        "keywords": ["vlees", "rauw", "filet americain", "carpaccio", "tartaar", "toxoplasm",
                     "listeria"],
        "answer": "Eet geen rauw vlees (zoals filet américain of carpaccio), geen rauwe of "
        "gerookte vis en geen rauw ei, want daarin kunnen bacteriën zitten. Was rauwe groenten "
        "goed.",
        "source": GEZOND_LEVEN_FOOD,
    },
    {
        "topic": "liver",
        "category": "food",
        "question": "Mag ik lever of paté eten?",
        "keywords": ["lever", "paté", "pate", "leverworst"],
        "answer": "Eet geen lever of producten op basis van lever (zoals paté). Ze bevatten veel "
        "vitamine A, en te veel daarvan verhoogt de kans op aangeboren afwijkingen.",
        "source": GEZOND_LEVEN_FOOD,
    },
    {
        "topic": "fruit_vegetables",
        "category": "food",
        "question": "Hoeveel groenten en fruit eet ik best?",
        "keywords": ["groente", "fruit", "salade", "appel", "banaan"],
        "answer": "Eet elke dag 2 tot 3 stuks fruit en ongeveer 300 g groenten. Was fruit en "
        "groenten goed, of kook de groenten.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "folic_acid",
        "category": "food",
        "question": "Moet ik foliumzuur nemen?",
        "keywords": ["foliumzuur", "vitamine", "supplement"],
        "answer": "Neem elke dag 0,4 mg foliumzuur, tot het einde van de eerste 3 maanden van je "
        "zwangerschap. Neem andere vitamines of supplementen nooit op eigen houtje: vraag het "
        "eerst aan je arts of vroedvrouw.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "weight",
        "category": "food",
        "question": "Hoeveel kilo mag ik bijkomen?",
        "keywords": ["kilo", "gewicht", "bijkomen", "aankomen", "bmi", "zwaarder"],
        "answer": "Dat hangt af van je gewicht vóór de zwangerschap (je BMI). Bij een normaal "
        "gewicht (BMI 18,5 tot 25) is 11,5 tot 16 kg ideaal. Met een hoger BMI kom je best "
        "minder bij, met een lager BMI wat meer. Bij een tweeling is dat 17 tot 25 kg. Je "
        "vroedvrouw of arts volgt dit mee op.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    # Drinks
    {
        "topic": "alcohol",
        "category": "drinks",
        "question": "Mag ik een glaasje alcohol drinken?",
        "keywords": ["alcohol", "wijn", "bier", "cocktail", "glaasje", "cava", "champagne"],
        "answer": "Drink geen alcohol tijdens je zwangerschap. Er is geen bewezen veilige "
        "hoeveelheid: alcohol gaat via de placenta naar je baby.",
        "source": DRUGLIJN_ALCOHOL,
    },
    {
        "topic": "caffeine",
        "category": "drinks",
        "question": "Hoeveel koffie mag ik per dag?",
        "keywords": ["koffie", "cafeïne", "cafeine", "thee", "energiedrank", "espresso"],
        "answer": "Beperk cafeïne. Zwangere vrouwen nemen bij voorkeur niet meer dan 100 mg "
        "cafeïne per dag. Een gemiddelde tas koffie bevat ongeveer 80 mg. Ook thee, cola en "
        "energiedranken bevatten cafeïne.",
        "source": GEZOND_LEVEN_CAFFEINE,
    },
    {
        "topic": "water",
        "category": "drinks",
        "question": "Hoeveel water moet ik drinken?",
        "keywords": ["water", "drinken", "dorst", "liter"],
        "answer": "Drink ongeveer 1,5 liter water per dag, gespreid over de dag. Drink 's avonds "
        "niet te veel, zodat je minder vaak moet plassen tijdens de nacht.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "heat",
        "category": "drinks",
        "question": "Wat doe ik bij warm weer?",
        "keywords": ["hitte", "warm", "hittegolf", "zomer"],
        "answer": "Drink op warme dagen 2 tot 3 liter water. Blijf binnen of in de schaduw "
        "tijdens de warmste uren van de dag en vermijd inspanning in de hitte.",
        "source": SPE_HEAT,
    },
    # Sport
    {
        "topic": "exercise",
        "category": "sport",
        "question": "Hoeveel moet ik bewegen?",
        "keywords": ["bewegen", "beweging", "sport", "wandelen", "fietsen", "zwemmen", "minuten",
                     "stilzitten"],
        "answer": "Beweeg minstens 150 minuten per week aan matige intensiteit, bijvoorbeeld 5 "
        "dagen per week 30 minuten stevig wandelen, zwemmen of elektrisch fietsen. Onderbreek "
        "lang zitten om de 20 tot 30 minuten. Drink water voor, tijdens en na het bewegen.",
        "source": GEZOND_LEVEN_EXERCISE,
    },
    {
        "topic": "sports_to_avoid",
        "category": "sport",
        "question": "Welke sporten vermijd ik beter?",
        "keywords": ["vermijd", "welke sport", "contactsport", "vechtsport", "ski", "duiken",
                     "gevaarlijk", "ruglig"],
        "answer": "Vermijd contactsporten, vechtsporten en sporten waarbij je makkelijk valt, "
        "zoals skiën. Vermijd ook duiken en sporten boven 2.500 m hoogte. Doe geen oefeningen "
        "op je rug en beweeg niet in de hitte. Doe je aan wedstrijdsport? Doe dat alleen onder "
        "begeleiding van je arts of vroedvrouw.",
        "source": GEZOND_LEVEN_EXERCISE,
    },
    {
        "topic": "pelvic_floor",
        "category": "sport",
        "question": "Hoe doe ik bekkenbodemoefeningen?",
        "keywords": ["bekkenbodem", "oefening"],
        "answer": "Doe elke dag oefeningen voor je bekkenbodemspieren. Span de spieren op "
        "(alsof je je plas ophoudt), houd dat 6 tot 8 seconden vast en ontspan dan weer.",
        "source": GEZOND_LEVEN_EXERCISE,
    },
    # Sleep
    {
        "topic": "sleep_position",
        "category": "sleep",
        "question": "In welke houding slaap ik best?",
        "keywords": ["houding", "op mijn buik", "op mijn rug", "op mijn zij", "linkerzij",
                     "slapen"],
        "answer": "Slaap bij voorkeur op je linkerzijde. Een goede houding vinden wordt moeilijker "
        "naarmate je buik groeit. Lukt slapen 's nachts niet goed? Probeer dan overdag wat te "
        "rusten.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "tiredness",
        "category": "sleep",
        "question": "Ik ben vaak moe, wat kan ik doen?",
        "keywords": ["vermoeid", "ben moe", "zo moe", "vaak moe", "moeheid", "dutje", "slaap",
                     "wakker", "inslapen"],
        "answer": "Vermoeidheid is normaal, vooral in de eerste 3 maanden. Rust voldoende en "
        "probeer een middagdutje te doen. Beweeg overdag, vermijd cafeïne (koffie, thee, cola) "
        "en ga pas slapen als je moe bent. Houd je slaapkamer donker en stil.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "night_toilet",
        "category": "sleep",
        "question": "Ik moet 's nachts vaak plassen. Wat kan ik doen?",
        "keywords": ["plassen", "plas", "toilet", "wc"],
        "answer": "Vaker plassen is normaal tijdens de zwangerschap. Drink voldoende overdag, "
        "maar niet te veel voor je gaat slapen. Heb je pijn of een branderig gevoel bij het "
        "plassen? Ga dan naar je arts of vroedvrouw.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    # Discomfort
    {
        "topic": "nausea",
        "category": "discomfort",
        "question": "Wat helpt tegen misselijkheid?",
        "keywords": ["misselijk"],
        "answer": "Eet een beschuit, toast of yoghurt vóór je uit bed komt. Eet meerdere lichte "
        "maaltijden, ga even liggen na het eten en vermijd vet en sterk gekruid eten. Moet je "
        "meer dan 3 keer per dag braken? Vraag dan advies aan je arts of vroedvrouw.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "heartburn",
        "category": "discomfort",
        "question": "Wat helpt tegen maagzuur?",
        "keywords": ["maagzuur", "oprisping", "brandend"],
        "answer": "Eet meerdere kleine maaltijden, eet traag en kauw goed. Vermijd sterke koffie, "
        "bruisende of zure dranken en vet, zuur of pikant eten. Zit rechtop na het eten en "
        "slaap met je bovenlichaam wat hoger.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "constipation",
        "category": "discomfort",
        "question": "Wat helpt tegen verstopping?",
        "keywords": ["verstop", "constipatie", "stoelgang"],
        "answer": "Drink minstens 1,5 liter water, gespreid over de dag. Eet vezelrijk (groenten, "
        "fruit, volkoren), beweeg voldoende en neem je tijd op het toilet.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "leg_cramps",
        "category": "discomfort",
        "question": "Wat helpt tegen kuitkrampen?",
        "keywords": ["kuitkramp", "beenkramp", "kramp in mijn been", "krampen in mijn benen"],
        "answer": "Doe rekoefeningen en masseer je kuit van onder naar boven. Op blote voeten op "
        "een koude vloer stappen kan helpen. Slaap met je voeten iets hoger.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    {
        "topic": "heavy_legs",
        "category": "discomfort",
        "question": "Wat helpt tegen zware benen en spataders?",
        "keywords": ["spatader", "zware benen", "steunkous"],
        "answer": "Beweeg veel en sta of zit niet te lang. Leg je voeten hoger als je rust en "
        "masseer je benen van de enkel naar boven. Steunkousen kunnen helpen: trek ze aan "
        "terwijl je nog ligt.",
        "source": KIND_EN_GEZIN_DISCOMFORT,
    },
    # Lifestyle and travel
    {
        "topic": "smoking",
        "category": "lifestyle",
        "question": "Mag ik roken of een e-sigaret gebruiken?",
        "keywords": ["roken", "sigaret", "vape", "nicotine", "tabak"],
        "answer": "Rook niet: elke sigaret is schadelijk voor je baby, en ook meeroken is "
        "schadelijk. Stoppen is op elk moment van de zwangerschap zinvol. Een e-sigaret is geen "
        "goed stopmiddel. Hulp nodig? Bel Tabakstop gratis op 0800 111 00 (werkdagen van 15 tot "
        "19 uur).",
        "source": GEZOND_LEVEN_SMOKING,
    },
    {
        "topic": "sun",
        "category": "lifestyle",
        "question": "Mag ik in de zon of op de zonnebank?",
        "keywords": ["zonnebank", "zonnen", "in de zon", "zonlicht", "zonnecr", "bruin"],
        "answer": "Vermijd zonnen en de zonnebank. Blijf uit rechtstreeks zonlicht en gebruik "
        "zonnecrème met een hoge beschermingsfactor.",
        "source": KIND_EN_GEZIN_HEALTHY,
    },
    {
        "topic": "sauna",
        "category": "lifestyle",
        "question": "Mag ik naar de sauna?",
        "keywords": ["sauna", "stoombad", "jacuzzi", "bubbelbad"],
        "answer": "Een saunabezoek wordt afgeraden tijdens de zwangerschap.",
        "source": GEZONDHEID_EN_WETENSCHAP,
    },
    {
        "topic": "travel",
        "category": "lifestyle",
        "question": "Waar let ik op als ik op reis ga?",
        "keywords": ["reis", "vliegen", "vliegtuig", "auto", "gordel", "vakantie"],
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
    "medicijn", "medicatie", "geneesmiddel", "pillen", "de pil", "paracetamol", "ibuprofen",
    "antibiotica", "koorts", "pijn", "buikkramp", "braken", "overgeven", "ziek", "infectie",
    "zwelling", "hoofdpijn", "jeuk", "afscheiding", "diagnose", "is dit normaal",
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
    "Daar heb ik nog geen betrouwbare informatie over. Kies hieronder een onderwerp, of vraag "
    "het aan je vroedvrouw, huisarts of gynaecoloog."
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

    # The answer with the most matching keywords wins; no match -> unknown.
    best = max(KNOWLEDGE, key=lambda item: sum(keyword in text for keyword in item["keywords"]))
    if not _contains_any(text, best["keywords"]):
        return {"kind": "unknown", "answer": UNKNOWN_ANSWER, "source": None}
    return {"kind": "info", "answer": best["answer"], "source": best["source"]}


def list_topics() -> list[dict]:
    """Return the categories with their example questions, for the buttons in the app."""
    return [
        {**category, "questions": [item["question"] for item in KNOWLEDGE if item["category"] == category["id"]]}
        for category in CATEGORIES
    ]
