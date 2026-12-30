"""Build app/data/data.js from the raw downloads + tools/meta.py.

Usage: python3 tools/build_data.py <raw_steam_dir> <store_cache.json> <eu5_wiki.json> <out.js>
The finished app reads only the generated file; it never goes online.
"""
import json, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(__file__))
from meta import GAMES, CHALLENGES, DLC_EXTRA, ENDINGS
from missions import MISSIONS

steam_dir, store_path, eu5_path, out_path = sys.argv[1:5]
store = json.load(open(store_path)) if os.path.exists(store_path) else {}
eu5wiki = json.load(open(eu5_path)) if os.path.exists(eu5_path) else {}
_goh = os.path.join(os.path.dirname(__file__), 'raw', 'goh_missions.json')
gohinfo = json.load(open(_goh, encoding='utf-8')) if os.path.exists(_goh) else {}

def norm(s):
    return re.sub(r'[^a-z0-9]', '', s.lower().replace('’', "'"))

def iso(d):
    for fmt in ('%b %d, %Y', '%d %b, %Y', '%B %d, %Y', '%d %B, %Y'):
        try: return datetime.datetime.strptime(d, fmt).strftime('%Y-%m-%d')
        except Exception: pass
    return d  # e.g. "Q1 2027"

EXTRA = re.compile(r'reinforcement pack|\brp #|history pass|supporter pack|digital guide|early access pack|soundtrack|music|wallpaper|art ?book|\bost\b|pre-?order|expansion pass|season pass|bonus|e-book|ebook|digital extras|upgrade|deluxe|subscription|history lessons|cosmetic|unit pack|sprite ?pack|spritepack|art pack|content creator|\bblood\b(?! feud)|songs of|radio pack|speeches|^volume \d|enhanced graphics|infantry pack|vehicle pack|\bpack dlc|sounds of', re.I)

def strip_html(s):
    import html
    return html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()

def short_dlc(name, title):
    n = name
    for pfx in [title, title.replace('Total War: ', 'Total War: '.upper()), 'Total War: ' + title.split(': ')[-1].upper()]:
        n = n.replace(pfx + ': ', '').replace(pfx + ' - ', '').replace(pfx + ' – ', '')
    n = re.sub(r'\s*-\s*' + re.escape(title) + r'\s*:', ' –', n)
    return n.strip(' -–:')

def short_dlc_series(name, base):
    """Strip the base game's name from the front of a DLC name, ignoring punctuation
    differences ('Combat Mission: Cold War - Battle Pack' -> 'Battle Pack')."""
    words = re.findall(r"[a-z0-9']+", base.lower())
    i, pos = 0, 0
    for m in re.finditer(r"[A-Za-z0-9']+", name):
        if i < len(words) and m.group(0).lower() == words[i]: i += 1; pos = m.end()
        else: break
    if i == 0: return name
    rest = name[pos:]
    if i == len(words) or re.match(r'\s*[-–:]', rest):
        return rest.strip(' -–:') or name
    cut = max(name.rfind(': ', 0, pos), name.rfind(' - ', 0, pos))
    return name[cut + 2:].strip(' -–:') if cut > 0 else name

def slug(s):
    s = s.lower().replace('ä', 'a').replace('ö', 'o').replace('ü', 'u').replace('á', 'a').replace('è', 'e').replace('é', 'e')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def build_missions(gid):
    groups, rows, seen = [], [], set()
    for grp in MISSIONS.get(gid, []):
        groups.append(dict({'id': grp['id'], 'n': grp['n'], 'k': grp['k'], 'dlc': grp.get('dlc'), 'd': grp.get('d', '')}, **({'nr': 1} if grp.get('run') is False else {})))
        for it in grp['items']:
            if isinstance(it, str): it = (it, '', {})
            it = list(it); name, desc, extra = it[0], it[1] if len(it) > 1 else '', it[2] if len(it) > 2 else {}
            if not desc and gid == 'goh' and name in gohinfo:
                x = gohinfo[name]
                desc = ' · '.join(v for v in (x.get('date'), x.get('place'), x.get('faction')) if v)
            sides = [extra['side']] if extra.get('side') else (grp.get('sides') or [None])
            for side in sides:
                mid = grp['id'] + ':' + slug(extra.get('key') or name) + ('@' + slug(side) if side else '')
                assert mid not in seen, mid
                seen.add(mid)
                row = [mid, name, desc, grp['id'], side, extra.get('c')]
                if extra.get('dlc'): row.append(extra['dlc'])
                rows.append(row)
    return groups, rows

