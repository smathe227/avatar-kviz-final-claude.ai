# AGENTS.md — Avatar tréningový kvíz

Pokyny pre agentov (Codex CLI, Claude Code a podobne), ktorí pracujú v tomto
repozitári. Čítaj to skôr, než začneš čokoľvek meniť.

## Čo to je

Vzdelávací kvíz pre šesťročné dieťa — matematika, všeobecný prehľad a film
Avatar. Beží ako PWA (dá sa nainštalovať na telefón), celý v slovenčine, s
hlasovým čítaním otázok aj hlasovým odpovedaním.

**Cieľová používateľka je dieťa.** To je najdôležitejší kontext pre každé
rozhodnutie: veľké tlačidlá, žiadne trestanie za chybu, žiadna akcia bez
potvrdenia, texty jednoduché a v ženskom rode (appka oslovuje dievča).

## Rýchly štart

Žiadny build, žiadne závislosti, žiadny `package.json`, žiadne testy.

```bash
python3 -m http.server 8000
# potom http://localhost:8000
```

Cez `file://` to **nefunguje** — service worker aj `localStorage` potrebujú
skutočný origin. Nasadzuje sa cez GitHub Pages z vetvy `main`; push do `main`
je nasadenie.

## Mapa súborov

| Súbor | Čo v ňom je |
|---|---|
| `index.html` | **Celá aplikácia** — 3709 riadkov, štýly + markup + logika |
| `service-worker.js` | Cache stratégia, konštanta `VERSION` |
| `manifest.webmanifest` | PWA metadáta, ikony, `lang: sk` |
| `avatar-assets/avatar_01..39` | Pôvodné obrázky do puzzle (39 súborov, z toho 21 rôznych) |
| `avatar-assets/avatar_40..59` | Príroda a zvieratá z Pandory, 20 obrázkov bez bojových scén |
| `avatar-assets/app-icon-*` | Ikony aplikácie (bežné + maskable) |
| `avatar-assets/pismo-OFL.txt` | Licencia vloženého písaného písma — musí zostať |

Nepoužité pozostatky, ktoré na nič neodkazujú: `pandora-01..08.svg` (v koreni
aj v `avatar-assets/`) a `app-icon-192.png` / `app-icon-512.png` **v koreni** —
`index.html` aj manifest berú ikony z `avatar-assets/`. Nemaž ich len tak popri
inej práci; ak ich treba upratať, nech je to samostatná zmena.

## Štruktúra `index.html`

Riadky sú orientačné — po väčšej úprave už sedieť nebudú.

| Riadky | Obsah |
|---|---|
| 17–585 | `<style>` — celá grafika, tmavá paleta, ohnivé pozadie |
| 587–798 | markup — brána, ovládanie, puzzle, otázka, koniec, album, písanie prstom |
| 799–914 | konštanty a stav (`QUIZ_*`, `POINTS`, `STAGES`, `SKIP_LIMIT`, `dlzka`, `trening`, `micMoze`) |
| 915–966 | obrázky k matematike — `pasik`, `pas20`, `pocitadlo`, `svgHodiny`, `peniazeHtml`, `kockyDesiatky` |
| 967–1769 | **banka otázok** — `dopolnPodlaOsnov` (1066), `buildMathQuestions` (1161), `buildGeneralQuestions` (1369), `buildAvatarQuestions` (1552), `buildLetterQuestions` (1708), `assignDifficulty` (1752) |
| 1770–1858 | zostavenie kvízu — `takeBalanced`, `takeMath`, `takeGeneral`, `vyberPisanie`, `composeQuiz` |
| 1859–1919 | puzzle a ukazovatele postupu |
| 1920–2229 | hlas von (TTS) — výber hlasu, čísla na slová, `spk`, `citajVysvetlenie`, `readFull` |
| 2230–2572 | hlas dnu — vypínač `toggleMic`, rozpoznávanie reči, `matchVoiceAnswer` |
| 2573–2963 | vykreslenie otázky (`makeBtn`, `showMath`, `svgIskierka`), vyhodnotenie, písanie v kvíze (`ukazPisanie`, `hotovePisanie`), precvičenie chýb, `oslava`, koncová obrazovka |
| 2964–3093 | ukladanie stavu, história, vracajúce sa chyby, klávesnica |
| 3094–3709 | štart, album, písanie prstom (`TAHY` 3199, `vytvorPisanie` 3252), dĺžka kvízu, preskočenie, reset, koniec, iskry |

