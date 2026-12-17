import * as THREE from 'three';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js';

const $ = (s) => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const W = 4, D = 3, PITCH = 1.6, NF = 6, LIFT = 3.2;
const CX = W / 2, CZ = -D / 2;
const LINKEDIN = 'https://www.linkedin.com/in/ashishkkumar', PLAY = 'https://play.google.com/store/apps/details?id=com.flappybounce.game';
const LEVELS = [ // index = level (0 = street)
  { id: 'contact', k: 'The end · Thanks for playing', t: 'Have a chai with me.', p: 'Message me on LinkedIn and we can set up a 20-minute call.', b: 'Message me on LinkedIn', href: LINKEDIN, badge: 'Open to Projects' },
  { id: 'job', k: 'World 4 · The Day Job', t: 'Final level', p: 'And yes, I do this for money. By day I help companies work out where AI belongs, and whether they are ready for it.', b: 'Go down ▾', x: ['Play the readiness check', () => openQZ()] },
  { id: 'frames', k: 'World 3 · Frames', t: 'Photo mode', p: 'Every frame here was shot on a phone. A day in Mumbai, morning to night. Tap a frame to open it.', b: 'Go down ▾', x: ['Open the roll', () => openLB(0)] },
  { id: 'quests', k: 'World 2 · Side Quests', t: 'Cartridges', p: 'Things I build because I want them to exist. One is live, one is loading, and there is always a slot for the next idea.', b: 'Go down ▾' },
  { id: 'player', k: 'World 1 · Player One', t: 'Character', p: 'A hardcore generalist, always design-oriented. The bars show where my attention goes on each shift. They are not a ranking.', b: 'Go down ▾', x: ['Switch shift', () => toggleNight()] },
  { id: 'hero', k: 'Ashish Kumar · Mumbai', t: 'Solution sales architect by day. Vibe coder by night.', p: 'Tap things in the room, or head down the tower.', b: 'Go down ▾', badge: 'Open to Projects' }
];
const SLOTS = [5, 4, 3, 2, 1, 0]; // hotbar order, top to bottom
const NAMES = { 5: 'Hero', 4: 'Player One', 3: 'Side Quests', 2: 'Frames', 1: 'Day Job', 0: 'Contact' };

/* ---------- renderer ---------- */
const cv = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'low-power' }); }
catch (e) { window.__stage && __stage('renderer creation FAILED ' + e); if (!/[?&]diag/.test(location.search)) location.replace('classic.html'); throw e; }
window.__stage && __stage('renderer created');
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const NLP = { amb: -.2, sun: -.5, lamp: .5, ld: 5.5, pop: .7, psz: .7, bea: .8, bd: 6 };
const PPUS = [56, 44, 34], FIXQ = /[?&]q=fixed/.test(location.search), DEBUG = /[?&]debug/.test(location.search);
let PPU = (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600) ? 44 : 56;
const stageEl = $('#stage');
let VW = 8.53, VH = 4.8;
const WH = () => [Math.round(VW * PPU), Math.round(VH * PPU)];

const PAL = ['#12161a','#1d2227','#2c353d','#3f4a54','#55616c','#6f7d89','#8a98a4','#a5b2bc','#c3ccd3','#dde2e6','#f3f4f5','#ffffff',
 '#0b1118','#1b2733','#2a4054','#476781','#7e94a6','#7a2a0c','#c8420f','#ff7a3d','#ffb27d','#5a3d2b','#8a6243','#b8895e',
 '#2f5d3a','#5d9a5a','#c28b68','#e0b090','#2f8f9d','#e3b341','#ffd9a0','#3a1f14',
 '#8a4a3a','#a85a32','#6b7a4a','#d8c9a8','#3d6f5a','#b7502f','#9c8f7a','#4a6a8a'].map((h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); });

/* ---------- scene, camera, lights ---------- */
const scene = new THREE.Scene();
const AZ = Math.PI / 4, EL = 30 * Math.PI / 180, DIST = 30;
const camera = new THREE.OrthographicCamera(-4.27, 4.27, 2.4, -2.4, 1, 140);
const camDir = new THREE.Vector3(Math.cos(EL) * Math.sin(AZ), Math.sin(EL), Math.cos(EL) * Math.cos(AZ));
const tgt = new THREE.Vector3(CX, 0.7, CZ);

const gradData = new Uint8Array([60, 60, 60, 255, 130, 130, 130, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
const grad = new THREE.DataTexture(gradData, 4, 1, THREE.RGBAFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const mats = {};
function M(hex) { return mats[hex] || (mats[hex] = new THREE.MeshToonMaterial({ color: hex, gradientMap: grad })); }
function box(w, h, d, hex, x, y, z, parent, o) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(hex));
  m.position.set(x, y, z); m.castShadow = !(o && o.noCast); m.receiveShadow = true; (parent || scene).add(m); return m;
}
function basic(w, h, d, hex, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: hex })); m.position.set(x, y, z); (parent || scene).add(m); return m; }
function cvs(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(g, w, h); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
function plane(w, h, tex, x, y, z, ry, parent) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry || 0; (parent || scene).add(m); return m; }
const rng = ((s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(11);

const hemi = new THREE.HemisphereLight(0xdfe8ef, 0x6f7d89, 0.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0.95); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
{ const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 1; c.far = 60; sun.shadow.bias = -0.0008; }
scene.add(sun, sun.target);
const lampL = new THREE.PointLight(0xffb27d, 0, NLP.ld, 1.6); scene.add(lampL);
const beaconL = new THREE.PointLight(0xff7a3d, 0, NLP.bd, 1.5); scene.add(beaconL);

/* ---------- loading ---------- */
{ const w = console.warn; console.warn = (...a) => { if (String(a[0]).includes('KHR_texture_transform')) return; w.apply(console, a); }; }
const loader = new GLTFLoader();
const MODELS = {}, CLIPS = {};
const NEED = ['floorFull','wall','wallWindow','desk','chairDesk','computerScreen','computerKeyboard','computerMouse','laptop','bookcaseOpen','bookcaseClosed','books','lampRoundFloor','lampSquareTable','rugRectangle','rugRound','pottedPlant','plantSmall1','speaker','radio','sideTable','table','tableRound','chair','loungeSofa','cabinetTelevision','kitchenBar','kitchenCoffeeMachine','tableCoffee',
 'road-asphalt-straight','road-asphalt-pavement','detail-light-single','detail-awning-wide','tree-shrub','detail-bench','taxi','van','character-a','character-e'];
function conv(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const src = Array.isArray(o.material) ? o.material : [o.material];
    const out = src.map((m) => {
      const t = new THREE.MeshToonMaterial({ gradientMap: grad });
      t.color.copy(m.color);
      if (m.map) { t.map = m.map; m.map.encoding = THREE.LinearEncoding; m.map.magFilter = m.map.minFilter = THREE.NearestFilter; m.map.generateMipmaps = false; m.map.needsUpdate = true; }
      if (m.transparent || m.opacity < 1) { t.transparent = true; t.opacity = m.opacity; }
      t.alphaTest = m.alphaTest || 0; t.side = m.side;
      return t;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
    o.castShadow = true; o.receiveShadow = true;
  });
}
const bootP = (p, m) => { const b = $('#bar'); if (b) b.style.width = p + '%'; if (m && $('#bootmsg')) $('#bootmsg').textContent = m; };
bootP(8, 'Fetching models');
window.__stage && __stage('3D code started');
const PACK = await fetch('assets/models.json').then((r) => { window.__stage && __stage('models.json HTTP ' + r.status); return r.ok ? r.json() : null; }).catch((e) => { window.__stage && __stage('models.json FAILED ' + e); return null; });
window.__stage && __stage(PACK ? 'models.json parsed' : 'models.json missing, trying .glb files');
bootP(40, 'Unpacking models');
const b64 = (t) => { const bin = atob(t), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
const loadModel = (n) => (PACK && PACK[n] ? new Promise((res, rej) => loader.parse(b64(PACK[n]), 'assets/', res, rej)) : loader.loadAsync('assets/' + n + '.glb'));
await Promise.all(NEED.map((n) => loadModel(n).then((g) => { conv(g.scene); MODELS[n] = g.scene; CLIPS[n] = g.animations; })));
window.__stage && __stage('all 3D models loaded');

bootP(75, 'Building the tower');
const TILE = new Set(['floorFull','wall','wallWindow','road-asphalt-straight','road-asphalt-pavement','detail-light-single','detail-awning-wide','tree-shrub','detail-bench','taxi','van']);
function put(name, parent, x, z, o = {}) {
  const m = MODELS[name].clone(true);
  m.position.set(x, o.y === undefined ? 0.05 : o.y, z); m.rotation.y = o.ry || 0;
  const s = o.s || (TILE.has(name) ? 1 : 1.5); m.scale.set(s, s, s); parent.add(m); return m;
}
const mixers = [];
function person(name, parent, x, y, z, ry, clip, s = 0.3) {
  const m = MODELS[name].clone(true); m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(s, s, s); parent.add(m);
  const mx = new THREE.AnimationMixer(m); const c = CLIPS[name].find((a) => a.name === clip); if (c) mx.clipAction(c).play(); mixers.push(mx); return m;
}

/* ---------- tower ---------- */
const tower = new THREE.Group(); scene.add(tower);
const FL = [];
const HOT = {};
const POOLS = [];
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); [[15, .22], [11, .34], [7, .5], [3.5, .8]].forEach(([r, a]) => { x.fillStyle = 'rgba(255,255,255,' + a + ')'; x.beginPath(); x.arc(16, 16, r, 0, 7); x.fill(); }); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; return t; })();
function pool(g, x, z, size, color, key, base) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size * NLP.psz, size * NLP.psz), new THREE.MeshBasicMaterial({ map: poolTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.085, z); m.renderOrder = 2; g.add(m); POOLS.push({ m, k: key, base }); return m; }
function hot(key, level, objs, label, say) { HOT[key] = { level, objs, label, say }; objs.forEach((o) => o.traverse((m) => { if (m.isMesh) m.userData.hot = key; })); }
const WALLC = '#8a98a4';

