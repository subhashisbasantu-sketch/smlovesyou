import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTexture, mesh } from './props.js';

const plush = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, emissive: color, emissiveIntensity: 0.1 });
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 32, 24), mat, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};

const eyeMap = canvasTexture(128, 160, (g, w, h) => {
  g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.clip();
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, '#1c0d1f'); v.addColorStop(0.5, '#3d1a2e'); v.addColorStop(1, '#b4553c');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,190,120,.55)';
  g.beginPath(); g.ellipse(w / 2, h * 0.86, w * 0.3, h * 0.13, 0, 0, 7); g.fill();
  g.fillStyle = '#fff';
  for (const [x, y, r] of [[0.36, 0.28, 0.17], [0.68, 0.52, 0.085], [0.34, 0.66, 0.05]]) { g.beginPath(); g.arc(x * w, y * h, r * w, 0, 7); g.fill(); }
});
const happyMap = canvasTexture(128, 160, (g) => {
  g.strokeStyle = '#3d1a2e'; g.lineWidth = 17; g.lineCap = 'round';
  g.beginPath(); g.arc(64, 104, 42, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
});
const blushMap = canvasTexture(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,90,110,.75)'); r.addColorStop(1, 'rgba(255,90,110,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});

const HEAD = [0.7, 0.58, 0.6];
// Sticks a flat decal onto the front of the head.
function onFace(object, x, y, lift = 0.012) {
  const z = HEAD[2] * Math.sqrt(1 - (x / HEAD[0]) ** 2 - (y / HEAD[1]) ** 2);
  const n = new THREE.Vector3(x / HEAD[0] ** 2, y / HEAD[1] ** 2, z / HEAD[2] ** 2).normalize();
  object.position.set(x, y, z).addScaledVector(n, lift);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  return object;
}
const decal = (w, h, map) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  m.renderOrder = 2;
  return m;
};

function makeBuddy({ fur, light, scarf, stripe, side }) {
  const root = new THREE.Group();
  const coat = plush(fur);
  const pale = plush(light);
  root.add(ball(1, coat, 0, 0.56, 0, 0.42, 0.48, 0.38), ball(1, pale, 0, 0.52, 0.1, 0.31, 0.36, 0.31));
  for (const s of [-1, 1]) root.add(ball(1, coat, s * 0.2, 0.12, 0.08, 0.17, 0.13, 0.23));

  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.33, 0.78, 0.04);
    arm.add(mesh(new THREE.CapsuleGeometry(0.1, 0.26, 6, 16), coat, 0, -0.2, 0));
    // The arm nearest the partner reaches out, so the two hold hands.
    arm.rotation.z = s === side ? s * 0.95 : s * 0.4;
    root.add(arm);
    return arm;
  });

  const wool = new THREE.MeshStandardMaterial({ color: scarf, roughness: 1 });
  const ring = mesh(new THREE.TorusGeometry(0.33, 0.1, 14, 36), wool, 0, 0.94, 0.01);
  ring.rotation.x = Math.PI / 2;
  const tail = new THREE.Group();
  tail.position.set(-side * 0.16, 0.86, 0.36);
  tail.rotation.set(-0.12, 0, side * 0.08);
  tail.add(mesh(new RoundedBoxGeometry(0.2, 0.46, 0.07, 3, 0.03), wool, 0, -0.2, 0));
  const band = new THREE.MeshStandardMaterial({ color: stripe, roughness: 1 });
  for (const y of [-0.24, -0.34]) tail.add(mesh(new THREE.BoxGeometry(0.205, 0.045, 0.078), band, 0, y, 0));
  root.add(ring, tail);

  const head = new THREE.Group();
  head.position.y = 1.46;
  head.add(ball(1, coat, 0, 0, 0, ...HEAD));
  const eyes = [-1, 1].map((s) => {
    const eye = onFace(decal(0.29, 0.36, eyeMap), s * 0.26, -0.05);
    const cheek = onFace(decal(0.26, 0.19, blushMap), s * 0.45, -0.21, 0.02);
    const happy = onFace(decal(0.29, 0.36, happyMap), s * 0.26, -0.05);
    happy.visible = false;
    head.add(eye, cheek, happy);
    return { eye, happy };
  });
  const lip = new THREE.MeshBasicMaterial({ color: '#4a1a26' });
  for (const s of [-1, 1]) {
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 14, Math.PI), lip);
    curve.position.set(s * 0.035, -0.18, 0.585);
    curve.rotation.z = Math.PI;
    head.add(curve);
  }
  root.add(head);
  return { root, head, eyes, arms, coat, pale };
}