out = {'generated': datetime.date.today().isoformat(), 'games': []}
total = 0
for g in GAMES:
    g = dict(g)
    app = str(g['appid'])
    s = store.get(app) or {}
    g['about'] = strip_html(s.get('short_description', ''))
    if s.get('release_date'): g['released'] = iso(s['release_date']['date'])
    g['publisher'] = ', '.join(s.get('publishers') or []) or None
    dl = []
    for d in s.get('dlc', []) or []:
        x = store.get(str(d))
        if not x: continue
        rd = x.get('release_date') or {}
        dl.append({'id': d, 'n': short_dlc_series(x['name'], s['name']) if g['family'] in ('wargame', 'strategy', 'sandbox') else short_dlc(x['name'], g['title']), 'd': iso(rd.get('date', '')), 'soon': bool(rd.get('coming_soon')),
                   'x': bool(EXTRA.search(x['name']))})
    for n, dte in DLC_EXTRA.get(g['id'], []):
        if not any(r['n'] == n for r in dl): dl.append({'id': None, 'n': n, 'd': dte, 'soon': False, 'x': False})
    dl.sort(key=lambda r: (r['d'] if re.match(r'\d{4}-', r['d'] or '') else '9999' + (r['d'] or '')))
    g['dlc'] = dl
    g.setdefault('official', True)
    ach, groups, wiki = [], [], {}
    p = f'{steam_dir}/{app}.json'
    if g['official'] and os.path.exists(p):
        raw = json.load(open(p))
        pct = {str(k): v for k, v in raw['pct']['percentages'].items()}
        for grp in raw['schema']['groups']:
            groups.append({'id': grp['id'], 'name': grp['name'] or 'Base game', 'dlc': grp['dlcappid'] or None})
            for a in grp['achievements']:
                if a.get('archived'): continue
                pc = pct.get(str(a['internal_key']))
                ach.append([a['api_name'], a['name'].strip(), (a['description'] or '').strip(),
                            round(pc, 1) if pc is not None else None, a['icon_achieved'], grp['id'], 1 if a['hidden'] else 0])
        if g['id'] == 'eu5' and eu5wiki:
            wn = {norm(k): v for k, v in eu5wiki.items()}
            for a in ach:
                w = wn.get(norm(a[1]))
                if w: wiki[a[0]] = {k: v for k, v in w.items() if v}
            print('eu5 wiki matched', len(wiki), '/', len(ach))
    elif not g['official']:
        groups.append({'id': 0, 'name': 'Unofficial challenges', 'dlc': None})
        for name, desc in CHALLENGES.get(g['id'], []):
            ach.append(['c_' + norm(name), name, desc, None, None, 0, 0])
    if len(groups) == 1 and groups[0]['name'] == 'Base game' and g['official']:
        groups = []  # single group: no need to show a group filter
    g['groups'] = groups
    g['ach'] = ach
    g['wiki'] = wiki
    g['mgroups'], g['mis'] = build_missions(g['id'])
    if ENDINGS.get(g['id']): g['endings'] = ENDINGS[g['id']]
    nmis = len(g['mis'])
    total += len(ach)
    out['games'].append(g)
    print(f"{g['id']:9} {len(ach):4} achievements, {nmis:4} missions, {len(dl):3} dlc, released {g.get('released')}")

js = '/* Generated by tools/build_data.py, do not edit by hand. */\nwindow.PC_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(out_path, 'w', encoding='utf-8').write(js)
print('total', total, 'bytes', len(js))
