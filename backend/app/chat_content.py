"""Content of the chatbot (Marwan): sources, categories, questions and answers in nl, fr and en.

Only text lives here; the logic is in app/chat.py. The Dutch text was written from the source
of each answer. The French and English texts are translations of it.
A midwife still has to approve all texts (nl, fr and en) before real use.
"""

# --- Trusted sources: loaded into the `sources` table by app/seed.py -----------------------
# Answers refer to the key; the endpoint reads the source itself from the database.
SOURCES = {
    "gl_food": {
        "partner": "Vlaams Instituut Gezond Leven",
        "guideline_name": "Voedingsadvies bij kinderwens en zwangerschap",
        "url": "https://www.gezondleven.be/themas/voeding/voedingsadvies-op-maat/levensfase/voedingsadvies-bij-kinderwens-en-zwangerschap",
    },
    "gl_caffeine": {
        "partner": "Vlaams Instituut Gezond Leven",
        "guideline_name": "Cafeïne",
        "url": "https://www.gezondleven.be/themas/voeding/focus-op-voeding-niet-voedingsstoffen/voedingsstoffen/cafe%C3%AFne",
    },
    "gl_exercise": {
        "partner": "Vlaams Instituut Gezond Leven",
        "guideline_name": "Hoeveel beweeg je best als je zwanger of pas bevallen bent?",
        "url": "https://www.gezondleven.be/themas/beweging-sedentair-gedrag/beweegadvies-voor-zwangere-en-pas-bevallen-vrouwen/hoeveel-beweeg-je-best-als-je-zwanger-of-pas-bevallen-bent",
    },
    "gl_smoking": {
        "partner": "Vlaams Instituut Gezond Leven",
        "guideline_name": "Rookvrije start: veelgestelde vragen",
        "url": "https://www.gezondleven.be/projecten/rookvrije-start/veelgestelde-vragen",
    },
    "druglijn": {
        "partner": "De DrugLijn (VAD)",
        "guideline_name": "Kennistest Alcohol & zwangerschap",
        "url": "https://www.druglijn.be/test-jezelf/alcohol/kennistest-alcohol-zwangerschap/",
    },
    "kg_healthy": {
        "partner": "Kind en Gezin (Opgroeien)",
        "guideline_name": "Gezond zwanger zijn",
        "url": "https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/zwangerschap/gezond-zwanger-zijn",
    },
    "kg_discomfort": {
        "partner": "Kind en Gezin (Opgroeien)",
        "guideline_name": "Ongemakken en kwaaltjes",
        "url": "https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/zwangerschap/ongemakken-en-kwaaltjes",
    },
    "kg_birth_support": {
        "partner": "Kind en Gezin (Opgroeien)",
        "guideline_name": "Bevalling en ondersteuning voor en na de geboorte",
        "url": "https://www.kindengezin.be/nl/thema/zwangerschap-en-geboorte/voorbereiden-op-de-geboorte/bevalling-en-ondersteuning",
    },
    "gw_guidance": {
        "partner": "Gezondheid en Wetenschap",
        "guideline_name": "Begeleiding van een zwangerschap",
        "url": "https://www.gezondheidenwetenschap.be/richtlijnen/zwangerschapsbegeleiding",
    },
    "spe_heat": {
        "partner": "Studiecentrum voor Perinatale Epidemiologie (SPE)",
        "guideline_name": "Perinatale gezondheid in Vlaanderen 2024 (hitte-advies)",
        "url": None,
    },
    "fod_leave": {
        "partner": "FOD Werkgelegenheid",
        "guideline_name": "Moederschapsverlof",
        "url": "https://werk.belgie.be/nl/themas/feestdagen-en-verloven/moederschapsverlof",
    },
    "fod_protection": {
        "partner": "FOD Werkgelegenheid",
        "guideline_name": "Moederschapsbescherming",
        "url": "https://werk.belgie.be/nl/themas/welzijn-op-het-werk/werkorganisatie-en-bijzondere-werknemerscategorieen-0",
    },
    "vl_startbedrag": {
        "partner": "Vlaams Groeipakket (Vlaanderen.be)",
        "guideline_name": "Startbedrag bij geboorte of adoptie",
        "url": "https://www.vlaanderen.be/vlaams-groeipakket/toeslagen/startbedrag-bij-geboorte-of-adoptie",
    },
}

# --- Categories, shown as buttons in the app (in this order) -------------------------------
CATEGORIES = [
    {"id": "food", "label": {"nl": "Voeding", "fr": "Alimentation", "en": "Food"}},
    {"id": "drinks", "label": {"nl": "Drinken", "fr": "Boissons", "en": "Drinks"}},
    {"id": "sport", "label": {"nl": "Sport en bewegen", "fr": "Sport et mouvement", "en": "Sport and exercise"}},
    {"id": "sleep", "label": {"nl": "Slaap", "fr": "Sommeil", "en": "Sleep"}},
    {"id": "discomfort", "label": {"nl": "Kwaaltjes", "fr": "Petits maux", "en": "Discomforts"}},
    {"id": "lifestyle", "label": {"nl": "Leefstijl en reizen", "fr": "Mode de vie et voyages", "en": "Lifestyle and travel"}},
    {"id": "work", "label": {"nl": "Werk en administratie", "fr": "Travail et administration", "en": "Work and paperwork"}},
]