function floor(k, windows = []) {
  const g = new THREE.Group(); g.position.y = k * PITCH; FL[k] = g; tower.add(g);
  box(W + 0.12, 0.3, D + 0.12, '#55616c', W / 2, -0.15, -D / 2, g);
  for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const t = put('floorFull', g, i, -j, { y: 0 }); t.traverse((m) => { if (m.isMesh) m.material = M((i + j) % 2 ? '#7e8c98' : '#6f7d89'); }); }
  g.userData.wins = []; for (let i = 0; i < W; i++) { const w = put(windows.includes(i) ? 'wallWindow' : 'wall', g, i, -D, { y: 0 }); if (windows.includes(i)) g.userData.wins.push(w); }
  for (let j = 0; j < D; j++) put('wall', g, 0, -j, { y: 0, ry: Math.PI / 2 });
  box(0.07, 1.29, 0.07, '#a5b2bc', -0.03, 0.645, -D - 0.03, g);
  return g;
}

/* ----- L5 hero ----- */
{
  const g = floor(5, [2, 3]);
  const desk = put('desk', g, 0.5, -D + 0.57);
  const scr = put('computerScreen', g, 0.85, -D + 0.38, { y: 0.62 }); put('computerKeyboard', g, 0.85, -D + 0.8, { y: 0.62 }); put('computerMouse', g, 1.42, -D + 0.8, { y: 0.62 });
  put('chairDesk', g, 1.14, -1.95, { ry: Math.PI / 2 });
  const hero = person('character-a', g, 1.05, 0.05, -2.04, Math.PI, 'sit');
  put('bookcaseOpen', g, 0.02, -1.0, { ry: Math.PI / 2 });
  put('lampRoundFloor', g, 3.5, -D + 0.3); put('rugRectangle', g, 0.9, -0.5, { y: 0.06 }); put('pottedPlant', g, 0.5, -0.35); put('sideTable', g, 2.9, -0.6); put('radio', g, 3.1, -0.6, { y: 0.62 });
  const posterT = cvs(18, 26, (c) => { c.fillStyle = '#2c353d'; c.fillRect(0, 0, 18, 26); c.fillStyle = '#f3f4f5'; c.fillRect(1, 1, 16, 24); c.fillStyle = '#1d2227'; c.fillRect(2, 2, 14, 15); c.fillStyle = '#ff7a3d'; c.fillRect(7, 5, 4, 9); c.fillRect(6, 13, 6, 2); c.fillStyle = '#8a98a4'; for (let i = 0; i < 4; i++) c.fillRect(3, 19 + i * 2, 12, 1); });
  const poster = plane(0.5, 0.72, posterT, 0.03, 0.78, -2.0, Math.PI / 2, g);
  const clockG = new THREE.Group(); clockG.position.set(1.0, 1.0, -D + 0.04); g.add(clockG);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 10), M('#f3f4f5')); face.rotation.x = Math.PI / 2; clockG.add(face);
  const hm = new THREE.Group(), hh = new THREE.Group(); clockG.add(hm, hh);
  const a = basic(0.02, 0.12, 0.01, '#12161a', 0, 0.06, 0.03, hm), b = basic(0.025, 0.08, 0.01, '#c8420f', 0, 0.04, 0.035, hh);
  scene.userData.clock = [hm, hh];
  const shelf = new THREE.Group(); g.add(shelf);
  box(0.6, 0.04, 0.16, '#8a6243', 1.62, 0.85, -D + 0.1, shelf);
  [['#ff7a3d', 1.42], ['#2f8f9d', 1.6], ['#e3b341', 1.78]].forEach((c) => { box(0.12, 0.2, 0.06, c[0], c[1], 0.97, -D + 0.1, shelf); box(0.08, 0.05, 0.062, '#12161a', c[1], 1.03, -D + 0.1, shelf); });
  const mastG = new THREE.Group(); g.add(mastG);
  box(0.08, 1.9, 0.08, '#3f4a54', W + 0.15, 0.95, -D + 0.1, mastG);
  const beaconM = basic(0.22, 0.22, 0.22, '#ff7a3d', W + 0.15, 1.95, -D + 0.1, mastG);
  scene.userData.beacon = beaconM;
  scene.userData.beaconPos = new THREE.Vector3(W + 0.15, 5 * PITCH + 1.95, -D + 0.1);
  pool(g, 3.3, -D + 0.9, 2.0, 0xff9a52, 'lamp', 0.24); pool(g, 0.95, -D + 1.0, 1.7, 0x4fc3d9, 'mon', 0.2); pool(g, 3.0, -0.6, 1.2, 0xff9a52, 'lamp', 0.14);
  scene.userData.heroLamp = new THREE.Vector3(3.5, 5 * PITCH + 0.95, -D + 0.5);
  hot('monitor', 5, [scr], 'Monitor', '<b>Monitor</b>This is where the résumé terminal opens: cat experience.txt.');
  hot('poster', 5, [poster], 'Poster', '<b>Poster</b>Degrees and certifications hang here as achievements.');
  hot('clock', 5, [clockG], 'Clock · Mumbai time', '<b>Clock</b>It shows the real time. Day shift or night shift?');
  hot('shelf', 5, [shelf], 'Cartridges', '<b>Cartridges</b>Flappy Bounce, DocBrAIn, and one empty slot.');
  hot('beacon', 5, [mastG], 'Beacon · day and night', '<b>Beacon</b>Click to flip the whole world between day and night.');
  hot('sea', 5, g.userData.wins, 'Window · the Sea Link', '');
  hot('hero', 5, [hero], 'That’s me', '<b>Hi, I’m Ashish</b>Solution architect by day, vibe coder by night.');
}

/* ----- L4 player one ----- */
{
  const g = floor(4, [3]);
  put('bookcaseOpen', g, 0.02, -0.8, { ry: Math.PI / 2 }); put('bookcaseClosed', g, 0.02, -1.5, { ry: Math.PI / 2 });
  put('rugRound', g, 1.8, -1.6, { y: 0.06 }); put('sideTable', g, 2.9, -0.6); put('lampSquareTable', g, 3.1, -0.6, { y: 0.62 }); put('pottedPlant', g, 0.5, -0.35);
  pool(g, 3.0, -0.8, 2.0, 0xff9a52, 'lamp', 0.24);
  const sheetT = cvs(40, 26, () => {});
  const STATS = [['SOLUTION DESIGN', 9, 4], ['CLIENT TALK', 9, 2], ['VIBE CODING', 3, 9], ['DESIGN EYE', 6, 8], ['PHOTOGRAPHY', 2, 7], ['GAMING', 1, 6]];
  scene.userData.stats = STATS;
  scene.userData.drawSheet = (nightMode) => {
    const c = sheetT.image.getContext('2d'); c.fillStyle = '#1d2227'; c.fillRect(0, 0, 40, 26); c.fillStyle = nightMode ? '#2f8f9d' : '#ff7a3d'; c.fillRect(2, 2, 14, 2); c.fillRect(30, 3, 7, 7);
    STATS.forEach((r, i) => { const v = nightMode ? r[2] : r[1]; for (let k = 0; k < 10; k++) { c.fillStyle = k < v ? (nightMode ? '#2f8f9d' : '#ff7a3d') : '#3f4a54'; c.fillRect(3 + k * 2, 7 + i * 3, 1, 2); } });
    c.fillStyle = '#8a98a4'; c.fillRect(30, 14, 7, 1); c.fillRect(30, 17, 5, 1); c.fillRect(30, 20, 6, 1); sheetT.needsUpdate = true;
  };
  scene.userData.drawSheet(false);
  const sheet = plane(1.5, 0.98, sheetT, 2.0, 0.78, -D + 0.04, 0, g);
  box(1.56, 1.04, 0.03, '#12161a', 2.0, 0.78, -D + 0.02, g, { noCast: true });
  const p = person('character-e', g, 1.0, 0.05, -1.3, Math.PI * 0.75, 'idle');
  hot('sheet', 4, [sheet], 'Character sheet', '<b>Character sheet</b>Presales, AI, building and design: stats earned, not claimed.');
  hot('p1', 4, [p], 'Player One', '<b>Player One</b>Ready to equip the loadout.');
}

