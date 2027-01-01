// Many storeyed stone pagoda of Daewonsa in Sancheong, a treasure, 5.5 m high.
// Two step base with a human figure standing at each corner of the upper step in place of a pillar and one
// guardian king on each face, eight body and roof stones, thick plain roof stones lifted a little at the
// corners, bells on the top roof, finial mostly lost; position 35.356076, 127.806840:
// dh.aks.ac.kr heritage wiki. The red brown tone of the iron rich stone, step sizes, the shape of the
// figures, angle (from the nearest building outline, OpenStreetMap ODbL) and the kerb are estimated.
import { createLeveled, addBox, addPolyFrustum, addTaperedBox, mulberry32 } from '../leveled-kit.mjs';
import { place, boxPts, tone, outEdges } from './timber.mjs';

export const F = { ry: -.367 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, seed: 66 });
  place(L, F, L => {
    const { b, d } = L, S = 0x937566, rng = mulberry32(4), v = (k = .1) => tone(S, 1 - k + rng() * k * 2);
    // Ground kerb and paving around the base.
    addBox(b, -2.5, 2.5, -1.6, .1, -2.5, 2.5, 0xa39c8e); for (const e of outEdges(-2.5, 2.5, -2.5, 2.5)) for (let i = 0; i < 4; i++) e.bar(b, i * 1.25 + .015, i * 1.25 + 1.235, -1.6, .17, -.34, .05 + rng() * .03, tone(0xaaa395, .92 + rng() * .16));
    let y = .1; const slab = (w, h, k = b, hex = v()) => { addBox(k, -w, w, y, y + h, -w, w, hex, 0, { bottom: true }); y += h; };
    // Lower base: plain step, lotus moulding, thin capstone.
    slab(1.34, .16); slab(1.16, .3); addTaperedBox(b, -1.16, 1.16, -1.16, 1.16, -1.02, 1.02, -1.02, 1.02, y, y + .12, v()); y += .12;
    for (const e of outEdges(-1.16, 1.16, -1.16, 1.16)) for (let i = 0; i < 8; i++) { const s = .04 + i * .28, p = (a, u, o) => e.p(s + a, y - .12 + u, o); d.pushQuad(0, p(.02, .005, .012), p(.26, .005, .012), p(.21, .1, -.1), p(.07, .1, -.1), tone(S, i % 2 ? 1.14 : .9)); }
    // Upper base: recessed core, four corner figures, a guardian on each face.
    const y1 = y, H = .74; addBox(b, -.72, .72, y1, y1 + H, -.72, .72, v(.05));
    for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = s * .77, z = q * .77, f = (u0, u1, r0, r1, n = 6, k = 1) => addPolyFrustum(b, { cx: x, cz: z, y0: y1 + u0, y1: y1 + u1, r0, r1, sides: n, hex: tone(S, k) });
      f(0, .26, .17, .14, 6, .94); f(.26, .5, .15, .12, 6, 1.03); f(.5, .56, .07, .07, 5, .9); f(.55, H, .1, .085, 7, 1.08);
      for (const a of [-1, 1]) addBox(d, x + s * .02 + a * .11 - .035, x + s * .02 + a * .11 + .035, y1 + .24, y1 + .47, z + q * .06 - .04, z + q * .06 + .04, tone(S, .98)); addBox(d, x - .1 + s * .05, x + .1 + s * .05, y1 + .28, y1 + .36, z - .1 + q * .05, z + .1 + q * .05, tone(S, 1.1)); }
    outEdges(-.72, .72, -.72, .72).forEach((e, i) => { const at = (o, q = 0) => e.p(.72 + q, 0, o), f = (k, q, o, u0, u1, r0, r1, n, t) => { const c = at(o, q); addPolyFrustum(k, { cx: c[0], cz: c[2], y0: y1 + u0, y1: y1 + u1, r0, r1, sides: n, hex: tone(S, t) }); };
      f(b, 0, .02, .1, .3, .14, .17, 7, 1.02); f(b, 0, .02, .3, .47, .17, .12, 7, 1.06); f(b, 0, .05, .47, .6, .075, .07, 7, 1.12); f(d, 0, .05, .59, .67, .1, .03, 7, .96);
      for (const s of [-1, 1]) { f(d, s * .08, .03, .01, .12, .06, .05, 5, .95); f(d, s * .19, .04, .26, .44, .045, .055, 5, 1.08); } f(d, i % 2 ? .25 : -.25, .05, .04, .66, .02, .016, 4, .9); f(d, 0, .035, .28, .32, .19, .185, 7, .88); });
    y = y1 + H; addTaperedBox(b, -.92, .92, -.92, .92, -1, 1, -1, 1, y, y + .06, v()); y += .06; slab(1, .1); slab(.62, .05);
    // Eight storeys, each a little smaller than the one below.
    for (let i = 0; i < 8; i++) {
      const t = i / 7, w = .5 - t * .22, h = i ? .2 - t * .055 : .3, R = .82 - t * .34, rh = .245 - t * .04, c = v(.07);
      addBox(b, -w, w, y, y + h, -w, w, c); for (const s of [-1, 1]) for (const e of outEdges(-w, w, -w, w)) { const m = s < 0 ? 0 : 2 * w - .07; e.bar(d, m, m + .07, y, y + h, 0, .014, tone(c, 1.1)); }
      y += h;
      for (let k = 0; k < 3; k++) { const q = w + (R - .1 - w) * (k + 1) / 3; addBox(b, -q, q, y + k * .022, y + (k + 1) * .022, -q, q, tone(c, .8 + k * .05), 0, { bottom: true }); } y += .066;
      const E = rh * .42, U = .05, top = w * .74, r = v(.08);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, pt = (q, z, u, lf) => { const x = q * z; return [x * Math.cos(a) + z * Math.sin(a), y + u + Math.abs(q) ** 2 * lf, -x * Math.sin(a) + z * Math.cos(a)]; };
        for (const [q0, q1] of [[-1, -.55], [-.55, .55], [.55, 1]]) { b.pushQuad(0, pt(q0, R, 0, U), pt(q1, R, 0, U), pt(q1, R, E, U), pt(q0, R, E, U), tone(r, 1.03)); b.pushQuad(0, pt(q0, R - .1, 0, 0), pt(q1, R - .1, 0, 0), pt(q1, R, 0, U), pt(q0, R, 0, U), tone(r, .78)); b.pushQuad(0, pt(q0, R, E, U), pt(q1, R, E, U), pt(q1, top, rh, 0), pt(q0, top, rh, 0), tone(r, k % 2 ? 1.07 : 1.13)); } }
      if (i === 7) for (const s of [-1, 1]) for (const q of [-1, 1]) { addBox(d, s * (R - .03) - .006, s * (R - .03) + .006, y - .1, y + .05, q * (R - .03) - .006, q * (R - .03) + .006, 0x3d3a36); addPolyFrustum(d, { cx: s * (R - .03), cz: q * (R - .03), y0: y - .2, y1: y - .09, r0: .045, r1: .028, sides: 6, hex: 0x6f6a4e }); }
      y += rh;
    }
    // What is left of the finial: base block and an upturned bowl.
    addBox(b, -.17, .17, y - .02, y + .12, -.17, .17, v()); addPolyFrustum(b, { cx: 0, cz: 0, y0: y + .12, y1: y + .24, r0: .15, r1: .08, sides: 8, hex: v() }); addPolyFrustum(b, { cx: 0, cz: 0, y0: y + .24, y1: y + .33, r0: .09, r1: .13, sides: 8, hex: v() });
  });
  return { L };
}
export const patch = {
  id: 'sancheong-daewonsa-pagoda', new: true, name: '산청 대원사 다층석탑', nameEn: 'Daewonsa Multi-Storey Stone Pagoda', gu: '경남 산청군', at: [35.356076, 127.8068396],
  poly: boxPts(F, -2.6, 2.6, -2.6, 2.6), dem: 361,
  meta: { r: 4, near: 600, coll: [{ pts: boxPts(F, -1.35, 1.35, -1.35, 1.35), h: 5.5 }] },
  notes: 'Two step base with human figures at the corners and guardian kings on the faces, eight storeys, 5.5 m high, bells on the top roof stone, position: https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%82%B0%EC%B2%AD_%EB%8C%80%EC%9B%90%EC%82%AC_%EB%8B%A4%EC%B8%B5%EC%84%9D%ED%83%91 . The stone tone, step sizes, carving shapes, angle and the kerb are estimated.',
  note: '산청 대원사 다층석탑이 실제 자리에 높이 5.5미터의 붉은빛 8층 돌탑으로 서고, 기단 모서리의 인물상과 사천왕상, 맨 위 지붕돌의 풍경까지 보입니다.',
};
