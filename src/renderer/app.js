import * as THREE from 'three';
import {
  DEFAULT_AVATAR,
  normalizeAvatarConfig,
  createAvatar,
  disposeAvatar,
  animateAvatar
} from './avatar.js';
import { createAvatarStudio } from './avatarStudio.js';
import { stepPlayerPhysics, PLAYER_HALF_H } from './physics.js';
import { initTouchControls } from './touchControls.js';
import { sound } from './audio.js';
import { getBlockTexture, getBlockPBR } from './textures.js';
import { renderWorldThumbnailDataUrl } from './thumbnails.js';

const AVATAR_STORAGE_KEY = 'bloxforge_avatar_v1';
const SERVER_STORAGE_KEY = 'bloxforge_server_url_v1';
const RECENT_STORAGE_KEY = 'nexablox_recent_v1';

function getRecentWorldIds() {
  try {
    const arr = JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) || '[]');
    if (!Array.isArray(arr)) return [];
    return [...new Set(arr.map((id) => String(id).replace(/-lv\d+$/i, '')))];
  } catch {
    return [];
  }
}

function recordRecentWorld(worldId) {
  if (!worldId) return;
  const baseId = String(worldId).replace(/-lv\d+$/i, '');
  try {
    const next = [baseId, ...getRecentWorldIds().filter((id) => id !== baseId)].slice(0, 6);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function loadSavedAvatar() {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    return raw ? normalizeAvatarConfig(JSON.parse(raw)) : { ...DEFAULT_AVATAR };
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

function saveAvatarLocal(cfg) {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

// --- DOM Elements ---
const el = {
  hubView: document.getElementById('hub-view'),
  gameView: document.getElementById('game-view'),
  playerName: document.getElementById('player-name'),
  playerColor: document.getElementById('player-color'),
  serverUrl: document.getElementById('server-url'),
  refreshWorldsBtn: document.getElementById('refresh-worlds-btn'),
  openCreateModalBtn: document.getElementById('open-create-modal-btn'),
  hubInstallBtn: document.getElementById('hub-install-btn'),
  installModal: document.getElementById('install-modal'),
  installCloseBtn: document.getElementById('install-close-btn'),
  installLinksList: document.getElementById('install-links-list'),
  pwaPromptBtn: document.getElementById('pwa-prompt-btn'),
  hubSecondWindowBtn: document.getElementById('hub-second-window-btn'),
  hubAvatarBtn: document.getElementById('hub-avatar-btn'),
  hubFriendsBtn: document.getElementById('hub-friends-btn'),
  friendsBadge: document.getElementById('friends-badge'),
  friendsStrip: document.getElementById('friends-strip'),
  friendsManageBtn: document.getElementById('friends-manage-btn'),
  friendsModal: document.getElementById('friends-modal'),
  friendsCloseBtn: document.getElementById('friends-close-btn'),
  friendAddInput: document.getElementById('friend-add-input'),
  friendAddSendBtn: document.getElementById('friend-add-send-btn'),
  friendsModalBody: document.getElementById('friends-modal-body'),
  hubStudioBtn: document.getElementById('hub-studio-btn'),
  hubApprovalsBtn: document.getElementById('hub-approvals-btn'),
  approvalsBadge: document.getElementById('approvals-badge'),
  approvalsModal: document.getElementById('approvals-modal'),
  approvalsCloseBtn: document.getElementById('approvals-close-btn'),
  approvalsList: document.getElementById('approvals-list'),
  gameAvatarBtn: document.getElementById('game-avatar-btn'),
  submitWorldBtn: document.getElementById('submit-world-btn'),
  lanInfo: document.getElementById('lan-info'),
  hubStatus: document.getElementById('hub-status'),
  worldsGrid: document.getElementById('worlds-grid'),
  continueSection: document.getElementById('continue-section'),
  continueGrid: document.getElementById('continue-grid'),
  genreFilterBtns: Array.from(document.querySelectorAll('#genre-filters .filter-pill')),
  detailModal: document.getElementById('game-detail-modal'),
  detailHero: document.getElementById('detail-hero'),
  detailCloseBtn: document.getElementById('detail-close-btn'),
  detailGenre: document.getElementById('detail-genre'),
  detailTitle: document.getElementById('detail-title'),
  detailCreator: document.getElementById('detail-creator'),
  detailPlayBtn: document.getElementById('detail-play-btn'),
  detailStudioBtn: document.getElementById('detail-studio-btn'),
  detailPlayers: document.getElementById('detail-players'),
  detailParts: document.getElementById('detail-parts'),
  detailMode: document.getElementById('detail-mode'),
  detailLevelsGrid: document.getElementById('detail-levels-grid'),
  detailDesc: document.getElementById('detail-desc'),
  cardContextMenu: document.getElementById('card-context-menu'),
  ctxPlayBtn: document.getElementById('ctx-play-btn'),
  ctxStudioBtn: document.getElementById('ctx-studio-btn'),
  ctxDeleteBtn: document.getElementById('ctx-delete-btn'),
  studioAiInput: document.getElementById('studio-ai-input'),
  studioAiBtn: document.getElementById('studio-ai-btn'),
  robloxScanText: document.getElementById('roblox-scan-text'),
  scanRobloxBtn: document.getElementById('scan-roblox-btn'),
  launchRobloxPlayerBtn: document.getElementById('launch-roblox-player-btn'),
  launchRobloxStudioBtn: document.getElementById('launch-roblox-studio-btn'),

  createModal: document.getElementById('create-modal'),
  newWorldName: document.getElementById('new-world-name'),
  newWorldDesc: document.getElementById('new-world-desc'),
  newWorldMode: document.getElementById('new-world-mode'),
  newWorldColor: document.getElementById('new-world-color'),
  cancelCreateBtn: document.getElementById('cancel-create-btn'),
  confirmCreateBtn: document.getElementById('confirm-create-btn'),

  rivalsHud: document.getElementById('rivals-hud'),
  hpBarFill: document.getElementById('hp-bar-fill'),
  hpBarText: document.getElementById('hp-bar-text'),
  rivalsStats: document.getElementById('rivals-stats'),
  coinHud: document.getElementById('coin-hud'),
  coinScore: document.getElementById('coin-score'),
  speedrunHud: document.getElementById('speedrun-hud'),
  speedrunTime: document.getElementById('speedrun-time'),
  speedrunBest: document.getElementById('speedrun-best'),
  iqHud: document.getElementById('iq-hud'),
  iqScoreBadge: document.getElementById('iq-score-badge'),
  iqProgress: document.getElementById('iq-progress'),
  iqQuestion: document.getElementById('iq-question'),
  iqOptions: document.getElementById('iq-options'),
  crosshair: document.getElementById('crosshair'),
  sniperScope: document.getElementById('sniper-scope'),

  viewport: document.getElementById('viewport'),
  backHubBtn: document.getElementById('back-hub-btn'),
  currentWorldTitle: document.getElementById('current-world-title'),
  currentLevelBadge: document.getElementById('current-level-badge'),
  onlineCountBadge: document.getElementById('online-count-badge'),
  levelCompleteOverlay: document.getElementById('level-complete-overlay'),
  levelCompleteTitle: document.getElementById('level-complete-title'),
  levelCompleteSub: document.getElementById('level-complete-sub'),
  nextLevelBtn: document.getElementById('next-level-btn'),
  replayLevelBtn: document.getElementById('replay-level-btn'),
  hubLevelBtn: document.getElementById('hub-level-btn'),
  spawnSecondPlayerBtn: document.getElementById('spawn-second-player-btn'),
  modePlayBtn: document.getElementById('mode-play-btn'),
  modeStudioBtn: document.getElementById('mode-studio-btn'),
  saveWorldBtn: document.getElementById('save-world-btn'),
  respawnBtn: document.getElementById('respawn-btn'),
  fullscreenBtn: document.getElementById('fullscreen-btn'),
  soundToggleBtn: document.getElementById('sound-toggle-btn'),

  studioToolbox: document.getElementById('studio-toolbox'),
  studioInspector: document.getElementById('studio-inspector'),
  toolSelectBtn: document.getElementById('tool-select-btn'),
  toolPlaceBtn: document.getElementById('tool-place-btn'),
  presetBtns: Array.from(document.querySelectorAll('.preset-btn')),

  inspectorEmpty: document.getElementById('inspector-empty'),
  inspectorForm: document.getElementById('inspector-form'),
  inspName: document.getElementById('insp-name'),
  inspType: document.getElementById('insp-type'),
  inspColor: document.getElementById('insp-color'),
  inspPx: document.getElementById('insp-px'),
  inspPy: document.getElementById('insp-py'),
  inspPz: document.getElementById('insp-pz'),
  inspSx: document.getElementById('insp-sx'),
  inspSy: document.getElementById('insp-sy'),
  inspSz: document.getElementById('insp-sz'),
  inspSpin: document.getElementById('insp-spin'),
  inspDupBtn: document.getElementById('insp-dup-btn'),
  inspDelBtn: document.getElementById('insp-del-btn'),

  playerList: document.getElementById('player-list'),
  chatMessages: document.getElementById('chat-messages'),
  chatForm: document.getElementById('chat-form'),
  chatInput: document.getElementById('chat-input'),
  toast: document.getElementById('toast')
};

// --- Helpers ---
function getDefaultWsUrl() {
  if (typeof window !== 'undefined' && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
    const proto = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    return `${proto}${window.location.host}`;
  }
  return 'ws://127.0.0.1:3000';
}

function getServerWsUrl() {
  return (el.serverUrl && el.serverUrl.value.trim()) || getDefaultWsUrl();
}

function wsToHttpUrl(wsUrl) {
  return wsUrl.replace(/^ws(s?):\/\//i, 'http$1://').replace(/\/$/, '');
}

function showToast(text, duration = 2600) {
  el.toast.textContent = text;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add('hidden'), duration);
}

function isTypingFocused() {
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function randomNiceColor() {
  const palette = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
  return palette[Math.floor(Math.random() * palette.length)];
}

// --- App State ---
const state = {
  ws: null,
  playerId: null,
  isAdmin: false,
  world: null,
  mode: 'play', // 'play' | 'studio'
  studioTool: 'select', // 'select' | 'place'
  placePreset: { type: 'normal', color: '#3b82f6', size: [3, 2, 3] },
  selectedBlockId: null,
  blocks: [],
  blockMeshes: new Map(), // id -> THREE.Mesh
  remotePlayers: new Map(), // id -> { info, avatar }
  rivalsBots: new Map(), // id -> bot state (exclusively for Blox Rivals when no real players are online)
  localAvatar: null,
  avatarConfig: loadSavedAvatar(),
  hp: 100,
  kills: 0,
  deaths: 0,
  score: 0,
  lastShotAt: 0,
  scoped: false,
  speedrunStart: 0,
  speedrunBest: Number(localStorage.getItem('nexablox_speedrun_best') || 0),
  iqIndex: 0,
  iqScore: 85,
  lasers: [],
  coins: [],
  physics: {
    pos: [0, 3, 0],
    velY: 0,
    rotY: 0,
    grounded: false,
    anim: 'idle'
  },
  goalCooldown: 0,
  transitioningLevel: false,
  input: {
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
    sprint: false
  },
  camera: {
    yaw: 0,
    pitch: 0.38,
    distance: 11,
    dragging: false,
    lastX: 0,
    lastY: 0,
    movedWhileDrag: false
  },
  lastNetSend: 0
};

// --- Three.js Setup ---
const renderer = new THREE.WebGLRenderer({ canvas: el.viewport, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#87ceeb');
scene.fog = new THREE.FogExp2('#87ceeb', 0.0052);

const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 1200);

// Procedural Image-Based Lighting (IBL) for realistic PBR reflections
(function setupEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#475569');
  const skyDomeEnv = new THREE.Mesh(
    new THREE.SphereGeometry(28, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', side: THREE.BackSide })
  );
  envScene.add(skyDomeEnv);
  const horizonBandEnv = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 7, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', side: THREE.BackSide })
  );
  horizonBandEnv.position.y = 1.5;
  envScene.add(horizonBandEnv);
  const sunDiscEnv = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: '#fffbeb' })
  );
  sunDiscEnv.position.set(14, 18, -14);
  envScene.add(sunDiscEnv);
  const groundBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshBasicMaterial({ color: '#0f172a', side: THREE.DoubleSide })
  );
  groundBounce.rotation.x = Math.PI / 2;
  groundBounce.position.y = -6;
  envScene.add(groundBounce);
  scene.environment = pmrem.fromScene(envScene, 0.03).texture;
  pmrem.dispose();
})();

// Sky gradient dome + Rayleigh horizon & night starfield shader
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color('#1d4ed8') },
    bottomColor: { value: new THREE.Color('#bae6fd') },
    sunDir: { value: new THREE.Vector3(60, 95, -80).normalize() },
    isNight: { value: 0.0 },
    uTime: { value: 0.0 }
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    uniform vec3 sunDir;
    uniform float isNight;
    uniform float uTime;
    varying vec3 vWorldPos;

    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y * 1.35, 0.0, 1.0);
      vec3 col = mix(bottomColor, topColor, pow(h, 0.65));

      // Daytime solar atmospheric scatter glow
      float sunAmt = max(dot(dir, sunDir), 0.0);
      col += mix(vec3(1.0, 0.88, 0.62), vec3(0.15, 0.25, 0.55), isNight) * pow(sunAmt, 14.0) * 0.45 * (1.0 - isNight * 0.75);

      // Night twinkling starfield
      if (isNight > 0.1 && dir.y > 0.03) {
        vec3 grid = floor(dir * 220.0);
        float rnd = hash31(grid);
        if (rnd > 0.992) {
          float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + rnd * 120.0);
          col += vec3(0.85, 0.93, 1.0) * twinkle * smoothstep(0.03, 0.25, dir.y) * isNight;
        }
      }

      gl_FragColor = vec4(col, 1.0);
    }
  `
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(650, 32, 20), skyMat);
scene.add(skyDome);

const horizonGroup = new THREE.Group();
const mtnFarMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.95, metalness: 0.05, flatShading: true });
const mtnNearMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9, metalness: 0.08, flatShading: true });
for (let i = 0; i < 24; i++) {
  const angle = (i / 24) * Math.PI * 2;
  const distM = 148 + (i % 3) * 16;
  const hM = 28 + (i % 5) * 11;
  const mtn = new THREE.Mesh(new THREE.ConeGeometry(22 + (i % 4) * 6, hM, 7), i % 2 === 0 ? mtnFarMat : mtnNearMat);
  mtn.position.set(Math.cos(angle) * distM, hM / 2 - 5, Math.sin(angle) * distM);
  mtn.rotation.y = i * 0.7;
  horizonGroup.add(mtn);
}
scene.add(horizonGroup);

const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x1e293b, 1.05);
scene.add(hemiLight);

const isMobileGpu = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
dirLight.position.set(35, 65, 30);
dirLight.castShadow = true;
const shadowRes = isMobileGpu ? 2048 : 4096;
dirLight.shadow.mapSize.set(shadowRes, shadowRes);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 220;
const d = 48;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0003;
dirLight.shadow.normalBias = 0.025;
dirLight.shadow.radius = 2.5;
scene.add(dirLight);
scene.add(dirLight.target);

// Cool atmospheric rim light for crisp 3D depth separation on avatars & blocks
const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.58);
rimLight.position.set(-45, 32, -50);
scene.add(rimLight);

// Sun with soft glowing atmospheric corona
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(5, 24, 24),
  new THREE.MeshBasicMaterial({ color: '#fef9c3' })
);
sunMesh.position.set(60, 95, -80);
const sunHalo = new THREE.Mesh(
  new THREE.SphereGeometry(10.5, 20, 20),
  new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.22, depthWrite: false })
);
sunMesh.add(sunHalo);
scene.add(sunMesh);

const cloudGroup = new THREE.Group();
const cloudMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.95, transparent: true, opacity: 0.88 });
const puffGeo = new THREE.IcosahedronGeometry(3.2, 1);
for (let i = 0; i < 12; i++) {
  const cluster = new THREE.Group();
  for (let p = 0; p < 3; p++) {
    const puff = new THREE.Mesh(puffGeo, cloudMat);
    puff.position.set((p - 1) * 2.8, p === 1 ? 0.9 : 0, (p % 2) * 1.1);
    puff.scale.set(1.2 + (p === 1 ? 0.35 : 0), 0.65, 1.0);
    cluster.add(puff);
  }
  cluster.position.set(-85 + i * 16, 38 + (i % 4) * 5, -60 + ((i * 23) % 110));
  cloudGroup.add(cluster);
}
scene.add(cloudGroup);

// Atmospheric floating particles (dust motes / embers)
const PARTICLE_COUNT = 180;
const particleGeo = new THREE.BufferGeometry();
const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
for (let i = 0; i < PARTICLE_COUNT; i++) {
  particlePositions[i * 3] = (Math.random() - 0.5) * 48;
  particlePositions[i * 3 + 1] = Math.random() * 14 + 0.4;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particleMat = new THREE.PointsMaterial({
  color: '#bae6fd',
  size: 0.22,
  transparent: true,
  opacity: 0.65,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const ambientParticles = new THREE.Points(particleGeo, particleMat);
scene.add(ambientParticles);

// Crisp ground contact shadow under local player for accurate depth perception
const contactShadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.62, 24),
  new THREE.MeshBasicMaterial({ color: '#020617', transparent: true, opacity: 0.38, depthWrite: false })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.visible = false;
scene.add(contactShadow);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const worldLightsGroup = new THREE.Group();
scene.add(worldLightsGroup);
const animatedGlowMeshes = [];

const playersGroup = new THREE.Group();
scene.add(playersGroup);

// Selection outline mesh
const selectionBox = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  new THREE.LineBasicMaterial({ color: '#fde047' })
);
selectionBox.visible = false;
scene.add(selectionBox);

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function resizeViewport() {
  const w = el.gameView.clientWidth || window.innerWidth;
  const h = el.gameView.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resizeViewport);

// --- World Block Mesh Management ---
function makeBlockMaterial(block) {
  const pbr = getBlockPBR(block);
  const nameLower = String(block.name || '').toLowerCase();
  const isGlossy =
    block.type === 'goal' ||
    block.type === 'bounce' ||
    block.type === 'spawn' ||
    nameLower.includes('ice') ||
    nameLower.includes('neon') ||
    nameLower.includes('crystal');
  const opts = {
    color: block.color || '#3b82f6',
    map: pbr.map,
    bumpMap: pbr.bumpMap,
    bumpScale: pbr.bumpScale * 1.25,
    roughness: pbr.roughness,
    metalness: pbr.metalness,
    envMapIntensity: 1.28,
    clearcoat: isGlossy ? 0.65 : 0.08,
    clearcoatRoughness: isGlossy ? 0.18 : 0.55
  };
  if (block.type === 'hazard') {
    opts.emissive = nameLower.includes('laser') ? '#ef4444' : '#991b1b';
    opts.emissiveIntensity = nameLower.includes('laser') ? 1.25 : 0.78;
  } else if (block.type === 'bounce') {
    opts.emissive = '#ca8a04';
    opts.emissiveIntensity = 0.48;
  } else if (block.type === 'goal') {
    opts.emissive = '#d97706';
    opts.emissiveIntensity = 0.58;
  } else if (block.type === 'spawn') {
    opts.emissive = '#0284c7';
    opts.emissiveIntensity = 0.34;
  }
  return new THREE.MeshPhysicalMaterial(opts);
}

function disposeMeshTree(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

function refreshWorldAccentLights() {
  while (worldLightsGroup.children.length > 0) {
    worldLightsGroup.remove(worldLightsGroup.children[0]);
  }
  const candidates = state.blocks.filter(
    (b) => b.type === 'hazard' || b.type === 'goal' || b.type === 'bounce'
  );
  const maxLights = 6;
  for (let i = 0; i < Math.min(maxLights, candidates.length); i++) {
    const b = candidates[i];
    const color = b.type === 'hazard' ? '#ef4444' : b.type === 'goal' ? '#fbbf24' : '#fde047';
    const light = new THREE.PointLight(color, b.type === 'hazard' ? 2.2 : 1.6, 22, 1.6);
    light.position.set(b.pos[0], b.pos[1] + b.size[1] / 2 + 1.2, b.pos[2]);
    worldLightsGroup.add(light);
  }
}

function addOrReplaceBlockMesh(block) {
  const existing = state.blockMeshes.get(block.id);
  if (existing) {
    worldGroup.remove(existing);
    const idx = animatedGlowMeshes.findIndex((g) => g.parentMesh === existing);
    if (idx !== -1) animatedGlowMeshes.splice(idx, 1);
    disposeMeshTree(existing);
  }
  const geo = new THREE.BoxGeometry(block.size[0], block.size[1], block.size[2]);
  const mat = makeBlockMaterial(block);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(block.pos[0], block.pos[1], block.pos[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.blockId = block.id;

  const nameLower = String(block.name || '').toLowerCase();
  if (block.type === 'hazard' && nameLower.includes('laser')) {
    const glowGeo = new THREE.BoxGeometry(block.size[0] + 0.16, block.size[1] + 0.34, block.size[2] + 0.34);
    const glowMat = new THREE.MeshBasicMaterial({
      color: '#ff4d6d',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    mesh.add(glowMesh);
    animatedGlowMeshes.push({ parentMesh: mesh, glowMesh, baseOpacity: 0.28, speed: 5.5 });

    // Metallic emitter caps on both ends of laser beam
    const capGeo = new THREE.BoxGeometry(0.45, block.size[1] + 0.4, block.size[2] + 0.45);
    const capMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.85, roughness: 0.25 });
    const leftCap = new THREE.Mesh(capGeo, capMat);
    leftCap.position.x = -block.size[0] / 2;
    const rightCap = new THREE.Mesh(capGeo, capMat);
    rightCap.position.x = block.size[0] / 2;
    mesh.add(leftCap, rightCap);
  } else if (block.type === 'goal' || block.type === 'bounce') {
    const glowColor = block.type === 'goal' ? '#fbbf24' : '#fde047';
    const auraGeo = new THREE.BoxGeometry(block.size[0] + 0.25, block.size[1] + 0.25, block.size[2] + 0.25);
    const auraMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    mesh.add(auraMesh);
    animatedGlowMeshes.push({ parentMesh: mesh, glowMesh: auraMesh, baseOpacity: 0.18, speed: 3.2 });
  }

  worldGroup.add(mesh);
  state.blockMeshes.set(block.id, mesh);
}

function fitHorizonToWorld(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    horizonGroup.position.set(0, 0, 0);
    horizonGroup.scale.set(1, 1, 1);
    return;
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const b of blocks) {
    const hx = (b.size?.[0] || 0) / 2;
    const hz = (b.size?.[2] || 0) / 2;
    minX = Math.min(minX, b.pos[0] - hx);
    maxX = Math.max(maxX, b.pos[0] + hx);
    minZ = Math.min(minZ, b.pos[2] - hz);
    maxZ = Math.max(maxZ, b.pos[2] + hz);
  }
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const radius = Math.hypot((maxX - minX) / 2, (maxZ - minZ) / 2);
  // Inner mountain ring edge starts near ~108 units from horizonGroup center (148 - max cone radius 40)
  const scaleXZ = Math.max(1, (radius + 110) / 108);
  const scaleY = Math.min(2.2, 1 + (scaleXZ - 1) * 0.45);
  horizonGroup.position.set(cx, 0, cz);
  horizonGroup.scale.set(scaleXZ, scaleY, scaleXZ);
}

function rebuildAllBlocks(blocks) {
  for (const mesh of state.blockMeshes.values()) {
    worldGroup.remove(mesh);
    disposeMeshTree(mesh);
  }
  animatedGlowMeshes.length = 0;
  state.blockMeshes.clear();
  state.blocks = blocks.map((b) => ({ ...b }));
  for (const b of state.blocks) {
    addOrReplaceBlockMesh(b);
  }
  fitHorizonToWorld(state.blocks);
  refreshWorldAccentLights();
  updateSelectionOutline();
}

function updateSelectionOutline() {
  if (state.mode !== 'studio' || !state.selectedBlockId) {
    selectionBox.visible = false;
    return;
  }
  const b = state.blocks.find((x) => x.id === state.selectedBlockId);
  const mesh = state.blockMeshes.get(state.selectedBlockId);
  if (!b || !mesh) {
    selectionBox.visible = false;
    return;
  }
  selectionBox.visible = true;
  selectionBox.position.copy(mesh.position);
  selectionBox.rotation.copy(mesh.rotation);
  selectionBox.scale.set(b.size[0] + 0.08, b.size[1] + 0.08, b.size[2] + 0.08);
}

function findSpawnPoint() {
  const spawns = state.blocks.filter((b) => b.type === 'spawn');
  if (spawns.length > 0) {
    const spawn = spawns[Math.floor(Math.random() * spawns.length)];
    return [spawn.pos[0], spawn.pos[1] + spawn.size[1] / 2 + PLAYER_HALF_H + 0.4, spawn.pos[2]];
  }
  return [0, 4, 0];
}

function respawnLocalPlayer() {
  const sp = findSpawnPoint();
  state.physics.pos = [...sp];
  state.physics.velY = 0;
  state.physics.grounded = false;
}

// --- Studio Inspector ---
function refreshInspector() {
  const b = state.blocks.find((x) => x.id === state.selectedBlockId);
  if (!b) {
    el.inspectorEmpty.classList.remove('hidden');
    el.inspectorForm.classList.add('hidden');
    updateSelectionOutline();
    return;
  }
  el.inspectorEmpty.classList.add('hidden');
  el.inspectorForm.classList.remove('hidden');

  el.inspName.value = b.name || 'Part';
  el.inspType.value = b.type || 'normal';
  el.inspColor.value = b.color || '#3b82f6';
  el.inspPx.value = b.pos[0];
  el.inspPy.value = b.pos[1];
  el.inspPz.value = b.pos[2];
  el.inspSx.value = b.size[0];
  el.inspSy.value = b.size[1];
  el.inspSz.value = b.size[2];
  el.inspSpin.value = b.spin || 0;
  updateSelectionOutline();
}

function emitBlockPatch(patch) {
  if (!state.selectedBlockId || !state.ws) return;
  sendWS({
    type: 'block:update',
    id: state.selectedBlockId,
    patch
  });
}

function bindInspectorInputs() {
  el.inspName.addEventListener('change', () => emitBlockPatch({ name: el.inspName.value }));
  el.inspType.addEventListener('change', () => emitBlockPatch({ type: el.inspType.value }));
  el.inspColor.addEventListener('input', () => emitBlockPatch({ color: el.inspColor.value }));
  el.inspSpin.addEventListener('change', () => emitBlockPatch({ spin: Number(el.inspSpin.value) || 0 }));

  const sendPos = () =>
    emitBlockPatch({
      pos: [Number(el.inspPx.value) || 0, Number(el.inspPy.value) || 0, Number(el.inspPz.value) || 0]
    });
  [el.inspPx, el.inspPy, el.inspPz].forEach((inp) => inp.addEventListener('change', sendPos));

  const sendSize = () =>
    emitBlockPatch({
      size: [
        Math.max(0.2, Number(el.inspSx.value) || 1),
        Math.max(0.2, Number(el.inspSy.value) || 1),
        Math.max(0.2, Number(el.inspSz.value) || 1)
      ]
    });
  [el.inspSx, el.inspSy, el.inspSz].forEach((inp) => inp.addEventListener('change', sendSize));

  el.inspDupBtn.addEventListener('click', () => {
    const b = state.blocks.find((x) => x.id === state.selectedBlockId);
    if (!b) return;
    sendWS({
      type: 'block:add',
      block: {
        name: `${b.name}_Copy`,
        type: b.type,
        color: b.color,
        size: [...b.size],
        pos: [b.pos[0], b.pos[1] + b.size[1], b.pos[2]],
        spin: b.spin || 0
      }
    });
  });

  el.inspDelBtn.addEventListener('click', () => {
    if (!state.selectedBlockId) return;
    sendWS({ type: 'block:remove', id: state.selectedBlockId });
    state.selectedBlockId = null;
    refreshInspector();
  });
}
bindInspectorInputs();

// --- IQ Test 3D Challenge ---
const IQ_QUESTIONS = [
  { q: 'Ce numar urmeaza in sir: 5, 10, 15, 20, ...?', opts: ['24', '25', '30'], ans: 1 },
  { q: 'Ce NU se potriveste in lista: Mar, Banana, Bicicleta, Para?', opts: ['Bicicleta', 'Banana', 'Para'], ans: 0 },
  { q: 'Ana este mai inalta decat Vlad, iar Vlad este mai inalt decat Mihai. Cine este cel mai scund?', opts: ['Ana', 'Vlad', 'Mihai'], ans: 2 },
  { q: 'Ce numar urmeaza in sir: 2, 4, 8, 16, ...?', opts: ['20', '24', '32'], ans: 2 },
  { q: 'Ai 20 de bomboane. Dai 6 unui prieten si mananci 4. Cate iti raman?', opts: ['10', '12', '14'], ans: 0 },
  { q: 'Cate laturi au 2 triunghiuri impreuna?', opts: ['5', '6', '8'], ans: 1 },
  { q: 'Daca ieri a fost Marti, ce zi va fi MAINE?', opts: ['Miercuri', 'Joi', 'Vineri'], ans: 1 },
  { q: 'Un joc incepe la 10:15 si dureaza 30 de minute. La ce ora se termina?', opts: ['10:35', '11:15', '10:45'], ans: 2 }
];

const COLOR_CODE_PUZZLES = [
  { q: 'Codul seifului: Rosu, Albastru, Rosu, Albastru... Ce culoare urmeaza?', opts: ['Rosu', 'Verde', 'Galben'], ans: 0 },
  { q: 'Seiful cere: 2, 4, 6, 8, ... Ce cifra urmeaza?', opts: ['9', '10', '12'], ans: 1 },
  { q: 'Verde = 5, Albastru = 3. Cat face Verde + Verde + Albastru?', opts: ['11', '13', '15'], ans: 1 },
  { q: 'Cate culori primare exista in curcubeul de start: Rosu, Galben si ...?', opts: ['Albastru', 'Negru', 'Roz'], ans: 0 },
  { q: 'Parola inversa pentru "1 2 3 4" este:', opts: ['4 3 1 2', '4 3 2 1', '1 4 3 2'], ans: 1 },
  { q: 'In sirul 10, 20, 30, 40, ce numar deschide usa 5?', opts: ['45', '50', '60'], ans: 1 },
  { q: 'Galben x 2 = 14. Cat valoreaza o singura piesa Galbena?', opts: ['6', '7', '8'], ans: 1 },
  { q: 'Seiful are 4 lasere verzi si 3 lasere rosii. Cate lasere sunt in total?', opts: ['6', '7', '8'], ans: 1 }
];

const ESCAPE_PUZZLES = [
  { q: 'O camera are 4 colturi. In fiecare colt sta o pisica. Cate pisici sunt in camera?', opts: ['4 pisici', '8 pisici', '16 pisici'], ans: 0 },
  { q: 'Cheia de aur NU e in cutia rosie si NU e in cutia verde. Unde este cheia?', opts: ['Cutia rosie', 'Cutia albastra', 'Cutia verde'], ans: 1 },
  { q: 'Usa se deschide din 15 in 15 minute. Daca s-a deschis la 14:30, cand se deschide iar?', opts: ['14:40', '14:45', '15:00'], ans: 1 },
  { q: 'Ai 3 usi. Prima are foc, a doua are gheata, a treia e libera. Pe care iesi?', opts: ['Usa 1', 'Usa 2', 'Usa 3'], ans: 2 },
  { q: 'Cati pasi urci daca esti pe treapta 3 si urci inca 5 trepte?', opts: ['Treapta 7', 'Treapta 8', 'Treapta 9'], ans: 1 },
  { q: 'Un lacat are cifrele 3, 6, 9, ... Ce cifra urmeaza ca sa-l deschizi?', opts: ['10', '12', '15'], ans: 1 },
  { q: 'Daca 2 chei cantaresc 10 grame, cat cantaresc 5 chei la fel?', opts: ['20 g', '25 g', '30 g'], ans: 1 },
  { q: 'Ai o cutie cu 12 bile. Scoti 5 bile. Cate bile ai scos?', opts: ['5 bile', '7 bile', '12 bile'], ans: 0 }
];

function getIQQuestionsForLevel(level = 1, baseId = 'iq-test') {
  const lvl = Math.max(1, Number(level) || 1);
  if (lvl <= 1) {
    if (baseId === 'color-code-puzzle') return COLOR_CODE_PUZZLES;
    if (baseId === 'logic-escape-puzzle') return ESCAPE_PUZZLES;
    return IQ_QUESTIONS;
  }
  const k = lvl - 1;
  return [
    { q: `Ce numar urmeaza in sir: ${3 * lvl}, ${6 * lvl}, ${9 * lvl}, ${12 * lvl}, ...?`, opts: [String(14 * lvl), String(15 * lvl), String(16 * lvl)], ans: 1 },
    { q: `Un jucator sare ${12 * lvl} cuburi intr-o runda. Cate cuburi sare in 4 runde?`, opts: [String(48 * lvl), String(44 * lvl), String(52 * lvl)], ans: 0 },
    { q: `Ce NU se potriveste: ${2 * lvl}, ${4 * lvl}, ${6 * lvl}, Triunghi?`, opts: [String(4 * lvl), 'Triunghi', String(6 * lvl)], ans: 1 },
    { q: `Ai ${35 + 15 * k} monede, cheltui ${12 + 5 * k} si mai primesti ${8 * k}. Cate ai?`, opts: [String(35 + 15 * k - (12 + 5 * k) + 8 * k), String(30 + 14 * k), String(40 + 18 * k)], ans: 0 },
    { q: `Un patrat are latura de ${4 + k} cm. Care este perimetrul lui?`, opts: [String((4 + k) * 3), String((4 + k) * 4), String((4 + k) * 5)], ans: 1 },
    { q: `Completeaza sirul greu: 2, 6, 12, 20, 30, ...?`, opts: ['40', '42', '44'], ans: 1 },
    { q: `Un nivel dureaza ${20 + 5 * lvl} minute si incepe la 12:00. La ce ora se termina?`, opts: [`12:${20 + 5 * lvl}`, `13:${(20 + 5 * lvl) % 60 < 10 ? '0' : ''}${(20 + 5 * lvl) % 60}`, `11:${20 + 5 * lvl}`], ans: (20 + 5 * lvl) >= 60 ? 1 : 0 },
    { q: `Cate cuburi are un turn cu ${3 + lvl} etaje, daca fiecare etaj are 2 cuburi?`, opts: [String((3 + lvl) * 2), String(3 + lvl + 2), String((3 + lvl) * 3)], ans: 0 }
  ];
}

function getUnlockedLevel(baseId) {
  if (!baseId) return 1;
  try {
    const raw = JSON.parse(localStorage.getItem('nexablox_levels_v1') || '{}');
    return Math.max(1, Math.min(10, Number(raw[baseId]) || 1));
  } catch {
    return 1;
  }
}

function unlockLevel(baseId, level) {
  if (!baseId) return;
  try {
    const raw = JSON.parse(localStorage.getItem('nexablox_levels_v1') || '{}');
    const clamped = Math.max(1, Math.min(10, Number(level) || 1));
    if ((Number(raw[baseId]) || 1) < clamped) {
      raw[baseId] = clamped;
      localStorage.setItem('nexablox_levels_v1', JSON.stringify(raw));
    }
  } catch {}
}

function showLevelCompleteOverlay(summaryText = '') {
  const w = state.world;
  if (!w || !el.levelCompleteOverlay) return;
  if (!el.levelCompleteOverlay.classList.contains('hidden')) return;
  const lvl = Number(w.level) || 1;
  const maxLvl = Number(w.maxLevel) || 10;
  const baseId = w.baseWorldId || w.id;
  if (w.nextWorldId && lvl < maxLvl) {
    unlockLevel(baseId, lvl + 1);
  }
  el.levelCompleteTitle.textContent = lvl >= maxLvl
    ? `👑 TOATE NIVELURILE COMPLETE (${maxLvl}/${maxLvl})!`
    : `🏆 LEVEL ${lvl} COMPLET!`;
  el.levelCompleteSub.textContent = summaryText || (w.nextWorldId
    ? `Esti gata pentru Level ${lvl + 1} (mai lung si mai greu)!`
    : 'Ai terminat toate nivelurile acestui joc!');
  if (w.nextWorldId && lvl < maxLvl) {
    el.nextLevelBtn.classList.remove('hidden');
    el.nextLevelBtn.disabled = false;
    el.nextLevelBtn.textContent = `Next Level ➔ (Level ${lvl + 1})`;
  } else {
    el.nextLevelBtn.classList.add('hidden');
  }
  el.levelCompleteOverlay.classList.remove('hidden');
}

function renderIQQuestion() {
  const currentLvl = (state.world && state.world.level) || 1;
  const baseId = (state.world && (state.world.baseWorldId || state.world.id)) || 'iq-test';
  const questions = getIQQuestionsForLevel(currentLvl, baseId);
  el.iqScoreBadge.textContent = `IQ: ${state.iqScore}`;
  el.iqOptions.innerHTML = '';
  if (state.iqIndex >= questions.length) {
    const rank = state.iqScore >= 145 ? 'Geniu!' : state.iqScore >= 120 ? 'Foarte inteligent!' : 'Bun!';
    el.iqProgress.textContent = 'Test IQ Finalizat!';
    el.iqQuestion.textContent = `Scor final: ${state.iqScore} IQ (${rank})`;
    const retry = document.createElement('button');
    retry.className = 'btn btn-primary btn-sm';
    retry.textContent = '↻ Incearca din nou';
    retry.addEventListener('click', () => {
      state.iqIndex = 0;
      state.iqScore = 85;
      renderIQQuestion();
    });
    el.iqOptions.appendChild(retry);
    return;
  }

  const item = questions[state.iqIndex];
  el.iqProgress.textContent = `Intrebarea ${state.iqIndex + 1} / ${questions.length} (Level ${currentLvl})`;
  el.iqQuestion.textContent = item.q;
  item.opts.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-secondary btn-sm';
    btn.textContent = `${idx + 1}. ${optText}`;
    btn.addEventListener('click', () => {
      if (idx === item.ans) {
        state.iqScore += 10;
        sound.playCoin();
        showToast('Corect! +10 IQ', 1000);
      } else {
        sound.playHazard();
        showToast('Gresit! Incearca urmatoarea.', 1000);
      }
      state.iqIndex += 1;
      if (state.iqIndex >= questions.length) {
        sound.playVictory();
        sendWS({ type: 'chat', text: `Am terminat IQ Test 3D Level ${currentLvl} cu scorul ${state.iqScore} IQ!` });
        showLevelCompleteOverlay(`Scor obtinut: ${state.iqScore} IQ pe Level ${currentLvl}.`);
      }
      renderIQQuestion();
    });
    el.iqOptions.appendChild(btn);
  });
}

function isZeroGActive() {
  if (state.mode === 'studio') return true;
  if (!state.world) return false;
  const baseId = state.world.baseWorldId || state.world.id;
  if (baseId !== 'rivals') return false;
  const d = new Date();
  const mins = d.getHours() * 60 + d.getMinutes();
  return mins >= (13 * 60 + 10) && mins < 24 * 60;
}

// --- Mode & Tool Switching ---
function updateGameModeHUD() {
  const gm = state.world ? state.world.gameMode : 'sandbox';
  const isPlay = state.mode === 'play';
  if (!(gm === 'rivals' && isPlay)) state.scoped = false;
  el.rivalsHud.classList.toggle('hidden', !(gm === 'rivals' && isPlay));
  el.crosshair.classList.toggle('hidden', !(gm === 'rivals' && isPlay && !state.scoped));
  el.sniperScope.classList.toggle('hidden', !(gm === 'rivals' && isPlay && state.scoped));
  el.coinHud.classList.toggle('hidden', !(gm === 'social' && isPlay));
  el.speedrunHud.classList.toggle('hidden', !(gm === 'speedrun' && isPlay));
  el.iqHud.classList.toggle('hidden', !(gm === 'iq' && isPlay));
  el.hpBarFill.style.width = `${Math.max(0, Math.min(100, state.hp))}%`;
  el.hpBarText.textContent = `HP: ${state.hp} / 100`;
  const zeroGTag = isZeroGActive() ? ' | 🌌 ZERO-G (Space↑ Shift↓)' : ' | 🪐 Zero-G: 13:10–00:00';
  el.rivalsStats.textContent = `Eliminari: ${state.kills} | Decese: ${state.deaths} | 🔍 Scope: Q${zeroGTag}`;
  el.coinScore.textContent = String(state.score);
  el.speedrunBest.textContent = state.speedrunBest > 0 ? `${state.speedrunBest.toFixed(2)}s` : '--';
  if (touchControls) {
    touchControls.setRivalsMode(gm === 'rivals' && isPlay);
  }
}

function setMode(mode) {
  state.mode = mode;
  el.modePlayBtn.classList.toggle('active', mode === 'play');
  el.modeStudioBtn.classList.toggle('active', mode === 'studio');
  el.studioToolbox.classList.toggle('hidden', mode !== 'studio');
  el.studioInspector.classList.toggle('hidden', mode !== 'studio');
  el.saveWorldBtn.classList.toggle('hidden', mode !== 'studio');
  if (el.submitWorldBtn) el.submitWorldBtn.classList.toggle('hidden', mode !== 'studio');
  updateSelectionOutline();
  updateGameModeHUD();
}

function setStudioTool(tool) {
  state.studioTool = tool;
  el.toolSelectBtn.className = `btn btn-sm ${tool === 'select' ? 'btn-primary' : 'btn-secondary'}`;
  el.toolPlaceBtn.className = `btn btn-sm ${tool === 'place' ? 'btn-primary' : 'btn-secondary'}`;
}

el.modePlayBtn.addEventListener('click', () => setMode('play'));
el.modeStudioBtn.addEventListener('click', () => setMode('studio'));
el.toolSelectBtn.addEventListener('click', () => setStudioTool('select'));
el.toolPlaceBtn.addEventListener('click', () => setStudioTool('place'));

el.presetBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    el.presetBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const size = btn.dataset.size.split(',').map(Number);
    state.placePreset = {
      type: btn.dataset.type,
      color: btn.dataset.color,
      size
    };
    setStudioTool('place');
  });
});

// --- Chat & Player List ---
function appendChatLine({ name, color, text, system }) {
  const div = document.createElement('div');
  div.className = 'chat-line';
  const sender = document.createElement('strong');
  sender.textContent = system ? `[${name}] ` : `${name}: `;
  sender.style.color = color || '#93c5fd';
  const msg = document.createElement('span');
  msg.textContent = text;
  if (system) msg.style.color = '#cbd5e1';
  div.appendChild(sender);
  div.appendChild(msg);
  el.chatMessages.appendChild(div);
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function refreshPlayerList() {
  el.playerList.innerHTML = '';
  const total = 1 + state.remotePlayers.size + state.rivalsBots.size;
  el.onlineCountBadge.textContent = `${total} online`;

  const addEntry = (name, color, isMe, info = {}, isBot = false) => {
    const li = document.createElement('li');
    const dot = document.createElement('span');
    dot.className = 'player-dot';
    dot.style.background = color;
    const label = document.createElement('span');
    const gm = state.world ? state.world.gameMode : 'sandbox';
    let stat = '';
    if (gm === 'rivals') stat = ` [${isMe ? state.kills : info.kills || 0}K]`;
    else if (gm === 'social') stat = ` [${isMe ? state.score : info.score || 0}pts]`;
    label.textContent = (isMe ? `${name} (Tu)` : isBot ? `🤖 ${name}` : name) + stat;
    li.appendChild(dot);
    li.appendChild(label);
    if (!isMe && !isBot) {
      const addFBtn = document.createElement('button');
      addFBtn.className = 'ingame-add-friend';
      addFBtn.textContent = '+ Friend';
      addFBtn.addEventListener('click', () => sendFriendRequest(name));
      li.appendChild(addFBtn);
    }
    el.playerList.appendChild(li);
  };

  addEntry(el.playerName.value || 'Player', state.avatarConfig.torsoColor || el.playerColor.value, true);
  for (const rp of state.remotePlayers.values()) {
    addEntry(rp.info.name, rp.info.color, false, rp.info, false);
  }
  for (const bot of state.rivalsBots.values()) {
    addEntry(bot.info.name, bot.info.color, false, bot.info, true);
  }
}

el.chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = el.chatInput.value.trim();
  if (text && state.ws) {
    sendWS({ type: 'chat', text });
  }
  el.chatInput.value = '';
  el.chatInput.blur();
});

// --- WebSocket Client ---
function sendWS(payload) {
  if (state.ws && state.ws.readyState === WebSocket.OPEN) {
    state.ws.send(JSON.stringify(payload));
  }
}

function clearGameProps() {
  for (const c of state.coins) {
    worldGroup.remove(c.mesh);
    c.mesh.geometry.dispose();
    c.mesh.material.dispose();
  }
  state.coins = [];
  for (const l of state.lasers) {
    scene.remove(l.mesh);
    l.mesh.geometry.dispose();
    l.mesh.material.dispose();
  }
  state.lasers = [];
}

function spawnCoinsForSocial() {
  const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.16, 16);
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#d97706',
    emissiveIntensity: 0.45,
    metalness: 0.5,
    roughness: 0.25
  });
  const spots = [
    [10, 1.4, 8], [-10, 1.4, -8], [18, 9.5, 0], [18, 9.5, -10],
    [-14, 3.0, 0], [-19, 4.5, 0], [-24, 6.0, 0], [0, 1.4, 16], [0, 1.4, -16]
  ];
  for (const pos of spots) {
    const mesh = new THREE.Mesh(coinGeo.clone(), coinMat.clone());
    mesh.position.set(pos[0], pos[1], pos[2]);
    worldGroup.add(mesh);
    state.coins.push({ mesh, baseY: pos[1], cooldown: 0 });
  }
}

function spawnLaserBeam(fromArr, toArr, color = '#00f5ff') {
  const from = new THREE.Vector3(fromArr[0], fromArr[1], fromArr[2]);
  const to = new THREE.Vector3(toArr[0], toArr[1], toArr[2]);
  const dist = from.distanceTo(to);
  if (dist < 0.05) return;
  const geo = new THREE.CylinderGeometry(0.16, 0.16, dist, 8);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1.0, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.lookAt(to);
  scene.add(mesh);
  state.lasers.push({ mesh, ttl: 0.55, maxTtl: 0.55 });

  // Glowing impact spark so shots are unmistakable even from behind
  const sparkGeo = new THREE.SphereGeometry(0.42, 10, 10);
  const sparkMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1.0, depthWrite: false });
  const spark = new THREE.Mesh(sparkGeo, sparkMat);
  spark.position.copy(to);
  scene.add(spark);
  state.lasers.push({ mesh: spark, ttl: 0.4, maxTtl: 0.4 });
}

function fireRivalsBlaster() {
  if (!state.world || state.world.gameMode !== 'rivals' || state.mode !== 'play') return;
  const now = performance.now();
  if (now - state.lastShotAt < 280) return;
  state.lastShotAt = now;

  // Raycast from center crosshair along camera view
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const wallHits = raycaster.intersectObjects(Array.from(state.blockMeshes.values()), false);
  const maxWallDist = wallHits.length > 0 ? wallHits[0].distance : 120;

  let hitPlayerId = null;
  let bestDist = maxWallDist;
  let hitPointVec = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, Math.min(80, maxWallDist));

  // Check remote player + Rivals AI bot bounding boxes
  let hitBotId = null;
  const pBox = new THREE.Box3();
  const hitPt = new THREE.Vector3();
  for (const [pid, rp] of state.remotePlayers.entries()) {
    const pos = rp.avatar.root.position;
    pBox.set(
      new THREE.Vector3(pos.x - 0.75, pos.y - 1.15, pos.z - 0.75),
      new THREE.Vector3(pos.x + 0.75, pos.y + 1.35, pos.z + 0.75)
    );
    if (raycaster.ray.intersectBox(pBox, hitPt)) {
      const d = raycaster.ray.origin.distanceTo(hitPt);
      if (d < bestDist) {
        bestDist = d;
        hitPlayerId = pid;
        hitBotId = null;
        hitPointVec = hitPt.clone();
      }
    }
  }
  for (const [bid, bot] of state.rivalsBots.entries()) {
    if (bot.respawnTimer > 0) continue;
    const pos = bot.avatar.root.position;
    pBox.set(
      new THREE.Vector3(pos.x - 0.8, pos.y - 1.15, pos.z - 0.8),
      new THREE.Vector3(pos.x + 0.8, pos.y + 1.4, pos.z + 0.8)
    );
    if (raycaster.ray.intersectBox(pBox, hitPt)) {
      const d = raycaster.ray.origin.distanceTo(hitPt);
      if (d < bestDist) {
        bestDist = d;
        hitBotId = bid;
        hitPlayerId = null;
        hitPointVec = hitPt.clone();
      }
    }
  }

  // Compute visible gun-tip origin slightly right & lower so the laser streak reads clearly from third-person AND scope
  const aimDir = raycaster.ray.direction.clone().normalize();
  const camRight = new THREE.Vector3().crossVectors(aimDir, new THREE.Vector3(0, 1, 0)).normalize();
  const muzzleVec = new THREE.Vector3(
    state.physics.pos[0],
    state.physics.pos[1] + 0.55,
    state.physics.pos[2]
  ).addScaledVector(camRight, 0.95).addScaledVector(aimDir, 1.4);
  const origin = [muzzleVec.x, muzzleVec.y, muzzleVec.z];
  const hitPoint = [hitPointVec.x, hitPointVec.y, hitPointVec.z];

  // Face character toward crosshair aim & apply subtle recoil kick like Rivals
  state.physics.rotY = Math.atan2(-aimDir.x, -aimDir.z);
  state.camera.pitch = Math.min(1.25, state.camera.pitch + 0.018);

  // Always show bright tracer laser immediately when firing
  spawnLaserBeam(origin, hitPoint, '#00f5ff');
  sound.playShoot();

  if (hitBotId) {
    const bot = state.rivalsBots.get(hitBotId);
    sound.playHit();
    if (bot) {
      bot.hp -= 50;
      if (bot.hp <= 0) {
        state.kills += 1;
        bot.respawnTimer = 3.0;
        bot.avatar.root.visible = false;
        sound.playElim();
        showToast(`ELIMINARE ${bot.info.name}! +1 Kill`, 1600);
        updateGameModeHUD();
        refreshPlayerList();
      } else {
        showToast(`Lovitura Sniper pe ${bot.info.name}! -50 HP`, 900);
      }
    }
    return;
  }

  if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
    return;
  }

  sendWS({
    type: 'rivals:shoot',
    origin,
    hitPoint,
    hitPlayerId
  });
}

const RIVALS_BOT_DEFS = [
  { id: 'bot-alex', name: 'Bot_Alex [BOT]', color: '#ef4444', hat: 'cap', face: 'robot', accessory: 'cape', start: [14, 1.5, -8] },
  { id: 'bot-luna', name: 'Bot_Luna [BOT]', color: '#a855f7', hat: 'visor', face: 'cool', accessory: 'wings', start: [-14, 1.5, -10] },
  { id: 'bot-max', name: 'Bot_Max [BOT]', color: '#22c55e', hat: 'hair', face: 'robot', accessory: 'backpack', start: [10, 1.5, 10] }
];

function clearRivalsBots() {
  for (const bot of state.rivalsBots.values()) {
    playersGroup.remove(bot.avatar.root);
    disposeAvatar(bot.avatar);
  }
  state.rivalsBots.clear();
}

function syncRivalsBots() {
  const baseId = state.world ? (state.world.baseWorldId || state.world.id) : '';
  const shouldHaveBots = baseId === 'rivals' && state.remotePlayers.size === 0;
  if (!shouldHaveBots) {
    if (state.rivalsBots.size > 0) clearRivalsBots();
    return;
  }
  if (state.rivalsBots.size > 0) return;

  for (const def of RIVALS_BOT_DEFS) {
    const avatar = createAvatar({
      name: def.name,
      color: def.color,
      avatar: { hat: def.hat, face: def.face, accessory: def.accessory, torsoColor: def.color, hatColor: '#0f172a', accessoryColor: def.color },
      hasBlaster: true
    });
    avatar.root.position.set(def.start[0], def.start[1], def.start[2]);
    playersGroup.add(avatar.root);
    state.rivalsBots.set(def.id, {
      info: { name: def.name, color: def.color, kills: 0 },
      avatar,
      hp: 100,
      baseY: def.start[1],
      pos: [...def.start],
      target: [(Math.random() - 0.5) * 34, def.start[1], (Math.random() - 0.5) * 34],
      respawnTimer: 0,
      shootTimer: 1.5 + Math.random() * 2.5,
      jumpTimer: Math.random() * 3,
      jumpY: 0,
      jumpVel: 0
    });
  }
}

function clearRemotePlayers() {
  for (const rp of state.remotePlayers.values()) {
    playersGroup.remove(rp.avatar.root);
    disposeAvatar(rp.avatar);
  }
  state.remotePlayers.clear();
  clearRivalsBots();
  if (state.localAvatar) {
    playersGroup.remove(state.localAvatar.root);
    disposeAvatar(state.localAvatar);
    state.localAvatar = null;
  }
  clearGameProps();
}

function joinWorld(worldId, mode = 'play') {
  if (el.levelCompleteOverlay) el.levelCompleteOverlay.classList.add('hidden');
  recordRecentWorld(worldId);
  const wsUrl = getServerWsUrl();
  const name = el.playerName.value.trim() || 'Player';
  const color = state.avatarConfig.torsoColor || el.playerColor.value || '#3b82f6';

  if (state.ws) {
    state.ws.close();
    state.ws = null;
  }
  clearRemotePlayers();
  el.chatMessages.innerHTML = '';

  const applyWelcomeState = (msg) => {
    state.playerId = msg.playerId;
    if (typeof msg.isAdmin === 'boolean') {
      state.isAdmin = msg.isAdmin;
      applyAdminVisibility();
    }
    state.world = msg.world;
    state.selectedBlockId = null;
    state.transitioningLevel = false;
    state.goalCooldown = 1.5;
    state.input.forward = false;
    state.input.backward = false;
    state.input.left = false;
    state.input.right = false;
    state.input.jump = false;
    state.hp = 100;
    state.kills = 0;
    state.deaths = 0;
    state.score = 0;
    state.scoped = false;
    state.speedrunStart = performance.now();
    state.iqIndex = 0;
    state.iqScore = 85;
    if (msg.world.gameMode === 'iq') renderIQQuestion();

    const isRivals = msg.world.gameMode === 'rivals';
    const skyHex = msg.world.skyColor || '#87ceeb';
    const skyColorObj = new THREE.Color(skyHex);
    const skyLum = skyColorObj.r * 0.299 + skyColorObj.g * 0.587 + skyColorObj.b * 0.114;
    const isNight = skyLum < 0.28;

    scene.background = skyColorObj;
    scene.fog = new THREE.FogExp2(skyHex, isNight ? 0.0075 : 0.0046);
    skyMat.uniforms.bottomColor.value.set(skyHex);
    skyMat.uniforms.topColor.value.set(isNight ? '#020617' : '#1e40af');
    skyMat.uniforms.isNight.value = isNight ? 1.0 : 0.0;
    sunMesh.visible = !isNight;
    cloudGroup.visible = !isNight;
    hemiLight.intensity = isNight ? 0.65 : 0.98;
    dirLight.intensity = isNight ? 0.95 : 1.5;
    dirLight.color.set(isNight ? '#cbd5e1' : '#fffbeb');
    particleMat.color.set(msg.world.themeColor || (isNight ? '#f43f5e' : '#fef08a'));
    particleMat.opacity = isNight ? 0.72 : 0.45;

    rebuildAllBlocks(msg.world.blocks || []);
    if (msg.world.gameMode === 'social') {
      spawnCoinsForSocial();
    }

    state.localAvatar = createAvatar({ name, color, avatar: state.avatarConfig, hasBlaster: isRivals });
    playersGroup.add(state.localAvatar.root);

    const me = (msg.players || []).find((p) => p.id === msg.playerId);
    state.physics.pos = me ? [...me.pos] : findSpawnPoint();
    state.physics.velY = 0;

    for (const p of msg.players || []) {
      if (p.id === msg.playerId) continue;
      const av = createAvatar({ name: p.name, color: p.color, avatar: p.avatar, hasBlaster: isRivals });
      av.root.position.set(p.pos[0], p.pos[1], p.pos[2]);
      av.targetPos.set(p.pos[0], p.pos[1], p.pos[2]);
      av.targetRotY = p.rotY || 0;
      playersGroup.add(av.root);
      state.remotePlayers.set(p.id, { info: p, avatar: av });
    }

    el.currentWorldTitle.textContent = msg.world.name;
    if (el.currentLevelBadge) {
      el.currentLevelBadge.textContent = `Nivel ${msg.world.level || 1} / ${msg.world.maxLevel || 10}`;
    }
    el.hubView.classList.add('hidden');
    el.gameView.classList.remove('hidden');
    resizeViewport();
    setMode(mode);
    syncRivalsBots();
    refreshInspector();
    refreshPlayerList();
    updateGameModeHUD();
    appendChatLine({
      name: 'NexaBlox',
      color: '#38bdf8',
      text: msg.soloFallback
        ? `Intrat in "${msg.world.name}" (Mod Web Solo).`
        : msg.world.gameMode === 'rivals'
          ? `Conectat la "${msg.world.name}"! Click Stanga sau F pentru a trage cu blasterul.`
          : `Conectat la "${msg.world.name}".`,
      system: true
    });
  };

  if (staticFallbackWorlds && staticFallbackWorlds[worldId] && window.location.hostname.endsWith('.vercel.app')) {
    applyWelcomeState({ playerId: 'solo-player', world: staticFallbackWorlds[worldId], players: [], soloFallback: true });
    return;
  }

  const ws = new WebSocket(wsUrl);
  state.ws = ws;
  let joined = false;

  ws.addEventListener('open', () => {
    if (ws !== state.ws) return;
    sendWS({ type: 'join', worldId, name, color, avatar: state.avatarConfig });
  });

  ws.addEventListener('error', () => {
    if (ws !== state.ws || joined) return;
    if (staticFallbackWorlds && staticFallbackWorlds[worldId]) {
      state.ws = null;
      joined = true;
      applyWelcomeState({ playerId: 'solo-player', world: staticFallbackWorlds[worldId], players: [], soloFallback: true });
    }
  });

  ws.addEventListener('message', (ev) => {
    if (ws !== state.ws) return;
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }

    if (msg.type === 'welcome') {
      joined = true;
      applyWelcomeState(msg);
      return;
    }

    if (msg.type === 'player:joined' && msg.player && msg.player.id !== state.playerId) {
      const p = msg.player;
      if (!state.remotePlayers.has(p.id)) {
        const av = createAvatar({
          name: p.name,
          color: p.color,
          avatar: p.avatar,
          hasBlaster: state.world && state.world.gameMode === 'rivals'
        });
        av.root.position.set(p.pos[0], p.pos[1], p.pos[2]);
        av.targetPos.set(p.pos[0], p.pos[1], p.pos[2]);
        playersGroup.add(av.root);
        state.remotePlayers.set(p.id, { info: p, avatar: av });
        syncRivalsBots();
        refreshPlayerList();
      }
      return;
    }

    if (msg.type === 'player:avatar') {
      if (msg.playerId === state.playerId) return;
      const rp = state.remotePlayers.get(msg.playerId);
      if (rp) {
        const prevPos = rp.avatar.root.position.clone();
        const prevTarget = rp.avatar.targetPos.clone();
        const prevRot = rp.avatar.targetRotY;
        playersGroup.remove(rp.avatar.root);
        disposeAvatar(rp.avatar);
        rp.info.color = msg.color || rp.info.color;
        rp.info.avatar = msg.avatar;
        const nextAv = createAvatar({
          name: rp.info.name,
          color: rp.info.color,
          avatar: msg.avatar,
          hasBlaster: state.world && state.world.gameMode === 'rivals'
        });
        nextAv.root.position.copy(prevPos);
        nextAv.targetPos.copy(prevTarget);
        nextAv.targetRotY = prevRot;
        playersGroup.add(nextAv.root);
        rp.avatar = nextAv;
        refreshPlayerList();
      }
      return;
    }

    if (msg.type === 'player:score') {
      if (msg.playerId === state.playerId) {
        state.score = msg.score;
        updateGameModeHUD();
      } else {
        const rp = state.remotePlayers.get(msg.playerId);
        if (rp) rp.info.score = msg.score;
      }
      refreshPlayerList();
      return;
    }

    if (msg.type === 'rivals:shot') {
      if (msg.origin && msg.hitPoint && msg.shooterId !== state.playerId) {
        spawnLaserBeam(msg.origin, msg.hitPoint, msg.color || '#38bdf8');
      }
      return;
    }

    if (msg.type === 'rivals:damage') {
      if (msg.targetId === state.playerId) {
        state.hp = msg.hp;
        updateGameModeHUD();
        sound.playHit();
      } else if (msg.attackerId === state.playerId) {
        showToast('Lovitura Sniper! -50 HP', 900);
        sound.playHit();
      }
      return;
    }

    if (msg.type === 'rivals:elim') {
      if (msg.killerId === state.playerId) {
        state.kills = msg.killerKills;
        showToast('ELIMINARE! +1 Kill', 1800);
        sound.playElim();
      } else {
        const krp = state.remotePlayers.get(msg.killerId);
        if (krp) krp.info.kills = msg.killerKills;
      }
      if (msg.victimId === state.playerId) {
        state.deaths = msg.victimDeaths;
        state.hp = 100;
        respawnLocalPlayer();
        showToast('Ai fost eliminat! Respawn...', 1800);
        sound.playHazard();
      }
      updateGameModeHUD();
      refreshPlayerList();
      return;
    }

    if (msg.type === 'player:left') {
      const rp = state.remotePlayers.get(msg.playerId);
      if (rp) {
        playersGroup.remove(rp.avatar.root);
        state.remotePlayers.delete(msg.playerId);
        syncRivalsBots();
        refreshPlayerList();
      }
      return;
    }

    if (msg.type === 'players:state') {
      for (const p of msg.players) {
        if (p.id === state.playerId) continue;
        const rp = state.remotePlayers.get(p.id);
        if (rp) {
          rp.avatar.targetPos.set(p.pos[0], p.pos[1], p.pos[2]);
          rp.avatar.targetRotY = p.rotY || 0;
          rp.avatar.animState = p.anim || 'idle';
        }
      }
      return;
    }

    if (msg.type === 'chat') {
      appendChatLine(msg);
      return;
    }

    if (msg.type === 'block:added' && msg.block) {
      state.blocks.push(msg.block);
      addOrReplaceBlockMesh(msg.block);
      if (state.mode === 'studio') {
        state.selectedBlockId = msg.block.id;
        refreshInspector();
      }
      return;
    }

    if (msg.type === 'block:updated' && msg.block) {
      const idx = state.blocks.findIndex((b) => b.id === msg.block.id);
      if (idx !== -1) state.blocks[idx] = msg.block;
      else state.blocks.push(msg.block);
      addOrReplaceBlockMesh(msg.block);
      if (state.selectedBlockId === msg.block.id) {
        refreshInspector();
      }
      return;
    }

    if (msg.type === 'block:removed') {
      state.blocks = state.blocks.filter((b) => b.id !== msg.id);
      const mesh = state.blockMeshes.get(msg.id);
      if (mesh) {
        worldGroup.remove(mesh);
        const idx = animatedGlowMeshes.findIndex((g) => g.parentMesh === mesh);
        if (idx !== -1) animatedGlowMeshes.splice(idx, 1);
        disposeMeshTree(mesh);
        state.blockMeshes.delete(msg.id);
      }
      refreshWorldAccentLights();
      if (state.selectedBlockId === msg.id) {
        state.selectedBlockId = null;
        refreshInspector();
      }
      return;
    }

    if (msg.type === 'world:saved') {
      showToast('Lumea a fost salvata pe disk!');
      return;
    }

    if (msg.type === 'error') {
      showToast(msg.message || 'Eroare server');
    }
  });

  ws.addEventListener('close', () => {
    if (ws !== state.ws) return;
    if (!el.gameView.classList.contains('hidden')) {
      showToast('Deconectat de la server.');
    }
  });
}

function leaveWorldToHub() {
  if (el.levelCompleteOverlay) el.levelCompleteOverlay.classList.add('hidden');
  if (state.ws) {
    state.ws.close();
    state.ws = null;
  }
  clearRemotePlayers();
  el.gameView.classList.add('hidden');
  el.hubView.classList.remove('hidden');
  loadWorlds();
  loadFriends();
}

// --- Hub API & Actions ---
let cachedWorlds = [];
let activeGenreFilter = 'all';
let detailWorld = null;
let contextWorld = null;

let selectedDetailLevel = 1;

function openGameDetail(w) {
  detailWorld = w;
  const baseId = w.baseWorldId || w.id;
  const maxUnlocked = getUnlockedLevel(baseId);
  selectedDetailLevel = 1;
  const thumbUrl = renderWorldThumbnailDataUrl(w, 720, 220);
  el.detailHero.style.backgroundImage = `url("${thumbUrl}")`;
  el.detailHero.style.backgroundSize = 'cover';
  el.detailHero.style.backgroundPosition = 'center';
  el.detailGenre.textContent = w.genre || '3D Experience';
  el.detailTitle.textContent = w.name;
  el.detailCreator.textContent = `De ${w.creator || 'System'}`;
  el.detailPlayers.textContent = String(w.playerCount || 0);
  el.detailParts.textContent = String(w.partCount || 0);
  el.detailMode.textContent = w.gameMode || '3D';
  el.detailDesc.textContent = w.description || 'Experienta 3D multiplayer pe platforma NexaBlox.';

  if (el.detailLevelsGrid) {
    el.detailLevelsGrid.innerHTML = '';
    const maxLevels = Number(w.maxLevel) || 10;
    for (let lvl = 1; lvl <= maxLevels; lvl += 1) {
      const btn = document.createElement('button');
      const unlocked = lvl <= maxUnlocked;
      btn.className = `level-chip${lvl === selectedDetailLevel ? ' active' : ''}${unlocked ? '' : ' locked'}`;
      btn.textContent = unlocked ? `Level ${lvl}` : `🔒 ${lvl}`;
      btn.disabled = !unlocked;
      btn.addEventListener('click', () => {
        selectedDetailLevel = lvl;
        el.detailPlayBtn.textContent = `▶ Play Level ${selectedDetailLevel}`;
        Array.from(el.detailLevelsGrid.children).forEach((ch, idx) => {
          ch.classList.toggle('active', idx + 1 === selectedDetailLevel);
        });
      });
      el.detailLevelsGrid.appendChild(btn);
    }
  }
  el.detailPlayBtn.textContent = `▶ Play Level ${selectedDetailLevel}`;
  el.detailModal.classList.remove('hidden');
}

el.detailCloseBtn.addEventListener('click', () => el.detailModal.classList.add('hidden'));
el.detailModal.addEventListener('click', (e) => {
  if (e.target === el.detailModal) el.detailModal.classList.add('hidden');
});
el.detailPlayBtn.addEventListener('click', () => {
  if (!detailWorld) return;
  const baseId = detailWorld.baseWorldId || detailWorld.id;
  const targetId = selectedDetailLevel > 1 ? `${baseId}-lv${selectedDetailLevel}` : baseId;
  el.detailModal.classList.add('hidden');
  joinWorld(targetId, 'play');
});
el.detailStudioBtn.addEventListener('click', () => {
  if (!detailWorld) return;
  const id = detailWorld.id;
  el.detailModal.classList.add('hidden');
  joinWorld(id, 'studio');
});

async function deleteWorldById(world) {
  if (!world) return;
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  try {
    const res = await fetch(`${httpUrl}/api/worlds/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: world.id })
    });
    if (!res.ok) {
      showToast('Nu se poate sterge ultimul joc!');
      return;
    }
    const nextRecent = getRecentWorldIds().filter((id) => id !== world.id);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(nextRecent));
    showToast(`Jocul "${world.name}" a fost sters.`);
    await loadWorlds();
  } catch {
    showToast('Eroare la stergerea jocului.');
  }
}

