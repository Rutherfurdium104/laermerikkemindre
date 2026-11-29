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
    tagger: tekster,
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
