"""Dev-only helper: downloads achievement icons + cover art into app/assets.
The finished app never touches the network; run this only when refreshing data."""
import json, os, sys, time, glob, io, urllib.request, concurrent.futures as cf
from PIL import Image
RAW, APP = sys.argv[1], sys.argv[2]
UA = {'User-Agent': 'Mozilla/5.0'}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r: return r.read()
jobs = []
for f in glob.glob(f'{RAW}/*.json'):
    d = json.load(open(f)); app = d['appid']
    os.makedirs(f'{APP}/assets/ach/{app}', exist_ok=True)
    for g in d['schema']['groups']:
        for a in g['achievements']:
            dst = f"{APP}/assets/ach/{app}/{a['icon_achieved']}"
            if not os.path.exists(dst):
                jobs.append((f"https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/{app}/{a['icon_achieved']}", dst))
def dl(j):
    url, dst = j
    # Newer icons only live on the community_assets path, so try both.
    alt = url.replace('https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/', 'https://shared.fastly.steamstatic.com/community_assets/images/apps/')
    for i in range(4):
        try:
            b = get(url if i % 2 == 0 else alt); open(dst, 'wb').write(b); return True
        except Exception as e:
            time.sleep(1 + i)
    print('FAIL', url); return False
with cf.ThreadPoolExecutor(8) as ex: ok = sum(ex.map(dl, jobs))
print('icons', ok, '/', len(jobs))
# covers (only the app ids given on the command line)
apps = [int(x) for x in sys.argv[3:]]
for app in apps:
    meta = {}
    p = f'{RAW}/{app}.json'
    if os.path.exists(p): meta = json.load(open(p)).get('assets') or {}
    if not meta and os.path.exists(f'{RAW}/../steam_assets.json'):
        meta = json.load(open(f'{RAW}/../steam_assets.json')).get(str(app)) or {}
    for key, fn, width, q in [('library_capsule', 'library_600x900.jpg', 400, 84), ('library_hero', 'library_hero.jpg', 1920, 80), ('header', 'header.jpg', 460, 86)]:
        names = [n for n in (meta.get(key), fn) if n]
        try:
            for i, name in enumerate(names):
                try:
                    im = Image.open(io.BytesIO(get(f'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/{app}/{name}'))).convert('RGB'); break
                except Exception:
                    if i == len(names) - 1: raise
            if im.width > width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(f'{APP}/assets/covers/{app}_{key.split("_")[-1]}.jpg', quality=q, optimize=True, progressive=True)
        except Exception as e: print('cover fail', app, key, e)
print('covers done')
