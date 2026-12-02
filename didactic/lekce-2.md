# Lekce 2 — Nové příkazy, KDYZ, DOKUD a OPAKUJ

**Cíl lekce:** student si vytvoří vlastní příkaz, rozdíl mezi **jednorázovou
podmínkou (KDYZ)** a **opakovanou podmínkou (DOKUD)** a umí použít počítanou
smyčku **OPAKUJ**. Vše si ověří na úkolech: dojdi ke zdi, naplň políčko,
naplň řadu, naplň celé město a nakresli šachovnici.

**Pomůcky:** `index.html`, programy z [prikazy-lekce-2.txt](prikazy-lekce-2.txt)
(možnost načíst přes NAČTI / F7).

---

## 1. Režim UČENÍ (F3) — nový příkaz

V režimu UČENÍ se nové příkazy **skládají z příkazů, které Karel už zná**:

```text
PRIKAZ JMENO ZNAMENA
  ...tělo...
KONEC
```

- Jméno: písmena, číslice, `-` nebo `_` (nesmí kolidovat s vyhrazenými slovy).
- Tělo: přímé příkazy z lekce 1 i **nově naučené** příkazy.
- Kliknutí na příkaz ve slovníku spustí jeho celé tělo.

Písemný zápis upravíš tlačítkem **OPRAV** → textový editor → **Použít příkazy**.
Nejrychlejší cesta na lekci: načti [prikazy-lekce-2.txt](prikazy-lekce-2.txt).

## 2. Tři řídicí konstrukce

| | KDYZ | DOKUD | OPAKUJ |
| --- | --- | --- | --- |
| co dělá | jednou se zeptá a udělá | opakuje, **dokud** platí | udělá **pevný počet** opakování |
| podmínka | JE / NENI + podmínka | JE / NENI + podmínka | číslo 1–255 |
| kdy skončí | okamžitě | když podmínka přestane platit | po odečtení všech opakování |
| nebezpečí | chybí KONEC | nekonečná smyčka | narazí, když počet neodpovídá |

Podmínky: **ZED** (zeď přede mnou), **ZNACKA** (značka pod mnou),
**PLNO** (9 značek pod mnou), **SEVER / VYCHOD / ZAPAD / JIH** (směr),
**NAHODA** (náhodně ano/ne), **STISKNUTO** (držíš Ctrl).

## 3. Úkol 1 — KEZDI (dojdi ke zdi), tři varianty

### a) slepá varianta — počítám kroky

```text
PRIKAZ KEZDI-SLEPE ZNAMENA OPAKUJ 12 KRAT KROK KONEC KONEC
```

Ve prázdném městě je od rohu **9 kroků** ke zdi. Tedy 12. krok narazí
a běh se přeruší chybou. Zkus i `OPAKUJ 9 KRAT KROK` — projde přesně.

### b) pojistka — KDYZ uvnitř OPAKUJ

```text
PRIKAZ JEDEN-KROK ZNAMENA KDYZ NENI ZED KROK KONEC KONEC
PRIKAZ KEZDI-BEZPECNE ZNAMENA OPAKUJ 100 KRAT JEDEN-KROK KONEC KONEC
```

Zde se **KDYZ dotazuje před každým krokem** — na 100 opakování Karel projde
9 kroků a dalších 91 krát se „jenom zeptá". **Bez chyby.**

### c) čistá varianta — DOKUD

```text
PRIKAZ KEZDI ZNAMENA DOKUD NENI ZED KROK KONEC KONEC
```

**DOKUD** = stejná myšlenka jako b), ale přehledněji: opakuje, dokud platí.
> KDYZ + počítané opakování ≈ DOKUD. DOKUD je právě zkratka za to.

## 4. Úkol 2 — ZAPLN (naplň políčko značkami)

Na jednom políčku je místo pro **9 značek**:

```text
PRIKAZ ZAPLN-OPAKUJ ZNAMENA OPAKUJ 9 KRAT POLOZ KONEC KONEC
```

A elegantní rekurzivní varianta (vybírá KDYZ → JINAK → volá sama sebe):

```text
PRIKAZ ZAPLN ZNAMENA KDYZ JE PLNO KONEC JINAK POLOZ ZAPLN KONEC KONEC
```

- `KDYZ JE PLNO` — jestli pod mnou je už všech 9, **nedělá nic**.
- Jinak **POLOZ** jednu a **volá sebe** → rekurze (jádro ji ohraničí na 1 280 vrstev).