/* ----- L3 side quests ----- */
{
  const g = floor(3, [3]);
  function cab(x, label, hue, draw) {
    const t = cvs(16, 16, draw); const grp = new THREE.Group(); g.add(grp);
    box(0.52, 0.8, 0.4, hue, x, 0.45, -D + 0.3, grp); box(0.52, 0.14, 0.46, '#12161a', x, 0.9, -D + 0.3, grp); box(0.5, 0.08, 0.2, '#2c353d', x, 0.62, -D + 0.55, grp, { noCast: true });
    plane(0.38, 0.38, t, x, 0.65, -D + 0.505, 0, grp); return grp;
  }
  const c1 = cab(0.6, 'Flappy', '#2f8f9d', (c) => { c.fillStyle = '#7e94a6'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#5d9a5a'; c.fillRect(10, 0, 3, 6); c.fillRect(10, 11, 3, 5); c.fillStyle = '#e3b341'; c.fillRect(3, 7, 3, 3); });
  const c2 = cab(1.4, 'DocBrAIn', '#c8420f', (c) => { c.fillStyle = '#1d2227'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#f3f4f5'; c.fillRect(3, 2, 10, 12); c.fillStyle = '#8a98a4'; for (let i = 0; i < 4; i++) c.fillRect(4, 4 + i * 2, 8, 1); c.fillStyle = '#ff7a3d'; c.fillRect(10, 11, 3, 3); });
  const c3 = cab(2.2, 'Slot', '#3f4a54', (c) => { c.fillStyle = '#0b1118'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#ff7a3d'; c.fillRect(7, 4, 2, 8); c.fillRect(4, 7, 8, 2); });
  put('speaker', g, 3.2, -D + 0.3); put('rugRectangle', g, 1.0, -1.4, { y: 0.06 }); put('loungeSofa', g, 2.0, -0.5, { ry: Math.PI }); put('pottedPlant', g, 3.5, -0.4);
  hot('c1', 3, [c1], 'Flappy Bounce', '<b>Flappy Bounce</b>My first game, built with an AI pair-coder. Insert coin.');
  hot('c2', 3, [c2], 'DocBrAIn', '<b>DocBrAIn</b>A private assistant for my own documents.');
  hot('c3', 3, [c3], 'Next quest · insert idea', '<b>Empty slot</b>The next idea goes here.');
}

/* ----- L2 frames ----- */
{
  const g = floor(2, [2]);
  const tl = new THREE.TextureLoader(), frames = [];
  const SPOT = [[0.5, -D + 0.03, 0, 0.9], [1.3, -D + 0.03, 0, 0.9], [3.5, -D + 0.03, 0, 0.9], [0.03, -0.75, Math.PI / 2, 0.9], [0.03, -1.5, Math.PI / 2, 0.9], [0.03, -2.25, Math.PI / 2, 0.9]];
  SPOT.forEach((sp, i) => {
    const land = i === 4, w = land ? 0.5 : 0.36, h = land ? 0.375 : 0.48;
    const t = tl.load('assets/photos/p' + (i + 1) + '.jpg'); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    const grp = new THREE.Group(); grp.position.set(sp[0], sp[3], sp[1]); grp.rotation.y = sp[2]; g.add(grp);
    box(w + 0.07, h + 0.07, 0.04, '#f3f4f5', 0, 0, 0, grp, { noCast: true }); plane(w, h, t, 0, 0, 0.025, 0, grp); frames.push(grp);
    hot('f' + i, 2, [grp], 'Frame 0' + (i + 1), '');
  });
  put('table', g, 1.3, -1.9, { s: 1.8 }); put('pottedPlant', g, 3.4, -0.4); put('bookcaseOpen', g, 3.55, -2.2, { ry: -Math.PI / 2 });
  const p = person('character-a', g, 2.4, 0.05, -1.5, -Math.PI * 0.6, 'idle');
}

/* ----- L1 day job ----- */
{
  const g = floor(1, [2]);
  const wbT = cvs(40, 22, (c) => { c.fillStyle = '#f3f4f5'; c.fillRect(0, 0, 40, 22); c.fillStyle = '#c8420f'; c.fillRect(2, 2, 22, 2); c.fillStyle = '#55616c'; c.fillRect(2, 6, 14, 1); for (let i = 0; i < 5; i++) { c.fillStyle = i === 4 ? '#c8420f' : '#2f8f9d'; c.fillRect(3 + i * 7, 10, 6, 7); c.fillStyle = '#12161a'; c.fillRect(4 + i * 7, 12, 4, 1); c.fillRect(4 + i * 7, 14, 3, 1); } });
  const wb = plane(1.5, 0.82, wbT, 1.0, 0.85, -D + 0.04, 0, g); box(1.56, 0.88, 0.03, '#a5b2bc', 1.0, 0.85, -D + 0.02, g, { noCast: true });
  const tb = put('table', g, 1.1, -2.2, { s: 2.1 }); put('chair', g, 1.5, -1.0); put('chair', g, 2.4, -1.0); put('chair', g, 2.0, -2.9, { ry: Math.PI }); put('laptop', g, 1.6, -2.1, { y: 0.74 });
  put('pottedPlant', g, 3.5, -0.4); put('rugRectangle', g, 0.4, -0.9, { y: 0.06 });
  const p = person('character-e', g, 0.9, 0.05, -2.6, 0, 'interact-right');
  hot('wb', 1, [wb], 'AI Readiness Sprint', '<b>AI Readiness Sprint</b>Discovery, scoping and a plan you can act on. Take the 10-question check.');
  hot('tbl', 1, [tb], 'Readiness check · bonus round', '<b>Meeting table</b>Where discovery calls turn into scoped work.');
}

/* ----- L0 contact (street) ----- */
{
  const g = floor(0, []);
  put('kitchenBar', g, 0.5, -1.2, { s: 2, ry: Math.PI / 2 }); put('kitchenBar', g, 0.5, -2.0, { s: 2, ry: Math.PI / 2 }); put('kitchenCoffeeMachine', g, 0.5, -1.6, { y: 0.9 });
  const signT = cvs(24, 8, (c) => { c.fillStyle = '#c8420f'; c.fillRect(0, 0, 24, 8); c.fillStyle = '#f3f4f5'; c.font = 'bold 8px monospace'; c.textBaseline = 'top'; c.fillText('CHAI', 3, 0); });
  const sign = plane(0.9, 0.3, signT, 0.04, 1.15, -1.6, Math.PI / 2, g);
  const tab = put('tableRound', g, 2.0, -1.2); put('chair', g, 1.6, -1.2, { ry: Math.PI / 2 }); put('chair', g, 2.4, -1.2, { ry: -Math.PI / 2 });
  put('detail-awning-wide', g, 0.3, -1.6, { y: 1.0, s: 1.4, ry: Math.PI / 2 }); put('detail-bench', g, 3.2, -0.5);
  const p = person('character-e', g, 1.0, 0.05, -1.7, Math.PI / 2, 'idle');
  hot('stall', 0, [sign, p], 'Chai stall · say hello', '<b>Chai stall</b>Say hello, or book a call. Email or LinkedIn also work.');
}

/* ---------- real content (from the 2D site) ---------- */
const isNight = () => nightT > 0.5;
const istTime = () => { try { return new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
let panelState = null, prevFocus = null;
function openPanel(o) {
  panelState = o; const el = $('#say');
  el.innerHTML = '<button class="x" aria-label="Close details">×</button><span class="k">' + o.k + '</span><b>' + o.t + '</b>' + (o.badge ? '<span class="bd">' + o.badge + '</span>' : '') + '<p>' + (o.p || '') + '</p>' + (o.html || '') + '<div class="acts"></div>';
  const acts = el.querySelector('.acts');
  (o.links || []).forEach((l) => { const a = document.createElement(l.href ? 'a' : 'button'); a.className = 'btn'; if (l.href) { a.href = l.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; } else { a.type = 'button'; a.addEventListener('click', () => l.fn(a)); } a.innerHTML = l.t + (l.href ? ' <span aria-hidden="true">▶</span>' : ''); acts.appendChild(a); });
  el.querySelector('.x').addEventListener('click', () => closePanel(true)); if (el.hidden) prevFocus = document.activeElement; el.hidden = false; stageEl.classList.add('pn'); el.querySelector('.x').focus({ preventScroll: true }); sfx('tick');
}
function closePanel(restore) { stageEl.classList.remove('pn'); $('#say').hidden = true; panelState = null; if (restore === true && prevFocus && document.contains(prevFocus) && prevFocus.focus) prevFocus.focus({ preventScroll: true }); prevFocus = null; }
const ACT = (key, fn) => { HOT[key].act = () => { const o = fn(); o.refresh = fn; openPanel(o); }; };
const copyLink = (btn) => { const done = () => { btn.textContent = 'COPIED!'; setTimeout(() => { btn.textContent = 'COPY LINK'; }, 1600); }; try { navigator.clipboard.writeText(LINKEDIN).then(done, done); } catch (e) { done(); } };

ACT('monitor', () => isNight()
  ? { k: 'INSPECT · MONITOR', t: 'Building DocBrAIn', p: 'My local AI tool. Your personal AI who knows your files better. It is still loading.', links: [{ t: 'SEE THE CARTRIDGES', fn: () => go(3) }] }
  : { k: 'INSPECT · MONITOR', t: 'Decks and designs', p: 'The day shift screen: slides and solution designs, working out where AI belongs in a business.', links: [{ t: 'THE AI READINESS SPRINT', fn: () => go(1) }] });
ACT('poster', () => isNight()
  ? { k: 'INSPECT · POSTER', t: 'The light-bearer', p: 'From Flappy Bounce: fly across dimensions to the singularity. It is live on Google Play.', links: [{ t: 'SEE THE CARTRIDGES', fn: () => go(3) }] }
  : { k: 'INSPECT · POSTER', t: 'Where does AI fit?', p: 'And is the business ready for it? That question turns into the AI Readiness Sprint.', links: [{ t: 'OPEN THE FINAL LEVEL', fn: () => go(1) }] });
ACT('clock', () => ({ k: 'INSPECT · CLOCK', t: 'Mumbai time', p: 'The room follows Mumbai time. Day shift runs 07:00 to 18:00 IST and night shift the rest. It is ' + istTime() + ' IST now.' }));
ACT('sea', () => ({ k: 'INSPECT · WINDOW', t: 'The Sea Link', p: 'Home base is Mumbai. That is the Bandra-Worli Sea Link in the window, in the monsoon.' }));
ACT('shelf', () => ({ k: 'INSPECT · SHELF', t: 'Cartridges', p: 'Flappy Bounce, DocBrAIn, and one empty slot waiting for the next idea.', links: [{ t: 'SEE SIDE QUESTIONS'.replace('QUESTIONS', 'QUESTS'), fn: () => go(3) }] }));
ACT('hero', () => ({ k: 'ASHISH KUMAR · MUMBAI', t: 'Hi, I’m Ashish', badge: 'Open to Projects', p: 'Solution sales architect by day, vibe coder by night. A hardcore generalist, always design-oriented.', links: [{ t: 'MESSAGE ME ON LINKEDIN', href: LINKEDIN }] }));
HOT.beacon.act = () => { closePanel(); toggleNight(); };

ACT('sheet', () => {
  const n = isNight(), ST = scene.userData.stats;
  const bars = ST.map((r) => { const v = n ? r[2] : r[1]; let b = ''; for (let k = 0; k < 10; k++) b += '<u' + (k < v ? ' class="on"' : '') + '></u>'; return '<li><span>' + r[0] + '</span><i>' + b + '</i><em>' + v + '/10</em></li>'; }).join('');
  return { k: 'WORLD 1 · PLAYER ONE', t: 'Character', p: 'A hardcore generalist, always design-oriented.',
    html: '<dl class="kv"><div><dt>Name</dt><dd>Ashish Kumar</dd></div><div><dt>Class</dt><dd>Hardcore generalist</dd></div><div><dt>Day job</dt><dd>Solution sales architect</dd></div><div><dt>Night job</dt><dd>Vibe coder</dd></div><div><dt>Home base</dt><dd>Mumbai</dd></div></dl><div class="sh">FOCUS BY SHIFT · ' + (n ? 'NIGHT' : 'DAY') + ' SHIFT</div><ul class="bars">' + bars + '</ul><div class="sh">LOADOUT</div><div class="chips"><span>Canon mirrorless</span><span>Phone camera</span><span>Android Studio + Gemini</span><span>Counter-Strike 2</span></div>',
    links: [{ t: 'SWITCH SHIFT ▶', fn: () => toggleNight() }] };
});
ACT('p1', () => ({ k: 'PLAYER ONE', t: 'Hardcore generalist', p: 'Solution architect by day. Vibe coder by night. Always design-oriented.' }));

ACT('c1', () => ({ k: 'ANDROID GAME', t: 'Flappy Bounce', badge: 'Live', p: 'Be the light-bearer, flying across dimensions to the singularity. An Android game I built with Gemini inside Android Studio. It is live on Google Play.', links: [{ t: 'PRESS START', href: PLAY }] }));
ACT('c2', () => ({ k: 'LOCAL AI TOOL', t: 'DocBrAIn', badge: 'In progress', p: 'Your personal AI who knows your files better. A local AI tool I am building that runs on my own machine and answers from my own documents. Still loading.' }));
ACT('c3', () => ({ k: 'EMPTY SLOT', t: 'Next quest', p: 'Insert idea.' }));

const PH = [
  { t: 'Zooming in', tag: 'Window seat', alt: 'A black and white aerial view from a plane window of a river winding through hills, with the words ZOOMING IN set in thin type.' },
  { t: 'Delivery, golden hour', tag: 'Golden hour', alt: 'A delivery rider on a motorcycle in a panning shot at golden hour, orange light on the road and trees streaked behind.' },
  { t: 'Gotham', tag: 'Monsoon', alt: 'A view through a car windscreen in monsoon traffic, a wiper across the glass, glass towers under heavy grey cloud, with the word GOTHAM set in thin type.' },
  { t: 'The Taj, from the water', tag: 'Harbour', alt: 'The Taj Mahal Palace hotel across the harbour with three tugboats in front and two children’s heads in the foreground.' },
  { t: 'Dusk, palms', tag: 'Dusk', alt: 'Silhouetted palm trees against a pink and violet dusk sky.' },
  { t: 'Rush hour, after dark', tag: 'Night', alt: 'Evening traffic packed along a lit city road, red tail lights streaming toward glowing billboards under a black sky.' }
];
let lbI = -1;
function openLB(i) {
  closePanel(); lbI = (i + PH.length) % PH.length; const L = $('#lb'), p = PH[lbI], im = L.querySelector('img');
  im.src = 'assets/photos/p' + (lbI + 1) + '.jpg'; im.alt = p.alt; L.querySelector('.cap').innerHTML = '<b>0' + (lbI + 1) + ' / 0' + PH.length + '</b> ' + p.t + ' · ' + p.tag.toUpperCase(); L.hidden = false; L.querySelector('.cl').focus({ preventScroll: true }); sfx('tick');
}
function closeLB() { $('#lb').hidden = true; lbI = -1; }
PH.forEach((_, i) => { HOT['f' + i].act = () => openLB(i); HOT['f' + i].label = 'Frame 0' + (i + 1) + ' · ' + PH[i].t; });

const SPRINT = ['INTAKE', 'FIRST PASS', 'CHALLENGE', 'BUSINESS CASE', 'READOUT'];
ACT('wb', () => ({ k: 'FIXED SCOPE · 5 DAYS', t: 'AI Readiness Sprint', badge: 'Open for booking', p: 'If you are not sure where AI fits in your business, or whether you are ready for it, this takes five days and has a fixed scope. The price is quoted after a 20-minute call.',
  html: '<ol class="days">' + SPRINT.map((d, i) => '<li><b>D' + (i + 1) + '</b>' + d + '</li>').join('') + '</ol><p class="sm">AI drafts most of the first pass. I decide what matters, and I review everything before it reaches you.</p>',
  links: [{ t: 'MESSAGE ME ON LINKEDIN', href: LINKEDIN }, { t: 'PLAY THE READINESS CHECK', fn: () => openQZ() }] }));
ACT('tbl', () => ({ k: 'BONUS ROUND', t: 'The 10-question AI readiness check', p: 'Ten questions across data, process, people, governance and technology. You get scores, a band and the one gap I would close first.', links: [{ t: 'PLAY', fn: () => openQZ() }] }));

ACT('stall', () => ({ k: 'THE END · THANKS FOR PLAYING', t: 'Have a chai with me', badge: 'Open to Projects', p: 'Message me on LinkedIn and we can set up a 20-minute call.', links: [{ t: 'MESSAGE ME ON LINKEDIN', href: LINKEDIN }, { t: 'COPY LINK', fn: copyLink }] }));

/* readiness check */
const rdDims = ['Data', 'Process', 'People', 'Governance', 'Technology'];
const rdQ = [
  { d: 0, q: 'Where does the data behind your most important process live?', o: ['Personal spreadsheets and inboxes', 'Shared drives, no clear owner', 'A few governed systems, with manual exports', 'Governed and queryable, with named owners'] },
  { d: 0, q: 'How would you describe the quality of that data?', o: ['No idea', 'Known problems, no fix', 'Monitored, fixed when it breaks', 'Measured, with an owner and targets'] },
  { d: 1, q: 'How well is the process you would automate written down?', o: ['It lives in someone’s head', 'Rough notes only', 'Documented, but followed unevenly', 'Documented, measured and followed'] },
  { d: 1, q: 'Do you have a high-volume workflow with clear rules?', o: ['No', 'Maybe, I would have to look', 'Yes, but we have not measured it', 'Yes, with baseline time and cost'] },
  { d: 2, q: 'How do your people use AI tools today?', o: ['They do not', 'Individually and unofficially', 'Approved tools, little training', 'Trained, with shared playbooks'] },
  { d: 2, q: 'Who owns AI outcomes in your business?', o: ['Nobody', 'IT, by default', 'A sponsor with no budget', 'A named owner with budget and KPIs'] },
  { d: 3, q: 'What rules exist for what can be sent to an AI tool?', o: ['None', 'Verbal guidance', 'A written policy', 'A policy with monitoring and review'] },
  { d: 3, q: 'How are AI outputs checked before they reach a customer?', o: ['They are not checked', 'Ad hoc checks', 'A review step for some uses', 'A defined review step, with logging'] },
  { d: 4, q: 'How easily can your core systems connect through APIs?', o: ['Mostly closed or legacy', 'Some systems have APIs', 'Most systems have APIs', 'API-first, with an integration platform'] },
  { d: 4, q: 'Where could a pilot run safely today?', o: ['Nowhere', 'Personal accounts only', 'A sandbox exists', 'A secure sandbox with access controls'] }
];
const rdRec = [
  'Start with one governed data source. Name an owner, fix the five worst quality issues, then pilot on that.',
  'Document one high-volume workflow with a baseline time and cost. Without a before, you cannot prove AI helped.',
  'Name an AI owner with a budget and run one small training round. Tools without habits stall.',
  'Write a one-page AI use policy and a review step for customer-facing output before any pilot.',
  'Stand up a secure sandbox and list which systems expose APIs. Pilots die waiting for access.'
];
let rd = null;
const rdScores = (a) => rdDims.map((_, i) => Math.round(((a[i * 2] || 0) + (a[i * 2 + 1] || 0)) / 6 * 100));
const rdBand = (n) => (n < 30 ? ['Foundations', 'Fix the basics before you buy anything.'] : n < 55 ? ['Pilot candidate', 'Ready for one tightly scoped pilot, with gaps to close first.'] : n < 80 ? ['Scale candidate', 'Ready to run several use cases in parallel.'] : ['Optimising', 'Ready to scale. The work now is measurement and cost.']);
function rdRadar(sc) {
  const cx = 230, cy = 176, R = 98, pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]; };
  let o = ''; [0.25, 0.5, 0.75, 1].forEach((k) => { o += '<polygon class="rr" points="' + rdDims.map((_, i) => pt(i, R * k).join(',')).join(' ') + '"/>'; });
  rdDims.forEach((_, i) => { const p = pt(i, R); o += '<line class="ra" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'; });
  o += '<polygon class="rf" points="' + sc.map((v, i) => pt(i, R * v / 100).join(',')).join(' ') + '"/>';
  rdDims.forEach((n, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5, c = Math.cos(a), sn = Math.sin(a), p = pt(i, R + 16); o += '<text class="rl" x="' + p[0] + '" y="' + (p[1] + (sn < -0.3 ? -4 : sn > 0.3 ? 14 : 4)) + '" text-anchor="' + (c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle') + '">' + n.toUpperCase() + ' ' + sc[i] + '</text>'; });
  return '<svg viewBox="0 0 460 350" shape-rendering="crispEdges" role="img" aria-label="Readiness scores out of 100: ' + rdDims.map((n, i) => n + ' ' + sc[i]).join(', ') + '">' + o + '</svg>';
}
function rdRender() {
  const body = $('#qz-body'), step = $('#qz-step'), r = $('#qz-r'), done = rd.mode === 'done', sc = rdScores(rd.ans);
  $('#qz-prog').innerHTML = rdQ.map((_, i) => '<i' + (i < (done ? 10 : rd.step) ? ' class="on"' : '') + '></i>').join('');
  if (!done) {
    const q = rdQ[rd.step]; step.textContent = 'Q ' + (rd.step + 1) + ' / ' + rdQ.length + ' · ' + rdDims[q.d].toUpperCase();
    body.innerHTML = '<div class="qt" id="rd-q">' + q.q + '</div><div role="group" aria-labelledby="rd-q">' + q.o.map((t, i) => '<button type="button" class="opt" data-i="' + i + '" aria-pressed="' + (rd.ans[rd.step] === i) + '"><kbd>[' + (i + 1) + ']</kbd> ' + t + '</button>').join('') + '</div>' + (rd.step > 0 ? '<button type="button" class="btn" data-back="1">BACK</button>' : '');
    r.innerHTML = '';
  } else {
    const overall = Math.round(sc.reduce((a, b) => a + b, 0) / 5), weak = sc.indexOf(Math.min.apply(null, sc)), b = rdBand(overall); step.textContent = 'COMPLETE';
    body.innerHTML = '<div class="score"><span class="big">' + overall + '</span><div><div class="band">' + b[0] + '</div><p>Overall ' + overall + ' out of 100. ' + b[1] + ' Weakest: ' + rdDims[weak].toLowerCase() + ' (' + sc[weak] + '). ' + rdRec[weak] + '</p></div></div><div class="acts"><button type="button" class="btn" data-again="1">RUN AGAIN</button><a class="btn" href="' + LINKEDIN + '" target="_blank" rel="noopener noreferrer">TALK IT THROUGH ▶</a></div>';
    r.innerHTML = rdRadar(sc); sfx('clunk');
  }
  const f = body.querySelector('.opt, [data-again]'); if (f) f.focus({ preventScroll: true });
}
function rdPick(n) { rd.ans[rd.step] = n; if (rd.step < rdQ.length - 1) rd.step++; else rd.mode = 'done'; sfx('tick'); rdRender(); }
function openQZ() { closePanel(); rd = { mode: 'quiz', step: 0, ans: new Array(rdQ.length).fill(null) }; $('#qz').hidden = false; rdRender(); }
function closeQZ() { $('#qz').hidden = true; rd = null; }
$('#qz-body').addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t || !rd) return; if (t.dataset.again) { rd = { mode: 'quiz', step: 0, ans: new Array(rdQ.length).fill(null) }; rdRender(); } else if (t.dataset.back) { rd.step = Math.max(0, rd.step - 1); rdRender(); } else if (t.classList.contains('opt')) rdPick(+t.dataset.i); });
$('#qz .cl').addEventListener('click', closeQZ); $('#lb .cl').addEventListener('click', closeLB); $('#lb .pv').addEventListener('click', () => openLB(lbI - 1)); $('#lb .nx').addEventListener('click', () => openLB(lbI + 1));
function onMode() { scene.userData.drawSheet(isNight()); if (panelState && panelState.refresh) { const o = panelState.refresh(); o.refresh = panelState.refresh; openPanel(o); } }

/* ---------- outside world ---------- */
const out = new THREE.Group(); scene.add(out);
const far = new THREE.Scene(); // backdrop pass: sea, skyline, stars, far bridge. Same iso angle, its own slow camera (see frame())
const farHemi = new THREE.HemisphereLight(0xdfe8ef, 0x6f7d89, 0.5), farSun = new THREE.DirectionalLight(0xffffff, 0.95); farSun.position.set(9, 15, 8); far.add(farHemi, farSun, farSun.target);
const farCam = camera.clone(), farTgt = new THREE.Vector3(), KP = 0.12;
function fitCamera() {
  const a = Math.max(0.3, (stageEl.clientWidth || innerWidth) / (stageEl.clientHeight || innerHeight));
  if (a >= 16 / 9) { VH = 4.8; VW = 4.8 * a; } else { VW = Math.min(8.53, Math.max(6.2, 4.8 * a)); VH = VW / a; }
  const sh = a < 1 ? 0.14 : a < 1.4 ? 0.06 : 0;
  [camera, farCam].forEach((c) => { c.left = -VW / 2; c.right = VW / 2; c.top = VH * (0.5 - sh); c.bottom = -VH * (0.5 + sh); c.updateProjectionMatrix(); });
}
fitCamera();
const B = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2), LAT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
const toW = (lat, dep, y) => new THREE.Vector3(CX + B.x * dep + LAT.x * lat, y, CZ + B.z * dep + LAT.z * lat);
const SEA = -0.6;
const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M('#2a4054')); sea.rotation.x = -Math.PI / 2; sea.position.set(CX, SEA, CZ); sea.receiveShadow = true; far.add(sea);
box(W + 5.5, 0.6, D + 5.5, '#55616c', CX + 1.2, -0.31, CZ + 1.2, out);
for (let i = -1; i < 9; i += 2) { const r = put('road-asphalt-straight', out, i + 0.5, CZ + D / 2 + 2.6, { y: 0.0, ry: Math.PI / 2 }); }
for (let i = -1; i < 8; i++) put('road-asphalt-pavement', out, i + 0.5, CZ + D / 2 + 1.2, { y: 0.0 });
put('detail-light-single', out, 5.0, 0.9, { y: 0, s: 1.6, ry: Math.PI }); put('detail-light-single', out, -0.8, 0.9, { y: 0, s: 1.6, ry: Math.PI });
const taxi = put('taxi', out, 3.0, CZ + D / 2 + 2.6, { y: 0.35, ry: Math.PI / 2, s: 0.9 }); put('van', out, -0.2, CZ + D / 2 + 2.6, { y: 0.35, ry: -Math.PI / 2, s: 0.9 });
put('tree-shrub', out, 5.2, -0.2, { y: 0, s: 1.4 });
const skyG = new THREE.Group(); far.add(skyG);
const winMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), winG = new THREE.Group(); skyG.add(winG);
const bcols = ['#8a98a4', '#7e94a6', '#6f7d89', '#9aa8b4'];
for (let i = 0; i < 40; i++) {
  const w = 1.6 + rng() * 2.8, h = 7 + rng() * (i % 3 === 0 ? 24 : 12), lat = -36 + i * 1.8 + rng(), dep = 11 + rng() * 14, p = toW(lat, dep, SEA + h / 2);
  box(w, h + 14, w, bcols[i % 4], p.x, p.y - 7, p.z, skyG, { noCast: true });
  for (let k = 0; k < Math.floor(h / 0.9); k++) if (rng() < 0.45) { const wm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.06), winMat); wm.position.set(p.x + (rng() - 0.5) * (w - 0.6), SEA + 0.7 + k * 0.85, p.z + w / 2 + 0.04); winG.add(wm); }
}
/* ---------- Bandra-Worli Sea Link: built on the tower's own iso axes ---------- */
scene.userData.cables = new THREE.Object3D(); scene.add(scene.userData.cables);
// s runs along the deck, t across it. axis x: world = (s, line+t). axis z: world = (line+t, -s)
const LINKS = {
  A: { name: 'Diagonal, upper-left', where: 'far', axis: 'x', line: -7.5, lo: -52, hi: 52, deckY: 2.0, pylons: [-8.7, -2.7], H: 2.4, N: 7, gap: 0.5, cars: 16, boats: 3 },
  B: { name: 'Diagonal, upper-right', where: 'far', axis: 'z', line: -6.6, lo: -40, hi: 52, deckY: 2.0, pylons: [13.0, 7.0], H: 2.4, N: 7, gap: 0.5, cars: 16, boats: 3 },
  C: { name: 'Silhouette', where: 'far', axis: 'x', line: -7.5, lo: -52, hi: 52, deckY: 2.0, pylons: [-8.7, -2.7], H: 2.4, N: 7, gap: 0.5, cars: 0, boats: 0, flat: true }
};
const link = { g: null, v: 'A', cars: [], boats: [], pyMat: null, cabMat: null, lamps: null, cab: null };
const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe0a8 }), hlMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), tlMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f }), warnMat = new THREE.MeshBasicMaterial({ color: 0xff7a3d });
const _up = new THREE.Vector3(0, 1, 0);
function bar(a, b, t, mat, parent) {
  const d = b.clone().sub(a), len = d.length(), m = new THREE.Mesh(new THREE.BoxGeometry(t, len, t), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_up, d.normalize()); parent.add(m); return m;
}
function buildLink(key) {
  const P = LINKS[key]; link.v = key;
  if (link.g) { link.g.parent.remove(link.g); link.cab.parent.remove(link.cab); }
  link.cars = []; link.boats = [];
  const root = P.where === 'far' ? far : scene;
  const sl = new THREE.Group(); link.g = sl; root.add(sl);
  if (P.axis === 'x') sl.position.set(0, 0, P.line); else { sl.position.set(P.line, 0, 0); sl.rotation.y = Math.PI / 2; }
  const cabG = new THREE.Object3D(); link.cab = cabG; (P.where === 'far' ? far : scene.userData.cables).add(cabG);
  const pyMat = new THREE.MeshToonMaterial({ color: P.flat ? '#9aa8b4' : '#aab6c1', gradientMap: grad, emissive: 0x000000 }); link.pyMat = pyMat;
  const deckMat = M(P.flat ? '#9aa8b4' : '#7d8a96'), pierMat = M(P.flat ? '#8493a0' : '#8d9aa5'), DY = P.deckY; skyG.visible = !P.flat;
  for (let s = P.lo; s < P.hi; s += 2) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.2, 1.7), deckMat); m.position.set(s + 1, DY, 0); sl.add(m); }
  for (let s = P.lo; s <= P.hi; s += 5) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 16, 0.5), pierMat); m.position.set(s, DY - 8.1, 0); sl.add(m); }
  const lamps = new THREE.Group(); link.lamps = lamps; sl.add(lamps);
  for (let s = P.lo; s <= P.hi; s += 3) { if (P.flat) break; const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), lampMat); l.position.set(s, DY + 0.78, 0.86); lamps.add(l); const pole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), pierMat); pole.position.set(s, DY + 0.4, 0.86); sl.add(pole); }
  const pts = [];
  P.pylons.forEach((px) => {
    const H = P.H, y0 = DY, yK = y0 + H * 0.36;
    bar(new THREE.Vector3(px, y0 - 0.3, -2.1), new THREE.Vector3(px, yK, 0), 0.34, pyMat, sl);
    bar(new THREE.Vector3(px, y0 - 0.3, 2.1), new THREE.Vector3(px, yK, 0), 0.34, pyMat, sl);
    bar(new THREE.Vector3(px, yK - 0.05, 0), new THREE.Vector3(px, y0 + H, 0), 0.3, pyMat, sl);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 4.4), pyMat); beam.position.set(px, y0 + 0.4, 0); sl.add(beam);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), warnMat); tip.position.set(px, y0 + H + 0.2, 0); sl.add(tip);
    [-1, 1].forEach((sd) => { for (let i = 0; i < P.N; i++) {
      const ty = y0 + H * (0.55 + 0.44 * (i / (P.N - 1))), ax = px + sd * (1.6 + i * P.gap);
      [-0.55, 0.55].forEach((zz) => pts.push(px, ty, zz * 0.3, ax, y0 + 0.12, zz));
    } });
  });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const cabMat = new THREE.LineBasicMaterial({ color: P.flat ? 0xaab6c0 : 0x8a98a4 }); link.cabMat = cabMat;
  const ls = new THREE.LineSegments(lg, cabMat); ls.frustumCulled = false; sl.updateMatrix(); const hold = new THREE.Group(); hold.matrixAutoUpdate = false; hold.matrix.copy(sl.matrix); hold.add(ls); cabG.add(hold);
  const cc = ['#e9b43a', '#1d2329', '#c0392b', '#e8eaec', '#3b6ea8', '#e9b43a'];
  for (let i = 0; i < P.cars; i++) {
    const car = new THREE.Group(), col = cc[i % cc.length], dir = i % 2 ? 1 : -1; car.scale.setScalar(1.45);
    const bd = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.34), M(col)); bd.position.y = 0.11; car.add(bd);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.3), M('#2a333b')); cab.position.set(-0.03, 0.29, 0); car.add(cab);
    [-0.12, 0.12].forEach((zz) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.07), hlMat); h.position.set(0.32, 0.13, zz); car.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.07), tlMat); t.position.set(-0.32, 0.13, zz); car.add(t); });
    sl.add(car); link.cars.push({ car, dir, s: P.lo + ((i + 0.5) / P.cars) * (P.hi - P.lo), v: 1.5 + (i % 4) * 0.4, t: dir * 0.5, lo: P.lo, hi: P.hi, y: DY + 0.2 });
  }
  for (let i = 0; i < P.boats; i++) {
    const b = new THREE.Group(), hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.36), M(i % 2 ? '#b5532b' : '#2f6f86')); b.add(hull);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.3), M('#e8eaec')); cab.position.set(-0.2, 0.2, 0); b.add(cab);
    b.position.copy(toW((i - 1) * 3.6 - 1.0, 6.2 + i * 1.2, SEA + 0.1)); b.rotation.y = Math.PI / 4 + (i - 1) * 0.15; far.add(b); link.boats.push({ b, y: SEA + 0.1, ph: i * 2 });
  }
}
function linkTick(t, dt) {
  if (!link.g) return;
  for (const c of link.cars) { c.s += c.dir * c.v * dt; if (c.s > c.hi) c.s = c.lo; if (c.s < c.lo) c.s = c.hi; c.car.position.set(c.s, c.y, c.t); c.car.rotation.y = c.dir < 0 ? Math.PI : 0; }
  for (const b of link.boats) b.b.position.y = b.y + Math.sin(t / 700 + b.ph) * 0.04;
  const n = NC.lnk, col = new THREE.Color().setHSL((t / 9000) % 1, 0.85, 0.55);
  link.pyMat.emissive.setRGB(0, 0, 0).lerp(col, n * 0.6);
  link.cabMat.color.set(LINKS[link.v].flat ? 0xaab6c0 : 0x8a98a4).lerp(col, n * 0.85);
}
const starP = []; for (let s = 0; s < 150; s++) { const a = rng() * Math.PI * 2; starP.push(CX + Math.cos(a) * 60, 22 + rng() * 26, CZ + Math.sin(a) * 60); }
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(starP, 3));
const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xf3f4f5, size: 1, sizeAttenuation: false })); far.add(stars);

