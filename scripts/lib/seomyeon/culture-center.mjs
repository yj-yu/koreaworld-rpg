// Busan Cultural Center, Daeyeon-dong (grand theatre 1988, whole site 1993): three halls around a raised court.
// Facts: design contest 1982; grand theatre 1988, complete 1993; the medium and small theatres sit like guest houses
//   beside the grand theatre; old-house eaves and rafters on a colonnade with girders; concrete roofs with a tile pattern;
//   granite walls. https://www.theapro.kr/eng/korea/directory_view.asp?idx=6398
//   Seats 1,417 and 783. https://www.ktriptips.com/kor/culture/129725
// Plan: OpenStreetMap outlines (5,593, 3,025 and 2,067 m2); the map gives 26 m for the grand theatre and 11 m for the others.
// Estimated: which outline is which small hall, eave heights, column spacing, steps, colours, lit panes.
import { createLeveled, GLASS, GLOW, ribbon, slab, walls } from '../leveled-kit.mjs';
import { blend, doors, hash, steps } from './common.mjs';
import { frame, lip, skirtRoof } from './frame.mjs';

const STONE = 0xc9c1b1, STONE2 = 0xb5ac9b, BASE = 0x948d80, CONC = 0xd0cabc, TILE = 0x6d6d69, RIB = 0x595954, GLS = 0x40535d, STEEL = 0x6b6f6e;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .02 }, emissive: [1, .85, .6] }), { b, d } = L;
  // Local z runs north-east, from the grand theatre across the court. Origin: middle of the site.
  const F = frame(223.9, 0, 0), S = ([x0, x1, z0, z1]) => [x0 + 38, x1 + 38, z0, z1], { ring, box, P } = F;
  const hall = (r0, { base, eave, wallTop = eave - .3, bay, back = 2.6, tiers, skip = [], glass = [2], over = 2.8, top = eave + 3.4, inset = 3.4, seed, low = -9 }) => {
    const r = S(r0), [x0, x1, z0, z1] = r, inner = [x0 + back, x1 - back, z0 + back, z1 - back];
    // Stylobate, columns and girder.
    walls(ring(...r), (e, i) => {
      e.quad(b, 0, e.len, low, base, .7, BASE); if (skip.includes(i)) return;
      slab(b, [e.p(-.7, 0, .7), e.p(e.len + .7, 0, .7), e.p(e.len + .7, 0, -back), e.p(-.7, 0, -back)].map(p => [p[0], p[2]]), base, STONE2);
      const n = Math.max(2, Math.round((e.len - 1.2) / bay)), w = (e.len - 1.2) / n;
      for (let k = 0; k <= n; k++) { const s = .6 + k * w; if (k < n) { e.bar(b, s - .55, s + .55, base, eave - 1.5, -1.1, 0, STONE); e.quad(b, s - .55, s + .55, base, eave - 1.5, -1.1, STONE); e.quad(d, s - .62, s + .62, base, base + .5, .05, STONE2); e.bar(d, s - .95, s + .95, eave - 2.1, eave - 1.5, -.6, .2, CONC); } }
      lip(b, e, 0, e.len, eave - 1.5, eave - .45, .1, CONC, -1.15); e.quad(b, 0, e.len, eave - 1.5, eave - .45, -1.15, CONC);
      e.quad(d, 0, e.len, eave - 1.06, eave - .96, .12, STONE2);
    });
    // Walls behind the colonnade: granite with tall slits, or glazed foyers.
    walls(ring(...inner), (e, i) => {
      if (skip.includes(i)) return;
      const n = Math.max(2, Math.round(e.len / bay)), w = e.len / n, H = (eave - .4 - base) / tiers;
      if (glass.includes(i)) for (let t = 0; t < tiers; t++) { const y = base + t * H;
        e.quad(b, 0, e.len, y + H - .9, y + H, .05, STONE);
        for (let k = 0; k < n; k++) { const on = hash(seed, i, k, t) < .42; e.quad(b, k * w, (k + 1) * w, y, y + H - .9, 0, on ? 0x75868c : blend(GLS, 0x6e838c, hash(k, t, seed) * .5), on ? GLOW : GLASS); for (const u of [.33, .66]) e.quad(d, (k + u) * w - .06, (k + u) * w + .06, y, y + H - .9, .07, STEEL); e.quad(b, k * w - .4, k * w + .4, y, y + H - .9, .08, STONE); } e.quad(d, 0, e.len, y + 2.6, y + 2.75, .06, STEEL); }
      else { e.quad(b, 0, e.len, base, eave - .4, 0, STONE);
        for (let k = 0; k < n; k++) for (let t = 0; t < tiers; t++) { const y = base + t * H + 1.1, on = hash(seed, i, k, t) < .18; if (hash(k, seed, i) < .2) continue; e.quad(b, (k + .32) * w, (k + .68) * w, y, y + H - 2.2, .03, on ? 0x75868c : GLS, on ? GLOW : GLASS); lip(d, e, (k + .28) * w, (k + .72) * w, y - .2, y, .2, CONC); e.quad(d, (k + .5) * w - .05, (k + .5) * w + .05, y, y + H - 2.2, .06, STEEL); }
        for (let y = base + 1.2; y < eave - 1; y += 2.4) e.quad(d, 0, e.len, y, y + .05, .015, STONE2); }
    });
    const I = skirtRoof(L, F, r, { over, inset, eave: eave + .15, top, lift: .75, thick: .6, tile: TILE, edgeHex: CONC, soffit: 0xa39d90, rib: 1.9, ribHex: RIB, rafter: 2.4, rafterHex: 0xc2bcae, n: 6, m: 2 });
    const q = ring(I[0][0], I[1][0], I[0][1], I[2][1]);
    walls(q, e => e.bar(b, 0, e.len, top - .15, top + .5, -.6, .1, CONC)); slab(b, q, top - .05, 0x9b988f);
    return { r, inner };
  };
  // Grand theatre: foyer front, auditorium and stage house, rear workshops.
  hall([-47.5, 22.5, -35, 20.4], { base: 1.2, eave: 14.6, bay: 5.8, tiers: 2, glass: [2], over: 3.4, back: 3.4, top: 18.9, inset: 4.6, seed: 3, low: -8 });
  const lift = (x0, x1, z0, z1, y0, y1, seed) => { // upper house with its own small tiled eave
    const r = S([x0, x1, z0, z1]);
    walls(ring(...r), (e, i) => { e.quad(b, 0, e.len, y0, y1, 0, STONE); const n = Math.round(e.len / 5.8), w = e.len / n; for (let k = 0; k <= n; k++) e.quad(b, Math.max(0, k * w - .45), Math.min(e.len, k * w + .45), y0, y1 - .5, .1, CONC); lip(d, e, 0, e.len, y0 + (y1 - y0) * .45, y0 + (y1 - y0) * .45 + .25, .2, STONE2); });
    const I = skirtRoof(L, F, r, { over: 1.9, inset: 2.4, eave: y1, top: y1 + 1.9, lift: .5, thick: .45, tile: TILE, edgeHex: CONC, soffit: 0xa39d90, rib: 1.9, ribHex: RIB, rafter: 0, n: 6, m: 2 });
    slab(b, ring(I[0][0], I[1][0], I[0][1], I[2][1]), y1 + 1.88, 0x9b988f);
  };
  lift(-37, 13, -31, 6, 18, 21.2, 5);
  { const [x0, x1, z0, z1] = S([-41, 14, -58, -35]); walls(ring(x0, x1, z0, z1), (e, i) => { if (i === 2) return; e.quad(b, 0, e.len, -6, 15.2, 0, STONE); e.quad(b, 0, e.len, -6, 1, .15, BASE); const n = Math.round(e.len / 5.5), w = e.len / n; for (let k = 0; k < n; k++) for (const y of [3, 7, 11]) { e.quad(b, (k + .25) * w, (k + .75) * w, y, y + 2, .04, GLS, GLASS); lip(d, e, (k + .2) * w, (k + .8) * w, y - .18, y, .2, CONC); } e.bar(b, 0, e.len, 14.6, 16, 0, .7, CONC); }); slab(b, ring(x0, x1, z0, z1), 15.6, 0x96938a); }
  { const [x0, x1, z0, z1] = S([-34.5, -4, -69.7, -58]); box(b, x0, x1, -6, 9.5, z0, z1, STONE); walls(ring(x0, x1, z0, z1), (e, i) => { if (i === 2) return; e.bar(b, 0, e.len, 9, 10.1, 0, .5, CONC); if (i === 0) for (let k = 0; k < 5; k++) { e.quad(b, 2 + k * 5.7, 6 + k * 5.7, 5, 7.4, .04, GLS, GLASS); } }); }
  // Fly tower.
  { const [x0, x1, z0, z1] = S([-30, 6, -52, -28]); walls(ring(x0, x1, z0, z1), e => { e.quad(b, 0, e.len, 15, 25, 0, STONE); const n = Math.round(e.len / 6), w = e.len / n; for (let k = 1; k < n; k++) e.quad(b, k * w - .4, k * w + .4, 15, 24.2, .1, CONC); }); skirtRoof(L, F, [x0, x1, z0, z1], { over: 1.6, inset: 3, eave: 24.4, top: 26, lift: .45, thick: .45, tile: TILE, edgeHex: CONC, soffit: 0xa39d90, rib: 1.2, ribHex: RIB, n: 6, m: 2 }); slab(b, ring(x0 + 3, x1 - 3, z0 + 3, z1 - 3), 25.98, 0x9b988f); }
  // Wide stairs from the court and doors in the foyer.
  { const [x0, x1, , z1] = S([-47.5, 22.5, 0, 20.4]), e = F.line([x0, z1], [x1, z1], [0, 1]); steps(b, e, 9, e.len - 9, 1.2, 8, .42, 0xbab3a5, .7); for (const s of [9, 26.3, 43.7, 61]) { e.bar(b, s - .5, s + .5, -2, 1.55, .7, 4.4, STONE); for (const q of [-.3, .3]) ribbon(d, [e.p(s + q, 1.7, 4.2), e.p(s + q, 2.4, 1.2)], .06, STEEL); }
    const g = F.line([x0, z1 - 3.4], [x1, z1 - 3.4], [0, 1]); for (const s of [23.3, 35, 46.7]) doors(L, g, s, { w: 4.4, h: 2.7, y: 1.2, n: 4, o: .14, frame: 0x8b857a }); }
  // Medium theatre and small hall, facing the court from both sides.
  hall([-123.4, -67.9, -16.1, 38.4], { base: 1.8, eave: 11.6, bay: 5.4, tiers: 2, glass: [1], over: 2.8, top: 15, seed: 11, low: -9 }); lift(-113, -79, -8, 29, 14.4, 17.4, 6);
  hall([3.4, 43.6, 32.5, 72.8], { base: .6, eave: 10.6, bay: 5.7, tiers: 2, glass: [3], over: 2.6, top: 13.6, seed: 17, low: -11 });
  { const [x0, x1, z0, z1] = S([18.6, 31, 21, 32.5]); box(b, x0, x1, -8, 7.4, z0, z1, STONE); walls(ring(x0, x1, z0, z1), (e, i) => { if (i % 2 === 0) return; e.quad(b, 1, e.len - 1, 1.6, 5.8, .05, GLS, GLASS); e.bar(b, 0, e.len, 6.9, 8, 0, .6, CONC); for (let k = 1; k < 5; k++) e.bar(d, k * e.len / 5 - .07, k * e.len / 5 + .07, 1.6, 5.8, .05, .18, STEEL); }); }
  // Doors and steps of the side halls.
  { const e = F.line([-67.9 + 38, -16.1], [-67.9 + 38, 38.4], [1, 0]); steps(b, e, 18, 36, 1.8, 11, .4, 0xbab3a5, .7); const g = F.line([-70.5 + 38, -16.1], [-70.5 + 38, 38.4], [1, 0]); for (const s of [23, 31]) doors(L, g, s, { w: 4.2, h: 2.6, y: 1.8, n: 4, o: .14, frame: 0x8b857a }); }
  { const e = F.line([3.4 + 38, 32.5], [3.4 + 38, 72.8], [-1, 0]); steps(b, e, 13, 27, .6, 8, .4, 0xbab3a5, .7); const g = F.line([6 + 38, 32.5], [6 + 38, 72.8], [-1, 0]); doors(L, g, 20, { w: 4.6, h: 2.6, y: .6, n: 4, o: .14, frame: 0x8b857a }); }
  return L;
}
