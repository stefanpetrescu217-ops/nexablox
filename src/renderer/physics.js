// Player half-extents for AABB collision (feet at pos.y - HALF_H)
export const PLAYER_HALF_W = 0.48;
export const PLAYER_HALF_H = 1.15;

const GRAVITY = -22;
const JUMP_VELOCITY = 110.0;
const BOUNCE_VELOCITY = 80.0;

function aabbOverlap(pMin, pMax, bMin, bMax) {
  return (
    pMin[0] < bMax[0] &&
    pMax[0] > bMin[0] &&
    pMin[1] < bMax[1] &&
    pMax[1] > bMin[1] &&
    pMin[2] < bMax[2] &&
    pMax[2] > bMin[2]
  );
}

function getBlockBounds(b) {
  const hx = b.size[0] / 2;
  const hy = b.size[1] / 2;
  const hz = b.size[2] / 2;
  return {
    min: [b.pos[0] - hx, b.pos[1] - hy, b.pos[2] - hz],
    max: [b.pos[0] + hx, b.pos[1] + hy, b.pos[2] + hz]
  };
}

export function stepPlayerPhysics(state, blocks, input, cameraYaw, dt, options = {}) {
  const clampedDt = Math.min(dt, 0.05);
  const moveSpeed = input.sprint ? 12.5 : 8.0;

  // Compute movement vector relative to camera yaw
  let forward = 0;
  let right = 0;
  if (input.forward) forward += 1;
  if (input.backward) forward -= 1;
  if (input.right) right += 1;
  if (input.left) right -= 1;

  let moveX = 0;
  let moveZ = 0;
  if (forward !== 0 || right !== 0) {
    const len = Math.hypot(forward, right);
    forward /= len;
    right /= len;

    const sinY = Math.sin(cameraYaw);
    const cosY = Math.cos(cameraYaw);
    // Camera looks along (-sinY, -cosY)
    moveX = (-sinY * forward + cosY * right) * moveSpeed;
    moveZ = (-cosY * forward - sinY * right) * moveSpeed;
    state.rotY = Math.atan2(-moveX, -moveZ);
  }

  // Gravity & jump (true floaty Zero-G mode in Blox Rivals 13:10-18:10)
  let jumped = false;
  const zeroG = Boolean(options.zeroG);
  if (zeroG) {
    if (input.jump && state.pos[1] < 130) {
      state.velY = Math.min(20.0, state.velY + 34.0 * clampedDt);
      state.grounded = false;
    } else if (input.sprint && !state.grounded) {
      state.velY = Math.max(-18.0, state.velY - 38.0 * clampedDt);
    } else if (!state.grounded) {
      // Gentle floaty pull downward so you always glide back down naturally
      state.velY = Math.max(-8.0, state.velY - 4.2 * clampedDt);
    }
    if (state.pos[1] > 140 && state.velY > 0) state.velY = 0;
  } else {
    state.velY += GRAVITY * clampedDt;
    if (input.jump && state.grounded) {
      state.velY = JUMP_VELOCITY;
      state.grounded = false;
      jumped = true;
    }
  }

  let hitHazard = false;
  let hitGoal = false;
  let bounced = false;

  // Move X and resolve
  state.pos[0] += moveX * clampedDt;
  for (const b of blocks) {
    const { min, max } = getBlockBounds(b);
    const pMin = [state.pos[0] - PLAYER_HALF_W, state.pos[1] - PLAYER_HALF_H + 0.05, state.pos[2] - PLAYER_HALF_W];
    const pMax = [state.pos[0] + PLAYER_HALF_W, state.pos[1] + PLAYER_HALF_H, state.pos[2] + PLAYER_HALF_W];
    if (aabbOverlap(pMin, pMax, min, max)) {
      if (b.type === 'hazard') hitHazard = true;
      if (b.type === 'goal') hitGoal = true;
      if (moveX > 0) state.pos[0] = min[0] - PLAYER_HALF_W - 0.001;
      else if (moveX < 0) state.pos[0] = max[0] + PLAYER_HALF_W + 0.001;
    }
  }

  // Move Z and resolve
  state.pos[2] += moveZ * clampedDt;
  for (const b of blocks) {
    const { min, max } = getBlockBounds(b);
    const pMin = [state.pos[0] - PLAYER_HALF_W, state.pos[1] - PLAYER_HALF_H + 0.05, state.pos[2] - PLAYER_HALF_W];
    const pMax = [state.pos[0] + PLAYER_HALF_W, state.pos[1] + PLAYER_HALF_H, state.pos[2] + PLAYER_HALF_W];
    if (aabbOverlap(pMin, pMax, min, max)) {
      if (b.type === 'hazard') hitHazard = true;
      if (b.type === 'goal') hitGoal = true;
      if (moveZ > 0) state.pos[2] = min[2] - PLAYER_HALF_W - 0.001;
      else if (moveZ < 0) state.pos[2] = max[2] + PLAYER_HALF_W + 0.001;
    }
  }

  // Move Y and resolve
  state.pos[1] += state.velY * clampedDt;
  state.grounded = false;

  for (const b of blocks) {
    const { min, max } = getBlockBounds(b);
    const pMin = [state.pos[0] - PLAYER_HALF_W, state.pos[1] - PLAYER_HALF_H, state.pos[2] - PLAYER_HALF_W];
    const pMax = [state.pos[0] + PLAYER_HALF_W, state.pos[1] + PLAYER_HALF_H, state.pos[2] + PLAYER_HALF_W];
    if (aabbOverlap(pMin, pMax, min, max)) {
      if (b.type === 'hazard') hitHazard = true;
      if (b.type === 'goal') hitGoal = true;

      if (state.velY <= 0) {
        state.pos[1] = max[1] + PLAYER_HALF_H;
        if (b.type === 'bounce') {
          const power = Number.isFinite(Number(b.bouncePower)) ? Number(b.bouncePower) : BOUNCE_VELOCITY;
          state.velY = power;
          state.grounded = false;
          bounced = true;
        } else {
          state.velY = 0;
          state.grounded = true;
        }
      } else {
        state.pos[1] = min[1] - PLAYER_HALF_H - 0.001;
        state.velY = 0;
      }
    }
  }

  // Animation state
  if (!state.grounded) {
    state.anim = 'jump';
  } else if (moveX !== 0 || moveZ !== 0) {
    state.anim = input.sprint ? 'sprint' : 'walk';
  } else {
    state.anim = 'idle';
  }

  return {
    hitHazard: hitHazard || state.pos[1] < -25,
    hitGoal,
    bounced,
    jumped
  };
}
