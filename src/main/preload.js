const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bloxforgeAPI', {
  getServerInfo: () => ipcRenderer.invoke('bloxforge:get-server-info'),
  openPlayerWindow: (opts) => ipcRenderer.invoke('bloxforge:open-player-window', opts),
  toggleFullscreen: () => ipcRenderer.invoke('bloxforge:toggle-fullscreen'),
  scanRoblox: () => ipcRenderer.invoke('bloxforge:scan-roblox'),
  launchRoblox: (target) => ipcRenderer.invoke('bloxforge:launch-roblox', target)
});
