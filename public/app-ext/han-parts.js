// Structure of the Han River bridges: girders, rounded piers and, for the bridges near the camera only, the small parts underneath.
// Everything goes into the existing concrete batch. The surface is marked in uv for the shader (scripts/patches/han-water.mjs):
//   u = -(1 + metres along the face), v = kind + t, kind 0 pier concrete, 1 deck concrete, 2 painted steel, t .05 at the top to .85 at the foot.
// 상부 형식, 거더 수, 도장색, 교각 단면은 공개 제원이 확인되지 않아 모두 추정이다 (교량 이름에 맞춘 일반형).
// Structural dimensions shared with the inspection fittings and pier reflections.
// The two caps at a station are centred on their own surveyed inner edge.
function stations() {
  const list=[-26,12,55];
  for(let i=1;i<=20;i++)list.push(55+52.5*i);
  return list.concat(1156,1208,1320,1390);
}
const girderAt=(edge,s,side,k)=>side*edge(s,side)+side*(2.38+k*5.26);
export const mapoPiers = {
  stations: /* @__PURE__ */ stations(), wet: s => s>=61 && s<=1120,
  joints: [-75,0,106,211,316,421,526,631,736,841,946,1051,1156,1261], jointLength: .16,
  girderAt,
  centre: (edge,s,side) => girderAt(edge,s,side,1.5),
  columns: [-6.65,0,6.65], radius: 1.17, flare: 2.03,
  capWidth: 20.5, capDepth: 1.52, capDrop: 3.15, capHeight: 1.41,
  footWidth: 17.5, footDepth: 2, footY: 3.47, footHeight: .91,
};

const seq = (a, d, n) => Array.from({ length: n }, (_, i) => Math.round((a + d * i) * 10) / 10);
// River piers by bridge, metres along its axis, read off satellite pictures (about 2 m). The reflections in the water
// (scripts/patches/han-water.mjs: run it again after a change here) and the fittings of public/nature/han-bridge.js use the same list.
export const SPANS = {
  0: [96, 184, 284, 372, 552, 732, 912, 1000, 1088, 1176], // Banghwa: three 180 m bays below the 540 m arch truss (bays estimated)
  2: [...seq(75, 50, 6), 435, 615, ...seq(725, 50, 6)], // Gayang: 180 m main span, 110 m beside it, 50 m beyond (those under the ramps estimated)
  3: [78, 111, 191, 285, 632, 735, 820], // World Cup: 225 m main span north of the pylon at 413
  4: [82, ...seq(124, 120, 8)], // Seongsan, 120 m spans
  5: [64, 152, 240, 328, 416, 504, 587, 699], // Yanghwa: 112 m arch opening, the others estimated
  7: seq(45, 60.3, 11), // Seogang, 60 m spans, the arch is further north
  8: mapoPiers.stations, // Mapo has its own paired caps on six shafts
  9: [-26, 62, ...seq(168, 100.3, 11), 1324], // Wonhyo, 100 m spans
  11: [80, 144, 208, 272, 336, 400, 568, 640, 712, 784, 856, 928],
  12: seq(117, 80, 12), // Dongjak, twelve 80 m arches
  // Hannam: ten pier feet on a photograph of October 2022, solved against the surveyed deck height, stand 53 to 54 m apart.
  // commons.wikimedia.org/wiki/File:Hannam_Bridge1.jpg (Glabb, CC BY-SA 3.0, used for measuring only). Offset along the bridge to about 15 m.
  14: [267, 321, 375, 428, 482, 536, 590, 643, 697, 751, 804, 858],
  15: seq(147, 80, 11), // Dongho, six 80 m trusses from 387
  17: seq(74.5, 50, 14), // Yeongdong, 50 m spans
  18: [84, 126, 176, 225, ...seq(285, 90, 7), 884, 922, 959], // Cheongdam, 90 m spans over the river
  21: [...seq(72, 85, 5), ...seq(712, 85, 5)], // Olympic: 300 m cable stayed section, the approach spans estimated
  24: [...seq(278, 77, 3), 580, 760, 832, ...seq(909, 77, 2)], // Guri Amsa: 180 m arch, 72 m beside it (main bridge 323 m, news.seoul.go.kr/safe/archives/29932), the others estimated
  25: [300, 350, ...seq(432, 125, 6), 1140, 1190], // Gangdong: 125 m spans within 790 m (structurae.net/structures/gangdong-bridge), centred on the channel (estimate)
};
export const pierStations = (bi, { sa, sb }) => {
  if (SPANS[bi]) return SPANS[bi];
  const o = [], [a, z, d] = bi === 16 ? [sa + 40, sb - 70, 120] : [sa + 24, sb - 16, 88]; // the 88 m are an estimate
  for (let s = a; s < z; s += d) o.push(s);
  return o;
};
// Dongjak south bank. The first arch stands at 117 m. Before it
// the slab widens for parking and the lift walks. Pile rows and sizes
// are estimates from the Seoul observation-facilities photos. Leave
// the cycle track, the paths across the bank and Olympic-daero clear.
export const dongjakBank = [-27,9,48,70].map((s,i) => ({
  s, columns: i===3 ? [-14,0,14] : [-25,-12,0,12,25], radius: 1.7
}));
// Rainbow fountain of Banpo: 570 m along each edge (ko.wikipedia.org), its place along the bridge is an estimate.
export const JET = [350, 920];
// Extra depth of the concrete boxes over a pier. Wonhyo is curved over its whole 100 m spans, on V shaped piers
// (encykorea.aks.ac.kr/Article/E0040909). Depths are estimates, on Wonhyo from the shadow on the water.
export const haunchAt = (bi, s) => bi === 9 ? s > 100 && s < 1200 ? 4 : 2.4 : bi === 25 ? s > 400 && s < 1100 ? 4.6 : .6 : TYPE[bi] === 'P' ? 1.3 : 0;
// Tops of the river piers of Seongsan over the water, from its second pier on.
export const ARCH_FOOT = 6.5;
const S = [1, -1], T = .05, E = .85;
const PIER = 0, DECK = 1, STEEL = 2;

