// Brukes i nettleseren: status for hver time i timeplanen og felles HTML for timekort.
import { plasser, type Plass, type Timeplan } from './timeplan';

export type PlanData = {
  timeplaner: Timeplan[];
  grupper: Record<string, { navn: string; farge?: string }>;
  timer: Record<string, { tittel: string; status: 'utkast' | 'klar'; mal: number; ill: number }>;
  prover: { dato: string; gruppe: string; tittel: string }[];
  base: string; nyFil: string; mal: string;
};
export type Status = 'ikke-planlagt' | 'utkast' | 'uten-mal' | 'klar';

export const lesPlanData = (): PlanData => JSON.parse(document.getElementById('plan-data')!.textContent!);
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function status(D: PlanData, p: Plass): Status {
  const t = D.timer[p.timeId];
  if (!t) return 'ikke-planlagt';
  if (t.status === 'utkast') return 'utkast';
  if (!t.mal) return 'uten-mal';
  return 'klar';
}
export const STATUSTEKST: Record<Status, string> = {
  'ikke-planlagt': 'Ikke planlagt', utkast: 'Utkast', 'uten-mal': 'Mangler mål', klar: 'Klar',
};
export const nyLenke = (D: PlanData, p: Plass) =>
  `${D.nyFil}?filename=${encodeURIComponent(p.timeId + '.md')}&value=${encodeURIComponent(D.mal)}`;
export const timeLenke = (D: PlanData, p: Plass) => `${D.base}time/${p.timeId}/`;

/** Ett timekort (brukes i ukeplan og oversikt) */
export function kort(D: PlanData, p: Plass): string {
  const g = D.grupper[p.gruppe] ?? { navn: p.gruppe };
  const t = D.timer[p.timeId];
  const st = status(D, p);
  const hode = `<div class="okt-tid">${p.start}–${p.slutt}${p.rom ? ' · rom ' + esc(p.rom) : ''}</div><div class="okt-navn">${esc(g.navn)}</div>`;
  const merke = st === 'klar' ? '' : `<span class="merke ${st}">${STATUSTEKST[st]}</span>`;
  const ill = t && t.ill ? `<span class="okt-ill" title="${t.ill} illustrasjon(er)">🎨 ${t.ill}</span>` : '';
  return t
    ? `<a class="okt planlagt st-${st}" style="--f:${g.farge}" href="${timeLenke(D, p)}">${hode}<div class="okt-plan">${esc(t.tittel || 'Uten tittel')}</div><div class="okt-fot">${merke}${ill}</div></a>`
    : `<div class="okt st-${st}" style="--f:${g.farge}">${hode}<a class="okt-ny" target="_blank" rel="noopener" href="${nyLenke(D, p)}" title="Lag ${p.timeId}.md på GitHub">＋ Planlegg</a></div>`;
}

/** Alle skoledager fra og med `fra`, `antall` dager (hopper over helg) */
export function skoledager(fra: Date, antall: number): Date[] {
  const ut: Date[] = [];
  const d = new Date(fra);
  while (ut.length < antall) {
    if (d.getDay() !== 0 && d.getDay() !== 6) ut.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return ut;
}
export { plasser };
