import * as THREE from 'three';
import { canvasTexture, glow, mesh } from './props.js';

const pickFrom = (list) => list[Math.floor(Math.random() * list.length)];

// Paints one fluffy cloud from many soft puffs, lit from the top right.
function cloudTexture() {
  return canvasTexture(512, 320, (g, w, h) => {
    const puffs = Array.from({ length: 58 }, () => {
      const u = 0.5 + (Math.random() + Math.random() - 1) * 0.36;
      const dome = Math.sin(Math.PI * Math.min(Math.max((u - 0.1) / 0.8, 0), 1)) ** 0.8;
      const lift = Math.random() ** 0.7 * dome;
      return { x: u * w, y: h * 0.8 - lift * h * 0.5, r: 24 + dome * 34 * (0.6 + Math.random() * 0.6), lift };
    }).sort((a, b) => a.y - b.y);
    const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getStyle();
    for (const p of puffs) {
      const lightness = Math.min(p.lift * 1.35, 1);
      const r = g.createRadialGradient(p.x + p.r * 0.32, p.y - p.r * 0.42, p.r * 0.05, p.x, p.y, p.r);
      const edge = mix('#b97cc0', '#f7a3b3', lightness);
      r.addColorStop(0, mix('#f3a2b4', '#fff0d2', lightness));
      r.addColorStop(0.42, mix('#d78fbd', '#ffc3ad', lightness));
      r.addColorStop(0.7, edge.replace('rgb(', 'rgba(').replace(')', ',.8)'));
      r.addColorStop(1, edge.replace('rgb(', 'rgba(').replace(')', ',0)'));
      g.fillStyle = r;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
    }
    const fade = g.createLinearGradient(0, h * 0.68, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  });
}

function makeBalloon() {
  const g = new THREE.Group();
  const stripes = canvasTexture(512, 64, (c) => {
    const colors = ['#138a80', '#fff0d2', '#ffab2e', '#fff0d2'];
    for (let i = 0; i < 16; i++) { c.fillStyle = colors[i % 4]; c.fillRect(i * 32, 0, 33, 64); }
    c.fillStyle = '#c8321f'; c.fillRect(0, 27, 512, 8);
  });
  const profile = [[0.02, 2.1], [0.8, 1.95], [1.5, 1.35], [1.72, 0.6], [1.5, -0.3], [0.9, -1.3], [0.5, -1.85]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(30), 40),
    new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.75, side: THREE.DoubleSide, emissive: '#ffb27a', emissiveIntensity: 0.12, fog: false }),
  ));
  const wicker = new THREE.MeshStandardMaterial({ color: '#a8642f', roughness: 1, fog: false });
  g.add(mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.6, 16), wicker, 0, -3.2, 0));
  g.add(mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 20).rotateX(Math.PI / 2), wicker, 0, -2.9, 0));
  const ropes = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ropes.push(new THREE.Vector3(Math.cos(a) * 0.5, -1.85, Math.sin(a) * 0.5), new THREE.Vector3(Math.cos(a) * 0.45, -2.9, Math.sin(a) * 0.45));
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ropes), new THREE.LineBasicMaterial({ color: '#5b3425' })));
  const flame = glow('#ffb04a', 1.6, 0.8);
  flame.position.y = -2.1;
  g.add(flame);
  return g;
}

export function makeIsland() {
  const geo = new THREE.CylinderGeometry(6.3, 0.7, 9, 18, 7).toNonIndexed();
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.y > 4.4) continue;
    // Noise depends only on position, so shared corners stay joined.
    const n = Math.sin(v.x * 2.1 + v.y * 1.3) * Math.cos(v.z * 1.9 - v.y * 0.9);
    const k = 1 + n * 0.17;
    pos.setXYZ(i, v.x * k, v.y + n * 0.45, v.z * k);
  }
  geo.computeVertexNormals();
  const rock = mesh(geo, new THREE.MeshStandardMaterial({ color: '#8f5a5c', roughness: 1, flatShading: true }), 0, -5.05, 0);
  rock.scale.z = 0.9;
  return rock;
}