function makeBear() {
  const b = makeBuddy({ fur: '#f0a35c', light: '#ffe3bd', scarf: '#138a80', stripe: '#ffd23f', side: 1 });
  for (const s of [-1, 1]) b.head.add(ball(0.2, b.coat, s * 0.47, 0.44, -0.02, 1, 1, 0.6), ball(0.12, b.pale, s * 0.47, 0.44, 0.08, 1, 1, 0.5));
  const cone = canvasTexture(128, 128, (g) => {
    g.fillStyle = '#c8321f'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffd23f';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 6, 0, 7); g.fill(); }
  });
  const hat = new THREE.Group();
  hat.add(mesh(new THREE.ConeGeometry(0.21, 0.48, 28), new THREE.MeshStandardMaterial({ map: cone, roughness: 0.7 }), 0, 0.24, 0), ball(0.075, plush('#fff0d2'), 0, 0.5, 0));
  hat.position.set(-0.08, 0.53, 0);
  hat.rotation.z = 0.14;
  b.head.add(hat);
  return b;
}

function makeBunny() {
  const b = makeBuddy({ fur: '#fff0e6', light: '#ffffff', scarf: '#d8364f', stripe: '#fff0d2', side: -1 });
  const inner = plush('#ff9fb4');
  const ear = (length, mat, r) => new THREE.Mesh(new THREE.CapsuleGeometry(r, length, 8, 18), mat);
  // One ear up, one ear flopped over.
  const up = new THREE.Group();
  const outer = ear(0.46, b.coat, 0.135); outer.position.y = 0.32; outer.scale.z = 0.6; outer.castShadow = true;
  const pink = ear(0.36, inner, 0.075); pink.position.set(0, 0.32, 0.06); pink.scale.z = 0.5;
  up.add(outer, pink);
  up.position.set(-0.22, 0.46, 0);
  up.rotation.z = 0.12;
  const flop = new THREE.Group();
  const stem = ear(0.16, b.coat, 0.135); stem.position.y = 0.14; stem.scale.z = 0.6;
  const drop = ear(0.36, b.coat, 0.135); drop.position.set(0.2, 0.12, 0.05); drop.rotation.z = 0.42; drop.scale.z = 0.6; drop.castShadow = true;
  const dropPink = ear(0.26, inner, 0.075); dropPink.position.set(0.21, 0.1, 0.115); dropPink.rotation.z = 0.42; dropPink.scale.z = 0.5;
  flop.add(stem, drop, dropPink);
  flop.position.set(0.24, 0.46, 0);
  flop.rotation.z = -0.24;
  b.head.add(up, flop);

  const flower = new THREE.Group();
  const petal = plush('#ff9a1f');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; flower.add(ball(0.062, petal, Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0, 1, 1, 0.7)); }
  flower.add(ball(0.07, plush('#ffd23f'), 0, 0, 0.035));
  flower.position.set(0.02, 0.5, 0.33);
  flower.rotation.x = -0.6;
  b.head.add(flower);
  return b;
}

