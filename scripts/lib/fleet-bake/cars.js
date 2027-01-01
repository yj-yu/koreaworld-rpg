// 승용차와 긴급차 16종. 특정 제조사 모델을 본뜨지 않은 일반형이며 상표와 엠블럼이 없다. 겉치수, 축거, 타이어는 fleetSpecs와 아래 표(제원, 앞 오버행은 추정)를 따른다.
// 차체는 skin.js의 둥근 상자를 휘어 만든 연속 곡면이고, 문과 창, 등, 그릴은 그 곡면을 잘라 만든다.
// 색은 셰이더의 판별 값이다(src/fleet/exterior.js, traffic-meta.json veh): 유리, 전조등, 미등, 경광등 색을 바꾸면 밤에 켜지지 않는다.
import * as THREE from 'three';
import { Skin, Part, clamp, mix, smooth, curve, line, round, band, fillet, steps, seamAt, seamStrips } from './skin.js';
import { designs } from './car-designs.js';
import { markings } from './police-model.js';

export const C = {
  black: 0x1a1d20, rubber: 0x17191b, gap: 0x0d0f11, housing: 0x14171a, gloss: 0x1a2025, dark: 0x272b2f, grey: 0x565c61, satin: 0x868e94,
  chrome: 0xb4bcc1, alloy: 0xaeb5ba, ice: 0xdcf1ff, tail: 0xc8202c, tailDim: 0x96182a, amber: 0xf59a1c, glass: 0x3c5767, liner: 0x101214,
  seat: 0x2c2f33, seat2: 0x3d4146, card: 0x33363a, disc: 0x7b8287, caliper: 0x4b5054, tyre: 0x1c1e20, wall: 0x232528, groove: 0x0e1014, // 타이어 색 셋은 다른 부품에 쓰지 않는다: 교통 셰이더가 이 색으로 바퀴 높이를 잰다
};
// 순찰차와 오픈톱의 앞유리(굽기에서 색으로 재질 번호를 정한다: bake-fleet-models.mjs matIdOf)
const screen = o => new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o });
const SCREEN = { police: screen({ color: 0x51768b, roughness: .21, metalness: .09, opacity: .73 }), open: screen({ color: 0x96bcc7, metalness: .1, roughness: .12, opacity: .30 }) };
// 삼각형을 합칠 때 겉면이 움직여도 되는 거리(m): 외판, 밖에 붙은 작은 부품, 유리 너머 실내
const SKIN = .004, FINE = .003, INSIDE = .016, SEAM = .0009; // SEAM: 문틈과 그 양쪽의 둥근 모서리
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const mirror = p => [-p[0], p[1], p[2]];

// 둥근 상자 매개변수(0 ~ 1 심, 1 ~ 2 모서리)를 반지름 r의 모서리로 옮긴다.
function corner(a, b, c, W, H, zR, zF, r, rb = 0) {
  const s = Math.sign(c) || 1, rz = c > 0 ? r.zF : r.zR, C1 = Math.min(1, Math.abs(c));
  const t = [Math.max(0, a - 1), Math.max(0, b - 1), Math.max(0, Math.abs(c) - 1)], l = Math.hypot(...t) || 1;
  const zc = c >= 0 ? mix(0, zF - r.zF, C1) : mix(0, zR + r.zR, C1);
  return [Math.min(1, a) * (W - r.x) + t[0] / l * r.x, Math.min(1, b) * (H - r.y) + t[1] / l * r.y, zc + s * t[2] / l * rz];
}

// 차체: 어깨선, 문 아래 선, 보닛 능선에서 철판이 꺾인다. 세 선은 격자 눈금에 맞춰 놓아 법선을 양쪽으로 나눈다.
const SHOULDER = .62, LOWER = .25, RIDGE = 2 / 3;
function bodySkin(d) {
  const C = d.flat ? line : curve, top = C(d.top), sill = d.sill, cowl = d.cab ? d.cab.base[1] : 0, crease = C(d.crease), plan = C(d.plan || 1), R = d.R, gap = R + d.archGap;
  const rx = C(d.rx), ry = C(d.ry), nose = C(d.nose), tail = C(d.tail), F = d.flare ?? .02, W = d.W - F, bow = d.flat ? 1.2 : 2.6;
  const crown = C(d.crown ?? .03), hollow = d.hollow ?? .012, low = C(d.hollowY), ridge = C(d.ridge ?? .66), under = d.under ?? .008;
  const point = (a, b, c) => {
    const zc = c >= 0 ? Math.min(1, c) * (d.L - d.cF[1]) : Math.max(-1, c) * (d.L - d.cR[1]);
    const T0 = top(zc), yc0 = Math.min(crease(zc), T0 - .05), r = { x: rx(zc), y: ry(zc) / ((T0 - yc0) / (1 - SHOULDER)), zF: d.cF[1], zR: d.cR[1] };
    const h = ridge(zc) * W / (W - r.x), A = a <= RIDGE ? a / RIDGE * h : a < 1 ? mix(h, 1, (a - RIDGE) / (1 - RIDGE)) : a;
    // 앞뒤 끝에서는 모서리 반지름이 옆 둥글기와 같아야 매끈하게 돈다.
    let [x, Y, z] = corner(A, b, c, W, 1, -d.L, d.L, r);
    const X = x / W, T = top(z), yc = Math.min(crease(z), T - .05), yl = clamp(low(z), sill + .06, yc - .14);
    let y = Y < LOWER ? mix(sill, yl, Y / LOWER) : Y < SHOULDER ? mix(yl, yc, (Y - LOWER) / (SHOULDER - LOWER)) : mix(yc, T, (Y - SHOULDER) / (1 - SHOULDER));
    const up = smooth(SHOULDER, 1, Y);
    y -= crown(z) * X * X * up;
    // 보닛 능선 바깥은 한 단 낮게 꺾여 펜더로 이어진다.
    if (d.fall) { const q = ridge(zc); y -= d.fall * Math.max(0, X - q) / (1 - q) * up * smooth(cowl - .3, cowl + .1, z); }
    // 옆면: 어깨선 바로 아래의 파임, 안으로 들어가는 기울기, 문 아래의 꺾인 면, 바퀴 둘레의 부풀림
    const t = y < yc ? (yc - y) / (yc - sill) : (y - yc) / Math.max(.05, T - yc);
    let inset = y < yc ? d.tuck * (.38 * t + .62 * t ** 2.4) + under * (1 - Math.exp(-(yc - y) / .025)) : d.lean * (d.flat ? t : .7 * t + .3 * t * t);
    const between = smooth(d.axR + gap - .02, d.axR + gap + .30, z) * (1 - smooth(d.axF - gap - .30, d.axF - gap + .02, z));
    if (y < yc) inset += hollow * between * (y < yl ? (y - sill) / (yl - sill) : ((yc - y) / (yc - yl)) ** 1.25);
    let px = x * plan(z) * (1 - inset / W);
    for (const az of d.flat ? [] : [d.axR, d.axF]) {
      const q = Math.hypot(z - az, y - R) - gap;
      if (q < .2) px += F * (1 - clamp(q / (d.flareW || .16))) ** 1.5 * Math.abs(X) ** 8 * (y > sill ? 1 : 0);
    }
    const f = clamp((z - (d.L - d.lean1)) / d.lean1), k = clamp((-z - (d.L - d.lean1)) / d.lean1);
    if (f > 0) z -= f * f * (nose(y) + d.bowF * Math.abs(X) ** bow);
    if (k > 0) z += k * k * (tail(y) + d.bowR * Math.abs(X) ** bow);
    return { p: [px, y, z], q: [X, Y, z] };
  };
  const f = fillet(d.seg ?? 4), e = fillet(d.edge ?? 2), n = Math.round(d.L / .11);
  const core = steps(n).slice(1), rows = [0, .12, LOWER, .37, .49, .57, SHOULDER, .70, .80, .90, 1];
  return { skin: Skin.box(point, { a: [0, RIDGE / 3, RIDGE * 2 / 3, RIDGE, (1 + RIDGE) / 2, 1, ...e], b: [...rows, ...e], front: f, rear: f.map(v => -v).reverse(), core: [...core.map(v => -v).reverse(), 0, ...core],
    folds: [[1, SHOULDER, ['side', 'front', 'rear']], [1, LOWER, ['side']], [0, RIDGE, ['top']]] }), top, crease };
}

