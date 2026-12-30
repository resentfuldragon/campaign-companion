#!/usr/bin/env bash
# Developer-only: re-download achievement lists, icons, store info and EU5 wiki notes,
# then rebuild app/data/data.js (achievements + missions from tools/missions.py). Needs internet. The app itself never goes online.
set -euo pipefail
cd "$(dirname "$0")/.."
RAW=tools/raw
mkdir -p "$RAW"
OFFICIAL="1109680 392160 3064810 2878450 2097940 4010050 306660 502520 1069650 809230 394360 236850 3450310 529340 885970 10500 34030 34330 214950 325610 712100 779340 1099410 1937780 1611600 919640 58610 222750 400750 275290 312980 48700 48720 261550 1183470 783210 2109370 8930 289070 1295660 65980 1857090 1363080 1029780 859580 281990 1604270"
# Wargames (Eugen, Combat Mission, Gates of Hell, Sea Power, Strategic Command). Mission lists live in tools/missions.py.
WARGAMES="1611600 919640 58610 222750 251060 2297010 2418000 2551110 2676000 1369370 1502380 1551160 3843550 3843560 3843570 400750 1286220 593030 957720 1096930 1966130 2740080 812930 785940 388140"
# Batch 3: Graviteam, Mount & Blade, Civilization, colony builders, Imperator, Stellaris, Broken Arrow and others.
BATCH3="549080 2093410 1084790 1896160 5101030 345240 345260 1109680 1674830 227760 392160 3064810 2878450 2097940 4010050 2361000 306660 502520 1901910 1069650 1069660 1280780 73170 25800 809230 275290 312980 22100 48700 48720 261550 1183470 783210 2109370 654890 3910 3900 16810 8930 289070 1295660 65980 294100 1857090 1363080 1029780 859580 281990 2008100 1604270"
ALL="394360 25890 236850 3450310 529340 42960 4760 885970 4700 10500 34030 34330 214950 325610 712100 779340 1099410 1937780 $WARGAMES $BATCH3"
python3 tools/fetch_steam.py "$RAW/steam" $OFFICIAL
python3 tools/fetch_store.py "$RAW/store" $ALL
curl -s "https://eu5.paradoxwikis.com/api.php?action=parse&page=Achievements&prop=wikitext&format=json" -o "$RAW/eu5_wiki.json"
python3 tools/parse_wiki_eu5.py "$RAW/eu5_wiki.json" "$RAW/eu5_parsed.json"
python3 tools/fetch_assets_meta.py "$RAW/steam_assets.json" $ALL
python3 tools/download_assets.py "$RAW/steam" app $ALL
python3 tools/build_data.py "$RAW/steam" "$RAW/store/store_cache.json" "$RAW/eu5_parsed.json" app/data/data.js
