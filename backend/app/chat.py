"""Simple chatbot logic (Marwan): answers everyday pregnancy questions from checked sources.

First version, without AI. The user can:
  - tap a category and then one of its questions, or
  - type a question: it is matched on keywords against the fixed answers.
All texts (nl, fr, en) are in app/chat_content.py.
The bot never judges symptoms:
  - alarm signs        -> call 112 / go to the emergency room or maternity ward
  - medical questions  -> ask your midwife, GP or gynaecologist
Pure logic, no database, so it is easy to test.

shortcut: keyword matching misses synonyms and bigger typos; replace with RAG (pgvector) once the
chatbot tables and the AI model are chosen (build step 6).
"""
import re
import unicodedata
from difflib import get_close_matches

from app.chat_content import CATEGORIES, KNOWLEDGE, SAFETY_ANSWERS

# --- Safety words: regular expressions, matched from the start of a word -----------------
# Checked in all languages at once, because someone can type Dutch while the app is in English.
# When in doubt they are too broad on purpose: a needless warning is better than a missed one.
ALARM_KEYWORDS = [
    # Blood loss, but not "bloedgroep" or "blood test" (those are medical questions, see below)
    r"\w*bloed(?!groep|onderzoek|druk|arm|test|afname|waarde|suiker|prik|vat|neus)",
    r"(?<!prise de )(?<!analyse de )(?<!test de )sang\b", r"saign",
    r"blood(?! (type|group|test|pressure|sugar|sample|work))", r"bleed", r"bled\b", r"spotting",
    # Waters and contractions
    r"vruchtwater", r"water\w* (is |zijn )?gebroken", r"weeen", r"(perdu|perte|perds|rupture).{0,12}\beaux\b",
    r"contraction", r"water\w* (has |have |just )*(broke|broken)\b", r"amniotic",
    # The baby moves less
    r"(baby|kindje)\b.{0,30}\b(beweegt|bewogen|schopt|trapt)\b.{0,30}\b(minder|niet\w*|geen|amper|nauwelijks)\b",
    r"(baby|kindje)\b.{0,40}\b(minder|niet\w*|geen|amper|nauwelijks)\b.{0,20}\b(beweeg|beweg|bewogen|schop)",
    r"(beweegt|beweeg)\b.{0,15}\b(baby|kindje)\b.{0,30}\b(minder|niet\w*|amper|nauwelijks)\b",
    r"voel\w*\b.{0,40}\b(baby|kindje)\b.{0,30}\b(minder|niet\w*|amper|nauwelijks)\b",
    r"voel\w*\b.{0,30}\b(minder|geen|niet\w*|amper|nauwelijks)\b.{0,20}\b(beweg|schop|leven)",
    r"(baby|kindje)\b.{0,15}\bvoel\w*\b.{0,30}\b(minder|niet\w*|amper|nauwelijks)\b",
    r"bebe\b.{0,30}\bboug\w*\b.{0,20}\b(moins|plus|pas|peu)\b",
    r"sen[st]\w*\b.{0,15}\b(moins|plus|pas)\b.{0,25}\b(bebe|bouger|mouvement)",
    r"baby\b.{0,30}\b(mov|kick)\w*\b.{0,25}\b(less|not|little)\b",
    r"baby\b.{0,20}\b(not|no|isnt|isn't|hasnt|hasn't|doesnt|doesn't|stopped|less|barely)\b.{0,20}\b(mov|kick)",
    r"(cant|can't|cannot|dont|don't|not|no longer)\b.{0,15}\bfeel\b.{0,20}\bbaby\b", r"less movement",
    # Severe or sudden signs
    r"hevige pijn", r"fortes? douleur", r"douleurs? (forte|intense|violente)", r"severe pain",
    r"wazig", r"vision (floue|trouble)", r"vois (flou|trouble)", r"blur", r"flauw", r"evanoui", r"faint", r"passed out",
    r"bewusteloos", r"inconscient", r"unconscious", r"stuip", r"convulsion", r"seizure",
    r"ademnood", r"niet (meer )?ademen", r"geen adem", r"(mal a|peux (pas|plus)) respirer", r"(cant|can't|cannot) breathe",
    r"ben\b.{0,30}\bgevallen\b", r"gevallen op", r"(val|viel)\b.{0,20}\bbuik\b", r"ongeval", r"(suis|je) tombee?\b", r"accident", r"(i|i've) (fell|fallen)\b",
]
MEDICAL_KEYWORDS = [
    r"\w*bloed", r"prise de sang", r"(analyse|test) de sang", r"sanguin", r"blood",
    r"medicijn", r"medicat", r"medicament", r"medicine", r"geneesmiddel", r"pil\b", r"pillen\b", r"pilule", r"pills?\b",
    r"paracetamol", r"dafalgan", r"doliprane", r"ibuprofen", r"antibioti",
    r"\w*koorts", r"fievre", r"fever", r"\w*pijn", r"douleur", r"j'ai mal\b", r"mal (au|a la|aux|de|dans)\b",
    # "pain" is bread in French: "quel pain", "du pain", ...
    r"(?<!du )(?<!le )(?<!un )(?<!de )(?<!quel )pain(s|ful|killers?)?\b", r"(head|back|stomach|belly|tummy|tooth)\s?ache", r"hurts?\b",
    r"buikkramp", r"crampes? (au|dans le) ventre", r"(stomach|belly|abdominal) cramp",
    r"braken\b", r"braak", r"overgeven", r"vomi", r"throw\w* up", r"ziek(te|tes)?\b", r"malad", r"sick\b", r"illness",
    r"\w*infecti", r"zwelling", r"gezwollen", r"gonfl", r"swell", r"swollen", r"jeuk", r"demang", r"itch",
    r"afscheiding", r"pertes\b", r"discharge", r"diagnos", r"duizel", r"vertige", r"dizz", r"is dit normaal", r"est-ce normal", r"is (this|it) normal",
]


