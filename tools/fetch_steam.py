import re, json, sys, time, urllib.request, gzip, os
OUT = sys.argv[1]
apps = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
def get(url):
    req = urllib.request.Request(url, headers={'User-Agent':'Mozilla/5.0','Accept-Encoding':'gzip'})
    with urllib.request.urlopen(req, timeout=60) as r:
        b = r.read()
        if r.headers.get('Content-Encoding') == 'gzip': b = gzip.decompress(b)
        return b.decode('utf-8')
for app in apps:
    try:
        h = get(f'https://steamcommunity.com/stats/{app}/achievements/?l=english')
        m = re.search(r'<script type="application/json" id="valve-ssr-data"[^>]*>(.*?)</script>', h, re.S)
        d = json.loads(m.group(1))
        q = json.loads(d['renderContext']['queryData'])
        res = {'appid': int(app)}
        for qq in q['queries']:
            k = qq['queryKey']; data = qq['state']['data']
            if k[0]=='achievements' and k[2]=='schema_v2': res['schema']=data
            elif k[0]=='achievements' and k[2]=='globalpercentages': res['pct']=data
            elif k[0]=='StoreItem' and k[2]=='include_assets_without_overrides': res['assets']=data
            elif k[0]=='StoreItem' and k[2]=='default_info': res['info']=data
        for ld in d['loaderData']:
            try:
                x = json.loads(ld)
                if 'appName' in x: res['appName']=x['appName']
            except: pass
        json.dump(res, open(f'{OUT}/{app}.json','w'))
        n = sum(len(g['achievements']) for g in (res.get('schema') or {}).get('groups',[]))
        print(app, res.get('appName'), 'achievements:', n, 'groups:', len((res.get('schema') or {}).get('groups',[])))
    except Exception as e:
        print(app, 'ERROR', e)
    time.sleep(1.0)
