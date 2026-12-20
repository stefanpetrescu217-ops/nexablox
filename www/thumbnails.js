// Renders an interior 3D-projected gameplay thumbnail with a player inside each world
export function renderWorldThumbnailDataUrl(world, width = 360, height = 200) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const isRivals = world.gameMode === 'rivals';
  const skyBot = world.skyColor || (isRivals ? '#0f172a' : '#bae6fd');
  const skyTop = isRivals ? '#020617' : '#1d4ed8';

  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(0.7, skyBot);
  grad.addColorStop(1, '#050d21');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizon mountains
  ctx.fillStyle = isRivals ? 'rgba(30, 41, 59, 0.7)' : 'rgba(51, 65, 85, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.62);
  for (let x = 0; x <= width; x += 45) {
    const peak = height * (0.45 + ((x * 17) % 18) * 0.01);
    ctx.lineTo(x, peak);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Isometric / 3D projection centered near spawn
  const blocks = Array.isArray(world.previewBlocks) ? world.previewBlocks : [];
  const spawn = blocks.find((b) => b.type === 'spawn') || blocks[0];
  const cx0 = spawn ? spawn.pos[0] : 0;
  const cy0 = spawn ? spawn.pos[1] : 0;
  const cz0 = spawn ? spawn.pos[2] : 0;

  const yaw = 0.65;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const project = (x, y, z) => {
    const dx = x - cx0;
    const dy = y - cy0;
    const dz = z - cz0;
    const rx = dx * cosY - dz * sinY;
    const rz = dx * sinY + dz * cosY;
    const scale = 240 / Math.max(12, 34 + rz);
    return {
      sx: width * 0.5 + rx * scale,
      sy: height * 0.64 - dy * scale + rz * scale * 0.25,
      depth: rz,
      scale
    };
  };

  // Sort blocks back-to-front
  const sorted = [...blocks].sort((a, b) => {
    const pa = project(a.pos[0], a.pos[1], a.pos[2]);
    const pb = project(b.pos[0], b.pos[1], b.pos[2]);
    return pb.depth - pa.depth;
  });

  for (const b of sorted) {
    const p = project(b.pos[0], b.pos[1], b.pos[2]);
    const bw = Math.min(260, Math.max(8, (b.size?.[0] || 2) * p.scale * 0.9));
    const bh = Math.min(120, Math.max(4, (b.size?.[1] || 1) * p.scale * 0.85));
    const bd = Math.min(120, Math.max(4, (b.size?.[2] || 2) * p.scale * 0.35));
    const x = p.sx - bw / 2;
    const y = p.sy - bh / 2;

    // Top face
    ctx.fillStyle = b.color || '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + bd * 0.45, y - bd * 0.38);
    ctx.lineTo(x + bw + bd * 0.45, y - bd * 0.38);
    ctx.lineTo(x + bw, y);
    ctx.closePath();
    ctx.fill();

    // Front face (slightly shaded)
    ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, bw, bh);
  }

  // Draw an active player character standing inside the world
  const sp = project(cx0, cy0 + 1.2, cz0);
  const px = sp.sx;
  const py = sp.sy;
  const s = Math.max(0.75, Math.min(1.25, sp.scale * 0.14));

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + 24 * s, 14 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(px - 7 * s, py + 8 * s, 6 * s, 14 * s);
  ctx.fillRect(px + 1 * s, py + 8 * s, 6 * s, 14 * s);
  // Jacket torso
  ctx.fillStyle = world.themeColor || '#2563eb';
  ctx.fillRect(px - 8 * s, py - 8 * s, 16 * s, 16 * s);
  // Arms
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(px - 13 * s, py - 7 * s, 5 * s, 14 * s);
  ctx.fillRect(px + 8 * s, py - 7 * s, 5 * s, 14 * s);
  // Blaster or coin accent
  if (isRivals) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(px + 10 * s, py - 2 * s, 12 * s, 4 * s);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 22 * s, py);
    ctx.lineTo(px + 75 * s, py - 10 * s);
    ctx.stroke();
  } else if (world.gameMode === 'social') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(px + 34 * s, py + 4 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head & hair
  ctx.fillStyle = '#f1c27d';
  ctx.fillRect(px - 6 * s, py - 20 * s, 12 * s, 12 * s);
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(px - 6.5 * s, py - 22 * s, 13 * s, 4.5 * s);
  // Eyes
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(px - 3 * s, py - 15 * s, 2 * s, 2.5 * s);
  ctx.fillRect(px + 2 * s, py - 15 * s, 2 * s, 2.5 * s);

  // Subtle vignette
  const vig = ctx.createLinearGradient(0, height * 0.65, 0, height);
  vig.addColorStop(0, 'rgba(5, 13, 33, 0)');
  vig.addColorStop(1, 'rgba(5, 13, 33, 0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, height * 0.65, width, height * 0.35);

  return canvas.toDataURL('image/png');
}