// 평평한 판을 세운 쐐기꼴 온실: 앞유리, 유리 지붕, 옆판이 꼭대기 선(peak)에서 만난다.
function wedgeSkin(d, bodyTop) {
  const g = d.cab, roof = line(g.roofY), [z0, z1] = g.base, wB = line(g.wB), k = g.slope;
  const point = (a, b, c) => {
    const z = c < 0 ? mix(g.peak, z0, Math.min(1, -c)) : mix(g.peak, z1, Math.min(1, c)), v = Math.min(1, b), y0 = bodyTop(z) - g.sink, y = mix(y0, Math.max(roof(z), y0 + .012), v);
    const w = wB(z) - (y - y0) * k; return { p: [Math.min(1, a) * w, y, z], q: [2 * (z - z0) / (z1 - z0) - 1, v, a] };
  };
  const core = steps(5).slice(1);
  return Skin.box(point, { a: [0, .5, 1, 2], b: [0, .5, 1, 2], front: [2], rear: [-2], core: [...core.map(v => -v).reverse(), 0, ...core] });
}
// 온실(유리와 지붕): 아래 테두리와 지붕 테두리를 잇는 둥근 상자
function cabinSkin(d, bodyTop) {
  const g = d.cab, L0 = (g.base[1] - g.base[0]) / 2, roof = curve(g.roofY), wB = curve(g.wB), wR = curve(g.wR);
  const point = (a, b, c) => {
    let [x, Y, z] = corner(a, b, c, g.w, 1, -L0, L0, { x: g.r[0], y: g.r[1], zF: g.r[2], zR: g.r[3] });
    const u = z / L0, X = x / g.w, v = Y, k = (u + 1) / 2;
    const bow = v * (1 - v) * 4;
    const zF = mix(g.base[1], g.roof[1], v) + g.bulge[0] * bow + mix(g.bow[0], g.bow[0] * .55, v) * (1 - X * X);
    const zR = mix(g.base[0], g.roof[0], v) - g.bulge[1] * bow - mix(g.bow[1], g.bow[1] * .6, v) * (1 - X * X);
    const e = Math.max(0, Math.abs(u) - .35) / .65;
    const zE = mix(mix(g.base[0], g.roof[0], v), mix(g.base[1], g.roof[1], v), k);
    z = mix(zE, mix(zR, zF, k), e * e);
    const w = mix(wB(z), wR(z), v) + (g.barrel ?? .012) * bow;
    const y0 = bodyTop(z) - g.sink, y = mix(y0, roof(z), v) - (g.crown ?? .035) * X * X * smooth(.6, 1, v);
    return { p: [X * w, y, z], q: [u, v, X] };
  };
  const f = fillet(d.seg ?? 4), e = fillet(3), n = 9, core = steps(n).slice(1);
  return Skin.box(point, { a: [...steps(4), ...e], b: [...steps(5), ...e], front: f, rear: f.map(v => -v).reverse(), core: [...core.map(v => -v).reverse(), 0, ...core] });
}

const side = v => [v.p[2], v.p[1]], face = v => [v.p[0], v.p[1]], cabSide = v => [v.q[0], v.q[1]], cabPost = v => [v.p[2], v.q[1]], cabFace = v => [v.q[2], v.q[1]], plan = v => [v.p[0], v.p[2]];
const isSide = (t, s) => t[5] === 'side' || (t[5] !== 'in' && Math.abs(s.v[t[0]].n[0]) > .35);

export class Car {
  constructor(id, spec, d, coat, tools) {
    Object.assign(this, { id, spec, d, coat, plain: tools?.plain, parts: new Map(), late: [] });
    const { skin, top } = bodySkin(d);
    this.body = skin; this.top = top;
    this.sideUV = d.cab?.peak ? side : cabSide; // 쐐기꼴 온실의 창은 [앞뒤 m, 높이 m]로 적는다
    if (d.cab) this.cabin = (d.cab.peak ? wedgeSkin : cabinSkin)(d, top);
  }
  part(name) { if (!this.parts.has(name)) this.parts.set(name, new Part()); return this.parts.get(name); }
  both(fn) { for (const s of [1, -1]) fn(s); }

  // 온실 아래에 가려지는 차체 윗면을 지운다.
  hide() {
    const g = this.d.cab; if (!g) return;
    this.body.t = this.body.t.filter(t => { const V = [0, 1, 2].map(k => this.body.v[t[k]].p); return t[5] !== 'top' || !V.every(p => p[2] > g.base[0] + .2 && p[2] < g.base[1] - .2 && p[0] < curve(g.wB)(p[2]) - .06); });
  }
  arches() {
    const { d, body } = this, r = d.R + d.archGap;
    for (const az of d.axles ?? [d.axR, d.axF]) {
      const arc = Array.from({ length: 33 }, (_, i) => { const a = Math.PI * i / 32; return [az + Math.cos(a) * r, d.R + Math.sin(a) * r]; });
      body.cut(side, [[az + r, -1], ...arc, [az - r, -1]], (t, s) => Math.abs(s.v[t[0]].p[0]) > d.W * .42 && t[5] !== 'top', t => { t[4] = 'drop'; });
      if (d.clad) {
        const w = d.clad, o = Array.from({ length: 33 }, (_, i) => { const a = Math.PI * i / 32, k = r + w * (d.cladShape ? d.cladShape(a) : 1); return [az + Math.cos(a) * k, d.R + Math.sin(a) * k]; });
        body.cut(side, [[az + r + w, -1], ...o, [az - r - w, -1]], (t, s) => Math.abs(s.v[t[0]].p[0]) > d.W * .5 && t[5] !== 'top', t => { t[4] = 'clad'; });
      }
    }
    if (d.sillBand) body.cut(side, [[d.axR + r - .02, -1], [d.axR + r - .02, d.sill + d.sillBand], [d.axF - r + .02, d.sill + d.sillBand], [d.axF - r + .02, -1]], isSide, t => { t[4] = 'clad'; });
    if (d.clad) body.sink(t => t[4] === 'clad', -.008, 'clad');
    // 안으로 꺾인 바퀴집 테두리
    const p = this.part('body'), at = body.caster(0, 1, t => t[5] !== 'top');
    for (const az of d.axles ?? [d.axR, d.axF]) {
      const rim = [];
      for (let i = 0; i <= 32; i++) { const a = -.28 + (Math.PI + .56) * i / 32, z = az + Math.cos(a) * r, y = d.R + Math.sin(a) * r; if (y < d.sill) continue; const h = at(az + Math.cos(a) * (r + .004), Math.max(d.sill + .002, d.R + Math.sin(a) * (r + .004))); if (h) rim.push([h.p[0], y, z, a]); }
      this.both(s => {
        for (let i = 1; i < rim.length; i++) {
          const A = rim[i - 1], B = rim[i], n = q => [0, -Math.sin(q[3]), -Math.cos(q[3])], P = (q, x) => [s * x, q[1], q[2]];
          const col = d.clad ? C.black : this.coat;
          p.quad(col, P(A, A[0]), P(B, B[0]), P(B, B[0] - .035), P(A, A[0] - .035), [n(A), n(B), n(B), n(A)]);
          p.quad(C.liner, P(A, A[0] - .035), P(B, B[0] - .035), P(B, d.W - .40), P(A, d.W - .40), [n(A), n(B), n(B), n(A)]);
          p.tri(C.liner, [P(A, d.W - .40), P(B, d.W - .40), [s * (d.W - .40), d.R * .8, az]], [[s, 0, 0], [s, 0, 0], [s, 0, 0]]);
        }
      });
    }
  }
  // 문: 옆에서 본 앞뒤 선. 뒷문 뒤쪽은 바퀴집을 피해 휜다.
  doors() {
    const { d, body, cabin } = this, r = d.R + d.archGap + .055, g = d.cab;
    const [zb, zs, zf] = d.doors, low = d.sill + (d.doorLow ?? .075), list = d.two ? [[zb, zf]] : [[zs, zf], [zb, zs]];
    this.doorRange = list;
    const edge = (z0, y) => { // 바퀴집을 피한 뒷선
      const dy = y - d.R, k = Math.abs(dy) < r ? d.axR + Math.sqrt(r * r - dy * dy) : -9; return Math.max(z0, k);
    };
    const lean = d.doorLean ?? .03, top = 1.5;
    list.forEach(([a, b], k) => {
      const at = (z0, y) => z0 - lean * (y - low), rear = [[at(a, top), top]];
      if (a === zb) { // 바퀴집을 따라 내려오는 뒷선
        const q = []; for (let i = 0; i <= 24; i++) { const y = mix(1.1, low, i / 24); q.push([edge(at(a, y), y), y]); }
        const from = q.findIndex((p, i) => i && Math.abs(p[0] - at(a, p[1])) > .002);
        if (from > 0) rear.push(...q.slice(from - 1).filter((p, i, o) => i % 2 === 0 || i === o.length - 1)); else rear.push([at(a, low), low]);
      } else rear.push([at(a, low), low]);
      const poly = round([...rear, [at(b, low), low], [at(b, top), top]], [0, ...rear.slice(1).map((_, i, o) => (i === o.length - 1 ? .05 : .03)), .05, 0], 4);
      body.cut(side, poly, (t, s) => t[5] === 'side' && s.v[t[0]].p[0] > d.W * .55, t => { t[3] = k; });
      if (cabin && k === 0) {
        // 창틀이 문에 붙는 차는 앞기둥을 따라 지붕 바로 아래까지가 문이다. 앞뒤 문은 가운데 기둥에서 갈린다.
        const v1 = g.doorTop ?? .9, [u0, u1] = g.doorC, y0 = g.peak ? 0 : -.1;
        cabin.cut(this.sideUV, g.doorPoly ?? [[u0, y0], [u1, y0], [u1, v1], [u0, v1]], t => t[5] === 'side', t => { t[3] = 0; });
        // 앞뒤 문이 갈리는 선은 가운데 기둥을 따라 거의 곧게 선다.
        if (!d.two) cabin.cut(cabPost, [[-9, -1], this.post(-1), this.post(2), [-9, 2]], t => t[5] === 'side' && t[3] === 0, t => { t[3] = 1; });
      }
    });
  }

