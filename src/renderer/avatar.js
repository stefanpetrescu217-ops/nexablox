import * as THREE from 'three';

export const DEFAULT_AVATAR = {
  skinColor: '#f1c27d',
  torsoColor: '#1d4ed8',
  armColor: '#1d4ed8',
  legColor: '#0f172a',
  hat: 'hair',
  hatColor: '#1f2937',
  face: 'smile',
  accessory: 'none',
  accessoryColor: '#38bdf8',
  scale: 1
};

export const AVATAR_PRESETS = {
  classic: {
    skinColor: '#f1c27d',
    torsoColor: '#1d4ed8',
    armColor: '#1d4ed8',
    legColor: '#0f172a',
    hat: 'hair',
    hatColor: '#1f2937',
    face: 'smile',
    accessory: 'backpack',
    accessoryColor: '#334155',
    scale: 1
  },
  cyber: {
    skinColor: '#cbd5e1',
    torsoColor: '#0f172a',
    armColor: '#38bdf8',
    legColor: '#1e293b',
    hat: 'cap',
    hatColor: '#38bdf8',
    face: 'robot',
    accessory: 'wings',
    accessoryColor: '#38bdf8',
    scale: 1.05
  },
  king: {
    skinColor: '#fed7aa',
    torsoColor: '#7c3aed',
    armColor: '#6d28d9',
    legColor: '#1e1b4b',
    hat: 'crown',
    hatColor: '#facc15',
    face: 'cool',
    accessory: 'cape',
    accessoryColor: '#dc2626',
    scale: 1.08
  },
  demon: {
    skinColor: '#fca5a5',
    torsoColor: '#991b1b',
    armColor: '#7f1d1d',
    legColor: '#0f172a',
    hat: 'horns',
    hatColor: '#111827',
    face: 'visor',
    accessory: 'wings',
    accessoryColor: '#ef4444',
    scale: 1.02
  },
  angel: {
    skinColor: '#fef3c7',
    torsoColor: '#f8fafc',
    armColor: '#e2e8f0',
    legColor: '#94a3b8',
    hat: 'halo',
    hatColor: '#fde047',
    face: 'smile',
    accessory: 'wings',
    accessoryColor: '#f8fafc',
    scale: 1
  }
};

export function normalizeAvatarConfig(raw, fallbackTorso = '#1d4ed8') {
  const src = raw && typeof raw === 'object' ? raw : {};
  const hex = (v, fb) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fb);
  const hats = ['none', 'hair', 'cap', 'tophat', 'crown', 'halo', 'horns'];
  const faces = ['visor', 'smile', 'cool', 'robot'];
  const accessories = ['none', 'backpack', 'wings', 'cape'];
  const scaleNum = Number(src.scale);
  return {
    skinColor: hex(src.skinColor, DEFAULT_AVATAR.skinColor),
    torsoColor: hex(src.torsoColor, fallbackTorso),
    armColor: hex(src.armColor, fallbackTorso),
    legColor: hex(src.legColor, DEFAULT_AVATAR.legColor),
    hat: hats.includes(src.hat) ? src.hat : DEFAULT_AVATAR.hat,
    hatColor: hex(src.hatColor, DEFAULT_AVATAR.hatColor),
    face: faces.includes(src.face) ? src.face : DEFAULT_AVATAR.face,
    accessory: accessories.includes(src.accessory) ? src.accessory : DEFAULT_AVATAR.accessory,
    accessoryColor: hex(src.accessoryColor, DEFAULT_AVATAR.accessoryColor),
    scale: Number.isFinite(scaleNum) ? Math.max(0.75, Math.min(1.35, scaleNum)) : 1
  };
}

function createNameTag(name, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(5, 13, 33, 0.82)';
  ctx.beginPath();
  ctx.roundRect(16, 12, 224, 40, 12);
  ctx.fill();

  ctx.strokeStyle = colorHex || '#38bdf8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = 'bold 22px Segoe UI, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(name || 'Player').slice(0, 18), 128, 33);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

