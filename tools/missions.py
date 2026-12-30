import re
"""Missions, campaigns and scenarios for the wargames.

Most of these games have few or no Steam achievements, so the app tracks their
single-player content as "missions" in a separate list from achievements.

Sources: the games' Steam store pages (campaign lists for each base game and DLC),
the WARNO, Steel Division 2, Wargame and Gates of Hell community wikis, and the
Sea Power developer news posts. Gathered December 2026.

Group fields:
  id     stable key (mission ids are built from it, so never rename one)
  n      display name
  k      kind: 'campaign' (dynamic / Army General / grand campaign), 'mission'
         (story mission inside a campaign), 'battle' (stand-alone historical
         battle or scenario), 'skirmish', 'conquest', 'tutorial'
  dlc    the DLC that adds it (None = base game, 'free' = free update)
  sides  optional list: every item becomes one mission per side
  d      one-line description of the group
  items  each item is 'Name', ('Name', 'desc') or ('Name', 'desc', {extra})
         extras: side='NATO' (one side only), date='June 1944', c=21 (a counter:
         'tick off 21 of these' for packs whose scenario names aren't published)
"""

WARNO = [
    dict(id='ag', n='Army General campaigns', k='campaign', sides=['NATO', 'PACT'],
         d='Turn-based strategic campaigns. Each one can be played from either side.', items=[
        ('Bruderkrieg', 'CENTAG, day 1 · short campaign'),
        ('Fulda Gap', 'CENTAG, day 1 · long campaign'),
        ('Airborne Assault', 'CENTAG, day 1 · medium campaign'),
        ('The Left Hook', 'CENTAG, day 4 · long campaign'),
        ('Highway 66', 'CENTAG, day 7 · very long campaign'),
    ]),
    dict(id='ag-northag', n='Army General · NORTHAG', k='campaign', dlc='NORTHAG', sides=['NATO', 'PACT'],
         d='The northern front, from the NORTHAG expansion.', items=[
        ('Four Days to the Weser', 'NORTHAG, day 4 · long campaign'),
        ('Armored Fury', 'NORTHAG, day 4 · medium campaign'),
    ]),
    dict(id='ag-southag', n='Army General · SOUTHAG', k='campaign', dlc='SOUTHAG', sides=['NATO', 'PACT'],
         d='The southern front, from the SOUTHAG expansion.', items=[
        ('Holding Attack', 'SOUTHAG, day 6 · very long campaign'),
        ('Closing the Trap', 'SOUTHAG, day 6 · very long campaign'),
    ]),
    dict(id='ag-tropic', n='Army General · Tropic Storm', k='campaign', dlc='Tropic Storm', sides=['NATO', 'PACT'],
         d='The Caribbean theatre, from the Tropic Storm expansion.', items=[
        ('Cuba Libre!', 'A US expeditionary invasion of Cuba, spearheaded by the Marines, 1989.'),
    ]),
    dict(id='ops', n='Operations', k='battle', d='Scripted single-player battles.', items=[
        'Black Horse\'s Last Stand', 'Red Juggernaut', 'The Kitzingen Ruse', 'Backhand Blow',
        'Götterdämmerung', 'The Dieburg Salient', 'Hold Until Relieved', 'Sledgehammer',
    ]),
    dict(id='ops-northag', n='Operations · NORTHAG', k='battle', dlc='NORTHAG', d='Operations added by the NORTHAG expansion.', items=[
        'Marauders', 'The Winged Hussars', 'Running the Gauntlet', 'Survivors',
    ]),
    dict(id='ops-southag', n='Operations · SOUTHAG', k='battle', dlc='SOUTHAG', d='Operations added by the SOUTHAG expansion.', items=[
        'Siegfried\'s Wrath', 'Delayed Retribution', 'Glory or Attrition', 'The Hydra',
    ]),
]

SD2 = [
    dict(id='ag', n='Army General campaigns', k='campaign', sides=['Allies', 'Axis'],
         d='Turn-based strategic campaigns of Operation Bagration, summer 1944. Each can be played from either side.', items=[
        ('Orsha', '★★★ · 23 – 26 June 1944'),
        ('Berezina', '★★ · 26 June – 3 July 1944'),
        ('Bobruisk', '★ · 27 June – 2 July 1944'),
        ('Baranovichi', '★ · 3 – 9 July 1944'),
    ]),
    dict(id='ag-vistula', n='Army General · Death on the Vistula', k='campaign', dlc='Death on the Vistula', sides=['Allies', 'Axis'],
         d='The Red Army\'s push on Warsaw.', items=[('Vistula', '★★★ · 27 July – 5 August 1944')]),
    dict(id='ag-finland', n='Army General · The Fate of Finland', k='campaign', dlc='The Fate of Finland', sides=['Allies', 'Axis'],
         d='The Soviet offensive on the Karelian Isthmus.', items=[('Karelia', '★★★ · 27 June – 12 July 1944')]),
    dict(id='ag-blacksunday', n='Army General · Black Sunday', k='campaign', dlc='Black Sunday', sides=['Allies', 'Axis'],
         d='The two pincers of the Jassy–Kishinev offensive into Romania.', items=[
        ('Iasi', '★★★ · 20 – 30 August 1944'), ('Tiraspol', '★★★ · 20 – 30 August 1944')]),
    dict(id='ag-baltics', n='Army General · Burning Baltics', k='campaign', dlc='Burning Baltics', sides=['Allies', 'Axis'],
         d='Operation Doppelkopf: 3. Panzerarmee against the 1st Baltic Front.', items=[('Burning Baltics', '★★ · 16 – 27 August 1944')]),
    dict(id='ag-turda', n='Army General · Blood Feud in Transylvania', k='campaign', dlc='Blood Feud in Transylvania', sides=['Allies', 'Axis'],
         d='The Battle of Turda and the first fighting in Transylvania.', items=[('Turda', '★★ · 5 – 10 September 1944')]),
    dict(id='ag-dukla', n='Army General · Battle of Dukla Pass', k='campaign', dlc='Battle of Dukla Pass', sides=['Allies', 'Axis'],
         d='The Red Army\'s attempt to reach the Slovak National Uprising across the Carpathians.', items=[('Dukla Pass', 'September 1944')]),
    dict(id='hb', n='Historical battles', k='battle', d='Stand-alone battles against the AI, solo or co-op.', items=[
        ('Stemming the Tide', 'Bobr, 26 June 1944 · 2v1. The French LVF and a handful of Tigers try to slow the Soviet breakthrough.'),
        ('Terminus Krupki', 'Krupki, 28 June 1944 · 2v1. Tigers of s.Pz.Abt. 505 caught as they detrain.'),
        ('Cavalry Action', 'Baranovichi, 1 July 1944 · 2v2. 4. Panzer-Division counter-attacks a Soviet armoured thrust.'),
        ('Desperate Measures', 'Pleshchenitsy, 1 July 1944 · 2v2. Von Saucken\'s ad-hoc battlegroup strikes a key crossroads.'),
        ('Last Hope', 'Lake Naroch, 4 July 1944 · 2v2. Gruppe Hoppe hits the overextended 1st Baltic Front.'),
        ('Autobahn zur Hölle', 'Orsha, June 1944 · 3v3. The Soviet assault up the Moscow–Minsk highway.'),
    ]),
    dict(id='hb-vistula', n='Historical battles · Death on the Vistula', k='battle', dlc='Death on the Vistula', d='', items=[
        'River of Blood', 'Fighting Retreat', 'Escape from Brest', 'Memento Mori']),
    dict(id='hb-finland', n='Historical battles · The Fate of Finland', k='battle', dlc='The Fate of Finland', d='', items=[
        'Fate of a Nation', 'The Last Battle']),
]

WGEE = [
    dict(id='bgb', n='Brüder gegen Brüder', k='mission', d='NATO. The German border conflict that starts the war.', items=[
        'Iron Curtain', 'Crossroads', 'Counter-strike', 'Flugplatz Allstedt', 'Peace Talks']),
    dict(id='dm', n='Dabrowski\'s Mazurka', k='mission', d='Warsaw Pact. The uprising in Poland.', items=[
        'Poland has not yet been lost', 'Pursuit', 'Pit Stop', 'Fight for the high ground', 'Evacuation', 'Mladá Boleslav']),
    dict(id='aa', n='ABLE ARCHER', k='mission', d='NATO. Based on the Able Archer 83 exercise.', items=[
        'Fulda Gap', 'Ramstein Airbase', '1914 again...', 'The Albion Plateau']),
    dict(id='wl', n='Wasteland', k='mission', d='Warsaw Pact. Europe after the nuclear strikes of April 1984.', items=[
        'Warlord', 'Civil War', 'Crossing the Elbe', 'Manhunt', 'Bloody Terheide', 'Breakthrough', 'WMD']),
    dict(id='fe', n='Fatal Error', k='mission', dlc='Fatal Error', d='NATO against the Warsaw Pact in central Europe, 1979 – 1980.', items=[
        'Ride of the Black Horse', 'Ambush Alley', 'Der Kessel', 'Allied Mobile Force', 'Escalation']),
]

WGALB = [
    dict(id='camp', n='Dynamic campaigns', k='campaign', d='Four campaigns in Scandinavia on a turn-based strategic map.', items=[
        ('Die Hard', 'The first campaign.'),
        ('Fortress Oslo', 'The second campaign.', {'side': 'NATO'}),
        ('ZHUKOV-2', 'The third campaign.', {'side': 'PACT'}),
        ('War in the North', '18 September 1985. The USSR invades neutral Sweden, pushing it onto NATO\'s side.', {'side': 'NATO'}),
    ]),
    dict(id='tut', n='Tutorial', k='tutorial', d='', items=[('Tutorial missions', '', {'c': 5})]),
]

