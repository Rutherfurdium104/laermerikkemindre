// Artsprøve evertebrater – flashcards, øving og oppslag.
// Data: window.ARTER (arter.js, generert fra artslista). Bilder hentes fra iNaturalist
// (reserve: Wikipedia) i nettleseren og huskes i localStorage.
(() => {
  'use strict';
  const ARTER = window.ARTER || [];
  const $ = (s) => document.querySelector(s);
  const el = (tag, attr = {}, ...barn) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const b of barn.flat(Infinity)) if (b != null && b !== false) e.append(b instanceof Node ? b : String(b));
    return e;
  };

  // ---------------- lagring ----------------
  const les = (k, std) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : std; } catch { return std; } };
  const skriv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let usikre = new Set(les('bio-usikre', []));
  let rekkeRiktig = les('bio-riktig-paa-rad', {});
  const lagreUsikre = () => { skriv('bio-usikre', [...usikre]); $('#antUsikre').textContent = usikre.size; };
  const settUsikker = (id, på) => {
    if (på) usikre.add(id); else usikre.delete(id);
    lagreUsikre();
    document.querySelectorAll(`[data-stjerne="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', på));
    document.querySelectorAll(`.artkort[data-id="${id}"]`).forEach((k) => k.classList.toggle('usikker', på));
  };

  // ---------------- navn og nivåer ----------------
  const NIVAA = ['rekke', 'underrekke', 'infrarekke', 'overklasse', 'klasse', 'underklasse', 'infraklasse',
    'orden', 'underorden', 'overfamilie', 'familie', 'underfamilie', 'slekt', 'art'];
  const NIVAA_NAVN = { rekke: 'Rekke', underrekke: 'Underrekke', klasse: 'Klasse', underklasse: 'Underklasse',
    orden: 'Orden', underorden: 'Underorden', overfamilie: 'Overfamilie', familie: 'Familie',
    underfamilie: 'Underfamilie', slekt: 'Slekt', art: 'Art', stadium: 'Stadium' };
  const nivaaListe = (a) => NIVAA.filter((n) => a.nivaa[n]).map((n) => [n, a.nivaa[n]]);
  const navnTekst = (d) => {
    if (!d) return '';
    if (d.no && d.la) return `${d.no} (${d.la}${d.sp ? ' sp.' : ''})`;
    return d.no || (d.la + (d.sp ? ' sp.' : ''));
  };
  const tittel = (a) => a.hoved === 'stadium' ? a.stadium : navnTekst(a.nivaa[a.hoved]);
  const rekkeAv = (a) => a.nivaa.rekke;

  const stige = (a, ol) => {
    ol.replaceChildren();
    for (const [n, d] of nivaaListe(a)) {
      ol.append(el('li', { class: n === a.hoved ? 'hoved' : null },
        el('span', { class: 'niv' }, NIVAA_NAVN[n] || n),
        el('span', {},
          d.no ? el('span', { class: 'no' }, d.no) : null,
          d.no && d.la ? ' ' : null,
          d.la ? el('span', { class: d.no ? 'la' : 'no la' }, d.no ? `(${d.la}${d.sp ? ' sp.' : ''})` : d.la + (d.sp ? ' sp.' : '')) : null,
          d.info ? el('span', { class: 'la' }, ` – ${d.info}`) : null,
          d.lista ? el('span', { class: 'lista', title: 'Slik står det i artslista' }, `lista: «${d.lista}»`) : null)));
    }
    if (a.stadium) ol.append(el('li', { class: 'hoved' }, el('span', { class: 'niv' }, 'Stadium'), el('span', { class: 'no' }, a.stadium)));
  };
  const adbLenke = (navn) => `https://www.google.com/search?q=${encodeURIComponent('site:artsdatabanken.no ' + navn)}`;
  const kjennetegnInnhold = (a) => [
    a.kjennetegn ? el('span', {}, el('b', {}, 'Kjennetegn: '), a.kjennetegn) : null,
    a.eksempel ? el('span', { class: 'eks' }, ' Bildene viser norske eksempler: ', a.eksempel.map((e) => e.no ? `${e.no} (${e.la})` : e.la).join(', '), '.') : null,
  ].filter(Boolean);
  const merknadTekst = (a) => [a.merknad, a.merknad_gruppe].filter(Boolean).join(' ');

  // ---------------- bilder ----------------
  const BILDE_CACHE = 'bio-bilde-v4:';
  const ventende = new Map();
  // Høflig mot iNaturalist: ett kall om gangen, minst 450 ms mellom. Det du ser på nå (hast) går først.
  const kø = []; let køGår = false, sisteKall = 0;
  const hasteNavn = new Set();
  const AVBRUTT = new Error('avbrutt');
  // Fjerner ventende kall som ikke haster (f.eks. kort som ikke vises lenger etter et nytt søk).
  const avbrytKø = () => {
    for (const j of kø.filter((j) => !j.hast && !hasteNavn.has(j.tag))) { kø.splice(kø.indexOf(j), 1); j.feil(AVBRUTT); }
  };
  const iKø = (fn, hast, tag) => new Promise((ok, feil) => {
    const jobb = { fn, ok, feil, tag, hast };
    if (hast || hasteNavn.has(tag)) kø.unshift(jobb); else kø.push(jobb);
    if (!køGår) kjørKø();
  });
  const kjørKø = async () => {
    køGår = true;
    while (kø.length) {
      const j = kø.shift();
      const vent = sisteKall + 450 - Date.now();
      if (vent > 0) await new Promise((r) => setTimeout(r, vent));
      sisteKall = Date.now();
      try { j.ok(await j.fn()); } catch (e) { j.feil(e); }
    }
    køGår = false;
  };
  const hentJson = async (u) => {
    const r = await fetch(u);
    if (r.status === 429) { await new Promise((s) => setTimeout(s, 4000)); const r2 = await fetch(u); if (!r2.ok) throw new Error(r2.status); return r2.json(); }
    if (!r.ok) throw new Error(r.status);
    return r.json();
  };
  const foto = (p, norge = false) => ({
    norge,
    u: p.medium_url || (p.url || '').replace('/square.', '/medium.'),
    stor: p.large_url || (p.medium_url || p.url || '').replace(/\/(square|medium)\./, '/large.'),
    a: (p.attribution || '').replace(/\s*\(c\)\s*/i, '© '),
  });
  const fraINat = async (navn, hast) => {
    const s = await iKø(() => hentJson(`https://api.inaturalist.org/v1/taxa?q=${encodeURIComponent(navn)}&per_page=10`), hast, navn);
    const lav = navn.toLowerCase();
    const k = s.results || [];
    const t = k.find((x) => x.name.toLowerCase() === lav && x.is_active)
      || k.find((x) => x.name.toLowerCase() === lav)
      || k.find((x) => (x.matched_term || '').toLowerCase() === lav);
    if (!t || !t.default_photo) return null;
    return { kilde: 'iNaturalist', id: t.id, lenke: `https://www.inaturalist.org/taxa/${t.id}`, bilder: [foto(t.default_photo)], alle: false };
  };
  // iNaturalist sin id for Norge slås opp én gang og huskes.
  let norgeId = les('bio-norge-id', null);
  const hentNorge = async (hast) => {
    if (norgeId) return norgeId;
    const d = await iKø(() => hentJson('https://api.inaturalist.org/v1/places/autocomplete?q=Norway&per_page=10'), hast);
    const p = (d.results || []).find((x) => x.admin_level === 0 && /^(Norway|Norge)$/i.test(x.name))
      || (d.results || []).find((x) => x.admin_level === 0);
    if (p) { norgeId = p.id; skriv('bio-norge-id', norgeId); }
    return norgeId;
  };
  const LISENSER = 'cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd';
  const fraNorge = async (taxonId, hast, navn) => {
    const sted = await hentNorge(hast || hasteNavn.has(navn));
    if (!sted) return [];
    const d = await iKø(() => hentJson(`https://api.inaturalist.org/v1/observations?taxon_id=${taxonId}&place_id=${sted}&quality_grade=research&photos=true&photo_license=${LISENSER}&order_by=votes&per_page=12`), hast, navn);
    return (d.results || []).map((o) => o.photos && o.photos[0]).filter(Boolean).map((p) => foto(p, true));
  };
  const fraWiki = async (tittel) => {
    for (const språk of ['en', 'no']) {
      try {
        const d = await hentJson(`https://${språk}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(tittel.replace(/ /g, '_'))}`);
        const u = d.thumbnail?.source; const stor = d.originalimage?.source || u;
        if (u) return { kilde: 'Wikipedia', lenke: d.content_urls?.desktop?.page, bilder: [{ u, stor, a: 'Wikimedia Commons' }], alle: true };
      } catch {}
    }
    return null;
  };
  // Henter bilder for et navn. alle = true gir alle bildene iNaturalist har valgt ut (ett kall til).
  const hentBilder = (navn, { alle = false, hast = false } = {}) => {
    if (!navn) return Promise.resolve(null);
    const nøkkel = navn + (alle ? '|alle' : '');
    if (hast) {
      // Noe du ser på nå: flytt eventuelle ventende kall for dette navnet først i køen
      hasteNavn.add(navn);
      const mine = kø.filter((j) => j.tag === navn);
      for (const j of mine) kø.splice(kø.indexOf(j), 1);
      kø.unshift(...mine);
    }
    if (ventende.has(nøkkel)) return ventende.get(nøkkel);
    const p = (async () => {
      let res = les(BILDE_CACHE + navn, null);
      const gammelTom = res && !res.bilder?.length && res.tid < Date.now() - 864e5;
      if (!res || gammelTom) {
        res = null;
        const wiki = navn.startsWith('wiki:');
        const ren = wiki ? navn.slice(5) : navn;
        if (!wiki) { try { res = await fraINat(ren, hast); } catch (e) { if (e === AVBRUTT) throw e; } }
        if (!res) res = await fraWiki(ren);
        skriv(BILDE_CACHE + navn, res || { bilder: [], tid: Date.now() });
      }
      if (res && res.bilder?.length && alle && !res.alle && res.id) {
        // iNaturalist sine utvalgte bilder (oftest hele dyret) først, så funn fra Norge, flettet.
        let norske = [], utvalgte = [];
        try {
          const d = await iKø(() => hentJson(`https://api.inaturalist.org/v1/taxa/${res.id}`), hast, navn);
          utvalgte = (d.results?.[0]?.taxon_photos || []).map((tp) => tp.photo).filter(Boolean).map((p) => foto(p));
        } catch (e) { if (e === AVBRUTT) throw e; }
        try { norske = await fraNorge(res.id, hast, navn); } catch (e) { if (e === AVBRUTT) throw e; }
        const alleBilder = [...utvalgte.slice(0, 2)];
        for (let i = 0; i < 12; i++) { if (norske[i]) alleBilder.push(norske[i]); if (utvalgte[i + 2]) alleBilder.push(utvalgte[i + 2]); }
        if (!alleBilder.length) alleBilder.push(...res.bilder);
        res = { ...res, bilder: alleBilder.slice(0, 20), alle: true, norske: norske.length };
        skriv(BILDE_CACHE + navn, res);
      }
      return res && res.bilder?.length ? res : null;
    })().catch((e) => { if (e === AVBRUTT) return null; throw e; });
    ventende.set(nøkkel, p);
    p.finally(() => ventende.delete(nøkkel));
    return p;
  };
  // Samler bildene for en oppføring (kan ha flere eksempelarter).
  const eksNavn = (a, latin) => {
    const e = (a.eksempel || []).find((x) => x.la === latin);
    return e ? (e.no ? `${e.no} (${e.la})` : e.la) : null;
  };
  const bilderFor = async (a, { alle = false, hast = false, bareForste = false } = {}) => {
    const navn = bareForste ? a.bilde.slice(0, 1) : a.bilde;
    const res = await Promise.all(navn.map((n) => hentBilder(n, { alle, hast })));
    const bilder = [];
    res.forEach((r, i) => { if (r) for (const b of r.bilder) bilder.push({ ...b, kilde: r.kilde, lenke: r.lenke, eks: eksNavn(a, navn[i]) }); });
    if (!bilder.length) return null;
    // Bland eksempelartene slik at bilde 0, 1, 2 … går på rundgang mellom dem
    const perArt = res.map((r, i) => bilder.filter((b) => b.eks === eksNavn(a, navn[i]) && b.lenke === r?.lenke));
    const rund = [];
    for (let k = 0; rund.length < bilder.length && k < 50; k++) for (const liste of perArt) if (liste[k]) rund.push(liste[k]);
    return { bilder: rund.length ? rund : bilder };
  };
  const kreditt = (b) => el('span', { class: 'kred' },
    b.eks ? el('b', {}, `Eksempel: ${b.eks} · `) : null,
    b.norge ? 'funnet i Norge · ' : '',
    `${b.a || ''} · `, el('a', { href: b.lenke, target: '_blank', rel: 'noopener' }, b.kilde));
  // Viser flere bilder samtidig i en boks: ett stort og resten mindre ved siden av.
  // start = hvilket bilde vi begynner på (null = tilfeldig). Returnerer antall bilder totalt.
  const visBilder = async (boks, a, { antall = 4, start = null, stor = true, hastig = true, kreditt: medKreditt = true, bareForste = false } = {}) => {
    const token = Symbol(); boks._token = token;
    boks.replaceChildren(el('div', { class: 'laster' }, 'Henter bilder …'));
    const res = await bilderFor(a, { alle: true, hast: hastig, bareForste });
    if (boks._token !== token) return 0;
    if (!res) { boks.replaceChildren(el('div', { class: 'laster' }, 'Fant ikke bilde. Søk på navnet i oppslaget eller på nett.')); return 0; }
    const alle = res.bilder;
    const n = Math.min(antall, alle.length);
    const fra = start == null ? Math.floor(Math.random() * alle.length) : start;
    const valgt = Array.from({ length: n }, (_, i) => alle[(fra + i) % alle.length]);
    const grid = el('div', { class: `bildegrid n${n}` }, valgt.map((b, i) => {
      const img = el('img', { src: stor && i === 0 ? b.stor : b.u, alt: 'Bilde av dyret', loading: 'lazy' });
      img.onerror = () => { if (img.src !== b.u) img.src = b.u; };
      if (stor) img.addEventListener('click', (e) => { e.stopPropagation(); visStort(b); });
      return el('figure', {}, img, medKreditt ? kreditt(b) : null);
    }));
    boks.replaceChildren(grid);
    return alle.length;
  };
  const visStort = (b) => {
    const d = $('#stortBilde');
    const img = el('img', { src: b.stor, alt: 'Bilde av dyret' });
    img.onerror = () => { if (img.src !== b.u) img.src = b.u; };
    $('#stortBildeInnhold').replaceChildren(img, el('p', { class: 'dempet' }, b.eks ? `Eksempel: ${b.eks} · ` : '', b.norge ? 'funnet i Norge · ' : '', `${b.a || ''} · ${b.kilde}`));
    if (!d.open) d.showModal();
  };

  // ---------------- filter ----------------
  const rekker = [];
  for (const a of ARTER) { const r = rekkeAv(a); if (r && !rekker.find((x) => x.la === r.la)) rekker.push(r); }
  const gruppeVelg = $('#gruppe');
  for (const r of rekker) gruppeVelg.append(el('option', { value: r.la }, navnTekst(r)));
  gruppeVelg.value = les('bio-gruppe', '');
  $('#bareUsikre').checked = les('bio-bare-usikre', false);
  const filtrert = () => ARTER.filter((a) =>
    (!gruppeVelg.value || rekkeAv(a)?.la === gruppeVelg.value) && (!$('#bareUsikre').checked || usikre.has(a.id)));
  const filterEndret = () => {
    skriv('bio-gruppe', gruppeVelg.value); skriv('bio-bare-usikre', $('#bareUsikre').checked);
    nyBunke(); tegnListe();
  };
  gruppeVelg.addEventListener('change', filterEndret);
  $('#bareUsikre').addEventListener('change', filterEndret);
  lagreUsikre();

  const bland = (xs) => { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ================= FLASHCARDS =================
  let bunke = [], pos = 0, snudd = false, bildeNr = null, bildeAntall = 0, historikk = [];
  const nyBunke = () => { bunke = bland(filtrert()); pos = 0; historikk = []; visKort(); };
  const visKort = () => {
    const tom = !bunke.length;
    $('#flashkort').hidden = tom;
    if (tom) { $('#kortTeller').textContent = $('#bareUsikre').checked ? 'Ingen usikre her – bra jobba! Slå av «bare usikre» for å øve på alt.' : 'Ingen kort.'; return; }
    if (pos >= bunke.length) { $('#kortTeller').textContent = 'Ferdig med bunken! Blander på nytt …'; nyBunke(); return; }
    const a = bunke[pos];
    snudd = false; bildeNr = null;
    $('#kortTeller').textContent = `Kort ${pos + 1} av ${bunke.length}` + (usikre.has(a.id) ? ' · ★ usikker' : '');
    $('#kortForside').hidden = false; $('#kortBakside').hidden = true;
    const navnForst = $('#navnForst').checked;
    $('#kortSporsmal').textContent = navnForst ? 'Hvordan ser den ut, og hvor hører den hjemme?' : (a.hoved === 'stadium' ? 'Hva er dette (hvilket stadium)?' : 'Hva er dette? Gå gjennom rekke → klasse → orden → familie → slekt → art.');
    if (navnForst) $('#kortBilde').replaceChildren(el('div', { class: 'navnforst' }, tittel(a)));
    else {
      bildeNr = null;
      visBilder($('#kortBilde'), a, { antall: 4 }).then((n) => { bildeAntall = n; $('#nyttBilde').disabled = n <= 4; });
    }
    // Forhåndslast neste
    if (bunke[pos + 1]) bilderFor(bunke[pos + 1], { alle: true });
  };
  const snu = () => {
    if (!bunke.length || snudd) return;
    const a = bunke[pos]; snudd = true;
    $('#kortForside').hidden = true; $('#kortBakside').hidden = false;
    $('#kortTittel').textContent = tittel(a);
    $('#kortKjenn').replaceChildren(...kjennetegnInnhold(a));
    $('#kortKjenn').hidden = !a.kjennetegn && !a.eksempel;
    stige(a, $('#kortStige'));
    const m = merknadTekst(a); $('#kortMerknad').hidden = !m; $('#kortMerknad').textContent = m;
    if ($('#navnForst').checked) visBilder($('#kortBilde'), a, { antall: 4 }).then((n) => { bildeAntall = n; $('#nyttBilde').disabled = n <= 4; });
  };
  const vurder = (kunne) => {
    if (!bunke.length) return;
    if (!snudd) { snu(); return; }
    const a = bunke[pos];
    historikk.push(pos);
    if (kunne) {
      rekkeRiktig[a.id] = (rekkeRiktig[a.id] || 0) + 1;
      if (rekkeRiktig[a.id] >= 2 && usikre.has(a.id)) settUsikker(a.id, false);
    } else {
      rekkeRiktig[a.id] = 0;
      settUsikker(a.id, true);
      // legg kortet inn igjen litt senere i bunken
      const ny = Math.min(bunke.length, pos + 4 + Math.floor(Math.random() * 4));
      bunke.splice(ny, 0, a);
    }
    skriv('bio-riktig-paa-rad', rekkeRiktig);
    pos++; visKort();
  };
  $('#snu').addEventListener('click', snu);
  $('#kunne').addEventListener('click', () => vurder(true));
  $('#kunneIkke').addEventListener('click', () => vurder(false));
  $('#hopp').addEventListener('click', () => { historikk.push(pos); pos++; visKort(); });
  $('#forrige').addEventListener('click', () => { if (historikk.length) { pos = historikk.pop(); visKort(); } });
  $('#bland').addEventListener('click', nyBunke);
  $('#navnForst').addEventListener('change', visKort);
  $('#nyttBilde').addEventListener('click', () => {
    if (!bunke[pos]) return;
    bildeNr = (bildeNr ?? 0) + 4;
    visBilder($('#kortBilde'), bunke[pos], { antall: 4, start: bildeNr });
  });

  // ================= PRØVE =================
  const VEKT = { art: 4, slekt: 4, familie: 4, orden: 4, underorden: 1, overfamilie: 1, underfamilie: 1, klasse: 2, underklasse: 1, rekke: 1, underrekke: 1 };
  const normal = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\b(sp|spp)\.?$/g, '').replace(/[^a-z0-9æøå ]/g, ' ').replace(/\s+/g, ' ').trim();
  const avstand = (a, b) => {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let f = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const g = [i]; for (let j = 1; j <= n; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; }
    return f[n];
  };
  const alternativer = (d) => {
    const ut = new Set();
    const leggTil = (s) => { if (!s) return; for (const i of String(s).match(/\(([^)]*)\)/g) || []) leggTil(i.slice(1, -1)); for (const del of String(s).replace(/\(.*?\)/g, '').split('/')) { const n = normal(del); if (n) ut.add(n); } const hel = normal(s); if (hel) ut.add(hel); };
    leggTil(d.no); leggTil(d.la); leggTil(d.lista); if (d.info) leggTil(d.info);
    // «Dictyoptera/Blattodea» og «Ectoprocta/Bryozoa» godtas begge (deles på /)
    return [...ut];
  };
  const sjekkSvar = (svar, fasit) => {
    const deler = [svar, ...(svar.match(/\(([^)]*)\)/g) || []).map((x) => x.slice(1, -1)), svar.replace(/\(.*?\)/g, '')];
    let best = Infinity;
    for (const s of deler) {
      const n = normal(s); if (!n) continue;
      for (const f of fasit) {
        if (n === f) return 0;
        const tol = f.length >= 10 ? 2 : f.length >= 5 ? 1 : 0;
        const d = avstand(n, f); if (d <= tol) best = Math.min(best, d);
      }
    }
    return best;
  };
  let prove = null, klokkeId = null;
  const lagSpørsmål = (a) => {
    if (a.hoved === 'stadium') return { nivaa: 'stadium', tekst: 'Hva kalles dette (stadium/larve)?', fasit: [...new Set(a.stadium.split('/').map(normal).concat(normal(a.stadium)))], visning: a.stadium };
    const valg = nivaaListe(a).filter(([n]) => VEKT[n]);
    const sum = valg.reduce((s, [n]) => s + VEKT[n], 0);
    let r = Math.random() * sum, [n, d] = valg[0];
    for (const v of valg) { r -= VEKT[v[0]]; if (r <= 0) { [n, d] = v; break; } }
    const fasit = alternativer(d);
    return { nivaa: n, tekst: `Hvilken ${NIVAA_NAVN[n].toLowerCase()} tilhører dette dyret?`.replace('Hvilken art tilhører dette dyret?', 'Hvilken art er dette?'), fasit: fasit.filter(Boolean), visning: navnTekst(d) };
  };
  $('#startProve').addEventListener('click', () => {
    const utvalg = filtrert();
    if (!utvalg.length) { alert('Ingen arter i utvalget. Endre filteret øverst.'); return; }
    const antall = Math.max(1, Number($('#antSpm').value) || 50);
    let liste = [];
    while (liste.length < antall) liste = liste.concat(bland(utvalg));
    liste = liste.slice(0, antall);
    prove = { liste: liste.map((a) => ({ a, s: lagSpørsmål(a) })), i: 0, svar: [], direkte: $('#direkteSvar').checked, venter: false,
      slutt: Number($('#tid').value) > 0 ? Date.now() + Number($('#tid').value) * 60000 : null };
    $('#proveStart').hidden = true; $('#proveSlutt').hidden = true; $('#proveAktiv').hidden = false;
    clearInterval(klokkeId);
    if (prove.slutt) { klokkeId = setInterval(tikk, 500); tikk(); } else $('#klokke').textContent = '';
    visSpm();
    // forhåndslast de første bildene
    prove.liste.slice(1, 3).forEach((x) => bilderFor(x.a, { alle: true }));
  });
  const tikk = () => {
    if (!prove?.slutt) return;
    const igjen = Math.max(0, prove.slutt - Date.now());
    const m = Math.floor(igjen / 60000), s = Math.floor(igjen / 1000) % 60;
    $('#klokke').textContent = `${m}:${String(s).padStart(2, '0')}`;
    $('#klokke').classList.toggle('lite', igjen < 120000);
    if (!igjen) avsluttProve(true);
  };
  const visSpm = () => {
    const x = prove.liste[prove.i];
    $('#proveTeller').textContent = `Spørsmål ${prove.i + 1} av ${prove.liste.length} · ${prove.svar.filter((s) => s.riktig).length} riktige så langt`;
    $('#proveSporsmal').textContent = x.s.tekst;
    $('#svar').value = ''; $('#svar').disabled = false; $('#svarKnapp').textContent = 'Svar';
    $('#proveFasit').hidden = true; prove.venter = false;
    visBilder($('#proveBilde'), x.a, { antall: 3 });
    $('#svar').focus();
    const neste = prove.liste[prove.i + 1]; if (neste) bilderFor(neste.a, { alle: true });
  };
  $('#proveSkjema').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!prove) return;
    if (prove.venter) { neste(); return; }
    const x = prove.liste[prove.i];
    const svar = $('#svar').value.trim();
    const d = svar ? sjekkSvar(svar, x.s.fasit) : Infinity;
    const riktig = d !== Infinity;
    prove.svar.push({ ...x, gitt: svar, riktig, nesten: riktig && d > 0 });
    if (!riktig) settUsikker(x.a.id, true);
    if (!prove.direkte) { neste(); return; }
    const f = $('#proveFasit');
    f.className = 'fasit ' + (!riktig ? 'galt' : d > 0 ? 'nesten' : 'ok');
    const ol = el('ol', { class: 'stige' }); stige(x.a, ol);
    f.replaceChildren(
      el('h3', {}, !riktig ? `✗ Feil – riktig ${NIVAA_NAVN[x.s.nivaa].toLowerCase()}: ${x.s.visning}` : d > 0 ? `≈ Godkjent, men sjekk skrivemåten: ${x.s.visning}` : `✓ Riktig: ${x.s.visning}`),
      riktig ? null : el('p', { class: 'dempet' }, svar ? `Du skrev «${svar}». Lagt til i usikre.` : 'Ingen svar. Lagt til i usikre.'),
      a_kjenn(x.a), ol, el('p', { class: 'dempet' }, 'Trykk Enter for neste.'));
    f.hidden = false; prove.venter = true;
    $('#svar').disabled = true; $('#svarKnapp').textContent = 'Neste';
    $('#svarKnapp').focus();
  });
  const a_kjenn = (a) => a.kjennetegn ? el('p', { class: 'kjenn' }, ...kjennetegnInnhold(a)) : null;
  const neste = () => { prove.i++; if (prove.i >= prove.liste.length) avsluttProve(false); else visSpm(); };
  const avsluttProve = (tidUte) => {
    clearInterval(klokkeId);
    if (!prove) return;
    const p = prove; prove = null;
    $('#proveAktiv').hidden = true;
    const riktige = p.svar.filter((s) => s.riktig).length;
    const feil = p.svar.filter((s) => !s.riktig);
    const nesten = p.svar.filter((s) => s.nesten);
    const ubesvart = p.liste.length - p.svar.length;
    const boks = $('#proveSlutt');
    const rad = (s) => {
      const t = el('div', { class: 'tommel' }); visBilder(t, s.a, { antall: 1, start: 0, stor: false, kreditt: false });
      return el('li', {}, t, el('div', {},
        el('b', {}, `${NIVAA_NAVN[s.s.nivaa]}: ${s.s.visning}`), el('br'),
        el('span', { class: 'dempet' }, s.gitt ? `Du skrev «${s.gitt}»` : 'Ikke besvart'), el('br'),
        el('span', { class: 'dempet' }, tittel(s.a))));
    };
    boks.replaceChildren(
      el('h2', {}, `${riktige} av ${p.liste.length} riktige${tidUte ? ' – tiden er ute!' : ''}`),
      el('p', {}, `${Math.round(100 * riktige / p.liste.length)} %` + (ubesvart ? ` · ${ubesvart} ubesvart` : '') + (nesten.length ? ` · ${nesten.length} godkjent med skrivefeil` : '')),
      feil.length ? el('h3', {}, 'Disse må du øve mer på (lagt i usikre-lista):') : el('p', {}, 'Ingen feil – imponerende!'),
      feil.length ? el('ul', { class: 'feilliste' }, feil.map(rad)) : null,
      nesten.length ? el('h3', {}, 'Godkjent, men med skrivefeil:') : null,
      nesten.length ? el('ul', { class: 'feilliste' }, nesten.map(rad)) : null,
      el('p', {}, el('button', { class: 'knapp stor', onclick: () => { boks.hidden = true; $('#proveStart').hidden = false; } }, 'Ny prøve')));
    boks.hidden = false;
  };

  // ================= OPPSLAG =================
  const sokeTekst = new Map(ARTER.map((a) => [a.id, normal([
    ...nivaaListe(a).flatMap(([, d]) => [d.no, d.la, d.lista, d.info]), a.stadium, a.merknad, ...(a.eksempel || []).flatMap((e) => [e.la, e.no]), NIVAA_NAVN[a.hoved],
  ].filter(Boolean).join(' '))]));
  const observatør = 'IntersectionObserver' in window ? new IntersectionObserver((xs) => {
    for (const x of xs) if (x.isIntersecting) { observatør.unobserve(x.target); const a = ARTER[x.target.dataset.art]; visBilder(x.target, a, { antall: 3, start: 0, stor: false, hastig: false, kreditt: false, bareForste: true }); }
  }, { rootMargin: '300px' }) : null;
  const artKort = (a) => {
    const tommel = el('div', { class: 'tommel', 'data-art': ARTER.indexOf(a), title: 'Klikk for alle bilder', onclick: () => åpneGalleri(a) },
      el('div', { class: 'laster' }, '…'));
    if (observatør) observatør.observe(tommel); else visBilder(tommel, a, { antall: 3, start: 0, stor: false, kreditt: false, bareForste: true });
    const h = a.nivaa[a.hoved];
    const sti = nivaaListe(a).filter(([n]) => n !== a.hoved && n !== 'rekke');
    return el('article', { class: 'artkort' + (usikre.has(a.id) ? ' usikker' : ''), 'data-id': a.id },
      tommel,
      el('div', { class: 'tekst' },
        el('span', { class: 'merke' }, NIVAA_NAVN[a.hoved] || a.hoved),
        el('h3', {},
          el('span', { class: 'navn' },
            a.hoved === 'stadium' ? a.stadium : (h.no || (h.la + (h.sp ? ' sp.' : ''))),
            h && h.no && h.la && a.hoved !== 'stadium' ? el('span', { class: 'la' }, ` ${h.la}${h.sp ? ' sp.' : ''}`) : null),
          el('button', { class: 'stjerne', 'data-stjerne': a.id, 'aria-pressed': usikre.has(a.id), title: 'Merk som usikker',
            onclick: () => settUsikker(a.id, !usikre.has(a.id)) }, '★')),
        el('div', { class: 'sti' }, sti.map(([n, d], i) => [i ? ' › ' : '', el('span', {}, `${NIVAA_NAVN[n]}: `), el('b', {}, navnTekst(d))])),
        a.kjennetegn ? el('div', { class: 'kjenn-kort' }, a.kjennetegn) : null,
        a.merknad ? el('div', { class: 'notis' }, a.merknad) : null));
  };
  let sokTimer = null;
  const tegnListe = () => {
    const ord = normal($('#sok').value).split(' ').filter(Boolean);
    const treff = filtrert().filter((a) => ord.every((o) => sokeTekst.get(a.id).includes(o)));
    $('#treff').textContent = `${treff.length} treff`;
    const liste = $('#liste'); liste.replaceChildren();
    if (observatør) observatør.disconnect();
    avbrytKø();
    for (const r of rekker) {
      const her = treff.filter((a) => rekkeAv(a)?.la === r.la);
      if (!her.length) continue;
      liste.append(el('h2', { class: 'rekke-tittel' }, r.no || r.la, ' ', el('i', {}, `(${r.la})`)));
      const info = ARTER.find((a) => rekkeAv(a)?.la === r.la && a.merknad_gruppe);
      if (info) liste.append(el('p', { class: 'rekke-info dempet' }, info.merknad_gruppe));
      liste.append(el('div', { class: 'rutenett' }, her.map(artKort)));
    }
    if (!treff.length) liste.append(el('p', { class: 'dempet' }, 'Ingen treff. Prøv et kortere ord, latinsk navn, eller fjern filteret øverst.'));
  };
  $('#sok').addEventListener('input', () => { clearTimeout(sokTimer); sokTimer = setTimeout(tegnListe, 120); });

  const åpneGalleri = async (a) => {
    const dlg = $('#galleri');
    $('#galleriTittel').textContent = tittel(a);
    stige(a, $('#galleriStige'));
    const m = merknadTekst(a); $('#galleriMerknad').hidden = !m; $('#galleriMerknad').textContent = m;
    const boks = $('#galleriBilder'); boks.replaceChildren(el('div', { class: 'laster' }, 'Henter bilder …'));
    const h = a.nivaa[a.hoved];
    const søkenavn = (h && h.la) || (a.bilde[0] || tittel(a)).replace(/^wiki:/, '');
    $('#galleriKjenn').replaceChildren(...kjennetegnInnhold(a));
    $('#galleriLenker').replaceChildren('Mer: ',
      el('a', { href: adbLenke(søkenavn), target: '_blank', rel: 'noopener' }, 'Artsdatabanken'), ' · ',
      el('a', { href: `https://www.inaturalist.org/taxa/search?q=${encodeURIComponent(søkenavn)}`, target: '_blank', rel: 'noopener' }, 'iNaturalist'), ' · ',
      el('a', { href: `https://no.wikipedia.org/w/index.php?search=${encodeURIComponent(søkenavn)}`, target: '_blank', rel: 'noopener' }, 'Wikipedia'), ' · ',
      el('a', { href: `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(søkenavn)}`, target: '_blank', rel: 'noopener' }, 'Bildesøk'));
    if (!dlg.open) dlg.showModal();
    const res = await bilderFor(a, { alle: true, hast: true });
    if (!res) { boks.replaceChildren(el('p', { class: 'dempet' }, 'Fant ingen bilder. Bruk lenkene under.')); return; }
    boks.replaceChildren(...res.bilder.map((b) => {
      const img = el('img', { src: b.u, alt: tittel(a), loading: 'lazy' });
      img.addEventListener('click', () => { const s = img.classList.toggle('stor'); img.src = s ? b.stor : b.u; });
      return el('figure', {}, img, el('figcaption', { title: b.a }, b.eks ? el('b', {}, b.eks + ' · ') : null, b.norge ? 'Norge · ' : '', `${b.a} · ${b.kilde}`));
    }));
  };
  $('#galleri').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  $('#lastAlle').addEventListener('click', async () => {
    const knapp = $('#lastAlle'); knapp.disabled = true;
    const navn = [...new Set(ARTER.flatMap((a) => a.bilde).filter(Boolean))];
    let ferdig = 0, mangler = 0;
    for (const n of navn) {
      const r = await hentBilder(n, { alle: true }); ferdig++; if (!r) mangler++;
      $('#lastStatus').textContent = `${ferdig} / ${navn.length} arter hentet${mangler ? ` (${mangler} uten bilde)` : ''}`;
      if (r) { const img = new Image(); img.src = r.bilder[0].u; }
    }
    $('#lastStatus').textContent += ' – ferdig! Bildelenkene er lagret i nettleseren.';
    knapp.disabled = false;
  });

  // ================= faner og taster =================
  const visFane = () => {
    const smal = matchMedia('(max-width: 600px)').matches;
    const f = (location.hash || '#kort').slice(1);
    const gyldig = ['kort', 'prove', 'oppslag'].includes(f) ? f : 'kort';
    document.querySelectorAll('.fane').forEach((s) => { s.hidden = s.id !== 'fane-' + gyldig; });
    document.querySelectorAll('[data-fane]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.fane === gyldig));
    document.documentElement.style.setProperty('--topp', smal ? '0px' : $('.topp').offsetHeight + 'px');
    if (gyldig === 'oppslag') setTimeout(() => $('#sok').focus(), 0);
  };
  window.addEventListener('hashchange', visFane);
  window.addEventListener('resize', visFane);
  document.addEventListener('keydown', (e) => {
    const iFelt = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'checkbox';
    const fane = (location.hash || '#kort').slice(1);
    if (e.key === '/' && !iFelt) { e.preventDefault(); location.hash = '#oppslag'; setTimeout(() => $('#sok').focus(), 0); return; }
    if (iFelt || $('#galleri').open || $('#stortBilde').open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (fane === 'kort' || fane === '') {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); snu(); }
      else if (e.key === '1') vurder(false);
      else if (e.key === '2' || e.key === 'ArrowRight') vurder(true);
      else if (e.key === 'ArrowLeft') $('#forrige').click();
      else if (e.key.toLowerCase() === 'b') $('#nyttBilde').click();
    }
  });

  visFane();
  nyBunke();
  tegnListe();
})();
