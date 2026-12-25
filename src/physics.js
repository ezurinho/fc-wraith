// Ball physics. Plain numbers, no rendering, easy to test.
import { PITCH, PHYS } from './config.js';

export function createBall() {
  return { x: 0, y: PITCH.ballR, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, inNet: false, goalSide: 0 };
}

export function resetBall(ball, x = 0, z = 0) {
  ball.x = x; ball.y = PITCH.ballR; ball.z = z;
  ball.vx = ball.vy = ball.vz = 0;
  ball.spin = 0; ball.inNet = false; ball.goalSide = 0;
}

// Advance the ball by dt seconds. Returns what happened this step.
export function stepBall(ball, dt) {
  const ev = { goal: 0, post: false, bounce: false, wall: false };
  const r = PITCH.ballR;

  // forces
  ball.vy -= PHYS.gravity * dt;
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  if (speed > 0.001) {
    const drag = Math.exp(-PHYS.airDrag * dt);
    ball.vx *= drag; ball.vy *= drag; ball.vz *= drag;
    if (Math.abs(ball.spin) > 0.01 && speed > 2) {
      const k = ball.spin * PHYS.magnus * Math.min(speed, 30) * 0.006;
      const vx = ball.vx, vz = ball.vz;
      ball.vx += -vz * k * dt;
      ball.vz += vx * k * dt;
    }
  }
  ball.spin *= Math.exp(-0.9 * dt);

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // ground
  if (ball.y < r) {
    ball.y = r;
    if (ball.vy < -1.2) {
      ball.vy = -ball.vy * PHYS.bounce;
      ball.vx *= 0.86; ball.vz *= 0.86;
      ev.bounce = true;
    } else {
      ball.vy = 0;
    }
  }
  if (ball.y <= r + 0.005) {
    const f = Math.exp(-PHYS.rollFriction * dt);
    ball.vx *= f; ball.vz *= f;
    if (Math.hypot(ball.vx, ball.vz) < 0.1) { ball.vx = 0; ball.vz = 0; }
  }

  // goal mouth check
  const mouthHalf = PITCH.goalW / 2 - r * 0.35;
  const inMouthX = Math.abs(ball.x) < mouthHalf;
  const underBar = ball.y < PITCH.goalH - r * 0.35;

  if (!ball.inNet && inMouthX && underBar && Math.abs(ball.z) > PITCH.halfL + r * 0.5) {
    ball.inNet = true;
    ball.goalSide = Math.sign(ball.z);
    ev.goal = ball.goalSide;
  }

  if (ball.inNet) {
    const side = ball.goalSide;
    const backZ = side * (PITCH.halfL + PITCH.goalD - r);
    if (side > 0 ? ball.z > backZ : ball.z < backZ) {
      ball.z = backZ;
      ball.vz = -ball.vz * 0.12;
      ball.vx *= 0.5; ball.vy *= 0.5;
    }
    const sideX = PITCH.goalW / 2 - r;
    if (Math.abs(ball.x) > sideX) {
      ball.x = Math.sign(ball.x) * sideX;
      ball.vx = -ball.vx * 0.15;
    }
    const topY = PITCH.goalH - r;
    if (ball.y > topY) { ball.y = topY; ball.vy = -ball.vy * 0.15; }
    const f = Math.exp(-2.4 * dt);
    ball.vx *= f; ball.vz *= f; ball.vy *= f;
  } else {
    // LED boards around the pitch
    const wx = PITCH.wallX - PITCH.wallT / 2 - r;
    const wz = PITCH.wallZ - PITCH.wallT / 2 - r;
    if (ball.x > wx) { ball.x = wx; if (ball.vx > 0) { ball.vx = -ball.vx * 0.62; ball.vz *= 0.94; ev.wall = true; } }
    if (ball.x < -wx) { ball.x = -wx; if (ball.vx < 0) { ball.vx = -ball.vx * 0.62; ball.vz *= 0.94; ev.wall = true; } }
    const gap = PITCH.goalW / 2 + 0.3;
    const inChannel = Math.abs(ball.x) < gap - r * 0.5;
    if (!inChannel) {
      if (ball.z > wz) { ball.z = wz; if (ball.vz > 0) { ball.vz = -ball.vz * 0.62; ball.vx *= 0.94; ev.wall = true; } }
      if (ball.z < -wz) { ball.z = -wz; if (ball.vz < 0) { ball.vz = -ball.vz * 0.62; ball.vx *= 0.94; ev.wall = true; } }
    } else if (Math.abs(ball.z) > PITCH.halfL && Math.abs(ball.x) > mouthHalf) {
      // behind the goal line but not inside the mouth: stay in the channel
      const lim = gap - r;
      if (Math.abs(ball.x) > lim) {
        ball.x = Math.sign(ball.x) * lim;
        ball.vx = -ball.vx * 0.4;
      }
    }

    // posts and crossbar
    for (const s of [-1, 1]) {
      const gz = s * PITCH.halfL;
      for (const px of [-PITCH.goalW / 2, PITCH.goalW / 2]) {
        if (ball.y < PITCH.goalH + r) {
          const dx = ball.x - px, dz = ball.z - gz;
          const d = Math.hypot(dx, dz);
          const minD = PITCH.postR + r;
          if (d < minD && d > 0.0001) {
            const nx = dx / d, nz = dz / d;
            ball.x = px + nx * minD;
            ball.z = gz + nz * minD;
            const vn = ball.vx * nx + ball.vz * nz;
            if (vn < 0) {
              ball.vx -= 1.72 * vn * nx;
              ball.vz -= 1.72 * vn * nz;
              ev.post = true;
            }
          }
        }
      }
      if (Math.abs(ball.x) < PITCH.goalW / 2 + PITCH.postR) {
        const dy = ball.y - PITCH.goalH, dz = ball.z - gz;
        const d = Math.hypot(dy, dz);
        const minD = PITCH.postR + r;
        if (d < minD && d > 0.0001) {
          const ny = dy / d, nz = dz / d;
          ball.y = PITCH.goalH + ny * minD;
          ball.z = gz + nz * minD;
          const vn = ball.vy * ny + ball.vz * nz;
          if (vn < 0) {
            ball.vy -= 1.72 * vn * ny;
            ball.vz -= 1.72 * vn * nz;
            ev.post = true;
          }
        }
      }
    }
  }

  const sp = Math.hypot(ball.vx, ball.vy, ball.vz);
  if (sp > PHYS.ballMaxSpeed) {
    const k = PHYS.ballMaxSpeed / sp;
    ball.vx *= k; ball.vy *= k; ball.vz *= k;
  }
  return ev;
}

// Rough guess where the ball will be in t seconds.
export function predictBall(ball, t) {
  const y = Math.max(PITCH.ballR, ball.y + ball.vy * t - 0.5 * PHYS.gravity * t * t);
  return { x: ball.x + ball.vx * t, y, z: ball.z + ball.vz * t };
}