function makeNameBoard(name, color) {
  const board = new THREE.Group();
  const map = canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#fff1d6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18);
    g.fillStyle = color;
    g.font = '88px "Rozha One", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, w / 2, h / 2 + 6, w - 40);
  });
  const wood = new THREE.MeshStandardMaterial({ color: '#8a4b2a', roughness: 0.9 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  face.position.set(0, 0.3, 0.036);
  board.add(mesh(new RoundedBoxGeometry(0.92, 0.5, 0.06, 2, 0.02), wood, 0, 0.3, 0), face);
  board.rotation.x = -0.14;
  return board;
}

export function makeCouple(names) {
  const group = new THREE.Group();
  [[names.bear, '#0f6f67', -0.72], [names.bunny, '#c8321f', 0.72]].forEach(([name, color, x]) => {
    const board = makeNameBoard(name, color);
    board.position.set(x, 0, 0.72);
    group.add(board);
  });
  const pair = [makeBear(), makeBunny()];
  pair[0].root.position.x = -0.72;
  pair[1].root.position.x = 0.72;
  pair.forEach((b, i) => { b.root.rotation.y = i ? -0.16 : 0.16; group.add(b.root); });
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.6, 1.4), new THREE.MeshBasicMaterial());
  hit.position.y = 1.2;
  hit.visible = false;
  group.add(hit);

  const heartMap = canvasTexture(96, 96, (g) => {
    g.translate(48, 50);
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      g.lineTo(2.5 * 16 * Math.sin(a) ** 3, -2.5 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)));
    }
    g.fillStyle = '#fff'; g.fill();
  });
  const hearts = Array.from({ length: 26 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartMap, color: ['#ff2f5b', '#ff7d97', '#ffd1da'][i % 3], transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
    s.userData = { age: 9, life: 1, x: 0, z: 0, size: 0.2 };
    group.add(s);
    return s;
  });

  let joy = 0;
  let kissing = 0;
  let near = 0;
  let nextHeart = 0;

  function updateKiss(time, dt) {
    kissing = Math.max(kissing - dt, 0);
    near = THREE.MathUtils.damp(near, kissing > 0 ? 1 : 0, 5, dt);
    nextHeart -= dt;
    if (kissing > 0 && near > 0.85 && nextHeart <= 0) {
      const h = hearts.find((s) => s.userData.age >= s.userData.life);
      nextHeart = 0.13;
      if (h) Object.assign(h.userData, { age: 0, life: 1.9 + Math.random(), x: (Math.random() - 0.5) * 1.5, z: 0.5 + Math.random() * 1.6, size: 0.2 + Math.random() * 0.3 });
    }
    for (const s of hearts) {
      const u = s.userData;
      u.age += dt;
      const t = Math.min(u.age / u.life, 1);
      s.visible = t < 1;
      s.position.set(u.x * t + Math.sin(time * 2 + u.size * 40) * 0.12, 2 + t * 2.1, u.z);
      s.scale.setScalar(u.size * Math.min(t * 6, 1));
      s.material.opacity = 1 - t ** 3;
    }
  }

  return {
    group,
    hit,
    kiss(seconds) { kissing = seconds; },
    // Makes them hop and wave for a few seconds.
    cheer(seconds) { joy = seconds; },
    update(time, dt, sway) {
      joy = Math.max(joy - dt, 0);
      updateKiss(time, dt);
      const j = Math.min(joy, 1) * sway * (1 - near);
      pair.forEach((b, i) => {
        const breath = Math.sin(time * 2 + i * 1.4) * 0.012 * sway;
        b.root.scale.set(1 - breath, 1 + breath, 1 - breath);
        b.root.position.y = Math.abs(Math.sin(time * 5 + i * 0.7)) * 0.2 * j;
        b.head.rotation.z = (i ? 0.07 : -0.07) + Math.sin(time * 0.9 + i) * 0.05 * sway;
        b.head.rotation.y = Math.sin(time * 0.5 + i * 2.2) * 0.12 * sway;
        const outer = b.arms[i ? 1 : 0];
        const s = i ? 1 : -1;
        outer.rotation.z = s * (0.4 + j * (1.9 + Math.sin(time * 11 + i) * 0.3));
        const phase = (time + i * 1.7) % 4.1;
        const lid = phase < 0.16 ? Math.max(Math.abs(phase / 0.08 - 1), 0.08) : 1;
        // Kiss: the bear turns and leans onto the bunny's cheek, both close their eyes.
        const peck = near * (1 + Math.sin(time * 3) * 0.05 * sway);
        if (i === 0) {
          b.head.rotation.y = THREE.MathUtils.lerp(b.head.rotation.y, 1.12, near);
          b.head.position.x = peck * 0.2;
          b.root.rotation.z = -0.07 * near;
        } else {
          b.head.rotation.y = THREE.MathUtils.lerp(b.head.rotation.y, 0.12, near);
          b.head.rotation.z = THREE.MathUtils.lerp(b.head.rotation.z, 0.1, near);
        }
        b.eyes.forEach(({ eye, happy }) => {
          happy.visible = near > 0.5;
          eye.visible = !happy.visible;
          eye.scale.y = lid;
        });
      });
    },
  };
}
