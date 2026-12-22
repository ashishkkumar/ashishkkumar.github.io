/* Modelling + acting kit. Every prop is built from primitives and baked into one vertex-coloured mesh,
   every character is a two-segment rig posed at 12 fps ("on twos") while the camera runs smooth. */
import * as THREE from 'three';
import { mergeBufferGeometries } from './jsm/utils/BufferGeometryUtils.js';

const gd = new Uint8Array([60, 60, 60, 255, 130, 130, 130, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
const grad = new THREE.DataTexture(gd, 4, 1, THREE.RGBAFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const TOON = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
const FLAT = new THREE.MeshBasicMaterial({ vertexColors: true });
export const FXL = 1; // layer for see-through things: they colour the frame but never draw ink lines
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Prop {
  constructor() { this.parts = []; }
  geo(g, hex, x = 0, y = 0, z = 0, r = [0, 0, 0], s = [1, 1, 1]) {
    if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _s.set(s[0], s[1], s[2])));
    const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(hex); for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.parts.push(g); return this;
  }
  b(w, h, d, hex, x, y, z, r) { return this.geo(new THREE.BoxGeometry(w, h, d), hex, x, y, z, r); }
  c(rt, rb, h, hex, x, y, z, r, seg = 12) { return this.geo(new THREE.CylinderGeometry(rt, rb, h, seg), hex, x, y, z, r); }
  s(rad, hex, x, y, z, sc, det = 1) { return this.geo(new THREE.IcosahedronGeometry(rad, det), hex, x, y, z, [0, 0, 0], sc); }
  t(rad, tube, hex, x, y, z, r, arc = Math.PI * 2, seg = 14) { return this.geo(new THREE.TorusGeometry(rad, tube, 5, seg, arc), hex, x, y, z, r); }
  /* extruded outline: pts in x/y, depth along z */
  x(pts, d, hex, x, y, z, r) { const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); return this.geo(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), hex, x, y, z, r); }
  /* bar between two points */
  l(a, b, w, hex) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), n = d.length(); const g = new THREE.BoxGeometry(w, n, w).toNonIndexed(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const c = A.add(B).multiplyScalar(.5); return this.geo(g, hex, c.x, c.y, c.z); }
  mesh(parent, o = {}) {
    const g = mergeBufferGeometries(this.parts, false); this.parts = [];
    let mat = o.flat ? FLAT : TOON;
    if (o.op !== undefined) { mat = mat.clone(); mat.transparent = true; mat.opacity = o.op; mat.depthWrite = !!o.dw; if (o.add) mat.blending = THREE.AdditiveBlending; if (o.dbl) mat.side = THREE.DoubleSide; }
    else if (o.own) mat = mat.clone();
    const m = new THREE.Mesh(g, mat); m.castShadow = !o.flat && !o.nc && o.op === undefined; m.receiveShadow = !o.flat;
    if (o.fx) m.layers.set(FXL); m.position.set(o.x || 0, o.y || 0, o.z || 0); if (o.ry) m.rotation.y = o.ry; if (o.s) m.scale.setScalar(o.s);
    if (parent) parent.add(m); return m;
  }
}
export const P = () => new Prop();

export function canvasTex(w, h, fn, smooth) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (fn) fn(g, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.g = g; t.w = w; t.h = h; return t;
}
export function card(w, h, tex, x, y, z, ry, parent, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.tr, side: o.dbl ? THREE.DoubleSide : THREE.FrontSide, alphaTest: o.at || 0 }));
  m.position.set(x, y, z); m.rotation.y = ry || 0; if (o.fx) m.layers.set(FXL); if (parent) parent.add(m); return m;
}