## Banka otázok

966 otázok sa generuje pri načítaní (`buildQuestionBank()`), neexistuje ako
dátový súbor. Rozdelenie: **matematika 488, svet okolo nás 146, písmená
201, písanie prstom 46, Avatar 85**,
naprieč 42 okruhmi (`skill`).

Jeden kvíz má **30 otázok** — 12 matematika, 9 všeobecné, 5 Avatar, 4 písanie prstom. Poradie
kategórií určuje pevné pole `pattern` v `composeQuiz()`; jeho dĺžka aj počty
musia sedieť s `QUIZ_MATH` / `QUIZ_GEN` / `QUIZ_AVA` / `PIS_POCET`, inak sa kvíz skráti.

Krátky kvíz (`dlzka=15`) je prvá polovica toho istého poľa `pattern`: 6 / 4 / 3 / 2.
Ak `pattern` zmeníš, skontroluj aj tieto počty v `composeQuiz()`.

Z 9 všeobecných otázok sú vždy 2 bezpečnosť a 2 písmená (v krátkom kvíze 1 a 1),
vyberá ich `takeGeneral()`. Úlohy na písanie (`pise`) vyberá len `vyberPisanie()`.

**Matematika ide podľa učiva 1. ročníka** (štátny vzdelávací program ŠPÚ): znaky
`<`, `>`, `=`, usporiadanie čísel, susedia čísla, desiatky a jednotky, rozklad, telesá.
Z 12 otázok sú vždy 3 na porovnávanie (v krátkom kvíze 2), každá iného `druh`; vyberá
ich `takeMath()`. Príklady cez desiatku (8 + 5) sú nad rámec ročníka, preto majú
vlastný okruh `cez desiatku`, najviac jeden na kvíz a počítadlo sa pri nich ukáže samo.

**Možnosti s číslom sú len veľké číslice.** Jabĺčka pod číslami dieťa nerátalo, tak
sme ich zrušili — nevracaj ich. Obrázok patrí tam, kde sa z neho niečo číta (`obr`),
alebo k vysvetleniu po odpovedi (`uc`). `zobraz` je text na obrazovke, keď by `q`
prezradilo odpoveď (poloha ručičiek na hodinách); `q` ostáva kľúčom uloženej hry,
preto texty existujúcich otázok nemeň.

**Písmená** (`PISMENA`, `buildLetterQuestions`) učia rozoznať veľké a malé, tlačené
a písané podoby. `tiche` = hlas nečíta možnosti, lebo by prezradil odpoveď;
popisok pod písmenom sa z rovnakého dôvodu ukáže až po odpovedi. Písané písmo je
vložené v `<style>` a obsahuje **len** `A–Z a–z` bez Q, W, X a bez dĺžňov a mäkčeňov
— nové písmeno treba najprv pridať do písma (Playwrite SK, licencia OFL).

Pokazené otázky sa vracajú (`chyby`, najviac štyri na kvíz) a zo zoznamu vypadnú
až po správnej odpovedi v riadnom kvíze. Precvičenie hneď po kvíze (`trening`)
nemení body, rekord, históriu, zoznam chýb ani album.

Otázky sa pridávajú cez pomocníkov, nie ručným písaním objektov:

```js
addMath(list, "Mala si 3 jabĺčka…", 3, "+", 2, 5, "sčítanie", null, "vysvetlenie");
addPic(list, "gen", "Otázka?", null, "Správna", [[null,"Zlá 1"],[null,"Zlá 2"]], "okruh", null, "vysvetlenie");
```

