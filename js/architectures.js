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
  const api = { ORDER: ['LABORATOR', 'RADA', 'VLQ', 'MRIZKA'], LABORATOR, RADA, VLQ, MRIZKA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KarelArchitectures = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