  // 가운데 기둥: 높이 비율 v에서의 [앞뒤 m, v]
  post(v, off = 0) {
    const { d } = this, z = d.doors[1], y = this.top(z), low = d.sill + (d.doorLow ?? .075), lean = d.doorLean ?? .03;
    return [z - lean * (y - low) - (lean + .03) * v * (d.H - y) + off, v];
  }
  uz(z) { const [a, b] = this.d.cab.base; return 2 * (z - a) / (b - a) - 1; } // 창 아래 선의 앞뒤 위치를 온실 좌표로
  windows() {
    const { d, cabin } = this, g = d.cab, S = t => t[5] === 'side', w = g.win;
    // 창 전체 윤곽(검은 테)과 문마다의 유리. 좌표는 [앞뒤 -1 ~ 1, 높이 0 ~ 1]
    const outline = round(w.dlo, w.r ?? .05, 5);
    cabin.cut(this.sideUV, outline, S, t => { t[4] = 'gloss'; });
        if (w.bright) this.gapless(cabin, outline, w.bright);
    // 유리는 검은 테를 margin만큼 남기고, 기둥 자리(posts)에서 나눈다.
    const [mu, mv] = w.margin ?? [.03, .035], q = w.dlo, inner = w.glass ?? [[q[0][0] + mu * 1.6, q[0][1] + mv], [q[1][0] - mu * 1.6, q[1][1] + mv], [q[2][0] - mu * .8, q[2][1] - mv], [q[3][0] + mu * .8, q[3][1] - mv]];
    cabin.cut(this.sideUV, w.glass ? inner : round(inner, w.pr ?? .03, 3), t => S(t) && t[4] === 'gloss', t => { t[4] = 'pane'; });
    const bar = (uv, poly) => cabin.cut(uv, poly, t => S(t) && t[4] === 'pane', t => { t[4] = 'gloss'; });
    if (!d.two) { const h = w.post ?? .048; bar(cabPost, [this.post(-1, -h), this.post(-1, h), this.post(2, h), this.post(2, -h)]); }
    for (const [u, h] of w.posts ?? []) bar(cabSide, [[u - h, -1], [u + h, -1], [u + h, 2], [u - h, 2]]);
    if (g.peak) { // 쐐기꼴: 윗면이 꼭대기 앞은 앞유리, 뒤는 유리 지붕이다
      const [f0, f1, x] = g.wind, [r0, r1] = g.sun, T = t => t[5] === 'top' && t[4] === 'paint', at = v => [v.q[2], v.p[2]];
      cabin.cut(at, [[-1, f0], [x, f0], [x, f1], [-1, f1]], T, t => { t[4] = 'screen'; });
      cabin.cut(at, [[-1, r0], [x, r0], [x, r1], [-1, r1]], T, t => { t[4] = 'gloss'; });
      return;
    }
    // 앞유리와 뒷유리: 앞뒤 면에서 [좌우 0 ~ 1, 높이]
    const front = (t, s) => t[5] === 'front' || (t[5] === 'side' && s.v[t[0]].q[0] > .7) || (t[5] === 'top' && s.v[t[0]].q[0] > .4);
    const rear = (t, s) => t[5] === 'rear' || (t[5] === 'side' && s.v[t[0]].q[0] < -.7) || (t[5] === 'top' && s.v[t[0]].q[0] < -.4);
    for (const [q, pred, tag] of [[g.wind, front, 'screen'], [g.back, rear, 'pane']]) if (q) {
      const [x0, x1, y0, y1] = q, poly = r => [[-1, y0 + r], ...round([[x0 - r, y0 + r], [x1 - r, y1 - r * 1.2]], 0), [-1, y1 - r * 1.2]];
      const ok = (t, s) => pred(t, s) && t[4] !== 'pane' && t[4] !== 'gloss';
      cabin.cut(cabFace, poly(0), ok, t => { t[4] = 'gloss2'; });
      cabin.cut(cabFace, poly(.028), t => t[4] === 'gloss2', t => { t[4] = tag; });
    }
    if (g.sun) { // 지붕 유리
      const [u0, u1, x] = g.sun;
      if (u1 > 1) for (const t of cabin.t) if (t[5] === 'top' && t[4] === 'gloss2') t[4] = 'paint'; // 앞유리 위 검은 띠와 한 판으로 잇는다
      cabin.cut(v => [v.q[0], v.q[2]], round([[u0, -2], [u1, -2], [u1, x], [u0, x]], .06, 4), t => t[5] !== 'side' && t[4] === 'paint', t => { t[4] = 'gloss'; });
    }
    if (g.mask) for (const m of g.mask) cabin.cut(cabSide, m.poly, t => S(t) && (t[4] === 'paint'), t => { t[4] = m.mat; });
  }
  // 문 둘레 두께, 문틈, 안쪽 판을 붙인 다음에 유리와 손잡이 자리를 밀어 넣는다(둘레 모서리가 겹치지 않게 이 순서를 지킨다).
  seal() {
    const { d, body, cabin } = this;
    body.pin(() => true); if (d.clad) body.pin(t => t[4] === 'clad'); // 바퀴집과 차체 밑단의 둥근 선이 각지지 않게
    for (const k of d.two ? [0] : [0, 1]) { body.thicken(k, .05, 'card', 'black', .0034, this.plain); cabin?.thicken(k, .03, null, 'black', d.flush ? 0 : .003, this.plain); }
    if (d.cups !== false) this.handleCups();
    cabin?.sink(t => t[4] === 'pane', .005, 'gasket');
    cabin?.sink(t => t[4] === 'screen', .004, 'gasket');
  }
  gapless(skin, outline, mat) { skin.cut(cabSide, band([...outline, outline[0]], .035), t => t[5] === 'side' && t[4] !== 'pane', t => { t[4] = mat; }); }