Náročnosť (`ľahšia` 5 b / `stredná` 10 b / `výzva` 15 b) neurčuješ ručne —
priradí ju `assignDifficulty()` podľa okruhu (`DIFF_BY_SKILL`), s výnimkami
v `DIFF_EASY_HINTS` / `DIFF_HARD_HINTS`. Nový okruh preto **musí** pribudnúť do
`DIFF_BY_SKILL`, inak spadne do „stredná".

Každá skupina končí `uniqueByQ(list).slice(0, N)` — deduplikácia podľa textu
otázky. Stropy (600 / 175 / 125) sú vyššie než reálny výsledok, takže pridané
otázky sa neztratia; keby si sa k stropu priblížil, zdvihni ho.

## Čo sa nesmie rozbiť

Toto sú opravy skutočných chýb. Komentáre v kóde vysvetľujú prečo — nemaž ich.

**Verzia cache.** Pri každej zmene, ktorá sa má dostať k používateľke, zdvihni
`VERSION` v `service-worker.js` (teraz `v17`). Bez toho môže telefón ďalej
servírovať staré súbory.

**Epocha čítania (`ttsEpoch`).** Čítanie otázky je asynchrónny cyklus. Keď
dieťa klikne v polovici čítania, starý cyklus sa musí ticho ukončiť —
inak sa dva cykly navzájom rušia a hlas drmolí. Nepridávaj do čítania `await`
bez kontroly epochy.

**Mikrofón (`recogOn` / `recogBezi`).** Prehliadač pošle `onend` aj po tom, čo
počúvanie zrušíme. `stopRecog()` preto zhodí `recogOn` a `onend` sa podľa neho
rozhodne, či smie počúvať znova. Bez toho mikrofón počúval vlastný hlas appky,
nedal sa vypnúť a bežal aj na koncovej obrazovke. Mikrofón nikdy nezapínaj počas
čítania a ani keď je appka na pozadí.

**Vypínač mikrofónu (`micZap`).** Všetko, čo zapína počúvanie, sa musí pýtať
`micMoze()`, nie priamo `MA_MIC`. Pri VYP nesmie appka počúvať vôbec.

**Obrazovka (`drzObrazovku`).** Appka drží obrazovku zapnutú minútu od poslednej
činnosti (Wake Lock) a potom ju pustí. Nedrž ju natrvalo — odložený telefón by sa
vybil.

**`currentOptions`.** Možnosti sa držia ako objekty. Neskladaj ich späť z HTML —
takto sa kedysi strácal príznak `correct` a hlasom povedaná správna odpoveď sa
vyhodnotila ako chyba.

**`AVATAR_IMAGES`.** V zozname je 41 obrázkov: 21 zo súborov 01–39 (zvyšok sú
duplikáty) a celá séria 40–59. Nedopĺňaj tam chýbajúce čísla z prvej série, puzzle by ukazovalo tú istú fotku dvakrát
po sebe.

**Potvrdzovanie (`confirmClick`).** Reset, Koniec a Preskočiť potrebujú dve
kliknutia do 2 sekúnd. Dieťa si tak nezmaže rozohranú hru. Nové deštruktívne
tlačidlo napoj rovnako.

**Limit preskočení.** `SKIP_LIMIT = 5` na kvíz — bez neho sa dá preklikať celý
kvíz bez odpovedania.

**Prvé spustenie neťahá všetky fotky.** Service worker pri inštalácii sťahuje
len `ZAKLAD` (bez `avatar_*`); puzzle obrázky pribúdajú do cache až keď sa
zobrazia. Nedávaj ich do `install`, na mobilných dátach by to bolo vyše 40 fotiek
naraz. Nový obrázok pridaj do `AVATAR_IMAGES` aj do `ASSETS`.

**Písanie prstom.** `TAHY` drží pre každý tvar poradie a smer ťahov (stredy čiar
z vloženého písma — pri zmene písma ich treba odvodiť znova). Zelená = správna cesta,
oranžová = zablúdenie; bodka so šípkou ukazuje, kde pokračovať. Nikdy nepíš „zle"
a hotovú časť nemaž. Ťahy sa dajú písať v ľubovoľnom poradí, smer je pevný. Obe plochy
(cvičenie aj kvíz) používajú to isté `vytvorPisanie()`.

