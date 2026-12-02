# Karel 97 — didaktické materiály / didactic materials

Prohlížečová rekonstrukce Karel 97 (Tomáš Kulhánek, 1997) jako učební pomůcka.
Browser reconstruction of Karel 97 (Tomáš Kulhánek, 1997) as a teaching tool.

## Lekce / lessons

| Lekce / lesson | Téma / topic | Soubor / file |
| --- | --- | --- |
| 1 (CZ) | První kroky — přímé příkazy | [lekce-1.md](lekce-1.md) |
| 1 (EN) | First steps — direct commands | [lecture-1.md](lecture-1.md) |
| 2 (CZ) | Nové příkazy, KDYZ, DOKUD, OPAKUJ | [lekce-2.md](lekce-2.md) |
| 2 (EN) | New commands, KDYZ/IF, DOKUD/WHILe, OPAKUJ/REPEAT | [lecture-2.md](lecture-2.md) |
| List (CZ) | Pracovní list pro studenty | [pracovni-list.md](pracovni-list.md) |
| Sheet (EN) | Working sheet for students | [worksheet.md](worksheet.md) |

## Materiály pro lekci 2 / materials for lesson 2

- [prikazy-lekce-2.txt](prikazy-lekce-2.txt) — všechny programy lekce 2 v jednom souboru; načti je přes **NAČTI / F7** v aplikaci (slovník .KAR zdrojový zápis .TXT se načítá přímo). Všechny programy jsou ověřené (plánovaný chování i okraje města).
- All lesson-2 programs in one loadable file; use **LOAD / F7** in the app. Every program is verified against the engine ( behaviour and town borders).

## Jak otevřít / how to open

1. Otevři `index.html` přímo v prohlížeči (bez serveru a bez účtu) / open `index.html` directly, no server or account.
2. Jazyk rozhraní a příkazů se přepíná v rohu ikonou **(i)** → `cz` / `en`.
3. Programy se píší v režimu **UČENÍ / F3** (tlačítko **OPRAV** otevře textový editor celého slovníku) nebo se načtou souborem **NAČTI / F7**.
4. Práce se ukládá automaticky v prohlížeči; **ULOŽ / F6** vyexportuje přenosný soubor.

## Pro učitele / for teachers

- Každý program v materiálech byl spuštěn na skutečném jádru aplikace (město 10×12, okraje ověřeny).
- Chybové hlášky Karla se **náhodně střídají** (Narazil jsem. / Bum to bolí. / …) — využij je k diskusi, že počítač reaguje na stejnou situaci variabilně.
- Karel 97 rozpozná soubory `.MES` (město) a `.KAR` (slovník) i v původním DOS programu — hodinu lze kombinovat s historickým softwarem.
- Every program was executed against the real engine (10×12 town, borders verified).
- Karel's error messages **rotate randomly** — use that in class discussion.
- The app still exports/imports files compatible with the original 1997 DOS program.
