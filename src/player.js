// Smooth player model built from clean shapes. No outside files needed.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './utils.js';

const SKIN = ['#f0c49a', '#d79b66', '#a86b3c', '#7a4a26', '#f6d7b8', '#c98d5a'];
const HAIR = ['#1b1410', '#2e1d12', '#4a2f1a', '#0d0d0f', '#6b4a2a', '#c9a25a'];
const BOOTS = ['#f4f6f2', '#12151c', '#c8ff2e', '#ff5a3c', '#f4f6f2', '#2f7bff'];

const texCache = new Map();
const matCache = new Map();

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
  const key = `kit:${colors.primary}:${colors.secondary}:${colors.accent}:${pattern}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = colors.primary;
    g.fillRect(0, 0, w, h);
    g.fillStyle = colors.secondary;
    if (pattern === 'stripes') {
      for (let i = 1; i < 8; i += 2) g.fillRect(i * 64, 0, 64, h);
    } else if (pattern === 'hoops') {
      for (let i = 1; i < 4; i += 2) g.fillRect(0, i * 128, w, 128);
    } else if (pattern === 'sash') {
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(-0.62);
      g.fillRect(-440, -68, 880, 124);
      g.restore();
    } else if (pattern === 'halves') {
      g.fillRect(0, 0, w / 2, h);
    } else {
      g.fillRect(0, 0, 46, h);
      g.fillRect(w - 46, 0, 46, h);
    }
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.26)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.05;
    g.fillStyle = '#000';
    for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1);
    g.globalAlpha = 1;
    g.fillStyle = colors.secondary;
    g.fillRect(0, 0, w, 30);
    g.fillStyle = colors.accent;
    g.fillRect(0, 30, w, 9);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, 0, 5, h);
    g.fillRect(w - 5, 0, 5, h);
  });
  texCache.set(key, t);
  return t;
}

export function makeNumberTexture(num, color, outline) {
  const key = `num:${num}:${color}:${outline}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '900 190px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 18;
    g.strokeStyle = outline;
    g.strokeText(String(num), w / 2, h / 2 + 10);
    g.fillStyle = color;
    g.fillText(String(num), w / 2, h / 2 + 10);
  });
  texCache.set(key, t);
  return t;
}

// Clean face drawn on the front of the head. The front of the sphere is at u = 0.25.
function makeFaceTexture(skin) {
  const key = `face:${skin}`;
  if (texCache.has(key)) return texCache.get(key);
  const t = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = skin;
    g.fillRect(0, 0, w, h);
    const cx = 128, cy = 128;
    // soft cheek shade
    const gr = g.createRadialGradient(cx, cy + 10, 10, cx, cy + 10, 70);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)');
    gr.addColorStop(1, 'rgba(0,0,0,0.06)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // eyes
    for (const s of [-1, 1]) {
      const ex = cx + s * 21, ey = cy - 8;
      g.fillStyle = '#f8f8f3';
      g.beginPath();
      g.ellipse(ex, ey, 11, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1a1c22';
      g.beginPath();
      g.arc(ex + s * 1.5, ey + 0.5, 5.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath();
      g.arc(ex + s * 1.5 - 2, ey - 2, 1.7, 0, Math.PI * 2);
      g.fill();
      // brow
      g.strokeStyle = 'rgba(30,20,14,0.85)';
      g.lineWidth = 4.5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(ex - s * 11, ey - 17);
      g.lineTo(ex + s * 12, ey - 20);
      g.stroke();
    }
    // nose
    g.strokeStyle = 'rgba(0,0,0,0.22)';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(cx + 1, cy - 2);
    g.lineTo(cx - 2, cy + 13);
    g.lineTo(cx + 5, cy + 15);
    g.stroke();
    // mouth
    g.strokeStyle = 'rgba(110,50,44,0.9)';
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(cx - 13, cy + 30);
    g.quadraticCurveTo(cx, cy + 36, cx + 13, cy + 30);
    g.stroke();
  });
  texCache.set(key, t);
  return t;
}

