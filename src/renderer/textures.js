import * as THREE from 'three';

const textureCache = new Map();

function seededNoise(x, y, seed = 1337) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvasTexture(key, size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const fullKey = `${key}:${repeatX}:${repeatY}:${isColor ? 'c' : 'd'}`;
  if (textureCache.has(fullKey)) return textureCache.get(fullKey);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  textureCache.set(fullKey, tex);
  return tex;
}

function drawMicroGrain(ctx, s, count, darkAlpha, lightAlpha, seed) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(seededNoise(i, 1, seed) * s);
    const y = Math.floor(seededNoise(i, 2, seed) * s);
    const w = 1 + Math.floor(seededNoise(i, 3, seed) * 4);
    const h = 1 + Math.floor(seededNoise(i, 4, seed) * 4);
    ctx.fillStyle = i % 2 === 0 ? `rgba(15, 23, 42, ${darkAlpha})` : `rgba(255, 255, 255, ${lightAlpha})`;
    ctx.fillRect(x, y, w, h);
  }
}

export function getBlockTexture(block) {
  const sx = Math.max(1, Math.round((block.size?.[0] || 2) / 3));
  const sz = Math.max(1, Math.round((block.size?.[2] || 2) / 3));
  const nameLower = String(block.name || '').toLowerCase();

  if (block.type === 'hazard') {
    if (nameLower.includes('laser')) {
      return makeCanvasTexture(
        'laser-512',
        512,
        (ctx, s) => {
          const grad = ctx.createLinearGradient(0, 0, 0, s);
          grad.addColorStop(0, '#991b1b');
          grad.addColorStop(0.25, '#ef4444');
          grad.addColorStop(0.5, '#fff1f2');
          grad.addColorStop(0.75, '#ef4444');
          grad.addColorStop(1, '#991b1b');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, s, s);
          for (let x = 0; x < s; x += 24) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.fillRect(x, 0, 6, s);
          }
        },
        sx,
        1
      );
    }

    return makeCanvasTexture(
      'lava-512',
      512,
      (ctx, s) => {
        const bg = ctx.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s * 0.75);
        bg.addColorStop(0, '#fb923c');
        bg.addColorStop(0.55, '#dc2626');
        bg.addColorStop(1, '#450a0a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, s, s);

        for (let i = 0; i < 160; i++) {
          const cx = seededNoise(i, 10, 42) * s;
          const cy = seededNoise(i, 20, 42) * s;
          const rx = 10 + seededNoise(i, 30, 42) * 28;
          const ry = 6 + seededNoise(i, 40, 42) * 18;
          ctx.fillStyle = i % 4 === 0 ? 'rgba(254, 240, 138, 0.7)' : i % 2 === 0 ? 'rgba(69, 10, 10, 0.65)' : 'rgba(249, 115, 22, 0.55)';
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, seededNoise(i, 50, 42) * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      sx,
      sz
    );
  }

  if (block.type === 'bounce') {
    return makeCanvasTexture(
      'bounce-512',
      512,
      (ctx, s) => {
        const grad = ctx.createRadialGradient(s / 2, s / 2, 24, s / 2, s / 2, s * 0.7);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.55, '#eab308');
        grad.addColorStop(1, '#854d0e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);

        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 26;
        ctx.strokeRect(18, 18, s - 36, s - 36);

        ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, s * 0.34, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(s / 2, 92);
        ctx.lineTo(s - 120, s - 128);
        ctx.lineTo(s / 2, s - 178);
        ctx.lineTo(120, s - 128);
        ctx.closePath();
        ctx.fill();
      },
      1,
      1
    );
  }

  if (block.type === 'spawn') {
    return makeCanvasTexture(
      'spawn-512',
      512,
      (ctx, s) => {
        const grad = ctx.createRadialGradient(s / 2, s / 2, 18, s / 2, s / 2, s * 0.7);
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.6, '#0369a1');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, s * 0.36, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
        ctx.lineWidth = 6;
        ctx.setLineDash([28, 18]);
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, s * 0.23, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      },
      1,
      1
    );
  }

  if (block.type === 'goal') {
    return makeCanvasTexture(
      'goal-512',
      512,
      (ctx, s) => {
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#fde047' : '#0f172a';
            ctx.fillRect((x * s) / 8, (y * s) / 8, s / 8, s / 8);
          }
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 16;
        ctx.strokeRect(12, 12, s - 24, s - 24);
      },
      1,
      1
    );
  }

  if (nameLower.includes('trunk')) {
    return makeCanvasTexture(
      'bark-512',
      512,
      (ctx, s) => {
        ctx.fillStyle = '#d6d3d1';
        ctx.fillRect(0, 0, s, s);
        for (let x = 0; x < s; x += 10) {
          const shade = seededNoise(x, 7, 99);
          ctx.fillStyle = shade > 0.5 ? 'rgba(41, 37, 36, 0.28)' : 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(x, 0, 4 + Math.floor(shade * 5), s);
        }
        drawMicroGrain(ctx, s, 650, 0.12, 0.1, 88);
      },
      1,
      2
    );
  }

  if (nameLower.includes('canopy') || nameLower.includes('leaves')) {
    return makeCanvasTexture(
      'leaves-512',
      512,
      (ctx, s) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 420; i++) {
          const x = seededNoise(i, 1, 55) * s;
          const y = seededNoise(i, 2, 55) * s;
          const r = 8 + seededNoise(i, 3, 55) * 16;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(20, 83, 45, 0.28)' : i % 2 === 0 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(22, 101, 52, 0.16)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      2,
      2
    );
  }

  if (
    (nameLower.includes('baseplate') || nameLower.includes('grass')) &&
    ['#4ade80', '#22c55e', '#16a34a'].includes(String(block.color || '').toLowerCase())
  ) {
    return makeCanvasTexture(
      'grass-512',
      512,
      (ctx, s) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, 0, s, s);
        drawMicroGrain(ctx, s, 900, 0.1, 0.12, 71);
        for (let i = 0; i < 950; i++) {
          const x = seededNoise(i, 1, 77) * s;
          const y = seededNoise(i, 2, 77) * s;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(21, 128, 61, 0.24)' : 'rgba(255, 255, 255, 0.18)';
          ctx.fillRect(x, y, 2, 8 + Math.floor(seededNoise(i, 3, 77) * 8));
        }
      },
      sx,
      sz
    );
  }

  if (
    nameLower.includes('arena') ||
    nameLower.includes('wall') ||
    nameLower.includes('deck') ||
    nameLower.includes('cover') ||
    nameLower.includes('maze') ||
    nameLower.includes('station') ||
    nameLower.includes('cyber') ||
    nameLower.includes('neon')
  ) {
    return makeCanvasTexture(
      'scifi-512',
      512,
      (ctx, s) => {
        const grad = ctx.createLinearGradient(0, 0, s, s);
        grad.addColorStop(0, '#f1f5f9');
        grad.addColorStop(0.5, '#dce5ef');
        grad.addColorStop(1, '#cbd5e1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);

        // Brushed metal horizontal streaks
        for (let y = 0; y < s; y += 3) {
          ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.04)';
          ctx.fillRect(0, y, s, 1);
        }

        // Outer beveled seam
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, s - 10, s - 10);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(12, 12, s - 24, s - 24);

        // Inner panel groove + accent line
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
        ctx.lineWidth = 4;
        ctx.strokeRect(54, 54, s - 108, s - 108);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
        ctx.lineWidth = 2;
        ctx.strokeRect(62, 62, s - 124, s - 124);

        // Corner rivets
        for (const [bx, by] of [[30, 30], [s - 30, 30], [30, s - 30], [s - 30, s - 30]]) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.beginPath();
          ctx.arc(bx, by, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(bx - 2, by - 2, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      sx,
      sz
    );
  }

  // Architectural concrete / stone tiles with bevels & natural grain
  return makeCanvasTexture(
    'stone-512',
    512,
    (ctx, s) => {
      ctx.fillStyle = '#edf2f7';
      ctx.fillRect(0, 0, s, s);
      drawMicroGrain(ctx, s, 1100, 0.09, 0.14, 19);

      for (const offset of [0, s / 2]) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 5;
        ctx.strokeRect(offset + 2, 2, s / 2 - 4, s / 2 - 4);
        ctx.strokeRect(offset + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(offset + 6, 6, s / 2 - 12, s / 2 - 12);
        ctx.strokeRect(offset + 6, s / 2 + 6, s / 2 - 12, s / 2 - 12);
      }
    },
    sx,
    sz
  );
}

export function getBlockPBR(block) {
  const map = getBlockTexture(block);
  const nameLower = String(block.name || '').toLowerCase();

  if (block.type === 'hazard') {
    const isLaser = nameLower.includes('laser');
    return {
      map,
      bumpMap: isLaser ? null : map,
      bumpScale: isLaser ? 0 : 0.09,
      roughness: isLaser ? 0.15 : 0.45,
      metalness: isLaser ? 0.1 : 0.12
    };
  }

  if (block.type === 'bounce' || block.type === 'goal' || block.type === 'spawn') {
    return {
      map,
      bumpMap: map,
      bumpScale: 0.06,
      roughness: 0.25,
      metalness: 0.65
    };
  }

  if (
    nameLower.includes('arena') ||
    nameLower.includes('wall') ||
    nameLower.includes('deck') ||
    nameLower.includes('cover') ||
    nameLower.includes('maze') ||
    nameLower.includes('station') ||
    nameLower.includes('cyber') ||
    nameLower.includes('neon')
  ) {
    return {
      map,
      bumpMap: map,
      bumpScale: 0.075,
      roughness: 0.38,
      metalness: 0.55
    };
  }

  if (nameLower.includes('trunk') || nameLower.includes('canopy') || nameLower.includes('grass') || nameLower.includes('sand')) {
    return {
      map,
      bumpMap: map,
      bumpScale: 0.06,
      roughness: 0.88,
      metalness: 0.02
    };
  }

  return {
    map,
    bumpMap: map,
    bumpScale: 0.055,
    roughness: 0.72,
    metalness: 0.12
  };
}
