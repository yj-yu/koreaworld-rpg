// 전쟁기념관 ([JS-DIET-8] 스펙 박스 테이블 이관)

export const make = ({ WAR_MEMORIAL_SPEC, localFrame, UV_METRIC }) => {
  function buildWarMemorial(A) {
    const o = WAR_MEMORIAL_SPEC, { V, box, boxes, stairs } = localFrame(A, o.ry), SK = o.skirt;
    boxes(o.plinth);
    // 앞마당의 줄눈은 원형 광장과 잔디를 뚫지 않도록 보행면 높이까지만 올린다.
    for (let z = 8; z <= 60; z += 10) A.b.stone.pushQuad(
      ...V(-54, .07, z + .21), ...V(54, .07, z + .21), ...V(54, .07, z - .21), ...V(-54, .07, z - .21),
      ...A.rgb(0xbab3a6, 1.05), 108 / UV_METRIC, .42 / UV_METRIC);
    stairs(-24, 24, 2.2, 1, 2.8, 0, 0.56, 0xd4cec2);
    // 둥근 광장 (위성사진: 지름 84 m, 밝은 원 둘레 안의 어두운 돌바닥). 남쪽은 물 건너 계단으로 내려간다.
    const pz = o.plaza, [cx0, , cz0] = V(0, 0, pz.z), spot = (r, t, y) => V(r * Math.sin(t), y, pz.z + r * Math.cos(t));
    // frustum은 반 칸 돌려 시작하므로 바닥 외곽과 같은 꼭짓점에 맞춘다. 윗면은 포장이 닫는다.
    const n = 48, T = 2 * Math.PI / n;
    A.frustum('stone', cx0, -6.6, cz0, pz.r, pz.r, pz.r, pz.r, 6.6 + pz.y, n, o.ry + T / 2, 0xb9b3a5, 0, 0, false);
    const floor = (r0, r1, t0, t1, y, hex) => {
      const c = A.rgb(hex, 1), g = A.b.accent, q = [spot(r0, t0, y), spot(r1, t0, y), spot(r1, t1, y), spot(r0, t1, y)];
      g.pushTri(...q[0], ...q[1], ...q[2], ...c);
      if (r0 > .01) g.pushTri(...q[0], ...q[2], ...q[3], ...c);
    };
    for (let i = 0; i < n; i++) {
      const t = i * T;
      for (const [r0, r1, hex] of [[0, 8, 0xa9a496], [8, 12.6, 0xbdb7a8], [12.6, 36.2, i % 2 ? 0x85867d : 0x81827b], [36.2, pz.r - .4, 0xc1baae], [pz.r - .4, pz.r, 0xb9b3a5]]) floor(r0, r1, t, t + T, pz.y, hex);
    }
    // 남북축을 따라 긴 무늬 여덟 개, 그 사이에 짧은 무늬 여덟 개.
    // 위성영상 기준으로 폭과 반지름을 추정했다. 이웃 부채꼴이 경계선의 절반씩을 맡는다.
    const inlay = A.rgb(0xc4bfb0), half = Math.tan(Math.PI / 16);
    for (let i = 0; i < 16; i++) {
      const t = i * Math.PI / 8, sn = Math.sin(t), cs = Math.cos(t);
      for (const s of [-1, 1]) {
        const at = ([x, z]) => V(s * x * cs + z * sn, pz.y + .02, pz.z + z * cs - s * x * sn);
        const panel = (a, b, c, d) => A.b.accent.pushQuad(
          ...(s > 0 ? [a, b, c, d] : [d, c, b, a]).flatMap(at), ...inlay);
        const edge = (z, w = .32) => [z * half - w, z];
        panel(edge(12.3), edge(27.6), edge(27.6, 0), edge(12.3, 0));
        panel(edge(27.6, .86), edge(29.2, .86), edge(29.2, 0), edge(27.6, 0));
        // 같은 꼭짓점을 쓰는 세 조각으로 코너를 만들어 끝과 모서리 사이가 벌어지지 않는다.
        const [bottom, shoulder, inside, top, a, b] = i % 2
          ? [22.45, 23.2, 24.3, 26, 1.45, 2.65]
          : [26.85, 27.6, 31.2, 33.45, .38, 1.65];
        panel([0, inside], [0, top], [b, top], [a, inside]);
        panel([a, inside], [b, top], [b, shoulder], [a, bottom]);
        panel([a, bottom], [b, shoulder], edge(shoulder), edge(bottom));
      }
    }
    // 광장을 따라 도는 낮은 돌벽과 깃대 (깃발 무늬는 만들지 않고 단색 천으로 둔다)
    for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
      const t = s * (.42 + i * .165), m = t + s * .0825, [wx, , wz] = spot(pz.r - .3, m, 0);
      A.box('stone', wx, pz.y, wz, 7.05, .9, .6, o.ry + m, 0xd2ccc0);
      for (const d of [0, .0825]) {
        const [fx, , fz] = spot(pz.r - 2.2, t + s * d, 0);
        A.frustum('metal', fx, pz.y, fz, .07, .07, .05, .05, 8.4, 3, 0, 0xd5dade, 0, 0, false, false);
        A.box('accent', fx + .62, pz.y + 7.2, fz, 1.2, .85, .03, 0, [0xe9e6de, 0x5f7f9e, 0xb8463c, 0x5c8465, 0xd9b85c][(i * 2 + (d ? 1 : 0) + (s > 0 ? 2 : 0)) % 5]);
      }
    }
    // 남쪽 보행 경사의 양 끝과 높이차를 유지하고 각 디딤판의 가운데를 경사에 맞춘다. 단수는 추정이다.
    const stairZ = pz.z + pz.r - .6, drop = pz.y + 5.7, count = 36, base = -6.5;
    // 둥근 광장과 만나는 양쪽 모서리까지 맨 위 디딤판과 옆벽을 연장한다.
    const edgeZ = (i, n) => stairZ + (i ? 26.4 * i / n : -.9);
    const stepFace = (z0, y0, z1, y1, color) => A.b.stone.pushQuad(
      ...V(-9.05, y1, z1), ...V(9.05, y1, z1), ...V(9.05, y0, z0), ...V(-9.05, y0, z0),
      ...color, 18.1 / UV_METRIC, Math.hypot(z1 - z0, y1 - y0) / UV_METRIC);
    for (let i = 0; i < count; i++) {
      const z = edgeZ(i + 1, count), top = pz.y - (i + .5) * drop / count, hex = i % 2 ? 0xcfc9bc : 0xd2ccc0;
      stepFace(edgeZ(i, count), top, z, top, A.rgb(hex, 1.05));
      stepFace(z, top, z, i + 1 < count ? top - drop / count : base, A.rgb(hex));
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const z0 = edgeZ(i, 4), z1 = edgeZ(i + 1, 4);
      box('stone', s * 9.6, base, (z0 + z1) / 2, 1.1, pz.y - .05 - i * drop / 4 - base, z1 - z0, 0xd8d2c6);
    }
    // 광장 양옆 잔디밭
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const edge = z => { const d = z - pz.z; return Math.abs(d) < pz.r + 1.5 ? Math.sqrt((pz.r + 1.5) ** 2 - d * d) : 0; };
      const z0 = 9 + i * 3.6, z1 = z0 + 3.6, c = A.rgb(0x97815a, .96 + .04 * (i % 2));
      const a = [Math.max(17, edge(z0)), z0], b = [61, z0], e = [61, z1], f = [Math.max(17, edge(z1)), z1];
      const q = [a, b, e, f].map(([x, z]) => V(s * x, .1, z)), n = s > 0 ? [0, 3, 2, 1] : [0, 1, 2, 3];
      A.b.accent.pushQuad(...n.flatMap(k => q[k]), ...c);
    }
    for (const s of [-1, 1]) {
      const cx = s * 47;
      box('stone', cx, 2.8, -45, 54, 26.2, 84, 0xd6d0c4);
      for (const y of [11.5, 15.2, 21.5, 28.2]) box('stone', cx, y, -45, 55.4, 0.95, 85.4, 0xe3ddd1);
      box('glass', cx, 5.8, -2.9, 47, 19.2, 0.35, 0x4e6272, 3.6, 4.2);
      box('stone', cx, 14.4, -2.55, 46, 2.1, 0.9, 0xdad4c8);
      for (let i = 0; i <= 8; i++) box('stone', s * (22.8 + i * 6.2), 2.8, -2.3, 2.05, 25.4, 1.6, 0xddd7cb);
      for (let lz = -80; lz <= -12; lz += 11) box('stone', s * 74.4, 2.8, lz, 1.1, 25.4, 1.4, 0xcfc9bc);
      // 지붕 (위성사진): 회색 평지붕을 동서로 나눈 세 칸, 전시실 천창, 동쪽 큰 방의 중정
      const slab = (x0, x1, z0, z1, h, hex) => {
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        box('accent', s * mx, 29.1, mz, x1 - x0, h, z1 - z0, hex);
        for (const z of [z0, z1]) box('stone', s * mx, 29.1, z, x1 - x0 + .9, h + .8, .9, 0xe3ddd1);
        for (const x of [x0, x1]) box('stone', s * x, 29.1, mz, .9, h + .8, z1 - z0 - .9, 0xe3ddd1);
      };
      slab(21, 73, -86, -64, .3, 0xaaa597);
      slab(21, 73, -26, -5, .3, s < 0 ? 0x9ea1a1 : 0xaaa597);
      slab(21, 46, -62, -28, .3, 0xb3ae9f);
      slab(48, 73, -62, -28, s > 0 ? 2.6 : .3, s > 0 ? 0xbdb8aa : 0x9b9789);
      for (let i = 0; i < 6; i++) box('dark', s * 33.5, 29.4, -58.5 + i * 5.4, 19, 1.5, 1.7, 0x6f7068);
      if (s > 0) box('dark', 60, 31.75, -44, 8.5, .12, 9, 0x2e3338);
      else for (const x of [36, 58]) box('dark', -x, 29.4, -15, 3, 1.6, 10, 0x4a4f52);
      box('glow', cx, 28, -1.8, 44, 0.32, 0.28, 0xffe2ad);
      box('glow', cx, 3.1, -1.9, 44, 0.3, 0.28, 0xffd488);
    }
    boxes(o.hall);
    // 중앙 홀의 청동 돔과 북쪽 반원 건물 (높이는 그림자로 추정)
    const G = 0x7f9b88, [dx, , dz] = V(0, 0, -50), [nx, , nz] = V(-2, 0, -109);
    A.frustum('stone', dx, 2.8, dz, 18.5, 18.5, 18.5, 18.5, 28.2, 32, o.ry, 0xd4cec2);
    A.frustum('stone', dx, 31, dz, 15.6, 15.6, 15.2, 15.2, 3.4, 32, o.ry, 0xe3ddd1);
    A.frustum('glass', dx, 34.4, dz, 11.6, 11.6, 11.6, 11.6, 3, 32, o.ry, 0x4e6272, 0, 0, false, false);
    for (let i = 0; i < 24; i++) {
      const t = i * Math.PI / 12;
      A.frustum('stone', dx + 12.2 * Math.cos(t), 34.4, dz + 12.2 * Math.sin(t), .5, .5, .45, .45, 3, 5, 0, 0xe6e0d4, 0, 0, false, false);
    }
    A.ringShell('stone', dx, 37.4, dz, 10.6, 13.4, 10.6, 13.2, .8, 32, 1, 0, 0xe8e2d6);
    A.dome('accent', dx, 38, dz, 11.4, 7.6, 11.4, 32, 6, G, { ribs: 12, ribBucket: 'accent', ribHex: 0x6d8a78, ribThick: .2 });
    A.frustum('accent', dx, 45.4, dz, .9, .9, .5, .5, 1.1, 8, 0, 0x6d8a78);
    A.frustum('stone', nx, -1, nz, 17.5, 17.5, 17.5, 17.5, 17.4, 32, o.ry, 0xd2ccc0);
    A.frustum('stone', nx, 16.4, nz, 18.2, 18.2, 18.2, 18.2, 1, 32, o.ry, 0xe3ddd1);
    A.frustum('accent', nx, 17.4, nz, 17, 17, .4, .4, 2.2, 32, o.ry, G);
    A.frustum('stone', nx - 10, 0, nz + 1, 4.6, 4.6, 4.6, 4.6, 22, 16, 0, 0xddd7cb);
    A.ringShell('stone', nx - 10, 22, nz + 1, 3.4, 4.9, 3.4, 4.9, .8, 16, 1, 0, 0xe8e2d6);
    for (let i = 0; i < 8; i++) {
      const lx = -21 + i * 6;
      box('stone', lx, 2.8, -0.6, 2, 0.7, 2.2, 0xe0dad0);
      box('stone', lx, 3.5, -0.6, 1.65, 19.6, 1.75, 0xdad4c8);
      box('stone', lx, 23.1, -0.6, 2.1, 0.6, 2.3, 0xe6e0d4);
      box('glow', lx, 3, 0.55, 1.15, 1.5, 0.24, 0xffd88c);
    }
    box('glow', 0, 23.45, 0.92, 52, 0.34, 0.28, 0xffe4b4);
    box('glow', 0, 29.85, 0.15, 54, 0.32, 0.28, 0xffe6ba);
    for (const s of [-1, 1]) {
      const gx = s * 67.5;
      box('stone', gx, SK, 48, 9.6, 1.6 - SK, 104, 0xc2bbb0);
      box('stone', gx + s * 3.1, 1.6, 48, 3.4, 8.6, 102, 0xd2ccc0);
      box('stone', gx + s * 1.3, 2.2, 46, 0.35, 6.2, 92, 0x626870);
      box('stone', gx, 10.2, 48, 10.4, 1.5, 104, 0xdfd9cd);
      box('stone', gx, 1.6, 98.8, 9.8, 8.6, 2.8, 0xd6d0c4);
      box('stone', gx, 11.7, 98.8, 10.6, 0.8, 3.4, 0xe4ded2);
      box('glow', gx, 1.9, 100.3, 7.6, 0.45, 0.25, 0xffd88c);
      box('glow', gx - s * 4.5, 10.05, 48, 0.28, 0.26, 96, 0xffd990);
      for (let lz = 2; lz <= 92; lz += 8.5) {
        box('stone', gx - s * 3.6, 1.6, lz, 1.15, 8.6, 1.15, 0xdcd6ca);
        box('glow', gx - s * 3, 1.85, lz, 0.55, 0.9, 0.55, 0xffd688);
      }
    }
    // 회랑이 꺾이는 곳마다 서 있는 둥근 탑 (양쪽 세 채씩)
    for (const s of [-1, 1]) for (const lz of [1, 51, 95]) {
      const [x, , z] = V(s * 67.5, 0, lz);
      A.frustum('stone', x, SK, z, 5.6, 5.6, 5.6, 5.6, 13.6 - SK, 20, o.ry, 0xd8d2c6);
      A.ringShell('stone', x, 13.6, z, 3.9, 6, 3.9, 6, 1.1, 20, 1, o.ry, 0xe8e2d6);
      A.frustum('accent', x, 13.6, z, 3.9, 3.9, 3.9, 3.9, .3, 20, o.ry, 0x8a8778);
    }
    const ty = o.towerY, [tx, , tz] = V(0, 0, pz.z);
    for (const [y0, r0, r1, h, seg, c] of [[0, 12.4, 12.2, ty + .7, 24, 0xc5beb0], [ty + 0.7, 11, 10.6, 0.75, 20, 0xd2ccc0], [ty + 1.45, 7.6, 7.2, 0.85, 16, 0xdcd6ca]]) {
      A.frustum('stone', tx, y0, tz, r0, r0, r1, r1, h, seg, 0, c);
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const f = k / 5, y0 = ty + 2.3 + k * 3.6, offX = s * (3.6 - f * 1.55 + f * f * 2.4), w = 2.25 - f * 0.6, d = 3.6 - f * 1.1;
        box('stone', offX, y0, pz.z, w, 3.68, d, k % 2 ? 0xd8d2c6 : 0xcfc9bc);
        box('metal', offX + s * (w * 0.52), y0 + 0.1, pz.z, 0.42, 3.5, d * 0.84, 0x6f5a38);
      }
      box('metal', s * 5.6, ty + 1.45, pz.z, 2, 3.2, 3.8, 0x5f4e34);
    }
    A.ringShell('metal', tx, ty + 14.4, tz, 2.6, 3.5, 2.6, 3.5, 1.6, 16, 1, 0, 0x9c7f46);
    A.frustum('metal', tx, ty + 2.3, tz, 0.78, 0.78, 0.24, 0.24, 21, 8, 0, 0x8a7040);
    A.ringShell('glow', tx, ty + 2.32, tz, 5.4, 6.1, 5.4, 6.1, 0.28, 16, 1, 0, 0xffe09c);
    A.ringShell('glow', tx, ty + 14.9, tz, 3.52, 3.74, 3.52, 3.74, 0.48, 16, 1, 0, 0xffe6a8);
    A.frustum('glow', tx, ty + 22.4, tz, 0.36, 0.36, 0.08, 0.08, 1.5, 8, 0, 0xfff0c4);
  }

  return buildWarMemorial;
};
