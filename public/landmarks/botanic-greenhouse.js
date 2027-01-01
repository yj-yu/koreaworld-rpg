// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, botanic-greenhouse ([JS-DIET-8] 스펙 셀,존 테이블 활용)

export const make = ({ BOTANIC_SPEC, UV_METRIC, LandmarkAssembler, WATER_UV }) => {
  function buildBotanicGreenhouse(A) {
    const o = BOTANIC_SPEC, N = o.segs, TAU = Math.PI * 2, UP = [0, 1, 0];
    const ang = i => (i / N) * TAU, at = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const quad = (bucket, a, b, c, d, ref, hex, shade = 1) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const flip = (uy * vz - uz * vy) * ref[0] + (uz * vx - ux * vz) * ref[1] + (ux * vy - uy * vx) * ref[2] < 0;
      const w = Math.hypot(ux, uy, uz), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
      if (flip) [a, b, c, d] = [b, a, d, c];
      A.b[bucket].pushQuad(...a, ...b, ...c, ...d, ...A.rgb(hex, shade), w / UV_METRIC, h / UV_METRIC);
    };
    // Stay inside the unlit pane used for water. Office window emission would
    // divide the conservatory into unrelated bright and dark triangles.
    const [cx, cy] = WATER_UV, paneUV = [cx - .085, cy - .064, cx + .085, cy + .064];
    const circle = r => Array.from({ length: N }, (_, i) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r]);
    A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 1.4)), o.skirt, o.plinthTop - o.skirt, 0xc2c0ba, false);
    buildGreenhouseFloor(A, o, quad, at, ang, UP);
    A.polyPrism('stone', LandmarkAssembler.orientPoly(circle(o.R0 + 0.1)), o.plinthTop, o.baseTop - o.plinthTop, 0xd9d6cf, false);
    for (let i = 0; i < N; i++) {
      const a0 = ang(i), a1 = ang(i + 1), ri = o.R0 + 0.1, ro = o.R0 + 1.4;
      quad('stone', at(ri, a0, o.plinthTop), at(ri, a1, o.plinthTop), at(ro, a1, o.plinthTop), at(ro, a0, o.plinthTop), UP, 0xc2c0ba);
      // 유리벽은 기단에서 시작하고 내부 받침은 그 안쪽에 둔다.
      quad('stone', at(ri, a0, o.baseTop), at(ri, a1, o.baseTop), at(ri - .2, a1, o.baseTop), at(ri - .2, a0, o.baseTop), UP, 0xd9d6cf);
      quad('stone', at(ri, a0, o.floorTop), at(ri, a1, o.floorTop), at(ri, a1, o.baseTop), at(ri, a0, o.baseTop), [-Math.cos(a0), 0, -Math.sin(a0)], 0xd9d6cf, 0.92);
    }
    A.polyPrism('glow', LandmarkAssembler.orientPoly(circle(o.R0 + 1.42)), o.plinthTop - 0.2, 0.14, 0xffe2b0, false);
    // 포스코 자료의 삼각 유리 3,180장과 바깥 철골 기둥 열 개는 유지하고 간격은 추정했다.
    // 더시스템랩 김용관 사진 002, 003, 009, 018과 항공뷰에서 막 지붕은 약 90m,
    // 바깥 철골은 약 100m로 보인다. 고정된 기단과 높이 안에서 경사와 부재 폭, 조명은 추정했다.
    // 한국경제의 김찬중 인터뷰에 나온 열대관 세 잎과 지중해관 다섯 잎의 약 5m 단차를 축소했다.
    const high = o.rimY - 1.25, low = high - 4.4, edge = o.R0 - .6, hub = 1.4 * o.oculusR;
    const wallR = edge + .15, toe = o.R0 + .42, fascia = .55, gap = Math.asin(2 / edge);
    const sectors = [[4, 7, high, low, 57], [7, 12, low, high, 98]];
    // 두 경계의 금속 띠 아래는 각각 두 칸으로 높이를 잇는다. 배치 순서는 서쪽부터 시계방향.
    const grid = [];
    for (const [start, end, top, previous, columns] of sectors) {
      const a = start * TAU / 8, span = (end - start) * TAU / 8;
      for (let i = 0; i < 4; i++)
        grid.push([a + (i / 2 - 1) * gap, previous + (top - previous) * i / 4]);
      for (let i = 0; i < 2 * columns; i++)
        grid.push([a + gap + (span - 2 * gap) * i / (2 * columns), top]);
    }
    // 반 칸씩 엇갈려 쌓는다. 57칸과 98칸, 두 경계의 네 칸을 합치면 열 단에 유리 3,180장이다.
    const bays = grid.length / 2, courses = 10;
    const gasket = A.rgb(0x4b5b65), bead = A.rgb(0x53646c);
    const row = j => Array.from({ length: bays }, (_, i) => {
      const t = j / courses, [a, h] = grid[(2 * i + j) % grid.length];
      // 단차 구간에서도 덮개와 유리 끝을 4cm 겹친다.
      return at(toe + (wallR - toe) * t, a, o.plinthTop + (h - fascia + .04 - o.plinthTop) * t);
    });
    function pane(p, q, r, j, inset) {
      const [u, v, s, t] = paneUV;
      if (inset) {
        const pts = [p, q, r];
        const inner = pts.map(a => a.map((value, k) => {
          const b = value * .964 + .012 * (p[k] + q[k] + r[k]);
          return k === 1 ? b : b * .99945;
        }));
        for (let k = 0; k < 3; k++) {
          const n = (k + 1) % 3;
          A.b.metal.pushQuad(...pts[k], ...pts[n], ...inner[n], ...inner[k], ...(k ? bead : gasket), .32, .01);
        }
        [p, q, r] = inner;
      }
      const tint = A.rgb(inset ? 0xe5f5ec : 0xf7fffa, .7 + .046 * j);
      A.b.glass.pushTri(...p, ...q, ...r, ...tint, s, inset ? v : t, u, inset ? v : t, (u+s)/2, inset ? t : v);
    }
    let bottom = row(0);
    for (let j = 0; j < courses; j++) {
      const top = row(j + 1);
      for (let i = 0; i < bays; i++) {
        const n = (i + 1) % bays;
        pane(bottom[n], bottom[i], top[i], j, true);
        pane(top[i], top[n], bottom[n], j, false);
      }
      bottom = top;
    }
    // 외곽 프레임의 사각 단면을 이어 기둥의 벌어진 두 가지가 꽃잎과 만나게 한다.
    const cut = (a, r, h, half, lift, depth) => [[1, 1], [1, -1], [-1, -1], [-1, 1]]
      .map(([s, t]) => at(r + t * depth, a - s * half / r, h + s * lift));
    const white = A.rgb(0xf3f5f4), lit = A.rgb(0xb9c6cf, .79);
    function girder(p, q, top = false) {
      for (let i = 0; i < 4; i++) {
        const n = (i + 1) % 4;
        const light = i === 3 || (top && i === 0);
        const target = light ? A.b.glow : A.b.accent;
        target.pushQuad(...p[i], ...p[n], ...q[n], ...q[i], ...(light ? lit : white), 1, 1);
      }
    }
    function petals(start, end, top) {
      const a = start * TAU / 8 + gap, count = end - start;
      const step = TAU / 8 - 2 * gap / count;
      const axis = (k, t) => {
        const wave = .5 - .5 * Math.cos(t * TAU);
        return [a + (k + t) * step, o.Rrim - 3 + 2.45 * wave, top - .47 + (o.rimY - high) * wave];
      };
      let last;
      for (let k = 0; k <= count; k++) {
        const [b] = axis(k, 0), h = top - 5.8;
        const foot = cut(b, toe + .43, o.plinthTop - .04, .46, 0, .41);
        const fork = cut(b, toe, h, .56, 0, .46);
        girder(foot, fork);
        // 기둥 축의 가로대는 지붕 테두리와 흰 프레임의 골을 바로 잇는다.
        A.beam('glow', ...at(edge + .5, b, top - .28), ...at(o.Rrim - 3, b, top - .47), .34, 0x9eabb3);
        for (const s of [-1, 1]) {
          if ((k === 0 && s < 0) || (k === count && s > 0)) continue;
          const root = k === 0 || k === count ? fork : cut(b + s * .28 / toe, toe, h, .28, 0, .46);
          const neck = cut(b + s * .012, toe + .12, h + 1.75, .48, s * .09, .48);
          const elbow = cut(b + s * .028, toe + .32, h + 3.35, .49, s * .26, .5);
          const joint = cut(b + s * .065, toe + .7, h + 4.62, .26, s * .44, .5);
          girder(root, neck);
          girder(neck, elbow);
          girder(elbow, joint);
          girder(joint, cut(...axis(k, s / 6), 0, s * .4, .46));
        }
        if (k === count) break;
        for (let j = 0; j <= 8; j++) {
          const p = cut(...axis(k, j / 8), 0, .47, .55);
          if (j) girder(last, p, true);
          if (!k && !j) A.b.accent.pushQuad(...p[3], ...p[2], ...p[1], ...p[0], ...white, 1, 1);
          if (k === count - 1 && j === 8) A.b.accent.pushQuad(...p.flat(), ...white, 1, 1);
          last = p;
        }
        for (let j = 1; j < 6; j++) {
          const [t, r, h] = axis(k, j / 6);
          A.beam('glow', ...at(edge + .5, t, top - .28), ...at(r, t, h), .19, 0x8c9bac);
        }
      }
    }
    // 유리벽과 막은 격자가 달라 지붕 끝의 덮개가 양쪽에 걸친다.
    function cap(a, h) {
      return [at(edge + .7, a, h), at(edge - .8, a, h),
        at(edge - .8, a, h - fascia), at(edge + .7, a, h - fascia)];
    }
    for (const [start, end, top, previous] of sectors) {
      petals(start, end, top);
      const a = start * TAU / 8, span = (end - start) * TAU / 8;
      const parts = (end - start) * 6;
      let lip = cap(a - gap, previous);
      for (let i = 0; i <= parts; i++) {
        const next = cap(a + gap + (span - 2 * gap) * i / parts, top);
        girder(lip, next, true);
        lip = next;
      }
      const n = parts - 1;
      const rows = [];
      let strip, lastNormal;
      for (let j = 0; j <= 6; j++) {
        const t = j / 6, r = hub + (edge - hub) * t, angle = Math.asin(2 / r);
        const slope = Math.pow(t, o.dishExp), y = o.dishC + (top - .16 - o.dishC) * slope;
        // 띠 양옆은 평행하다. 남은 원호를 1:2와 2:1로 번갈아 나누고 이웃 막이 꼭짓점을 공유한다.
        const units = i => 3 * Math.floor(i / 2) + (i % 2) * (1 + j % 2);
        rows.push(Array.from({ length: n + 1 }, (_, i) =>
          at(r, a + angle + (span - 2 * angle) * units(i) / units(n), y)));
        const next = [-2, -1.8, 1.8, 2].map(d =>
          at(r, a + Math.asin(d / r), y + (previous - top) * (2 - d) / 4 * slope));
        // 기울기가 다른 두 지붕을 잇는 띠의 법선을 매 단면에서 공유한다.
        const grade = ((top + previous) / 2 - .16 - o.dishC) * o.dishExp * Math.pow(t, o.dishExp - 1) / (edge - hub);
        const cross = (top - previous) * slope / 4, len = Math.hypot(grade, 1, cross);
        const x = Math.cos(a), z = Math.sin(a);
        const normal = [(z * cross - x * grade) / len, 1 / len, (-x * cross - z * grade) / len];
        if (strip) for (let i = 0; i < 3; i++) {
          const tint = A.rgb(i === 1 ? 0x606c74 : 0xdce2e3);
          A.b.metal.pushQuadSmooth([strip[i], strip[i + 1], next[i + 1], next[i]],
            [lastNormal, lastNormal, normal, normal], [tint, tint, tint, tint], 1, 1);
        }
        lastNormal = normal;
        strip = next;
      }
      // 바깥과 중앙 가장자리는 반쪽 막으로 닫는다.
      for (let i = 0; i < n; i++) for (let j = 1 - i % 2; j <= 6; j += 2) {
        const band = rows.slice(Math.max(0, j - 1), j + 2);
        const ring = [...band.map(row => row[i]), ...band.map(row => row[i + 1]).reverse()];
        const mid = [0, 1, 2].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length);
        const r = Math.hypot(mid[0], mid[2]);
        const seal = ring.map(p => p.map((v, k) => v + (mid[k] - v) * .05));
        const light = A.rgb(j < 3 ? 0x9ac8dc : j < 5 ? 0xb0c1d6 : 0xc9becd, .84);
        const sheen = A.rgb(j % 2 ? 0xecf6f8 : 0xffffff);
        mid[1] += Math.min(.44, .016 * r);
        const uv = ([x, , z]) => [
          cx + .01 * (z * mid[0] - x * mid[2]) / r, cy + .008 * (Math.hypot(x, z) - r),
        ];
        for (let k = 0; k < ring.length; k++) {
          const l = (k + 1) % ring.length;
          // 두 테두리에 덮여 보이지 않는 줄눈은 생략한다.
          const hidden = (j < 2 && !l) || (j > 4 && l === ring.length / 2);
          if (!hidden) A.b.glow.pushQuad(...ring[l], ...ring[k], ...seal[k], ...seal[l], ...light, 1, .04);
          A.b.glass.pushTri(...seal[l], ...seal[k], ...mid, ...sheen, ...uv(seal[l]), ...uv(seal[k]), cx, cy);
        }
      }
    }
    // 어두운 원 안에 팔각 테두리가 있다. 중앙의 지름과 유리 재질은 추정이다.
    const centre = i => {
      const a = ang(i), y = o.dishC;
      const oct = 1 / Math.cos((i % (N / 8) - N / 16) * TAU / N);
      return [at(4, a, y - .18), at(4, a, y + .18), at((o.oculusR - .9) * oct, a, y + .18),
        at(o.oculusR * oct, a, y + .24), at(hub + .55, a, y - .06)];
    };
    const colors = [0x93a1ab, 0xb7c1c7, 0x93a1ab, 0x626d74];
    for (let i = 0; i < N; i += 2) {
      const p = centre(i), q = centre(i + 2), y = o.dishC - .18;
      for (let k = 0; k < colors.length; k++)
        A.b.metal.pushQuad(...p[k], ...q[k], ...q[k + 1], ...p[k + 1], ...A.rgb(colors[k]), 1, 1);
      A.b.glass.pushTri(0, y, 0, ...q[0], ...p[0], ...A.rgb(0x9cb1bc), cx, cy, cx, cy, cx, cy);
    }
  }

  function buildGreenhouseFloor(A, o, quad, at, ang, UP) {
    const N = o.segs, y0 = o.floorTop, R = o.R0 + 0.1, RINGS_PER = { pond: 1, pave: 2, bed: 3 };
    const isPath = i => (i % 12) < 2, hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
    for (const [ra, rb, kind] of o.zones) {
      const nr = RINGS_PER[kind];
      for (let k = 0; k < nr; k++) {
        const r0 = ra + (rb - ra) * (k / nr), r1 = ra + (rb - ra) * ((k + 1) / nr);
        for (let i = 0; i < N; i++) {
          const a0 = ang(i), a1 = ang(i + 1);
          if (kind === 'pond') { if (r0 < 0.01) A.b.stone.pushTri(0, y0 + 0.02, 0, ...at(r1, a1, y0 + 0.02), ...at(r1, a0, y0 + 0.02), ...A.rgb(0x3d6468, 1)); continue; }
          if (kind === 'bed' && !isPath(i)) {
            const g = hash(i, Math.round(r0 * 10)), yt = y0 + 0.32, edgeHex = 0x9c968a;
            quad('accent', at(r0, a0, yt), at(r0, a1, yt), at(r1, a1, yt), at(r1, a0, yt), UP, g < 0.33 ? 0x4f7a3c : g < 0.66 ? 0x5d8a44 : 0x6b8f3f, 0.95 + 0.1 * g);
            if (k === 0) quad('stone', at(r0, a0, y0), at(r0, a1, y0), at(r0, a1, yt), at(r0, a0, yt), [-Math.cos((a0 + a1) / 2), 0, -Math.sin((a0 + a1) / 2)], edgeHex);
            if (k === nr - 1 && r1 < R - 0.01) quad('stone', at(r1, a0, y0), at(r1, a1, y0), at(r1, a1, yt), at(r1, a0, yt), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], edgeHex);
            if (isPath(i - 1)) quad('stone', at(r0, a0, y0), at(r1, a0, y0), at(r1, a0, yt), at(r0, a0, yt), [Math.sin(a0), 0, -Math.cos(a0)], edgeHex);
            if (isPath(i + 1)) quad('stone', at(r0, a1, y0), at(r1, a1, y0), at(r1, a1, yt), at(r0, a1, yt), [-Math.sin(a1), 0, Math.cos(a1)], edgeHex);
            continue;
          }
          quad('stone', at(r0, a0, y0), at(r0, a1, y0), at(r1, a1, y0), at(r1, a0, y0), UP, ((i + k) & 1) ? 0xb9b2a6 : 0xa9a397, 0.94 + 0.1 * hash(i * 3 + k, Math.round(r0 * 7)));
        }
      }
    }
  }

  return buildBotanicGreenhouse;
};
