// 아파트 놀이터, 학교 시계탑, 공중화장실
import { circle, mix, mul } from './kit.mjs';

const YEL = '#e2aa35', CORAL = '#c4473a', ORANGE = '#d9782f', TEAL = '#4f9a94', GREEN = '#7fa564', STEEL = '#a4a9ad', DARK = '#26282b', WOOD = '#a87a4c', CREAM = '#e6dcc4';

// 12 x 9 m 바닥, 조합 놀이대(미끄럼틀 -z, 계단 +z), 그네, 흔들 놀이기구 둘, 긴 의자
export function playground(m, L) {
  const far = L === 0, hi = L === 2, Y = .05, hx = 6, hz = 4.5, cw = .2;
  // 고무 바닥과 색 무늬
  m.skirt(hx, hz, -1.05, .1, '#a5a29a');
  m.rect(-hx + cw, -hz + cw, hx - cw, hz - cw, Y, GREEN);
  const n = far ? 8 : hi ? 28 : 18, blob = (cx, cz, rx, rz, y, c) => m.floor(circle(n, 1).map(([a, b]) => [cx + a * rx, cz + b * rz]), y, c);
  blob(-2.8, .35, 2.6, 3.5, Y + .012, '#d3b67c'); blob(2.75, .75, 2.85, 1.95, Y + .012, '#639c9c'); blob(2.5, -2.55, 1.9, 1.15, Y + .012, '#c97a5a');
  if (!far) { m.line(circle(n, 1).map(([a, b]) => [-2.8 + a * 2.25, .35 + b * 3.1]), .1, Y + .02, CREAM, { closed: true }); m.line(circle(n, 1).map(([a, b]) => [2.5 + a * 1.6, -2.55 + b * .88]), .07, Y + .02, CREAM, { closed: true }); }
  // 경계석
  const ch = far ? 0 : .03, curb = '#b9b6ad';
  for (const s of [-1, 1]) {
    m.box(-hx, .0, s > 0 ? hz - cw : -hz, hx, .17, s > 0 ? hz : -hz + cw, curb, { ch });
    m.box(s > 0 ? hx - cw : -hx, .0, -hz + cw, s > 0 ? hx : -hx + cw, .17, hz - cw, curb, { ch: 0, skip: 'bns' });
  }
  if (hi) for (const s of [-1, 1]) {
    for (let x = -5; x <= 5; x++) m.quad([x - .008, .171, s * hz - (s > 0 ? cw - .03 : -.03)], [x - .008, .171, s * hz + (s > 0 ? -.03 : cw - .03)], [x + .008, .171, s * hz + (s > 0 ? -.03 : cw - .03)], [x + .008, .171, s * hz - (s > 0 ? cw - .03 : -.03)], '#77746c');
  }

  // 조합 놀이대
  m.at([-2.8, 0, .6], {}, () => {
    const d = .8, deck = 1.2, pn = far ? 3 : hi ? 8 : 6;
    for (const x of [-d, d]) for (const z of [-d, d]) {
      m.tube([[x, Y, z], [x, 2.56, z]], far ? .07 : .058, pn, YEL, { caps: false });
      if (hi) { m.lathe([[.085, Y], [.085, Y + .05], [.06, Y + .09]], 8, STEEL, { cx: x, cz: z }); m.lathe([[.075, 1.08], [.075, 1.24]], 8, STEEL, { cx: x, cz: z }); }
    }
    m.box(-d - .04, deck - .09, -d - .04, d + .04, deck, d + .04, '#5d7f86', { skip: '', top: '#8b979a' });
    if (hi) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) m.rect(i * .2 - .05, j * .2 - .018, i * .2 + .05, j * .2 + .018, deck + .004, '#4a5457');
    // 둥근 지붕과 박공판
    const seg = far ? 4 : hi ? 10 : 6, prof = Array.from({ length: seg + 1 }, (_, i) => { const a = Math.PI * (1 - i / seg); return [Math.cos(a) * .95, 2.47 + Math.sin(a) * .48]; });
    for (let i = 0; i < seg; i++) { const [x0, y0] = prof[i], [x1, y1] = prof[i + 1]; m.quad([x0, y0, .95], [x1, y1, .95], [x1, y1, -.95], [x0, y0, -.95], CORAL); m.quad([x0, y0 - .03, -.95], [x1, y1 - .03, -.95], [x1, y1 - .03, .95], [x0, y0 - .03, .95], '#8f362d'); }
    const inner = prof.map(([x, y]) => [x * .93, (y - 2.47) * .9 + 2.47]);
    for (const z of [-.86, .86]) m.plate(inner, z - .015, z + .015, YEL, { rim: !far, holes: far ? [] : [circle(hi ? 12 : 8, .13, 0, 2.66)] });
    m.noAO = true; if (!far) for (const z of [-.95, .95]) m.tube(prof.map(([x, y]) => [x, y, z]), .022, 4, '#a83d32'); m.noAO = false;
    // 옆 난간판: 둥근 창
    const wall = (x, c, hole) => {
      m.plate([[-.72, deck + .07], [.72, deck + .07], [.72, deck + .72], [.5, deck + .84], [-.5, deck + .84], [-.72, deck + .72]], x - .015, x + .015, c, { plane: 'zy', holes: far ? [] : [circle(hi ? 14 : 8, .23, hole, deck + .43)] });
      if (hi) m.at([x, deck + .43, -hole], {}, () => m.tube(circle(14, .235).map(([a, b]) => [0, a, b]), .02, 4, CREAM, { closed: true }));
    };
    wall(-d, TEAL, 0); wall(d, TEAL, 0);
    // 데크 아래 놀이판
    m.plate([[-.72, .22], [.72, .22], [.72, .98], [-.72, .98]], -d - .015, -d + .015, ORANGE, { plane: 'zy', holes: far ? [] : [[[-.5, .55], [-.5, .85], [.1, .85], [.1, .55]], circle(hi ? 10 : 6, .12, .42, .7)] });
    if (!far) m.box(-d - .1, .5, -.12, -d + .16, .53, .52, YEL, { skip: '' });
    if (hi) for (const [i, c] of [CORAL, CREAM, TEAL].entries()) m.box(d - .05, .45 + 0, -.5 + i * .36, d + .05, .72, -.24 + i * .36, c, { skip: '', ch: .02 });
    if (hi) m.tube([[d, .4, -.75], [d, .4, .75]], .02, 6, STEEL), m.tube([[d, .78, -.75], [d, .78, .75]], .02, 6, STEEL);

    // 미끄럼틀: 완만한 시작, 경사, 평평한 끝
    const path = (far ? [[-.8, 1.2], [-2.45, .36], [-3.22, .3]] : hi ? [[-.78, 1.21], [-1.0, 1.2], [-1.2, 1.12], [-1.4, .98], [-2.1, .53], [-2.35, .4], [-2.6, .32], [-2.85, .29], [-3.22, .29]] : [[-.78, 1.21], [-1.02, 1.19], [-1.35, 1.0], [-2.15, .5], [-2.55, .33], [-3.22, .29]]).map(([z, y]) => [0, y, z]);
    const sec = far ? [[-.3, .14], [-.3, -.04], [.3, -.04], [.3, .14], [.25, .14], [.24, 0], [-.24, 0], [-.25, .14]] : [[-.32, .15], [-.32, .1], [-.27, -.04], [.27, -.04], [.32, .1], [.32, .15], [.29, .17], [.25, .15], [.2, 0], [-.2, 0], [-.25, .15], [-.29, .17]];
    m.sweep(path, sec, ORANGE);
    m.bar([0, Y, -3.0], [0, .27, -3.0], .4, .06, STEEL, false);
    if (!far) m.tube([[-.33, 1.24, -.86], [-.33, 1.78, -.86], [-.2, 1.94, -.86], [.2, 1.94, -.86], [.33, 1.78, -.86], [.33, 1.24, -.86]], .024, hi ? 6 : 4, YEL);

    // 계단과 손잡이
    const steps = 5, run = 1.55;
    for (const x of [-.36, .36]) m.bar([x, Y + .02, d + run + .1], [x, deck - .02, d + .02], .05, far ? .14 : .16, TEAL);
    if (far) m.quad([-.34, Y + .06, d + run], [.34, Y + .06, d + run], [.34, deck, d], [-.34, deck, d], '#8b979a');
    else for (let i = 0; i < steps; i++) { const t = (i + .6) / (steps + .3), z = d + run * (1 - t), y = Y + (deck - Y) * t; m.box(-.34, y - .04, z - .12, .34, y, z + .12, '#8b979a', { skip: '' }); if (hi) m.box(-.33, y, z + .085, .33, y + .006, z + .115, YEL); }
    if (!far) for (const x of [-.42, .42]) {
      m.tube([[x, Y, d + run + .05], [x, .78, d + run + .02], [x, .86, d + run - .06], [x, 1.98, d + .16], [x, 2.02, d + .02]], .022, hi ? 6 : 4, YEL);
      if (hi) m.tube([[x, .45, d + run], [x, 1.62, d + .1]], .015, 5, YEL);
      m.tube([[x, .68, d + run * .52], [x, 1.42, d + run * .52]], .016, 4, YEL);
    }
  });

  // 그네
  const sx0 = .9, sx1 = 4.6, z = .8, top = 2.3, pn = far ? 3 : hi ? 8 : 6;
  m.tube([[sx0 - .12, top, z], [sx1 + .12, top, z]], far ? .055 : .045, pn, STEEL, { caps: !far });
  for (const x of [sx0, sx1]) for (const o of [-1, 1]) {
    m.tube([[x + (x === sx0 ? -.1 : .1), Y, z + o * .78], [x, top, z + o * .03]], far ? .05 : .04, pn, CORAL);
    if (!far) m.box(x + (x === sx0 ? -.2 : 0), Y, z + o * .8 - .1, x + (x === sx0 ? 0 : .2), Y + .015, z + o * .8 + .1, STEEL);
  }
  if (!far) for (const x of [sx0, sx1]) m.tube([[x + (x === sx0 ? -.05 : .05), 1.15, z - .42], [x + (x === sx0 ? -.05 : .05), 1.15, z + .42]], .026, hi ? 6 : 4, CORAL);
  for (const [i, x] of [1.95, 3.55].entries()) {
    const w = .24, sy = .5;
    for (const s of [-1, 1]) {
      if (hi) { m.lathe([[.045, top - .1], [.045, top + .06]], 6, '#6d7276', { cx: x + s * w, cz: z }); for (let k = 0; k < 9; k++) { const y0 = sy + .1 + k * .18, t = k & 1; m.tube([[x + s * w, y0, z], [x + s * w, y0 + .17, z]], .017, 3, t ? '#8d9296' : '#777c80', { phase: t ? 1 : 0 }); } } else m.tube([[x + s * w, sy + .04, z], [x + s * w, top, z]], far ? .014 : .015, 3, '#83888c');
    }
    if (i === 0) {
      // 휘어진 고무 앉음판
      const pts = far ? [[-w, sy + .06], [0, sy - .03], [w, sy + .06]] : [[-w, sy + .1], [-w * .72, sy + .01], [-w * .3, sy - .03], [w * .3, sy - .03], [w * .72, sy + .01], [w, sy + .1]];
      for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = [pts[k], pts[k + 1]]; m.quad([x + a[0], a[1], z + .1], [x + b[0], b[1], z + .1], [x + b[0], b[1], z - .1], [x + a[0], a[1], z - .1], DARK); m.quad([x + a[0], a[1] - .025, z - .1], [x + b[0], b[1] - .025, z - .1], [x + b[0], b[1] - .025, z + .1], [x + a[0], a[1] - .025, z + .1], DARK); }
    } else {
      // 아기용 바구니 그네
      m.box(x - .2, sy - .04, z - .14, x + .2, sy, z + .14, YEL, { skip: '' });
      for (const s of [-1, 1]) m.box(x + s * .22 - .02, sy - .04, z - .15, x + s * .22 + .02, sy + .24, z + .15, YEL, { skip: '', ch: far ? 0 : .015 });
      m.box(x - .2, sy, z + .12, x + .2, sy + .3, z + .16, YEL, { skip: '' }); m.box(x - .2, sy + .17, z - .16, x + .2, sy + .24, z - .12, YEL, { skip: '' });
      if (!far) m.box(x - .03, sy, z - .16, x + .03, sy + .17, z - .12, YEL, { skip: 'tb' });
    }
  }

  // 흔들 놀이기구: 오리와 고래 옆모습 판
  const duck = [[-.36, .5], [-.4, .72], [-.24, .66], [-.02, .62], [.1, .74], [.08, .9], [.16, 1.02], [.3, 1.02], [.37, .93], [.48, .88], [.37, .82], [.33, .66], [.34, .48], [.22, .38], [-.2, .38]];
  const whale = [[-.42, .86], [-.5, 1.0], [-.34, .97], [-.24, 1.02], [-.26, .82], [-.1, .74], [.1, .84], [.3, .82], [.44, .68], [.44, .52], [.3, .4], [-.12, .38], [-.32, .52]];
  const thin = a => far ? a.filter((_, i) => i % 2 === 0) : a;
  for (const [x, body, c, eye] of [[1.6, duck, YEL, [.24, .93]], [3.4, whale, '#5a93a8', [.3, .66]]]) m.at([x, 0, -2.6], { ry: x < 2 ? .25 : -.2 }, () => {
    if (hi) { const t = Array.from({ length: 29 }, (_, i) => { const a = i / 28 * Math.PI * 7; return [Math.cos(a) * .085, Y + .02 + i / 28 * .3, Math.sin(a) * .085]; }); m.tube(t, .017, 4, '#5a5e62'); m.lathe([[.17, Y], [.17, Y + .02], [0, Y + .02]], 10, STEEL); }
    else if (far) m.taper(.08, .08, Y, .08, .08, .38, '#5a5e62');
    else m.lathe([[.07, Y], [.1, Y + .05], [.07, Y + .1], [.1, Y + .15], [.07, Y + .2], [.1, Y + .25], [.07, Y + .33]], 6, '#5a5e62');
    for (const z0 of far ? [0] : [-.12, .12]) m.plate(thin(body), z0 - (far ? .1 : .014), z0 + (far ? .1 : .014), c);
    if (far) return;
    m.box(-.24, .6, -.13, .1, .635, .13, DARK, { skip: '' }); m.box(-.16, .36, -.13, .16, .4, .13, STEEL, { skip: '' });
    m.tube([[.12, .78, -.27], [.12, .78, .27]], .018, hi ? 6 : 4, DARK, { caps: true }); m.tube([[.12, .46, -.28], [.12, .46, .28]], .02, hi ? 6 : 4, DARK, { caps: true });
    for (const s of [-1, 1]) { const e = circle(hi ? 10 : 6, .035, ...eye).map(([a, b]) => [a, b, s * .136]); m.poly(s > 0 ? e : e.reverse(), DARK); }
    if (hi) for (const s of [-1, 1]) m.plate(body === duck ? [[-.26, .5], [-.3, .6], [-.02, .58], [.12, .5], [-.05, .43]] : [[-.05, .5], [-.16, .36], [.02, .4], [.12, .52]], s * .136 - .006, s * .136 + .006, mul(c, .72));
  });

  // 등받이 의자와 안내판
  m.at([0, 0, -3.95], {}, () => {
    const k = far ? 1 : hi ? 4 : 3, sw = .4 / k;
    for (let i = 0; i < k; i++) m.box(-1, .42, -.2 + i * sw + (far ? 0 : .01), 1, .46, -.2 + (i + 1) * sw - (far ? 0 : .01), WOOD, { skip: '' });
    for (let i = 0; i < (far ? 1 : 2); i++) m.box(-1, .58 + i * .14, -.25, 1, (far ? .8 : .68) + i * .14, -.21, WOOD, { skip: '' });
    for (const x of [-.8, .8]) { m.box(x - .03, Y, -.24, x + .03, .84, -.19, '#4b5054'); m.box(x - .03, Y, .1, x + .03, .42, .15, '#4b5054'); if (!far) { m.box(x - .03, .38, -.2, x + .03, .42, .15, '#4b5054', { skip: 'ns' }); m.box(x - .025, .6, -.2, x + .025, .63, .17, '#4b5054', { skip: '' }); } }
  });
  m.at([4.7, 0, -3.95], {}, () => {
    for (const x of [-.36, .36]) m.box(x - .025, Y, -.025, x + .025, 1.62, .025, '#59696b', { skip: 'b' });
    m.box(-.42, .85, -.035, .42, 1.55, .035, TEAL, { skip: '' });
    if (far) return;
    for (const s of [1, -1]) m.at([0, 0, 0], { ry: s > 0 ? 0 : Math.PI }, () => { m.quad([-.37, .9, .038], [.37, .9, .038], [.37, 1.36, .038], [-.37, 1.36, .038], CREAM); if (hi) for (let i = 0; i < 5; i++) { m.quad([-.3, .96 + i * .08, .04], [-.25, .96 + i * .08, .04], [-.25, 1.0 + i * .08, .04], [-.3, 1.0 + i * .08, .04], [CORAL, TEAL, YEL, GREEN, ORANGE][i]); m.quad([-.2, .965 + i * .08, .04], [.3 - i % 2 * .12, .965 + i * .08, .04], [.3 - i % 2 * .12, .99 + i * .08, .04], [-.2, .99 + i * .08, .04], '#7d8280'); } });
  });
}

