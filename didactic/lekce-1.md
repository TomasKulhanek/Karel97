# Lekce 1 — První kroky s Karlem (přímé příkazy)

**Cíl lekce:** student spustí aplikaci, ovládá Karla přímými příkazy z klávesnice,
myši a příkazové řádky, rozumí městu 10×12 a ví, co se stane, když Karel narazí do zdi.

**Pomůcky:** prohlížeč (Chrome, Edge, Firefox, Brave — aplikace běží bez serveru),
soubor `index.html` z projektu, promítačka.

---

## 1. Karel a jeho město

Karel je robot v městečku o **10 sloupcích × 12 řadách**. V každém políčku může být
**zeď** nebo **0 až 9 značek**. Město je ohraničené zdí ze všech stran — ven z něj
Karel nemůže.

- Karel stojí vlevo dole a dívá se **k východu** (doprava).
- Zdi se kreslí v režimu **MĚSTO (F4)** — myší nebo klávesami Z (zeď) a X (smazat).
- Značky pokládá příkazem **POLOZ** a zvedá příkazem **ZVEDNI**; na políčku jich
  může stát **nejvýše 9**.

## 2. Čtyři režimy aplikace

| Režim | Klávesa | K čemu slouží |
| --- | --- | --- |
| POMOC | F1 | nápověda (stránky listuješ PgUp/PgDn) |
| **PRÁCE** | **F2** | řízení Karla příkazy |
| UČENÍ | F3 | skládání nových příkazů (lekce 2) |
| MĚSTO | F4 | kreslení zdí a značek |

V pravém dolním rohu je ikonka **(i)** — technické informace, test hlasu a nástroje
webu. Skryje se při jakémkoli kliku nebo klávese.

## 3. Čtyři přímé příkazy

| Příkaz | Karel udělá | Klikni na ikonu | Napiš |
| --- | --- | --- | --- |
| **KROK** | krok vpřed (ke zdi nemůže) | žlutý robot | `KROK` (zkratka `KR.`) |
| **VLEVO VBOK** | otočka 90° doleva | žlutá šipka | `VLEVOVBOK` |
| **POLOZ** | položí jednu značku | šipka dolů | `POLOZ` |
| **ZVEDNI** | zvedne jednu značku | šipka nahoru | `ZVEDNI` |

Příkaz se dá zadat **kliknutím na ikonu** na obrazovce, nebo **napsat do řádky**
vpravo dole a potvrdit **Enterem**. Při provádění se Karel pohybuje animovaně;
**Shift** zrychlí, **Esc** přeruší.

## 4. Chyba? Karel si stěžuje!

Když Karel narazí do zdi, příkaz se neprovede a Karel **protestuje**. Hláška se
přitom střídá — stejné situaci odpovídají různé texty
(například u nárazu: *Narazil jsem.* / *Bum to bolí.* / *Au, tady je zeď.* …).
Zapnutý **zvuk (F9)** znamená, že Karel hlášky i **vysloví hlasem**.

> Diskuse ve výuce: počítač je přesný, ale programátor si texty může
> zpestřit. Proč je dobré, že hlášky nejsou všechny stejné?

## 5. Cvičení — přímými příkazy

1. **Spočítej, kolik kroků** je Karlovi ke východní zdi, když stojí vlevo dole a
   dívá se doprava. Napiš odpověď: ____ kroků.
2. Proveď tolik kroků na klávesnici/myší. Stojí Karel u zdi?
3. Přidej **jeden krok víc** — co se stane? Zapiš zprávu, kterou Karla vyslechneš:
   ________________
4. Polož **devět značek** na jedno políčko. Kolikátý POLOZ selhal a proč?

## 6. Domácí úkol

- Nauč se 4 přímé příkazy a jejich psanou formu.
- V MĚSTU nakresli tři zděné bariéry a projdi okolo nich.
- Přemýšlej: kdyby měl Karel projet celou řadu od zdi ke zdi, kolikrát by
  musel stisknout KROK? Bylo by to spolehlivé i v jiném městě?