def _normalize(text: str) -> str:
    """Lowercase, without accents and on one line, so "Cafeïne" and "cafeine" are the same."""
    decomposed = unicodedata.normalize("NFKD", text.lower().replace("’", "'"))
    return " ".join("".join(c for c in decomposed if not unicodedata.combining(c)).split())


def _count(text: str, keywords: list[str]) -> int:
    """Return how many of the keywords appear in the text, each from the start of a word."""
    return sum(re.search(rf"\b(?:{keyword})", text) is not None for keyword in keywords)


# Correct spelling of words that people may mistype; topics and button questions are added below.
COMMON_WORDS = (
    "bloeding bloedverlies vruchtwater gebroken weeen baby kindje beweegt minder gevallen bewusteloos flauwgevallen "
    "saigne saignement contractions bouge moins tombee evanouie "
    "bleeding blood waters broke contractions moving less fainted unconscious seizure "
    "medicijn medicatie paracetamol ibuprofen antibiotica koorts buikpijn hoofdpijn rugpijn duizelig infectie "
    "medicament fievre douleur vertiges medicine fever headache dizzy infection "
    "moederschapsrust zwangerschapsverlof bevallingsverlof werkgever "
    "kleding"  # correct as it is, otherwise it becomes "bloeding"
)
VOCABULARY = set(
    re.findall(
        r"[a-z]{5,}",
        _normalize(
            " ".join(
                [COMMON_WORDS]
                + [label for category in CATEGORIES for label in category["label"].values()]
                + [question for item in KNOWLEDGE for question in item["question"].values()]
            )
        ),
    )
)


def _fix_typos(text: str) -> str:
    """Replace each longer word by a known word that is almost the same ("adminestration")."""
    return re.sub(
        r"[a-z]{5,}", lambda m: next(iter(get_close_matches(m[0], VOCABULARY, n=1, cutoff=0.8)), m[0]), text
    )


def _find_category(text: str, whole_text: bool) -> str | None:
    """Return the id of the category named in the text, in any language, or None.

    A label like "Werk en administratie" counts as a whole, but also as "werk" or "administratie".
    whole_text: the text must be only that name, not a sentence that contains it.
    """
    for category in CATEGORIES:
        for label in map(_normalize, category["label"].values()):
            names = "|".join([label, *re.split(r" (?:en|et|and) ", label)])
            if (re.fullmatch if whole_text else re.search)(rf"\b(?:{names})\b", text.strip(" .!?")):
                return category["id"]
    return None


def answer_question(question: str, language: str = "nl") -> dict:
    """Return {"kind", "answer", "source", "category"} for a question, in the given language.

    kind is "alarm", "medical", "info", "topic" or "unknown". Safety comes first: alarm and medical
    words win over everyday topics ("pijn na het sporten" is medical, not sport).
    source is the key of a source in chat_content.SOURCES, only for kind "info".
    category is the id of the topic she typed ("Werk en administratie"), only for kind "topic":
    the app then shows the questions of that topic.
    An "info" result also has "topic": the id of the fixed answer, to send feedback about it.
    """
    text = _normalize(question)
    result = _match(text, language)
    if result["kind"] == "unknown":  # only then, so a correct question is never changed
        result = _match(_fix_typos(text), language)
    return result


def _match(text: str, language: str) -> dict:
    """Return the result of answer_question() for a normalized text."""
    kind, category = "unknown", None
    if _count(text, ALARM_KEYWORDS):
        kind = "alarm"
    elif _count(text, MEDICAL_KEYWORDS):
        kind = "medical"
    elif category := _find_category(text, whole_text=True):
        kind = "topic"
    else:
        # Warnings win over general topics, then the answer with the most matching keywords.
        matches = [(item["priority"], _count(text, item["keywords"]), item) for item in KNOWLEDGE]
        matches = [match for match in matches if match[1]]
        if matches:
            best = max(matches, key=lambda match: match[:2])[2]
            return {"kind": "info", "answer": best["answer"][language], "source": best["source"], "category": None,
                    "topic": best["topic"]}
        if category := _find_category(text, whole_text=False):
            kind = "topic"
    return {"kind": kind, "answer": SAFETY_ANSWERS[kind][language], "source": None, "category": category}


def list_topics(language: str = "nl") -> list[dict]:
    """Return the categories with their example questions, for the buttons in the app."""
    return [
        {
            "id": category["id"],
            "label": category["label"][language],
            "questions": [
                item["question"][language] for item in KNOWLEDGE if item["category"] == category["id"]
            ],
        }
        for category in CATEGORIES
    ]
