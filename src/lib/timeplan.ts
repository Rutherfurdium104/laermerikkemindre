// Ren logikk for timeplan og A/B-uker. Brukes både når siden bygges og i nettleseren.

export type Okt = { tid: string; gruppe: string; rom?: string };
export type Dag = 'mandag' | 'tirsdag' | 'onsdag' | 'torsdag' | 'fredag';
export type Ukeplan = Partial<Record<Dag, Okt[]>>;
export type Timeplan = {
  navn: string;
  fra: string;
  til: string;
  ab_referanse?: { uke: number; er: 'A' | 'B' };
  unntak?: Record<string, 'A' | 'B' | 'fri'>;
  alle_uker?: Ukeplan;
  kun_a?: Ukeplan;
  kun_b?: Ukeplan;
};

export const DAGER: Dag[] = ['mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag'];

/** 'YYYY-MM-DD' -> Date (lokal midnatt) */
export function dato(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function iso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function leggTil(d: Date, dager: number): Date {
  const n = new Date(d);
  n.setDate(n.getDate() + dager);
  return n;
}
export function mandag(d: Date): Date {
  return leggTil(d, -((d.getDay() + 6) % 7));
}
export function isoUke(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dag = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dag);
  const aarStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - aarStart.getTime()) / 864e5 + 1) / 7);
}
/** Mandagen i ISO-uke `uke` i år `aar` */
function mandagIUke(aar: number, uke: number): Date {
  const jan4 = new Date(aar, 0, 4);
  return leggTil(mandag(jan4), (uke - 1) * 7);
}

export function timeplanFor(planer: Timeplan[], d: Date): Timeplan | undefined {
  const s = iso(d);
  return planer.find((p) => p.fra <= s && s <= p.til);
}

/** 'A', 'B', 'fri' eller null (ingen timeplan gjelder) */
export function ukeType(planer: Timeplan[], d: Date): 'A' | 'B' | 'fri' | null {
  const p = timeplanFor(planer, d) ?? timeplanFor(planer, leggTil(mandag(d), 4)) ?? timeplanFor(planer, mandag(d));
  if (!p) return null;
  const unntak = p.unntak?.[String(isoUke(d))];
  if (unntak) return unntak;
  if (!p.ab_referanse) return 'A';
  const ref = mandagIUke(dato(p.fra).getFullYear(), p.ab_referanse.uke);
  const uker = Math.round((mandag(d).getTime() - ref.getTime()) / (7 * 864e5));
  const lik = Math.abs(uker) % 2 === 0;
  return lik ? p.ab_referanse.er : p.ab_referanse.er === 'A' ? 'B' : 'A';
}

export type Plass = Okt & { dato: string; start: string; slutt: string; timeId: string; ukeType: 'A' | 'B' };

/** Alle timer (plasser i timeplanen) en gitt dato, med forventet id på timefilen. */
export function plasser(planer: Timeplan[], d: Date): Plass[] {
  const dagNavn = DAGER[(d.getDay() + 6) % 7];
  if (d.getDay() === 0 || d.getDay() === 6) return [];
  const p = timeplanFor(planer, d);
  const type = ukeType(planer, d);
  if (!p || !type || type === 'fri') return [];
  const okter = [...(p.alle_uker?.[dagNavn] ?? []), ...((type === 'A' ? p.kun_a : p.kun_b)?.[dagNavn] ?? [])];
  okter.sort((a, b) => a.tid.localeCompare(b.tid));
  const sett = new Set<string>();
  const s = iso(d);
  return okter.map((o) => {
    const [start, slutt] = o.tid.split('-').map((x) => x.trim());
    const forste = !sett.has(o.gruppe);
    sett.add(o.gruppe);
    const timeId = forste ? `${s}-${o.gruppe}` : `${s}-${o.gruppe}-${start.replace(':', '')}`;
    return { ...o, dato: s, start, slutt, timeId, ukeType: type };
  });
}

const DAGNAVN = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
export function penDato(s: string, medDag = true): string {
  const d = dato(s);
  const kort = `${d.getDate()}.${d.getMonth() + 1}`;
  return medDag ? `${DAGNAVN[d.getDay()]} ${kort}` : kort;
}
export function stor(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
