// 83 Tower on Duryu hill. Original model with estimated dimensions and detailing.
import { PNG } from 'pngjs';
import { createLeveled, addBox, addStrut, addPolyFrustum, slab, walls, GLASS, GLOW, tube } from '../leveled-kit.mjs';
import { ngon, loft, grow, plate, curtain, steps, edge, mix } from './shapes.mjs';

// The shaft carries two independent glazed drums. From the plaza the open
// fans of steel below each drum are as visible as the windows themselves.
// Compare the Daegu city photo and 2024 close-up in the asset manifest.
// Facet counts, heights of individual tiers and lighting are estimates.
function towerHead({ b, d }, oct, C, shaftTop) {
  const sides = 16, put = ([x, z], y) => [x, y, z];
  const ring = r => ngon(r / Math.cos(Math.PI / sides), sides);
  const rim = (r, y0, y1, color, bucket = 0, target = b) =>
    loft(target, ring(r), y0, ring(r), y1, color, bucket);
  const steel = 0xb7bdbe, shadow = 0x616975, warm = 0xffc580;
  const neck = (r, y0, y1) => loft(b, oct(r), y0, oct(r), y1, C.con, GLOW);

  function fan(y0, foot, y1, lip) {
    const start = ring(foot), knee = ring(foot + (lip - foot) * .33), end = ring(lip);
    const mid = y0 + (y1 - y0) * .56;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const a = put(start[i], y0), m = put(knee[i], mid), c = put(end[i], y1);
      // Continuous outward-curving ribs at both detail levels. The fine
      // diagonals meet on the intermediate hoop, not in the empty shaft.
      tube(b, [a, m, c], .21, steel, { sides: 4 });
      addStrut(b, m, put(knee[j], mid), .095, shadow);
      addStrut(b, put(start[i], y1), c, .16, shadow);
      for (const k of [j, (i + sides - 1) % sides]) {
        addStrut(d, a, put(knee[k], mid), .068, steel);
        addStrut(d, m, put(end[k], y1), .074, steel);
      }
    }
    rim(foot + .1, y0 - .25, y0 + .13, C.band);
    rim(foot + .13, y0 - .24, y0 - .12, warm, GLOW);
  }

  function drum(base, radius, rows, panes) {
    const pitch = 4.9, rise = 2.6, top = base + pitch * (rows + 1) - rise;
    const at = y => radius + (y - base) * .096;
    const outer = at(top);
    slab(b, ring(radius), base, 0x7c8283, { down: true, bucket: GLOW });
    rim(radius + .035, base, base + .16, warm, GLOW);
    // Standing seams over white cladding. Window bands are recessed
    // between real sill and soffit faces, with metal corner posts.
    for (let row = 0; row <= rows; row++) {
      const y = base + row * pitch, sill = y + pitch - rise;
      const r = at(y), s = at(sill);
      loft(b, ring(r), y, ring(s), sill, row % 2 ? 0xd4d8d9 : 0xdce0e1);
      const from = ring(r + .025), to = ring(s + .025);
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const point = (p, h, u) => put(mix(p[i], p[j], u), h);
        for (let k = 0; k < panes * 2; k++) {
          const t = k / (panes * 2);
          d.pushQuad(0, point(from, y, t), point(to, sill, t),
            point(to, sill, t + .006), point(from, y, t + .006), 0xa2a9ad);
        }
      }
      if (row === rows) break;
      const lintel = sill + rise;
      slab(b, ring(s), sill, C.band, { holes: [ring(s - .16)] });
      slab(b, ring(at(lintel)), lintel, shadow, { down: true, holes: [ring(at(lintel) - .16)] });
      const lower = ring(s - .16), upper = ring(at(lintel) - .16);
      // Narrow amber reflections at the lip of the lower galleries.
      if (rows > 1) rim(s + .018, sill - .13, sill - .04, steel, GLOW);
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const corner = (p, t, h) => put(mix(p[i], p[j], t), h);
        const strip = (a, c, color, bucket = 0) =>
          b.pushQuad(bucket, corner(lower, a, sill), corner(upper, a, lintel),
            corner(upper, c, lintel), corner(lower, c, sill), color);
        // No overlapping luminous panes. Alternate neighbouring tints and
        // keep the larger corner posts visible all the way to the far LOD.
        strip(0, .03, steel);
        for (let k = 0; k < panes; k++) {
          const key = 19 * i + 7 * row + k;
          const lit = (key + 3 * i) % 13 === 0;
          const a = k ? k / panes : .03, c = (k + 1) / panes;
          strip(a, c, lit ? 0x727e80 : [0x2c4250, 0x2b3c49, 0x324c58, 0x273c4b][key % 4], lit ? GLOW : GLASS);
          if (k) {
            const p = t => mix(from[i], from[j], t);
            // The narrow window frames follow the taper, just inside the cladding.
            const frame = (t, h) => put(p(t).map(v => v * (at(h) - .06) / (r + .025)), h);
            d.pushQuad(0, frame(a, sill), frame(a, lintel), frame(a + .013, lintel), frame(a + .013, sill), C.rim);
          }
        }
      }
    }
    // Flat green terrace inside a louvred guard. Keep the recessed edge
    // and the handrail in the distant model, finer rails only up close.
    slab(b, ring(outer), top, 0x54796d);
    rim(outer, top, top + .19, steel);
    rim(outer, top + .93, top + 1.05, C.rim);
    for (const h of [.31, .53, .75]) rim(outer, top + h, top + h + .09, steel, 0, d);
    walls(ring(outer - .04), e => {
      e.quad(b, 0, .14, top, top + 1, 0, shadow);
      e.quad(d, e.len / 2 - .04, e.len / 2 + .04, top, top + 1, 0, shadow);
    });
    rim(outer + .015, top - .16, top - .04, warm, GLOW);
  }

  loft(b, shaftTop, 98.4, oct(5.6), 99.3, C.band);
  slab(b, oct(5.6), 99.3, C.rim);
  neck(4.8, 99.3, 110);
  fan(99.4, 5.48, 109.91, 13.33);
  drum(110, 13.6, 3, 5);
  neck(4.65, 127, 136);
  rim(5.44, 127, 127.21, steel);
  slab(b, ring(5.44), 127.21, C.band);
  fan(127.45, 5.15, 135.91, 9.24);
  drum(136, 9.5, 1, 4);
  neck(4.65, 143.2, 150.8);
  plate(b, oct(7.15), 150.8, 151.6, C.grn, { soffit: shadow, rim: C.rim });
  loft(b, oct(7.2), 151.45, oct(7.2), 151.58, warm, GLOW);
  loft(b, oct(6.95), 151.6, oct(2.65), 153, C.band);
  slab(b, oct(2.65), 153, C.band);
  walls(oct(6.98), e => {
    for (const h of [.38, .8]) e.quad(d, 0, e.len, 151.6 + h, 151.68 + h, 0, steel);
    for (let k = 0; k < 3; k++) e.quad(d, e.len * k / 3, e.len * k / 3 + .09, 151.6, 152.48, 0, shadow);
  });
}