// 학교 시계탑. 배치 축척(가로 .5585, 세로 1.0116, 깊이 .5663)이 이미 구워져 있어 실제 크기 2 x 6 x 2 m로 그린 뒤 거꾸로 늘린다
export function clockTower(m, L) {
  const far = L === 0, hi = L === 2, GR = '#b3aea3', GR2 = '#8f8a80', BR = '#8a5a45', MET = '#3b4348', IV = '#ebe7db', INK = '#1f2326';
  m.at([0, 0, 0], { s: [3.581 / 2, 5.931 / 6, 3.532 / 2] }, () => {
    m.taper(1, 1, 0, 1, 1, .16, GR2); far ? m.taper(1, 1, .16, .76, .76, .16, GR) : m.taper(1, 1, .16, .95, .95, .2, GR);
    m.taper(far ? .95 : .95, .95, .2, .76, .76, .2, GR);
    m.taper(.76, .76, .2, .74, .74, .5, GR2); m.taper(.74, .74, .5, .45, .45, .582, GR);
    // 몸통: 화강석 모서리 기둥 사이 벽돌 판
    const y0 = .58, y1 = 4.02, h0 = .52, h1 = .46;
    if (far) m.taper(h0, h0, y0, h1, h1, y1, GR);
    else m.taper(h0 - .045, h0 - .045, y0, h1 - .045, h1 - .045, y1, BR);
    for (let f = 0; f < 4; f++) m.at([0, 0, 0], { ry: f * Math.PI / 2 }, () => {
      const at = (u, y, d = 0) => { const h = h0 + (h1 - h0) * (y - y0) / (y1 - y0); return [u * h, y, h + d]; };
      if (far) { m.quad(at(-.52, .95, .006), at(.52, .95, .006), at(.52, 3.75, .006), at(-.52, 3.75, .006), mul(BR, .74)); }
      else {
        for (const s of [-1, 1]) { const a = s < 0 ? -1 : .56, b = s < 0 ? -.56 : 1; m.quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1), GR); const e = s * .56, q = [at(e, y0), at(e, y0, -.045), at(e, y1, -.045), at(e, y1)]; m.poly(s > 0 ? [...q].reverse() : q, GR2); }
        for (const [a, b] of [[y0, .95], [3.75, y1]]) { m.quad(at(-.56, a), at(.56, a), at(.56, b), at(-.56, b), GR); }
        m.quad(at(-.56, .95), at(.56, .95), at(.56, .95, -.045), at(-.56, .95, -.045), GR); m.quad(at(-.56, 3.75, -.045), at(.56, 3.75, -.045), at(.56, 3.75), at(-.56, 3.75), GR2);
        // 돌 줄눈과 벽돌 줄
        const n = hi ? 6 : 3; for (let i = 1; i < n; i++) { const y = y0 + (y1 - y0) * i / n; for (const [a, b] of [[-1, -.56], [.56, 1]]) m.quad(at(a, y - .008, .003), at(b, y - .008, .003), at(b, y + .008, .003), at(a, y + .008, .003), '#6e6a62'); }
        if (hi) for (let i = 1; i < 19; i++) { const y = .95 + 2.8 * i / 19; m.quad(at(-.56, y - .006, -.041), at(.56, y - .006, -.041), at(.56, y + .006, -.041), at(-.56, y + .006, -.041), '#a98976'); }
        if (f === 1) { m.quad(at(-.4, 1.05, -.03), at(.4, 1.05, -.03), at(.4, 1.95, -.03), at(-.4, 1.95, -.03), '#5b666b'); if (hi) { for (let i = 0; i < 5; i++) m.quad(at(-.3, 1.62 + i * .055, -.026), at(.3, 1.62 + i * .055, -.026), at(.3, 1.645 + i * .055, -.026), at(-.3, 1.645 + i * .055, -.026), INK); m.box(.1, 1.45, .47, .13, 1.55, .52, IV, { skip: 'n' }); } }
        if (f === 3) { const c = circle(hi ? 20 : 12, .15, 0, 3.3), p = c.map(([a, b]) => [a, b, h1 - .02]); m.poly(p, '#c2a05a'); m.poly(circle(5, .085, 0, 3.3, Math.PI / 2, Math.PI * 2.5).map(([a, b]) => [a, b, h1 - .015]), '#6d2f2b'); }
      }
    });
    // 띠돌과 시계 머리
    m.taper(.46, .46, 4.02, .6, .6, 4.1, GR2); m.taper(.6, .6, 4.1, .6, .6, 4.2, GR); m.taper(.6, .6, 4.2, .58, .58, 4.2, GR);
    m.taper(.58, .58, 4.2, .58, .58, 5.36, MET);
    for (let f = 0; f < 4; f++) m.at([0, 0, 0], { ry: f * Math.PI / 2 }, () => {
      const cy = 4.78, z = .58, n = far ? 10 : hi ? 20 : 16, P = (r, a, d) => [Math.sin(a) * r, cy + Math.cos(a) * r, z + d];
      const disc = (r, d, c) => m.poly(circle(n, r).map(([a, b]) => [a, cy + b, z + d]), c, [0, 0, 1]);
      if (!far) {
        // 두께 있는 테두리
        const q = Math.PI * 2 / n, R = hi ? [[.5, .0], [.5, .05], [.47, .07], [.44, .05], [.44, .02]] : [[.5, 0], [.5, .06], [.44, .06], [.44, .02]];
        for (let k = 0; k < n; k++) for (let i = 0; i + 1 < R.length; i++) { const [r0, d0] = R[i], [r1, d1] = R[i + 1]; m.quad(P(r0, (k + 1) * q, d0), P(r0, k * q, d0), P(r1, k * q, d1), P(r1, (k + 1) * q, d1), i < 2 ? '#9a8450' : '#77663e'); }
      } else disc(.5, .02, '#8a774a');
      disc(.445, far ? .035 : .02, IV);
      if (!far) for (let k = 0; k < (hi ? 60 : 12); k++) {
        const big = !hi || k % 5 === 0, a = k / (hi ? 60 : 12) * Math.PI * 2, r0 = big ? (hi && k % 15 === 0 ? .31 : .335) : .385, w = big ? .017 : .005, s = Math.sin(a), c = Math.cos(a), p = (r, o) => [s * r + c * o, cy + c * r - s * o, z + .026];
        m.quad(p(r0, w), p(.41, w), p(.41, -w), p(r0, -w), INK);
      }
      // 10시 8분 무렵
      for (const [a, len, w, d] of [[-.96, .24, .026, .034], [.84, .36, .017, .04]]) { const s = Math.sin(a), c = Math.cos(a), p = (r, o) => [s * r + c * o, cy + c * r - s * o, z + (far ? .045 : d)]; m.poly([p(-.07, w), p(len * .85, w), p(len, 0), p(len * .85, -w), p(-.07, -w)], INK); }
      if (hi) { m.poly(circle(8, .035).map(([a, b]) => [a, cy + b, z + .046]), '#9a8450'); }
    });
    // 지붕
    m.taper(.58, .58, 5.3, .74, .74, 5.36, GR2); m.taper(.74, .74, 5.36, .74, .74, 5.44, '#30373b');
    m.taper(.74, .74, 5.44, .09, .09, 5.8, '#46535a', { top: '#46535a' });
    if (!far) for (const a of [-1, 1]) for (const b of [-1, 1]) m.bar([a * .725, 5.452, b * .725], [a * .1, 5.8, b * .1], .05, .025, '#39444a', false);
    if (!far) { m.lathe([[.05, 5.8], [.03, 5.85], [.055, 5.9], [.04, 5.95], [0, 6]], hi ? 10 : 6, '#9a8450'); } else m.taper(.04, .04, 5.8, 0, 0, 6, '#9a8450');
    // 방송 나팔
    if (!far) for (const s of [-1, 1]) m.at([0, 3.55, s * .47], { ry: s > 0 ? 0 : Math.PI }, () => { m.box(-.03, .0, -.06, .03, .05, .1, INK, { skip: '' }); const n = hi ? 10 : 6, r = (q, d) => circle(n, q).map(([a, b]) => [a, b * .75 + .02, d]); const A = r(.05, .08), B = r(.16, .27), I = r(.045, .13); for (let k = 0; k < n; k++) { const j = (k + 1) % n; m.quad(A[k], A[j], B[j], B[k], '#c9c6bc'); m.quad(B[k], B[j], I[j], I[k], '#a19e94'); } m.poly(I, INK); });
  });
}

