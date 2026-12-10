"""Dev-only helper: fetch store info (description, release date, DLC names) for each game."""
import json, sys, time, urllib.request, os
OUT = sys.argv[1]; apps = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
def details(app):
    url = f'https://store.steampowered.com/api/appdetails?appids={app}&l=english&cc=us'
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r:
                d = json.loads(r.read())
                if d is None: raise Exception('rate limited')
                x = d.get(str(app), {})
                return x.get('data') if x.get('success') else None
        except Exception as e:
            time.sleep(20 * (i + 1))
    return None
cache = {}
cp = f'{OUT}/store_cache.json'
if os.path.exists(cp): cache = json.load(open(cp))
def cached(app):
    if str(app) not in cache:
        cache[str(app)] = details(app); time.sleep(1.6)
        json.dump(cache, open(cp, 'w'))
    return cache[str(app)]
for app in apps:
    d = cached(app)
    if not d: print('no data', app); continue
    dlcs = d.get('dlc', [])
    print(app, d['name'], 'dlc', len(dlcs), flush=True)
    for dl in dlcs: cached(dl)
print('done')
