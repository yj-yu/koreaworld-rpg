// Goods stands of a covered market street (market-lanes.js): what stands in front of the shops of a Korean market.
//   A stand is a stepped display: three boards on stacked plastic crates, round baskets heaped with one kind of goods on the lowest, crates
//   and boxes tipped towards the aisle on the two behind, prices written by hand on cardboard, and bare LED bulbs on a bar over it. Two stands
//   make one shop, and a shop sells one line: vegetables, fruit, fish on ice, or dried goods. No awning: the street has a roof.
//   Shape, sizes, spacing, goods and prices are estimates (추정), nothing is surveyed and no shop is named.
//   They replace the row of carts that the street model (mangwon-street.glb) has on the side street: same mesh and material, no draw call.
//   The surface (goods, crates, cards) is drawn by market-arcade-look.js from two attributes:
//   aMkA [what, u, v, kind], aMkB [seed, half width, half height, light]: 5 heap, 6 crates under the boards, 7 basket side, 8 price card,
//   9 bulb, 10 board or box side, 11 metal. u, v are metres from the middle of the face.
// one stand: length along the street, depth, height of the three boards (m)
export const STAND = { len: 2.1, deep: .84, tiers: [.4, .6, .8] };
const SHOP = 6.6, WALL = 1.84; // metres of street front of one shop, middle of a stand from the edge of the roof
const MIX = [.4, .32, .14, .14]; // greens, fruit, fish, dried goods (추정)
const LINES = [[0, 1, 2, 3, 0, 5, 4, 6], [7, 8, 9, 10, 8, 7], [11, 11, 12, 11], [6, 4, 13, 5, 13]]; // kinds of goods of each line of shop
const hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// Where the shops with stands are: [x, z, ux, uz, side normal x, z, line, seed]. The aisle in the middle and the mouths of the side streets stay open.
export function standShops({ line, w = 8.4, open = [], stands = 0, mix = MIX }) {
  const out = [], at = [0], SIDE = w / 2 - WALL, [a, b, c] = mix;
  if (!stands) return out;
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.floor(at.at(-1) / SHOP), bends = line.map((p, i) => { const a = line[i - 1], b = line[i + 1]; return a && b ? Math.abs(Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]))) > .14 : false; }); // turns of more than 8 degrees
  for (let k = 0, i = 1; k < n; k++) {
    const s = (k + .5) * at.at(-1) / n, half = STAND.len + .1;
    while (i < line.length - 1 && at[i] < s) i++;
    // whole stands only: not at a side street, not across a bend
    if (open.some(o => Math.abs(o - s) < half + 2.4) || at.some((a, j) => bends[j] && Math.abs(a - s) < half - .6)) continue;
    const L = at[i] - at[i - 1], ux = (line[i][0] - line[i - 1][0]) / L, uz = (line[i][1] - line[i - 1][1]) / L, t = s - at[i - 1];
    for (const sd of [1, -1]) {
      const seed = hash(k * 2 + (sd > 0 ? 1 : 0));
      if (seed > stands || w < 6.6 && (hash(k * 11 + 5) < .5) === (sd > 0)) continue; // a narrow street has them on one side only
      const nx = -uz * sd, nz = ux * sd, q = hash(k * 5 + sd * 3 + 40);
      out.push([line[i - 1][0] + ux * t + nx * SIDE, line[i - 1][1] + uz * t + nz * SIDE, ux, uz, nx, nz, q < a ? 0 : q < a + b ? 1 : q < a + b + c ? 2 : 3, hash(k * 7 + sd)]);
    }
  }
  return out;
}
// Footprint of the two stands of a shop as a collision box: [x, z] of the four corners.
export function standFoot([x, z, ux, uz, nx, nz]) {
  const a = STAND.len + .04, b = STAND.deep / 2;
  return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => [x + ux * p + nx * q, z + uz * p + nz * q]);
}

