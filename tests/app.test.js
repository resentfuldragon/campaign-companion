// Quick checks run before packaging (npm test). No network, no Electron needed.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('every app and electron script parses', () => {
  const files = [
    ...fs.readdirSync(path.join(root, 'app/js')).map((f) => `app/js/${f}`),
    ...fs.readdirSync(path.join(root, 'app/data')).map((f) => `app/data/${f}`),
    'electron/main.js', 'electron/preload.js', 'build/afterPack.js',
  ].filter((f) => f.endsWith('.js'));
  assert.ok(files.length > 10);
  for (const f of files) assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f);
});

test('index.html only references files that exist', () => {
  const html = read('app/index.html');
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 5);
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, 'app', r)), `missing app/${r}`);
});

test('the data catalogue loads and is consistent', () => {
  const window = {};
  const ctx = vm.createContext({ window, console });
  for (const f of ['app/data/data.js', 'app/data/weekly.js', 'app/data/picks.js']) vm.runInContext(read(f), ctx, { filename: f });
  const data = window.PC_DATA;
  assert.ok(data && Array.isArray(data.games), 'PC_DATA.games');
  assert.ok(data.games.length >= 90, `only ${data.games.length} games`);
  const ids = new Set();
  for (const g of data.games) {
    assert.ok(g.id && g.title, 'game needs id and title');
    assert.ok(!ids.has(g.id), `duplicate game id ${g.id}`);
    ids.add(g.id);
  }
});

test('bundled fonts ship with their licences', () => {
  const fonts = fs.readdirSync(path.join(root, 'app/assets/fonts'));
  assert.ok(fonts.includes('OFL-Outfit.txt') && fonts.includes('OFL-PlusJakartaSans.txt'));
});

test('release asset names are stable (no version number)', () => {
  const b = pkg.build;
  assert.strictEqual(b.nsis.artifactName, 'CampaignCompanion-Setup-Windows-x64.${ext}');
  assert.strictEqual(b.deb.artifactName, 'campaign-companion-linux-amd64.${ext}');
  assert.strictEqual(b.appImage.artifactName, 'CampaignCompanion-Linux-x86_64.${ext}');
  for (const n of [b.nsis.artifactName, b.deb.artifactName, b.appImage.artifactName, b.portable.artifactName, b.win.artifactName]) {
    assert.ok(!/\$\{version\}/.test(n), n);
  }
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
  assert.ok(fs.existsSync(path.join(root, 'THIRD-PARTY-LICENSES.txt')));
});

test('the app never goes online (network requests are blocked)', () => {
  const main = read('electron/main.js');
  assert.match(main, /onBeforeRequest\([^)]*https:\/\/\*\/\*/);
  assert.doesNotMatch(main, /autoUpdater|electron-updater/);
});

test('installer shell scripts are valid bash', () => {
  for (const f of ['install.sh', 'build/linux/install.sh', 'build/linux/make-tarball.sh']) {
    execFileSync('bash', ['-n', path.join(root, f)]);
  }
});