// Estimated portal in the existing south-east hall. Keep the original
// landing, stair width and projection onto the fountain court.
function portal(L, C) {
  const { b, d } = L;
  const T = (u, v) => [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2];
  const rect = (u0, u1, w) => [T(u0, -w), T(u1, -w), T(u1, w), T(u0, w)];
  const frame = 0x26343c, trim = 0x51616a, brass = 0xc6ac7a;
  const deck = rect(16.5, 24.5, 5);
  walls(deck, e => e.quad(b, 0, e.len, -12, .3, 0, C.stone));
  slab(b, deck, .3, 0xbfb9ad);
  steps(b, edge(deck[1], deck[2]), 0, 10, .3, 4, { hex: 0xb4aea2 });
  walls(rect(17, 23.6, 4.6), (e, i) => {
    if (i === 3) return;
    curtain(L, e, { y0: .3, y1: 4.6, bay: 1.5, rows: 2, glass: 0x334e5a, frame });
    for (const height of [3.14, 3.87]) e.quad(d, 0, e.len, height, height + .052, .09, trim);
    if (i !== 1) return;
    const mid = e.len / 2;
    e.bar(b, mid - 1.8, mid + 1.8, 2.7, 2.98, .08, .62, frame);
    e.quad(b, mid - 1.74, mid + 1.74, 2.85, 2.93, .63, brass, GLOW);
    e.quad(b, mid - 1.48, mid + 1.48, .3, 2.7, .15, 0x243944, GLASS);
    e.bar(d, mid - 1.48, mid + 1.48, .3, .44, .16, .22, trim);
    e.quad(d, mid - .04, mid + .04, .3, 2.7, .22, trim);
    for (const s of [-1, 1]) {
      const handle = mid + s * .16;
      e.bar(d, handle - .029, handle + .029, 1.12, 1.94, .15, .29, brass);
      const x = mid + s * 1.6;
      e.bar(b, x - .11, x + .11, .3, 2.7, 0, .41, frame);
    }
    // Dark projecting pilasters with separate stone shoes and caps.
    for (const x of [.2, 2.1, e.len - 2.1, e.len - .2]) {
      e.bar(b, x - .17, x + .17, .3, 4.6, 0, .39, frame);
      e.bar(d, x - .23, x + .23, .3, .88, .32, .47, trim);
      e.bar(d, x - .23, x + .23, 4.24, 4.6, .32, .47, trim);
      e.quad(d, x - .022, x + .022, .88, 4.24, .41, brass);
      e.bar(b, x - .075, x + .075, 2.14, 2.84, .43, .53, 0xffe9c6, GLOW);
      for (const y of [2.05, 2.84]) e.bar(d, x - .095, x + .095, y, y + .09, .39, .56, trim);
    }
    for (const x of [1.16, mid, e.len - 1.16]) {
      d.pushQuad(GLOW, e.p(x - .49, 4.58, .92), e.p(x + .49, 4.58, .92),
        e.p(x + .49, 4.58, 1.07), e.p(x - .49, 4.58, 1.07), 0xffebbe, [0, -1, 0]);
    }
  });
  plate(b, rect(16.4, 25.19, 5.38), 4.6, 5.14, frame, { soffit: 0x86755f });
  plate(b, rect(16.4, 25.4, 5.6), 5.14, 5.3, trim, { soffit: frame });
  walls(rect(16.4, 25.3, 5.48), (e, i) => {
    if (i !== 3) e.bar(d, 0, e.len, 4.73, 4.81, -.13, 0, trim);
  });
}