function createFaceTexture(faceType, skinColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 256, 256);

  // Center face features onto the front ~110° arc of the cylinder (u = 0.5)
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(0.48, 0.82);
  ctx.translate(-128, -128);

  // Subtle cheek shading for depth
  ctx.fillStyle = 'rgba(225, 120, 100, 0.12)';
  ctx.beginPath();
  ctx.arc(54, 150, 22, 0, Math.PI * 2);
  ctx.arc(202, 150, 22, 0, Math.PI * 2);
  ctx.fill();

  if (faceType === 'smile') {
    // Eyebrows
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, 74);
    ctx.quadraticCurveTo(84, 64, 104, 74);
    ctx.moveTo(152, 74);
    ctx.quadraticCurveTo(172, 64, 196, 74);
    ctx.stroke();

    // Eyes with iris + white highlight
    for (const ex of [82, 174]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 104, 18, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.arc(ex, 106, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex, 106, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, 100, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle nose & warm smile
    ctx.fillStyle = 'rgba(120, 60, 40, 0.25)';
    ctx.beginPath();
    ctx.arc(128, 138, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3f1d1d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 154, 34, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else if (faceType === 'cool') {
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.roundRect(30, 76, 86, 48, 10);
    ctx.roundRect(140, 76, 86, 48, 10);
    ctx.fill();
    ctx.fillRect(110, 92, 36, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(42, 86, 30, 8);
    ctx.fillRect(152, 86, 30, 8);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(92, 174);
    ctx.quadraticCurveTo(132, 190, 172, 162);
    ctx.stroke();
  } else if (faceType === 'robot') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(28, 68, 200, 68, 14);
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(48, 86, 56, 28);
    ctx.fillRect(152, 86, 56, 28);
    ctx.fillStyle = '#334155';
    ctx.fillRect(68, 168, 120, 24);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(32, 76, 192, 54, 14);
    ctx.fill();
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(50, 88, 64, 12);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHat(hatType, hatColor) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.48, metalness: 0.08 });

  if (hatType === 'hair') {
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mat
    );
    hairTop.position.set(0, -0.06, 0.01);
    const hairBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.36, 16, 1, false, -Math.PI * 0.5, Math.PI),
      mat
    );
    hairBack.position.set(0, -0.22, 0.02);
    const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 6, 10), mat);
    fringe.rotation.z = Math.PI / 2;
    fringe.position.set(0, 0.02, -0.29);
    group.add(hairTop, hairBack, fringe);
  } else if (hatType === 'cap') {
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.68), mat);
    dome.position.y = 0.11;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.38), mat);
    brim.position.set(0, 0.03, -0.44);
    group.add(dome, brim);
  } else if (hatType === 'tophat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.06, 20), mat);
    brim.position.y = 0.03;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.5, 20), mat);
    top.position.y = 0.28;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.385, 0.385, 0.08, 20),
      new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.4, roughness: 0.3 })
    );
    band.position.y = 0.1;
    group.add(brim, top, band);
  } else if (hatType === 'crown') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: hatColor,
      metalness: 0.72,
      roughness: 0.22,
      emissive: hatColor,
      emissiveIntensity: 0.18
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.15, 0.66), goldMat);
    base.position.y = 0.08;
    group.add(base);
    const spikeGeo = new THREE.ConeGeometry(0.11, 0.28, 4);
    for (const [sx, sz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) {
      const sp = new THREE.Mesh(spikeGeo, goldMat);
      sp.position.set(sx, 0.26, sz);
      group.add(sp);
    }
  } else if (hatType === 'halo') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.06, 12, 28),
      new THREE.MeshStandardMaterial({ color: hatColor, emissive: hatColor, emissiveIntensity: 0.75 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.28;
    group.add(halo);
  } else if (hatType === 'horns') {
    const hornGeo = new THREE.ConeGeometry(0.11, 0.42, 10);
    const l = new THREE.Mesh(hornGeo, mat);
    l.position.set(-0.25, 0.2, 0);
    l.rotation.z = 0.35;
    const r = new THREE.Mesh(hornGeo, mat);
    r.position.set(0.25, 0.2, 0);
    r.rotation.z = -0.35;
    group.add(l, r);
  }

  return group;
}

