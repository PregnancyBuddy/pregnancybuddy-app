/** Demodata voor het beheer, zoals in het prototype. Alles is verzonnen: geen adressen of gezondheidsgegevens van mama's. */

import type { BeheerData } from '@/services/beheerder';

export const mockBeheerData: BeheerData = {
  erkenningen: [
    { id: 'e1', naam: 'Lina', vzw: 'Partner-vzw A', aangemeld: '2026-11-26', bijVzwBevestigd: false, status: 'in_afwachting' },
    { id: 'e2', naam: 'Tom', vzw: 'Partner-vzw A', aangemeld: '2026-11-27', bijVzwBevestigd: false, status: 'in_afwachting' },
    { id: 'e3', naam: 'Fatima', vzw: 'Partner-vzw B', aangemeld: '2026-12-02', bijVzwBevestigd: false, status: 'in_afwachting' },
    { id: 'e4', naam: 'Jonas', vzw: 'Partner-vzw B', aangemeld: '2026-12-05', bijVzwBevestigd: false, status: 'in_afwachting' },
  ],
  meldingen: [
    { id: 'm1', onderwerp: 'buddy', titel: 'Buddy kwam niet', soortHulp: 'Begeleiding', buddy: 'Tom (Elsene)', toelichting: 'Tweede no-show in een maand.', gemeldDoor: null, datum: '2026-11-12', dringend: false, status: 'open' },
    { id: 'm2', onderwerp: 'buddy', titel: 'Voelde zich niet veilig', soortHulp: 'Boodschappen', buddy: 'Karim (Schaarbeek)', toelichting: 'De mama voelde zich niet op haar gemak tijdens de hulpbeurt.', gemeldDoor: null, datum: '2026-11-20', dringend: true, status: 'open' },
    { id: 'm3', onderwerp: 'taak', titel: 'Info klopt niet', taakId: 't4', toelichting: 'De week klopt niet. Mijn vroedvrouw zegt tussen week 24 en 32.', gemeldDoor: null, datum: '2026-11-25', dringend: false, status: 'open' },
  ],
  taken: [
    { id: 't1', titel: 'Eerste echo', categorie: 'Medisch', weekVan: 11, weekTot: 13, gewest: 'Heel België', uitleg: 'Maak een afspraak voor je eerste echo.', bron: 'Gezondheid en Wetenschap', nagekekenOp: '2026-11-12', status: 'nagekeken', actief: true },
    { id: 't2', titel: 'Zwangerschap melden aan ziekenfonds', categorie: 'Administratie', weekVan: 8, weekTot: 12, gewest: 'Heel België', uitleg: 'Laat je ziekenfonds weten dat je zwanger bent.', bron: 'Kind en Gezin', nagekekenOp: '2026-11-12', status: 'nagekeken', actief: true },
    { id: 't3', titel: 'Startbedrag aanvragen (regels 2027)', categorie: 'Administratie', weekVan: 22, weekTot: 30, gewest: 'Vlaanderen', uitleg: 'Vraag het startbedrag aan bij je uitbetaler van het Groeipakket.', bron: 'Vlaanderen.be', nagekekenOp: null, status: 'concept', actief: true },
    { id: 't4', titel: 'Kinkhoestvaccin', categorie: 'Medisch', weekVan: 24, weekTot: 32, gewest: 'Heel België', uitleg: 'Via het vaccin geef je antistoffen door aan je baby. Laat je elke zwangerschap opnieuw vaccineren.', bron: 'Vlaamse overheid', nagekekenOp: null, status: 'concept', actief: true },
    { id: 't5', titel: 'Suikertest', categorie: 'Medisch', weekVan: 24, weekTot: 28, gewest: 'Heel België', uitleg: 'Vraag je vroedvrouw of arts naar de suikertest.', bron: 'Gezondheid en Wetenschap', nagekekenOp: '2026-11-12', status: 'nagekeken', actief: true },
    { id: 't6', titel: 'Datum zwangerschapsverlof doorgeven', categorie: 'Werk en verlof', weekVan: 26, weekTot: 33, gewest: 'Heel België', uitleg: 'Spreek met je werkgever af wanneer je verlof begint.', bron: 'Kind en Gezin', nagekekenOp: null, status: 'concept', actief: true },
    { id: 't7', titel: 'Ziekenhuistas klaarzetten', categorie: 'Ziekenhuistas', weekVan: 34, weekTot: 36, gewest: 'Heel België', uitleg: 'Zet je tas op tijd klaar, met spullen voor jou en je baby.', bron: 'Kind en Gezin', nagekekenOp: '2026-11-20', status: 'nagekeken', actief: true },
  ],
  hulpaanvragen: [
    { id: 'h1', datum: '2026-12-10', soortHulp: 'Boodschappen', gemeente: 'Anderlecht', buddy: 'Youssef', status: 'aanvaard' },
    { id: 'h2', datum: '2026-12-19', soortHulp: 'Poetsen', gemeente: 'Anderlecht', buddy: null, status: 'open' },
    { id: 'h3', datum: '2026-12-14', soortHulp: 'Begeleiding', gemeente: 'Elsene', buddy: null, status: 'open' },
    { id: 'h4', datum: '2026-12-09', soortHulp: 'Boodschappen', gemeente: 'Schaarbeek', buddy: 'Fatima', status: 'aanvaard' },
    { id: 'h5', datum: '2026-12-21', soortHulp: 'Poetsen', gemeente: 'Elsene', buddy: 'Youssef', status: 'aanvaard' },
    { id: 'h6', datum: '2026-12-22', soortHulp: 'Boodschappen', gemeente: 'Schaarbeek', buddy: 'Amina', status: 'aanvaard' },
    { id: 'h7', datum: '2026-12-23', soortHulp: 'Begeleiding', gemeente: 'Anderlecht', buddy: 'Amina', status: 'aanvaard' },
    { id: 'h8', datum: '2026-11-17', soortHulp: 'Begeleiding', gemeente: 'Anderlecht', buddy: 'Lina', status: 'voltooid' },
    { id: 'h9', datum: '2026-11-12', soortHulp: 'Begeleiding', gemeente: 'Elsene', buddy: 'Tom', status: 'no_show' },
  ],
  statistieken: {
    actieveMamas: 128,
    nieuweMamasDezeMaand: 12,
    erkendeBuddys: 46,
    nieuweBuddysDezeMaand: 5,
    // 8 weken, samen 119 aanvragen: hetzelfde totaal als in soortHulp.
    aanvragenPerWeek: [
      { week: 43, aantal: 9 },
      { week: 44, aantal: 12 },
      { week: 45, aantal: 10 },
      { week: 46, aantal: 15 },
      { week: 47, aantal: 14 },
      { week: 48, aantal: 19 },
      { week: 49, aantal: 17 },
      { week: 50, aantal: 23 },
    ],
    soortHulp: [
      { soort: 'Boodschappen', aantal: 55 },
      { soort: 'Begeleiding', aantal: 38 },
      { soort: 'Poetsen', aantal: 26 },
    ],
  },
  activiteit: [
    { id: 'a1', datum: '2026-12-05', wie: 'Jonas', actie: 'Meldde zich aan als buddy', over: 'Partner-vzw B' },
    { id: 'a2', datum: '2026-12-02', wie: 'Fatima', actie: 'Meldde zich aan als buddy', over: 'Partner-vzw B' },
    { id: 'a3', datum: '2026-11-25', wie: 'Een mama', actie: 'Meldde "Info klopt niet"', over: 'Taak: Kinkhoestvaccin' },
    { id: 'a4', datum: '2026-11-20', wie: 'Vroedvrouw', actie: 'Keek een taak na', over: 'Ziekenhuistas klaarzetten' },
  ],
};
