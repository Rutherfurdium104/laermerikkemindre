"""Lager public/biologi/arter.js fra innhold/biologi/Artsliste_BIO121N.xlsx.

Kjør: python3 verktoy/lag_artsliste.py
Regnearket er ikke strengt hierarkisk (en slekt på linja under en orden hører
ikke alltid til den ordenen), så noen arv-regler og rettelser ligger under.
"""
import json, re, pathlib
import openpyxl, yaml

ROT = pathlib.Path(__file__).resolve().parent.parent
KILDE = ROT / 'innhold/biologi/Artsliste_BIO121N.xlsx'
UT = ROT / 'public/biologi/arter.js'

NIVAA = ['rekke', 'underrekke', 'infrarekke', 'overklasse', 'klasse', 'underklasse', 'infraklasse',
         'orden', 'underorden', 'overfamilie', 'familie', 'underfamilie', 'slekt']
I = {n: i for i, n in enumerate(NIVAA)}

# Skrivefeil i lista -> riktig skrivemåte. Listas skrivemåte godtas også som svar.
RETT = {
    'CaIcarea': 'Calcarea', 'Demospongia': 'Demospongiae', 'NesIedyr/Huldyr': 'Nesledyr/Huldyr',
    'FIatormer': 'Flatormer', 'SIimormer': 'Slimormer', 'Scleratina': 'Scleractinia',
    'Arachnidae': 'Arachnida', 'Clittelata': 'Clitellata', 'lumbricidae': 'Lumbricidae',
    'Vepsidae': 'Vespidae', 'Theocostraca': 'Thecostraca', 'Entognater': 'Entognatha',
    'Pentatominae': 'Pentatomidae', 'Nepinae': 'Nepidae', 'Polymmatinae': 'Polyommatinae',
    'Cassostrea': 'Crassostrea', 'Cassostrea gigas': 'Crassostrea gigas',
    'Selticus senicus': 'Salticus scenicus', 'Papillo machaon': 'Papilio machaon',
    'Palaeamon': 'Palaemon', 'Carcinius': 'Carcinus', 'Carcinius maenas': 'Carcinus maenas',
    'Buksvømmer Corixidae)': 'Buksvømmere (Corixidae)', 'Myriapoda': 'Myriapoda',
}
# Disse rettes bare når hele cellen er lik (ellers ødelegges f.eks. «Arctica islandica»)
RETT_HEL = {'islandica': 'Chlamys islandica', 'borealis': 'Lucinoma borealis'}
# Radnummer (0-basert etter overskrift) -> nivåer som IKKE skal arves fra radene over
FJERN = {
    14: ['orden'],            # Alcyonium er ikke steinkorall
    33: ['orden'], 34: ['orden'], 35: ['orden'],  # Arion, Cepaea, Lymnaeidae er ikke vingesnegler
    89: ['orden'],            # Ekte lus er ikke saksedyr
    107: ['familie'],         # Blåvinger er ikke tussmørkesvermere
    151: ['klasse', 'orden'], # Naupliuslarven gjelder alle krepsdyr
}
BEHOLD = {120: ['familie']}   # Bombus hører til Apidae
# Hva vi søker etter for å finne bilder
BILDE = {
    52: 'Sepia officinalis', 66: 'Anisakis simplex', 150: 'wiki:Zoea', 151: 'wiki:Nauplius (larva)',
}
# Kjennetegn og norske eksempelarter (bildene hentes fra disse når lista ikke nevner en art)
KJENNETEGN = yaml.safe_load((ROT / 'innhold/biologi/kjennetegn.yaml').read_text(encoding='utf-8'))
EKSTRA_MERKNAD = {
    157: 'Lista har bare norsk navn. Latinsk navn er Crinoidea.',
    66: 'Kveis er larver av rundormen Anisakis (kveisorm) som lever i fisk.',
    52: 'Sepiaskallet er det indre skallet til sepiablekkspruten.',
}

def ren(v):
    if v is None: return None
    s = re.sub(r'[\s\xa0]+', ' ', str(v)).strip()
    return s or None

def rett(s):
    if not s: return s, None
    orig = s
    if s in RETT_HEL: return RETT_HEL[s], orig
    for feil, riktig in sorted(RETT.items(), key=lambda x: -len(x[0])):
        s = s.replace(feil, riktig)
    return s, (orig if s != orig else None)