WGRD = [
    dict(id='camp', n='Dynamic campaigns', k='campaign', d='Turn-based strategic campaigns in East Asia.', items=[
        ('Busan Pocket', 'A surprise North Korean invasion after the 1987 democracy protests in the South.', {'side': 'NATO'}),
        ('Bear vs. Dragon', 'China and the USSR go to war on the Far East border in 1979.', {'side': 'PACT'}),
        ('Pearl of the Orient', 'Talks on the Hong Kong handover collapse and the PRC invades.', {'side': 'NATO'}),
        ('Climb Mount Narodnaia', 'The Kuril Islands dispute ends in a Soviet invasion of Japan.'),
    ]),
    dict(id='skw', n='Second Korean War', k='campaign', dlc='Second Korean War DLC', d='A free DLC campaign set after a hardline coup in the USSR in 1991.', items=[
        ('Second Korean War', 'The fifth campaign.')]),
]


CMBN = [
    dict(id='base', n='Battle for Normandy', k='battle', d='US and German forces in Normandy, June – July 1944.', items=[
        ('Campaigns', '', {'c': 4}), ('Stand-alone scenarios', '', {'c': 21})]),
    dict(id='cw', n='Commonwealth Forces', k='battle', dlc='Commonwealth Forces', d='British and Canadian forces in Normandy.', items=[
        ('British campaign: the push on Caen', ''), ('German campaign: escaping the Falaise Pocket', ''), ('Battles', '', {'c': 20})]),
    dict(id='mg', n='Market Garden', k='battle', dlc='Market Garden', d='The airborne operation in the Netherlands, September 1944.', items=[
        ('Campaigns', '', {'c': 2}), ('Battles', '', {'c': 14})]),
    dict(id='bp1', n='Battle Pack 1', k='battle', dlc='Battle Pack 1', d='', items=[
        ('Amiens Tonight', 'Campaign'), ('Battles', '', {'c': 12})]),
    dict(id='bp2', n='Battle Pack 2', k='battle', dlc='Battle Pack 2', d='', items=[
        ('1/506 PIR night drop', 'Campaign'), ('2/8 IR, 4th Infantry Division beach landing', 'Campaign'),
        ('German counter-attack on Carentan', 'Campaign'), ('Scenarios', '', {'c': 8})]),
]
CMRT = [
    dict(id='base', n='Red Thunder', k='battle', d='Operation Bagration and the drive to Warsaw, 1944.', items=[
        ('Soviet campaign: breakthrough at Orsha', ''), ('German campaign: counter-attack at Radzymin', ''), ('Battles', '', {'c': 18})]),
    dict(id='fr', n='Fire and Rubble', k='battle', dlc='Fire and Rubble', d='The Eastern Front from late 1944 into 1945.', items=[
        ('Full campaigns', '', {'c': 2}), ('Mini campaigns', '', {'c': 3}), ('Battles', '', {'c': 20})]),
    dict(id='bp1', n='Battle Pack 1', k='battle', dlc='Battle Pack 1', d='', items=[
        ('Five Days One Summer', 'Campaign'), ('Tigers at Ogledow', 'Campaign'), ('Scenarios', '', {'c': 13})]),
]
CMFI = [
    dict(id='base', n='Fortress Italy', k='battle', d='The invasion of Sicily, 1943.', items=[('Campaigns', '', {'c': 4}), ('Battles', '', {'c': 17})]),
    dict(id='gl', n='Gustav Line', k='battle', dlc='Gustav Line', d='Salerno to Cassino.', items=[('Campaigns', '', {'c': 4}), ('Battles', '', {'c': 18})]),
    dict(id='rtv', n='Rome to Victory', k='battle', dlc='Rome to Victory', d='The 1944 – 45 fighting north of Rome.', items=[('Campaigns', '', {'c': 2}), ('Battles', '', {'c': 15})]),
]
CMFB = [
    dict(id='base', n='Final Blitzkrieg', k='battle', d='The Western Front, autumn 1944 to the Ardennes.', items=[
        ('Aachen', 'US campaign'), ('Kampfgruppe Peiper', 'German campaign'), ('Training campaign', ''), ('Scenarios', '', {'c': 25})]),
    dict(id='df', n='Downfall', k='battle', dlc='Downfall', d='The final battles in Germany, 1945.', items=[
        ('Campaigns', '3 campaigns with 24 missions between them.', {'c': 3}), ('Scenarios', '', {'c': 10})]),
]
CMSF2 = [
    dict(id='base', n='Shock Force 2', k='battle', d='A fictional US intervention in Syria, 2008.', items=[
        ('Task Force Thunder', 'Campaign'), ('Training campaign', ''), ('Scenarios', '', {'c': 20})]),
    dict(id='mar', n='Marines', k='battle', dlc='Marines', d='', items=[('Marines campaign', ''), ('Scenarios', '', {'c': 16})]),
    dict(id='brit', n='British Forces', k='battle', dlc='British Forces', d='', items=[('British campaign', ''), ('Scenarios', '', {'c': 30})]),
    dict(id='nato', n='NATO Forces', k='battle', dlc='NATO Forces', d='Canadian, Dutch and German forces. The store page gives no scenario count, so add them as custom missions if you want to track each one.', items=[
        ('NATO Forces campaign', '')]),
    dict(id='bp', n='Battle Pack', k='battle', dlc='Battle Pack', d='', items=[
        ('The Hornet\'s Nest', 'Campaign'), ('Other campaigns', '', {'c': 3}), ('Scenarios', '', {'c': 7})]),
]
CMBS = [
    dict(id='base', n='Black Sea', k='battle', d='A near-future war in Ukraine, 2017.', items=[('Campaigns', '', {'c': 4}), ('Scenarios', '', {'c': 22})]),
    dict(id='bp1', n='Battle Pack 1', k='battle', dlc='Battle Pack 1', d='', items=[
        ('Charge of the Stryker Brigade', 'US campaign'), ('The Push from Dniprodzerhyn\'sk', 'Russian campaign'), ('Scenarios', '', {'c': 6})]),
]
CMCW = [
    dict(id='base', n='Cold War', k='battle', d='NATO and the Warsaw Pact in 1979 – 1982.', items=[
        ('NTC Campaign', 'Training at the National Training Center'), ('US West German Campaign (1982)', ''),
        ('US West German Campaign (1979)', ''), ('Ride of the 120th Motor Rifle Regt', 'Soviet campaign'), ('Scenarios', '', {'c': 15})]),
    dict(id='baor', n='British Army of the Rhine', k='battle', dlc='British Army of the Rhine', d='The store page gives no scenario count, so add stand-alone scenarios as custom missions.', items=[
        ('UK campaign', ''), ('Canadian campaign', ''), ('Lost Company', 'Soviet airborne campaign')]),
    dict(id='bp', n='Battle Pack', k='battle', dlc='Battle Pack', d='', items=[
        ('BATUS', 'Blue-on-blue training campaign'), ('Scenarios', '', {'c': 16})]),
]
CMBO = [dict(id='base', n='Beyond Overlord', k='battle', d='The original 2000 game: the Western Front, 1944 – 45.', items=[('Scenarios', '150+ scenarios. Raise the target if you play more.', {'c': 150})])]
CMBB = [dict(id='base', n='Barbarossa to Berlin', k='battle', d='The original 2002 game: the Eastern Front, 1941 – 45.', items=[('Scenarios', '125+ scenarios. Raise the target if you play more.', {'c': 125})])]
CMAK = [dict(id='base', n='Afrika Korps', k='battle', d='The original 2004 game: North Africa, Italy and Crete, 1940 – 45.', items=[
    ('Campaigns', '', {'c': 7}), ('Scenarios', '140+ scenarios. Raise the target if you play more.', {'c': 140})])]

