// What stands at a surveyed plaza, as plain boxes: roofs or gantries, their columns, islands, booths, lane heads. No three.js here.
// Measured (NGII HD road map): the lanes, which of them are Hi-Pass, place, width and kerbs of the islands.
// Estimated: the height and depth of the roof, the booths, columns, crash heads and colours, all after the usual expressway plaza.
// Box: { w, h, d, o, y, v, col, solid } with o across (right of the heading), v along it, y over the ground, its middle at (o, y, v).
const { max, min } = Math;
export const CLEAR = 5.2, ROOF = 1.1, DEEP = 14, BEAM = .7, WIDE = 12;
const NOSE = 13; // concrete ends this far from the booth line at most, the survey's kerb lines run on to where the lanes part
const C = { concrete: 0xb9bab6, roof: 0xe9ecef, blue: 0x1f6fb2, post: 0xc9cdd2, booth: 0xf1f3f5, glass: 0x2b3b48, yellow: 0xe2b21c, dark: 0x35383c, reader: 0xdfe4e8 };

// Lanes under one roof: a median wider than WIDE metres splits a plaza in two.
export function sections({ lanes, islands }) {
  const out = [[0]];
  for (let i = 1; i < lanes.length; i++) if (lanes[i].o - lanes[i - 1].o > WIDE + 3.4) out.push([i]); else out.at(-1).push(i);
  return out.map(L => {
    const a = lanes[L[0]].o - 1.8, b = lanes[L.at(-1)].o + 1.8, own = islands.filter(s => s.b > a - 4 && s.a < b + 4 && s.b - s.a <= WIDE), vs = L.map(i => lanes[i].v);
    return { L, a: min(a, ...own.map(s => s.a)) - .5, b: max(b, ...own.map(s => s.b)) + .5, own, v: (min(...vs) + max(...vs)) / 2, slant: max(...vs) - min(...vs), roofed: L.some(i => !lanes[i].hipass) };
  });
}

// ground(o, v): height of the ground there. Heights in the result are absolute in the same sense.
export function plazaBoxes(gate, ground) {
  const { lanes } = gate, out = [], heads = [];
  const box = (w, h, d, o, y, v, col, solid) => out.push({ w, h, d, o, y, v, col, solid });
  for (const s of sections(gate)) {
    const top = max(...s.L.flatMap(i => [-5, 0, 5].map(v => ground(lanes[i].o, lanes[i].v + v)))) + CLEAR, m = (s.a + s.b) / 2, w = s.b - s.a;
    const deep = (s.roofed ? DEEP : 1.2) + s.slant, rise = s.roofed ? ROOF : BEAM;
    box(w, rise, deep, m, top + rise / 2, s.v, s.roofed ? C.roof : C.post);
    if (s.roofed) for (const e of [-1, 1]) box(w, .6, .3, m, top + .3, s.v + e * (deep / 2 + .1), C.blue);
    for (const q of s.own) {
      const wide = q.b - q.a, o = (q.a + q.b) / 2, right = lanes.findIndex(l => l.o > o), beside = [lanes[right < 0 ? lanes.length - 1 : right - 1], lanes[right]].filter(Boolean), near = lanes[q.booths[0]] || lanes[s.L.find(i => lanes[i].o > o) ?? s.L.at(-1)], v0 = near.v, from = max(-q.back, v0 - NOSE), to = min(q.front, v0 + NOSE), g = ground(o, v0);
      if (to - from < 1) continue;
      // Kerbed concrete with a yellow crash head towards the traffic of either side.
      if (wide >= 1) for (let a = from; a < to - .01; a += (to - from) / 4) { const l = (to - from) / 4, u = a + l / 2, y = ground(o, u); box(wide - .1, .5, l, o, y - .03, u, C.concrete); }
      if (wide >= 1 && to - from > 8) for (const e of [-1, 1]) if (beside.some(l => l.dir === -e)) {
        const v = e < 0 ? from + .9 : to - .9, y = ground(o, v); box(min(wide - .3, 1.2), .95, 1.5, o, y + .55, v, C.yellow, true); box(min(wide - .3, 1.2) + .02, .22, 1.52, o, y + .62, v, C.dark);
      }
      const legs = s.roofed ? [-1, 1].map(e => v0 + e * min(4.6, (to - from) / 2 - .4)) : [s.v];
      for (const v of legs) { const y = ground(o, v), t = min(.6, max(.3, wide - .3)); box(t, top - y + .2, t, o, (top + .2 + y) / 2, v, C.post, true); }
      q.booths.forEach((i, k) => {
        if (wide < 1.1 || !s.roofed) return;
        const bw = min(1.5, wide - .5, q.booths.length > 1 ? wide / 2 - .2 : 9), side = lanes[i].o > o ? 1 : -1, bo = q.booths.length > 1 ? o + side * (wide / 2 - bw / 2 - .2) : o, v = lanes[i].v, y = ground(bo, v) + .2;
        if (bw < .8) return;
        box(bw, 2.35, 2.5, bo, y + 1.2, v, C.booth, true); box(bw + .04, .75, 2.1, bo, y + 1.55, v, C.glass); box(bw + .25, .12, 2.8, bo, y + 2.42, v, C.blue);
      });
      if (!q.booths.length && wide >= 1) { const y = ground(o, v0); box(.45, 1.5, .5, o, y + .95, v0, C.reader, true); }
    }
    for (const i of s.L) {
      const l = lanes[i], v = s.v - l.dir * (deep / 2 + .3);
      heads.push({ kind: l.hipass ? 1 : 2, o: l.o, v, y: top + (s.roofed ? .3 : rise / 2), dir: l.dir });
      if (l.hipass) box(.5, .28, .35, l.o, top - .16, s.v - l.dir * (deep / 2 - .8), C.reader);
    }
    for (const dir of [1, -1]) { const own = s.L.filter(i => lanes[i].dir === dir); if (own.length) heads.push({ kind: 0, o: (lanes[own[0]].o + lanes[own.at(-1)].o) / 2, v: s.v - dir * (deep / 2 + .3), y: top + rise + .8, dir, w: min(10, max(4.5, 3.4 * own.length)) }); }
  }
  return { boxes: out, heads };
}
