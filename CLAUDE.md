# CLAUDE.md – regler for dette repoet

Planleggingsside for en lærer (Matte 9, Naturfag 9, 1P, IT2). Astro 5 (statisk) + Python-bygde illustrasjoner, publisert med GitHub Pages via `.github/workflows/publiser.yml`. Svar brukeren på **norsk (bokmål)**. Alle navn i koden, innholdet og UI-et er på norsk.

## Personvern
Siden er offentlig. Skriv aldri elevnavn, karakterer, tilpasninger eller annen elevinfo i noen fil.

## Struktur
- `innhold/fag.yaml` – fag → grupper. Gruppe-id-er (`9d-matte`, `9e-matte`, `9e-nat`, `1p`, `it2`) brukes overalt.
- `innhold/tagger.yaml` – **fast** taggliste. Bruk bare tagger herfra; legg til nye her først.
- `innhold/timeplaner/*.yaml` – `alle_uker`, `kun_a`, `kun_b`, `ab_referanse`, `unntak`. Uke 50 i 2026 er B-uke (uke 49 og 51 er A-uker).
- `innhold/timer/ÅÅÅÅ-MM-DD-gruppe[-HHMM].md` – én fil per time. Dato og gruppe kommer fra filnavnet (ikke frontmatter). Skjema i `src/content.config.ts`.
- `innhold/gjoremal.yaml`, `innhold/prover.yaml`.
- `innhold/kompetansemal.yaml` – kompetansemål per læreplan (id → tekst, ev. forklaring). Vises på `/kompetansemal/` med timene som er koblet til hvert mål. Koble en time med `kompetansemal: [nat10-atommodeller, …]` i timefilen.
- `innhold/ark/<id>.md` – arbeidsark (sjekkliste, ord og regler, oppgaver, fasit). Vises på `/ark/<id>/`, kan skrives ut og vises på skjerm.
- Markdown-konvensjon: alt under `## Lærernotater` skjules i presentasjonsmodus. Alt under `## Fasit` er skjult på ark til man trykker «Vis fasit» (`src/lib/rehype-seksjoner.mjs`).
- `illustrasjoner/<slug>/` – `info.yaml` + én av `lag.py` | `scene.py` (manim) | `index.html`. Slug: små bokstaver, a–z, 0–9, bindestrek.
- `maler/` – maler for nye illustrasjoner (bygges ikke).
- `verktoy/bygg_illustrasjoner.py` – kjører illustrasjonene → `public/grafikk/<slug>/` + `src/generert/illustrasjoner.json` (begge gitignored, cache i `.illustrasjon-cache/`).
- `verktoy/lmm.py` – `stil()`, `plotly_stil(fig)`, `lagre(fig, navn)`.
- `public/biologi/` – egen statisk side for artsprøve i BIO121N (flashcards, øving, oppslag). Data i `arter.js` lages av `python3 verktoy/lag_artsliste.py` fra `innhold/biologi/Artsliste_BIO121N.xlsx` og `innhold/biologi/kjennetegn.yaml` (kjennetegn + norske eksempelarter). Bilder hentes i nettleseren fra iNaturalist (helst funn i Norge), ellers Wikipedia.
- `src/lib/timeplan.ts` – A/B-uker og plasser (deles av bygg og nettleser). `src/lib/data.ts` – leser alt innhold.

## Når brukeren ber om en ny illustrasjon
1. Lag `illustrasjoner/<slug>/info.yaml` med tittel, beskrivelse, fag, trinn og tagger (bare fra tagger.yaml).
2. Velg verktøy etter behov:
   - Statisk figur → matplotlib, `stil()`, `lagre(fig)`.
   - Interaktiv med glidebrytere/animasjon → plotly, `plotly_stil(fig)`, `lagre(fig)`. Ingen `scaleanchor` (gir rare akser i 16:9).
   - Animasjon/video → manim med `Text` (ikke `MathTex`; LaTeX er ikke installert i CI).
   - Fri interaktivitet (simulering, canvas) → selvstendig `index.html` som fyller hele vinduet.
3. Lag for projektor: store skrifter, høy kontrast, 16:9, lite tekst, norsk språk.
4. Test: `python3 verktoy/bygg_illustrasjoner.py --kun <slug>` og se på resultatet (skjermbilde med Playwright) før du sier at det er ferdig. Interaktive HTML-illustrasjoner bør starte med svaret skjult (knapper som «Vis …» eller «Neste steg»), slik at elevene kan gjette først.
5. Koble den eventuelt til en time med `illustrasjoner: [<slug>]` i timefilen.

## Når brukeren ber om å planlegge en time
Lag `innhold/timer/<dato>-<gruppe>.md` (sjekk i timeplanen at gruppen har time den dagen; andre time samme dag får `-HHMM`). Les `start_neste` fra forrige time i samme gruppe.

Hver time skal ha:
- `status: utkast`. **Alt Claude lager er utkast.** Bare læreren setter `status: klar`.
- `mal:` – alltid. Skriv dem som «Jeg kan …». Målene vises for elevene i presentasjonsmodus.
- `illustrasjoner:` – 1–4 grafiske eksempler som er morsomme å se på tavla. Lag nye ved behov, og gjenbruk de som finnes.
- `ark:` hvis det finnes et passende arbeidsark.
- `kompetansemal:` – id-er fra `innhold/kompetansemal.yaml` som timen jobber med (når det finnes mål for faget).
- `pomodoro:` når elevene skal jobbe selv: `true` (3 × 20 min jobb, 5 min pause) eller `{ jobb: 20, pause: 5, okter: 1, siste_pause: true }`. Gir en «Arbeidsøkt»-boks med timer i fullskjerm (`src/components/Pomodoro.astro`) som viser målene i jobbe-øktene.
- En brødtekst som elevene kan se (kort plan), og deretter `## Lærernotater` med tidsbruk, hvordan illustrasjonene skal brukes, typiske feil og fasit.

## Arbeidsark
Prøve-/repetisjonsark kan være bare sjekkliste eller bare definisjoner når læreren ber om det (f.eks. `1p-kap1-3-sjekkliste`). Ellers er strukturen: `## Sjekkliste` (tabell «Jeg kan …» | Usikker | Litt | Sikker | Oppgave), `## Ord og regler`, `## Oppgaver` (`### 1 …`, deloppgaver a), b) på egne linjer), og `## Fasit`. Maks **2 A4-sider**. Sjekk med Playwright `page.pdf()` i print-media. Figurer er innebygd SVG med `class="figur"` og `currentColor`. Regn alltid ut fasiten selv, og kontroller den.

## Sjekk før commit
```bash
python3 verktoy/bygg_illustrasjoner.py && npx astro build
```
Bygget skal være uten advarsler om ukjente tagger eller grupper.