def del_navn(tekst):
    """'Snegler (Gastropoda)' -> {no, la}. 'Littorina sp' -> slekt."""
    t, orig = rett(tekst)
    t = t.replace('*', '').strip()
    m = re.match(r'^(.*?)\s*\(([^)]*)\)\s*(\(.*\))?\s*$', t)
    if m:
        no, la, tillegg = m.group(1).strip(), m.group(2).strip(), (m.group(3) or '').strip('() ')
        d = {'no': no, 'la': la}
        if tillegg: d['info'] = tillegg
    elif '/' in t and t.split('/')[0][:1].isupper() and re.match(r'^[A-Z][a-z]+inae/', t):
        la, no = t.split('/', 1); d = {'no': no, 'la': la}
    elif re.match(r'^[A-Z][a-z]+( (sp|spp)\.?)?$', t) or t in ('Chelicerata', 'Hexapoda', 'Thecostraca'):
        d = {'la': re.sub(r' (sp|spp)\.?$', '', t)}
        if re.search(r' (sp|spp)\.?$', t): d['sp'] = True
    else:
        d = {'no': t}
    if orig: d['lista'] = orig
    return d

wb = openpyxl.load_workbook(KILDE)
ws = wb.active
cur = [None] * 13
arter = []
rad = -1
for r in ws.iter_rows(min_row=2, values_only=True):
    c = [ren(x) for x in r[:16]]
    note = ' '.join(filter(None, [ren(x) for x in r[16:]])) or None
    if not any(c) and not note:
        continue
    rad += 1
    nye = [i for i in range(13) if c[i]]
    if nye:
        f = min(nye)
        for i in range(f, 13): cur[i] = None
        if nye == [I['slekt']]:
            for n in ('overfamilie', 'familie', 'underfamilie'):
                if n not in BEHOLD.get(rad, []): cur[I[n]] = None
        for i in nye: cur[i] = c[i]
    else:
        cur[I['slekt']] = None
    sti = list(cur)
    for n in FJERN.get(rad, []): sti[I[n]] = None
    nivaa = {NIVAA[i]: del_navn(v) for i, v in enumerate(sti) if v}
    art = c[13]
    if art:
        a, orig = rett(art)
        nivaa['art'] = {'la': a, 'no': None}
        if orig: nivaa['art']['lista'] = orig
        if c[14]: nivaa['art']['no'] = c[14]
    elif c[14] and 'slekt' in nivaa:
        nivaa['slekt']['no'] = c[14]
    elif c[14]:
        # norsk navn uten slekt/art (Blåvinger) – hører til dypeste nivå
        pass
    dypest = [n for n in NIVAA + ['art'] if n in nivaa]
    hoved = dypest[-1] if dypest else None
    merknad = ' '.join(filter(None, [note.lstrip('* ') if note else None, EKSTRA_MERKNAD.get(rad)])) or None
    if rad == 131: merknad = None  # merknaden om Maxillopoda gjelder krepsdyr generelt
    post = {
        'id': rad, 'nivaa': nivaa, 'hoved': hoved if not c[15] else 'stadium',
        'stadium': c[15].replace('*', '') if c[15] else None, 'merknad': merknad,
    }
    if rad == 131:
        post['merknad_gruppe'] = 'Krepsdyr: Maxillopoda er ikke lenger i bruk. Det som står som underklasser i pensumboka, er klasser i nyere oppslagsverk.'
    bilde = BILDE.get(rad)
    if not bilde:
        if 'art' in nivaa: bilde = nivaa['art']['la']
        else: bilde = nivaa[hoved]['la'] if nivaa[hoved].get('la') else None
    k = KJENNETEGN.get(rad) or {}
    post['kjennetegn'] = k.get('kjennetegn')
    eks = []
    for e in k.get('eksempel') or []:
        la, _, no = str(e).partition('|')
        eks.append({'la': la.strip(), 'no': no.strip() or None})
    if eks:
        post['eksempel'] = eks
        post['bilde'] = [e['la'] for e in eks] if rad not in BILDE else [bilde]
    else:
        post['bilde'] = [bilde] if bilde else []
    arter.append(post)

UT.parent.mkdir(parents=True, exist_ok=True)
UT.write_text('// Generert av verktoy/lag_artsliste.py – ikke rediger for hånd.\nwindow.ARTER = '
              + json.dumps(arter, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
print(f'{len(arter)} oppføringer -> {UT.relative_to(ROT)}')