/* ---------- 5×7 block letters, for signs you can walk around ---------- */
const FONT = { A: '0111010001100011111110001', B: '1111010001111101000111110', C: '0111110000100001000001111', D: '1111010001100011000111110', E: '1111110000111101000011111', H: '1000110001111111000110001', I: '1111100100001000010011111', M: '1000111011101011000110001', N: '1000111001101011001110001', O: '0111010001100011000101110', U: '1000110001100011000101110', K: '1000110010111001001010001', S: '0111110000011100000111110', T: '1111100100001000010000100', R: '1111010001111101001010001', P: '1111010001111101000010000', L: '1000010000100001000011111', Y: '1000101010001000010000100', G: '0111110000100111000101111', 1: '0010001100001000010001110', ' ': '0000000000000000000000000' };
export function letters(txt, cell, depth) { // returns [Prop per letter]
  return [...txt].map((ch, li) => { const p = P(), f = FONT[ch] || FONT[' ']; let any = false; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (f[r * 5 + c] === '1') { any = true; p.b(cell * 1.02, cell * 1.02, depth, '#ffffff', (li * 6 + c) * cell, (4 - r) * cell, 0); } return any ? p : null; });
}

/* ---------- cast ---------- */
const J = ['root', 'torso', 'head', 'aL', 'aR', 'eL', 'eR', 'lL', 'lR', 'kL', 'kR'];
export function human(o) {
  const g = new THREE.Group(), j = {}; J.forEach((k) => { j[k] = new THREE.Group(); });
  const sk = o.skin, sh = (h, k) => '#' + new THREE.Color(h).multiplyScalar(k).getHexString();
  g.add(j.root); j.root.add(j.torso, j.lL, j.lR); j.torso.add(j.head, j.aL, j.aR); j.aL.add(j.eL); j.aR.add(j.eR); j.lL.add(j.kL); j.lR.add(j.kR);
  j.lL.position.set(.2, 1, 0); j.lR.position.set(-.2, 1, 0); j.torso.position.set(0, .98, 0); j.head.position.set(0, .98, 0); j.aL.position.set(.47, .8, 0); j.aR.position.set(-.47, .8, 0);
  [j.eL, j.eR].forEach((e) => { e.position.y = -.42; }); [j.kL, j.kR].forEach((e) => { e.position.y = -.5; });
  [j.lL, j.lR].forEach((l) => P().b(.36, .56, .38, o.pants, 0, -.25, 0).mesh(l));
  [j.kL, j.kR].forEach((l) => P().b(.32, .42, .34, o.pants, 0, -.18, 0).b(.36, .06, .38, sh(o.pants, .7), 0, -.36, 0).b(.36, .13, .56, o.shoes || '#f3f4f5', 0, -.44, .08).b(.38, .05, .58, sh(o.shoes || '#f3f4f5', .55), 0, -.49, .08).mesh(l));
  const t = P().b(.84, .86, .5, o.top, 0, .48, 0).b(.86, .12, .52, sh(o.top, .72), 0, .06, 0);
  if (o.hood) t.b(.66, .3, .26, sh(o.top, .8), 0, .86, -.26).b(.4, .24, .03, sh(o.top, .78), 0, .28, .26).b(.03, .26, .03, '#f3f4f5', -.1, .72, .27).b(.03, .22, .03, '#f3f4f5', .1, .74, .27);
  if (o.shirt) t.b(.26, .56, .03, o.shirt, 0, .62, .255).b(.1, .46, .04, o.tie || o.shirt, 0, .6, .27).b(.16, .5, .04, sh(o.top, .75), -.2, .66, .26, [0, 0, .22]).b(.16, .5, .04, sh(o.top, .75), .2, .66, .26, [0, 0, -.22]);
  if (o.apron) t.b(.66, .74, .03, o.apron, 0, .36, .265).b(.3, .2, .035, sh(o.apron, .8), 0, .3, .28);
  if (o.stripe) t.b(.86, .14, .52, o.stripe, 0, .56, 0);
  if (o.strap) t.b(.1, 1.0, .53, o.strap, 0, .5, 0, [0, 0, .62]);
  if (o.scarf) t.b(.62, .16, .6, o.scarf, 0, .92, 0).b(.16, .5, .05, sh(o.scarf, .85), .18, .66, .28);
  t.mesh(j.torso);
  [j.aL, j.aR].forEach((a) => P().b(.27, .5, .32, o.top, 0, -.18, 0).mesh(a));
  [j.eL, j.eR].forEach((a) => { const p = P(); if (o.short) p.b(.22, .34, .25, sk, 0, -.15, 0); else p.b(.25, .34, .29, o.top, 0, -.15, 0).b(.27, .07, .31, sh(o.top, .72), 0, -.3, 0); p.b(.22, .2, .24, sk, 0, -.42, .01).mesh(a); });
  const hd = P().b(.72, .7, .68, sk, 0, .4, 0).b(.1, .14, .1, sh(sk, .85), 0, .34, .37).b(.08, .16, .16, sh(sk, .88), .38, .36, 0).b(.08, .16, .16, sh(sk, .88), -.38, .36, 0);
  const hr = o.hair;
  if (o.style === 'sweep') hd.b(.8, .22, .8, hr, 0, .8, -.04).b(.8, .5, .18, hr, 0, .58, -.36).b(.1, .3, .5, hr, .38, .62, -.12).b(.1, .3, .5, hr, -.38, .62, -.12).b(.6, .2, .2, hr, -.08, .86, .34, [.3, 0, .16]).b(.3, .18, .26, hr, .24, .94, .18, [0, .3, -.2]).b(.3, .16, .3, hr, -.2, .97, .02, [0, -.2, .15]);
  if (o.style === 'crop') hd.b(.78, .18, .76, hr, 0, .8, -.02).b(.78, .34, .12, hr, 0, .62, -.35);
  if (o.style === 'bob') hd.b(.84, .22, .8, hr, 0, .8, -.02).b(.84, .66, .2, hr, 0, .5, -.34).b(.14, .6, .5, hr, .4, .5, -.1).b(.14, .6, .5, hr, -.4, .5, -.1).b(.74, .16, .12, hr, 0, .72, .34);
  if (o.style === 'bun') hd.b(.78, .2, .76, hr, 0, .8, -.02).b(.78, .4, .14, hr, 0, .6, -.34).s(.22, hr, 0, 1.02, -.2);
  if (o.hat === 'fedora') hd.c(.62, .66, .06, o.hatc, 0, .78, 0, undefined, 14).c(.36, .42, .36, o.hatc, 0, .97, 0, undefined, 12).c(.43, .43, .08, sh(o.hatc, .5), 0, .85, 0, undefined, 12);
  if (o.hat === 'cap') hd.b(.8, .24, .78, o.hatc, 0, .82, 0).b(.62, .06, .36, sh(o.hatc, .8), 0, .74, .5);
  if (o.hat === 'topi') hd.c(.36, .42, .28, o.hatc, 0, .88, 0, undefined, 12);
  if (o.phones) hd.t(.44, .05, o.phones, 0, .5, -.02, [0, 0, 0], Math.PI, 10).c(.17, .17, .12, o.phones, .44, .42, -.02, [0, 0, Math.PI / 2]).c(.17, .17, .12, o.phones, -.44, .42, -.02, [0, 0, Math.PI / 2]);
  if (o.beard) hd.b(.74, .2, .1, hr, 0, .14, .32).b(.1, .3, .5, hr, .34, .2, .08).b(.1, .3, .5, hr, -.34, .2, .08);
  if (o.tache) hd.b(.34, .08, .06, hr, 0, .24, .36);
  hd.mesh(j.head);
  /* a face is five swappable drawings of a mouth, two eyes with moving pupils, and brows that do most of the acting */
  const fs = o.face || 'comic', F = { L: new THREE.Group(), R: new THREE.Group(), bL: new THREE.Group(), bR: new THREE.Group(), m: {} }, bc = fs === 'led' ? '#ffffff' : hr || '#2a1a14';
  [[F.L, -.17], [F.R, .17]].forEach(([e, x]) => { e.position.set(x, .46, .35); j.head.add(e); const pu = new THREE.Group(); e.add(pu);
    if (fs === 'led') P().b(.2, .15, .02, '#eaffff', 0, 0, 0).mesh(e, { flat: 1 });
    else if (fs === 'pix') P().b(.13, .15, .03, '#12161a', 0, 0, 0).b(.05, .05, .035, '#ffffff', .03, .04, .002).mesh(pu, { flat: 1 });
    else { P().b(.155, .18, .02, '#ffffff', 0, 0, 0).mesh(e, { flat: 1 }); P().b(.08, .115, .02, '#14101c', 0, 0, .008).b(.03, .035, .02, '#ffffff', .018, .03, .012).mesh(pu, { flat: 1 }); } e.userData.pu = pu; });
  [[F.bL, -.17], [F.bR, .17]].forEach(([e, x]) => { e.position.set(x, .62, .36); j.head.add(e); P().b(.21, .05, .04, bc, 0, 0, 0).mesh(e); });
  const mk = (k, f) => { const p = P(); f(p); const m = p.mesh(j.head, { flat: 1 }); m.position.set(0, .19, .35); m.visible = k === 'line'; F.m[k] = m; };
  mk('line', (p) => p.b(.17, .04, .03, '#5a1f1a', 0, 0, 0)); mk('smile', (p) => p.b(.16, .04, .03, '#5a1f1a', 0, -.02, 0).b(.05, .05, .03, '#5a1f1a', -.1, .01, 0).b(.05, .05, .03, '#5a1f1a', .1, .01, 0)); mk('open', (p) => p.b(.26, .14, .03, '#4a1216', 0, -.01, 0).b(.24, .045, .035, '#ffffff', 0, .04, 0).b(.14, .04, .036, '#ff7a86', 0, -.055, 0)); mk('o', (p) => p.b(.12, .14, .03, '#4a1216', 0, -.01, 0)); mk('frown', (p) => p.b(.15, .04, .03, '#5a1f1a', 0, .015, 0).b(.05, .05, .03, '#5a1f1a', -.095, -.015, 0).b(.05, .05, .03, '#5a1f1a', .095, -.015, 0)); mk('smirk', (p) => p.b(.14, .04, .03, '#5a1f1a', 0, 0, 0).b(.05, .05, .03, '#5a1f1a', .08, .03, 0));
  if (o.glasses) { const p = P(), g1 = o.glasses; [-.17, .17].forEach((x) => p.b(.29, .04, .05, g1, x, .59, .39).b(.27, .035, .05, g1, x, .325, .39).b(.04, .28, .05, g1, x - .14, .46, .39).b(.04, .28, .05, g1, x + .14, .46, .39)); p.b(.08, .04, .05, g1, 0, .5, .39).b(.03, .045, .42, g1, .37, .52, .2).b(.03, .045, .42, g1, -.37, .52, .2).mesh(j.head, { nc: 1 }); }
  const S = o.s || .3; g.scale.setScalar(S);
  const H = { g, j, F, S, mood: null, fx: null, cur: {}, tgtLook: 0, lookY: 0, bl: 20 + Math.random() * 40 | 0, script: null, si: 0, sn: 0, over: null, base: 0, hold: {} };
  J.forEach((k) => { H.cur[k] = [0, 0, 0]; }); H.cur.y = 0;
  g.traverse((m) => { if (m.isMesh) m.userData.live = 1; });
  return H;
}
/* things to hold: parented to a forearm */
export function hold(H, arm, prop, x = 0, y = -.55, z = .12, r = [0, 0, 0]) { prop.position.set(x, y, z); prop.rotation.set(...r); prop.scale.multiplyScalar(1 / H.S); H.j[arm].add(prop); return prop; }

