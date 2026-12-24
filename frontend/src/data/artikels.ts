/** Artikels van Info & blogs (V19, V26), met de teksten en bronnen uit het prototype. */
// TODO backend: er is geen endpoint voor artikels. Artikels zonder inhoud tonen we als "Binnenkort".
import { v, type Vertaald } from './vertaald';

export const ARTIKELSOORTEN = ['gezondheid', 'administratie', 'verhalen'] as const;
export type ArtikelSoort = (typeof ARTIKELSOORTEN)[number];

export type Artikel = {
  id: string;
  soort: ArtikelSoort;
  titel: Vertaald;
  /** Wie het schreef of waar de info vandaan komt. */
  bron: string;
  minuten?: number;
  week?: number;
  kort?: Vertaald;
  /** Verzonnen voorbeeld: enkel in de mock tonen. */
  voorbeeld?: boolean;
  /** Ontbreekt = nog niet geschreven. */
  inhoud?: {
    slogan: Vertaald;
    delen: { kop: Vertaald; tekst: Vertaald }[];
    /** Taken uit de tijdlijn die erbij passen. */
    taken: { id: string; titel: Vertaald; uitleg: Vertaald }[];
    bronUrl: string;
    bronUitleg: Vertaald;
  };
};

export const ARTIKELS: Artikel[] = [
  {
    id: 'week-20',
    soort: 'gezondheid',
    week: 20,
    titel: v('Halverwege! Wat gebeurt er in week 20?', 'À mi-chemin ! Que se passe-t-il en semaine 20 ?', 'Halfway! What happens in week 20?'),
    kort: v(
      'Je tweede echo, de eerste schopjes en wat je nu al kan regelen.',
      'Ta deuxième échographie, les premiers coups de pied et ce que tu peux déjà organiser.',
      'Your second ultrasound, the first kicks and what you can already arrange.',
    ),
    bron: 'Gezondheid en Wetenschap',
    inhoud: {
      slogan: v('Je bent halfweg!', 'Tu es à mi-chemin !', "You're halfway!"),
      delen: [
        {
          kop: v('De tweede echo', 'La deuxième échographie', 'The second ultrasound'),
          tekst: v(
            'Rond week 20 krijg je je tweede echo. Daarbij bekijkt men elk orgaansysteem van je baby in detail. Het is een van de drie terugbetaalde echo’s bij een normale zwangerschap.',
            "Vers la semaine 20, tu passes ta deuxième échographie. On y examine en détail chaque système d'organes de ton bébé. C'est l'une des trois échographies remboursées lors d'une grossesse normale.",
            "Around week 20 you have your second ultrasound. Each of your baby's organ systems is checked in detail. It is one of the three reimbursed ultrasounds in a normal pregnancy.",
          ),
        },
      ],
      taken: [
        {
          id: 'kinderopvang',
          titel: v('Kinderopvang zoeken', 'Chercher une crèche', 'Find childcare'),
          uitleg: v('Wachtlijsten zijn lang', "Les listes d'attente sont longues", 'Waiting lists are long'),
        },
        {
          id: 'kinkhoest',
          titel: v('Afspraak kinkhoestvaccin maken', 'Prendre rendez-vous pour le vaccin coqueluche', 'Book your whooping cough vaccine'),
          uitleg: v('Tussen week 24 en 32', 'Entre la semaine 24 et 32', 'Between week 24 and 32'),
        },
      ],
      bronUrl: 'https://www.gezondheidenwetenschap.be/richtlijnen/zwangerschapsbegeleiding',
      bronUitleg: v(
        'richtlijn “Begeleiding van een zwangerschap” (in het Nederlands)',
        'directive « Begeleiding van een zwangerschap » (en néerlandais)',
        'guideline “Begeleiding van een zwangerschap” (in Dutch)',
      ),
    },
  },
  {
    id: 'kinkhoest',
    soort: 'gezondheid',
    titel: v(
      'Het kinkhoestvaccin: waarom elke zwangerschap opnieuw?',
      'Le vaccin coqueluche : pourquoi à chaque grossesse ?',
      'The whooping cough vaccine: why every pregnancy again?',
    ),
    bron: 'Vlaamse overheid',
    minuten: 3,
  },
  {
    id: 'administratie-brussel',
    soort: 'administratie',
    titel: v(
      'Kraamgeld, kraamzorg en verlof in Brussel: de administratie op een rij',
      "Prime de naissance, soins postnatals et congé à Bruxelles : l'essentiel de l'administratif",
      'Birth allowance, maternity care and leave in Brussels: the paperwork in a row',
    ),
    bron: 'Iriscare, Kind en Gezin',
    minuten: 5,
  },
  {
    id: 'gynaecoloog-durven',
    soort: 'verhalen',
    voorbeeld: true,
    titel: v(
      '‘Ik durfde niets te vragen aan mijn gynaecoloog’',
      '« Je n’osais rien demander à mon gynécologue »',
      '‘I didn’t dare ask my gynaecologist anything’',
    ),
    bron: 'Sofie, mama van Lou',
    minuten: 4,
  },
];