function hideContextMenu() {
  if (el.cardContextMenu) el.cardContextMenu.classList.add('hidden');
  contextWorld = null;
}

window.addEventListener('click', hideContextMenu);
el.ctxPlayBtn.addEventListener('click', () => {
  if (contextWorld) joinWorld(contextWorld.id, 'play');
  hideContextMenu();
});
el.ctxStudioBtn.addEventListener('click', () => {
  if (contextWorld) joinWorld(contextWorld.id, 'studio');
  hideContextMenu();
});
el.ctxDeleteBtn.addEventListener('click', async () => {
  if (!state.isAdmin) return;
  const target = contextWorld;
  hideContextMenu();
  if (target) await deleteWorldById(target);
});

el.genreFilterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    el.genreFilterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeGenreFilter = btn.dataset.genre || 'all';
    renderWorlds(cachedWorlds);
  });
});

function buildWorldCard(w) {
  const card = document.createElement('div');
  card.className = 'world-card';

  const thumb = document.createElement('div');
  thumb.className = 'world-thumb';
  const thumbUrl = renderWorldThumbnailDataUrl(w, 360, 200);
  thumb.style.backgroundImage = `url("${thumbUrl}")`;

  const badge = document.createElement('span');
  badge.className = 'world-thumb-badge';
  badge.textContent = `${w.genre || '3D World'} • ${w.playerCount} online`;
  thumb.appendChild(badge);

  const hoverPlay = document.createElement('button');
  hoverPlay.className = 'card-hover-play';
  hoverPlay.textContent = '▶ Play';
  hoverPlay.addEventListener('click', (e) => {
    e.stopPropagation();
    joinWorld(w.id, 'play');
  });
  thumb.appendChild(hoverPlay);

  const body = document.createElement('div');
  body.className = 'world-body';

  const title = document.createElement('h4');
  title.textContent = w.name;

  const desc = document.createElement('p');
  desc.textContent = w.description || 'Experienta 3D NexaBlox.';

  const meta = document.createElement('div');
  meta.className = 'world-meta';
  meta.innerHTML = `<span>Creator: ${w.creator}</span><span>${w.partCount} piese</span>`;

  body.appendChild(title);
  body.appendChild(desc);
  body.appendChild(meta);

  card.appendChild(thumb);
  card.appendChild(body);
  card.addEventListener('click', () => openGameDetail(w));
  card.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    contextWorld = w;
    el.cardContextMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 195)}px`;
    el.cardContextMenu.style.top = `${Math.min(e.clientY, window.innerHeight - 130)}px`;
    el.cardContextMenu.classList.remove('hidden');
  });
  return card;
}

async function openApprovalsModal() {
  if (!state.isAdmin) return;
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  el.approvalsList.innerHTML = '<div class="hint-text">Se incarca...</div>';
  el.approvalsModal.classList.remove('hidden');
  try {
    const res = await fetch(`${httpUrl}/api/worlds?all=1`);
    const data = await res.json();
    const list = (data.worlds || []).filter((w) => w.status === 'pending' || w.status === 'rejected');
    el.approvalsList.innerHTML = '';
    if (list.length === 0) {
      el.approvalsList.innerHTML = '<div class="hint-text">Nu exista jocuri in asteptare. Creeaza sau trimite unul din Studio!</div>';
      return;
    }
    for (const w of list) {
      const row = document.createElement('div');
      row.className = 'approval-item';
      const info = document.createElement('div');
      info.innerHTML = `<strong>${w.name}</strong> <span class="brand-sub">(${w.status} • de ${w.creator})</span>`;
      const btns = document.createElement('div');
      btns.className = 'approval-actions';

      const testBtn = document.createElement('button');
      testBtn.className = 'btn btn-secondary btn-sm';
      testBtn.textContent = 'Test';
      testBtn.addEventListener('click', () => {
        el.approvalsModal.classList.add('hidden');
        joinWorld(w.id, 'play');
      });

      const okBtn = document.createElement('button');
      okBtn.className = 'btn btn-primary btn-sm';
      okBtn.textContent = '✓ Accepta';
      okBtn.addEventListener('click', async () => {
        await fetch(`${httpUrl}/api/worlds/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: w.id, status: 'approved' })
        });
        await openApprovalsModal();
        await loadWorlds();
      });

      const rejBtn = document.createElement('button');
      rejBtn.className = 'btn btn-danger btn-sm';
      rejBtn.textContent = '↩ Trimite inapoi';
      rejBtn.addEventListener('click', async () => {
        await fetch(`${httpUrl}/api/worlds/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: w.id, status: 'rejected' })
        });
        await openApprovalsModal();
        await loadWorlds();
      });

      btns.append(testBtn, okBtn, rejBtn);
      row.append(info, btns);
      el.approvalsList.appendChild(row);
    }
  } catch {
    el.approvalsList.innerHTML = '<div class="hint-text">Eroare la incarcarea aprobarilor.</div>';
  }
}

el.hubApprovalsBtn.addEventListener('click', openApprovalsModal);
el.approvalsCloseBtn.addEventListener('click', () => el.approvalsModal.classList.add('hidden'));
el.hubStudioBtn.addEventListener('click', () => {
  if (window.bloxforgeAPI) {
    window.bloxforgeAPI.openPlayerWindow({
      worldId: 'sandbox',
      serverUrl: getServerWsUrl(),
      mode: 'studio',
      name: el.playerName.value.trim() || 'Creator'
    });
  } else {
    joinWorld('sandbox', 'studio');
  }
});

el.submitWorldBtn.addEventListener('click', async () => {
  if (!state.world) return;
  sendWS({ type: 'world:save' });
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  try {
    await fetch(`${httpUrl}/api/worlds/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: state.world.id, status: 'pending' })
    });
    showToast('Joc trimis spre aprobare in NexaBlox!');
  } catch {
    showToast('Eroare la trimiterea spre aprobare.');
  }
});

