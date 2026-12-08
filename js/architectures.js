/* KVANT built-in cities: architecture text blocks (see parseArchitecture in quantum.js).
   Every entry is also a loadable example file. No browser APIs. */
(function (root) {
  'use strict';
  const LABORATOR = `NAZEV: LABORATOR
POPIS: Tri sousedni qubity v rade: nejmensi model, ve kterem lze vyzkouset superpozici a provazani; nezna sum ani chyby.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: D6 VYCHOD
MAPA:
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . Q Q Q . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const RADA = `NAZEV: RADA
POPIS: Dvanact qubitu v jedne rade, kazdy jen se sousedy; zjednodusuje skutecny retezec tim, ze qubity nelze presouvat.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: E1 JIH
MAPA:
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
. . . . Q . . . . .
`;
  const VLQ = `NAZEV: VLQ
POPIS: Kvantovy pocitac VLQ v Ostrave: 24 qubitu kolem jednoho rezonatoru.
SPOJENI: REZONATOR
PRESOUVANI: JEDEN
KAREL: E12 SEVER
MAPA:
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
`;
  const MRIZKA = `NAZEV: MRIZKA
POPIS: Mrizka 10 x 12 qubitu, kazdy se sousedy ve ctyrech smerech; je to zjednoduseny model cipu, bez sumu a bez presouvani.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: A12 SEVER
MAPA:
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
Q Q Q Q Q Q Q Q Q Q
`;
  const PETKA = `NAZEV: PETKA
POPIS: Pet qubitu do krize: jeden uprostred a ctyri kolem nej; maly cip prvnich pocitacu pro verejnost, bez sumu a bez presouvani.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: C6 VYCHOD
MAPA:
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . Q . . . . .
. . . Q Q Q . . . .
. . . . Q . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const KRUH = `NAZEV: KRUH
POPIS: Uzavreny kruh 16 qubitu, kazdy jen se dvema sousedy; ukazuje dve cesty kolem, kratsi setri vymeny. Zjednodusuje sum a presouvani.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: B4 VYCHOD
MAPA:
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . Q Q Q Q Q . . .
. . Q . . . Q . . .
. . Q . . . Q . . .
. . Q . . . Q . . .
. . Q Q Q Q Q . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const OPRAVA = `NAZEV: OPRAVA
POPIS: Sachovnice 5 x 5, kde se strida datovy qubit (Q) a pomocny (P): zaplata kodu pro opravu chyb. Zatim jen rozlozeni, oprava chyb se neuci.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: B4 VYCHOD
MAPA:
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . Q P Q P Q . . .
. . P Q P Q P . . .
. . Q P Q P Q . . .
. . P Q P Q P . . .
. . Q P Q P Q . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const CTVEREC = `NAZEV: CTVEREC
POPIS: Blok 6 x 9 qubitu, kazdy se sousedy ve ctyrech smerech; model ctvercovych cipu teto velikosti, bez sumu a bez presouvani.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: B2 VYCHOD
MAPA:
. . . . . . . . . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . Q Q Q Q Q Q . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const PLAST = `NAZEV: PLAST
POPIS: Ridka mrizka 73 qubitu, vetsinou se dvema nebo tremi sousedy, konce radu jen s jednim; zjednoduseny model cipu s tezkym sestiuhelnikem, bez sumu a bez presouvani.
SPOJENI: SOUSEDE
PRESOUVANI: NE
KAREL: A12 SEVER
MAPA:
Q Q Q Q Q Q Q Q Q Q
Q . . . Q . . . Q .
Q Q Q Q Q Q Q Q Q Q
. . Q . . . Q . . .
Q Q Q Q Q Q Q Q Q Q
Q . . . Q . . . Q .
Q Q Q Q Q Q Q Q Q Q
. . Q . . . Q . . .
Q Q Q Q Q Q Q Q Q Q
Q . . . Q . . . Q .
Q Q Q Q Q Q Q Q Q Q
. . . . . . . . . .
`;
  const IONTY = `NAZEV: IONTY
POPIS: Dve rady po deseti qubitech v jedne pasti; kazdy qubit lze prenest primo k jinemu a provazat. Skutecne stroje presouvaji mnoho iontu najednou, Karel jen jeden.
SPOJENI: VSUDE
PRESOUVANI: VOLNE
KAREL: A6 VYCHOD
MAPA:
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
Q Q Q Q Q Q Q Q Q Q
. . . . . . . . . .
Q Q Q Q Q Q Q Q Q Q
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const DRAHA = `NAZEV: DRAHA
POPIS: Qubity zaparkovane na uzavrene draze s jednou malou branou: PROVAZ funguje jen v ni, qubity se tam nosi a zpet. Skutecne stroje voze mnoho iontu najednou, Karel jen jeden.
SPOJENI: ZONA
PRESOUVANI: VOLNE
KAREL: D5 SEVER
MAPA:
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . Q Q Q Q Q Q . .
. . Q . Z Z . Q . .
. . Q . . . . Q . .
. . Q Q Q Q Q Q . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
. . . . . . . . . .
`;
  const ATOMY = `NAZEV: ATOMY
POPIS: Zasobnik 60 qubitu vedle brany 2 x 2: qubity se prenaseji mezi nimi. Skutecne stroje presouvaji mnoho atomu najednou, Karel jen jeden.
SPOJENI: ZONA
PRESOUVANI: VOLNE
KAREL: G6 VYCHOD
MAPA:
. . . . . . . . . .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . Z Z .
Q Q Q Q Q Q . Z Z .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . . . .
Q Q Q Q Q Q . . . .
. . . . . . . . . .
`;
  const api = { ORDER: ['LABORATOR', 'PETKA', 'RADA', 'KRUH', 'VLQ', 'OPRAVA', 'CTVEREC', 'PLAST', 'MRIZKA', 'IONTY', 'DRAHA', 'ATOMY'],
    LABORATOR, PETKA, RADA, KRUH, VLQ, OPRAVA, CTVEREC, PLAST, MRIZKA, IONTY, DRAHA, ATOMY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KarelArchitectures = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
