// Campaign Companion: desktop shell.
// Loads the offline UI from ./app and stores progress in a JSON file. It never
// touches the network, and only reads or writes files the user picks.
'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, nativeTheme, Menu, session } = require('electron');
const path = require('path');
const fs = require('fs');

// AppImages on recent Ubuntu releases can't start Chromium's sandbox helper,
// so turn it off there. The app only ever loads its own local files.
if (process.platform === 'linux' && process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

// Portable Windows builds keep their data next to the .exe; everything else uses the OS app-data folder.
const DATA_DIR = process.env.PORTABLE_EXECUTABLE_DIR
  ? path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'CampaignCompanionData')
  : app.getPath('userData');
const DATA_FILE = path.join(DATA_DIR, 'campaign-companion-data.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const KEEP_BACKUPS = 14;

function ensureDirs() { fs.mkdirSync(BACKUP_DIR, { recursive: true }); }
function dayStamp() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function listBackups() { try { return fs.readdirSync(BACKUP_DIR).filter((f) => /^backup-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort(); } catch { return []; } }

function atomicWrite(file, text) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, file);
}
function dailyBackup(text) {
  const f = path.join(BACKUP_DIR, `backup-${dayStamp()}.json`);
  if (!fs.existsSync(f)) {
    atomicWrite(f, text);
    const all = listBackups();
    for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) { try { fs.unlinkSync(path.join(BACKUP_DIR, old)); } catch {} }
  }
}

let win = null;
let flushed = false;

function createWindow() {
  nativeTheme.themeSource = 'dark';
  win = new BrowserWindow({
    width: 1440, height: 920, minWidth: 940, minHeight: 640,
    backgroundColor: '#0b0c22', show: false, autoHideMenuBar: true,
    title: 'Campaign Companion',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
  win.once('ready-to-show', () => win.show());

  // Never navigate away from the bundled UI; open web links in the user's browser instead.
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });

  // Give the renderer a moment to write pending changes before the window closes.
  win.on('close', (e) => {
    if (flushed) return;
    e.preventDefault();
    win.webContents.send('app:flush');
    setTimeout(() => { flushed = true; if (win && !win.isDestroyed()) win.close(); }, 1500);
  });
  win.on('closed', () => { win = null; });
}

const menuTemplate = [
  { label: 'File', submenu: [{ role: 'quit' }] },
  { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
  { label: 'View', submenu: [{ role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { type: 'separator' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'toggleDevTools' }] },
];

app.whenReady().then(() => {
  if (!gotLock) return;
  ensureDirs();
  Menu.setApplicationMenu(Menu.buildFromTemplate(menuTemplate));
  // Offline by design: no spell-check dictionary downloads, and refuse every network request the window might make.
  session.defaultSession.setSpellCheckerEnabled(false);
  session.defaultSession.setSpellCheckerDictionaryDownloadURL('https://127.0.0.1/');

  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_d, cb) => cb({ cancel: true }));
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));

  ipcMain.handle('data:load', () => {
    if (!fs.existsSync(DATA_FILE)) return null;
    const text = fs.readFileSync(DATA_FILE, 'utf8');
    try { JSON.parse(text); return text; }
    catch {
      // Keep the unreadable file for recovery and start fresh.
      fs.copyFileSync(DATA_FILE, path.join(DATA_DIR, `campaign-companion-data.unreadable-${Date.now()}.json`));
      throw new Error('Save file was unreadable; a copy was kept next to it.');
    }
  });
  ipcMain.handle('data:save', (_e, text) => {
    if (typeof text !== 'string' || text.length > 50 * 1024 * 1024) throw new Error('Invalid data');
    JSON.parse(text); // refuse to write something that isn't JSON
    ensureDirs();
    atomicWrite(DATA_FILE, text);
    dailyBackup(text);
    return true;
  });
  ipcMain.handle('data:info', () => ({ dataFile: DATA_FILE, dataDir: DATA_DIR, version: app.getVersion(), backups: listBackups().length }));
  ipcMain.handle('data:export', async (_e, text, name) => {
    const r = await dialog.showSaveDialog(win, { title: 'Export backup', defaultPath: path.join(app.getPath('documents'), String(name || 'campaign-companion-backup.json')), filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, String(text), 'utf8');
    return r.filePath;
  });
  ipcMain.handle('data:import', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Import backup', properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const st = fs.statSync(r.filePaths[0]);
    if (st.size > 50 * 1024 * 1024) throw new Error('File too large');
    return fs.readFileSync(r.filePaths[0], 'utf8');
  });
  ipcMain.handle('shell:openFolder', () => shell.openPath(DATA_DIR));
  ipcMain.handle('shell:openExternal', (_e, url) => { if (typeof url === 'string' && /^https?:\/\//i.test(url)) return shell.openExternal(url); return false; });
  ipcMain.on('app:flushed', () => { flushed = true; if (win && !win.isDestroyed()) win.close(); });

  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) { flushed = false; createWindow(); } });
});

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
