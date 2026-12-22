// Gives the player the same `Android` bridge it has on the phone, so one player runs everywhere.
const { contextBridge, ipcRenderer } = require('electron');

const send = (name, ...args) => ipcRenderer.send(name, ...args);

contextBridge.exposeInMainWorld('Android', {
  importFiles: () => send('importFiles'),
  deleteFile: name => send('deleteFile', String(name)),
  setAdblock: on => send('setAdblock', !!on),
  nowPlaying: (title, artist, playing) => send('nowPlaying', String(title), String(artist), !!playing),
  copy: text => send('copy', String(text)),
  openUrl: url => send('openUrl', String(url)),
  takeShare: () => '',
  httpGet: (id, url) => send('httpGet', Number(id), String(url)),
  httpPost: (id, url, form) => send('httpPost', Number(id), String(url), String(form)),
  appVersion: () => ipcRenderer.sendSync('appVersion'),
  checkUpdate: () => send('checkUpdate'),
  installUpdate: () => send('installUpdate'),
  exportStorage: data => send('exportStorage', String(data)),
  takeMigration: () => ipcRenderer.sendSync('takeMigration'),
  platform: 'desktop'
});
