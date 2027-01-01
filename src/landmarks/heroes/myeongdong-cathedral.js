// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, myeongdong-cathedral (src/landmarks/index.js에서 무변경 이전)
import { MYEONGDONG_SPEC, localFrame } from '../index.js';
import { UV_METRIC, pointInLocalPoly } from '../index.js';
import { make } from '../../../public/landmarks/shapes.js';

const { orientedQuad } = make({ UV_METRIC, pointInLocalPoly });

export function buildMyeongdongCathedral(A) {
  const o = MYEONGDONG_SPEC, ry = o.ry, { V, box } = localFrame(A, ry), BR = 0x8a3d2b, GR = 0x9a948b, SL = 0x87a192;
  const nX = s => [s * Math.cos(ry), 0, -s * Math.sin(ry)], nZ = s => [s * Math.sin(ry), 0, s * Math.cos(ry)], UP = [0, 1, 0];
  const quad = (b, a, c, d, e, n, hex) => { const [r, g, bl] = A.rgb(hex, 1.0); orientedQuad(A.b[b], a, c, d, e, n, r, g, bl, 1, 1); };
  const rb = (b, [x0, x1, z0, z1], y0, y1, hex) => box(b, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, hex);
  // 박공지붕(alongZ: 용마루 Z축) + 양 박공벽(적벽돌)
  const gable = ([x0, x1, z0, z1], yE, yR, alongZ) => {
    if (alongZ) { const m = (x0 + x1) / 2;
      for (const x of [x0, x1]) quad('dark', V(x, yE, z0), V(x, yE, z1), V(m, yR, z1), V(m, yR, z0), UP, SL);
      for (const z of [z0, z1]) quad('stone', V(x0, yE, z), V(x1, yE, z), V(m, yR, z), V(m, yR, z), nZ(z > 0 ? 1 : -1), BR);
    } else { const m = (z0 + z1) / 2;
      for (const z of [z0, z1]) quad('dark', V(x0, yE, z), V(x1, yE, z), V(x1, yR, m), V(x0, yR, m), UP, SL);
      for (const x of [x0, x1]) quad('stone', V(x, yE, z0), V(x, yE, z1), V(x, yR, m), V(x, yR, m), nX(x > 0 ? 1 : -1), BR);
    }
  };
  // 첨두 랜싯 창(스테인드글라스): 벽면 법선 축(ax 'x'|'z')에 얇게
  const GL = [0x2c4f9e, 0xa8262c, 0xd9a632, 0x2f7d4f];
  const lancet = (lx, lz, y, w, h, ax, k) => { box('heritage', lx, y, lz, ax === 'x' ? 0.12 : w, h, ax === 'x' ? w : 0.12, GL[k % 4]); box('stone', lx, y + h, lz, ax === 'x' ? 0.2 : w * 0.6, w * 0.55, ax === 'x' ? w * 0.6 : 0.2, GR); };
  // 장미창: 색유리 부채꼴 16 + 화강석 방사 트레이서리 + 테 (벽면 수직, 법선 n)
  const rose = (lx, y, lz, R, n, ax) => {
    const at = (a, r) => ax === 'z' ? V(lx + Math.cos(a) * r, y + Math.sin(a) * r, lz) : V(lx, y + Math.sin(a) * r, lz + Math.cos(a) * r);
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2; quad('heritage', at(a0, 0.25), at(a0, R), at(a1, R), at(a1, 0.25), n, GL[i % 3]);
      A.beam('stone', ...at(a0, 0.3), ...at(a0, R), 0.12, 0xb9b3a8);
      A.beam('stone', ...at(a0, R), ...at(a1, R), 0.3, 0xb9b3a8); }
    quad('heritage', at(0, 0.3), at(2.1, 0.3), at(4.2, 0.3), at(4.2, 0.3), n, 0xd9a632);
  };
  // 1) 화강석 기단(−1.5m 스커트) + 정면 계단
  for (const p of [o.nave, o.tran, o.choir, o.tower]) rb('stone', [p[0] - 0.5, p[1] + 0.5, p[2] - 0.5, p[3] + 0.5], -1.5, 0.6, 0xa8a39a);
  for (let i = 0; i < 3; i++) box('stone', 0.4, -1.2, 36.9 + i * 0.4, 9 - i * 0.6, 1.6 - i * 0.2, 0.42, 0xb3aea4);
  // 2) 신랑(고창 17.5m, 용마루 23m) + 측랑(처마 10.5m, 외쪽 지붕) + 회색 벽돌 띠
  const [nx0, nx1, nz0, nz1] = o.nave;
  rb('stone', [-5.6, 5.6, -30, nz1], 0.6, 17.5, BR);
  gable([-5.9, 5.9, -30, nz1], 17.5, 23, true);
  for (const s of [-1, 1]) {
    rb('stone', s < 0 ? [nx0, -5.6, nz0, nz1] : [5.6, nx1, nz0, nz1], 0.6, 10.5, BR);
    quad('dark', V(s * 11.4, 10.5, nz0), V(s * 11.4, 10.5, nz1), V(s * 5.6, 13.8, nz1), V(s * 5.6, 13.8, nz0), UP, SL);
    for (const y of [4.2, 10.0]) box('stone', s * 11.04, y, (nz0 + nz1) / 2, 0.12, 0.35, nz1 - nz0, GR);
    for (let z = nz0 + 2.2, k = 0; z < nz1 - 1; z += 4.3, k++) {
      box('stone', s * 11.5, 0.6, z - 2.15, 1.0, 9.6, 0.9, BR);                       // 버트레스
      A.frustum('stone', ...V(s * 11.5, 10.2, z - 2.15), 0.38, 0.38, 0.02, 0.02, 2.2, 4, ry, GR); // 소첨탑
      lancet(s * 11.02, z, 3.0, 1.5, 5.2, 'x', k);
      lancet(s * 5.62, z, 13.8, 1.1, 2.9, 'x', k + 1);                                   // 고창
    }
  }
  // 3) 수랑(박공 용마루 23m, 양 끝 장미창) + 내진,주보랑(처마 10.5m)
  const [tx0, tx1, tz0, tz1] = o.tran, tzm = (tz0 + tz1) / 2;
  rb('stone', [tx0, tx1, tz0 + 1, tz1 - 1], 0.6, 17.5, BR);
  gable([tx0, tx1, tz0 + 0.7, tz1 - 0.7], 17.5, 23, false);
  for (const s of [-1, 1]) { rose(s * 15.56, 12.2, tzm, 3.4, nX(s), 'x'); lancet(s * 15.56, tzm, 2.2, 2.4, 6.2, 'x', 1); }
  rb('stone', o.choir, 0.6, 10.5, BR);
  rb('dark', [o.choir[0] - 0.3, o.choir[1] + 0.3, o.choir[2] - 0.3, -10.5], 10.5, 11.2, SL);
  for (const s of [-1, 1]) for (let z = -33.5, k = 0; z < -12; z += 4.4, k++) { lancet(s * 15.52, z, 2.6, 1.5, 5.0, 'x', k + 2); box('stone', s * 15.9, 0.6, z - 2.2, 0.8, 9.2, 0.8, BR); }
  for (let x = -12.5, k = 0; x < 13; x += 5, k++) lancet(x, -35.84, 2.6, 1.6, 5.0, 'z', k);
  // 4) 정면(신랑 박공 측면 날개) + 종탑: 정문, 장미창, 종루 랜싯 루버, 팔각 첨탑, 모서리 소첨탑, 십자가
  const [wx0, wx1, wz0, wz1] = o.tower, tc = (wx0 + wx1) / 2, tw = wx1 - wx0;
  rb('stone', o.tower, 0.6, 26, BR);
  for (const y of [8.2, 18, 25.4]) box('stone', tc, y, (wz0 + wz1) / 2, tw + 0.3, 0.45, wz1 - wz0 + 0.3, GR);
  for (const sx of [-1, 1]) for (const sz of [0, 1]) {
    const cx = sx < 0 ? wx0 : wx1, cz = sz ? wz1 : wz0 + 0.6;
    box('stone', cx, 0.6, cz, 1.2, 25.4, 1.2, BR);
    A.frustum('stone', ...V(cx, 26, cz), 0.6, 0.6, 0.03, 0.03, 4.2, 4, ry, GR);
  }
  box('dark', tc, 0.6, wz1 + 0.02, 2.8, 4.6, 0.2, 0x3a2418);                              // 정문(목재)
  box('stone', tc, 5.2, wz1 + 0.06, 3.4, 1.2, 0.2, GR);
  rose(tc, 11.6, wz1 + 0.12, 2.2, nZ(1), 'z');
  for (const [lx, lz, ax] of [[tc, wz1 + 0.02, 'z'], [tc, wz0 - 0.02, 'z'], [wx0 - 0.02, (wz0 + wz1) / 2, 'x'], [wx1 + 0.02, (wz0 + wz1) / 2, 'x']]) {
    box('dark', lx, 19.2, lz, ax === 'x' ? 0.14 : 2.2, 5.4, ax === 'x' ? 2.2 : 0.14, 0x1e1a18);
    box('stone', lx, 24.6, lz, ax === 'x' ? 0.24 : 1.3, 0.6, ax === 'x' ? 1.3 : 0.24, GR);
  }
  for (const s of [-1, 1]) lancet(s * 7.6, nz1 + 0.02, 3, 1.6, 5.4, 'z', s + 1);
  // 2019,2024 정면 사진의 녹회색 첨탑 (근사 색상).
  A.frustum('metal', ...V(tc, 26, (wz0 + wz1) / 2), tw * 0.5, tw * 0.5, 0.08, 0.08, 19, 8, ry + Math.PI / 8, 0x718776);
  box('metal', tc, 45, (wz0 + wz1) / 2, 0.22, 2.0, 0.22, 0xc9a54a);
  box('metal', tc, 46.2, (wz0 + wz1) / 2, 1.1, 0.2, 0.22, 0xc9a54a);
  // 5) 야간: 정면,측면 상향 투광 + 정문, 종루 조명
  box('glow', tc, 0.62, wz1 + 1.2, tw, 0.12, 0.3, 0xffe2b0);
  for (const s of [-1, 1]) box('glow', s * 12.3, 0.62, (nz0 + nz1) / 2, 0.3, 0.12, nz1 - nz0, 0xffe2b0);
  box('glow', tc, 4.9, wz1 + 0.25, 2.4, 0.15, 0.15, 0xffd28a);
}