const sn = Math.sin, alt = (n, p) => (Math.floor(n / p) % 2 ? 1 : -1);
export const POSE = {
  stand: (n) => ({ torso: [0, 0, sn(n * .26) * .02], aL: [sn(n * .26) * .05, 0, .1], aR: [-sn(n * .26) * .05, 0, -.1], eL: [-.15, 0, 0], eR: [-.15, 0, 0], y: Math.abs(sn(n * .26)) * .03 }),
  lean: (n) => ({ torso: [0, .1, -.08], lL: [0, 0, .12], aL: [.1, 0, .5], eL: [-.3, 0, -1.2], aR: [0, 0, -.1], eR: [-.2, 0, 0], y: Math.abs(sn(n * .26)) * .025 }),
  type: (n) => ({ sit: 1, torso: [.1, 0, 0], head: [.12, sn(n * .11) * .12, 0], aL: [-.75 + alt(n, 1) * .07, -.12, 0], aR: [-.75 - alt(n, 1) * .07, .12, 0], eL: [-.75 - alt(n, 1) * .12, 0, 0], eR: [-.75 + alt(n, 1) * .12, 0, 0] }),
  ponder: (n) => ({ sit: 1, torso: [-.14, 0, .05], head: [-.18, .22, .08], aL: [-.35, 0, .1], eL: [-1.1, 0, -.5], aR: [-1.0, .2, .1], eR: [-1.9 + sn(n * .8) * .06, 0, 0] }),
  stretch: (n) => ({ sit: 1, torso: [-.24, 0, sn(n * .4) * .05], head: [-.35, 0, 0], aL: [-2.9, 0, .35], aR: [-2.9, 0, -.35], eL: [-.3, 0, 0], eR: [-.3, 0, 0], y: .04 }),
  siphi: (n) => ({ sit: 1, torso: [0, -.55, 0], head: [0, -.75, sn(n * .5) * .06], aL: [-.5, 0, .1], eL: [-.7, 0, 0], aR: [-2.5, 0, -.5], eR: [-.45, 0, alt(n, 2) * .42] }),
  wave: (n) => ({ torso: [0, 0, .06], head: [0, 0, alt(n, 3) * .08], aL: [0, 0, .14], eL: [-.2, 0, 0], aR: [-2.6, 0, -.45], eR: [-.4, 0, alt(n, 2) * .5], y: alt(n, 3) > 0 ? .05 : 0 }),
  point: (n) => ({ torso: [0, .18, 0], head: [-.08, .25, 0], aL: [0, 0, .5], eL: [-.3, 0, -1.2], aR: [-1.75 + alt(n, 3) * .1, 0, -.1], eR: [-.12, 0, 0] }),
  think: (n) => ({ torso: [.04, 0, 0], head: [.1, sn(n * .1) * .35, .06], aL: [-.7, 0, -.2], eL: [-1.4, 0, -.7], aR: [-.85, 0, .25], eR: [-2.1 + (n % 14 < 2 ? .14 : 0), 0, 0] }),
  shoot: (n) => ({ torso: [.1, 0, 0], head: [.12, 0, 0], aL: [-1.35, -.35, 0], aR: [-1.35, .35, 0], eL: [-1.0, 0, 0], eR: [-1.0, 0, 0], lL: [-.25, 0, .1], kL: [.3, 0, 0], lR: [.15, 0, -.08], y: -.04 }),
  review: (n) => ({ torso: [.02, 0, 0], head: [.42, 0, 0], aL: [-.75, -.3, 0], aR: [-.75, .3, 0], eL: [-1.2, 0, 0], eR: [-1.2, 0, 0] }),
  play: (n) => ({ torso: [.16, alt(n, 5) * .08, alt(n, 5) * .07], head: [.1, 0, alt(n, 5) * .06], aL: [-1.0 + alt(n, 2) * .08, -.1, 0], aR: [-1.0 - alt(n, 1) * .1, .1, 0], eL: [-.4, 0, 0], eR: [-.4 + alt(n, 1) * .14, 0, 0], lL: [0, 0, .12], lR: [0, 0, -.12], y: n % 10 < 2 ? .06 : 0 }),
  cheer: (n) => ({ torso: [-.1, 0, 0], head: [-.25, 0, 0], aL: [-2.8, 0, .4 + alt(n, 2) * .2], aR: [-2.8, 0, -.4 - alt(n, 2) * .2], eL: [-.3, 0, 0], eR: [-.3, 0, 0], y: [0, .3, .42, .3, 0, -.08][n % 6], lL: [n % 6 > 3 ? 0 : -.3, 0, .1], kL: [n % 6 > 3 ? 0 : .7, 0, 0], lR: [n % 6 > 3 ? 0 : .1, 0, -.1] }),
  hero: (n) => ({ torso: [-.08, .3, 0], head: [-.1, -.25, 0], aL: [.12, 0, .75], eL: [-.2, 0, -1.7], aR: [.12, 0, -.75], eR: [-.2, 0, 1.7], lL: [0, 0, .18], lR: [0, 0, -.18], y: Math.abs(sn(n * .26)) * .03 }),
  walk: (n) => { const a = n * Math.PI / 4, s = sn(a); return { torso: [.08, s * .1, 0], head: [-.04, -s * .1, 0], aL: [-s * .7, 0, .08], aR: [s * .7, 0, -.08], eL: [-.45, 0, 0], eR: [-.45, 0, 0], lL: [s * .7, 0, 0], lR: [-s * .7, 0, 0], kL: [Math.max(0, -Math.cos(a)) * .9, 0, 0], kR: [Math.max(0, Math.cos(a)) * .9, 0, 0], y: Math.abs(s) * -.06 + .04 }; },
  pull: (n) => { const u = n % 30, up = u < 4 ? u / 4 : u < 22 ? 1 : Math.max(0, 1 - (u - 22) / 4); return { torso: [0, 0, up * .08], head: [-.2 * up + .1, up * .3, 0], aR: [-1.0 - up * 1.7, 0, -.15], eR: [-.4 + up * .1, 0, 0], aL: [-.75, 0, .1], eL: [-.7, 0, 0] }; },
  serve: (n) => ({ torso: [.12, 0, 0], head: [.1, 0, 0], aL: [-.9, 0, 0], eL: [-.6, 0, 0], aR: [-1.35, 0, 0], eR: [-.2, 0, 0] }),
  jump: (n) => { const f = Math.min(n, 7); return { torso: [f < 2 ? .3 : -.1, 0, 0], aL: [f < 2 ? .7 : -2.4, 0, .3], aR: [f < 2 ? .7 : -2.4, 0, -.3], lL: [f < 2 ? -.6 : 0, 0, 0], kL: [f < 2 ? 1.1 : .2, 0, 0], lR: [f < 2 ? -.6 : 0, 0, 0], kR: [f < 2 ? 1.1 : .2, 0, 0], y: [-.25, -.25, .3, .5, .5, .3, -.15, 0][f] }; }
};
const ZERO = [0, 0, 0];
/* one drawing: pose toward the target by a fixed bite so every change has two in-betweens, never a mush */
export function draw(H, name, n) {
  const p = POSE[name](n), c = H.cur, k = .6;
  J.forEach((q) => { if (q === 'root') return; let t = p[q] || ZERO; if (p.sit && (q === 'lL' || q === 'lR')) t = [-1.5, 0, q === 'lL' ? .08 : -.08]; if (p.sit && (q === 'kL' || q === 'kR')) t = [1.45, 0, 0]; const v = c[q]; for (let i = 0; i < 3; i++) v[i] += (t[i] - v[i]) * k; });
  H.lookY += (H.tgtLook - H.lookY) * .5;
  c.y += ((p.y || 0) - c.y) * .75;
  J.forEach((q) => { if (q !== 'root') H.j[q].rotation.set(c[q][0], c[q][1] + (q === 'head' ? H.lookY : 0), c[q][2]); });
  H.j.root.position.y = c.y + H.base; if (--H.bl <= 0) H.bl = 26 + (Math.random() * 46 | 0); applyFace(H, name);
}
const EX = { neutral: [1, 0, 0, 0, 0, 'line'], happy: [.86, 0, 0, .05, -.06, 'smile'], surprised: [1.38, 0, 0, .13, 0, 'o'], focused: [.62, 0, -.02, -.035, .16, 'line'], smug: [.62, .02, 0, .0, .05, 'smirk'], sleepy: [.34, 0, -.02, .02, -.1, 'line'], worried: [1.12, .035, .01, .07, -.32, 'frown'], laugh: [.13, 0, 0, .08, -.1, 'open'], annoyed: [.52, 0, 0, -.055, .42, 'frown'] };
const BY = { type: 'focused', ponder: 'neutral', stretch: 'sleepy', siphi: 'happy', wave: 'happy', cheer: 'laugh', jump: 'surprised', think: 'focused', shoot: 'focused', review: 'smug', play: 'focused', hero: 'smug', pull: 'smug', point: 'happy' };
export const face = (H, name, n) => { H.fx = [name, n]; };
function applyFace(H, pose) {
  const k = H.fx ? H.fx[0] : H.mood || BY[pose] || 'neutral', e = EX[k], blink = H.bl <= 2 && k !== 'laugh'; if (H.fx && --H.fx[1] <= 0) H.fx = null; const F = H.F, lk = Math.max(-.035, Math.min(.035, H.lookY * .05));
  [F.L, F.R].forEach((q) => { q.scale.y = blink ? .1 : e[0]; q.userData.pu.position.set(e[1] + lk, e[2], 0); q.userData.pu.visible = !blink && e[0] > .2; }); F.bL.position.y = .62 + e[3]; F.bR.position.y = .62 + e[3] + (k === 'smug' ? .06 : 0); F.bL.rotation.z = -e[4]; F.bR.rotation.z = e[4]; for (const m in F.m) F.m[m].visible = m === e[5];
}
export function actor(H, script) { H.script = script; H.si = 0; H.sn = 0; return H; }
export function tickActor(H) {
  if (H.turn !== undefined) { const on = H.over && H.over[0] === 'siphi'; H.g.rotation.y += ((on ? H.turn : H.ry) - H.g.rotation.y) * .5; }
  if (H.over) { draw(H, H.over[0], H.over[2]++); if (--H.over[1] <= 0) H.over = null; return H.over ? H.over[0] : ''; }
  const s = H.script[H.si]; draw(H, s[0], H.sn); if (++H.sn >= s[1]) { H.sn = 0; H.si = (H.si + 1) % H.script.length; } return s[0];
}
export const perform = (H, pose, len) => { H.over = [pose, len, 0]; };

