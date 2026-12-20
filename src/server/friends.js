const fs = require('fs');
const path = require('path');

class FriendStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.filePath = path.join(dataDir, 'friends.json');
    this.users = new Map(); // lowerName -> { name, friends: Set<lower>, incoming: Set<lower>, outgoing: Set<lower> }
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.load();
  }

  normalizeName(raw) {
    return String(raw || '').trim().slice(0, 20);
  }

  ensureUser(rawName) {
    const name = this.normalizeName(rawName);
    if (!name) return null;
    const key = name.toLowerCase();
    if (!this.users.has(key)) {
      this.users.set(key, {
        name,
        friends: new Set(),
        incoming: new Set(),
        outgoing: new Set()
      });
    } else {
      this.users.get(key).name = name;
    }
    return this.users.get(key);
  }

  load() {
    if (!fs.existsSync(this.filePath)) return;
    try {
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      if (!Array.isArray(raw)) return;
      for (const entry of raw) {
        if (!entry || !entry.name) continue;
        this.users.set(entry.name.toLowerCase(), {
          name: entry.name,
          friends: new Set(entry.friends || []),
          incoming: new Set(entry.incoming || []),
          outgoing: new Set(entry.outgoing || [])
        });
      }
    } catch (err) {
      console.error('Failed to load friends:', err.message);
    }
  }

  save() {
    const out = Array.from(this.users.values()).map((u) => ({
      name: u.name,
      friends: Array.from(u.friends),
      incoming: Array.from(u.incoming),
      outgoing: Array.from(u.outgoing)
    }));
    fs.writeFileSync(this.filePath, JSON.stringify(out, null, 2), 'utf8');
  }

  sendRequest(fromRaw, toRaw) {
    const fromUser = this.ensureUser(fromRaw);
    const toUser = this.ensureUser(toRaw);
    if (!fromUser || !toUser) throw new Error('Nume invalid.');
    const fromKey = fromUser.name.toLowerCase();
    const toKey = toUser.name.toLowerCase();
    if (fromKey === toKey) throw new Error('Nu te poti adauga pe tine ca prieten.');
    if (fromUser.friends.has(toKey)) {
      return { status: 'already_friends' };
    }
    // Auto-accept if target already sent us a request
    if (fromUser.incoming.has(toKey)) {
      fromUser.incoming.delete(toKey);
      toUser.outgoing.delete(fromKey);
      fromUser.friends.add(toKey);
      toUser.friends.add(fromKey);
      this.save();
      return { status: 'accepted' };
    }
    fromUser.outgoing.add(toKey);
    toUser.incoming.add(fromKey);
    this.save();
    return { status: 'pending' };
  }

  respond(nameRaw, fromRaw, accept) {
    const user = this.ensureUser(nameRaw);
    const fromUser = this.ensureUser(fromRaw);
    if (!user || !fromUser) throw new Error('Nume invalid.');
    const userKey = user.name.toLowerCase();
    const fromKey = fromUser.name.toLowerCase();

    user.incoming.delete(fromKey);
    fromUser.outgoing.delete(userKey);
    if (accept) {
      user.friends.add(fromKey);
      fromUser.friends.add(userKey);
    }
    this.save();
    return { ok: true, accepted: Boolean(accept) };
  }

  removeFriend(nameRaw, friendRaw) {
    const user = this.ensureUser(nameRaw);
    const friendUser = this.ensureUser(friendRaw);
    if (!user || !friendUser) return false;
    user.friends.delete(friendUser.name.toLowerCase());
    friendUser.friends.delete(user.name.toLowerCase());
    this.save();
    return true;
  }

  getSummary(nameRaw, onlineMap = new Map()) {
    const user = this.ensureUser(nameRaw);
    if (!user) return { friends: [], incoming: [], outgoing: [], onlineUsers: [] };
    const selfKey = user.name.toLowerCase();

    const displayFor = (key) => {
      const online = onlineMap.get(key);
      if (online) return online.name;
      const u = this.users.get(key);
      return u ? u.name : key;
    };

    const friends = Array.from(user.friends).map((k) => {
      const online = onlineMap.get(k);
      return {
        name: displayFor(k),
        online: Boolean(online),
        worldId: online ? online.worldId : null,
        worldName: online ? online.worldName : null
      };
    });

    const incoming = Array.from(user.incoming).map((k) => ({ name: displayFor(k) }));
    const outgoing = Array.from(user.outgoing).map((k) => ({ name: displayFor(k) }));

    const onlineUsers = [];
    for (const [k, info] of onlineMap.entries()) {
      if (k === selfKey || user.friends.has(k)) continue;
      onlineUsers.push({
        name: info.name,
        worldId: info.worldId,
        worldName: info.worldName,
        requested: user.outgoing.has(k)
      });
    }

    return { friends, incoming, outgoing, onlineUsers };
  }
}

module.exports = { FriendStore };