function runStudioAI(promptText) {
  const q = String(promptText || '').toLowerCase();
  const px = Math.round(state.physics.pos[0]);
  const py = Math.max(0, Math.round(state.physics.pos[1] - 1));
  const pz = Math.round(state.physics.pos[2] - 6);
  const add = (block) => sendWS({ type: 'block:add', block });

  if (q.includes('obby') || q.includes('parkour')) {
    const cols = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];
    for (let i = 0; i < 5; i++) {
      add({ name: `AIPad${i + 1}`, type: 'normal', color: cols[i], size: [3.5, 0.8, 3.5], pos: [px, py + i, pz - i * 5] });
    }
    add({ name: 'AIGoal', type: 'goal', color: '#f59e0b', size: [4, 0.8, 4], pos: [px, py + 5, pz - 26] });
    showToast('AI: Traseu Obby generat!');
  } else if (q.includes('turn') || q.includes('tower')) {
    add({ name: 'AITowerBase', type: 'normal', color: '#475569', size: [8, 1, 8], pos: [px, py, pz] });
    add({ name: 'AITowerBounce', type: 'bounce', color: '#facc15', size: [3, 0.7, 3], pos: [px, py + 0.8, pz] });
    add({ name: 'AITowerTop', type: 'normal', color: '#38bdf8', size: [8, 1, 8], pos: [px, py + 8, pz] });
    showToast('AI: Turn 3D cu trambulina generat!');
  } else if (q.includes('copac') || q.includes('tree')) {
    add({ name: 'TreeTrunk', type: 'normal', color: '#92400e', size: [1.5, 5, 1.5], pos: [px, py + 2.5, pz] });
    add({ name: 'TreeCanopy', type: 'normal', color: '#16a34a', size: [5, 3.5, 5], pos: [px, py + 6, pz] });
    showToast('AI: Copac 3D generat!');
  } else if (q.includes('lava') || q.includes('arena')) {
    add({ name: 'AILava', type: 'hazard', color: '#ef4444', size: [10, 0.6, 10], pos: [px, py, pz - 4] });
    add({ name: 'AIBridge', type: 'normal', color: '#f97316', size: [3, 0.8, 10], pos: [px, py + 1.2, pz - 4] });
    showToast('AI: Zona Lava + Pod generata!');
  } else {
    add({ name: 'AIPart', type: 'normal', color: '#8b5cf6', size: [4, 2, 4], pos: [px, py + 1, pz] });
    showToast('AI: Bloc 3D adaugat!');
  }
}

