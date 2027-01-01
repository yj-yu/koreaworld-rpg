// 주유소 다섯 종. 기둥 네 개, 주유 섬 두 개, 16 x 10 m 지붕 자리는 같고 지붕 모양과 주유기, 기둥이 다르다
import { circle, mul } from './kit.mjs';

const WHITE = '#e4e4e0', SOFFIT = '#d3d5d5', LED = [1, .99, .95], CONC = '#a9a69e', STEEL = '#8d9397', DARK = '#25292c', HX = 8, HZ = 5;

const KINDS = {
  sk: { band: '#cb4a35', roof: 'round', post: 'square', pump: 'tall' },
  gs: { band: '#2f8c99', roof: 'slant', post: 'twin', pump: 'arch' },
  soil: { band: '#dca92f', roof: 'step', post: 'square', pump: 'low' },
  hd: { band: '#35589a', roof: 'wing', post: 'round', pump: 'tall' },
  etc: { band: '#3f8a5c', roof: 'gable', post: 'steel', pump: 'low' },
};

export function gas(m, L, kind) {
  const far = L === 0, hi = L === 2, { band, roof, post, pump } = KINDS[kind], band2 = mul(band, .62);
  // 옆면 띠: 지붕 둘레를 따라 단면을 두른다. ring: [바깥으로 줄인 거리, 높이, 색]
  const loop = (inset, cut) => { const x = HX - inset, z = HZ - inset; if (!cut) return [[-x, z], [x, z], [x, -z], [-x, -z]]; const k = far ? 1 : hi ? 4 : 2, o = []; for (const [cx, cz, a] of [[x - cut, z - cut, 0], [x - cut, -z + cut, 1], [-x + cut, -z + cut, 2], [-x + cut, z - cut, 3]]) for (let i = 0; i <= k; i++) { const t = Math.PI / 2 * (a + i / k); o.push([cx + Math.sin(t) * cut, cz + Math.cos(t) * cut]); } return o; };
  const rim = (rings, cut = 0) => { for (let i = 0; i + 1 < rings.length; i++) { const [a, y0, c] = rings[i], [b, y1] = rings[i + 1], A = loop(a, cut), B = loop(b, cut); A.forEach((p, k) => { const j = (k + 1) % A.length; m.quad([p[0], y0, p[1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[k][0], y1, B[k][1]], c); }); } };
  const lid = (inset, y, c, cut, up) => { const p = loop(inset, cut).map(([x, z]) => [x, y, z]); m.poly(up ? p : p.reverse(), c); };
  const soffit = 4.98;
  if (roof === 'round') {
    // 둥근 모서리에 두 단 띠
    rim([[.1, 4.98, WHITE], [0, 5.06, band], [0, 5.62, WHITE], [0, 5.68, band2], [0, 5.88, band2], [.12, 5.92, WHITE], [.3, 5.92, WHITE], [.3, 5.8, WHITE]], 1.1); lid(.3, 5.8, '#b9bcba', 1.1, true); lid(.1, 4.98, SOFFIT, 1.1, false);
  } else if (roof === 'slant') {
    // 아래로 갈수록 들어간 얇은 띠
    rim([[.75, 4.98, band2], [.62, 5.1, band], [0, 5.72, WHITE], [0, 5.9, WHITE], [.14, 5.9, WHITE], [.14, 5.78, WHITE]]); lid(.14, 5.78, '#b9bcba', 0, true); lid(.75, 4.98, SOFFIT, 0, false);
  } else if (roof === 'step') {
    // 얇은 처마 위로 물러난 높은 간판 띠
    rim([[0, 5.0, WHITE], [0, 5.22, WHITE], [.35, 5.22, band], [.35, 5.9, band], [.47, 5.9, WHITE], [.47, 5.7, WHITE]]); lid(.47, 5.7, '#b9bcba', 0, true); lid(0, 5.0, SOFFIT, 0, false);
  } else if (roof === 'wing') {
    // 가운데가 낮고 길 쪽과 뒤쪽이 들린 날개 지붕
    const zs = far ? [-5, 0, 5] : [-5, -3, -1, 1, 3, 5], lo = z => 4.98 + .5 * (Math.abs(z) / 5) ** 1.6, up = z => lo(z) + .22 + .2 * (Math.abs(z) / 5);
    for (let i = 0; i + 1 < zs.length; i++) { const a = zs[i], b = zs[i + 1]; m.quad([-8, up(a), a], [-8, up(b), b], [8, up(b), b], [8, up(a), a], WHITE); m.quad([-8, lo(b), b], [-8, lo(a), a], [8, lo(a), a], [8, lo(b), b], SOFFIT); m.quad([8, lo(b), b], [8, lo(a), a], [8, up(a), a], [8, up(b), b], band); m.quad([-8, lo(a), a], [-8, lo(b), b], [-8, up(b), b], [-8, up(a), a], band); }
    m.quad([-8, lo(5), 5], [8, lo(5), 5], [8, up(5), 5], [-8, up(5), 5], band); m.quad([8, lo(5), -5], [-8, lo(5), -5], [-8, up(5), -5], [8, up(5), -5], band);
    if (!far) for (const s of [-1, 1]) m.box(-7.98, lo(5) - .05, s * 4.97 - .03, 7.98, lo(5), s * 4.97 + .03, band2, { skip: '' });
  } else {
    // 골강판 박공 지붕과 드러난 철골
    const e = 5.22, r = 5.92, F = '#5d6468', col = mul(band, .85), n = far ? 0 : hi ? 20 : 10;
    for (const s of [-1, 1]) {
      const q = [[-8, e, s * 5], [8, e, s * 5], [8, r, 0], [-8, r, 0]]; m.poly(s > 0 ? q : [...q].reverse(), col); const u = q.map(p => [p[0], p[1] - .06, p[2]]); m.poly(s > 0 ? u.reverse() : u, SOFFIT);
      m.box(-8, e - .3, s * 5 - (s > 0 ? .04 : 0), 8, e + .02, s * 5 + (s > 0 ? 0 : .04), band, { skip: '' });
      for (let i = 0; i <= n && n; i++) m.bar([-7.96 + 15.92 * i / n, e + .015, s * 4.96], [-7.96 + 15.92 * i / n, r + .01, 0], .05, .03, band2, false);
      for (const x of [-8, 8]) { const t = [[x, e - .3, s * 5], [x, e - .3, 0], [x, r, 0], [x, e, s * 5]]; m.poly((s > 0) === (x > 0) ? t : t.reverse(), band); }
    }
    // 트러스 두 줄과 도리
    for (const x of [-4.5, 4.5]) { m.box(x - .08, 4.96, -4.8, x + .08, 5.1, 4.8, F, { skip: '' }); if (!far) for (let i = -4; i < 4; i++) m.bar([x, 5.08, i * 1.2], [x, 5.1 + (r - .12 - 5.1) * (1 - Math.abs(i + .5) / 4.6), (i + .5) * 1.2], .05, .05, F, false), m.bar([x, 5.08, (i + 1) * 1.2], [x, 5.1 + (r - .12 - 5.1) * (1 - Math.abs(i + .5) / 4.6), (i + .5) * 1.2], .05, .05, F, false); }
    if (!far) for (const z of [-3.6, -1.8, 0, 1.8, 3.6]) m.box(-7.9, r - .15 - .14 * Math.abs(z), z - .04, 7.9, r - .07 - .14 * Math.abs(z), z + .04, F, { skip: '' });
  }
  // 조명판. 밤에만 빛나는 흰색
  const ly = z => roof === 'wing' ? 4.955 + .5 * (Math.abs(z) / 5) ** 1.6 : roof === 'gable' ? 4.95 : soffit - .025;
  for (const x of [-6.2, -2.1, 2.1, 6.2]) for (const z of [-2.7, 0, 2.7]) {
    const y = ly(z), w = roof === 'gable' ? .9 : .55, d = roof === 'gable' ? .1 : .3;
    if (far) m.quad([x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d], LED);
    else { m.box(x - w - .05, y, z - d - .05, x + w + .05, y + .05, z + d + .05, STEEL, { skip: 't' }); m.quad([x - w, y - .004, z - d], [x + w, y - .004, z - d], [x + w, y - .004, z + d], [x - w, y - .004, z + d], LED); if (roof === 'gable') m.box(x - .02, y + .05, z - .02, x + .02, 5.5, z + .02, STEEL, { skip: 'tb' }); }
  }
  if (hi && roof !== 'gable' && roof !== 'wing') for (let i = -5; i <= 5; i++) { const x = i * 1.3 + .001; m.quad([x - .006, soffit - .001 + (roof === 'step' ? .015 : 0), -4.2], [x + .006, soffit - .001 + (roof === 'step' ? .015 : 0), -4.2], [x + .006, soffit - .001 + (roof === 'step' ? .015 : 0), 4.2], [x - .006, soffit - .001 + (roof === 'step' ? .015 : 0), 4.2], '#a9adad'); }

  // 기둥
  const cap = roof === 'gable' ? 4.96 : 5.0;
  for (const x of [-4.5, 4.5]) for (const z of [-2.2, 2.2]) m.at([x, 0, z], {}, () => {
    if (post === 'square') { m.box(-.24, -1.2, -.24, .24, cap, .24, WHITE, { skip: 'tb' }); m.box(-.25, 2.3, -.25, .25, 2.62, .25, band, { skip: '' }); if (!far) { m.box(-.25, .2, -.25, .25, .75, .25, '#7d8286', { skip: 'b' }); if (hi) for (const y of [1.55, 3.6]) m.box(-.242, y, -.242, .242, y + .012, .242, STEEL, { skip: 'tb' }); } }
    else if (post === 'round') { m.lathe([[.22, -1.2, WHITE], [.22, 2.2, band], [.22, 2.7, WHITE], [.22, 4.7, WHITE], [.3, cap + .1, WHITE]], far ? 5 : hi ? 14 : 8, WHITE); if (!far) m.lathe([[.26, .2], [.26, .8], [.22, .84]], hi ? 14 : 8, '#7d8286'); }
    else if (post === 'twin') { for (const s of [-1, 1]) m.box(-.11, -1.2, s * .15 - .09, .11, cap, s * .15 + .09, WHITE, { skip: 'tb' }); for (const y of far ? [2.4] : [1.4, 2.4, 3.4, 4.4]) m.box(-.08, y, -.07, .08, y + (far ? .5 : .16), .07, band, { skip: 'ns' }); if (!far) m.box(-.22, .2, -.25, .22, .62, .25, '#7d8286'); }
    else { if (far) m.box(-.13, -1.2, -.13, .13, cap, .13, '#7b8286', { skip: 'tb' }); else { m.box(-.14, -1.2, -.15, .14, cap, -.12, '#7b8286', { skip: 'tb' }); m.box(-.14, -1.2, .12, .14, cap, .15, '#7b8286', { skip: 'tb' }); m.box(-.02, -1.2, -.12, .02, cap, .12, '#7b8286', { skip: 'tbns' }); m.box(-.24, .2, -.24, .24, .24, .24, STEEL); if (hi) for (const a of [-.19, .19]) for (const b of [-.19, .19]) m.lathe([[.028, .24], [.028, .28], [0, .28]], 6, DARK, { cx: a, cz: b }); } m.box(-.16, .5, -.17, .16, 1.0, .17, '#c9a23a', { skip: 'tb' }); if (!far) for (const y of [.55, .75, .95]) m.box(-.162, y - .04, -.172, .162, y + .04, .172, DARK, { skip: 'tb' }); }
  });

  // 주유 섬과 주유기
  for (const x of [-4.5, 4.5]) m.at([x, 0, 0], {}, () => {
    const n = far ? 2 : hi ? 8 : 5, r = .6, end = s => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * r * s, s * (3.2 - r + Math.sin(a) * r)]; }), out = [...end(1), ...end(-1)];
    out.forEach((p, i) => { const q = out[(i + 1) % out.length]; m.quad([q[0], -1.2, q[1]], [p[0], -1.2, p[1]], [p[0], .1, p[1]], [q[0], .1, q[1]], '#8f8c84'); m.quad([q[0], .1, q[1]], [p[0], .1, p[1]], [p[0], .2, p[1]], [q[0], .2, q[1]], far ? CONC : i % 2 ? '#d0a63a' : '#3a3d3f'); });
    m.floor(out, .2, CONC);
    for (const z of [-1.2, 1.2]) m.at([0, .2, z], {}, () => dispenser(m, L, pump, band));
    if (!far) for (const s of [-1, 1]) {
      // 차막이 U자 관
      m.tube([[-.34, .2, s * 2.86], [-.34, .72, s * 2.86], [-.24, .84, s * 2.86], [.24, .84, s * 2.86], [.34, .72, s * 2.86], [.34, .2, s * 2.86]], .04, hi ? 8 : 5, '#d0a63a');
      if (hi) for (const y of [.42, .62]) m.tube([[-.34, y, s * 2.86], [-.34, y + .09, s * 2.86]], .042, 8, DARK), m.tube([[.34, y, s * 2.86], [.34, y + .09, s * 2.86]], .042, 8, DARK);
    }
    if (!far) { // 소화기함과 휴지통
      m.box(-.16, .2, -.22, .16, .78, .06, '#b5402f', { ch: .02 }); m.box(-.14, .2, .14, .14, .86, .42, '#737a7d', { ch: .03 });
      if (hi) { m.box(-.165, .42, -.18, .165, .7, .02, '#c9c7bf', { skip: 'tb' }); m.box(-.145, .66, .2, .145, .76, .36, DARK, { skip: 'tb' }); }
    }
  });
}

