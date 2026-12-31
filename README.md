# Solsystemet v0.7.2
Planetene i 3D på valgt dato. Følg dem gjennom året, og fly fritt mellom dem: https://kilemann.github.io/Solsystemet/

- **Oversikt:** riktig retning til alle klodene, men sammenklemte avstander og forstørrede kloder
- **Ekte skala:** alle størrelser og avstander i riktig forhold
- **Avstand:** mål mellom to kloder, og se når de er nærmest hverandre i året
- **Fly fritt:** to styrespaker og fartsglider på mobil, WASD og mus på PC
- **Lås på planet:** hold en klode midt i bildet og fly rundt den med én spak
- **Himmelen i kveld:** hvilke planeter du kan se, når og i hvilken retning, med skydekke, nordlysvarsel og kameramodus
- **Voyager 1 og 2:** hele reisen fra 1977
- Virker uten nett etter første besøk (varslene trenger nett), og kan installeres som app

## Oppbygning
Vanlig JavaScript uten byggesteg. Må åpnes via en nettserver (`npx serve`), ikke direkte som fil.

| Fil | Innhold |
|---|---|
| `src/data.js` | Faste data om klodene |
| `src/astro.js` | Posisjoner, akser og hendelser |
| `src/skala.js` | Oversikt og ekte skala |
| `src/kamera.js` | Bane rundt en klode, flyturer og fri flyging |
| `src/scene.js` | Tegning (Three.js og shadere) |
| `src/kveld.js`, `src/kveldvindu.js` | Himmelen i kveld: beregning og visning |
| `src/varsel.js`, `src/magnetfelt.js` | Skydekke, Kp og magnetisk bredde |
| `src/kamerahimmel.js`, `src/projeksjon.js` | Kameramodus |
| `src/sonder.js` | Voyager 1 og 2 |
| `src/kalender.js`, `src/skins.js` | Datovelger og skins |
| `src/main.js` | Grensesnitt og hovedløkke |
| `lib/` | Pakkede biblioteker, bygget med `tools/bygg-lib.mjs` |

Bilder og lisenser: se [KILDER.md](KILDER.md).

## Tester
`npm test` (Node 22, ingen avhengigheter). Posisjonene sjekkes mot NASA JPL DE421.

## Versjoner
- 0.7.2 – Fri flyging: fartsglideren ligger vannrett nederst, og låseknappen står mellom spakene.
- 0.7.1 – Meldingen når 3D mangler er lesbar i alle skins.
- 0.7.0 – Voyager 1 og 2 med hele reisen, skydekke og nordlysvarsel i «I kveld», kameramodus som viser hvor planetene står, og egen knapp for Månen.
- 0.6.0 – Pluto, og avstand mellom to valgte kloder med linje, lystid og når de er nærmest og lengst fra hverandre i året.
- 0.5.0 – Kalender og klokkeslett, hopp ett døgn eller én måned, avspilling baklengs, faste vinkler, ren skjerm med bilde, og fem skins som i Himmelur.
- 0.4.0 – Fri flyging: lås på en planet og fly rundt den med én spak. Mykere spaker med finstyring, og sikte midt i bildet.
- 0.3.0 – Himmelen i kveld: hvilke planeter som er synlige, når, hvor høyt og i hvilken retning, med himmelpanorama.
- 0.2.0 – Fri flyging har fått to spaker: frem/tilbake og sving til venstre, opp/ned og sideveis til høyre. Fartsglideren står i midten.
- 0.1.0 – Første versjon: planetene på valgt dato, årsslider, avspilling, hendelser, oversikt og ekte skala, og fri flyging.
