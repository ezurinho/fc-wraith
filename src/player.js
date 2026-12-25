// Low-poly player model built from simple shapes. No outside files needed.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './utils.js';

const SKIN = ['#f0c49a', '#d79b66', '#a86b3c', '#7a4a26', '#f6d7b8', '#c98d5a'];
const HAIR = ['#1b1410', '#2e1d12', '#4a2f1a', '#0d0d0f', '#6b4a2a', '#c9a25a'];

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeKitTexture(colors, pattern) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = colors.primary;
    g.fillRect(0, 0, w, h);
    g.fillStyle = colors.secondary;
    if (pattern === 'stripes') {
      for (let i = 1; i < 8; i += 2) g.fillRect(i * 32, 0, 32, h);
    } else if (pattern === 'hoops') {
      for (let i = 1; i < 4; i += 2) g.fillRect(0, i * 64, w, 64);
    } else if (pattern === 'sash') {
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-0.62);
      g.fillRect(-220, -34, 440, 62);
      g.restore();
    } else if (pattern === 'halves') {
      g.fillRect(0, 0, w / 2, h);
    } else {
      g.fillRect(0, 0, 30, h);
      g.fillRect(w - 30, 0, 30, h);
    }
    // collar and trim
    g.fillStyle = colors.secondary;
    g.fillRect(0, 0, w, 16);
    g.fillStyle = colors.accent;
    g.fillRect(0, 16, w, 5);
    // soft shade at the bottom
    const gr = g.createLinearGradient(0, 120, 0, h);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
}

export function makeNumberTexture(num, color, outline) {
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '900 96px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 10;
    g.strokeStyle = outline;
    g.strokeText(String(num), w / 2, h / 2 + 6);
    g.fillStyle = color;
    g.fillText(String(num), w / 2, h / 2 + 6);
  });
}

function std(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, flatShading: true, ...extra });
}

export function buildPlayer(club, idx, opts = {}) {
  const isGK = idx === 0;
  const c = isGK
    ? { primary: club.colors.gk, secondary: club.colors.gk2, shorts: club.colors.gk2, socks: club.colors.gk, accent: club.colors.gk2 }
    : club.colors;
  const seed = opts.seed || 0;
  const skin = SKIN[(idx * 2 + seed) % SKIN.length];
  const hair = HAIR[(idx + seed * 3) % HAIR.length];

  const mSkin = std(skin, { roughness: 0.7 });
  const mHair = std(hair, { roughness: 0.9 });
  const mShorts = std(c.shorts);
  const mSocks = std(c.socks);
  const mBoots = std('#12151c', { roughness: 0.5 });
  const mJersey = new THREE.MeshStandardMaterial({ map: makeKitTexture(c, club.pattern), roughness: 0.82, metalness: 0.0, flatShading: true });
  const mSleeve = std(c.primary);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.86;
  body.add(hips);

  // shorts
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.235, 0.25, 8, 1), mShorts);
  shorts.position.y = -0.02;
  shorts.scale.z = 0.72;
  hips.add(shorts);

  // torso
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.215, 0.56, 8, 1), mJersey);
  chest.position.y = 0.28;
  chest.scale.z = 0.64;
  torso.add(chest);
  // shoulder caps
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 5), mSleeve);
    cap.position.set(s * 0.27, 0.5, 0);
    torso.add(cap);
  }
  // number on the back
  const numTex = makeNumberTexture(opts.number ?? idx + 1, c.accent === c.primary ? '#ffffff' : c.accent, 'rgba(0,0,0,0.55)');
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: numTex, transparent: true, depthWrite: false }));
  num.position.set(0, 0.31, -0.178);
  num.rotation.y = Math.PI;
  torso.add(num);

  // neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 6), mSkin);
  neck.position.y = 0.6;
  torso.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.75;
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.145, 1), mSkin);
  skull.scale.set(0.92, 1.1, 0.98);
  head.add(skull);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.152, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), mHair);
  hairCap.position.set(0, 0.02, -0.022);
  hairCap.rotation.x = -0.24;
  head.add(hairCap);
  // simple eyes so the face reads from the front
  const mEye = new THREE.MeshBasicMaterial({ color: 0x14161c });
  for (const ex of [-0.048, 0.048]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 5), mEye);
    eye.position.set(ex, 0.012, 0.132);
    head.add(eye);
  }

  // arms
  const arms = {};
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.3, 0.49, 0);
    torso.add(shoulder);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.28, 6), mSleeve);
    upper.position.y = -0.14;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.26, 6), mSkin);
    fore.position.y = -0.13;
    elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.IcosahedronGeometry(0.058, 0), mSkin);
    hand.position.y = -0.28;
    elbow.add(hand);
    arms[side] = { shoulder, elbow };
  }

  // legs
  const legs = {};
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(s * 0.115, -0.1, 0);
    hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.07, 0.36, 6), mSkin);
    thigh.position.y = -0.18;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.36;
    hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.36, 6), mSocks);
    shin.position.y = -0.18;
    knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.27), mBoots);
    foot.position.set(0, -0.36, 0.055);
    knee.add(foot);
    legs[side] = { hip, knee };
  }

  // active player ring + arrow
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.52, 0.66, 36),
    new THREE.MeshBasicMaterial({ color: 0xc8ff2e, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.035;
  ring.visible = false;
  root.add(ring);
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.3, 4),
    new THREE.MeshBasicMaterial({ color: 0xc8ff2e })
  );
  arrow.rotation.x = Math.PI;
  arrow.position.y = 2.3;
  arrow.visible = false;
  root.add(arrow);

  root.traverse((o) => {
    if (o.isMesh && o !== ring && o !== arrow) {
      o.castShadow = true;
    }
  });

  root.userData.parts = { body, hips, torso, head, arms, legs, ring, arrow };
  return root;
}

