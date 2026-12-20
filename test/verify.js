const assert = require('assert');
const os = require('os');
const fs = require('fs');
const path = require('path');
const { WebSocket } = require('ws');
const { BloxForgeServer } = require('../src/server/server');

function waitForMessage(ws, predicate, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMsg);
      reject(new Error('Timed out waiting for WebSocket message'));
    }, timeoutMs);
    function onMsg(raw) {
      const msg = JSON.parse(raw.toString());
      if (predicate(msg)) {
        clearTimeout(timer);
        ws.off('message', onMsg);
        resolve(msg);
      }
    }
    ws.on('message', onMsg);
  });
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bloxforge-test-'));
  const server = new BloxForgeServer({ port: 0, worldsDir: tmpDir });
  const port = await server.start();
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}`;

  try {
    // 1. Check /api/worlds (11+ games, previewBlocks), approval status, delete & Auth security
    const res = await fetch(`${baseUrl}/api/worlds`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(data.worlds.length >= 20, `Expected >= 20 starter worlds, got ${data.worlds.length}`);
    assert.ok(data.worlds.some((w) => w.id === 'rivals' && w.gameMode === 'rivals' && Array.isArray(w.previewBlocks)));
    assert.ok(data.worlds.some((w) => w.id === 'iq-test' && w.gameMode === 'iq'));
    assert.ok(data.worlds.some((w) => w.id === 'color-code-puzzle' && w.genre === 'Puzzle & IQ'));
    assert.ok(data.worlds.some((w) => w.id === 'logic-escape-puzzle' && w.genre === 'Puzzle & IQ'));

    const createdRes = await fetch(`${baseUrl}/api/worlds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'TempReviewGame', gameMode: 'obby' })
    });
    assert.strictEqual(createdRes.status, 201);
    const createdData = await createdRes.json();
    assert.ok(createdData.world.blocks.length >= 5, 'New world should not be empty');

    const pendRes = await fetch(`${baseUrl}/api/worlds/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: createdData.world.id, status: 'pending' })
    });
    assert.strictEqual(pendRes.status, 200);
    const pubList = await (await fetch(`${baseUrl}/api/worlds`)).json();
    assert.ok(!pubList.worlds.some((w) => w.id === createdData.world.id), 'Pending game hidden from public Hub');
    const allList = await (await fetch(`${baseUrl}/api/worlds?all=1`)).json();
    assert.ok(allList.worlds.some((w) => w.id === createdData.world.id && w.status === 'pending'));

    const delRes = await fetch(`${baseUrl}/api/worlds/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: createdData.world.id })
    });
    assert.strictEqual(delRes.status, 200);

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'HeroPlayer', password: 'secretPassword' })
    });
    assert.strictEqual(regRes.status, 201);
    const regData = await regRes.json();
    assert.ok(regData.token);
    assert.strictEqual(regData.user.realMoneyCost, 0);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'HeroPlayer', password: 'wrong' })
    });
    assert.strictEqual(badLogin.status, 401);

    // 2. Connect two players into Rivals with custom avatars
    const c1 = new WebSocket(wsUrl);
    const c2 = new WebSocket(wsUrl);
    await Promise.all([
      new Promise((r) => c1.once('open', r)),
      new Promise((r) => c2.once('open', r))
    ]);

    const p1Welcome = waitForMessage(c1, (m) => m.type === 'welcome');
    c1.send(
      JSON.stringify({
        type: 'join',
        worldId: 'rivals',
        name: 'Alice',
        color: '#ef4444',
        avatar: { hat: 'crown', face: 'cool', accessory: 'cape', torsoColor: '#ef4444', scale: 1.1 }
      })
    );
    const w1 = await p1Welcome;
    assert.strictEqual(w1.world.id, 'rivals');
    assert.strictEqual(w1.players[0].avatar.hat, 'crown');

    const p1SeesP2 = waitForMessage(c1, (m) => m.type === 'player:joined' && m.player.name === 'Bob');
    const p2Welcome = waitForMessage(c2, (m) => m.type === 'welcome');
    c2.send(JSON.stringify({ type: 'join', worldId: 'rivals', name: 'Bob', color: '#3b82f6' }));
    const w2 = await p2Welcome;
    await p1SeesP2;
    assert.strictEqual(w2.players.length, 2);

    // 2b. Live avatar update sync
    const p2SeesAvatar = waitForMessage(c2, (m) => m.type === 'player:avatar' && m.playerId === w1.playerId);
    c1.send(JSON.stringify({ type: 'avatar:update', avatar: { hat: 'halo', face: 'robot', torsoColor: '#8b5cf6' } }));
    const avMsg = await p2SeesAvatar;
    assert.strictEqual(avMsg.avatar.hat, 'halo');

    // 2c. Rivals sniper rifle damage (50 dmg), fire-rate firewall & elimination sync
    for (let i = 1; i <= 2; i++) {
      const dmgPromise = waitForMessage(c2, (m) => m.type === 'rivals:damage' && m.targetId === w2.playerId);
      const elimPromise = i === 2 ? waitForMessage(c1, (m) => m.type === 'rivals:elim' && m.killerId === w1.playerId) : null;
      c1.send(
        JSON.stringify({
          type: 'rivals:shoot',
          origin: [0, 2, 0],
          hitPoint: [5, 2, 0],
          hitPlayerId: w2.playerId
        })
      );
      const dmgMsg = await dmgPromise;
      assert.strictEqual(dmgMsg.hp, 100 - i * 50);
      if (elimPromise) {
        const elimMsg = await elimPromise;
        assert.strictEqual(elimMsg.killerKills, 1);
      }
      if (i < 2) await new Promise((r) => setTimeout(r, 420));
    }

    // 3. Movement sync & anti-teleport check
    const p2SeesMove = waitForMessage(c2, (m) => m.type === 'players:state' && m.players.some((p) => p.id === w1.playerId));
    c1.send(JSON.stringify({ type: 'move', pos: [4, 2, -3], rotY: 1.2, anim: 'walk' }));
    const moveMsg = await p2SeesMove;
    const aliceState = moveMsg.players.find((p) => p.id === w1.playerId);
    assert.deepStrictEqual(aliceState.pos, [4, 2, -3]);

    // Teleport hack attempt (> 45 units) must be blocked by server
    const p2SeesBlocked = waitForMessage(c2, (m) => m.type === 'players:state' && m.players.some((p) => p.id === w1.playerId));
    c1.send(JSON.stringify({ type: 'move', pos: [250, 2, 250], rotY: 0, anim: 'walk' }));
    const blockedMsg = await p2SeesBlocked;
    const aliceAfterHack = blockedMsg.players.find((p) => p.id === w1.playerId);
    assert.deepStrictEqual(aliceAfterHack.pos, [4, 2, -3]);

    // 4. Collaborative studio block add & chat
    const p2SeesBlock = waitForMessage(c2, (m) => m.type === 'block:added' && m.block.name === 'TestBlock');
    c1.send(
      JSON.stringify({
        type: 'block:add',
        block: { name: 'TestBlock', pos: [5, 5, 5], size: [2, 2, 2], color: '#22c55e', type: 'normal' }
      })
    );
    const added = await p2SeesBlock;
    assert.strictEqual(added.block.color, '#22c55e');

    const p1SeesChat = waitForMessage(c1, (m) => m.type === 'chat' && m.text === 'salut');
    c2.send(JSON.stringify({ type: 'chat', text: 'salut' }));
    const chatMsg = await p1SeesChat;
    assert.strictEqual(chatMsg.name, 'Bob');

    // 4. Friends system: send request, accept, live online status & remove
    const frReq = await fetch(`${baseUrl}/api/friends/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Alice', to: 'Bob' })
    });
    assert.strictEqual((await frReq.json()).status, 'pending');

    const frAcc = await fetch(`${baseUrl}/api/friends/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bob', from: 'Alice', accept: true })
    });
    assert.strictEqual((await frAcc.json()).accepted, true);

    const aliceFriends = await (await fetch(`${baseUrl}/api/friends?name=Alice`)).json();
    const bobEntry = aliceFriends.friends.find((f) => f.name === 'Bob');
    assert.ok(bobEntry && bobEntry.online && bobEntry.worldId === 'rivals', 'Bob should show online in Rivals');

    c1.close();
    c2.close();

    // 5. Sequential multi-level progression (Level 1 -> Level 2 -> Level 5)
    const lv1Data = await (await fetch(`${baseUrl}/api/worlds/rainbow-obby`)).json();
    const lv2Data = await (await fetch(`${baseUrl}/api/worlds/rainbow-obby-lv2`)).json();
    const lv5Data = await (await fetch(`${baseUrl}/api/worlds/rainbow-obby-lv5`)).json();
    assert.strictEqual(lv1Data.world.level, 1);
    assert.strictEqual(lv1Data.world.nextWorldId, 'rainbow-obby-lv2');
    assert.strictEqual(lv2Data.world.level, 2);
    assert.strictEqual(lv2Data.world.baseWorldId, 'rainbow-obby');
    assert.strictEqual(lv2Data.world.nextWorldId, 'rainbow-obby-lv3');
    assert.ok(lv2Data.world.blocks.length > lv1Data.world.blocks.length, 'Level 2 should have more blocks');
    assert.ok(lv5Data.world.blocks.length > lv2Data.world.blocks.length, 'Level 5 should be longer than Level 2');

    // 6. Laptop-only admin firewall checks
    assert.strictEqual(server.isLocalAdmin({ socket: { remoteAddress: '127.0.0.1' }, headers: {} }), true);
    assert.strictEqual(server.isLocalAdmin({ socket: { remoteAddress: '::1' }, headers: {} }), true);
    assert.strictEqual(server.isLocalAdmin({ socket: { remoteAddress: '192.168.1.55' }, headers: {} }), false);
    assert.strictEqual(server.isLocalAdmin({ socket: { remoteAddress: '127.0.0.1' }, headers: { 'x-forwarded-for': '8.8.8.8' } }), false);
    const healthData = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.strictEqual(healthData.isAdmin, true);

    console.log('ALL SERVER & MULTIPLAYER TESTS PASSED');
  } finally {
    await server.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