// The triangles of all stands, metres from the origin O. ground(x, z): height of the street. far: the same stands, seen from
// 30 m or more: goods keep their place and colour, without basket sides, price cards, bulbs and bags.
export function standMesh(shops, ground, O, far = false) {
  const P = [], N = [], C = [], A = [], B = [], I = [];
  const CRATE = [[.045, .1, .21], [.2, .045, .035], [.05, .13, .065], [.3, .22, .07], [.27, .26, .24]], BASKET = [[.34, .04, .035], [.05, .13, .28], [.06, .2, .09], [.36, .26, .07], [.45, .45, .41]];
  const BOX = [[.34, .22, .115], [.3, .19, .1], [.62, .61, .57]], WOOD = [.33, .235, .135], METAL = [.24, .25, .25], FOAM = [.72, .73, .71];
  for (const shop of shops) {
    const [x0, z0, , , nx, nz, trade, seed] = shop, kinds = LINES[trade], foot = standFoot(shop).map(([x, z]) => ground(x, z)), y0 = Math.max(...foot), low = y0 - Math.min(...foot) + .06;
    let sd = seed; const rnd = () => (sd = hash(sd * 91.7 + 3.1));
    // u along the street, v towards the aisle (away from the shops), h up; u runs to the right seen from the aisle, on both sides.
    const ux = -nz, uz = nx;
    const vert = (u, h, v, n, col, a, b) => {
      P.push(x0 + ux * u - nx * v - O.x, y0 + h - O.y, z0 + uz * u - nz * v - O.z);
      const l = Math.hypot(...n) || 1; N.push((ux * n[0] - nx * n[2]) / l, n[1] / l, (uz * n[0] - nz * n[2]) / l);
      C.push(...col); A.push(...a); B.push(...b);
      return P.length / 3 - 1;
    };
    const tri = (a, b, c) => I.push(a, b, c);
    // q: four corners [u, h, v] counterclockwise seen from outside, starting lower left; uv: their metres on the face
    const quad = (q, n, col, what, kind, s, light, w, h) => {
      const uv = [[-w, -h], [w, -h], [w, h], [-w, h]], k = q.map((p, i) => vert(...p, n, col, [what, ...uv[i], kind], [s, w, h, light]));
      tri(k[0], k[1], k[2]); tri(k[0], k[2], k[3]);
    };
    const front = (u0, u1, h0, h1, v, col, what, light, s = seed) => quad([[u0, h0, v], [u1, h0, v], [u1, h1, v], [u0, h1, v]], [0, 0, 1], col, what, 0, s, light, (u1 - u0) / 2, (h1 - h0) / 2);
    const top = (u0, u1, h, v0, v1, col, what, light) => quad([[u0, h, v1], [u1, h, v1], [u1, h, v0], [u0, h, v0]], [0, 1, 0], col, what, 0, seed, light, (u1 - u0) / 2, (v1 - v0) / 2);
    const side = (u, s, v0, v1, h0, h1, col, what, light) => quad(s > 0 ? [[u, h0, v1], [u, h0, v0], [u, h1, v0], [u, h1, v1]] : [[u, h0, v0], [u, h0, v1], [u, h1, v1], [u, h1, v0]], [s, 0, 0], col, what, 0, seed, light, (v1 - v0) / 2, (h1 - h0) / 2);
    // three sided bar between two points
    const bar = (a, b, r, col, what, light) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = Math.abs(d[1]) > .1, ring = up ? [[-1, 0, -.6], [1, 0, -.6], [0, 0, 1]] : [[0, 1, -.6], [0, -1, -.6], [0, 0, 1]];
      for (let i = 0; i < 3; i++) {
        const p = ring[i], q = ring[(i + 1) % 3], n = p.map((v, k) => v + q[k]);
        const at = (e, g) => e.map((v, k) => v + g[k] * r), f = [at(a, q), at(a, p), at(b, p), at(b, q)];
        quad(f, n, col, what, 0, 0, light, r, .1);
      }
    };
    // a round basket with a heap in it, or a box tipped forward with goods in it; c: [u, h, v] of the middle of its foot
    const heap = (u, h, v, hw, hd, f, b, q, kind, col, s, up) => {
      const k = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, e]) => vert(u + a * hw, h + (e > 0 ? f : b), v + e * hd, [a * .5, 1, q + e * .4], col, [5, a * hw, e * hd, kind + 20], [s, hw, hd, 1]));
      const tip = vert(u, h + (f + b) / 2 + up, v, [0, 1, q], col, [5, 0, 0, kind + 20], [s, hw, hd, 1]);
      for (let i = 0; i < 4; i++) tri(k[i], k[(i + 1) % 4], tip);
    };
    const basket = (u, h, v, r, kind, col) => {
      if (far) { const s = rnd(); heap(u, h, v, r * .95, r * .95, .1, .1, 0, kind, col, s, kind === 0 ? .085 : .115); front(u - r, u + r, h, h + .1, v + r, col, 10, .85, s); return; }
      const s = rnd(), m = 6, lo = [], hi = [], hp = [], hh = kind === 0 ? .1 : .13;
      for (let i = 0; i <= m; i++) {
        const t = i / m * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t), l = (i - m / 2) * r;
        lo.push(vert(u + c * r * .8, h, v + z * r * .8, [c, .2, z], col, [7, l, -.05, 0], [s, r, .05, .75]));
        hi.push(vert(u + c * r, h + .1, v + z * r, [c, .2, z], col, [7, l, .05, 0], [s, r, .05, .95]));
        hp.push(vert(u + c * r * .97, h + .085, v + z * r * .97, [c * .8, 1, z * .8], [1, 1, 1], [5, c * r, z * r, kind], [s, r, 0, 1]));
      }
      const tip = vert(u, h + .085 + hh, v, [0, 1, 0], [1, 1, 1], [5, 0, 0, kind], [s, r, 0, 1]);
      for (let i = 0; i < m; i++) { tri(lo[i], hi[i], hi[i + 1]); tri(lo[i], hi[i + 1], lo[i + 1]); tri(hp[i], tip, hp[i + 1]); }
    };
    const crate = (u, h, v, w, d, kind, col) => {
      const s = rnd(), f = .1, b = .19, hw = w / 2, hd = d / 2, q = (b - f) / d;
      front(u - hw, u + hw, h, h + f, v + hd, col, 10, .85, s);
      if (!far) for (const e of [1, -1]) quad(e > 0 ? [[u + hw, h, v + hd], [u + hw, h, v - hd], [u + hw, h + b, v - hd], [u + hw, h + f, v + hd]] : [[u - hw, h, v - hd], [u - hw, h, v + hd], [u - hw, h + f, v + hd], [u - hw, h + b, v - hd]], [e, 0, 0], col, 10, 0, s, .8, hd, .07);
      heap(u, h, v, hw, hd, f, b, q, kind, col, s, .055);
    };
    const card = (u, h, v, w, t) => { const s = rnd(), lean = .05; if (far) return; quad([[u - w, h, v], [u + w, h, v], [u + w + t, h + w * 1.35, v - lean], [u - w + t, h + w * 1.35, v - lean]], [0, .3, 1], [1, 1, 1], 8, 0, s, 1, w, w * .68); };
    const [T0, T1, T2] = STAND.tiers, F = STAND.deep / 2, D = STAND.deep / 3, fish = trade === 2;
    for (const e of [-1, 1]) {
      const c = e * (STAND.len / 2 + .02), a = c - STAND.len / 2, b = c + STAND.len / 2, cc = CRATE[Math.floor(rnd() * 5)];
      front(a, b, -low, T0, F, cc, 6, .35, rnd());
      front(a, b, T0, T1, F - D, WOOD, 10, .5); front(a, b, T1, T2, F - 2 * D, WOOD, 10, .6);
      top(a, b, T0, F - D, F, WOOD, 10, .9); top(a, b, T1, F - 2 * D, F - D, WOOD, 10, .9); top(a, b, T2, -F, F - 2 * D, WOOD, 10, .9);
      quad([[b, -low, -F], [a, -low, -F], [a, T2, -F], [b, T2, -F]], [0, 0, -1], cc, 6, 0, rnd(), .1, STAND.len / 2, (T2 + low) / 2);
      const s = e > 0 ? b : a; // the two stands touch, only the outer end is seen
      side(s, e, F - D, F, -low, T0, cc, 6, .3); side(s, e, F - 2 * D, F - D, -low, T1, cc, 6, .3); side(s, e, -F, F - 2 * D, -low, T2, cc, 6, .3);
      // lowest board: round baskets, the fishmonger has foam boxes of ice on all three
      if (fish) for (let i = 0; i < 4; i++) crate(a + .265 + i * .523, T0, F - D / 2 + .02, .49, .3, kinds[Math.floor(rnd() * kinds.length)], FOAM);
      else for (let i = 0; i < 5; i++) basket(a + .21 + i * .42, T0, F - D / 2 + (rnd() - .5) * .03, .165 + rnd() * .025, kinds[Math.floor(rnd() * kinds.length)], BASKET[Math.floor(rnd() * 5)]);
      for (const [h, v] of [[T1, F - 1.5 * D], [T2, F - 2.5 * D]]) {
        const n = rnd() < .5 ? 4 : 5, w = STAND.len / n;
        for (let i = 0; i < n; i++) crate(a + (i + .5) * w, h, v, w - .03, D, kinds[Math.floor(rnd() * kinds.length)], fish ? FOAM : rnd() < .45 ? CRATE[Math.floor(rnd() * 5)] : BOX[Math.floor(rnd() * 3)]);
        for (let i = 0; i < n; i++) if (rnd() < .6) card(a + (i + .5) * w + (rnd() - .5) * .1, h + .16, v - .04, .085 + rnd() * .025, (rnd() - .5) * .03);
      }
      for (let i = 0; i < 5; i++) if (rnd() < .7) card(a + .21 + i * .42 + (rnd() - .5) * .08, T0 + .15, F - D + .05, .085 + rnd() * .02, (rnd() - .5) * .03);
    }
    // two posts, the bar and bare bulbs on short cables, a bundle of plastic bags
    const w = STAND.len - .1, y = 2.12;
    for (const u of [-w, w]) bar([u, -low, -F + .03], [u, y, -F + .03], .016, METAL, 11, .5);
    bar([-w, y, -F + .03], [w, y, -F + .03], .014, METAL, 11, .8);
    if (far) continue;
    for (const u of [-1.05, 1.05]) {
      const v = -F + .1, h = y - .2, r = .034;
      bar([u, h + .05, v], [u, y, v], .005, [.03, .03, .03], 11, .2);
      const add = (x, y, z) => vert(u + x, h + y, v + z, [x, y * .8, z], [.75, .75, .72], [9, 0, 0, 0], [0, r, r, 1]), m = 5, up = [], dn = [], neck = add(0, .055, 0), foot = add(0, -.036, 0);
      for (let i = 0; i <= m; i++) { const t = -i / m * 2 * Math.PI, c = Math.cos(t) * r, z = Math.sin(t) * r; up.push(add(c * .8, .02, z * .8)); dn.push(add(c, -.012, z)); }
      for (let i = 0; i < m; i++) { tri(up[i], up[i + 1], neck); tri(dn[i], dn[i + 1], up[i + 1]); tri(dn[i], up[i + 1], up[i]); tri(dn[i], foot, dn[i + 1]); }
    }
    const bu = (rnd() - .5) * 1.6; for (const e of [-1, 1]) quad([[bu - e * .09, y - .42, -F + .07], [bu + e * .09, y - .42, -F + .07], [bu + e * .05, y, -F + .05], [bu - e * .05, y, -F + .05]], [0, 0, e], rnd() < .5 ? [.02, .02, .025] : [.6, .61, .6], 10, 0, 0, .7, .08, .2);
  }
  return { position: new Float32Array(P), normal: new Float32Array(N), color: new Float32Array(C), aMkA: new Float32Array(A), aMkB: new Float32Array(B), index: I };
}

