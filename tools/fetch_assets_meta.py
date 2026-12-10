"""Dev-only: fetch Steam store asset file names (cover art hashes) for app ids that
have no achievement page to read them from. Saves {appid: assets} as JSON."""
import json, os, sys, urllib.request, urllib.parse
out, apps = sys.argv[1], sys.argv[2:]
have = json.load(open(out)) if os.path.exists(out) else {}
for i in range(0, len(apps), 20):
    ids = [{'appid': int(a)} for a in apps[i:i + 20]]
    q = json.dumps({'ids': ids, 'context': {'language': 'english', 'country_code': 'US'}, 'data_request': {'include_assets': True}})
    url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?' + urllib.parse.urlencode({'input_json': q})
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r:
        for it in json.load(r)['response'].get('store_items', []):
            if it.get('assets'): have[str(it['appid'])] = it['assets']
json.dump(have, open(out, 'w'), indent=1)
print('assets meta for', len(have), 'apps')
