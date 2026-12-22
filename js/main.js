import * as THREE from 'three';
import { GLTFLoader } from './jsm/loaders/GLTFLoader.js';
import { FXL, perform, squash, relax, tickSquash, tickActor } from './kit.js';
import { buildSets } from './sets.js';
import { buildWorld } from './world.js';
import { initFx } from './fx.js';
import { buildView } from './view.js';
import * as SHOTS from './shots.js';
import { initWeather } from './weather.js';
import { face } from './kit.js';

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
/* Multiverse registry: index = floor level. look ids match the post shader (5 comic, 4 neon, 3 pixel, 2 newsprint, 1 noir, 0 glass). */
const UNI = [
  { lv: 0, id: 'contact', name: 'Glasshouse', look: 'Liquid glass', acc: '#ffffff', word: 'DING!', bc: 'rgba(255,255,255,.35)', shape: 'circle', burst: true },
  { lv: 1, id: 'job', name: 'After Hours', look: 'Noir', acc: '#ff7a3d', word: 'TCHK!', bc: '#0b0b0b', burst: true },
  { lv: 2, id: 'frames', name: 'Newsprint', look: 'Halftone print', acc: '#ff6a1f', word: 'CLICK!', bc: '#efe6cf', burst: true },
  { lv: 3, id: 'quests', name: 'Cartridge Zone', look: 'Pixel', acc: '#73eff7', word: 'PLINK!', bc: '#ffcd75', shape: 'pixel', burst: true },
  { lv: 4, id: 'player', name: 'Neon Shift', look: 'Synth', acc: '#00e5ff', word: 'BLEEP!', bc: '#00e5ff', burst: true },
  { lv: 5, id: 'hero', name: 'Maximum City', look: 'Comic', acc: '#ff7a3d', word: 'HONK!', bc: '#ffe600', burst: true }
];
function starburst(n = 15, r1 = 50, r2 = 30, j = 5) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = (i % 2 ? r2 : r1) + (Math.random() - 0.5) * j; pts.push((50 + Math.cos(a) * r).toFixed(1) + '% ' + (50 + Math.sin(a) * r).toFixed(1) + '%'); } return 'polygon(' + pts.join(',') + ')'; }
let burstT = 0, sheetT0 = 0, cabT = 0;
function arriveFx(lv) {
  if (LEGACY) return;
  sfx(['ding', 'tchk', 'click', 'plink', 'bleep', 'honk'][lv]);
  if (RM) return;
  if (lv === 1) { const fd = $('#fx .fade'); if (fd) { fd.classList.remove('go'); void fd.offsetWidth; fd.classList.add('go'); } }
  if (lv === 0) { const d = $('#dlg'); d.classList.remove('arr'); void d.offsetWidth; d.classList.add('arr'); const sh = $('#fx .sheen'); if (sh) { sh.classList.remove('go'); void sh.offsetWidth; sh.classList.add('go'); } setTimeout(glassRefresh, 80); }
  if (lv === 2) { const pr = $('#fx .press'); if (pr) { pr.classList.remove('go'); void pr.offsetWidth; pr.classList.add('go'); } }
  if (lv === 4) {
    const sw = $('#fx .sweep'); if (sw) { sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go'); }
    clearInterval(sheetT0); let i = 0; scene.userData.drawSheet(isNight(), 0);
    sheetT0 = setInterval(() => { i++; scene.userData.drawSheet(isNight(), Math.min(1, i / 12)); if (i >= 12) clearInterval(sheetT0); }, 83);
  }
}
function burst(u) {
  const el = $('#burst'); if (!el || !u.burst || RM || LEGACY) return; const cp = u.shape === 'circle' ? 'circle(50% at 50% 50%)' : u.shape === 'pixel' ? 'polygon(40% 0,60% 0,60% 20%,80% 20%,80% 40%,100% 40%,100% 60%,80% 60%,80% 80%,60% 80%,60% 100%,40% 100%,40% 80%,20% 80%,20% 60%,0 60%,0 40%,20% 40%,20% 20%,40% 20%)' : starburst();
  el.querySelector('i').style.clipPath = cp; el.querySelector('b').style.setProperty('--cp', cp); el.style.setProperty('--bc', u.bc || '#ffe600'); el.querySelector('span').textContent = u.word;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(burstT); burstT = setTimeout(() => el.classList.remove('on'), 1350);
}
/* the name card is recast in every universe: masthead, player tag, cartridge label, press card, door plate, visiting card */
const BR = [
  ['Ashish Kumar', 'Open to projects · Mumbai', '<path d="M9 13h20l-2.4 17a4 4 0 0 1-4 3.4h-7.200a4 4 0 0 1-4-3.400z" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="2.200"/><path d="M11 20h16l-1.500 10a3 3 0 0 1-3 2.600h-7a3 3 0 0 1-3-2.600z" fill="#ffb27a"/><path d="M15 9c-2-2 2-3 0-6M23 9c-2-2 2-3 0-6" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>'],
  ['Ashish Kumar', 'Solution sales architect', '<path d="M3 26c6 4 28 4 34 0-3-2-7-2.500-8-3L26 9c-3-3-9-3-12 0l-3 14c-1 .5-5 1-8 3z" fill="#e8e2d6"/><path d="M11.500 19.500c5 2 12 2 17 0l.8 3.500c-6 2-13 2-18.600 0z" fill="#ff7a3d"/>'],
  ['Ashish Kumar', 'Photographs · Mumbai edition', '<rect x="4" y="12" width="32" height="21" fill="#1a1713"/><rect x="14" y="7" width="12" height="6" fill="#1a1713"/><circle cx="20" cy="22" r="8" fill="#efe6cf"/><circle cx="20" cy="22" r="4.500" fill="#ff6a1f"/><rect x="29" y="15" width="4" height="3" fill="#efe6cf"/>'],
  ['Ashish Kumar', 'Builder · insert idea', '<path d="M6 4h28v32H26v-4H14v4H6z" fill="#ff5a36"/><path d="M10 8h20v14H10z" fill="#ffe14d"/><path d="M14 11h4v4h4v-4h4v8H14z" fill="#1a1c2c"/><path d="M10 26h20v2H10z" fill="#a8321a"/>'],
  ['ASHISH KUMAR', 'Player One · generalist', '<path d="M20 3l15 8.500v17L20 37 5 28.500v-17z" fill="none" stroke="#00e5ff" stroke-width="2.500"/><path d="M20 10v7M20 23v7M10 20h7M23 20h7" stroke="#ff2e93" stroke-width="3"/><circle cx="20" cy="20" r="2" fill="#fff"/>'],
  ['Ashish Kumar', 'Solution sales architect · Vibe coder · Mumbai', '<path d="M20 1l4 9 9-5-3 10 9 4-9 5 4 10-10-4-5 9-4-9-10 4 4-10-8-5 9-4-3-10 9 5z" fill="#e50914" stroke="#0b0b14" stroke-width="2"/><path d="M22 10l-9 12h6l-2 9 10-13h-6z" fill="#ffe600" stroke="#0b0b14" stroke-width="1.500"/>']
];
let brLv = -1;
function brand(lv) { if (LEGACY || brLv === lv) return; const el = $('.brand'), b = BR[lv], first = brLv < 0; brLv = lv; const put = () => { el.querySelector('i').innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true">' + b[2] + '</svg>'; el.querySelector('b').textContent = b[0]; el.querySelector('small').textContent = b[1]; }; put(); if (first || matchMedia('(prefers-reduced-motion: reduce)').matches) return; el.classList.remove('recast'); void el.offsetWidth; el.classList.add('recast'); }
function setUni(lv) { const u = UNI[lv]; document.body.dataset.uni = u.id; document.body.style.setProperty('--acc', u.acc); brand(lv); if (window.glassOn) glassOn(lv === 0); }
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
/* Multiverse build: each floor wears its own look. ?legacy restores the single pixel look of the live site. */
const LEGACY = /[?&]legacy/.test(location.search), STKDBG = /[?&]ids/.test(location.search);
const FIXQ = /[?&]q=fixed/.test(location.search) || /[?&]tier=/.test(location.search), DEBUG = /[?&]debug/.test(location.search);
/* quality ladder. stack:1 = every floor in its own look. stack:0 = only the focused floor's look. legacy = old single look. mp = megapixel cap of the final pass */
const TIERS = LEGACY
  ? [{ legacy: 1, stack: 0, ss: 1, ppu: 56, mp: 0 }, { legacy: 1, stack: 0, ss: 1, ppu: 44, mp: 0 }, { legacy: 1, stack: 0, ss: 1, ppu: 34, mp: 0 }]
  : [{ legacy: 0, stack: 1, ss: 3, ppu: 54, mp: 2.6, fps: 60, hi: 1 }, { legacy: 0, stack: 1, ss: 2, ppu: 54, mp: 1.8, fps: 60, hi: 1 }, { legacy: 0, stack: 1, ss: 2, ppu: 42, mp: 1.2, fps: 30, hi: 0 }, { legacy: 0, stack: 0, ss: 1, ppu: 46, mp: 0.8, fps: 30, hi: 0 }];
const SMALL = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const qT = (location.search.match(/[?&]tier=(\d)/) || [])[1];
let TI = qT !== undefined ? Math.min(TIERS.length - 1, +qT) : LEGACY ? (SMALL ? 1 : 0) : (SMALL ? 2 : 0);
const T = () => TIERS[TI];
let PPU = T().ppu;
if (!LEGACY) document.body.classList.add('mv');
const stageEl = $('#stage');
let VW = 8.53, VH = 4.8;
const WH = () => [Math.round(VW * PPU * T().ss), Math.round(VH * PPU * T().ss)];
const NATIVE = (mp) => { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.max(2, Math.round((stageEl.clientWidth || innerWidth) * d)), h = Math.max(2, Math.round((stageEl.clientHeight || innerHeight) * d)); const k = Math.min(1, Math.sqrt(mp * 1e6 / (w * h))); return [Math.round(w * k), Math.round(h * k)]; };

const PAL = ['#12161a','#1d2227','#2c353d','#3f4a54','#55616c','#6f7d89','#8a98a4','#a5b2bc','#c3ccd3','#dde2e6','#f3f4f5','#ffffff',
 '#0b1118','#1b2733','#2a4054','#476781','#7e94a6','#7a2a0c','#c8420f','#ff7a3d','#ffb27d','#5a3d2b','#8a6243','#b8895e',
 '#2f5d3a','#5d9a5a','#c28b68','#e0b090','#2f8f9d','#e3b341','#ffd9a0','#3a1f14',
 '#ff5a36','#e43b73','#7b3fd1','#4a2a8f','#2b1b5a','#23c4e0','#3b5dc9','#ffe14d','#3ddc84','#1f8a70','#f7a8d0','#ffcfa0','#2b2f77','#5a6bd8','#b13e53','#c9a8ff'].map((h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); });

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
const NEED = ['desk','chairDesk','computerScreen','computerKeyboard','computerMouse','laptop','bookcaseOpen','lampRoundFloor','rugRectangle','rugRound','pottedPlant','loungeSofa','loungeChair','detail-light-single'];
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
try { await Promise.race([Promise.all(['30px Bangers', '30px Anton', '30px "Special Elite"', 'bold 30px "Pixelify Sans"', '600 30px "Instrument Sans"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}

bootP(75, 'Building the tower');
const TILE = new Set(['floorFull','wall','wallWindow','road-asphalt-straight','road-asphalt-pavement','detail-light-single','detail-awning-wide','tree-shrub','detail-bench','taxi','van']);
function put(name, parent, x, z, o = {}) {
  const m = MODELS[name].clone(true);
  m.position.set(x, o.y === undefined ? 0.05 : o.y, z); m.rotation.y = o.ry || 0;
  const s = o.s || (TILE.has(name) ? 1 : 1.5); m.scale.set(s, s, s); parent.add(m); return m;
}
/* ---------- tower ---------- */
const tower = new THREE.Group(); scene.add(tower);
const FL = [];
const HOT = {};
const POOLS = [];
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); [[15, .22], [11, .34], [7, .5], [3.5, .8]].forEach(([r, a]) => { x.fillStyle = 'rgba(255,255,255,' + a + ')'; x.beginPath(); x.arc(16, 16, r, 0, 7); x.fill(); }); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; return t; })();
function pool(g, x, z, size, color, key, base) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size * NLP.psz, size * NLP.psz), new THREE.MeshBasicMaterial({ map: poolTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.085, z); m.renderOrder = 2; m.layers.set(FXL); g.add(m); POOLS.push({ m, k: key, base }); return m; }
function hot(key, level, objs, label, say) { HOT[key] = { level, objs, label, say }; objs.forEach((o) => o.traverse((m) => { if (m.isMesh) m.userData.hot = key; })); }
const WALLC = '#8a98a4';
/* ---------- hidden chai cups: one per universe ---------- */
const CHAI_KEY = 'mv.chai'; let chaiFound = []; try { chaiFound = JSON.parse(localStorage.getItem(CHAI_KEY) || '[]'); } catch (e) {}
const CHAI_SECRET = 'THE BEST DASHBOARDS ARE THE ONES NOBODY HAS TO ASK ABOUT.';
function chaiCup(level, g, x, y, z, sc) {
  const cup = new THREE.Group(); cup.position.set(x, y, z); cup.scale.setScalar(sc || 1); g.add(cup);
  const cm = (geo, col, px, py, pz) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(px, py, pz); m.castShadow = true; cup.add(m); return m; };
  cm(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 12), '#f3f4f5', 0, 0.008, 0);
  cm(new THREE.CylinderGeometry(0.065, 0.05, 0.095, 12), '#ffd9a0', 0, 0.06, 0);
  cm(new THREE.CylinderGeometry(0.056, 0.056, 0.006, 12), '#b8895e', 0, 0.108, 0);
  cm(new THREE.TorusGeometry(0.03, 0.009, 6, 10), '#ffd9a0', 0.075, 0.065, 0);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.3), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, 0.1, 0.04); cup.add(hit);
  const key = 'chai' + level; hot(key, level, [cup], 'Hidden chai cup', ''); HOT[key].act = () => foundChai(level, key); HOT[key].chai = true;
  CHAI_OBJ[level] = { cup, key }; if (chaiFound.includes(level)) { cup.visible = false; HOT[key].level = -1; }
  return cup;
}
const CHAI_OBJ = {};
function foundChai(level, key) {
  if (chaiFound.includes(level)) return; chaiFound.push(level); try { localStorage.setItem(CHAI_KEY, JSON.stringify(chaiFound)); } catch (e) {}
  CHAI_OBJ[level].cup.visible = false; HOT[key].level = -1; setHot(null); sfx('chai'); chaiUI(true);
}
function chaiUI(announce) {
  const n = chaiFound.length, c = $('#chaiC b'); if (c) c.textContent = n;
  document.querySelectorAll('#hotbar [data-lv]').forEach((b) => b.classList.toggle('chai', chaiFound.includes(+b.dataset.lv)));
  if (!announce) return; const t = $('#ctoast'); if (!t) return;
  t.textContent = n >= 6 ? 'All six found. Secret line unlocked: ' + CHAI_SECRET : 'Chai cup found. ' + n + ' of 6 · every universe hides one.';
  if (n >= 6) setTimeout(startFinale, 2200);
  t.hidden = false; clearTimeout(chaiUI.t); chaiUI.t = setTimeout(() => { t.hidden = true; }, n >= 6 ? 9000 : 4200);
}