# --- Questions and answers -------------------------------------------------------------------
# question: shown as a button; tapping it sends that text, so it must match its own answer (tested).
# keywords: regular expressions in lowercase without accents, matched from the start of a word
#           ("vis" matches "vissen"; use "\\w*" in front for the end of compound words).
# priority: 2 = a warning ("avoid this"), 1 = normal, 0 = general topic. The highest priority
#           wins, so "een liter bier drinken" gets the alcohol warning and not the water advice.
KNOWLEDGE = [
    # ----- Food
    {
        "topic": "fish", "category": "food", "priority": 2, "source": "kg_healthy",
        "keywords": [r"vis(?!i|u)", r"zalm", r"sushi", r"tonijn", r"garna", r"scampi", r"mossel", r"oester",
                     r"poissons?\b", r"saumon", r"thon\b", r"crevette", r"moules?\b", r"huitre",
                     r"fish", r"salmon", r"tuna", r"shrimp", r"mussel", r"oyster"],
        "question": {
            "nl": "Mag ik vis en sushi eten?",
            "fr": "Puis-je manger du poisson et des sushis ?",
            "en": "Can I eat fish and sushi?",
        },
        "answer": {
            "nl": "Eet 1 tot 2 keer per week vis. Eet geen rauwe vis (zoals sushi) en geen voorverpakte, "
                  "gerookte vis, omdat daar bacteriën zoals listeria in kunnen zitten.",
            "fr": "Mange du poisson 1 à 2 fois par semaine. Ne mange pas de poisson cru (comme les sushis) ni "
                  "de poisson fumé préemballé : ils peuvent contenir des bactéries comme la listeria.",
            "en": "Eat fish 1 to 2 times a week. Do not eat raw fish (such as sushi) or pre-packed smoked fish, "
                  "because they can contain bacteria such as listeria.",
        },
    },
    {
        "topic": "dairy", "category": "food", "priority": 2, "source": "kg_healthy",
        "keywords": [r"\w*kaas", r"\w*melk", r"zuivel", r"yoghurt", r"au lait cru", r"brie\b", r"camembert",
                     r"fromage", r"lait\b", r"laitier", r"yaourt", r"cheese", r"milk", r"dairy", r"yogurt"],
        "question": {
            "nl": "Welke kaas en melk mag ik?",
            "fr": "Quels fromages et quel lait puis-je prendre ?",
            "en": "Which cheese and milk can I have?",
        },
        "answer": {
            "nl": "Verpakte melkproducten van gepasteuriseerde, gesteriliseerde of UHT-melk mogen. Eet geen "
                  "producten van rauwe melk en geen zachte kazen van rauwe melk ('au lait cru'), omdat daar "
                  "listeria in kan zitten.",
            "fr": "Les produits laitiers emballés à base de lait pasteurisé, stérilisé ou UHT sont autorisés. Ne "
                  "mange pas de produits au lait cru ni de fromages à pâte molle au lait cru : ils peuvent "
                  "contenir la listeria.",
            "en": "Packaged dairy products made from pasteurised, sterilised or UHT milk are fine. Do not eat raw "
                  "milk products or soft raw-milk cheeses ('au lait cru'), because they can contain listeria.",
        },
    },
    {
        "topic": "eggs", "category": "food", "priority": 2, "source": "kg_healthy",
        "keywords": [r"eieren", r"ei\b", r"eitje", r"mayonaise", r"tiramisu", r"(chocolade)?mousse",
                     r"(?:d'|l')?(oeufs?|œufs?)\b", r"mayonnaise", r"eggs?\b"],
        "question": {
            "nl": "Mag ik eieren eten?",
            "fr": "Puis-je manger des œufs ?",
            "en": "Can I eat eggs?",
        },
        "answer": {
            "nl": "Hardgekookte en goed gegaarde eieren mogen. Eet geen rauwe eieren en geen bereidingen met rauw "
                  "ei (zoals zelfgemaakte mayonaise of mousse), door het risico op salmonella. Eet maximum 6 "
                  "eieren per week, bereidingen inbegrepen.",
            "fr": "Les œufs durs et bien cuits sont autorisés. Ne mange pas d'œufs crus ni de préparations à base "
                  "d'œuf cru (comme la mayonnaise ou la mousse maison), à cause du risque de salmonelle. Maximum "
                  "6 œufs par semaine, préparations comprises.",
            "en": "Hard-boiled and well-cooked eggs are fine. Do not eat raw eggs or dishes with raw egg (such as "
                  "homemade mayonnaise or mousse), because of the risk of salmonella. Eat at most 6 eggs a week, "
                  "including those used in dishes.",
        },
    },
    {
        "topic": "raw_meat", "category": "food", "priority": 2, "source": "gl_food",
        "keywords": [r"\w*vlees", r"rauw", r"filet americain", r"carpaccio", r"tarta", r"toxoplasm", r"listeria",
                     r"viande", r"crue?s?\b", r"meat", r"raw\b"],
        "question": {
            "nl": "Mag ik rauw vlees eten?",
            "fr": "Puis-je manger de la viande crue ?",
            "en": "Can I eat raw meat?",
        },
        "answer": {
            "nl": "Eet geen rauw vlees (zoals filet américain of carpaccio), geen rauwe of gerookte vis en geen "
                  "rauw ei, want daarin kunnen bacteriën zitten. Was rauwe groenten goed.",
            "fr": "Ne mange pas de viande crue (comme le filet américain ou le carpaccio), ni de poisson cru ou "
                  "fumé, ni d'œuf cru : ils peuvent contenir des bactéries. Lave bien les légumes crus.",
            "en": "Do not eat raw meat (such as filet américain or carpaccio), raw or smoked fish, or raw egg, "
                  "because they can contain bacteria. Wash raw vegetables well.",
        },
    },
    {
        "topic": "liver", "category": "food", "priority": 2, "source": "gl_food",
        "keywords": [r"lever(?!an|en|ing|t)", r"pate\b", r"foie", r"liver"],
        "question": {
            "nl": "Mag ik lever of paté eten?",
            "fr": "Puis-je manger du foie ou du pâté ?",
            "en": "Can I eat liver or pâté?",
        },
        "answer": {
            "nl": "Eet geen lever of producten op basis van lever (zoals paté). Ze bevatten veel vitamine A, en "
                  "te veel daarvan verhoogt de kans op aangeboren afwijkingen.",
            "fr": "Ne mange pas de foie ni de produits à base de foie (comme le pâté). Ils contiennent beaucoup "
                  "de vitamine A, et un excès augmente le risque de malformations congénitales.",
            "en": "Do not eat liver or liver products (such as pâté). They contain a lot of vitamin A, and too "
                  "much of it increases the risk of birth defects.",
        },
    },
    {
        "topic": "fruit_vegetables", "category": "food", "priority": 1, "source": "kg_healthy",
        "keywords": [r"groente", r"fruit", r"salade", r"legume", r"vegetable", r"salad\b"],
        "question": {
            "nl": "Hoeveel groenten en fruit eet ik best?",
            "fr": "Combien de fruits et légumes dois-je manger ?",
            "en": "How much fruit and vegetables should I eat?",
        },
        "answer": {
            "nl": "Eet elke dag 2 tot 3 stuks fruit en ongeveer 300 g groenten. Was fruit en groenten goed, of "
                  "kook de groenten.",
            "fr": "Mange chaque jour 2 à 3 fruits et environ 300 g de légumes. Lave bien les fruits et les "
                  "légumes, ou cuis les légumes.",
            "en": "Eat 2 to 3 pieces of fruit and about 300 g of vegetables every day. Wash fruit and vegetables "
                  "well, or cook the vegetables.",
        },
    },
    {
        "topic": "folic_acid", "category": "food", "priority": 1, "source": "kg_healthy",
        "keywords": [r"foliumzuur", r"vitamin", r"supplement", r"(?:l')?acide folique", r"folic acid"],
        "question": {
            "nl": "Moet ik foliumzuur nemen?",
            "fr": "Dois-je prendre de l'acide folique ?",
            "en": "Should I take folic acid?",
        },
        "answer": {
            "nl": "Neem elke dag 0,4 mg foliumzuur, tot het einde van de eerste 3 maanden van je zwangerschap. "
                  "Neem andere vitamines of supplementen nooit op eigen houtje: vraag het eerst aan je arts of "
                  "vroedvrouw.",
            "fr": "Prends chaque jour 0,4 mg d'acide folique, jusqu'à la fin des 3 premiers mois de grossesse. Ne "
                  "prends jamais d'autres vitamines ou compléments de ta propre initiative : demande d'abord à "
                  "ton médecin ou à ta sage-femme.",
            "en": "Take 0.4 mg of folic acid every day, until the end of the first 3 months of your pregnancy. "
                  "Never take other vitamins or supplements on your own: ask your doctor or midwife first.",
        },
    },
    {
        "topic": "weight", "category": "food", "priority": 1, "source": "kg_healthy",
        "keywords": [r"kilo", r"gewicht", r"bijkomen", r"aankomen", r"bmi\b", r"zwaarder", r"poids", r"grossir",
                     r"weight"],
        "question": {
            "nl": "Hoeveel kilo mag ik bijkomen?",
            "fr": "Combien de kilos puis-je prendre ?",
            "en": "How much weight can I gain?",
        },
        "answer": {
            "nl": "Dat hangt af van je gewicht vóór de zwangerschap (je BMI). Bij een BMI van 18,5 tot 25 is 11,5 "
                  "tot 16 kg ideaal. Met een hoger BMI is dat minder, met een lager BMI wat meer. Bespreek het "
                  "met je vroedvrouw of arts.",
            "fr": "Cela dépend de ton poids avant la grossesse (ton IMC). Avec un IMC de 18,5 à 25, une prise de "
                  "11,5 à 16 kg est idéale. Avec un IMC plus élevé c'est moins, avec un IMC plus bas un peu plus. "
                  "Parles-en avec ta sage-femme ou ton médecin.",
            "en": "That depends on your weight before the pregnancy (your BMI). With a BMI of 18.5 to 25, 11.5 to "
                  "16 kg is ideal. With a higher BMI it is less, with a lower BMI a little more. Talk about it "
                  "with your midwife or doctor.",
        },
    },
    # ----- Drinks
    {
        "topic": "alcohol", "category": "drinks", "priority": 2, "source": "druglijn",
        "keywords": [r"(?:d'|l')?alcohol", r"(?:d'|l')?alcool", r"wijn", r"bier", r"cocktail", r"glaasje", r"cava\b",
                     r"champagne", r"vin\b", r"biere", r"wine", r"beer"],
        "question": {
            "nl": "Mag ik een glaasje alcohol drinken?",
            "fr": "Puis-je boire un verre d'alcool ?",
            "en": "Can I have a glass of alcohol?",
        },
        "answer": {
            "nl": "Drink geen alcohol tijdens je zwangerschap. Er is geen bewezen veilige hoeveelheid: alcohol "
                  "gaat via de placenta naar je baby.",
            "fr": "Ne bois pas d'alcool pendant ta grossesse. Aucune quantité n'est prouvée sans danger : "
                  "l'alcool passe par le placenta jusqu'à ton bébé.",
            "en": "Do not drink alcohol during your pregnancy. No amount has been proven safe: alcohol reaches "
                  "your baby through the placenta.",
        },
    },
    {
        "topic": "caffeine", "category": "drinks", "priority": 2, "source": "gl_caffeine",
        "keywords": [r"koffie", r"cafeine", r"thee\b", r"cola\b", r"energ\w*drank", r"espresso", r"cafe\b", r"the\b(?= (vert|noir|par))",
                     r"caffeine", r"coffee", r"tea\b", r"coke\b", r"energy drink"],
        "question": {
            "nl": "Hoeveel koffie mag ik per dag?",
            "fr": "Combien de café puis-je boire par jour ?",
            "en": "How much coffee can I drink a day?",
        },
        "answer": {
            "nl": "Beperk cafeïne. Zwangere vrouwen nemen bij voorkeur niet meer dan 100 mg cafeïne per dag. Een "
                  "gemiddelde tas koffie bevat ongeveer 80 mg. Ook thee, cola en energiedranken bevatten "
                  "cafeïne.",
            "fr": "Limite la caféine. Les femmes enceintes prennent de préférence 100 mg de caféine par jour au "
                  "maximum. Une tasse de café moyenne en contient environ 80 mg. Le thé, le cola et les boissons "
                  "énergisantes en contiennent aussi.",
            "en": "Limit caffeine. Pregnant women should preferably have no more than 100 mg of caffeine a day. "
                  "An average cup of coffee contains about 80 mg. Tea, cola and energy drinks contain caffeine "
                  "too.",
        },
    },
    {
        "topic": "water", "category": "drinks", "priority": 0, "source": "kg_healthy",
        "keywords": [r"water\b", r"drinken", r"dorst", r"liter", r"(?:d'|l')?eau\b", r"boire", r"soif", r"litre", r"drink\b",
                     r"thirst"],
        "question": {
            "nl": "Hoeveel water moet ik drinken?",
            "fr": "Combien d'eau dois-je boire ?",
            "en": "How much water should I drink?",
        },
        "answer": {
            "nl": "Drink ongeveer 1,5 liter water per dag, gespreid over de dag.",
            "fr": "Bois environ 1,5 litre d'eau par jour, réparti sur la journée.",
            "en": "Drink about 1.5 litres of water a day, spread over the day.",
        },
    },
    {
        "topic": "heat", "category": "drinks", "priority": 1, "source": "spe_heat",
        "keywords": [r"hitte", r"warm", r"zomer", r"chaleur", r"chaud", r"canicule", r"heat\b", r"heatwave", r"hot\b", r"summer"],
        "question": {
            "nl": "Wat doe ik bij warm weer?",
            "fr": "Que faire quand il fait chaud ?",
            "en": "What should I do in hot weather?",
        },
        "answer": {
            "nl": "Drink op warme dagen 2 tot 3 liter water. Blijf binnen of in de schaduw tijdens de warmste "
                  "uren van de dag en vermijd inspanning in de hitte.",
            "fr": "Les jours de chaleur, bois 2 à 3 litres d'eau. Reste à l'intérieur ou à l'ombre aux heures les "
                  "plus chaudes et évite les efforts par forte chaleur.",
            "en": "On hot days, drink 2 to 3 litres of water. Stay indoors or in the shade during the hottest "
                  "hours of the day and avoid effort in the heat.",
        },
    },
    # ----- Sport
    {
        "topic": "exercise", "category": "sport", "priority": 0, "source": "gl_exercise",
        "keywords": [r"beweg", r"\w*sport", r"wandel", r"fiets", r"zwem", r"stilzitten", r"bouger", r"marcher",
                     r"nager", r"natation", r"velo\b", r"exercise", r"walk", r"swim", r"cycl"],
        "question": {
            "nl": "Hoeveel moet ik bewegen?",
            "fr": "Combien dois-je bouger ?",
            "en": "How much should I exercise?",
        },
        "answer": {
            "nl": "Beweeg minstens 150 minuten per week aan matige intensiteit, bijvoorbeeld 5 dagen per week 30 "
                  "minuten stevig wandelen, zwemmen of elektrisch fietsen. Onderbreek lang zitten om de 20 tot 30 "
                  "minuten. Drink water voor, tijdens en na het bewegen.",
            "fr": "Bouge au moins 150 minutes par semaine à intensité modérée, par exemple 30 minutes de marche "
                  "rapide, de natation ou de vélo électrique 5 jours par semaine. Interromps la position assise "
                  "toutes les 20 à 30 minutes. Bois de l'eau avant, pendant et après.",
            "en": "Exercise at least 150 minutes a week at moderate intensity, for example 30 minutes of brisk "
                  "walking, swimming or electric cycling on 5 days a week. Break up long sitting every 20 to 30 "
                  "minutes. Drink water before, during and after exercise.",
        },
    },
    {
        "topic": "sports_to_avoid", "category": "sport", "priority": 2, "source": "gl_exercise",
        "keywords": [r"welke sport", r"contactsport", r"vechtsport", r"ski", r"duik", r"voetbal", r"boks", r"judo",
                     r"quels sports", r"sports? de (contact|combat)", r"plongee", r"plonger", r"boxe", r"football",
                     r"which sports", r"contact sport", r"martial art", r"diving", r"dive\b", r"boxing"],
        "question": {
            "nl": "Welke sporten vermijd ik beter?",
            "fr": "Quels sports vaut-il mieux éviter ?",
            "en": "Which sports should I avoid?",
        },
        "answer": {
            "nl": "Vermijd contactsporten, vechtsporten en sporten waarbij je makkelijk valt, zoals skiën. "
                  "Vermijd ook diepzeeduiken en sporten boven 2.500 m hoogte. Doe geen oefeningen op je rug en "
                  "beweeg niet in de hitte. Wedstrijdsport doe je alleen onder begeleiding van een bevoegde arts "
                  "of vroedvrouw.",
            "fr": "Évite les sports de contact, les sports de combat et ceux où l'on tombe facilement, comme le "
                  "ski. Évite aussi la plongée sous-marine et le sport au-dessus de 2.500 m d'altitude. Ne fais "
                  "pas d'exercices sur le dos ni par forte chaleur. Le sport de compétition se fait uniquement "
                  "sous la supervision d'un médecin ou d'une sage-femme qualifiés.",
            "en": "Avoid contact sports, martial arts and sports where you can easily fall, such as skiing. Also "
                  "avoid deep-sea diving and sport above 2,500 m. Do not exercise on your back or in the heat. "
                  "Only do competitive sport under the supervision of a qualified doctor or midwife.",
        },
    },
    {
        "topic": "pelvic_floor", "category": "sport", "priority": 1, "source": "gl_exercise",
        "keywords": [r"bekkenbodem", r"plancher pelvien", r"perine", r"pelvic floor", r"kegel"],
        "question": {
            "nl": "Hoe doe ik bekkenbodemoefeningen?",
            "fr": "Comment faire des exercices du plancher pelvien ?",
            "en": "How do I do pelvic floor exercises?",
        },
        "answer": {
            "nl": "Doe elke dag oefeningen voor je bekkenbodemspieren. Span de spieren op alsof je je plas "
                  "ophoudt, houd dat 6 tot 8 seconden vast en ontspan dan weer.",
            "fr": "Fais chaque jour des exercices pour les muscles du plancher pelvien. Contracte-les comme si tu "
                  "retenais ton urine, tiens 6 à 8 secondes, puis relâche.",
            "en": "Do exercises for your pelvic floor muscles every day. Tighten them as if you are holding in "
                  "your urine, hold for 6 to 8 seconds and then relax.",
        },
    },
    # ----- Sleep
    {
        "topic": "sleep_position", "category": "sleep", "priority": 2, "source": "kg_discomfort",
        "keywords": [r"(slaap)?houding", r"op (mijn|de|je) (buik|rug|zij)\b", r"linkerzij", r"position", r"sur le (ventre|dos|cote)\b",
                     r"on my (belly|stomach|tummy|back|side)\b"],
        "question": {
            "nl": "In welke houding slaap ik best?",
            "fr": "Dans quelle position dormir ?",
            "en": "Which sleeping position is best?",
        },
        "answer": {
            "nl": "Slaap bij voorkeur op je linkerzijde. Lukt slapen 's nachts niet goed? Probeer dan overdag wat "
                  "te rusten.",
            "fr": "Dors de préférence sur le côté gauche. Tu dors mal la nuit ? Essaie de te reposer un peu "
                  "pendant la journée.",
            "en": "Preferably sleep on your left side. Not sleeping well at night? Try to rest a little during "
                  "the day.",
        },
    },
    {
        "topic": "tiredness", "category": "sleep", "priority": 0, "source": "kg_discomfort",
        "keywords": [r"vermoeid", r"moe\b", r"moeheid", r"dutje", r"slaap", r"slapen", r"slapeloos", r"fatigue",
                     r"dormir", r"dors\b", r"sommeil", r"insomnie", r"sieste", r"tired", r"sleep", r"insomnia", r"nap\b"],
        "question": {
            "nl": "Ik ben vaak moe, wat kan ik doen?",
            "fr": "Je suis souvent fatiguée, que faire ?",
            "en": "I am often tired, what can I do?",
        },
        "answer": {
            "nl": "Vermoeidheid komt vooral voor in de eerste 3 maanden. Rust voldoende en probeer een "
                  "middagdutje te doen. Beweeg overdag, vermijd cafeïne (koffie, thee, cola) en ga pas slapen als "
                  "je moe bent. Scherm je slaapkamer af tegen lawaai en licht.",
            "fr": "La fatigue est surtout fréquente les 3 premiers mois. Repose-toi suffisamment et essaie de "
                  "faire une sieste. Bouge en journée, évite la caféine (café, thé, cola) et ne va dormir que "
                  "quand tu es fatiguée. Protège ta chambre du bruit et de la lumière.",
            "en": "Tiredness is most common in the first 3 months. Get enough rest and try to take an afternoon "
                  "nap. Move during the day, avoid caffeine (coffee, tea, cola) and only go to bed when you are "
                  "tired. Keep noise and light out of your bedroom.",
        },
    },
    {
        "topic": "night_toilet", "category": "sleep", "priority": 1, "source": "kg_discomfort",
        "keywords": [r"plas(sen|je|t)?\b", r"toilet", r"uriner", r"pipi", r"toilettes?\b", r"pee(ing)?\b", r"urinat"],
        "question": {
            "nl": "Ik moet 's nachts vaak plassen. Wat kan ik doen?",
            "fr": "Je dois souvent uriner la nuit. Que faire ?",
            "en": "I often need to pee at night. What can I do?",
        },
        "answer": {
            "nl": "Drink voldoende overdag, maar niet te veel voor je gaat slapen. Heb je pijn of een branderig "
                  "gevoel bij het plassen? Ga dan naar je arts of vroedvrouw.",
            "fr": "Bois suffisamment en journée, mais pas trop avant d'aller dormir. Tu as mal ou tu sens une "
                  "brûlure en urinant ? Va voir ton médecin ou ta sage-femme.",
            "en": "Drink enough during the day, but not too much before you go to sleep. Does it hurt or burn "
                  "when you pee? Then see your doctor or midwife.",
        },
    },
    # ----- Discomforts
    {
        "topic": "nausea", "category": "discomfort", "priority": 1, "source": "kg_discomfort",
        "keywords": [r"\w*misselijk", r"nausee", r"nausea", r"morning sickness"],
        "question": {
            "nl": "Wat helpt tegen misselijkheid?",
            "fr": "Que faire contre les nausées ?",
            "en": "What helps against nausea?",
        },
        "answer": {
            "nl": "Eet een beschuit, toast of yoghurt vóór je uit bed komt. Eet meerdere lichte maaltijden, ga "
                  "even liggen na het eten en vermijd vet en sterk gekruid eten. Moet je meer dan 3 keer per dag "
                  "braken? Vraag dan advies aan je arts of vroedvrouw.",
            "fr": "Mange une biscotte, un toast ou un yaourt avant de te lever. Fais plusieurs repas légers, "
                  "allonge-toi un peu après le repas et évite les plats gras ou très épicés. Tu vomis plus de 3 "
                  "fois par jour ? Demande conseil à ton médecin ou à ta sage-femme.",
            "en": "Eat a rusk, toast or yoghurt before you get out of bed. Eat several light meals, lie down for "
                  "a moment after eating and avoid fatty and very spicy food. Do you vomit more than 3 times a "
                  "day? Then ask your doctor or midwife for advice.",
        },
    },
    {
        "topic": "heartburn", "category": "discomfort", "priority": 1, "source": "kg_discomfort",
        "keywords": [r"maagzuur", r"oprisping", r"brulures? d'estomac", r"(?:l')?acidite", r"reflux", r"heartburn"],
        "question": {
            "nl": "Wat helpt tegen maagzuur?",
            "fr": "Que faire contre les brûlures d'estomac ?",
            "en": "What helps against heartburn?",
        },
        "answer": {
            "nl": "Eet meerdere kleine maaltijden, eet traag en kauw goed. Vermijd sterke koffie, bruisende of "
                  "zure dranken en vet, zuur of pikant eten. Zit rechtop en slaap met je bovenlichaam wat hoger.",
            "fr": "Fais plusieurs petits repas, mange lentement et mâche bien. Évite le café fort, les boissons "
                  "gazeuses ou acides et les plats gras, acides ou épicés. Tiens-toi droite et dors le haut du "
                  "corps un peu surélevé.",
            "en": "Eat several small meals, eat slowly and chew well. Avoid strong coffee, fizzy or acidic drinks "
                  "and fatty, acidic or spicy food. Sit upright and sleep with your upper body slightly raised.",
        },
    },
    {
        "topic": "constipation", "category": "discomfort", "priority": 1, "source": "kg_discomfort",
        "keywords": [r"verstop", r"constipat", r"stoelgang", r"selles"],
        "question": {
            "nl": "Wat helpt tegen verstopping?",
            "fr": "Que faire contre la constipation ?",
            "en": "What helps against constipation?",
        },
        "answer": {
            "nl": "Drink minstens 1,5 liter water, gespreid over de dag. Eet vezelrijk, beweeg voldoende en neem "
                  "je tijd op het toilet.",
            "fr": "Bois au moins 1,5 litre d'eau, réparti sur la journée. Mange riche en fibres, bouge "
                  "suffisamment et prends ton temps aux toilettes.",
            "en": "Drink at least 1.5 litres of water, spread over the day. Eat food rich in fibre, exercise "
                  "enough and take your time on the toilet.",
        },
    },
    {
        "topic": "leg_cramps", "category": "discomfort", "priority": 1, "source": "kg_discomfort",
        "keywords": [r"(kuit|been)kramp", r"kramp\w* in (mijn|de) (been|benen|kuit)", r"crampes? (aux|dans les) (mollets?|jambes?)",
                     r"(leg|calf) cramp", r"cramps? in my (legs?|cal)"],
        "question": {
            "nl": "Wat helpt tegen kuitkrampen?",
            "fr": "Que faire contre les crampes aux mollets ?",
            "en": "What helps against leg cramps?",
        },
        "answer": {
            "nl": "Doe rekoefeningen en masseer je kuit van onder naar boven. Op blote voeten op een koude vloer "
                  "stappen kan helpen. Slaap met je voeten iets hoger.",
            "fr": "Fais des étirements et masse ton mollet de bas en haut. Marcher pieds nus sur un sol froid "
                  "peut aider. Dors les pieds légèrement surélevés.",
            "en": "Do stretching exercises and massage your calf from bottom to top. Walking barefoot on a cold "
                  "floor can help. Sleep with your feet slightly raised.",
        },
    },
    {
        "topic": "heavy_legs", "category": "discomfort", "priority": 1, "source": "kg_discomfort",
        "keywords": [r"spatader", r"zware benen", r"steunkous", r"varice", r"jambes lourdes", r"bas de contention",
                     r"varicose", r"heavy legs", r"support stocking"],
        "question": {
            "nl": "Wat helpt tegen zware benen en spataders?",
            "fr": "Que faire contre les jambes lourdes et les varices ?",
            "en": "What helps against heavy legs and varicose veins?",
        },
        "answer": {
            "nl": "Beweeg veel en sta of zit niet te lang. Leg je voeten hoger als je rust en masseer je benen "
                  "van de enkel naar boven. Je kunt ook steunkousen dragen: trek ze aan terwijl je nog ligt.",
            "fr": "Bouge beaucoup et ne reste pas trop longtemps debout ou assise. Surélève les pieds quand tu te "
                  "reposes et masse tes jambes de la cheville vers le haut. Tu peux aussi porter des bas de "
                  "contention : enfile-les en position couchée.",
            "en": "Move a lot and do not stand or sit for too long. Raise your feet when you rest and massage "
                  "your legs from the ankle upwards. You can also wear support stockings: put them on while you "
                  "are still lying down.",
        },
    },
    # ----- Lifestyle and travel
    {
        "topic": "smoking", "category": "lifestyle", "priority": 2, "source": "gl_smoking",
        "keywords": [r"\w*roken\b", r"rook\b", r"(e-?)?sigaret", r"vap(e|en|ing|oter)\b", r"nicotin", r"tabak", r"tabac",
                     r"fumer", r"fume\b", r"cigarette", r"smok(e|ing)\b(?! salmon)", r"tobacco"],
        "question": {
            "nl": "Mag ik roken of een e-sigaret gebruiken?",
            "fr": "Puis-je fumer ou utiliser une e-cigarette ?",
            "en": "Can I smoke or use an e-cigarette?",
        },
        "answer": {
            "nl": "Rook niet: elke sigaret is schadelijk voor je baby, en ook meeroken is schadelijk. Stoppen is "
                  "op elk moment van de zwangerschap zinvol. Gebruik geen e-sigaret om te stoppen: het effect op "
                  "de baby is nog onduidelijk. Hulp nodig? Bel Tabakstop gratis op 0800 111 00 (werkdagen van 15 "
                  "tot 19 uur).",
            "fr": "Ne fume pas : chaque cigarette est nocive pour ton bébé, et le tabagisme passif aussi. Arrêter "
                  "est utile à tout moment de la grossesse. N'utilise pas d'e-cigarette pour arrêter : son effet "
                  "sur le bébé n'est pas encore clair. Besoin d'aide ? Appelle gratuitement Tabacstop au 0800 111 "
                  "00 (jours ouvrables, de 15 h à 19 h).",
            "en": "Do not smoke: every cigarette harms your baby, and second-hand smoke does too. Quitting is "
                  "worthwhile at any point in the pregnancy. Do not use an e-cigarette to quit: its effect on the "
                  "baby is still unclear. Need help? Call Tabakstop for free on 0800 111 00 (working days, 3 to 7 "
                  "pm).",
        },
    },
    {
        "topic": "sun", "category": "lifestyle", "priority": 2, "source": "kg_healthy",
        "keywords": [r"zonne(bank|n|cr|brand)", r"in de zon\b", r"zonlicht", r"soleil", r"solaire", r"bronzer", r"solarium",
                     r"(the|in) sun\b", r"sunbed", r"sunbath", r"sunscreen", r"tanning"],
        "question": {
            "nl": "Mag ik in de zon of op de zonnebank?",
            "fr": "Puis-je aller au soleil ou au solarium ?",
            "en": "Can I sit in the sun or use a sunbed?",
        },
        "answer": {
            "nl": "Vermijd zonnen en de zonnebank. Blijf uit rechtstreeks zonlicht en gebruik zonnecrème met een "
                  "hoge beschermingsfactor.",
            "fr": "Évite les bains de soleil et le solarium. Reste à l'abri de la lumière directe du soleil et "
                  "utilise une crème solaire à indice de protection élevé.",
            "en": "Avoid sunbathing and sunbeds. Stay out of direct sunlight and use sunscreen with a high "
                  "protection factor.",
        },
    },
    {
        "topic": "sauna", "category": "lifestyle", "priority": 2, "source": "gw_guidance",
        "keywords": [r"sauna"],
        "question": {
            "nl": "Mag ik naar de sauna?",
            "fr": "Puis-je aller au sauna ?",
            "en": "Can I go to the sauna?",
        },
        "answer": {
            "nl": "Een saunabezoek wordt afgeraden tijdens de zwangerschap.",
            "fr": "Le sauna est déconseillé pendant la grossesse.",
            "en": "Going to the sauna is not recommended during pregnancy.",
        },
    },
    {
        "topic": "travel", "category": "lifestyle", "priority": 1, "source": "gw_guidance",
        "keywords": [r"\w*reis\b", r"\w*reizen", r"vlieg", r"auto\b", r"\w*gordel", r"vakantie", r"voyage", r"avion", r"voiture",
                     r"ceinture", r"travel", r"flight", r"fly(ing)?\b", r"plane\b", r"car\b", r"seat ?belt", r"holiday"],
        "question": {
            "nl": "Waar let ik op als ik op reis ga?",
            "fr": "À quoi faire attention en voyage ?",
            "en": "What should I watch out for when I travel?",
        },
        "answer": {
            "nl": "Draag in de auto een driepuntsgordel: het ene deel boven en het andere deel onder je buik, "
                  "nooit over je buik. Draag bij lange vliegreizen steunkousen om het risico op trombose te "
                  "verkleinen.",
            "fr": "En voiture, porte une ceinture à trois points : une partie au-dessus et l'autre en dessous du "
                  "ventre, jamais sur le ventre. Lors de longs vols, porte des bas de contention pour réduire le "
                  "risque de thrombose.",
            "en": "In the car, wear a three-point seat belt: one part above and the other part below your belly, "
                  "never across it. On long flights, wear support stockings to reduce the risk of thrombosis.",
        },
    },
    # ----- Work and paperwork (rules for employees in Belgium, checked on 17 December 2026)
    {
        "topic": "tell_employer", "category": "work", "priority": 1, "source": "fod_protection",
        "keywords": [r"werkgever", r"baas\b", r"ontslag", r"ontslagen", r"(?:l'|d'|mon )?employeur", r"patron\b", r"licenci",
                     r"employer", r"boss\b", r"fired", r"dismiss"],
        "question": {
            "nl": "Hoe vertel ik het aan mijn werkgever?",
            "fr": "Comment l'annoncer à mon employeur ?",
            "en": "How do I tell my employer?",
        },
        "answer": {
            "nl": "Geef je werkgever best een medisch attest, aangetekend of met een ontvangstbewijs. Vanaf dan "
                  "ben je beschermd tegen ontslag om je zwangerschap, tot een maand na het postnataal verlof.",
            "fr": "Remets de préférence un certificat médical à ton employeur, par recommandé ou contre accusé de "
                  "réception. Dès ce moment, tu es protégée contre un licenciement lié à ta grossesse, jusqu'à un "
                  "mois après le congé postnatal.",
            "en": "It is best to give your employer a medical certificate, by registered mail or with proof of "
                  "receipt. From then on you are protected against dismissal because of your pregnancy, until one "
                  "month after the postnatal leave.",
        },
    },
    {
        "topic": "maternity_leave", "category": "work", "priority": 1, "source": "fod_leave",
        "keywords": [r"(zwangerschap|moederschap|bevalling)s?[ -]?verlof", r"(zwangerschaps|moederschaps|bevallings)(verlof|rust)", r"conge (de )?maternite", r"maternity leave"],
        "question": {
            "nl": "Hoeveel zwangerschapsverlof krijg ik?",
            "fr": "Combien de congé de maternité ai-je ?",
            "en": "How much maternity leave do I get?",
        },
        "answer": {
            "nl": "Als werkneemster heb je recht op 15 weken: tot 6 weken vóór de bevalling (de laatste week is "
                  "verplicht) en minstens 9 weken erna. Bij een meerling is het 17 tot 19 weken. Geef je "
                  "werkgever ten laatste 7 weken vóór de vermoedelijke bevallingsdatum een medisch attest (9 "
                  "weken bij een meerling).",
            "fr": "En tant que salariée, tu as droit à 15 semaines : jusqu'à 6 semaines avant l'accouchement (la "
                  "dernière est obligatoire) et au moins 9 semaines après. Pour une naissance multiple, c'est 17 "
                  "à 19 semaines. Remets un certificat médical à ton employeur au plus tard 7 semaines avant la "
                  "date prévue (9 semaines pour une naissance multiple).",
            "en": "As an employee you are entitled to 15 weeks: up to 6 weeks before the birth (the last week is "
                  "compulsory) and at least 9 weeks after it. For a multiple birth it is 17 to 19 weeks. Give "
                  "your employer a medical certificate at least 7 weeks before the due date (9 weeks for a "
                  "multiple birth).",
        },
    },
    {
        "topic": "prenatal_visits", "category": "work", "priority": 2, "source": "fod_leave",
        "keywords": [r"\w*(onderzoek|afspra\w+|controle|echo)\b.*\bwerk(uren|tijd)?\b", r"werk(uren|tijd)?\b.*\b\w*(onderzoek|afspra|controle|echo)",
                     r"examens? prenata", r"prenatal (exam|visit|appointment|check)"],
        "question": {
            "nl": "Mag ik tijdens het werk naar een zwangerschapsonderzoek?",
            "fr": "Puis-je aller à un examen prénatal pendant le travail ?",
            "en": "Can I go to a prenatal appointment during work?",
        },
        "answer": {
            "nl": "Ja, als het onderzoek niet buiten je werkuren kan. Je behoudt je normale loon voor de nodige "
                  "tijd. Verwittig je werkgever vooraf en bezorg een attest als die erom vraagt.",
            "fr": "Oui, si l'examen ne peut pas avoir lieu en dehors de tes heures de travail. Tu gardes ton "
                  "salaire normal pour le temps nécessaire. Préviens ton employeur à l'avance et remets un "
                  "certificat s'il le demande.",
            "en": "Yes, if the appointment cannot take place outside your working hours. You keep your normal pay "
                  "for the time you need. Tell your employer in advance and hand in a certificate if they ask "
                  "for one.",
        },
    },
    {
        "topic": "night_work", "category": "work", "priority": 2, "source": "fod_protection",
        "keywords": [r"nacht(werk|dienst|shift|ploeg)", r"overuren", r"overwerk", r"travail de nuit", r"heures supp",
                     r"night (work|shift)", r"work\w* at night", r"overtime"],
        "question": {
            "nl": "Moet ik nachtwerk of overuren doen?",
            "fr": "Dois-je faire du travail de nuit ou des heures supplémentaires ?",
            "en": "Do I have to do night work or overtime?",
        },
        "answer": {
            "nl": "Zwangere werkneemsters mogen geen overwerk doen, op enkele uitzonderingen na. Je werkgever mag "
                  "je in de 8 weken vóór de vermoedelijke bevallingsdatum niet verplichten tot nachtwerk. Eerder "
                  "in je zwangerschap kun je nachtwerk weigeren met een medisch attest.",
            "fr": "Les travailleuses enceintes ne peuvent pas faire d'heures supplémentaires, sauf quelques "
                  "exceptions. Ton employeur ne peut pas t'imposer du travail de nuit pendant les 8 semaines "
                  "avant la date prévue. Plus tôt dans la grossesse, tu peux le refuser avec un certificat "
                  "médical.",
            "en": "Pregnant employees may not work overtime, apart from a few exceptions. Your employer cannot "
                  "make you work nights in the 8 weeks before your due date. Earlier in your pregnancy you can "
                  "refuse night work with a medical certificate.",
        },
    },
    {
        "topic": "start_amount", "category": "work", "priority": 1, "source": "vl_startbedrag",
        "keywords": [r"startbedrag", r"groeipakket", r"kraamgeld", r"geboortepremie", r"kinderbijslag", r"prime de naissance",
                     r"(?:d')?allocation", r"birth (allowance|grant)", r"child benefit"],
        "question": {
            "nl": "Hoe vraag ik het startbedrag van het Groeipakket aan?",
            "fr": "Comment demander le startbedrag (prime de naissance) ?",
            "en": "How do I apply for the startbedrag (birth allowance)?",
        },
        "answer": {
            "nl": "Je vraagt het startbedrag aan bij een uitbetaler van het Groeipakket, tijdens je zwangerschap "
                  "of tot 5 jaar na de geboorte. Je krijgt het ten vroegste 2 maanden vóór de vermoedelijke "
                  "bevallingsdatum. Let op: de voorwaarden veranderen mogelijk vanaf 1 januari 2027. Kijk op de "
                  "website voor de regels en het bedrag van nu.",
            "fr": "Tu demandes le startbedrag à un organisme de paiement du Groeipakket, pendant la grossesse ou "
                  "jusqu'à 5 ans après la naissance. Tu le reçois au plus tôt 2 mois avant la date prévue. "
                  "Attention : les conditions changeront peut-être à partir du 1er janvier 2027. Consulte le site "
                  "pour les règles et le montant actuels. Cette prime est flamande.",
            "en": "You apply for the startbedrag with a Groeipakket payment provider, during your pregnancy or up "
                  "to 5 years after the birth. You receive it at the earliest 2 months before your due date. "
                  "Please note: the conditions may change from 1 January 2027. Check the website for the current "
                  "rules and amount. This allowance is for Flanders.",
        },
    },
    {
        "topic": "maternity_care", "category": "work", "priority": 1, "source": "kg_birth_support",
        "keywords": [r"kraam(zorg|hulp|verzorg)", r"soins? (post|de mater)", r"aide a domicile", r"maternity care", r"home help"],
        "question": {
            "nl": "Wanneer regel ik kraamzorg?",
            "fr": "Quand organiser l'aide à domicile (kraamzorg) ?",
            "en": "When do I arrange maternity care at home (kraamzorg)?",
        },
        "answer": {
            "nl": "Regel kraamzorg 3 maanden vóór je bevalling. Een kraamverzorgende helpt thuis met de zorg voor "
                  "jou en je baby en met het huishouden. Je ziekenfonds of hospitalisatieverzekering betaalt "
                  "onder voorwaarden vaak een deel terug: vraag het na.",
            "fr": "Organise-la 3 mois avant l'accouchement. Une aide vient à la maison pour les soins à toi et à "
                  "ton bébé et pour le ménage. Ta mutuelle ou ton assurance hospitalisation rembourse souvent une "
                  "partie sous conditions : renseigne-toi.",
            "en": "Arrange it 3 months before the birth. A carer comes to your home to help care for you and your "
                  "baby and with the housework. Your health insurance fund or hospital insurance often pays part "
                  "of it back under certain conditions: ask them.",
        },
    },
]

