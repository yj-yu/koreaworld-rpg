// 사람 얼굴 그림: 눈, 눈썹, 코, 입, 볼, 수염을 평면 도형으로 그린다. avatar.js가 이것을 얼굴 텍스처에 한 번 찍거나(가까이),
// 피부 겉면을 따라 붙인다(중간 거리). 모양과 비율은 추정이고 특정 인물을 본뜨지 않았다.
//
// 좌표: 두 눈 사이 가운데가 (0, 0), 두 눈 간격이 1, x는 얼굴 오른쪽(화면에서 보는 방향), y는 위.
// 색은 선형 rgb에 투명도를 더한 네 값이다. 뒤에 넣은 도형이 앞에 온다. 가장자리는 투명도 0인 띠로 흐려서 스티커처럼 보이지 않는다.
const { PI, sin, cos, abs, min, max, pow, exp, hypot } = Math;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), dim = (c, k) => c.map((v, i) => v * (k[i] ?? k));

// 눈 모양 번호는 저장된 꾸미기에 남아 있어 바꾸지 않는다. 감은 눈, 점 눈처럼 흰자가 없는 모양은 LINE이 그린다.
const EXTRA = { 0: { w: .19, h: .172, iris: 0x2b1d15, r: .145 }, 7: { w: .212, h: .128, iris: 0x4a2f20, r: .152, crease: 1, heavy: 1 } };
const LINE = new Set([3, 4, 5]);
// 눈썹: [길이의 반, 두께의 반, 휘어진 정도, 바깥쪽이 올라간 정도]
const BROWS = { 1: [.2, .026, .03, -.018], 2: [.2, .019, .072, -.02], 3: [.215, .038, .036, -.014], 4: [.195, .025, .03, -.085], 5: [.2, .025, .034, .05] };
const LID = [.030, .017, .013], WET = [.80, .75, .71], DARK = [.05, .012, .014];

/** fine이 거짓이면 몇 걸음 떨어져 보는 판: 같은 모양을 성긴 곡선으로 그리고 옅은 그늘은 뺀다.
 * face 눈 번호, fx 나머지 꾸미기, cfg 눈 설정표(UI.eyeCfg), rgb(hex) 선형 색. 돌려주는 값은 삼각형 목록과 눈, 눈동자, 눈썹의 정점 범위 */
