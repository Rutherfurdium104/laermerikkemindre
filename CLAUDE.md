# CLAUDE.md – regler for dette repoet

Planleggingsside for en lærer (Matte 9, Naturfag 9, 1P, IT2). Astro 5 (statisk) + Python-bygde illustrasjoner, publisert med GitHub Pages via `.github/workflows/publiser.yml`. Svar brukeren på **norsk (bokmål)**. Alle navn i koden, innholdet og UI-et er på norsk.

## Personvern
Siden er offentlig. Skriv aldri elevnavn, karakterer, tilpasninger eller annen elevinfo i noen fil.

## Struktur
- `innhold/fag.yaml` – fag → grupper. Gruppe-id-er (`9d-matte`, `9e-matte`, `9e-nat`, `1p`, `it2`) brukes overalt.
- `innhold/tagger.yaml` – **fast** taggliste. Bruk bare tagger herfra; legg til nye her først.
- `innhold/timeplaner/*.yaml` – `alle_uker`, `kun_a`, `kun_b`, `ab_referanse`, `unntak`. Uke 49 i 2026 er B-uke.
- `innhold/timer/ÅÅÅÅ-MM-DD-gruppe[-HHMM].md` – én fil per time. Dato og gruppe kommer fra filnavnet (ikke frontmatter). Skjema i `src/content.config.ts`.
- `innhold/gjoremal.yaml`, `innhold/prover.yaml`.
- `illustrasjoner/<slug>/` – `info.yaml` + én av `lag.py` | `scene.py` (manim) | `index.html`. Slug: små bokstaver, a–z, 0–9, bindestrek.
- `maler/` – maler for nye illustrasjoner (bygges ikke).
- `verktoy/bygg_illustrasjoner.py` – kjører illustrasjonene → `public/grafikk/<slug>/` + `src/generert/illustrasjoner.json` (begge gitignored, cache i `.illustrasjon-cache/`).
- `verktoy/lmm.py` – `stil()`, `plotly_stil(fig)`, `lagre(fig, navn)`.
- `src/lib/timeplan.ts` – A/B-uker og plasser (deles av bygg og nettleser). `src/lib/data.ts` – leser alt innhold.

## Når brukeren ber om en ny illustrasjon
1. Lag `illustrasjoner/<slug>/info.yaml` med tittel, beskrivelse, fag, trinn og tagger (bare fra tagger.yaml).
2. Velg verktøy etter behov:
   - Statisk figur → matplotlib, `stil()`, `lagre(fig)`.
   - Interaktiv med glidebrytere/animasjon → plotly, `plotly_stil(fig)`, `lagre(fig)`. Ingen `scaleanchor` (gir rare akser i 16:9).
   - Animasjon/video → manim med `Text` (ikke `MathTex`; LaTeX er ikke installert i CI).
   - Fri interaktivitet (simulering, canvas) → selvstendig `index.html` som fyller hele vinduet.
3. Lag for projektor: store skrifter, høy kontrast, 16:9, lite tekst, norsk språk.
4. Test: `python3 verktoy/bygg_illustrasjoner.py --kun <slug>` og se på resultatet (skjermbilde med Playwright) før du sier at det er ferdig.
5. Koble den eventuelt til en time med `illustrasjoner: [<slug>]` i timefilen.

## Når brukeren ber om å planlegge en time
Lag `innhold/timer/<dato>-<gruppe>.md` (sjekk i timeplanen at gruppen har time den dagen; andre time samme dag får `-HHMM`). Fyll inn `mal`, plan i brødteksten, og les `start_neste` fra forrige time i samme gruppe.

## Sjekk før commit
```bash
python3 verktoy/bygg_illustrasjoner.py && npx astro build
```
Bygget skal være uten advarsler om ukjente tagger eller grupper.