> Otázka na studenty: kolikrát se provede `KDYZ JE PLNO`? (9× položení,
> 10. KDYZ rozhodne „hotovo".)

## 5. Úkol 3 — RADKA (naplň řadu)

```text
PRIKAZ RADKA ZNAMENA POLOZ DOKUD NENI ZED KROK POLOZ KONEC KONEC
```

Od levého dolního rohu vyplní **celých 10 políček** (1 značka každá) a
**bez chyby** skončí u zdi. Všimni si: `POLOZ` je **před smyčkou** (1. políčko)
a zároveň **v těle** (každé další). Proč je nutné obě?

## 6. Úkol 4 — PLNY (naplň prázdné město)

Had, který zaplní celé město po řadách (12 řad, střídavě doprava a doleva):

```text
PRIKAZ VZ-E ZNAMENA VLEVOVBOK KROK VLEVOVBOK KONEC
PRIKAZ VZ-W ZNAMENA VLEVOVBOK VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK KONEC
PRIKAZ PLNY ZNAMENA OPAKUJ 5 KRAT RADKA VZ-E RADKA VZ-W KONEC RADKA VZ-E RADKA KONEC
```

- `VZ-E` — na východní zdi: otoč na sever, krok nahoru, otoč na západ (vlevo).
- `VZ-W` — na západní zdi: vlevo je jih, proto **tři** VLEVO VBOK → sever,
  krok nahoru → a tři VLEVO VBOK → východ.
- `RADKA` směr nerozlišuje — krok a položení fungují v jakémkoli směru.
- Ověřeno: 120 políček × 1 značka, žádná chyba.

> Otázka: proč střídání `VZ-E` a `VZ-W`? (Po liché řadě stojí Karel u východní
> stěny, po sudé u západní — otočení doprava udělá z VLEVOVBOK tři krát.)

## 7. Úkol 5 — SACH (šachovnice)

```text
PRIKAZ SACH-RADKA ZNAMENA POLOZ DOKUD NENI ZED KROK KDYZ NENI ZED KROK POLOZ KONEC KONEC KONEC
PRIKAZ SACH ZNAMENA OPAKUJ 5 KRAT SACH-RADKA VZ-E SACH-RADKA VZ-W KONEC SACH-RADKA VZ-E SACH-RADKA KONEC
```

`SACH-RADKA` pokládá značku **na každé druhé políčko** vnořeným KDYZ — na konci
řady druhý krok přeskakuje a nevstoupí do zdi. Výsledkem je **šachovnice**:
60 značených a 60 prázdných políček — značky leží tam, kde je „sloupec + řada" liché.

- **Proč to funguje?** Řada má sudou šířku (10) a směry se střídají — počáteční
  sloupec každé řady se tak sám od sebe střídá mezi sudým a lichým.
  Karlovi stačí „krok, krok, polož".
- **Experiment:** `PRIKAZ NAHODNE ZNAMENA DOKUD NENI ZED KDYZ JE NAHODA POLOZ KONEC KROK KONEC KONEC`
  — Karel pokládá značky **náhodně** (~polovina). Výsledek vypadá chaoticky —
  náhoda **není** šachovnice.
- **Přemýšlej dál:** co by se stalo, kdyby řady měly lichou šířku? (Vyzkoušej na
  městě s vhodnou vnitřní zdí.) Šachovnice se rozhází — protože směry už nestřídají
  sudý a lichý sloupec. I proto je v programu důležitá šířka 10.

## 8. Shrnutí

- Nový příkaz = pojmenované tělo z příkazů, které už Karel zná.
- **KDYZ** = jedna otázka; **DOKUD** = otázka po každém kole; **OPAKUJ** = pevný počet kol.
- Přímé počítání kroků funguje, jen když znáš vzdálenost — **DOKUD** je spolehlivé.
- Chyby Karla jsou vtipné a střídají se: *Narazil jsem.*, *Bum to bolí.*,
  *Už mě to nebaví…* — zkuste se setkat se všemi!

## 9. Domácí úkol

1. Napiš `PRIKAZ KOLECKO ZNAMENA ...` — Karel obejde celé město podél zdí
   (nápověda: čtyři rovné úseky, mezi nimi VLEVOVBOK; každou úseku ukonči DOKUD).
2. Uprav `SACH-RADKA` tak, aby značky stály na opačné polovině políček
   (přehozená šachovnice). Nápověda: žádný POLOZ před smyčkou; uvnitř těla
   nejprve KROK s POLOZ a skok odskočí až poté. Řešení ověř experimentem.