// 공중화장실 6 x 4 m
export function toilet(m, L) {
  const far = L === 0, hi = L === 2, STONE = '#cfc6b3', STONE2 = '#bdb39f', GRAN = '#7f817c', MET = '#3d464a', EDGE = '#5c686b', OAK = '#a06f42', LEDGE = '#c6c7c1', SHADE = '#2b3134', IVORY = '#e9e6da';
  const front = (x, X, lo, h, z, c) => m.quad([x, lo, z], [X, lo, z], [X, h, z], [x, h, z], c);
  // 기단과 벽. 앞면은 두 입구를 비워 둔다
  front(-3.05, 3.05, -.8, .025, 2.05, GRAN);
  for (const [x, X] of [[-3.05, -2.18], [-.92, .92], [2.18, 3.05]]) { front(x, X, .025, .4, 2.05, GRAN); m.rect(x, 2, X, 2.05, .4, LEDGE); }
  for (const [x, X] of [[-3, -2.18], [-.92, .92], [2.18, 3]]) front(x, X, .4, 2.25, 2, STONE);
  front(-3, 3, 2.25, 2.87, 2, STONE);
  for (const [f, w, d] of [[1, 2, 3], [2, 3, 2], [3, 2, 3]]) m.at([0, 0, 0], { ry: f * Math.PI / 2 }, () => {
    front(-w - .05, w + .05, -.8, .4, d + .05, GRAN); m.quad([-w - .05, .4, d + .05], [w + .05, .4, d + .05], [w, .4, d], [-w, .4, d], LEDGE); front(-w, w, .4, 2.87, d, STONE);
    // 높은 창과 루버
    const sp = w === 3 ? 2.35 : 1.35;
    front(-sp, sp, 2.1, 2.62, d + .006, SHADE);
    if (far) front(-sp, sp, 2.2, 2.55, d + .012, EDGE);
    else {
      const k = hi ? 6 : 4; for (let i = 0; i < k; i++) { const y = 2.14 + i * .46 / k, h = .46 / k * .7; m.quad([-sp, y, d + .06], [sp, y, d + .06], [sp, y + h, d + .012], [-sp, y + h, d + .012], '#74807f'); if (hi) m.quad([-sp, y, d + .012], [sp, y, d + .012], [sp, y, d + .06], [-sp, y, d + .06], EDGE); }
      for (const [a, b, y, Y] of [[-sp - .05, sp + .05, 2.05, 2.12], [-sp - .05, sp + .05, 2.6, 2.66]]) m.box(a, y, d, b, Y, d + .075, MET, { skip: 'n' });
      const n = w === 3 ? 4 : 2; for (let i = 0; i <= n; i++) { const u = -sp + 2 * sp * i / n; m.box(u - .025, 2.12, d, u + .025, 2.6, d + .07, MET, { skip: 'ntb' }); }
    }
    // 석재 줄눈
    if (!far) { const n = w === 3 ? 4 : 3; for (let i = 1; i < n; i++) { const u = -w + 2 * w * i / n; front(u - .007, u + .007, .4, 2.05, d + .003, STONE2); } front(-w, w, 1.22, 1.234, d + .003, STONE2); }
    if (hi) front(-w, w, 2.72, 2.734, d + .003, STONE2);
  });
  // 입구 둘
  for (const [x, badge] of [[-1.55, '#2f5f9a'], [1.55, '#b23f4a']]) {
    const l = x - .63, r = x + .63, back = 1.19, w = x < 0 ? -1 : 1;
    front(l, r, .025, 2.25, back, '#8d8a80'); m.rect(l, back, r, 2.05, .025, '#a9a9a2'); m.quad([l, 2.25, back], [r, 2.25, back], [r, 2.25, 2], [l, 2.25, 2], '#d8d6cc');
    m.quad([l, .025, 2.05], [l, .025, back], [l, 2.25, back], [l, 2.25, 2], OAK); m.quad([r, .025, back], [r, .025, 2.05], [r, 2.25, 2], [r, 2.25, back], OAK);
    for (const s of [-1, 1]) m.box(x + s * .655 - .025, .4, 2, x + s * .655 + .025, 2.31, 2.05, MET, { skip: 'n' });
    m.box(l - .05, 2.25, 2, r + .05, 2.32, 2.06, MET, { skip: 'n' });
    // 안쪽 미닫이문
    front(x - .45, x + .45, .025, 2.05, back + .008, badge); front(x - .1, x + .26, 1.15, 1.8, back + .016, '#a9babb');
    if (!far) { m.box(x - .36, .85, back + .01, x - .31, 1.45, back + .06, '#c9cccb', { skip: 'n' }); front(x - .45, x + .45, .025, .28, back + .014, '#9ba09f'); front(x - .5, x + .5, 2.05, 2.13, back + .012, MET); }
    if (hi) { front(x - .48, x - .44, .025, 2.05, back + .012, MET); front(x + .44, x + .48, .025, 2.05, back + .012, MET); m.rect(x - .5, 1.32, x + .5, 1.9, .029, '#6a6d6a'); for (let i = 0; i < 5; i++) m.rect(x - .45, 1.38 + i * .1, x + .45, 1.42 + i * .1, .032, '#4c4f4d'); }
    // 표지: 색판, 사람 그림
    m.box(x - .24, 2.36, 2, x + .24, 2.82, 2.03, badge, { skip: 'n' });
    const P = (u, v) => [x + u, 2.42 + v, 2.036], n = hi ? 12 : 7;
    m.poly(circle(n, .042, 0, .30).map(([a, b]) => P(a, b)), IVORY);
    if (w < 0) m.poly([P(-.05, 0), P(.05, 0), P(.075, .24), P(-.075, .24)], IVORY); else m.poly([P(-.09, .07), P(.09, .07), P(.04, .24), P(-.04, .24)], IVORY), m.poly([P(-.035, 0), P(.035, 0), P(.035, .07), P(-.035, .07)], IVORY);
    // 입구 등
    m.box(x - .3, 2.235, 1.5, x + .3, 2.25, 1.62, [1, 1, .96], { skip: 't' });
    if (!far) { m.tube([[x + w * .8, .8, 2.0], [x + w * .8, .8, 2.09], [x + w * .8, 1.4, 2.09], [x + w * .8, 1.4, 2.0]], .017, hi ? 6 : 4, '#c9cccb'); }
  }
  // 가운데 나무 살
  front(-.72, .72, .41, 2.84, 2.008, SHADE);
  const k = far ? 5 : hi ? 13 : 9, st = 1.44 / k;
  for (let i = 0; i < k; i++) { const u = -.72 + st * (i + .5), c = mul(OAK, [1, .86, .94][i % 3]), s = st * .33; far ? front(u - s, u + s, .41, 2.84, 2.03, c) : m.box(u - s, .41, 2.008, u + s, 2.84, 2.05, c, { skip: 'nb' }); }
  // 벽돌 줄눈(앞면)
  if (!far) for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-3, -2.21] : [2.21, 3]; front(a, b, 1.22, 1.234, 2.003, STONE2); }
  // 지붕: 앞이 조금 높은 돌출 이음 지붕
  const T = z => 2.95 + .12 * (z + 2.3) / 4.6, S = 2.84;
  m.quad([-3.3, S, -2.3], [3.3, S, -2.3], [3.3, S, 2.3], [-3.3, S, 2.3], '#c9c2b2');
  m.quad([-3.3, T(2.3) - .015, 2.3], [3.3, T(2.3) - .015, 2.3], [3.3, T(-2.3) - .015, -2.3], [-3.3, T(-2.3) - .015, -2.3], '#59686c');
  front(-3.3, 3.3, S, T(2.3), 2.3, MET); m.quad([3.3, S, -2.3], [-3.3, S, -2.3], [-3.3, T(-2.3), -2.3], [3.3, T(-2.3), -2.3], MET);
  m.quad([3.3, S, 2.3], [3.3, S, -2.3], [3.3, T(-2.3), -2.3], [3.3, T(2.3), 2.3], MET); m.quad([-3.3, S, -2.3], [-3.3, S, 2.3], [-3.3, T(2.3), 2.3], [-3.3, T(-2.3), -2.3], MET);
  const seams = far ? 0 : hi ? 16 : 10;
  for (let i = 0; i <= seams && seams; i++) { const u = -3.28 + 6.56 * i / seams; if (hi) { for (const s of [-1, 1]) { const q = [[u + s * .012, T(2.29) - .015, 2.29], [u + s * .012, T(-2.29) - .015, -2.29], [u + s * .012, T(-2.29), -2.29], [u + s * .012, T(2.29), 2.29]]; m.poly(s > 0 ? q : q.reverse(), '#48555a'); } } m.quad([u - .012, T(2.29), 2.29], [u + .012, T(2.29), 2.29], [u + .012, T(-2.29), -2.29], [u - .012, T(-2.29), -2.29], '#7d8b8e'); }
  // 뒤 홈통과 처마등
  if (!far) {
    for (const s of [-1, 1]) { m.tube([[s * 2.8, 2.84, -2.16], [s * 2.8, 2.7, -2.1], [s * 2.8, .1, -2.1]], .04, hi ? 8 : 5, EDGE); if (hi) for (const y of [.8, 1.7]) m.box(s * 2.8 - .06, y, -2.15, s * 2.8 + .06, y + .04, -2, MET, { skip: '' }); }
    for (const x of [-1.55, 1.55]) m.box(x - .35, S - .02, 2.1, x + .35, S, 2.18, [1, 1, .96], { skip: 't' });
    m.box(2.55, .5, 2, 2.85, 1.0, 2.1, '#8f9693', { skip: 'n' }); if (hi) { front(2.58, 2.82, .53, .97, 2.103, '#a5aba8'); front(2.77, 2.8, .7, .8, 2.106, SHADE); }
  }
}