export function createSky(scene, { small }) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0.4, 0.05, -1).normalize() },
      top: { value: new THREE.Color('#232a72') }, high: { value: new THREE.Color('#6b479f') },
      mid: { value: new THREE.Color('#e27aa8') }, low: { value: new THREE.Color('#ffb27d') },
      under: { value: new THREE.Color('#c27bb8') }, gold: { value: new THREE.Color('#ffdf8c') },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uNight; uniform vec3 uSun, top, high, mid, low, under, gold;
      void main(){ vec3 d = normalize(vP); float h = d.y;
        vec3 c = mix(under, low, smoothstep(-0.12, 0.02, h));
        c = mix(c, mid, smoothstep(0.03, 0.17, h));
        c = mix(c, high, smoothstep(0.13, 0.34, h));
        c = mix(c, top, smoothstep(0.3, 0.6, h));
        float s = max(dot(d, uSun), 0.0);
        c = mix(c, gold, pow(s, 45.0) * 0.7 * (1.0 - uNight) * (1.0 - smoothstep(0.1, 0.32, h)));
        c *= mix(vec3(1.0), vec3(0.2, 0.17, 0.42), uNight);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(dome);

  const points = [];
  for (let i = 0; i < 700; i++) {
    const v = new THREE.Vector3().randomDirection();
    v.y = 0.3 + Math.abs(v.y) * 0.7;
    v.normalize().multiplyScalar(260);
    points.push(v.x, v.y, v.z);
  }
  const stars = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)),
    new THREE.PointsMaterial({ color: '#fff3d8', size: small ? 3 : 2, sizeAttenuation: false, transparent: true, opacity: 0.6, fog: false }),
  );
  scene.add(stars);

  const sun = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false, toneMapped: false, transparent: true, depthWrite: false }));
  const sunGlow = glow('#ffb066', 46, 0.6);
  scene.add(sun, sunGlow);

  // ---------- clouds ----------
  const maps = Array.from({ length: 4 }, cloudTexture);
  const clouds = [];
  const addCloud = (x, y, z, size, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pickFrom(maps), transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity }));
    s.material.rotation = (Math.random() - 0.5) * 0.12;
    s.position.set(x, y, z);
    s.scale.set(size * (Math.random() < 0.5 ? -1 : 1), size * 0.62, 1);
    const base = new THREE.Color('#ffffff').lerp(new THREE.Color(pickFrom(['#ffe1c9', '#ffd3e4', '#e7cdff'])), 0.7);
    s.userData = { x, y, base, seed: Math.random() * 6, v: 0.1 + Math.random() * 0.25 };
    scene.add(s);
    clouds.push(s);
  };
  const count = small ? 58 : 96;
  for (let i = 0; i < count; i++) {
    const d = 10 + ((i + Math.random()) / count) ** 0.9 * 92;
    addCloud((Math.random() - 0.5) * (30 + d * 2.1), -9 + d * 0.105 + Math.random() * 2.4, -d, 12 + d * 0.17 + Math.random() * 7);
  }
  for (let i = 0; i < 7; i++) addCloud((Math.random() - 0.5) * 130, 26 + Math.random() * 22, -96, 22 + Math.random() * 16, 0.55);
  for (const [x, y, z, s] of [[-9, -4.6, 1, 10], [9.5, -4.8, 0.5, 11], [-4.6, -6.2, 4.6, 8], [4.4, -6.6, 5, 8.5], [0, -8.2, 5.4, 10]]) addCloud(x, y, z, s);

  const balloon = makeBalloon();
  scene.add(balloon);
  const balloonHome = new THREE.Vector3();
  let balloonAway = 0; // how far left it drifts at night, to clear the sky for the writing

  // ---------- confetti ----------
  const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.075), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), small ? 60 : 110);
  bits.frustumCulled = false;
  const flakes = Array.from({ length: bits.count }, (_, i) => {
    bits.setColorAt(i, new THREE.Color(pickFrom(['#ffd76a', '#ffc02e', '#ffe9a8', '#ff8fa6'])));
    return { x: (Math.random() - 0.5) * 18, y: Math.random() * 14 - 2, z: Math.random() * 10 - 7, s: Math.random() * 6, v: 0.35 + Math.random() * 0.45 };
  });
  scene.add(bits);
  const o = new THREE.Object3D();
  const shade = new THREE.Color();
  const nightTint = new THREE.Color('#5b4a94');

  return {
    resize(aspect, halfWidth) {
      const wide = aspect > 1;
      sun.position.set(wide ? 46 : 15, wide ? 9 : 11, -110);
      sunGlow.position.copy(sun.position);
      dome.material.uniforms.uSun.value.set(sun.position.x, sun.position.y - 3, sun.position.z - 12).normalize();
      // Kept inside the frame whatever the screen shape.
      balloonHome.set(-Math.min(9.5, halfWidth * 0.62), wide ? 6.2 : 9.4, -8);
      balloon.scale.setScalar(wide ? 1.05 : 0.85);
      balloonAway = halfWidth + balloonHome.x + 5;
    },
    update(time, dt, sway, night) {
      dome.material.uniforms.uNight.value = night;
      stars.material.opacity = 0.55 + night * 0.45;
      sun.material.opacity = Math.max(1 - night * 1.3, 0);
      sunGlow.material.opacity = 0.6 * (1 - night * 0.85);
      shade.set('#ffffff').lerp(nightTint, night);
      for (const c of clouds) {
        const u = c.userData;
        c.position.x = u.x + Math.sin(time * 0.05 * (0.5 + u.v) + u.seed) * 3.5 * sway;
        c.position.y = u.y + Math.sin(time * 0.3 + u.seed) * 0.12 * sway;
        c.material.color.copy(u.base).multiply(shade);
      }
      balloon.position.set(balloonHome.x - (night / 0.85) * balloonAway +Math.sin(time * 0.17) * 0.6 * sway, balloonHome.y + Math.sin(time * 0.45) * 0.35 * sway, balloonHome.z);
      balloon.rotation.set(0, time * 0.05 * sway, Math.sin(time * 0.35) * 0.03 * sway);
      flakes.forEach((f, i) => {
        f.y -= f.v * dt * sway;
        if (f.y < -3) f.y = 12;
        o.position.set(f.x + Math.sin(time * 0.7 + f.s) * 0.5, f.y, f.z);
        o.rotation.set(time * 1.6 * sway + f.s, time * 1.1 * sway + f.s * 2, f.s);
        o.updateMatrix();
        bits.setMatrixAt(i, o.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    },
  };
}