GOH = [
    dict(id='zr', n='Za Rodinu! · Soviet campaign', k='mission', d='The Soviet story campaign, 1941 – 44.', items=[
        'Absolute Zero', 'The Cold Supper', 'Operation Bustard Hunt', 'Unbroken', 'Winter Storm', 'Closing the Pocket']),
    dict(id='zr-se', n='Za Rodinu! · Scorched Earth missions', k='mission', dlc='Scorched Earth', d='Soviet missions added by Scorched Earth.', items=[
        'Pavlov\'s House', 'The Citadel', 'Street to Street', 'The Koenigsberg Cauldron']),
    dict(id='of', n='Ostfront · German campaign', k='mission', d='The German story campaign, 1941 – 45.', items=[
        'The Big Prize', 'Back to Square One', 'Among the Heavens', 'The Legend of Krasny Bor', 'The Ace of Swords', 'In Spite of Everything']),
    dict(id='of-se', n='Ostfront · Scorched Earth missions', k='mission', dlc='Scorched Earth', d='German missions added by Scorched Earth.', items=[
        'The Siege of Sevastopol', 'Clash at Narva', 'Carpathian Turmoil', 'The Final Offensive']),
    dict(id='tal', n='Talvisota · Finnish campaign', k='mission', dlc='Talvisota', d='From the Winter War to the expulsion of Finland\'s German allies.', items=[
        'Through Ice and Fire', 'The Raate Road', 'Stalin\'s Big Guns', 'Through the Fire', 'The Northern Gambit', 'The Bridge Too Far']),
    dict(id='lib', n='Liberation · US campaign', k='mission', dlc='Liberation', d='The 2nd Rangers and 3rd Armored Division, from D-Day to Germany.', items=[
        'Days of Days', 'Hedgerow Hell', 'Mortain Counterattack', 'Hill 400', 'Christmas Trouble', 'Lair of the Beast']),
    dict(id='fe', n='Festung Europa · German campaign', k='mission', dlc='Liberation', d='Fallschirmjäger and Panzer units defending Fortress Europe.', items=[
        'The Hills of Saint-Lo', 'Operation Luttich', 'Escaping the Pocket', 'Wacht Am Rhein', 'The Bloody Ardennes', 'Last Stand at the Ruhr']),
    dict(id='air', n='Airborne · US campaign', k='mission', dlc='Airborne', d='The 82nd and 101st Airborne across France, Belgium, the Netherlands and Germany.', items=[
        'The Pathfinders', 'Dropped into the Fire', 'Hold Fast!', 'Stand at La Fiere', 'The Eagles and the Devils', 'Battle of Bloody Gulch',
        'The Waal Bridge', 'Contesting Hell\'s Highway', 'Surrounded at Noville', 'Crimson Ridge', 'Nuts!', 'When Will It End?']),
    dict(id='fh', n='Finest Hour · Commonwealth campaign', k='mission', dlc='Finest Hour', d='British and Commonwealth forces, 1940 – 45.', items=[
        'Tears and Sweat', 'Dynamo', 'Pegasus Bridge', 'Goodwood', 'Arnhem Hell', 'On to the End', 'The Liberation of the Old']),
    dict(id='eal', n='The Eagle and the Lion · German campaign', k='mission', dlc='Finest Hour', d='The German side of Finest Hour.', items=[
        'Fall Gelb', 'Highlanders and Ghosts', 'Sword Beach', 'Cutting the Highway', 'The Black Friday']),
    dict(id='jub', n='Jubilee missions', k='mission', dlc='free', d='Free missions from the Jubilee update (June 2025).', items=[
        'Red Tide', 'The Trap', 'Yugoslavian Heroes']),
    dict(id='sk', n='Skirmish missions', k='skirmish', d='Stand-alone battles.', items=[
        ('Battle of Smolensk', '', {'side': 'USSR'}), ('No Land Beyond the Volga!', '', {'side': 'USSR'}),
        ('Operation Bagration', '', {'side': 'USSR'}), ('Bloodshed at Seelow Heights', '', {'side': 'USSR'}),
        ('Battle of Moscow', '', {'side': 'Germany'}), ('Mamayev Kurgan', '', {'side': 'Germany'}),
        ('Kharkov', '', {'side': 'Germany'}), ('Downfall', '', {'side': 'Germany'}),
    ]),
    dict(id='sk-tal', n='Skirmish missions · Talvisota', k='skirmish', dlc='Talvisota', d='', items=[
        ('Honkaniemi', '', {'side': 'Finland'}), ('Petrozavodsk', '', {'side': 'Finland'}),
        ('Arctic Fox', '', {'side': 'Finland'}), ('Ilomantsi', '', {'side': 'Finland'})]),
    dict(id='sk-lib', n='Skirmish missions · Liberation', k='skirmish', dlc='Liberation', d='', items=[
        ('Operation Cobra', '', {'side': 'USA'}), ('Falaise Pocket', '', {'side': 'USA'}),
        ('Battle of Hurtgen Forest', '', {'side': 'USA'}), ('Battle of the Bulge', '', {'side': 'USA'})]),
    dict(id='sk-fh', n='Skirmish missions · Finest Hour', k='skirmish', dlc='Finest Hour', d='', items=[
        ('The Battle of Arras', '', {'side': 'Commonwealth'}), ('Battle of Villers-Bocage', '', {'side': 'Commonwealth'}),
        ('The Dash of XXX Corps', '', {'side': 'Commonwealth'}), ('Against the Tide', '', {'side': 'Germany'})]),
    dict(id='dc', n='Dynamic Conquest', k='conquest', d='Win a full Dynamic Conquest campaign with each faction.', items=[
        ('Germany', ''), ('Soviet Union', ''), ('Finland', 'Needs Talvisota.'), ('United States', 'Needs Liberation.'), ('Commonwealth', 'Needs Finest Hour.')]),
    dict(id='tut', n='Tutorials', k='tutorial', d='', items=[
        'Tutorial 1: Infantry Control', 'Tutorial 2: Vehicle Control', 'Tutorial 3: AT Guns and Artillery', 'Tutorial 4: Reinforcements', 'Tutorial 5: Trial by Fire']),
]

SEAPOWER = [
    dict(id='camp', n='Campaigns', k='campaign', d='Linked series of missions.', items=[
        ('Calculus of Conflict', 'NATO against the Warsaw Pact, 1985. Five linked missions.'),
        ('Strike Group Molniya', ''), ('Pacific Strike \'85', ''),
        ('Falklands War 1982', '', {'side': 'Britain'}), ('Guerra de Malvinas 1982', '', {'side': 'Argentina'}),
    ]),
    dict(id='mis', n='Single missions', k='battle', d='Stand-alone historical and hypothetical scenarios. Sea Power is in early access, so this list changes with updates.', items=[
        'Volga Exercise 1985', 'Hunters or Hunted?', 'Battle of Latakia 1973', 'Battle of Baltim 1973', 'Operation Morvarid 1980',
        'Encounter off Diu 1971', 'The High North 1968', 'Caron at Grenada 1983', 'Operation Trident 1971', 'Clash in the Paracels',
        'Battle of South China Sea', 'Operation Silent Spear', 'Escape from the Sulu Sea', 'Dangerous Straits 1985',
        'Mind the Gap – Original 1988', 'Red Sea Breakout 1988', 'Better Part of Valor 1988', 'Showdown off Guam 1985',
        'Strawberries Can Kill', 'Senkaku Run', 'Armilla Patrol 1980', 'Hunt for Belgrano 1982', 'Breaking Contact 1982',
        'Operation Black Buck 1 1982', ('Carriers At War 1982', '', {'side': 'Argentina'}), ('Carriers At War 1982', '', {'side': 'Britain'}),
        'Battleaxe Off Bergen 1985',
    ]),
]

SCWIE = [
    dict(id='base', n='Campaigns', k='campaign', d='The grand campaign plus later-start scenarios. The store page lists them by start year only.', items=[
        ('1939 Storm over Europe', 'The grand campaign.'), ('1940 scenario', ''), ('1941 scenario', ''), ('1942 scenario', ''), ('1943 scenario', ''), ('1944 scenario', '')]),
    dict(id='cp', n='Community Pack', k='campaign', dlc='Community Pack', d='Campaigns made by the community and published as a free DLC.', items=[
        ('1938 Calm Before the Storm', 'Starts during the build-up to the war, with many decisions about following history.'),
        ('Fall Weiss II', 'Builds on the 1939 campaign with more decisions and minor neutrals.'),
        ('653H', 'Historical orders of battle for the 1939 campaign.'),
        ('Advanced Third Reich', 'An adaptation of the Avalon Hill board game.'),
    ]),
]
SCWAW = [dict(id='base', n='Campaigns', k='campaign', d='The global war from 1939. Shorter scenarios aren\'t named on the store page, so add them as custom missions.', items=[
    ('1939 grand campaign', 'The whole Second World War on a global map.')])]
SCWW1 = [
    dict(id='base', n='Campaigns', k='campaign', d='', items=[
        '1914 Call to Arms', '1914 Triple Alliance', '1914 March on Paris', '1917 Fate of Nations', '1918 Ludendorff Offensive']),
    dict(id='eit', n='Empires in Turmoil', k='campaign', dlc='Empires in Turmoil', d='Seven campaigns from the Balkans to Siberia and East Africa.', items=[
        ('1912 The Balkan League', 'The First Balkan War against the Ottomans.'),
        ('1913 The Broken League', 'Bulgaria turns on its former allies in the Second Balkan War.'),
        ('1914 Hindenburg\'s Glory', 'Saving East Prussia from two Russian armies.'),
        ('1915 Disaster in Mesopotamia', 'Townshend\'s force besieged at Kut-al-Amara.'),
        ('1916 Lion of Africa', 'Von Lettow-Vorbeck\'s guerrilla campaign in German East Africa.'),
        ('1916 The Big Push', 'The Somme offensive, from either side.'),
        ('1919 Shadow of the Tsars', 'The Russian Civil War.'),
    ]),
    dict(id='ypres', n='Battles for Ypres', k='campaign', dlc='Battles for Ypres', d='Six short divisional-scale campaigns around the Ypres Salient.', items=[
        ('First Ypres', '19 October – 22 November 1914'), ('Second Ypres', '22 April – 25 May 1915'),
        ('Messines Ridge: Prelude to Third Ypres', '7 – 14 June 1917'), ('Third Ypres', 'Passchendaele, 31 July – 10 November 1917'),
        ('Fourth Ypres', 'The Battle of the Lys, 7 – 29 April 1918'), ('Fifth Ypres', 'The Advance in Flanders, 23 September – October 1918'),
    ]),
    dict(id='community', n='Community Pack', k='campaign', d='A community-made campaign that ships with the game.', items=[
        ('1913 The Great Game', 'A worldwide campaign.')]),
]
SCACW = [
    dict(id='base', n='Campaigns', k='campaign', d='The release campaigns, plus three free campaigns added in updates.', items=[
        '1861 Blue and Gray', '1861 Manassas to Appomattox', '1862 Scott\'s Great Snake', '1862 Trent War', '1863 Lee Rides North', '1864 Make Georgia Howl',
        ('1870 Franco-Prussian War', 'Free campaign, remastered from Strategic Command 2.'),
        ('1894 Imperial Twilight', 'Free campaign: the First Sino-Japanese War.'),
        ('1904 Imperial Sunrise', 'Free campaign: the Russo-Japanese War.')]),
    dict(id='wita', n='Wars in the Americas', k='campaign', dlc='Wars in the Americas', d='', items=[
        '1846 The Conquest of Mexico', '1863 The Eagle and the Empire', '1866 Paraguay Under Siege', '1879 Ghosts of the Pacific', '1898 Remember the Maine']),
    dict(id='coe', n='Concert of Europe', k='campaign', dlc='Concert of Europe', d='', items=[
        '1854 Before the Unfallen Fort', '1859 Listen Awhile Ye Nations', '1860 One Lustrous Aim', '1866 Whirlwind of Flame', '1877 Feel Not the Red Rains Fall']),
]
SCWITP = [
    dict(id='base', n='Campaigns', k='campaign', d='', items=[
        '1941 Day of Infamy', '1939 Khalkhin Gol – Nomonhan', '1942–43 Solomons Campaign', '1944 The Marianas Campaign', '1945 Iwo Jima', '1945 August Storm']),
    dict(id='rfe', n='Rise and Fall of an Empire', k='campaign', dlc='Rise and Fall of an Empire', d='', items=[
        '1937 Marco Polo to Pearl Harbor', '1942 Summer of Decision', '1944 Imphal-Kohima', '1945 Okinawa', '1945 Operation Olympic', '1946 Operation Coronet']),
]
SCCWII = [
    dict(id='full', n='Full campaigns', k='campaign', d='Open-ended campaigns starting at key stages of the war in Europe.', items=[
        '1939 Poland', '1940 Denmark and Norway', '1941 Russia', '1942 Stalingrad', '1943 Sicily', '1944 D-Day']),
    dict(id='mini', n='Mini-campaigns', k='campaign', d='Short campaigns with victory conditions and turn limits.', items=[
        'North Afrika', 'Kursk', 'D-Day', 'Market Garden', 'Battle of the Bulge', '1941-42 Battle for Moscow', '1944 Operation Cobra', '1944 Petsamo-Kirkenes Operation']),
    dict(id='pac', n='Pacific Theatre', k='campaign', d='Included in this edition.', items=[
        ('Mega-Campaign', 'From Pearl Harbor in December 1941, playable until mid-1947.'),
        'Midway', 'MacArthur in the Philippines', 'Defence of India', 'Liberation of Burma', 'Okinawa', 'Iwo Jima', 'Peleliu', 'New Guinea']),
    dict(id='pde', n='Patton Drives East', k='campaign', d='Post-war "what if" campaigns, included in this edition.', items=[
        ('Western Allies against the USSR', 'The post-war campaigns on the enlarged map.')]),
]
SCCGC = [dict(id='base', n='Campaigns', k='campaign', d='This edition includes both DLCs.', items=[
    ('Global Conflict grand campaign', 'The Second World War on a 256×64 global map.'),
    ('Assault on Communism', 'DLC campaign'), ('Assault on Democracy', 'DLC campaign')])]
