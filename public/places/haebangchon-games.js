// The small games of the market hall. Each one draws or moves something real in the room and is played with Space or a tap.
//   arcade: carry coal briquettes through a hill village, jump over cats, ice and jars. knit: turn the carriage of a flat knitting machine
//   at the right moment. tower: pull wooden sticks out of a tower while it is steady. All pictures, rules and names are our own.
const { sin, cos, min, max, abs, floor, random, PI } = Math;
/** Space, Enter or a touch of the picture. Returns the function that ends it */
export function taps(g, fn) {
  const el = g.renderer.domElement, key = e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) fn(); }, tap = e => { if (e.button === 0 || e.pointerType === 'touch') fn(); };
  addEventListener('keydown', key); el.addEventListener('pointerdown', tap); return () => { removeEventListener('keydown', key); el.removeEventListener('pointerdown', tap); };
}

// ---------------------------------------------------------------- the arcade machine: 160 x 120 dots
const PW = 160, PH = 120, GY = 92;
export function arcade(tr, best = 0) {
  const c = document.createElement('canvas'); c.width = PW * 2; c.height = PH * 2; const g = c.getContext('2d'); g.scale(2, 2); g.imageSmoothingEnabled = false;
  const R = (k, x, y, w, h) => { g.fillStyle = k; g.fillRect(x | 0, y | 0, w, h); };
  const T = (t, x, y, px, k, a = 'left') => { g.fillStyle = k; g.font = `700 ${px}px "DungGeunMo","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; g.textAlign = a; g.textBaseline = 'top'; g.fillText(t, x, y, 150); };
  let s = null, t = 0;
  const fresh = () => ({ y: 0, v: 0, d: 0, sp: 46, hp: 3, hurt: 0, score: 0, coal: 0, things: [], next: 70, over: 0, note: '', noteT: 0, step: 0 });
  function thing(k, x) { s.things.push({ k, x, y: k === 'coal' ? 20 + random() * 20 : 0 }); }
  const SIZE = { cat: [12, 8], ice: [18, 3], jar: [11, 13], coal: [8, 8], house: [30, 34] };
  function step(dt) {
    if (!s || s.over) return; s.sp = min(104, 46 + s.d / 34); s.d += s.sp * dt; s.score += s.sp * dt * .1; s.hurt = max(0, s.hurt - dt); s.noteT -= dt; s.step += dt * s.sp * .17;
    s.v -= 330 * dt; s.y += s.v * dt; if (s.y <= 0) { s.y = 0; s.v = 0; }
    if ((s.next -= s.sp * dt) < 0) { const q = random(); if (s.coal >= 4) { thing('house', PW + 10); s.next = 105; } else { thing(q < .3 ? 'cat' : q < .55 ? 'ice' : 'jar', PW + 8); if (random() < .75) thing('coal', PW + 14 + random() * 26); s.next = 56 + random() * 50 + s.sp * .22; } }
    for (const o of s.things) {
      o.x -= (s.sp + (o.k === 'cat' ? 16 : 0)) * dt; if (o.done) continue; const [w, h] = SIZE[o.k], hit = o.x < 40 && o.x + w > 31 && s.y < o.y + h && s.y + 19 > o.y;
      if (o.k === 'house') { if (o.x < 30) { o.done = 1; s.score += s.coal * 12; s.note = '+' + s.coal * 12; s.noteT = 1; s.coal = 0; api.ev = 'home'; } } else if (hit) { if (o.k === 'coal') { o.done = o.gone = 1; s.coal++; s.score += 5; api.ev = 'coal'; } else if (!s.hurt) { o.done = 1; s.hp--; s.hurt = 1.2; s.coal = max(0, s.coal - 1); api.ev = 'hit'; if (!s.hp) { s.over = 1; api.ev = 'over'; } } }
    }
    s.things = s.things.filter(o => !o.gone && o.x > -40);
  }
  const STAR = Array.from({ length: 26 }, (_, i) => [i * 47 % PW, i * 29 % 46]);
  function draw() {
    const d = s ? s.d : t * 20; R('#151b38', 0, 0, PW, 60); R('#2a2f56', 0, 44, PW, 30); for (const [x, y] of STAR) R('#dfe6ff', x, y, 1, 1); R('#f4ecc4', 128, 10, 10, 10); R('#151b38', 124, 8, 8, 9);
    for (let i = -1; i < 9; i++) { const k = floor(d * .25 / 24) + i, x = k * 24 - d * .25, h = 16 + (k * 7919 % 13 + 13) % 13; R(['#3a3f66', '#454468', '#373d5c'][(k % 3 + 3) % 3], x, 74 - h, 22, h + 20); R('#e8b95a', x + 5, 80 - h, 4, 4); }
    for (let i = -1; i < 7; i++) { const k = floor(d * .6 / 34) + i, x = k * 34 - d * .6, q = (k % 3 + 3) % 3, h = 22 + (k * 31 % 9 + 9) % 9; R(['#7d4b44', '#8a7a5e', '#566a63'][q], x, GY - h, 31, h); R(['#59323a', '#5a5346', '#3f4d52'][q], x - 1, GY - h - 4, 33, 4); R('#ffd36a', x + 6, GY - h + 6, 6, 6); R('#2c2730', x + 19, GY - 13, 7, 13); }
    R('#59545c', 0, GY, PW, 4); R('#403c46', 0, GY + 4, PW, PH); for (let x = -(d % 16); x < PW; x += 16) R('#6d6770', x, GY + 9, 9, 2);
    if (s) {
      for (const o of s.things) { const y = GY - o.y, x = o.x; if (o.k === 'cat') { const f = floor(t * 9) % 2; R('#d98f45', x + 2, y - 6, 9, 4); R('#d98f45', x, y - 8, 4, 4); R('#d98f45', x + 11, y - 9, 1, 5); R('#b06f30', x + 3 + f, y - 2, 1, 2); R('#b06f30', x + 9 - f, y - 2, 1, 2); } else if (o.k === 'ice') { R('#a9dcf0', x, y, 18, 3); R('#fff', x + 3, y, 5, 1); } else if (o.k === 'jar') { R('#6b3a2a', x + 1, y - 11, 9, 11); R('#84503a', x + 3, y - 9, 2, 6); R('#4d281d', x, y - 13, 11, 3); } else if (o.k === 'coal') { R('#17161b', x, y - 8, 8, 8); R('#4a4852', x + 1, y - 7, 6, 1); for (const [a, b] of [[2, 2], [5, 2], [2, 5], [5, 5]]) R('#d2603a', x + a, y - 8 + b, 1, 1); } else { R('#a8553f', x, y - 28, 30, 28); R('#5d3535', x - 3, y - 34, 36, 6); R(o.done ? '#ffe28a' : '#59606e', x + 4, y - 20, 8, 8); R('#3a2a2a', x + 18, y - 18, 8, 18); if (!o.done) { R('#ffe28a', x + 20, y - 42 + sin(t * 6) * 2, 4, 5); } } }
      if (!s.hurt || floor(t * 14) % 2) { const y = GY - s.y, f = s.y > 0 ? 1 : floor(s.step) % 2; R('#e7b48c', 34, y - 20, 6, 6); R('#2a2f3a', 33, y - 22, 8, 3); R('#3f6a8a', 33, y - 14, 8, 8); R('#7a5a3a', 27, y - 16, 5, 11); for (let i = 0; i < min(4, s.coal); i++) R('#17161b', 27, y - 18 - i * 3, 5, 2); R('#33343c', 33 + f * 4, y - 6, 3, 6); R('#33343c', 38 - f * 4, y - 6, 3, 6 - f * 2); }
      T(String(floor(s.score)).padStart(5, '0'), 4, 3, 11, '#fff'); for (let i = 0; i < 3; i++) R(i < s.hp ? '#e8574a' : '#3b3f58', 126 + i * 10, 25, 7, 6); if (s.noteT > 0) T(s.note, 44, 44, 13, '#ffd36a');
      if (s.over) { R('rgba(10,12,26,.78)', 14, 26, 132, 58); T(tr('배달 끝!'), 80, 31, 14, '#ffd36a', 'center'); T(floor(s.score) + (s.score >= api.best && s.score > 0 ? ' ' + tr('신기록') : ''), 80, 49, 13, '#fff', 'center'); T(tr('한 번 더: 화면이나 스페이스'), 80, 67, 9, '#8fe0ff', 'center'); }
    } else { T(tr('달동네 연탄배달'), 80, 20, 17, '#ffd36a', 'center'); if (floor(t * 1.6) % 2) T(tr('동전을 넣어 주세요'), 80, 44, 10, '#8fe0ff', 'center'); T(tr('1등') + ' ' + api.best, 80, 102, 10, '#fff', 'center'); }
  }
  let drawn = -1; const api = {
    canvas: c, best, ev: '', get score() { return s ? floor(s.score) : 0; }, get over() { return !!s?.over; }, get on() { return !!s; }, get state() { return s; },
    start() { s = fresh(); }, stop() { s = null; }, tap() { if (!s) return; if (s.y < 2) { s.v = 124; api.ev = 'jump'; } },
    /** true when there is a new picture */
    tick(dt) { t += dt; let k = dt; while (k > 0) { step(min(k, .02)); k -= .02; } const f = floor(t * (s ? 40 : 6)); if (f === drawn) return false; drawn = f; draw(); return true; },
  };
  draw(); return api;
}

// ---------------------------------------------------------------- the flat knitting machine
export const ROWS = 14;
const YARN = [['#a8433a', '#e3d9c2'], ['#3f5f56', '#d3a94e'], ['#40527a', '#d8c6ae']];
const MOTIF = ['00000000', '01010101', '00000000', '00100010', '01110111', '11111111', '01110111', '00100010', '00000000', '10101010', '01010101', '00000000', '11111111', '00000000'];
export function knitting(style = 0) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 224; const g = c.getContext('2d'), RH = 16, [A, B] = YARN[style % 3]; g.clearRect(0, 0, 192, 224);
  let ph = -PI / 2, side = 0, tapped = false, rows = 0, good = 0, streak = 0;
  const stitch = (x, y, k, ok) => { if (!ok && random() < .45) { g.strokeStyle = k; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + 6, y + 15 + random() * 6, x + 12, y + 3); g.stroke(); return; } g.fillStyle = k; g.fillRect(x, y, 12, RH); g.strokeStyle = 'rgba(0,0,0,.24)'; g.lineWidth = 1.4; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = x + i * 6, b = y + j * 8; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 3, b + 7); g.lineTo(a + 6, b); g.stroke(); } };
  const row = ok => { const m = MOTIF[rows % MOTIF.length]; for (let i = 0; i < 16; i++) stitch(i * 12, 224 - (rows + 1) * RH, m[i % 8] === '1' ? B : A, ok); rows++; if (ok) { good++; streak++; } else streak = 0; };
  return {
    canvas: c, get rows() { return rows; }, get good() { return good; }, get x() { return sin(ph); }, get done() { return rows >= ROWS; }, get streak() { return streak; },
    /** Turning the carriage. '' too early in the pass, 'ok' or 'bad' */
    tap() { if (tapped || rows >= ROWS) return ''; const x = sin(ph), ok = abs(x) > .84; tapped = true; row(ok); return ok ? 'ok' : 'bad'; },
    /** Returns 'miss' when a pass ends without a turn */
    tick(dt) { if (rows >= ROWS) return ''; ph += dt * (1.7 + rows * .1); const k = floor(ph / PI); if (k !== side) { side = k; let r = ''; if (!tapped) { row(false); r = 'miss'; } tapped = false; return r; } return ''; },
  };
}

// ---------------------------------------------------------------- the tower of wooden sticks
export function tower(T, material) {
  const N = 45, geo = new T.BoxGeometry(.225, .044, .073), m = new T.InstancedMesh(geo, material, N), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), W = new T.Matrix4(), c = new T.Color();
  let B, t = 0, amp, tops, pulls, fall = 0, anim = null; m.castShadow = false; m.frustumCulled = false;
  const slot = (l, i) => ({ l, i }), local = (b, o) => { const a = b.l % 2; P.set(a ? (b.i - 1) * .076 : 0, .022 + b.l * .045, a ? 0 : (b.i - 1) * .076); E.set(0, a ? PI / 2 : 0, 0); if (o) P.addScaledVector(o.d, o.k); return P; };
  const reset = () => { B = Array.from({ length: N }, (_, k) => slot(k / 3 | 0, k % 3)); tops = 0; pulls = 0; amp = .018; fall = 0; anim = null; for (let i = 0; i < N; i++) { const v = .78 + (i * 7 % 10) / 45; m.setColorAt(i, c.setRGB(v, v * .8, v * .56, T.SRGBColorSpace)); } if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  const lean = () => amp * sin(t * (1.9 + pulls * .16));
  reset();
  return {
    mesh: m, reset, get pulls() { return pulls; }, get fallen() { return fall > 0; }, get busy() { return !!anim; }, get steady() { return abs(lean()) < amp * .42; },
    /** Takes one stick out and lays it on top. ok false: the tower falls */
    pull(ok) {
      if (anim || fall) return; const L = max(...B.map(b => b.l)), low = B.filter(b => b.l < L - 1 && b.l > 0 && !b.up && B.filter(q => q.l === b.l).length > 1), b = low[random() * low.length | 0]; if (!b) return; pulls++; amp *= 1.2;
      if (!ok) { fall = .001; for (const q of B) q.v = [(random() - .5) * .9, random() * .5, (random() - .5) * .9, random() * 9 - 4]; return; }
      const d = new T.Vector3(b.l % 2 ? 0 : 1, 0, b.l % 2 ? 1 : 0), top = B.filter(q => q.l === L).length; anim = { b, d, k: 0, to: top < 3 ? slot(L, [0, 1, 2].find(i => !B.some(q => q.l === L && q.i === i))) : slot(L + 1, 0) };
    },
    tick(dt) {
      t += dt; if (anim) { anim.k += dt; if (anim.k > 1.2) { Object.assign(anim.b, anim.to, { up: 1 }); anim = null; } } if (fall) fall += dt;
      W.makeRotationZ(fall ? 0 : lean()); B.forEach((b, i) => {
        if (fall) { local(b); const u = min(fall, 1.1), v = b.v; P.x += v[0] * u; P.z += v[2] * u; P.y = max(.024 + (i % 5) * .012, P.y + v[1] * u - 4.9 * u * u); E.x += v[3] * u * .5; E.z += v[3] * u * .3; if (P.y < .1) { E.x = E.z = 0; } }
        else { const a = anim?.b === b ? anim : null; if (a && a.k > .55) { const k = min(1, (a.k - .55) / .65), from = local(b, { d: a.d, k: .3 }).clone(), to = local(a.to); P.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + sin(k * PI) * .12, from.z + (to.z - from.z) * k); } else local(b, a && { d: a.d, k: min(1, a.k / .55) * .3 }); }
        Q.setFromEuler(E); M.compose(P, Q, S).premultiply(W); m.setMatrixAt(i, M);
      }); m.instanceMatrix.needsUpdate = true;
    },
  };
}