function buildAccessory(accType, accColor) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: accColor, roughness: 0.45, metalness: 0.12 });

  if (accType === 'backpack') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.76, 0.34), mat);
    pack.position.set(0, 1.42, 0.4);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.3, 0.12),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 })
    );
    pocket.position.set(0, 1.28, 0.59);
    group.add(pack, pocket);
  } else if (accType === 'wings') {
    const wingGeo = new THREE.BoxGeometry(0.85, 0.55, 0.08);
    const lw = new THREE.Mesh(wingGeo, mat);
    lw.position.set(-0.62, 1.55, 0.34);
    lw.rotation.y = 0.35;
    lw.rotation.z = 0.25;
    const rw = new THREE.Mesh(wingGeo, mat);
    rw.position.set(0.62, 1.55, 0.34);
    rw.rotation.y = -0.35;
    rw.rotation.z = -0.25;
    group.add(lw, rw);
  } else if (accType === 'cape') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, 0.08), mat);
    cape.position.set(0, 1.18, 0.32);
    cape.rotation.x = 0.14;
    group.add(cape);
  }

  return group;
}

export function createAvatar({ name, color = '#1d4ed8', avatar = null, showNameTag = true, hasBlaster = false }) {
  const cfg = normalizeAvatarConfig(avatar, color);
  const root = new THREE.Group();

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = -1.15;
  bodyGroup.scale.setScalar(cfg.scale);
  root.add(bodyGroup);

  const torsoMat = new THREE.MeshStandardMaterial({ color: cfg.torsoColor, roughness: 0.48, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor, roughness: 0.58 });
  const armMat = new THREE.MeshStandardMaterial({ color: cfg.armColor, roughness: 0.52 });
  const legMat = new THREE.MeshStandardMaterial({ color: cfg.legColor, roughness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.25 });

  // Rounded Capsule Torso + zipper + belt
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.38, 8, 16), torsoMat);
  torso.scale.set(1.1, 1.0, 0.65);
  torso.position.y = 1.42;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  const zipper = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.03, 0.65, 4, 8),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.3 })
  );
  zipper.position.set(0, 1.44, -0.27);
  bodyGroup.add(zipper);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.11, 18), trimMat);
  belt.scale.set(1.0, 1.0, 0.66);
  belt.position.y = 0.96;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.12, 0.05),
    new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.7, roughness: 0.22 })
  );
  buckle.position.set(0, 0.96, -0.31);
  bodyGroup.add(buckle);

  // Neck + Smooth Cylinder/Sphere Rounded Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 16), skinMat);
  neck.position.y = 1.94;
  bodyGroup.add(neck);

  const faceTex = createFaceTexture(cfg.face, cfg.skinColor);
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.46, 24),
    [
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.52 }),
      skinMat,
      skinMat
    ]
  );
  head.position.y = 2.26;
  head.castShadow = true;
  const headCapTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    skinMat
  );
  headCapTop.scale.y = 0.45;
  headCapTop.position.y = 2.49;
  const headCapBot = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    skinMat
  );
  headCapBot.scale.y = 0.35;
  headCapBot.position.y = 2.03;
  bodyGroup.add(head, headCapTop, headCapBot);

  if (cfg.hat !== 'none') {
    const hatGroup = buildHat(cfg.hat, cfg.hatColor);
    hatGroup.position.y = 2.57;
    bodyGroup.add(hatGroup);
  }

  if (cfg.accessory !== 'none') {
    const accGroup = buildAccessory(cfg.accessory, cfg.accessoryColor);
    bodyGroup.add(accGroup);
  }

  // Rounded Capsule Arms with Sphere Hands
  const sleeveGeo = new THREE.CapsuleGeometry(0.16, 0.44, 6, 14);
  sleeveGeo.translate(0, -0.34, 0);
  const handGeo = new THREE.SphereGeometry(0.15, 14, 12);
  handGeo.translate(0, -0.78, 0);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.66, 1.87, 0);
  const lSleeve = new THREE.Mesh(sleeveGeo, armMat);
  const lHand = new THREE.Mesh(handGeo, skinMat);
  lSleeve.castShadow = true;
  lHand.castShadow = true;
  leftArm.add(lSleeve, lHand);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.66, 1.87, 0);
  const rSleeve = new THREE.Mesh(sleeveGeo, armMat);
  const rHand = new THREE.Mesh(handGeo, skinMat);
  rSleeve.castShadow = true;
  rHand.castShadow = true;
  rightArm.add(rSleeve, rHand);

  if (hasBlaster) {
    const rifle = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75, roughness: 0.25 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.85, roughness: 0.2 });
    const accentMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 0.8 });

    // Receiver + stock
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.72), steelMat);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.34), barrelMat);
    stock.position.set(0, -0.04, 0.42);
    // Long sniper barrel + muzzle brake
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.05, 12), barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.82);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.14, 12), steelMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.03, -1.36);
    // Sniper scope + glowing cyan lens
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.44, 14), barrelMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.15, -0.08);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 14), accentMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.15, -0.31);
    // Magazine + bipod
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.14), barrelMat);
    mag.position.set(0, -0.16, -0.14);
    mag.rotation.x = 0.18;

    rifle.add(receiver, stock, barrel, muzzle, scope, lens, mag);
    rifle.position.set(0, -0.8, -0.25);
    rightArm.add(rifle);
  }
  bodyGroup.add(rightArm);

  // Rounded Capsule Legs with rounded sneakers
  const legGeo = new THREE.CapsuleGeometry(0.18, 0.46, 6, 14);
  legGeo.translate(0, -0.36, 0);
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });

  for (const [isLeft, xPos] of [[true, -0.23], [false, 0.23]]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(xPos, 0.9, 0);
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.14, 6, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.77, -0.04);
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 16), soleMat);
    sole.scale.set(1, 1, 1.25);
    sole.position.set(0, -0.87, -0.04);
    leg.add(shoe, sole);
    bodyGroup.add(leg);
    if (isLeft) var leftLeg = leg;
    else var rightLeg = leg;
  }

  if (showNameTag) {
    const nameTag = createNameTag(name, cfg.torsoColor);
    nameTag.position.set(0, -1.15 + 3.25 * cfg.scale, 0);
    root.add(nameTag);
  }

  return {
    root,
    bodyGroup,
    parts: { leftArm, rightArm, leftLeg, rightLeg, head, torso },
    hasBlaster,
    animPhase: 0,
    targetPos: new THREE.Vector3(),
    targetRotY: 0,
    animState: 'idle'
  };
}

export function disposeAvatar(avatar) {
  if (!avatar || !avatar.root) return;
  avatar.root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
}

export function animateAvatar(avatar, animState, dt) {
  const { leftArm, rightArm, leftLeg, rightLeg } = avatar.parts;
  if (animState === 'walk' || animState === 'sprint') {
    const speed = animState === 'sprint' ? 14 : 9.5;
    avatar.animPhase += dt * speed;
    const swing = Math.sin(avatar.animPhase) * 0.75;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -swing * 0.85;
    rightArm.rotation.x = avatar.hasBlaster ? 1.25 : swing * 0.85;
  } else if (animState === 'jump') {
    leftArm.rotation.x = -2.2;
    rightArm.rotation.x = avatar.hasBlaster ? 1.25 : -2.2;
    leftLeg.rotation.x = 0.25;
    rightLeg.rotation.x = -0.25;
  } else {
    leftLeg.rotation.x *= 0.8;
    rightLeg.rotation.x *= 0.8;
    leftArm.rotation.x *= 0.8;
    rightArm.rotation.x = avatar.hasBlaster ? 1.25 : rightArm.rotation.x * 0.8;
  }
}