// Bake a few lighting gradients into one tiny strip texture. The existing
// time-of-day control fades the same material, with no local light objects.
function bakeTowerLights(doc) {
  const root = doc.getRoot();
  const node = root.listNodes().find(n => n.getName().endsWith('_glow'));
  const [prim] = node.getMesh().listPrimitives();
  const pos = prim.getAttribute('POSITION'), step = node.getScale()[0];
  const uv = new Uint16Array(pos.getCount() * 2);
  const ramps = [
    [[201, 146, 86], [201, 146, 86]], // windows and canopy
    [[250, 181, 81], [250, 181, 81]], // light strips
    [[214, 130, 45], [202, 105, 25]], // shaft
    [[250, 141, 34], [214, 98, 16]], // lower neck
    [[73, 147, 116], [56, 121, 93]], // upper neck
    [[206, 61, 25], [206, 61, 25]], // mast
    [[208, 124, 43], [170, 86, 31]], // crown
    [[137, 93, 57], [194, 146, 96]], // base windows
  ];
  const width = 32, height = ramps.length;
  const img = new PNG({ width, height });
  for (const [row, [a, c]] of ramps.entries()) {
    for (let x = 0; x < width; x++) {
      const t = x / (width - 1);
      const gain = row === 2 ? .56 + .44 * Math.pow(2 * t - 1, 2) : 1;
      const rgb = mix(a, c, t).map(v => Math.round(v * gain));
      img.data.set([...rgb, 255], (width * row + x) * 4);
    }
  }
  for (let i = 0; i < pos.getCount(); i++) {
    const y = pos.getElement(i, [])[1] * step;
    // Both vertices of a light strip must stay in the same ramp.
    const row = y < 5 ? 0 : y < 14 ? 7 : y < 99 ? 2 : y < 110.2 ? 3 :
      y >= 127 && y < 136.2 ? 4 : y >= 143 && y < 151 ? 6 : y > 154 ? 5 : 1;
    const t = row === 2 ? (y - 15) / 83.4 : row === 3 ? (y - 99) / 11.2 :
      row === 4 ? (y - 127) / 9.2 : row === 6 ? (y - 143) / 8 : row === 7 ? (y - 5) / 9 : .5;
    uv[2 * i] = Math.round(65535 * (.5 + (width - 1) * t) / width);
    uv[2 * i + 1] = Math.round(65535 * (row + .5) / height);
  }
  prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2')
    .setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const light = doc.createTexture('83 Tower uplighting').setMimeType('image/png')
    .setImage(new Uint8Array(PNG.sync.write(img)));
  const mat = prim.getMaterial().setEmissiveTexture(light).setExtras({ receiveShadow: true });
  mat.getEmissiveTextureInfo().setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}