/* ---------- the six sets ---------- */
const stage3 = {};
const wordAt = (txt, pos, lv) => { if (stage3.word) stage3.word(txt, pos, lv); };
const SETS = buildSets({ FL, tower, PITCH, hot, HOT, kit: put, chaiCup, pool, scene, sfx: (k) => sfx(k), word: wordAt, cur: () => cur, night: () => nightT, idle: () => tw >= 1 && $('#say').hidden && lbI < 0 && !rd, openRoll: () => openLB(0), hov: () => hovered });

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
function closePanel(restore) { unfocus(); closeView(); stageEl.classList.remove('pn'); $('#say').hidden = true; panelState = null; if (restore === true && prevFocus && document.contains(prevFocus) && prevFocus.focus) prevFocus.focus({ preventScroll: true }); prevFocus = null; }
const ACT = (key, fn) => { HOT[key].act = () => { const o = fn(); o.refresh = fn; openPanel(o); }; };
const copyLink = (btn) => { const done = () => { btn.textContent = 'COPIED!'; setTimeout(() => { btn.textContent = 'COPY LINK'; }, 1600); }; try { navigator.clipboard.writeText(LINKEDIN).then(done, done); } catch (e) { done(); } };

ACT('monitor', () => isNight()
  ? { k: 'INSPECT · MONITOR', t: 'Building DocBrAIn', p: 'My local AI tool. Your personal AI who knows your files better. It is still loading.', links: [{ t: 'SEE THE CARTRIDGES', fn: () => go(3) }] }
  : { k: 'INSPECT · MONITOR', t: 'Decks and designs', p: 'The day shift screen: slides and solution designs, working out where AI belongs in a business.', links: [{ t: 'THE AI READINESS SPRINT', fn: () => go(1) }] });
ACT('poster', () => isNight()
  ? { k: 'INSPECT · POSTER', t: 'The light-bearer', p: 'From Flappy Bounce: fly across dimensions to the singularity. It is live on Google Play.', links: [{ t: 'SEE THE CARTRIDGES', fn: () => go(3) }] }
  : { k: 'INSPECT · POSTER', t: 'Where does AI fit?', p: 'And is the business ready for it? That question turns into the AI Readiness Sprint.', links: [{ t: 'OPEN THE FINAL LEVEL', fn: () => go(1) }] });
ACT('clock', () => ({ k: 'INSPECT · CLOCK', t: 'Mumbai time', p: 'The room follows Mumbai time. Day shift runs 07:00 to 18:00 IST and night shift the rest. It is ' + istTime() + ' IST now.' }));
ACT('sea', () => { openShot('sea', 'sea'); return { k: 'FROM THE STUDIO WINDOW', t: 'The Sea Link', p: 'Home base is Mumbai, and that is the Bandra-Worli Sea Link. ' + (FINE ? 'Move your pointer' : 'Drag') + ' to look around.', links: [{ t: 'STEP BACK INSIDE', fn: () => closePanel(true) }, { t: 'SWITCH DAY / NIGHT', fn: () => toggleNight() }] }; });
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
ACT('rig', () => ({ k: 'NIGHT SHIFT', t: 'Battlestation', p: 'Where the night shift happens: Android Studio, Gemini, and whichever idea is next in the queue.', links: [{ t: 'SEE THE CARTRIDGES', fn: () => go(3) }] }));
ACT('cam', () => ({ k: 'LOADOUT', t: 'Canon mirrorless', p: 'Slot one. For the days when the light deserves a proper lens.' }));
ACT('phone', () => ({ k: 'LOADOUT', t: 'Phone camera', p: 'Slot two, and the one that is always with me. Every photo on the Frames floor was shot on it.', links: [{ t: 'SEE THE FRAMES', fn: () => go(2) }] }));
ACT('mouse', () => ({ k: 'LOADOUT', t: 'Counter-Strike 2', p: 'Slot three. How I switch off.' }));
ACT('mail', () => ({ k: 'POSTBOX', t: 'Message me', badge: 'Open to Projects', p: 'LinkedIn is the fastest way to reach me. We can set up a 20-minute call.', links: [{ t: 'MESSAGE ME ON LINKEDIN', href: LINKEDIN }, { t: 'COPY LINK', fn: copyLink }] }));
ACT('det', () => ({ k: 'THE DAY SHIFT', t: 'Solution sales architect', p: 'By day I help companies work out where AI belongs, and whether they are ready for it.', links: [{ t: 'PLAY THE READINESS CHECK', fn: () => openQZ() }] }));
ACT('files', () => { SETS[1].live.drawers(); return { k: 'CASE FILES', t: 'Five days, fixed scope', html: '<dl class="kv"><div><dt>Day 1</dt><dd>Intake</dd></div><div><dt>Day 2</dt><dd>First pass</dd></div><div><dt>Day 3</dt><dd>Challenge</dd></div><div><dt>Day 4</dt><dd>Business case</dd></div><div><dt>Day 5</dt><dd>Readout</dd></div></dl>', p: 'AI drafts most of the first pass. I decide what matters, and I review everything before it reaches you.' }; });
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
const WD = buildWorld({ far, scene, kit: put, camDir, word: wordAt });
const stars = WD.stars;

/* rain: falls around the tower, never through it */
const RN = 380, rp = new Float32Array(RN * 6), rv = [];
const inFoot = (x, z) => x > -0.2 && x < W + 0.3 && z > -D - 0.3 && z < 0.3;
function seed(d, yc) { do { d.x = CX - 14 + rng() * 28; d.z = CZ - 14 + rng() * 26; } while (inFoot(d.x, d.z)); d.y = yc - 6 + rng() * 12; }
for (let i = 0; i < RN; i++) { const d = { s: 7 + rng() * 5 }; seed(d, 4); rv.push(d); }
const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc3d2de })); rain.frustumCulled = false; scene.add(rain);
var rainFloor = 5;
const RAINC = ['#ffffff', '#e8e2d2', '#6b6252', '#ff7a3d', '#00e5ff', '#fff3a0'];
function stepRain(dt, yc) { for (let i = 0; i < RN; i++) { const d = rv[i]; d.y -= d.s * dt; d.x -= d.s * dt * 0.15; if (d.y < yc - 6 || inFoot(d.x, d.z)) seed(d, yc + 6); const L = 0.22 + d.s * 0.015, j = i * 6; rp[j] = d.x; rp[j + 1] = d.y; rp[j + 2] = d.z; rp[j + 3] = d.x + L * 0.15; rp[j + 4] = d.y + L; rp[j + 5] = d.z; } rg.attributes.position.needsUpdate = true; }

/* ---------- day / night ---------- */
let night = 0, nightT = 0;
const C = (h) => new THREE.Color(h);
const DAY = { bg: C('#8fd0f0'), hs: C('#fff4e6'), hg: C('#8f86c8'), sun: C('#ffffff') }, NGT = { bg: C('#1a1250'), hs: C('#6a6ad0'), hg: C('#2a1a50'), sun: C('#7e94a6') };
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
  hemi.color.copy(DAY.hs).lerp(NGT.hs, ch.room); hemi.groundColor.copy(DAY.hg).lerp(NGT.hg, ch.room); hemi.intensity = 0.5 + NLP.amb * ch.room + fl * 1.1;
  sun.color.copy(DAY.sun).lerp(NGT.sun, ch.room); sun.intensity = 0.7 + NLP.sun * ch.room + fl * 0.6;
  if (S) sun.color.lerp(DUSK, Math.sin(Math.PI * ch.sky) * 0.45);
  farHemi.color.copy(hemi.color); farHemi.groundColor.copy(hemi.groundColor); farHemi.intensity = hemi.intensity; farSun.color.copy(sun.color); farSun.intensity = sun.intensity;
  WD.seaMat.color.copy(C('#3f8fc0')).lerp(C('#241c66'), ch.sky); WD.night(p);
  rain.material.color.copy(C('#7e94a6')).lerp(C('#c3d2de'), ch.room);
  if (!LEGACY) rain.material.color.lerp(C(RAINC[rainFloor]), 0.7);
  lampL.intensity = NLP.lamp * ch.lamp * flick; beaconL.intensity = NLP.bea * ch.bea;
  POOLS.forEach((q) => { q.m.material.opacity = q.base * NLP.pop * ch[q.k] * (q.k === 'lamp' ? flick : 1); });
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
  onMode(); if (RM) holdPoses();
}
lastLamp = -1; applyDN();
if (istNight()) { nightT = night = 1; applyDN(); } scene.userData.drawSheet(nightT > 0.5);
setInterval(() => { if (manual || document.hidden) return; const w = istNight() ? 1 : 0; if (w !== nightT) { nightT = w; trSfx(); onMode(); } }, 30000);