function dispenser(m, L, type, band) {
  const far = L === 0, hi = L === 2, W = '#dcdcd8', H = type === 'low' ? 1.62 : 1.95;
  m.box(-.36, 0, -.42, .36, .12, .42, '#5d6266');
  if (type === 'arch') { for (const s of [-1, 1]) m.box(-.3, .12, s * .37 - .07, .3, H, s * .37 + .07, W); m.box(-.27, .12, -.3, .27, 1.62, .3, '#c4c7c6'); m.box(-.32, H - .24, -.46, .32, H, .46, band, { ch: far ? 0 : .04, skip: '' }); }
  else if (type === 'low') { m.box(-.3, .12, -.42, .3, H - .16, .42, W); m.box(-.33, H - .16, -.45, .33, H, .45, band, { ch: far ? 0 : .05, skip: '' }); }
  else { m.box(-.3, .12, -.4, .3, H - .26, .4, W); m.box(-.24, H - .26, -.34, .24, H - .2, .34, '#777d80', { skip: 'tb' }); m.box(-.33, H - .2, -.44, .33, H, .44, band, { ch: far ? 0 : .03, skip: '' }); }
  for (const s of [-1, 1]) m.at([0, 0, 0], { ry: s > 0 ? Math.PI / 2 : -Math.PI / 2 }, () => {
    // 양쪽 면(차가 서는 쪽): 화면, 노즐 걸이, 호스
    const f = type === 'arch' ? .275 : .305, w = type === 'arch' ? .27 : .32;
    m.quad([-w, 1.05, f], [w, 1.05, f], [w, 1.42, f], [-w, 1.42, f], DARK);
    if (far) { m.quad([-w, .55, f], [w, .55, f], [w, .9, f], [-w, .9, f], '#4a5054'); return; }
    m.quad([-w + .04, 1.25, f + .004], [w - .04, 1.25, f + .004], [w - .04, 1.38, f + .004], [-w + .04, 1.38, f + .004], '#7fa39b'); m.quad([-w + .04, 1.09, f + .004], [.02, 1.09, f + .004], [.02, 1.21, f + .004], [-w + .04, 1.21, f + .004], '#9aa19d');
    if (hi) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.quad([.08 + i * .055, 1.095 + j * .04, f + .004], [.12 + i * .055, 1.095 + j * .04, f + .004], [.12 + i * .055, 1.125 + j * .04, f + .004], [.08 + i * .055, 1.125 + j * .04, f + .004], '#c9ccc9'); m.quad([-w, .2, f + .002], [w, .2, f + .002], [w, .205, f + .002], [-w, .205, f + .002], '#8e9395'); m.quad([-.004, .16, f + .002], [.004, .16, f + .002], [.004, .5, f + .002], [-.004, .5, f + .002], '#8e9395'); }
    for (const [u, c] of [[-.17, '#c2a13a'], [.0, '#3f8a5c'], [.17, '#3a3d3f']]) {
      m.box(u - .055, .62, f - .01, u + .055, .96, f + .02, '#565c60', { skip: 'n' });
      m.box(u - .025, .7, f + .02, u + .025, .9, f + .08, c, { skip: 'n' }); if (hi) m.bar([u, .74, f + .07], [u, .62, f + .13], .03, .03, '#b9bdbd');
      if (hi) m.tube([[u, .72, f + .05], [u + .003, .37, f + .1], [u + .025, .3, f + .1], [u + .052, .3, f + .1], [u + .074, .37, f + .1], [u + .07, H - .22, f + .03]], .014, 4, DARK);
      else m.tube([[u, .72, f + .05], [u + .015, .34, f + .1], [u + .065, .34, f + .1], [u + .07, H - .22, f + .03]], .015, 3, DARK);
    }
  });
}
