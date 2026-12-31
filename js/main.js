import { CONTENT } from './content.js';
import { LANTERN_COLORS } from './props.js';
import { createMusic } from './music.js';
import { createWorld } from './world.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('scene');
const total = CONTENT.charges.length;
const released = new Set();
let stage = 'intro';
let current = -1;
let busy = false;

const setStage = (s) => { stage = s; document.body.dataset.stage = s; };

// ---------- words ----------
$('introStamp').textContent = CONTENT.intro.stamp;
$('introTitle').textContent = CONTENT.intro.title;
$('introBody').textContent = CONTENT.intro.body;
$('introNote').textContent = CONTENT.intro.note;
$('openBtn').textContent = CONTENT.intro.button;
$('openBtn').disabled = true; // enabled once the 3D scene is ready
$('hudText').textContent = CONTENT.hud.start;

const music = createMusic(CONTENT.music, $('music'));

// The painted rangoli and the year firework need the display font first.
await Promise.race([document.fonts.load('100px "Rozha One"', CONTENT.year), wait(2500)]).catch(() => {});
const world = createWorld(canvas, { year: CONTENT.year, names: CONTENT.names, calm });
world.fireworks.prepareText('year', [CONTENT.year]);

let last = performance.now();
(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;
  world.update(dt);
})(last);

// ---------- paper ----------
function button(label, onClick, quiet = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = quiet ? 'btn quiet' : 'btn';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function showPaper({ no, title, body, sign = '', stamp = '', actions }) {
  $('paperSign').textContent = sign;
  $('paperNo').textContent = no;
  $('paperTitle').textContent = title;
  $('paperBody').textContent = body;
  $('paperStamp').textContent = stamp;
  $('paperActions').replaceChildren(...actions);
  $('hud').hidden = true;
  $('paper').classList.remove('leaving');
  $('paper').hidden = false;
  $('paper').scrollTop = 0;
  $('paper').focus({ preventScroll: true });
}

async function hidePaper() {
  $('paper').classList.add('leaving');
  await wait(430);
  $('paper').hidden = true;
}

// ---------- lanterns ----------
const hudButtons = CONTENT.charges.map((charge, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', LANTERN_COLORS[i % LANTERN_COLORS.length]);
  b.setAttribute('aria-label', `Lantern ${i + 1}`);
  b.addEventListener('click', () => openLantern(i));
  return b;
});
$('hudRow').append(...hudButtons);

async function openLantern(i) {
  if (stage !== 'lanterns' || busy || current >= 0 || released.has(i)) return;
  current = i;
  world.level();
  world.focus(i);
  await wait(calm ? 100 : 450);
  showPaper({
    no: `Charge ${released.size + 1} of ${total}`,
    ...CONTENT.charges[i],
    stamp: CONTENT.stamp,
    actions: [button(CONTENT.release, releaseLantern)],
  });
}

async function releaseLantern() {
  if (busy || current < 0) return;
  busy = true;
  const i = current;
  released.add(i);
  hudButtons[i].disabled = true;
  await hidePaper();
  world.release(i);
  current = -1;
  $('hudText').textContent = CONTENT.hud.progress(released.size, total);
  $('hud').hidden = false;
  busy = false;
  if (released.size === total) {
    setStage('verdict');
    await wait(2600);
    showVerdict();
  } else {
    hudButtons.find((b) => !b.disabled).focus({ preventScroll: true, focusVisible: false });
  }
}

// ---------- finale ----------
function showVerdict() {
  const v = CONTENT.verdict;
  showPaper({ no: v.no, title: v.title, body: v.body, actions: [button(v.button, countdown)] });
}

async function countdown() {
  if (busy) return;
  busy = true;
  await hidePaper();
  setStage('finale');
  world.level();
  world.nightfall();
  const el = $('count');
  el.hidden = false;
  for (let n = 5; n > 0; n--) {
    el.textContent = n;
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
    await wait(1000);
  }
  el.hidden = true;
  const portrait = innerHeight > innerWidth;
  world.yearBurst(portrait ? 0.4 : 0.5);
  world.cheer(5);
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    world.fireworks.burst(
      world.skyPoint(side * (0.25 + Math.random() * 0.6), 0.1 + Math.random() * 0.75, 34 + Math.random() * 12),
      { scale: 2.6 + Math.random() * 2.2, delay: 0.7 + i * 0.5 },
    );
  }
  await wait(5800);
  world.loveBurst(CONTENT.skyLove);
  await wait(1100);
  world.kiss(5);
  await wait(5000);
  busy = false;
  showLetter();
}

function showLetter() {
  const l = CONTENT.letter;
  let tries = 0;
  const objection = button(l.object, () => {
    objection.textContent = l.overruled[Math.min(tries++, l.overruled.length - 1)];
    world.heartBurst((Math.random() - 0.5) * 0.7, 0.45);
  }, true);
  showPaper({ no: l.no, title: l.title, body: l.body, sign: l.sign, actions: [button(l.accept, accept), objection] });
}

async function accept() {
  if (busy) return;
  busy = true;
  await hidePaper();
  world.kiss(4.5, true);
  await wait(4600);
  world.pullBack();
  world.heartBurst(-0.5, 0.2);
  world.heartBurst(0.5, 0.2, 0.4);
  await wait(1800);
  busy = false;
  const c = CONTENT.closing;
  showPaper({ no: c.no, title: c.title, body: c.body, actions: [button(c.button, freePlay), button(c.replay, replay, true)] });
}

async function freePlay() {
  await hidePaper();
  setStage('free');
  $('hudText').textContent = CONTENT.hud.free;
  $('hudRow').hidden = true;
  $('hud').hidden = false;
}

async function replay() {
  await hidePaper();
  released.clear();
  hudButtons.forEach((b) => { b.disabled = false; });
  world.reset();
  $('hudText').textContent = CONTENT.hud.start;
  $('hudRow').hidden = false;
  $('hud').hidden = false;
  setStage('lanterns');
}

// ---------- input ----------
$('openBtn').addEventListener('click', async () => {
  if (stage !== 'intro') return;
  music.play();
  setStage('lanterns');
  $('intro').classList.add('leaving');
  world.open();
  await wait(700);
  $('intro').hidden = true;
  $('hud').hidden = false;
});

$('openBtn').disabled = false;

let drag = null;
const ndc = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: 0 };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) {
    canvas.classList.toggle('is-hot', stage === 'lanterns' && current < 0 && (world.pick(...ndc(e)) >= 0 || world.pickCouple(...ndc(e))));
    return;
  }
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (stage !== 'intro' && current < 0) world.orbit(dx, dy);
});
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointerup', (e) => {
  const tapped = drag && drag.moved < 10;
  drag = null;
  if (!tapped) return;
  const [x, y] = ndc(e);
  if (stage === 'lanterns') {
    const i = world.pick(x, y);
    if (i >= 0) openLantern(i);
    else if (current < 0 && world.pickCouple(x, y)) world.kiss(2.5);
  } else if (stage === 'free') {
    if (world.pickCouple(x, y)) world.kiss(3);
    else if (Math.random() < 0.3) world.heartBurst(x, y);
    else world.fireworks.burst(world.skyPoint(x, y, 30), { scale: 2.4 + Math.random() * 1.6 });
  }
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && current >= 0 && !$('paper').hidden) releaseLantern();
});