// Superstructure: I plate girders, B steel boxes, P prestressed concrete box. All others are boxes.
const TYPE = { 5: 'I', 9: 'P', 11: 'I', 12: 'I', 14: 'I', 16: 'I', 17: 'I', 19: 'I', 21: 'P', 22: 'I', 23: 'I', 25: 'P', 26: 'P' };
// Vertex colours are linear. Pale, slightly faded paint on most of them, red on Seongsu, light green on Hannam, blue on Yeongdong, pale olive on Jamsil, bare beige girders on
// Cheonho and pale mint on Gwangjin, yellow green on Yanghwa, orange red on Seongsan, sky blue on Dongjak and a pale
// pinkish grey on Gayang (photographs of 2022).
const PAINT = { 2: 0x84766f, 4: 0xa03a20, 5: 0x4a6a14, 8: 0x6a7d82, 12: 0x1f7ea8, 13: 0x788684, 14: 0x5a7d20, 16: 0x7c0a08, 17: 0x2b4b80, 19: 0x8a9268, 22: 0x856e4d, 23: 0x7f9490 };
const mul = (c, k) => ((c >> 16 & 255) * k << 16) | ((c >> 8 & 255) * k << 8) | (c & 255) * k;

// Oblong ring: two straight sides and two half circles. Unit normals only, the radius comes later.
const N = 4, ring = [];
for (const e of S) for (let i = 0; i < N; i++) {
  const a = (i / (N - 1) - .5) * Math.PI * e;
  ring.push([e, e * Math.cos(a), Math.sin(a)]);
}
const M = ring.length;