el.studioAiBtn.addEventListener('click', () => {
  runStudioAI(el.studioAiInput.value);
  el.studioAiInput.value = '';
});

let staticFallbackWorlds = null;

async function loadWorlds() {
  const wsUrl = getServerWsUrl();
  const httpUrl = wsToHttpUrl(wsUrl);
  el.hubStatus.textContent = 'Se incarca...';
  try {
    const [res, resAll] = await Promise.all([
      fetch(`${httpUrl}/api/worlds`),
      fetch(`${httpUrl}/api/worlds?all=1`)
    ]);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const allData = resAll.ok ? await resAll.json() : { worlds: [] };
    const pendingCount = (allData.worlds || []).filter((w) => w.status === 'pending').length;
    el.approvalsBadge.textContent = String(pendingCount);
    el.approvalsBadge.classList.toggle('hidden', pendingCount === 0);

    cachedWorlds = data.worlds || [];
    renderWorlds(cachedWorlds);
    el.hubStatus.textContent = `Conectat (${cachedWorlds.length} jocuri)`;
  } catch (err) {
    try {
      const fbRes = await fetch('./worlds-fallback.json');
      if (fbRes.ok) {
        const fb = await fbRes.json();
        staticFallbackWorlds = fb.fullWorlds || {};
        cachedWorlds = fb.worlds || [];
        renderWorlds(cachedWorlds);
        el.hubStatus.textContent = `Web Solo (${cachedWorlds.length} jocuri)`;
        return;
      }
    } catch {}
    el.hubStatus.textContent = 'Server indisponibil';
    el.worldsGrid.innerHTML = `<div class="hint-text">Nu ma pot conecta la ${httpUrl}. Verifica adresa serverului.</div>`;
  }
}

