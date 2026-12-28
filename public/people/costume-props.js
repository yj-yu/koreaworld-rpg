// Hard parts of the costumes: plate armour, a spacesuit's rig and helmet, pouches, knee pads, a combat helmet and what scooter riders wear.
// Called by props.js with its own tools (K), so everything is fitted, coloured and moved exactly like the other worn things.
// Plain shapes only: no real unit, agency or maker is shown.
export function costumeProps(K) {
  const { sin, cos, PI, min, max, abs, floor, sqrt } = Math, TAU = PI * 2, { clamp, smooth, mix, sub, plus, dot, cross, unit, lin, lerp, basis, facing, press, shell, level, brim, chinStrap, band, METAL, GLOSS, WOVEN, RUBBER, PLASTIC } = K;
  const STEEL = [.42, .5, 0], MATT = [.62, 0, 0], PAD = [.7, 0, 0];

  // outline of the dressed trunk at a height: distance from the middle by direction (0 ahead)
  function trunk(s, y0, y1, rows) {
    const C = [0, 0, s.J.Chest.p[2]], N = 48, R = [];
    for (let j = 0; j <= rows; j++) {
      const { pts } = s.hull([0, mix(y0, y1, j / rows), C[2]], [0, 1, 0], [0, 0, 1], { wide: .016 }), q = pts.map(p => [Math.atan2(p[0], p[2] - C[2]), Math.hypot(p[0], p[2] - C[2])]).sort((a, b) => a[0] - b[0]);
      R.push(Array.from({ length: N }, (_, i) => { const a = i / N * TAU - PI; let k = q.findIndex(e => e[0] > a); if (k < 0) k = 0; const b = q[k], c = q[(k - 1 + q.length) % q.length], da = (b[0] - c[0] + TAU) % TAU || 1; return mix(c[1], b[1], ((a - c[0] + TAU) % TAU) / da); }));
    }
    for (let t = 0; t < 3; t++) for (let j = 1; j < rows; j++) for (let i = 0; i < N; i++) R[j][i] = R[j][i] * .5 + (R[j - 1][i] + R[j + 1][i]) * .25;
    return { C, at(a, w) { const x = ((a + PI) / TAU % 1 + 1) % 1 * N, y = clamp(w, 0, 1) * rows, i = floor(x) % N, j = min(rows - 1, floor(y)), u = x - floor(x), v = y - j; return mix(mix(R[j][i], R[j][(i + 1) % N], u), mix(R[j + 1][i], R[j + 1][(i + 1) % N], u), v); } };
  }
  // Plates are one sheet with a round rim: both sides are drawn, and nobody sees the inside.
  // one plate on the trunk. mid: its direction, half: half its width as an angle, both by height; top(u): how much of the height each side keeps
  function plate(B, s, T, y0, y1, { mid, half, top = () => 1, out, rows = 12, sides = 20, thick = .004, rim = null }) {
    const at = (u, w, o) => { const v = w * top(u * 2 - 1), a = mid + (u * 2 - 1) * half(v), r = T.at(a, v) + out(u * 2 - 1, v) + o; return [T.C[0] + sin(a) * r, mix(y0, y1, v), T.C[2] + cos(a) * r]; };
    B.sheet(sides, rows, (u, w) => ({ p: at(u, w, thick), u: u * .4, w: w * .4 }), { flip: true });
    if (rim) { const e = []; for (let i = 0; i <= sides; i++) e.push(at(i / sides, 1, thick * .6)); for (let i = 1; i <= rows; i++) e.push(at(1, 1 - i / rows, thick * .6)); for (let i = 1; i <= sides; i++) e.push(at(1 - i / sides, 0, thick * .6)); for (let i = 1; i < rows; i++) e.push(at(0, i / rows, thick * .6)); B.tube(e, rim, 5, { closed: true }); }
    return at;
  }

  // a dressed limb between two joints: distance from the axis by place along it and direction (0 towards `ahead`)
  function limb(s, from, to, ahead, t0, t1) {
    const o = s.J[from].p, axis = sub(s.J[to].p, o), len = Math.hypot(...axis), t = unit(axis), z = unit(plus(ahead, t, -dot(ahead, t))), x = cross(t, z), N = 20, M = 10, R = Array.from({ length: M }, () => new Float32Array(N)), stem = from.replace(/\..*/, ''), side = from.slice(-1);
    for (const l of s.worn) { const b = s.lead(l); for (let i = 0; i < l.n; i++) { if (b[i].slice(-1) !== side || !(b[i].startsWith(stem) || b[i].startsWith(to.replace(/\..*/, '')) || /Shoulder|Arm|Leg/.test(b[i]))) continue; const d = sub([l.p[i * 3], l.p[i * 3 + 1], l.p[i * 3 + 2]], o), w = (dot(d, t) / len - t0) / (t1 - t0); if (w < -.08 || w > 1.08) continue; const X = dot(d, x), Z = dot(d, z), r = Math.hypot(X, Z); if (r > .15 * s.k) continue; const j = clamp(floor(w * M), 0, M - 1), a = floor((Math.atan2(X, Z) / TAU + 1) % 1 * N) % N; if (r > R[j][a]) R[j][a] = r; } }
    for (let k = 0; k < 14; k++) for (let j = 0; j < M; j++) for (let a = 0; a < N; a++) if (!R[j][a]) { let q = 0, c = 0; for (const [d, e] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const r = R[j + d]?.[(a + e + N) % N]; if (r) { q += r; c++; } } if (c) R[j][a] = q / c; }
    const S = R.map((r, j) => r.map((_, a) => { let q = 0, c = 0; for (let d = -1; d <= 1; d++) for (let e = -2; e <= 2; e++) { const v = R[clamp(j + d, 0, M - 1)][(a + e + N) % N]; q += v; c++; } return max(q / c, r[a] - .003); }));
    const get = (w, a) => { const y = clamp(w, 0, 1) * (M - 1), u = ((a / TAU + 1) % 1) * N - .5, j = min(M - 2, floor(y)), i = floor(u), f = y - j, g = u - i, q = (d, e) => S[j + d][(i + e + N) % N]; return mix(mix(q(0, 0), q(0, 1), g), mix(q(1, 0), q(1, 1), g), f); };
    return { get, put: (w, a, r) => plus(plus(plus(o, t, mix(t0, t1, w) * len), x, sin(a) * r), z, cos(a) * r), t, x, z, len };
  }
  // a shell on a limb: half its width as an angle, lift above the cloth
  function guard(B, L, { half, out, rows = 7, sides = 14, thick = .003, rim = .0030, w0 = 0, w1 = 1 }) {
    const at = (u, w, o) => { const a = (u * 2 - 1) * (typeof half === 'function' ? half(w) : half), v = mix(w0, w1, w); return L.put(v, a, L.get(v, a) + out(u * 2 - 1, w) + o); };
    B.sheet(sides, rows, (u, w) => ({ p: at(u, w, thick), u: u * .2, w: w * .2 }), { flip: true });
    if (rim) { const e = []; for (let i = 0; i <= sides; i++) e.push(at(i / sides, 1, thick / 2)); for (let i = 1; i <= rows; i++) e.push(at(1, 1 - i / rows, thick / 2)); for (let i = 1; i <= sides; i++) e.push(at(1 - i / sides, 0, thick / 2)); for (let i = 1; i < rows; i++) e.push(at(0, i / rows, thick / 2)); B.tube(e, rim, 4, { closed: true }); }
    return at;
  }
  const legs = f => { for (const x of 'LR') f(x, x === 'L' ? 1 : -1); };

  function knees(B, s, c, { cap = PAD, strap = '#17181a', high = .075 } = {}) {
    legs(x => { const L = limb(s, `LowerLeg.${x}`, `Foot.${x}`, [0, 0, 1], -.17, .19); B.on(`LowerLeg.${x}`).ink(c, cap); guard(B, L, { half: w => .98 - .18 * abs(w * 2 - 1), out: (u, w) => .003 + .015 * sqrt(max(0, 1 - u * u)) * sqrt(sin(PI * clamp(w, .06, .94))), rim: .0036 }); guard(B, L, { half: .50, w0: .22, w1: .72, out: (u, w) => .014 + .012 * sqrt(max(0, 1 - u * u)) * sin(PI * w), rim: .0022, rows: 5, sides: 10 });
      B.ink(strap, WOVEN); for (const w of [.27, .84]) for (const f of [0, 1]) B.sheet(20, 1, (u, v) => { const a = u * TAU, W = w + (v - .5) * .13; const r = max(L.get(W, a), L.get(W, a - .3), L.get(W, a + .3), L.get(w, a)); return { p: L.put(W, a, r + (f ? .003 : .0065)), u: u * .4, w: v * .03 }; }, { round: true, flip: !f }); });
  }

  // Shell of a riding helmet: an egg around the skull, never closer to it than the lining. a: direction (0 ahead), e: elevation, o: outwards
  const hypot2 = (x, y) => Math.hypot(x, y) || 1e-6, SHINE = [.22, 0, 0], CLOTH = [.7, 0, 0], DARK = lin('#1b1c1f');
  function rideShell(s, full = false) {
    const { C, get } = s.head(), k = s.k, top = get(0, PI / 2) + .032 * k, O = [C[0], C[1], C[2] + (full ? .010 : .002) * k], R = [.126 * k, top, (full ? .146 : .142) * k];
    const dir = (a, e) => [sin(a) * cos(e), sin(e), cos(a) * cos(e)], at = (a, e, o = 0) => { const d = dir(a, e), ry = d[1] < 0 ? R[1] * (full ? 1.42 : 1.12) : R[1], r = (abs(d[0] / R[0]) ** 2.25 + abs(d[1] / ry) ** 2.25 + abs(d[2] / R[2]) ** 2.25) ** (-1 / 2.25), chin = full && d[2] > 0 ? .012 * k * smooth(.05, .55, -d[1]) * d[2] : 0, back = d[2] < 0 ? 1 - .10 * smooth(.1, .8, -d[1]) : 1; return [O[0] + d[0] * (r + o), O[1] + d[1] * (r + o), O[2] + d[2] * (r + o + chin) * back]; };
    const under = (a, y) => { let lo = -1.35, hi = 1.4; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; at(a, m)[1] < y ? lo = m : hi = m; } return lo; };
    // the flat cut at height y: at the wall, or inside it for directions that point further down
    const level = (a, y, e, o, rim = false) => { const u = under(a, y), p = at(a, u, o), f = rim || e >= u ? 1 : clamp((e + PI / 2) / max(.1, u - .2 + PI / 2), 0, 1); return [O[0] + (p[0] - O[0]) * f, y, O[2] + (p[2] - O[2]) * f]; };
    return { at, under, level, normal: a => dir(a, .3) };
  }
  const pivots = (B, S, a, e, k, c) => { for (const g of [-1, 1]) { const n = unit([g * sin(a), 0, cos(a)]); B.at(S.at(g * a, e, -.002), facing(n, [0, 0, 1])).ink(c, PLASTIC).lathe([[.021 * k, 0], [.021 * k, .012 * k], [.017 * k, .016 * k], [0, .017 * k]], 16).at(); } };
  return K.made = {
    // ---- fire service. Colours and cut are estimates, and no emblem or lettering is shown
    // reflective bands of a turnout suit: lime with a silver middle around the chest, the hem, the forearms and the shins
    'turnout-bands'(B, s, c) {
      const k = s.k, SHINE = [.32, .35, 0], lay = (draw) => { B.ink(c, [.7, 0, 1]); draw(.062, 0); B.ink('#d6dadb', SHINE); draw(.024, .0022); }, hips = s.J.Hips.p, chest = s.spot('chest');
      B.on('follow'); for (const y of [chest[1] - .035 * k, hips[1] - .055 * k]) { const H = s.hull([0, y, y > hips[1] ? s.J.Chest.p[2] : hips[2]], [0, 1, 0], [0, 0, 1], { wide: .024 }); lay((w, o) => band(B, H, w * k, .002, { out: .004 + o })); }
      const ring = (L, w, wide, o) => { for (const f of [0, 1]) B.sheet(18, 1, (u, v) => { const a = u * TAU, W = w + (v - .5) * wide * k / L.len / L.span; return { p: L.put(W, a, max(L.get(W, a), L.get(w, a - .3), L.get(w, a + .3)) + (f ? .003 : .006) + o), u: u * .4, w: v * .06 }; }, { round: true, flip: !f }); };
      legs(x => { for (const [a, b, up, t0, t1, w] of [['LowerArm', 'Wrist', [0, 1, 0], .25, .95, .55], ['LowerLeg', 'Foot', [0, 0, 1], .15, .85, .5]]) { const L = Object.assign(limb(s, `${a}.${x}`, `${b}.${x}`, up, t0, t1), { span: t1 - t0 }); B.on(`${a}.${x}`); lay((h, o) => ring(L, w, h, o)); } });
    },
    // breathing set: a cylinder on a back plate, valve down, with harness and waist strap
    'air-tank'(B, s, c) {
      const k = s.k, y = s.spot('chest')[1] - .055 * k, back = min(s.front(0, y, -1, .07), s.front(0, y - .13 * k, -1, .07)), y2 = s.J.Hips.p[1] + .085 * k, o = [0, y - .02 * k, back - .020 * k], black = '#17181a';
      B.on('Chest').ink(black, MATT).box(o, [.21 * k, .50 * k, .026 * k], .010 * k, q => [q[0] * (1 - .25 * smooth(-.1, .25, q[1] / k)), q[1], q[2]]);
      const r = .072 * k, h = .25 * k, z = o[2] - .015 * k - r, dome = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * PI / 2; return [r * cos(a), h * .82 + r * .8 * sin(a)]; }); B.at([0, y - .03 * k, z]).ink(c, [.4, 0, 0]).lathe([[.016 * k, -h - .012 * k], [r * .7, -h], [r, -h * .8], [r, -h * .8], ...dome], 22).ink('#e8ebec', [.35, .3, 0]).lathe([[r + .0012, h * .12], [r + .0012, h * .34]], 22).ink('#b9bcbe', METAL).lathe([[0, -h - .060 * k], [.017 * k, -h - .060 * k], [.017 * k, -h - .012 * k], [0, -h - .008 * k]], 12).ink(black, RUBBER).tube([[-.045 * k, -h - .040 * k, 0], [.045 * k, -h - .040 * k, 0]], .012 * k, 8).at();
      for (const g of [.42, -.52]) B.ink(black, WOVEN).tube(Array.from({ length: 15 }, (_, i) => { const a = PI * i / 14; return [cos(a) * (r + .003), y - .03 * k + h * g, z - sin(a) * (r + .003)]; }), .006 * k, 5, { flat: 2.2 });
      for (const g of [-1, 1]) { const S = s.hull([g * .110 * k, s.J.Chest.p[1] + .08 * k, s.J.Chest.p[2]], [1, 0, g * .1], [0, 1, 0], { wide: .020, keep: p => p[1] > y2 + .02 }); K.keepArc(B.on('follow').ink(black, WOVEN), S, .044 * k, p => p[1] > y2 + .05); }
      const H = s.hull([0, y2, s.J.Hips.p[2]], [0, 1, 0], [0, 0, 1], { wide: .026 }); band(B.on('follow').ink(black, WOVEN), H, .044 * k, .004, { out: .007 }); const f = H.pts.reduce((m, q) => (q[2] - abs(q[0]) > m[2] - abs(m[0]) ? q : m)); B.ink('#c9ccd0', METAL).box([0, y2, f[2] + .012], [.058, .046, .010], .003);
      const gx = -.105 * k, gy = y + .02 * k, gz = s.front(gx, gy, 1, .03); B.on('Chest').ink('#17181a', RUBBER).box([gx, gy - .02 * k, gz + .016], [.044 * k, .078 * k, .022 * k], .006).ink('#7ee06a', K.GLOW).box([gx, gy - .004 * k, gz + .016 + .0115 * k], [.022 * k, .014 * k, .001], .0003);
    },
    // helmet for structure fires: a raised comb from front to back, a turned-up clear visor and a cloth over the neck
    'helmet-fire'(B, s, c, lens) {
      const k = s.k, e = level(.70, .04, .30); press(s, e); B.ink(c, [.28, 0, 0]);
      const at = shell(B, s, { edge: e, lift: .030, rows: 14, sides: 52, top: (a, t) => .010 * smooth(0, .4, t) + .011 * smooth(.25, .6, t) * smooth(.34, .10, abs(sin(a))) });
      brim(B, at, 0, TAU, a => (.010 + .022 * max(0, cos(a)) ** 2 + .026 * max(0, -cos(a)) ** 2) * k, (a, w) => -.010 * k * w, { round: true, n: 48, thick: .003 });
      B.ink('#e6eaeb', [.32, .35, 0]); for (const g of [-1, 1]) B.sheet(8, 1, (u, w) => plus(at(g * mix(1.15, 1.95, u), .20 + .10 * w), [g * .0022, 0, 0]), { flip: g < 0 }).sheet(8, 1, (u, w) => plus(at(g * mix(1.15, 1.95, u), .20 + .10 * w), [g * .0022, 0, 0]), { flip: g > 0 });
      const n = s.J.Neck.p; for (const f of [0, 1]) B.ink('#3a3226', WOVEN).sheet(22, 5, (u, w) => { const a = PI + (u - .5) * 3.0, p = at(a, 0), o = f ? 0 : .003, q = [n[0] + sin(a) * (.105 + o) * k, n[1] + .005 * k, n[2] + .010 * k + cos(a) * (.118 + o) * k]; return { p: plus(lerp(p, q, w), [sin(a) * .010 * sin(PI * w), 0, cos(a) * .010 * sin(PI * w)]), u: u * .4, w: w * .12 }; }, { flip: !f });
      B.ink('#17181a', PLASTIC); for (const g of [-1, 1]) B.ball(plus(at(g * 1.35, .06), [g * .004, 0, 0]), [.008 * k, .017 * k, .017 * k], 10);
      lens.on('Head').ink([.72, .80, .82], GLOSS); lens.sheet(18, 4, (u, w) => { const a = (u - .5) * 2.5, p = at(a, .10 + .26 * w); return plus(p, [sin(a) * .014 * k, 0, cos(a) * (.014 + .010 * (1 - w)) * k]); }, { flip: true });
      chinStrap(B, s, '#17181a');
    },
    'plate-armour'(B, s, c) {
      const k = s.k, steel = lerp(lin(c), [.62, .62, .63], .42), dark = steel.map(x => x * .55), gold = lin('#c79a3a'), y0 = s.J.Hips.p[1] + .115 * k, y1 = s.J.Neck.p[1] - .020 * k, T = trunk(s, y0, y1, 12), ridge = (u, v) => .012 + .026 * smooth(1, .2, abs(u)) * sin(PI * clamp(v * .9 + .12, 0, 1)) + .006 * max(0, 1 - abs(u) * 9);
      const narrow = w => mix(mix(1.30, 1.04, smooth(.35, .70, w)), .66, smooth(.74, .97, w));
      B.on('Chest').ink(steel, STEEL); plate(B, s, T, y0, y1, { mid: 0, half: narrow, out: ridge, top: u => .97 - .16 * cos(u * PI / 2) ** 2, rim: .0042 }); plate(B, s, T, y0, y1, { mid: PI, half: narrow, out: (u, v) => .011 + .010 * smooth(1, .3, abs(u)), top: u => 1 - .03 * cos(u * PI / 2), rim: .0042 });
      for (const m of [0, PI]) { B.on('Chest').ink(gold, METAL); for (const g of [-1, 1]) B.tube(Array.from({ length: 12 }, (_, i) => { const v = mix(.06, .70, i / 11), u = g * mix(.10, .62, (i / 11) ** 1.6), a = m + u * narrow(v), r = T.at(a, v) + (m ? .011 + .010 * smooth(1, .3, abs(u)) : ridge(u, v)) + .0055; return [sin(a) * r, mix(y0, y1, v), T.C[2] + cos(a) * r]; }), .0019, 4, { flat: .7, cap: false }); }
      for (let i = 0; i < 3; i++) { const a = y0 - (i * .036 - .014) * k, b = a - .050 * k, H = trunk(s, b, a, 3); B.on('Hips').ink(steel, STEEL); for (const m of [0, PI]) plate(B, s, H, b, a, { mid: m, half: () => 1.36, out: (u, v) => .012 + (2 - i) * .0012 + .010 * (1 - v) + .003 * i, rows: 3, thick: .003, rim: .0022 }); }          // three hoops below the waist
      B.on('Chest').ink('#3a2414', K.LEATHER); for (const g of [-1, 1]) for (const v of [.18, .42]) { const y = mix(y0, y1, v); B.sheet(8, 1, (u, w) => { const a = g * (PI / 2) + (u - .5) * .9, r = T.at(a, v) + .017; return [sin(a) * r, y + (w - .5) * .020 * k, T.C[2] + cos(a) * r]; }, { flip: false }); B.ink(gold, METAL).box([g * (T.at(g * PI / 2, v) + .019), y, T.C[2] + .012], [.004, .024, .020], .0015).ink('#3a2414', K.LEATHER); }
      legs((x, g) => {
        const up = [0, 1, .10], L = limb(s, `UpperArm.${x}`, `LowerArm.${x}`, up, -.30, .52);          // shoulder: a dome and three lames
        const cup = { ...L, get: (w, a) => (w < .44 ? L.get(.44, a) * sqrt(max(.05, 1 - ((.44 - w) / .62) ** 2)) : L.get(w, a)) }; // the dome closes towards the neck
        B.on(`UpperArm.${x}`); for (let i = 0; i < 4; i++) { const a = [-.02, .34, .52, .70][i], b = [.44, .60, .78, .96][i]; B.ink(i % 2 ? steel.map(q => q * .92) : steel, STEEL); guard(B, cup, { half: 1.62 - i * .10, w0: a, w1: b, out: (u, w) => .007 + (3 - i) * .0026 + .003 * w , rows: i ? 2 : 7, sides: 16, rim: .0026 }); }
        const V = limb(s, `LowerArm.${x}`, `Wrist.${x}`, [g, .2, 0], .22, .88); B.on(`LowerArm.${x}`).ink(steel, STEEL); guard(B, V, { half: 2.5, out: (u, w) => .006 + .006 * (1 - w), rim: .0028, sides: 16 }); B.ink(dark, STEEL); for (const w of [.12, .9]) B.tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 * 2 - 1) * 2.45; return V.put(w, a, V.get(w, a) + .012); }), .0022, 5);
        const G = limb(s, `LowerLeg.${x}`, `Foot.${x}`, [0, 0, 1], .16, .90); B.on(`LowerLeg.${x}`).ink(steel, STEEL); guard(B, G, { half: w => 1.7 - .2 * w, out: (u, w) => .006 + .006 * max(0, 1 - abs(u) * 3), rows: 8, sides: 18, rim: .0030 });
      }); knees(B, s, steel, { cap: STEEL, strap: '#3a2414' });
    },
    'space-rig'(B, s, c) {
      const k = s.k, main = lin(c), grey = '#b9bcbe', J = s.J, y = s.spot('chest')[1] + .015 * k, z = s.front(0, y, 1, .05), nk = J.Neck.p, back = min(s.front(0, y, -1, .07), s.front(0, y - .16 * k, -1, .07));
      B.on('Chest'); const N = 44, ring = r => Array.from({ length: N }, (_, i) => { const a = TAU * i / N; return [sin(a) * r * 1.06, nk[1] + (.006 + .024 * -cos(a)) * k, nk[2] + .012 * k + cos(a) * r]; }); B.ink(grey, METAL).tube(ring(.108 * k), .0105 * k, 10, { closed: true }).ink(main, MATT).tube(ring(.110 * k).map(p => plus(p, [0, -.014 * k, 0])), .0130 * k, 10, { closed: true });
      B.ink('#d9dad7', MATT).box([0, y - .030 * k, z + .026 * k], [.205 * k, .135 * k, .056 * k], .012 * k); B.ink(main, MATT).box([0, y + .030 * k, z + .040 * k], [.170 * k, .012 * k, .034 * k], .004);          // control unit on the chest
      B.ink('#1b1e21', GLOSS).box([-.038 * k, y - .012 * k, z + .054 * k], [.088 * k, .036 * k, .006], .002); B.ink('#58c0c9', K.GLOW).box([-.038 * k, y - .012 * k, z + .0572 * k], [.070 * k, .003, .001], .0003);
      for (const [x, h, ink] of [[.030, -.012, grey], [.066, -.012, grey], [-.066, -.062, main], [-.022, -.062, grey], [.022, -.062, grey], [.066, -.062, main]]) B.at([x * k, y + h * k, z + .054 * k], basis([1, 0, 0], [0, 0, 1], [0, -1, 0])).ink(ink, h < -.03 ? METAL : MATT).lathe([[.0135 * k, 0], [.0135 * k, .006], [.0105 * k, .010], [.0105 * k, .014], [0, .0145]], 14).at();
      const w = .345 * k, h = .52 * k, d = .165 * k, o = [0, y - .075 * k, back - d / 2 - .010]; B.ink('#d9dad7', MATT).box(o, [w, h, d], .034 * k, q => [q[0] * (1 - .10 * smooth(.1, .5, q[1] / h)), q[1], q[2]]); B.ink('#aeb1b2', MATT).box(plus(o, [0, -.05 * h, -d * .44]), [w * .74, h * .66, d * .20], .014 * k); for (const g of [-1, 1]) B.ink(main, MATT).box(plus(o, [g * w * .505, -.04 * h, 0]), [.014 * k, h * .52, d * .62], .005); B.ink(main, MATT).box(plus(o, [0, h * .33, -d * .47]), [w * .50, .022 * k, d * .1], .004);
      for (const g of [-1, 1]) { const a = plus(o, [g * w * .42, -h * .20, d * .30]), e = [g * .095 * k, y - .060 * k, z + .034 * k], side = [g * (abs(s.spot('strap.L')[0]) + .115 * k), y - .125 * k, nk[2] + .01]; B.ink('#2a2d30', RUBBER).tube(Array.from({ length: 27 }, (_, i) => { const t = i / 26, q = 1 - t, m = [side[0] * 1.10, side[1], (a[2] + e[2]) / 2]; return a.map((v, n) => q * q * q * v + 3 * q * q * t * mix(v, m[n], n === 0 ? 1 : .8) + 3 * q * t * t * mix(e[n], m[n], n === 0 ? .9 : .5) + t * t * t * e[n]); }), i => (.0088 + .0012 * (Math.round(i * 26) % 2)) * k, 8); }
      const y2 = J.Hips.p[1] + .075 * k, H = s.hull([0, y2, J.Hips.p[2]], [0, 1, 0], [0, 0, 1], { wide: .026 }); B.on('follow').ink(main, WOVEN); band(B, H, .044 * k, .004, { out: .006 }); const f = H.pts.reduce((m, q) => (q[2] - abs(q[0]) > m[2] - abs(m[0]) ? q : m)); B.ink(grey, METAL).box([0, y2, f[2] + .010], [.056, .040, .008], .003);
      for (const g of [-1, 1]) { const S = s.hull([g * .132 * k, J.Chest.p[1] + .08 * k, J.Chest.p[2]], [1, 0, g * .1], [0, 1, 0], { wide: .020, keep: p => p[1] > y2 + .02 }); K.keepArc(B.on('follow').ink(main, WOVEN), S, .036 * k, p => p[1] > y2 + .05); }
      legs(x => { const L = limb(s, `LowerArm.${x}`, `Wrist.${x}`, [0, 1, 0], .60, .96); B.on(`LowerArm.${x}`); for (const [q, r, ink, m] of [[.80, .0062, grey, METAL], [.52, .0080, main, MATT]]) B.ink(ink, m).tube(Array.from({ length: 24 }, (_, i) => { const a = TAU * i / 24; return L.put(q, a, L.get(q, a) + .002); }), r * k, 8, { closed: true }); });
      knees(B, s, main, { strap: '#33383b' });
    },
    'helmet-space'(B, s, c, lens) {
      const k = s.k, h = s.h, C = [0, s.H[1] + .30 * h, s.H[2] + .020 * k], R = [.150 * k, .168 * k, .160 * k], main = lin(c), low = -.80, face = (a, e) => { const x = a / 1.12, y = (e - .02) / .62; return abs(x) ** 3 + abs(y) ** 3; }; press(s, () => -9, { gap: .012 }); B.on('Head');
      const at = (a, e, o = 0) => [C[0] + sin(a) * cos(e) * (R[0] + o), C[1] + sin(e) * (R[1] + o), C[2] + cos(a) * cos(e) * (R[2] + o)], edge = (t, r = 1) => { const cx = cos(t), sy = sin(t); return [Math.sign(cx) * abs(cx) ** (2 / 3) * 1.12 * r, .02 + Math.sign(sy) * abs(sy) ** (2 / 3) * .62 * r]; };
      for (const f of [0, 1]) { // the shell runs from the window's edge around the head: rings that open out from the window to the point behind it
        B.ink(f ? '#4c5052' : '#dcdcd8', MATT).sheet(56, 18, (u, w) => { const t = u * TAU, [a, e] = edge(t), d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)], g = Math.acos(clamp(d[2], -1, 1)), n = Math.hypot(d[0], d[1]) || 1, q = mix(g, PI, w), v = [d[0] / n * sin(q), d[1] / n * sin(q), cos(q)], cut = max(v[1], sin(low)), o = f ? -.005 : 0; return [C[0] + v[0] * (R[0] + o), C[1] + cut * (R[1] + o), C[2] + v[2] * (R[2] + o)]; }, { round: true, flip: !!f });
      }
      B.ink(main, MATT).tube(Array.from({ length: 48 }, (_, i) => at(...edge(TAU * i / 48), .003)), .0075 * k, 8, { closed: true });
      for (const g of [-1, 1]) { B.at(at(g * 1.52, .02, -.004), basis([0, 0, 1], [g, 0, 0], [0, g, 0])).ink(main, MATT).lathe([[.040 * k, 0], [.040 * k, .010], [.034 * k, .018], [0, .019]], 22).ink('#8f9395', METAL).lathe([[.016 * k, .018], [.016 * k, .024], [0, .025]], 14).at(); B.ink('#e9e7df', K.GLOW).box(plus(at(g * .95, .86, .010), [0, 0, 0]), [.030 * k, .018 * k, .030 * k], .005); }
      B.ink('#b9bcbe', METAL).tube(Array.from({ length: 40 }, (_, i) => { const a = TAU * i / 40, e = low; return at(a, e, .002); }), .0095 * k, 8, { closed: true });
      lens.on('Head').ink([.80, .86, .88], GLOSS); const n = 14, id = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1, y = j / n * 2 - 1, r = max(abs(x), abs(y)), t = Math.atan2(y, x), [a, e] = edge(t, r); id.push(lens.put(at(a, e, .004 + .010 * (1 - r * r)))); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = id[j * (n + 1) + i], b = id[j * (n + 1) + i + 1], q = id[(j + 1) * (n + 1) + i], d = id[(j + 1) * (n + 1) + i + 1]; lens.tri(a, b, q); lens.tri(b, d, q); }
    },
    'helmet-tactical'(B, s, c) {
      const e = a => { const q = cos(a); return q > 0 ? mix(.02, .62, smooth(.16, .62, q)) : mix(.02, -.06, q * q); }; press(s, e); B.ink(c, [.82, 0, 1]); shell(B, s, { edge: e, lift: .021, rows: 14, sides: 56, top: (a, t) => .007 * smooth(0, .4, t) }); B.shade(.6); shell(B, s, { edge: a => e(a) - .004, lift: .012, rows: 2, sides: 56 });
      const { C, get } = s.head(), at = (a, el, o) => { const r = get(a, el) + .028 + o; return [sin(a) * cos(el) * r, C[1] + sin(el) * r, C[2] + cos(a) * cos(el) * r]; }; B.ink('#141516', PLASTIC).at(at(0, .74, .002), basis([1, 0, 0], [0, cos(.74), -sin(.74)], [0, sin(.74), cos(.74)])).box([0, 0, 0], [.046, .040, .012], .003).box([0, -.010, .007], [.030, .014, .008], .002).at();
      for (const g of [-1, 1]) B.ink('#141516', PLASTIC).tube(Array.from({ length: 7 }, (_, i) => at(g * mix(1.05, 2.1, i / 6), .34 + .06 * sin(i / 6 * PI), .001)), .0055, 6, { flat: 1.4 }); chinStrap(B, s, '#141516');
    },
    // The MILES exercise (visit/reserve): receivers for the laser on helmet and harness, and the colour of the squad. Sizes and colours are estimates.
    'helmet-miles'(B, s, c) {
      K.made['helmet-tactical'](B, s, '#444c39'); const { C, get } = s.head(), at = (a, o) => { const r = get(a, .62) + .022 + o; return [sin(a) * cos(.62) * r, C[1] + sin(.62) * r, C[2] + cos(a) * cos(.62) * r]; };
      B.on('Head').ink(c, WOVEN).tube(Array.from({ length: 40 }, (_, i) => at(TAU * i / 40, .004)), .0125 * s.k, 6, { closed: true });
      for (let i = 0; i < 6; i++) { const a = TAU * (i + .5) / 6; B.ink('#121316', PLASTIC).ball(at(a, .016), .017 * s.k, 9).ink('#7d1f1f', GLOSS).ball(at(a, .026), .009 * s.k, 7); }
    },
    'miles-harness'(B, s, c) {
      const { k } = s, low = s.J.Hips.p[1] + .13 * k, high = s.J.Neck.p[1] - .075 * k, x = .088 * k, on = (px, y, side, off = .010) => [px, y, K.envelope(s, px, y, side) + side * off];
      B.on('follow').ink('#23251f', WOVEN); K.neckLoop(B, s, x, high);
      for (const side of [1, -1]) {
        for (const h of [1, -1]) B.tube(Array.from({ length: 9 }, (_, i) => on(h * x, low + (high - low) * i / 8, side)), .011 * k, 6, { flat: .4 }); B.tube(Array.from({ length: 13 }, (_, i) => on((i / 6 - 1) * .125 * k, low + .035 * k, side)), .012 * k, 6, { flat: .4 });
      }
      for (const side of [1, -1]) {
        for (const h of [1, -1]) for (const y of [.20, .74]) B.ink('#121316', PLASTIC).ball(on(h * x, low + (high - low) * y, side, .022), [.019, .019, .011], 10).ink('#7d1f1f', GLOSS).ball(on(h * x, low + (high - low) * y, side, .030), [.009, .009, .006], 8);
        B.ink(c, WOVEN).box(on(0, low + (high - low) * .46, side, .016), [.105 * k, .070 * k, .008], .003);
      }
    },
    // Riding helmets of the street (scooters and motorbikes), not the hard hat of a building site. Usual shell sizes, estimates.
    // Open face: shell down over the ears and the nape, dark rim, a smoked shield lifted to the brow, strap under the chin.
    'helmet-open'(B, s, c, lens, item) {
      const { k, h, H } = s, S = rideShell(s), low = a => mix(-.20, .60, smooth(.10, .52, cos(a))), at = (a, t, o = 0) => S.at(a, mix(S.under(a, H[1] + low(a) * h), PI / 2, t), o), main = lin(c), black = '#17181a';
      press(s, a => low(a) + .10); B.on('Head').ink(main, SHINE).sheet(48, 14, (u, w) => at(u * TAU, w), { round: true, flip: true }); B.ink('#24262a', PAD).sheet(48, 4, (u, w) => at(u * TAU, w * .5, -.016 * k), { round: true }).sheet(48, 1, (u, w) => at(u * TAU, 0, -.016 * k * (1 - w)), { round: true });
      B.ink(black, RUBBER).tube(Array.from({ length: 56 }, (_, i) => at(TAU * i / 56, 0)), .0045 * k, 6, { closed: true });
      if (item?.name === 'helmet-ski') {
        // A tinted visor lowered over the eyes with a soft rim and a notch above the nose.
        const shield = (x, w) => {
          const r = abs(x), bottom = -.36 + .16 * (1 - smooth(0, .24, r)) + .48 * smooth(.43, 1, r);
          return S.at(x * 1.45, mix(bottom, .4 - .08 * x * x, w), (.014 - .008 * x * x) * k);
        };
        const deep = lin('#163253'), ice = lin('#47b9dc'), edge = (side, w) => Array.from({ length: 29 }, (_, i) => shield((i / 14 - 1) * side, w));
        B.ink(deep, GLOSS).sheet(28, 6, (u, w) => ({ p: shield(2 * u - 1, w), c: lerp(deep, ice, smooth(.16, .85, w)) }), { flip: true });
        B.ink(black, RUBBER).tube([...edge(1, 0), ...edge(-1, 1)], .004 * k, 6, { closed: true });
      } else if (item?.name === 'helmet-riot') {
        // Riot police: a long clear visor down to the chin, a dark rim along its top, a pad over the nape. Sizes are estimates.
        const guard = (a, w) => S.at(a, mix(-.74, .50, w) + .10 * (a / 1.35) ** 2 * (1 - w), (.016 + .020 * (1 - w)) * k), rim = (w, o) => Array.from({ length: 25 }, (_, i) => guard((i / 12 - 1) * 1.35, w).map((v, q) => v + S.normal((i / 12 - 1) * 1.35)[q] * o));
        lens.on('Head').ink([.72, .80, .84], GLOSS).sheet(22, 7, (u, w) => guard((u * 2 - 1) * 1.35, w));
        B.ink(black, RUBBER).tube(rim(1, .002), .0060 * k, 6, { flat: .7 }).tube(rim(0, 0), .0030 * k, 5);
        B.ink('#15171b', PAD).sheet(20, 3, (u, w) => S.at(PI + (u - .5) * 2.1, mix(-.30, -.62, w), .010 * k), { flip: true });
      } else {
        const shield = (a, w) => { const x = a / 1.45, e = mix(.62, 1.04, w) - .42 * x * x * (1 - .35 * w); return S.at(a, e, (.011 + .004 * (1 - w)) * k); }; B.ink('#2b3742', GLOSS).sheet(24, 5, (u, w) => shield((u * 2 - 1) * 1.45, w)); B.sheet(24, 1, (u, w) => plus(shield((u * 2 - 1) * 1.45, 0), S.normal((u * 2 - 1) * 1.45), -w * .003), { flip: true });
      }
      pivots(B, S, 1.46, .26, k, black); chinStrap(B, s, '#1c1d20');
    },
    // Full face: chin bar, closed smoked shield in a rubber frame, vents at the chin and the brow.
    'helmet-full'(B, s, c) {
      const k = s.k, S = rideShell(s, true), main = lin(c), black = '#17181a', chin = s.spot('chin'), floor = a => mix(s.H[1] - .10 * s.h, min(chin[1] - .022 * k, s.H[1] - .14 * s.h), .5 + .5 * cos(a));
      const edge = (t, r = 1) => { const x = cos(t), y = sin(t); return [Math.sign(x) * abs(x) ** .70 * 1.08 * r, .05 + Math.sign(y) * abs(y) ** .78 * (y > 0 ? .36 : .33) * r]; }; press(s, () => -9, { gap: .008 }); B.on('Head');
      // rings that open out from the window to the point behind it, cut level above the collar
      const spin = t => { const [a, e] = edge(t); return Math.atan2(sin(e), sin(a) * cos(e)); }, even = Array.from({ length: 57 }, (_, i) => { const want = i / 56 * TAU - PI; let lo = -PI, hi = PI; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; spin(m) < want ? lo = m : hi = m; } return lo; });
      const ring = (u, w, o = 0) => { const [a0, e0] = edge(even[Math.round(u * 56)]), d = [sin(a0) * cos(e0), sin(e0), cos(a0) * cos(e0)], n = hypot2(d[0], d[1]), q = mix(Math.acos(clamp(d[2], -1, 1)), PI, w), v = [d[0] / n * sin(q), d[1] / n * sin(q), cos(q)], a = Math.atan2(v[0], v[2]), e = Math.asin(clamp(v[1], -1, 1)), p = S.at(a, e, o), y = floor(a); return p[1] < y ? { p: S.level(a, y, e, o), c: e < S.under(a, y) - .2 ? DARK : main } : p; };
      B.ink(main, SHINE).sheet(56, 28, (u, w) => ring(u, w), { round: true });
      B.ink(black, RUBBER).tube(Array.from({ length: 48 }, (_, i) => S.at(...edge(TAU * i / 48), .0015 * k)), .0050 * k, 6, { closed: true }).tube(Array.from({ length: 40 }, (_, i) => { const a = TAU * i / 40; return S.level(a, floor(a), -.9, 0, true); }), .0050 * k, 6, { closed: true });
      B.ink('#12171c', GLOSS); const n = 14, id = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1, y = j / n * 2 - 1, r = max(abs(x), abs(y)), [a, e] = edge(Math.atan2(y, x), r); id.push(B.put(S.at(a, e, (.002 + .003 * (1 - r * r)) * k))); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = id[j * (n + 1) + i], b = id[j * (n + 1) + i + 1], q = id[(j + 1) * (n + 1) + i], d = id[(j + 1) * (n + 1) + i + 1]; B.tri(a, b, q); B.tri(b, d, q); }
      B.ink(black, PLASTIC); for (const [a, e, w] of [[0, -.52, .24], [-.34, .86, .12], [.34, .86, .12]]) B.tube(Array.from({ length: 7 }, (_, i) => S.at(a + (i / 3 - 1) * w, e, 0)), .0050 * k, 6, { flat: .8 });
      pivots(B, S, 1.22, .10, k, black);
    },
    // The skin of the hands once more, a little larger: it bends with every finger. A band closes the cuff.
    gloves(B, s, c) {
      const hand = /^(Wrist|Index|Middle|Ring|Pinky|Thumb)/, main = lin(c), pad = main.map(x => x * .55);
      for (const l of s.layers.skin || []) { const b = s.lead(l), id = new Map(), put = i => { if (!id.has(i)) { const p = [0, 1, 2].map(q => l.p[i * 3 + q] + l.no[i * 3 + q] * .0034 * s.k), tip = /[34]\./.test(b[i]); B.on({ l, i }); id.set(i, B.put(p, l.p[i * 3] * 1, l.p[i * 3 + 2], 1, tip ? pad : main, CLOTH)); } return id.get(i); };
        for (let t = 0; t < l.ix.length; t += 3) { const v = [l.ix[t], l.ix[t + 1], l.ix[t + 2]]; if (v.every(i => hand.test(b[i]))) B.tri(...v.map(put)); } }
    },
    pouches(B, s, c) {
      const k = s.k, y = s.J.Hips.p[1] + .175 * k, col = lin(c), dark = col.map(x => x * .7); B.on('Chest');
      const put = (x, y, [w, h, d], lid = .4) => { const X = x * k, z = s.front(X, y, 1, .03), t = clamp((s.front(X + .03, y, 1, .02) - s.front(X - .03, y, 1, .02)) / .06, -.8, .8); B.at([X, y, z + d * k / 2 - .003], facing([0, 1, 0], [-t, 0, 1])).ink(col, WOVEN).box([0, 0, 0], [w * k, h * k, d * k], .006, q => [q[0], q[1], q[2] * (1 - .12 * q[1] / (h * k))]); if (lid) B.ink(dark, WOVEN).box([0, h * k * (.5 - lid / 2) + .004, .003], [w * k + .004, h * k * lid, d * k + .003], .005).ink('#0f1011', PLASTIC).box([0, h * k * (.5 - lid) + .010, d * k / 2 + .004], [.018, .020, .004], .0015); B.at(); };
      for (const x of [-.082, .082]) put(x, y, [.068, .125, .034]); for (const x of [-.040, .040]) put(x, y + .008 * k, [.032, .108, .030], .3); put(.088, s.spot('chest')[1] + .010 * k, [.052, .092, .030], 0); B.ink('#0f1011', RUBBER).tube([[.100 * k, s.spot('chest')[1] + .055 * k, s.front(.088 * k, s.spot('chest')[1], 1, .03) + .014], [.104 * k, s.spot('chest')[1] + .150 * k, s.front(.088 * k, s.spot('chest')[1], 1, .03) + .004]], .0036, 6);
      put(-.086, s.spot('chest')[1] - .004 * k, [.082, .070, .022], .45);
      const yb = s.J.Hips.p[1] + .21 * k, z = s.front(0, yb, -1, .06); B.ink(col, WOVEN).box([0, yb, z - .020 * k], [.190 * k, .130 * k, .046 * k], .012 * k).ink(dark, WOVEN).box([0, yb + .036 * k, z - .023 * k], [.194 * k, .060 * k, .048 * k], .012 * k);
    },
    'knee-pads': (B, s, c) => knees(B, s, c),
  };
}