SCCWW1 = [dict(id='base', n='Campaigns', k='campaign', d='', items=[
    ('The Great War', 'The flagship campaign, from the German offensive into France in August 1914.'),
    ('Breakthrough! scenarios', 'The extra scenarios from the included Breakthrough! expansion.')])]

# ------------------------------------------------------------------ batch 3
def _dlc_sections(rows, d=''):
    """One section per DLC: rows are (dlc name, mission description, extra)."""
    out = []
    for name, desc, *extra in rows:
        sid = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
        out.append(dict(id=sid, n=name, k='campaign', dlc=name, d=desc, items=[(name, desc, extra[0] if extra else {})]))
    return out

GTOS = [
    dict(id='base', n='Operation Star', k='campaign', d='The base game: eight operations for the Red Army and Wehrmacht around Kharkov in early 1943.', items=[
        ('Base-game operations', 'Kharkov, February – March 1943. Tick one off for each operation you finish.', {'c': 8})]),
] + _dlc_sections([
    ('Volokonovka 1942', 'Summer 1942, Operation Blau: new operations for the Red Army and Wehrmacht around Volokonovka.'),
    ('Shilovo 1942', 'July 1942 on the Voronezh front: two operations for the Red Army and Wehrmacht.', {'c': 2}),
    ('Sokolovo 1943', 'March 1943: the 1st Czechoslovak Battalion fighting with the Red Army near Sokolovo.'),
    ('Krasnaya Polyana 1943', 'Hold Krasnaya Polyana and break out of the encirclement near Zmiyev, en route to Kharkov.'),
], 'Eastern Front add-on') + _dlc_sections([
    ('Zhalanashkol 1969', 'August 1969: Soviet border guards against the People\'s Liberation Army at Lake Zhalanashkol.'),
    ('Operation Hooper', 'Angola, around Cuito Cuanavale.'),
    ('Shield of the Prophet', 'Alternative history of the Soviet invasion of Afghanistan in 1979.'),
], 'Cold War add-on')
GTMF = [
    dict(id='base', n='Mius-Front', k='campaign', d='The base game: four large-scale operations for the Red Army and Wehrmacht, plus free Stepanovka operations.', items=[
        ('Base-game operations', 'Summer 1943 on the Mius river and around the Saur-Mogila tumulus. Tick one off for each of the four operations you finish.', {'c': 4}),
        ('Stepanovka operations', 'Added in free updates: Stepanovka on 30 July 1943, and two operations at Stepanovka in October 1941.', {'c': 3})]),
] + _dlc_sections([
    ('Dawn of Blau', 'Summer 1942, the first days of Operation Blau on the Oskol river. Two operations.', {'c': 2}),
    ('Croatian Legion', 'Summer 1942 on the Oskol: Soviet 13th Tank Corps against the Croatian 369th Infantry Regiment.'),
    ('Drive on Voronezh', '4 July 1942: German 24th Panzer Division crosses the Don towards Voronezh.'),
    ('Final Offensive', '4th Guards Mechanized Corps breaks through near Kalinovka.'),
    ('Black Snow', 'Soviet 8th Army attacks German 223rd Infantry Division positions near Karbusel.'),
    ('Raid', 'German 320th Infantry Division tries to break out to Kharkov, with LSAH coming to the rescue.'),
    ('Under the Cruel Star', 'February 1943, south of Kharkov: 6th Guards Cavalry Corps behind enemy lines.'),
    ('Against the Tide', 'August 1943, south-west of Kharkov: 5th Guards Tank Army against Panther-reinforced defences.'),
    ('Fateful Strike', 'May 1942: the finale of the Soviet offensive on Kharkov.'),
    ('Furtive Spring', 'Soviet 38th Army crosses the Northern Donets around Chuguev and Andreevka.'),
    ('Grim of Death', 'Soviet 8th Army attacks German 96th Infantry Division on the Mga river near Vinyagolovo.'),
    ('Strong Point', 'Soviet 232nd Rifle Division forces the Don near the Veduga against German 387th Infantry Division.'),
    ('Dark Forest', 'Soviet 53rd Army fights German 11th Army Corps in the forests west of Kharkov.'),
    ('Edge of Storm', 'Soviet 38th Army makes a fighting retreat south of Kharkov.'),
    ('Typhoon Rising', '30 September 1941: the start of Operation Typhoon near Glukhov.'),
    ('Cold Spring', 'May 1942: Soviet 38th Army attacks towards Kharkov.'),
    ('Raging Bridgehead', '8 August 1941: German 1st Panzer Division attacks the bridgehead near Bolshoi Sabsk.'),
    ('Pivot Point', 'Mid-December 1942: Soviet 44th Army pushes German 3rd Panzer Division back from Ischerskaya.'),
    ('Predators in the Mist', 'September 1943: Army Detachment Kempf withdraws from Kharkov, pursued by 1st Mechanized Corps.'),
    ('Bird Grove', 'September 1942: Soviet 38th Army attacks towards Olkhovatka near Voronezh.'),
    ('Counter Blow', 'November 1941: Soviet 4th Army counter-attacks at Tikhvin.'),
    ('Don Bend', 'Summer 1942: German troops push for the Don crossings near Kalach.'),
    ('Stalemate on Donets', '17 – 27 July 1943: the Izyum-Barvenkovo offensive.'),
    ('The Far Escape', '1941: Belov\'s cavalry-mechanized group tries to reach the forces encircled near Kiev.'),
    ('Treacherous Lakes', 'Late 1942: Soviet troops break through at the Sarpinskie Lakes south of Stalingrad.'),
], 'Eastern Front add-on, in release order') + _dlc_sections([
    ('Tielieketi Incident', 'August 1969: border clash between China and the Soviet Union.'),
    ('Operation Moduler', '1987, Angolan Bush War: SADF and UNITA attack the Angolan 47th Brigade.'),
    ('The Day of the Olifant', '1987, Angolan Bush War: two SADF battlegroups attack near Cuito Cuanavale.'),
    ("Leopard's Leap", '1987, Angolan Bush War: SADF/SWATF ambush the Angolan 21st Brigade.'),
    ('Operation Victory', 'January 1981: Operation Nasr, the first major Iranian counter-offensive of the Iran–Iraq War.'),
], 'Cold War add-on')
BROKENARROW = [
    dict(id='us', n='US campaign', k='mission', d='Eleven missions, from a Baltic exercise to open war over Kaliningrad.', items=[
        ('Show Time', 'The largest-ever military exercise in the Baltic States is about to begin.'),
        ('Peacekeeper', 'Tension escalates rapidly between NATO and Russia.'),
        ('Airbase Heist', 'Take control of Chkalovsk air base with an airdrop.'),
        ('The Big Wave', 'Assault the port of Baltiysk from the sea.'),
        ('Tracked and Furious', 'Punch through towards Kaliningrad with an armoured fist.'),
        ('We Own the Night', 'Delta Force operators are sent into Kaliningrad.'),
        ('Vampires', 'The Marine Expeditionary Unit sails to Riga with General Bennet on board.'),
        ('Heavy Rain', 'Take out the 152nd Missile Brigade at Chernyakhovsk.'),
        ('Hunting Season', 'Hit the overextended Russian supply lines with 101st Airborne helicopters.'),
        ('With a Little Help from Our Friends', 'A warm welcome to our German allies and their Leopard 2 tanks.'),
        ('Broken Arrow', 'Desperate times call for desperate measures.'),
    ]),
    dict(id='ru', n='Russian campaign', k='mission', d='Eight missions across Estonia, Lithuania and Latvia.', items=[
        ('Papers Please', 'Cross the border at Narva.'),
        ('Blackout', 'Take control of the Ignalina nuclear power plant.'),
        ('Operation Cold Harbour', 'Cut off the retreating Estonian forces with a sea landing before they reach Tallinn.'),
        ('Self Service', 'The Russian advance has stalled for lack of fuel.'),
        ('Forbidden Waters', 'The US Marines must be landing somewhere, and Pärnu is the obvious place.'),
        ('Search & Rescue', 'Russian troops have reached Jelgava but lost their commander.'),
        ('The Ride of the VDV', 'Take Riga airport with airdropped VDV.'),
        ("Road to Fiddler's Green", 'The US Marine fleet has been found.'),
    ]),
    dict(id='woa', n='War on Air', k='mission', dlc='War on Air', d='DLC story campaign, out since 16 December 2026. It runs alongside the main story; your choices shape later missions and the ending.', items=[
        ('War on Air campaign', 'Six interconnected missions leading Russian Guard forces with Lt. Col. Ilya Kotov, on four new maps: Kronstadt, Vyborg, Leningrad Nuclear Power Plant and Tallinn Fortress. Your choices shape later missions and the ending.', {'c': 6}),
    ]),
]
TGWWF = [
    dict(id='campaign', n='Campaign', k='campaign', d='The 1914 – 1919 campaign: a turn-based theatre map with real-time battles.', sides=['Allies', 'Central Powers'], items=[
        ('The Great War', 'Win the war on the Western Front.')]),
    dict(id='paris', n='Siege of Paris', k='campaign', dlc='free', d='Extra campaign added in update 2.1.3.', items=[
        ('Siege of Paris', 'Alternative campaign around Paris.')]),
    dict(id='historic', n='Historic Battles', k='battle', d='Scenario battles with bronze, silver and gold medals. Some put you in charge of the Allies, some of the Central Powers.', items=[
        ('Second Battle of Ypres', '1915, Flanders.'),
        ('Champagne', 'Champagne region, France.'),
        ('Verdun', '1916.'),
        ('The Somme', '1916.'),
        ('Passchendaele', '1917, Flanders.'),
        ('Cantigny', '1918, the first major American offensive of the war.'),
        ('Vimy Ridge', '1917. Added in the August 2023 update; you command the Allied forces.'),
    ]),
]
_GT_BATTLES = [
    ('1st Manassas', '21 July 1861 · First Bull Run · brigade scale'),
    ("Wilson's Creek", '10 August 1861 · regiment scale'),
    ('Pea Ridge', '7 March 1862 · brigade scale'),
    ('Glorieta Pass', '28 March 1862 · company and regiment scale'),
    ('Shiloh', '6 April 1862 · brigade scale'),
    ('2nd Manassas', '28 August 1862 · Second Bull Run · brigade scale'),
    ('Antietam', '17 September 1862 · brigade scale'),
    ('Perryville', '8 October 1862 · brigade scale'),
    ('Chancellorsville', '1 May 1863 · brigade scale'),
    ('Gettysburg', '1 July 1863 · brigade scale'),
    ('Chickamauga', '18 September 1863 · brigade scale'),
    ('Olustee', '20 February 1864 · regiment scale'),
    ('Wilderness', '5 May 1864 · brigade scale'),
    ('New Market', '15 May 1864 · regiment scale'),
    ('Bentonville', '19 March 1865 · brigade scale'),
    ('Appomattox', '8 April 1865 · special surrender rules for the Confederate army'),
]
GTCW = [
    dict(id='campaign', n='Campaigns', k='campaign', sides=['Union', 'Confederacy'], d='Five start dates, each playable as either side.', items=[
        ('Spring 1861', 'Starts 23 February 1861, before the war breaks out.'),
        ('Summer 1861', 'Starts 8 June 1861, weeks before First Manassas.'),
        ('Spring 1862', 'Starts 21 March 1862.'),
        ('Spring 1863', 'Starts 10 May 1863, after Chancellorsville: the Gettysburg campaign.'),
        ('Spring 1864', 'Starts 1 May 1864: the Overland campaign and Sherman\'s March to the Sea.')]),
    dict(id='battles', n='Historical battles', k='battle', sides=['Union', 'Confederacy'], d='Stand-alone battles, each playable as either side. Add any newer ones as custom missions.', items=_GT_BATTLES),
    dict(id='wl', n='Whiskey & Lemons', k='campaign', dlc='Whiskey & Lemons', sides=['Union', 'Confederacy'], d='Career mode and a regiment-scale Eastern Theater campaign.', items=[
        ('Eastern Theater regimental campaign', 'Regiment-level campaign from South Carolina to Ohio and New York City.'),
        ('Career mode', 'Create a commander and rise through the ranks (any campaign start except Spring 1861).')]),
]
RTW3 = [
    dict(id='nations', n='Campaigns by nation', k='campaign', d='Run a campaign with each of the ten playable navies.', items=[
        'Great Britain', 'Germany', 'United States', 'Japan', 'France', 'Italy', 'Austria-Hungary', 'Russia', 'Spain', 'China']),
    dict(id='starts', n='Start years', k='campaign', run=False, d='Every campaign runs to 1970, whatever the start year.', items=[
        ('1890 start', 'The pre-dreadnought era.'), ('1900 start', ''), ('1920 start', 'New in Rule the Waves 3.'), ('1935 start', 'New in Rule the Waves 3.')]),
]
RIMWORLD = [
    dict(id='base', n='Base game', k='campaign', d='The four built-in scenarios and the original ending.', items=[
        ('Crashlanded', 'Scenario: three crashlanded survivors, the classic RimWorld experience.'),
        ('Lost Tribe', 'Scenario: five lost tribespeople attempt to rebuild. Difficult.'),
        ('The Rich Explorer', 'Scenario: one rich explorer out to experience the universe. Extra difficult.'),
        ('Naked Brutality', 'Scenario: naked, alone and utterly unprepared. Extremely difficult and unfair.'),
        ('Ship to the stars', 'Ending: find or build a ship and take your colonists to the stars.')]),
    dict(id='royalty', n='Royalty', k='campaign', dlc='Royalty', items=[
        ('Royal ascent', 'Ending: join the court of the High Stellarch of the Empire.')]),
    dict(id='ideology', n='Ideology', k='campaign', dlc='Ideology', items=[
        ('The Archonexus', 'Ending: ascend through the archonexus. It must be the last ending you do in a colony.')]),
    dict(id='biotech', n='Biotech', k='campaign', dlc='Biotech', items=[
        ('The Mechanitor', 'Scenario: one mechanitor and a few servant mechanoids.'),
        ('The Sanguophage', 'Scenario: one crashlanded sanguophage needing blood to survive, and one human colonist.')]),
    dict(id='anomaly', n='Anomaly', k='campaign', dlc='Anomaly', items=[
        ('The Anomaly', 'Scenario: three researchers and a ghoul investigate an ancient monolith.'),
        ('Void awakening', 'Ending: awaken the void.')]),
    dict(id='odyssey', n='Odyssey', k='campaign', dlc='Odyssey', items=[
        ('The Gravship', 'Scenario: a crew of three hunted by mechanoids.'),
        ('The Mechhive', 'Ending: defeat the mechhive.')]),
]
MANORLORDS = [
    dict(id='scen', n='Scenarios', k='campaign', d='Each scenario can be played on the Relaxing, Default or Challenging template.', items=[
        ('Rise to Prosperity', 'No combat. Win by reaching the Large Town settlement level.'),
        ('Restoring the Peace', 'An illegitimate baron holds territories from off the map and bandits hold the rest. Win by conquering every region.'),
        ('On the Edge', 'Raiders plague the land. Win by surviving every attack and reaching Large Town.'),
        ('A Duel', 'Your family and a rival\'s share a long, bitter history. Win by conquering your rival.'),
        ('Fractured Realm', 'Four noble families were granted the same lands. Win by conquering all rivals.')]),
    dict(id='maps', n='Maps', k='skirmish', d='Win a game on each map. Add any newer map as a custom mission.', items=[
        'Germanic Valley', 'High Peaks', 'Winding River', "Devil's Hill", 'Jagged Cliffs', 'Lake Lemm']),
]
CIV4 = [
    dict(id='bts', n='Beyond the Sword scenarios', k='campaign', dlc='Beyond the Sword', d='The scenarios and official mods that come with Beyond the Sword.', items=[
        ('Final Frontier', 'Control a human colony and expand your territory in space.'),
        ('Afterworld', 'A squad-based tactical thriller against the undead.'),
        ('Gods of Old', 'A scenario built around Sumerian religion.'),
        ('Next War', 'Near future: clone armies, cyborgs and more.'),
        ('Charlemagne', 'Conquer Dark Ages Europe and win the Pope\'s favour to be crowned Holy Roman Emperor.'),
        ('Crossroads of the World', 'Explore and conquer Africa, the Middle East and Asia in the late medieval age.'),
        ('Broken Star', 'Civil war has struck Russia. Unite the country.'),
        ('WWII: The Road to War', 'Play the Allies or the Axis in the Pacific or Europe.'),
        ('Fall from Heaven: Age of Ice', 'The fantasy mod, improved for the expansion.'),
        ("Rhye's and Fall of Civilization", 'History-following mod on a world map.'),
        ('Mesoamerica', 'Mesoamerican tribes fight each other and the Spanish. Added in patch 3.17.')]),
]