/* rain: falls around the tower, never through it */
const RN = 380, rp = new Float32Array(RN * 6), rv = [];
const inFoot = (x, z) => x > -0.2 && x < W + 0.3 && z > -D - 0.3 && z < 0.3;
function seed(d, yc) { do { d.x = CX - 14 + rng() * 28; d.z = CZ - 14 + rng() * 26; } while (inFoot(d.x, d.z)); d.y = yc - 6 + rng() * 12; }
for (let i = 0; i < RN; i++) { const d = { s: 7 + rng() * 5 }; seed(d, 4); rv.push(d); }
const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc3d2de })); rain.frustumCulled = false; scene.add(rain);
function stepRain(dt, yc) { for (let i = 0; i < RN; i++) { const d = rv[i]; d.y -= d.s * dt; d.x -= d.s * dt * 0.15; if (d.y < yc - 6 || inFoot(d.x, d.z)) seed(d, yc + 6); const L = 0.22 + d.s * 0.015, j = i * 6; rp[j] = d.x; rp[j + 1] = d.y; rp[j + 2] = d.z; rp[j + 3] = d.x + L * 0.15; rp[j + 4] = d.y + L; rp[j + 5] = d.z; } rg.attributes.position.needsUpdate = true; }

/* ---------- day / night ---------- */
let night = 0, nightT = 0;
const C = (h) => new THREE.Color(h);
const DAY = { bg: C('#c3ccd3'), hs: C('#dfe8ef'), hg: C('#6f7d89'), sun: C('#ffffff') }, NGT = { bg: C('#0b1118'), hs: C('#476781'), hg: C('#12161a'), sun: C('#7e94a6') };
far.background = new THREE.Color(); far.fog = new THREE.Fog(0, 40, 110); scene.fog = new THREE.Fog(0, 26, 72);
const TR = 'stagger';
const NC = { lnk: 0, lampsOn: 0 };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DUSK = C('#c9855f');
let lastWin = -1, lastLamp = -1;
const FLASH = { v: 0, t0: -1, next: 0 }, FLASHC = C('#cfe0f2');
const istHour = () => (+new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false })) % 24;
const istNight = () => { const h = istHour(); return h >= 18 || h < 7; };
function applyDN() {
  const p = night, S = TR === 'stagger';
  const ch = S ? { sky: sm(0, .5, p), room: sm(.2, .65, p), lamp: sm(.5, .6, p), mon: sm(.6, .72, p), bea: sm(.8, .92, p), win: sm(.55, 1, p), lnk: sm(.7, 1, p), lampsOn: sm(.7, 1, p), star: sm(.45, .8, p) }
    : { sky: p, room: p, lamp: p, mon: p, bea: p, win: p > 0.5 ? 1 : 0, lnk: p, lampsOn: p > 0.4 ? 1 : 0, star: p > 0.6 ? 1 : 0 };
  Object.assign(NC, ch);
  const fl = FLASH.v;
  const flick = S && ch.lamp > 0.02 && ch.lamp < 0.98 ? 0.55 + 0.45 * Math.abs(Math.sin(performance.now() * 0.045)) * (Math.random() > 0.3 ? 1 : 0.4) : 1;
  far.background.copy(DAY.bg).lerp(NGT.bg, ch.sky);
  if (S) far.background.lerp(DUSK, Math.sin(Math.PI * ch.sky) * 0.5);
  if (fl > 0) far.background.lerp(FLASHC, fl * 0.55);
  scene.fog.color.copy(far.background); far.fog.color.copy(far.background);
  hemi.color.copy(DAY.hs).lerp(NGT.hs, ch.room); hemi.groundColor.copy(DAY.hg).lerp(NGT.hg, ch.room); hemi.intensity = 0.42 + NLP.amb * ch.room + fl * 1.1;
  sun.color.copy(DAY.sun).lerp(NGT.sun, ch.room); sun.intensity = 0.7 + NLP.sun * ch.room + fl * 0.6;
  if (S) sun.color.lerp(DUSK, Math.sin(Math.PI * ch.sky) * 0.45);
  farHemi.color.copy(hemi.color); farHemi.groundColor.copy(hemi.groundColor); farHemi.intensity = hemi.intensity; farSun.color.copy(sun.color); farSun.intensity = sun.intensity;
  mats['#2a4054'].color.copy(C('#476781')).lerp(C('#12202c'), ch.sky);
  rain.material.color.copy(C('#7e94a6')).lerp(C('#c3d2de'), ch.room);
  lampL.intensity = NLP.lamp * ch.lamp * flick; beaconL.intensity = NLP.bea * ch.bea;
  POOLS.forEach((q) => { q.m.material.opacity = q.base * NLP.pop * ch[q.k] * (q.k === 'lamp' ? flick : 1); });
  winG.visible = ch.win > 0;
  if (ch.win !== lastWin) { lastWin = ch.win; winG.children.forEach((m) => { if (m.userData.r === undefined) m.userData.r = Math.random(); m.visible = m.userData.r < ch.win; }); }
  stars.material.transparent = true; stars.material.opacity = ch.star; stars.visible = ch.star > 0.02;
  if (ch.lampsOn !== lastLamp && link.lamps) { lastLamp = ch.lampsOn; const L = link.lamps.children, n = L.length; L.forEach((m, i) => { m.visible = i / n < ch.lampsOn; }); }
  document.documentElement.dataset.mode = p > 0.5 ? 'night' : 'day';
  $('#bNight').textContent = nightT > 0.5 ? '☀ Day' : '☾ Night';
}
function trSfx() {
  if (TR === 'stagger') { [[0, 'clunk'], [1150, 'tick'], [1500, 'tick'], [2000, 'up']].forEach(([d, k]) => setTimeout(() => sfx(k), d)); }
}
let manual = false;
function toggleNight() {
  manual = true; nightT = nightT ? 0 : 1; sfx('tick');
  if (RM) { night = nightT; applyDN(); }
  else trSfx();
  onMode();
}
lastLamp = -1; applyDN();
buildLink('B'); lastLamp = -1; applyDN();
if (istNight()) { nightT = night = 1; applyDN(); } scene.userData.drawSheet(nightT > 0.5);
setInterval(() => { if (manual || document.hidden) return; const w = istNight() ? 1 : 0; if (w !== nightT) { nightT = w; trSfx(); onMode(); } }, 30000);