export function drawFace(face, fx, cfg, rgb, fine = true) {
  const xy = [], full = [], rgba = [], eyes = [], iris = [], brows = [];
  const skin = rgb(fx.skin), hair = dim(rgb(fx.hair), .8), lipHi = mix(skin, rgb(0xa83c38), .62), lipLo = mix(skin, rgb(0xbf524a), .58);
  let warp = null, clip = null;
  const put = (x, y, c, a) => {
    let X = x, Y = y;
    if (clip) [X, Y] = clip(x, y);
    if (warp) { [x, y] = warp(x, y); [X, Y] = warp(X, Y); }
    xy.push(X, Y); full.push(x, y); rgba.push(c[0], c[1], c[2], a);
  };
  const tri = (a, b, c) => { for (const v of [a, b, c]) put(...v); };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const rows = list => { for (let r = 1; r < list.length; r++) for (let i = 1; i < list[r].length; i++) quad(list[r - 1][i - 1], list[r - 1][i], list[r][i], list[r][i - 1]); };
  const count = () => xy.length / 2;

  // 부드러운 타원. core까지는 a, 그 밖은 가장자리로 갈수록 투명해진다
  const blob = (x, y, rx, ry, c, a, { n = 12, core = 0, rot = 0, shade } = {}) => {
    if (!fine) { n = max(5, Math.round(n * .55)); if (core) { rx *= (1 + core) / 2; ry *= (1 + core) / 2; core = 1; } }
    const at = (k, q) => { const t = k / n * 2 * PI, u = cos(t) * rx * q, v = sin(t) * ry * q; return [x + u * cos(rot) - v * sin(rot), y + u * sin(rot) + v * cos(rot)]; };
    const col = k => shade ? shade(sin(k / n * 2 * PI)) : c;
    for (let k = 0; k < n; k++) {
      const edge = core || 1, A = core ? a : 0;
      tri([x, y, shade ? shade(0) : c, a], [...at(k, edge), col(k), A], [...at(k + 1, edge), col(k + 1), A]);
      if (core && core < 1) quad([...at(k, core), col(k), a], [...at(k + 1, core), col(k + 1), a], [...at(k + 1, 1), col(k + 1), 0], [...at(k, 1), col(k), 0]);
    }
  };
  // 붓 자국: 점마다 [x, y, 두께의 반, 투명도]. f는 가장자리를 흐리는 폭
  const stroke = (pts, c, f = .012) => {
    if (!fine && f < .03) {
      // 흐린 테 없이 가운데만
      const R = [[], []];
      pts.forEach(([x, y, w, a], i) => { const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, o = w + f * .45; [o, -o].forEach((k, r) => R[r].push([x - (q[1] - p[1]) / l * k, y + (q[0] - p[0]) / l * k, c, w ? a : a * .7])); });
      return rows(R);
    }
    const R = [[], [], [], []], thin = pts.every(p => !p[2]);
    pts.forEach(([x, y, w, a], i) => {
      const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
      [[w + f, 0], [w, a], [-w, a], [-w - f, 0]].forEach(([o, al], r) => R[r].push([x + nx * o, y + ny * o, c, al]));
    });
    rows(thin ? [R[0], R[1], R[3]] : R);
  };
  const curve = (steps, f) => { const n = fine ? steps : max(4, Math.round(steps * .6)) & ~1; return Array.from({ length: n + 1 }, (_, i) => f(i / n, i / n * 2 - 1)); };

  // ---- 코: 콧대 옆의 옅은 그늘, 콧방울, 콧구멍 ----
  const shade = dim(skin, [.50, .33, .29]), deep = dim(skin, [.30, .13, .11]);
  for (const s of [-1, 1]) {
    if (fine) stroke(curve(5, k => [s * (.125 - .055 * sin(PI * min(1, k * 1.25)) + .02 * k), .1 - .5 * k, 0, .17 * sin(PI * (.12 + .8 * k))]), shade, .055);
    stroke(curve(5, k => [s * (.098 + .046 * sin(PI * (.15 + .75 * k))), -.468 - .098 * k, .002, .34 * sin(PI * (.2 + .7 * k))]), shade, .016);
    blob(s * .06, -.567, .04, .019, deep, .62, { n: 10, core: .45, rot: s * .3 });
  }
  if (fine) blob(0, -.598, .1, .026, shade, .3);

  // ---- 볼 ----
  const cheeky = fx.cheek === 1 || fx.cheek === 4 || cfg[face]?.blush || face === 4, flush = mix(skin, rgb(0xe2584f), .62);
  for (const s of [-1, 1]) {
    if (cheeky) { const k = fx.cheek === 4 ? 1.3 : 1; blob(s * .6, -.42, .23 * k, .15 * k, flush, (fx.cheek === 4 ? .74 : .46) * (fine ? 1 : .6), { n: 16 }); }
    if (fx.cheek === 2) for (const [x, y, r] of [[.33, -.33, .016], [.41, -.39, .02], [.48, -.32, .015], [.55, -.4, .021], [.62, -.33, .016], [.47, -.46, .016], [.22, -.36, .013]]) blob(s * x, y - (s > 0 ? .012 : 0), r, r * .9, mix(skin, rgb(0x8a4a24), .7), .72, { n: 6, core: .5 });
    if (fx.cheek === 3 && s > 0) blob(.64, -.53, .024, .024, mix(skin, rgb(0x2b1612), .9), .95, { n: 8, core: .62 });
  }

  // ---- 눈 ----
  const spec = f => EXTRA[f] || cfg[f];
  for (const s of [-1, 1]) {
    const f = face === 6 ? (s > 0 ? 4 : 1) : face, e = LINE.has(f) ? null : spec(f) || cfg[1], size = 1 + fx.eyeSize * .1;
    // 얼굴 앞면은 가운데에서 .72 근처에서 옆으로 꺾인다. 넓은 눈은 안쪽으로 당겨 관자놀이로 넘어가지 않게 한다
    const cx = s * min(.485 + fx.eyeGap * .045, .715 + max(0, fx.eyeGap) * .02 - (e?.w ?? .185) * size);
    const ang = s * (fx.eyeTilt * .14 + (e?.tilt || 0) * .8), ca = cos(ang), sa = sin(ang);
    warp = (x, y) => [cx + size * (x * ca - y * sa), size * (x * sa + y * ca)];
    const e0 = count(); let i0 = e0, i1 = e0, lidTop = .1;
    if (e) {
      const W = e.w * 1.02, up = e.h * .54, low = e.h * .35, p = .62 + (e.taper ?? .33) * .55;
      // k는 눈머리(0)에서 눈꼬리(1)까지
      const base = k => -.016 + .03 * k, top = k => base(k) + up * pow(max(0, sin(PI * pow(k, .92))), p), bot = k => base(k) - low * pow(max(0, sin(PI * pow(k, 1.12))), p * .95);
      const X = k => s * (k * 2 - 1) * W, K = x => min(1, max(0, (s * x / W + 1) / 2)), N = 10;
      lidTop = up;
      // 흰자: 윗눈꺼풀 그늘과 눈머리의 붉은 기
      const line = (q, c) => curve(N, k => [X(k), bot(k) + (top(k) - bot(k)) * q, k < .08 ? mix(c, [.62, .33, .28], .6) : c, 1]);
      rows([line(1, dim(WET, [.60, .60, .63])), line(.62, WET), line(0, dim(WET, [.95, .92, .90]))]);
      // 눈동자: 짙은 테, 위가 어둡고 아래가 밝은 홍채, 눈동자, 창빛 하나. 눈을 굴릴 때는 자르지 않은 모양(full)을 쓴다
      i0 = count();
      const own = rgb(e.iris), hue = fx.irisColor ? rgb(parseInt(fx.irisColor.slice(1), 16)) : own[0] > own[2] * 2 ? dim(own, [.56, .68, .8]) : own; // 고르지 않은 갈색 눈은 햇빛에서 붉게 뜨지 않게 짙은 갈색으로
      const r0 = e.r * .84, big = min(e.w * .82, r0 * 1.34), r = fx.irisSize > 0 ? r0 + (big - r0) * fx.irisSize / 2 : r0 * (1 + fx.irisSize * .15), cy = up * .06;
      clip = (x, y) => { const k = K(x); return [X(k), min(top(k), max(bot(k), y))]; };
      blob(0, cy, r, r, dim(hue, .22), 1, { n: 16, core: .93 });
      blob(0, cy, r * .86, r * .86, hue, 1, { n: 16, core: .86, shade: q => dim(hue, q > 0 ? .85 - .45 * q : .85 - .75 * q) });
      blob(0, cy, r * .52, r * .52, [.006, .005, .005], 1, { n: 12, core: .76 });
      const shine = min(1.25, max(.75, e.shine || 1));
      blob(r * .3, cy + r * .34, r * .235 * shine, r * .235 * shine, [1, 1, 1], .96, { n: 10, core: .7 });
      if (fine) blob(-r * .3, cy - r * .42, r * .2 * shine, r * .13 * shine, [1, .96, .92], .34, { n: 8 });
      clip = null; i1 = count();
      // 쌍꺼풀 선, 아래 눈꺼풀, 속눈썹 줄
      const fold = dim(skin, [.40, .22, .18]);
      if (fine || e.crease) stroke(curve(8, k => { const q = .06 + .9 * k; return [X(q) * 1.02, top(q) + (e.crease ? .047 : .044) + .012 * k, e.crease ? .003 : 0, (e.crease ? .7 : .26) * sin(PI * (.1 + .8 * k))]; }), fold, e.crease ? .011 : .018);
      stroke(curve(8, k => { const q = .12 + .88 * k; return [X(q), bot(q) - .004, 0, (e.lower ? .85 : .5) * (.35 + .65 * k)]; }), mix(LID, skin, .3), .011);
      const heavy = e.heavy ? 1.35 : e.lash ? 1.2 : 1, wing = e.lash ? .045 : .016, T = k => (.0065 + .0165 * pow(sin(PI * (.1 + .72 * k)), 1.4)) * heavy;
      stroke([...curve(N, k => [X(k), top(k) + T(k) * .7, T(k), min(1, .72 + k)]), [X(1) + s * wing, top(1) + wing * .5, .001, .8]], LID, .009);
      const lash = (k, len, dir, w) => { const x = X(k), y = dir > 0 ? top(k) + T(k) : bot(k), o = s * (k - .35) * 1.3, l = hypot(o, 1), dx = o / l, dy = dir / l; tri([x - dy * w * dir, y + dx * w * dir, LID, 1], [x + dy * w * dir, y - dx * w * dir, LID, 1], [x + dx * len, y + dy * len, LID, .5]); };
      if (e.lash) for (const [k, l] of [[.58, .046], [.72, .056], [.85, .06], [.96, .056]]) lash(k, l, 1, .009);
      if (e.lower) for (const [k, l] of [[.55, .026], [.7, .03], [.85, .03]]) lash(k, l, -1, .006);
    } else if (f === 5) {
      blob(0, 0, .074, .088, LID, 1, { n: 14, core: .88 }); i0 = i1 = count();
      blob(.022, .032, .022, .022, [1, 1, 1], .95, { n: 8, core: .7 });
    } else {
      const arc = f === 4 ? .088 : -.03, W = .185, y = q => arc * (1 - q * q) - (f === 4 ? .035 : 0);
      stroke([...curve(10, (k, q) => [s * q * W, y(q), .005 + .0115 * sin(PI * (.12 + .7 * k)), 1]), [s * (W + .022), y(1) + (f === 4 ? -.012 : .004), .001, .8]], LID, .01);
      if (f === 3) for (const [q, l] of [[.2, .026], [.55, .032], [.85, .034]]) tri([s * (q - .04) * W, y(q), LID, 1], [s * (q + .04) * W, y(q), LID, 1], [s * (q * W + .018), y(q) - l, LID, .5]);
      lidTop = max(0, arc);
    }
    warp = null;
    eyes.push([e0, count()]); iris.push([i0, i1]);
    // ---- 눈썹: 안쪽은 옅고 넓게, 바깥쪽은 가늘게 ----
    const b0 = count(), B = BROWS[fx.brow];
    let hi = -9; for (let i = e0; i < b0; i++) hi = max(hi, xy[i * 2 + 1]);
    if (B) {
      const [L, t, arch, rise] = B, low = max(0, -rise) + .001, y0 = max(.255, max(hi, lidTop) + t + low + .055);
      const pt = (k, o, w) => [cx + s * (2 * L * k - L * .94), y0 + arch * sin(PI * pow(k, 1.25)) + rise * (k - .3) * 1.1 + o, w];
      stroke(curve(10, k => [...pt(k, 0, t * (k < .55 ? .82 + .32 * k : 1.0 * pow(max(0, (1 - k) / .45), .8) + .02)), k < .12 ? .5 + 3 * k : .9]), hair, .011);
    }
    brows.push([b0, count()]);
  }

  // ---- 수염(입보다 먼저 그려 입이 늘 보인다) ----
  if (fx.beard) {
    const b = fx.beard, tone = mix(skin, rgb(fx.hair), .82);
    if (b === 1 || b === 4) {
      const a = b === 4 ? .6 : .3;
      blob(0, -1.02, .74, .46, tone, a, { n: 18, core: .3 });
      for (const s of [-1, 1]) stroke(curve(6, k => [s * (.84 - .3 * k * k), -.1 - .8 * k, .01 + .04 * k, a * .8 * sin(PI * (.06 + .7 * k))]), tone, .13);
    }
    if (b >= 2) for (const s of [-1, 1]) stroke(curve(7, k => [s * (.012 + .215 * k), -.652 - .055 * k * k + .012 * sin(PI * k), .026 * pow(1 - k, .55) + .003, .88]), tone, .018);
    else blob(0, -.665, .26, .06, tone, .24, { n: 12, core: .4 });
    if (b >= 3) { blob(0, -1.03, .24, .15, tone, .8, { n: 16, core: .35 }); blob(0, -.905, .06, .05, tone, .55, { n: 8, core: .2 }); }
  }

  // ---- 입 ----
  const y = -.775, m = fx.mouth, seam = mix(DARK, dim(skin, .3), .35), lipDark = dim(lipHi, [.86, .74, .74]);
  const lips = (hw, bend, uh, lh, a = .82) => {
    const c = q => y + bend * (q * q - .25), bow = q => 1 - .3 * exp(-pow(q / .2, 2)), U = q => uh * pow(1 - abs(q), .72) * bow(q), D = q => lh * pow(1 - q * q, .8), N = 12;
    rows([curve(N, (k, q) => [q * hw * 1.03, c(q) + U(q) + .012, lipDark, 0]), curve(N, (k, q) => [q * hw, c(q) + U(q), lipDark, a * .9]), curve(N, (k, q) => [q * hw, c(q), dim(lipDark, .8), a])]);
    rows([curve(N, (k, q) => [q * hw, c(q), lipLo, a]), curve(N, (k, q) => [q * hw * .97, c(q) - D(q), lipLo, a * .85]), curve(N, (k, q) => [q * hw * .98, c(q) - D(q) - .02, lipLo, 0])]);
    if (fine) blob(hw * .12, c(0) - lh * .5, hw * .42, lh * .28, mix(lipLo, [1, .9, .86], .55), .5, { n: 10 });
    if (fine) blob(0, c(0) - lh - .045, hw * .55, .026, shade, .28, { n: 10 });
    stroke(curve(N, (k, q) => [q * hw * 1.06, c(q) + .006 * exp(-pow(q / .16, 2)) * -1, .0035, .9 - .25 * abs(q)]), seam, .008);
    if (fine) for (const s of [-1, 1]) blob(s * hw * 1.06, c(1), .02, .014, seam, .55, { n: 6 });
    return c;
  };
  // 벌린 입: 어두운 안쪽, 윗니, 혀, 입술 테
  const open = (hw, drop, bend) => {
    const N = 12, t = q => y + .03 + bend * (q * q - .5), b = q => t(q) - drop * pow(1 - q * q, .62), H = q => t(q) - b(q);
    rows([curve(N, (k, q) => [q * hw, t(q), DARK, 1]), curve(N, (k, q) => [q * hw, b(q), [.16, .024, .03], 1])]);
    rows([curve(N, (k, q) => [q * hw * .86, t(q * .86) - H(q * .86) * .42, [.58, .13, .13], 0]), curve(N, (k, q) => [q * hw * .72, b(q * .72) + H(q * .72) * .34 * (1 - q * q), [.66, .17, .17], 1]), curve(N, (k, q) => [q * hw * .72, b(q * .72), [.5, .1, .11], 1])].slice(1));
    rows([curve(N, (k, q) => [q * hw * .9, t(q * .9), dim(WET, .86), 1]), curve(N, (k, q) => [q * hw * .9, t(q * .9) - min(H(q * .9), drop * .30) * .96, WET, 1])]);
    stroke(curve(N, (k, q) => [q * hw * 1.02, t(q) + .012, .012 * (1.1 - abs(q)), .85]), lipDark, .011);
    stroke(curve(N, (k, q) => [q * hw * 1.02, b(q) - .013, .018 * (1.1 - abs(q)), .85]), lipLo, .014);
  };
  if (m === 1) lips(.2, .046, .04, .052);
  else if (m === 7) lips(.165, -.004, .036, .05);
  else if (m === 9) lips(.135, .058, .038, .05);
  else if (m === 6) lips(.135, -.062, .042, .062);
  else if (m === 3) open(.225, .165, .07);
  else if (m === 8) open(.17, .115, .05);
  else if (m === 4) { blob(0, y - .01, .086, .1, lipLo, .85, { n: 16, core: .8 }); blob(0, y - .01, .055, .068, DARK, 1, { n: 14, core: .86 }); }
  else if (m === 5) {
    const c = lips(.185, .05, .038, .042), P = [.66, .17, .17], w = q => .062 * pow(max(0, 1 - pow(q, 3.2)), .5), at = (q, k) => [.045 + k * w(q), c(.2) - .004 - .135 * q];
    rows([curve(8, q => [...at(q, -1), dim(P, .8), 1]), curve(8, q => [...at(q, 0), P, 1]), curve(8, q => [...at(q, 1), dim(P, .85), 1])]);
    stroke(curve(4, k => [.045, c(.2) - .01 - .085 * k, 0, .5 * (1 - k * .8)]), dim(P, .35), .01);
  } else if (m === 2) stroke(curve(16, (k, q) => [q * .17, y + .036 * (2 * pow(abs(abs(q) - .5) * 2, 2) - 1), .0055, .95]), seam, .009);
  return { xy, full, rgba, eyes, iris, brows, lips: m ? -.76 : null };
}