UOC2 = [
    dict(id='base', n='Western Allies campaign', k='campaign', d='The base game.', items=[
        ('Western Allies', '1943 – 45: the branching Allied campaign.', {'side': 'Allies'})]),
    dict(id='blitzkrieg', n='Blitzkrieg', k='campaign', dlc='Blitzkrieg', d='1939 – 41', items=[
        ('Blitzkrieg', 'Poland, Norway, Western Europe and the Balkans, to Crete. 13 scenarios, plus alt-history tracks such as Operation Sea Lion.', {'side': 'Axis'})]),
    dict(id='desertrats', n='Desert Rats', k='campaign', dlc='Desert Rats', d='1940 – 41', items=[
        ('Desert Rats', 'Commonwealth campaigns in East Africa, North Africa and the Mediterranean. 20+ scenarios.', {'side': 'Allies'})]),
    dict(id='desertfox', n='Desert Fox', k='campaign', dlc='Desert Fox', d='1941 – 43', items=[
        ('Desert Fox', 'Rommel and the Afrika Korps. 25+ scenarios, including two alt-history tracks.', {'side': 'Axis'})]),
    dict(id='barbarossa', n='Barbarossa', k='campaign', dlc='Barbarossa', d='1941', items=[
        ('Barbarossa', 'From the summer victories to the gates of Moscow. 23 scenarios.', {'side': 'Axis'})]),
    dict(id='moscow41', n='Moscow 41', k='campaign', dlc='Moscow 41', d='Winter 1941 – 42', items=[
        ('Moscow 41', 'The Soviet counter-offensive. 11 scenarios with many variants.', {'side': 'Soviet Union'})]),
    dict(id='stalingrad', n='Stalingrad', k='campaign', dlc='Stalingrad', d='1942 – 43', items=[
        ('Stalingrad', 'Fall Blau, the Caucasus, Stalingrad and Third Kharkov. 15 scenarios, plus a 9-scenario alt-history branch.', {'side': 'Axis'})]),
    dict(id='don42', n='Don 42', k='campaign', dlc='Don 42', d='Winter 1942 – 43', items=[
        ('Don 42', 'The Soviet offensives from the Don to the Dnieper. 11 scenarios.', {'side': 'Soviet Union'})]),
    dict(id='kursk', n='Kursk', k='campaign', dlc='Kursk', d='1943 – 44: two campaigns, one per side.', items=[
        ('Kursk', 'Prokhorovka to the Dnieper. 16 scenarios.', {'side': 'Soviet Union'}),
        ('Zitadelle 43', 'The German attack at Kursk to the Korsun Pocket. 15 scenarios with two alt-history tracks.', {'side': 'Axis'})]),
    dict(id='berlin', n='Berlin', k='campaign', dlc='Berlin', d='1944 – 45: two campaigns, one per side.', items=[
        ('Victory in the East', 'Korsun, Leningrad, Bagration and the fall of Berlin. 25 scenarios.', {'side': 'Soviet Union'}),
        ('Balaton 45', 'The last Axis offensive in Hungary and Romania. 7 scenarios with an alt-history branch.', {'side': 'Axis'})]),
    dict(id='ardennes44', n='Ardennes 44', k='campaign', dlc='Ardennes 44', d='Winter 1944 – 45', items=[
        ('Ardennes 44', 'The Ardennes offensive and the last stands in the East. 7 scenarios, plus a 7-scenario alt-history branch.', {'side': 'Axis'})]),
]

