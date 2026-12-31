# Campaign Companion

An offline achievement tracker, mission checklist and playthrough journal for Paradox grand strategy, historical Total War, wargames, Civilization, Mount & Blade and colony builders, with a frosted-glass (glassmorphism) interface.

Every achievement, mission list, icon, rarity figure and wiki note is baked into the app. It never connects to the internet and never reads your game installs or Steam account. You tick things off yourself.

![Dashboard](screenshots/dashboard.jpg)

## Install

Download the file for your computer, then follow the steps below. Everything the app needs is inside the download: you don't need Node.js, Python or any other tools, and nothing is downloaded during installation or while the app runs.

| Your computer | Download |
|---|---|
| **Windows 10 / 11** (64-bit) | [CampaignCompanion-Setup-Windows-x64.exe](https://github.com/resentfuldragon/campaign-companion/releases/latest/download/CampaignCompanion-Setup-Windows-x64.exe) |
| **Ubuntu, Debian, Linux Mint, Pop!_OS** (64-bit) | [campaign-companion-linux-amd64.deb](https://github.com/resentfuldragon/campaign-companion/releases/latest/download/campaign-companion-linux-amd64.deb) |
| **Any Linux** (64-bit), no admin password | [CampaignCompanion-Linux-x86_64.AppImage](https://github.com/resentfuldragon/campaign-companion/releases/latest/download/CampaignCompanion-Linux-x86_64.AppImage) or [CampaignCompanion-Linux-x86_64.tar.gz](https://github.com/resentfuldragon/campaign-companion/releases/latest/download/CampaignCompanion-Linux-x86_64.tar.gz) |

These links always point to the newest version. Checksums are in [SHA256SUMS.txt](https://github.com/resentfuldragon/campaign-companion/releases/latest/download/SHA256SUMS.txt); older versions are on the [Releases page](https://github.com/resentfuldragon/campaign-companion/releases).

### Windows

1. Download **CampaignCompanion-Setup-Windows-x64.exe** and open it.
2. The installer isn't code-signed yet, so Windows SmartScreen may say "Windows protected your PC". Click **More info**, then **Run anyway**.
3. Choose whether to install for just you (no admin password) or for everyone, pick a folder if you like, and tick or untick **Create a desktop shortcut**.
4. Click **Install**, then **Finish**. Campaign Companion is in the Start menu (and on your desktop if you ticked it).

To update, run the newest installer over the old one; your progress is kept. To uninstall, go to **Settings → Apps → Installed apps → Campaign Companion → Uninstall**. Your progress stays in `%APPDATA%\Campaign Companion\` until you delete it.

No install wanted? `CampaignCompanion-Portable-Windows-x64.exe` (a single file that keeps its data in a `CampaignCompanionData` folder beside it) and `CampaignCompanion-Windows-x64.zip` are on the [Releases page](https://github.com/resentfuldragon/campaign-companion/releases/latest).

### Ubuntu, Debian, Linux Mint, Pop!_OS

1. Download **campaign-companion-linux-amd64.deb**.
2. Double-click it and click **Install** (Software / Software Manager / GDebi), or in a terminal:
   ```bash
   sudo apt install ./Downloads/campaign-companion-linux-amd64.deb
   ```
3. Open **Campaign Companion** from your app menu, or run `campaign-companion`.

To update, install the newer `.deb` the same way. To uninstall: `sudo apt remove campaign-companion`.

### Any other Linux, or without sudo

**AppImage** (one file, runs anywhere):

1. Download **CampaignCompanion-Linux-x86_64.AppImage**.
2. Right-click it → **Properties** → **Permissions** → tick **Allow executing file as program** (or `chmod +x CampaignCompanion-Linux-x86_64.AppImage`).
3. Double-click it. AppImages need FUSE 2; if it doesn't open on Ubuntu 24.04, run `sudo apt install libfuse2t64`, or start it with `./CampaignCompanion-Linux-x86_64.AppImage --appimage-extract-and-run`.

An AppImage doesn't add itself to the app menu. For a menu entry without sudo, use the `.tar.gz` instead:

**Portable .tar.gz with a menu entry:**

```bash
tar xzf CampaignCompanion-Linux-x86_64.tar.gz
./CampaignCompanion-Linux-x86_64/install.sh
```

That copies the app to `~/.local/share/campaign-companion` and adds a menu entry and icon (no sudo, nothing downloaded). Remove it with `~/.local/share/campaign-companion/install.sh --uninstall`. You can also just run `./campaign-companion` from the unpacked folder.

On Linux your progress is saved in `~/.config/Campaign Companion/` and is kept when you uninstall.

### One-line Linux install (optional)

If you prefer a terminal command that picks the right package for you (the `.deb` on apt-based systems, a per-user install everywhere else), this downloads it from this repository's latest release:

```bash
curl -fsSL https://raw.githubusercontent.com/resentfuldragon/campaign-companion/main/install.sh | bash
```

Run it again to update; add `-s -- --uninstall` after `bash` to remove the app. It only works while this repository is public; the downloads above don't depend on it.

### No install at all (any OS)

Download the source (**Code → Download ZIP**) and open `app/index.html` in Edge, Chrome or Firefox. Everything works the same, but progress is kept in the browser's storage rather than in a file. Export a backup now and then (Settings, then Your data), because clearing browser data would erase it.

## What's inside

**93 games, 5,123 achievements and challenges, 793 missions**

### Paradox and Total War

| Game | Tracked |
|---|---|
| Hearts of Iron IV | 298 Steam achievements |
| Hearts of Iron III | 20 unofficial challenges (no Steam achievements exist) |
| Darkest Hour: A Hearts of Iron Game | 10 grand campaigns (1914 The Great War to 1945) and 2 battle scenarios as missions |
| Europa Universalis III Complete | the 1399 grand campaign and 7 bookmarks (Cambrai 1508 to the American War of Independence) as missions |
| Europa Universalis IV | 373 Steam achievements |
| Europa Universalis V | 87 Steam achievements, plus wiki requirements, notes and difficulty |
| Victoria 3 | 152 Steam achievements, grouped by DLC |
| Victoria II | 20 unofficial challenges (no Steam achievements exist) |
| Shogun: Total War (incl. The Mongol Invasion) | 8 unofficial challenges + the 1530, 1550 and 1580 campaigns and the 1274 Mongol Invasion (each side) as missions |
| Medieval: Total War (incl. Viking Invasion) | 9 unofficial challenges + the Early, High and Late campaigns and the 793 Viking Invasion as missions |
| Rome: Total War (2004) | 18 unofficial challenges (no Steam achievements exist) |
| Total War: Rome Remastered | 192 Steam achievements |
| Medieval II: Total War | 20 unofficial challenges (no Steam achievements exist) |
| Total War: Empire | 30 Steam achievements |
| Total War: Napoleon | 71 Steam achievements |
| Total War: Shogun 2 (incl. Rise/Fall of the Samurai) | 106 Steam achievements |
| Total War: Rome II | 188 Steam achievements |
| Total War: Attila | 118 Steam achievements |
| Thrones of Britannia | 137 Steam achievements |
| Total War: Three Kingdoms | 99 Steam achievements |
| A Total War Saga: Troy | 69 Steam achievements |
| Total War: Pharaoh (incl. Dynasties) | 76 Steam achievements |
| Imperator: Rome | 72 Steam achievements |
| Stellaris | 226 Steam achievements |
| March of the Eagles | 10 unofficial challenges (no Steam achievements exist) |

### Wargames

Wargames (and RimWorld, Manor Lords and Civ IV) get a **Missions** tab: campaigns, operations, historical battles and scenarios to tick off. Games that also have Steam achievements keep them in their own **Achievements** tab, so the two are never mixed. Each game page shows two progress rings, one for each.

| Game | Missions | Steam achievements |
|---|---|---|
| WARNO (incl. NORTHAG, SOUTHAG, Tropic Storm) | 36: Army General campaigns (NATO and PACT sides) and Operations | 51 |
| Steel Division 2 | 34: Army General campaigns (Allied and Axis sides) and historical battles | 58 |
| Wargame: European Escalation | 27 battles across its 5 campaigns | 29 |
| Wargame: AirLand Battle | 4 dynamic campaigns plus a tutorial counter | — |
| Wargame: Red Dragon | 5 dynamic campaigns | — |
| Call to Arms – Gates of Hell: Ostfront (incl. DLC) | 95: story missions with date, place and side; skirmish missions; Dynamic Conquest per faction | 414 |
| Combat Mission (10 titles, from Beyond Overlord to Cold War) | named campaigns plus scenario counters you tick up (e.g. "Scenarios 12 / 40") | — |
| Sea Power (early access) | 5 campaigns and 27 single missions | — |
| Strategic Command (9 titles, incl. Classic editions and the upcoming Korea) | campaigns, free campaigns and DLC campaigns (e.g. Empires in Turmoil, Battles for Ypres, Imperial Twilight) | — |
| Graviteam Tactics: Operation Star | 8 base operations (counter) + 7 add-on operations, each tagged with its DLC | 31 |
| Graviteam Tactics: Mius-Front | 4 base operations and the free Stepanovka operations (counters) + 30 add-on operations, each tagged with its DLC | 39 |
| Graviteam Tactics: Tunisia 1943 | the Sidi Bou Zid operations + Chewy Gooey Pass, Operation Pugilist, El Guettar and Longstop Hill, one tick per side | 43 |
| Broken Arrow | 19 campaign missions (11 US, 8 Russian) + the War on Air DLC campaign (6 missions, counter) | 84 |
| Regiments | the 9 campaign operations, plus War Paths from Winds of Change | 22 |
| Victory at Sea: Atlantic | the Atlantic and single fleet campaigns for each side, the base historical scenarios, and the 13 scenarios of Arctic Steel, Mare Nostrum and Fire in the Fjords | — |
| The Great War: Western Front | Campaign for each side, Siege of Paris, 7 Historic Battles | 12 |
| Grand Tactician: The Civil War | 5 campaign starts and 16 historical battles, each for Union and Confederacy, plus Whiskey & Lemons | — |
| Ultimate General: Gettysburg / Civil War / American Revolution | 3 / 39 / – Steam achievements; the battle for each side, the Civil War campaign for each side plus 16 historical battles, the American campaign |
| Ultimate Admiral: Age of Sail / Dreadnoughts | 21 / – Steam achievements; the British (Nelson), American (John Paul Jones) and Barbary War campaigns; a campaign for each of 10 nations plus 63 Naval Academy scenarios |
| War on the Sea | the Solomon Islands campaign for each side |
| Strategos | 37 Steam achievements; 6 map campaigns (incl. the new Gallic Wars), 6 text campaigns, 10 historical battles |
| Master of Command | 120 Steam achievements; a campaign for each of its 8 nations |
| Theatre of War: Rearmed | 146 Steam achievements; all 19 campaigns, grouped by front, with sides and their missions |
| Battlefield Commander WWII | Eastern and Western Front campaigns for each side, plus the European campaign |
| Unity of Command II (incl. DLC) | 13 campaigns, one tick each, with side and DLC tags | 10 |
| Supreme Ruler 2030 (incl. all DLC) | 4 campaigns, sandboxes from 1914 to 2030, the Great War, 1936, Project 2025 and Global Outbreak campaigns and the 1936 historical scenarios | 81 |
| WarPlan / WarPlan Pacific | the Europe 1939 – 1944 grand campaigns and 12 operational scenarios; the 7 Pacific scenarios from China 1937 to Okinawa | — |
| Rule the Waves 3 | a campaign for each of the 10 navies and each of the 4 start years | — |

### Strategy and sandbox

| Game | Tracked |
|---|---|
| Civilization III Complete | 10 unofficial challenges |
| Civilization IV | 10 unofficial challenges + 11 Beyond the Sword scenarios |
| Civilization IV: Colonization | 8 unofficial challenges |
| Civilization V / VI / VII / Beyond Earth | 286 / 320 / 47 / 90 Steam achievements |
| Imperiums: Greek Wars | 138 Steam achievements |
| Aggressors: Ancient Rome | 103 Steam achievements |
| Mount & Blade | 12 unofficial challenges |
| Mount & Blade: Warband / With Fire & Sword / II: Bannerlord | 80 / 21 / 50 Steam achievements |
| RimWorld | 8 scenarios and 5 endings as missions (DLC tagged) |
| Manor Lords | 11 Steam achievements + 5 scenarios and 6 maps as missions |
| Norland | 25 Steam achievements |
| Going Medieval | 94 Steam achievements |
| X4: Foundations | 172 Steam achievements |
| Rule of Iron: Dark Age | 7 Steam achievements |

**Features**

- **Dashboard:** your profile, headline stats, charts of unlocks and episodes over time, running playthroughs, library progress, recent unlocks and your planned list.
- **Achievement tracker:** search, filter by locked/unlocked/planned, rarity (from Steam global unlock rates), DLC group or wiki difficulty, and sort by rarity. Star the ones you're planning. Each achievement opens a detail panel with an unlock date, the playthrough it was earned in, and your notes.
- **Bulk setup:** filter a list and mark everything shown as unlocked in one go, which is handy for entering achievements you already have.
- **Custom goals:** add your own challenges to any game ("One Tag", "No allies", viewer dares).
- **Missions (wargames):** tick off campaigns and battles, filter by side (NATO/PACT, Allies/Axis, Germany/USSR…), content pack or status, and star the ones you're planning. Games whose DLC add campaigns get one collapsible section per DLC (all DLC are assumed owned). Each mission opens a panel with the date, result (decisive victory to decisive defeat), difficulty, the playthrough it was part of and notes. Scenario packs without fixed names use counters. Add your own missions, or paste a whole list in one go (one per line).
- **Your rotation:** tick the games you have installed right now (the + on each cover, the button on a game page, or Settings). They get their own **Installed** tab in the library, and the dashboard and new-playthrough list show them first.
- **Campaigns become playthroughs:** tick a campaign as done (a Unity of Command II campaign, a WARNO Army General campaign, an EU3 bookmark…) and it appears under **Finished** on the Playthroughs board with its completion date. Use **I've started this campaign** in a campaign's panel to add it to your current playthroughs; moving that playthrough to Finished ticks the campaign. Single battles and missions don't create playthroughs. Open any playthrough and click **Edit** to set your side or nation, the achievements you're hunting and the ending you're going for (with suggestions per game, such as Unity of Command II's alternative-history branches).
- **Playthrough ideas:** three random ideas from your whole library on the dashboard, with a **Shuffle** button (or shuffle a single card). The right-hand card is always a Paradox game. The bank holds over 700 ideas: hand-written nations, factions and campaigns for every game, each with goals and house rules, plus one for every campaign and historical battle the app tracks. **Start this playthrough** creates it on your board with the goals in its notes.
- **Playthroughs (content tracking):** a drag-and-drop board (Idea, Planned, In progress, On hold, Finished, Abandoned) with:
  - target achievements and missions, plus suggestions: type a nation such as "Byzantium" and it finds every achievement that mentions it
  - an episode log (planned, recorded, edited, scheduled, published, with dates, length and link)
  - a session journal with real and in-game dates (war, milestone, setback, content idea)
- **Codex per game:** about, timeframe and start dates, how to keep achievements enabled, planning tips, rarity breakdown, quick wins, hardest remaining, and the game's DLC list with release dates.
- **Search everything** (achievements, missions, games) with <kbd>Ctrl</kbd>+<kbd>K</kbd>.
- **Themes:** Nebula, Aurora, Ember, Ocean, Dusk, Imperial and Graphite, with adjustable blur, a reduce-transparency mode and game-art backgrounds.
- **Backups:** export or import a JSON file. The desktop app also keeps one automatic backup per day for the last 14 days.

| | |
|---|---|
| ![Game page](screenshots/game.jpg) | ![Playthrough](screenshots/playthrough.jpg) |
| ![Wargame missions](screenshots/missions.jpg) | ![Playthrough ideas](screenshots/weekly.jpg) |
| ![Wargames library](screenshots/wargames.jpg) | ![Library](screenshots/library.jpg) |

## Your data

- Desktop app: `campaign-companion-data.json` in the folder shown under **Settings → Your data** (there's an "Open data folder" button). Daily backups are in `backups/` beside it.
- Backups are plain JSON. **Import backup** restores one, on either OS and in either the desktop or browser version.

## Building from source

Most people should use the installers above. To build them yourself you need Node.js 20 or newer:

```bash
npm install
npm test                      # quick checks of the app, data and package settings
npm start                     # run the desktop app in development
npm run dist:linux            # .deb, AppImage and portable .tar.gz → dist/
npm run dist:win              # Windows installer, portable .exe and .zip → dist/ (on Windows; on Linux it needs Wine)
```

### Publishing a new version

GitHub Actions (`.github/workflows/build.yml`) runs the tests, builds every package on GitHub's Windows and Linux runners, installs each one and starts the app to check it works, then uninstalls it, and attaches the packages and `SHA256SUMS.txt` to a GitHub release. The file names never include the version, so the `releases/latest/download/...` links above always get the newest build.

1. Bump `"version"` in `package.json` (and `npm install --package-lock-only`), update `.github/release-notes.md`, commit and push.
2. Push a matching tag: `git tag v1.3.4 && git push origin v1.3.4`. Or open **Actions → build → Run workflow** with **publish** ticked, which releases the version in `package.json`.
3. About 15 minutes later the release is live. Pull requests run the same build and checks without publishing.

The installers aren't code-signed yet. The workflow has a marked spot (in the Windows job) where a signing step goes once there's a certificate.

### Updating the baked-in data (developer only)

The app never goes online, but you can refresh its data snapshot from a machine that can:

```bash
npm run data:refresh   # re-downloads Steam lists, icons, store info and EU5 wiki notes, then rebuilds app/data/data.js
npm run data:build     # rebuilds app/data/data.js from tools/raw without going online
```

Game metadata, achievement rules, tips and the unofficial challenge lists are in `tools/meta.py`. Wargame mission lists are in `tools/missions.py`. Playthrough ideas are in `app/data/weekly.js` (Paradox) and `app/data/picks.js` (everything else), plain JS with no build step. Edit them and run `npm run data:build`.

## Project layout

```
app/            the whole UI: plain HTML, CSS and JS with no framework, runs from file://
  data/data.js  generated catalogue (achievements, missions, rarity, DLC, wiki notes)
  data/weekly.js, data/picks.js  hand-written playthrough ideas
  assets/       achievement icons, cover art, fonts (OFL), app icon
electron/       desktop shell: file storage, backups, network blocked
build/          app icons, the Windows icon-embedding hook, NSIS installer additions (installer.nsh),
                Linux portable install script (linux/) and the CI smoke test (ci/)
tests/          npm test
tools/          data-refresh scripts and the raw snapshot they build from
```

## Credits

- Achievement names, descriptions, icons and global unlock rates: Steam (snapshot 10 Dec 2026).
- Europa Universalis V starting conditions, requirements, notes and difficulty ratings: [Europa Universalis 5 Wiki](https://eu5.paradoxwikis.com/Achievements), CC BY-SA 3.0.
- Mission lists: the games' Steam store pages and news posts, Steam community guides, and the WARNO, Steel Division, Wargame, Gates of Hell, Grand Tactician, RimWorld and Manor Lords community wikis.
- Fonts: Plus Jakarta Sans and Outfit (SIL Open Font License).
- Everything bundled into the installers, with its licence: [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).
- Not affiliated with Paradox Interactive, Creative Assembly, SEGA, Firaxis, 2K, TaleWorlds, Ludeon Studios, Slavic Magic, Hooded Horse, Graviteam, Steel Balalaika, Petroglyph, Frontier Foundry, Grand Engineer Corps, Naval Warfare Simulations, Kube Games, Foxy Voxel, Long Jaunt, Eugen Systems, Battlefront, Slitherine/Matrix Games, Fury Software, Barbedwire Studios, Digitalmindsoft, Triassic Games, MicroProse or Valve. Game names and art belong to their owners. This is a personal companion tool.