export function tower83() {
  const L = createLeveled({ matte: { rough: .82, metal: .02 }, emissive: [1, 1, 1] }), { b, d } = L;
  L.finish = bakeTowerLights;
  const C = { con: 0xd6bda0, conS: 0xb8a592, dark: 0x5e6466, rim: 0xd6d4cd, base: 0xcdc9bd, stone: 0x8f8a80, glass: 0x35505f, red: 0xb5483c, grn: 0x4f8a6c, band: 0xb4bab8 };
  const K = 1 / Math.cos(Math.PI / 8), oct = r => ngon(r * K); // r = distance to the flat sides
  // Base: lower step 34 m across with an entrance, upper step 26 m with a green roof.
  const wing = [[-16.5, -8.5], [-23, -8], [-28, -1], [-9, 20], [-6.5, 17], [-16.8, 6.8]];
  walls(wing, e => { e.quad(b, 0, e.len, -12, 7.4, 0, C.base); e.bar(b, 0, e.len, 7, 8, 0, .2, C.rim); for (let y = 1; y < 7; y += 1.5) e.quad(d, 0, e.len, y, y + .04, .02, C.conS); }); slab(b, wing, 7.6, 0xb8b09d);
  const low = oct(17), up = oct(13);
  walls(low, (e, i) => {
    e.quad(b, 0, e.len, -12, .6, .15, C.stone); e.quad(b, 0, e.len, .6, 10, -.1, C.dark);
    for (const [y0, y1] of [[1.2, 4.3], [5.4, 8.6]]) curtain(L, e, { s0: .5, s1: e.len - .5, y0, y1, bay: 2.2, rows: 1, glass: C.glass, lit: k => (k * 3 + i + y0) % 11 < 1, depth: .16 });
    for (const y of [.6, 4.3, 8.6]) e.bar(b, 0, e.len, y, y + (y > 8 ? 1.4 : 1), 0, .3, y > 8 ? C.rim : C.base); e.bar(b, -.12, e.len + .12, 10, 10.9, -.5, .35, C.rim); e.quad(b, 0, e.len, 10, 10.9, -.5, C.conS);
    for (let k = 0; k <= 5; k++) { const c = Math.min(e.len - .25, Math.max(.25, e.len * k / 5)); e.bar(k % 5 ? d : b, c - .25, c + .25, .6, 8.6, 0, .4, C.base); }
  });
  slab(b, grow(low, -.4), 10.1, 0xb8b09d, { holes: [grow(up, .02)] });
  walls(up, (e, i) => { e.quad(b, 0, e.len, 10, 15, -.06, C.base); curtain(L, e, { s0: .6, s1: e.len - .6, y0: 10.7, y1: 13.6, bay: 1.9, rows: 1, glass: C.glass, lit: k => (k * 2 + i) % 9 === 0 }); e.bar(b, -.1, e.len + .1, 14.4, 15.7, -.35, .3, C.rim); e.quad(b, 0, e.len, 15, 15.7, -.35, C.conS); for (const h of [.35, .7, 1.05]) e.quad(d, 0, e.len, 15.7 + h, 15.75 + h, 0, 0xaab0b2); const n = 6; for (let k = 0; k <= n; k++) e.quad(d, e.len * k / n - .04, e.len * k / n + .04, 15.7, 16.8, .02, 0xaab0b2); });
  slab(b, grow(up, -.3), 15.05, C.grn);
  for (const [x, z, w, q] of [[-8.6, -2, 1.4, 1.8], [-6.8, 3.4, 1.1, .8], [7, -4.4, .8, 1.2], [8.6, 1.6, .7, .7]]) { addBox(b, x - w, x + w, 15, 16.7, z - q, z + q, C.band); for (let k = 0; k < 3; k++) addBox(d, x - w - .04, x + w + .04, 15.3 + k * .45, 15.45 + k * .45, z - q - .04, z + q + .04, 0x82878a); }
  portal(L, C);
  // Eight uninterrupted faces with fine joints, as seen from the park.
  const sr = y => 5.15 - (y - 15) * .0035, S1 = oct(sr(98.4));
  loft(b, oct(sr(15)), 15, S1, 98.4, C.con, GLOW);
  loft(b, oct(5.5), 15, oct(5.5), 16.6, C.rim);
  slab(b, oct(5.5), 16.6, C.rim);
  for (let y = 21; y < 98; y += 2.8) loft(d, oct(sr(y) + .02), y, oct(sr(y) + .02), y + .055, C.conS);
  towerHead(L, oct, C, S1);
  // Red steel around the foot of the mast.
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; addStrut(i % 2 ? d : b, [Math.cos(a) * 3, 152.8, Math.sin(a) * 3], [Math.cos(a) * 1.62, 158, Math.sin(a) * 1.62], .12, C.red); }
  // Mast: 49 m of steel lattice, then a pole; red and white bands.
  const lv = [153, 158, 163, 168, 173, 178, 183], w = y => 1.75 - (y - 153) * .034;
  for (let k = 0; k + 1 < lv.length; k++) { const y0 = lv[k], y1 = lv[k + 1], a = w(y0), c = w(y1), hex = k % 2 ? 0xd6d4cd : C.red; for (let i = 0; i < 4; i++) { const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = S[i], q = S[(i + 1) % 4]; addStrut(b, [p[0] * a, y0, p[1] * a], [p[0] * c, y1, p[1] * c], .19, hex); addStrut(b, [p[0] * a, y0, p[1] * a], [q[0] * c, y1, q[1] * c], .1, hex); addStrut(b, [p[0] * c, y1, p[1] * c], [q[0] * c, y1, q[1] * c], .1, hex); addStrut(d, [q[0] * a, y0, q[1] * a], [p[0] * c, y1, p[1] * c], .08, hex); } addBox(d, -c, c, y1 - .1, y1, -c, c, 0x9aa09f); }
  for (let k = 0; k < 4; k++) addPolyFrustum(b, { y0: 183 + k * 4.75, y1: 183 + (k + 1) * 4.75, r0: .62 - k * .13, r1: .62 - k * .13, sides: 8, hex: k % 2 ? 0xd6d4cd : C.red });
  for (const y of [168.2, 183.2, 201.4]) addBox(b, -.3, .3, y, y + .6, -.3, .3, 0xff8a6a, GLOW);
  for (const [x, z, y] of [[1.9, 0, 160], [-1.9, .4, 162], [0, 1.9, 165]]) addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.8, r0: .5, r1: .5, sides: 8, hex: 0xc9cbc9 });
  const r1 = r => r.map(p => p.map(v => +v.toFixed(1)));
  L.coll = [{ pts: r1(low), h: 10.2 }, { pts: r1(up), h: 15.1 }, { pts: r1(wing), h: 7.6 }, { pts: r1(oct(5.3)), h: 153 }, { pts: r1([[8.2, 15.3], [15.3, 8.2], [21, 13.9], [13.9, 21]]), h: 5 }];
  return L;
}
