# Lær mer, ikke mindre

Min planleggingsside for **Matte 9, Naturfag 9, 1P og IT2**: ukeplan med A/B-uker, timeplaner der hver time kjenner forrige og neste, og et bibliotek med grafikk som kan vises på projektoren.

Siden: https://rutherfurdium104.github.io/laermerikkemindre/

> ⚠️ Siden er **offentlig** for alle som har lenken, men den skjules for søkemotorer. Ikke skriv elevnavn, karakterer eller annen informasjon om enkeltelever her.

---

## Slik bruker jeg den i hverdagen

| Jeg vil … | Gjør slik |
|---|---|
| **Planlegge en time** | Trykk **＋ Planlegg** på timen i ukeplanen. GitHub åpner en ferdig utfylt fil, du fyller inn og trykker *Commit changes*. Siden er oppdatert etter cirka 2 minutter. |
| **Endre en time** | Åpne timen og trykk **✎ Rediger**. |
| **Skrive hvor vi starter neste gang** | Fyll inn `start_neste:` i timefilen etter timen. Det vises øverst på neste time. |
| **Krysse av et gjøremål** | Trykk *Rediger* ved «Å gjøre» og slett linjen (eller skriv `gjort: true`). |
| **Legge inn en prøve** | Rediger `innhold/prover.yaml`. |
| **Lage ny grafikk** | Se under. |
| **Vise timen i klasserommet** | Trykk **▶ Presenter** på timesiden. Du får fullskjerm med mål, plan, arbeidsark og grafikk. Meny, timeliste, rediger-knapper og lærernotater er skjult. Esc avslutter. |
| **Se alt som kommer** | **Oversikt fremover** i menyen, eller trykk på en dag i ukeplanen. Velg startdato, antall uker og fag, og kryss av for «Bare det som ikke er klart». |
| **Ha kontroll de neste dagene** | Forsiden viser alt som ikke er klart i dag og de to neste skoledagene. |
| **Pomodoro i timen** | Skriv `pomodoro: { jobb: 20, pause: 5, okter: 3 }` i timefilen. Da får timen en «⏱ Start pomodoro»-knapp med fullskjerm-timer, mål og lyd ved bytte. Mellomrom = start/pause. Timeren finnes også under **Pomodoro-timer** i menyen. |
| **Arbeidsark** | **Arbeidsark** i menyen. Skriv ut eller lagre som PDF, vis fasit, eller vis arket på skjerm. |

### Status på timene

| Status | Betyr | Hvordan det ser ut |
|---|---|---|
| Ikke planlagt | Ingen timefil finnes | Stiplet kort med «＋ Planlegg» |
| **Utkast** | `status: utkast`. Påbegynt, men ikke gjennomgått. Alt Claude lager, starter som utkast. | Oransje merke og stiplet kant |
| Mangler mål | Timen er klar, men har ingen `mal:` | Rødt merke |
| Klar | `status: klar` og har mål | Vanlig kort |

Når du har gått gjennom et utkast, endrer du `status: utkast` til `status: klar`.

### Lærernotater og fasit

Alt du skriver under overskriften `## Lærernotater` i en timefil, er skjult i presentasjonsmodus. Det samme gjelder `## Fasit` i arbeidsark, som bare vises når du trykker «Vis fasit».

### En timefil (`innhold/timer/2026-11-27-9d-matte.md`)

Filnavnet bestemmer **dato og gruppe**: `ÅÅÅÅ-MM-DD-gruppe.md`.
Har gruppen to timer samme dag, får den andre timen klokkeslett i filnavnet: `2026-11-26-1p-1230.md`.

```yaml
---
status: utkast                       # endre til klar når timen er ferdig
tittel: Stigningstall
mal:
  - Kunne finne stigningstallet fra en graf
illustrasjoner: [stigningstall]      # 1–4 grafiske eksempler (mappenavn i illustrasjoner/)
ark: [kap11-figurtall-og-tallmonster]  # arbeidsark (filnavn i innhold/ark/)
onenote: https://...                 # arbeidsark osv.
presentasjon: https://...
video: https://youtube.com/watch?v=...   # YouTube vises direkte på siden
start_neste: Oppg. 3.14              # fylles inn etter timen
tagger: [funksjoner]
---
1. Intro med illustrasjonen
2. Gjennomgang

## Lærernotater
Vises ikke for elevene.
```

Gruppe-id-er: `9d-matte`, `9e-matte`, `9e-nat`, `1p`, `it2` (se `innhold/fag.yaml`).

---

## Grafikk: push kode, få illustrasjon

Hver illustrasjon er en mappe i `illustrasjoner/` med en `info.yaml` og **én** av disse filene:

| Fil | Hva skjer | Eksempel |
|---|---|---|
| `lag.py` | Python kjøres. `lagre(fig)` lagrer en matplotlib-figur som SVG eller en plotly-figur som interaktiv HTML. | `stigningstall`, `lineaer-mot-eksponentiell`, `boblesortering` |
| `scene.py` | manim lager en video | `pytagoras` |
| `index.html` | Vises som den er (JavaScript, canvas, p5.js …) | `partikkelmodellen` |

Kopier en mal fra `maler/` til `illustrasjoner/mitt-navn/`, endre koden og `info.yaml`, og push.
GitHub kjører koden og legger resultatet på siden. Bare endrede illustrasjoner bygges på nytt.

* Feiler et skript, får du en rød boks med feilmeldingen på illustrasjonssiden. Resten av siden fungerer som før.
* Ukjente tagger eller fag gir en advarsel på siden.
* `vis_kode: true` i `info.yaml` viser koden under grafikken, noe som passer fint i IT2.

### Teste på egen maskin (valgfritt)

```bash
pip install -r requirements.txt
```

```bash
cd illustrasjoner/stigningstall && PYTHONPATH=../../verktoy python lag.py
```

Resultatet havner i `ut/`. Slik ser du hele siden lokalt:

```bash
npm install && npm run alt && npm run preview
```

---

## Vedlikehold

| Når | Gjør |
|---|---|
| Nytt fag eller ny klasse | Legg til i `innhold/fag.yaml` |
| Ny tagg | Legg til i `innhold/tagger.yaml` |
| Ny timeplan (nytt semester) | Ny fil i `innhold/timeplaner/`, f.eks. `2027-var.yaml`. Gamle filer kan bli liggende. |
| Ferie eller brudd i A/B-rytmen | `unntak:` i timeplanfilen |
| Gamle timer | Kan flyttes til `innhold/timer/2025-26/`. Undermapper fungerer fint. |

## Engangsoppsett på GitHub

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. Push til `main`. Fanen *Actions* viser byggingen, og siden er klar etter 2–4 minutter.
