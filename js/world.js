import * as THREE from 'three';
import {
  LANTERN_COLORS, canvasTexture, glow, makeChai, makeCharpai, makeDiya,
  makeLantern, makePlant, makeRangoli, makeTank, mesh,
} from './props.js';
import { makeCouple } from './buddies.js';
import { createFireworks } from './fireworks.js';
import { createSky, makeIsland } from './sky.js';

const LANTERN_SPOTS = [[-2.55, 2.75], [-1.45, 3.35], [0, 3.75], [1.45, 3.35], [2.55, 2.75]];
const LANTERN_Z = -0.6;
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
const damp = THREE.MathUtils.damp;

export function createWorld(canvas, { year, names, calm }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e79ab0', 30, 140);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

  // ---------- light ----------
  const hemi = new THREE.HemisphereLight('#d9c4ff', '#ff9e86', 1.55);
  const key = new THREE.DirectionalLight('#ffe0c4', 1.6);
  key.position.set(7, 12, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 32 });
  key.shadow.normalBias = 0.04;
  const rim = new THREE.DirectionalLight('#ffb35c', 1.8);
  rim.position.set(9, 5, -12);
  const warm = new THREE.PointLight('#ff9a45', 0, 14, 1.6);
  warm.position.set(0, 3, 0.6);
  const flashLight = new THREE.DirectionalLight('#ffffff', 0);
  flashLight.position.set(0, 9, -9);
  scene.add(hemi, key, rim, warm, flashLight);

  const sky = createSky(scene, { small });
  const o = new THREE.Object3D();
  const tint = new THREE.Color();
  // ---------- rooftop ----------
  const roof = new THREE.Group();
  scene.add(roof);
  const tiles = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#a5563a'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = (x + y) % 2 ? '#c4714c' : '#b9633f';
      g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
    }
  });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.repeat.set(6, 5);
  const wall = std('#e0a77a');
  const trim = std('#f7dcb2');
  const floor = mesh(new THREE.BoxGeometry(9.4, 0.3, 8), std('#ffffff', { map: tiles }), 0, -0.15, 0);
  roof.add(floor);
  roof.add(mesh(new THREE.BoxGeometry(9.7, 0.34, 8.3), trim, 0, -0.42, 0));
  roof.add(makeIsland());
  roof.add(mesh(new THREE.BoxGeometry(9.4, 0.72, 0.26), wall, 0, 0.36, -3.87));
  roof.add(mesh(new THREE.BoxGeometry(9.6, 0.13, 0.42), trim, 0, 0.78, -3.87));
  for (const s of [-1, 1]) {
    roof.add(mesh(new THREE.BoxGeometry(0.26, 0.72, 8), wall, s * 4.57, 0.36, 0));
    roof.add(mesh(new THREE.BoxGeometry(0.42, 0.13, 8.1), trim, s * 4.57, 0.78, 0));
  }

  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 1), std('#ffffff'), 132);
  for (let i = 0; i < flowers.count; i++) {
    const u = i / (flowers.count - 1);
    const swag = Math.abs(Math.sin(u * Math.PI * 6));
    o.position.set(-4.4 + u * 8.8, 0.74 - swag * 0.36, -3.66);
    o.rotation.set(i, i * 2, 0); o.scale.setScalar(1);
    o.updateMatrix();
    flowers.setMatrixAt(i, o.matrix);
    flowers.setColorAt(i, tint.set(i % 6 < 3 ? '#ff9a1f' : '#ffd23f'));
  }
  roof.add(flowers);

  const rangoli = makeRangoli(year);
  rangoli.position.z = 1.35;
  roof.add(rangoli);
  const diyas = Array.from({ length: 8 }, (_, i) => {
    const d = makeDiya();
    const a = (i / 8) * Math.PI * 2 + 0.4;
    d.group.position.set(Math.cos(a) * 1.8, 0, 1.35 + Math.sin(a) * 1.8);
    roof.add(d.group);
    return d;
  });

  const place = (obj, x, z, ry = 0, s = 1) => { obj.position.set(x, 0, z); obj.rotation.y = ry; obj.scale.setScalar(s); roof.add(obj); };
  place(makeTank(), -3.45, -2.5, 0, 0.92);
  place(makeCharpai(), 2.95, -1.6, -0.5);
  place(makeChai(), 2.75, 0.35);
  place(makePlant('#f0337a'), -3.75, 0.1, 0, 1.25);
  place(makePlant('#ff9a1f'), -3.6, 1.7, 1);
  place(makePlant('#ffd23f'), 3.85, 2.2, 2);
  place(makePlant('#f0337a'), 3.9, 1, 0.5, 1.15);

  const couple = makeCouple(names);
  place(couple.group, 0, -1.7, 0, 1.02);

  // ---------- strings of bulbs ----------
  const pole = std('#5b3425');
  const corners = [[-4.35, 3.7], [-4.35, -3.7], [4.35, -3.7], [4.35, 3.7]];
  for (const [x, z] of corners) roof.add(mesh(new THREE.CylinderGeometry(0.05, 0.065, 5.2, 10), pole, x, 2.6, z));
  const cordMat = new THREE.LineBasicMaterial({ color: '#2a1713' });
  const bulbs = [];
  const strand = (a, b, sag, n) => {
    const pts = Array.from({ length: 33 }, (_, i) => {
      const u = i / 32;
      return new THREE.Vector3().lerpVectors(a, b, u).setY(THREE.MathUtils.lerp(a.y, b.y, u) - Math.sin(u * Math.PI) * sag);
    });
    roof.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cordMat));
    const curve = new THREE.CatmullRomCurve3(pts);
    for (let i = 0; i < n; i++) bulbs.push(curve.getPoint((i + 0.5) / n));
    return curve;
  };
  const c = corners.map(([x, z]) => new THREE.Vector3(x, 5.1, z));
  strand(c[0], c[1], 0.6, 11); strand(c[1], c[2], 0.75, 15); strand(c[2], c[3], 0.6, 11);
  const beam = strand(new THREE.Vector3(-4.35, 5.1, LANTERN_Z), new THREE.Vector3(4.35, 5.1, LANTERN_Z), 0.6, 0);
  for (const x of [-4.35, 4.35]) roof.add(mesh(new THREE.CylinderGeometry(0.05, 0.065, 5.2, 10), pole, x, 2.6, LANTERN_Z));
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial(), bulbs.length);
  const bulbGlow = bulbs.map((p, i) => {
    o.position.copy(p).y -= 0.09;
    o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix();
    bulbMesh.setMatrixAt(i, o.matrix);
    bulbMesh.setColorAt(i, tint.set('#4a3a35'));
    const s = glow(i % 3 ? '#ffb24d' : '#ff7a5c', 0.62, 0);
    s.position.copy(o.position);
    roof.add(s);
    return s;
  });
  roof.add(bulbMesh);

  // ---------- lanterns ----------
  const lanterns = LANTERN_SPOTS.map(([x, y], i) => {
    const l = makeLantern(LANTERN_COLORS[i]);
    const home = new THREE.Vector3(x, y, LANTERN_Z);
    const top = beam.getPoint((x + 4.35) / 8.7);
    const cord = new THREE.Line(new THREE.BufferGeometry().setFromPoints([top, new THREE.Vector3(x, y + 0.44, LANTERN_Z)]), cordMat);
    l.group.position.copy(home);
    l.hit.userData.index = i;
    scene.add(l.group);
    roof.add(cord);
    return { ...l, home, cord, state: 'hanging', t: 0, heat: 0 };
  });

  const drifters = Array.from({ length: small ? 12 : 20 }, () => {
    const s = glow('#ffa040', 1, 0.8);
    s.position.set((Math.random() - 0.5) * 60, Math.random() * 24 + 4, -24 - Math.random() * 26);
    s.userData.v = 0.2 + Math.random() * 0.3;
    scene.add(s);
    return s;
  });

  const fireworks = createFireworks(scene, { small });

  // ---------- camera ----------
  const rig = { dist: 11, look: new THREE.Vector3(), yaw: 0, pitch: 0.06, wantYaw: 0, wantPitch: 0.06, wantDist: 11, wantLook: new THREE.Vector3(), base: null };
  let lit = 0;
  let isOpen = false;
  let focused = -1;
  let closeUp = false;
  const skyText = { slot: null, at: [0, 0, 30] };
  let night = 0;
  let wantNight = 0;
  let time = 0;
  let nextAmbient = 1.5;

  function frame() {
    const { dist, y } = rig.base;
    const wide = camera.aspect > 1;
    if (!isOpen) { rig.wantDist = dist + 9; rig.wantLook.set(0, y + 5, 0); return; }
    if (closeUp) { rig.wantDist = dist * 0.62; rig.wantLook.set(0, 2.3, -0.8); return; }
    if (focused < 0) { rig.wantDist = dist; rig.wantLook.set(0, y, 0); return; }
    const h = lanterns[focused].home;
    rig.wantDist = dist * 0.66;
    // Leaves room for the paper: beside the lantern on wide screens, below it on phones.
    rig.wantLook.set(h.x + (wide ? 1.7 : 0), h.y - (wide ? 0.2 : 1.1), 0);
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect > 1 ? 42 : 56;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    rig.base = { dist: Math.max(10.6, 3.35 / (tan * camera.aspect) + 0.6), y: camera.aspect > 1 ? 2.75 : 3.4 };
    camera.updateProjectionMatrix();
    sky.resize(camera.aspect, tan * camera.aspect * (rig.base.dist + 8));
    fireworks.pixelScale = (h * renderer.getPixelRatio()) / (2 * tan);
    frame();
  }
  resize();
  rig.dist = rig.wantDist;
  rig.look.copy(rig.wantLook);
  addEventListener('resize', resize);

  // Turns a screen position (-1..1) into a point in the sky, so bursts are always in view.
  const skyPoint = (nx, ny, depth) => {
    const dir = new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
    return dir.multiplyScalar(depth).add(camera.position);
  };
  const halfWidthAt = (depth) => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * depth;

  const ray = new THREE.Raycaster();
  const pick = (nx, ny) => {
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
    const hits = ray.intersectObjects(lanterns.filter((l) => l.state === 'hanging').map((l) => l.hit));
    return hits.length ? hits[0].object.userData.index : -1;
  };
  const pickCouple = (nx, ny) => {
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
    return ray.intersectObject(couple.hit).length > 0;
  };

  const bulbOn = [new THREE.Color('#ffd18a'), new THREE.Color('#ffa07a')];
  function update(dt) {
    time += dt;
    const sway = calm ? 0.25 : 1;
    if (isOpen) lit = Math.min(lit + dt * 0.5, 1);
    bulbGlow.forEach((s, i) => {
      const on = THREE.MathUtils.clamp(lit * 1.6 - (i / bulbGlow.length) * 0.6, 0, 1);
      s.material.opacity = on * (0.62 + 0.14 * Math.sin(time * 1.7 + i * 1.9) * sway);
      if (lit < 1 && on > 0) { bulbMesh.setColorAt(i, bulbOn[i % 3 ? 0 : 1]); bulbMesh.instanceColor.needsUpdate = true; }
    });

    let hanging = 0;
    lanterns.forEach((l, i) => {
      l.heat = damp(l.heat, focused === i ? 1 : 0, 5, dt);
      const beat = 0.5 + 0.5 * Math.sin(time * 2.1 + i * 1.3);
      l.halo.scale.setScalar(2.4 + beat * 0.35 * sway + l.heat * 1.1);
      l.halo.material.opacity = (0.25 + lit * 0.32) + l.heat * 0.2;
      if (l.state === 'hanging') {
        hanging++;
        l.group.rotation.z = Math.sin(time * 0.9 + i * 1.7) * 0.05 * sway;
        l.group.scale.setScalar(1 + l.heat * 0.12);
      } else if (l.state === 'flying') {
        l.t += dt;
        const p = l.group.position;
        p.y = l.home.y + 0.5 * l.t * l.t * Math.min(1, 0.5 + l.t * 0.1);
        p.z = l.home.z - 0.55 * l.t * l.t;
        p.x = l.home.x * (1 + l.t * 0.12) + Math.sin(l.t * 1.3 + i) * 0.3 * sway;
        l.group.rotation.y += dt * 0.5;
        if (l.t > 13) { l.state = 'gone'; l.group.visible = false; }
      }
    });
    warm.intensity = damp(warm.intensity, lit * (9 + hanging * 5), 3, dt);

    diyas.forEach((d, i) => {
      const f = 1 + Math.sin(time * 9 + i * 3) * 0.12 * sway;
      d.flame.scale.set(1, 2 * f, 1);
      d.halo.material.opacity = 0.5 * f;
    });
    couple.update(time, dt, sway);
    night = damp(night, wantNight, 1.1, dt);
    sky.update(time, dt, sway, night);
    hemi.intensity = 1.55 - night * 0.85;
    key.intensity = 1.6 - night * 0.9;
    rim.intensity = 1.8 * (1 - night);
    for (const s of drifters) {
      s.position.y += s.userData.v * dt * sway;
      if (s.position.y > 28) s.position.y = 3;
    }

    nextAmbient -= dt;
    if (isOpen && nextAmbient < 0) {
      nextAmbient = 2.6 + Math.random() * 2.5;
      fireworks.burst(skyPoint((Math.random() - 0.5) * 1.6, 0.25 + Math.random() * 0.4, 62), { scale: 4 + Math.random() * 2, life: 2 });
    }
    fireworks.update(dt);
    flashLight.color.copy(fireworks.flash.color);
    flashLight.intensity = fireworks.flash.power * (calm ? 0.5 : 1.6);

    const k = calm ? 9 : 2.6;
    rig.dist = damp(rig.dist, rig.wantDist, k, dt);
    rig.yaw = damp(rig.yaw, rig.wantYaw + Math.sin(time * 0.22) * 0.05 * (calm ? 0 : 1), 4, dt);
    rig.pitch = damp(rig.pitch, rig.wantPitch, 4, dt);
    for (const a of ['x', 'y', 'z']) rig.look[a] = damp(rig.look[a], rig.wantLook[a], k, dt);
    camera.position.set(
      rig.look.x + Math.sin(rig.yaw) * Math.cos(rig.pitch) * rig.dist,
      rig.look.y + Math.sin(rig.pitch) * rig.dist,
      rig.look.z + Math.cos(rig.yaw) * Math.cos(rig.pitch) * rig.dist,
    );
    camera.lookAt(rig.look);
    camera.updateMatrixWorld();
    // The love message stays put on screen while the camera moves in for the kiss.
    if (skyText.slot?.live) {
      skyText.slot.pts.position.copy(skyPoint(...skyText.at));
      skyText.slot.pts.quaternion.copy(camera.quaternion);
    }
    renderer.render(scene, camera);
  }

  return {
    update, pick, pickCouple, skyPoint, fireworks,
    open() { isOpen = true; couple.cheer(3); frame(); },
    nightfall() { wantNight = 0.85; },
    cheer: couple.cheer,
    kiss(seconds, zoom = false) { couple.kiss(seconds); closeUp = zoom; frame(); },
    pullBack() { closeUp = false; frame(); },
    focus(i) { focused = i; rig.wantYaw = 0; frame(); },
    release(i) { const l = lanterns[i]; l.state = 'flying'; l.t = 0; l.cord.visible = false; focused = -1; frame(); },
    reset() {
      lanterns.forEach((l) => { l.state = 'hanging'; l.group.visible = true; l.cord.visible = true; l.group.position.copy(l.home); l.group.rotation.set(0, 0, 0); });
      fireworks.clear();
      skyText.slot = null;
      wantNight = 0;
      closeUp = false;
      focused = -1; frame();
    },
    orbit(dx, dy) {
      rig.wantYaw = THREE.MathUtils.clamp(rig.wantYaw - dx * 0.004, -0.6, 0.6);
      rig.wantPitch = THREE.MathUtils.clamp(rig.wantPitch + dy * 0.003, 0, 0.42);
    },
    level() { rig.wantYaw = 0; rig.wantPitch = 0.06; },
    yearBurst(ny) {
      const depth = 30;
      const scale = Math.min(6.5, halfWidthAt(depth) * 0.86);
      fireworks.burst(skyPoint(0, ny, depth), { kind: 'year', scale, facing: camera.quaternion, hold: 3.6, life: 6.2, size: 0.42, palette: ['#fff0b0', '#ffd23f'] });
    },
    // Stays up long enough to read the letter beneath it.
    loveBurst(lines) {
      const depth = 30;
      const wide = camera.aspect > 1;
      const text = wide ? [lines.join(' ')] : lines;
      fireworks.prepareText('love', text);
      const scale = wide ? Math.min(9.5, halfWidthAt(depth) * 0.42) : Math.min(5.6, halfWidthAt(depth) * 0.74);
      skyText.at = [wide ? -0.24 : 0, wide ? 0.62 : 0.51, depth];
      skyText.slot = fireworks.burst(skyPoint(...skyText.at), { kind: 'love', scale, facing: camera.quaternion, hold: 99, life: 60, size: 0.34, palette: ['#ffe3ea', '#ff7fa0'] });
    },
    heartBurst(nx, ny, delay = 0) {
      const depth = 27;
      fireworks.burst(skyPoint(nx, ny, depth), { kind: 'heart', scale: Math.min(3, halfWidthAt(depth) * 0.5), facing: camera.quaternion, hold: 1.4, life: 3.4, delay, palette: ['#ff3d6e', '#ff1f4b'] });
    },
  };
}
