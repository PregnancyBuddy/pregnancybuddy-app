/** Nepdata voor de tijdlijn en checklist (V03, V04, V05): de taken van de zwangerschap, zoals in het prototype. */
// TODO backend: GET /pregnancies/{id}/tasks geeft id, title, type, week_from, week_to, deadline en done.
// Stappen, uitleg, vragen en bron bestaan nog niet in de API.

import { v, type Vertaald } from './vertaald';

export const CATEGORIEEN = ['medisch', 'administratie', 'werk', 'ziekenhuistas'] as const;
/** "eigen" = een taak die de gebruiker zelf toevoegde in de checklist. */
export type Categorie = (typeof CATEGORIEEN)[number] | 'eigen';

export type Taak = {
  id: string;
  titel: Vertaald;
  categorie: Categorie;
  /** Vanaf welke week (en tot welke week) je de taak doet. */
  weekVan: number;
  weekTot?: number;
  /** Hoe lang het ongeveer duurt, voor de chip "± 10 min". */
  minuten?: number;
  /** "Wat moet je doen?" */
  stappen: Vertaald[];
  /** "Waarom?" */
  waarom?: Vertaald;
  /** "Vragen om mee te nemen" naar de volgende afspraak. */
  vragen: Vertaald[];
  /** Gevalideerde bron. */
  bron?: { naam: string; url: string };
  /** Enkel in de checklist, niet op de tijdlijn (bv. wat in de ziekenhuistas moet). */
  enkelChecklist?: boolean;
  klaar: boolean;
  /** "Niet voor mij": niet meer op de tijdlijn en Home; terugzetten kan in de checklist. */
  verborgen: boolean;
  /** Eigen deadline ("Andere datum"), "2027-01-04". */
  deadline?: string;
  /** "Later": niet op Home tot deze datum. */
  uitgesteldTot?: string;
};

/** Maakt een taak met de standaardwaarden, zodat de lijst hieronder kort blijft. */
function taak(t: Partial<Taak> & Pick<Taak, 'id' | 'titel' | 'categorie' | 'weekVan'>): Taak {
  return { stappen: [], vragen: [], klaar: false, verborgen: false, ...t };
}