function renderWorlds(worlds) {
  const recentIds = getRecentWorldIds();
  const recentWorlds = recentIds.map((id) => worlds.find((w) => w.id === id)).filter(Boolean);
  el.continueGrid.innerHTML = '';
  el.continueSection.classList.toggle('hidden', recentWorlds.length === 0);
  for (const rw of recentWorlds) {
    el.continueGrid.appendChild(buildWorldCard(rw));
  }

  el.worldsGrid.innerHTML = '';
  const list = activeGenreFilter === 'all' ? worlds : worlds.filter((w) => w.genre === activeGenreFilter);
  for (const w of list) {
    el.worldsGrid.appendChild(buildWorldCard(w));
  }
}

async function sendFriendRequest(targetName) {
  const from = el.playerName.value.trim() || 'Player';
  const to = String(targetName || '').trim();
  if (!to) return;
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  try {
    const res = await fetch(`${httpUrl}/api/friends/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to })
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Nu s-a putut trimite cererea.');
      return;
    }
    showToast(
      data.status === 'accepted'
        ? `Tu si ${to} sunteti acum prieteni!`
        : data.status === 'already_friends'
          ? `${to} este deja prietenul tau.`
          : `Cerere trimisa catre ${to}!`
    );
    await loadFriends();
    if (!el.friendsModal.classList.contains('hidden')) await openFriendsModal();
  } catch {
    showToast('Eroare la trimiterea cererii de prietenie.');
  }
}

async function loadFriends() {
  const myName = el.playerName.value.trim() || 'Player';
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  try {
    const res = await fetch(`${httpUrl}/api/friends?name=${encodeURIComponent(myName)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const pendingCount = (data.incoming || []).length;
    el.friendsBadge.textContent = String(pendingCount);
    el.friendsBadge.classList.toggle('hidden', pendingCount === 0);

    el.friendsStrip.innerHTML = '';
    if (!data.friends || data.friends.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'hint-text';
      empty.textContent = 'Nu ai prieteni adaugati inca. Apasa "+ Adauga / Cereri" ca sa adaugi prieteni.';
      el.friendsStrip.appendChild(empty);
      return data;
    }

    for (const f of data.friends) {
      const card = document.createElement('div');
      card.className = 'friend-pill-card';

      const circle = document.createElement('div');
      circle.className = 'friend-avatar-circle';
      circle.textContent = (f.name[0] || 'P').toUpperCase();
      const dot = document.createElement('span');
      dot.className = `friend-status-dot ${f.online ? 'online' : ''}`;
      circle.appendChild(dot);

      const fname = document.createElement('div');
      fname.className = 'friend-name';
      fname.textContent = f.name;

      const sub = document.createElement('div');
      sub.className = 'friend-sub';
      sub.textContent = f.online ? `In: ${f.worldName}` : 'Offline';

      card.append(circle, fname, sub);
      if (f.online && f.worldId) {
        const jBtn = document.createElement('button');
        jBtn.className = 'btn btn-primary btn-sm';
        jBtn.textContent = '▶ Join';
        jBtn.addEventListener('click', () => joinWorld(f.worldId, 'play'));
        card.appendChild(jBtn);
      }
      el.friendsStrip.appendChild(card);
    }
    return data;
  } catch {
    return null;
  }
}

async function openFriendsModal() {
  el.friendsModal.classList.remove('hidden');
  const myName = el.playerName.value.trim() || 'Player';
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  const data = await loadFriends();
  el.friendsModalBody.innerHTML = '';
  if (!data) {
    el.friendsModalBody.innerHTML = '<div class="hint-text">Server indisponibil.</div>';
    return;
  }

  const addSection = (titleText) => {
    const h = document.createElement('div');
    h.className = 'sub-label';
    h.textContent = titleText;
    el.friendsModalBody.appendChild(h);
  };

  if (data.incoming.length > 0) {
    addSection('Cereri primite');
    for (const reqItem of data.incoming) {
      const row = document.createElement('div');
      row.className = 'approval-item';
      row.innerHTML = `<strong>${reqItem.name}</strong>`;
      const btns = document.createElement('div');
      btns.className = 'approval-actions';

      const accBtn = document.createElement('button');
      accBtn.className = 'btn btn-primary btn-sm';
      accBtn.textContent = '✓ Accepta';
      accBtn.addEventListener('click', async () => {
        await fetch(`${httpUrl}/api/friends/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: myName, from: reqItem.name, accept: true })
        });
        await openFriendsModal();
      });

      const decBtn = document.createElement('button');
      decBtn.className = 'btn btn-danger btn-sm';
      decBtn.textContent = '✕ Refuza';
      decBtn.addEventListener('click', async () => {
        await fetch(`${httpUrl}/api/friends/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: myName, from: reqItem.name, accept: false })
        });
        await openFriendsModal();
      });

      btns.append(accBtn, decBtn);
      row.appendChild(btns);
      el.friendsModalBody.appendChild(row);
    }
  }

  if (data.onlineUsers && data.onlineUsers.length > 0) {
    addSection('Jucatori online acum');
    for (const u of data.onlineUsers) {
      const row = document.createElement('div');
      row.className = 'approval-item';
      row.innerHTML = `<div><strong>${u.name}</strong> <span class="brand-sub">(${u.worldName})</span></div>`;
      const addBtn = document.createElement('button');
      addBtn.className = 'btn btn-secondary btn-sm';
      addBtn.textContent = u.requested ? 'Cerere trimisa' : '+ Adauga Friend';
      addBtn.disabled = Boolean(u.requested);
      addBtn.addEventListener('click', () => sendFriendRequest(u.name));
      row.appendChild(addBtn);
      el.friendsModalBody.appendChild(row);
    }
  }

  addSection('Lista ta de prieteni');
  if (data.friends.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'hint-text';
    empty.textContent = 'Niciun prieten adaugat.';
    el.friendsModalBody.appendChild(empty);
  } else {
    for (const f of data.friends) {
      const row = document.createElement('div');
      row.className = 'approval-item';
      row.innerHTML = `<div><strong>${f.name}</strong> <span class="brand-sub">${f.online ? `• In ${f.worldName}` : '• Offline'}</span></div>`;
      const btns = document.createElement('div');
      btns.className = 'approval-actions';
      if (f.online && f.worldId) {
        const jBtn = document.createElement('button');
        jBtn.className = 'btn btn-primary btn-sm';
        jBtn.textContent = '▶ Join';
        jBtn.addEventListener('click', () => {
          el.friendsModal.classList.add('hidden');
          joinWorld(f.worldId, 'play');
        });
        btns.appendChild(jBtn);
      }
      const remBtn = document.createElement('button');
      remBtn.className = 'btn btn-danger btn-sm';
      remBtn.textContent = 'Sterge';
      remBtn.addEventListener('click', async () => {
        await fetch(`${httpUrl}/api/friends/remove`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: myName, friend: f.name })
        });
        await openFriendsModal();
      });
      btns.appendChild(remBtn);
      row.appendChild(btns);
      el.friendsModalBody.appendChild(row);
    }
  }
}

