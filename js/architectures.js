/* KVANT built-in cities: architecture text blocks (see parseArchitecture in quantum.js).
   Every entry is also a loadable example file. No browser APIs. */
(function (root) {
  'use strict';
  const LABORATOR = `NAZEV: LABORATOR
POPIS: Tři sousední qubity v řadě: nejmenší model, ve kterém lze vyzkoušet superpozici a provázání; nezná šum ani chyby.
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
POPIS: Dvanáct qubitů v jedné řadě, každý jen se sousedy; zjednodušuje skutečný řetězec tím, že qubity nelze přesouvat.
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
POPIS: Kvantový počítač VLQ v Ostravě: 24 qubitů kolem jednoho rezonátoru. Třída uprostřed je rezonátor, jeden společný qubit R, přes který lze provázat libovolné dva domy; zjednodušuje skutečný stroj tím, že rezonátor je obyčejný qubit a stavy qubitů se do něj nepřesouvají.
SPOJENI: REZONATOR
PRESOUVANI: NE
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
POPIS: Mřížka 10 x 12 qubitů, každý se sousedy ve čtyřech směrech; je to zjednodušený model čipu, bez šumu a bez přesouvání.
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
POPIS: Pět qubitů do kříže: jeden uprostřed a čtyři kolem něj; malý čip prvních počítačů pro veřejnost, bez šumu a bez přesouvání.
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
POPIS: Uzavřený kruh 16 qubitů, každý jen se dvěma sousedy; ukazuje dvě cesty kolem, kratší šetří výměny. Zjednodušuje šum a přesouvání.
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
POPIS: Šachovnice 5 x 5, kde se střídá datový qubit (Q) a pomocný (P): záplata kódu pro opravu chyb. Zatím jen rozložení, oprava chyb se neučí.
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
POPIS: Blok 6 x 9 qubitů, každý se sousedy ve čtyřech směrech; model čtvercových čipů této velikosti, bez šumu a bez přesouvání.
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
POPIS: Řídká mřížka 73 qubitů, většinou se dvěma nebo třemi sousedy, konce řad jen s jedním; zjednodušený model čipu s těžkým šestiúhelníkem, bez šumu a bez přesouvání.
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
POPIS: Dvě řady po deseti qubitech v jedné pasti; každý qubit lze přenést přímo k jinému a provázat. Skutečné stroje přesouvají mnoho iontů najednou, Karel jen jeden.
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
POPIS: Qubity zaparkované na uzavřené dráze s jednou malou bránou: PROVAZ funguje jen v ní, qubity se tam nosí a zpět. Skutečné stroje vozí mnoho iontů najednou, Karel jen jeden.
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
POPIS: Zásobník 60 qubitů vedle brány 2 x 2: qubity se přenášejí mezi nimi. Skutečné stroje přesouvají mnoho atomů najednou, Karel jen jeden.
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
