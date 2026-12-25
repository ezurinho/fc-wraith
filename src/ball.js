// Ball mesh, trail and soft shadow.
import * as THREE from 'three';
import { PITCH } from './config.js';
import { ballById } from './achievements.js';

function makeBallTexture(skin) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = skin.base;
  g.fillRect(0, 0, 512, 256);
  // dark panels
  g.fillStyle = skin.panel;
  const pent = (cx, cy, r, rot = 0) => {
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < 5; i++) pent(52 + i * 102, 62, 26, i * 0.4);
  for (let i = 0; i < 5; i++) pent(103 + i * 102, 192, 26, 0.6 + i * 0.4);
  // thin seams
  g.strokeStyle = 'rgba(16,24,39,0.35)';
  g.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(52 + i * 102, 62);
    g.lineTo(103 + i * 102, 192);
    g.stroke();
  }
  // accent band
  g.fillStyle = skin.band;
  g.fillRect(0, 122, 512, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeBlobTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)');
  gr.addColorStop(0.6, 'rgba(0,0,0,0.25)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createBall() {
  const group = new THREE.Group();
  const skin = ballById('classic');
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(PITCH.ballR, 24, 18),
    new THREE.MeshStandardMaterial({ map: makeBallTexture(skin), roughness: skin.rough, metalness: skin.metal, emissive: new THREE.Color(skin.emissive) })
  );
  mesh.castShadow = true;
  group.add(mesh);

  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: makeBlobTexture(), transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  group.add(blob);

  // trail ribbon
  const SEG = 16;
  const trailGeo = new THREE.BufferGeometry();
  const trailPos = new Float32Array(SEG * 2 * 3);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const idx = [];
  for (let i = 0; i < SEG - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  trailGeo.setIndex(idx);
  const trail = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({ color: 0xd8ff5a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  trail.frustumCulled = false;
  trail.visible = false;
  group.add(trail);

  return { group, mesh, blob, trail, trailPos, trailSeg: SEG, history: [], skin: 'classic' };
}

const skinTextures = new Map();
export function setBallSkin(ballObj, id) {
  const skin = ballById(id);
  let tex = skinTextures.get(skin.id);
  if (!tex) {
    tex = makeBallTexture(skin);
    skinTextures.set(skin.id, tex);
  }
  const mat = ballObj.mesh.material;
  mat.map = tex;
  mat.metalness = skin.metal;
  mat.roughness = skin.rough;
  mat.emissive = new THREE.Color(skin.emissive);
  mat.needsUpdate = true;
  ballObj.trail.material.color.setHex(skin.trail);
  ballObj.skin = skin.id;
}

export function updateBallVisual(ballObj, ball, dt) {
  ballObj.group.position.set(ball.x, 0, ball.z);
  ballObj.mesh.position.set(0, ball.y, 0);
  // roll the ball based on movement
  const sp = Math.hypot(ball.vx, ball.vz);
  if (sp > 0.05) {
    const axis = new THREE.Vector3(ball.vz, 0, -ball.vx).normalize();
    ballObj.mesh.rotateOnWorldAxis(axis, (sp * dt) / PITCH.ballR);
  }
  // blob shadow shrinks with height
  const h = Math.max(0, ball.y - PITCH.ballR);
  const k = Math.max(0.25, 1 - h * 0.18);
  ballObj.blob.scale.setScalar(k);
  ballObj.blob.material.opacity = Math.max(0.15, 0.85 - h * 0.12);

  // trail
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  const show = speed > 13 && !ball.inNet;
  ballObj.trail.visible = show;
  if (show) {
    ballObj.history.unshift({ x: ball.x, y: ball.y, z: ball.z });
    if (ballObj.history.length > ballObj.trailSeg) ballObj.history.length = ballObj.trailSeg;
  } else if (ballObj.history.length) {
    ballObj.history.pop();
  }
  if (ballObj.trail.visible && ballObj.history.length > 1) {
    const pos = ballObj.trailPos;
    const SEG = ballObj.trailSeg;
    const n = ballObj.history.length;
    for (let i = 0; i < SEG; i++) {
      const p = ballObj.history[Math.min(i, n - 1)];
      const q = ballObj.history[Math.min(i + 1, n - 1)];
      let dx = q.x - p.x, dz = q.z - p.z;
      const len = Math.hypot(dx, dz) || 1;
      dx /= len; dz /= len;
      const w = 0.14 * (1 - i / SEG);
      const nx = -dz * w, nz = dx * w;
      const o = i * 6;
      pos[o] = p.x + nx; pos[o + 1] = p.y; pos[o + 2] = p.z + nz;
      pos[o + 3] = p.x - nx; pos[o + 4] = p.y; pos[o + 5] = p.z - nz;
    }
    ballObj.trail.geometry.attributes.position.needsUpdate = true;
  }
}