DH = [
    dict(id='grand', n='Grand campaigns', k='campaign', d='Play any nation involved. One tick per campaign.', items=[
        ('1914 The Great War', 'Starts 27 June 1914, the eve of the First World War.'),
        ('1933 Day of Decision', 'Starts 4 March 1933.'),
        ('1936 The Road to Another War', 'Starts 1 January 1936.'),
        ('1939 Invasion of Poland', 'Starts 1 September 1939.'),
        ('1940 Burning Europe', 'Starts 10 May 1940.'),
        ('1941 Awakening the Giant', 'Starts 22 June 1941.'),
        ('1942 Enemy at the Gate', 'Starts 22 November 1942.'),
        ('1943 Allied Invasion of Sicily', 'Starts 26 July 1943.'),
        ('1944 Allied Landing in Normandy', 'Starts 20 June 1944.'),
        ('1945 Battle of the Bulge', 'Starts 16 December 1944.')]),
    dict(id='battle', n='Battle scenarios', k='battle', d='Shorter scenarios about a single war, with a small choice of nations.', items=[
        ('1904 Russo-Japanese War', 'Japan and Russia fight over Manchuria and Korea.'),
        ('1939 Invasion of Poland', 'The September campaign on its own.')]),
]
EU3 = [
    dict(id='grand', n='Grand campaign', k='campaign', d='Start at the earliest date and play as long as you like.', items=[
        ('Grand campaign from 1399', 'Starts 14 October 1399; the game runs to 1821.')]),
    dict(id='bookmarks', n='Bookmarks', k='campaign', d='Famous wars with rulers and alliances already set. One tick per bookmark.', items=[
        ('War of the League of Cambrai', '1508: the Pope, France, the Emperor and Spain against Venice.'),
        ("Eighty Years' War", '23 January 1579: the Dutch revolt against Spain.'),
        ("Thirty Years' War", '22 May 1618: the Defenestration of Prague sets the Empire alight.'),
        ('War of the Spanish Succession', '1 September 1701: Bourbon against Habsburg for the Spanish crown.'),
        ('War of the Quadruple Alliance', '1718: Spain tries to win back its Italian lands.'),
        ("Seven Years' War", '15 May 1756: the first world war of the colonial age.'),
        ('American War of Independence', 'The Thirteen Colonies break with Britain.')]),
]

# ------------------------------------------------------------------ batch 4
UGG = [dict(id='battle', n='Battle of Gettysburg', k='battle', sides=['Union', 'Confederacy'], d='1 – 3 July 1863, against nine AI personalities.', items=[
    ('Battle of Gettysburg', 'The whole three-day battle.')])]
UGCW = [
    dict(id='campaign', n='Campaign', k='campaign', sides=['Union', 'Confederacy'], d='50+ battles; the campaign follows your results.', items=[
        ('Civil War campaign', '1861 – 1865, from small engagements to multi-day battles.')]),
    dict(id='battles', n='Historical battles', k='battle', d='The major campaign battles, also playable on their own.', items=[
        'Battle of Aquia Creek', 'Battle of Philippi', '1st Battle of Bull Run', 'Battle of Shiloh', "Battle of Gaines' Mill", 'Battle of Malvern Hill',
        '2nd Battle of Bull Run', 'Battle of Antietam', 'Battle of Fredericksburg', 'Battle of Stones River', 'Battle of Chancellorsville',
        'Battle of Gettysburg', 'Battle of Chickamauga', 'Battle of Cold Harbor', 'Battle of Richmond', 'Battle of Washington']),
]
UGAR = [dict(id='campaign', n='Campaign', k='campaign', d='Real-time campaign on the map, with battles you can zoom into.', items=[
    ('American campaign', 'Take the American colonists from rebellion to independence.', {'side': 'Americans'})])]
UAAS = [
    dict(id='campaigns', n='Campaigns', k='campaign', d='Story campaigns following famous commanders.', items=[
        ('British campaign', 'Horatio Nelson, from midshipman in Central America to Trafalgar.', {'side': 'Britain'}),
        ('American campaign', 'John Paul Jones in the War of Independence and the birth of the US Navy.', {'side': 'United States'})]),
    dict(id='barbary', n='Barbary War', k='campaign', dlc='Barbary War', d='DLC campaign.', items=[
        ('Barbary War', 'The war against the Barbary states.', {'side': 'United States'})]),
]
UAD = [
    dict(id='campaign', n='Campaigns by nation', k='campaign', d='1890 to 1940+: design your fleet, win the war at sea and strangle the enemy economy.', items=[
        'British Empire', 'French Empire', 'German Empire', 'Italian Empire', 'Austro-Hungarian Empire', 'United States', 'Russian Empire', 'Empire of Japan', 'Spanish Empire', 'Chinese Empire']),
    dict(id='academy', n='Naval Academy', k='tutorial', d='Design a ship or squadron for a set tactical task.', items=[
        ('Naval Academy scenarios', 'Tick one off for each scenario you pass.', {'c': 63})]),
]
WOTS = [dict(id='campaign', n='Campaign', k='campaign', sides=['Allies', 'Japan'], d='The dynamic campaign for the Solomon Islands, 1942.', items=[
    ('Solomon Islands campaign', 'Protect your transports and win control of the islands.')])]
