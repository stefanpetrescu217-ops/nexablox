import * as THREE from 'three';
import {
  DEFAULT_AVATAR,
  AVATAR_PRESETS,
  normalizeAvatarConfig,
  createAvatar,
  disposeAvatar,
  animateAvatar
} from './avatar.js';

export function createAvatarStudio({ onSave }) {
  const modal = document.getElementById('avatar-modal');
  const canvas = document.getElementById('avatar-preview-canvas');

  const controls = {
    skinColor: document.getElementById('av-skin-color'),
    torsoColor: document.getElementById('av-torso-color'),
    armColor: document.getElementById('av-arm-color'),
    legColor: document.getElementById('av-leg-color'),
    hat: document.getElementById('av-hat'),
    hatColor: document.getElementById('av-hat-color'),
    face: document.getElementById('av-face'),
    accessory: document.getElementById('av-accessory'),
    accessoryColor: document.getElementById('av-accessory-color'),
    scale: document.getElementById('av-scale'),
    scaleLabel: document.getElementById('av-scale-val'),
    animPreview: document.getElementById('av-anim-preview'),
    closeBtn: document.getElementById('av-close-btn'),
    saveBtn: document.getElementById('av-save-btn'),
    randomBtn: document.getElementById('av-random-btn'),
    presetBtns: Array.from(document.querySelectorAll('.av-preset-btn'))
  };

  let draft = { ...DEFAULT_AVATAR };
  let previewRenderer = null;
  let previewScene = null;
  let previewCamera = null;
  let previewAvatar = null;
  let rafId = null;
  let turntableYaw = Math.PI; // face camera (+Z looks at -Z avatar front)
  let dragging = false;
  let lastX = 0;

  function ensureThree() {
    if (previewRenderer) return;
    previewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    previewRenderer.setSize(340, 380, false);

    previewScene = new THREE.Scene();
    previewCamera = new THREE.PerspectiveCamera(42, 340 / 380, 0.1, 50);
    previewCamera.position.set(0, 1.15, 5.2);
    previewCamera.lookAt(0, 0.55, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.15);
    previewScene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(3, 5, 4);
    previewScene.add(keyLight);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.5, 0.25, 32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.2 })
    );
    pedestal.position.y = -1.28;
    previewScene.add(pedestal);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.36, 0.03, 8, 36),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.6 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.16;
    previewScene.add(ring);

    canvas.addEventListener('mousedown', (e) => {
      dragging = true;
      lastX = e.clientX;
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      turntableYaw += dx * 0.012;
    });
    window.addEventListener('mouseup', () => {
      dragging = false;
    });
  }

  function rebuildPreviewMesh() {
    if (!previewScene) return;
    if (previewAvatar) {
      previewScene.remove(previewAvatar.root);
      disposeAvatar(previewAvatar);
      previewAvatar = null;
    }
    previewAvatar = createAvatar({
      name: 'Preview',
      color: draft.torsoColor,
      avatar: draft,
      showNameTag: false
    });
    previewAvatar.root.rotation.y = turntableYaw;
    previewScene.add(previewAvatar.root);
  }

  function syncControlsFromDraft() {
    controls.skinColor.value = draft.skinColor;
    controls.torsoColor.value = draft.torsoColor;
    controls.armColor.value = draft.armColor;
    controls.legColor.value = draft.legColor;
    controls.hat.value = draft.hat;
    controls.hatColor.value = draft.hatColor;
    controls.face.value = draft.face;
    controls.accessory.value = draft.accessory;
    controls.accessoryColor.value = draft.accessoryColor;
    controls.scale.value = String(draft.scale);
    controls.scaleLabel.textContent = `${draft.scale.toFixed(2)}x`;
  }

  function readDraftFromControls() {
    draft = normalizeAvatarConfig({
      skinColor: controls.skinColor.value,
      torsoColor: controls.torsoColor.value,
      armColor: controls.armColor.value,
      legColor: controls.legColor.value,
      hat: controls.hat.value,
      hatColor: controls.hatColor.value,
      face: controls.face.value,
      accessory: controls.accessory.value,
      accessoryColor: controls.accessoryColor.value,
      scale: Number(controls.scale.value)
    });
    controls.scaleLabel.textContent = `${draft.scale.toFixed(2)}x`;
    rebuildPreviewMesh();
  }

  [
    controls.skinColor,
    controls.torsoColor,
    controls.armColor,
    controls.legColor,
    controls.hat,
    controls.hatColor,
    controls.face,
    controls.accessory,
    controls.accessoryColor,
    controls.scale
  ].forEach((el) => el.addEventListener('input', readDraftFromControls));

  controls.presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = AVATAR_PRESETS[btn.dataset.preset];
      if (!preset) return;
      draft = { ...preset };
      syncControlsFromDraft();
      rebuildPreviewMesh();
    });
  });

  controls.randomBtn.addEventListener('click', () => {
    const randHex = () =>
      '#' +
      Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .padStart(6, '0');
    const hats = ['none', 'cap', 'tophat', 'crown', 'halo', 'horns'];
    const faces = ['visor', 'smile', 'cool', 'robot'];
    const accs = ['none', 'backpack', 'wings', 'cape'];
    draft = normalizeAvatarConfig({
      skinColor: ['#fde047', '#fed7aa', '#cbd5e1', '#fca5a5', '#d9f99d'][Math.floor(Math.random() * 5)],
      torsoColor: randHex(),
      armColor: randHex(),
      legColor: randHex(),
      hat: hats[Math.floor(Math.random() * hats.length)],
      hatColor: randHex(),
      face: faces[Math.floor(Math.random() * faces.length)],
      accessory: accs[Math.floor(Math.random() * accs.length)],
      accessoryColor: randHex(),
      scale: Math.round((0.85 + Math.random() * 0.35) * 20) / 20
    });
    syncControlsFromDraft();
    rebuildPreviewMesh();
  });

  let prev = performance.now();
  function renderLoop(now) {
    if (modal.classList.contains('hidden')) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(renderLoop);
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    if (previewAvatar) {
      if (!dragging) turntableYaw += dt * 0.55;
      previewAvatar.root.rotation.y = turntableYaw;
      animateAvatar(previewAvatar, controls.animPreview.value || 'idle', dt);
    }
    previewRenderer.render(previewScene, previewCamera);
  }

  function open(currentAvatar) {
    ensureThree();
    draft = normalizeAvatarConfig(currentAvatar);
    turntableYaw = Math.PI + 0.3;
    syncControlsFromDraft();
    rebuildPreviewMesh();
    modal.classList.remove('hidden');
    prev = performance.now();
    if (!rafId) rafId = requestAnimationFrame(renderLoop);
  }

  function close() {
    modal.classList.add('hidden');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  controls.closeBtn.addEventListener('click', close);
  controls.saveBtn.addEventListener('click', () => {
    onSave({ ...draft });
    close();
  });

  return { open, close };
}