el.hubFriendsBtn.addEventListener('click', openFriendsModal);
el.friendsManageBtn.addEventListener('click', openFriendsModal);
el.friendsCloseBtn.addEventListener('click', () => el.friendsModal.classList.add('hidden'));
el.friendAddSendBtn.addEventListener('click', async () => {
  await sendFriendRequest(el.friendAddInput.value);
  el.friendAddInput.value = '';
});
el.playerName.addEventListener('change', loadFriends);

el.refreshWorldsBtn.addEventListener('click', () => {
  loadWorlds();
  loadFriends();
});
el.backHubBtn.addEventListener('click', leaveWorldToHub);
el.saveWorldBtn.addEventListener('click', () => sendWS({ type: 'world:save' }));
el.respawnBtn.addEventListener('click', respawnLocalPlayer);

if (el.nextLevelBtn) {
  el.nextLevelBtn.addEventListener('click', () => {
    if (state.transitioningLevel || !state.world || !state.world.nextWorldId) return;
    state.transitioningLevel = true;
    el.nextLevelBtn.disabled = true;
    el.nextLevelBtn.blur();
    el.levelCompleteOverlay.classList.add('hidden');
    joinWorld(state.world.nextWorldId, 'play');
  });
}
if (el.replayLevelBtn) {
  el.replayLevelBtn.addEventListener('click', () => {
    el.levelCompleteOverlay.classList.add('hidden');
    respawnLocalPlayer();
    state.speedrunStart = performance.now();
    state.iqIndex = 0;
    state.iqScore = 85;
    if (state.world && state.world.gameMode === 'iq') renderIQQuestion();
  });
}
if (el.hubLevelBtn) {
  el.hubLevelBtn.addEventListener('click', leaveWorldToHub);
}