STRATEGOS = [
    dict(id='map', n='Map campaigns', k='campaign', d='Campaigns played on a strategic map.', items=[
        'First Punic War', 'Greco-Punic War', 'Pyrrhic War', 'Second Macedonian War', 'Greco-Persian War',
        ('Gallic Wars', 'Caesar\'s conquest of Gaul, from 58 BC.')]),
    dict(id='text', n='Text campaigns', k='campaign', d='Linked battles told through text.', items=[
        'Battles of Alexander', 'Battles of Hannibal', 'Wars of the Diadochi', 'Roman Civil Wars', 'Battles of Early Rome', 'Peloponnesian War']),
    dict(id='battles', n='Historical battles', k='battle', d='Set-piece reenactments.', items=[
        ('Marathon', '490 BC'), ('Issos', '333 BC'), ('Raphia', '217 BC'), ('Trebia', '218 BC'), ('Ilipa', '206 BC'), ('Zama', '202 BC'),
        ('Magnesia', '190 BC'), ('Bibracte', '58 BC'), ('Carrhae', '53 BC'), ('Adamclisi', '102 AD')]),
]
MOC = [
    dict(id='base', n='Campaigns', k='campaign', d='A real-time campaign across the regions of Europe, one per nation.', items=[
        'Prussia', 'Austria', 'Russia', 'Great Britain', 'France']),
    dict(id='hre', n='The Imperial Banner', k='campaign', dlc='The Imperial Banner', items=[('Holy Roman Empire', 'With its own mustering mechanic.')]),
    dict(id='lion', n='The Lion & Eagle', k='campaign', dlc='The Lion & Eagle', items=[
        ('Sweden', 'Shape the army through rival military-school reforms.'), ('Polish-Lithuanian Commonwealth', 'Ratify reforms through the Sejm.')]),
]
TOWR = [
    dict(id='whole', n='Whole-war campaigns', k='campaign', d='Long campaigns that follow one army through the war.', items=[
        ('The Third Reich 1939-1945', 'Missions include Battle of Mokra, Dunkirk, Road to Moscow, Battle of Dubosekovo, Battle of Seliger, Operation Citadel, Battle of Kovel, The Hunter - Villers Bocage, The Mongoose, Escaping the Pocket, Wacht am Rhein, The Last Frontier.', {'side': 'Germany'}),
        ('The Great Patriotic War', 'Missions include Barbarossa Begins, Surrounded, Moscow is behind us, Heroic Deeds, Lake Seliger, Winter Offense, Strong at Heart, Steel Avalanche, Zhukov’s Advance, Liberation, The Seelow Heights.', {'side': 'Soviet Union'}),
        ('The Liberation of Europe', 'Missions include Overlord, Death’s Road, Avalanche, Saint Lo, Caen, Luttich, Closing the Pocket, Pursuit, Bulge.', {'side': 'Allies'}),
    ]),
    dict(id='early', n='1939 – 1941', k='campaign', d='From the invasion of Poland to the gates of Moscow.', items=[
        ('Poland 1939', 'Missions include Assault into Poland, Rising Tide, A Desperate Defense.', {}),
        ('France 1940', 'Missions include Lines of Defense, Confrontation, Covering Fire, The Heart of Resistance, Under Siege.', {}),
        ('Battle for Moscow', 'Missions include Deed of the Panfilovtsy, Critical Line, Steel Shield, Frontline, Approaches to Moscow, For Motherland, Counter-Offensive, Flank Attack, Chasing Enemy, Standoff.', {'side': 'Soviet Union'}),
    ]),
    dict(id='africa', n='North Africa, 1943', k='campaign', d='Tunisia from four sides: Faïd, Sidi Bou Zid, Kasserine and beyond.', items=[
        ('Flaming Torch', 'Missions include Beyond the Faid Pass, The Battle of Sidi Bou Zid, The Battle of Sbeitla, The Kasserine Pass, On the way to Tebessa.', {'side': 'United States'}),
        ('The Last Offensive', 'Missions include Beyond the Faid Pass, The Battle of Sidi Bou Zid, The Battle of Sbeitla, The Kasserine Pass, On the Way to Thala, Tebessa.', {'side': 'Germany'}),
        ('Last Step to Victory', 'Missions include The Kasserine Pass, On the Way to Thala, The Defence of Sidi N’Sir, The Medenine Defensive.', {'side': 'Britain'}),
        ('Centauro', 'Missions include The road to El Agheila, At Es Sened station, The outskirts of Maknassy, Sirocco above the Kasserine, The Rocks Of El Hamra, Djebel Berda, Diversionary attack, Hill 141.', {'side': 'Italy'}),
    ]),
    dict(id='east', n='Eastern Front, 1943 – 44', k='campaign', d='Both sides of the Kursk salient, and the liberation of Belarus.', items=[
        ('Operation Citadel', 'Missions include Cherkasskoe, southern outskirts, Cherkasskoe, Syrtsev-Dubrova line, A place where Iron Crosses grow, Assault on Syrtsev, To the south of Verkhopenye, Verkhopenye, Novoselovka, Kalinovka.', {'side': 'Germany'}),
        ('Fiery Salient', 'Missions include Southern outskirts of Cherkasskoe, Cherkasskoe, Syrtsev-Dubrova line, Defense of Syrtsev, Southern outskirts of Verkhopenye, Verkhopenye, Novoselovka, Kalinovka.', {'side': 'Soviet Union'}),
        ('Liberation of Belarus', 'Missions include Ordezh, Liberation of Vysochany, Rudaki, Simashkovo, Osinovka, Ilyichevka.', {'side': 'Soviet Union'}),
    ]),
    dict(id='normandy', n='Normandy, 1944', k='campaign', d='Panzer Lehr in the bocage, and the British battles for Caen.', items=[
        ('Battle for Normandy', 'Missions include Mousetrap, No way back, Pre-emptive strike, In defense, Firing line, Counter-attack, Steel frenzy, Last battle.', {'side': 'Germany'}),
        ('Battle for Caen', 'Missions include Operation Epsom, Pressing South, River Crossing, Hill 112, Operation Goodwood, Cagny, Four, Bras.', {'side': 'Britain'}),
    ]),
    dict(id='korea', n='Korea, 1950', k='campaign', d='Province-by-province campaigns from Theatre of War 3: Korea.', items=[
        ('The Leap of the Tiger', 'Take every province of North Korea, Pyongyang included.', {}),
        ('Counteroffensive', 'Take every province of South Korea, Pusan included.', {}),
    ]),
    dict(id='other', n='Other campaigns', k='campaign', d='Short campaigns of three missions each.', items=[
        ('Strategic Breakthrough', 'Missions include Trapped, Breakthrough, The final battle.', {}),
        ('Commander of a Stuart', 'Missions include Clean-up operation, Stop the Gap, For The Last Soldier.', {}),
    ]),
]
BCW2 = [dict(id='campaigns', n='Campaigns', k='campaign', d='Dynamic campaigns: capture regions for reinforcements and keep your armies supplied.', items=[
    ('Eastern Front', '', {'side': 'Germany'}), ('Eastern Front', '', {'side': 'Soviet Union'}),
    ('Western Front', 'Includes Normandy Beach and Mortain Hill 314.', {'side': 'United States'}), ('Western Front', 'Includes Normandy Beach and Mortain Hill 314.', {'side': 'Germany'}),
    ('European campaign', 'All four factions; six maps are inspired by Operation Market Garden.')])]

# ------------------------------------------------------------------ batch 5
REGIMENTS = [
    dict(id='ops', n='Campaign operations', k='campaign', d='The nine operations of the campaign, each up to several days of fighting.', items=[
        'Dissonance', 'Reaction', 'Blind Guard', 'Iron Tide', 'Saber Cut', 'Firebird', 'Black Horse Mad Dash', 'Task Force McMains', 'Doctrinal Approach']),
    dict(id='warpaths', n='Winds of Change', k='campaign', dlc='Winds of Change', d='War Paths: procedurally generated campaigns for one regiment.', items=[
        ('War Path', 'Lead a regiment through a War Path to the end.'),
        ('Maximum-length War Path', 'Finish a War Path at its longest length.')]),
]
VASA = [
    dict(id='campaign', n='Campaigns', k='campaign', sides=['Allies', 'Axis'], d='The Atlantic theatre, either as the whole navy or as a single fleet.', items=[
        ('Atlantic campaign', 'Run the whole war at sea: convoys, territories, espionage and fleet battles.'),
        ('Single fleet campaign', 'Command one fleet, as in the original Victory at Sea.')]),
    dict(id='historic', n='Historical scenarios', k='battle', d='The scenarios included with the base game.', items=[
        ('Base-game historical scenarios', 'Tick one off for each you win.', {'c': 4})]),
    dict(id='arctic', n='Arctic Steel', k='battle', dlc='Arctic Steel', d='Scenario Pack 1: the Arctic convoy routes.', items=[
        ('Northern Patrol', 'November 1939: HMS Rawalpindi stumbles on the Scharnhorst and Gneisenau.'),
        ('Battle of the Barents Sea', 'December 1942: convoy JW 51B against the Admiral Hipper.'),
        ('Arctic Skirmish', 'December 1943: Belfast, Sheffield and Norfolk intercept the Scharnhorst.'),
        ('Death of a Giant', 'December 1943: bring down the Scharnhorst off North Cape.')]),
    dict(id='nostrum', n='Mare Nostrum', k='battle', dlc='Mare Nostrum', d='Scenario Pack 2: the Mediterranean and the Regia Marina.', items=[
        ('Bombardment of Genoa', 'February 1941: Force H strikes the Italian mainland.'),
        ('Matapan Prelude 1', '28 March 1941, dawn: British cruisers meet Italian heavy cruisers.'),
        ('Matapan Prelude 2', '28 March 1941, midday: the Vittorio Veneto joins the battle.'),
        ('Battle of Cape Matapan', '28 March 1941, night: Cunningham\'s battleships catch the Italian fleet in the dark.'),
        ('Eagle\'s Strike', 'September 1943: the Italian fleet\'s final sortie. Play either side.')]),
    dict(id='fjords', n='Fire in the Fjords', k='battle', dlc='Fire in the Fjords', d='Scenario Pack 3: Norway, the Mediterranean and the Bay of Biscay.', items=[
        ('First Battle of Narvik', '10 April 1940: five British destroyers strike the German flotilla in the fjord.'),
        ('Second Battle of Narvik', '13 April 1940: HMS Warspite returns to finish the job.'),
        ('Battle of Cape Passero', '12 October 1940: a night action against an Italian torpedo-boat convoy off Sicily.'),
        ('Bay of Biscay', '28 December 1943: British cruisers hunt German destroyers under a Focke-Wulf Condor.')]),
]

