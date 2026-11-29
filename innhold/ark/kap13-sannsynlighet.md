---
tittel: "Kapittel 13: Sannsynlighet"
beskrivelse: Utfall, hendelser, uniform modell, motsatte hendelser, sammensatte forsøk, rettferdige spill og simulering.
fag: [matte9]
trinn: ["9"]
tagger: [sannsynlighet, programmering, python, repetisjon]
---

<p class="navn">Navn: ______________________________</p>

## Sjekkliste

| Jeg kan … | Usikker | Litt | Sikker | Oppgave |
|---|:-:|:-:|:-:|:-:|
| forklare hva som menes med sannsynlighet | ☐ | ☐ | ☐ | 1 |
| forklare utfall, hendelse og uniform sannsynlighetsmodell | ☐ | ☐ | ☐ | 1, 2 |
| finne sannsynlighet ved å dele gunstige utfall på mulige utfall | ☐ | ☐ | ☐ | 1, 2, 3 |
| forklare motsatte hendelser og bruke dem til å finne sannsynligheter | ☐ | ☐ | ☐ | 1, 2, 4 |
| sette opp utfallene i et sammensatt forsøk med tabell, liste og valgtre | ☐ | ☐ | ☐ | 3, 4 |
| finne sannsynlighet i sammensatte forsøk med uniform modell eller multiplikasjon | ☐ | ☐ | ☐ | 3, 4, 5 |
| finne sannsynlighet i sammensatte forsøk med programmering | ☐ | ☐ | ☐ | 7 |
| argumentere for om et spill er rettferdig | ☐ | ☐ | ☐ | 6 |

## Ord og regler

| Ord | Betydning | Eksempel (én terning) |
|---|---|---|
| **Sannsynlighet** | Hvor sannsynlig noe er. Et tall fra 0 (umulig) til 1 (sikkert). Brøk, desimaltall eller prosent | P(6) = 1/6 ≈ 0,17 ≈ 17 % |
| **Utfall** | Ett mulig resultat av et forsøk. Alle utfallene til sammen kalles utfallsrommet | 4 · utfallsrom {1, 2, 3, 4, 5, 6} |
| **Hendelse** | Ett eller flere utfall vi er interessert i | «Partall» = {2, 4, 6} |
| **Uniform sannsynlighetsmodell** | Alle utfall er like sannsynlige | Vanlig terning, mynt |
| **Gunstige / mulige utfall** | P(A) = antall gunstige utfall : antall mulige utfall (i uniform modell) | P(partall) = 3/6 = 1/2 |
| **Motsatt hendelse** | «Ikke A». P(ikke A) = 1 − P(A) | P(ikke 6) = 1 − 1/6 = 5/6 |
| **Sammensatt forsøk** | Flere forsøk etter hverandre eller samtidig | To terninger, mynt to ganger |
| **Multiplikasjon** | P(A og B) = P(A) · P(B) når forsøkene ikke påvirker hverandre | P(6 og 6) = 1/6 · 1/6 = 1/36 |
| **Rettferdig spill** | Alle spillerne har like stor sannsynlighet for å vinne | |
| **Simulering** | Datamaskinen gjør forsøket mange ganger. Den relative frekvensen blir da nær sannsynligheten | |

<div class="side-om-side">

<svg class="figur" viewBox="0 0 300 180" width="300" role="img" aria-label="Valgtre for to myntkast med utfallene KK, KM, MK og MM"><circle cx="20" cy="90" r="4" fill="currentColor"/><line x1="24" y1="90" x2="106" y2="45" stroke="currentColor" stroke-width="1.5"/><text x="65.0" y="61.5" text-anchor="middle" font-size="12" fill="currentColor">½</text><text x="118" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">K</text><line x1="130" y1="45" x2="212" y2="23" stroke="currentColor" stroke-width="1.5"/><text x="171.0" y="28.0" text-anchor="middle" font-size="12" fill="currentColor">½</text><text x="224" y="28" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">K</text><text x="250" y="28" font-size="14" fill="currentColor">→ KK</text><line x1="130" y1="45" x2="212" y2="67" stroke="currentColor" stroke-width="1.5"/><text x="171.0" y="50.0" text-anchor="middle" font-size="12" fill="currentColor">½</text><text x="224" y="72" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">M</text><text x="250" y="72" font-size="14" fill="currentColor">→ KM</text><line x1="24" y1="90" x2="106" y2="135" stroke="currentColor" stroke-width="1.5"/><text x="65.0" y="106.5" text-anchor="middle" font-size="12" fill="currentColor">½</text><text x="118" y="140" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">M</text><line x1="130" y1="135" x2="212" y2="113" stroke="currentColor" stroke-width="1.5"/><text x="171.0" y="118.0" text-anchor="middle" font-size="12" fill="currentColor">½</text><text x="224" y="118" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">K</text><text x="250" y="118" font-size="14" fill="currentColor">→ MK</text><line x1="130" y1="135" x2="212" y2="157" stroke="currentColor" stroke-width="1.5"/><text x="171.0" y="140.0" text-anchor="middle" font-size="12" fill="currentColor">½</text><text x="224" y="162" text-anchor="middle" font-size="16" font-weight="700" fill="currentColor">M</text><text x="250" y="162" font-size="14" fill="currentColor">→ MM</text></svg>

