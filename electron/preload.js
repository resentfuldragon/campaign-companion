// Exposes a tiny, fixed API to the UI. No Node access leaks into the page.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('companion', {
  load: () => ipcRenderer.invoke('data:load'),
  save: (text) => ipcRenderer.invoke('data:save', text),
  info: () => ipcRenderer.invoke('data:info'),
  exportBackup: (text, name) => ipcRenderer.invoke('data:export', text, name),
  importBackup: () => ipcRenderer.invoke('data:import'),
  openFolder: () => ipcRenderer.invoke('shell:openFolder'),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  onBeforeQuit: (fn) => ipcRenderer.on('app:flush', async () => {
    try { await fn(); } finally { ipcRenderer.send('app:flushed'); }
  }),
});