/* ---------- post-processing ---------- */
let tc, tn;
const post = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tC: { value: null }, tN: { value: null }, tD: { value: null }, res: { value: new THREE.Vector2(480, 270) }, pal: { value: PAL }, uPal: { value: 1 }, uOut: { value: 1 }, uDit: { value: 1 }, near: { value: camera.near }, far: { value: camera.far } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: [
    'precision highp float;varying vec2 vUv;uniform sampler2D tC,tN,tD;uniform vec2 res;uniform vec3 pal[40];uniform float uPal,uOut,uDit,near,far;',
    'const float B[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);',
    'float lin(float d){return near+d*(far-near);}',
    'vec3 snap(vec3 c){float best=1e9;vec3 r=c;for(int i=0;i<40;i++){vec3 d=c-pal[i];float dd=dot(d,d);if(dd<best){best=dd;r=pal[i];}}return r;}',
    'void main(){vec2 px=1./res;vec3 c=texture2D(tC,vUv).rgb;',
    ' if(uOut>0.5){float d0=lin(texture2D(tD,vUv).r);vec3 n0=texture2D(tN,vUv).rgb*2.-1.;float e=0.;vec2 o[4];o[0]=vec2(px.x,0.);o[1]=vec2(-px.x,0.);o[2]=vec2(0.,px.y);o[3]=vec2(0.,-px.y);',
    '  for(int i=0;i<4;i++){float dn=lin(texture2D(tD,vUv+o[i]).r);vec3 nn=texture2D(tN,vUv+o[i]).rgb*2.-1.;',
    '   if(dn-d0>0.2)e=1.;',
    '   else if(abs(dn-d0)<0.2&&dot(n0,nn)<0.55&&(n0.x+n0.y*1.3+n0.z*0.7)>(nn.x+nn.y*1.3+nn.z*0.7))e=max(e,0.85);}',
    '  if(e>0.5)c=mix(c*0.38,vec3(0.07,0.09,0.11),0.65);}',
    ' if(uPal>0.5){float b=B[int(mod(gl_FragCoord.x,4.))+4*int(mod(gl_FragCoord.y,4.))]/16.-0.5;c=snap(clamp(c+b*0.1*uDit,0.,1.));}',
    ' gl_FragColor=vec4(c,1.);}'].join('\n')
});
const pScene = new THREE.Scene(), pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); pScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const normMat = new THREE.MeshNormalMaterial({ flatShading: true });
let resPending = false;
function mkTargets() {
  const [w, h] = WH(); if (tc) { tc.dispose(); tn.depthTexture.dispose(); tn.dispose(); }
  tc = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  tn = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
  renderer.setSize(w, h, false); post.uniforms.res.value.set(w, h);
}
mkTargets();
function render() {
  renderer.setRenderTarget(tc); renderer.autoClear = true; renderer.render(far, farCam);
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = true;
  const bg = scene.background, fog = scene.fog, cab = scene.userData.cables;
  const v = [rain.visible, cab.visible, stars.visible, winG.visible]; rain.visible = cab.visible = stars.visible = winG.visible = false;
  scene.background = null; scene.fog = null; scene.overrideMaterial = normMat; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x8080ff, 1);
  renderer.setRenderTarget(tn); renderer.render(scene, camera);
  scene.overrideMaterial = null; scene.background = bg; scene.fog = fog; renderer.shadowMap.autoUpdate = true;
  [rain.visible, cab.visible, stars.visible, winG.visible] = v;
  post.uniforms.tC.value = tc.texture; post.uniforms.tN.value = tn.texture; post.uniforms.tD.value = tn.depthTexture;
  renderer.setRenderTarget(null); renderer.render(pScene, pCam);
}

