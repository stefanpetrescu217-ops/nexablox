const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};
const { WebSocketServer, WebSocket } = require('ws');
const { WorldStore } = require('./worlds');
const { AccountStore } = require('./accounts');
const { FriendStore } = require('./friends');

const VALID_BLOCK_TYPES = new Set(['normal', 'spawn', 'bounce', 'hazard', 'goal']);
const VALID_HATS = new Set(['none', 'hair', 'cap', 'tophat', 'crown', 'halo', 'horns']);
const VALID_FACES = new Set(['visor', 'smile', 'cool', 'robot']);
const VALID_ACCESSORIES = new Set(['none', 'backpack', 'wings', 'cape']);

function sanitizeHex(val, fallback) {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

function sanitizeAvatar(raw, fallbackTorso = '#3b82f6') {
  const src = raw && typeof raw === 'object' ? raw : {};
  const scaleNum = Number(src.scale);
  return {
    skinColor: sanitizeHex(src.skinColor, '#f1c27d'),
    torsoColor: sanitizeHex(src.torsoColor, fallbackTorso),
    armColor: sanitizeHex(src.armColor, fallbackTorso),
    legColor: sanitizeHex(src.legColor, '#0f172a'),
    hat: VALID_HATS.has(src.hat) ? src.hat : 'hair',
    hatColor: sanitizeHex(src.hatColor, '#1e293b'),
    face: VALID_FACES.has(src.face) ? src.face : 'smile',
    accessory: VALID_ACCESSORIES.has(src.accessory) ? src.accessory : 'none',
    accessoryColor: sanitizeHex(src.accessoryColor, '#f59e0b'),
    scale: Number.isFinite(scaleNum) ? Math.max(0.75, Math.min(1.35, Math.round(scaleNum * 100) / 100)) : 1
  };
}

function getLocalIPs() {
  const ips = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

function sanitizeVec3(arr, fallback) {
  if (!Array.isArray(arr) || arr.length !== 3) return fallback;
  return arr.map((v, i) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(-500, Math.min(500, n)) : fallback[i];
  });
}

function sanitizeBlock(raw, fallbackId) {
  const pos = sanitizeVec3(raw.pos, [0, 1, 0]);
  const size = sanitizeVec3(raw.size, [2, 2, 2]).map((s) => Math.max(0.2, Math.min(200, s)));
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#3b82f6';
  const type = VALID_BLOCK_TYPES.has(raw.type) ? raw.type : 'normal';
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 32) : 'Part';
  const spin = Number.isFinite(Number(raw.spin)) ? Math.max(-10, Math.min(10, Number(raw.spin))) : 0;
  const bouncePower = Number.isFinite(Number(raw.bouncePower))
    ? Math.max(5, Math.min(80, Number(raw.bouncePower)))
    : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : fallbackId,
    name,
    pos,
    size,
    color,
    type,
    spin,
    ...(bouncePower !== undefined ? { bouncePower } : {})
  };
}

class BloxForgeServer {
  constructor({ port = 3000, host = '0.0.0.0', worldsDir, publicDir } = {}) {
    this.port = port;
    this.host = host;
    this.worldsDir = worldsDir || path.join(process.cwd(), 'worlds');
    this.publicDir = path.resolve(publicDir || path.join(__dirname, '..', '..', 'www'));
    this.store = new WorldStore(this.worldsDir);
    this.accounts = new AccountStore(path.join(this.worldsDir, '_auth'));
    this.friends = new FriendStore(path.join(this.worldsDir, '_auth'));
    this.rooms = new Map(); // worldId -> Map<playerId, { ws, player }>
    this.httpServer = null;
    this.wss = null;
    this.tickTimer = null;
  }

  getRoom(worldId) {
    if (!this.rooms.has(worldId)) {
      this.rooms.set(worldId, new Map());
    }
    return this.rooms.get(worldId);
  }

  getPlayerCounts() {
    const counts = new Map();
    for (const [worldId, room] of this.rooms.entries()) {
      counts.set(worldId, room.size);
    }
    return counts;
  }

  getOnlinePlayersMap() {
    const map = new Map();
    for (const [worldId, room] of this.rooms.entries()) {
      const w = this.store.get(worldId);
      const worldName = w ? w.name : worldId;
      for (const client of room.values()) {
        const key = String(client.player.name || '').toLowerCase();
        if (key) {
          map.set(key, {
            name: client.player.name,
            worldId,
            worldName
          });
        }
      }
    }
    return map;
  }