  // 앞뒤 얼굴: 정면에서 본 다각형 [좌우 m, 높이 m]을 차체에서 잘라 depth만큼 넣는다.
  onEnd(end, poly, mat, depth = 0, { wall = 'gap', from = null, reach = .8 } = {}) {
    const { d, body } = this;
    // 모서리를 돌아 옆으로 넘어간 만큼은 좌우 좌표에 더해 펼친다. 그래야 정면 다각형의 바깥 선이 옆면에서도 곧다.
    const turn = (end > 0 ? d.bowF : d.bowR) + .10, wrap = v => [v.p[0] + Math.max(0, d.L - end * v.p[2] - turn), v.p[1]];
    reach = Math.min(reach, d.L - Math.abs(end > 0 ? d.axF : d.axR) - d.R - d.archGap - (d.clad ?? 0) + .02);
    // 아래 범퍼 띠는 바퀴집까지 이어진다.
    if ((mat === 'dark' || mat === 'black') && Math.min(...poly.map(p => p[1])) <= d.sill + .01) { const X = Math.max(...poly.map(p => p[0])); poly = poly.map(([x, y]) => [Math.abs(x) > X - .06 ? Math.sign(x) * 3 : x, y < d.sill + .05 && Math.abs(x) > X - .06 ? -1 : y]); }
    const pred = (t, s) => { const V = [s.v[t[0]], s.v[t[1]], s.v[t[2]]]; return end * (V[0].p[2] + V[1].p[2] + V[2].p[2]) / 3 > d.L - reach && t[5] !== 'in' && (from ? from.includes(t[4]) : t[4] !== 'gap' && t[4] !== 'clad') && end * (V[0].n[2] + V[1].n[2] + V[2].n[2]) > -1; };
    body.cut(wrap, poly, pred, t => { t[4] = 'pick'; });
    if (depth) body.sink(t => t[4] === 'pick', depth, wall, v => [0, 0, -end]);
    for (const t of body.t) if (t[4] === 'pick') t[4] = mat;
    this.fresh();
  }
  at(end) { return this['cast' + end] ||= this.body.caster(2, end, t => t[5] !== 'in' && Math.abs(this.body.v[t[0]].p[2]) > this.d.L - .8 && end * this.body.v[t[0]].p[2] > 0); }
  fresh() { this.cast1 = this['cast-1'] = this.castS = this.castT = this.castC = this.castR = null; }
  onSide(z, y) { return (this.castS ||= this.body.caster(0, 1, t => t[5] !== 'top' && t[5] !== 'in' && t[4] !== 'gap'))(z, y); }
  onTop(x, z) { return (this.castT ||= this.body.caster(1, 1, t => t[5] !== 'in'))(x, z); }
  onRoof(x, z) { return (this.castR ||= this.cabin.caster(1, 1, t => t[5] !== 'in'))(x, z); }
  // 면을 따라가는 띠: 얼굴 좌표 [x, y] 목록
  strip(end, col, pts, w, out = .003, h = .006, part = 'body') {
    const at = this.at(end), path = [], ups = [];
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i], next = pts[i + 1], n = next ? Math.max(1, Math.ceil(Math.hypot(next[0] - x, next[1] - y) / .06)) : 1;
      for (let k = 0; k < n; k++) {
        const X = next ? mix(x, next[0], k / n) : x, Y = next ? mix(y, next[1], k / n) : y, s = at(X, Y);
        if (s && end * s.n[2] > .28) { path.push([X, Y, s.p[2] + end * out]); ups.push([0, 0, end]); }
      }
    }
    if (path.length > 1) this.part(part).tube(col, path, w, h, { up: ups, seg: 6 });
  }
  // 다각형 안을 채우는 그릴 살. kind: v 세로, h 가로, mesh 마름모
  grille(end, poly, kind, { step = .05, w = .012, h = .014, col = C.satin, out = .008, lean = 0, inset = .012 } = {}) {
    const scan = (axis, at) => { // axis 0: x=at 선이 다각형과 만나는 구간
      const hit = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], p = a[axis] - at, q = b[axis] - at; if (p * q < 0) hit.push(mix(a[1 - axis], b[1 - axis], p / (p - q))); }
      return hit.sort((a, b) => a - b);
    };
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), X = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (kind === 'v') { // lean: 위아래로 기운 살은 기울인 좌표에서 만나는 구간을 찾는다
      const ym = (y0 + y1) / 2, own = poly; poly = own.map(([x, y]) => [x - lean * (y - ym), y]);
      for (let x = step / 2; x < X * 1.3; x += step) { const q = scan(0, x); for (let i = 1; i < q.length; i += 2) if (q[i] - q[i - 1] > .04) this.both(s => this.strip(end, col, [q[i - 1] + inset, q[i] - inset].map(y => [s * (x + lean * (y - ym)), y]), w, out, h)); }
      poly = own;
    }
    if (kind === 'h') for (let y = y0 + step * .7; y < y1 - step * .3; y += step) { const q = scan(1, y); for (let i = 1; i < q.length; i += 2) if (q[i] - q[i - 1] > .04) this.strip(end, col, [[q[i - 1] + inset, y], [q[i] - inset, y]], w, out, h); }
    if (kind === 'mesh') { // 마름모 조각을 엇갈려 놓는다
      const at = this.at(end), p = this.part('body'), dx = step, dy = step * .52;
      for (let j = 0, y = y0 + dy * .6; y < y1 - dy * .3; y += dy, j++) { const q = scan(1, y); for (let x = (j % 2) * dx / 2; x < X; x += dx) if (q.some((_, i) => i % 2 && x > q[i - 1] + inset && x < q[i] - inset - dx * .2)) for (const s of x ? [1, -1] : [1]) {
        const c = at(s * x, y); if (!c) continue; const z = c.p[2] + end * out, a = dx * .33, b = dy * .62, g = [[s * x - a, y, z], [s * x, y - b, z], [s * x + a, y, z], [s * x, y + b, z]], m = [s * x, y, z + end * h];
        for (let k = 0; k < 4; k++) p.tri(col, [g[k], g[(k + 1) % 4], m]);
      } }
    }
  }
  plate(end, y, yellow) {
    // exterior.js가 번호를 그리는 판: 360 x 79 mm, 앞면 네 귀와 자리표시 7개의 색과 위치가 약속이다.
    const p = this.part('plates'), s = this.at(end)(0, y), s2 = this.at(end)(.17, y), z = Math.max(end * s.p[2], end * s2.p[2]) * end + end * .012;
    p.rbox(C.black, [0, y, z], [.392, .102, .018], .005);
    const f = z + end * .013, box = (x0, x1, y0, y1, zz, c) => { const q = [[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]]; p.quad(c, ...q, q.map(() => [0, 0, end])); };
    box(-.18, .18, y - .0395, y + .0395, f, yellow ? 0xf3ce6b : 0xe0e4df);
    for (let i = -3; i <= 3; i++) { const w = i === -1 ? .013 : .007; box(i * .036 - w, i * .036 + w, y - .018, y + .018, f + end * .0005, 0x34414a); }
  }

  wheels() {
    const { d } = this, p = this.part('wheels'), w = d.tyreW, x = d.W - .012 - w / 2;
    const axles = d.axles ?? [d.axF, d.axR];
    for (const az of axles) this.both(s => wheel(p, s, x, az, d.R, w, d.wheel));
    this.wheelContact = { front: d.axF, rear: d.axR, track: 2 * x, r: d.R };
    // 캘리퍼는 돌지 않으므로 차체에 붙인다.
    for (const az of axles) this.both(s => this.part('body').rbox(C.caliper, [s * (x + .005), d.R + d.R * .13, az - Math.sign(az) * d.R * .4], [.06, d.R * .42, d.R * .2], .01, { seg: 1 }));
  }
  underbody() {
    const { d, body } = this, p = this.part('body'), y = d.sill + .012, r = d.R + d.archGap + .01;
    const zs = []; for (let z = -d.L + .1; z < d.L - .05; z += .09) zs.push(z);
    const xAt = z => { const arch = Math.min(Math.abs(z - d.axF), Math.abs(z - d.axR)) < r; const s = this.edgeX(z); return arch ? Math.min(s, d.W - .41) : s; };
    for (let i = 1; i < zs.length; i++) { const a = xAt(zs[i - 1]) - .03, b = xAt(zs[i]) - .03, m = Math.min(a, b), n = [0, -1, 0]; p.quad(C.liner, [-m, y, zs[i - 1]], [m, y, zs[i - 1]], [m, y, zs[i]], [-m, y, zs[i]], [n, n, n, n]); }
  }
  edgeX(z) {
    this.edge ||= curve(this.body.v.filter(v => v.q[1] < 1e-6 && v.q[0] > .02).map(v => [v.p[2], v.p[0]]).sort((a, b) => a[0] - b[0]).reduce((o, v) => { const l = o.at(-1); if (l && v[0] - l[0] < .004) l[1] = Math.max(l[1], v[1]); else o.push([...v]); return o; }, []));
    return this.edge(z);
  }
  interior() {
    const { d, slots } = this, p = this.part('body'), g = d.cab;
    for (const [x, y, z0] of slots) { const z = z0 - (d.shift || 0); seat(p, x, y, z, d.seatW ?? Math.min(.5, d.W * .5), this.d.seatTone); }
    const zd = d.dash ?? g.base[1] - .42, yd = this.top(zd) - .055, w = d.W * 1.62;
    p.rbox(C.dark, [0, yd - .05, zd + .1], [w, .13, .42], .05, { warp: ([a, b, c]) => [a, b - .02 * (2 * a / w) ** 2, c - .05 * (2 * a / w) ** 2] });
    p.rbox(C.black, [slots[0][0], yd + .025, zd + .02], [.3, .05, .16], .02);
    p.rbox(C.gloss, [0, yd + .035, zd - .06], [.27, .13, .018], .008, { pitch: -.18 });
    if (d.noWheel) return;
    const [cx, cy, cz] = [slots[0][0], Math.min(yd - .02, slots[0][1] + .42), zd - .2], ring = [];
    for (let i = 0; i <= 20; i++) { const a = i * Math.PI / 10; ring.push([cx + Math.cos(a) * .175, cy + Math.sin(a) * .16, cz - Math.sin(a) * .07]); }
    p.tube(C.black, ring, .028, .028, { up: [0, .4, -1], seg: 6, cap: false });
    p.rbox(C.dark, [cx, cy, cz], [.13, .1, .05], .02); p.rbox(C.dark, [cx, cy, cz - .0], [.33, .03, .02], .008);
    p.tube(C.black, [[cx, cy, cz], [cx, cy - .05, zd + .05]], .06, .06, { seg: 6 });
  }
  mirrors(opt = {}) {
    const { d } = this, [, , zf] = d.doors, y = opt.y ?? this.top(zf - .12) + .075, z = opt.z ?? zf - .17, w = opt.w ?? .2, h = opt.h ?? .135;
    const s0 = this.onSide(z, this.top(z) - .06), x0 = (s0?.p[0] ?? d.W * .93);
    this.both(s => {
      const p = this.part('door-' + (s > 0 ? 0 : 1)), xc = x0 + (opt.gap ?? .035) + w / 2;
      const shape = ([a, b, c], H) => { const o = a / H[0], f = c / H[2]; return [a, b * (1 - .16 * Math.max(0, o) - .22 * Math.max(0, f)), c * (1 - .15 * o * o) - .02 * Math.max(0, o)]; };
      p.rbox(opt.col ?? this.coat, [s * xc, y, z], [w, h, .13], .045, { seg: 2, warp: s > 0 ? shape : ([a, b, c], H) => { const q = shape([-a, b, c], H); return [-q[0], q[1], q[2]]; } });
      p.rbox(C.black, [s * xc, y - h * .42, z - .002], [w * .92, h * .2, .125], .02);
      p.rbox(C.gloss, [s * xc, y + .004, z - .061], [w * .86, h * .74, .014], .006);
      p.tube(C.black, [[s * (x0 - .06), y - h * .62, z + .02], [s * (xc - w * .42), y - h * .4, z + .005], [s * (xc - w * .2), y - h * .3, z]], .085, .032, { seg: 8 });
      p.tube(C.amber, [[s * (xc - w * .1), y + .012, z + .064], [s * (xc + w * .3), y + .012, z + .052], [s * (xc + w * .47), y + .012, z + .02]], .008, .01, { seg: 6 });
    });
  }
  handles(col, y0) {
    const { d } = this;
    this.doorRange.forEach(([a, b], k) => {
      const z = a + .15, y = y0 ?? this.handleY ?? d.handleY, h = [-.105, -.09, -.05, 0, .05, .09, .105].map(o => this.onSide(z + o, y));
      if (h.some(v => !v)) return;
      this.both(s => {
        const p = this.part('door-' + (k * 2 + (s > 0 ? 0 : 1)));
        const off = [-.004, .012, .024, .027, .024, .012, -.004];
        p.tube(col ?? this.coat, h.map((v, i) => [s * (v.p[0] + off[i]), v.p[1], v.p[2]]), .016, .03, { up: [0, 1, 0], seg: 8 });
      });
    });
  }
  handleCups() { // 손잡이 뒤 오목한 자리
    const { d, body } = this;
    this.doorRange.forEach(([a], k) => {
      const z = a + .15, y = d.handleY, e = Array.from({ length: 18 }, (_, i) => { const t = i * Math.PI / 9; return [z + .02 + Math.cos(t) * .062, y + Math.sin(t) * .03]; });
      body.cut(side, e, t => t[3] === k && t[4] === 'paint', t => { t[4] = 'cup'; });
    });
    body.sink(t => t[4] === 'cup', .014, 'cup');
  }
  // 와이퍼: [x, 유리 위 높이 비율] 두 점씩. 앞유리 면을 앞에서 비춰 붙인다.
  wipers(list) {
    const at = this.cabin.caster(2, 1, t => t[5] !== 'in' && this.cabin.v[t[0]].p[2] > 0), p = this.part('body'), g = this.d.cab, y0 = this.top(g.base[1] - .1), y1 = this.d.H;
    for (const q of list) {
      const B = Array.from({ length: 7 }, (_, i) => at(mix(q[0][0], q[1][0], i / 6), mix(y0, y1, mix(q[0][1], q[1][1], i / 6)))).filter(Boolean), up = (v, k) => v.p.map((a, j) => a + v.n[j] * k);
      if (B.length < 3) continue;
      p.tube(C.rubber, B.map(v => up(v, .007)), .008, .014, { up: B.map(v => v.n), seg: 4 });
      const m = B[3], root = at(q[2] ?? q[0][0] * .3, mix(y0, y1, .05)) ?? B[0];
      p.tube(C.black, [up(root, .012), up(m, .02)], .016, .01, { up: [root.n, m.n], seg: 4 });
    }
  }
  // 옆면 띠: [앞뒤, 높이] 다각형 안의 도장만 색을 바꾼다. 문에도 이어진다.
  livery(poly, mat, from = ['paint']) { for (const skin of [this.body]) skin.cut(side, poly, t => t[5] !== 'top' && t[5] !== 'front' && t[5] !== 'rear' && from.includes(t[4]), t => { t[4] = mat; }); }
  cross(end, z, y, size, col = 0xd42a06) {
    const at = this.cabin.caster(0, 1, t => t[5] === 'side'), h = at(z, y); if (!h) return;
    this.both(s => { for (const [w, q] of [[size, size * .3], [size * .3, size]]) for (const k of [1, -1]) {
      const x = s * (h.p[0] + .014), n = [s, 0, 0], a = q / 2, b = w / 2 * k, B = this.part('body'); // 판판한 앞면과 얇은 옆면
      B.quad(col, [x, y - a, z], [x, y - a, z + b], [x, y + a, z + b], [x, y + a, z], [n, n, n, n]);
      B.quad(col, [x, y - a, z + b], [x, y + a, z + b], [x - s * .02, y + a, z + b], [x - s * .02, y - a, z + b]);
      B.quad(col, [x, y + a * k, z - w / 2], [x, y + a * k, z + w / 2], [x - s * .02, y + a * k, z + w / 2], [x - s * .02, y + a * k, z - w / 2]);
    } });
  }
  // 순찰차: 어깨의 파란 띠와 금색 선이 뒤에서 앞 펜더로 이어지고 보닛 양옆으로 올라간다.
  patrolLivery() {
    const { d, body } = this, line = z => this.top(clamp(z, -1.6, 1.4)) - (.235 + .034 * (z / d.L)), zs = steps(14).map(k => mix(-d.L - .1, d.L + .1, k));
    const on = t => t[5] !== 'in' && t[5] !== 'lip' && t[5] !== 'top' && t[4] === 'paint';
    body.cut(side, [...zs.map(z => [z, line(z)]), [9, 3], [-9, 3]], (t, s) => on(t) && t[5] === 'side', t => { t[4] = 'blue'; });
    body.cut(side, [...zs.map(z => [z, line(z) - .034]), ...zs.slice().reverse().map(z => [z, line(z) + .001])], (t, s) => on(t) && t[5] === 'side', t => { t[4] = 'gold'; });
    const g = d.cab.base[1] - .12, inner = z => d.W * (.80 - .22 * clamp((z - g) / (d.L - g))), hz = steps(6).map(k => mix(g, d.L + .1, k));
    const hood = (t, s) => t[5] === 'top' && t[4] === 'paint' || t[5] === 'side' && t[4] === 'paint' && s.v[t[0]].n[1] > .6;
    body.cut(plan, [...hz.map(z => [inner(z), z]), [9, 9], [9, g]], hood, t => { t[4] = 'blue'; });
    body.cut(plan, [...hz.map(z => [inner(z) - .03, z]), ...hz.slice().reverse().map(z => [inner(z) + .001, z])], hood, t => { t[4] = 'gold'; });
    body.cut(plan, [[d.W * .8, -9], [9, -9], [9, d.cab.base[0] + .3], [d.W * .8, d.cab.base[0] + .3]], t => t[5] === 'top' && t[4] === 'paint', t => { t[4] = 'blue'; });
  }
  // 지붕 경광등: 왼쪽 빨강, 오른쪽 파랑, 가운데 확성기. 켜지는 띠(patrol-red, patrol-blue)는 after에서 따로 단다.
  patrolBar(H) {
    const p = this.part('body'), z = .04;
    this.both(s => p.rbox(C.black, [s * .43, H + .025, z], [.10, .07, .19], .015));
    p.rbox(C.black, [0, H + .068, z], [1.34, .042, .29], .018, { warp: ([a, b, c]) => [a, b, c - .10 * (Math.abs(a) / .67) ** 3] });
    this.both(s => {
      const taper = ([a, b, c], h) => { const o = Math.max(0, s * a / h[0]); return [a, b - .012 * o * o, c * (1 - .30 * o ** 3) - .055 * o ** 2 * o]; };
      p.rbox(s > 0 ? 0xdb3036 : 0x175cba, [s * .405, H + .138, z], [.60, .105, .275], .038, { warp: taper });
    });
    p.lathe(0xd9dfe1, [0, H + .135, z - .1], [0, 0, 1], [[0, .066], [.16, .070, 0xd9dfe1], [.225, .092, 0xd9dfe1], [.24, .092, C.black], [.235, .080, C.black], [.18, .040, C.black], [.18, .002, C.black]], 20);
  }
  patrolPrints(root, H) {
    const z = .04, lens = (s, col) => {
      const p = new Part(); p.rbox(col, [s * .405, H + .138, z], [.606, .05, .281], .024, { warp: ([a, b, c], h) => { const o = Math.max(0, s * a / h[0]); return [a, b - .012 * o * o, c * (1 - .29 * o ** 3) - .055 * o ** 3]; } });
      const m = new THREE.Mesh(p.geometry(), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, toneMapped: false })); m.name = s > 0 ? 'patrol-red' : 'patrol-blue'; m.visible = false; root.add(m);
    };
    lens(1, 0xff403e); lens(-1, 0x2d8cff);
    // 무늬 판: 면을 따라 휘도록 잘게 나눈다. rect는 그림 안의 자리 [x0, y0, x1, y1]
    const print = (parent, nx, ny, at, rect) => {
      const pos = [], uv = [], o = parent.position, q = (i, j) => { const h = at(i / nx, j / ny); return [h, [mix(rect[0], rect[2], i / nx) / 1024, 1 - mix(rect[3], rect[1], j / ny) / 512]]; };
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const [h, t] = q(i + a, j + b); pos.push(h[0] - o.x, h[1] - o.y, h[2] - o.z); uv.push(...t); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, markings()); m.name = 'patrol-print'; parent.add(m);
    };
    const badge = [16, 8, 241, 244], ko = [492, 130, 722, 240], en = [457, 32, 763, 112];
    const onDoor = (i, z, w, y, h, rect) => { const s = i % 2 ? -1 : 1, door = root.getObjectByName('door-' + i); print(door, 6, 3, (u, v) => { const c = this.onSide(z + s * w * (.5 - u), y + h * (v - .5)); return [s * (c.p[0] + .004), c.p[1], c.p[2]]; }, rect); };
    for (const i of [0, 1]) { onDoor(i, .80, .27, .655, .31, badge); onDoor(i, .30, .36, .640, .185, ko); }
    for (const i of [2, 3]) onDoor(i, -.60, .62, .640, .168, en);
    print(root.getObjectByName('body'), 6, 6, (u, v) => { const c = this.onTop(mix(-.21, .21, u), mix(2.0, 1.56, v)); return [c.p[0], c.p[1] + .004, c.p[2]]; }, badge);
  }
  // 앞뒤 범퍼가 펜더와 만나는 선: 바퀴집 위쪽에서 등까지
  bumpers() {
    const { d } = this; if (d.flat || !d.cab) return;
    const r = d.R + d.archGap + (d.clad ?? 0) + .012, a = .85, y = d.R + r * Math.sin(a), dz = r * Math.cos(a);
    for (const [end, az] of [[1, d.axF], [-1, d.axR]]) this.seam('side', [[az + end * dz, y], [end * (d.L - .30), y + .03], [end * (d.L - .16), y + .035]]);
  }
  // 보닛, 트렁크, 주유구처럼 열리는 판의 틈. on: 'top' [x, z] 또는 'side' [z, y]
  // 'rear' [x, y]도 받는다. 겉면을 다 줄인 뒤에 그 면 위에 그린다(drawSeams). 그래야 선이 면 속에 묻혀 끊기지 않는다.
  seam(on, pts, o = {}) { this.late.push([on, pts, o]); }
  drawSeams() {
    const { d } = this, parts = [...this.parts].filter(([k]) => /^(body|door-\d)$/.test(k)).map(([, p]) => p), cast = {};
    const axis = { side: [0, 1], top: [1, 1], rear: [2, -1], front: [2, 1] };
    for (const on of new Set(this.late.map(q => q[0]))) cast[on] = Part.caster(parts, ...axis[on]);
    const strips = [], add = part => { for (const [mat, q, s] of strips) { const n = q.map(v => v[1]), P = q.map(v => v[0]), col = mat === 'paint' ? this.coat : mat, sh = mat === 'paint' ? P.map(v => .84 + .16 * smooth(d.sill, d.sill + .34, v[1])) : 1; for (const k of [[0, 1, 2], [0, 2, 3]]) { const T = k.map(i => P[i]), N = k.map(i => n[i]); part.tri(col, s < 0 ? T.map(mirror).reverse() : T, s < 0 ? N.map(mirror).reverse() : N, Array.isArray(sh) ? (s < 0 ? k.map(i => sh[i]).reverse() : k.map(i => sh[i])) : 1); } } };
    for (const [on, pts, { both = true, w = .007, col = C.gap, n = .09 }] of this.late) {
      let run = [];
      const flush = () => {
        for (let i = 1; i < run.length; i++) {
          const t = q => unit(run[Math.min(run.length - 1, q + 1)].p.map((v, k) => v - run[Math.max(0, q - 1)].p[k]));
          const [A, B] = [i - 1, i].map(q => seamAt(run[q].p, run[q].n, t(q), w / 2)), lip = this.plain || col !== C.gap ? null : 'paint';
          for (const [mat, q] of seamStrips(A, B, lip, lip)) for (const s of both ? [1, -1] : [1]) strips.push([mat === 'gap' ? col : mat, q, s]);
        }
        run = [];
      };
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / n));
        for (let k = i > 1 ? 1 : 0; k <= m; k++) { const h = cast[on](mix(a[0], b[0], k / m), mix(a[1], b[1], k / m)); if (h && h.col === this.coat) run.push(h); else flush(); } // 등이나 그릴을 만나면 끊는다
      }
      flush();
    }
    add(this.part('body'));
  }
  rails(col = C.satin) {
    const { d } = this, g = d.cab, n = 14, x = g.rail ?? .8, z0 = g.roof[0] + .1, z1 = g.roof[1] - .02;
    const pts = Array.from({ length: n + 1 }, (_, i) => { const z = mix(z0, z1, i / n), h = this.onRoof(curve(g.wR)(z) * x, z); return h && [h.p[0], h.p[1] + .034 * Math.sin(Math.PI * i / n) ** .22 - .004, z]; }).filter(Boolean);
    this.both(s => this.part('body').tube(col, pts.map(v => [s * v[0], v[1], v[2]]), .026, .022, { seg: 8 }));
  }
  // 지붕 끝 스포일러: 지붕 면에서 그대로 이어져 나와 뒷유리 위로 내려앉는 속이 찬 쐐기. 양 끝은 지붕 모서리로 스며든다.
  // reach: 지붕 끝에서 뒤로 나온 길이, drop: 뒷전이 지붕보다 낮은 정도, h: 뒷전 두께, stop: 가운데 높은 정지등의 폭 (모두 추정)
  spoiler({ reach = .10, drop = .022, h = .026, w = .90, stop = 0 } = {}) {
    const { d } = this, g = d.cab, z0 = g.roof[0], zf = z0 + .13, X = curve(g.wR)(z0) * w, back = this.cabin.caster(2, -1, t => t[5] !== 'in' && this.cabin.v[t[0]].p[2] < z0 + .5), col = d.roofCol ?? this.coat, n = 6, half = [], p = this.part('body');
    for (let i = 0; i <= n; i++) { // 단면: 지붕 앞선, 지붕 위, 뒷전 위, 뒷전 아래, 뒷유리 위 테두리
      const u = i / n, x = X * u, F = this.onRoof(x, zf), M = this.onRoof(x, zf - .05); if (!F || !M) break;
      const y = F.p[1] - drop - .012 * u * u, z = z0 - reach * (1 - .75 * u ** 4) + .04 * u * u, B = back(x, y - h - .035); if (!B) break;
      half.push({ q: [[x, F.p[1] - .001, zf], [x, M.p[1] + .005, zf - .05], [x, y, z], [x, y - h, z + .008], [x, B.p[1], B.p[2] + .012]], roof: F.n });
    }
    const all = [...half.slice(1).reverse().map(r => ({ q: r.q.map(mirror), roof: mirror(r.roof) })), ...half], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, k) => v - b[k]);
    const flat = (i, k) => { const a = all[Math.max(0, i - 1)].q, b = all[Math.min(all.length - 1, i + 1)].q, r = all[i].q; return unit(cross(sub(r[k + 1], r[k]), sub(b[k], a[k])).map(v => -v)); }; // 좌우 이웃을 이은 띠 k의 바깥 법선
    const top = i => unit(flat(i, 0).map((v, k) => v + flat(i, 1)[k])), N = (i, k) => (k === 0 ? [all[i].roof, top(i)] : k === 1 ? [top(i), flat(i, 1)] : [flat(i, k), flat(i, k)]);
    for (let i = 1; i < all.length; i++) for (let k = 0; k < 4; k++) { const [a, b] = N(i - 1, k), [e, c] = N(i, k); p.quad(col, all[i - 1].q[k], all[i - 1].q[k + 1], all[i].q[k + 1], all[i].q[k], [a, b, c, e]); }
    for (const s of [0, all.length - 1]) for (let k = 1; k < 4; k++) { const o = [s ? 1 : -1, 0, 0], r = all[s].q; p.tri(col, [r[0], r[k], r[k + 1]], [o, o, o]); }
    if (stop) { const [, , a, b] = half[0].q; p.rbox(C.tailDim, [0, (a[1] + b[1]) / 2, a[2] + .003], [stop, .013, .012], .004); }
  }
  fin(z = this.d.cab.roof[0] + .16) {
    const h = this.onRoof(0, z); if (!h) return;
    const y = h.p[1] - .006, ring = k => [[-.016, 0], [-.01, .6], [0, 1], [.01, .6], [.016, 0]].map(([a, b]) => [a * (1 - k * .75) * 1.6, y + b * .062 * Math.sin(Math.PI * (1 - k) * .5) ** 1.2, z - .085 + k * .2]);
    this.part('body').loft(C.gloss, [0, .15, .35, .55, .75, .9, 1].map(ring), { closed: false, cap: false });
    const r = ring(0); for (let k = 1; k < 4; k++) this.part('body').tri(C.gloss, [r[0], r[k], r[k + 1]]);
  }
  emit() {
    for (const [k, p] of this.parts) if (k !== 'wheels' && k !== 'plates') p.lighten(FINE);
    const { d, coat } = this, M = { paint: coat, gap: C.gap, clad: C.dark, gloss: C.gloss, gloss2: C.gloss, pane: C.glass, screen: C.glass, gasket: C.black, housing: C.housing, black: C.black, dark: C.dark, grey: C.grey, satin: C.satin, chrome: C.chrome, ice: C.ice, tail: C.tail, tailDim: C.tailDim, amber: C.amber, cup: coat, card: C.card, white: 0xf2f4f7, ...d.mats };
    this.M = M;
    // 문 둘레의 안쪽 벽과 안쪽 판은 문을 열 때만 보이므로 겉면보다 크게 합친다.
    const line = t => t[5] === 'lip' || t[5] === 'in' && t[4] === 'gap', hidden = t => t[5] === 'in' && t[4] !== 'gap', key = p => p.map(q => Math.round(q * 2000) / 2000).join();
    const pins = new Set([this.body, this.cabin].flatMap(k => (k?.pins ?? []).flatMap(p => [key(p), key(mirror(p))])));
    for (const [pick, error] of [[hidden, INSIDE], [t => !hidden(t) && !line(t), SKIN], [line, SEAM]]) {
    const start = new Map();
    for (const skin of [this.body, this.cabin]) if (skin) for (const t of skin.t) if (pick(t)) {
      const V = [skin.v[t[0]], skin.v[t[1]], skin.v[t[2]]], mat = t[4]; let col = M[mat] ?? mat;
      for (const s of [1, -1]) {
        if (d.roofCol && skin === this.cabin && t[5] === 'top' && mat === 'paint') { col = d.roofCol; }
        const name = mat === 'screen' ? 'windscreen' : skin === this.cabin && t[3] === 'body' && d.cabinPart?.(t, skin) ? 'soft-top' : t[3] === 'body' ? 'body' : 'door-' + (t[3] * 2 + (s > 0 ? 0 : 1));
        const P = V.map(v => s > 0 ? v.p : mirror(v.p)), N = d.flat && t[5] !== 'in' && t[5] !== 'lip' ? null : [0, 1, 2].map(i => skin.normal(t, i)).map(n => s > 0 ? n : mirror(n));
        if (s < 0) { P.reverse(); N?.reverse(); }
        // 도장 아래쪽의 옅은 그늘과 유리의 하늘빛 기울기
        const shade = P.map((q, i) => mat === 'paint' || mat === 'cup' ? (.84 + .16 * smooth(d.sill, d.sill + .34, q[1])) * (mat === 'cup' ? .9 : 1)
          : mat === 'pane' || mat === 'screen' ? .74 + .62 * smooth(this.top(q[2]) - .02, d.H + .02, q[1]) - .10 * Math.abs(q[0]) : 1);
        const part = this.part(name); if (!start.has(part)) start.set(part, part.m.length);
        part.tri(col, P, N || undefined, shade);
      }
    }
    for (const [part, from] of start) part.lighten(error, from, undefined, { pins });
    if (error === SKIN) { const p = this.part('body'), from = p.m.length; this.drawSeams(); p.lighten(SEAM, from); }
    }
  }
  finish(root) {
    const surface = Car.surface, hinge = this.hinge || {};
    const add = (name, part, pivot) => { const m = new THREE.Mesh(part.geometry(pivot), surface); if (pivot) m.position.fromArray(pivot); m.name = name; m.receiveShadow = true; m.castShadow = name === 'body'; root.add(m); return m; };
    // 바퀴는 몸체 버퍼의 맨 뒤에 이어 붙인다(public/app-ext/fleet-wheels.js가 뒤에서부터 찾는다).
    const dz = this.d.shift; // 운전실만 차체로 만드는 차는 다 만든 뒤 제자리로 옮긴다
    if (dz) for (const part of this.parts.values()) for (let i = 2; i < part.p.length; i += 3) part.p[i] += dz;
    const body = this.part('body');
    for (const q of ['plates', 'wheels']) { const w = this.parts.get(q); this.parts.delete(q); if (w) for (const k of ['p', 'n', 'c', 'm', 's']) for (const v of w[k]) body[k].push(v); }
    for (const [name, part] of this.parts) {
      if (!part.size || name === 'body') continue;
      const m = /^door-(\d)$/.exec(name);
      if (m) {
        const i = +m[1], s = i % 2 ? -1 : 1, z = this.doorRange[i >> 1][1], y = this.top(z) - .12, h = this.onSide(z - .02, y);
        const o = add(name, part, [s * (h?.p[0] ?? this.d.W * .95) * .985, y, z + (dz || 0)]);
        o.userData.side = s; o.userData.mode = this.d.mode?.[i] ?? 'swing';
      } else { const o = add(name, part, this.d.pivots?.[name]); if (name === 'windscreen') o.material = SCREEN[this.d.screenMat] ?? Car.glass; }
    }
    add('body', body);
    root.userData.wheelContact = this.wheelContact;
  }
}

