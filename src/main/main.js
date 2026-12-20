const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { BloxForgeServer, getLocalIPs } = require('../server/server');

function scanLocalRoblox() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const robloxDir = path.join(localAppData, 'Roblox');
  const versionsDir = path.join(robloxDir, 'Versions');
  const result = {
    installed: fs.existsSync(robloxDir),
    playerExe: null,
    studioExe: null,
    versionCount: 0,
    localProjects: []
  };

  try {
    if (fs.existsSync(versionsDir)) {
      const dirs = fs.readdirSync(versionsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
      result.versionCount = dirs.length;
      for (const d of dirs) {
        const pExe = path.join(versionsDir, d.name, 'RobloxPlayerBeta.exe');
        const sExe = path.join(versionsDir, d.name, 'RobloxStudioBeta.exe');
        if (!result.playerExe && fs.existsSync(pExe)) result.playerExe = pExe;
        if (!result.studioExe && fs.existsSync(sExe)) result.studioExe = sExe;
      }
    }

    const docsRoblox = path.join(app.getPath('documents'), 'ROBLOX');
    if (fs.existsSync(docsRoblox)) {
      const files = fs.readdirSync(docsRoblox).filter((f) => /\.(rbxl|rbxlx)$/i.test(f));
      result.localProjects = files.slice(0, 10).map((f) => ({
        name: f,
        path: path.join(docsRoblox, f)
      }));
    }
  } catch {
    // Ignore permission or missing path errors during local scan
  }

  return result;
}

let server = null;
let boundPort = 3000;
const windows = new Set();

async function isLocalServerAlive(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data && data.ok);
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (server) return boundPort;
  if (await isLocalServerAlive(3000)) {
    boundPort = 3000;
    return boundPort;
  }
  const worldsDir = path.join(__dirname, '..', '..', 'worlds');
  server = new BloxForgeServer({ port: 3000, worldsDir });
  try {
    boundPort = await server.start();
  } catch (err) {
    await server.stop().catch(() => {});
    if (err && err.code === 'EADDRINUSE') {
      if (await isLocalServerAlive(3000)) {
        server = null;
        boundPort = 3000;
        return boundPort;
      }
      server = new BloxForgeServer({ port: 0, worldsDir });
      boundPort = await server.start();
    } else {
      throw err;
    }
  }
  return boundPort;
}

function createWindow(query = {}) {
  const isStudioApp = query.mode === 'studio';
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 960,
    minHeight: 620,
    title: isStudioApp ? 'NexaBlox Studio — 3D World Editor' : 'NexaBlox — 3D Multiplayer Platform',
    icon: path.join(__dirname, '..', 'renderer', 'icon.png'),
    backgroundColor: '#050d21',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) e.preventDefault();
  });

  windows.add(win);
  win.on('closed', () => windows.delete(win));

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), {
    query
  });

  return win;
}

app.whenReady().then(async () => {
  await ensureServer();

  ipcMain.handle('bloxforge:get-server-info', () => ({
    port: boundPort,
    ips: getLocalIPs(),
    httpUrl: `http://127.0.0.1:${boundPort}`,
    wsUrl: `ws://127.0.0.1:${boundPort}`
  }));

  ipcMain.handle('bloxforge:open-player-window', (_event, opts = {}) => {
    const query = {};
    if (opts.worldId) query.worldId = String(opts.worldId);
    if (opts.serverUrl) query.serverUrl = String(opts.serverUrl);
    if (opts.mode) query.mode = String(opts.mode);
    if (opts.name) query.name = String(opts.name);
    createWindow(query);
    return { ok: true };
  });

  ipcMain.handle('bloxforge:toggle-fullscreen', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
      win.setFullScreen(!win.isFullScreen());
      return win.isFullScreen();
    }
    return false;
  });

  ipcMain.handle('bloxforge:scan-roblox', () => scanLocalRoblox());

  ipcMain.handle('bloxforge:launch-roblox', async (_event, target) => {
    const scan = scanLocalRoblox();
    const exe = target === 'studio' ? scan.studioExe : scan.playerExe;
    if (!exe || !fs.existsSync(exe)) {
      return { ok: false, error: 'Executabilul Roblox nu a fost gasit.' };
    }
    const err = await shell.openPath(exe);
    return err ? { ok: false, error: err } : { ok: true, exe };
  });

  const isStudioFlag = process.argv.includes('--studio');
  createWindow(isStudioFlag ? { worldId: 'sandbox', mode: 'studio', name: 'Creator' } : {});

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(isStudioFlag ? { worldId: 'sandbox', mode: 'studio', name: 'Creator' } : {});
    }
  });
});

app.on('window-all-closed', async () => {
  if (server) {
    await server.stop();
    server = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