/* ---------- audio ---------- */
let ac;
let gesture = false;
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, () => { gesture = true; }, { once: true, passive: true }));
function sfx(kind) {
  if (!gesture) return;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime;
    if (kind === 'thunder') {
      const len = Math.floor(ac.sampleRate * 2.2), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4) * (1 + 0.6 * Math.sin(i / 900));
      const src = ac.createBufferSource(); src.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(60, t + 2);
      const gg = ac.createGain(); gg.gain.value = 0.28; src.connect(f).connect(gg).connect(ac.destination); src.start(t); return;
    }
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square';
    const f = { tick: 520, step: 330, clunk: 140, up: 660 }[kind] || 400; o.frequency.setValueAtTime(f, t); if (kind === 'clunk') o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'clunk' ? 0.14 : 0.07)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.15);
  } catch (e) {}
}

/* ---------- navigation ---------- */
let cur = 5, fy = 5, from = 5, to = 5, tw = 1, twDur = 1, lastStep = 5;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const hb = $('#hotbar');
SLOTS.forEach((lv, i) => {
  const b = document.createElement('button'); b.className = 'btn'; b.dataset.lv = lv; b.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="nm">' + NAMES[lv] + '</span>'; b.setAttribute('aria-label', 'Floor ' + (i + 1) + ': ' + NAMES[lv]); b.addEventListener('click', () => go(lv)); hb.appendChild(b);
});
function mark() { hb.querySelectorAll('[data-lv]').forEach((b) => b.setAttribute('aria-current', +b.dataset.lv === cur)); }
function go(lv) {
  lv = Math.max(0, Math.min(NF - 1, lv)); if (lv === cur && tw >= 1) return;
  from = fy; to = lv; cur = lv; tw = 0; twDur = RM ? 0.001 : Math.min(1.6, 0.55 + Math.abs(to - from) * 0.28); lastStep = Math.round(from);
  $('#dlg').classList.add('off'); closePanel(); closeLB(); closeQZ(); setHot(null); mark(); sfx('step');
}
function buildItems() {
  const el = $('#items'); if (!el) return; el.innerHTML = '<span class="lbl">In this room</span>';
  Object.keys(HOT).filter((k) => HOT[k].level === cur).forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = HOT[k].label; b.addEventListener('click', () => say(k)); el.appendChild(b); });
}
function arrive() {
  const L = LEVELS[cur], d = $('#dlg'); buildItems();
  d.innerHTML = '<span class="k">' + L.k + '</span><h2>' + L.t + '</h2><p>' + L.p + '</p>' + (L.badge ? '<span class="bd">' + L.badge + '</span>' : '') + '<div class="acts">' + (L.href ? '<a class="btn pri" id="dgo" href="' + L.href + '" target="_blank" rel="noopener noreferrer">' + L.b + ' ▶</a>' : '<button class="btn pri" id="dgo">' + L.b + '</button>') + (L.x ? '<button class="btn" id="dgx">' + L.x[0] + '</button>' : '') + '</div>';
  d.classList.remove('off');
  if (!L.href) $('#dgo').addEventListener('click', () => { if (cur > 0) go(cur - 1); else sfx('up'); });
  if (L.x) $('#dgx').addEventListener('click', L.x[1]);
  sfx('clunk');
}
let wheelAcc = 0, wheelT = 0;
cv.addEventListener('wheel', (e) => { if (tw < 1) { e.preventDefault(); return; } wheelAcc += e.deltaY; if (performance.now() - wheelT > 400) wheelAcc = e.deltaY; wheelT = performance.now(); if (Math.abs(wheelAcc) > 40) { e.preventDefault(); go(cur + (wheelAcc > 0 ? -1 : 1)); wheelAcc = 0; } }, { passive: false });
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return;
  if (lbI >= 0) { if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowLeft') openLB(lbI - 1); else if (e.key === 'ArrowRight') openLB(lbI + 1); return; }
  if (rd) { if (e.key === 'Escape') closeQZ(); else if (rd.mode === 'quiz' && /^[1-4]$/.test(e.key)) rdPick(+e.key - 1); return; }
  if (e.key === 'Escape') { closePanel(true); return; } if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(cur - 1); } else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(cur + 1); } else if (/^[1-6]$/.test(e.key)) go(SLOTS[+e.key - 1]); });
