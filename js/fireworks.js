import * as THREE from 'three';

const PALETTES = [
  ['#ffd36b', '#ff7a2f'], ['#ff6f91', '#ffd0a8'], ['#7df0d2', '#2aa7c9'],
  ['#fff0c2', '#ffb02e'], ['#ff5a45', '#ffc56e'], ['#c9f26b', '#39c28e'],
];

const vertexShader = /* glsl */`
  attribute vec3 aDir;
  attribute float aSeed;
  attribute float aLag;
  uniform float uT, uScale, uGrav, uHold, uLife, uSize;
  varying float vA;
  varying float vSeed;
  void main() {
    float t = max(uT - aLag * 0.05, 0.0);
    float ease = 1.0 - exp(-3.4 * t);
    vec3 p = aDir * uScale * ease;
    float f = max(t - uHold, 0.0);
    p.y -= uGrav * f * f;
    p.x += sin(aSeed * 40.0 + t * 2.0) * 0.12 * f;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float fade = 1.0 - smoothstep(uLife * 0.5 + aSeed * uLife * 0.2, uLife * (0.75 + aSeed * 0.25), uT);
    float twinkle = 0.72 + 0.28 * sin(uT * (14.0 + aSeed * 18.0) + aSeed * 50.0);
    vA = fade * twinkle * (1.0 - aLag * 0.22) * smoothstep(0.0, 0.05, uT);
    vSeed = aSeed;
    gl_PointSize = uSize * (1.0 - aLag * 0.16) * (0.75 + aSeed * 0.5) / -mv.z;
  }
`;
const fragmentShader = /* glsl */`
  uniform vec3 uA, uB;
  uniform float uT;
  varying float vA;
  varying float vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(1.0, 0.0, d);
    vec3 c = mix(uA, uB, clamp(vSeed * 0.6 + uT * 0.35, 0.0, 1.0));
    c = mix(c, vec3(1.0), pow(core, 5.0) * 0.8);
    gl_FragColor = vec4(c, core * core * vA);
    #include <colorspace_fragment>
  }
`;

function makeMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uT: { value: 0 }, uScale: { value: 3 }, uGrav: { value: 0.5 }, uHold: { value: 0 },
      uLife: { value: 2.4 }, uSize: { value: 200 },
      uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() },
    },
  });
}

function makeGeometry(dirs, lags) {
  const n = dirs.length * lags;
  const dir = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  const lag = new Float32Array(n);
  let i = 0;
  for (const d of dirs) {
    const s = Math.random();
    for (let l = 0; l < lags; l++, i++) {
      dir.set(d, i * 3);
      seed[i] = s;
      lag[i] = l;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.setAttribute('aLag', new THREE.BufferAttribute(lag, 1));
  return g;
}

function sphereDirs(count, spread) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const m = 1 - Math.random() * spread;
    out.push([Math.cos(a) * r * m, y * m, Math.sin(a) * r * m]);
  }
  return out;
}

function heartDirs(count) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    return [x / 16, y / 16, 0];
  });
}

// Samples drawn text into points, normalised so the widest line is 2 units wide.
function textDirs(lines, count) {
  const c = document.createElement('canvas');
  c.width = 1300; c.height = 230 * lines.length + 30;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '230px "Rozha One", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((line, i) => g.fillText(line, 650, 140 + i * 230));
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const hits = [];
  let min = c.width, max = 0;
  for (let y = 0; y < c.height; y += 3) {
    for (let x = 0; x < c.width; x += 3) {
      if (data[(y * c.width + x) * 4 + 3] < 128) continue;
      hits.push([x, y]);
      min = Math.min(min, x); max = Math.max(max, x);
    }
  }
  const half = (max - min) / 2;
  const mid = (max + min) / 2;
  return Array.from({ length: Math.min(count, hits.length) }, (_, i) => {
    const [x, y] = hits[Math.floor((i / count) * hits.length)];
    return [(x - mid) / half, (c.height / 2 - y) / half, 0];
  });
}

export function createFireworks(scene, { small }) {
  const count = small ? 110 : 160;
  const geos = {
    peony: makeGeometry(sphereDirs(count, 0.25), 4),
    ring: makeGeometry(sphereDirs(count, 0), 4),
    heart: makeGeometry(heartDirs(120), 3),
  };
  const pool = Array.from({ length: 18 }, () => {
    const pts = new THREE.Points(geos.peony, makeMaterial());
    pts.visible = false;
    pts.frustumCulled = false;
    scene.add(pts);
    return { pts, live: false, delay: 0 };
  });
  const flash = { color: new THREE.Color(), power: 0 };

  function burst(pos, { kind = 'peony', scale = 3, facing = null, delay = 0, palette, hold = 0, life = 2.4, size = facing ? 0.62 : 0.34 } = {}) {
    const slot = pool.find((b) => !b.live);
    if (!slot) return null;
    const [a, b] = palette || PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const u = slot.pts.material.uniforms;
    slot.pts.geometry = geos[kind];
    slot.pts.position.copy(pos);
    if (facing) slot.pts.quaternion.copy(facing);
    else slot.pts.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    // Gravity runs in local space, so only camera-facing shapes keep their pose.
    if (!facing) slot.pts.rotation.set(0, Math.random() * 6, 0);
    u.uA.value.set(a); u.uB.value.set(b);
    u.uScale.value = scale; u.uHold.value = hold; u.uLife.value = life;
    u.uGrav.value = hold ? 0.35 : scale * 0.16;
    // Shapes that must be read keep their own colour instead of adding to the sunset behind them.
    slot.pts.material.blending = facing ? THREE.NormalBlending : THREE.AdditiveBlending;
    slot.pts.renderOrder = facing ? 3 : 1;
    u.uSize.value = size * api.pixelScale * Math.max(0.55, Math.min(1.1, scale / 4));
    u.uT.value = 0;
    slot.live = true;
    slot.delay = delay;
    return slot;
  }

  const api = {
    pixelScale: 800,
    flash,
    burst,
    prepareText(key, lines) { geos[key] = makeGeometry(textDirs(lines, small ? 1700 : 2400), 1); },
    clear() { for (const b of pool) { b.live = false; b.pts.visible = false; } },
    update(dt) {
      flash.power *= Math.exp(-3.2 * dt);
      for (const b of pool) {
        if (!b.live) continue;
        if (b.delay > 0) { b.delay -= dt; continue; }
        const u = b.pts.material.uniforms;
        if (u.uT.value === 0) { flash.color.copy(u.uA.value); flash.power = 1; }
        b.pts.visible = true;
        u.uT.value += dt;
        if (u.uT.value > u.uLife.value) { b.live = false; b.pts.visible = false; }
      }
    },
  };
  return api;
}
