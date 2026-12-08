// Leser alt innhold fra innhold/ og illustrasjoner/ når siden bygges.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Timeplan } from './timeplan';
import { plasser, dato } from './timeplan';

export const REPO = 'Rutherfurdium104/laermerikkemindre';
export const GREN = 'main';
export const GITHUB = `https://github.com/${REPO}`;

const ROT = process.cwd();
// YAML 1.2 (standard i yaml-pakken) lar datoer som 2026-11-27 forbli tekst – det vil vi.
const lesYaml = (rel: string) => parse(fs.readFileSync(path.join(ROT, rel), 'utf8'));

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (p = '') => base + p.replace(/^\//, '');

// ---------- fag og grupper ----------
export type Fag = { id: string; navn: string; kort: string; farge: string; trinn: string[]; grupper: string[] };
export type Gruppe = { id: string; navn: string; kode?: string; fag: string };

const fagRaw = lesYaml('innhold/fag.yaml') as Record<string, any>;
export const fag: Fag[] = Object.entries(fagRaw).map(([id, f]) => ({
  id: String(id),
  navn: f.navn,
  kort: f.kort ?? f.navn,
  farge: f.farge ?? '#2f6fd6',
  trinn: (f.trinn ?? []).map(String),
  grupper: Object.keys(f.grupper ?? {}),
}));
export const fagMap = Object.fromEntries(fag.map((f) => [f.id, f]));
export const grupper: Record<string, Gruppe> = {};
for (const [fid, f] of Object.entries(fagRaw)) {
  for (const [gid, g] of Object.entries<any>(f.grupper ?? {})) {
    grupper[gid] = { id: gid, navn: String(g?.navn ?? gid), kode: g?.kode, fag: String(fid) };
  }
}
export const gruppeNavn = (gid: string) => {
  const g = grupper[gid];
  if (!g) return gid;
  const f = fagMap[g.fag];
  return f && f.grupper.length > 1 ? `${f.kort} ${g.navn}` : f?.kort ?? g.navn;
};

// ---------- tagger ----------
export const tagger: Record<string, string> = Object.fromEntries(
  Object.entries(lesYaml('innhold/tagger.yaml') ?? {}).map(([k, v]) => [String(k), String(v)]),
);
export const taggNavn = (t: string) => tagger[t] ?? t;

// ---------- timeplaner ----------
export const timeplaner: Timeplan[] = fs
  .readdirSync(path.join(ROT, 'innhold/timeplaner'))
  .filter((f) => /\.ya?ml$/.test(f))
  .map((f) => {
    const n = lesYaml(`innhold/timeplaner/${f}`);
    return {
      ...n,
      fra: String(n.fra),
      til: String(n.til),
      ab_referanse: n.ab_referanse ? { uke: Number(n.ab_referanse.uke), er: String(n.ab_referanse.er) } : undefined,
      unntak: Object.fromEntries(Object.entries(n.unntak ?? {}).map(([k, v]) => [String(k), String(v)])),
    } as Timeplan;
  })
  .sort((a, b) => a.fra.localeCompare(b.fra));

// ---------- gjøremål og prøver ----------
export type Gjoremal = { tekst: string; frist?: string; viktig?: boolean; gjort?: boolean };
export const gjoremal: Gjoremal[] = ((lesYaml('innhold/gjoremal.yaml') ?? []) as any[])
  .filter((g) => g && g.tekst && !g.gjort)
  .map((g) => ({ ...g, tekst: String(g.tekst), frist: g.frist ? String(g.frist) : undefined }));

export type Prove = { dato: string; gruppe: string; tittel: string };
export const prover: Prove[] = ((lesYaml('innhold/prover.yaml') ?? []) as any[])
  .map((p) => ({ dato: String(p.dato), gruppe: String(p.gruppe), tittel: String(p.tittel) }))
  .sort((a, b) => a.dato.localeCompare(b.dato));

// ---------- kompetansemål ----------
export type Kompetansemal = { id: string; tekst: string; forklaring?: string; plan: string; planNavn: string; fag?: string };
export type Laereplan = { id: string; navn: string; fag?: string; kilde?: string; mal: Kompetansemal[] };
const kmSti = path.join(ROT, 'innhold/kompetansemal.yaml');
export const laereplaner: Laereplan[] = Object.entries<any>(fs.existsSync(kmSti) ? lesYaml('innhold/kompetansemal.yaml') ?? {} : {}).map(([pid, p]) => ({
  id: String(pid),
  navn: String(p?.navn ?? pid),
  fag: p?.fag ? String(p.fag) : undefined,
  kilde: p?.kilde ? String(p.kilde) : undefined,
  mal: Object.entries<any>(p?.mal ?? {}).map(([mid, m]) => ({
    id: String(mid), tekst: String(m?.tekst ?? m ?? ''), forklaring: m?.forklaring ? String(m.forklaring) : undefined,
    plan: String(pid), planNavn: String(p?.navn ?? pid), fag: p?.fag ? String(p.fag) : undefined,
  })),
}));
export const kompetansemalMap: Record<string, Kompetansemal> = Object.fromEntries(laereplaner.flatMap((p) => p.mal.map((m) => [m.id, m])));
export const kompetansemalUrl = (id: string) => url(`kompetansemal/#${id}`);

// ---------- illustrasjoner ----------
export type Illustrasjon = {
  slug: string; tittel: string; beskrivelse: string; fag: string[]; trinn: string[]; tagger: string[];
  kilde: string | null; visning: 'html' | 'video' | 'bilde' | 'feil' | 'ukjent'; filer: string[];
  versjon?: string; feil?: string; kode?: string; kodefil?: string; advarsler: string[];
};
const manifestSti = path.join(ROT, 'src/generert/illustrasjoner.json');
export const illustrasjoner: Illustrasjon[] = fs.existsSync(manifestSti)
  ? JSON.parse(fs.readFileSync(manifestSti, 'utf8'))
  : [];
export const illustrasjonMap = Object.fromEntries(illustrasjoner.map((i) => [i.slug, i]));
export const illFil = (i: Illustrasjon, fil: string) => url(`grafikk/${i.slug}/${fil}?v=${i.versjon ?? ''}`);

// ---------- timer ----------
export type Time = {
  id: string; dato: string; gruppe: string; fag: string; start?: string; slutt?: string; rom?: string;
  tittel: string; status: 'utkast' | 'klar'; mal: string[]; start_neste?: string | null; onenote?: string | null; presentasjon?: string | null;
  video: string[]; lenker: { tekst: string; url: string }[]; illustrasjoner: string[]; ark: string[]; tagger: string[]; kompetansemal: string[];
  pomodoro: { jobb: number; pause: number; okter: number; siste_pause: boolean } | null;
  advarsler: string[]; entry: CollectionEntry<'timer'>;
};

let _timer: Time[] | null = null;
export async function hentTimer(): Promise<Time[]> {
  if (_timer) return _timer;
  const alle = await getCollection('timer');
  const ut: Time[] = [];
  for (const e of alle) {
    const advarsler: string[] = [];
    const m = e.id.match(/^(\d{4}-\d{2}-\d{2})-(.+?)(?:-(\d{4}))?$/);
    if (!m) {
      console.warn(`[timer] Ugyldig filnavn: ${e.id}.md (skal være ÅÅÅÅ-MM-DD-gruppe.md)`);
      continue;
    }
    let [, d, gruppe, hhmm] = m;
    if (!grupper[gruppe] && hhmm && grupper[`${gruppe}-${hhmm}`]) { gruppe = `${gruppe}-${hhmm}`; hhmm = undefined as any; }
    if (!grupper[gruppe]) {
      console.warn(`[timer] ${e.id}.md: ukjent gruppe «${gruppe}» (se innhold/fag.yaml)`);
      continue;
    }
    // finn plassen i timeplanen
    const dagens = plasser(timeplaner, dato(d)).filter((p) => p.gruppe === gruppe);
    const plass = hhmm ? dagens.find((p) => p.start.replace(':', '') === hhmm) : dagens[0];
    if (!plass) advarsler.push(`Fant ingen ${gruppeNavn(gruppe)}-time i timeplanen ${d}${hhmm ? ' kl. ' + hhmm : ''}.`);
    if (e.data.mal.length === 0) advarsler.push('Timen har ingen mål ennå (mal:). Målene vises for elevene i presentasjonsmodus.');
    for (const t of e.data.tagger) if (!tagger[t]) advarsler.push(`Ukjent tagg «${t}» – legg den til i innhold/tagger.yaml.`);
    for (const s of e.data.illustrasjoner) if (!illustrasjonMap[s]) advarsler.push(`Fant ingen illustrasjon som heter «${s}».`);
    for (const k of e.data.kompetansemal) if (!kompetansemalMap[k]) advarsler.push(`Ukjent kompetansemål «${k}» – se innhold/kompetansemal.yaml.`);
    const arkIder = new Set((await hentArk()).map((a) => a.id));
    for (const s of e.data.ark) if (!arkIder.has(s)) advarsler.push(`Fant ikke arbeidsarket «${s}» i innhold/ark/.`);
    ut.push({
      id: e.id, dato: d, gruppe, fag: grupper[gruppe].fag,
      start: plass?.start ?? (hhmm ? `${hhmm.slice(0, 2)}:${hhmm.slice(2)}` : undefined),
      slutt: plass?.slutt, rom: plass?.rom,
      tittel: e.data.tittel ?? '', status: e.data.status, mal: e.data.mal, start_neste: e.data.start_neste,
      onenote: e.data.onenote || null, presentasjon: e.data.presentasjon || null,
      video: e.data.video, lenker: e.data.lenker ?? [], illustrasjoner: e.data.illustrasjoner, ark: e.data.ark, tagger: e.data.tagger, kompetansemal: e.data.kompetansemal, pomodoro: e.data.pomodoro,
      advarsler, entry: e,
    });
  }
  ut.sort((a, b) => (a.dato + (a.start ?? '')).localeCompare(b.dato + (b.start ?? '')));
  _timer = ut;
  return ut;
}

export const timeUrl = (id: string) => url(`time/${id}/`);
export const redigerUrl = (rel: string) => `${GITHUB}/edit/${GREN}/${rel}`;
export const nyFilUrl = (mappe: string, filnavn: string, innhold: string) =>
  `${GITHUB}/new/${GREN}/${mappe}?filename=${encodeURIComponent(filnavn)}&value=${encodeURIComponent(innhold)}`;

export const TIMEMAL = `---
status: utkast   # endre til klar når timen er ferdig planlagt
tittel:
mal:
  -
illustrasjoner: []
kompetansemal: []
onenote:
presentasjon:
video:
start_neste:
tagger: []
---
1.
`;

export function youtubeEmbed(u: string): string | null {
  const m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

// ---------- arbeidsark ----------
let _ark: CollectionEntry<'ark'>[] | null = null;
export async function hentArk() {
  if (!_ark) _ark = (await getCollection('ark')).sort((a, b) => a.data.tittel.localeCompare(b.data.tittel, 'nb'));
  return _ark;
}
export const arkUrl = (id: string) => url(`ark/${id}/`);
