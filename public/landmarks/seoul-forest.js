// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, seoul-forest ([JS-DIET-8] 스펙,호안/수면 공용화)

import { make as shapes } from './shapes.js';

export const make = lib => {
  const { UV_METRIC, WATER_UV, SEOUL_FOREST_SPEC } = lib, { orientedQuad, poolRim, flatPoly } = shapes(lib);

  function buildFootbridge(A, br, segs, yAt, under, withLamps = true, extra = 0) {
    const [ax, az] = br.a, [bx, bz] = br.b;
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    const nx = -dz, nz = dx, hw = br.w / 2;
    const posts = segs * 2, N = posts * 2, ry = Math.atan2(dx, dz);
    // Leave paths 108, 21 and 25 through the low boardwalk open.
    const gate = i => br.prof && [10, 25, 37].includes(i);
    // Seven more rail bays on each bank. Skew the west landing back to path 10_4 #26.
    const at = (t, s, y) => {
      // The low bridge axis is shifted 18 cm toward the centre of path 26.
      if (br.prof) s -= 0.18;
      if (t < 0 && extra) {
        // A flared landing leaves room for the original right-angle turn.
        const f = 0.5 + s / br.w;
        s += 8.56 * Math.max(-1, Math.min(0, (t * posts + f) / (2 + 4 * f)));
      }
      return [ax + dx * L * t + nx * s, y, az + dz * L * t + nz * s];
    };
    const wood = A.b.accent, fas = A.b.stone, und = A.b.dark;
    const [fr, fg, fb] = A.rgb(0xb3b0a8, 1.0), [ur, ug, ub] = A.rgb(0x3a3936, 1.0);
    const uStep = L / N / UV_METRIC;
    for (let i = -2 * extra; i < N + 2 * extra; i++) {
      const t0 = i / N, t1 = (i + 1) / N, y0 = yAt(t0), y1 = yAt(t1);
      const [r, gr, bl] = A.rgb(0x8d6a48, i % 2 ? 0.9 : 1.0);
      orientedQuad(wood, at(t0, -hw, y0), at(t1, -hw, y1), at(t1, hw, y1), at(t0, hw, y0), [0, 1, 0], r, gr, bl, uStep, br.w / UV_METRIC);
      for (const s of [-1, 1]) {
        orientedQuad(fas, at(t0, s * hw, y0), at(t1, s * hw, y1), at(t1, s * hw, y1 - 0.62), at(t0, s * hw, y0 - 0.62), [nx * s, 0, nz * s], fr, fg, fb, uStep, 0.12);
      }
      if (under) orientedQuad(und, at(t0, -hw, y0 - 0.62), at(t1, -hw, y1 - 0.62), at(t1, hw, y1 - 0.62), at(t0, hw, y0 - 0.62), [0, -1, 0], ur, ug, ub);
    }
    const plat = [], rails = [];
    const corner = (t, w) => { const [x, , z] = at(t, w); return [x, z]; };
    for (const t of [-extra / posts, 1 + extra / posts]) {
      const y = yAt(t), s = t > 0 ? 1 : -1;
      orientedQuad(fas, at(t, -hw, y), at(t, hw, y), at(t, hw, y - 0.62), at(t, -hw, y - 0.62), [s * dx, 0, s * dz], fr, fg, fb);
    }
    for (const s of [-1, 1]) {
      const side = s * (hw - 0.06);
      for (let i = -extra; i <= posts + extra; i++) {
        const t0 = i / posts, ya = yAt(t0), p = at(t0, side, ya);
        if (!gate(i)) A.beam('metal', p[0], ya - 0.03, p[2], p[0], ya + 1.1, p[2], 0.045, 0x5b636c);
        if (i === posts + extra) break;
        const t1 = (i + 1) / posts, yb = yAt(t1);
        if (s < 0) {
          const g = (yb - ya) * posts / L;
          plat.push({pts: [corner(t0, -hw), corner(t0, hw), corner(t1, hw), corner(t1, -hw)],
            slope: [ya, g * dz, -p[2], g * dx, -p[0]]});
        }
        if (gate(i) || gate(i + 1)) continue;
        // Each guard follows the deck slope and the skew of the west approach.
        const a = side - 0.04, b = side + 0.04;
        rails.push([[corner(t0, a), corner(t0, b), corner(t1, b), corner(t1, a)],
          Math.min(ya, yb) - 0.24, Math.max(ya, yb) + 1.15]);
        for (const [b, dy, th, c] of [['accent', 1.12, 0.055, 0x7a5a3c], ['metal', 0.55, 0.02, 0x6d757e], ['glow', 1.06, 0.018, 0xfff0d2]]) {
          A.beam(b, ...at(t0, side, ya + dy), ...at(t1, side, yb + dy), th, c);
        }
      }
    }
    const lamps = withLamps ? Math.max(1, Math.round(L / 18)) : -1;
    for (let i = 0; i <= lamps; i++) {
      const t = Math.min(0.97, Math.max(0.03, i / lamps)), s = i % 2 ? 1 : -1, y = yAt(t), p = at(t, s * (hw - 0.1), y);
      A.frustum('metal', p[0], y - 0.3, p[2], 0.09, 0.09, 0.06, 0.06, 4.5, 8, 0, 0x3c4248, 0, 0, true, false);
      const q = at(t, s * (hw - 0.35), y + 4.15);
      A.beam('metal', p[0], y + 4.2, p[2], q[0], q[1], q[2], 0.04, 0x3c4248);
      A.box('glow', q[0], q[1] - 0.22, q[2], 0.34, 0.22, 0.34, ry, 0xffe2b0, 0, 0, true);
    }
    return { at, L, dx, dz, nx, nz, hw, plat, rails, ry };
  }

  function buildSeoulForest(A) {
    const o = SEOUL_FOREST_SPEC;
    flatPoly(A, 'glass', o.lake, o.lakeTri, o.waterY, 0x48686c, WATER_UV);
    poolRim(A, o.lake, o.floorY, o.waterY + o.rimTop, o.rimW, 0x8f8a80, 0xcfc9bd, 0xb4aea2, 0.2);
    const p1 = o.b1.prof, n1 = p1.length - 1;
    const y1 = t => { const f = t * n1, i = Math.min(n1 - 1, Math.floor(f)); return p1[i] + (p1[i + 1] - p1[i]) * (f - i) + 0.18 - 0.17 * Math.max(0, 1 - f); };
    const B1 = buildFootbridge(A, o.b1, n1, y1, true);
    // Water-shelter crossing, distinct from the ecological forest overlook.
    // Approach grades and steel sections are estimated. Landings follow the 10 m terrain.
    const c2 = o.b2, y2 = t => 0.19 + (t < 0 ? c2.y0 + 0.8 * t : t > 1 ? c2.y1 - 6.24 * (t - 1)
      : c2.y0 + (c2.y1 - c2.y0) * t + c2.rise * Math.sin(Math.PI * t));
    const B2 = buildFootbridge(A, c2, c2.segs, y2, true, false, 7);
    for (let i = 0; i <= c2.segs; i++) {
      const t0 = i / c2.segs, y = y2(t0), ya = y + c2.arch * Math.sin(Math.PI * t0);
      A.box('metal', ...B2.at(t0, 0, y - 0.76), c2.w + 0.9, 0.32, 0.25, B2.ry, 0x7d868f, 0, 0, true);
      for (const s of [-1, 1]) {
        const outer = s * (B2.hw + 0.3), p = B2.at(t0, outer, y - 0.54);
        if (!i || i === c2.segs) A.box('metal', ...p, 0.44, 0.84, 0.18, B2.ry, 0xb8c0c8);
        else A.beam('metal', ...p, p[0], ya, p[2], 0.03, 0xb8c0c8);
        if (i === c2.segs) continue;
        const t1 = (i + 1) / c2.segs, yb = y2(t1) + c2.arch * Math.sin(Math.PI * t1);
        A.beam('metal', ...B2.at(t0, outer, ya), ...B2.at(t1, outer, yb), 0.2, 0xe9edf1);
        A.beam('glow', ...B2.at(t0, outer, ya - 0.22), ...B2.at(t1, outer, yb - 0.22), 0.03, 0xd8ecff);
        A.beam('metal', ...B2.at(t0, s * (B2.hw - 0.3), y - 0.85), ...B2.at(t1, s * (B2.hw - 0.3), y2(t1) - 0.85), 0.24, 0x7d868f);
      }
    }
    for (const t of [0, 1]) {
      A.box('stone', ...B1.at(t, 0, y1(t) - 1.2), o.b1.w + 0.9, 1.15, 1.4, B1.ry, 0xc4beb2);
      A.box('stone', ...B2.at(t, 0, o.floorY - 0.3), c2.w + 1.6, y2(t) - o.floorY - 0.32, 2.4, B2.ry, 0xbdb7ab);
    }
    // Carry the flared landing and the east ramp between the shore and abutments.
    for (const t of [-0.125, 1.125]) for (const s of [-1, 1])
      A.box('stone', ...B2.at(t, s * 1.6, o.floorY), 0.54, y2(t) - o.floorY - 0.52, 0.54, B2.ry, 0x9c9892);
    return { plat: [...B1.plat, ...B2.plat], rails: [...B1.rails, ...B2.rails] };
  }

  return buildSeoulForest;
};