# ------------------------------------------------------------------ batch 6
GTT43 = [
    dict(id='base', n='Tunisia 1943', k='campaign', d='The base game: the US Army and the Wehrmacht west of the Faïd Pass, February 1943.', items=[
        ('Sidi Bou Zid', '10th and 21st Panzer Divisions strike Combat Command A of the US 1st Armored Division. Tick off once for each side.', {'c': 2})]),
] + _dlc_sections([
    ('Chewy Gooey Pass', '25 November 1942, Chouigui Pass: the US 1st Tank Battalion holds the pass against Major Witzig\'s battle group. Two operations of 4 turns, one for each side.', {'c': 2}),
    ('Operation Pugilist', '22 – 24 March 1943, Mareth Line: the British 50th Division crosses the flooded Wadi Zigzaou. Two operations of 12 turns, one for each side.', {'c': 2}),
    ('El Guettar', '23 March 1943: the US 1st Infantry Division and its tank destroyers against the 10th Panzer Division. Two operations of 7 turns, one for each side.', {'c': 2}),
    ('Longstop Hill', '23 – 28 April 1943, Djebel el Ahmera: the British 78th Division and the Churchills of the North Irish Horse. Two operations of 29 turns, one for each side.', {'c': 2}),
], 'Add-on operations, in historical order')
SR2030 = [
    dict(id='campaigns', n='Campaigns', k='campaign', d='Near-future campaigns with set objectives, each for one nation.', items=[
        ('Russian Aggression', 'Campaign 1.', {'side': 'Germany'}),
        ('Restore USSR', 'Campaign 2.', {'side': 'Russia'}),
        ('Chinese Aggression', 'Campaign 3.', {'side': 'United States'}),
        ('Chinese Expansion', 'Campaign 4.', {'side': 'China'})]),
    dict(id='sandbox', n='Sandboxes', k='campaign', d='Play any nation and pick your own victory condition.', items=[
        ('Modern World 2023 – all nations', 'Today\'s world, leaders and economies.', {'key': 'Modern World'}),
        ('World 2030 – all nations', 'The near future.', {'key': 'World 2030'}),
        ('Shattered World', '2030 with many countries split apart. Conquer the pieces to reform them.'),
        ('Global Crisis', '2030.')]),
    dict(id='gw', n='The Great War Remastered', k='campaign', dlc='The Great War Remastered', d='The First World War on the 2030 engine.', items=[
        ('Brinkmanship', 'What if Archduke Franz Ferdinand survived? Alternative-history 1914: he becomes emperor, and the war is no longer certain.'),
        ('The Great War', 'Campaign 1.', {'side': 'Germany', 'key': 'Great War campaign'}),
        ('The Great War', 'Campaign 2.', {'side': 'Great Britain', 'key': 'Great War campaign'}),
        ('The Great War', 'Campaign 3.', {'side': 'Russian Empire', 'key': 'Great War campaign'}),
        ('The Great War', 'Campaign 4.', {'side': 'France', 'key': 'Great War campaign'}),
        ('The Great War', 'Campaign 5.', {'side': 'Austria-Hungary', 'key': 'Great War campaign'}),
        ('The Great War 1914 – all nations', 'Sandbox: any nation, on the eve of the war.', {'key': 'Sandbox 1914'}),
        ('The Great War 1917 – all nations', 'Sandbox: any nation, late in the war.', {'key': 'Sandbox 1917'})]),
    dict(id='ww2', n='1936 Remastered', k='campaign', dlc='1936 Remastered', d='The Second World War era on the 2030 engine.', items=[
        ('World War II 1936', '', {'side': 'Germany', 'key': '1936 WWII campaign'}),
        ('World War II 1936', '', {'side': 'Italy', 'key': '1936 WWII campaign'}),
        ('World War II 1936', '', {'side': 'Japan', 'key': '1936 WWII campaign'}),
        ('World War II 1940', '', {'side': 'United Kingdom', 'key': '1940 WWII campaign'}),
        ('Pre-WWII World 1936 – all nations', 'Sandbox: any nation.', {'key': 'Sandbox 1936'}),
        ('World War II 1940 – all nations', 'Sandbox: any nation.', {'key': 'Sandbox 1940'}),
        ('World War II 1941 – all nations', 'Sandbox: any nation.', {'key': 'Sandbox 1941'}),
        ('World War II 1942 – all nations', 'Sandbox: any nation.', {'key': 'Sandbox 1942'})]),
    dict(id='ww2-scen', n='1936 Remastered · Historical scenarios', k='campaign', dlc='1936 Remastered', d='Set-piece scenarios for a faster game.', items=[
        ('Invasion of Poland', '1939.'), ('Winter War', '1939 – 40: Finland against the Soviet Union.'), ('Battle of France', '1940.'),
        ('Operation Sea Lion', '1940, alternative history: the German invasion of Britain.'), ('Greco-Italian War', '1940.'),
        ('Operation Compass', '1940: the British offensive in the Western Desert.'), ('Operation Barbarossa', '1941.', {'key': 'Barbarossa'}),
        ('Battle of Gazala', '1942.'), ('Case Blue', '1942: the German summer offensive in southern Russia.')]),
    dict(id='p2025', n='Project 2025', k='campaign', dlc='Project 2025', d='Donald Trump\'s second term.', items=[
        ('Project 2025', 'Starts March 2025: enact the Make America Great Again agenda.', {'side': 'United States'}),
        ('Modern World 2025 – all nations', 'Sandbox: any nation, from Inauguration Day, 20 January 2025.', {'key': 'Sandbox 2025'})]),
    dict(id='go', n='Global Outbreak', k='campaign', dlc='Global Outbreak', d='Pandemics and a zombie apocalypse: three campaigns, two sandboxes and a scenario.', items=[
        ('Pandemic', 'A renewed COVID outbreak in 2030.', {'side': 'New Zealand'}),
        ('Zombie Outbreak', 'The zombie invasion begins in 2020.', {'side': 'Japan'}),
        ('American Wasteland', 'Survive the zombie apocalypse.', {'side': 'Canada'}),
        ('Defense of Ireland', 'Scenario, played as France or Germany.'),
        ('Global Pandemic – all nations', 'Sandbox: any nation.', {'key': 'Global Pandemic sandbox'}),
        ('Zombie Outbreak – all nations', 'Sandbox: any nation.', {'key': 'Zombie Outbreak sandbox'})]),
]
WARPLAN = [
    dict(id='europe', n='Grand campaigns', k='campaign', d='The war in Europe from the chosen year to the end.', items=[
        ('Europe 1939', 'The full war.'), ('Europe 1939 Italian Option', ''), ('Europe 1939 Small Fleet', ''),
        ('Europe 1939 Small Fleet 41 Winter', 'With the historical Russian winter of 1941.'),
        ('Europe 1940', ''), ('Europe 1941', ''), ('Europe 1942', ''), ('Europe 1943', ''), ('Europe 1944', '')]),
    dict(id='ops', n='Operational scenarios', k='campaign', d='Shorter scenarios about one theatre or offensive.', items=[
        ('North Africa', 'The Axis push for Egypt, as the British or the Axis.'),
        ('Barbarossa', '1941.'), ('Citadel', 'Kursk, 1943.'), ('Husky', 'Sicily, 1943.'), ('Avalanche', 'Salerno, 1943.'),
        ('Shingle', 'Anzio, 1944.'), ('Operation Bagration 1944', 'The Russian front only, from Europe 1944.'), ('Breakout 1944', 'Normandy.'),
        ('Olive', 'The Gothic Line, 1944.'), ('Market Garden', '1944.'), ('Ardennes Offensive 1944', ''), ('Final Battles', '1945.')]),
]
WARPLANPAC = [
    dict(id='scen', n='Scenarios', k='campaign', d='From the invasion of China to Okinawa.', items=[
        ('China 1937', 'The invasion of China, up to the start of the war in Europe. A good introduction to the land war.'),
        ('Pacific 1941', 'Starts 7 December 1941 with Pearl Harbor and runs the full war.'),
        ('Pacific 1941 Small Fleet', ''),
        ('Pacific 1942', 'Starts May 1942, just before the Battle of the Coral Sea, and goes straight to the carrier war.'),
        ('Solomons 1942', 'Equal sides with different strengths, weaknesses and goals.'),
        ('Central Pacific 1943', ''),
        ('Okinawa 1945', 'A short introduction to the land and naval systems.')])]
SCKOREA = [
    dict(id='grand', n='Grand campaigns', k='campaign', d='Announced for early 2027.', items=[
        ('1950 Let Slip the Storm', '95 turns, from the North Korean offensive to the start of the peace talks in July 1951.'),
        ('1950 Extended Campaign', '282 turns, on to the summer of 1953.'),
        ('1951 April 1951', 'Starts as the war enters its stalemate phase.')]),
    dict(id='mini', n='Mini-campaigns', k='campaign', d='Four short campaigns about key offensives. Their names are not out yet.', items=[
        ('Mini-campaigns', 'Tick one off for each one you finish.', {'c': 4})]),
]
SHOGUN1 = [
    dict(id='sengoku', n='Sengoku campaigns', k='campaign', d='Unite Japan as one of the daimyo clans and become shogun.', items=[
        ('1530 Early period', ''), ('1550 Middle period', ''), ('1580 Late period', '')]),
    dict(id='mongol', n='The Mongol Invasion', k='campaign', dlc='The Mongol Invasion', d='Kublai Khan\'s horde lands on Kyushu in 1274.', items=[
        ('1274 Mongol Invasion', 'Conquer Japan from the Kyushu landings.', {'side': 'Mongols'}),
        ('1274 Mongol Invasion', 'Drive the invaders back into the sea.', {'side': 'Japanese clans'})]),
]
MED1 = [
    dict(id='grand', n='Grand campaigns', k='campaign', d='Europe, North Africa and the Middle East. Pick the era to start in.', items=[
        ('1087 Early period', ''), ('1205 High period', ''), ('1321 Late period', '')]),
    dict(id='vi', n='Viking Invasion', k='campaign', dlc='Viking Invasion', d='A separate map of the British Isles and western Scandinavia.', items=[
        ('793 Viking Invasion', 'Vikings, Anglo-Saxons and the Celtic kingdoms fight for Britain.')]),
]

MISSIONS = {
    'warno': WARNO, 'sd2': SD2, 'wgee': WGEE, 'wgalb': WGALB, 'wgrd': WGRD,
    'cmbn': CMBN, 'cmrt': CMRT, 'cmfi': CMFI, 'cmfb': CMFB, 'cmsf2': CMSF2, 'cmbs': CMBS, 'cmcw': CMCW,
    'cmbo': CMBO, 'cmbb': CMBB, 'cmak': CMAK,
    'goh': GOH, 'seapower': SEAPOWER,
    'scwie': SCWIE, 'scwaw': SCWAW, 'scww1': SCWW1, 'scacw': SCACW, 'scwitp': SCWITP,
    'sccwii': SCCWII, 'sccgc': SCCGC, 'sccww1': SCCWW1,
    'gtos': GTOS, 'gtmf': GTMF, 'brokenarrow': BROKENARROW, 'tgwwf': TGWWF, 'gtcw': GTCW, 'rtw3': RTW3,
    'rimworld': RIMWORLD, 'manorlords': MANORLORDS, 'civ4': CIV4, 'uoc2': UOC2, 'dh': DH, 'eu3': EU3,
    'ugg': UGG, 'ugcw': UGCW, 'ugar': UGAR, 'uaas': UAAS, 'uad': UAD, 'wots': WOTS, 'strategos': STRATEGOS, 'moc': MOC, 'towr': TOWR, 'gtt43': GTT43, 'sr2030': SR2030, 'warplan': WARPLAN, 'warplanpac': WARPLANPAC, 'sckorea': SCKOREA, 'shogun1': SHOGUN1, 'med1': MED1, 'bcw2': BCW2,
    'regiments': REGIMENTS, 'vasa': VASA,
}
