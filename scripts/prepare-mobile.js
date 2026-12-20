const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const rootDir = path.join(__dirname, '..');
const srcDir = path.join(rootDir, 'src', 'renderer');
const outDir = path.join(rootDir, 'www');
const threeSrcDir = path.join(rootDir, 'node_modules', 'three', 'build');
const threeOutDir = path.join(outDir, 'vendor', 'three');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(threeOutDir, { recursive: true });

for (const file of fs.readdirSync(srcDir)) {
  const srcPath = path.join(srcDir, file);
  const dstPath = path.join(outDir, file);
  if (fs.statSync(srcPath).isFile()) {
    if (file === 'index.html') {
      let html = fs
        .readFileSync(srcPath, 'utf8')
        .replace('../../node_modules/three/build/three.module.js', './vendor/three/three.module.js');
      const m = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
      if (m) {
        const hash = crypto.createHash('sha256').update(m[1]).digest('base64');
        html = html.replace(/sha256-[A-Za-z0-9+/=]+/, `sha256-${hash}`);
      }
      fs.writeFileSync(dstPath, html, 'utf8');
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

for (const threeFile of ['three.module.js', 'three.core.js']) {
  const src = path.join(threeSrcDir, threeFile);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(threeOutDir, threeFile));
  }
}

// Export static world catalog + levels 1..5 for Vercel / static PWA solo fallback
const { DEFAULT_WORLDS, buildLevelWorld } = require('../src/server/worlds');
const fullWorlds = {};
const summaries = DEFAULT_WORLDS.map((w) => {
  const lv1 = buildLevelWorld(w, 1);
  fullWorlds[lv1.id] = lv1;
  for (let lvl = 2; lvl <= 5; lvl += 1) {
    const lvN = buildLevelWorld(w, lvl);
    fullWorlds[lvN.id] = lvN;
  }
  return {
    id: lv1.id,
    baseWorldId: lv1.id,
    level: 1,
    maxLevel: lv1.maxLevel,
    nextWorldId: lv1.nextWorldId,
    name: lv1.name,
    description: lv1.description,
    creator: lv1.creator,
    gameMode: lv1.gameMode,
    genre: lv1.genre,
    status: 'approved',
    themeColor: lv1.themeColor,
    skyColor: lv1.skyColor,
    previewBlocks: lv1.blocks.slice(0, 14),
    partCount: lv1.blocks.length,
    playerCount: 0
  };
});
fs.writeFileSync(
  path.join(outDir, 'worlds-fallback.json'),
  JSON.stringify({ worlds: summaries, fullWorlds }),
  'utf8'
);

console.log(`Prepared mobile web bundle in ${outDir}`);
