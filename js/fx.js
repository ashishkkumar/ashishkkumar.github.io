/* Page-side animation: sound-effect lettering pinned to the 3D set, click effects, stamped titles, cursor ink, title cards.
   Everything here is redrawn by the same 12 fps drawing clock as the characters. */
export function initFx(X) {
  const { $, RM, FINE, UNI, NAMES, camera, cv, PITCH, state, THREE } = X;
  const cx = $('#trail'), g = cx.getContext('2d'), host = document.getElementById('words'), v = new THREE.Vector3();
  let parts = [], ink = [], words = [], dpr = 1;
  const size = () => { dpr = Math.min(1.5, devicePixelRatio || 1); cx.width = innerWidth * dpr; cx.height = innerHeight * dpr; }; size(); addEventListener('resize', size);
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ----- lettering in the scene ----- */
  function word(txt, pos, lv) {
    const s = state(); if (RM || s.cur !== lv || s.tw < 1 || !host) return; if (words.length > 4) kill(words[0]);
    const el = document.createElement('span'); el.className = 'word'; [...txt].forEach((c, i) => { const q = document.createElement('i'); q.textContent = c === ' ' ? '\u00a0' : c; q.style.setProperty('--r', rnd(-9, 9).toFixed(1) + 'deg'); q.style.setProperty('--y', rnd(-4, 4).toFixed(1) + 'px'); q.style.animationDelay = (i * 42) + 'ms'; el.appendChild(q); }); el.style.setProperty('--tilt', rnd(-9, 5).toFixed(1) + 'deg'); host.appendChild(el);
    const w = { el, p: [pos[0], pos[1] + lv * PITCH, pos[2]], n: 0, lv }; words.push(w); place(w);
  }
  const kill = (w) => { w.el.remove(); words = words.filter((q) => q !== w); };
  function place(w) { v.set(...w.p).project(camera); const r = cv.getBoundingClientRect(); w.el.style.left = (v.x * .5 + .5) * r.width + 'px'; w.el.style.top = (-v.y * .5 + .5) * r.height + 'px'; }

  /* ----- one click effect per universe ----- */
  function tap(x, y, lv, hit) {
    if (RM) return; const k = hit ? 1.25 : .8, push = (o) => parts.push(Object.assign({ x, y, n: 0, lv }, o));
    if (lv === 5) { push({ t: 'star', life: 5, r: 34 * k, c: ['#ffe600', '#ff2e93', '#00e5ff'][Math.random() * 3 | 0], a: rnd(0, 6), s: Array.from({ length: 22 }, (_, i) => (i % 2 ? .52 : 1) * rnd(.82, 1.12)) }); for (let i = 0; i < 9; i++) push({ t: 'ray', life: 5, a: i * .7 + rnd(-.2, .2), r: rnd(38, 52) * k, l: rnd(14, 34) * k }); }
    if (lv === 4) { push({ t: 'ring', life: 8, c: '#00e5ff', r: 8, vr: 8 * k }); push({ t: 'ring', life: 8, c: '#ff2e93', r: 2, vr: 6 * k }); for (let i = 0; i < 8; i++) { const a = i * .785; push({ t: 'spark', life: 8, vx: Math.cos(a) * 9 * k, vy: Math.sin(a) * 9 * k, c: i % 2 ? '#00e5ff' : '#ff2e93' }); } }
    if (lv === 3) for (let i = 0; i < 12; i++) push({ t: 'px', life: 12, vx: Math.round(rnd(-7, 7)), vy: rnd(-13, -4) * k, w: [4, 8, 8, 12][i % 4], c: ['#ffe14d', '#23c4e0', '#3ddc84', '#ff5a36', '#ffffff'][i % 5] });
    if (lv === 2) { push({ t: 'splat', life: 26, r: 15 * k, c: hit ? '#ff6a1f' : '#1a1713', d: Array.from({ length: 13 }, () => [rnd(0, 6.28), rnd(.5, 2.3), rnd(.08, .34)]) }); }
    if (lv === 1) { push({ t: 'ember', life: 10, r: 46 * k }); for (let i = 0; i < 9; i++) push({ t: 'ash', life: 16, vx: rnd(-3, 3), vy: rnd(-7, -2), c: i % 3 ? '#ff7a3d' : '#ffe2a8' }); }
    if (lv === 0) { for (let i = 0; i < 3; i++) push({ t: 'drop', life: 13, d: i * 2, r: 6, vr: 6 * k }); for (let i = 0; i < 6; i++) push({ t: 'bub', life: 18, vx: rnd(-2.4, 2.4), vy: rnd(-5, -2), r: rnd(3, 8) }); }
  }
  const poly = (fn, n) => { g.beginPath(); for (let i = 0; i < n; i++) { const [a, b] = fn(i); i ? g.lineTo(a, b) : g.moveTo(a, b); } g.closePath(); };
  const DRAW = {
    star(p) { const k = [.5, 1.15, 1, 1.05, .9][p.n] || 1, f = (m) => (i) => [p.x + Math.cos(p.a + i * Math.PI / 11) * p.r * p.s[i] * k * m, p.y + Math.sin(p.a + i * Math.PI / 11) * p.r * p.s[i] * k * m]; g.fillStyle = '#0b0b14'; poly(f(1.2), 22); g.fill(); g.fillStyle = p.c; poly(f(1), 22); g.fill(); g.fillStyle = '#fff'; poly(f(.5), 22); g.fill(); },
    ray(p) { const o = p.r + p.n * 9; g.strokeStyle = '#0b0b14'; g.lineWidth = Math.max(1, 6 - p.n); g.beginPath(); g.moveTo(p.x + Math.cos(p.a) * o, p.y + Math.sin(p.a) * o); g.lineTo(p.x + Math.cos(p.a) * (o + p.l), p.y + Math.sin(p.a) * (o + p.l)); g.stroke(); },
    cup(p) { p.h.push([p.x, p.y]); if (p.h.length > 7) p.h.shift(); p.y += 34 + p.n * 1.6; p.x += Math.sin(p.n * .7) * 9; g.lineCap = 'round'; g.lineJoin = 'round'; [[15, '#0b0b14'], [9, p.c]].forEach(([w, c]) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); p.h.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.lineTo(p.x, p.y); g.stroke(); }); g.fillStyle = '#0b0b14'; g.beginPath(); g.moveTo(p.x - 19, p.y - 6); g.lineTo(p.x + 19, p.y - 6); g.lineTo(p.x + 13, p.y + 28); g.lineTo(p.x - 13, p.y + 28); g.fill(); g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x - 15, p.y - 2); g.lineTo(p.x + 15, p.y - 2); g.lineTo(p.x + 10, p.y + 24); g.lineTo(p.x - 10, p.y + 24); g.fill(); },
    ring(p) { p.r += p.vr; g.strokeStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 12; g.lineWidth = 3; g.globalAlpha = 1 - p.n / p.life; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(p.x + Math.cos(i * 1.0472) * p.r, p.y + Math.sin(i * 1.0472) * p.r); g.stroke(); },
    spark(p) { g.strokeStyle = p.c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x, p.y); p.x += p.vx; p.y += p.vy; g.lineTo(p.x, p.y); g.stroke(); },
    px(p) { p.x += p.vx; p.y += p.vy; p.vy += 2.2; g.fillStyle = '#0b0b14'; g.fillRect(Math.round(p.x / 4) * 4 - 2, Math.round(p.y / 4) * 4 - 2, p.w + 4, p.w + 4); g.fillStyle = p.c; g.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.w, p.w); },
    splat(p) { const k = Math.min(1, .4 + p.n * .3); g.globalAlpha = p.n > 18 ? 1 - (p.n - 18) / 8 : .92; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * k, 0, 7); g.fill(); p.d.forEach(([a, d, s]) => { g.beginPath(); g.arc(p.x + Math.cos(a) * d * p.r * k, p.y + Math.sin(a) * d * p.r * k, s * p.r * k, 0, 7); g.fill(); }); },
    ember(p) { const a = 1 - p.n / p.life, q = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1 + p.n * .12)); q.addColorStop(0, 'rgba(255,226,168,' + a + ')'); q.addColorStop(.25, 'rgba(255,122,61,' + a * .6 + ')'); q.addColorStop(1, 'rgba(255,122,61,0)'); g.fillStyle = q; g.fillRect(p.x - 99, p.y - 99, 198, 198); },
    ash(p) { p.x += p.vx + Math.sin(p.n + p.vx) * 1.5; p.y += p.vy; g.globalAlpha = 1 - p.n / p.life; g.fillStyle = p.c; g.fillRect(p.x, p.y, 3, 3); },
    drop(p) { if (p.n < p.d) return; p.r += p.vr; g.globalAlpha = .9 * (1 - p.n / p.life); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(160,220,255,.9)'; g.beginPath(); g.arc(p.x, p.y, p.r + 4, 0, 7); g.stroke(); },
    bub(p) { p.x += p.vx; p.y += p.vy; g.globalAlpha = 1 - p.n / p.life; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .22, 0, 7); g.fill(); }
  };
  if (FINE && !RM) cv.addEventListener('pointermove', (e) => { ink.push({ x: e.clientX, y: e.clientY, n: 0 }); if (ink.length > 40) ink.shift(); }, { passive: true });
  function trail(lv) {
    ink = ink.filter((p) => ++p.n < 6); if (ink.length < 2) return; const path = () => { g.beginPath(); ink.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); };
    g.lineCap = g.lineJoin = 'round';
    if (lv === 5) { for (const [w, c, dx] of [[9, '#0b0b14', 0], [4, '#00e5ff', -2], [4, '#ff2e93', 2], [3, '#ffe600', 0]]) { g.save(); g.translate(dx, 0); g.lineWidth = w; g.strokeStyle = c; path(); g.stroke(); g.restore(); } }
    else if (lv === 4) { g.lineWidth = 2; g.strokeStyle = '#00e5ff'; g.shadowColor = '#ff2e93'; g.shadowBlur = 14; path(); g.stroke(); }
    else if (lv === 3) ink.forEach((p, i) => { if (i % 3) return; g.fillStyle = ['#ffe14d', '#23c4e0', '#ff5a36'][i % 3]; const w = 8 - p.n; g.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, w, w); });
    else if (lv === 0) ink.forEach((p, i) => { if (i % 4) return; g.globalAlpha = .5 * (1 - p.n / 6); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, 4 + p.n * 1.5, 0, 7); g.stroke(); });
  }
  function streaks() { if (RM) return; ['#ffe600', '#00e5ff', '#ffe14d', '#efe6cf', '#ff7a3d', '#ffffff'].forEach((c, i) => parts.push({ t: 'cup', x: innerWidth * (.3 + i * .08), y: -60 - i * 70, n: 0, life: 40, c, h: [] })); }
  let dirty = false;
  function step() {
    words.slice().forEach((w) => { if (++w.n > 13 || state().tw < 1 || state().cur !== w.lv) kill(w); else { place(w); if (w.n > 10) w.el.classList.add('out'); } });
    if (!dirty && !parts.length && ink.length < 2) return; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); dirty = parts.length > 0 || ink.length > 1;
    g.save(); trail(state().cur); g.restore();
    parts.forEach((p) => { g.save(); DRAW[p.t](p); g.restore(); p.n++; }); parts = parts.filter((p) => p.n < p.life);
  }

  /* ----- titles are stamped one letter at a time; the full text stays readable to assistive tech ----- */
  function title(d) {
    const h = d.querySelector('h2'); if (!h || RM) return; const t = h.textContent; h.setAttribute('aria-label', t); h.textContent = '';
    let i = 0; t.split(' ').forEach((w, wi, all) => { const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); [...w].forEach((c) => { const q = document.createElement('i'); q.textContent = c; q.style.animationDelay = Math.min(900, i++ * 24) + 'ms'; s.appendChild(q); }); h.appendChild(s); if (wi < all.length - 1) h.appendChild(document.createTextNode(' ')); });
    d.classList.remove('in'); void d.offsetWidth; d.classList.add('in');
  }
  /* ----- cold-open cards ----- */
  const tc = document.getElementById('titles');
  function card(lv) { if (!tc) return; if (lv < 0) { tc.classList.add('end'); setTimeout(() => { tc.hidden = true; tc.classList.remove('end'); }, 420); return; } tc.hidden = false; tc.dataset.u = UNI[lv].id; tc.querySelector('b').textContent = UNI[lv].name; tc.querySelector('small').textContent = 'Universe ' + (6 - lv) + ' of 6 · ' + NAMES[lv]; const q = tc.querySelector('div'); q.classList.remove('go'); void q.offsetWidth; q.classList.add('go'); }

  /* ----- buttons lean toward the pointer ----- */
  if (FINE && !RM) document.addEventListener('pointermove', (e) => { const b = e.target.closest && e.target.closest('.btn'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(2)); b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(2)); }, { passive: true });
  return { word, tap, step, streaks, title, card };
}