  broadcastRoom(worldId, payload, excludePlayerId = null) {
    const room = this.rooms.get(worldId);
    if (!room) return;
    const msg = JSON.stringify(payload);
    for (const [pid, client] of room.entries()) {
      if (pid === excludePlayerId) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(msg);
      }
    }
  }

  sendTo(ws, payload) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  readJsonBody(req) {
    return new Promise((resolve, reject) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 1024 * 1024) {
          reject(new Error('Body too large'));
          req.destroy();
        }
      });
      req.on('end', () => {
        try {
          resolve(body ? JSON.parse(body) : {});
        } catch (err) {
          reject(err);
        }
      });
      req.on('error', reject);
    });
  }

  isLocalAdmin(req) {
    if (!req) return false;
    if (req.headers && req.headers['x-forwarded-for']) return false;
    const addr = String((req.socket && req.socket.remoteAddress) || '').trim();
    return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
  }

  handleHttp(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'GET' && url.pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, port: this.port, ips: getLocalIPs(), isAdmin: this.isLocalAdmin(req) }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/register') {
      this.readJsonBody(req)
        .then((body) => {
          const result = this.accounts.register(body.username, body.password);
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      this.readJsonBody(req)
        .then((body) => {
          const result = this.accounts.login(body.username, body.password);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
        })
        .catch((err) => {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/auth/me') {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
      const acc = this.accounts.verifyToken(token);
      if (!acc) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Token invalid sau expirat.' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user: this.accounts.publicProfile(acc) }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/friends') {
      const name = url.searchParams.get('name') || 'Player';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(this.friends.getSummary(name, this.getOnlinePlayersMap())));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/friends/request') {
      this.readJsonBody(req)
        .then((body) => {
          const result = this.friends.sendRequest(body.from, body.to);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/friends/respond') {
      this.readJsonBody(req)
        .then((body) => {
          const result = this.friends.respond(body.name, body.from, body.accept);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(result));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/friends/remove') {
      this.readJsonBody(req)
        .then((body) => {
          const ok = this.friends.removeFriend(body.name, body.friend);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok }));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/worlds') {
      const includeAll = url.searchParams.get('all') === '1' && this.isLocalAdmin(req);
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate'
      });
      res.end(JSON.stringify({ worlds: this.store.listSummaries(this.getPlayerCounts(), includeAll) }));
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/worlds/')) {
      const targetId = decodeURIComponent(url.pathname.slice('/api/worlds/'.length));
      const world = this.store.get(targetId);
      if (!world) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Lume negasita.' }));
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate'
      });
      res.end(JSON.stringify({ world }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/worlds/delete') {
      if (!this.isLocalAdmin(req)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Doar adminul de pe acest laptop poate sterge jocuri.' }));
        return;
      }
      this.readJsonBody(req)
        .then((body) => {
          const ok = this.store.delete(body.id);
          if (!ok) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Nu se poate sterge lumea.' }));
            return;
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, id: body.id }));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/worlds/status') {
      if (!this.isLocalAdmin(req)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Doar adminul de pe acest laptop poate aproba jocuri.' }));
        return;
      }
      this.readJsonBody(req)
        .then((body) => {
          const updated = this.store.setStatus(body.id, body.status);
          if (!updated) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Lume sau status invalid.' }));
            return;
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ world: updated }));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/worlds') {
      this.readJsonBody(req)
        .then((body) => {
          const world = this.store.create(body || {});
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ world }));
        })
        .catch((err) => {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (req.method === 'GET' && !url.pathname.startsWith('/api/')) {
      let reqPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
      if (reqPath === 'install') reqPath = 'install.html';
      const filePath = path.resolve(this.publicDir, reqPath);
      if (filePath.startsWith(this.publicDir) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store, no-cache, must-revalidate'
        });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  }

  handleConnection(ws, req) {
    const isAdmin = this.isLocalAdmin(req);
    const playerId = crypto.randomBytes(4).toString('hex');
    let currentWorldId = null;

    // Per-connection WebSocket firewall state
    const fw = {
      winStart: Date.now(),
      pktCount: 0,
      strikes: 0,
      lastChatAt: 0,
      lastShotAt: 0,
      lastCoinAt: 0,
      editWinStart: Date.now(),
      editCount: 0
    };

    ws.on('message', (raw) => {
      const now = Date.now();
      if (now - fw.winStart >= 1000) {
        fw.winStart = now;
        fw.pktCount = 0;
      }
      fw.pktCount += 1;
      if (fw.pktCount > 70) {
        fw.strikes += 1;
        if (fw.strikes >= 3) {
          this.sendTo(ws, { type: 'error', message: 'Conexiune blocata de firewall (flood).' });
          ws.close(1008, 'Rate limit exceeded');
        }
        return;
      }

      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'join') {
        const worldId = typeof msg.worldId === 'string' ? msg.worldId : 'plaza';
        const world = this.store.get(worldId);
        if (!world) {
          this.sendTo(ws, { type: 'error', message: `Lumea '${worldId}' nu exista.` });
          return;
        }

        // Remove from previous room if switching
        if (currentWorldId) {
          this.leaveRoom(currentWorldId, playerId);
        }

        currentWorldId = worldId;
        const spawns = world.blocks.filter((b) => b.type === 'spawn');
        const spawn = spawns.length > 0 ? spawns[Math.floor(Math.random() * spawns.length)] : null;
        const spawnPos = spawn
          ? [spawn.pos[0], spawn.pos[1] + spawn.size[1] / 2 + 1.6, spawn.pos[2]]
          : [0, 3, 0];

        const fallbackColor = sanitizeHex(msg.color, '#3b82f6');
        const avatar = sanitizeAvatar(msg.avatar, fallbackColor);
        const authedAcc = msg.token ? this.accounts.verifyToken(msg.token) : null;
        const player = {
          id: playerId,
          name: authedAcc
            ? authedAcc.username
            : String(msg.name || `Player_${playerId.slice(0, 4)}`).trim().slice(0, 20) || 'Player',
          authenticated: Boolean(authedAcc),
          isAdmin,
          color: avatar.torsoColor,
          avatar,
          hp: 100,
          kills: 0,
          deaths: 0,
          score: 0,
          pos: spawnPos,
          rotY: 0,
          anim: 'idle',
          dirty: true
        };

        const room = this.getRoom(worldId);
        room.set(playerId, { ws, player });

        const existingPlayers = Array.from(room.values()).map((c) => c.player);
        this.sendTo(ws, {
          type: 'welcome',
          playerId,
          isAdmin,
          world,
          players: existingPlayers
        });

        this.broadcastRoom(worldId, { type: 'player:joined', player }, playerId);
        this.broadcastRoom(worldId, {
          type: 'chat',
          id: crypto.randomBytes(4).toString('hex'),
          name: 'System',
          color: '#38bdf8',
          text: `${player.name} a intrat in lume.`,
          system: true,
          ts: Date.now()
        });
        return;
      }

      if (!currentWorldId) return;
      const room = this.rooms.get(currentWorldId);
      const client = room && room.get(playerId);
      const world = this.store.get(currentWorldId);
      if (!client || !world) return;

      if (msg.type === 'move') {
        if (Array.isArray(msg.pos) && msg.pos.length === 3) {
          const nextPos = sanitizeVec3(msg.pos, client.player.pos);
          const dx = nextPos[0] - client.player.pos[0];
          const dy = nextPos[1] - client.player.pos[1];
          const dz = nextPos[2] - client.player.pos[2];
          const stepDist = Math.hypot(dx, dy, dz);
          const nearSpawn = world.blocks.some(
            (b) => b.type === 'spawn' && Math.hypot(nextPos[0] - b.pos[0], nextPos[2] - b.pos[2]) < 8
          );
          if (stepDist <= 45 || nearSpawn) {
            client.player.pos = nextPos;
          }
        }
        if (Number.isFinite(Number(msg.rotY))) {
          client.player.rotY = Number(msg.rotY);
        }
        if (typeof msg.anim === 'string') {
          client.player.anim = msg.anim.slice(0, 16);
        }
        client.player.dirty = true;
        return;
      }

      if (msg.type === 'chat') {
        if (now - fw.lastChatAt < 500) return;
        fw.lastChatAt = now;
        const text = String(msg.text || '')
          .replace(/[\u0000-\u001f\u007f]/g, '')
          .trim()
          .slice(0, 200);
        if (!text) return;
        this.broadcastRoom(currentWorldId, {
          type: 'chat',
          id: crypto.randomBytes(4).toString('hex'),
          name: client.player.name,
          color: client.player.color,
          text,
          system: false,
          ts: now
        });
        return;
      }

      const allowBlockEdit = () => {
        if (!isAdmin) {
          this.sendTo(ws, { type: 'error', message: 'Doar adminul de pe acest laptop poate modifica jocurile.' });
          return false;
        }
        if (now - fw.editWinStart >= 1000) {
          fw.editWinStart = now;
          fw.editCount = 0;
        }
        fw.editCount += 1;
        return fw.editCount <= 15;
      };

      if (msg.type === 'block:add' && msg.block) {
        if (!allowBlockEdit()) return;
        if (world.blocks.length >= 2000) {
          this.sendTo(ws, { type: 'error', message: 'Limita de 2000 de blocuri atinsa.' });
          return;
        }
        const block = sanitizeBlock(msg.block, `part-${crypto.randomBytes(4).toString('hex')}`);
        world.blocks.push(block);
        this.broadcastRoom(currentWorldId, { type: 'block:added', block, by: client.player.name });
        return;
      }

      if (msg.type === 'block:update' && msg.id && msg.patch) {
        if (!allowBlockEdit()) return;
        const idx = world.blocks.findIndex((b) => b.id === msg.id);
        if (idx === -1) return;
        const updated = sanitizeBlock({ ...world.blocks[idx], ...msg.patch, id: msg.id }, msg.id);
        world.blocks[idx] = updated;
        this.broadcastRoom(currentWorldId, { type: 'block:updated', block: updated, by: client.player.name });
        return;
      }

      if (msg.type === 'block:remove' && msg.id) {
        if (!allowBlockEdit()) return;
        const idx = world.blocks.findIndex((b) => b.id === msg.id);
        if (idx === -1) return;
        if (world.blocks.length <= 1) return;
        if (
          world.blocks[idx].type === 'spawn' &&
          world.blocks.filter((b) => b.type === 'spawn').length <= 1
        ) {
          this.sendTo(ws, { type: 'error', message: 'Nu poti sterge ultimul SpawnLocation.' });
          return;
        }
        world.blocks.splice(idx, 1);
        this.broadcastRoom(currentWorldId, { type: 'block:removed', id: msg.id, by: client.player.name });
        return;
      }

      if (msg.type === 'world:save') {
        if (!isAdmin) {
          this.sendTo(ws, { type: 'error', message: 'Doar adminul de pe acest laptop poate salva lumea.' });
          return;
        }
        const ok = this.store.save(currentWorldId);
        this.broadcastRoom(currentWorldId, {
          type: 'chat',
          id: crypto.randomBytes(4).toString('hex'),
          name: 'Studio',
          color: '#22c55e',
          text: `${client.player.name} a salvat lumea (${world.blocks.length} piese).`,
          system: true,
          ts: Date.now()
        });
        this.sendTo(ws, { type: 'world:saved', ok, ts: Date.now() });
        return;
      }

      if (msg.type === 'goal:reached') {
        const timeSec = Number(msg.timeSec);
        const timeText = Number.isFinite(timeSec) && timeSec > 0 && timeSec < 3600
          ? ` in ${timeSec.toFixed(2)}s`
          : '';
        this.broadcastRoom(currentWorldId, {
          type: 'chat',
          id: crypto.randomBytes(4).toString('hex'),
          name: 'Victory',
          color: '#facc15',
          text: `${client.player.name} a ajuns la Finish${timeText}!`,
          system: true,
          ts: Date.now()
        });
        return;
      }

      if (msg.type === 'avatar:update') {
        const nextAvatar = sanitizeAvatar(msg.avatar, client.player.color);
        client.player.avatar = nextAvatar;
        client.player.color = nextAvatar.torsoColor;
        this.broadcastRoom(currentWorldId, {
          type: 'player:avatar',
          playerId,
          color: client.player.color,
          avatar: nextAvatar
        });
        return;
      }

      if (msg.type === 'coin:collect') {
        if (world.gameMode !== 'social') return;
        if (now - fw.lastCoinAt < 1500) return;
        fw.lastCoinAt = now;
        client.player.score = (client.player.score || 0) + 10;
        if (client.player.authenticated) {
          this.accounts.awardCoins(client.player.name, 10);
        }
        this.broadcastRoom(currentWorldId, {
          type: 'player:score',
          playerId,
          score: client.player.score
        });
        return;
      }

      if (msg.type === 'rivals:shoot') {
        if (world.gameMode !== 'rivals') return;
        if (now - fw.lastShotAt < 400) return;
        fw.lastShotAt = now;

        const origin = sanitizeVec3(msg.origin, client.player.pos);
        const hitPoint = Array.isArray(msg.hitPoint) ? sanitizeVec3(msg.hitPoint, origin) : null;
        this.broadcastRoom(currentWorldId, {
          type: 'rivals:shot',
          shooterId: playerId,
          origin,
          hitPoint,
          color: client.player.color
        });

        if (typeof msg.hitPlayerId === 'string' && msg.hitPlayerId !== playerId) {
          const targetClient = room.get(msg.hitPlayerId);
          if (targetClient) {
            const dist = Math.hypot(
              targetClient.player.pos[0] - client.player.pos[0],
              targetClient.player.pos[1] - client.player.pos[1],
              targetClient.player.pos[2] - client.player.pos[2]
            );
            if (dist > 120) return;

            const dmg = 50;
            targetClient.player.hp = Math.max(0, (targetClient.player.hp ?? 100) - dmg);
            this.broadcastRoom(currentWorldId, {
              type: 'rivals:damage',
              targetId: msg.hitPlayerId,
              attackerId: playerId,
              hp: targetClient.player.hp,
              damage: dmg
            });

            if (targetClient.player.hp <= 0) {
              client.player.kills = (client.player.kills || 0) + 1;
              if (client.player.authenticated) {
                this.accounts.awardCoins(client.player.name, 25);
              }
              targetClient.player.deaths = (targetClient.player.deaths || 0) + 1;
              targetClient.player.hp = 100;
              this.broadcastRoom(currentWorldId, {
                type: 'rivals:elim',
                victimId: msg.hitPlayerId,
                killerId: playerId,
                killerKills: client.player.kills,
                victimDeaths: targetClient.player.deaths
              });
              this.broadcastRoom(currentWorldId, {
                type: 'chat',
                id: crypto.randomBytes(4).toString('hex'),
                name: 'Rivals',
                color: '#ef4444',
                text: `${client.player.name} l-a eliminat pe ${targetClient.player.name}!`,
                system: true,
                ts: Date.now()
              });
            }
          }
        }
      }
    });

    ws.on('close', () => {
      if (currentWorldId) {
        this.leaveRoom(currentWorldId, playerId);
      }
    });
  }

  leaveRoom(worldId, playerId) {
    const room = this.rooms.get(worldId);
    if (!room) return;
    const leaving = room.get(playerId);
    room.delete(playerId);
    if (leaving) {
      this.broadcastRoom(worldId, { type: 'player:left', playerId });
      this.broadcastRoom(worldId, {
        type: 'chat',
        id: crypto.randomBytes(4).toString('hex'),
        name: 'System',
        color: '#94a3b8',
        text: `${leaving.player.name} a iesit din lume.`,
        system: true,
        ts: Date.now()
      });
    }
    if (room.size === 0) {
      this.rooms.delete(worldId);
    }
  }

  broadcastTicks() {
    for (const [worldId, room] of this.rooms.entries()) {
      const updates = [];
      for (const client of room.values()) {
        if (client.player.dirty) {
          updates.push({
            id: client.player.id,
            pos: client.player.pos,
            rotY: client.player.rotY,
            anim: client.player.anim
          });
          client.player.dirty = false;
        }
      }
      if (updates.length > 0) {
        this.broadcastRoom(worldId, { type: 'players:state', players: updates });
      }
    }
  }

  async start() {
    if (this.httpServer) return this.port;

    const httpServer = http.createServer((req, res) => this.handleHttp(req, res));
    await new Promise((resolve, reject) => {
      httpServer.once('error', (err) => {
        httpServer.close();
        reject(err);
      });
      httpServer.listen(this.port, this.host, () => {
        const addr = httpServer.address();
        this.port = typeof addr === 'object' && addr ? addr.port : this.port;
        resolve();
      });
    });

    this.httpServer = httpServer;
    this.wss = new WebSocketServer({ server: this.httpServer, maxPayload: 64 * 1024 });
    this.wss.on('error', (err) => console.error('WSS error:', err.message));
    this.wss.on('connection', (ws, req) => this.handleConnection(ws, req));
    this.tickTimer = setInterval(() => this.broadcastTicks(), 50); // 20 Hz

    return this.port;
  }

  async stop() {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    if (this.wss) {
      for (const client of this.wss.clients) {
        client.terminate();
      }
      this.wss.close();
      this.wss = null;
    }
    if (this.httpServer) {
      await new Promise((resolve) => this.httpServer.close(resolve));
      this.httpServer = null;
    }
  }
}

module.exports = { BloxForgeServer, getLocalIPs };
