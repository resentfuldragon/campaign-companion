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
]
SCACW = [
    dict(id='base', n='Campaigns', k='campaign', d='', items=[
        '1861 Blue and Gray', '1861 Manassas to Appomattox', '1862 Scott\'s Great Snake', '1862 Trent War', '1863 Lee Rides North', '1864 Make Georgia Howl']),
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

MISSIONS = {
    'warno': WARNO, 'sd2': SD2, 'wgee': WGEE, 'wgalb': WGALB, 'wgrd': WGRD,
    'cmbn': CMBN, 'cmrt': CMRT, 'cmfi': CMFI, 'cmfb': CMFB, 'cmsf2': CMSF2, 'cmbs': CMBS, 'cmcw': CMCW,
    'cmbo': CMBO, 'cmbb': CMBB, 'cmak': CMAK,
    'goh': GOH, 'seapower': SEAPOWER,
    'scwie': SCWIE, 'scwaw': SCWAW, 'scww1': SCWW1, 'scacw': SCACW, 'scwitp': SCWITP,
    'sccwii': SCCWII, 'sccgc': SCCGC, 'sccww1': SCCWW1,
}