// 얼굴 피부의 앞면 높이를 격자로 한 번 재 둔다: 점마다 광선을 쏘지 않고도 그림을 겉면에 붙일 수 있다.
// tris는 (x, y, z) 아홉 개씩이고 좌표 단위는 위와 같다.
export function skinHeight(tris) {
  const X0 = -1.15, Y0 = -1.5, D = .05, NX = 47, NY = 49, H = new Float32Array(NX * NY).fill(-9);
  for (let t = 0; t < tris.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tris.slice(t, t + 9), den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (abs(den) < 1e-9) continue;
    const i0 = max(0, Math.ceil((min(ax, bx, cx) - X0) / D)), i1 = min(NX - 1, Math.floor((max(ax, bx, cx) - X0) / D)), j0 = max(0, Math.ceil((min(ay, by, cy) - Y0) / D)), j1 = min(NY - 1, Math.floor((max(ay, by, cy) - Y0) / D));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + i * D, y = Y0 + j * D, u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den;
      if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
      const z = u * az + v * bz + (1 - u - v) * cz; if (z > H[j * NX + i]) H[j * NX + i] = z;
    }
  }
  return (x, y) => {
    const u = min(NX - 1.001, max(0, (x - X0) / D)), v = min(NY - 1.001, max(0, (y - Y0) / D)), i = u | 0, j = v | 0; let s = 0, w = 0;
    for (const [a, b, k] of [[0, 0, (1 - u + i) * (1 - v + j)], [1, 0, (u - i) * (1 - v + j)], [0, 1, (1 - u + i) * (v - j)], [1, 1, (u - i) * (v - j)]]) { const h = H[(j + b) * NX + i + a]; if (h > -9) { s += h * k; w += k; } }
    return w > 1e-6 ? s / w : null;
  };
}