/* ---------- post-processing ---------- */
let tc, tn;
const post = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tC: { value: null }, tN: { value: null }, tD: { value: null }, res: { value: new THREE.Vector2(480, 270) }, scr: { value: new THREE.Vector2(480, 270) }, pal: { value: PAL }, uPal: { value: 1 }, uOut: { value: 1 }, uDit: { value: 1 }, near: { value: camera.near }, far: { value: camera.far },
    uStack: { value: T().stack }, uLegacy: { value: T().legacy }, uGlitch: { value: 0 }, uPx: { value: T().ss }, uImp: { value: 0 }, uSpd: { value: 0 }, uHi: { value: T().hi || 0 }, uMaxF: { value: 5 }, uPersp: { value: 0 }, uGlow: { value: 0 }, uReveal: { value: 0 }, uLiq: { value: 0 }, uFin: { value: 0 }, uTorch: { value: 0 }, uGA: { value: new THREE.Color(1, 0.18, 0.58) }, uGB: { value: new THREE.Color(0, 0.9, 1) }, uNight: { value: 0 }, uDbg: { value: STKDBG ? 1 : 0 }, uFocus: { value: 5 }, uTime: { value: 0 }, uInv: { value: new THREE.Matrix4() }, pitch: { value: PITCH }, uMouse: { value: /[?&]nopool/.test(location.search) ? new THREE.Vector2(-1, -1) : new THREE.Vector2(0.5, 0.5) }, uNoir: { value: +((location.search.match(/[?&]noir=(\d)/) || [])[1] || 1) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
precision highp float;varying vec2 vUv;uniform sampler2D tC,tN,tD;uniform vec2 res,scr,uMouse;uniform vec3 pal[48];uniform vec3 uGA,uGB;uniform float uPal,uOut,uDit,near,far,uStack,uLegacy,uGlitch,uNight,uDbg,uFocus,uTime,pitch,uNoir,uPx,uImp,uSpd,uHi,uMaxF,uPersp,uGlow,uReveal,uLiq,uFin,uTorch;uniform mat4 uInv;
const float B[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float lin(float d){return uPersp>.5?near*far/(far-d*(far-near)):near+d*(far-near);}
vec3 snap(vec3 c){float best=1e9;vec3 r=c;for(int i=0;i<48;i++){vec3 d=c-pal[i];float dd=dot(d,d);if(dd<best){best=dd;r=pal[i];}}return r;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float edgeAt(vec2 uv,vec2 st){float d0=lin(texture2D(tD,uv).r);float th=uPersp>.5?max(.06,d0*.07):.12;vec3 n0=texture2D(tN,uv).rgb*2.-1.;float e=0.;vec2 o[4];o[0]=vec2(st.x,0.);o[1]=vec2(-st.x,0.);o[2]=vec2(0.,st.y);o[3]=vec2(0.,-st.y);
 for(int i=0;i<4;i++){float dn=lin(texture2D(tD,uv+o[i]).r);vec3 nn=texture2D(tN,uv+o[i]).rgb*2.-1.;
  if(dn-d0>th)e=1.;
  else if(abs(dn-d0)<th&&dot(n0,nn)<.55&&(n0.x+n0.y*1.3+n0.z*.7)>(nn.x+nn.y*1.3+nn.z*.7))e=max(e,.7);}
 return e;}
vec3 wpos(vec2 uv){float d=texture2D(tD,uv).r;vec4 w=uInv*vec4(uv*2.-1.,d*2.-1.,1.);return w.xyz/w.w;}
int fid(vec2 uv){if(texture2D(tD,uv).r>.9999)return int(uFocus+.5);return int(clamp(floor((wpos(uv).y+.3)/pitch),0.,uMaxF));}
vec3 gmap(float l,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){l=clamp(l,0.,1.)*4.;if(l<1.)return mix(a,b,l);if(l<2.)return mix(b,c,l-1.);if(l<3.)return mix(c,d,l-2.);return mix(d,e,l-3.);}
float dots(vec2 p,float cell,float ang,float rad){float ca=cos(ang),sa=sin(ang);vec2 q=vec2(ca*p.x+sa*p.y,-sa*p.x+ca*p.y);vec2 f=mod(q,cell)-cell*.5;return 1.-smoothstep(rad-.7,rad+.7,length(f));}
float hatch(vec2 p,float cell,float w){return 1.-smoothstep(w-.6,w+.6,abs(mod(p.x+p.y,cell)-cell*.5));}
void main(){
 float f12=floor(uTime*12.);float gb=floor(vUv.y*14.+hash(vec2(f12,3.))*14.);float gon=step(hash(vec2(gb,f12)),uGlitch*.8);
 vec2 vU=vUv;vU.x+=(hash(vec2(gb,f12+9.))-.5)*uGlitch*.12*gon;
 float liq=0.;if(uLiq>0.){vec2 q=vU-.5;float r2=dot(q,q);vU=.5+q*(.72+.62*r2);float sy=uLiq+sin(vUv.x*13.+uTime*3.)*.007+sin(vUv.x*29.-uTime*4.3)*.004;liq=step(vUv.y,sy);if(liq>.5){vU.x+=sin(vUv.y*34.+uTime*2.2)*.007;vU.y+=sin(vUv.x*21.+uTime*1.7)*.006;}vU=clamp(vU,.001,.999);}
 vec2 px=1./res,sp=1./scr,uv=vU,st=px*max(1.,uPx*.62);int id=-1;float sc=scr.y/760.;vec2 fc=gl_FragCoord.xy;
 if(uStack>.5)id=fid(vU);else id=int(uFocus+.5);
 if(uFin>.5){float fa=texture2D(tN,vU).a;if(fa<.87)id=int(fa*8.-.5);else{vec2 q=(vUv-vec2(.5,.36))*vec2(scr.x/scr.y,1.);if(q.y>0.&&length(q)<uFin-1.)id=int(clamp(floor(atan(q.y,q.x)/3.1416*6.),0.,5.));}}
 if(id==3&&uFin>.5){vec2 rp=res/uPx;uv=(floor(vU*rp)+.5)/rp;st=px*uPx;}
 bool bg=texture2D(tD,uv).r>.9999;
 vec3 c=texture2D(tC,uv).rgb;float e=uOut>.5?edgeAt(uv,st):0.;vec3 col=c;
 if(id==3&&uFin<.5){ /* toy cartridge: clean plastic blocks; pixels live only inside the game screens */
  c=mix(c,pow(max(c,0.),vec3(.56))*1.04,uNight*.85);float l=lum(c);c=vec3(l)+(c-vec3(l))*1.2;
  if(bg&&uPersp<.5){float q=floor(clamp(lum(c),0.,1.)*5.+.5)/5.;c=mix(mix(vec3(.17,.16,.42),vec3(.08,.07,.24),uNight),mix(vec3(.43,.47,.84),vec3(.24,.24,.56),uNight),q);}
  else if(!bg){float q=floor(lum(c)*8.+.5)/8.;c*=mix(1.,(q+.03)/(lum(c)+.03),.7);}
  if(e>.5)c=mix(c*.3,vec3(.08,.05,.18),.78);col=c;
 }else if(id==3){ /* pixel sprite: kept for the finale */
  c=mix(c,pow(c,vec3(.62))*1.02,uNight*.8);if(bg)c=mix(c,vec3(lum(c))*vec3(.62,.5,1.),.35)*.86;
  if(e>.5)c=mix(c*.34,vec3(.07,.05,.13),.7);
  vec2 q=floor(uv*res/uPx);float b=B[int(mod(q.x,4.))+4*int(mod(q.y,4.))]/16.-.5;c=snap(clamp(c+b*.085*uDit,0.,1.));col=c;
 }else if(id==5){ /* comic: flat inks, violet shadow plate, Ben-Day dots only in the half-tones, plates slip with distance */
  vec2 o=vec2(sp.x,-sp.y*.5)*sc*(bg?2.6:.95);vec3 s=vec3(texture2D(tC,uv+o).r,c.g,texture2D(tC,uv-o).b);
  float l=lum(s);s=vec3(l)+(s-vec3(l))*1.32;s=(s-.5)*1.12+.53;l=clamp(lum(s),0.,1.);
  float q=floor(l*7.+.5)/7.;s*=mix(1.,(q+.02)/(l+.02),.65);
  float sh=smoothstep(.56,.2,l);s=mix(s,s*vec3(.62,.42,1.05)+vec3(.05,.0,.12),sh*.7);
  if(bg){float g=smoothstep(.95,.1,vUv.y);float r=(.5+.5*g)*2.5*sc;float dw=dots(fc,8.*sc,.785,r*(1.-uNight*.4));s=mix(s,mix(s*1.12+.07,vec3(1.,.36,.62),.16+.14*uNight),dw*.55);}
  else{float dd=dots(fc,5.6*sc,.785,clamp((.6-l)*6.5,0.,2.5)*sc)*step(l,.6);s=mix(s,s*vec3(.55,.38,.72),dd*.8);
   float hh=hatch(fc,6.5*sc,1.1*sc)*step(l,.2);s=mix(s,vec3(.05,.02,.12),hh*.7);
   float wh=dots(fc,5.6*sc,.785,clamp((l-.8)*7.,0.,1.5)*sc)*step(.8,l);s=mix(s,vec3(1.),wh*.7);}
  vec2 bj=(vec2(hash(vec2(f12,5.)),hash(vec2(f12,6.)))-.5)*st*.9;float eb=edgeAt(uv+bj,st);if(eb>.5)s=mix(s,vec3(.045,.02,.1),eb>.9?1.:.82);col=s;
 }else if(id==4){ /* neon */
  float l=lum(c);l=mix(l,pow(l,.6)*1.05,uNight);l=clamp((l-.1)*1.16,0.,1.);l=floor(l*8.+.5)/8.;
  vec3 s=gmap(l,vec3(.035,.02,.09),vec3(.17,.06,.40),vec3(.52,.11,.70),vec3(1.,.18,.60),vec3(.05,.92,1.));if(l>.93)s=vec3(.96,1.,1.);
  if(e>.5)s=mix(vec3(.03,.01,.08),vec3(.45,.2,.95),.35*step(.9,e));
  if(uHi>.5){float g=0.;for(int i=0;i<8;i++){float a=float(i)*.785;g+=smoothstep(.72,1.,lum(texture2D(tC,uv+vec2(cos(a),sin(a))*sp*sc*(i%2==0?5.:11.)).rgb));}s+=mix(vec3(1.,.15,.6),vec3(0.,.7,1.),.5+.5*sin(vU.x*9.+uTime))*g*.075;}
  s*=1.-.13*step(mod(fc.y,3.*sc),1.);col=s;
 }else if(id==2){ /* newsprint */
  vec3 paper=mix(vec3(.94,.905,.815),vec3(.56,.53,.47),uNight*.8),ink=vec3(.10,.09,.075);float l=lum(c);l=mix(l,pow(l,.6)*1.05,uNight);if(bg)l=l*.75+.22;
  float k=pow(1.-clamp((l-.1)/.76,0.,1.),1.25);float cell=(bg?6.:4.2)*sc;float dk=dots(fc,cell,.785,k*cell*.66);vec3 s=paper;
  if(c.r>c.g+.16&&c.r>c.b+.3){float ok=clamp((c.r-c.b)*1.4,0.,1.);float oo=dots(fc+vec2(2.5*sc,1.5*sc),cell,.26,ok*cell*.72);s=mix(s,vec3(1.,.42,.12),oo);}
  s=mix(s,ink,dk*.92);if(e>.5)s=ink;s-=(hash(floor(fc))-.5)*.05;s*=1.-.05*step(.985,hash(floor(fc/3.)+7.));col=s;
 }else if(id==1){ /* noir: blinds thrown across the set in world space, a car's headlights drag them */
  float l=lum(c);l=clamp((l-.12)*1.45,0.,1.);l=mix(l,clamp(pow(lum(c),.5)*1.12-.1,0.,1.),uNight);
  if(uPersp>.5){if(uTorch>.5){float td=length((vU-(uMouse.x<0.?vec2(.42,.55):uMouse))*vec2(res.x/res.y,1.));l*=.4+.95*smoothstep(.55,.06,td);}}
  else if(!bg){vec3 w=wpos(uv);w.y-=pitch;float dr=fract(uTime*.045);float hd=smoothstep(.0,.1,dr)*smoothstep(.42,.3,dr);float sl=(uTime<0.?0.:(dr*9.-1.5));
   float u=w.y*1.0+w.z*.55+1.9;float inb=smoothstep(.0,.05,u)*smoothstep(1.75,1.7,u)*smoothstep(.12,.17,w.x+w.y*.35-.25)*smoothstep(2.45,2.4,w.x+w.y*.35);
   float rx=(w.x-w.z)*13.,rc=floor(rx),rn=fract(w.y*.8+uTime*(.25+.5*hash(vec2(rc,2.)))+hash(vec2(rc,5.)));float bars=smoothstep(.42,.5,abs(fract(u*5.5)-.5)*2.)*(1.-uNight*.6*step(.5,hash(vec2(rc,8.)))*smoothstep(.3,.0,abs(fract(rx)-.5))*step(rn,.55));float g1=inb*bars;
   float sw=smoothstep(.55,.0,abs(w.x+w.z*.4+1.6-sl*.55))*bars*hd;l*=.62+g1*.95+sw*1.1;}
  else l*=.6;
  l=clamp(l,0.,1.);l=pow(l,1.35);
  float pool=uMouse.x<0.?.95:.72+.5*smoothstep(.5,.0,length((vU-uMouse)*vec2(res.x/res.y,1.)));
  vec3 s=gmap(l,vec3(.012,.016,.04),vec3(.10,.075,.075),vec3(.42,.31,.21),vec3(.86,.68,.44),vec3(1.,.95,.80));bool org=c.r>c.g+.16&&c.r>c.b+.34;if(org)s=mix(s,vec3(1.,.48,.14)*(.35+l*1.1),.88);
  s*=pool*(1.-.55*pow(length(vU-vec2(.5,.54))*1.22,2.));if(e>.5)s=vec3(.008,.008,.016);
  float n=hash(fc+floor(uTime*24.)*17.3)-.5;s+=n*.12*(1.-abs(l*2.-1.)*.5);col=s;
 }else{ /* glass: soft optics, caustics crawling over the tiles */
  vec3 s=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture2D(tC,uv+vec2(float(i),float(j))*sp*sc*(bg?3.2:.8)).rgb;s/=9.;
  float ca=bg?3.4:1.5;s.r=mix(s.r,texture2D(tC,uv+vec2(sp.x*sc*ca,0.)).r,.7);s.b=mix(s.b,texture2D(tC,uv-vec2(sp.x*sc*ca,0.)).b,.7);
  float l=lum(s);s=vec3(l)+(s-vec3(l))*1.22;s=mix(s,mix(vec3(.43,.36,1.),vec3(1.,.55,.36),vU.x*.6+(1.-vU.y)*.4),bg?.24:.1);
  if(!bg&&uPersp<.5){vec3 w=wpos(uv);if(w.y<.09&&w.x>0.&&w.x<4.&&w.z<0.){vec2 q=w.xz*3.2;float t=floor(uTime*12.)/12.;float cc=sin(q.x+sin(q.y*1.3+t*.8)+t*.5)+sin(q.y*1.2-sin(q.x*1.1-t*.6)*1.4);s+=vec3(.9,.97,1.)*smoothstep(1.45,1.9,abs(cc))*.28;}}
  s+=vec3(.5)*smoothstep(.62,.95,l)*.16;if(e>.5)s=mix(s,e>.9?vec3(1.):s*1.25+.08,e>.9?.78:.6);col=s;
 }
 if(uReveal>0.){float rr=smoothstep(uReveal*1.25,uReveal*1.25-.3,length((vUv-vec2(.5,.58))*vec2(1.2,1.)));float dt2=dots(fc,9.*sc,.5,rr*8.5*sc);col=mix(col,texture2D(tC,vU).rgb,max(rr*rr,dt2*step(.02,rr)));}
 if(uLiq>0.){if(liq>.5){col=mix(col*vec3(1.05,.66,.36),vec3(.70,.38,.17),.34);vec2 bq=vec2(vUv.x*26.*scr.x/scr.y,vUv.y*26.-uTime*1.6);vec2 bi=floor(bq);float bh=hash(bi);vec2 bf=fract(bq)-.5-(vec2(hash(bi+3.),hash(bi+7.))-.5)*.5;float br=.08+.16*bh;if(bh>.8)col+=vec3(1.,.8,.55)*(smoothstep(.05,.0,abs(length(bf)-br))*.6);}
  float sy2=uLiq+sin(vUv.x*13.+uTime*3.)*.007+sin(vUv.x*29.-uTime*4.3)*.004;col+=vec3(1.,.88,.68)*smoothstep(.012,.0,abs(vUv.y-sy2))*.8;float ex=abs(vUv.x-.5);col=mix(col,vec3(1.),smoothstep(.40,.5,ex)*.28);col+=.5*smoothstep(.006,.0,abs(ex-.445))+.3*smoothstep(.004,.0,abs(ex-.468));}
 if(uGlow>.01&&int(uFocus+.5)==id){ /* the invitation: each universe signals its clickable things in its own ink */
  float me=step(texture2D(tN,uv).a,.75),a1=0.,a2=0.;float r1=2.6*sc,r2=6.5*sc;for(int i=0;i<10;i++){float a=float(i)*.6283;vec2 d=vec2(cos(a),sin(a))*sp;a1+=step(texture2D(tN,uv+d*r1).a,.75);a2+=step(texture2D(tN,uv+d*r2).a,.75);}
  float near1=(1.-me)*step(.5,a1),soft=(1.-me)*a2*.1,inner=me*(1.-a1*.1);float ph=fract(uTime*.42-(vU.x*.8+vU.y*.5));float pu=smoothstep(0.,.18,ph)*smoothstep(.75,.25,ph);float A=uGlow*(.34+.66*pu);
  if(id==5){float k=near1*A;col=mix(col,vec3(1.,.95,.25),k);col=mix(col,vec3(1.,.12,.55),(1.-near1)*step(.12,soft)*A*.9);}
  else if(id==4){col+=vec3(.0,.85,1.)*(soft*1.1+near1*.55)*A+vec3(1.,.3,.8)*inner*.35*A;}
  else if(id==3){float bl=step(.5,fract(uTime*1.1-floor((vU.x+vU.y)*4.)*.25));col=mix(col,mix(vec3(1.,.88,.3),vec3(1.),bl),near1*(.35+.65*bl)*uGlow);}
  else if(id==2){col=mix(col,vec3(1.,.42,.12),max(near1*.95,dots(fc,4.2*sc,.785,soft*2.4*sc)*.8)*A);}
  else if(id==1){col+=vec3(1.,.5,.16)*(soft*.75+near1*.5+inner*.18)*A;}
  else{vec3 ir=.5+.5*cos(6.283*(vU.x*3.+vU.y*2.+uTime*.12)+vec3(0.,2.1,4.2));col=mix(col,mix(vec3(1.),ir,.45),clamp(soft*1.1+near1*.9+inner*.35,0.,1.)*A);}
 }
 if(uStack>.5){vec2 o2=vec2(0.,sp.y*2.2*sc);int a=fid(vU+o2),b2=fid(vU-o2);if(a!=b2&&texture2D(tD,vU+o2).r<.9999&&texture2D(tD,vU-o2).r<.9999){float band=step(.5,hash(vec2(floor(fc.x/(9.*sc)),f12)));col=mix(col,band<.5?vec3(1.,.18,.58):vec3(0.,.9,1.),.95);}}
 if(uDbg>.5&&uStack>.5){vec3 dc[6];dc[0]=vec3(.2,.8,1.);dc[1]=vec3(.2,.2,.2);dc[2]=vec3(.9,.85,.7);dc[3]=vec3(.3,.8,.3);dc[4]=vec3(1.,.2,.8);dc[5]=vec3(1.,.9,0.);col=dc[id];}
 if(abs(uSpd)>.01){float bx=floor(vUv.x*90.);float r=hash(vec2(bx,f12));float edge=smoothstep(.12,.5,abs(vUv.x-.5));float len=hash(vec2(bx,f12+4.));float y=fract(vUv.y*.8+len);float ln=step(1.-.34*abs(uSpd)*edge,r)*step(y,.25+.6*len);col=mix(col,r>.93?uGA:(r>.86?uGB:vec3(1.)),ln*(bg?.95:.55));}
 if(uGlitch>.01){float f3=floor(uTime*3.);float pb=step(hash(vec2(floor(vUv.y*9.),f3+4.)),uGlitch*.26);float par=mod(floor(vUv.y*9.)+f3,2.);col=mix(col,par<1.?uGA:uGB,.38*pb);}
 if(uImp>.5){vec2 d=(vUv-vec2(.5,.52))*vec2(scr.x/scr.y,1.);float a=atan(d.y,d.x);float ray=step(.62,hash(vec2(floor(a*26.),f12)))*smoothstep(.34,.62,length(d)+hash(vec2(floor(a*26.),1.))*.12);float t=step(.4,lum(col));col=mix(vec3(.05,.03,.1),mix(uGA,vec3(1.),.55),t);if(ray>.5)col=vec3(.05,.03,.1);}
 gl_FragColor=vec4(col,1.);}
`
});
const pScene = new THREE.Scene(), pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); pScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const normMat = new THREE.MeshNormalMaterial({ flatShading: true });
let resPending = false;
function mkTargets() {
  const [w, h] = WH(); if (tc) { tc.dispose(); tn.depthTexture.dispose(); tn.dispose(); }
  tc = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  tn = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
  post.uniforms.uPx.value = T().ss; post.uniforms.uHi.value = T().hi || 0;
  const [nw, nh] = T().legacy ? [w, h] : NATIVE(T().mp); renderer.setSize(nw, nh, false); post.uniforms.res.value.set(w, h); post.uniforms.scr.value.set(nw, nh);
}
mkTargets();
renderer.shadowMap.autoUpdate = false;
/* clickable things are re-stamped into the normals plate with alpha .5, which the print shader turns into a themed glow */
const HOTL = 2, normHot = new THREE.MeshNormalMaterial({ opacity: 0.5, blending: THREE.NoBlending }); let hotLv = -1, glowA = 0, hotKey = null;
function markHot(lv) { if (hotLv === lv) return; Object.keys(HOT).forEach((k) => { const on = HOT[k].level === lv && k.indexOf('chai') !== 0; if (HOT[k].level !== lv && HOT[k].level !== hotLv) return; HOT[k].objs.forEach((o) => o.traverse((m) => { if (m.isMesh && m.layers.mask & 1) { if (on) m.layers.enable(HOTL); else m.layers.disable(HOTL); } })); }); hotLv = lv; }
const finMat = [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshNormalMaterial({ opacity: (i + 1) / 8, blending: THREE.NoBlending }));
function renderView() {
  const c = view.cam, U = post.uniforms, F = view.front, rv = rain.visible, fg = F.fog; c.updateMatrixWorld(); c.layers.enable(FXL); renderer.setClearColor(new THREE.Color(view.bg), 1); renderer.setRenderTarget(tc); renderer.autoClear = true; if (view.back) { renderer.render(view.back, c); renderer.autoClear = false; renderer.clearDepth(); } else { renderer.clear(); renderer.autoClear = false; } renderer.render(F, c); renderer.autoClear = true;
  c.layers.disable(FXL); rain.visible = false; F.fog = null; F.overrideMaterial = normMat; renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(tn); renderer.render(F, c);
  if (view.fin) { renderer.autoClear = false; const m = c.layers.mask; for (let i = 0; i < 6; i++) { F.overrideMaterial = finMat[i]; c.layers.set(10 + i); renderer.render(F, c); } c.layers.mask = m; renderer.autoClear = true; }
  F.overrideMaterial = null; F.fog = fg; rain.visible = rv;
  const k = [U.near.value, U.far.value, U.uStack.value], V = view.U; U.near.value = c.near; U.far.value = c.far; U.uStack.value = 0; U.uPersp.value = 1; U.uFocus.value = view.look; U.uGlow.value = 0; U.uReveal.value = V.reveal || 0; U.uLiq.value = V.liq || 0; U.uFin.value = V.fin || 0; U.uTorch.value = V.torch || 0; U.uNight.value = view.look === 2 || view.look === 1 ? 0 : night; U.uTime.value = window.__tfix !== undefined ? window.__tfix : performance.now() / 1000; U.tC.value = tc.texture; U.tN.value = tn.texture; U.tD.value = tn.depthTexture;
  renderer.setRenderTarget(null); renderer.render(pScene, pCam); [U.near.value, U.far.value, U.uStack.value] = k; U.uPersp.value = U.uReveal.value = U.uLiq.value = U.uFin.value = U.uTorch.value = 0;
}
function render(fresh) {
  if (vOn) { renderView(); return; }
  if (fresh) renderer.shadowMap.needsUpdate = true;
  camera.layers.enable(FXL); renderer.setRenderTarget(tc); renderer.autoClear = true; renderer.render(far, farCam);
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = true;
  const fog = scene.fog, rv = rain.visible; rain.visible = false; camera.layers.disable(FXL);
  scene.fog = null; scene.overrideMaterial = normMat; renderer.setClearColor(0x8080ff, 1);
  renderer.setRenderTarget(tn); renderer.render(scene, camera);
  if (glowA > 0.01) { markHot(cur); scene.overrideMaterial = normHot; renderer.autoClear = false; const m = camera.layers.mask, bg = scene.background; scene.background = null; camera.layers.set(HOTL); renderer.render(scene, camera); camera.layers.mask = m; scene.background = bg; renderer.autoClear = true; }
  scene.overrideMaterial = null; post.uniforms.uGlow.value = glowA; scene.fog = fog; rain.visible = rv;
  const U = post.uniforms; U.uInv.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); U.uFocus.value = tw < 1 ? Math.max(0, Math.min(NF - 1, Math.round(fy))) : cur; U.uMaxF.value = tw < 1 ? Math.min(5, Math.ceil(fy)) : cur; U.uNight.value = night; U.uTime.value = window.__tfix !== undefined ? window.__tfix : performance.now() / 1000;
  U.tC.value = tc.texture; U.tN.value = tn.texture; U.tD.value = tn.depthTexture;
  renderer.setRenderTarget(null); renderer.render(pScene, pCam);
}

const CAM = { x: 0, y: 0, tx: 0, ty: 0, z: 1, tz: 1, ox: 0, oy: 0, tox: 0, toy: 0, punch: 0, sh: 0 };
addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; post.uniforms.uMouse.value.set(u, 1 - v); if (e.pointerType !== 'touch' || vOn) { CAM.tx = Math.max(-1, Math.min(1, u * 2 - 1)); CAM.ty = Math.max(-1, Math.min(1, v * 2 - 1)); } }, { passive: true });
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
    if (kind === 'honk' || kind === 'bleep' || kind === 'plink' || kind === 'ding' || kind === 'click' || kind === 'tchk') {
      const note = (type, f0, f1, dur, vol, at) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + at + dur); g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + dur + 0.02); };
      if (kind === 'honk') { note('sawtooth', 196, 150, 0.22, 0.06, 0); note('sawtooth', 247, 190, 0.22, 0.04, 0); }
      else if (kind === 'bleep') { note('square', 660, 1320, 0.12, 0.05, 0); note('square', 1320, 0, 0.08, 0.04, 0.1); }
      else if (kind === 'plink') { note('square', 988, 0, 0.06, 0.05, 0); note('square', 1319, 0, 0.09, 0.05, 0.06); note('square', 1976, 0, 0.12, 0.04, 0.12); }
      else if (kind === 'ding') { note('sine', 1568, 0, 0.9, 0.07, 0); note('sine', 2349, 0, 0.7, 0.04, 0.02); }
      else if (kind === 'click') { note('square', 2400, 600, 0.03, 0.05, 0); note('square', 300, 120, 0.06, 0.05, 0.04); }
      else { note('square', 110, 55, 0.18, 0.07, 0); note('square', 1800, 400, 0.04, 0.03, 0); }
      return;
    }
    if (kind === 'mew' || kind === 'woof' || kind === 'whoosh' || kind === 'thud') {
      if (kind === 'whoosh' || kind === 'thud') { const len = Math.floor(ac.sampleRate * (kind === 'thud' ? 0.16 : 0.5)), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (kind === 'thud' ? Math.pow(1 - i / len, 3) : Math.sin(Math.PI * i / len)); const src = ac.createBufferSource(); src.buffer = buf; const f = ac.createBiquadFilter(); f.type = kind === 'thud' ? 'lowpass' : 'bandpass'; f.frequency.setValueAtTime(kind === 'thud' ? 240 : 500, t); if (kind === 'whoosh') f.frequency.exponentialRampToValueAtTime(2400, t + 0.45); const g = ac.createGain(); g.gain.value = kind === 'thud' ? 0.5 : 0.09; src.connect(f).connect(g).connect(ac.destination); src.start(t); return; }
      const o = ac.createOscillator(), g = ac.createGain(); o.type = kind === 'mew' ? 'triangle' : 'sawtooth'; const a = kind === 'mew' ? [520, 880, 480, 0.34] : [230, 170, 90, 0.16]; o.frequency.setValueAtTime(a[0], t); o.frequency.linearRampToValueAtTime(a[1], t + a[3] * 0.35); o.frequency.exponentialRampToValueAtTime(a[2], t + a[3]); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + a[3]); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + a[3] + 0.02); return;
    }
    if (kind === 'chai') { [0, 0.09].forEach((d, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = [660, 990][i]; g.gain.setValueAtTime(0.001, t + d); g.gain.exponentialRampToValueAtTime(0.07, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.35); o.connect(g).connect(ac.destination); o.start(t + d); o.stop(t + d + 0.4); }); return; }
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square';
    const f = { tick: 520, step: 330, clunk: 140, up: 660 }[kind] || 400; o.frequency.setValueAtTime(f, t); if (kind === 'clunk') o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'clunk' ? 0.14 : 0.07)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.15);
  } catch (e) {}
}

/* ---------- navigation ---------- */
let cur = 5, fy = 5, from = 5, to = 5, tw = 1, twDur = 1, lastStep = 5;
const ease = (t) => { const c = 0.75; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2; }; // small wind-up, small settle
const hb = $('#hotbar');
SLOTS.forEach((lv, i) => {
  const b = document.createElement('button'); b.className = 'btn'; b.dataset.lv = lv; b.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="nm">' + NAMES[lv] + '</span>'; b.setAttribute('aria-label', 'Floor ' + (i + 1) + ': ' + NAMES[lv]); b.addEventListener('click', () => go(lv)); hb.appendChild(b);
});
function mark() { hb.querySelectorAll('[data-lv]').forEach((b) => b.setAttribute('aria-current', +b.dataset.lv === cur)); if (window.moveLens) moveLens(); }
const GLP = { 5: ['#ffe600', '#e50914'], 4: ['#ff2e93', '#00e5ff'], 3: ['#ffcd75', '#566c86'], 2: ['#efe6cf', '#1a1713'], 1: ['#ff7a3d', '#0b0b0b'], 0: ['#ffffff', '#8fb8ff'] };
function glitchPair(a, b) { if (LEGACY) return; const ga = GLP[Math.round(a)], gb = GLP[b]; if (!ga || !gb) return; post.uniforms.uGA.value.set(ga[0]).lerp(new THREE.Color(gb[0]), 0.5); post.uniforms.uGB.value.set(gb[1]); }
function go(lv) {
  lv = Math.max(0, Math.min(NF - 1, lv)); if (lv === cur && tw >= 1) return;
  from = fy; to = lv; cur = lv; tw = 0; twDur = RM ? 0.001 : Math.min(1.6, 0.55 + Math.abs(to - from) * 0.28); lastStep = Math.round(from);
  $('#dlg').classList.add('off'); closeView(true); closePanel(); closeLB(); closeQZ(); setHot(null); unfocus(); mark(); sfx('whoosh'); setUni(lv); glitchPair(from, lv);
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
  sfx('thud'); burst(UNI[cur]); arriveFx(cur);
  if (stage3.title) stage3.title(d);
  { const at = cur; setTimeout(() => { if (cur === at && tw >= 1 && !vWant) buildShot(['inside', 'thread', 'popup', 'flight', 'orbit', 'sea'][at]); }, 1200); }
  if (!RM && started) { impact = 1; CAM.punch = 1; CAM.sh = 5; SETS[cur].hop.forEach((o) => { const c = o.position; squash(o, 'hop', Math.max(0, Math.round((c.x - c.z) * 1.1)), .8); }); if (SETS[cur].enter) SETS[cur].enter(); }
}
let impact = 0;
/* push in on whatever was tapped, pull back when it closes */
function focusOn(k) { if (RM) return; const v = center(k), b = new THREE.Vector3(CX, cur * PITCH + 0.55, CZ), d = v.sub(b), rt = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2), up = new THREE.Vector3(-camDir.x * camDir.y, 1 - camDir.y * camDir.y, -camDir.z * camDir.y).normalize(), port = (stageEl.clientWidth || 1) < 761; CAM.tz = port ? 1.35 : 1.5; CAM.tox = d.dot(rt) * 0.8; CAM.toy = d.dot(up) * 0.8 - (port ? VH * 0.1 : 0.25); }
function unfocus() { CAM.tz = 1; CAM.tox = CAM.toy = 0; }
/* signature shots: push into the thing you tapped, match-cut to its own stage, and reverse out again */
let view = null, vOn = 0, vT = 0, vWant = 0, vBack = [0, 0]; const vCache = {};
const asp = () => (stageEl.clientWidth || 16) / (stageEl.clientHeight || 9);
const hudEl = $('#shot'), capEl = $('#cap'), fogc = $('#fogc');
const SX = {
  stats: scene.userData.stats, days: SPRINT, sfx: (k) => sfx(k), scene, far, gt: () => SETS[0].live.gt,
  hud(sc, best, st) { hudEl.hidden = st === 'off'; hudEl.dataset.st = st; $('#shs').textContent = st === 'ready' ? 'Flappy flight' : sc + ' / 12'; $('#shh').textContent = st === 'ready' ? (FINE ? 'Click or press Space to flap' : 'Tap to flap') + (best ? ' · Best ' + best : '') : st === 'play' ? '' : 'Best ' + best;
    if (st === 'ready' || st === 'play') hidePanel(); if (st === 'dead' || st === 'win') setTimeout(() => { if (view && view.game && vWant && hudEl.dataset.st === st) openPanel({ k: st === 'win' ? 'SINGULARITY REACHED' : 'BONK', t: st === 'win' ? 'You made it through' : sc + (sc === 1 ? ' gate cleared' : ' gates cleared'), p: 'This is a small tribute to Flappy Bounce, the Android game I built with Gemini inside Android Studio. The real one is live on Google Play.', links: [{ t: 'GET THE REAL GAME', href: PLAY }, { t: 'FLY AGAIN', fn: () => view.reset() }, { t: 'STEP BACK', fn: () => closePanel(true) }] }); }, 900); },
  caption(t) { capEl.textContent = t; capEl.hidden = !t; capEl.classList.remove('go'); void capEl.offsetWidth; capEl.classList.add('go'); }, flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }, pour() { sfx('tick'); },
  fog(on) { fogc.hidden = !on; if (on) { const r = fogc.getBoundingClientRect(); fogc.width = Math.max(1, r.width / 2 | 0); fogc.height = Math.max(1, r.height / 2 | 0); fogT = 0; fogFill(FINE ? .6 : .46); } },
  end() { openPanel({ k: 'ALL SIX FOUND', t: 'One chai, six universes', p: CHAI_SECRET, links: [{ t: 'DOWNLOAD THE POSTER', fn: poster }, { t: 'PLAY IT AGAIN', fn: () => { hidePanel(); view.exit(); view.enter(); } }, { t: 'STEP BACK', fn: () => closePanel(true) }] }); }
};
let fogT = 0; const fogFill = (a) => { const g = fogc.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(236,243,255,' + a + ')'; g.fillRect(0, 0, fogc.width, fogc.height); };
cv.addEventListener('pointermove', (e) => { if (fogc.hidden) return; const r = fogc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * fogc.width, y = (e.clientY - r.top) / r.height * fogc.height, g = fogc.getContext('2d'), q = g.createRadialGradient(x, y, 6, x, y, 46); q.addColorStop(0, 'rgba(0,0,0,.9)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.fillRect(x - 46, y - 46, 92, 92); }, { passive: true });
function buildShot(n) {
  if (vCache[n]) return vCache[n]; let v;
  if (n === 'sea') { v = buildView(); Object.assign(v, { look: 5, bg: '#8fd0f0', U: {}, k: 0, enter() {}, exit() {}, update(dt, px, py) { this.d = this.rest + 1.6 * (1 - this.k); this.smooth(dt); this.place(px, py); } }); }
  else { if (n === 'finale') SX.sky = buildShot('sea').back; v = SHOTS[n](SX); }
  return (vCache[n] = v);
}
function hidePanel() { stageEl.classList.remove('pn'); $('#say').hidden = true; panelState = null; }
function openShot(n, k) {
  if (vWant) return; view = buildShot(n); if (n === 'finale') buildShot('sea').night(night); view.fit(asp()); view.night(night); view.step(N); vWant = 1; vT = 0; setHot(null); document.body.classList.add('viewing'); document.body.dataset.shot = n;
  if (k) { const c = new THREE.Box3(); HOT[k].objs.forEach((o) => c.expandByObject(o)); const v = c.getCenter(new THREE.Vector3()).sub(new THREE.Vector3(CX, cur * PITCH + 0.55, CZ)); vBack = [v.dot(new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2)), v.dot(new THREE.Vector3(-camDir.x * camDir.y, 1 - camDir.y * camDir.y, -camDir.z * camDir.y).normalize())]; } else vBack = [0, 0];
  if (RM) { vOn = 1; view.k = 1; view.enter(); if (view.skip) view.skip(); if (!view.game) for (let i = 0; i < 16; i++) { view.update(.3, 0, 0); view.step(i); } return; }
  CAM.tz = k ? 6.4 : 1.6; [CAM.tox, CAM.toy] = vBack; sfx('whoosh');
}
function endShot() { vOn = 0; view.exit(); document.body.classList.remove('viewing'); delete document.body.dataset.shot; }
function closeView(now) { if (now) { const was = vOn; vWant = 0; if (was) endShot(); vOn = 0; document.body.classList.remove('viewing'); delete document.body.dataset.shot; return; } if (!vWant) return; vWant = 0; vT = 0; if (!FINE) CAM.tx = CAM.ty = 0; if (!vOn) { document.body.classList.remove('viewing'); delete document.body.dataset.shot; return; } if (RM) { endShot(); return; } sfx('whoosh'); }
function tickView(dt) {
  if (!vWant && !vOn) return 0; vT += dt; let g = 0;
  if (vWant && !vOn) { if (vT > 0.62) { vOn = 1; vT = 0; view.k = 0; view.enter(); } g = Math.max(0, vT - 0.42) * 3; }
  else if (vWant) { view.k += (1 - view.k) * (1 - Math.exp(-dt * 3.4)); g = Math.max(0, 0.5 - vT * 2.6); }
  else { view.k = Math.max(0, view.k - dt * 3); g = Math.min(0.6, vT * 2); if (vT > 0.34) { endShot(); CAM.z = 5.4; [CAM.ox, CAM.oy] = vBack; } }
  if (vOn) { view.fit(asp()); view.night(night); view.update(RM && !view.game ? 0 : dt, RM ? 0 : CAM.x, RM ? 0 : CAM.y); if (view.fin) buildShot('sea').night(night); if (view.U.glitch) g = Math.max(g, view.U.glitch); }
  return g;
}
/* case-board steps */
const DAYTXT = ['We start with where you are, and what you want AI to do for you.', 'AI drafts most of the first pass.', 'I challenge that draft and decide what matters.', 'What it is worth, and whether you are ready for it.', 'You get the readout. I review everything before it reaches you.'];
function dayPanel(i) { const T = (x) => x.charAt(0) + x.slice(1).toLowerCase(), l = []; if (i > 0) l.push({ t: 'BACK', fn: () => dayGo(i - 1) }); if (i < 4) l.push({ t: 'FOLLOW THE THREAD', fn: () => dayGo(i + 1) }); else l.push({ t: 'BOOK A CHAI', href: LINKEDIN }, { t: 'STEP BACK', fn: () => closePanel(true) }); return { k: 'AI READINESS SPRINT · DAY ' + (i + 1) + ' OF 5', t: T(SPRINT[i]), p: DAYTXT[i], links: l }; }
function dayGo(i) { if (!view.go) return; i = Math.max(0, Math.min(4, i)); if (i === view.at()) return; view.go(i); sfx('whoosh'); openPanel(dayPanel(i)); if (RM) view.update(9, 0, 0); }
const hint = (a) => (FINE ? a : a.replace('Move your pointer', 'Drag').replace('with your pointer', 'with your finger'));
ACT('p1', () => { openShot('orbit', 'p1'); return { k: 'CHARACTER SELECT', t: isNight() ? 'The night shift' : 'The day shift', p: hint('Same person, different build. Each ring is one stat. Move your pointer to walk around the podium, or switch shifts to change the numbers.'), links: [{ t: 'SWITCH SHIFT', fn: () => toggleNight() }, { t: 'STEP BACK', fn: () => closePanel(true) }] }; });
['c1', 'c2', 'c3'].forEach((k) => { const f = HOT[k].act; HOT[k].act = () => { SETS[3].live.slam(k); if (k === 'c1') setTimeout(() => { if (cur === 3) openShot('flight', 'c1'); }, RM ? 0 : 280); else f(); }; }); HOT.c1.label = 'Flappy Bounce · play it';
const openTaj = () => { openShot('popup', 'f3'); return { k: 'FRAME 04 · POP-UP EDITION', t: PH[3].t, p: hint('My original photo, cut into layers and stood up on the page. Move your pointer to lean around it.'), links: [{ t: 'SEE THE FLAT PHOTO', fn: () => { closePanel(); openLB(3); } }, { t: 'STEP BACK', fn: () => closePanel(true) }] }; };
ACT('f3', openTaj);
ACT('wb', () => { const fresh = !vWant; openShot('thread', 'wb'); return dayPanel(fresh ? 0 : view.at()); });
ACT('glass', () => { openShot('inside', 'glass'); return { k: 'FROM INSIDE THE GLASS', t: 'Have a chai with me', badge: 'Open to Projects', p: hint('Wipe the fog away with your pointer. Then message me and we can set up a 20-minute call.'), links: [{ t: 'MESSAGE ME ON LINKEDIN', href: LINKEDIN }, { t: 'STEP BACK', fn: () => closePanel(true) }] }; });
/* the finale */
function startFinale() { if (vWant || opening) return; closePanel(); closeLB(); closeQZ(); if (stage3.streaks) stage3.streaks(); const w = cur === 0 ? 300 : 2100; if (cur !== 0) go(0); setTimeout(() => { if (cur === 0 && !vWant) { hidePanel(); openShot('finale'); } }, RM ? 200 : w); }
$('#shx').addEventListener('click', () => closePanel(true));
$('#chaiC').addEventListener('click', () => { if (chaiFound.length >= 6) startFinale(); });
function poster() {
  render(true); const W = 1200, H = 1500, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#ffe600'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(229,9,20,.16)'; for (let y = 0; y < H; y += 15) for (let x = (y / 15 % 2) * 7.5; x < W; x += 15) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
  const bx = [50, 260, 1100, 850], sw = cv.width, sh = cv.height, r = Math.max(bx[2] / sw, bx[3] / sh), cw = bx[2] / r, ch = bx[3] / r; g.fillStyle = '#0b0b14'; g.fillRect(bx[0] + 4, bx[1] + 6, bx[2] + 12, bx[3] + 12); g.fillRect(bx[0] - 8, bx[1] - 8, bx[2] + 16, bx[3] + 16); g.imageSmoothingEnabled = r < 1; g.drawImage(cv, (sw - cw) / 2, (sh - ch) * .5, cw, ch, ...bx);
  g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '112px Bangers'; g.lineWidth = 20; g.strokeStyle = '#0b0b14'; g.strokeText('ONE CHAI, SIX UNIVERSES', W / 2, 165, 1100); g.fillStyle = '#ffffff'; g.fillText('ONE CHAI, SIX UNIVERSES', W / 2, 165, 1100); g.fillStyle = '#0b0b14'; g.font = '40px Anton'; const ws = CHAI_SECRET.split(' '); let ln = '', y = 1235; ws.forEach((w) => { if (g.measureText(ln + w).width > 1000) { g.fillText(ln.trim(), W / 2, y); y += 52; ln = ''; } ln += w + ' '; }); g.fillText(ln.trim(), W / 2, y); g.font = '600 28px "Instrument Sans"'; g.fillText('Ashish Kumar · ashishkkumar.github.io', W / 2, 1420);
  c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'one-chai-six-universes.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); sfx('click'); }, 'image/png'); return c;
}
const WX = initWeather({ scene, PITCH, lite: () => TI >= 2 });
let wheelAcc = 0, wheelT = 0;
cv.addEventListener('wheel', (e) => { if (vWant && (view.game || view.fin)) { e.preventDefault(); return; } if (vWant && view.go) { e.preventDefault(); if (performance.now() - wheelT > 700 && Math.abs(e.deltaY) > 8) { wheelT = performance.now(); dayGo(view.at() + (e.deltaY > 0 ? 1 : -1)); } return; } if (tw < 1) { e.preventDefault(); return; } wheelAcc += e.deltaY; if (performance.now() - wheelT > 400) wheelAcc = e.deltaY; wheelT = performance.now(); if (Math.abs(wheelAcc) > 40) { e.preventDefault(); go(cur + (wheelAcc > 0 ? -1 : 1)); wheelAcc = 0; } }, { passive: false });
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return;
  if (vWant && vOn && lbI < 0) { const K = e.key, onBtn = e.target.closest && e.target.closest('button,a'); if (view.press && (K === ' ' || K === 'ArrowUp') && !(onBtn && K === ' ' && !$('#say').hidden)) { e.preventDefault(); if (!e.repeat) view.press(); return; } if (view.go && /^Arrow/.test(K)) { e.preventDefault(); dayGo(view.at() + (K === 'ArrowRight' || K === 'ArrowDown' ? 1 : -1)); return; } if (view.fin && /^Arrow/.test(K)) return; }
  if (lbI >= 0) { if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowLeft') openLB(lbI - 1); else if (e.key === 'ArrowRight') openLB(lbI + 1); return; }
  if (rd) { if (e.key === 'Escape') closeQZ(); else if (rd.mode === 'quiz' && /^[1-4]$/.test(e.key)) rdPick(+e.key - 1); return; }
  if (e.key === 'Escape') { closePanel(true); return; } if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(cur - 1); } else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(cur + 1); } else if (/^[1-6]$/.test(e.key)) go(SLOTS[+e.key - 1]); });
let sy = null; cv.addEventListener('pointerdown', (e) => { sy = e.clientY; }); cv.addEventListener('pointercancel', () => { sy = null; }); cv.addEventListener('pointerup', (e) => { if (vOn) { sy = null; return; } if (sy !== null && Math.abs(e.clientY - sy) > 50 && e.pointerType === 'touch') go(cur + (e.clientY < sy ? -1 : 1)); sy = null; });

/* ---------- cursor system: one 36px footprint, skinned per universe in CSS ---------- */
const CURP = { x: -99, y: -99 }, LOUPE = $('#loupe'), LX = LOUPE && LOUPE.getContext('2d');
function drawLoupe() {
  if (!LX || document.body.dataset.uni !== 'frames' || !curEl.classList.contains('on')) return;
  const r = cv.getBoundingClientRect(), k = cv.width / r.width, z = 2.6, sz = 44 / z;
  try { LX.drawImage(cv, (CURP.x - r.left - sz / 2) * k, (CURP.y - r.top - sz / 2) * k, sz * k, sz * k, 0, 0, 88, 88); } catch (e) {}
}
const curEl = $('#cur'), FINE = matchMedia('(pointer: fine)').matches && !LEGACY;
if (FINE && curEl) {
  document.body.classList.add('mvcur'); let cx0 = 0, cy0 = 0, cq = 0;
  const place = () => { cq = 0; curEl.style.transform = 'translate(' + cx0 + 'px,' + cy0 + 'px)'; };
  cv.addEventListener('pointermove', (e) => { cx0 = CURP.x = e.clientX; cy0 = CURP.y = e.clientY; curEl.classList.add('on'); if (!cq) cq = requestAnimationFrame(place); }, { passive: true });
  cv.addEventListener('pointerleave', () => curEl.classList.remove('on'));
  cv.addEventListener('pointerdown', () => curEl.classList.add('down')); addEventListener('pointerup', () => curEl.classList.remove('down'));
}
/* ---------- hotspots ---------- */
let hovered = null; const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function glow(k, v) { HOT[k].objs.forEach((o) => { if (v) squash(o, 'perk'); else relax(o); o.traverse((m) => { if (m.isMesh && m.material && m.material.emissive) { if (!m.userData.own) { m.material = m.material.clone(); m.userData.own = 1; } m.material.emissive.setHex(v ? 0x3a1a0c : 0); } }); }); }
function center(k) { const b = new THREE.Box3(); HOT[k].objs.forEach((o) => b.expandByObject(o)); return b.getCenter(new THREE.Vector3()).setY(b.max.y); }
function placeTip(k) { const v = center(k).project(camera); const X = Math.min(88, Math.max(12, (v.x * 0.5 + 0.5) * 100)), Y = Math.min(94, Math.max(16, (-v.y * 0.5 + 0.5) * 100)); const t = $('#tip'); t.style.left = X + '%'; t.style.top = Y + '%'; }
function setHot(k) { if (vWant || vOn) k = null; if (hovered === k) return; if (hovered) glow(hovered, 0); hovered = k; const t = $('#tip'); document.body.classList.toggle('ptr-hot', !!k); if (!k) { t.hidden = true; cv.style.cursor = 'crosshair'; return; } glow(k, 1); t.textContent = HOT[k].label; t.hidden = false; cv.style.cursor = 'pointer'; placeTip(k); }
function pick(e) {
  if (tw < 1) return null; const r = cv.getBoundingClientRect(); mv.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mv, camera);
  const list = []; Object.keys(HOT).forEach((k) => { if (HOT[k].level === cur) HOT[k].objs.forEach((o) => o.traverse((m) => { if (m.isMesh && m.layers.mask & 1) list.push(m); })); });
  const h = ray.intersectObjects(list, false); return h.length ? h[0].object.userData.hot : null;
}
function say(k) { HOT[k].objs.forEach((o) => squash(o, 'pop')); SETS[cur].cast.forEach((H) => { if (HOT[k].objs.includes(H.g)) { const nw = performance.now(); clkT = clkT.filter((q) => nw - q < 4000); clkT.push(nw); if (clkT.length > 3) { face(H, 'annoyed', 30); perform(H, H.seated ? 'ponder' : 'think', 26); } else perform(H, H.seated ? 'siphi' : 'wave', 26); } }); if (HOT[k].act) { HOT[k].act(); if (!$('#say').hidden && !vWant) focusOn(k); return; } const el = $('#say'); el.innerHTML = HOT[k].say; el.hidden = false; }
cv.addEventListener('pointermove', (e) => setHot(pick(e))); cv.addEventListener('pointerleave', () => setHot(null)); cv.addEventListener('pointerdown', () => { if (vOn && view.press && vWant) view.press(); });
cv.addEventListener('click', (e) => { if (vWant || vOn) { if (!view.game && !view.fin && !view.go && !view.live) closePanel(); else if (view.skip) view.skip(); return; } const k = pick(e); if (stage3.tap) stage3.tap(e.clientX, e.clientY, cur, !!k); if (k) say(k); else if (panelState) closePanel(); });

/* ---------- controls ---------- */
$('#b2d').addEventListener('click', () => { try { localStorage.setItem('view2d', '1'); } catch (e) {} });
$('#toastx').addEventListener('click', () => { $('#toast').hidden = true; });
$('#bNight').addEventListener('click', toggleNight);
let rainOn = !RM;

/* ---------- quality ---------- */
function toast(msg) { const el = $('#toast'); if (!el) return; el.querySelector('span').textContent = msg; el.hidden = false; setTimeout(() => { if (!el.contains(document.activeElement)) el.hidden = true; }, 12000); }
function setTier(i) {
  if (window.glassLevel) setTimeout(() => { glassLevel(); glassRefresh(); }, 0);
  TI = Math.max(0, Math.min(TIERS.length - 1, i)); PPU = T().ppu; post.uniforms.uStack.value = T().stack; post.uniforms.uLegacy.value = T().legacy; resPending = true; startT = performance.now(); lowN = 0;
  document.body.dataset.tier = TI;
}
function qualityTick(f, t) {
  if (FIXQ || !started || document.hidden || !visible || t - startT < 5000) { lowN = 0; return; }
  lowN = f < (T().fps === 60 ? 30 : 21) ? lowN + 1 : 0; if (lowN < 3) return; lowN = 0;
  if (TI < TIERS.length - 1) setTier(TI + 1);
  else if (!askedLite) { askedLite = true; toast('Running slowly?'); }
}
let rzT = 0; const onRz = () => { if (rzT) return; rzT = requestAnimationFrame(() => { rzT = 0; fitCamera(); resPending = true; }); };
addEventListener('resize', onRz); if (window.visualViewport) visualViewport.addEventListener('resize', onRz);

/* ---------- liquid glass (Glasshouse universe) ---------- */
const SVGNS = 'http://www.w3.org/2000/svg';
const GDEFS = (() => { const sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('width', 0); sv.setAttribute('height', 0); sv.style.position = 'absolute'; sv.setAttribute('aria-hidden', 'true'); const d = document.createElementNS(SVGNS, 'defs'); sv.appendChild(d); document.body.appendChild(sv); return d; })();
const CHROMIUM = /Chrome|Chromium|Edg\//.test(navigator.userAgent) && !/OPR|Firefox/.test(navigator.userAgent) && !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'url(#a)'));
const RTRANS = matchMedia('(prefers-reduced-transparency: reduce)').matches;
const GP = { ref: 46, ca: 5 }; let GL = 0, gidc = 0, glassed = false;
function glassLevel() { GL = RTRANS || TI >= 3 ? 0 : (CHROMIUM && FINE && TI <= 1 ? 2 : 1); document.body.dataset.glass = GL; }
function sdf(x, y, w, h, r) { const qx = Math.abs(x - w / 2) - (w / 2 - r), qy = Math.abs(y - h / 2) - (h / 2 - r); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; }
function dispMap(w, h, r, bezel, mode) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h), D = d.data;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    let R = 128, G = 128;
    if (mode === 'lens') { const dx = (X - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2), rr = Math.hypot(dx, dy); if (rr < 1) { const k = 0.5 * (1 + Math.pow(rr, 5) * 1.2); R = 128 - dx * 127 * k; G = 128 - dy * 127 * k; } }
    else { const sd = sdf(X + 0.5, y + 0.5, w, h, r), dist = -sd; if (dist >= 0 && dist < bezel) { const t = dist / bezel, mag = Math.pow(1 - t, 2.4); let nx = sdf(X + 1.5, y + 0.5, w, h, r) - sdf(X - 0.5, y + 0.5, w, h, r), ny = sdf(X + 0.5, y + 1.5, w, h, r) - sdf(X + 0.5, y - 0.5, w, h, r); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; R = 128 + nx * mag * 127; G = 128 + ny * mag * 127; } }
    const i = (y * w + X) * 4; D[i] = R; D[i + 1] = G; D[i + 2] = 128; D[i + 3] = 255;
  }
  x.putImageData(d, 0, 0); return c.toDataURL();
}
function applyGlass(el, mode) {
  const refr = el.dataset.refr === '1', w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (w < 8 || h < 8) return;
  const key = w + 'x' + h + '|' + GL + '|' + (refr ? 1 : 0) + '|' + (mode || ''); if (el._gk === key) return; el._gk = key;
  el.classList.toggle('g-flat', GL === 0);
  if (GL < 2 || !refr) { el.style.removeProperty('backdrop-filter'); el.style.removeProperty('-webkit-backdrop-filter'); return; }
  const r = mode === 'lens' ? w / 2 : Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 24, h / 2, w / 2), bezel = mode === 'lens' ? w / 2 : Math.min(r * 1.1, 28), sc = GP.ref * (mode === 'lens' ? 0.5 : 1), ca = GP.ca / 100;
  const id = 'lg' + (el._gid || (el._gid = ++gidc)), old = document.getElementById(id); if (old) old.remove();
  const f = document.createElementNS(SVGNS, 'filter'); f.setAttribute('id', id); f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', w); f.setAttribute('height', h); f.setAttribute('color-interpolation-filters', 'sRGB');
  const dm = (sv, res) => '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + sv + '" xChannelSelector="R" yChannelSelector="G" result="' + res + '"/>';
  f.innerHTML = '<feImage href="' + dispMap(w, h, r, bezel, mode) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="m"/>' +
    dm(sc, 'd1') + '<feColorMatrix in="d1" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>' +
    dm(sc * (1 - ca), 'd2') + '<feColorMatrix in="d2" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>' +
    dm(sc * (1 - ca * 2), 'd3') + '<feColorMatrix in="d3" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>' +
    '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>';
  GDEFS.appendChild(f); const v = 'blur(' + (mode === 'lens' ? 0 : 1) + 'px) url(#' + id + ') saturate(1.45) brightness(1.08)'; el.style.backdropFilter = v; el.style.webkitBackdropFilter = v;
}
const GSEL = '.dlg,.dlg .btn,.tip,#ctoast,.brand,.tools .btn,#hotbar .btn,#hotbar .lens,#cur i';
function glassEls() { return document.querySelectorAll(GSEL); }
function glassRefresh() { if (!glassed) return; moveLens(); clearTimeout(glassRefresh.t); glassRefresh.t = setTimeout(moveLens, 260); glassEls().forEach((e) => { e._gk = null; applyGlass(e, e.id === 'curi' || e.parentNode.id === 'cur' ? 'lens' : ''); }); }
function glassOn(on) {
  if (LEGACY) return;
  glassLevel();
  if (on === glassed) { if (on) glassRefresh(); return; } glassed = on;
  glassEls().forEach((e) => {
    e.classList.toggle('glassy', on); e.classList.toggle('nosheen', !!e.closest && !!e.closest('#hotbar'));
    if (on) { e.dataset.refr = (e.classList.contains('dlg') || e.classList.contains('lens') || e.parentNode.id === 'cur') ? '1' : '0'; } else { e.classList.remove('g-flat'); e.style.removeProperty('backdrop-filter'); e.style.removeProperty('-webkit-backdrop-filter'); e._gk = null; }
  });
  if (on) requestAnimationFrame(glassRefresh);
}
const hbLens = document.createElement('span'); hbLens.className = 'lens'; hbLens.setAttribute('aria-hidden', 'true'); hb.appendChild(hbLens);
function moveLens() { const a = hb.querySelector('[aria-current=true]'); if (!a) return; hbLens.style.transform = 'translateY(' + a.offsetTop + 'px)'; hbLens.style.width = a.offsetWidth + 'px'; hbLens.style.height = a.offsetHeight + 'px'; }
let gRaf = 0;
addEventListener('pointermove', (e) => { if (!glassed || gRaf) return; gRaf = requestAnimationFrame(() => { gRaf = 0; glassEls().forEach((el) => { if (el.parentNode.id === 'cur') return; const r = el.getBoundingClientRect(); if (!r.width) return; el.style.setProperty('--px', ((e.clientX - r.left) / r.width * 100) + '%'); el.style.setProperty('--py', ((e.clientY - r.top) / r.height * 100) + '%'); el.style.setProperty('--la', (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90) + 'deg'); }); }); }, { passive: true });
{ const rz = new ResizeObserver(() => { if (glassed) { clearTimeout(rz.t); rz.t = setTimeout(() => { moveLens(); glassRefresh(); }, 120); } }); rz.observe($('#dlg')); addEventListener('resize', () => { moveLens(); }); }
glassLevel(); window.glassOn = glassOn; window.glassLevel = glassLevel; window.glassRefresh = glassRefresh; window.moveLens = moveLens; moveLens();
/* ---------- loop ---------- */
function applyFloors() {
  for (let k = 0; k < NF; k++) {
    const d = k - fy, g = FL[k];
    g.visible = d < 0.999; g.position.y = k * PITCH + (d > 0 ? Math.min(1, d) * LIFT : 0);
  }
}
let last = 0, frames = 0, fpsT = 0, running = true, visible = true, started = false, startT = 0, lowN = 0, askedLite = false, clk = 0, N = 0, opening = 0;
Object.assign(stage3, initFx({ $, RM, FINE, LEGACY, UNI, NAMES, camera, cv, PITCH, state: () => ({ cur, tw, idle: $('#say').hidden && lbI < 0 && !rd }), THREE }));
let hovN = 0, hovH = null, clkT = [];
/* the drawing clock: everything with a performance in it is redrawn 12 times a second */
function drawing() {
  N++; tickSquash(); const act = (k) => { const st = SETS[k]; if (!st) return; st.step.forEach((f) => f(N)); st.cast.forEach((H) => { if (!H.script || H === st.live.det) return; tickActor(H); }); };
  const a = Math.round(fy); for (let k = a - 2; k <= a; k++) if (k >= 0 && FL[k].visible) act(k);
  if (tw >= 1) SETS[cur].cast.forEach((H) => { const y = Math.PI / 4 + CAM.x * 0.9 - H.g.rotation.y, w = Math.atan2(Math.sin(y), Math.cos(y)); H.tgtLook = hovered && HOT[hovered].objs.includes(H.g) ? Math.max(-1.1, Math.min(1.1, w)) : Math.abs(w) < 1.2 ? w * 0.45 : 0; });
  if (hovered) { const H = SETS[cur].cast.find((q) => HOT[hovered] && HOT[hovered].objs.includes(q.g)); if (H) { hovN++; H.mood = hovN < 6 ? 'surprised' : hovN < 44 ? 'happy' : 'worried'; if (hovH && hovH !== H) hovH.mood = null; hovH = H; } } else { hovN = 0; if (hovH) { hovH.mood = null; hovH = null; } }
  if (tw < 1) WX.gust(0.25); WX.step(N, cur, !RM && !vOn && tw >= 1 && !opening, night < 0.4, CAM.x * VW / 2);
  if (!fogc.hidden && ++fogT % 5 === 0) fogFill(.012);
  WD.step(N, cur); if (vOn) view.step(N); if (stage3.step) stage3.step(N);
  if (hovered && !HOT[hovered]) hovered = null;
}
/* reduced motion: one held pose per floor, refreshed when something changes */
function holdPoses() { for (let i = 0; i < 14; i++) { N++; SETS.forEach((st) => { st.step.forEach((f) => f(N)); st.cast.forEach((H) => { if (H.script && H !== st.live.det) tickActor(H); }); }); WD.step(N, cur); } }
function tick(t, dt) {
  clk += dt; let fresh = false; if (clk >= 1 / 12) { clk = Math.min(clk - 1 / 12, 1 / 12); fresh = true; if (!RM) drawing(); else if (N === 0) holdPoses(); if (impact === 1) impact = 2; else if (impact === 2) impact = 0; if (CAM.sh > 0) CAM.sh--; }
  if (tw < 1) {
    tw = Math.min(1, tw + dt / twDur); fy = from + (to - from) * (opening ? tw * tw * (3 - 2 * tw) : ease(tw));
    const r = Math.max(0, Math.min(NF - 1, Math.round(fy))); if (r !== lastStep) { lastStep = r; sfx('tick'); if (opening) { setUni(r); if (stage3.card) stage3.card(r); } }
    if (tw >= 1) { fy = to; if (opening) { opening = 0; document.body.classList.remove('opening'); if (stage3.card) stage3.card(-1); setUni(cur); } arrive(); }
  }
  const U = post.uniforms, mv2 = Math.sin(Math.PI * tw); U.uGlitch.value = window.__glitch !== undefined ? window.__glitch : (RM || tw >= 1 ? 0 : mv2 * (opening ? 0.35 : 0.8)); const vg = tickView(dt); if (vg) U.uGlitch.value = vg; U.uSpd.value = RM || tw >= 1 ? 0 : mv2 * (opening ? 1 : 0.9) * Math.sign(to - from); U.uImp.value = impact === 2 ? 1 : 0;
  rainFloor = Math.max(0, Math.min(NF - 1, Math.round(fy)));
  applyFloors();
  const q = 1 - Math.exp(-dt * 7), q2 = 1 - Math.exp(-dt * 4); CAM.x += (CAM.tx - CAM.x) * q2; CAM.y += (CAM.ty - CAM.y) * q2; CAM.z += (CAM.tz - CAM.z) * q; CAM.ox += (CAM.tox - CAM.ox) * q; CAM.oy += (CAM.toy - CAM.oy) * q; CAM.punch *= Math.exp(-dt * 7);
  const px = RM ? 0 : CAM.x, py = RM ? 0 : CAM.y, az = AZ + px * 0.075, el = EL + py * 0.045, dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)), rt = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = new THREE.Vector3().crossVectors(dir, rt), shx = CAM.sh > 0 ? (N % 2 ? 1 : -1) * 0.012 * CAM.sh : 0;
  const yc = fy * PITCH + 0.55; tgt.set(CX, yc, CZ).addScaledVector(rt, CAM.ox + shx).addScaledVector(up, CAM.oy + shx * 0.6);
  farTgt.set(CX, 8.55 + KP * (yc - 8.55), CZ).addScaledVector(rt, CAM.ox * 0.25 - px * 0.35).addScaledVector(up, CAM.oy * 0.25 + py * 0.12); farCam.position.copy(farTgt).addScaledVector(camDir, DIST); farCam.lookAt(farTgt); farCam.zoom = 1 + (CAM.z - 1) * 0.35; farCam.updateProjectionMatrix(); farCam.updateMatrixWorld();
  camera.position.copy(tgt).addScaledVector(dir, DIST); camera.lookAt(tgt); camera.zoom = CAM.z * (1 + CAM.punch * 0.05 - (RM || tw >= 1 ? 0 : mv2 * 0.1)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sun.position.set(CX + 9, yc + 15, CZ + 8); sun.target.position.set(CX, yc, CZ); sun.target.updateMatrixWorld();
  lampL.position.set(CX, yc + 0.9, CZ + 0.5); beaconL.position.copy(scene.userData.beaconPos).add(new THREE.Vector3(0.3, 0, 0.4)); beaconL.position.y += FL[5].position.y - 5 * PITCH;
  if (!RM && night > 0.95 && nightT === 1 && !document.hidden) { if (FLASH.next === 0) FLASH.next = t + 9000 + Math.random() * 12000; if (FLASH.t0 < 0 && t > FLASH.next) { FLASH.t0 = t; setTimeout(() => { sfx('thunder'); if (cur === 5) SETS[5].live.scare(); }, 450 + Math.random() * 900); } }
  if (FLASH.t0 >= 0) { const e = t - FLASH.t0; FLASH.v = e < 70 ? 1 : e < 130 ? 0.1 : e < 210 ? 0.85 : e < 520 ? 0.85 * (1 - (e - 210) / 310) : 0; if (e > 520) { FLASH.t0 = -1; FLASH.v = 0; FLASH.next = t + 14000 + Math.random() * 26000; } applyDN(); }
  if (Math.abs(night - nightT) > 0.001 || (night > 0.45 && night < 0.65)) { night += Math.sign(nightT - night) * Math.min(Math.abs(nightT - night), dt / 2.4); applyDN(); fresh = true; }
  const now = new Date(), [hm, hh] = scene.userData.clock; hm.rotation.z = -(now.getMinutes() / 60) * Math.PI * 2; hh.rotation.z = -((now.getHours() % 12) / 12 + now.getMinutes() / 720) * Math.PI * 2;
  scene.userData.beacon.material.color.set(N % 16 < 8 ? '#ff7a3d' : '#ffe08a');
  if (!RM) WD.smooth(dt);
  rain.visible = rainOn && night > 0.35; if (rain.visible) stepRain(dt, yc);
  { const want = tw < 1 || opening || vWant || lbI >= 0 || rd ? 0 : $('#say').hidden ? 1 : 0.35; glowA += (want - glowA) * (1 - Math.exp(-dt * 4)); }
  if (hovered) placeTip(hovered);
  if (stage3.frame) stage3.frame();
  if (resPending) { resPending = false; fresh = true; try { mkTargets(); } catch (e) { console.error(e); } }
  render(fresh || tw < 1); drawLoupe();
}
function frame(t) {
  if (!STILL) requestAnimationFrame(frame); if (!running || !visible) return;
  const gap = 1000 / (T().fps || 30); if (t - last < gap - 4) return; const dt = Math.min(0.1, (t - last) / 1000); last = t;
  tick(t, dt); boot(t);
  frames++; if (t - fpsT > 1000) { const f = frames * 1000 / (t - fpsT); if (DEBUG) { $('#fps').hidden = false; $('#fps').textContent = Math.round(f) + ' fps · ' + WH()[0] + '×' + WH()[1] + ' · ' + renderer.info.render.calls; } frames = 0; fpsT = t; qualityTick(f, t); }
}
/* cold open: one take from the street to the roof, through all six universes. Once per visit, any input skips it. */
const STILL = /[?&]still/.test(location.search);
function boot(t) {
  if (started) return; started = true; startT = t; window.__stage && __stage('first frame drawn'); bootP(100, 'Ready'); const L = $('#load'); L.classList.add('done'); setTimeout(() => { L.hidden = true; }, 600);
  let seen = false; try { seen = sessionStorage.getItem('mv.open') === '1'; sessionStorage.setItem('mv.open', '1'); } catch (e) {}
  if (RM || LEGACY || (seen && !/[?&]open/.test(location.search)) || (FIXQ && !/[?&]open/.test(location.search))) { arrive(); mark(); return; }
  opening = 1; document.body.classList.add('opening'); from = fy = 0; to = 5; cur = 5; tw = 0; twDur = 4.6; lastStep = -1; setUni(0); mark();
  const skip = () => { if (opening) { tw = Math.max(tw, 0.985); } ['pointerdown', 'keydown', 'wheel'].forEach((ev) => removeEventListener(ev, skip)); }; ['pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, skip, { passive: true }));
}
document.addEventListener('visibilitychange', () => { running = !document.hidden; });
if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
if (DEBUG || FIXQ) window.__tower = { flash: FLASH, rt: () => tc, renderer, post, scene, far, WD, SETS, HOT, CAM, say, shot: () => view, poster, startFinale, WX, setHot, step: (ms, n = 1) => { for (let i = 0; i < n; i++) { last += ms; tick(last, ms / 1000); if (!started) boot(last); } }, farCam, camera, ndc: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [+v.x.toFixed(2), +v.y.toFixed(2)]; }, put: (n, x, z, o) => put(n, FL[5], x, z, o), go, set: (n) => { nightT = night = n; applyDN(); }, hot: (k) => { const v = center(k).project(camera); return [v.x, v.y]; }, state: () => ({ cur, fy, tw, TI }), setTier, tiers: TIERS.length, burst: () => burst(UNI[cur]) };
cv.addEventListener('webglcontextlost', (e) => e.preventDefault());
cv.addEventListener('webglcontextrestored', () => { resPending = true; });
setUni(cur); document.body.dataset.tier = TI; moveLens(); chaiUI(false);
if ($('#chaiC')) $('#chaiC').addEventListener('click', () => { if (chaiFound.length >= 6) return; const t = $('#ctoast'); t.textContent = chaiFound.length >= 6 ? 'All six found. ' + CHAI_SECRET : 'Each universe hides one chai cup. Found ' + chaiFound.length + ' of 6.'; t.hidden = false; clearTimeout(chaiUI.t); chaiUI.t = setTimeout(() => { t.hidden = true; }, 4200); });
requestAnimationFrame(frame);
