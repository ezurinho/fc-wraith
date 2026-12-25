// Small visual effects: confetti, dust puffs, sparks.
import * as THREE from 'three';

function puffTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createFx(scene) {
  const N = 260;
  const confGeo = new THREE.BoxGeometry(0.15, 0.02, 0.09);
  const confMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const confetti = new THREE.InstancedMesh(confGeo, confMat, N);
  confetti.frustumCulled = false;
  confetti.visible = false;
  scene.add(confetti);
  const parts = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let confTime = 0;

  const puffTex = puffTexture();
  const puffs = [];
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false;
    scene.add(sp);
    puffs.push({ sp, life: 0, max: 0.5, vx: 0, vy: 0, vz: 0, s0: 0.4, s1: 1.2 });
  }
  let puffIdx = 0;

  return {
    confetti(x, y, z, colors) {
      parts.length = 0;
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 2 + Math.random() * 7;
        parts.push({
          x: x + (Math.random() - 0.5) * 3, y: y + Math.random() * 2.5, z: z + (Math.random() - 0.5) * 3,
          vx: Math.cos(a) * sp * 0.6, vy: 4 + Math.random() * 7, vz: Math.sin(a) * sp * 0.6,
          rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
          wx: (Math.random() - 0.5) * 10, wy: (Math.random() - 0.5) * 10, wz: (Math.random() - 0.5) * 10,
          life: 2.6 + Math.random() * 1.6,
        });
        col.set(colors[Math.floor(Math.random() * colors.length)]);
        confetti.setColorAt(i, col);
      }
      if (confetti.instanceColor) confetti.instanceColor.needsUpdate = true;
      confetti.visible = true;
      confTime = 0;
    },
    puff(x, y, z, color = 0xdfe8d0, count = 5, power = 1) {
      for (let i = 0; i < count; i++) {
        const p = puffs[puffIdx++ % puffs.length];
        const a = Math.random() * Math.PI * 2;
        p.sp.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.2, z + (Math.random() - 0.5) * 0.4);
        p.sp.material.color.setHex(color);
        p.vx = Math.cos(a) * (0.8 + Math.random()) * power;
        p.vz = Math.sin(a) * (0.8 + Math.random()) * power;
        p.vy = 0.6 + Math.random() * 0.8;
        p.life = 0;
        p.max = 0.35 + Math.random() * 0.3;
        p.s0 = 0.25;
        p.s1 = 0.9 + Math.random() * 0.6;
        p.sp.visible = true;
      }
    },
    update(dt) {
      if (confetti.visible) {
        confTime += dt;
        let alive = 0;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          p.life -= dt;
          if (p.life > 0) {
            alive++;
            p.vy -= 9 * dt;
            p.vx *= Math.exp(-0.8 * dt);
            p.vz *= Math.exp(-0.8 * dt);
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            if (p.y < 0.05) { p.y = 0.05; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; }
            p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
            dummy.position.set(p.x, p.y, p.z);
            dummy.rotation.set(p.rx, p.ry, p.rz);
            dummy.scale.setScalar(Math.min(1, p.life * 2));
          } else {
            dummy.position.set(0, -10, 0);
            dummy.scale.setScalar(0.001);
          }
          dummy.updateMatrix();
          confetti.setMatrixAt(i, dummy.matrix);
        }
        confetti.instanceMatrix.needsUpdate = true;
        if (alive === 0 && confTime > 1) confetti.visible = false;
      }
      for (const p of puffs) {
        if (!p.sp.visible) continue;
        p.life += dt;
        const k = p.life / p.max;
        if (k >= 1) { p.sp.visible = false; continue; }
        p.sp.position.x += p.vx * dt;
        p.sp.position.y += p.vy * dt;
        p.sp.position.z += p.vz * dt;
        p.vy *= Math.exp(-2 * dt);
        const s = p.s0 + (p.s1 - p.s0) * k;
        p.sp.scale.set(s, s, 1);
        p.sp.material.opacity = (1 - k) * 0.55;
      }
    },
  };
}