<p><strong>Valgtre</strong> for to myntkast (K = kron, M = mynt). Hver grein har sannsynlighet ½. Det er fire like sannsynlige utfall: KK, KM, MK og MM. P(to kron) = ½ · ½ = ¼.</p>

</div>

## Oppgaver

### 1 Én terning

Finn sannsynligheten for at terningen viser
a) 5 &emsp; b) et partall &emsp; c) minst 3 &emsp; d) ikke 6 (bruk motsatt hendelse)

### 2 Kuler i en pose

En pose har 4 røde, 3 blå og 5 gule kuler. Du trekker én kule uten å se.
a) Hva er P(blå)?
b) Hva er P(ikke gul)?
c) Er «rød, blå, gul» en uniform sannsynlighetsmodell? Forklar.

### 3 To terninger – summen

| + | 1 | 2 | 3 | 4 | 5 | 6 |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| **1** | 2 | 3 | | | | |
| **2** | 3 | | | | | |
| **3** | | | | | | |
| **4** | | | | | | |
| **5** | | | | | | |
| **6** | | | | | | 12 |

a) Fyll ut tabellen. Hvor mange mulige utfall er det?
b) Finn P(summen er 7), P(summen er 12) og P(summen er minst 10).

### 4 Tre myntkast

a) Tegn et valgtre og skriv opp alle utfallene.
b) Hva er P(tre kron)?
c) Hva er P(minst én mynt)? Bruk motsatt hendelse.

### 5 Snurrebrett og terning

Et snurrebrett har fire like store felt: rødt, blått, grønt og gult. Du snurrer og kaster en terning.
a) Hva er P(rødt og 6)?
b) Hva er P(ikke rødt og partall)?

### 6 Er spillet rettferdig?

Ada og Bo kaster to terninger. Ada vinner hvis summen er 6, 7 eller 8. Ellers vinner Bo.
a) Hvem tror du har størst sjanse til å vinne?
b) Bruk tabellen i oppgave 3 og regn ut sannsynligheten for at hver av dem vinner.
c) Er spillet rettferdig? Lag nye regler som gjør det rettferdig.

### 7 Simulering med programmering

```python
import random

antall = 10000
treff = 0
for i in range(antall):
    summen = random.randint(1, 6) + random.randint(1, 6)
    if summen == 7:
        treff = treff + 1

print(treff / antall)
```

a) Hva gjør programmet? Hva tror du det skriver ut?
b) Kjør programmet flere ganger. Sammenlign med svaret ditt i oppgave 3b.
c) ⭐ Endre programmet så det finner sannsynligheten for at Ada vinner i oppgave 6.

## Fasit

**1** a) 1/6 &emsp; b) 3/6 = 1/2 &emsp; c) 4/6 = 2/3 &emsp; d) 1 − 1/6 = 5/6

**2** a) 3/12 = 1/4 &emsp; b) 7/12 &emsp; c) Nei, fargene er ikke like sannsynlige (rød 4/12, blå 3/12, gul 5/12). Men hver av de 12 kulene er like sannsynlig, så «hvilken kule» er en uniform modell.

**3** a) 36 utfall &emsp; b) 6/36 = 1/6, 1/36 og 6/36 = 1/6 (summene 10, 11 og 12 gir 3 + 2 + 1 utfall)

**4** a) KKK, KKM, KMK, KMM, MKK, MKM, MMK, MMM &emsp; b) 1/8 &emsp; c) 1 − 1/8 = 7/8

**5** a) 1/4 · 1/6 = 1/24 &emsp; b) 3/4 · 1/2 = 3/8

**6** b) Ada: 5 + 6 + 5 = 16 av 36 (4/9). Bo: 20 av 36 (5/9). &emsp; c) Nei, Bo har større sjanse. Eksempel på rettferdige regler: Ada vinner når summen er et partall, og Bo når den er et oddetall (18 av 36 hver).

**7** a) Kaster to terninger 10 000 ganger og finner den relative frekvensen for sum 7. Den blir omtrent 0,167 (1/6). &emsp; c) Bytt `if summen == 7:` med `if summen in (6, 7, 8):`, som gir omtrent 0,44.
