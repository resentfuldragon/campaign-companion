"""Dev-only: turn the EU5 wiki 'Achievements' wikitext into {name: {start, req, notes, di}}."""
import json, re, sys
src, out = sys.argv[1], sys.argv[2]
t = json.load(open(src))['parse']['wikitext']['*']

def split_params(s):
    parts, depth, cur, i = [], 0, '', 0
    while i < len(s):
        if s.startswith('{{', i) or s.startswith('[[', i): depth += 1; cur += s[i:i+2]; i += 2; continue
        if s.startswith('}}', i) or s.startswith(']]', i): depth -= 1; cur += s[i:i+2]; i += 2; continue
        if s[i] == '|' and depth == 0: parts.append(cur); cur = ''; i += 1; continue
        cur += s[i]; i += 1
    parts.append(cur); return parts

def tmpl(m):
    p = split_params(m.group(1)); name = p[0].strip().lower(); args = [x for x in p[1:] if '=' not in x.split('|')[0][:12] or name == 'collapse list']
    if name in ('flag',): return (args[1] if len(args) > 1 and args[1].strip() else args[0]).strip()
    if name == 'iconify' and len(args) >= 3 and args[2].strip() == '0': return ''
    if name in ('iconify', 'goods'): return args[0].strip() if args else ''
    if name in ('icon', 'version', 'eu5navbox', 'di'): return ''
    if name == 'collapse list': return '\n'.join(a.strip() for a in args)
    if name == 'multicolumn': return '\n'.join(a.strip() for a in args)
    if name == 'dlc needed': return ''
    return args[0].strip() if args else ''

def clean(s):
    for _ in range(6):
        s2 = re.sub(r'\{\{((?:[^{}]|\{(?!\{)|\}(?!\}))*)\}\}', tmpl, s)
        if s2 == s: break
        s = s2
    s = re.sub(r'\[\[File:[^\]]*\]\]', '', s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r"'''?", '', s)
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->', '', s, flags=re.S)
    s = re.sub(r'<[^>]+>', '', s)
    lines = []
    for ln in s.split('\n'):
        ln = ln.strip()
        if not ln: continue
        m = re.match(r'^([*#:]+)\s*(.*)', ln)
        if m: lines.append('  ' * (len(m.group(1)) - 1) + '• ' + m.group(2).strip())
        else: lines.append(ln)
    return '\n'.join(lines).strip()

res = {}
section = 'Base game'
for chunk in re.split(r'\n(?====)', t):
    pass
rows = re.split(r'\n\|-\s*id="', t)
for r in rows[1:]:
    body = r.split('\n', 1)[1] if '\n' in r else ''
    body = body.split('\n|}')[0]
    cells, depth, cur = [], 0, None
    for ln in body.split('\n'):
        if depth == 0 and ln.startswith('|') and not ln.startswith('|-') and not ln.startswith('|}'):
            if cur is not None: cells.append(cur)
            cur = ln[1:]
        else:
            cur = (cur or '') + '\n' + ln
        depth += ln.count('{{') - ln.count('}}')
    if cur is not None: cells.append(cur)
    if len(cells) < 5: print('skip', r[:40], len(cells)); continue
    m = re.search(r'\{\{Iconbox\|([^|]*)\|', cells[0], re.I)
    name = m.group(1).strip()
    di = re.search(r'\{\{DI\|(\w+)', cells[4]); di = di.group(1) if di else ''
    res[name] = {'start': clean(cells[1]), 'req': clean(cells[2]), 'notes': clean(cells[3]), 'di': di}
json.dump(res, open(out, 'w'), indent=1, ensure_ascii=False)
print(len(res))