function mat(color, rough = 0.72, extra = null) {
  const key = `${color}:${rough}:${extra && extra.map ? extra.map.uuid : ''}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02, ...(extra || {}) });
  matCache.set(key, m);
  return m;
}

function addHair(head, style, mHair) {
  const cap = (theta, y, rx) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 10, 0, Math.PI * 2, 0, theta), mHair);
    m.position.y = y;
    m.rotation.x = rx;
    head.add(m);
    return m;
  };
  if (style === 0) {
    cap(Math.PI * 0.52, 0.014, -0.22);
  } else if (style === 1) {
    cap(Math.PI * 0.44, 0.006, -0.16);
  } else if (style === 2) {
    cap(Math.PI * 0.5, 0.014, -0.2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const curl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mHair);
      curl.position.set(Math.cos(a) * 0.08, 0.115 + Math.sin(a * 2) * 0.012, Math.sin(a) * 0.08 - 0.01);
      head.add(curl);
    }
  } else if (style === 3) {
    cap(Math.PI * 0.4, 0.01, -0.18);
    for (let i = 0; i < 3; i++) {
      const spike = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mHair);
      spike.position.set(0, 0.142 - Math.abs(i - 1) * 0.008, -0.06 + i * 0.06);
      spike.scale.set(0.72, 1.15, 1.35);
      head.add(spike);
    }
  } else {
    cap(Math.PI * 0.54, 0.014, -0.2);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10), mHair);
    back.position.set(0, -0.045, -0.055);
    back.scale.set(1.02, 1.2, 0.72);
    head.add(back);
  }
}

export function buildPlayer(club, idx, opts = {}) {
  const isGK = idx === 0;
  const c = isGK
    ? { primary: club.colors.gk, secondary: club.colors.gk2, shorts: club.colors.gk2, socks: club.colors.gk, accent: club.colors.gk2 }
    : club.colors;
  const seed = opts.seed || 0;
  const skin = SKIN[(idx * 2 + seed) % SKIN.length];
  const hair = HAIR[(idx + seed * 3) % HAIR.length];
  const hairStyle = (idx + seed) % 5;
  const bootCol = BOOTS[(idx + seed * 2) % BOOTS.length];

  const mSkin = mat(skin, 0.62);
  const mFace = mat('#ffffff', 0.62, { map: makeFaceTexture(skin) });
  const mHair = mat(hair, 0.9);
  const mShorts = mat(c.shorts, 0.74);
  const mSocks = mat(c.socks, 0.82);
  const mBoots = mat(bootCol, 0.42);
  const mSole = mat('#15181f', 0.6);
  const kitKey = `jersey:${club.id}:${isGK ? 'gk' : 'out'}`;
  let mJersey = matCache.get(kitKey);
  if (!mJersey) {
    mJersey = new THREE.MeshStandardMaterial({ map: makeKitTexture(c, club.pattern), roughness: 0.78, metalness: 0.0 });
    matCache.set(kitKey, mJersey);
  }
  const mSleeve = mat(c.primary, 0.78);
  const mTrim = mat(c.secondary, 0.74);
  const mAccent = mat(c.accent, 0.7);
  const mGlove = mat(isGK ? '#f2f6ee' : skin, 0.6);

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  body.add(hips);

  // shorts
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.232, 0.24, 14, 1), mShorts);
  shorts.position.y = -0.02;
  shorts.scale.z = 0.72;
  hips.add(shorts);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.116, 0.16, 10, 1), mShorts);
    leg.position.set(s * 0.105, -0.14, 0);
    leg.scale.z = 0.86;
    hips.add(leg);
  }
  const shortNumTex = makeNumberTexture(opts.number ?? idx + 1, c.accent === c.primary ? '#ffffff' : c.accent, 'rgba(0,0,0,0.4)');
  const shortNum = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({ map: shortNumTex, transparent: true, depthWrite: false }));
  shortNum.position.set(-0.105, -0.14, 0.1);
  hips.add(shortNum);

  // torso
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.2, 0.54, 16, 1), mJersey);
  chest.position.y = 0.27;
  chest.scale.z = 0.62;
  torso.add(chest);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.1, 0.05, 12), mTrim);
  collar.position.y = 0.545;
  collar.scale.z = 0.8;
  torso.add(collar);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), mAccent);
  badge.position.set(-0.088, 0.4, 0.143);
  badge.rotation.y = -0.3;
  torso.add(badge);
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 8), mSleeve);
    cap.position.set(s * 0.25, 0.485, 0);
    cap.scale.set(1, 0.92, 0.8);
    torso.add(cap);
  }
  const numTex = makeNumberTexture(opts.number ?? idx + 1, c.accent === c.primary ? '#ffffff' : c.accent, 'rgba(0,0,0,0.55)');
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({ map: numTex, transparent: true, depthWrite: false }));
  num.position.set(0, 0.3, -0.152);
  num.rotation.y = Math.PI;
  torso.add(num);

  // neck + head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.074, 0.1, 10), mSkin);
  neck.position.y = 0.585;
  torso.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.72;
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), mFace);
  skull.scale.set(0.9, 1.06, 0.95);
  head.add(skull);
  addHair(head, hairStyle, mHair);

  // arms
  const arms = {};
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(s * 0.265, 0.49, 0);
    torso.add(shoulder);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.06, 0.17, 10), mSleeve);
    sleeve.position.y = -0.085;
    shoulder.add(sleeve);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.16, 10), mSkin);
    upper.position.y = -0.225;
    shoulder.add(upper);
    if (idx === 3 && side === 'L') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.06, 0.045, 10), mat('#ffd23f', 0.6));
      band.position.y = -0.13;
      shoulder.add(band);
    }
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);
    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mSkin);
    elbow.add(elbowBall);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.26, 10), mSkin);
    fore.position.y = -0.13;
    elbow.add(fore);
    if (isGK) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.06, 10), mGlove);
      cuff.position.y = -0.25;
      elbow.add(cuff);
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mGlove);
      glove.position.y = -0.3;
      glove.scale.set(0.9, 1.15, 0.72);
      elbow.add(glove);
    } else {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mSkin);
      hand.position.y = -0.28;
      hand.scale.set(0.85, 1.15, 0.7);
      elbow.add(hand);
    }
    arms[side] = { shoulder, elbow };
  }

  // legs
  const legs = {};
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const hip = new THREE.Group();
    hip.position.set(s * 0.105, -0.08, 0);
    hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.072, 0.4, 12), mSkin);
    thigh.position.y = -0.2;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);
    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), mSkin);
    kneeBall.scale.set(1, 0.9, 1);
    knee.add(kneeBall);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.052, 0.34, 12), mSocks);
    shin.position.y = -0.17;
    knee.add(shin);
    const sockTop = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.035, 12), mTrim);
    sockTop.position.y = -0.02;
    knee.add(sockTop);
    const sockStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.022, 12), mAccent);
    sockStripe.position.y = -0.13;
    knee.add(sockStripe);
    const boot = new THREE.Group();
    boot.position.y = -0.4;
    knee.add(boot);
    const main = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.07, 0.22), mBoots);
    main.position.set(0, 0, 0.05);
    boot.add(main);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mBoots);
    toe.position.set(0, -0.003, 0.155);
    toe.scale.set(0.95, 0.62, 1.0);
    boot.add(toe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.018, 0.28), mSole);
    sole.position.set(0, -0.036, 0.06);
    boot.add(sole);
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
  arrow.position.y = 2.35;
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

const POSE_KEYS = ['hipL', 'hipR', 'kneeL', 'kneeR', 'shL', 'shR', 'elL', 'elR', 'armOutL', 'armOutR', 'lean', 'twist', 'bob', 'hipY', 'bodyRotX', 'bodyRotZ', 'headX'];

function basePose(run) {
  return {
    hipL: 0, hipR: 0, kneeL: 0, kneeR: 0,
    shL: 0, shR: 0, elL: -0.25, elR: -0.25, armOutL: 0.12, armOutR: 0.12,
    lean: 0.05 + run * 0.15, twist: 0, bob: 0, hipY: 0.92,
    bodyRotX: 0, bodyRotZ: 0, headX: 0,
  };
}

// Pose the player for the current state. Poses blend into each other for smooth motion.
export function animatePlayer(p, dt) {
  const parts = p.mesh.userData.parts;
  const { body, hips, torso, head, arms, legs } = parts;
  const speed = Math.hypot(p.vx, p.vz);
  const run = clamp(speed / 6.4, 0, 1);
  p.animPhase += dt * (2.6 + speed * 1.75);
  const ph = p.animPhase;
  const st = p.state;
  const t = p.stateTime;
  const T = basePose(run);
  let spin = null;

  if (st === 'kick') {
    const k = clamp(t / 0.34, 0, 1);
    const wind = smoothstep(0, 0.3, k) * (1 - smoothstep(0.3, 0.62, k));
    const hit = smoothstep(0.3, 0.62, k);
    const follow = smoothstep(0.62, 1, k);
    T.hipR = 0.95 * wind - 1.15 * hit - 0.35 * follow;
    T.kneeR = 1.45 * wind + 0.05 * hit + 0.25 * follow;
    T.hipL = -0.15 * hit - 0.1 * follow;
    T.kneeL = 0.2 + 0.15 * hit;
    T.shL = -0.9 * hit + 0.5 * wind;
    T.shR = 0.7 * wind - 0.5 * hit;
    T.elL = -0.8; T.elR = -0.8;
    T.armOutL = 0.35 + 0.25 * hit; T.armOutR = 0.35 + 0.25 * wind;
    T.lean = 0.1 - 0.22 * hit;
    T.twist = 0.35 * wind - 0.65 * hit;
    T.bob = 0.03 * hit;
    T.hipY = 0.92 + 0.02 * hit;
    T.bodyRotZ = 0.06 * hit;
  } else if (st === 'slide') {
    const k = clamp(t / 0.62, 0, 1);
    const down = smoothstep(0, 0.18, k) * (1 - smoothstep(0.82, 1, k));
    T.hipY = 0.92 - 0.52 * down;
    T.bodyRotX = -0.95 * down;
    T.hipL = 1.25 * down;
    T.hipR = 0.95 * down;
    T.kneeL = 0.15;
    T.kneeR = 0.45 * down;
    T.shL = 0.5 * down; T.shR = 0.2 * down;
    T.elL = -0.5; T.elR = -0.5;
    T.armOutL = 0.5 * down; T.armOutR = 0.5 * down;
    T.lean = 0.08;
  } else if (st === 'skill') {
    const k = clamp(t / 0.34, 0, 1);
    const sw = Math.sin(k * Math.PI);
    T.bodyRotZ = 0.22 * sw;
    T.lean = 0.12 + 0.08 * sw;
    T.twist = -0.5 * sw;
    T.hipR = 0.55 * sw; T.kneeR = 0.9 * sw;
    T.hipL = -0.35 * sw; T.kneeL = 0.25;
    T.shL = -0.9 * sw; T.shR = 0.8 * sw;
    T.elL = -0.6; T.elR = -0.6;
    T.armOutL = 0.5 * sw; T.armOutR = 0.5 * sw;
    T.bob = 0.04 * sw;
  } else if (st === 'roulette') {
    const k = clamp(t / 0.34, 0, 1);
    spin = k * Math.PI * 2;
    T.lean = 0.1;
    T.armOutL = 0.9; T.armOutR = 0.9;
    T.elL = -0.3; T.elR = -0.3;
    T.hipL = 0.2; T.hipR = -0.2;
    T.kneeL = 0.3; T.kneeR = 0.3;
    T.bob = 0.03;
    T.bodyRotZ = 0.12 * Math.sin(k * Math.PI);
  } else if (st === 'volley') {
    const k = clamp(t / 0.42, 0, 1);
    const wind = smoothstep(0, 0.28, k) * (1 - smoothstep(0.28, 0.55, k));
    const hit = smoothstep(0.28, 0.68, k);
    const follow = smoothstep(0.68, 1, k);
    T.bodyRotZ = 0.3 * hit;
    T.lean = -0.16 * hit;
    T.twist = 0.4 * wind - 0.8 * hit;
    T.hipR = 0.8 * wind - 1.6 * hit - 0.3 * follow;
    T.kneeR = 1.2 * wind + 0.1 * hit + 0.2 * follow;
    T.hipL = -0.25 * hit; T.kneeL = 0.35;
    T.shL = 0.4 * wind - 0.6 * hit; T.shR = -0.5 * wind + 0.4 * hit;
    T.elL = -0.4; T.elR = -0.4;
    T.armOutL = 0.5 + 0.4 * hit; T.armOutR = 0.5 + 0.4 * hit;
    T.bob = 0.08 * hit;
  } else if (st === 'knees') {
    const k = clamp(t / 0.35, 0, 1);
    const down = smoothstep(0, 0.3, k);
    T.hipY = 0.92 - 0.44 * down;
    T.bodyRotX = -0.32 * down;
    T.hipL = 1.15 * down;
    T.hipR = 0.85 * down;
    T.kneeL = 0.25;
    T.kneeR = 0.55 * down;
    T.shL = -2.4 * down; T.shR = -2.4 * down;
    T.elL = -0.2; T.elR = -0.2;
    T.armOutL = 0.35 * down; T.armOutR = 0.35 * down;
    T.lean = -0.1 * down;
    T.headX = -0.18 * down;
  } else if (st === 'celebrate') {
    const jump = Math.abs(Math.sin(t * 8.5));
    const crouch = Math.max(0, 1 - jump * 3);
    T.bob = jump * 0.36;
    T.hipY = 0.92 - 0.06 * crouch;
    T.shL = -2.65 + Math.sin(t * 12) * 0.12;
    T.shR = -2.65 - Math.sin(t * 12) * 0.12;
    T.elL = -0.15; T.elR = -0.15;
    T.armOutL = 0.35; T.armOutR = 0.35;
    T.hipL = Math.sin(t * 8.5) * 0.22;
    T.hipR = -Math.sin(t * 8.5) * 0.22;
    T.kneeL = 0.25 + 0.25 * crouch; T.kneeR = 0.25 + 0.25 * crouch;
    T.lean = -0.06;
    T.headX = -0.22;
    T.bodyRotZ = Math.sin(t * 4.2) * 0.05;
  } else if (st === 'fistpump') {
    const jump = Math.abs(Math.sin(t * 9));
    const crouch = Math.max(0, 1 - jump * 3);
    T.bob = jump * 0.26;
    T.hipY = 0.92 - 0.05 * crouch;
    T.shR = -2.75 + Math.sin(t * 15) * 0.18;
    T.elR = -0.35 - Math.sin(t * 15) * 0.2;
    T.shL = 0.25; T.elL = -1.5;
    T.armOutL = 0.2; T.armOutR = 0.15;
    T.hipL = Math.sin(t * 9) * 0.18;
    T.hipR = -Math.sin(t * 9) * 0.18;
    T.kneeL = 0.3; T.kneeR = 0.3;
    T.lean = -0.04;
    T.headX = -0.15;
    T.twist = Math.sin(t * 9) * 0.12;
  } else if (st === 'spin') {
    spin = t * 9.5;
    T.bob = Math.abs(Math.sin(t * 6)) * 0.1;
    T.shL = -0.1; T.shR = -0.1;
    T.armOutL = 1.35; T.armOutR = 1.35;
    T.elL = -0.1; T.elR = -0.1;
    T.hipL = 0.12; T.hipR = -0.12;
    T.kneeL = 0.2; T.kneeR = 0.2;
    T.lean = -0.08;
    T.headX = -0.18;
  } else if (st === 'header') {
    const k = clamp(t / 0.42, 0, 1);
    const air = Math.sin(Math.min(1, k * 1.25) * Math.PI);
    const snap = smoothstep(0.35, 0.7, k) * (1 - smoothstep(0.75, 1, k));
    T.bob = air * 0.45;
    T.bodyRotX = -0.12 * air + 0.2 * snap;
    T.hipL = 0.3 * air; T.hipR = -0.2 * air;
    T.kneeL = 0.55 * air; T.kneeR = 0.4 * air;
    T.shL = 0.6 * air; T.shR = 0.6 * air;
    T.armOutL = 0.6 * air; T.armOutR = 0.6 * air;
    T.elL = -0.6; T.elR = -0.6;
    T.headX = -0.25 * air + 0.45 * snap;
    T.lean = 0.05;
  } else if (st === 'dive') {
    const dir = p.diveDir || 1;
    const k = clamp(t / 0.75, 0, 1);
    const stretch = smoothstep(0, 0.25, k);
    const land = smoothstep(0.7, 1, k);
    T.bodyRotZ = -dir * (1.45 * stretch - 0.1 * land);
    T.hipY = 0.92 - 0.42 * stretch;
    T.shL = -2.95 * stretch; T.shR = -2.95 * stretch;
    T.elL = -0.08; T.elR = -0.08;
    T.armOutL = 0.15; T.armOutR = 0.15;
    T.hipL = 0.1; T.hipR = -0.15;
    T.kneeL = 0.15 + 0.2 * land; T.kneeR = 0.25 + 0.2 * land;
    T.lean = 0;
    T.headX = -0.1;
  } else if (st === 'tackle') {
    const k = clamp(t / 0.36, 0, 1);
    const lunge = Math.sin(Math.min(1, k * 1.15) * Math.PI);
    T.lean = 0.35 * lunge;
    T.hipY = 0.92 - 0.16 * lunge;
    T.hipR = -0.85 * lunge; T.kneeR = 0.25 * lunge;
    T.hipL = 0.55 * lunge; T.kneeL = 0.85 * lunge;
    T.shL = -0.7 * lunge; T.shR = 0.5 * lunge;
    T.elL = -0.5; T.elR = -0.5;
    T.armOutL = 0.45 * lunge; T.armOutR = 0.3 * lunge;
    T.twist = -0.25 * lunge;
  } else if (st === 'throw') {
    const k = clamp(t / 0.5, 0, 1);
    const wind = smoothstep(0, 0.3, k) * (1 - smoothstep(0.3, 0.55, k));
    const rel = smoothstep(0.3, 0.6, k) * (1 - smoothstep(0.75, 1, k));
    T.shR = -2.2 * wind - 1.1 * rel;
    T.elR = -1.2 * wind - 0.15 * rel;
    T.shL = -0.4 * rel; T.elL = -0.7;
    T.armOutR = 0.35; T.armOutL = 0.3;
    T.twist = 0.4 * wind - 0.45 * rel;
    T.lean = 0.08 + 0.12 * rel;
    T.hipL = 0.25 * rel; T.hipR = -0.2 * rel;
    T.kneeL = 0.3 * rel; T.kneeR = 0.25 * rel;
  } else if (st === 'frustrated') {
    const k = clamp(t / 0.9, 0, 1);
    const up = smoothstep(0, 0.2, k) * (1 - smoothstep(0.75, 1, k));
    T.shL = -2.55 * up; T.shR = -2.55 * up;
    T.elL = -1.25 * up; T.elR = -1.25 * up;
    T.armOutL = 0.55 * up; T.armOutR = 0.55 * up;
    T.headX = 0.32 * up;
    T.lean = 0.12 * up;
    T.hipL = 0.1 * up; T.hipR = -0.1 * up;
    T.kneeL = 0.15 * up; T.kneeR = 0.15 * up;
  } else if (st === 'appeal') {
    const k = clamp(t / 1.1, 0, 1);
    const up = smoothstep(0, 0.18, k) * (1 - smoothstep(0.8, 1, k));
    const wave = Math.sin(t * 9) * 0.12 * up;
    T.shL = -1.15 * up + wave; T.shR = -1.15 * up - wave;
    T.elL = -0.35 * up; T.elR = -0.35 * up;
    T.armOutL = 0.95 * up; T.armOutR = 0.95 * up;
    T.lean = -0.06 * up;
    T.headX = -0.12 * up;
    T.twist = Math.sin(t * 5) * 0.1 * up;
  } else if (st === 'stunned') {
    T.bodyRotZ = Math.sin(t * 22) * 0.16;
    T.lean = 0.25;
    T.shL = 0.3; T.shR = 0.3;
    T.elL = -0.8; T.elR = -0.8;
    T.hipL = 0.15; T.hipR = -0.15;
    T.kneeL = 0.3; T.kneeR = 0.3;
  } else if (st === 'charge') {
    const k = clamp(p.charge / 0.85, 0, 1);
    T.hipR = 0.5 + k * 0.5;
    T.kneeR = 0.85 + k * 0.45;
    T.hipL = -0.12;
    T.kneeL = 0.2;
    T.shL = -0.45; T.shR = 0.4;
    T.elL = -0.6; T.elR = -0.6;
    T.armOutL = 0.35; T.armOutR = 0.35;
    T.lean = 0.1 - k * 0.1;
    T.twist = 0.25 + k * 0.2;
  } else {
    // run / idle
    const swing = Math.sin(ph);
    const amp = 0.55 + run * 0.5;
    T.hipL = swing * amp * run;
    T.hipR = -swing * amp * run;
    T.kneeL = (0.1 + Math.max(0, Math.sin(ph - 0.3)) * 1.35) * run;
    T.kneeR = (0.1 + Math.max(0, -Math.sin(ph - 0.3)) * 1.35) * run;
    T.shL = -swing * 0.85 * run;
    T.shR = swing * 0.85 * run;
    T.elL = -(0.35 + run * 0.85);
    T.elR = -(0.35 + run * 0.85);
    T.armOutL = 0.12 + run * 0.06;
    T.armOutR = 0.12 + run * 0.06;
    T.bob = Math.abs(Math.sin(ph)) * 0.055 * run;
    T.twist = -swing * 0.1 * run;
    T.bodyRotZ = Math.sin(ph) * 0.035 * run;
    if (run < 0.12) {
      const idle = Math.sin(ph * 0.55);
      T.lean = 0.045 + idle * 0.012;
      T.shL = 0.05 + idle * 0.03;
      T.shR = 0.05 - idle * 0.03;
      T.elL = -0.22; T.elR = -0.22;
      T.armOutL = 0.12; T.armOutR = 0.12;
      T.kneeL = 0.04; T.kneeR = 0.04;
      T.headX = Math.sin(ph * 0.3) * 0.05;
      if (p.stamina < 0.25) {
        // tired: hands on knees, head down
        T.lean = 0.42; T.headX = 0.3;
        T.shL = 0.85; T.shR = 0.85; T.elL = -0.15; T.elR = -0.15;
        T.armOutL = 0.2; T.armOutR = 0.2;
        T.hipL = 0.25; T.hipR = 0.25; T.kneeL = 0.5; T.kneeR = 0.5;
        T.hipY = 0.86;
      }
    } else if (p.sprinting) {
      T.lean += 0.07;
      T.shL *= 1.15; T.shR *= 1.15;
    }
  }

  if (!p.pose) {
    p.pose = { ...T };
    p.spinCur = 0;
  }
  const rate = st === 'kick' || st === 'volley' || st === 'header' ? 26 : st === 'dive' ? 15 : 17;
  const k = dt > 0 ? 1 - Math.exp(-rate * dt) : 0;
  const P = p.pose;
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const key = POSE_KEYS[i];
    P[key] += (T[key] - P[key]) * k;
  }
  if (spin !== null) {
    p.spinCur = spin;
  } else {
    let d = p.spinCur % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    p.spinCur = d * (1 - Math.min(1, dt * 8));
  }

  hips.position.y = P.hipY + P.bob;
  hips.rotation.x = P.lean;
  hips.rotation.y = P.twist;
  body.rotation.x = P.bodyRotX;
  body.rotation.z = P.bodyRotZ;
  body.rotation.y = p.spinCur;
  legs.L.hip.rotation.x = P.hipL;
  legs.R.hip.rotation.x = P.hipR;
  legs.L.knee.rotation.x = P.kneeL;
  legs.R.knee.rotation.x = P.kneeR;
  arms.L.shoulder.rotation.x = P.shL;
  arms.R.shoulder.rotation.x = P.shR;
  arms.L.shoulder.rotation.z = -P.armOutL;
  arms.R.shoulder.rotation.z = P.armOutR;
  arms.L.elbow.rotation.x = P.elL;
  arms.R.elbow.rotation.x = P.elR;
  head.rotation.x = P.headX;
  const look = clamp(p.lookYaw || 0, -0.85, 0.85);
  p.lookYawCur = (p.lookYawCur || 0) + (look - (p.lookYawCur || 0)) * Math.min(1, dt * 7);
  const noLook = st === 'celebrate' || st === 'knees' || st === 'fistpump' || st === 'spin' || st === 'dive' || st === 'slide' || st === 'roulette';
  head.rotation.y = noLook ? 0 : p.lookYawCur;
  torso.rotation.y = 0;
}