/* ---------- squash and stretch, on twos ---------- */
const SQ = { pop: [[.74, 1.16, 0], [1.24, .88, .12], [1.12, .94, .16], [.86, 1.08, 0], [1.05, .98, 0], [1, 1, 0]], hop: [[.8, 1.12, 0], [1.16, .93, .13], [1.08, .97, .16], [1.04, .98, .07], [.86, 1.08, 0], [1.04, .98, 0], [1, 1, 0]], perk: [[1.08, 1.03, .03], [.97, 1.03, 0], [1.05, 1.02, .01], [1.03, 1.02, 0]] };
const sqs = new Set(), bb = new THREE.Box3();
function anchor(o) { if (o.userData.sqb) return o.userData.sqb; o.updateWorldMatrix(true, true); bb.setFromObject(o); const w = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2); o.parent.worldToLocal(w); return (o.userData.sqb = { p: o.position.clone(), s: o.scale.clone(), w }); }
export function squash(o, kind = 'pop', delay = 0, amp = 1) { if (!o || o.userData.live) return; anchor(o); o.userData.sq = { f: SQ[kind], i: -delay, amp, hold: kind === 'perk' }; sqs.add(o); }
export function relax(o) { if (o.userData.sq && o.userData.sq.hold) { put(o, 1, 1, 0); sqs.delete(o); o.userData.sq = null; } else if (o.userData.sqb && !o.userData.sq) put(o, 1, 1, 0); }
function put(o, sy, sx, hy) { const b = o.userData.sqb; o.scale.set(b.s.x * sx, b.s.y * sy, b.s.z * sx); o.position.set(b.w.x + (b.p.x - b.w.x) * sx, b.w.y + (b.p.y - b.w.y) * sy + hy, b.w.z + (b.p.z - b.w.z) * sx); }
export function tickSquash() { sqs.forEach((o) => { const q = o.userData.sq; if (!q) { sqs.delete(o); return; } if (q.i < 0) { q.i++; return; } const f = q.f[Math.min(q.i, q.f.length - 1)]; put(o, 1 + (f[0] - 1) * q.amp, 1 + (f[1] - 1) * q.amp, f[2] * q.amp); if (++q.i >= q.f.length) { if (!q.hold) o.userData.sq = null; sqs.delete(o); } }); }
