// Pakker inn alt fra en "## Lærernotater"- eller "## Fasit"-overskrift og fram til neste
// h2 (eller slutten) i <section class="laerer"> / <section class="fasit">.
// Da kan lærernotater skjules i presentasjonsmodus og fasit skjules på arbeidsark.
const SEKSJONER = { 'lærernotater': 'laerer', 'fasit': 'fasit' };

const tekst = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(tekst).join(''));

export default function rehypeSeksjoner() {
  return (tre) => {
    const ut = [];
    let aktiv = null;
    for (const node of tre.children) {
      const erH2 = node.type === 'element' && node.tagName === 'h2';
      if (erH2) {
        const klasse = SEKSJONER[tekst(node).trim().toLowerCase()];
        aktiv = null;
        if (klasse) {
          aktiv = { type: 'element', tagName: 'section', properties: { className: [klasse] }, children: [] };
          ut.push(aktiv);
        }
      }
      (aktiv ? aktiv.children : ut).push(node);
    }
    tre.children = ut;
  };
}
