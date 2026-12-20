const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class AccountStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    this.accountsFile = path.join(dataDir, 'accounts.json');
    this.secretFile = path.join(dataDir, '.session_secret');
    this.accounts = new Map();
    this.ensureDir();
    this.secret = this.loadOrCreateSecret();
    this.load();
  }

  ensureDir() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  loadOrCreateSecret() {
    if (process.env.BLOXFORGE_SECRET) return process.env.BLOXFORGE_SECRET;
    if (fs.existsSync(this.secretFile)) {
      return fs.readFileSync(this.secretFile, 'utf8').trim();
    }
    const secret = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(this.secretFile, secret, 'utf8');
    return secret;
  }

  load() {
    if (!fs.existsSync(this.accountsFile)) return;
    try {
      const list = JSON.parse(fs.readFileSync(this.accountsFile, 'utf8'));
      if (Array.isArray(list)) {
        for (const acc of list) {
          if (acc && acc.username) {
            this.accounts.set(acc.username.toLowerCase(), acc);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load accounts:', err.message);
    }
  }

  save() {
    const list = Array.from(this.accounts.values());
    fs.writeFileSync(this.accountsFile, JSON.stringify(list, null, 2), 'utf8');
  }

  signToken(username) {
    const payload = Buffer.from(
      JSON.stringify({ u: username, exp: Date.now() + 7 * 24 * 3600 * 1000 })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', this.secret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  verifyToken(token) {
    if (typeof token !== 'string' || !token.includes('.')) return null;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', this.secret).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      if (!data.u || !data.exp || Date.now() > data.exp) return null;
      return this.accounts.get(String(data.u).toLowerCase()) || null;
    } catch {
      return null;
    }
  }

  publicProfile(acc) {
    return {
      username: acc.username,
      coins: acc.coins || 0,
      realMoneyCost: 0
    };
  }

  register(rawUsername, rawPassword) {
    const username = String(rawUsername || '').trim();
    const password = String(rawPassword || '');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      throw new Error('Numele de cont trebuie sa aiba 3-20 caractere (litere, cifre, _).');
    }
    if (password.length < 4 || password.length > 128) {
      throw new Error('Parola trebuie sa aiba minim 4 caractere.');
    }
    const key = username.toLowerCase();
    if (this.accounts.has(key)) {
      throw new Error('Acest nume de cont exista deja.');
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const acc = {
      username,
      salt,
      hash,
      coins: 100,
      createdAt: Date.now()
    };
    this.accounts.set(key, acc);
    this.save();
    return { token: this.signToken(username), user: this.publicProfile(acc) };
  }

  login(rawUsername, rawPassword) {
    const username = String(rawUsername || '').trim();
    const password = String(rawPassword || '');
    const acc = this.accounts.get(username.toLowerCase());
    if (!acc) {
      throw new Error('Cont sau parola incorecta.');
    }
    const candidate = crypto.scryptSync(password, acc.salt, 64);
    const stored = Buffer.from(acc.hash, 'hex');
    if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) {
      throw new Error('Cont sau parola incorecta.');
    }
    return { token: this.signToken(acc.username), user: this.publicProfile(acc) };
  }

  awardCoins(username, delta) {
    if (!username || !Number.isFinite(delta)) return null;
    const acc = this.accounts.get(String(username).toLowerCase());
    if (!acc) return null;
    acc.coins = Math.max(0, (acc.coins || 0) + Math.floor(delta));
    this.save();
    return acc.coins;
  }
}

module.exports = { AccountStore };
