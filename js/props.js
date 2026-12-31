import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const LANTERN_COLORS = ['#ff8a24', '#ff4f5e', '#ffc02e', '#2fbfa5', '#ff7448'];

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

export function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const glowMap = canvasTexture(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.42)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});

export function glow(color, size, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowMap, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  }));
  s.scale.setScalar(size);
  return s;
}

const paperMap = canvasTexture(128, 256, (g, w, h) => {
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, '#ffffff');
  v.addColorStop(0.5, '#fff3cf');
  v.addColorStop(1, '#c9a58c');
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(70,20,0,.35)';
  for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1.5, h);
});

export function makeLantern(color) {
  const group = new THREE.Group();
  const profile = [[0.2, 0.42], [0.3, 0.36], [0.4, 0.05], [0.42, -0.16], [0.34, -0.36], [0.22, -0.44]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const shell = new THREE.Mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(22), 28),
    new THREE.MeshBasicMaterial({ map: paperMap, color, side: THREE.DoubleSide, fog: false, toneMapped: false }),
  );
  const rim = std('#5b1c12');
  const top = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 20), rim, 0, 0.44, 0);
  const bottom = mesh(new THREE.CylinderGeometry(0.23, 0.2, 0.06, 20), rim, 0, -0.46, 0);
  const tassel = mesh(new THREE.ConeGeometry(0.06, 0.3, 10), std('#ffcf6b'), 0, -0.68, 0);
  const halo = glow(color, 2.5, 0.55);
  const core = glow('#ffe2a0', 1.15, 0.95);
  core.position.y = -0.1;
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.72, 8, 8), new THREE.MeshBasicMaterial());
  hit.visible = false;
  group.add(shell, top, bottom, tassel, halo, core, hit);
  return { group, halo, core, hit };
}

export function makeRangoli(year) {
  const map = canvasTexture(1024, 1024, (g, w) => {
    g.translate(w / 2, w / 2);
    const petals = (n, r, len, wid, fill) => {
      g.fillStyle = fill;
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * Math.PI * 2);
        g.beginPath();
        g.moveTo(0, -r);
        g.bezierCurveTo(wid, -r - len * 0.35, wid * 0.7, -r - len * 0.8, 0, -r - len);
        g.bezierCurveTo(-wid * 0.7, -r - len * 0.8, -wid, -r - len * 0.35, 0, -r);
        g.fill();
        g.restore();
      }
    };
    const disc = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
    petals(16, 320, 170, 74, '#f0476b');
    petals(16, 320, 125, 46, '#ffd35c');
    disc(345, '#fff3dc'); disc(330, '#138a80');
    petals(12, 205, 118, 50, '#ffb02e');
    disc(225, '#fff3dc'); disc(212, '#c8321f');
    g.fillStyle = '#fff3dc';
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      g.beginPath(); g.arc(Math.cos(a) * 505, Math.sin(a) * 505, 7, 0, 7); g.fill();
    }
    g.font = '150px "Rozha One", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(year, 0, 12);
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.55, 48), std('#ffffff', { map, transparent: true, roughness: 1 }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.012;
  disc.receiveShadow = true;
  return disc;
}

export function makeDiya() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.13, 0.07, 0.08, 14), std('#b5512c'), 0, 0.05, 0));
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffe7a3' }));
  flame.scale.y = 2;
  flame.position.y = 0.15;
  const halo = glow('#ff9a3c', 0.75, 0.6);
  halo.position.y = 0.16;
  g.add(flame, halo);
  return { group: g, flame, halo };
}

export function makeTank() {
  const g = new THREE.Group();
  const skin = std('#58b8a4');
  g.add(mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.5, 32), skin, 0, 1.55, 0));
  for (let i = 0; i < 4; i++) {
    const rib = mesh(new THREE.TorusGeometry(0.86, 0.045, 8, 32), skin, 0, 1 + i * 0.36, 0);
    rib.rotation.x = Math.PI / 2;
    g.add(rib);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.84, 0.3, 32), skin, 0, 2.45, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 20), std('#2d6f68'), 0, 2.64, 0));
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) g.add(mesh(new THREE.BoxGeometry(0.2, 0.8, 0.2), std('#c98a62'), x, 0.4, z));
  return g;
}

export function makeCharpai() {
  const g = new THREE.Group();
  const wood = std('#8a4b2a');
  const weave = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#f3dcae'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#d14f3a';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0) c.fillRect(x * 16, y * 16, 14, 14);
  });
  g.add(mesh(new RoundedBoxGeometry(2.3, 0.08, 1.15, 2, 0.03), std('#ffffff', { map: weave }), 0, 0.5, 0));
  for (const z of [-0.6, 0.6]) {
    const rail = mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.4, 10), wood, 0, 0.5, z);
    rail.rotation.z = Math.PI / 2;
    g.add(rail);
  }
  for (const x of [-1.18, 1.18]) for (const z of [-0.6, 0.6]) g.add(mesh(new THREE.CylinderGeometry(0.08, 0.055, 0.66, 10), wood, x, 0.33, z));
  const p1 = mesh(new RoundedBoxGeometry(0.62, 0.26, 0.62, 5, 0.12), std('#ff8fa6'), 0.72, 0.68, -0.18);
  p1.rotation.set(0.1, 0.25, 0.3);
  const p2 = mesh(new RoundedBoxGeometry(0.56, 0.24, 0.56, 5, 0.11), std('#ffc02e'), 0.42, 0.68, 0.2);
  p2.rotation.set(0.15, -0.3, 0.12);
  g.add(p1, p2);
  return g;
}

export function makeChai() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 28), std('#138a80'), 0, 0.5, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.5, 12), std('#0f655f'), 0, 0.25, 0));
  for (const [x, z] of [[-0.15, 0.06], [0.16, -0.04]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.2, 14), std('#c67a3d', { roughness: 0.25 }), x, 0.635, z));
    const steam = glow('#fff1d6', 0.42, 0.16);
    steam.position.set(x, 0.92, z);
    g.add(steam);
  }
  return g;
}

export function makePlant(petal, leaf = '#2f7a4d') {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.21, 0.42, 18), std('#c25f36'), 0, 0.21, 0));
  g.add(mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 20).rotateX(Math.PI / 2), std('#d8744a'), 0, 0.41, 0));
  const fill = (geo, color, n, r, y) => {
    const m = new THREE.InstancedMesh(geo, std(color, { side: THREE.DoubleSide }), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const h = Math.random();
      const rad = r * Math.sqrt(1 - (h * 2 - 1) ** 2 * 0.8) * (0.6 + Math.random() * 0.45);
      o.position.set(Math.cos(a) * rad, y + h * r * 1.7, Math.sin(a) * rad);
      o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      o.scale.setScalar(0.7 + Math.random() * 0.7);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = true;
    g.add(m);
  };
  fill(new THREE.IcosahedronGeometry(0.13, 0), leaf, 60, 0.42, 0.42);
  fill(new THREE.IcosahedronGeometry(0.085, 0), petal, 46, 0.5, 0.46);
  return g;
}
