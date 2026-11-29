/* Czech locale — the canonical template. Copy this file and translate the values
   to add a language; register the result on window.KarelLocales and add one
   <script> tag to index.html. Word keys are normalized canonical (Czech, as in
   js/core.js); values are how the word is displayed in this language. */
(window.KarelLocales = window.KarelLocales || {}).cz = {
  name: 'Čeština',
  /* Display forms of canonical words. Czech is canonical, so identity holds
     except where the original program spells a word with diacritics (ULOŽ, NAČTI). */
  words: {
    KROK: 'KROK', VLEVOVBOK: 'VLEVOVBOK', POLOZ: 'POLOZ', ZVEDNI: 'ZVEDNI',
    ZED: 'ZED', ZNACKA: 'ZNACKA', PLNO: 'PLNO', SEVER: 'SEVER', VYCHOD: 'VYCHOD',
    ZAPAD: 'ZAPAD', JIH: 'JIH', NAHODA: 'NAHODA', STISKNUTO: 'STISKNUTO', STISK: 'STISK',
    PRIKAZ: 'PRIKAZ', ZNAMENA: 'ZNAMENA', KDYZ: 'KDYZ', DOKUD: 'DOKUD', OPAKUJ: 'OPAKUJ',
    KRAT: 'KRAT', JE: 'JE', NENI: 'NENI', JINAK: 'JINAK', KONEC: 'KONEC',
    OPRAV: 'OPRAV', KOPENOGRAM: 'KOPENOGRAM', ARCHIV: 'ARCHIV', CHYBA: 'CHYBA',
    ULOZ: 'ULOŽ', NACTI: 'NAČTI', PRIPOJ: 'PRIPOJ', TURBO: 'TURBO', ZVUK: 'ZVUK', NOVE: 'NOVE',
    PRACE: 'PRÁCE', UCENI: 'UČENÍ', MESTO: 'MĚSTO', POMOC: 'POMOC',
  },
  /* Status, message and error sentences. Czech text is canonical; phrases may
     contain '{0}' placeholders for interpolated command or file names. */
  phrases: {},
  /* The five help pages shown in the POMOC mode. */
  help: [
    ['Karel je v rezimu Prace:', 'KROK     krok ve smeru sipky\nVLEVOVBOK otoceni vlevo\nPOLOZ    polozi jednu znacku\nZVEDNI   zvedne jednu znacku\n\nULOZ     stahne slovnik KAR\nNACTI    otevre slovnik KAR\nPRIPOJ   pripoji dalsi slovnik\nTURBO F8 vyssi rychlost\nZVUK  F9 zapne/vypne zvuk\n\nPrikazy lze zadavat mysi nebo\nnapsanim a stiskem Enter.\nZkratka KR. znamena KROK.\n\nShift zrychluje vykonavani.\nEsc prerusi bezici prikaz.\nSlovnik vpravo je abecedni.'],
    ['Karel je v rezimu Uceni:', 'Napis nove jmeno prikazu.\nSkladej jej tlacitky nebo\npomoci prikazoveho radku.\n\nOPRAV     textovy editor\nKOPENOGRAM graficky zapis\nCHYBA     smazani prikazu\nARCHIV    zaznam zmen\n\nOPAKUJ 1 az 255 KRAT\nKDYZ JE/NENI podminka\nDOKUD JE/NENI podminka\n\nKONEC uzavira blok. U KDYZ\nprvni KONEC zacne JINAK.\nDruhy ukonci celou podminku.\nPosledni KONEC ulozi prikaz.\nCHYBA vraci posledni vlozeni.\n\nPrikaz muze volat sam sebe.'],
    ['Karel je v rezimu Mesto:', 'Mesto ma 10 x 12 policek.\nNa policku je zed nebo\n0 az 9 znacek.\n\nVyber nastroj a kresli mysi.\nPrave tlacitko maze.\n\nSipky    posun kurzoru\nZ        zed\nX        smazat\nP        poloz znacku\nU        zvedni znacku\n0 az 9   nastav pocet\nN        nove prazdne mesto\n\nULOZ / F6 stahne mesto MES.\nNACTI / F7 nacte mesto MES.\n\nPo prepnuti do Prace stoji\nKarel na pozici kurzoru.'],
    ['Podminky:', 'ZED      zed pred Karlem\nZNACKA   alespon jedna znacka\nPLNO     devet znacek\nSEVER    smer nahoru\nVYCHOD   smer doprava\nZAPAD    smer doleva\nJIH      smer dolu\nNAHODA   nahodne ano/ne (1:1)\nSTISKNUTO drzis klavesu Ctrl\n\nJE podminku testuje primo.\nNENI podminku obraci.\n\nDOKUD podminku testuje pred\nkazdym opakovanim.\n\nDo zdi ani ven z mesta\nKarel vstoupit nemuze.'],
    ['Karel 97 v prohlizeci:', 'HTML + JavaScript + CSS.\nBez instalace a bez serveru.\n\n45 bitmap pochazi primo\nz puvodniho KAREL.EXE.\n\nPodporovane soubory:\nMES - puvodni mesta\nKAR - puvodni slovniky\nTXT - textovy zapis prikazu\n\nPrace se uklada automaticky\nv tomto prohlizeci.\nULOZ vytvori prenosny soubor.\n\nPuvodni program:\nTomas Kulhanek, 1997\n\nStranky pomoci: PgUp/PgDown.'],
  ],
  /* Text of the HTML chrome outside the canvas (the i panel and dialogs).
     Applied to elements with data-i18n / data-i18n-aria attributes. */
  gui: {
    title: 'Karel 97 — robot v prohlížeči',
    loading: 'Načítám původní grafiku…',
    infoAria: 'Technické informace a nástroje',
    panelAria: 'Technické informace o Karel 97',
    langsAria: 'Jazyk',
    infoTitle: 'KAREL 97 · TECHNICKÉ INFORMACE',
    tech1: 'Statická rekonstrukce původního programu Karel 97 pro MS-DOS (Tomáš Kulhánek, 1997). Grafika pochází přímo z',
    tech2: '; chování je nově naprogramované. Běží bez instalace, serveru a připojení — stačí otevřít index.html.',
    materials: 'Další materiály:',
    linkReadme: 'popis projektu',
    linkReverse: 'reverzní inženýrství',
    linkGallery: 'galerie bitmap',
    sample: 'Načíst původní ukázku',
    reset: 'Nová práce',
    archiveExport: 'Stáhnout archiv',
    speed: 'Rychlost',
    speedAria: 'Rychlost animace',
    keysPrefix: 'Klávesy:',
    kModes: ' režimy ·',
    kSave: ' uložit ·',
    kLoad: ' načíst (Ctrl připojí) ·',
    kTurbo: ' turbo ·',
    kSound: ' zvuk ·',
    kSpaceName: 'mezerník',
    kRun: ' spustit a pauza ·',
    kStop: ' přerušit ·',
    kShift: ' zrychluje běh.',
    filesPrefix: 'Soubory:',
    fMes: ' města,',
    fKar: ' slovníky,',
    fTxt: ' písemný zápis.',
    autosave: 'Práce se automaticky ukládá v tomto prohlížeči.',
    editorTitle: 'Editor příkazů',
    editorIntro: 'PRIKAZ JMENO ZNAMENA … KONEC. Příkazy lze vnořovat i volat rekurzivně. Komentáře začínají #.',
    sourceEditorAria: 'Zdrojový text příkazů',
    close: 'Zavřít',
    cancel: 'Zrušit',
    apply: 'Použít příkazy',
    exportSource: 'Stáhnout text',
    saveCityTitle: 'Uložit město',
    saveDictionaryTitle: 'Uložit slovník',
    saveDescription: 'Soubor lze otevřít i v původním DOS programu.',
    fileName: 'Název souboru',
    download: 'Stáhnout soubor',
    exitTitle: 'Karel má hotovo.',
    exitText: 'Práce je uložená v tomto prohlížeči. Můžeš zavřít tuto stránku nebo pokračovat.',
    exitContinue: 'Pokračovat',
    screenAria: 'Pracovní plocha Karla. F1 pomoc, F2 práce, F3 učení, F4 město.',
    canvasAria: 'Město robota, ovládací tlačítka a slovník příkazů',
    inputAria: 'Příkaz pro Karla',
  },
};
