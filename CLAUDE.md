# Solsystemet
Solsystemet i 3D (Three.js + Astronomy Engine). Vanlig JavaScript-moduler, ingen byggesteg. Filene er beskrevet i README.md.
Nettside: https://kilemann.github.io/Solsystemet/

## Regler for alt arbeid i dette repoet
- Svar brukeren på norsk. Commit-meldinger på norsk, med versjon først (f.eks. «Solsystemet 0.2.0: kort beskrivelse»).
- Hver endring får nytt versjonsnummer (MAJOR.MINOR.PATCH) og en linje i endringsloggen. Versjonen skal være lik på alle stedene under.
- Lever rett på `main` når resultatet er godt nok og testene er grønne. Kjør `git fetch origin main` og rebase før push.
- Testdrevet utvikling (TDD) bare når brukeren ber om det. Eksisterende tester kjøres alltid før push.
- Tekniske påstander skal sjekkes mot dokumentasjon eller kilde, ikke gjettes.
- Navn, versjon og (i)-knapp skal stå øverst til venstre, som i Himmelur. Appen står på samlesida (kilemann.github.io).

## Versjon står her
`package.json`, `index.html` (overskriften og versjonslista i info-vinduet), `README.md` (tittel og «Versjoner») og `sw.js`.

## Viktig
- Nye filer må inn i lista i `sw.js`, ellers virker ikke appen uten nett.
- Kameraet står alltid i origo når det tegnes, og posisjoner regnes i dobbel presisjon. Ikke legg ekte posisjoner rett i Three.js, da rister bildet i ekte skala.
- Nye bilder skal ha avklart lisens og føres i `KILDER.md` og i info-vinduet.
