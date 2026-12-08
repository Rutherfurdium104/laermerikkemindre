import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Ett eller flere tekstfelt: "mal: tekst" eller "mal:\n  - a\n  - b"
const tekster = z
  .union([z.string(), z.array(z.string().nullable())])
  .nullish()
  .transform((v) => (v == null ? [] : (Array.isArray(v) ? v : [v]).filter((x): x is string => !!x && !!x.trim())));
const lenke = z.string().url().nullish().or(z.literal(''));

const timer = defineCollection({
  // Filnavn: 2026-11-27-9d-matte.md  (andre time samme dag: 2026-11-26-1p-1230.md)
  loader: glob({ pattern: '**/*.md', base: './innhold/timer', generateId: ({ entry }) => entry.replace(/\.md$/, '').split('/').pop()! }),
  schema: z.object({
    tittel: z.string().nullish(),
    // utkast = påbegynt, ikke ferdig. klar (eller tomt) = ferdig planlagt.
    status: z.enum(['utkast', 'klar']).nullish().transform((v) => v ?? 'klar'),
    mal: tekster,
    start_neste: z.string().nullish(),
    onenote: lenke,
    presentasjon: lenke,
    video: tekster,
    lenker: z.array(z.object({ tekst: z.string(), url: z.string().url() })).nullish(),
    illustrasjoner: tekster,
    ark: tekster,
    // Kompetansemål timen jobber med (id-er fra innhold/kompetansemal.yaml)
    kompetansemal: tekster,
    tagger: tekster,
    // Pomodoro på skjerm: true (3 × 20 min jobb, 5 min pause) eller { jobb, pause, okter, siste_pause }
    pomodoro: z
      .union([
        z.boolean(),
        z.object({ jobb: z.number().default(20), pause: z.number().default(5), okter: z.number().int().default(3), siste_pause: z.boolean().default(false) }),
      ])
      .nullish()
      .transform((v) => (v === true ? { jobb: 20, pause: 5, okter: 3, siste_pause: false } : v || null)),
  }),
});

// Arbeidsark: innhold/ark/<navn>.md
const ark = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './innhold/ark', generateId: ({ entry }) => entry.replace(/\.md$/, '').split('/').pop()! }),
  schema: z.object({
    tittel: z.string(),
    beskrivelse: z.string().nullish(),
    fag: tekster,
    trinn: tekster,
    tagger: tekster,
  }),
});

export const collections = { timer, ark };