# --- Fixed safety answers ----------------------------------------------------------------------
SAFETY_ANSWERS = {
    "alarm": {
        "nl": "Dit kan een alarmsignaal zijn. Bel meteen 112 of ga naar de spoeddienst of de materniteit. Ik kan "
              "niet beoordelen hoe ernstig dit is.",
        "fr": "Cela peut être un signal d'alarme. Appelle tout de suite le 112 ou va aux urgences ou à la "
              "maternité. Je ne peux pas évaluer la gravité.",
        "en": "This can be an alarm sign. Call 112 right away or go to the emergency room or the maternity ward. "
              "I cannot judge how serious this is.",
    },
    "medical": {
        "nl": "Dit is een medische vraag en daar kan ik geen advies over geven. Vraag het aan je vroedvrouw, "
              "huisarts of gynaecoloog. Bij twijfel of als het ernstig lijkt: bel 112.",
        "fr": "C'est une question médicale et je ne peux pas donner de conseil. Demande à ta sage-femme, ton "
              "médecin ou ton gynécologue. En cas de doute ou si cela semble grave : appelle le 112.",
        "en": "This is a medical question and I cannot give advice about it. Ask your midwife, GP or "
              "gynaecologist. If you are unsure or it seems serious: call 112.",
    },
    "topic": {
        "nl": "Kies hieronder een vraag over dit onderwerp, of typ je vraag.",
        "fr": "Choisis ci-dessous une question sur ce thème, ou tape ta question.",
        "en": "Pick a question about this topic below, or type your question.",
    },
    "unknown": {
        "nl": "Daar heb ik nog geen betrouwbare informatie over. Kies een onderwerp, of vraag het aan je "
              "vroedvrouw, huisarts of gynaecoloog.",
        "fr": "Je n'ai pas encore d'information fiable à ce sujet. Choisis un thème, ou demande à ta sage-femme, "
              "ton médecin ou ton gynécologue.",
        "en": "I do not have reliable information about that yet. Pick a topic, or ask your midwife, GP or "
              "gynaecologist.",
    },
}
