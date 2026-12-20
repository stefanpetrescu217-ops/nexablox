export function initTouchControls({ input, cameraState, viewportEl, onShoot }) {
  const layer = document.getElementById('touch-controls');
  const joyBase = document.getElementById('touch-joystick');
  const joyStick = document.getElementById('touch-stick');
  const jumpBtn = document.getElementById('touch-jump-btn');
  const shootBtn = document.getElementById('touch-shoot-btn');
  const toggleBtn = document.getElementById('toggle-touch-btn');

  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  let enabled = isTouchDevice || window.innerWidth <= 900;

  function applyVisibility() {
    layer.classList.toggle('hidden', !enabled);
    if (toggleBtn) {
      toggleBtn.classList.toggle('btn-primary', enabled);
      toggleBtn.classList.toggle('btn-secondary', !enabled);
    }
  }
  applyVisibility();

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      enabled = !enabled;
      applyVisibility();
    });
  }

  // Virtual Joystick (Pointer Events work for both Touch & Mouse testing)
  let joyPointerId = null;
  const maxRadius = 42;

  function resetJoystick() {
    joyPointerId = null;
    joyStick.style.transform = 'translate(0px, 0px)';
    input.forward = false;
    input.backward = false;
    input.left = false;
    input.right = false;
    input.sprint = false;
  }

  function updateJoystick(clientX, clientY) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    joyStick.style.transform = `translate(${dx}px, ${dy}px)`;

    const nx = dx / maxRadius;
    const ny = dy / maxRadius;
    const dead = 0.25;
    input.left = nx < -dead;
    input.right = nx > dead;
    input.forward = ny < -dead;
    input.backward = ny > dead;
    input.sprint = dist > maxRadius * 0.85;
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    joyPointerId = e.pointerId;
    joyBase.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoystick(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointerup', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });
  joyBase.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });

  // Jump button
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    input.jump = true;
  });
  const releaseJump = () => {
    input.jump = false;
  };
  jumpBtn.addEventListener('pointerup', releaseJump);
  jumpBtn.addEventListener('pointercancel', releaseJump);

  // Shoot button (Rivals)
  shootBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onShoot) onShoot();
  });

  // Touch camera look on viewport
  let camTouchId = null;
  let camLastX = 0;
  let camLastY = 0;

  viewportEl.addEventListener(
    'touchstart',
    (e) => {
      if (camTouchId !== null || e.touches.length === 0) return;
      const t = e.changedTouches[0];
      camTouchId = t.identifier;
      camLastX = t.clientX;
      camLastY = t.clientY;
    },
    { passive: true }
  );

  viewportEl.addEventListener(
    'touchmove',
    (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === camTouchId) {
          const dx = t.clientX - camLastX;
          const dy = t.clientY - camLastY;
          camLastX = t.clientX;
          camLastY = t.clientY;
          cameraState.yaw -= dx * 0.008;
          cameraState.pitch = Math.max(-0.35, Math.min(1.25, cameraState.pitch + dy * 0.007));
        }
      }
    },
    { passive: true }
  );

  const endCamTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === camTouchId) camTouchId = null;
    }
  };
  viewportEl.addEventListener('touchend', endCamTouch, { passive: true });
  viewportEl.addEventListener('touchcancel', endCamTouch, { passive: true });

  return {
    setRivalsMode(isRivals) {
      shootBtn.classList.toggle('hidden', !isRivals);
    },
    isEnabled() {
      return enabled;
    }
  };
}