el.fullscreenBtn.addEventListener('click', () => {
  if (window.bloxforgeAPI) window.bloxforgeAPI.toggleFullscreen();
});

if (el.soundToggleBtn) {
  el.soundToggleBtn.addEventListener('click', () => {
    const muted = sound.toggleMute();
    el.soundToggleBtn.textContent = muted ? '🔇 Mut' : '🔊 Sunet';
  });
}

function openSecondWindow(worldId) {
  if (!window.bloxforgeAPI) return;
  const suffix = Math.floor(10 + Math.random() * 89);
  window.bloxforgeAPI.openPlayerWindow({
    worldId: worldId || (state.world && state.world.id) || 'plaza',
    serverUrl: getServerWsUrl(),
    mode: 'play',
    name: `Player_${suffix}`
  });
}

el.hubSecondWindowBtn.addEventListener('click', () => openSecondWindow('plaza'));
el.spawnSecondPlayerBtn.addEventListener('click', () => openSecondWindow());

// Create World Modal
el.openCreateModalBtn.addEventListener('click', () => el.createModal.classList.remove('hidden'));
el.cancelCreateBtn.addEventListener('click', () => el.createModal.classList.add('hidden'));
el.confirmCreateBtn.addEventListener('click', async () => {
  const name = el.newWorldName.value.trim();
  if (!name) return;
  const httpUrl = wsToHttpUrl(getServerWsUrl());
  try {
    const res = await fetch(`${httpUrl}/api/worlds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        description: el.newWorldDesc.value.trim(),
        creator: el.playerName.value.trim() || 'Player',
        gameMode: el.newWorldMode.value,
        themeColor: el.newWorldColor.value
      })
    });
    const data = await res.json();
    el.createModal.classList.add('hidden');
    el.newWorldName.value = '';
    el.newWorldDesc.value = '';
    await loadWorlds();
    if (data.world && data.world.id) {
      joinWorld(data.world.id, 'studio');
    }
  } catch (err) {
    showToast('Eroare la crearea lumii');
  }
});

// --- Input & Viewport Interaction ---
window.addEventListener('keydown', (e) => {
  if (el.gameView.classList.contains('hidden')) return;

  if (e.key === '/' && !isTypingFocused()) {
    e.preventDefault();
    el.chatInput.focus();
    return;
  }
  if (e.key === 'Enter' && !isTypingFocused()) {
    e.preventDefault();
    el.chatInput.focus();
    return;
  }
  if (isTypingFocused()) return;

  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') state.input.forward = true;
  if (k === 's' || e.key === 'ArrowDown') state.input.backward = true;
  if (k === 'a' || e.key === 'ArrowLeft') state.input.left = true;
  if (k === 'd' || e.key === 'ArrowRight') state.input.right = true;
  if (e.code === 'Space') state.input.jump = true;
  if (e.key === 'Shift') state.input.sprint = true;
  if (k === 'r') {
    respawnLocalPlayer();
    if (state.world && state.world.gameMode === 'speedrun') state.speedrunStart = performance.now();
  }
  if (k === 'f') fireRivalsBlaster();
  if (k === 'q' && state.world && state.world.gameMode === 'rivals' && state.mode === 'play') {
    state.scoped = !state.scoped;
    updateGameModeHUD();
  }
  if (e.key === 'Delete' && state.mode === 'studio' && state.selectedBlockId) {
    sendWS({ type: 'block:remove', id: state.selectedBlockId });
    state.selectedBlockId = null;
    refreshInspector();
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') state.input.forward = false;
  if (k === 's' || e.key === 'ArrowDown') state.input.backward = false;
  if (k === 'a' || e.key === 'ArrowLeft') state.input.left = false;
  if (k === 'd' || e.key === 'ArrowRight') state.input.right = false;
  if (e.code === 'Space') state.input.jump = false;
  if (e.key === 'Shift') state.input.sprint = false;
});

el.viewport.addEventListener('contextmenu', (e) => e.preventDefault());

el.viewport.addEventListener('mousedown', (e) => {
  if (e.button === 2 || e.button === 1) {
    state.camera.dragging = true;
    state.camera.lastX = e.clientX;
    state.camera.lastY = e.clientY;
    state.camera.movedWhileDrag = false;
  } else if (e.button === 0 && state.mode === 'studio') {
    handleStudioClick(e);
  } else if (e.button === 0 && state.mode === 'play' && state.world && state.world.gameMode === 'rivals') {
    fireRivalsBlaster();
  }
});

window.addEventListener('mousemove', (e) => {
  if (!state.camera.dragging) return;
  const dx = e.clientX - state.camera.lastX;
  const dy = e.clientY - state.camera.lastY;
  state.camera.lastX = e.clientX;
  state.camera.lastY = e.clientY;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) state.camera.movedWhileDrag = true;

  state.camera.yaw -= dx * 0.007;
  state.camera.pitch = Math.max(-0.35, Math.min(1.25, state.camera.pitch + dy * 0.006));
});

window.addEventListener('mouseup', () => {
  state.camera.dragging = false;
});

el.viewport.addEventListener(
  'wheel',
  (e) => {
    state.camera.distance = Math.max(4, Math.min(35, state.camera.distance + e.deltaY * 0.01));
  },
  { passive: true }
);

function handleStudioClick(e) {
  const rect = el.viewport.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);
  const meshes = Array.from(state.blockMeshes.values());
  const hits = raycaster.intersectObjects(meshes, false);
  if (hits.length === 0) {
    state.selectedBlockId = null;
    refreshInspector();
    return;
  }

  const hit = hits[0];
  const blockId = hit.object.userData.blockId;

  if (state.studioTool === 'select') {
    state.selectedBlockId = blockId;
    refreshInspector();
  } else if (state.studioTool === 'place') {
    const preset = state.placePreset;
    const normal = hit.face ? hit.face.normal.clone() : new THREE.Vector3(0, 1, 0);
    const point = hit.point.clone();

    const snap = (v) => Math.round(v * 2) / 2;
    const pos = [
      snap(point.x + normal.x * (preset.size[0] / 2)),
      snap(point.y + normal.y * (preset.size[1] / 2)),
      snap(point.z + normal.z * (preset.size[2] / 2))
    ];

    sendWS({
      type: 'block:add',
      block: {
        name: preset.type === 'normal' ? 'Part' : preset.type,
        type: preset.type,
        color: preset.color,
        size: [...preset.size],
        pos
      }
    });
  }
}

// --- Main Loop ---
let prevTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;

  if (el.gameView.classList.contains('hidden')) return;

  // Drift clouds gently & animate sky/glows
  skyMat.uniforms.uTime.value = now * 0.001;
  cloudGroup.children.forEach((c, idx) => {
    c.position.x += (0.8 + (idx % 3) * 0.3) * dt;
    if (c.position.x > 95) c.position.x = -95;
  });
  for (const g of animatedGlowMeshes) {
    g.glowMesh.material.opacity = g.baseOpacity * (0.72 + 0.28 * Math.sin(now * 0.001 * g.speed));
  }

  // Spin animated blocks visually
  for (const b of state.blocks) {
    if (b.spin) {
      const mesh = state.blockMeshes.get(b.id);
      if (mesh) mesh.rotation.y += b.spin * dt;
    }
  }
  updateSelectionOutline();

  // Step local player physics (paused while Victory / Next Level overlay is open)
  const overlayVisible = el.levelCompleteOverlay && !el.levelCompleteOverlay.classList.contains('hidden');
  if (state.localAvatar && !overlayVisible) {
    const zeroGActive = isZeroGActive();
    const events = stepPlayerPhysics(state.physics, state.blocks, state.input, state.camera.yaw, dt, { zeroG: zeroGActive });

    if (events.jumped) sound.playJump();
    if (events.bounced) sound.playBounce();
    if (events.hitHazard) {
      respawnLocalPlayer();
      sound.playHazard();
      if (state.world && state.world.gameMode === 'speedrun') state.speedrunStart = performance.now();
      showToast('Ai atins zona periculoasa — Respawn!');
    }
    if (events.hitGoal && state.goalCooldown <= 0) {
      state.goalCooldown = 4;
      sound.playVictory();
      const lvl = (state.world && state.world.level) || 1;
      if (state.world && state.world.gameMode === 'speedrun') {
        const elapsedSec = (now - state.speedrunStart) / 1000;
        if (state.speedrunBest <= 0 || elapsedSec < state.speedrunBest) {
          state.speedrunBest = elapsedSec;
          try {
            localStorage.setItem('nexablox_speedrun_best', String(elapsedSec));
          } catch {}
          updateGameModeHUD();
        }
        showToast(`SPEEDRUN COMPLET: ${elapsedSec.toFixed(2)}s!`);
        sendWS({ type: 'goal:reached', timeSec: elapsedSec });
        state.speedrunStart = now;
        showLevelCompleteOverlay(`Ai terminat Level ${lvl} in ${elapsedSec.toFixed(2)}s!`);
      } else {
        showToast('Felicitari! Ai ajuns la Finish!');
        sendWS({ type: 'goal:reached' });
        showLevelCompleteOverlay(`Ai terminat Level ${lvl}! Apasa Next Level pentru continuare.`);
      }
    }
    if (state.world && state.world.gameMode === 'speedrun' && state.mode === 'play') {
      el.speedrunTime.textContent = `${((now - state.speedrunStart) / 1000).toFixed(2)}s`;
    }

    // Smooth Sniper Scope & Sprint FOV zoom
    const targetFov = state.scoped ? 25 : (state.input.sprint && (state.input.forward || state.input.backward || state.input.left || state.input.right) ? 71 : 65);
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
      camera.updateProjectionMatrix();
    }
    if (state.goalCooldown > 0) state.goalCooldown -= dt;

    // Project crisp contact shadow directly onto nearest surface below player
    const px = state.physics.pos[0];
    const pyFeet = state.physics.pos[1] - PLAYER_HALF_H;
    const pz = state.physics.pos[2];
    let groundY = -Infinity;
    for (const b of state.blocks) {
      const hx = b.size[0] / 2;
      const hy = b.size[1] / 2;
      const hz = b.size[2] / 2;
      if (px >= b.pos[0] - hx && px <= b.pos[0] + hx && pz >= b.pos[2] - hz && pz <= b.pos[2] + hz) {
        const topY = b.pos[1] + hy;
        if (topY <= pyFeet + 0.35 && topY > groundY) groundY = topY;
      }
    }
    if (groundY > -100) {
      const heightAbove = Math.max(0, pyFeet - groundY);
      contactShadow.visible = heightAbove < 18;
      contactShadow.position.set(px, groundY + 0.025, pz);
      const s = Math.max(0.35, 1 - heightAbove * 0.045);
      contactShadow.scale.set(s, s, 1);
      contactShadow.material.opacity = Math.max(0.08, 0.38 - heightAbove * 0.02);
    } else {
      contactShadow.visible = false;
    }

    // Drift atmospheric particles softly around the player
    ambientParticles.position.set(px, Math.max(0, pyFeet - 1), pz);
    const pAttr = ambientParticles.geometry.attributes.position;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let y = pAttr.array[i * 3 + 1] + (0.35 + (i % 5) * 0.12) * dt;
      if (y > 14) y = 0.2;
      pAttr.array[i * 3 + 1] = y;
    }
    pAttr.needsUpdate = true;

    state.localAvatar.root.position.set(
      state.physics.pos[0],
      state.physics.pos[1],
      state.physics.pos[2]
    );
    // Smooth circular angle interpolation
    let angleDiff = state.physics.rotY - state.localAvatar.root.rotation.y;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    state.localAvatar.root.rotation.y += angleDiff * Math.min(1, dt * 16);
    animateAvatar(state.localAvatar, state.physics.anim, dt);

    // Keep dynamic shadow frustum centered near player
    dirLight.position.set(
      state.physics.pos[0] + 35,
      state.physics.pos[1] + 65,
      state.physics.pos[2] + 30
    );
    dirLight.target.position.set(state.physics.pos[0], state.physics.pos[1], state.physics.pos[2]);
    dirLight.target.updateMatrixWorld();

    // Send position updates at ~20 Hz
    if (now - state.lastNetSend >= 50) {
      state.lastNetSend = now;
      sendWS({
        type: 'move',
        pos: state.physics.pos.map((n) => Math.round(n * 100) / 100),
        rotY: Math.round(state.physics.rotY * 100) / 100,
        anim: state.physics.anim
      });
    }

    // Orbit 3rd-person camera around player
    const target = new THREE.Vector3(
      state.physics.pos[0],
      state.physics.pos[1] + 1.2,
      state.physics.pos[2]
    );
    const dist = state.camera.distance;
    const horiz = Math.cos(state.camera.pitch) * dist;
    const camX = target.x + Math.sin(state.camera.yaw) * horiz;
    const camY = target.y + Math.sin(state.camera.pitch) * dist;
    const camZ = target.z + Math.cos(state.camera.yaw) * horiz;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(target);
    skyDome.position.copy(camera.position);
  }

  // Animate & collect coins in social mode
  for (const c of state.coins) {
    if (c.cooldown > 0) {
      c.cooldown -= dt;
      c.mesh.visible = c.cooldown <= 0;
      continue;
    }
    c.mesh.rotation.y += 2.5 * dt;
    c.mesh.position.y = c.baseY + Math.sin(now * 0.004) * 0.2;
    if (state.localAvatar) {
      const dx = state.physics.pos[0] - c.mesh.position.x;
      const dy = state.physics.pos[1] - c.mesh.position.y;
      const dz = state.physics.pos[2] - c.mesh.position.z;
      if (dx * dx + dy * dy + dz * dz < 2.4) {
        c.cooldown = 8;
        c.mesh.visible = false;
        sound.playCoin();
        sendWS({ type: 'coin:collect' });
        showToast('+10 Scor!', 900);
      }
    }
  }

  // Update Rivals laser beams
  for (let i = state.lasers.length - 1; i >= 0; i--) {
    const l = state.lasers[i];
    l.ttl -= dt;
    if (l.ttl <= 0) {
      scene.remove(l.mesh);
      l.mesh.geometry.dispose();
      l.mesh.material.dispose();
      state.lasers.splice(i, 1);
    } else {
      l.mesh.material.opacity = l.ttl / (l.maxTtl || 0.45);
    }
  }

  // Interpolate remote players
  for (const rp of state.remotePlayers.values()) {
    rp.avatar.root.position.lerp(rp.avatar.targetPos, Math.min(1, dt * 14));
    rp.avatar.root.rotation.y = rp.avatar.targetRotY;
    animateAvatar(rp.avatar, rp.avatar.animState, dt);
  }

  // Update Blox Rivals AI bots (active only in rivals when no real players are online)
  if (state.rivalsBots.size > 0 && state.localAvatar) {
    for (const bot of state.rivalsBots.values()) {
      if (bot.respawnTimer > 0) {
        bot.respawnTimer -= dt;
        if (bot.respawnTimer <= 0) {
          bot.hp = 100;
          bot.pos = [(Math.random() - 0.5) * 32, bot.baseY, (Math.random() - 0.5) * 32];
          bot.avatar.root.position.set(bot.pos[0], bot.pos[1], bot.pos[2]);
          bot.avatar.root.visible = true;
        }
        continue;
      }
      const dx = bot.target[0] - bot.pos[0];
      const dz = bot.target[2] - bot.pos[2];
      const dist = Math.hypot(dx, dz);
      if (dist < 1.5) {
        bot.target = [(Math.random() - 0.5) * 40, bot.baseY, (Math.random() - 0.5) * 38];
      } else {
        const speed = 7.2;
        bot.pos[0] += (dx / dist) * speed * dt;
        bot.pos[2] += (dz / dist) * speed * dt;
        bot.avatar.root.rotation.y = Math.atan2(-(dx / dist), -(dz / dist));
      }

      bot.jumpTimer -= dt;
      if (bot.jumpTimer <= 0 && bot.jumpY <= 0.01) {
        bot.jumpVel = 12;
        bot.jumpTimer = 2 + Math.random() * 3.5;
      }
      if (bot.jumpY > 0 || bot.jumpVel > 0) {
        bot.jumpVel -= 26 * dt;
        bot.jumpY += bot.jumpVel * dt;
        if (bot.jumpY < 0) {
          bot.jumpY = 0;
          bot.jumpVel = 0;
        }
      }

      bot.avatar.root.position.set(bot.pos[0], bot.baseY + bot.jumpY, bot.pos[2]);
      animateAvatar(bot.avatar, bot.jumpY > 0.1 ? 'jump' : 'walk', dt);

      if (state.mode === 'play') {
        bot.shootTimer -= dt;
        if (bot.shootTimer <= 0) {
          bot.shootTimer = 2.6 + Math.random() * 2.5;
          const bOrigin = [bot.pos[0], bot.baseY + bot.jumpY + 0.65, bot.pos[2]];
          const pPos = state.physics.pos;
          const targetPt = [
            pPos[0] + (Math.random() - 0.5) * 4.5,
            pPos[1] + (Math.random() - 0.5) * 2.2,
            pPos[2] + (Math.random() - 0.5) * 4.5
          ];
          spawnLaserBeam(bOrigin, targetPt, bot.info.color);
          if (Math.hypot(targetPt[0] - pPos[0], targetPt[2] - pPos[2]) < 1.2 && Math.abs(targetPt[1] - pPos[1]) < 1.6) {
            state.hp = Math.max(0, state.hp - 10);
            updateGameModeHUD();
            sound.playHit();
            if (state.hp <= 0) {
              state.deaths += 1;
              bot.info.kills += 1;
              state.hp = 100;
              respawnLocalPlayer();
              sound.playHazard();
              showToast(`Eliminat de ${bot.info.name}! Respawn...`, 1600);
              updateGameModeHUD();
              refreshPlayerList();
            }
          }
        }
      }
    }
  }

  // Keep directional shadow frustum centered on player across long multi-level courses
  if (state.localAvatar) {
    const sx = state.physics.pos[0];
    const sz = state.physics.pos[2];
    dirLight.position.set(sx + 35, 65, sz + 30);
    dirLight.target.position.set(sx, 0, sz);
    dirLight.target.updateMatrixWorld();
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

// --- Avatar Studio & Local Roblox Scanner ---
const avatarStudio = createAvatarStudio({
  onSave(nextCfg) {
    state.avatarConfig = nextCfg;
    el.playerColor.value = nextCfg.torsoColor;
    saveAvatarLocal(nextCfg);

    if (state.localAvatar) {
      playersGroup.remove(state.localAvatar.root);
      disposeAvatar(state.localAvatar);
      state.localAvatar = createAvatar({
        name: el.playerName.value.trim() || 'Player',
        color: nextCfg.torsoColor,
        avatar: nextCfg,
        hasBlaster: state.world && state.world.gameMode === 'rivals'
      });
      playersGroup.add(state.localAvatar.root);
      refreshPlayerList();
    }
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      sendWS({ type: 'avatar:update', avatar: nextCfg });
      showToast('Avatar actualizat in multiplayer!');
    }
  }
});

el.hubAvatarBtn.addEventListener('click', () => avatarStudio.open(state.avatarConfig));
el.gameAvatarBtn.addEventListener('click', () => avatarStudio.open(state.avatarConfig));

async function runRobloxScan() {
  if (!window.bloxforgeAPI || !window.bloxforgeAPI.scanRoblox) {
    el.robloxScanText.textContent = 'Scanner disponibil doar in aplicatia desktop Electron.';
    return;
  }
  try {
    const scan = await window.bloxforgeAPI.scanRoblox();
    if (!scan.installed) {
      el.robloxScanText.textContent = 'Aplicatia Roblox nu a fost detectata in AppData\\Local\\Roblox.';
      el.launchRobloxPlayerBtn.classList.add('hidden');
      el.launchRobloxStudioBtn.classList.add('hidden');
      return;
    }
    const parts = [];
    if (scan.playerExe) parts.push('Roblox Player detectat');
    if (scan.studioExe) parts.push('Roblox Studio detectat');
    if (scan.localProjects && scan.localProjects.length > 0) {
      parts.push(`${scan.localProjects.length} proiecte .rbxl locale`);
    }
    el.robloxScanText.textContent = parts.length > 0
      ? `${parts.join(' • ')} (${scan.versionCount} versiuni)`
      : 'Folder Roblox detectat, fara executabile active.';
    el.launchRobloxPlayerBtn.classList.toggle('hidden', !scan.playerExe);
    el.launchRobloxStudioBtn.classList.toggle('hidden', !scan.studioExe);
  } catch {
    el.robloxScanText.textContent = 'Nu s-a putut scana instalarea locala Roblox.';
  }
}

el.scanRobloxBtn.addEventListener('click', runRobloxScan);
el.launchRobloxPlayerBtn.addEventListener('click', async () => {
  if (window.bloxforgeAPI) await window.bloxforgeAPI.launchRoblox('player');
});
el.launchRobloxStudioBtn.addEventListener('click', async () => {
  if (window.bloxforgeAPI) await window.bloxforgeAPI.launchRoblox('studio');
});

const touchControls = initTouchControls({
  input: state.input,
  cameraState: state.camera,
  viewportEl: el.viewport,
  onShoot: fireRivalsBlaster
});

el.serverUrl.addEventListener('change', () => {
  try {
    localStorage.setItem(SERVER_STORAGE_KEY, el.serverUrl.value.trim());
  } catch {
    // ignore
  }
});

// --- PWA / Web Installer Setup ---
let deferredInstallPrompt = null;
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (el.pwaPromptBtn) el.pwaPromptBtn.classList.remove('hidden');
});

async function openInstallModal() {
  if (!el.installModal) return;
  const httpBase = wsToHttpUrl(getServerWsUrl());
  el.installLinksList.innerHTML = `<a href="${httpBase}/install" target="_blank" style="color:#7dd3fc;">${httpBase}/install</a>`;
  el.installModal.classList.remove('hidden');
  try {
    const res = await fetch(`${httpBase}/api/health`);
    const data = await res.json();
    const urls = [];
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      urls.push(`${window.location.origin}/install`);
    }
    if (data && Array.isArray(data.ips)) {
      for (const ip of data.ips) {
        const u = `http://${ip}:${data.port}/install`;
        if (!urls.includes(u)) urls.push(u);
      }
    }
    if (urls.length > 0) {
      el.installLinksList.innerHTML = urls
        .map((u) => `<a href="${u}" target="_blank" style="color:#7dd3fc;">${u}</a>`)
        .join('<br />');
    }
  } catch {
    // keep default link
  }
}

