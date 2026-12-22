/* Six sets, one per universe. Each has its own architecture, props, cast and arrival act. */
import * as THREE from 'three';
import { P, Prop, card, canvasTex, letters, human, hold, actor, tickActor, perform, squash, face, FXL } from './kit.js';

const W = 4, D = 3, B = -D, PI = Math.PI, H2 = PI / 2;
const R = ((s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(77);
const pickR = (a) => a[Math.floor(R() * a.length)];

export function buildSets(X) {
  const { FL, tower, PITCH, hot, HOT, kit, chaiCup, pool, scene, sfx, word } = X;
  const S = []; // per floor runtime

  /* ----- architecture ----- */
  function room(k, o) {
    const g = new THREE.Group(); g.position.y = k * PITCH; FL[k] = g; tower.add(g);
    const st = S[k] = { g, hop: [], step: [], cast: [], enter: null, live: {} };
    const p = P(); // slab, floor pattern
    p.b(W + .12, .24, D + .12, o.slab, W / 2, -.17, -D / 2).b(W + .16, .05, D + .16, o.trim, W / 2, -.035, -D / 2);
    if (o.floor === 'check') for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) p.b(.5, .05, .5, (i + j) % 2 ? o.f1 : o.f2, i * .5 + .25, .012, -j * .5 - .25);
    if (o.floor === 'grid') { p.b(W, .05, D, o.f1, W / 2, .01, -D / 2); for (let i = 1; i < 8; i++) p.b(.018, .054, D, o.f2, i * .5, .012, -D / 2); for (let j = 1; j < 6; j++) p.b(W, .054, .018, o.f2, W / 2, .012, -j * .5); }
    if (o.floor === 'pixel') for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) { const e = Math.abs(i - 4.5) + Math.abs(j - 3.5); p.b(.4, .05, .375, e % 3 < 1 ? o.f3 : (i + j) % 2 ? o.f1 : o.f2, i * .4 + .2, .012, -j * .375 - .1875); }
    if (o.floor === 'plank') for (let j = 0; j < 12; j++) { let x = 0, q = 0; while (x < W - .01) { const l = Math.min(W - x, .7 + ((j * 37 + q * 53) % 7) * .14); p.b(l - .012, .05, .238, [o.f1, o.f2, o.f3 || o.f1][(j * 2 + q * 5) % 3], x + l / 2, .012, -j * .25 - .125); x += l; q++; } }
    if (o.floor === 'tile') for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) p.b(W / 6 - .03, .05, D / 5 - .03, (i * 3 + j * 7) % 5 ? o.f1 : o.f2, (i + .5) * W / 6, .012, -(j + .5) * D / 5);
    p.mesh(g);
    /* walls: back (z=-3) and left (x=0), with real window openings */
    const w = P(), HT = 1.3, wins = o.wins || [];
    const seg = (a, b, y0, y1, c) => w.b(b - a, y1 - y0, .07, c, (a + b) / 2, (y0 + y1) / 2, B - .035);
    if (!o.glass) {
      let x = 0; wins.forEach(([a, b, y0, y1]) => { seg(x, a, 0, HT, o.back); seg(a, b, 0, y0, o.back); seg(a, b, y1, HT, o.back); x = b; }); seg(x, W, 0, HT, o.back);
      w.b(.07, HT, D + .07, o.left, -.035, HT / 2, -D / 2 - .035);
      w.b(W + .04, .05, .1, o.trim, W / 2, HT + .02, B - .04).b(.1, .05, D + .12, o.trim, -.04, HT + .02, -D / 2 - .03);
      w.b(W, .09, .025, o.skirt || o.trim, W / 2, .08, B + .012).b(.025, .09, D, o.skirt || o.trim, .012, .08, -D / 2);
      if (o.panel) { for (let i = 0; i < 14; i++) if (!0) w.b(.02, .42, .02, o.panel, .16 + i * .285, .3, B + .008); w.b(W, .035, .04, o.panel, W / 2, .52, B + .015); for (let i = 0; i < 10; i++) w.b(.02, .42, .02, o.panel, .008, .3, -.16 - i * .3); w.b(.04, .035, D, o.panel, .015, .52, -D / 2); }
      w.mesh(g);
    }
    const winObjs = [];
    wins.forEach(([a, b, y0, y1]) => {
      const f = P(), cx = (a + b) / 2, cy = (y0 + y1) / 2, ww = b - a, hh = y1 - y0, c = o.frame || '#ffffff';
      f.b(ww + .1, .06, .13, c, cx, y1 + .02, B - .02).b(ww + .16, .06, .2, c, cx, y0 - .02, B + .02).b(.05, hh, .11, c, a, cy, B - .02).b(.05, hh, .11, c, b, cy, B - .02).b(.03, hh, .05, c, cx, cy, B - .03).b(ww, .03, .05, c, cx, cy + .08, B - .03);
      const m = f.mesh(g); const gl = P().b(ww, hh, .01, o.pane || '#9fe8ff', cx, cy, B - .045).mesh(g, { op: .28 }); winObjs.push(m, gl);
    });
    st.wins = winObjs; return st;
  }
  /* add a prop to a floor and let it join the arrival wave */
  const add = (st, m) => { st.hop.push(m); return m; };
  const km = (st, n, x, z, o) => add(st, kit(n, st.g, x, z, o));
  const cast = (st, H, x, z, ry, base, script) => { H.g.position.set(x, .04, z); H.g.rotation.y = ry; H.base = base || 0; st.g.add(H.g); actor(H, script); H.ry = ry; st.cast.push(H); return H; };
  const signTex = (txt, w, h, bg, fg, font) => canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font; c.fillText(txt, w / 2, h / 2 + 2); }, 1);
  /* street-side dressing on the two visible slab faces */
  function facade(k, o) {
    const g = FL[k], t = signTex(o.name, 384, 40, o.bg, o.fg, o.font);
    card(1.75, .182, t, 1.15, -.17, .066, 0, g); card(1.75, .182, t, W + .066, -.17, -1.1, H2, g);
    const p = P();
    p.b(.34, .2, .2, '#dfe6ee', 2.75, -.16, .16).c(.075, .075, .02, '#55616c', 2.7, -.16, .265, [H2, 0, 0]).b(.05, .14, .02, '#8a98a4', 2.86, -.16, .262);
    p.b(.2, .2, .34, '#dfe6ee', W + .16, -.16, -2.45).c(.075, .075, .02, '#55616c', W + .265, -.16, -2.4, [0, 0, H2]).b(.02, .14, .05, '#8a98a4', W + .262, -.16, -2.57);
    if (k > 0) { p.c(.028, .028, PITCH, o.pipe || '#8a98a4', W + .12, -PITCH / 2 - .1, -.12, undefined, 8).c(.045, .045, .05, '#55616c', W + .12, -.32, -.12, undefined, 8).c(.045, .045, .05, '#55616c', W + .12, -1.1, -.12, undefined, 8); p.c(.022, .022, PITCH, o.pipe || '#8a98a4', .12, -PITCH / 2 - .1, .12, undefined, 8); }
    p.mesh(g);
  }
  const bulbs = (g, a, b, n, sag, cols, flat = 1) => { const grp = [P(), P()], cord = P(); let pr = null; for (let i = 0; i <= n; i++) { const u = i / n, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * PI) * sag, q = [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u]; if (pr) cord.l(pr, q, .012, '#1d1430'); if (i && i < n) grp[i % 2].s(.034, cols[i % cols.length], q[0], q[1] - .04, q[2], undefined, 0); pr = q; } cord.mesh(g); return grp.map((x) => x.mesh(g, { flat, own: 0, op: 1, dw: 1 })); };

  /* ================= 5 · HERO · Maximum City ================= */
  {
    const st = room(5, { left: '#ff5f57', back: '#12a5a8', trim: '#ffcf33', slab: '#2a1758', f1: '#6b4fd0', f2: '#8468e6', floor: 'check', frame: '#fff3d6', skirt: '#2a1758', wins: [[2.55, 3.35, .42, 1.08]], panel: undefined }), g = st.g;
    facade(5, { name: 'MAXIMUM CITY', bg: '#ffe600', fg: '#0b0b14', font: '34px Bangers' });
    const desk = km(st, 'desk', .5, B + .57), scr = kit('computerScreen', g, .85, B + .38, { y: .62 }); kit('computerKeyboard', g, .85, B + .8, { y: .62 }); kit('computerMouse', g, 1.42, B + .8, { y: .62 });
    km(st, 'chairDesk', 1.14, -1.95, { ry: H2 }); km(st, 'bookcaseOpen', .02, -.62, { ry: H2 }); const lamp = km(st, 'lampRoundFloor', 3.6, B + .3); km(st, 'rugRectangle', 1.2, -.42, { y: .045 }); km(st, 'pottedPlant', .42, -.28);
    /* live screen: code that types itself */
    const ct = canvasTex(64, 40), rows = []; for (let i = 0; i < 40; i++) { const r = []; let x = 2 + (R() * 3 | 0) * 4; while (x < 52) { const w = 3 + R() * 10 | 0; r.push([x, w, pickR(['#ff7a3d', '#00e5ff', '#ffe600', '#f2f2f7', '#ff2e93'])]); x += w + 2; } rows.push(r); }
    g.updateWorldMatrix(true, true); const bbx = new THREE.Box3().setFromObject(scr); const sx = (bbx.min.x + bbx.max.x) / 2, sw = (bbx.max.x - bbx.min.x) * .9, sh = sw * .56;
    const code = card(sw, sh, ct, sx, bbx.max.y - 5 * PITCH - sh / 2 - .03, bbx.max.z + .004, 0, g);
    st.step.push((n) => { if (n % 2) return; const c = ct.g, off = n >> 2; c.fillStyle = '#120a2e'; c.fillRect(0, 0, 64, 40); for (let i = 0; i < 8; i++) (rows[(i + off) % 40]).forEach(([x, w, col], q) => { if (i < 7 || q < (n >> 1) % 4 + 1) { c.fillStyle = col; c.fillRect(x, 3 + i * 5, w, 2); } }); c.fillStyle = '#ffe600'; if (n % 8 < 4) c.fillRect(2, 38, 5, 2); ct.needsUpdate = true; });
    const me = cast(st, human({ skin: '#b9794f', hair: '#1c1420', style: 'sweep', top: '#ff7a3d', hood: 1, pants: '#27306b', shoes: '#f7f3e8', phones: '#00d5ee', glasses: '#14101c' }), 1.08, -1.86, PI, .3, [['type', 58], ['ponder', 20], ['type', 40], ['siphi', 22], ['type', 30], ['stretch', 18]]);
    st.live.me = me; st.live.scare = () => { catN = 14; catJ = 7; face(me, 'surprised', 12); }; me.seated = 1; me.turn = PI * .42;
    /* wall: poster, map, clock, shelf */
    const posterT = canvasTex(72, 104, (c) => { c.fillStyle = '#ffe600'; c.fillRect(0, 0, 72, 104); c.fillStyle = '#0b0b14'; c.fillRect(4, 4, 64, 70); c.save(); c.translate(36, 40); c.fillStyle = '#ff2e93'; for (let i = 0; i < 12; i++) { c.rotate(PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, -46); c.lineTo(7, -46); c.fill(); } c.restore(); c.fillStyle = '#ffe600'; c.beginPath(); c.arc(36, 40, 17, 0, 7); c.fill(); c.fillStyle = '#0b0b14'; c.font = '27px Bangers'; c.textAlign = 'center'; c.fillText('AI?', 36, 50); c.fillStyle = '#0b0b14'; c.font = '15px Bangers'; c.fillText('WHERE DOES', 36, 87); c.fillText('IT FIT', 36, 100); }, 1);
    const pg = new THREE.Group(); pg.position.set(.02, .8, -1.85); pg.rotation.y = H2; g.add(pg); P().b(.56, .78, .02, '#0b0b14', 0, 0, 0).mesh(pg, { nc: 1 }); card(.5, .72, posterT, 0, 0, .013, 0, pg); add(st, pg);
    const clockG = new THREE.Group(); clockG.position.set(1.02, 1.05, B + .04); g.add(clockG); P().c(.17, .17, .05, '#fff3d6', 0, 0, 0, [H2, 0, 0], 16).t(.17, .02, '#0b0b14', 0, 0, .02).mesh(clockG);
    const hand = (w, h, c) => { const q = new THREE.Group(); clockG.add(q); P().b(w, h, .012, c, 0, h / 2, .04).mesh(q, { flat: 1 }); return q; }; scene.userData.clock = [hand(.018, .13, '#0b0b14'), hand(.026, .085, '#e50914')];
    const shelf = new THREE.Group(); g.add(shelf); { const p = P().b(.95, .04, .18, '#ffcf33', 1.86, .86, B + .1).b(.04, .1, .14, '#c99a10', 1.5, .8, B + .08).b(.04, .1, .14, '#c99a10', 2.22, .8, B + .08); [['#ff2e93', 1.5], ['#00d5ee', 1.67], ['#8dfa5c', 1.84]].forEach(([c, x]) => p.b(.13, .2, .07, c, x, .98, B + .1).b(.09, .08, .075, '#0b0b14', x, 1.01, B + .1).b(.09, .02, .072, '#ffffff', x, .92, B + .1)); p.mesh(shelf); }
    const map = canvasTex(80, 56, (c) => { c.fillStyle = '#fff3d6'; c.fillRect(0, 0, 80, 56); c.fillStyle = '#12a5a8'; c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.lineTo(24, 16); c.lineTo(33, 30); c.lineTo(28, 44); c.lineTo(36, 56); c.lineTo(0, 56); c.fill(); c.strokeStyle = '#ff5f57'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(34 + i * 9, 0); c.lineTo(38 + i * 8, 56); c.stroke(); } c.strokeStyle = '#0b0b14'; c.beginPath(); c.moveTo(26, 14); c.lineTo(18, 24); c.lineTo(30, 38); c.stroke(); c.fillStyle = '#e50914'; c.beginPath(); c.arc(50, 24, 5, 0, 7); c.fill(); }, 1);
    { const m = new THREE.Group(); m.position.set(.02, .88, -1.18); m.rotation.y = H2; g.add(m); P().b(.6, .44, .02, '#0b0b14', 0, 0, 0).mesh(m, { nc: 1 }); card(.56, .4, map, 0, 0, .012, 0, m); add(st, m); }
    /* side table: turntable + mug; low stool with sketchbooks */
    const tt = new THREE.Group(); tt.position.set(3.05, 0, -.62); g.add(tt); add(st, tt);
    P().b(.72, .05, .5, '#ffcf33', 0, .46, 0).b(.05, .44, .05, '#c98a10', -.3, .23, -.2).b(.05, .44, .05, '#c98a10', .3, .23, -.2).b(.05, .44, .05, '#c98a10', -.3, .23, .2).b(.05, .44, .05, '#c98a10', .3, .23, .2).b(.62, .04, .42, '#a87408', 0, .18, 0).b(.46, .08, .38, '#2a1758', -.06, .53, 0).c(.03, .03, .05, '#f3f4f5', .12, .59, -.12).l([.12, .6, -.12], [.04, .6, .06], .015, '#f3f4f5').b(.1, .16, .3, '#ff5f57', -.18, .28, .02).b(.08, .16, .3, '#12a5a8', -.08, .28, .02).b(.06, .16, .3, '#fff3d6', 0, .28, .02).mesh(tt);
    const disc = P().c(.15, .15, .015, '#0b0b14', 0, 0, 0, undefined, 20).c(.05, .05, .02, '#ff7a3d', 0, .002, 0, undefined, 10).b(.05, .004, .012, '#f3f4f5', .1, .01, 0).mesh(tt, { x: -.1, y: .578 });
    /* studio cat, on the rug */
    const cat = new THREE.Group(); cat.position.set(2.1, .06, -.82); cat.rotation.y = .7; g.add(cat);
    P().s(.17, '#fff6e6', 0, .11, 0, [1.35, .8, .9]).s(.1, '#3a2f4a', -.08, .17, .03, [1.2, .7, .9]).b(.05, .04, .16, '#f3f4f5', .15, .03, .08, [0, .4, 0]).mesh(cat);
    const chd = new THREE.Group(); chd.position.set(.2, .17, .06); cat.add(chd); P().s(.105, '#fff6e6', 0, 0, 0, [1.1, .9, .9]).c(0, .045, .08, '#3a2f4a', -.05, .1, 0, [0, 0, .2], 4).c(0, .045, .08, '#3a2f4a', .05, .1, 0, [0, 0, -.2], 4).b(.03, .02, .02, '#ff8fb0', 0, -.01, .1).mesh(chd);
    const ce = P().b(.03, .035, .02, '#ffe600', -.045, .02, .088).b(.03, .035, .02, '#ffe600', .045, .02, .088).mesh(chd, { flat: 1 });
    const tail = new THREE.Group(); tail.position.set(-.2, .1, 0); cat.add(tail); P().l([0, 0, 0], [-.14, .04, .1], .045, '#3a2f4a').l([-.14, .04, .1], [-.12, .06, .24], .04, '#3a2f4a').s(.03, '#f3f4f5', -.12, .06, .25).mesh(tail);
    cat.traverse((m) => { if (m.isMesh) m.userData.live = 1; }); let catN = 0, catJ = 0;
    /* marquee standing on the back wall, bulbs chasing */
    const mq = new THREE.Group(); mq.position.set(.72, 1.42, B - .04); g.add(mq); { const p = P(); for (let i = 0; i < 7; i++) p.b(.03, .5, .03, '#2a1758', i * .43 - .02, .2, -.05).l([i * .43 - .02, .42, -.05], [i * .43 - .02, 0, -.3], .02, '#2a1758'); p.b(2.66, .03, .03, '#2a1758', 1.28, .1, -.05).b(2.66, .03, .03, '#2a1758', 1.28, .36, -.05); p.mesh(mq); }
    const LT = letters('MUMBAI', .078, .05).map((p) => { const m = p.mesh(mq, { flat: 1, op: 1, dw: 1 }); m.position.y = .08; return m; });
    st.live.mq = LT;
    /* mast + beacon (day/night switch) */
    const mast = new THREE.Group(); g.add(mast); P().b(.09, 1.95, .09, '#2a1758', W + .15, .95, B + .1).b(.3, .05, .3, '#ffcf33', W + .15, 1.82, B + .1).b(.05, .05, .5, '#2a1758', W + .15, 1.3, B + .1).c(.015, .015, .6, '#f3f4f5', W + .15, 2.4, B + .1).mesh(mast);
    const bea = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .24), new THREE.MeshBasicMaterial({ color: '#ff7a3d' })); bea.position.set(W + .15, 1.97, B + .1); mast.add(bea); scene.userData.beacon = bea; scene.userData.beaconPos = new THREE.Vector3(W + .15, 5 * PITCH + 1.95, B + .1);
    const str = bulbs(g, [.04, 1.3, -.05], [.04, 1.3, -2.95], 14, .16, ['#ffe600', '#ff2e93', '#00e5ff', '#fff3d6']);
    /* pigeons: five birds that own the ledge */
    const birds = []; for (let i = 0; i < 5; i++) { const b = new THREE.Group(); g.add(b); const col = ['#6f7d99', '#8a98b4', '#5b6684'][i % 3]; P().s(.075, col, 0, .06, 0, [1.5, .85, .85], 0).s(.045, '#4a5478', .1, .13, 0, undefined, 0).b(.04, .015, .02, '#ffb02e', .155, .125, 0).b(.1, .02, .06, col, -.14, .07, 0).b(.05, .015, .06, '#7be0b0', .08, .1, 0).mesh(b); const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(0, .09, .05); wr.position.set(0, .09, -.05); b.add(wl, wr); P().b(.12, .015, .18, '#c3cce0', 0, 0, .09).mesh(wl); P().b(.12, .015, .18, '#c3cce0', 0, 0, -.09).mesh(wr); birds.push({ b, wl, wr, home: new THREE.Vector3(i < 3 ? -.03 : 3.3 + i * .16, i < 3 ? 1.345 : 1.345, i < 3 ? -.35 - i * .42 : B - .04), ry: i < 3 ? -.4 + i * .5 : -H2 + i, t: 0, ph: i * 1.3 }); }
    const flap = () => { birds.forEach((q, i) => { q.t = 40 + i * 5; }); if (X.cur() === 5) word('FLRRR!', [.1, 1.7, -.8], 5); };
    st.step.push((n) => {
      disc.rotation.y -= .42; str.forEach((m, i) => { m.material.color.setScalar((n >> 2) % 2 === i ? 1 : .45); }); LT.forEach((m, i) => { m.material.color.set((n >> 1) % 9 === i ? '#ffffff' : (n >> 3) % 12 === 11 ? '#ff2e93' : '#ffe600'); });
      tail.rotation.y = Math.sin(n * .3) * .5; cat.position.y = .06 + [0, .1, .26, .34, .26, .1, 0, 0][catJ]; if (catJ > 0) catJ--; if (catN > 0) { catN--; chd.position.y = .23; chd.rotation.y = Math.sin(n * .9) * .3; ce.scale.y = 1.3; } else { chd.position.y = .15 + Math.sin(n * .12) * .008; chd.rotation.y = 0; ce.scale.y = n % 50 < 38 ? .15 : 1; }
      birds.forEach((q, i) => { if (q.t > 0) { q.t--; const u = q.t / 45, a = n * .22 + q.ph, r = Math.sin(Math.min(1, u) * PI); q.b.position.set(q.home.x + Math.cos(a) * 1.3 * r, q.home.y + 1.0 * r, q.home.z + Math.sin(a) * 1.0 * r); q.b.rotation.y = -a - H2; const f = n % 2 ? 1 : -.7; q.wl.rotation.x = -f; q.wr.rotation.x = f; } else { q.b.position.copy(q.home); const w = (n + i * 11) % 40; if (w > 34) q.b.position.y -= .012; q.b.rotation.y = q.ry + ((n + i * 17) % 90 > 60 ? .6 : 0); q.b.rotation.z = (n + i * 11) % 40 > 34 && n % 2 ? -.3 : 0; q.wl.rotation.x = .9; q.wr.rotation.x = -.9; q.wl.scale.z = q.wr.scale.z = .55; } if (q.t > 0) q.wl.scale.z = q.wr.scale.z = 1; });
    });
    st.enter = () => { setTimeout(flap, 350); perform(me, 'siphi', 26); };
    pool(g, 3.3, B + .9, 2.0, 0xff9a52, 'lamp', .3); pool(g, .95, B + 1.0, 1.7, 0x4fc3d9, 'mon', .3);
    hot('monitor', 5, [scr, code], 'Monitor'); hot('poster', 5, [pg], 'Poster'); hot('clock', 5, [clockG], 'Clock · Mumbai time'); hot('shelf', 5, [shelf], 'Cartridges'); hot('beacon', 5, [mast], 'Beacon · day and night'); hot('sea', 5, st.wins, 'Window · the Sea Link'); hot('hero', 5, [me.g], 'That’s me'); hot('cat', 5, [cat], 'Studio cat'); hot('mumbai', 5, LT, 'The marquee');
    HOT.cat.act = () => { catN = 26; word('MRRP?', [2.2, .5, -.8], 5); sfx('mew'); }; HOT.mumbai.act = () => { flap(); LT.forEach((m, i) => squash(m, 'hop', i)); sfx('honk'); };
    chaiCup(5, g, 2.15, .885, B + .1, .9);
  }

  /* ================= 4 · PLAYER ONE · Neon Shift ================= */
  {
    const st = room(4, { left: '#5c5597', back: '#4d4790', trim: '#8f86d8', slab: '#2b2658', f1: '#3f3a72', f2: '#8d83dc', floor: 'grid', frame: '#a79ff0', skirt: '#cfd8ff', wins: [[3.1, 3.75, .45, 1.05]] }), g = st.g;
    facade(4, { name: 'NEON SHIFT', bg: '#2b2658', fg: '#ffffff', font: '30px Anton', pipe: '#6a63a8' });
    /* character-select podium */
    const cx = 1.75, cz = -1.2; P().c(.62, .72, .1, '#6a62b8', cx, .08, cz, undefined, 24).c(.52, .52, .05, '#2b2658', cx, .14, cz, undefined, 24).mesh(g);
    const ring = P().t(.6, .022, '#ffffff', 0, 0, 0, [H2, 0, 0], PI * 2, 30).mesh(g, { flat: 1, x: cx, y: .145, z: cz }), ring2 = new THREE.Group(); ring2.position.set(cx, .5, cz); g.add(ring2); { const p = P(); for (let i = 0; i < 12; i++) if (i % 3) p.geo(new THREE.TorusGeometry(.66, .012, 4, 4, PI / 7), '#ffffff', 0, 0, 0, [H2, 0, i * PI / 6]); p.mesh(ring2, { flat: 1 }); }
    const beam = P().c(.56, .56, 1.1, '#00e5ff', cx, .7, cz, undefined, 24).mesh(g, { op: .13, fx: 1, add: 1, dbl: 1 });
    const p1 = cast(st, human({ face: 'led', glasses: '#17121f', skin: '#c98d62', hair: '#17121f', style: 'sweep', top: '#e8ecff', stripe: '#ff7a3d', pants: '#4b468c', shoes: '#ffffff', phones: '#ff7a3d' }), cx, cz, PI / 4, .4, [['hero', 50], ['stand', 18], ['wave', 20], ['hero', 40], ['cheer', 18]]); st.live.p1 = p1;
    /* six stat crystals: height = the real value for this shift */
    const STATS = [['SOLUTION DESIGN', 9, 4], ['CLIENT TALK', 9, 2], ['VIBE CODING', 3, 9], ['DESIGN EYE', 6, 8], ['PHOTOGRAPHY', 2, 7], ['GAMING', 1, 6]]; scene.userData.stats = STATS;
    const cr = STATS.map((s, i) => { const m = P().geo(new THREE.OctahedronGeometry(.075), ['#ffffff', '#ff7a3d'][i % 2], 0, 0, 0, [0, 0, 0], [1, 1.5, 1]).mesh(g, { flat: 1 }); m.userData.v = 0; return m; });
    /* character sheet: a proper big board */
    const sheetT = canvasTex(150, 98), F = (px) => 'bold ' + px + 'px "Pixelify Sans",monospace';
    scene.userData.drawSheet = (nm, prog = 1) => { const c = sheetT.g, a = nm ? '#00e5ff' : '#ff7a3d'; c.fillStyle = '#14102c'; c.fillRect(0, 0, 150, 98); c.fillStyle = a; c.fillRect(0, 0, 150, 14); c.fillStyle = '#14102c'; c.font = F(11); c.textBaseline = 'middle'; c.fillText(nm ? 'NIGHT SHIFT' : 'DAY SHIFT', 6, 7.5); c.font = F(9);
      STATS.forEach((r, i) => { const v = (nm ? r[2] : r[1]) * prog, y = 22 + i * 13; c.fillStyle = '#ffffff'; c.fillText(['SOLUTIONS', 'CLIENTS', 'VIBE CODE', 'DESIGN', 'PHOTOS', 'GAMING'][i], 5, y + 1); for (let k = 0; k < 10; k++) { c.fillStyle = k < Math.round(v) ? a : '#3a3570'; c.fillRect(78 + k * 7, y - 4, 5, 8); } }); sheetT.needsUpdate = true; };
    scene.userData.drawSheet(false);
    const sheet = new THREE.Group(); sheet.position.set(2.0, .8, B + .05); g.add(sheet); P().b(1.5, 1.0, .05, '#cfd8ff', 0, 0, 0).b(1.42, .92, .06, '#14102c', 0, 0, 0).b(.05, .2, .05, '#6a62b8', -.5, .55, 0).b(.05, .2, .05, '#6a62b8', .5, .55, 0).mesh(sheet, { nc: 1 }); card(1.38, .9, sheetT, 0, 0, .034, 0, sheet); add(st, sheet);
    /* battlestation on the left wall */
    const rig = new THREE.Group(); rig.position.set(.36, 0, -1.75); rig.rotation.y = H2; g.add(rig); add(st, rig);
    P().b(1.5, .05, .6, '#7f77cf', 0, .55, 0).b(.05, .53, .5, '#4d4790', -.7, .27, 0).b(.05, .53, .5, '#4d4790', .7, .27, 0).b(.92, .42, .04, '#14102c', -.1, .92, -.14).b(.1, .14, .06, '#14102c', -.1, .63, -.16).b(.34, .02, .2, '#14102c', -.1, .585, -.12).b(.6, .03, .18, '#e8ecff', -.12, .59, .14).b(.08, .03, .12, '#e8ecff', .32, .59, .14).b(.24, .46, .44, '#14102c', .58, .8, -.04).c(.02, .02, .2, '#e8ecff', -.62, .68, -.1).t(.09, .02, '#ff7a3d', -.62, .82, -.1, undefined, PI).mesh(rig);
    const gt = canvasTex(84, 36); card(.86, .36, gt, -.1, .92, -.118, 0, rig); const fans = [.9, .7].map((y) => { const f = new THREE.Group(); f.position.set(.58, y, .185); rig.add(f); P().t(.075, .012, '#00e5ff', 0, 0, 0).b(.13, .02, .01, '#ffffff', 0, 0, 0).b(.02, .13, .01, '#ffffff', 0, 0, 0).mesh(f, { flat: 1 }); return f; });
    const keys = P(); for (let i = 0; i < 8; i++) keys.b(.05, .012, .1, ['#ff2e93', '#ffffff', '#00e5ff'][i % 3], -.37 + i * .07, .612, .14); const kb = keys.mesh(rig, { flat: 1, op: 1, dw: 1 });
    km(st, 'chairDesk', 1.02, -1.62, { ry: -H2 - .3 });
    /* loadout wall: camera, phone, pad on lit plinths */
    const plinth = (key, x, z, label, build) => { const q = new THREE.Group(); q.position.set(x, 0, z); g.add(q); P().b(.36, .42, .36, '#6a62b8', 0, .23, 0).b(.4, .04, .4, '#cfd8ff', 0, .45, 0).b(.24, .05, .01, '#00e5ff', 0, .3, .182).b(.01, .05, .24, '#00e5ff', .182, .3, 0).mesh(q); const it = new THREE.Group(); it.position.y = .66; q.add(it); build(it); hot(key, 4, [q], label); add(st, q); return it; };
    const its = [
      plinth('cam', 3.55, -2.1, 'Canon mirrorless', (o) => P().b(.26, .16, .1, '#1d1a30', 0, 0, 0).b(.1, .05, .08, '#1d1a30', 0, .1, 0).c(.075, .075, .12, '#e8ecff', 0, 0, .1, [H2, 0, 0]).c(.055, .055, .02, '#00e5ff', 0, 0, .165, [H2, 0, 0]).b(.03, .02, .03, '#ff7a3d', .09, .09, 0).b(.05, .14, .03, '#e8ecff', .1, 0, .05).mesh(o)),
      plinth('phone', 3.55, -1.35, 'Phone camera', (o) => P().b(.15, .27, .025, '#e8ecff', 0, 0, 0).b(.13, .24, .03, '#14102c', 0, 0, .002).b(.11, .1, .034, '#ff7a3d', 0, .05, .002).b(.05, .03, .034, '#00e5ff', -.03, -.06, .002).mesh(o)),
      plinth('mouse', 3.55, -.6, 'Counter-Strike 2', (o) => P().s(.11, '#e8ecff', 0, -.04, 0, [.85, .55, 1.25], 2).b(.012, .05, .14, '#14102c', 0, .015, .07).b(.03, .03, .05, '#ff2e93', 0, .03, .07).t(.1, .014, '#00e5ff', 0, .14, 0, undefined, PI * 2, 18).b(.012, .3, .012, '#ffffff', 0, .14, 0).b(.3, .012, .012, '#ffffff', 0, .14, 0).mesh(o))];
    /* equaliser on the back wall, speaker towers */
    const eq = []; for (let i = 0; i < 9; i++) { const m = P().b(.075, 1, .03, i % 2 ? '#ff2e93' : '#ffffff', 0, .5, 0).mesh(g, { flat: 1, x: .3 + i * .1, y: .2, z: B + .03 }); eq.push(m); }
    const spk = new THREE.Group(); spk.position.set(.32, 0, -.45); spk.rotation.y = H2 - .3; g.add(spk); add(st, spk); P().b(.38, .8, .34, '#2b2658', 0, .42, 0).b(.4, .03, .36, '#cfd8ff', 0, .83, 0).mesh(spk); const cones = [[.27, .14], [.6, .1]].map(([y, r]) => P().c(r, r * .55, .05, '#e8ecff', 0, 0, 0, [H2, 0, 0], 16).c(r * .35, r * .35, .06, '#ff2e93', 0, 0, .01, [H2, 0, 0]).mesh(spk, { y, z: .18 }));
    st.step.push((n) => {
      const nm = X.night() > .5; ring.scale.setScalar(1 + (n % 12 < 2 ? .06 : 0)); ring2.rotation.y += .13; ring2.position.y = .55 + Math.sin(n * .16) * .3; beam.material.opacity = .1 + (n % 9 === 0 ? .12 : 0);
      cr.forEach((m, i) => { const v = nm ? STATS[i][2] : STATS[i][1]; m.userData.v += (v - m.userData.v) * .3; const a = i * PI / 3 + n * .035; m.position.set(cx + Math.cos(a) * .86, .22 + m.userData.v * .09 + Math.sin(n * .3 + i) * .015, cz + Math.sin(a) * .86); m.rotation.y = n * .25; });
      const c = gt.g; if (n % 2 === 0) { c.fillStyle = '#1a1440'; c.fillRect(0, 0, 84, 36); c.fillStyle = '#ff2e93'; c.beginPath(); c.arc(60, 17, 11, 0, 7); c.fill(); c.fillStyle = '#1a1440'; for (let i = 0; i < 4; i++) c.fillRect(48, 18 + i * 3, 24, 1); c.fillStyle = '#5b3df5'; c.fillRect(0, 26, 84, 10); c.fillStyle = '#00e5ff'; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(42 + i * 4, 26); c.lineTo(42 + i * 18, 36); c.lineTo(43.5 + i * 18, 36); c.fill(); } const o = (n >> 1) % 4; for (let i = 0; i < 3; i++) c.fillRect(0, 27 + (i * 4 + o) * .9, 84, 1); c.fillStyle = '#ffe600'; const x = 34 + Math.sin(n * .2) * 10; c.fillRect(x, 28, 12, 4); c.fillRect(x + 3, 25, 6, 3); gt.needsUpdate = true; }
      fans.forEach((f, i) => { f.rotation.z += .9 + i * .2; }); kb.material.color.setHSL((n * .03) % 1, .6, .7); its.forEach((o, i) => { o.rotation.y += .12; o.position.y = .66 + Math.sin(n * .22 + i * 2) * .035; });
      eq.forEach((m, i) => { m.scale.y = .1 + Math.abs(Math.sin(n * .5 + i * 1.7) * Math.cos(n * .23 + i)) * .75; }); const kick = n % 6 === 0; cones.forEach((m) => m.scale.setScalar(kick ? 1.14 : 1));
    });
    st.enter = () => { perform(p1, 'jump', 9); cr.forEach((m) => { m.userData.v = 0; }); setTimeout(() => X.cur() === 4 && word('READY!', [cx, 1.25, cz], 4), 500); };
    hot('sheet', 4, [sheet], 'Character sheet'); hot('p1', 4, [p1.g], 'Player One'); hot('rig', 4, [rig], 'Battlestation'); chaiCup(4, g, .32, .85, -.45, 1.0);
  }

  /* ================= 3 · SIDE QUESTS · Cartridge Zone ================= */
  {
    const st = room(3, { left: '#7b3fd1', back: '#2f3487', trim: '#ffe14d', slab: '#1b1d3a', f1: '#2ba47e', f2: '#25966f', floor: 'check', frame: '#e3b341', skirt: '#ff5a36' }), g = st.g;
    facade(3, { name: 'CARTRIDGE ZONE', bg: '#ff5a36', fg: '#ffffff', font: '30px Anton', pipe: '#e3b341' });
    /* three toy machines: a cartridge on top, one picture on the screen, a name you can read, and an honest status light */
    const strip = (w, h, bg, fg, txt, px) => canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = px + 'px Anton'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2 + px * .06, w - 16); }, 1);
    const cab = (key, x, sc, col, dk, name, status, sb, sf) => {
      const q = new THREE.Group(); q.position.set(x, 0, B + .04); q.scale.set(...sc); g.add(q); const p = P();
      p.b(.8, .86, .5, dk, 0, .46, .25); [-.41, .41].forEach((e) => p.b(.06, .92, .58, col, e, .48, .28)); p.b(.82, .07, .56, col, 0, .92, .27).b(.62, .05, .2, '#ffffff', 0, .965, .22).b(.8, .17, .27, col, 0, .28, .62).b(.72, .4, .03, '#ffffff', 0, .54, .505).b(.8, .24, .08, '#14142a', 0, .82, .53).b(.2, .1, .02, '#14142a', 0, .11, .51).b(.8, .05, .62, '#14142a', 0, .03, .3);
      p.c(.018, .018, .1, '#ffffff', -.24, .4, .64).s(.05, '#ffe14d', -.24, .47, .64, undefined, 1).c(.05, .05, .04, '#ff4d6d', .1, .38, .67).c(.05, .05, .04, '#ffffff', .25, .38, .61); p.mesh(q);
      const T = canvasTex(32, 20); card(.66, .335, T, 0, .535, .522, 0, q); card(.78, .215, strip(400, 110, '#14142a', '#ffffff', name, 92), 0, .815, .572, 0, q); const stT = strip(336, 58, sb, sf, status, 44), stC = card(.76, .14, stT, 0, .28, .757, 0, q);
      const cart = new THREE.Group(); cart.position.set(0, .97, .22); q.add(cart); return { q, T, cart, stT, stC, y: 0, slam: 0, key };
    };
    const M = {
      c2: cab('c2', .58, [1.08, .94, 1], '#f0683c', '#7a2a1c', 'DOCBRAIN', 'LOADING', '#3a2408', '#ffc53d'),
      c1: cab('c1', 1.68, [1.24, 1, 1.08], '#19b9d8', '#14506e', 'FLAPPY', 'LIVE · PLAY', '#1fc46a', '#04230f'),
      c3: cab('c3', 2.78, [1.08, .94, 1], '#8d62f2', '#3a2478', 'NEXT QUEST', 'INSERT IDEA', '#241a52', '#ffffff') };
    const cartridge = (m, col, art) => { P().b(.54, .3, .11, col, 0, .13, 0).b(.4, .04, .115, col, 0, .29, 0).b(.05, .12, .118, '#14142a', -.25, .06, 0).b(.05, .12, .118, '#14142a', .25, .06, 0).b(.44, .2, .118, '#ffffff', 0, .16, 0).mesh(m.cart); card(.41, .175, canvasTex(164, 70, art, 1), 0, .16, .0605, 0, m.cart); };
    cartridge(M.c1, '#ffe14d', (c, w, h) => { c.fillStyle = '#19b9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w * .3, h * .95, 30, 0, 7); c.arc(w * .75, h * 1.05, 36, 0, 7); c.fill(); c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(w / 2, h * .48, 23, 0, 7); c.fill(); c.fillStyle = '#ff7a3d'; c.beginPath(); c.moveTo(w / 2 + 20, h * .4); c.lineTo(w / 2 + 42, h * .52); c.lineTo(w / 2 + 18, h * .64); c.fill(); c.fillStyle = '#14142a'; c.beginPath(); c.arc(w / 2 + 9, h * .4, 5, 0, 7); c.fill(); });
    cartridge(M.c2, '#c9ccd8', (c, w, h) => { c.fillStyle = '#f0683c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(w / 2 - 22, 8, 44, h - 14); c.fillStyle = '#7a2a1c'; for (let i = 0; i < 4; i++) c.fillRect(w / 2 - 15, 17 + i * 11, i % 2 ? 22 : 30, 5); });
    { const p = P().b(.54, .3, .11, '#ffffff', 0, .13, 0).b(.4, .04, .115, '#ffffff', 0, .29, 0); M.ghost = p.mesh(M.c3.cart, { op: .3 }); P().b(.05, .17, .02, '#ffe14d', 0, .15, .065).b(.17, .05, .02, '#ffe14d', 0, .15, .065).mesh(M.c3.cart, { flat: 1 }); }
    [M.c2, M.c1, M.c3].forEach((m) => { hot(m.key, 3, [m.q], { c1: 'Flappy Bounce', c2: 'DocBrAIn', c3: 'Next quest · insert idea' }[m.key]); add(st, m.q); });
    st.live.slam = (k) => { M[k].slam = 7; sfx('clunk'); };
    /* prize machine */
    const cl = new THREE.Group(); cl.position.set(3.58, 0, -.5); cl.scale.setScalar(.92); g.add(cl); add(st, cl);
    { const p = P().b(.72, .5, .72, '#d6447c', 0, .28, 0).b(.76, .06, .76, '#ffe14d', 0, .55, 0).b(.76, .16, .76, '#d6447c', 0, 1.2, 0).b(.2, .16, .02, '#12161a', -.18, .3, .365).b(.2, .05, .14, '#12161a', .12, .5, .4).s(.03, '#ffe14d', .08, .57, .42, undefined, 0); [[-.34, -.34], [.34, -.34], [-.34, .34], [.34, .34]].forEach(([x, z]) => p.b(.04, .62, .04, '#ffe14d', x, .87, z)); for (let i = 0; i < 26; i++) p.s(.065, pickR(['#23c4e0', '#ffe14d', '#3ddc84', '#ff7a3d', '#f7a8d0', '#ffffff']), (R() - .5) * .54, .62 + (i > 16 ? .09 : 0), (R() - .5) * .54, undefined, 0); p.mesh(cl); card(.66, .14, strip(320, 68, '#2b1b5a', '#ffe14d', 'TRY YOUR LUCK', 48), 0, 1.2, .383, 0, cl); }
    P().b(.66, .62, .01, '#a8f0ff', 0, .87, .33).b(.01, .62, .66, '#a8f0ff', .33, .87, 0).mesh(cl, { op: .16, fx: 1 });
    const claw = new THREE.Group(); claw.position.set(0, 1.1, 0); cl.add(claw); P().b(.02, .3, .02, '#c3ccd3', 0, .1, 0).b(.09, .05, .09, '#c3ccd3', 0, -.05, 0).l([-.03, -.06, 0], [-.07, -.15, 0], .02, '#c3ccd3').l([.03, -.06, 0], [.07, -.15, 0], .02, '#c3ccd3').l([0, -.06, .03], [0, -.15, .07], .02, '#c3ccd3').mesh(claw); let clN = 0;
    const kid = cast(st, human({ face: 'pix', skin: '#a56a43', hair: '#1c1420', style: 'crop', hat: 'cap', hatc: '#ffe14d', top: '#ff5a36', stripe: '#ffffff', pants: '#2a4054', shoes: '#ffffff', s: .28 }), 1.3, -1.12, .75, 0, [['play', 74], ['cheer', 18], ['play', 60], ['think', 16]]);
    const sofa = km(st, 'loungeSofa', 2.35, -.35, { ry: PI }); km(st, 'rugRound', 1.05, -.95, { y: .045 });
    const pal2 = cast(st, human({ face: 'pix', skin: '#8a5a3a', hair: '#2a1622', style: 'bun', top: '#3ddc84', pants: '#7b3fd1', shoes: '#ffe14d', s: .28 }), 2.0, -1.3, .45, 0, [['stand', 30], ['cheer', 18], ['point', 22], ['stand', 20]]);
    /* one floating platform with a coin, and a pad for the kid */
    const plat = P().b(.44, .1, .36, '#5fc46a', 0, 0, 0).b(.44, .12, .36, '#a8703f', 0, -.11, 0).b(.26, .08, .22, '#7a4d2b', 0, -.2, 0).mesh(g, { x: .32, y: .7, z: -1.0 }); const coin = P().c(.09, .09, .035, '#ffe14d', 0, 0, 0, [H2, 0, 0], 12).b(.03, .1, .04, '#c28b18', 0, 0, 0).mesh(g, { x: .32, y: .95, z: -1.0 });
    hold(kid, 'eR', P().b(.2, .06, .11, '#ffffff', 0, 0, 0).b(.05, .02, .05, '#ff4d6d', .05, .035, 0).b(.05, .02, .05, '#19b9d8', -.05, .035, 0).mesh(new THREE.Group()), .18, -.52, .12);
    st.step.push((n) => {
      const hv = X.hov ? X.hov() : null;
      ['c1', 'c2', 'c3'].forEach((k) => { const m = M[k]; if (m.slam > 0) { m.slam--; m.y = [0, -.1, -.13, -.13, .03, .05, .02][m.slam]; } else m.y += ((hv === k ? .055 : 0) - m.y) * .6; m.cart.position.y = .97 + m.y; });
      const px = (c, col, ...r) => { c.fillStyle = col; for (let i = 0; i < r.length; i += 4) c.fillRect(r[i], r[i + 1], r[i + 2], r[i + 3]); };
      /* one big picture per screen */
      let c = M.c1.T.g; const by = 7 + Math.round(Math.sin(n * .35) * 2), gx = 32 - (n % 44); px(c, '#3b3fae', 0, 0, 32, 20); px(c, '#5a5fd0', 0, 14, 7, 6, 10, 12, 6, 8, 19, 15, 6, 5, 27, 13, 5, 7); px(c, '#3ddc84', gx, 0, 6, 4, gx, 15, 6, 5); px(c, '#ffffff', gx - 1, 4, 8, 1, gx - 1, 14, 8, 1); px(c, '#ffd21f', 9, by, 9, 6); px(c, '#ffffff', 14, by + 1, 3, 2, 7, by + (n % 4 < 2 ? 1 : 3), 4, 2); px(c, '#14142a', 16, by + 1, 1, 2); px(c, '#ff7a3d', 18, by + 3, 3, 2); M.c1.T.needsUpdate = true;
      c = M.c2.T.g; px(c, '#2a1210', 0, 0, 32, 20); px(c, '#ffffff', 10, 1, 12, 18); px(c, '#b9bccb', 12, 4, 8, 1, 12, 7, 6, 1, 12, 10, 8, 1, 12, 13, 5, 1); const sy = 1 + (n % 34 < 17 ? n % 17 : 17 - n % 17); px(c, '#ff5a36', 7, sy, 18, 2); M.c2.T.needsUpdate = true;
      c = M.c3.T.g; px(c, '#17123a', 0, 0, 32, 20); if (n % 14 < 10) px(c, '#ffe14d', 14, 4, 4, 12, 10, 8, 12, 4); else px(c, '#6b4fd0', 14, 4, 4, 12, 10, 8, 12, 4); M.c3.T.needsUpdate = true; M.ghost.material.opacity = n % 14 < 10 ? .42 : .16; M.c3.stC.material.color.setScalar(n % 14 < 10 ? 1 : .45);
      if (n % 3 === 0) { c = M.c2.stT.g; const u = (n % 90) / 90; c.fillStyle = '#3a2408'; c.fillRect(0, 0, 336, 58); c.fillStyle = '#ffc53d'; c.fillRect(8, 8, 320 * u, 42); c.font = '44px Anton'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = u > .5 ? '#2a1804' : '#ffffff'; c.fillText('LOADING', 168, 31); M.c2.stT.needsUpdate = true; }
      coin.rotation.y = Math.floor(n / 2) % 8 * PI / 4; plat.position.y = .7 + Math.round(Math.sin(n * .12) * 2) * .02; coin.position.y = plat.position.y + .25;
      if (clN > 0) { clN--; const u = 40 - clN; claw.position.y = u < 14 ? 1.1 - u * .021 : u < 20 ? .8 : Math.min(1.1, .8 + (u - 20) * .02); if (u === 20) word('NOPE.', [3.5, 1.5, -.6], 3); } else { claw.position.x = Math.round(Math.sin(n * .06) * 6) * .03; claw.position.z = Math.round(Math.cos(n * .045) * 6) * .03; }
    });
    st.enter = () => { [M.c2.q, M.c1.q, M.c3.q, cl].forEach((q, i) => { squash(q, 'hop', 3 + i * 3, 1.6); setTimeout(() => X.cur() === 3 && sfx('tick'), 330 + i * 250); }); setTimeout(() => X.cur() === 3 && perform(kid, 'jump', 9), 900); };
    st.step.push(() => { pal2.mood = kid.script[kid.si][0] === 'cheer' ? 'laugh' : null; });
    hot('claw', 3, [cl], 'Prize machine · try your luck'); HOT.claw.act = () => { if (clN) return; clN = 40; sfx('bleep'); };
    chaiCup(3, g, 2.62, .05, -.3, 1.2);
  }

  /* ================= 2 · FRAMES · Newsprint ================= */
  {
    const st = room(2, { left: '#f0eadb', back: '#e4dcc8', trim: '#6b6252', slab: '#4a4236', f1: '#cfc6b2', f2: '#c2b8a2', f3: '#d8d0be', floor: 'plank', frame: '#6b6252', skirt: '#8a7f6a' }), g = st.g;
    facade(2, { name: 'THE DAILY FRAME', bg: '#efe6cf', fg: '#1a1713', font: '32px "Special Elite"', pipe: '#6b6252' });
    const tl = new THREE.TextureLoader(), tx = []; for (let i = 0; i < 6; i++) { const t = tl.load('assets/photos/p' + (i + 1) + '.jpg'); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; tx.push(t); }
    const SPOT = [[.42, B + .03, 0, .9], [1.02, B + .03, 0, .82], [3.3, B + .03, 0, .88], [.03, -.72, H2, .9], [.03, -1.42, H2, .82], [.03, -2.2, H2, .9]];
    SPOT.forEach((sp, i) => { const land = i === 4, w = land ? .56 : .4, h = land ? .42 : .53; const q = new THREE.Group(); q.position.set(sp[0], sp[3], sp[1]); q.rotation.y = sp[2]; q.rotation.z = 0; g.add(q); P().b(w + .1, h + .1, .04, '#1a1713', 0, 0, 0).b(w + .06, h + .06, .045, '#ffffff', 0, 0, 0).c(.02, .02, .03, '#ff6a1f', 0, h / 2 + .1, .01, [H2, 0, 0], 8).l([0, h / 2 + .1, 0], [-w / 3, h / 2 + .04, 0], .008, '#1a1713').l([0, h / 2 + .1, 0], [w / 3, h / 2 + .04, 0], .008, '#1a1713').mesh(q, { nc: 1 }); card(w, h, tx[i], 0, 0, .025, 0, q); hot('f' + i, 2, [q], 'Frame 0' + (i + 1)); add(st, q); });
    /* the press: feed roll, two cylinders, belt, delivery stack */
    const pr = new THREE.Group(); pr.position.set(2.0, 0, -2.25); g.add(pr); add(st, pr);
    { const p = P(); [-.3, .3].forEach((z) => p.x([[-.75, 0], [.85, 0], [.85, .34], [.45, .42], [.4, .95], [-.3, 1.0], [-.36, .5], [-.75, .44]], .05, '#5a5144', 0, .04, z - .025)); p.b(1.55, .08, .56, '#3a3329', .05, .1, 0).b(.5, .05, .5, '#8a7f6a', .85, .42, 0).b(.06, .4, .06, '#3a3329', 1.02, .2, .2).b(.06, .4, .06, '#3a3329', 1.02, .2, -.2).c(.05, .05, .1, '#ff6a1f', .2, .78, .34, [H2, 0, 0]).c(.05, .05, .1, '#ffffff', .04, .78, .34, [H2, 0, 0]).b(.18, .1, .02, '#ffffff', -.5, .32, .335).mesh(pr); }
    const roll = (r, c, x, y) => { const q = new THREE.Group(); q.position.set(x, y, 0); pr.add(q); P().c(r, r, .52, c, 0, 0, 0, [H2, 0, 0], 16).b(r * 1.6, .03, .54, '#1a1713', 0, 0, 0).b(.03, r * 1.6, .54, '#1a1713', 0, 0, 0).mesh(q); return q; };
    const rolls = [roll(.2, '#ffffff', -.52, .68), roll(.17, '#6b6252', 0, .84), roll(.17, '#a89d86', .04, .5)]; P().l([-.5, .87, 0], [-.05, 1.0, 0], .012, '#ffffff').b(.5, .01, .46, '#ffffff', -.27, .94, 0, [0, 0, .27]).b(.55, .01, .46, '#ffffff', .4, .5, 0, [0, 0, -.12]).mesh(pr);
    const newsT = canvasTex(64, 84, (c) => { c.fillStyle = '#f4eddb'; c.fillRect(0, 0, 64, 84); c.fillStyle = '#1a1713'; c.font = '13px Anton'; c.textAlign = 'center'; c.fillText('THE FRAME', 32, 15); c.fillRect(4, 19, 56, 1); c.fillRect(5, 23, 32, 26); c.fillStyle = '#ff6a1f'; c.beginPath(); c.arc(21, 36, 9, 0, 7); c.fill(); c.fillStyle = '#6b6252'; for (let i = 0; i < 9; i++) c.fillRect(40, 24 + i * 3, 19 - (i * 5) % 7, 1); for (let i = 0; i < 9; i++) { c.fillRect(5, 54 + i * 3, 25, 1); c.fillRect(34, 54 + i * 3, 25 - (i * 3) % 8, 1); } }, 1);
    const stackP = P(); for (let i = 0; i < 7; i++) stackP.b(.36, .02, .44, i % 2 ? '#ffffff' : '#ddd3bd', .86 + (i % 3) * .01, .46 + i * .02, (i % 2) * .012); stackP.mesh(pr); const top = card(.34, .43, newsT, .86, .605, 0, 0, pr); top.rotation.x = -H2;
    /* sheets leaving the press on a drawn arc */
    const sheets = []; for (let i = 0; i < 7; i++) { const m = card(.26, .34, newsT, 0, 0, 0, 0, g, { dbl: 1 }); m.castShadow = true; sheets.push(m); } let fast = 0, pn = 0;
    /* photographer, tripod, flash */
    const ph = cast(st, human({ skin: '#a56a43', hair: '#1a1713', style: 'bob', top: '#ff6a1f', pants: '#4a4236', shoes: '#1a1713', strap: '#1a1713', scarf: '#ffffff' }), 3.02, -1.12, PI / 4, 0, [['shoot', 34], ['review', 26], ['think', 20], ['shoot', 30], ['wave', 18]]); { const c = P().b(.2, .13, .1, '#1a1713', 0, 0, 0).c(.05, .055, .09, '#6b6252', 0, 0, .09, [H2, 0, 0]).b(.07, .04, .07, '#1a1713', 0, .08, 0).mesh(new THREE.Group()); hold(ph, 'eR', c, .28, -.5, .06, [1.9, 0, 0]); }
    const flash = P().geo(new THREE.OctahedronGeometry(.2), '#ffffff', 0, 0, 0, [0, 0, 0], [1.6, 1.6, .3]).mesh(g, { op: 0, fx: 1, x: 3.2, y: .74, z: -.9 }); flash.rotation.y = PI / 4;
    /* bundles, typewriter desk, ladder */
    const bundle = (x, z, n, ry) => { const p = P(); for (let i = 0; i < n; i++) p.b(.42, .045, .32, i % 2 ? '#ffffff' : '#e4dcc8', (i % 3) * .012, .05 + i * .046, 0); p.b(.03, n * .046 + .02, .34, '#6b6252', 0, .03 + n * .023, 0).b(.44, n * .046 + .02, .03, '#6b6252', 0, .03 + n * .023, 0); const m = p.mesh(g, { x, z, ry }); const t = card(.3, .4, newsT, 0, .055 + n * .046, 0, 0, m); t.rotation.x = -H2; t.rotation.z = H2; return add(st, m); };
    const b1 = bundle(3.45, -.42, 7, .3); bundle(3.6, -1.75, 4, -.2); bundle(.38, -.36, 5, H2 + .2);
    const td = new THREE.Group(); td.position.set(1.0, 0, -1.02); td.rotation.y = .25; g.add(td); add(st, td); P().b(.78, .05, .5, '#8a7f6a', 0, .5, 0).b(.05, .48, .42, '#6b6252', -.34, .25, 0).b(.05, .48, .42, '#6b6252', .34, .25, 0).b(.68, .16, .4, '#7a705c', 0, .4, 0).b(.36, .1, .28, '#1a1713', -.08, .58, .02).b(.32, .1, .12, '#1a1713', -.08, .66, -.08).c(.035, .035, .42, '#6b6252', -.08, .74, -.08, [0, 0, H2]).b(.24, .2, .01, '#ffffff', -.08, .84, -.1, [-.15, 0, 0]).c(.05, .05, .1, '#ffffff', .28, .575, .1).b(.012, .14, .012, '#ff6a1f', .28, .65, .1, [0, 0, .2]).mesh(td);
    const keyM = P(); for (let i = 0; i < 12; i++) keyM.c(.014, .014, .02, '#ffffff', -.2 + (i % 6) * .05, .64, .06 + (i > 5 ? .05 : 0), undefined, 6); const keysN = keyM.mesh(td); 
    st.step.push((n) => {
      const sp = fast > 0 ? 3 : 1; if (fast > 0) fast--; pn += sp; rolls.forEach((q, i) => { q.rotation.z -= (i === 1 ? -.24 : .24) * sp; }); pr.children[0].position.y = fast > 0 ? (n % 2) * .012 : 0;
      sheets.forEach((m, i) => { const u = ((pn * .5 + i * 9) % 63) / 63; if (u < .45) { const v = u / .45; m.visible = true; m.position.set(2.85 + v * 1.7, .62 + Math.sin(v * PI) * .75 - v * .2, -2.25 + v * .9 + Math.sin(i * 2) * .3 * v); m.rotation.set(-H2 + v * 2.2 + i, v * 3 + i, v * 1.5); } else m.visible = false; });
      const f = n % 64; flash.material.opacity = f === 20 ? 1 : f === 21 ? .45 : 0; flash.scale.setScalar(f === 21 ? 1.6 : 1); if (f === 20 && X.cur() === 2 && X.idle()) word('SNAP', [3.2, 1.2, -.95], 2); keysN.position.y = n % 7 < 3 ? -(n % 2) * .012 : 0; });
    st.enter = () => { fast = 34; perform(ph, 'shoot', 20); };
    hot('press', 2, [pr], 'Printing press · run it'); HOT.press.act = () => { fast = 46; squash(pr, 'pop', 0, .5); word('CHUG CHUG', [2.0, 1.35, -2.0], 2); sfx('tchk'); setTimeout(() => sfx('tchk'), 200); setTimeout(() => sfx('tchk'), 400); }; hot('photog', 2, [ph.g], 'The photographer'); HOT.photog.act = () => { perform(ph, 'shoot', 16); X.openRoll(); }; hot('type', 2, [td], 'Typewriter'); HOT.type.act = () => { squash(td, 'pop'); word('CLACK DING', [1.0, 1.1, -1.0], 2); sfx('click'); setTimeout(() => sfx('ding'), 260); };
    chaiCup(2, g, 2.87, .6, -2.42, .9);
  }

  /* ================= 1 · DAY JOB · After Hours ================= */
  {
    const st = room(1, { left: '#a3967f', back: '#8f846f', trim: '#5a5042', slab: '#2e2920', f1: '#6e604c', f2: '#63563f', f3: '#776852', floor: 'plank', frame: '#4a4236', skirt: '#4a4236', panel: '#7a6f5b', wins: [[2.75, 3.65, .42, 1.12]] }), g = st.g;
    facade(1, { name: 'AFTER HOURS', bg: '#0b0b0b', fg: '#ff7a3d', font: '30px "Special Elite"', pipe: '#4a4236' });
    { const p = P(); for (let i = 0; i < 11; i++) p.b(.92, .035, .05, '#d8cdb4', 3.2, .47 + i * .062, B + .05, [.7, 0, 0]); p.l([2.95, 1.15, B + .07], [2.95, .44, B + .07], .01, '#4a4236').l([3.45, 1.15, B + .07], [3.45, .44, B + .07], .01, '#4a4236'); p.mesh(g, { nc: 1 }); }
    /* evidence board: five days, one red thread */
    const wbT = canvasTex(190, 104, (c) => { c.fillStyle = '#b08d5e'; c.fillRect(0, 0, 190, 104); for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#a07e50' : '#bd9a6a'; c.fillRect((i * 71) % 190, (i * 37) % 104, 2, 2); } c.fillStyle = '#ece2cc'; c.fillRect(8, 6, 118, 20); c.fillStyle = '#1a1510'; c.font = '14px "Special Elite"'; c.fillText('AI READINESS', 14, 21); [['1', 'INTAKE', 10, 38], ['2', 'FIRST PASS', 46, 62], ['3', 'CHALLENGE', 82, 36], ['4', 'BUS. CASE', 118, 60], ['5', 'READOUT', 154, 36]].forEach(([d, t, x, y], i) => { c.save(); c.translate(x + 14, y + 18); c.rotate((i % 2 ? -.06 : .05)); c.fillStyle = i === 4 ? '#ff7a3d' : '#ece2cc'; c.fillRect(-15, -18, 31, 38); c.fillStyle = '#1a1510'; c.font = '20px Anton'; c.textAlign = 'center'; c.fillText(d, 0, 4); c.font = '6px "Special Elite"'; c.fillText(t, 0, 14); c.restore(); }); }, 1);
    const wb = new THREE.Group(); wb.position.set(1.32, .86, B + .05); g.add(wb); add(st, wb); P().b(1.72, .98, .04, '#4a3a26', 0, 0, -.01).mesh(wb, { nc: 1 }); card(1.62, .89, wbT, 0, 0, .015, 0, wb);
    { const pins = [[10, 38], [46, 62], [82, 36], [118, 60], [154, 36]].map(([x, y]) => [((x + 14) / 190 - .5) * 1.62, (.5 - (y + 2) / 104) * .89, .035]); const p = P(); pins.forEach((q, i) => { p.s(.02, '#ff5a1f', q[0], q[1], q[2], undefined, 0); if (i) p.l(pins[i - 1], q, .011, '#ff5a1f'); }); p.mesh(wb, { nc: 1 }); }
    /* the desk: banker's lamp, files, phone, laptop */
    const tb = new THREE.Group(); tb.position.set(1.55, 0, -1.42); g.add(tb); add(st, tb);
    P().b(1.6, .07, .78, '#5b3d24', 0, .56, 0).b(1.52, .02, .7, '#3d5a3a', 0, .6, 0).b(.42, .5, .68, '#4a3019', -.54, .28, 0).b(.42, .5, .68, '#4a3019', .54, .28, 0).b(.34, .13, .01, '#6b4a2c', -.54, .42, .345).b(.34, .13, .01, '#6b4a2c', -.54, .26, .345).b(.34, .13, .01, '#6b4a2c', .54, .42, .345).b(.34, .13, .01, '#6b4a2c', .54, .26, .345).b(.08, .02, .02, '#d9b56a', -.54, .42, .355).b(.08, .02, .02, '#d9b56a', -.54, .26, .355).b(.08, .02, .02, '#d9b56a', .54, .42, .355).b(.08, .02, .02, '#d9b56a', .54, .26, .355)
      .c(.09, .1, .03, '#d9b56a', .6, .625, -.12).c(.014, .014, .26, '#d9b56a', .6, .76, -.12).b(.34, .1, .14, '#ff8a3d', .6, .9, -.08).b(.3, .02, .1, '#ffe2a8', .6, .845, -.08)
      .b(.2, .06, .17, '#14110d', -.6, .64, .14).b(.26, .05, .06, '#14110d', -.6, .7, .14).c(.05, .05, .02, '#d9b56a', -.6, .675, .2, [1.0, 0, 0]).b(.24, .03, .32, '#e8dcc0', -.18, .625, .1, [0, .2, 0]).b(.24, .03, .32, '#c9a86a', -.16, .655, .1, [0, -.1, 0]).b(.24, .02, .32, '#f3ead6', -.17, .68, .1, [0, .1, 0]).mesh(tb); kit('laptop', tb, .02, .02, { y: .61 });
    const coneM = P().c(.05, .5, .8, '#ffb566', 0, 0, 0, undefined, 18).mesh(g, { op: .16, fx: 1, add: 1, dbl: 1, x: 2.15, y: .48, z: -1.5 }); pool(g, 2.15, -1.2, 1.9, 0xffa040, 'lamp', .3);
    km(st, 'chairDesk', 1.62, -1.95, { ry: PI + .3 });
    /* filing cabinet, coat stand with the hat, fan, safe, client chair */
    const cabF = new THREE.Group(); cabF.position.set(.3, 0, -2.45); cabF.rotation.y = H2; g.add(cabF); add(st, cabF); P().b(.46, .98, .4, '#6b7468', 0, .52, 0).b(.48, .03, .42, '#8a9486', 0, 1.02, 0).b(.2, .22, .16, '#e8dcc0', -.06, 1.14, 0).b(.18, .12, .2, '#c9a86a', .1, 1.09, .05).mesh(cabF);
    const drw = [.2, .5, .8].map((y) => { const q = new THREE.Group(); q.position.set(0, y, .2); cabF.add(q); P().b(.4, .26, .02, '#8a9486', 0, 0, 0).b(.12, .03, .03, '#d9b56a', 0, -.02, .02).b(.14, .05, .015, '#f3ead6', 0, .07, .01).b(.36, .2, .3, '#4f574c', 0, -.02, -.16).b(.3, .1, .22, '#e8dcc0', 0, .06, -.15).mesh(q); return q; });
    const coat = new THREE.Group(); coat.position.set(.38, 0, -.95); g.add(coat); add(st, coat); P().c(.02, .025, 1.2, '#3a2a18', 0, .62, 0).b(.4, .03, .04, '#3a2a18', 0, .04, 0).b(.04, .03, .4, '#3a2a18', 0, .04, 0).c(.17, .18, .02, '#4a3f30', 0, 1.23, 0, undefined, 14).c(.1, .115, .1, '#4a3f30', 0, 1.29, 0).c(.118, .118, .025, '#ff7a3d', 0, 1.25, 0).b(.34, .62, .14, '#a88a5c', .05, .74, .06).b(.1, .5, .13, '#8f744a', .24, .78, .06).b(.36, .05, .15, '#6b5434', .05, .7, .062).b(.12, .22, .02, '#8f744a', .0, .96, .14, [0, 0, .3]).b(.12, .22, .02, '#8f744a', .12, .96, .14, [0, 0, -.3]).mesh(coat);
    const fan = new THREE.Group(); fan.position.set(3.5, 0, -2.4); g.add(fan); add(st, fan); P().c(.16, .18, .04, '#3a3329', 0, .06, 0).c(.018, .018, .72, '#8a7f6a', 0, .42, 0).mesh(fan); const fh = new THREE.Group(); fh.position.y = .85; fan.add(fh); P().c(.05, .05, .12, '#3a3329', 0, 0, -.02, [H2, 0, 0]).t(.21, .01, '#d8cdb4', 0, 0, .06).t(.13, .008, '#d8cdb4', 0, 0, .08).mesh(fh); const bl = new THREE.Group(); bl.position.z = .06; fh.add(bl); P().b(.1, .19, .012, '#ff7a3d', 0, .1, 0, [0, .4, 0]).b(.19, .1, .012, '#ff7a3d', -.09, -.05, 0, [.4, 0, .5]).b(.19, .1, .012, '#ff7a3d', .09, -.05, 0, [-.4, 0, -.5]).mesh(bl);
    km(st, 'rugRectangle', 1.0, -.3, { y: .045 }); const cchair = km(st, 'loungeChair', 3.3, -.3, { ry: PI + .5 });
    const det = cast(st, human({ glasses: '#14110d', skin: '#b9794f', hair: '#1c1420', style: 'crop', hat: 'fedora', hatc: '#6b5a40', top: '#c2a06a', shirt: '#f3ead6', tie: '#ff5a1f', pants: '#3a3329', shoes: '#14110d' }), 2.55, -2.35, PI * .9, 0, [['think', 40]]); st.live.det = det;
    const client = cast(st, human({ skin: '#8a5a3a', hair: '#17121f', style: 'bob', top: '#4a5560', shirt: '#f3ead6', pants: '#2c343b', shoes: '#14110d', s: .29 }), 3.55, -1.3, -PI * .62, .0, [['stand', 34], ['think', 30], ['stand', 20], ['wave', 14]]);
    /* pacing loop: board, window, turn, point */
    const path = [[2.55, -2.35, -2.2, 'point', 46], [2.55, -2.35, PI * .92, 'think', 30], [3.0, -1.6, .8, 'walk', 0], [3.0, -1.6, .7, 'think', 26], [2.55, -2.35, -2.2, 'walk', 0]]; let pi = 0, pc = 0; det.script = null;
    const gust = canvasTex(8, 8); let drN = [0, 0, 0];
    st.step.push((n) => {
      if (det.over) tickActor(det); else { const q = path[pi]; if (q[3] === 'walk') { const dx = q[0] - det.g.position.x, dz = q[1] - det.g.position.z, d = Math.hypot(dx, dz); if (d < .06) { pi = (pi + 1) % path.length; pc = 0; } else { det.g.position.x += dx / d * .055; det.g.position.z += dz / d * .055; det.g.rotation.y = Math.atan2(dx, dz); } det.script = [['walk', 999]]; tickActor(det); } else { det.g.rotation.y = q[2]; det.script = [[q[3], 999]]; tickActor(det); if (++pc > q[4]) { pi = (pi + 1) % path.length; pc = 0; } } }
      bl.rotation.z += 1.1; fh.rotation.y = .3 + Math.sin(n * .05) * .7; coat.rotation.z = Math.sin(n * .2) * .012;
      drw.forEach((q, i) => { if (drN[i] > 0) drN[i]--; const t = drN[i] > 0 ? .4 : .2; q.position.z += (t - q.position.z) * .5; }); coneM.material.opacity = n % 97 < 3 ? .05 : .16;
    });
    st.enter = () => { perform(client, 'wave', 14); };
    hot('wb', 1, [wb], 'The case board · AI Readiness Sprint'); hot('tbl', 1, [tb], 'Readiness check · bonus round'); hot('files', 1, [cabF], 'Case files · how the five days run'); hot('det', 1, [det.g], 'The solution architect'); hot('coat', 1, [coat], 'Hat and coat');
    st.live.drawers = () => { drN = [30, 36, 42]; sfx('clunk'); }; HOT.coat.act = () => { squash(coat, 'hop'); word('SWISH', [.4, 1.55, -.95], 1); sfx('click'); };
    chaiCup(1, g, 1.12, .61, -1.62, .9);
  }

  /* ================= 0 · CONTACT · Glasshouse ================= */
  {
    const st = room(0, { glass: 1, trim: '#e8f0ff', slab: '#5a6f9a', f1: '#a9c4ea', f2: '#c9dbf7', floor: 'tile' }), g = st.g;
    facade(0, { name: 'GLASSHOUSE CHAI', bg: '#f4f7ff', fg: '#3a3f7a', font: '600 26px "Instrument Sans"' });
    { const p = P(); for (let i = 0; i <= 5; i++) p.b(.035, 1.3, .05, '#ffffff', i * .8, .65, B - .03); for (let j = 0; j < 4; j++) p.b(.05, 1.3, .035, '#ffffff', -.03, .65, -j * 1.0); p.b(W + .06, .05, .07, '#ffffff', W / 2, 1.32, B - .03).b(.07, .05, D + .06, '#ffffff', -.03, 1.32, -D / 2).b(W, .03, .05, '#ffffff', W / 2, .62, B - .03).b(.05, .03, D, '#ffffff', -.03, .62, -D / 2); p.mesh(g); const q = P(); for (let i = 0; i < 5; i++) q.b(.76, 1.26, .015, ['#8fb8ff', '#ffb3a0', '#a0f0e8', '#c9a8ff', '#8fd0ff'][i], i * .8 + .4, .65, B - .03); for (let j = 0; j < 3; j++) q.b(.015, 1.26, .96, ['#a0f0e8', '#ffd0a0', '#b8a8ff'][j], -.03, .65, -j - .5); q.mesh(g, { op: .34, nc: 1 }); }
    /* the stall */
    const sl = new THREE.Group(); sl.position.set(.62, 0, -1.7); g.add(sl); add(st, sl);
    P().b(.6, .74, 1.9, '#ff7a4d', 0, .4, 0).b(.7, .06, 2.0, '#ffffff', 0, .8, 0).b(.02, .5, 1.76, '#ffd9c4', .31, .4, 0).c(.2, .22, .1, '#8a98b4', .02, .88, -.45).c(.13, .13, .03, '#ff5a1f', .02, .935, -.45).b(.04, 1.0, .04, '#ffffff', -.26, 1.1, -.92).b(.04, 1.0, .04, '#ffffff', -.26, 1.1, .92).b(.04, .72, .04, '#ffffff', .3, 1.1, -.92).b(.04, .72, .04, '#ffffff', .3, 1.1, .92).b(.32, .03, .5, '#c3ccdd', .06, .845, .5).mesh(sl);
    { const p = P(); for (let i = 0; i < 8; i++) p.b(.86, .03, .24, i % 2 ? '#ffffff' : '#ff5a3d', .02, 1.52, -.84 + i * .24, [0, 0, -.22]).b(.02, .1, .24, i % 2 ? '#ffffff' : '#ff5a3d', .44, 1.38, -.84 + i * .24); p.mesh(sl); }
    const sign = card(.86, .2, signTex('CHAI', 172, 40, '#c8320f', '#ffffff', '700 34px "Instrument Sans"'), .456, 1.38, 0, H2, sl);
    { const p = P(), q = P(); for (let i = 0; i < 6; i++) { const x = -.02 + (i % 2) * .15, z = .34 + (i >> 1) * .15; p.c(.036, .028, .06, '#c98246', x, .895, z, undefined, 10); q.c(.045, .034, .1, '#ffffff', x, .912, z, undefined, 10); } p.mesh(sl); q.mesh(sl, { op: .35 }); const j = P(), jl = P(); [[-.14, -.05, '#ffd27a'], [-.14, .14, '#e8a05a']].forEach(([x, z, c]) => { j.c(.06, .06, .12, c, x, .9, z, undefined, 10).c(.05, .05, .03, '#ff5a3d', x, 1.0, z); jl.c(.075, .075, .17, '#ffffff', x, .915, z, undefined, 10); }); j.mesh(sl); jl.mesh(sl, { op: .3 }); }
    const ket = new THREE.Group(); ket.position.set(.02, .96, -.45); sl.add(ket); P().c(.1, .14, .16, '#dfe6f4', 0, .08, 0).c(.05, .1, .05, '#c3ccdd', 0, .18, 0).s(.022, '#ff5a3d', 0, .22, 0).l([.1, .06, 0], [.22, .16, 0], .035, '#dfe6f4').t(.09, .014, '#3a3f7a', 0, .2, 0, undefined, PI).mesh(ket);
    const chef = cast(st, human({ skin: '#a56a43', hair: '#1c1420', style: 'crop', hat: 'topi', hatc: '#ffffff', tache: 1, top: '#4a7bd8', short: 1, apron: '#ffffff', pants: '#5a4a3a', shoes: '#c98246' }), 1.45, -1.95, .75, 0, [['pull', 90], ['wave', 20], ['pull', 60], ['stand', 14]]); st.live.chef = chef;
    const jug = P().c(.05, .04, .1, '#dfe6f4', 0, 0, 0).t(.035, .009, '#dfe6f4', .055, 0, 0).mesh(new THREE.Group()), cupH = P().c(.045, .034, .09, '#ffd9b0', 0, 0, 0).mesh(new THREE.Group()); hold(chef, 'eR', jug, 0, -.56, .1); hold(chef, 'eL', cupH, 0, -.55, .1);
    const stream = P().c(.011, .008, 1, '#c98246', 0, 0, 0, undefined, 6).mesh(g, { flat: 1 }), A1 = new THREE.Vector3(), B1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    /* glass table, chairs, a lens sculpture */
    const gt = new THREE.Group(); gt.position.set(2.35, 0, -1.0); g.add(gt); add(st, gt); P().c(.03, .03, .5, '#ffffff', 0, .27, 0).c(.2, .24, .03, '#ffffff', 0, .05, 0, undefined, 16).c(.036, .028, .05, '#c98246', .14, .59, .1, undefined, 10).c(.036, .028, .05, '#c98246', -.12, .59, -.08, undefined, 10).mesh(gt); P().c(.42, .42, .035, '#a8d8ff', 0, .54, 0, undefined, 24).c(.045, .034, .09, '#ffffff', .14, .6, .1, undefined, 10).c(.045, .034, .09, '#ffffff', -.12, .6, -.08, undefined, 10).mesh(gt, { op: .45, dw: 1 });
    const stool = (x, z) => { const m = P().c(.16, .16, .05, '#ff7a4d', 0, .32, 0, undefined, 16).c(.02, .02, .3, '#ffffff', 0, .16, 0).c(.12, .14, .02, '#ffffff', 0, .04, 0).mesh(g, { x, z }); return add(st, m); }; stool(1.95, -.5); stool(2.9, -1.3);
    const cust = cast(st, human({ skin: '#c98d62', hair: '#3a2418', style: 'bun', top: '#ffd23f', pants: '#7a5cff', shoes: '#ffffff', s: .28 }), 2.9, -1.3, -1.0, .1, [['ponder', 40], ['siphi', 22], ['ponder', 50]]); cust.seated = 1;
    const drops = [[3.3, 1.0, -2.3, .2], [2.75, 1.25, -2.55, .12], [3.65, 1.35, -1.9, .1], [1.75, 1.2, -2.6, .09]].map(([x, y, z, r], i) => { const m = P().s(r, ['#ffffff', '#ffd0a0', '#a0f0e8', '#d0b8ff'][i], 0, 0, 0, undefined, 3).mesh(g, { op: .38, x, y, z, nc: 1 }); const hi = P().s(r * .16, '#ffffff', r * .35, r * .5, r * .5, undefined, 1).mesh(m, { flat: 1 }); return { m, y, r }; });
    /* postbox and a very relaxed dog */
    const pb = new THREE.Group(); pb.position.set(3.62, 0, -.5); g.add(pb); add(st, pb); P().c(.17, .17, .62, '#ff3b2f', 0, .4, 0, undefined, 16).c(.2, .2, .06, '#ffffff', 0, .08, 0, undefined, 16).c(.2, .2, .05, '#c8200f', 0, .73, 0, undefined, 16).s(.17, '#ff3b2f', 0, .75, 0, [1, .55, 1], 2).b(.2, .035, .03, '#2a0f1a', 0, .6, .165).b(.16, .12, .02, '#ffffff', 0, .42, .168).mesh(pb); pb.rotation.y = .7; const flagM = new THREE.Group(); flagM.position.set(.18, .55, 0); pb.add(flagM); P().b(.02, .2, .02, '#ffffff', 0, .1, 0).b(.02, .08, .12, '#ffd23f', 0, .18, .05).mesh(flagM);
    const dog = new THREE.Group(); dog.position.set(2.95, .04, -.3); dog.rotation.y = .5; g.add(dog); P().s(.17, '#d9a066', 0, .1, 0, [1.7, .7, 1], 1).b(.1, .05, .12, '#f3e0c0', .22, .03, .12).mesh(dog); const dh = new THREE.Group(); dh.position.set(.3, .13, .02); dog.add(dh); P().s(.1, '#d9a066', 0, 0, 0, [1, .9, .9]).b(.1, .06, .08, '#f3e0c0', .09, -.03, 0).b(.03, .03, .03, '#2a1a14', .14, -.01, 0).b(.03, .1, .05, '#8a5a30', -.02, .02, .09, [.3, 0, 0]).b(.03, .1, .05, '#8a5a30', -.02, .02, -.09, [-.3, 0, 0]).b(.02, .008, .03, '#2a1a14', .075, .035, .05).b(.02, .008, .03, '#2a1a14', .075, .035, -.05).mesh(dh); const dt = new THREE.Group(); dt.position.set(-.28, .12, 0); dog.add(dt); P().l([0, 0, 0], [-.14, .06, 0], .035, '#d9a066').s(.025, '#f3e0c0', -.15, .065, 0).mesh(dt); let dogN = 0;
    const lights = bulbs(g, [.04, 1.3, -.02], [W, 1.3, B], 12, .3, ['#ffe2a8', '#ffffff', '#ffc27a']);
    /* steam: ink curls redrawn every few frames */
    const puff = [0, 1, 2, 3].map((i) => P().s(.05, '#ffffff', 0, 0, 0, undefined, 1).mesh(sl, { op: .5, fx: 1 })); const pour = new THREE.Vector3();
    st.step.push((n) => {
      chef.g.updateWorldMatrix(true, true); jug.getWorldPosition(A1); cupH.getWorldPosition(B1); g.worldToLocal(A1); g.worldToLocal(B1); const u = n % 1, pulling = !chef.over && chef.script[chef.si][0] === 'pull' && chef.sn % 30 > 4 && chef.sn % 30 < 23; jug.rotation.x = pulling ? 1.9 : 0; stream.visible = pulling; if (pulling) { A1.y -= .03; B1.y += .03; pour.copy(A1).sub(B1); stream.position.copy(A1).add(B1).multiplyScalar(.5); stream.scale.set(1 + (n % 2) * .5, pour.length(), 1 + (n % 2) * .5); stream.quaternion.setFromUnitVectors(UP, pour.normalize()); }
      puff.forEach((m, i) => { const v = ((n + i * 6) % 24) / 24; m.position.set(.22 + Math.sin(v * 6 + i) * .05, 1.12 + v * .42, -.45 + Math.cos(v * 5) * .04); m.scale.setScalar(.5 + v * 1.5); m.material.opacity = .55 * (1 - v); }); ket.rotation.z = n % 20 < 6 ? (n % 2 ? .04 : -.04) : 0;
      drops.forEach((q, i) => { q.m.position.y = q.y + Math.sin(n * .09 + i * 1.7) * .06; q.m.rotation.y = n * .03; const s = 1 + Math.sin(n * .18 + i) * .03; q.m.scale.set(s, 2 - s, s); }); lights.forEach((m, i) => m.material.color.setScalar((n >> 3) % 2 === i ? 1 : .8));
      dt.rotation.y = (dogN > 0 ? (n % 2 ? .8 : -.8) : Math.sin(n * .15) * .2); dh.position.y = dogN > 0 ? .22 : .11 + Math.sin(n * .13) * .008; dh.rotation.y = dogN > 0 ? -.6 : -.2; if (dogN) dogN--; flagM.rotation.x = n % 60 < 8 ? (n % 2) * .3 : 0;
    });
    st.enter = () => { perform(chef, 'wave', 22); drops.forEach((q, i) => squash(q.m, 'hop', i * 2)); };
    st.live.gt = gt; st.step.push(() => { cust.mood = chef.over ? 'laugh' : null; });
    hot('glass', 0, [gt], 'Your chai · look through the glass'); hot('stall', 0, [sl, chef.g], 'Chai stall · say hello'); hot('mail', 0, [pb], 'Postbox · message me'); hot('dog', 0, [dog], 'Resident good boy'); HOT.dog.act = () => { dogN = 30; word('WOOF', [3.1, .62, -.3], 0); sfx('woof'); }; hot('lens', 0, [drops[0].m], 'Lens drop'); HOT.lens.act = () => { drops.forEach((q, i) => squash(q.m, 'pop', i, 1.5)); sfx('ding'); };
    chaiCup(0, g, .62, .835, -.98, 1.0);
  }
  return S;
}