let sy = null; cv.addEventListener('pointerdown', (e) => { sy = e.clientY; }); cv.addEventListener('pointercancel', () => { sy = null; }); cv.addEventListener('pointerup', (e) => { if (sy !== null && Math.abs(e.clientY - sy) > 50 && e.pointerType === 'touch') go(cur + (e.clientY < sy ? -1 : 1)); sy = null; });

/* ---------- hotspots ---------- */
let hovered = null; const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function glow(k, v) { HOT[k].objs.forEach((o) => o.traverse((m) => { if (m.isMesh && m.material && m.material.emissive) { if (!m.userData.own) { m.material = m.material.clone(); m.userData.own = 1; } m.material.emissive.setHex(v ? 0x6a2a10 : 0); } })); }
function center(k) { const b = new THREE.Box3(); HOT[k].objs.forEach((o) => b.expandByObject(o)); return b.getCenter(new THREE.Vector3()).setY(b.max.y); }
function placeTip(k) { const v = center(k).project(camera); const X = Math.min(88, Math.max(12, (v.x * 0.5 + 0.5) * 100)), Y = Math.min(94, Math.max(16, (-v.y * 0.5 + 0.5) * 100)); const t = $('#tip'); t.style.left = X + '%'; t.style.top = Y + '%'; }
function setHot(k) { if (hovered === k) return; if (hovered) glow(hovered, 0); hovered = k; const t = $('#tip'); if (!k) { t.hidden = true; cv.style.cursor = 'crosshair'; return; } glow(k, 1); t.textContent = HOT[k].label; t.hidden = false; cv.style.cursor = 'pointer'; placeTip(k); }
function pick(e) {
  if (tw < 1) return null; const r = cv.getBoundingClientRect(); mv.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mv, camera);
  const list = []; Object.keys(HOT).forEach((k) => { if (HOT[k].level === cur) HOT[k].objs.forEach((o) => o.traverse((m) => { if (m.isMesh) list.push(m); })); });
  const h = ray.intersectObjects(list, false); return h.length ? h[0].object.userData.hot : null;
}
function say(k) { if (HOT[k].act) { HOT[k].act(); return; } const el = $('#say'); el.innerHTML = HOT[k].say; el.hidden = false; }
cv.addEventListener('pointermove', (e) => setHot(pick(e))); cv.addEventListener('pointerleave', () => setHot(null)); cv.addEventListener('click', (e) => { const k = pick(e); if (k) say(k); });

