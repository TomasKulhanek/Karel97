# Pracovní list — Karel 97 (lekce 1–2)

Jméno: ____________________  Datum: ____________  Řada: ____

**Příprava:** otevři `index.html`. Programy lekce 2 načti přes ikonu
**NAČTI (F7)** ze souboru [prikazy-lekce-2.txt](prikazy-lekce-2.txt), nebo je
napiš v režimu UČENÍ (F3) sám. Během práce zvuk zapneš klávesou **F9**.

---

## Úkol 1 — přímé příkazy (lekce 1)

Karel stojí vlevo dole a dívá se k východu. Ve prázdném městě:

1. Spočítej a zapiš, kolik kroků ho dělí od východní zdi: ________
2. Projdi tam přímými příkazy (KROK a Enter). Běžel ti nějaký krok do zdi?
   ano / ne (zaškrtni)

## Úkol 2 — předpověď

Běž do UČENÍ a zadej do editoru (OPRAV):

```text
PRIKAZ KEZDI-SLEPE ZNAMENA OPAKUJ 12 KRAT KROK KONEC KONEC
```

1. Před spuštěním napiš, co se podle tebe stane (kolikátý KROK narazí):
   ________
2. Spusť `KEZDI-SLEPE`. Zaznamenaná hláška: ______________________
3. Spusť ji ještě dvakrát — liší se hlášky? ano / ne
   (Hlášky se **střídají** — Karel si na stejnou chybu stěžuje po svém.)

## Úkol 3 — dvě varianty KEZDI

Doplň chybějící slova v obou variantách a vyzkoušej je:

```text
PRIKAZ KEZDI-SLEPE ZNAMENA ______ 12 ______ KROK KONEC KONEC
PRIKAZ KEZDI-BEZPECNE ZNAMENA OPAKUJ 100 KRAT ______ KONEC KONEC
```

a doplň tělo chráněného kroku:

```text
PRIKAZ JEDEN-KROK ZNAMENA ______ NENI ZED ______ KONEC KONEC
```

1. Která varianta proběhne **bez chyby**, i když zadaný počet nezodpovídá
   vzdálenosti? ______________________
2. Který příkaz ji chrání? ______ (kolikátou otázku dělá?)

## Úkol 4 — RADKA (jedno řada značek)

Doplň tělo a spusť z levého dolního rohu:

```text
PRIKAZ RADKA ZNAMENA ______ ______ DOKUD NENI ZED KROK ______ KONEC KONEC
```

1. Kolik značek položil? ______ (ve městě 10 sloupců)
2. Proč je POLOZ v programu **dvakrát**? ______________________

## Úkol 5 — ZAPLN (jedno políčko plné)

```text
PRIKAZ ZAPLN ZNAMENA KDYZ JE PLNO KONEC JINAK POLOZ ZAPLN KONEC KONEC
```

1. Spusť na prázdném políčku. Kolik značek je teď pod Karlem? ______
2. Kolikrát se program rozhodoval `KDYZ JE PLNO`? ______
3. Co udělá KDYZ na plném políčku (spusť znovu)? ________________
4. Tento příkaz volá **sama sebe** — jak se jmenuje taková technika? ______

## Úkol 6 — šachovnice

Načti `SACH` (v souboru `prikazy-lekce-2.txt`) a spusť z levého dolního rohu.

1. Kolik políček má značku? ______  Kolik jich je prázdných? ______
2. Doplň tělo řady šachovnice:

```text
PRIKAZ SACH-RADKA ZNAMENA POLOZ DOKUD NENI ZED KROK ______ NENI ZED KROK ______ KONEC KONEC KONEC
```

3. Proč Karel nenarazí do zdi na konci řady? ______________________

## Úkol 7 (bonus) — náhoda není vzor

```text
PRIKAZ NAHODNE ZNAMENA DOKUD NENI ZED KDYZ JE NAHODA POLOZ KONEC KROK KONEC KONEC
```

Spusť ve **prázdném městě**. Pokládal Karel značky přesně na šachovnicová
políčka? ________________ Nakresli vzniklý vzor:

```text
. . . . . . . . . .          (označ X tam, kde leží značka
. . . . . . . . . .           po spuštění — výsledek je jiný
. . . . . . . . . .           při každém spuštění!)
```

**Mysli dál:** proč SACH funguje, ale NAHODNE ne? ______________________

---

## Řešení pro učitele

- **Úkol 1:** 9 kroků; desátý KROK narazí.
- **Úkol 2:** hláška se střídá (*Narazil jsem.* / *Bum to bolí.* / *Au, tady je zeď.* /
  *Naběhl jsem do zdi.* / *To tam neprojdu.*), běh se přeruší chybou.
- **Úkol 3:** `OPAKUJ…KRAT`; `JEDEN-KROK`; `KDYZ` — chrání ho KDYZ: před každým
  krokem se zeptá, zda před ním není zeď.
- **Úkol 4:** `POLOZ DOKUD NENI ZED KROK POLOZ`; 10 značek; první POLOZ pro 1.
  políčko, druhý pro všechna další.
- **Úkol 5:** 9 značek; KDYZ se rozhodne 10× (9× „polož", 10. „hotovo");
  na plném políčku nedělá nic; rekurze.
- **Úkol 6:** 60 značených, 60 prázdných; doplnit `KDYZ` a `POLOZ`;
  na konci řady vnořený KDYZ druhý krok přeskakuje, když přede ním stojí zeď.
- **Úkol 7:** ne — pokládá náhodně na polovinu políček, pokaždé jinak;
  SACH funguje, protože řady jsou sudou šírkou a Karel střídá směr, takže
  rozestupy samy od sebe střídají sudý a lichý sloupec.
- Bonusové řešení domácího programu `KOLECKO` (obejde okraj a vrátí se na start):

```text
PRIKAZ KOLECKO ZNAMENA DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK KONEC
```

- Přehozená šachovnice:

```text
PRIKAZ SACH-OPAC ZNAMENA DOKUD NENI ZED KROK POLOZ KDYZ NENI ZED KROK KONEC KONEC KONEC
```

  (spouští se stejným kostrou jako SACH; značky leží tam, kde je
  „sloupec + řada" sudé)