**Písanie v kvíze sa neráta do úspešnosti.** Záznam v `answeredLog` má `pis:true`: dáva
body a dielik, ale nie percentá, sériu ani históriu — nedá sa pokaziť, tak by výsledky
skresľovalo. „Ďalej bez písania" nič neuberá. Písmeno s tromi a viac usmerneniami sa vráti
cez `chyby`. Počas písania mikrofón nepočúva (`piseSa()`).

**Iskierka a oslava.** Sprievodkyňa sa nikdy nemračí. Oslava beží len po dohranom
kvíze, nová hra ju ukončí a pri vypnutých animáciách sa svetielka nekreslia.

**HTML ide najprv zo siete**, obrázky najprv z cache. Neprehadzuj to — appka by
sa prestala aktualizovať po nasadení.

## Konvencie

- **Všetko po slovensky** — texty v appke, názvy funkcií (`vyberDvaDistraktory`,
  `vazenyShuffle`, `zavriBranu`), komentáre aj správy commitov. Nepremenúvaj
  existujúce slovenské názvy na anglické.
- Komentáre vysvetľujú **prečo**, nie čo. Väčšina zaznamenáva konkrétnu chybu,
  ktorá sa opravovala. Zachovaj tento štýl.
- Matematické príbehy sú v druhej osobe, minulý čas, ženský rod („Mala si…").
- Štýl je inline v `<style>`, logika v jednom `<script>`. Nepridávaj build
  krok ani externé knižnice — appka musí fungovať offline z jedného súboru.
- `localStorage` kľúče: `avatarQuizStav` (rozohraná hra), `avatarQuizHistoria`
  (úspešnosť podľa okruhov, riadi vážený výber otázok), `avatarQuizBestScore`,
  `avatarQuizAutoMic`, `avatarQuizNastavenia` (tempo, štýl a zapnutie
  hlasu, vypínač mikrofónu, dĺžka kvízu), `avatarQuizChyby` (otázky na návrat),
  `avatarQuizAlbum` (obrázky z dohraných kvízov),
  `avatarQuizVidene` (posledných 150 otázok, aby sa neopakovali). Zmena tvaru uloženého stavu musí zniesť staré dáta —
  `loadState()` je preto v `try/catch`.

## Kontrola pred commitom

Testy neexistujú, takže over ručne:

1. Banka otázok sa poskladá a má očakávaný počet:
   ```bash
   node -e '
     globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
     globalThis.document={getElementById:()=>({style:{},classList:{add(){},remove(){}}})};
     const fs=require("fs");
     const js=fs.readFileSync("index.html","utf8").match(/<script>([\s\S]*)<\/script>/)[1];
     globalThis.window=globalThis;
     eval(js.slice(0,js.indexOf("function shuffle(a)"))+";console.log(QUESTIONS.length)");
   '
   ```
   Očakávaj 966 (alebo viac, ak si otázky pridal).
2. Appka nabehne cez `python3 -m http.server`, kvíz sa dá dohrať do konca.
3. Hlas prečíta otázku a rýchle preklikanie ho nezacyklí.
4. Ak si menil súbory, ktoré vidí používateľka — zdvihnutá `VERSION`.

Konzola prehliadača musí zostať bez chýb; appka veľa vecí polyká cez
`try/catch`, takže chyba sa nemusí prejaviť inak.

## Ako pracovať s repozitárom

- Vývoj na vetve, nie priamo do `main` — push do `main` znamená nasadenie.
- Správy commitov po slovensky, vecne, v štýle existujúcej histórie
  („Oprava hlasu, 500 otázok a 17 vylepšení kvízu").
- `index.html` je jeden veľký súbor; rob cielené úpravy a needituj ho ako celok,
  nech sú diffy čitateľné.
