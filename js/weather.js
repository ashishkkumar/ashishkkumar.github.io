/* Weather indoors: one small pool of pieces, re-cast for whichever universe is on stage and redrawn on twos. Never inked, never clickable. */
import * as THREE from 'three';
import { FXL } from './kit.js';
export function initWeather(X) {
  const N = 54, box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .95 }), N), orb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .42 }), 16);
  [box, orb].forEach((m) => { m.layers.set(FXL); m.frustumCulled = false; m.visible = false; X.scene.add(m); });
  const D = new THREE.Object3D(), C = new THREE.Color(), r = (a, b) => a + Math.random() * (b - a), W = 4, Z = 3; let lv = -1, ps = [], gust = 0, pile = {}, count = 0, clear = 0;
  const PAL = { 5: ['#ffffff', '#ffe600', '#ff2e93', '#00c2d8'], 4: ['#00e5ff', '#ffffff', '#ff9ad0'], 3: ['#ffe14d', '#23c4e0', '#ff5a36', '#3ddc84', '#f7a8d0'], 2: ['#ffffff', '#f4eddb', '#ddd3bd'], 1: ['#ffe2a8', '#ffcf8a'], 0: ['#ffffff'] };
  const NUM = { 5: 14, 4: 30, 3: 20, 2: 12, 1: 34, 0: 12 };
  const fresh = (i, top) => ({ x: r(.1, W - .1), y: top ? r(1.5, 2.4) : r(0, 2), z: -r(.1, Z - .1), v: r(.6, 1.4), p: r(0, 7), i });
  const lane = (q) => { q.x = r(.06, .3); q.z = -r(.15, 2.0); }; // floor 3: pixels keep to the left wall, clear of the machines
  const cast = (l) => { lv = l; pile = {}; count = clear = 0; const n = Math.round(NUM[l] * (X.lite() ? .5 : 1)); ps = Array.from({ length: n }, (_, i) => { const q = fresh(i, l === 3); if (l === 2) { q.y = .06; q.up = 0; } if (l === 3) { q.y += i * .16; lane(q); } return q; }); const pal = PAL[l]; for (let i = 0; i < N; i++) box.setColorAt(i, C.set(pal[i % pal.length])); box.instanceColor.needsUpdate = true; };
  const set = (m, i, x, y, z, sx, sy, sz, a, b, c) => { D.position.set(x, y + lv * X.PITCH, z); D.scale.set(sx, sy, sz); D.rotation.set(a || 0, b || 0, c || 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); };
  return {
    gust(v) { gust = Math.min(1.5, gust + v); },
    step(n, l, on, day, plat) {
      if (!on) { box.visible = orb.visible = false; if (l !== lv) lv = -1; return; } if (l !== lv) cast(l); gust *= .9; const orbs = l === 0; box.visible = !orbs; orb.visible = orbs; let k = 0;
      if (clear > 0 && --clear === 0) { pile = {}; count = 0; ps.forEach((q) => { if (q.land) { Object.assign(q, fresh(q.i, 1), { land: 0 }); lane(q); } }); }
      ps.forEach((q) => {
        if (l === 5) { if (!day) return; q.x += .035 + gust * .12; q.y += Math.sin(n * .16 + q.p) * .022 - .006; q.z += Math.sin(n * .1 + q.p) * .012; if (q.x > W + 1.4 || q.y < .1) Object.assign(q, fresh(q.i, 0), { x: -1.2, y: r(1.1, 2.4) }); set(box, k++, q.x, q.y, q.z, .07, .012, .05, n * .3 + q.p, n * .2, q.p); }
        else if (l === 4) { q.y -= .13 * q.v; if (q.y < .08) Object.assign(q, fresh(q.i, 1)); const lat = (q.x - 2 - (q.z + 1.5)) * .7071, d = lat - plat, b = Math.abs(d) < .7 ? Math.sign(d || 1) * (.7 - Math.abs(d)) * .6 : 0; set(box, k++, q.x + b * .7071, q.y, q.z - b * .7071, .012, .2 * q.v, .012); }
        else if (l === 3) { if (!q.land) { q.y -= .07; const gx = Math.floor(q.x / .1), gz = Math.floor(-q.z / .1), key = gx + ',' + gz, h = .06 + (pile[key] || 0) * .06; if (q.y <= h) { q.y = h; q.land = 1; q.x = gx * .1 + .05; q.z = -(gz * .1 + .05); pile[key] = (pile[key] || 0) + 1; if (++count >= ps.length * .9 && !clear) clear = 10; } } const s = clear && q.land ? (clear % 2 ? .0001 : .085) : .06; set(box, k++, Math.round(q.x * 20) / 20, Math.round(q.y * 20) / 20, Math.round(q.z * 20) / 20, s, s, s); }
        else if (l === 2) { if (gust > .3 && !q.up && Math.random() < .5) q.up = r(.6, 1) * gust; if (q.up) { q.y += q.up * .13; q.up -= .09; q.x += .05; q.z += Math.sin(q.p + n * .3) * .04; if (q.x > W - .1) q.x = .15; if (q.y <= .06) { q.y = .06; q.up = 0; } } const f = q.y > .07; set(box, k++, q.x, q.y, Math.max(-Z + .1, Math.min(-.1, q.z)), .17, .006, .23, f ? Math.sin(n * .6 + q.p) * .8 : 0, q.p, f ? Math.cos(n * .5 + q.p) * .7 : 0); }
        else if (l === 1) { q.x += Math.sin(n * .05 + q.p) * .006 + gust * .03; q.y += Math.cos(n * .04 + q.p * 2) * .005; if (q.x > W) q.x = .1; const g = .5 + .5 * Math.sin(n * .15 + q.p * 3); set(box, k++, q.x, .15 + (q.y % 1.2), q.z, .014 * g + .004, .014 * g + .004, .014 * g + .004); }
        else { q.y += .022 * q.v; q.x += Math.sin(n * .12 + q.p) * .012; if (q.y > 2.1) Object.assign(q, fresh(q.i, 0), { y: .1 }); const s = (.025 + (q.i % 4) * .013) * Math.min(1, (2.1 - q.y) * 3); set(orb, k++, q.x, q.y, q.z, s, s, s); }
      });
      const m = orbs ? orb : box; m.count = k; m.instanceMatrix.needsUpdate = true;
    }
  };
}