/* ---------- controls ---------- */
$('#b2d').addEventListener('click', () => { try { localStorage.setItem('view2d', '1'); } catch (e) {} });
$('#toastx').addEventListener('click', () => { $('#toast').hidden = true; });
$('#bNight').addEventListener('click', toggleNight);
let rainOn = !RM;

/* ---------- quality ---------- */
function toast(msg) { const el = $('#toast'); if (!el) return; el.querySelector('span').textContent = msg; el.hidden = false; }
function qualityTick(f, t) {
  if (FIXQ || !started || document.hidden || !visible || t - startT < 5000) { lowN = 0; return; }
  lowN = f < 20 ? lowN + 1 : 0; if (lowN < 3) return; lowN = 0;
  const i = PPUS.indexOf(PPU);
  if (i >= 0 && i < PPUS.length - 1) { PPU = PPUS[i + 1]; resPending = true; }
  else if (!askedLite) { askedLite = true; toast('Running slowly on this device? The lighter 2D version has the same content.'); }
}
let rzT = 0; const onRz = () => { if (rzT) return; rzT = requestAnimationFrame(() => { rzT = 0; fitCamera(); resPending = true; }); };
addEventListener('resize', onRz); if (window.visualViewport) visualViewport.addEventListener('resize', onRz);

/* ---------- loop ---------- */
function applyFloors() {
  for (let k = 0; k < NF; k++) {
    const d = k - fy, g = FL[k];
    g.visible = d < 0.999; g.position.y = k * PITCH + (d > 0 ? Math.min(1, d) * LIFT : 0);
  }
}
let last = 0, frames = 0, fpsT = 0, running = true, visible = true, started = false, startT = 0, lowN = 0, askedLite = false;
function frame(t) {
  requestAnimationFrame(frame); if (!running || !visible) return;
  const dt = Math.min(0.1, (t - last) / 1000); if (t - last < 33) return; last = t;
  if (tw < 1) {
    tw = Math.min(1, tw + dt / twDur); fy = from + (to - from) * ease(tw);
    const r = Math.round(fy); if (r !== lastStep) { lastStep = r; sfx('tick'); }
    if (tw >= 1) { fy = to; arrive(); }
  }
  applyFloors();
  const yc = fy * PITCH + 0.55; tgt.set(CX, yc, CZ); const yf = 8.55 + KP * (yc - 8.55); farTgt.set(CX, yf, CZ); farCam.position.copy(farTgt).addScaledVector(camDir, DIST); farCam.lookAt(farTgt); farCam.updateMatrixWorld();
  camera.position.copy(tgt).addScaledVector(camDir, DIST); camera.lookAt(tgt); camera.updateMatrixWorld();
  sun.position.copy(tgt).add(new THREE.Vector3(9, 15, 8)); sun.target.position.copy(tgt);
  const hl = scene.userData.heroLamp; lampL.position.set(CX, yc + 0.9, CZ + 0.5);
  scene.userData.beaconPosNow = scene.userData.beaconPos; beaconL.position.copy(scene.userData.beaconPos).add(new THREE.Vector3(0.3, 0, 0.4)); beaconL.position.y += FL[5].position.y - 5 * PITCH;
if (!RM && night > 0.95 && nightT === 1 && !document.hidden) {
    if (FLASH.next === 0) FLASH.next = t + 9000 + Math.random() * 12000;
    if (FLASH.t0 < 0 && t > FLASH.next) { FLASH.t0 = t; setTimeout(() => sfx('thunder'), 450 + Math.random() * 900); }
  }
  if (FLASH.t0 >= 0) { const e = t - FLASH.t0; FLASH.v = e < 70 ? 1 : e < 130 ? 0.1 : e < 210 ? 0.85 : e < 520 ? 0.85 * (1 - (e - 210) / 310) : 0; if (e > 520) { FLASH.t0 = -1; FLASH.v = 0; FLASH.next = t + 14000 + Math.random() * 26000; } applyDN(); }
  if (Math.abs(night - nightT) > 0.001 || (TR === 'stagger' && night > 0.45 && night < 0.65)) {
    if (TR === 'stagger') night += Math.sign(nightT - night) * Math.min(Math.abs(nightT - night), dt / 2.4);
    else { night += (nightT - night) * Math.min(1, dt * 3.2); if (Math.abs(night - nightT) < 0.01) night = nightT; }
    applyDN();
  }
  const now = new Date(), [hm, hh] = scene.userData.clock; hm.rotation.z = -(now.getMinutes() / 60) * Math.PI * 2; hh.rotation.z = -((now.getHours() % 12) / 12 + now.getMinutes() / 720) * Math.PI * 2;
  scene.userData.beacon.material.color.set(Math.floor(t / 700) % 2 ? '#ff7a3d' : '#ffb27d');
  if (!RM) mixers.forEach((m) => m.update(dt));
  linkTick(t, dt);
  rain.visible = rainOn; if (rainOn) stepRain(dt, yc);
  if (hovered) placeTip(hovered);
  if (resPending) { resPending = false; try { mkTargets(); } catch (e) { console.error(e); } }
  render(); if (!started) { started = true; startT = t; window.__stage && __stage('first frame drawn'); bootP(100, 'Ready'); const L = $('#load'); L.classList.add('done'); setTimeout(() => { L.hidden = true; }, 600); arrive(); mark(); }
  frames++; if (t - fpsT > 1000) { const f = frames * 1000 / (t - fpsT); if (DEBUG) { $('#fps').hidden = false; $('#fps').textContent = Math.round(f) + ' fps · ' + WH()[0] + '×' + WH()[1]; } frames = 0; fpsT = t; qualityTick(f, t); }
}
document.addEventListener('visibilitychange', () => { running = !document.hidden; });
if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
if (DEBUG || FIXQ) window.__tower = { flash: FLASH, rt: () => tc, renderer, post, scene, far, sea, skyG, farCam, camera, link: buildLink, ndc: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [+v.x.toFixed(2), +v.y.toFixed(2)]; }, put: (n, x, z, o) => put(n, FL[5], x, z, o), person: (n, x, y, z, ry, c) => person(n, FL[5], x, y, z, ry, c), go, set: (n) => { nightT = night = n; applyDN(); }, hot: (k) => { const v = center(k).project(camera); return [v.x, v.y]; }, state: () => ({ cur, fy, tw }) };
cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
cv.addEventListener('webglcontextrestored', () => { resPending = true; });
requestAnimationFrame(frame);