// Raised roofs over the crossings of the covered streets: a flat pyramid on eight sides, a steel band round it. list: [x, z, radius, blue], from CROSSINGS.
// One fan of triangles for each face of the sheet, above and below, so the same mesh and material as the stands. Height by eye (추정).
export function canopyMesh(list, ground, O, eave = 6.6) {
  const P = [], N = [], C = [], A = [], B = [], I = [], n = 8, tan = Math.tan(Math.PI / n), MILK = [.6, .64, .65], BLUE = [.33, .47, .6], STEEL = [.16, .175, .175];
  const vert = (p, m, c, a, b) => { P.push(p[0] - O.x, p[1] - O.y, p[2] - O.z); N.push(...m); C.push(...c); A.push(...a); B.push(...b); return P.length / 3 - 1; };
  for (const [x, z, r, blue] of list) {
    const y = ground(x, z) + eave, top = y + .45 + r * .2, col = blue ? BLUE : MILK, R = r / Math.cos(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const [a, b, m] = [i, i + 1, i + .5].map(k => (k + .5) / n * 2 * Math.PI), at = (t, q, h) => [x + Math.cos(t) * q, h, z + Math.sin(t) * q], w = r * tan, rise = top - y - .45, l = Math.hypot(rise, r);
      const nr = [Math.cos(m) * rise / l, r / l, Math.sin(m) * rise / l];
      for (const s of [1, -1]) {
        const m1 = nr.map(v => v * s), tip = vert(at(m, 0, top), m1, col, [12, 0, 0, 0], [0, tan, r, s > 0 ? 0 : 1]);
        const e = vert(at(a, R, y + .45), m1, col, [12, -w, r, 0], [0, tan, r, s > 0 ? 0 : 1]), f = vert(at(b, R, y + .45), m1, col, [12, w, r, 0], [0, tan, r, s > 0 ? 0 : 1]);
        s > 0 ? I.push(tip, f, e) : I.push(tip, e, f);
        // the band
        const c = [Math.cos(m) * s, 0, Math.sin(m) * s], q = [at(a, R + s * .03, y), at(b, R + s * .03, y), at(b, R + s * .03, y + .5), at(a, R + s * .03, y + .5)].map((p, j) => vert(p, c, STEEL, [11, 0, 0, 0], [0, w, .25, 0]));
        s > 0 ? I.push(q[0], q[2], q[1], q[0], q[3], q[2]) : I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    }
  }
  return { position: new Float32Array(P), normal: new Float32Array(N), color: new Float32Array(C), aMkA: new Float32Array(A), aMkB: new Float32Array(B), index: I };
}
// Several of these meshes as one
export function joinMeshes(list) {
  const out = {}; for (const k of ['position', 'normal', 'color', 'aMkA', 'aMkB']) { out[k] = new Float32Array(list.reduce((s, m) => s + m[k].length, 0)); let o = 0; for (const m of list) { out[k].set(m[k], o); o += m[k].length; } }
  out.index = []; let v = 0; for (const m of list) { for (const i of m.index) out.index.push(i + v); v += m.position.length / 3; } return out;
}

export const STAND_GLSL = `
vec3 mkHeap(vec2 p, float k, float sd) {
  // goods in rows, one kind: size of a piece (m) and its two tones
  vec2 z = vec2(.075); vec3 a, b; float tip = 0.;
  if (k < .5) { z = vec2(.03, .17); a = vec3(.025, .10, .012); b = vec3(.09, .23, .03); tip = 1.; }          // leaf greens in bundles
  else if (k < 1.5) { z = vec2(.045, .19); a = vec3(.03, .115, .02); b = vec3(.08, .2, .035); }              // cucumbers
  else if (k < 2.5) { z = vec2(.09, .24); a = vec3(.62, .63, .52); b = vec3(.7, .7, .6); tip = -1.; }        // white radish
  else if (k < 3.5) { z = vec2(.055, .18); a = vec3(.5, .13, .012); b = vec3(.58, .19, .02); }               // carrots
  else if (k < 4.5) { z = vec2(.06); a = vec3(.42, .22, .075); b = vec3(.62, .5, .34); }                     // onions, garlic
  else if (k < 5.5) { z = vec2(.08, .07); a = vec3(.33, .2, .09); b = vec3(.45, .3, .15); }                  // potatoes
  else if (k < 6.5) { z = vec2(.022, .09); a = vec3(.33, .018, .01); b = vec3(.5, .045, .015); }             // red chillies
  else if (k < 7.5) { z = vec2(.088); a = vec3(.33, .02, .018); b = vec3(.55, .13, .05); }                   // apples
  else if (k < 8.5) { z = vec2(.065); a = vec3(.66, .21, .01); b = vec3(.74, .3, .02); }                     // tangerines
  else if (k < 9.5) { z = vec2(.105); a = vec3(.5, .33, .1); b = vec3(.58, .42, .17); }                      // pears
  else if (k < 10.5) { z = vec2(.036); a = vec3(.45, .015, .015); b = vec3(.6, .05, .03); }                  // strawberries
  else if (k < 11.5) { z = vec2(.075, .25); a = vec3(.13, .16, .19); b = vec3(.5, .53, .55); }               // fish
  else if (k < 12.5) { z = vec2(.045, .035); a = vec3(.08, .075, .07); b = vec3(.3, .27, .22); }             // shellfish
  else { z = vec2(.016); a = vec3(.3, .16, .06); b = vec3(.5, .36, .18); }                                   // beans, dried anchovies
  vec2 q = p / z + sd * 7.; float row = floor(q.x); q.y += .5 * mod(row, 2.) + .3 * mkH(vec2(row, sd));
  vec2 i = floor(q), f = fract(q) - .5; float h = mkH(i + sd * 31.);
  f += (vec2(h, mkH(i + 7.7)) - .5) * .16;
  float r2 = dot(f, f) * 3.6, dome = sqrt(max(0., 1. - r2)), px = max(fwidth(p.x), fwidth(p.y)) / min(z.x, z.y);
  vec3 c = mix(a, b, h);
  if (tip > .5) c = mix(c, vec3(.5, .55, .32), smoothstep(.22, .45, f.y));
  if (tip < -.5) c = mix(c, vec3(.08, .2, .03), smoothstep(.2, .4, -f.y));
  if (k > 10.5 && k < 11.5) c = mix(a, b, smoothstep(-.15, .3, f.x)) + .1 * step(.75, mkH(floor(p / .012)));
  float hi = smoothstep(.12, .0, length(f - vec2(-.14, .16)));
  vec3 near = c * (.16 + .95 * dome) + .1 * hi * dome;
  vec3 ice = vec3(.6, .66, .7) * (.75 + .3 * mkH(floor(p / .014)));
  if (k > 10.5 && k < 12.5) near = mix(ice, near, smoothstep(.98, .8, r2));
  return mix(near, mix(a, b, .5) * .78, smoothstep(.35, 1.1, px));
}
float mkInk(float d, float w, float px) { return 1. - smoothstep(w - px, w + px, d); }
// a price written with a marker: one figure and three noughts, the name of the goods as a scribble above
float mkPrice(vec2 p, float sd, float px) {
  float n = 4., ink = 0.;
  vec2 q = vec2(p.x + (n * .5) * .031, p.y + .018 + .1 * p.x * (fract(sd * 7.) - .5)); float c = floor(q.x / .031);
  vec2 f = vec2(fract(q.x / .031) - .5, q.y / .031); f.x += .25 * f.y * (fract(sd * 13.) - .3);
  float w = .085, e = px / .031, h = fract(sd * 23.);
  if (c > .5 && c < n - .5) ink = mkInk(abs(length(f * vec2(1.25, .85)) - .33), w, e);
  else if (c > -.5 && c < .5) {
    if (h < .3) ink = mkInk(abs(f.x + .05), w, e) * step(abs(f.y), .5);
    else {
      vec2 u = f - vec2(-.05, .22), l = f - vec2(-.05, -.2);
      float up = mkInk(abs(length(u) - .22), w, e) * (h < .65 ? step(-.05, u.x + u.y * .6) : step(u.x, .02)), lo = mkInk(abs(length(l) - .24), w, e) * step(-.1, l.x);
      ink = max(up, lo);
      if (h >= .65) ink = max(ink, mkInk(abs(f.y - .45), w, e) * step(abs(f.x), .3));
    }
  }
  vec2 g = vec2(p.x + .05, p.y - .03); float k = floor(g.x / .02);
  vec2 t = vec2(fract(g.x / .02) - .5, g.y / .02);
  if (k > -.5 && k < 3. + 2. * fract(sd * 5.)) {
    float a = mkH(vec2(k, sd * 40.)), b = mkH(vec2(k, sd * 60.));
    ink = max(ink, mkInk(min(abs(t.y - .4 * (a - .5)), abs(t.x - .5 * (b - .5))), .09, px / .02) * step(abs(t.x), .4) * step(abs(t.y), .45));
    ink = max(ink, mkInk(abs(length(t - vec2(a - .5, b - .5) * .4) - .17), .08, px / .02));
  }
  return ink;
}
vec3 mkStand(float code, vec3 base, vec4 A, vec4 B) {
  vec2 p = A.yz; float sd = B.x, px = max(fwidth(p.x), fwidth(p.y));
  if (code > 11.5) { // roof over a crossing (canopyMesh): milky sheets between steel ribs and rings, p: metres across from the middle of the sector and out from the top
    float hip = p.y * B.y - abs(p.x), ring = abs(fract(p.y / 1.3) - .5) * 1.3, bar = abs(fract(p.x / 1.1 + .5) - .5) * 1.1;
    float rib = max(max(1. - smoothstep(.05 - px, .06 + px, hip), 1. - smoothstep(.022 - px, .026 + px, .65 - ring)), .7 * (1. - smoothstep(.012 - px, .016 + px, bar)));
    return mix(base * (.84 + .2 * mkN(p * vec2(1.4, 3.))), vec3(.12, .13, .13), rib);
  }
  if (code < 5.5) {
    float box = step(19.5, A.w), k = A.w - 20. * box;
    if (box < .5) return mkHeap(p, k, sd) * mix(.45, 1., smoothstep(0., .035, B.y - length(p)));
    vec2 e = B.yz - abs(p); float d = min(e.x, e.y);
    return mix(base * 1.1, mkHeap(p, k, sd) * smoothstep(.0, .05, d - .008), smoothstep(.012 - px, .014 + px, d));
  }
  if (code < 6.5) {
    // stacked market crates 50 x 30 cm, slotted sides, a shadow between them
    vec2 q = p + B.yz; float row = floor(q.y / .27); q.x += .12 * mkH(vec2(row, sd * 9.));
    vec2 id = vec2(floor(q.x / .52), row), f = vec2(fract(q.x / .52) * .52, fract(q.y / .27) * .27); float h = mkH(id + sd * 17.);
    vec3 c = mix(base, h < .3 ? vec3(.3, .29, .27) : h < .45 ? vec3(.05, .16, .07) : h < .6 ? vec3(.28, .18, .09) : base, .85) * (.75 + .4 * mkH(id + 3.));
    float slot = step(.045, f.y) * step(f.y, .2) * smoothstep(.007, .012, abs(fract(f.y / .042) - .5) * .042) * step(.03, f.x) * step(f.x, .49) * step(.06, abs(f.x - .26));
    slot = mix(slot, .45, smoothstep(.006, .02, px));
    c *= 1. - .72 * slot; c *= 1. - .8 * (1. - smoothstep(.004, .01 + px, min(min(f.x, .52 - f.x), .27 - f.y)));
    return c * mix(.45, 1., smoothstep(0., .3, q.y)) * (.85 + .25 * mkN(q * 9.));
  }
  if (code < 7.5) { // woven plastic
    float s = smoothstep(.2, .3, abs(fract(p.x / .024) - .5)) * step(p.y, .032);
    return base * (1. - .5 * mix(s, .5, smoothstep(.006, .02, px))) * (.8 + 2. * (p.y + .05));
  }
  if (code < 8.5) {
    float h = fract(sd * 17.); vec3 c = h < .5 ? vec3(.4, .27, .145) : h < .8 ? vec3(.78, .77, .7) : vec3(.8, .62, .08);
    c *= .9 + .16 * mkN(p * vec2(30., 160.)) ;
    float ink = mkPrice(p * .095 / B.y, sd, px * .095 / B.y);
    return mix(c, fract(sd * 29.) < .35 ? vec3(.42, .015, .015) : vec3(.02, .02, .03), ink * .95);
  }
  if (code < 9.5) return base;
  return base * (.82 + .3 * mkN(p * vec2(5., 60.)));
}
`;