export function bridgeParts({ q, pr, pt, b, bi, waterY, deckYAt, rim, offsetAt }) {
  const nx = -b.uz, nz = b.ux, ax = [b.ux, 0, b.uz], down = [0, -1, 0], up = [0, 1, 0];
  const uv = (k, a, z, t0 = T, t1 = E) => [-1 - a, k + t0, -1 - z, k + t0, -1 - z, k + t1, -1 - a, k + t1];
  // One lofted ring with smooth normals: half width h across the deck, end radius r.
  // The two rings are reused, so a lid has to be drawn before the next loft.
  const lo = ring.map(() => [0, 0, 0]), hi = ring.map(() => [0, 0, 0]), nr = ring.map(([, x, z]) => [nx * x + b.ux * z, 0, nz * x + b.uz * z]);
  const soft = [0, 0, 0, 0], cols = [0, 0, 0, 0], face = [0, 0, 0, 0, 0, 0, 0, 0], pair = [lo, hi];
  const loft = (s, l, y0, h0, r0, y1, h1, r1, c0, c1 = c0, kind = PIER) => {
    const [cx, , cz] = pt(s, l, 0);
    for (let i = 0; i < M; i++) {
      const [e, x, z] = ring[i], w0 = e * (h0 - r0) + r0 * x, w1 = e * (h1 - r1) + r1 * x, a = lo[i], b1 = hi[i];
      a[0] = cx + nx * w0 + b.ux * r0 * z; a[1] = y0; a[2] = cz + nz * w0 + b.uz * r0 * z;
      b1[0] = cx + nx * w1 + b.ux * r1 * z; b1[1] = y1; b1[2] = cz + nz * w1 + b.uz * r1 * z;
    }
    cols[0] = cols[1] = c1; cols[2] = cols[3] = c0;
    face[1] = face[3] = kind + T; face[5] = face[7] = kind + E;
    let run = 1;
    for (let i = 0; i < M; i++) {
      const j = (i + 1) % M, a = lo[i], z = lo[j];
      if (ring[i][0] === ring[j][0]) { face[2] = face[4] = -run; run += Math.hypot(z[0] - a[0], z[2] - a[2]); face[0] = face[6] = -run; }
      else {
        if (h0 === r0 && h1 === r1) continue; // A round column has no straight side.
        // Straight side: upright boards, also where the cap widens.
        const e = ring[i][0], u = 60 + e * 20;
        face[2] = -u - e * (h1 - r1); face[0] = -u + e * (h1 - r1); face[4] = -u - e * (h0 - r0); face[6] = -u + e * (h0 - r0);
      }
      soft[1] = soft[2] = nr[i]; soft[0] = soft[3] = nr[j];
      q(hi[j], hi[i], a, z, cols, null, face, soft); // Already wound outwards.
    }
    return pair;
  };
  const flat = [0, 0, 0, 0, 0, 0, 0, 0];
  const lid = (p, c, side) => { for (let i = 0; i < N - 1; i++) q(p[i], p[i + 1], p[M - 2 - i], p[M - 1 - i], c, side, flat); };

  // A ribbon along the deck between two offsets, following grade and bends. Heights are numbers, or functions of the station.
  const strip = (K, l0, y0, l1, y1, c, side, kind, t0 = T, t1 = E) => {
    const O = K.axis ??= K.map(([s]) => pt(s, 0, 0)), f0 = typeof y0 === 'function', f1 = typeof y1 === 'function';
    let A, D;
    for (let i = 0; i < K.length; i++) {
      const [s, y] = K[i], [x, , z] = O[i];
      const u = rim ? rim(s,l0) : l0, v = rim ? rim(s,l1) : l1;
      const B = [x + nx * u, y + (f0 ? y0(s) : y0), z + nz * u], C = [x + nx * v, y + (f1 ? y1(s) : y1), z + nz * v];
      if (i) q(A, B, C, D, c, side, uv(kind, 500 + K[i - 1][0], 500 + s, t0, t1));
      A = B; D = C;
    }
  };

  // Kilometre long slivers lose depth precision where they are clipped and shine through the deck. Cut them.
  const cut = (K0, step) => {
    const K = [K0[0]];
    for (let i = 1; i < K0.length; i++) {
      const [a, y] = K0[i - 1], [z, h] = K0[i], n = Math.ceil((z - a) / step);
      for (let j = 1; j <= n; j++) K.push(j === n ? K0[i] : [a + (z - a) * j / n, y + (h - y) * j / n]);
    }
    return K;
  };

  const type = TYPE[bi] || 'B', paint = PAINT[bi] || 0x68787f, conc = bi === 23 ? 0xa89f90 : 0x9b9c9a;
  const near = [], haunch = s => haunchAt(bi, s), reach = bi === 9 ? 50 : 32;
  function bank(d, start, slab) {
    // The existing longitudinal girders stay parallel under the road.
    // An edge girder runs beneath each taper, ending at the main one.
    for (const e of S) {
      const {edge} = d.bays[+(e>0)];
      const side = [nx*e,0,nz*e], c = mul(paint,.68);
      const bottom = d.t+.035; // Step the flange below the main one where they meet.
      let s0 = start, a = edge[0][1]-2.6;
      for (const [s1,w] of edge) {
        const z = w-2.6;
        const A = (f,y) => pt(s0,e*(a+f),deckYAt(d,s0)-y);
        const B = (f,y) => pt(s1,e*(z+f),deckYAt(d,s1)-y);
        const tag = uv(STEEL,500+s0,500+s1);
        q(A(.04,slab),B(.04,slab),B(.04,bottom),A(.04,bottom),[c,c,paint,paint],side,tag);
        q(A(-.04,slab),B(-.04,slab),B(-.04,bottom),A(-.04,bottom),c,NEG(side),tag);
        q(A(.3,bottom),B(.3,bottom),B(-.3,bottom),A(-.3,bottom),c,down,tag);
        s0=s1; a=z;
      }
    }
  }
  function bankPiers(d) {
    for (const {s,columns,radius:r} of dongjakBank) {
      const y = deckYAt(d,s)-d.t, low = y-1.9;
      const [a,z] = d.bays.map(({edge}) => offsetAt(edge,s)-2.35);
      const h = (a+z)*.5;
      for (const l of columns)
        loft(s,l,waterY,r,r,low+.08,r,r,mul(conc,.88),mul(conc,.6));
      const [base,cap] = loft(s,(z-a)*.5,low,h-1.7,1.4,y+.02,h,1.6,mul(conc,.61),mul(conc,.89));
      lid(base,mul(conc,.45),down);
      lid(cap,mul(conc,.67),up);
    }
  }

  const deck = (d, K0, piers = [], straight) => {
    const edge = cut(K0, 150), K = straight || edge;
    const h = d.w * .5, t = d.t, kind = t < 1.6 ? 'I' : type, col = kind === 'P' ? conc : paint, id = kind === 'P' ? DECK : STEEL;
    // Slab edge and the cantilevered part of its underside. It gets darker towards the first girder.
    const out = kind === 'P' ? h * .6 : h - (bi === 4 ? 1.2 : bi === 16 ? .7 : Math.min(2.6, h * .17)), slab = Math.min(.5, t * .3);
    const shade = [conc, conc, mul(conc, .5), mul(conc, .5)];
    for (const e of S) {
      const side = [nx * e, 0, nz * e];
      strip(edge, h * e, 0, h * e, -slab, conc, side, DECK);
      strip(edge, h * e, -slab, out * e, -slab - (kind === 'P' ? .25 : 0), shade, down, DECK, .4, .4);
    }
    const beams = [];
    if (kind === 'P') {
      // Haunched box: deeper over every pier.
      const at = [...new Set([...K.map(k => k[0]), ...piers.flatMap(p => [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1].map(o => p + o * reach))])]
        .filter(s => s >= K[0][0] && s <= K.at(-1)[0]).sort((a, z) => a - z);
      const F = at.map(s => {
        let i = 1; while (i < K.length - 1 && K[i][0] < s) i++;
        const [a, y] = K[i - 1], [z, g] = K[i];
        return [s, y + (g - y) * (s - a) / (z - a || 1)];
      });
      const foot = s => { let m = 0; for (const p of piers) m = Math.max(m, haunch(p) * Math.max(0, 1 - Math.abs(s - p) / reach) ** 2); return -t - m; };
      for (const e of S) strip(F, out * e, -slab - .25, h * .47 * e, foot, [col, col, mul(col, .8), mul(col, .8)], [nx * e, -.3, nz * e], DECK);
      strip(F, h * .47, foot, -h * .47, foot, mul(col, .62), down, DECK, .4, .4);
      beams.push([0, h * .47]);
    } else {
      strip(K, out, -slab, -out, -slab, mul(conc, .46), down, DECK, .4, .4);
      const wide = kind === 'B' ? Math.min(1.5, h * .16) : 0, first = out - wide;
      const n = Math.max(1, Math.round(first * 2 / (wide ? 8.5 : 4.4)));
      for (let i = 0; i <= n; i++) {
        const l = -first + 2 * first * i / n, w = wide || .02, edge = !i || i === n, dark = edge ? .62 : .34;
        for (const e of S) {
          const lit = edge && e * l > 0, c0 = mul(col, lit ? .72 : dark * .62), c1 = mul(col, lit ? 1 : dark);
          strip(K, l + w * e, -slab, l + w * e, wide ? -t : .025 - t, [c0, c0, c1, c1], [nx * e, 0, nz * e], STEEL);
        }
        const f = wide ? w + .06 : .34;
        strip(K, l + f, -t, l - f, -t, mul(col, .62), down, STEEL, .5, .5);
        beams.push([l, w]);
      }
    }
    if (d.bays) bank(d,K0[0][0],slab);
    near.push({ d, K, edge, h, out, slab, t, kind, col, beams, piers });
  };

  const shafts = [];
  // yT is the underside of the girders. The cap stops short of it to leave room for the bearings.
  const pier = (s, yT, pw, twin) => {
    const bot = waterY - 4, h = yT - bot; if (h < 1.2) return;
    const top = yT - .35, capH = Math.min(1.9, h * .2), sT = top - capH, wT = Math.min(sT - .1, waterY + 1.8), half = pw * .47;
    if (wT > bot + .5) lid(loft(s, 0, bot, half * .98, 2.5, wT, half * .92, 2.35, conc)[1], conc, up);
    const r = twin ? Math.min(1.55, pw * .1) : 1.5, spread = pw * .3, stem = twin ? r : pw * .27;
    const vee = bi === 9 && sT > wT + 3; // two legs leaning apart from the middle of the footing
    if (vee) for (const e of S) pr(pt(s, 1.3 * e, wT - .1), pt(s, (half - 1.5) * e, sT + .15), 2, 3, conc, 0, ax, 2.4, 3, uv(PIER, 1, 4));
    else if (sT > wT + .05) for (const l of twin ? [spread, -spread] : [0]) loft(s, l, wT - .1, stem, r, sT, stem, r, conc, mul(conc, .6));
    // Hammerhead: a tapered soffit below a straight band.
    const lower = vee ? half - .2 : twin ? spread + r : stem, mid = sT + capH * .5, R = 1.75;
    lid(loft(s, 0, sT, lower, 1.65, mid, half, R, mul(conc, .55), mul(conc, .7))[0], mul(conc, .4), down);
    lid(loft(s, 0, mid, half, R, top, half, R, mul(conc, .7), mul(conc, .5))[1], mul(conc, .4), up);
    shafts.push([s, top, yT, half, twin ? spread + r : stem, wT, vee ? wT : sT]); // no drain pipe between the legs
  };

  // Seongsan: a broad pale blue head on a narrower base carries the feet of the arches, about 6.5 m over the water
  // (photograph of October 2022 named in han-river.js, height read against the surveyed deck).
  const archPier = s => {
    const blue = 0x8397a6, half = b.w * .47, y = waterY + ARCH_FOOT, m = y - 3.4;
    loft(s, 0, waterY - 4, half * .62, 3.4, m, half * .62, 3.4, conc, blue);
    lid(loft(s, 0, m, half * .66, 3.8, m + 1.5, half, 5.2, mul(blue, .8), blue)[0], mul(blue, .5), down);
    lid(loft(s, 0, m + 1.5, half, 5.2, y, half, 5.2, blue)[1], mul(blue, .9), up);
  };

  // Dongjak: three separate round columns on round footings, joined under the girders by a beam. The middle one carries line 4
  // (photograph of 2022 named in han-river.js, about 5 m thick, their places across the deck are estimated from it).
  const columns = (s, yT) => {
    const bot = waterY - 4, wT = waterY + 1, top = yT - .35, r = 2.4; if (top < wT + 4) return;
    // The two half rings meet at the same two points. A pair of
    // four-sided caps avoids the two collapsed triangles at the ends.
    const roundLid = (p,c) => {
      for (let j=0; j<M; j+=N) q(p[j],p[j+1],p[j+2],p[j+3],c,up,flat);
    };
    for (const l of [-11.5, 0, 11.5]) {
      roundLid(loft(s, l, bot, 3.9, 3.9, wT, 3.9, 3.9, conc)[1], conc);
      roundLid(loft(s, l, wT - .1, r, r, top, r, r, conc, mul(conc, .75))[1], mul(conc, .5));
    }
    loft(s, 0, top - 2.2, 12, 1.1, top - .3, 13, 1.1, mul(conc, .6), mul(conc, .7));
    shafts.push([s, top, yT, 13.9, 13.9, wT, top - 2.2]);
  };

  // Seongsu: a wall across the deck, wider at the top, with a passage above the footing. Proportions from the photograph
  // named in han-river.js. Fitted to the narrower game deck.
  const wallPier = (s, yT) => {
    const bot = waterY - 4, wT = waterY + 1.2, top = yT - .35, half = b.w * .5; if (top < wT + 9) return;
    const mid = wT + 6.2, base = half * .87, gap = 2.9, leg = (base - gap) / 2, R = 2.5;
    lid(loft(s, 0, bot, base + .8, R + .8, wT, base + .7, R + .7, conc)[1], conc, up);
    for (const e of S) loft(s, e * (gap + leg), wT - .1, leg, R, mid, leg, R, conc, mul(conc, .9));
    lid(loft(s, 0, mid, base, R, top, half, R, mul(conc, .9), mul(conc, .7))[0], mul(conc, .45), down);
    lid(loft(s, 0, top - .05, half, R, top, half, R, mul(conc, .7))[1], mul(conc, .5), up);
    shafts.push([s, top, yT, half, base, wT, mid]);
  };

  // Seongsu, south bank: a portal of two or four legs under a head that widens to the deck edges.
  // The wide one also carries the two loops beside the deck.
  const bent = (s, yT, legs) => {
    const bot = waterY - 4, top = yT - .35, wide = legs > 2, half = wide ? 21 : b.w * .5 - .4, base = wide ? 14 : 8, r = wide ? 1.9 : 2.4, mid = top - 6.5, R = 1.5;
    for (let i = 0; i < legs; i++) loft(s, -base + r + (base - r) * 2 * i / (legs - 1), bot, r, R, mid + .1, r, R, conc, mul(conc, .85));
    lid(loft(s, 0, mid, base, R, top, half, R, mul(conc, .85), mul(conc, .7))[0], mul(conc, .4), down);
    lid(loft(s, 0, top - .05, half, R, top, half, R, mul(conc, .7))[1], mul(conc, .5), up);
  };

  // Guri Amsa: two legs leaning apart, on the arch piers under a cross beam. Photographs of 2013 and 2014 named in han-river.js,
  // sizes estimated from them.
  const splayed = (s, yT, arch) => {
    const top = yT - .35, half = arch ? 14 : 10, foot = arch ? 9 : 3.4, wT = waterY + 1; if (top < wT + 3) return;
    lid(loft(s, 0, waterY - 4, foot + 4, 3.4, wT, foot + 4, 3.4, conc)[1], conc, up);
    for (const e of S) pr(pt(s, foot * e, wT - .1), pt(s, half * e, top), 3.4, 4.4, conc, 0, ax, 4, arch ? 6 : 4.4, uv(PIER, 1, 5));
    pr(pt(s, -half, top - 1.2), pt(s, half, top - 1.2), arch ? 3.2 : 2.2, 2.4, mul(conc, .8), 0, up, 3.2, 2.4, uv(PIER, 1, 2 * half));
  };

  // Parts that only matter within a few hundred metres. Called later, for one bridge at a time.
  // Reuse the near batch and only fit out the towers on the south bank.
  let close = false;
  const station = rim && ((x,z) => {
    // Leave some hysteresis so circling the cutoff does not rebuild a bridge.
    close = (x-b.x1)**2 + (z-b.z1)**2 < (close ? 475 : 420)**2;
    return close;
  });
  const detail = (sides = (e, d, K) => [K], q1 = q, pr1 = pr, south) => {
    if (south) dongjakTowers({ pt, deck: b.decks[0], deckYAt, offsetAt, bar: pr1, ax });
    const box = (P, Q, w, h, c, k = STEEL) => pr1(P, Q, w, h, c, 0, 0, w, h, uv(k, 1, 1.5, .4, .5));
    for (const { d, K, edge, h, out, slab, t, kind, col, beams, piers } of near) {
      const a = K[0][0], z = K.at(-1)[0], low = Math.min(t - .25, slab + 1.05), ax2 = NEG(ax);
      if (kind !== 'P') for (let s = a + 3; s < z - 2; s += 6) {
        const y = deckYAt(d, s), c = mul(col, .4), c2 = mul(col, .27), tag = uv(STEEL, 0, 2 * out, .3, .4);
        const P = (o, l, v) => pt(s + o, l, y + v);
        q1(P(.13, out, -slab), P(.13, -out, -slab), P(.13, -out, -low), P(.13, out, -low), [c2, c2, c, c], ax, tag);
        q1(P(-.13, out, -slab), P(-.13, -out, -slab), P(-.13, -out, -low), P(-.13, out, -low), [c2, c2, c, c], ax2, tag);
        q1(P(.16, out, -low), P(-.16, out, -low), P(-.16, -out, -low), P(.16, -out, -low), mul(col, .55), down, tag);
        // Tapered brackets carry the footway beyond the outer girder.
        if (h - out > .9) for (const e of S) {
          const end = rim ? rim(s,h*e)-.15*e : (h-.15)*e;
          const A = o => P(o, end, -slab), B = o => P(o, out * e, -slab), C = o => P(o, out * e, -Math.min(t - .15, slab + 1.3)), k = [mul(col, .85), mul(col, .5), mul(col, .7), mul(col, .8)];
          q1(A(.06), B(.06), C(.06), P(.06, end, -slab - .22), k, ax, uv(STEEL, 0, 2, .4, .5));
          q1(A(-.06), B(-.06), C(-.06), P(-.06, end, -slab - .22), k, ax2, uv(STEEL, 0, 2, .4, .5));
        }
      }
      // Railing posts. The two rails themselves are part of the far model.
      for (const e of S) for (const path of sides(e, d, edge)) if (path.length > 1) for (let s = path[0][0] + 1; s < path.at(-1)[0]; s += 2.5) {
        const y = deckYAt(d, s), l = rim ? rim(s,(h-.25)*e) : (h-.25)*e;
        box(pt(s, l, y + .5), pt(s, l, y + 1.12), .07, .07, 0x8d9296);
      }
      // Steel finger joints across the road above some piers.
      if (kind !== 'P' || piers.length) piers.forEach((s, i) => {
        if (i % 3 || s < a + 2 || s > z - 2) return;
        const v = o => deckYAt(d, s + o) + .016;
        for (const e of S) q1(pt(s - .2, .5 * e, v(-.2)), pt(s + .2, .5 * e, v(.2)), pt(s + .2, (h - .5) * e, v(.2)), pt(s - .2, (h - .5) * e, v(-.2)), 0x2b2d2f, up, uv(STEEL, 0, h, .4, .5));
      });
      // A water main hung beside the inner face of the outer girder.
      if (kind !== 'P' && t > 1.6) for (let i = 0; i + 1 < K.length; i++) box(pt(K[i][0], out - (beams[0][1] + .9), K[i][1] - t + .35), pt(K[i + 1][0], out - (beams[0][1] + .9), K[i + 1][1] - t + .35), .42, .42, 0x4a5458);
    }
    const under = near.at(-1);
    for (const [s, top, yT, half, foot, wT, sT] of shafts) {
      const r = near.find(o => Math.abs(deckYAt(o.d, s) - o.t - yT) < .4 || o.kind === 'P') || under;
      for (const [l, w] of r.beams) if (Math.abs(l) < half) for (const e of r.kind === 'I' ? [0] : S) {
        const o = l + e * w * .72;
        box(pt(s, o, top - .02), pt(s, o, yT + .02), .8, .8, 0x24282a);
      }
      // Drain pipe from the deck down the downstream face.
      const l = foot * .55, p = 1.78;
      if (sT - wT > 1.5) { box(pt(s + p, l, wT + .3), pt(s + p, l, yT + .3), .2, .2, 0x6d7274); box(pt(s + 1.4, l, wT + .35), pt(s + p + .1, l, wT + .35), .2, .2, 0x6d7274); }
    }
  };
  return { deck, bankPiers, pier, splayed, columns, wallPier, archPier, bent, strip, cut, detail, haunch, station };
}
const NEG = v => [-v[0], -v[1], -v[2]];

