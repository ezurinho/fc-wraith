// Stadium: pitch, goals, LED boards, stands, crowd, floodlights, sky, big screen.
import * as THREE from 'three';
import { PITCH } from './config.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d') };
}

function tex(c, opts = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.aniso || 8;
  if (opts.repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

function makePitchTexture() {
  const W = 1536, H = 2304;
  const { c, g } = makeCanvas(W, H);
  const sx = W / 44, sz = H / 68;
  const X = (x) => (x + 22) * sx;
  const Z = (z) => (z + 34) * sz;

  // mowing stripes
  const bands = 12;
  for (let i = 0; i < bands; i++) {
    g.fillStyle = i % 2 ? '#2e9e58' : '#278d4d';
    g.fillRect((i * W) / bands, 0, W / bands + 1, H);
  }
  // soft light on each band so the cut grass looks real
  for (let i = 0; i < bands; i++) {
    const gr = g.createLinearGradient((i * W) / bands, 0, ((i + 1) * W) / bands, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.05)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.06)');
    g.fillStyle = gr;
    g.fillRect((i * W) / bands, 0, W / bands + 1, H);
  }
  // grass noise: short blades and specks
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * W, y = Math.random() * H;
    const r = Math.random();
    g.fillStyle = r < 0.42 ? 'rgba(255,255,255,0.035)' : r < 0.84 ? 'rgba(0,0,0,0.05)' : 'rgba(190,230,120,0.05)';
    g.fillRect(x, y, 1 + Math.random() * 2, 2 + Math.random() * 5);
  }
  // mowing sheen lines
  g.globalAlpha = 0.05;
  g.fillStyle = '#ffffff';
  for (let y = 0; y < H; y += 46) g.fillRect(0, y, W, 2);
  g.globalAlpha = 1;
  // worn spots
  const wear = (cx, cz, rx, rz, a) => {
    const gr = g.createRadialGradient(X(cx), Z(cz), 2, X(cx), Z(cz), rx * sx);
    gr.addColorStop(0, `rgba(205,215,130,${a})`);
    gr.addColorStop(1, 'rgba(205,215,130,0)');
    g.save();
    g.translate(X(cx), Z(cz));
    g.scale(1, rz / rx);
    g.translate(-X(cx), -Z(cz));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(X(cx), Z(cz), rx * sx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  wear(0, 0, 7, 7, 0.1);
  wear(0, 29, 9, 5, 0.16);
  wear(0, -29, 9, 5, 0.16);

  // lines
  g.strokeStyle = '#f3f8ef';
  g.fillStyle = '#f3f8ef';
  g.lineWidth = 0.14 * sx;
  g.lineJoin = 'miter';
  g.strokeRect(X(-22), Z(-34), 44 * sx, 68 * sz);
  g.beginPath(); g.moveTo(X(-22), Z(0)); g.lineTo(X(22), Z(0)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 6 * sx, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 0.28 * sx, 0, Math.PI * 2); g.fill();

  for (const s of [-1, 1]) {
    const zBox = s > 0 ? Z(34 - 9) : Z(-34);
    g.strokeRect(X(-11), zBox, 22 * sx, 9 * sz);
    const zSix = s > 0 ? Z(34 - 3.5) : Z(-34);
    g.strokeRect(X(-6), zSix, 12 * sx, 3.5 * sz);
    // penalty spot
    const spotZ = s * 27;
    g.beginPath(); g.arc(X(0), Z(spotZ), 0.24 * sx, 0, Math.PI * 2); g.fill();
    // penalty arc (only the part outside the box)
    g.beginPath();
    const a0 = 0.372;
    if (s > 0) g.arc(X(0), Z(spotZ), 5.5 * sx, Math.PI + a0, Math.PI * 2 - a0);
    else g.arc(X(0), Z(spotZ), 5.5 * sx, a0, Math.PI - a0);
    g.stroke();
  }
  // corner arcs
  for (const sx2 of [-1, 1]) {
    for (const sz2 of [-1, 1]) {
      g.beginPath();
      const cx = X(sx2 * 22), cz = Z(sz2 * 34);
      const start = sx2 > 0 ? (sz2 > 0 ? Math.PI : Math.PI / 2) : (sz2 > 0 ? Math.PI * 1.5 : 0);
      g.arc(cx, cz, 1 * sx, start, start + Math.PI / 2);
      g.stroke();
    }
  }
  // center mark
  g.save();
  g.globalAlpha = 0.2;
  g.strokeStyle = '#ffffff';
  g.lineWidth = 0.1 * sx;
  g.beginPath(); g.arc(X(0), Z(0), 3.4 * sx, 0, Math.PI * 2); g.stroke();
  g.font = 'italic 900 ' + Math.round(2.1 * sx) + 'px "Barlow Condensed", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.fillText('WFC', X(0), Z(0) + 4);
  g.restore();

  return tex(c, { aniso: 16 });
}

function makeNetTexture() {
  const { c, g } = makeCanvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBoardTexture() {
  const { c, g } = makeCanvas(1024, 64);
  g.fillStyle = '#06101c';
  g.fillRect(0, 0, 1024, 64);
  g.fillStyle = '#0d1a2e';
  g.fillRect(0, 0, 1024, 6);
  g.fillRect(0, 58, 1024, 6);
  g.font = 'italic 800 40px "Barlow Condensed", Arial, sans-serif';
  g.textBaseline = 'middle';
  const parts = [
    ['WRAITH FC', '#c8ff2e'],
    ['  ★  ', '#39d5ff'],
    ['PLAY BEAUTIFUL FOOTBALL', '#f2f6ee'],
    ['  ★  ', '#39d5ff'],
    ['POCKET FOOTBALL', '#c8ff2e'],
    ['  ★  ', '#39d5ff'],
  ];
  let x = 8;
  for (let rep = 0; rep < 2; rep++) {
    for (const [txt, col] of parts) {
      g.fillStyle = col;
      g.fillText(txt, x, 34);
      x += g.measureText(txt).width;
    }
  }
  return tex(c, { repeat: [1, 1] });
}

function makeGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const { c, g } = makeCanvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makePanelTexture() {
  const { c, g } = makeCanvas(256, 128);
  g.fillStyle = '#0a1220';
  g.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 8; x++) {
      g.fillStyle = '#eaf4ff';
      g.beginPath();
      g.arc(18 + x * 31.5, 18 + y * 30.5, 9, 0, Math.PI * 2);
      g.fill();
    }
  }
  return tex(c);
}

function makeJumboCanvas() {
  const { c, g } = makeCanvas(1024, 400);
  return { c, g };
}

function drawJumbo(jumbo, home, away, clock, half) {
  const { g } = jumbo;
  const W = 1024, H = 400;
  g.fillStyle = '#050b16';
  g.fillRect(0, 0, W, H);
  // top band
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, '#c8ff2e');
  gr.addColorStop(1, '#39d5ff');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, 14);
  g.fillStyle = '#c8ff2e';
  g.font = 'italic 800 54px "Barlow Condensed", Arial, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('WRAITH FC', 40, 66);
  g.fillStyle = '#8fa0b8';
  g.font = '600 30px "Barlow", Arial, sans-serif';
  g.textAlign = 'right';
  g.fillText(half === 1 ? 'FIRST HALF' : 'SECOND HALF', W - 40, 66);
  // score
  g.textAlign = 'center';
  g.fillStyle = '#f2f6ee';
  g.font = 'italic 800 150px "Barlow Condensed", Arial, sans-serif';
  g.fillText(`${home}  -  ${away}`, W / 2, 196);
  // clock
  g.fillStyle = '#c8ff2e';
  g.font = 'italic 800 84px "Barlow Condensed", Arial, sans-serif';
  g.fillText(clock, W / 2, 318);
  g.fillStyle = '#39d5ff';
  g.fillRect(40, 360, W - 80, 4);
  g.fillStyle = '#8fa0b8';
  g.font = '600 26px "Barlow", Arial, sans-serif';
  g.fillText('NIGHT LEAGUE  ·  POCKET FOOTBALL', W / 2, 384);
  jumbo.texture.needsUpdate = true;
}