if (el.hubInstallBtn) {
  el.hubInstallBtn.addEventListener('click', openInstallModal);
}
if (el.installCloseBtn) {
  el.installCloseBtn.addEventListener('click', () => el.installModal.classList.add('hidden'));
}
if (el.installModal) {
  el.installModal.addEventListener('click', (e) => {
    if (e.target === el.installModal) el.installModal.classList.add('hidden');
  });
}
if (el.pwaPromptBtn) {
  el.pwaPromptBtn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    el.pwaPromptBtn.classList.add('hidden');
  });
}

function applyAdminVisibility() {
  const showAdmin = Boolean(state.isAdmin);
  if (el.hubApprovalsBtn) el.hubApprovalsBtn.classList.toggle('hidden', !showAdmin);
  if (el.ctxDeleteBtn) el.ctxDeleteBtn.classList.toggle('hidden', !showAdmin);
  if (el.saveWorldBtn && !showAdmin) el.saveWorldBtn.classList.add('hidden');
}

// --- Startup Initialization ---
async function init() {
  el.playerColor.value = state.avatarConfig.torsoColor || randomNiceColor();
  state.isAdmin = Boolean(window.bloxforgeAPI) || location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  applyAdminVisibility();

  if (window.bloxforgeAPI) {
    try {
      const info = await window.bloxforgeAPI.getServerInfo();
      el.serverUrl.value = info.wsUrl;
      const lanLink = info.ips && info.ips.length > 0 ? `http://${info.ips[0]}:${info.port}/install` : `http://127.0.0.1:${info.port}/install`;
      el.lanInfo.innerHTML = `Server activ! Deschide pe telefonul Android (Wi-Fi): <a href="${lanLink}" style="color:#7dd3fc;text-decoration:underline;">${lanLink}</a>`;
    } catch {
      // Fallback to default URL
    }
  } else {
    el.hubSecondWindowBtn.classList.add('hidden');
    el.spawnSecondPlayerBtn.classList.add('hidden');
    const scanBar = document.getElementById('roblox-scan-bar');
    if (scanBar) scanBar.classList.add('hidden');
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      el.serverUrl.value = getDefaultWsUrl();
      el.lanInfo.innerHTML = `Link activ pentru instalare Chrome/Android: <a href="${window.location.origin}/install" style="color:#7dd3fc;text-decoration:underline;">${window.location.origin}/install</a>`;
    } else {
      try {
        const savedUrl = localStorage.getItem(SERVER_STORAGE_KEY);
        if (savedUrl) el.serverUrl.value = savedUrl;
      } catch {
        // ignore
      }
    }
  }

  const params = new URLSearchParams(window.location.search);
  const qName = params.get('name');
  const qServer = params.get('serverUrl');
  const qWorld = params.get('worldId');
  const qMode = params.get('mode') || 'play';

  if (qName) el.playerName.value = qName;
  if (qServer) el.serverUrl.value = qServer;

  await Promise.all([loadWorlds(), loadFriends(), runRobloxScan()]);

  if (qWorld) {
    joinWorld(qWorld, qMode);
  }
}

init();