function seat(p, x, y, z, w, tone = [C.seat, C.seat2]) {
  p.rbox(tone[0], [x, y + .01, z + .03], [w, .15, .5], .05, { seg: 1, warp: ([a, b, c], H) => [a, b + .03 * (a / H[0]) ** 4 * (b > 0 ? 1 : 0) + .02 * Math.max(0, c / H[2]), c] });
  p.rbox(tone[0], [x, y + .33, z - .22], [w * .96, .56, .13], .045, { seg: 1, pitch: -.2, warp: ([a, b, c], H) => [a * (1 - .12 * Math.max(0, b / H[1])), b, c + .035 * (a / H[0]) ** 4] });
  p.rbox(tone[1], [x, y + .32, z - .165], [w * .5, .42, .07], .02, { seg: 1, pitch: -.2 });
  p.rbox(tone[0], [x, y + .69, z - .3], [w * .5, .17, .09], .04, { seg: 1, pitch: -.12 });
}

// 바퀴 하나: 트레드 홈과 둥근 어깨가 있는 타이어, 림 통, 입체 살, 브레이크 원판
const level = { plain: false }; // 일반 형상을 줄이기 전의 밑그림은 바퀴 분할과 문틈을 간단하게 그린다
export function wheel(p, s, x, z, R, w, st) {
  const o = [s * x, R, z], X = v => s * (x + v), rr = st.rim * R, h = w / 2, col = st.col ?? C.alloy, n = st.n ?? (level.plain ? 24 : 28);
  const ring = (dx, r, a) => [X(dx), R + r * Math.sin(a), z + r * Math.cos(a)];
  // 첫 사각형은 fleet-wheels.js가 축을 읽는 표식(안쪽 .96R, 바깥 23 mm 안 R). 트레드 아래에 가려 보이지 않는다.
  { const a = 2 * Math.PI / n, i = -h, m = h - .023, g = [ring(i, R * .96, 0), ring(i, R * .96, a), ring(m, R, a), ring(m, R, 0)], N = q => unit([0, q[1] - R, q[2] - z]); p.tri(C.tyre, [g[0], g[1], g[2]], [N(g[0]), N(g[1]), N(g[2])], 1, true); p.tri(C.tyre, [g[0], g[2], g[3]], [N(g[0]), N(g[2]), N(g[3])], 1, true); }
  const lathe = (c, prof, k = n, opt) => p.lathe(c, o, [s, 0, 0], prof, k, opt);
  const g = .006, t = C.tyre, q = C.wall;
  lathe(t, [[-h + .004, rr], [-h, R * .88, q], [-h + .023, R - .004, t], [-g, R, t], [g, R, C.groove], [h - .023, R - .004, t], [h, R * .90, q], [h - .012, rr, q]], n, { crease: .55 });
  // 림: 가장자리 턱, 안으로 들어간 통, 어두운 안쪽 막
  const lip = st.lip ?? col;
  lathe(lip, [[h - .012, rr], [h - .010, rr * .955, lip], [-h * .3, rr * .88, st.barrel ?? C.dark]], n);
  lathe(C.liner, [[-h * .3, rr * .88], [-h * .3, .02, C.liner]], n >> 1);
  if (st.type !== 'disc') lathe(C.disc, [[-h * .02 + .008, rr * .3], [-h * .02 + .008, rr * .74, C.disc]], 14);
  const face = h - (st.dish ?? .02), arm = (a, r, half, dx) => [X(dx), R + r * Math.sin(a) + half * Math.cos(a), z + r * Math.cos(a) - half * Math.sin(a)];
  if (st.type === 'disc') { // 막힌 공력 덮개
    lathe(col, [[face - .004, rr * .95], [face + .006, rr * .9, col], [face + .01, rr * .55, st.col2 ?? col], [face + .012, rr * .2, col], [face + .012, .004, col]], n);
    for (let i = 0; i < (st.count ?? 5); i++) { const a = i * 2 * Math.PI / (st.count ?? 5); p.quad(C.gap, arm(a, rr * .6, .012, face + .0125), arm(a, rr * .86, .02, face + .0105), arm(a + .16, rr * .86, .02, face + .0105), arm(a + .1, rr * .6, .012, face + .0125)); }
  } else {
    const twist = st.twist ?? 0, spoke = (a0, wi, wo) => {
      const rings = (twist || Math.abs(st.cup ?? 0) > .015 ? [0, .5, 1] : [0, 1]).map(k => {
        const r = mix(rr * .2, rr * .965, k), a = a0 + twist * k, b = mix(wi, wo, k) * R, dx = face + (st.cup ?? -.012) * Math.sin(Math.PI * k) - (k === 1 ? .008 : 0), dp = mix(.05, .026, k);
        return [arm(a, r, -b, dx - .005), arm(a, r, -b * .72, dx), arm(a, r, b * .72, dx), arm(a, r, b, dx - .005), arm(a, r, b * .8, dx - dp), arm(a, r, -b * .8, dx - dp)];
      });
      p.loft((i, k) => (k === 1 ? st.cut ?? col : k === 0 || k === 2 ? col : st.side ?? C.dark), rings, { hard: true, cap: false });
    };
    const N = st.count ?? 5;
    for (let i = 0; i < N; i++) {
      const a = i * 2 * Math.PI / N + .2;
      if (st.type === 'twin') { spoke(a - st.gap, st.w[0], st.w[1]); spoke(a + st.gap, st.w[0], st.w[1]); } else spoke(a, st.w[0], st.w[1]);
    }
    lathe(col, [[face - .02, rr * .26], [face + .002, rr * .23, col], [face + .005, rr * .13, C.dark], [face + .007, .003, C.dark]], 12);
  }
}