export function buildStadium(scene, renderer) {
  const root = new THREE.Group();
  scene.add(root);
  const maxAniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 8;

  // ---------- sky ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color().setRGB(0.010, 0.018, 0.055) },
      uMid: { value: new THREE.Color().setRGB(0.035, 0.065, 0.18) },
      uHor: { value: new THREE.Color().setRGB(0.12, 0.18, 0.40) },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vPos;
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor;
      void main(){
        float h = normalize(vPos).y;
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.22, h));
        col = mix(col, uTop, smoothstep(0.18, 0.7, h));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), skyMat);
  root.add(sky);

  // stars
  let stars;
  {
    const N = 700;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const e = 0.12 + Math.random() * 1.35;
      const r = 250;
      pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      pos[i * 3 + 1] = Math.sin(e) * r;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdfe9ff, size: 1.5, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false }));
    root.add(stars);
  }
  // moon
  let moon;
  {
    moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture('rgba(235,242,255,1)', 'rgba(200,220,255,0)'), transparent: true, depthWrite: false, fog: false }));
    moon.position.set(-110, 120, -190);
    moon.scale.set(46, 46, 1);
    root.add(moon);
  }
  // sun (day and dusk)
  let sun;
  {
    sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture('rgba(255,246,214,1)', 'rgba(255,190,90,0)'), transparent: true, depthWrite: false, fog: false }));
    sun.position.set(120, 95, -170);
    sun.scale.set(64, 64, 1);
    sun.visible = false;
    root.add(sun);
  }

  // ---------- ground + pitch ----------
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: 0x0a1512, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.04;
  outer.receiveShadow = true;
  root.add(outer);

  const runoff = new THREE.Mesh(new THREE.PlaneGeometry(56, 80), new THREE.MeshStandardMaterial({ color: 0x1a5e37, roughness: 1 }));
  runoff.rotation.x = -Math.PI / 2;
  runoff.position.y = -0.01;
  runoff.receiveShadow = true;
  root.add(runoff);

  const pitchTex = makePitchTexture();
  pitchTex.anisotropy = maxAniso;
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(44, 68), new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.95, metalness: 0 }));
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.012;
  pitch.receiveShadow = true;
  root.add(pitch);
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(44, 68), new THREE.MeshBasicMaterial({ color: 0xf2f7ff, transparent: true, opacity: 0, depthWrite: false }));
  frost.rotation.x = -Math.PI / 2;
  frost.position.y = 0.014;
  root.add(frost);

  // ---------- goals ----------
  const netTex = makeNetTexture();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const goals = [];
  for (const side of [-1, 1]) {
    const gz = side * PITCH.halfL;
    const grp = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(PITCH.postR, PITCH.postR, PITCH.goalH, 10);
    for (const px of [-PITCH.goalW / 2, PITCH.goalW / 2]) {
      const post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(px, PITCH.goalH / 2, gz);
      post.castShadow = true;
      grp.add(post);
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, PITCH.goalH, 8), frameMat);
      back.position.set(px, PITCH.goalH / 2, gz + side * PITCH.goalD);
      grp.add(back);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(PITCH.postR, PITCH.postR, PITCH.goalW + PITCH.postR * 2, 10), frameMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, PITCH.goalH, gz);
    bar.castShadow = true;
    grp.add(bar);
    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, PITCH.goalW, 8), frameMat);
    backBar.rotation.z = Math.PI / 2;
    backBar.position.set(0, PITCH.goalH, gz + side * PITCH.goalD);
    grp.add(backBar);

    const netMat = (rx, ry) => {
      const t = netTex.clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
    };
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalW, PITCH.goalH, 14, 7), netMat(16, 6));
    backNet.position.set(0, PITCH.goalH / 2, gz + side * PITCH.goalD);
    grp.add(backNet);
    const baseZ = backNet.geometry.attributes.position.array.slice();
    for (const px of [-PITCH.goalW / 2, PITCH.goalW / 2]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalD, PITCH.goalH), netMat(5, 6));
      sideNet.rotation.y = Math.PI / 2;
      sideNet.position.set(px, PITCH.goalH / 2, gz + (side * PITCH.goalD) / 2);
      grp.add(sideNet);
    }
    const topNet = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalW, PITCH.goalD), netMat(16, 5));
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(0, PITCH.goalH, gz + (side * PITCH.goalD) / 2);
    grp.add(topNet);
    root.add(grp);
    goals.push({ side, backNet, baseZ, ripple: 99 });
  }

  // ---------- LED boards ----------
  const boardTex = makeBoardTexture();
  boardTex.anisotropy = maxAniso;
  const boardTexLong = boardTex.clone();
  boardTexLong.needsUpdate = true;
  boardTexLong.wrapS = THREE.RepeatWrapping;
  boardTexLong.repeat.set(2.4, 1);
  const boardTexEnd = boardTex.clone();
  boardTexEnd.needsUpdate = true;
  boardTexEnd.wrapS = THREE.RepeatWrapping;
  boardTexEnd.repeat.set(1.1, 1);
  const boardMats = [boardTexLong, boardTexEnd].map((t) => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.5, roughness: 0.5 }));
  const boardDark = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.6 });
  const addBoard = (w, d, x, z, rotY = 0, matIdx = 0) => {
    const bm = boardMats[matIdx];
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, PITCH.wallH, d), [bm, bm, boardDark, boardDark, bm, bm]);
    m.position.set(x, PITCH.wallH / 2, z);
    m.rotation.y = rotY;
    root.add(m);
  };
  const wx = PITCH.wallX, wz = PITCH.wallZ, wt = PITCH.wallT;
  addBoard(wt, wz * 2, -wx, 0, 0, 0);
  addBoard(wt, wz * 2, wx, 0, 0, 0);
  const segLen = wx - (PITCH.goalW / 2 + 0.3);
  const segX = PITCH.goalW / 2 + 0.3 + segLen / 2;
  for (const sz of [-1, 1]) {
    addBoard(segLen, wt, -segX, sz * wz, 0, 1);
    addBoard(segLen, wt, segX, sz * wz, 0, 1);
    // small walls from the posts back to the boards
    for (const sx of [-1, 1]) {
      const len = wz - PITCH.halfL;
      const m = new THREE.Mesh(new THREE.BoxGeometry(wt, PITCH.wallH, len), boardDark);
      m.position.set(sx * (PITCH.goalW / 2 + 0.3 + wt / 2), PITCH.wallH / 2, sz * (PITCH.halfL + len / 2));
      root.add(m);
    }
  }

  // ---------- stands + crowd ----------
  const concrete = new THREE.MeshStandardMaterial({ color: 0x1a2336, roughness: 0.92 });
  const concreteDark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95 });
  const seatColors = [0xc8ff2e, 0x0b1220, 0xff3b4e, 0xf6f1e7, 0x2f7bff, 0xffb020, 0x8b5cf6, 0x10b981, 0x39d5ff, 0xf2f6ee, 0xffd166, 0xe85d75];
  const seatData = [];
  const ROWS = 14;
  const ROW_H = 0.56;
  const ROW_D = 0.95;

  const buildStand = (len, pos, rotY, withRoof = true) => {
    const grp = new THREE.Group();
    grp.position.copy(pos);
    grp.rotation.y = rotY;
    // front barrier
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(len, 1.25, 0.35), concreteDark);
    barrier.position.set(0, 0.62, 0.15);
    grp.add(barrier);
    // steps
    for (let i = 0; i < ROWS; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, ROW_D + 0.05), i % 2 ? concrete : concreteDark);
      step.position.set(0, 0.5 + i * ROW_H, 0.45 + i * ROW_D);
      grp.add(step);
    }
    // back wall
    const backH = 1.2 + ROWS * ROW_H;
    const back = new THREE.Mesh(new THREE.BoxGeometry(len, backH, 0.5), concreteDark);
    back.position.set(0, backH / 2, 0.5 + ROWS * ROW_D + 0.2);
    grp.add(back);
    if (withRoof) {
      // roof
      const roofDepth = ROWS * ROW_D + 4.5;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 1, 0.4, roofDepth), concreteDark);
      roof.position.set(0, 15.4, 0.5 + roofDepth / 2 - 1.6);
      roof.rotation.x = 0.1;
      grp.add(roof);
      // roof LED strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len - 1, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xc8ff2e }));
      strip.position.set(0, 14.55, 0.4);
      grp.add(strip);
      const strip2 = new THREE.Mesh(new THREE.BoxGeometry(len - 1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x39d5ff }));
      strip2.position.set(0, 14.25, 0.45);
      grp.add(strip2);
    } else {
      // open stand (camera side): LED strip on top of the back wall
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len - 1, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xc8ff2e }));
      strip.position.set(0, backH + 0.1, 0.5 + ROWS * ROW_D + 0.2);
      grp.add(strip);
    }
    // seats
    const half = len / 2 - 0.8;
    for (let i = 0; i < ROWS; i++) {
      const y = 0.5 + i * ROW_H + 0.3;
      const z = 0.5 + i * ROW_D;
      for (let x = -half; x <= half; x += 0.66) {
        // aisles
        const aisle = Math.abs(((x + len) % 9.5) - 4.75) < 0.55;
        if (aisle) continue;
        if (Math.random() < 0.06) continue;
        seatData.push({ grp, x: x + (Math.random() - 0.5) * 0.12, y, z: z + (Math.random() - 0.5) * 0.1, rotY, pos });
      }
    }
    root.add(grp);
  };

  const longLen = 2 * (wz + 9);
  const endLen = 2 * (wx + 2.5);
  buildStand(longLen, new THREE.Vector3(-(wx + 2.5), 0, 0), -Math.PI / 2, false);
  buildStand(longLen, new THREE.Vector3(wx + 2.5, 0, 0), Math.PI / 2);
  buildStand(endLen, new THREE.Vector3(0, 0, wz + 2.5), 0);
  buildStand(endLen, new THREE.Vector3(0, 0, -(wz + 2.5)), Math.PI);

  // crowd instanced mesh
  const crowdUniforms = { uTime: { value: 0 }, uJump: { value: 0 } };
  const crowdGeo = new THREE.BoxGeometry(0.42, 0.62, 0.36);
  const crowdMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  crowdMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = crowdUniforms.uTime;
    shader.uniforms.uJump = crowdUniforms.uJump;
    shader.vertexShader = 'attribute float aPhase; attribute float aAmp; uniform float uTime; uniform float uJump;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float bob = sin(uTime * 3.0 + aPhase) * 0.5 + 0.5;
       transformed.y += bob * 0.06 * aAmp + uJump * aAmp * abs(sin(uTime * 9.0 + aPhase)) * 0.6;`
    );
  };
  const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, seatData.length);
  const dummy = new THREE.Object3D();
  const phases = new Float32Array(seatData.length);
  const amps = new Float32Array(seatData.length);
  const col = new THREE.Color();
  const homeCols = [0xc8ff2e, 0x0b1220, 0xf2f6ee];
  const awayCols = [0xff3b4e, 0xf6f1e7, 0x1a2336];
  for (let i = 0; i < seatData.length; i++) {
    const s = seatData[i];
    // local -> world
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    const wxp = s.pos.x + s.x * c + s.z * sn;
    const wzp = s.pos.z - s.x * sn + s.z * c;
    dummy.position.set(wxp, s.y, wzp);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.updateMatrix();
    crowd.setMatrixAt(i, dummy.matrix);
    const r = Math.random();
    let hex;
    if (r < 0.34) hex = homeCols[Math.floor(Math.random() * homeCols.length)];
    else if (r < 0.68) hex = awayCols[Math.floor(Math.random() * awayCols.length)];
    else hex = seatColors[Math.floor(Math.random() * seatColors.length)];
    col.setHex(hex);
    col.offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
    crowd.setColorAt(i, col);
    phases[i] = Math.random() * Math.PI * 2;
    amps[i] = 0.5 + Math.random() * 0.9;
  }
  crowdGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  crowdGeo.setAttribute('aAmp', new THREE.InstancedBufferAttribute(amps, 1));
  crowd.instanceMatrix.needsUpdate = true;
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  crowd.frustumCulled = false;
  root.add(crowd);

  // camera flashes in the stands
  const flashTex = makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const flashMat = new THREE.SpriteMaterial({ map: flashTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const flashes = [];
  for (let i = 0; i < 70; i++) {
    const s = seatData[Math.floor(Math.random() * seatData.length)];
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    const sp = new THREE.Sprite(flashMat);
    sp.position.set(s.pos.x + s.x * c + s.z * sn, s.y + 0.55, s.pos.z - s.x * sn + s.z * c);
    sp.scale.set(1.7, 1.7, 1);
    sp.visible = false;
    root.add(sp);
    flashes.push({ sp, t: 0.4 + Math.random() * 4, on: 0 });
  }

  // ---------- floodlights ----------
  const glowTex = makeGlowTexture('rgba(225,238,255,1)', 'rgba(180,210,255,0)');
  const panelTex = makePanelTexture();
  const coneMat = new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, fog: false });
  const glowMats = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1b2438, roughness: 0.7, metalness: 0.3 });
  const towers = [
    [-(wx + 13), -(wz + 11)],
    [wx + 13, -(wz + 11)],
    [-(wx + 13), wz + 11],
    [wx + 13, wz + 11],
  ];
  for (const [tx, tz] of towers) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 30, 8), poleMat);
    pole.position.set(tx, 15, tz);
    root.add(pole);
    const head = new THREE.Group();
    head.position.set(tx, 30, tz);
    head.lookAt(0, 0, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.8, 0.6), poleMat);
    head.add(box);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.3), new THREE.MeshBasicMaterial({ map: panelTex, fog: false }));
    panel.position.z = 0.32;
    head.add(panel);
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    glowMats.push(glowMat);
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(22, 22, 1);
    glow.position.z = 0.6;
    head.add(glow);
    root.add(head);
    // light cone toward the pitch
    const target = new THREE.Vector3(tx * 0.15, 0, tz * 0.15);
    const dir = target.clone().sub(head.position);
    const len = dir.length();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(17, len, 18, 1, true), coneMat);
    cone.position.copy(head.position).addScaledVector(dir, 0.5);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    root.add(cone);
  }

  // ---------- big screen ----------
  const jumbo = makeJumboCanvas();
  jumbo.texture = new THREE.CanvasTexture(jumbo.c);
  jumbo.texture.colorSpace = THREE.SRGBColorSpace;
  drawJumbo(jumbo, 0, 0, '0:00', 1);
  const screenGrp = new THREE.Group();
  screenGrp.position.set(0, 15.5, -(wz + 11));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(17, 7.6, 0.9), concreteDark);
  screenGrp.add(frame);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 6.1), new THREE.MeshBasicMaterial({ map: jumbo.texture, fog: false }));
  screen.position.z = 0.47;
  screenGrp.add(screen);
  for (const sx of [-6, 6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 12, 0.6), poleMat);
    leg.position.set(sx, -9.5, -0.2);
    screenGrp.add(leg);
  }
  root.add(screenGrp);

  // ---------- stand name sign + fan flags ----------
  {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#070d18';
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#c8ff2e';
    g.fillRect(0, 0, 1024, 6);
    g.fillRect(0, 90, 1024, 6);
    g.font = 'italic 800 62px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f2f6ee';
    g.fillText('WRAITH FC', 512, 50);
    g.fillStyle = '#c8ff2e';
    g.font = 'italic 800 30px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    g.fillText('NIGHT LEAGUE', 140, 52);
    g.fillText('EST. 2026', 884, 52);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.2), new THREE.MeshBasicMaterial({ map: t, fog: false }));
    sign.position.set(wx + 2.5 - 1.25, 16.4, 0);
    sign.rotation.y = -Math.PI / 2;
    root.add(sign);
  }
  const fanFlags = [];
  {
    const cols = [0xc8ff2e, 0xff3b4e, 0xf6f1e7, 0x2f7bff, 0xffb020, 0x8b5cf6, 0x10b981, 0x39d5ff];
    for (let i = 0; i < 14; i++) {
      const far = i < 8;
      const row = 3 + (i % 4);
      const along = (Math.random() - 0.5) * (far ? 46 : 30);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
      if (far) {
        f.position.set(wx + 2.5 + 1.2 + row * 0.95, 1.1 + row * 0.56 + 1.1, along);
        f.rotation.y = -Math.PI / 2;
      } else {
        const sz = i % 2 ? 1 : -1;
        f.position.set(along, 1.1 + row * 0.56 + 1.1, sz * (wz + 2.5 + 1.2 + row * 0.95));
        f.rotation.y = sz > 0 ? Math.PI : 0;
      }
      root.add(f);
      fanFlags.push({ f, phase: Math.random() * 6, baseY: f.position.y });
    }
  }

  // ---------- corner flags ----------
  const flags = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), frameMat);
      pole.position.set(sx * (PITCH.halfW + 0.7), 0.75, sz * (PITCH.halfL + 0.7));
      root.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), new THREE.MeshBasicMaterial({ color: 0xc8ff2e, side: THREE.DoubleSide }));
      flag.position.set(sx * (PITCH.halfW + 0.7) + 0.3, 1.32, sz * (PITCH.halfL + 0.7));
      root.add(flag);
      flags.push({ flag, phase: Math.random() * 6 });
    }
  }

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0x9fc0ff, 0x1d4a2c, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e0, 2.5);
  key.position.set(-34, 54, 22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -48;
  key.shadow.camera.right = 48;
  key.shadow.camera.top = 48;
  key.shadow.camera.bottom = -48;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 150;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  scene.add(key);
  scene.add(key.target);
  const fill = new THREE.DirectionalLight(0x86b6ff, 0.75);
  fill.position.set(40, 36, -28);
  scene.add(fill);

  scene.fog = new THREE.Fog(0x0a1226, 110, 300);

  // ---------- rain ----------
  const RAIN_N = 700;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN_N * 6);
  const drops = [];
  for (let i = 0; i < RAIN_N; i++) {
    drops.push({ x: (Math.random() - 0.5) * 60, y: Math.random() * 26, z: (Math.random() - 0.5) * 84, v: 18 + Math.random() * 10, len: 0.5 + Math.random() * 0.5 });
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xb8d4f0, transparent: true, opacity: 0.42, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  root.add(rain);
  function writeRain() {
    for (let i = 0; i < RAIN_N; i++) {
      const d = drops[i];
      const o = i * 6;
      rainPos[o] = d.x; rainPos[o + 1] = d.y; rainPos[o + 2] = d.z;
      rainPos[o + 3] = d.x + 0.14; rainPos[o + 4] = d.y - d.len; rainPos[o + 5] = d.z + 0.06;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  writeRain();

  // ---------- snow ----------
  const SNOW_N = 900;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_N * 3);
  const flakes = [];
  for (let i = 0; i < SNOW_N; i++) {
    flakes.push({ x: (Math.random() - 0.5) * 64, y: Math.random() * 26, z: (Math.random() - 0.5) * 88, v: 1.5 + Math.random() * 1.9, ph: Math.random() * 6.28 });
    snowPos[i * 3] = flakes[i].x; snowPos[i * 3 + 1] = flakes[i].y; snowPos[i * 3 + 2] = flakes[i].z;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowTex = (() => {
    const { c, g } = makeCanvas(32, 32);
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.75)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const snowMat = new THREE.PointsMaterial({ size: 0.34, map: snowTex, transparent: true, opacity: 0.92, depthWrite: false, sizeAttenuation: true, color: 0xffffff });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  snow.visible = false;
  root.add(snow);
  function writeSnow() {
    for (let i = 0; i < SNOW_N; i++) {
      const f = flakes[i];
      snowPos[i * 3] = f.x; snowPos[i * 3 + 1] = f.y; snowPos[i * 3 + 2] = f.z;
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  // ---------- themes: night, dusk, day, rain, snow ----------
  const THEME_DEFS = {
    night: { top: [0.010, 0.018, 0.055], mid: [0.035, 0.065, 0.18], hor: [0.12, 0.18, 0.40], hemiSky: 0x9fc0ff, hemiGround: 0x1d4a2c, hemiI: 0.95, keyC: 0xfff4e0, keyI: 2.5, fillC: 0x86b6ff, fillI: 0.75, fogC: 0x0a1226, fogN: 110, fogF: 300, stars: 0.85, moon: true, sun: 0, flood: 1, rain: false, pitch: 0xffffff, pitchRough: 0.95, runoff: 0x1a5e37, outer: 0x0a1512 },
    dusk: { top: [0.05, 0.02, 0.12], mid: [0.22, 0.08, 0.24], hor: [0.85, 0.38, 0.18], hemiSky: 0xc09cff, hemiGround: 0x2a3a1c, hemiI: 0.9, keyC: 0xffb070, keyI: 2.2, fillC: 0x6a7cff, fillI: 0.6, fogC: 0x2a1a2e, fogN: 120, fogF: 300, stars: 0.35, moon: true, sun: 0.8, flood: 0.85, rain: false, pitch: 0xfff0e0, pitchRough: 0.95, runoff: 0x1a5e37, outer: 0x0a1512 },
    day: { top: [0.05, 0.22, 0.62], mid: [0.20, 0.48, 0.85], hor: [0.62, 0.80, 0.95], hemiSky: 0xffffff, hemiGround: 0x3a6a3a, hemiI: 1.15, keyC: 0xfff6e0, keyI: 2.8, fillC: 0x9fc8ff, fillI: 0.5, fogC: 0xbfe0ff, fogN: 150, fogF: 340, stars: 0, moon: false, sun: 1, flood: 0.12, rain: false, pitch: 0xffffff, pitchRough: 0.95, runoff: 0x1f7a45, outer: 0x0c1a14 },
    rain: { top: [0.03, 0.04, 0.055], mid: [0.07, 0.09, 0.12], hor: [0.14, 0.17, 0.20], hemiSky: 0x9fb0c0, hemiGround: 0x1d3a2c, hemiI: 0.85, keyC: 0xdfe8f0, keyI: 1.7, fillC: 0x7a90a8, fillI: 0.55, fogC: 0x2a3642, fogN: 70, fogF: 220, stars: 0, moon: false, sun: 0, flood: 0.8, rain: true, snow: false, pitch: 0xa8c0b0, pitchRough: 0.32, runoff: 0x14502f, outer: 0x08120f },
    snow: { top: [0.10, 0.14, 0.22], mid: [0.30, 0.38, 0.50], hor: [0.72, 0.80, 0.90], hemiSky: 0xdfeaff, hemiGround: 0x8a9aa8, hemiI: 1.05, keyC: 0xf2f7ff, keyI: 2.0, fillC: 0x9fb8d8, fillI: 0.7, fogC: 0x9fb0c4, fogN: 60, fogF: 200, stars: 0, moon: false, sun: 0, flood: 0.9, rain: false, snow: true, pitch: 0xe6eef4, pitchRough: 0.9, runoff: 0xc8d6e2, outer: 0x9fb0c0 },
  };
  let theme = 'night';
  function setTheme(id) {
    const d = THEME_DEFS[id] || THEME_DEFS.night;
    theme = THEME_DEFS[id] ? id : 'night';
    skyMat.uniforms.uTop.value.setRGB(d.top[0], d.top[1], d.top[2]);
    skyMat.uniforms.uMid.value.setRGB(d.mid[0], d.mid[1], d.mid[2]);
    skyMat.uniforms.uHor.value.setRGB(d.hor[0], d.hor[1], d.hor[2]);
    hemi.color.setHex(d.hemiSky); hemi.groundColor.setHex(d.hemiGround); hemi.intensity = d.hemiI;
    key.color.setHex(d.keyC); key.intensity = d.keyI;
    fill.color.setHex(d.fillC); fill.intensity = d.fillI;
    scene.fog.color.setHex(d.fogC); scene.fog.near = d.fogN; scene.fog.far = d.fogF;
    stars.visible = d.stars > 0; stars.material.opacity = d.stars;
    moon.visible = d.moon;
    sun.visible = d.sun > 0; sun.material.opacity = d.sun;
    coneMat.opacity = 0.03 * d.flood;
    for (const m of glowMats) m.opacity = 0.95 * d.flood;
    rain.visible = d.rain;
    snow.visible = !!d.snow;
    pitch.material.color.setHex(d.pitch);
    pitch.material.roughness = d.pitchRough;
    frost.material.opacity = d.snow ? 0.62 : 0;
    frost.visible = !!d.snow;
    runoff.material.color.setHex(d.runoff);
    outer.material.color.setHex(d.outer);
  }
  setTheme('night');

  let jumboTimer = 0;
  let lastScore = '';
  let excitement = 0;
  let goalPulse = 0;

  return {
    root,
    crowdUniforms,
    setTheme,
    getTheme: () => theme,
    snowOn: () => snow.visible,
    setExcitement(v) { excitement = v; },
    setScore(home, away, clock, half) {
      const key2 = `${home}-${away}-${clock}-${half}`;
      if (key2 !== lastScore) {
        lastScore = key2;
        drawJumbo(jumbo, home, away, clock, half);
      }
    },
    ripple(side) {
      const g = goals.find((x) => x.side === side);
      if (g) g.ripple = 0;
      goalPulse = 1;
    },
    update(dt, t) {
      boardTexLong.offset.x = (boardTexLong.offset.x - dt * 0.045) % 1;
      boardTexEnd.offset.x = (boardTexEnd.offset.x - dt * 0.045) % 1;
      if (goalPulse > 0) {
        goalPulse = Math.max(0, goalPulse - dt * 1.3);
        const glow = 1.5 + goalPulse * 2.6;
        for (const m of boardMats) m.emissiveIntensity = glow;
      }
      crowdUniforms.uTime.value = t;
      crowdUniforms.uJump.value += (excitement - crowdUniforms.uJump.value) * Math.min(1, dt * 3);
      for (const f of flags) f.flag.rotation.y = Math.sin(t * 3.2 + f.phase) * 0.45;
      for (const ff of fanFlags) {
        ff.f.rotation.z = Math.sin(t * 2.6 + ff.phase) * 0.22;
        ff.f.position.y = ff.baseY + Math.sin(t * 2.1 + ff.phase) * 0.12 + excitement * 0.35 * Math.abs(Math.sin(t * 6 + ff.phase));
      }
      if (rain.visible) {
        for (const d of drops) {
          d.y -= d.v * dt;
          if (d.y < 0.1) { d.y = 24 + Math.random() * 4; d.x = (Math.random() - 0.5) * 60; d.z = (Math.random() - 0.5) * 84; }
        }
        writeRain();
      }
      if (snow.visible) {
        for (const f of flakes) {
          f.y -= f.v * dt;
          f.x += Math.sin(t * 0.9 + f.ph) * 0.5 * dt;
          if (f.y < 0.05) { f.y = 24 + Math.random() * 4; f.x = (Math.random() - 0.5) * 64; f.z = (Math.random() - 0.5) * 88; }
        }
        writeSnow();
      }
      for (const f of flashes) {
        if (f.on > 0) {
          f.on -= dt;
          if (f.on <= 0) {
            f.sp.visible = false;
            f.t = 0.5 + Math.random() * (excitement > 0.6 ? 1.1 : 4.2);
          }
        } else {
          f.t -= dt;
          if (f.t <= 0) { f.sp.visible = true; f.on = 0.05 + Math.random() * 0.06; }
        }
      }
      for (const g of goals) {
        if (g.ripple < 2) {
          g.ripple += dt;
          const arr = g.backNet.geometry.attributes.position.array;
          const base = g.baseZ;
          const k = Math.exp(-g.ripple * 3.2);
          for (let i = 0; i < arr.length; i += 3) {
            const x = base[i];
            const y = base[i + 1];
            arr[i + 2] = base[i + 2] + g.side * Math.sin(x * 4.2 + g.ripple * 18) * k * 0.5 * (1 - (y + PITCH.goalH / 2) / PITCH.goalH * 0.6);
          }
          g.backNet.geometry.attributes.position.needsUpdate = true;
        }
      }
    },
  };
}
