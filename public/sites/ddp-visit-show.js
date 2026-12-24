// Paints the moving picture for the metal wall of the DDP: 1024 x 128 units on half as many dots, 43 cm each, for 222 m of facade, a few rows below it for the
// light on the ground and for the beams. Everything here is drawn by our own hand; the real pieces are only a hint of the moods.
const { sin, cos, PI, random, floor, min, max } = Math, TAU = PI * 2;
export const W = 1024, WALL = 128, H = 160, BEAM = 148; // rows: wall 0..127, ground light 131..139, beam colours 144..159
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); };
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
// fixed random numbers, so that every visitor sees the same picture at the same moment
const R = (() => { let s = 7; return Array.from({ length: 512 }, () => (s = s * 16807 % 2147483647) / 2147483647); })();
const r = i => R[((i % 512) + 512) % 512], ease = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, wrap = (x, w) => ((x % w) + w) % w;

export function createShow(drawChair) {
  const c = canvas(W / 2, H / 2), S = {}; c.scale(.5, .5);
  const sprite = (k, w, h, f) => S[k] ||= (() => { const q = canvas(w, h); f(q, w, h); return q.canvas; })();
  const glow = (k, col) => sprite('g' + k, 64, 64, q => { const g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, rgb(col)); g.addColorStop(.25, rgb(col, .55)); g.addColorStop(1, rgb(col, 0)); q.fillStyle = g; q.fillRect(0, 0, 64, 64); });
  const put = (im, x, y, s, a = 1, rot = 0) => { c.globalAlpha = a; if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(im, -s / 2, -s / 2, s, s); c.restore(); } else c.drawImage(im, x - s / 2, y - s / 2, s, s); c.globalAlpha = 1; };
  const fill = (a, b, d) => { const g = c.createLinearGradient(0, 0, 0, WALL); g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, d || b); c.fillStyle = g; c.fillRect(0, 0, W, WALL); };
  const leaf = (k, col, vein) => sprite(k, 48, 48, q => { q.translate(24, 24); q.fillStyle = col; q.beginPath(); if (k === 'maple') { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU - PI / 2, d = i % 2 ? 8 : 21 - 5 * Math.abs(cos(a / 2 + PI / 4)); q[i ? 'lineTo' : 'moveTo'](cos(a) * d, sin(a) * d); } } else { q.moveTo(0, -20); q.bezierCurveTo(17, -14, 14, 12, 0, 20); q.bezierCurveTo(-14, 12, -17, -14, 0, -20); } q.fill(); if (vein) { q.strokeStyle = vein; q.lineWidth = 2; q.beginPath(); q.moveTo(0, -14); q.lineTo(0, 18); q.stroke(); } });
  const flake = () => sprite('flake', 48, 48, q => { q.translate(24, 24); q.strokeStyle = '#fff'; q.lineWidth = 2.4; for (let i = 0; i < 6; i++) { q.rotate(TAU / 6); q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -20); q.moveTo(-6, -17); q.lineTo(0, -11); q.lineTo(6, -17); q.stroke(); } });

  // the long line of the place: wall and gate, stadium lamps, runner, the plaza's curve. One stroke, drawn once a round
  const story = (() => {
    const p = [[0, 104]]; const to = (...a) => { for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); };
    for (let x = 20; x < 170; x += 24) to(x, 104, x, 62, x + 5, 62, x + 5, 54, x + 14, 54, x + 14, 62, x + 24, 62);      // battlement
    for (const x of [196, 246]) { to(x, 104, x, 78); for (let a = 0; a <= 10; a++) to(x + 19 - 19 * cos(a / 10 * PI), 78 - 22 * sin(a / 10 * PI)); to(x + 38, 104); } // two arches of the water gate
    to(330, 104, 338, 34, 322, 34, 322, 14, 372, 14, 372, 34, 356, 34, 364, 104);                                          // lamp tower
    for (let i = 0; i <= 40; i++) to(390 + i * 5, 104 - 34 * sin(i / 40 * PI));                                              // stand of the stadium
    to(612, 104, 624, 82, 620, 62, 610, 72); to(620, 62, 634, 70); to(620, 62, 622, 52); for (let i = 0; i <= 10; i++) to(623 + 7 * sin(i / 10 * TAU), 45 + 7 * cos(i / 10 * TAU)); to(621, 62, 624, 82, 640, 92, 646, 104); // runner
    for (let i = 0; i <= 80; i++) { const k = i / 80; to(670 + k * 320, 100 - 66 * sin(k * PI) ** .6 * (1 - .3 * cos(k * 7))); }     // the plaza
    to(1024, 104); let L = 0; p.forEach((q, i) => { if (i) L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); q[2] = L; }); return { p, L };
  })();
  const stroke = (upto, wide, style, ox = 0, oy = 0) => {
    c.strokeStyle = style; c.lineWidth = wide; c.lineJoin = c.lineCap = 'round'; c.beginPath(); let last = story.p[0]; c.moveTo(last[0] + ox, last[1] + oy);
    for (const q of story.p) { if (q[2] > upto) { const k = (upto - last[2]) / (q[2] - last[2] || 1); last = [last[0] + (q[0] - last[0]) * k, last[1] + (q[1] - last[1]) * k]; c.lineTo(last[0] + ox, last[1] + oy); break; } c.lineTo(q[0] + ox, q[1] + oy); last = q; }
    c.stroke(); return last;
  };
  const far = (k, base, amp, f, col, top) => sprite(k, W, WALL, q => { const g = q.createLinearGradient(0, base - amp, 0, WALL); g.addColorStop(0, top); g.addColorStop(1, col); q.fillStyle = g; q.beginPath(); q.moveTo(0, WALL); for (let x = 0; x <= W; x += 8) { const a = x / W * TAU; q.lineTo(x, base - amp * (.55 * sin(a * f + r(f)) + .3 * sin(a * f * 2 + 1) + .15 * sin(a * f * 5 + 2))); } q.lineTo(W, WALL); q.fill(); });
  const roll = (im, x) => { x = -wrap(x, W); c.drawImage(im, x, 0); if (x < 0) c.drawImage(im, x + W, 0); };

  const paint = {
    // a giant present: paper, ribbon, and in the second half the lid slides away
    box(t) {
      const open = ease((t - 17) / 7) * (1 - ease((t - 36) / 3)), mid = W / 2, gap = open * 330;
      fill('#1a0508', '#3a0a10'); const g = c.createRadialGradient(mid, 80, 4, mid, 80, 380); g.addColorStop(0, '#fff2cc'); g.addColorStop(.25, '#ffb84d'); g.addColorStop(1, '#3a0a10'); c.fillStyle = g; c.fillRect(0, 0, W, WALL);
      for (let i = 0; i < 46; i++) { const a = r(i) * PI, v = 60 + r(i + 50) * 260, q = wrap(t * .32 + r(i + 90), 1); put(glow(i % 3, [[255, 230, 150], [255, 120, 140], [150, 220, 255]][i % 3]), mid + cos(a) * v * q * 2, 120 - sin(a) * v * q + 90 * q * q, 12 + r(i + 7) * 22, open * (1 - q)); }
      const paper = sprite('paper', 512, WALL, (q, w, h) => { const b = q.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#c2182f'); b.addColorStop(1, '#7c0c22'); q.fillStyle = b; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(255,190,150,.35)'; q.lineWidth = 5; for (let x = -128; x < w + 128; x += 64) { q.beginPath(); q.moveTo(x, h); q.lineTo(x + 128, 0); q.stroke(); q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 128, h); q.stroke(); } q.fillStyle = '#ffd98a'; for (let x = 0; x < w; x += 64) for (const y of [32, 96]) { q.beginPath(); q.arc(x + 32, y - 32, 5, 0, TAU); q.arc(x, y, 5, 0, TAU); q.fill(); } });
      for (const d of [-1, 1]) { const x = d < 0 ? -gap : mid + gap; c.drawImage(paper, x, 0); c.fillStyle = '#ffc861'; c.fillRect(x, 54, 512, 22); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + wrap(t * 260 * d, 700) - 90, 54, 60, 22); }
      const bow = 1 - ease((t - 15) / 2.5) * (1 - ease((t - 38) / 1.5)); if (bow > .02) { c.fillStyle = '#ffc861'; c.fillRect(mid - 14 * bow, 0, 28 * bow, WALL); c.fillStyle = '#ffdf9b'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(mid + d * 48 * bow, 56 + 3 * sin(t * 2), 50 * bow, 24 * bow, d * .35, 0, TAU); c.fill(); } c.fillStyle = '#a5182c'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(mid + d * 50 * bow, 57 + 3 * sin(t * 2), 28 * bow, 10 * bow, d * .35, 0, TAU); c.fill(); } c.fillStyle = '#fff0c4'; c.beginPath(); c.arc(mid, 60, 17 * bow, 0, TAU); c.fill(); }
    },
    stars(t) {
      fill('#060a2a', '#101a55', '#2a1a5e');
      for (let i = 0; i < 90; i++) { c.globalAlpha = .35 + .65 * (.5 + .5 * sin(t * (1 + r(i)) * 2 + i)); c.fillStyle = i % 5 ? '#dfe8ff' : '#ffe2a8'; const s = 1 + r(i + 200) * 2.4; c.fillRect(wrap(r(i) * W + t * 3 * s, W), r(i + 120) * WALL, s, s); } c.globalAlpha = 1;
      const P = [['#ff9e5e', '#8a2f4a', 58], ['#7fe0d0', '#125a86', 38], ['#ffd873', '#b85a2a', 46], ['#c9a7ff', '#3b2a8c', 32]];
      P.forEach(([a, b, s], i) => { const x = wrap(i * 300 + t * (16 + i * 5), W + 240) - 120, y = 58 + 26 * sin(i * 2 + t * .3), im = sprite('pl' + i, 128, 128, q => { const g = q.createRadialGradient(46, 42, 6, 64, 64, 62); g.addColorStop(0, a); g.addColorStop(1, b); q.fillStyle = g; q.beginPath(); q.arc(64, 64, 60, 0, TAU); q.clip(); q.fillRect(0, 0, 128, 128); q.fillStyle = 'rgba(255,255,255,.16)'; for (let k = 0; k < 5; k++) q.fillRect(0, 14 + k * 24 + r(k + i) * 8, 128, 5 + r(k + 9) * 7); }); put(im, x, y, s * 2, 1, -.35); if (i % 2 < 1) { c.strokeStyle = a; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, s * 1.6, s * .36, -.35, -.2, PI + .2); c.stroke(); } });
      for (let i = 0; i < 4; i++) { const q = wrap(t / 5 + r(i + 33), 1), x = r(i + 60 + floor(t / 5 + r(i + 33))) * W; if (q < .3) { c.strokeStyle = `rgba(255,255,255,${1 - q / .3})`; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + q * 700, q * 260); c.lineTo(x + q * 700 - 70, q * 260 - 26); c.stroke(); } }
    },
    // four seasons, ten seconds each, pushed on by a soft edge that runs along the wall
    seasons(t) {
      const k = floor(t / 10) % 4, q = t % 10, SKY = [['#5c2140', '#c9628c', '#ffb3c7'], ['#053a3f', '#0c7a63', '#8ed26a'], ['#45130a', '#b5451a', '#ffb347'], ['#0b1f42', '#2a5d9c', '#cfe6ff']];
      const one = n => { fill(...SKY[n]); const im = n === 0 ? leaf('petal', '#ffd9e6') : n === 1 ? leaf('green', '#c9f08a', '#4e9a3a') : n === 2 ? leaf('maple', '#ffce5a') : flake(), im2 = n === 0 ? leaf('petal2', '#ff86ad') : n === 1 ? leaf('green2', '#4fc48a', '#0c6b4c') : n === 2 ? leaf('maple', '#ffce5a') : flake(); for (let i = 0; i < 30; i++) { const v = 8 + r(i) * 16, up = n === 1 ? -1 : 1; put(i % 2 ? im : im2, wrap(r(i + 40) * W + t * (n === 3 ? 6 : 24) + 18 * sin(t + i), W + 60) - 30, up * wrap(r(i + 80) * 170 + t * v, 170) - 20 + (up < 0 ? 170 : 0), 16 + r(i + 11) * 26, .95, t * (r(i) - .5) * 2 + i); } };
      one(k); if (q > 8.2) { const x = (q - 8.2) / 1.8 * (W + 160) - 80; c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(x + 40, 0); c.quadraticCurveTo(x - 70, 64, x + 60, WALL); c.lineTo(0, WALL); c.clip(); one((k + 1) % 4); c.restore(); }
    },
    line(t) {
      c.fillStyle = '#05060c'; c.fillRect(0, 0, W, WALL); const n = ease(t / 24) * story.L, late = ease((t - 25) / 4);
      if (late) { c.globalAlpha = late; const g = c.createLinearGradient(0, 0, W, 0); [['#ff7a3c', 0], ['#ffd15c', .3], ['#4fd0a5', .55], ['#4c8dff', .8], ['#b56bff', 1]].forEach(([a, o]) => g.addColorStop(wrap(o + t * .02, 1), a)); for (let i = 1; i < 5; i++) stroke(n, 5, g, 0, -i * 11 * late); c.globalAlpha = 1; }
      stroke(n, 11, 'rgba(120,170,255,.28)'); const e = stroke(n, 4.5, '#fffdf4'); if (n < story.L) put(glow(9, [255, 240, 200]), e[0], e[1], 60);
    },
    hills(t) {
      fill('#ffcf4a', '#ff7b39', '#c22d4c'); put(sprite('sun', 128, 128, q => { q.fillStyle = '#fff3c9'; q.beginPath(); q.arc(64, 64, 62, 0, TAU); q.fill(); }), wrap(200 + t * 14, W + 200) - 100, 52 + 10 * sin(t * .2), 74);
      roll(far('h1', 74, 26, 2, '#3a1d6e', '#d1355f'), t * 9); roll(far('h2', 92, 24, 3, '#0a2a7a', '#2b57d6'), t * 18); roll(far('h3', 108, 20, 4, '#032b36', '#0fa38b'), t * 32); roll(far('h4', 122, 14, 5, '#1c0b2b', '#f2a93b'), t * 52);
    },
    water(t) {
      fill('#021a30', '#04507a', '#0aa0b5'); for (let i = 0; i < 26; i++) { const y = 6 + i * 5; c.strokeStyle = `rgba(170,240,255,${.12 + .2 * r(i)})`; c.lineWidth = 1.5 + r(i + 5) * 2; c.beginPath(); for (let x = 0; x <= W; x += 64) c[x ? 'lineTo' : 'moveTo'](x, y + 5 * sin(x * .012 + t * (.6 + r(i)) + i) + 3 * sin(x * .031 - t * .9 + i * 2)); c.stroke(); }
      for (let i = 0; i < 12; i++) { const q = wrap(t / 4 + r(i + 20), 1), n = floor(t / 4 + r(i + 20)); c.strokeStyle = `rgba(230,255,255,${.8 * (1 - q)})`; c.lineWidth = 4 * (1 - q) + 1; for (const k of [1, .62]) { c.beginPath(); c.ellipse(r(i * 7 + n * 3) * W, 20 + r(i * 5 + n) * 90, 110 * q * k, 44 * q * k, 0, 0, TAU); c.stroke(); } }
    },
    // chairs made by visitors march along the wall, the player's own largest
    chairs(t, mine) {
      const B = ['#e4483a', '#f2b134', '#1f8a70', '#2f6fd0', '#8b4fc0', '#ef7fa4'], w = W / 6; for (let i = 0; i < 6; i++) { c.fillStyle = B[i]; c.fillRect(i * w, 0, w + 1, WALL); }
      const s = floor(t / 2.5), hop = ease(wrap(t / 2.5, 1) * 2.5); for (let i = -1; i < 7; i++) { const x = (i + .5) * w + hop * w, n = i - s, own = mine && wrap(n, 3) === 0, y = 116 - 26 * sin(hop * PI) * (wrap(n, 2) ? 1 : .5); drawChair(c, own ? mine : [wrap(n * 3 + 1, 5), 0, wrap(n * 2, 7)], x, y, own ? 100 : 74, i % 2 ? '#fffbe8' : '#1b1720', t + n); }
    },
  };
  const rip = []; // lights sent by the player: { x (0..1), col, kind, t0 }
  return {
    canvas: c.canvas,
    send(x, col, kind, now) { rip.push({ x, col, kind, t0: now }); if (rip.length > 6) rip.shift(); },
    /** piece: from pieceAt or null, heat: colour of the quiet light, beams: brightness of 0..63 as function */
    draw(now, piece, heat, mine, beam) {
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      if (piece) { paint[piece.name](piece.t, mine); if (piece.fade < 1) { c.fillStyle = `rgba(0,0,0,${1 - max(0, piece.fade)})`; c.fillRect(0, 0, W, WALL); } }
      else { // quiet hours: slow groups of sheets breathe in the colour of today's temperature
        c.fillStyle = '#000'; c.fillRect(0, 0, W, WALL); c.globalCompositeOperation = 'lighter'; const im = glow('h' + heat.join(), heat);
        for (let i = 0; i < 16; i++) { const a = .5 + .5 * sin(now * (.12 + r(i) * .12) + i * 1.7); c.globalAlpha = .6 * a * a; const s = 150 + r(i + 30) * 160; c.drawImage(im, wrap(r(i) * W + now * 2.2, W + 300) - 150 - s / 2, 28 + r(i + 60) * 50 - s / 5, s, s * .4); } c.globalAlpha = 1;
      }
      for (const q of rip) { const t = (now - q.t0) / 7; if (t > 0 && t < 1) put(glow('dim', [0, 0, 0]), q.x * W, 66, 420, min(1, t * 8, (1 - t) * 3)); }
      c.globalCompositeOperation = 'lighter';
      for (let i = rip.length; i--;) {
        const q = rip[i], t = (now - q.t0) / 7; if (t > 1 || t < 0) { rip.splice(i, 1); continue; }
        const x = q.x * W, a = min(1, (1 - t) * 1.6), n = q.kind === 'heart' ? 24 : 18;
        put(glow('s' + q.col.join(), q.col), x, 70, 60 + 110 * ease(t * 3), a * .3);
        for (let k = 0; k < n * 2; k++) { const th = k / n * TAU, far2 = (k < n ? 1 : .6) * ease(t * 1.6); let dx, dy; if (q.kind === 'heart') { dx = 5.4 * 16 * sin(th) ** 3 / 16 * 10; dy = -(13 * cos(th) - 5 * cos(2 * th) - 2 * cos(3 * th) - cos(4 * th)) * 3.4; } else { dx = cos(th) * 150; dy = sin(th) * 54; } put(glow('s' + q.col.join(), q.col), x + dx * far2, 66 + dy * far2 + 14 * t * t, 30 * (1 - t * .5), a); }
      }
      c.globalCompositeOperation = 'source-over';
      // light that falls back on the paving: the same picture, pressed flat
      c.fillStyle = '#000'; c.fillRect(0, WALL, W, H - WALL); c.imageSmoothingEnabled = true; c.drawImage(c.canvas, 0, 20, W / 2, 40, 0, 142, 32, 2); c.drawImage(c.canvas, 0, 71, 16, 1, 0, 130, W, 10); c.fillStyle = '#000'; c.fillRect(0, 142, 40, 2);
      for (let i = 0; i < 64; i++) { const b = beam(i); c.fillStyle = b ? rgb(b) : '#000'; c.fillRect(i * 16, 144, 16, 16); }
    },
    dispose() { for (const k in S) { S[k].width = 0; delete S[k]; } c.canvas.width = 0; },
  };
}