export function build(id, root, spec, finish, tools) {
  const { seatList } = tools; level.plain = !!tools.plain;
  const key = finish === 'hatch' ? 'hatch' : finish === 'van' ? 'van' : finish === 'amb' ? 'amb' : finish === 'school' ? 'school' : id, d = designs(key, spec);
  const car = new Car(key, spec, d, typeof finish === 'number' ? finish : d.paint, tools);
  car.slots = d.slots?.(tools) ?? seatList(id, spec, spec.height, spec.width / 2, spec.length / 2);
  car.hide(); car.arches(); car.doors(); if (car.cabin) car.windows();
  d.face?.(car); d.tailEnd?.(car); d.panels?.(car);
  car.seal(); car.fresh();
  if (d.handles !== false) car.handles(d.handleCol);
  if (d.mirrors !== false) car.mirrors(d.mirrors);
  for (const q of d.seams ?? []) car.seam(...q);
  if (d.wipe && car.cabin) car.wipers(d.wipe);
  if (d.railCol) car.rails(d.railCol);
  if (d.fin !== false && car.cabin) car.fin(d.fin);
  if (d.lid) { const [x0, y0, x1, y1] = d.lid; car.seam('rear', [[-x1, y1], [-x0, y0], [x0, y0], [x1, y1]], { both: false }); }
  car.bumpers();
  { const p = car.part('body'), from = p.m.length; car.underbody(); car.interior(); p.lighten(INSIDE, from); }
  car.wheels();
  d.extra?.(car, root);
  car.emit(); car.finish(root);
  d.after?.(car, root, tools);
  return car.slots;
}
export const isCar = (id, finish) => id === 'police_ev' || id === 'ambulance' || ['sedan_c', 'sedan_l', 'sedan_mid', 'suv_c', 'suv_mid', 'suv_ev', 'kcar_box', 'pickup_ev', 'roadster', 'roadster_open', 'cab_2s'].includes(id);