// Pose the player for the current state. Called every frame.
export function animatePlayer(p, dt) {
  const parts = p.mesh.userData.parts;
  const { body, hips, torso, head, arms, legs } = parts;
  const speed = Math.hypot(p.vx, p.vz);
  const run = clamp(speed / 6.4, 0, 1);
  p.animPhase += dt * (3.0 + speed * 1.7);
  const ph = p.animPhase;
  const st = p.state;
  const t = p.stateTime;

  let hipL = 0, hipR = 0, kneeL = 0, kneeR = 0;
  let shL = 0, shR = 0, elL = 0.3, elR = 0.3, armOutL = 0.1, armOutR = 0.1;
  let lean = 0.05 + run * 0.15, twist = 0, bob = 0, hipY = 0.86, bodyRotZ = 0, bodyRotX = 0, bodySpin = 0;
  let headX = 0;

  if (st === 'kick') {
    const k = clamp(t / 0.34, 0, 1);
    const wind = smoothstep(0, 0.35, k);
    const hit = smoothstep(0.35, 1, k);
    hipR = lerp(-0.95 * wind, 1.25, hit);
    kneeR = lerp(1.35 * wind, 0.08, hit);
    hipL = -0.25 * hit;
    kneeL = 0.25;
    shL = 0.75 * hit;
    shR = -0.55 * hit;
    elL = 0.7; elR = 0.7;
    lean = 0.08 - 0.14 * hit;
    twist = -0.4 + 0.85 * hit;
    bob = 0.02;
  } else if (st === 'slide') {
    const k = clamp(t / 0.62, 0, 1);
    const down = smoothstep(0, 0.18, k) * (1 - smoothstep(0.82, 1, k));
    hipY = 0.86 - 0.5 * down;
    bodyRotX = -0.95 * down;
    hipL = 1.25 * down;
    hipR = 0.95 * down;
    kneeL = 0.15;
    kneeR = 0.45 * down;
    shL = -0.5 * down;
    shR = -0.2 * down;
    elL = 0.5; elR = 0.5;
    lean = 0.1;
  } else if (st === 'skill') {
    const k = clamp(t / 0.34, 0, 1);
    const sw = Math.sin(k * Math.PI);
    bodyRotZ = 0.22 * sw;
    lean = 0.12 + 0.1 * sw;
    twist = -0.5 * sw;
    hipR = 0.55 * sw; kneeR = 0.9 * sw;
    hipL = -0.35 * sw; kneeL = 0.25;
    shL = -0.9 * sw; shR = 0.8 * sw;
    elL = 0.6; elR = 0.6;
    armOutL = 0.5 * sw; armOutR = 0.5 * sw;
    bob = 0.04 * sw;
  } else if (st === 'volley') {
    const k = clamp(t / 0.42, 0, 1);
    const wind = smoothstep(0, 0.3, k);
    const hit = smoothstep(0.3, 0.75, k);
    bodyRotZ = -0.35 * hit;
    lean = -0.18 * hit;
    twist = -0.5 + 0.9 * hit;
    hipR = lerp(-0.8 * wind, 1.75, hit);
    kneeR = lerp(1.1 * wind, 0.12, hit);
    hipL = -0.3 * hit; kneeL = 0.35;
    shL = -1.2 * hit; shR = 0.9 * hit;
    elL = 0.4; elR = 0.4;
    armOutL = 0.6 * hit; armOutR = 0.6 * hit;
    bob = 0.08 * hit;
  } else if (st === 'knees') {
    const k = clamp(t / 0.35, 0, 1);
    const down = smoothstep(0, 0.3, k);
    hipY = 0.86 - 0.42 * down;
    bodyRotX = -0.35 * down;
    hipL = 1.15 * down;
    hipR = 0.85 * down;
    kneeL = 0.25;
    kneeR = 0.55 * down;
    shL = -2.4 * down;
    shR = -2.4 * down;
    elL = 0.25; elR = 0.25;
    armOutL = 0.35 * down; armOutR = 0.35 * down;
    lean = -0.12 * down;
    headX = -0.2 * down;
  } else if (st === 'celebrate') {
    const jump = Math.abs(Math.sin(t * 8.5));
    bob = jump * 0.34;
    shL = -2.65 + Math.sin(t * 12) * 0.15;
    shR = -2.65 - Math.sin(t * 12) * 0.15;
    elL = 0.15; elR = 0.15;
    armOutL = 0.35; armOutR = 0.35;
    hipL = Math.sin(t * 8.5) * 0.25;
    hipR = -Math.sin(t * 8.5) * 0.25;
    kneeL = 0.3; kneeR = 0.3;
    lean = -0.08;
    bodySpin = Math.sin(t * 2.2) * 0.5;
    headX = -0.25;
  } else if (st === 'fistpump') {
    const jump = Math.abs(Math.sin(t * 9));
    bob = jump * 0.3;
    shR = -2.75 + Math.sin(t * 15) * 0.22;
    elR = 0.35 + Math.sin(t * 15) * 0.25;
    shL = 0.35; elL = 1.5;
    armOutL = 0.25; armOutR = 0.2;
    hipL = Math.sin(t * 9) * 0.2;
    hipR = -Math.sin(t * 9) * 0.2;
    kneeL = 0.35; kneeR = 0.35;
    lean = -0.06;
    headX = -0.18;
  } else if (st === 'spin') {
    bodySpin = t * 9.5;
    bob = Math.abs(Math.sin(t * 6)) * 0.12;
    shL = -0.1; shR = -0.1;
    armOutL = 1.35; armOutR = 1.35;
    elL = 0.15; elR = 0.15;
    hipL = 0.15; hipR = -0.15;
    kneeL = 0.25; kneeR = 0.25;
    lean = -0.1;
    headX = -0.2;
  } else if (st === 'header') {
    const k = clamp(t / 0.42, 0, 1);
    const air = Math.sin(Math.min(1, k * 1.25) * Math.PI);
    bob = air * 0.42;
    bodyRotX = -0.18 * air;
    hipL = 0.25 * air; hipR = -0.15 * air;
    kneeL = 0.5 * air; kneeR = 0.35 * air;
    shL = -0.7 * air; shR = -0.7 * air;
    armOutL = 0.5 * air; armOutR = 0.5 * air;
    elL = 0.5; elR = 0.5;
    headX = -0.35 * air;
    lean = 0.05;
  } else if (st === 'dive') {
    const dir = p.diveDir || 1;
    bodyRotZ = -dir * 1.25;
    hipY = 0.5;
    shL = -2.9; shR = -2.9;
    elL = 0.1; elR = 0.1;
    hipL = 0.15; hipR = -0.1;
    kneeL = 0.2; kneeR = 0.3;
    lean = 0;
  } else if (st === 'stunned') {
    bodyRotZ = Math.sin(t * 22) * 0.16;
    lean = 0.25;
    shL = 0.3; shR = 0.3;
    elL = 0.8; elR = 0.8;
    hipL = 0.15; hipR = -0.15;
    kneeL = 0.3; kneeR = 0.3;
  } else if (st === 'charge') {
    // winding up a shot
    const k = clamp(p.charge / 0.85, 0, 1);
    hipR = -0.55 - k * 0.5;
    kneeR = 0.9 + k * 0.5;
    hipL = -0.15;
    kneeL = 0.2;
    shL = 0.5; shR = -0.4;
    elL = 0.6; elR = 0.6;
    lean = 0.1 - k * 0.12;
    twist = -0.3 - k * 0.2;
  } else {
    // run / idle
    const swing = Math.sin(ph) * 0.92 * run;
    hipL = swing;
    hipR = -swing;
    kneeL = Math.max(0, -Math.sin(ph - 0.55)) * 1.3 * run;
    kneeR = Math.max(0, Math.sin(ph - 0.55)) * 1.3 * run;
    shL = -swing * 0.85;
    shR = swing * 0.85;
    elL = 0.4 + run * 0.75;
    elR = 0.4 + run * 0.75;
    bob = Math.abs(Math.sin(ph)) * 0.055 * run;
    if (run < 0.12) {
      const idle = Math.sin(ph * 0.55);
      lean = 0.045 + idle * 0.012;
      shL = 0.06 + idle * 0.03;
      shR = 0.06 - idle * 0.03;
      elL = 0.22; elR = 0.22;
      armOutL = 0.14; armOutR = 0.14;
      headX = Math.sin(ph * 0.3) * 0.05;
      if (p.stamina < 0.25) {
        // tired: hands on knees, head down
        lean = 0.42; headX = 0.35;
        shL = 0.85; shR = 0.85; elL = 0.15; elR = 0.15;
        armOutL = 0.2; armOutR = 0.2;
        hipL = 0.25; hipR = 0.25; kneeL = 0.5; kneeR = 0.5;
        hipY = 0.8;
      }
    } else if (p.sprinting) {
      lean += 0.07;
      shL *= 1.15; shR *= 1.15;
    }
  }

  hips.position.y = hipY + bob;
  hips.rotation.x = lean;
  hips.rotation.y = twist;
  body.rotation.x = bodyRotX;
  body.rotation.z = bodyRotZ;
  body.rotation.y = bodySpin;
  legs.L.hip.rotation.x = hipL;
  legs.R.hip.rotation.x = hipR;
  legs.L.knee.rotation.x = kneeL;
  legs.R.knee.rotation.x = kneeR;
  arms.L.shoulder.rotation.x = shL;
  arms.R.shoulder.rotation.x = shR;
  arms.L.shoulder.rotation.z = -armOutL;
  arms.R.shoulder.rotation.z = armOutR;
  arms.L.elbow.rotation.x = elL;
  arms.R.elbow.rotation.x = elR;
  head.rotation.x = headX;
  const look = clamp(p.lookYaw || 0, -0.85, 0.85);
  p.lookYawCur = (p.lookYawCur || 0) + (look - (p.lookYawCur || 0)) * Math.min(1, dt * 7);
  const noLook = st === 'celebrate' || st === 'knees' || st === 'fistpump' || st === 'spin' || st === 'dive' || st === 'slide';
  head.rotation.y = noLook ? 0 : p.lookYawCur;
  torso.rotation.y = 0;
}
