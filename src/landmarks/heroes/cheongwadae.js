// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, cheongwadae

export function buildCheongwadae(A) {
  // 팔작지붕과 현관채 https://junglim.com/cheongwadae/
  // 본관 목재 공포 https://mediahub.seoul.go.kr/archives/2008770
  // 기와 골, 창호, 손잡이와 석재 단면 및 조명 간격은 게임 모델에 맞춘 추정값.
  function roof(x, y, z, w, d, h, r) {
    const tiled = Object.create(A), g = A.b.heritage, n = Math.round(w / 10);
    // Close the bottoms of the painted bands and ridge ends on this roof only.
    tiled.box = (...args) => A.box(...args, 0, 0, true);
    tiled.beam = A.beam.bind(A);
    // The roof helper emits the four tile slopes and one horizontal soffit.
    // Keep both gables, rib the pitched front and back, replace the flat soffit below.
    const light = A.rgb(0x376ca1), shade = A.rgb(0x174780);
    function pushQuad(...p) {
      if (p[1] === p[4] && p[1] === p[7]) return;
      g.pushQuad(...p);
      if (p[1] === p[4]) return;
      for (let k = 0; k < n; k++) {
        const rib = (a, b) => [-1, 0, 1].map(side => [0, 1, 2].map(j => {
          const t = p[a + j];
          return t + (p[b + j] - t) * (k + 0.5 + 0.07 * side) / n +
            (j === 1 ? side ? -0.09 : 0.13 : 0);
        }));
        const [a, b, c] = rib(0, 3), [l, m, t] = rib(9, 6);
        g.pushQuad(...a, ...b, ...m, ...l, ...light, 0.04, 0.4);
        g.pushQuad(...b, ...c, ...t, ...m, ...shade, 0.04, 0.4);
        if (Math.abs((b[0] - x) * Math.sin(r) + (b[2] - z) * Math.cos(r)) > d * 0.45) {
          g.pushTri(...a, ...c, ...b, ...light);
        }
      }
    }
    tiled.b = { heritage: { pushQuad } };
    tiled.koreanRoof(x, y, z, w, d, h, r, 0x1b4f91, 0x245844, 0x6b9bd2);
    const lift = u => Math.min(1.6, h * 0.26) * Math.abs(2 * u) ** 2.1;
    A.curvedShell('heritage', x, y, z, w, d, 0.22, 4, 1, r, lift, 0x286453);
    // Close the gap behind the brackets out to the ends of the painted trim.
    const rise = u => lift(u * 0.84);
    A.curvedShell('heritage', x, y - 0.09, z, w * 0.85, d * 0.81, 0.2,
      4, 1, r, rise, 0x284b43, u => 0.2 + rise(u));
  }
  function sash(x, y, z, w, h, r, rows = 1, lit = false) {
    const bronze = 0x553f32;
    A.box('dark', x, y, z, w, h, 0.32, r, bronze, 0, 0, true);
    const uv = A.b.glass.uv, start = uv.length;
    A.box('glass', x, y + 0.12, z, w - 0.24, h - 0.24, 0.42, r, 0x748698,
      (w - 0.24) / 2, (h - 0.24) / rows, true);
    // Shift only the front UVs of two bays by one pane on the common 4×4 atlas.
    if (lit) {
      for (let j = start; j < start + 12; j += 2) uv[j] += 0.25;
    }
    A.box('dark', x, y + 0.08, z, 0.1, h - 0.16, 0.5, r, bronze, 0, 0, true);
  }
  // 청와대 본관, 북악산 사면 -8m 스커트 + 백색 화강암 대계단,10열주 + 15만장 코발트 청기와 곡선 팔작지붕
  A.box('stone', 0, -8, 0, 86, 10.6, 34, 0, 0xd8d3c7);
  // 남측 의전 대계단. 마지막 단은 기존 지면 접점과 바깥 경계를 그대로 둔다.
  // [SENTINEL-13b] Tie the ceremonial steps into the existing 10 m DEM approach.
  // The model's upper landing is 2.6 m above its ground anchor.
  const stepCount = 16, stairRun = 14, landingZ = 17, footY = -2.5;
  const tread = stairRun / stepCount, rise = (2.6 - footY) / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const top = 2.6 - i * rise;
    A.box('stone', 0, -4, landingZ + (i + 0.5) * tread,
      22, top + 4, tread, 0, 0xe4dfd4);
    if (i + 1 < stepCount) A.box('stone', 0, top - 0.1, landingZ + (i + 1) * tread - 0.015,
      21.94, 0.09, 0.07, 0, 0xc1bbae, 0, 0, true);
  }
  // 중앙 2층 본관과 10개 원주 사이의 창
  A.box('stone', 0, 2.6, -1.5, 44, 10.4, 19, 0, 0xede8de);
  for (let i = -4; i <= 4; i++) {
    sash(i * 4.4, 3.8, 8, 3.86, 7.6, 0, 2, Math.abs(i) === 3);
    A.box('glow', i * 4.4, 12.62, 10.9, 1.3, 0.07, 0.16, 0, 0xffda9c, 0, 0, true);
  }
  A.box('stone', 0, 7.35, 8, 40, 0.38, 0.64, 0, 0xd6cebe, 0, 0, true);
  for (let i = -4.5; i <= 4.5; i += 1) {
    A.frustum('stone', i * 4.4, 2.6, 10.4, 0.56, 0.56, 0.50, 0.50, 10.2, 8, 0, 0xf6f2ea, 0, 0, false, false);
    A.box('heritage', i * 4.4, 12.04, 10.4, 1.42, 0.36, 1.6, 0, 0x34645a, 0, 0, true);
    A.box('heritage', i * 4.4, 12.36, 11.15, 0.84, 0.42, 2.1, 0, 0x863729, 0, 0, true);
    A.box('heritage', i * 4.4, 12.76, 11.6, 1.36, 0.34, 1.94, 0, 0x2c5e4d, 0, 0, true);
  }
  // 돌출 중앙 현관 캐노피 (독립 청기와 지붕)
  A.box('stone', 0, 2.6, 13.4, 13.5, 4.6, 4.5, 0, 0xeae5db);
  sash(0, 2.6, 15.64, 7.8, 4.08, 0);
  A.box('dark', 0, 5.88, 15.84, 7.72, 0.12, 0.14, 0, 0x553f32, 0, 0, true);
  for (const x of [-1.89, 1.89]) {
    A.box('dark', x, 2.68, 15.83, 0.12, 3.24, 0.14, 0, 0x553f32, 0, 0, true);
    A.box('dark', x * 0.1, 3.46, 15.9, 0.08, 1.08, 0.14, 0, 0xac9264, 0, 0, true);
    A.box('glow', x, 6.7, 15.77, 1.12, 0.06, 0.16, 0, 0xffda9c, 0, 0, true);
  }
  roof(0, 7.6, 13.8, 16.5, 8.2, 2.8, 0);
  roof(0, 13.2, 0, 54, 28, 8.6, 0);
  // 양쪽 별채와 연결 복도
  for (const side of [-1, 1]) {
    A.box('stone', side * 23, 2.6, 1.2, 9.5, 6.2, 10.5, 0, 0xe8e3d9);
    const r = side * 0.14, c = Math.cos(r), s = Math.sin(r), x = side * 35;
    // Close the end bays above the slope without extending the stone podium.
    A.box('stone', x, 2.6, 3.2, 24, 0.3, 17.3, r, 0xd6cebe, 0, 0, true);
    A.box('stone', x, 2.9, 3.2, 24, 7.1, 16, r, 0xebe6dc);
    for (let k = -2; k <= 2; k++) {
      const u = x + k * 4.4 * c, v = 11.4 - k * 4.4 * s;
      A.frustum('stone', u, 2.6, v, 0.42, 0.42, 0.38, 0.38, 7.2, 8, 0, 0xf4f0e6, 0, 0, false, false);
      if (k < 2) {
        sash(u + 2.2 * c, 3.8, v - 2.2 * s, 3.86, 4.6, r);
        A.box('glow', u + 2.2 * c, 9.69, v - 2.2 * s + 0.23, 1.3, 0.07, 0.16, r, 0xffda9c, 0, 0, true);
      }
    }
    A.frustum('stone', side * 5.5, 2.6, 15.68, 0.41, 0.41, 0.37, 0.37, 4.4, 8, 0, 0xf4f0e6, 0, 0, false);
    A.box('stone', x, 9.75, 3.2, 24.4, 0.55, 17.4, r, 0xebe6dc, 0, 0, true);
    roof(x, 10.2, 3.2, 29, 20.5, 5.8, r);
  }
}