export const dongjakOutline = [[-1,-.39],[-.84,-.77],[-.49,-1],[.04,-1],[.24,-.72],[.59,-.72],
  [.86,-.52],[1,-.15],[.97,.32],[.74,.71],[.43,.92],[-.08,1],[-.62,.86],[-.94,.51]];

// Dongjak, looking back from the river. The deck meets the lift below
// the two glazed floors. Each has a rounded end, an inset corner and a
// roof terrace. Photos and floor count from Seoul Metropolitan Government,
// english.seoul.go.kr/observation-facilities/. Heights, colours, window
// divisions and the open stair flights are estimates.
export function dongjakTowers({ pt, deck, deckYAt, offsetAt, quad, bar, glazing, glow, ax }) {
  const white = 0x97968f, dark = 0x0a1014, zinc = 0x474e50;
  for (const side of S) {
    const {edge, cafe:[s,l,a,b]} = deck.bays[+(side>0)], y = deckYAt(deck,s);
    const p = (u,v,h) => pt(s+v,side*(l+u),y+h);
    const post = (u,v,lo,hi,w,d,col) => bar(p(u,v,lo),p(u,v,hi),w,d,col,hi > 12,ax);
    const beam = (x,z,w,h,col,caps=0) => bar(p(...x),p(...z),w,h,col,caps);
    const link = offsetAt(edge,s)-l;
    // Ruled surfaces with a continuous glass gradient. A dark transom
    // and slim projecting lips divide the floors without extra materials.
    const level = (h,k) => dongjakOutline.map(([x,z])=>p(x*k*a,z*k*b,h));
    const ring = (bottom,top,color) => {
      for (let i=0,j=bottom.length-1;i<bottom.length;j=i++) {
        const v = bottom[j], w = bottom[i], dx=w[0]-v[0], dz=w[2]-v[2];
        glazing(v,w,top[i],top[j],color,[-side*dz,0,side*dx]);
      }
    };
    const bottom=level(2.2,.708), lip=level(2.62,.738), sash=level(5.89,.852),
      sill=level(6.32,.866), glass=level(9.68,.98), roof=level(10.25,1);
    // Keep the thin metalwork and open stair runs in the existing nearby draw.
    if (!quad) {
      for (const v of [-1.94,1.94]) {
        beam([link,v,.24],[-5.8,v,.24],.14,.48,white);
        beam([link,v,1.21],[-5.8,v,1.21],.09,.085,zinc);
        for (let u=link+.6;u<-5.8;u+=2.15) post(u,v,.45,1.22,.065,.065,zinc);
      }
      for (const e of S) {
        post(1.65,e*2.1,-18,2.65,.76,.42,0x5c432c);
        post(-5.81,e*1.51,0,2.05,.11,.11,zinc);
      }
      post(-5.87,0,0,2.15,.09,2.1,0x24333a);
      // Ground doors face the two one-metre access paths. Their sills
      // follow height_0_6 at the foot of each shaft, independently.
      const ground = (side<0 ? 11.98 : 11.6) - y;
      for (const e of S) post(-5.88,e*.54,ground-.2,ground+2.25,.1,1.03,0x29383f);
      post(-5.9,0,ground+2.23,ground+2.38,.29,2.34,zinc);
      for (let i=0;i<5;i++) {
        const h=-3.15*i;
        for (const e of S) {
          const step = h-(e>0 ? 0 : 1.575);
          beam([.45-1.8*e,1.02*e,step],[.45+1.8*e,1.02*e,step-1.575],1.72,.28,0x707475);
          beam([.45-1.8*e,1.96*e,step+.44],[.45+1.8*e,1.96*e,step-1.135],.18,.89,white);
        }
      }
      post(-3.25,.69,12.54,14.85,.13,.13,zinc);
      for (let i=0,j=roof.length-1;i<roof.length;j=i++) {
        const a=roof[j], b=roof[i], up=v=>[v[0],v[1]+1.05,v[2]];
        bar(up(a),up(b),.087,.08,zinc);
        bar(a,up(a),.08,.08,zinc);
        bar(lip[i],glass[i],.12,.16,dark);
      }
      continue;
    }
    // The landing ends at the shaft. Keep a clear passage beneath.
    beam([link,0,-deck.t*.5],[-4,0,-deck.t*.5],4,deck.t,white);
    // The lift, stairwell spine and returns run all the way to the park.
    post(-3.75,0,-18,2.65,4.2,4.1,white);
    post(3.05,0,-18,2.65,1.4,4.1,white);
    for (let i=0;i<5;i++) {
      const h=-3.15*i;
      beam([-2.1,0,h-.1],[4.75,0,h-.1],4.7,.24,white,1);
    }
    ring(bottom,lip,white);
    ring(lip,sash,[0x09141b,0x06111a,0x183949,0x113040]);
    ring(sash,sill,0x263137);
    ring(sill,glass,[0x081921,0x06151d,0x235166,0x193e55]);
    ring(glass,roof,0x697173);
    const cap = (ring,h,color,up) => {
      const centre=p(0,0,h);
      for (let i=0;i<ring.length;i+=2) quad(centre,ring[i],ring[i+1],ring[(i+2)%ring.length],color,[0,up,0]);
    };
    cap(bottom,2.2,0x666761,-1);
    cap(roof,10.25,0x434944,1);
    post(-3.6,0,10.18,12.45,4.3,4.4,0x373b3d);
    bar(p(-3.6,0,12.4),p(-3.6,0,12.66),4.65,4.7,0x707474,1,ax);
    for (let i=0,j=roof.length-1;i<roof.length;j=i++) {
      // A few lit bays on each floor. Keep the glow on the glass.
      for (const [line,c] of [[sash,0xffb56d],[glass,0xffdb9a]]) {
        const window = v=>[v[0],v[1]-.26,v[2]];
        if (i%2 === +(line===glass)) glow(window(line[j]),window(line[i]),.28,.32,c);
      }
    }
  }
}