/** De taken uit V03 en V05. Wat vóór week 20 ligt, staat al afgevinkt (zoals in het prototype). */
export function nepTaken(): Taak[] {
  return [
    taak({
      id: 'consultatie',
      titel: v('Eerste consultatie vroedvrouw of gynaecoloog', 'Première consultation sage-femme ou gynécologue', 'First visit to a midwife or gynaecologist'),
      categorie: 'medisch',
      weekVan: 6,
      weekTot: 8,
      minuten: 5,
      klaar: true,
      stappen: [
        v('Maak een afspraak bij een vroedvrouw of gynaecoloog', 'Prends rendez-vous chez une sage-femme ou un gynécologue', 'Book an appointment with a midwife or gynaecologist'),
        v('Neem je identiteitskaart mee', "Prends ta carte d'identité", 'Bring your ID card'),
        v('Vraag naar je zwangerschapsboekje', 'Demande ton carnet de grossesse', 'Ask for your pregnancy booklet'),
      ],
      waarom: v('Zo start de opvolging van jou en je baby op tijd.', 'Ainsi, le suivi de toi et de ton bébé commence à temps.', 'This way, care for you and your baby starts on time.'),
    }),
    taak({
      id: 'foliumzuur',
      titel: v('Foliumzuur nemen (tot week 12)', "Prendre de l'acide folique (jusqu'à la semaine 12)", 'Take folic acid (until week 12)'),
      categorie: 'medisch',
      weekVan: 6,
      weekTot: 12,
      klaar: true,
      stappen: [
        v('Koop foliumzuur bij de apotheek', "Achète de l'acide folique à la pharmacie", 'Buy folic acid at the pharmacy'),
        v('Neem elke dag 1 tablet', 'Prends 1 comprimé par jour', 'Take 1 tablet every day'),
        v('Ga door tot week 12', "Continue jusqu'à la semaine 12", 'Keep going until week 12'),
      ],
      waarom: v('Foliumzuur verkleint de kans op een open ruggetje bij je baby.', "L'acide folique réduit le risque de spina bifida chez ton bébé.", 'Folic acid lowers the risk of spina bifida in your baby.'),
    }),
    taak({
      id: 'ziekenfonds',
      titel: v('Zwangerschap melden aan je ziekenfonds', 'Déclarer ta grossesse à ta mutuelle', 'Tell your health insurance fund'),
      categorie: 'administratie',
      weekVan: 10,
      minuten: 10,
      klaar: true,
      stappen: [
        v('Vraag een attest aan je vroedvrouw of arts', 'Demande une attestation à ta sage-femme ou ton médecin', 'Ask your midwife or doctor for a certificate'),
        v('Stuur het naar je ziekenfonds (app, mail of loket)', 'Envoie-la à ta mutuelle (app, mail ou guichet)', 'Send it to your fund (app, email or office)'),
        v('Bewaar het bewijs', 'Garde la preuve', 'Keep the proof'),
      ],
      waarom: v('Zo krijg je je terugbetalingen en later je moederschapsuitkering.', 'Ainsi, tu reçois tes remboursements et plus tard ton indemnité de maternité.', 'This way you get your refunds and, later, your maternity pay.'),
    }),
    taak({
      id: 'eerste-echo',
      titel: v('Eerste echo', 'Première échographie', 'First scan'),
      categorie: 'medisch',
      weekVan: 12,
      klaar: true,
      stappen: [
        v('Plan de echo met je vroedvrouw of gynaecoloog', "Planifie l'échographie avec ta sage-femme ou ton gynécologue", 'Plan the scan with your midwife or gynaecologist'),
        v('Neem je zwangerschapsboekje mee', 'Prends ton carnet de grossesse', 'Bring your pregnancy booklet'),
      ],
      waarom: v('De echo bevestigt de termijn en toont hoe je baby groeit.', "L'échographie confirme le terme et montre comment ton bébé grandit.", 'The scan confirms your due date and shows how your baby is growing.'),
    }),
    taak({
      id: 'werkgever',
      titel: v('Werkgever verwittigen', 'Prévenir ton employeur', 'Tell your employer'),
      categorie: 'werk',
      weekVan: 12,
      minuten: 15,
      klaar: true,
      stappen: [
        v('Vertel het aan je werkgever, liefst schriftelijk', 'Dis-le à ton employeur, de préférence par écrit', 'Tell your employer, preferably in writing'),
        v('Geef een medisch attest met je uitgerekende datum', "Donne un certificat médical avec ta date d'accouchement", 'Give a medical certificate with your due date'),
        v('Vraag naar aangepast werk als dat nodig is', 'Demande un travail adapté si nécessaire', 'Ask for adapted work if needed'),
      ],
      waarom: v('Vanaf dan ben je beschermd tegen ontslag.', 'À partir de là, tu es protégée contre le licenciement.', 'From then on, you are protected against dismissal.'),
    }),
    taak({
      id: 'tweede-echo',
      titel: v('Tweede echo', 'Deuxième échographie', 'Second scan'),
      categorie: 'medisch',
      weekVan: 20,
      klaar: true,
      stappen: [
        v('Plan de echo rond week 20', "Planifie l'échographie vers la semaine 20", 'Plan the scan around week 20'),
        v('Neem je zwangerschapsboekje mee', 'Prends ton carnet de grossesse', 'Bring your pregnancy booklet'),
      ],
      waarom: v('Bij deze echo kijkt men de organen van je baby goed na.', 'Cette échographie vérifie bien les organes de ton bébé.', "This scan checks your baby's organs carefully."),
    }),
    taak({
      id: 'kinderopvang',
      titel: v('Kinderopvang zoeken', 'Chercher une crèche', 'Find childcare'),
      categorie: 'administratie',
      weekVan: 20,
      minuten: 20,
      stappen: [
        v('Zoek opvang in je buurt, bv. via je gemeente', 'Cherche une crèche près de chez toi, par ex. via ta commune', 'Look for childcare nearby, e.g. through your municipality'),
        v('Zet je naam op een paar wachtlijsten', "Inscris-toi sur quelques listes d'attente", 'Put your name on a few waiting lists'),
        v('Noteer wanneer je antwoord krijgt', 'Note quand tu recevras une réponse', 'Write down when you will get an answer'),
      ],
      waarom: v('De wachtlijsten zijn lang, dus vroeg beginnen helpt.', "Les listes d'attente sont longues : commencer tôt aide.", 'Waiting lists are long, so starting early helps.'),
    }),
    taak({
      id: 'kraamgeld',
      titel: v('Kraamgeld aanvragen (Brussel)', 'Demander la prime de naissance (Bruxelles)', 'Apply for the birth grant (Brussels)'),
      categorie: 'administratie',
      weekVan: 24,
      minuten: 10,
      stappen: [
        v('Vraag het kraamgeld aan bij je kinderbijslagfonds', "Demande la prime à ta caisse d'allocations familiales", 'Apply at your child benefit fund'),
        v('Voeg je zwangerschapsattest toe', 'Ajoute ton attestation de grossesse', 'Add your pregnancy certificate'),
        v('Controleer je rekeningnummer', 'Vérifie ton numéro de compte', 'Check your bank account number'),
      ],
      waarom: v('Je krijgt geld om de kosten van de geboorte te dragen.', 'Tu reçois de l’argent pour les frais de la naissance.', 'You get money to help with the costs of the birth.'),
    }),
    taak({
      id: 'kinkhoest',
      titel: v('Afspraak kinkhoestvaccin maken', 'Prendre rendez-vous pour le vaccin coqueluche', 'Book your whooping cough vaccine'),
      categorie: 'medisch',
      weekVan: 24,
      weekTot: 32,
      minuten: 10,
      stappen: [
        v('Bel je vroedvrouw, huisarts of gynaecoloog', 'Appelle ta sage-femme, ton médecin ou ton gynécologue', 'Call your midwife, GP or gynaecologist'),
        v('Plan het vaccin tussen week 24 en 32', 'Planifie le vaccin entre la semaine 24 et 32', 'Plan the vaccine between week 24 and 32'),
        v('Vink deze taak af na het vaccin', 'Coche cette tâche après le vaccin', 'Tick off this task after the vaccine'),
      ],
      waarom: v(
        'Je baby krijgt via jou antistoffen en is de eerste maanden beschermd. Nodig bij elke zwangerschap.',
        'Ton bébé reçoit des anticorps par toi et est protégé les premiers mois. Nécessaire à chaque grossesse.',
        'Your baby gets antibodies from you and is protected for the first months. Needed in every pregnancy.',
      ),
      vragen: [
        v('Kan ik het vaccin hier krijgen?', 'Puis-je recevoir le vaccin ici ?', 'Can I get the vaccine here?'),
        v('Moet ik ook een RSV-vaccin nemen?', 'Dois-je aussi prendre un vaccin RSV ?', 'Should I also get an RSV vaccine?'),
        v('Moet mijn partner zich laten vaccineren?', 'Mon partenaire doit-il se faire vacciner ?', 'Should my partner get vaccinated?'),
      ],
      bron: { naam: 'Gezondheid en Wetenschap', url: 'https://www.gezondheidenwetenschap.be/richtlijnen/kinkhoest' },
    }),
    taak({
      id: 'suikertest',
      titel: v('Suikertest (week 24–28)', 'Test du sucre (semaine 24–28)', 'Glucose test (week 24–28)'),
      categorie: 'medisch',
      weekVan: 24,
      weekTot: 28,
      stappen: [
        v('Vraag een voorschrift aan je vroedvrouw of arts', 'Demande une prescription à ta sage-femme ou ton médecin', 'Ask your midwife or doctor for a prescription'),
        v('Ga nuchter naar het labo', 'Va au labo à jeun', 'Go to the lab on an empty stomach'),
        v('Je drinkt een suikerdrankje en geeft bloed', 'Tu bois une boisson sucrée et on te fait une prise de sang', 'You drink a sugary drink and give blood'),
      ],
      waarom: v('Zo vindt je arts zwangerschapsdiabetes op tijd.', 'Ainsi, ton médecin détecte le diabète de grossesse à temps.', 'This way your doctor finds pregnancy diabetes in time.'),
    }),
    taak({
      id: 'verlof',
      titel: v('Datum zwangerschapsverlof doorgeven', 'Communiquer la date du congé de maternité', 'Share your maternity leave date'),
      categorie: 'werk',
      weekVan: 26,
      minuten: 10,
      stappen: [
        v('Kies de startdatum van je verlof', 'Choisis la date de début de ton congé', 'Choose the start date of your leave'),
        v('Geef de datum door aan je werkgever', 'Communique la date à ton employeur', 'Tell your employer the date'),
        v('Stuur een attest naar je ziekenfonds', 'Envoie une attestation à ta mutuelle', 'Send a certificate to your health insurance fund'),
      ],
      waarom: v('Zo loopt je uitkering zonder onderbreking.', 'Ainsi, ton indemnité continue sans interruption.', 'This way your pay continues without a break.'),
    }),
    taak({
      id: 'kraamzorg',
      titel: v('Kraamzorg aanvragen', "Demander l'aide à la maternité", 'Book maternity home care'),
      categorie: 'administratie',
      weekVan: 28,
      minuten: 15,
      stappen: [
        v('Contacteer een dienst voor kraamzorg', "Contacte un service d'aide à la maternité", 'Contact a maternity care service'),
        v('Spreek af hoeveel uren hulp je wil', "Convenez du nombre d'heures d'aide", 'Agree on how many hours of help you want'),
        v('Vraag wat je ziekenfonds terugbetaalt', 'Demande ce que ta mutuelle rembourse', 'Ask what your fund pays back'),
      ],
      waarom: v('Kraamzorg helpt je thuis na de bevalling.', "L'aide à la maternité t'aide à la maison après l'accouchement.", 'Maternity care helps you at home after the birth.'),
    }),
    taak({
      id: 'derde-echo',
      titel: v('Derde echo', 'Troisième échographie', 'Third scan'),
      categorie: 'medisch',
      weekVan: 30,
      weekTot: 32,
      stappen: [
        v('Plan de echo tussen week 30 en 32', "Planifie l'échographie entre la semaine 30 et 32", 'Plan the scan between week 30 and 32'),
        v('Neem je zwangerschapsboekje mee', 'Prends ton carnet de grossesse', 'Bring your pregnancy booklet'),
      ],
      waarom: v('Men kijkt hoe je baby groeit en hoe hij ligt.', 'On regarde comment ton bébé grandit et comment il est placé.', 'They check how your baby is growing and lying.'),
    }),
    taak({
      id: 'ziekenhuistas',
      titel: v('Ziekenhuistas klaarzetten', 'Préparer la valise de maternité', 'Pack your hospital bag'),
      categorie: 'ziekenhuistas',
      weekVan: 34,
      minuten: 30,
      stappen: [
        v('Leg je papieren klaar', 'Prépare tes papiers', 'Get your papers ready'),
        v('Pak kleren in voor jou en je baby', 'Mets des vêtements pour toi et ton bébé', 'Pack clothes for you and your baby'),
        v('Zet de tas bij de deur', 'Pose la valise près de la porte', 'Put the bag by the door'),
      ],
      waarom: v('Dan hoef je niets te zoeken als het zover is.', 'Ainsi, tu ne dois rien chercher le moment venu.', "Then you don't have to look for anything when the time comes."),
    }),
    taak({
      id: 'geboorteverlof',
      titel: v('Geboorteverlof partner plannen', 'Planifier le congé de naissance du partenaire', "Plan your partner's birth leave"),
      categorie: 'werk',
      weekVan: 34,
      minuten: 10,
      stappen: [
        v('Je partner geeft de datum door aan de werkgever', "Ton partenaire communique la date à l'employeur", 'Your partner tells their employer the date'),
        v('Spreek samen af wanneer het verlof begint', 'Décidez ensemble quand le congé commence', 'Agree together when the leave starts'),
      ],
      waarom: v('Zo kan je partner er de eerste weken bij zijn.', 'Ainsi, ton partenaire peut être là les premières semaines.', 'This way your partner can be there in the first weeks.'),
    }),
    taak({
      id: 'streptokokken',
      titel: v('Screening groep B-streptokokken', 'Dépistage du streptocoque B', 'Group B strep screening'),
      categorie: 'medisch',
      weekVan: 36,
      stappen: [
        v('Plan het onderzoek bij je vroedvrouw of gynaecoloog', "Planifie l'examen chez ta sage-femme ou ton gynécologue", 'Plan the test with your midwife or gynaecologist'),
        v('Men neemt een staal met een wattenstaafje', 'On prend un prélèvement avec un coton-tige', 'They take a swab'),
        v('Je hoort het resultaat bij je volgende consultatie', 'Tu reçois le résultat à ta prochaine consultation', 'You get the result at your next visit'),
      ],
      waarom: v(
        'Is de bacterie er, dan krijg je bij de bevalling antibiotica om je baby te beschermen.',
        "Si la bactérie est présente, tu reçois des antibiotiques à l'accouchement pour protéger ton bébé.",
        'If the bacteria is there, you get antibiotics during the birth to protect your baby.',
      ),
    }),
    // Enkel in de checklist (V05): wat in de ziekenhuistas moet.
    taak({
      id: 'tas-papieren',
      titel: v('Identiteitskaart en zwangerschapsboekje', "Carte d'identité et carnet de grossesse", 'ID card and pregnancy booklet'),
      categorie: 'ziekenhuistas',
      weekVan: 34,
      enkelChecklist: true,
    }),
    taak({
      id: 'tas-baby',
      titel: v('Kleren en luiers voor de baby', 'Vêtements et couches pour le bébé', 'Clothes and nappies for the baby'),
      categorie: 'ziekenhuistas',
      weekVan: 34,
      enkelChecklist: true,
    }),
    taak({
      id: 'tas-nacht',
      titel: v('Nachtkleding en pantoffels', 'Vêtements de nuit et pantoufles', 'Nightwear and slippers'),
      categorie: 'ziekenhuistas',
      weekVan: 34,
      enkelChecklist: true,
    }),
  ];
}
