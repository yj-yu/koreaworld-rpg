import { pavementLevel } from '../airports/layout.js';
// [BLDG-B] Regional open ground at night (gpu-a shots-1213-v Songdo 4: 37.3900,126.6380 and 37.3930,126.6370; Dunsan 5: 36.3510,127.3840):
//   lamps stood only along the big roads, so wide paved slabs between a few large buildings, satellite parking lots and park paths
//   were pitch dark at 19 h. No other layer lights them: block-yards.js takes paved (cover 0) yards with 4+ buildings within 100 m outside
//   the station, lot and apt-lots circles; apt-night.js lights apartment stall rows; park-props.js covers Seoul parks only; small-parks.js
//   has no lamps. Procedural ESTIMATE (no lamp positions in any data set): regional chunks only (chunks not in the Seoul manifest).
// 1. Open hard ground: cover 0 (paving), 6 (stone plaza), 14 (asphalt lot) and 16..31 (striped lot) on a 2 m grid over the chunk + 40 m.
//    Cells 7 m or more clear of buildings, roads (class <= 5, 0.5 m; walkways of class 6 to 9 cross plazas and do not split them) and other cover, 9 m or more from what other layers place
//    (apt-grounds, apt-lots, small park rings, station / lot / rest area circles), 10 m or more from the yards block-yards takes (its
//    yard rule is repeated here exactly) form clumps of 40+ cells (160 m2). A clump counts if 2+ buildings stand within 150 m of its
//    middle and a class <= 3 road runs within 250 m (built-up). Lamps on a 26 m lattice along the clump's main axis (or one at the
//    clearest cell); on paving (cover 0) only within 60 m of a building (vacant tracts stay dark), lots always: pole 0.16 x 6.5 m, arm 1.2 m, head; pool 9 x 9 m.
// 2. Park paths: class 6 and 7 ways (pedestrian, footway, path, cycleway) whose point and lamp spot lie on park ground (cover 2 park or
//    grass, 5, 15 shaded lawn; not forest 1 or farmland 11, so hill trails and farm tracks stay dark), 8 m or more from roads of class
//    <= 5 (street lamps), 8 m or more from the lines river-parks.js and promenades.js light themselves (their data), 3+ buildings within 250 m.
//    Stations every 25 m of the world projection of each segment on its own direction (the same spots when a way is split at a chunk
//    edge), left of the way at half width + 0.7 m: pole 0.12 x 4.2 m, arm 0.8 m, head; pool 8 x 6 m.
//    [BLDG-B] Village lanes: inside a VILLAGE_LAMPS circle the lanes (class 4 to 7) get low lamps (pole 3 m, arm 0.5 m) at the same
//    stations, with no ground, street or building rule (the village has no street lamps; its lanes are the only ways). Hahoe folk
//    village, Andong (gpu-a shots-1215-a hh0 to hh4 near 36.5390,128.5180: 0 lamps within 80 m, pitch dark at 20 h). ESTIMATED: low
//    lane lamps as in Korean folk villages; positions from the rule, no lamp data.
//    [BLDG-B] Their kind is 'vil' (gpu-a shots-1215-e: 6 to 20 lamps counted near hh0 to hh4 but almost no light on the ground at
//    20 h): a wider pool (11 x 9 m, shrinking down to 0.3 on uneven ground) and a second pool of 0.55 its size on the same spot. The
//    pool material screens (streetlights.js makePoolMat), so the stacked core is brighter but never passes white.
//    [BLDG-B] Garden parks (public/props/park-walks.json areas and walks, scripts/bake-hill-walks.mjs --set park: Taehwagang National
//    Garden, Ulsan; gpu-a shots-1215-h th0 to th4: 2 to 47 lamps within 80 m, th2 nearly black at 20 h): inside the OSM outline the
//    garden's lanes (roads of class above the area's keep, up to 7: closed to cars by traffic-ext/car-free.js) and the park walks get
//    park lamps at the same stations (pole 4.2 m, arm 0.8 m), with no ground, street or building rule; kind 'park', the village pools
//    (wide pool, shrinking down to 0.3, with the brighter core). Not within 8 m of a line another layer lights, nor in bldg-d's garden
//    beds and bamboo (props/garden-walks.json sites[*].f, 1 m round) or 2.7 m from their garden paths (sites[*].w: 2.4 m gravel + 1.5 m).
//    Where that file has a site, its paths replace park-walks.json's walks park-<site> (the same OSM paths), lamped 2.8 m off. ESTIMATED positions
// All lamps 16 m or more apart; a lamp is dropped if its foot is in a building or 0.3 m from a road (the head may hang over a path).
// Meshes: unit boxes open-lamps (Lambert + instanceColor, DC +1); at night heads open-lamp-heads and pools open-lamp-pools (the street
// lamp pool material, shared like promenades.js, DC +2 at night only). No collider. Outside the bundle (public/props, outside totalJS):
// src/street-props-bundle.js loads it on first use, make(L).create(o).
import { make as makeGrounds } from './apt-grounds.js';
import { make as makeLots } from './apt-lots.js';
import { markFormerBuildings, nearLantern } from './block-yards.js';
import { boxesRound, waitForPlaygrounds } from '../grounds/playgrounds/real.js';
import { mappedPoints } from '../grounds/points/real.js';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, run } = L;
  const { max: Mmax, min: Mmin, floor: Mfloor, hypot: Mhypot, atan2: Matan2, abs: Mabs, cos: Mcos, sin: Msin, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const POLE = lin([0.42, 0.44, 0.46]), HEAD = lin([0.96, 0.93, 0.82]);
  const AG = makeGrounds(L), AL = makeLots(L);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // block-yards.js values (its yard rule is repeated to leave its yards to it)
  const C0 = 500, G = 2, PAD = 40, CORE = 9, WIDE = 3, MINC = 60, TALL = 20, TR = 200, TA = 4000;
  const CLR = 7, XCLR = 9, BYCLR = 10, MINL = 40, SP = 26, PSP = 25, GAP = 16;
  const RAIL_CLR = 15, DOOR_R = 45, LOT_CLR = 12;
  // [name, lat, lon, radius m] (see 2. above; the same circle as npc/regional-crowd.js VISIT_SITES Hahoe)
  const VILLAGE_LAMPS = [['Hahoe', 36.5394, 128.5175, 450]];
  const hard = k => k === 0 || k === 6 || k === 14 || k >= 16, park = k => k === 2 || k === 5 || k === 15;
  // [BLDG-B] a KTX station circle keeps its doors (4th: [[x, z]], the forecourt; see placeSteps rails); a station or market car park site
  //   (lot-gates.json) keeps the points of its lots (5th: gate, stalls, lanes in and out; see placeSteps LOT_CLR)
  const exOf = ([ktx, lots, rest]) => [...(ktx?.s || []).map(q => [q[1], q[2], 300, (q[3] || []).map(d => [d[0], d[1]])]), ...(lots?.sites || []).map((q, i) => [q[2], q[3], 300, null, (lots.lots || []).filter(l => l[1] === i).flatMap(l => [l[3], ...(l[6] || []), ...(l[7] || []), ...(l[8] || [])].filter(p => p?.length >= 2).map(p => [p[0], p[1]]))]), ...(rest?.sites || []).map(q => [q.o[0], q.o[1], 250])];
  // small parks (small-parks-data.js SMALL_PARKS) -> [[x0, z0, x1, z1, ring]] (block-yards.js parksOf)
  const parksOf = data => (data || []).map(([x, z, , , , Gp = []]) => { const r = []; for (let i = 0; i + 1 < Gp.length; i += 2) r.push(x + Gp[i] / 10, z + Gp[i + 1] / 10); let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (let i = 0; i < r.length; i += 2) { a0 = Mmin(a0, r[i]); a1 = Mmax(a1, r[i]); b0 = Mmin(b0, r[i + 1]); b1 = Mmax(b1, r[i + 1]); } return [a0, b0, a1, b1, r]; });
  // [BLDG-B] [park-walks.json, garden-walks.json] -> { areaAt(x, z) -> area | null, walks: [flat paths], avoid(x, z) } or null
  const gardenOf = ([pw, gw]) => {
    const AR = (pw?.areas || []).map(a => { const rings = a.rings || []; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const g of rings) for (let i = 0; i + 1 < g.length; i += 2) { x0 = Mmin(x0, g[i]); x1 = Mmax(x1, g[i]); z0 = Mmin(z0, g[i + 1]); z1 = Mmax(z1, g[i + 1]); } return { keep: a.keep ?? 2, rings, box: [x0, z0, x1, z1] }; });
    if (!AR.length) return null;
    const inRing = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
    const areaAt = (x, z) => AR.find(a => x >= a.box[0] && x <= a.box[2] && z >= a.box[1] && z <= a.box[3] && a.rings.some(g => inRing(x, z, g))) || null;
    const sd = (x, z, ax, az, bx, bz) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = l2 ? Mmax(0, Mmin(1, ((x - ax) * vx + (z - az) * vz) / l2)) : 0; return Mhypot(x - ax - vx * t, z - az - vz * t); };
    const G = Object.values(gw?.sites || {}), F = G.flatMap(g => (g.f || []).map(r => r.slice(1))), W = G.flatMap(g => (g.w || []).map(r => r.slice(1)));
    const nearP = (x, z, P, d) => { for (let i = 2; i + 1 < P.length; i += 2) if (sd(x, z, P[i - 2], P[i - 1], P[i], P[i + 1]) < d) return true; return false; };
    const avoid = (x, z) => F.some(P => inRing(x, z, P) || nearP(x, z, [...P, P[0], P[1]], 1)) || W.some(P => nearP(x, z, P, 2.7));
    // walks [flat path, offset m]: park-walks.json's (1.7 m: about 2 m wide) but for the sites garden-walks.json has, and those (2.8 m)
    const own = (pw?.walks || []).filter(w => !gw?.sites?.[w.id.replace(/^park-/, '')]).flatMap(w => w.paths.map(P => [P, 1.7]));
    return { areaAt, walks: [...own, ...W.map(P => [P, 2.8])], avoid };
  };
  // lit lines [river-parks.json, bike-paths.json, seafronts.json, promenades.json] -> (x, z, d) => near a line (50 m grid of segments)
  const litOf = ([rp, bike, sea, prom]) => {
    const P = [...(rp?.rivers || []).flatMap(r => r.paths.map(q => q.pts)), ...(bike?.rivers || []).flatMap(r => r.paths), ...(sea?.fronts || []).flatMap(f => f.paths), ...(prom?.beaches || []).flatMap(b => b.paths)];
    // Store each path once, retaining all double precision coordinates.
    // Grid cells link to offsets into that buffer instead of allocating
    // one JS array for every segment and another for every occupied cell.
    const points = new Float64Array(P.reduce((n, p) => n + p.length, 0));
    const heads = new Map(), links = [], C = 50, key = (i, j) => i * 100003 + j;
    let start = 0;
    for (const path of P) {
      points.set(path, start);
      const end = start + path.length;
      for (let i = start; i + 3 < end; i += 2) {
        const x0 = Mfloor(Mmin(points[i], points[i + 2]) / C);
        const x1 = Mfloor(Mmax(points[i], points[i + 2]) / C);
        const z0 = Mfloor(Mmin(points[i + 1], points[i + 3]) / C);
        const z1 = Mfloor(Mmax(points[i + 1], points[i + 3]) / C);
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
          const k = key(x, z), previous = heads.get(k) ?? -1;
          heads.set(k, links.length);
          links.push(i, previous);
        }
      }
      start = end;
    }
    return (x, z, d) => {
      const x1 = Mfloor((x + d) / C), z1 = Mfloor((z + d) / C);
      for (let a = Mfloor((x - d) / C); a <= x1; a++) for (let b = Mfloor((z - d) / C); b <= z1; b++) {
        for (let link = heads.get(key(a, b)) ?? -1; link >= 0; link = links[link + 1]) {
          const i = links[link], ax = points[i], az = points[i + 1];
          const vx = points[i + 2] - ax, vz = points[i + 3] - az, l2 = vx * vx + vz * vz;
          const t = l2 ? Mmax(0, Mmin(1, ((x - ax) * vx + (z - az) * vz) / l2)) : 0;
          if (Mhypot(x - ax - vx * t, z - az - vz * t) < d) return true;
        }
      }
      return false;
    };
  };
  // returns [{ x, y (middle), z, yaw, s, col, lh? (night head), k? ('plaza' | 'path') }]
  //   record placeSteps.last = { plaza: n, path: n, lamps: [{ x, z, k }], clumps: [{ x, z, cells }] }
  // ex = [[x, z, r]] (station, lot, rest area circles), parks = small park rings, mk = apt-lots circles [{ x, z, r }]
  // lit(x, z, d): within d m of a line another layer lights (river-parks.js paths, promenades.js river, sea front and beach lines)
  function* placeSteps({ tx, tz, coll: own = [], blds, bAt, rd, H, cover, roads = [], ex = [], parks = [], mk = [], lit = null, rails = null, O = null, garden = null, yardExclusions = [], formerBuildings = [], mapped = null }) {
    const out = [], rec = { plaza: 0, path: 0, vil: 0, park: 0, lamps: [], clumps: [] };
    placeSteps.last = rec;
    if (!cover) return out;
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const x0 = tx * C0 - PAD, z0 = tz * C0 - PAD, n = (C0 + 2 * PAD) / G, N = n * n;
    const cx_ = i => x0 + (i % n + 0.5) * G, cz_ = i => z0 + (Mfloor(i / n) + 0.5) * G;
    // BM building cells; FW walkway cells (class 6 to 9 way, 0.5 m); K: 0 blocked (building, class <= 5 road), 1 cover 0, 2 other hard cover, 3 anything else
    // [BLDG-B] in a KTX station circle (doors given, rails known) bare ground (cover 12, WorldCover bare) counts as paving: the station
    //   forecourts come out bare there (Daejeon station plaza 36.33288,127.43309: paving cut up by bare patches, no clump of 7 m clear cells)
    const KC = rails ? ex.filter(e => e[3]?.length) : [], inKtx = (x, z) => KC.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r);
    const K = new Uint8Array(N), BM = new Uint8Array(N), FW = new Uint8Array(N);
    for (let j = 0; j < n; j++) {
      if (j % 16 === 0) yield;
      for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * G, z = z0 + (j + 0.5) * G; const q = j * n + i; if (inB(x, z)) { BM[q] = 1; continue; } if (rd(x, z, 0.5, 5, 0, 1)) continue; if (rd(x, z, 0.5, 9, 6, 1)) FW[q] = 1; const k = cover(x, z); K[q] = k === 0 || k === 12 && inKtx(x, z) ? 1 : hard(k) ? 2 : 3; }
    }
    const ob = own.filter(b => isBldg(b) && b.pts?.length >= 6).map(b => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.top - H((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) >= TALL ? (b.x1 - b.x0) * (b.z1 - b.z0) : 0]);
    const bc = (blds || own).filter(b => isBldg(b)).map(b => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]);
    if (formerBuildings.length) markFormerBuildings(formerBuildings, { tx, tz, x0, z0, n, G, H, pip, TALL, centres: ob, nearby: bc },
      q => { K[q] = FW[q] = 0; BM[q] = 1; });
    // chamfer distance (m) to the nearest cell where open(q) is false (2 / 2.83, as block-yards.js)
    const DG = G * Math.SQRT2;
    const cham = open => {
      const D = new Float32Array(N);
      for (let q = 0; q < N; q++) D[q] = open(q) ? 1e9 : 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = j * n + i; let d = D[q]; if (!d) continue;
        if (i) d = Mmin(d, D[q - 1] + G); if (j) { d = Mmin(d, D[q - n] + G); if (i) d = Mmin(d, D[q - n - 1] + DG); if (i < n - 1) d = Mmin(d, D[q - n + 1] + DG); }
        D[q] = d;
      }
      for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) {
        const q = j * n + i; let d = D[q]; if (!d) continue;
        if (i < n - 1) d = Mmin(d, D[q + 1] + G); if (j < n - 1) { d = Mmin(d, D[q + n] + G); if (i < n - 1) d = Mmin(d, D[q + n + 1] + DG); if (i) d = Mmin(d, D[q + n - 1] + DG); }
        D[q] = d;
      }
      return D;
    };
    // masks: X = other layers' ground (apt-grounds, apt-lots, small parks, circles); BX = block-yards' exclusions (its own ex + apt-lots circles)
    const X = new Uint8Array(N), BX = new Uint8Array(N);
    const mark = (M, a0, b0, a1, b1, f) => { for (let j = Mmax(0, Mfloor((b0 - z0) / G)); j <= Mmin(n - 1, Mfloor((b1 - z0) / G)); j++) for (let i = Mmax(0, Mfloor((a0 - x0) / G)); i <= Mmin(n - 1, Mfloor((a1 - x0) / G)); i++) if (!f || f(x0 + (i + 0.5) * G, z0 + (j + 0.5) * G)) M[j * n + i] = 1; };
    const box = (M, it) => { const r = Mmax(Mabs(it.s?.[0] || 0), Mabs(it.s?.[2] || 0)) / 2 + 3; mark(M, it.x - r, it.z - r, it.x + r, it.z + r); };
    for (const it of yield* AG.placeSteps({ coll: own, bAt, rd, H, roads })) { box(X, it); box(BX, it); }
    for (const it of yield* AL.placeSteps({ tx, tz, coll: own, bAt, rd, H, roads, mk })) box(X, it);
    for (const [a0, b0, a1, b1, ring] of parks) if (a1 + 3 > x0 && a0 - 3 < x0 + n * G && b1 + 3 > z0 && b0 - 3 < z0 + n * G) for (const M of [X, BX]) mark(M, a0 - 3, b0 - 3, a1 + 3, b1 + 3, (x, z) => [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => pip(x + a, z + b, ring)));
    const circ = (M, ex0, ez0, r) => { if (ex0 + r > x0 && ex0 - r < x0 + n * G && ez0 + r > z0 && ez0 - r < z0 + n * G) mark(M, ex0 - r, ez0 - r, ex0 + r, ez0 + r, (x, z) => (x - ex0) ** 2 + (z - ez0) ** 2 < r * r); };
    // [BLDG-B] a KTX station circle (doors given) with the rail lines known (rails: [[ax, az, bx, bz]], public/korea/rw tiles): only the
    //   ground within RAIL_CLR m of a track and within DOOR_R m of a door (ktx-forecourts.js) is left out, so the station plazas get lamps
    //   (gpu-a shots-1214-q: Daejeon station plaza 36.33288,127.43309 had no lamp within 80 m at 20 h; the 300 m circle left out all of it)
    //   while the track yards stay dark (cover 0 like the plaza). Block-yards still leaves the whole circle (BX).
    //   A car park site (lot points given) leaves out only the ground within LOT_CLR m of its lots' gate, stalls and lanes (the lot-gates
    //   layer's own things), not its 300 m circle (the same plaza lay 73 m from the Daejeon station site).
    for (const [a, b, r, doors, lp] of ex) {
      circ(BX, a, b, r);
      if (lp?.length) { if (a + r > x0 && a - r < x0 + n * G && b + r > z0 && b - r < z0 + n * G) for (const [px, pz] of lp) circ(X, px, pz, LOT_CLR); continue; }
      if (!doors?.length || !rails) { circ(X, a, b, r); continue; }
      if (!(a + r > x0 && a - r < x0 + n * G && b + r > z0 && b - r < z0 + n * G)) continue;
      for (const [dx, dz] of doors) circ(X, dx, dz, DOOR_R);
      for (const [ax, az, bx, bz] of rails) {
        if (Mmax(ax, bx) + RAIL_CLR < x0 || Mmin(ax, bx) - RAIL_CLR > x0 + n * G || Mmax(az, bz) + RAIL_CLR < z0 || Mmin(az, bz) - RAIL_CLR > z0 + n * G) continue;
        if (Mhypot((ax + bx) / 2 - a, (az + bz) / 2 - b) > r + 400) continue;
        const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
        mark(X, Mmin(ax, bx) - RAIL_CLR, Mmin(az, bz) - RAIL_CLR, Mmax(ax, bx) + RAIL_CLR, Mmax(az, bz) + RAIL_CLR, (x, z) => { const t = Mmax(0, Mmin(1, ((x - ax) * vx + (z - az) * vz) / l2)); return Mhypot(x - ax - vx * t, z - az - vz * t) < RAIL_CLR; });
      }
    }
    for (const m of mk) circ(BX, m.x, m.z, m.r);
    yield;
    const own0 = q => Mfloor(cx_(q) / C0) === tx && Mfloor(cz_(q) / C0) === tz;
    // block-yards.js yards (same rule): cores 9 m clear on cover 0, 60+ cells of this chunk, a town centre (its dense(): 4+ own buildings
    // within 100 m, or 2+ towers of TALL m or more within TR m with TA m2 of footprint, ed7d40564: Songdo), grown to 3 m
    const DB = cham(q => K[q] === 1 && !FW[q]), BY = new Uint8Array(N), lab = new Int32Array(N);
    const dense = (cx, cz, r) => { let k = 0, t = 0, a = 0; for (const [bx, bz, f] of ob) { const d = Mhypot(bx - cx, bz - cz); if (d < r) k++; if (f && d < TR) { t++; a += f; } } return k >= 4 || t >= 2 && a >= TA; };
    const flood = (s, ok, M, id) => { const st = [s], cells = []; M[s] = id; while (st.length) { const q = st.pop(); cells.push(q); const i = q % n, j = (q - i) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; const r = jj * n + ii; if (!M[r] && ok(r)) { M[r] = id; st.push(r); } } } return cells; };
    let nl = 0;
    for (let s = 0; s < N; s++) {
      if (lab[s] || DB[s] < CORE || BX[s] || !own0(s)) continue;
      const cells = flood(s, r => DB[r] >= CORE && !BX[r] && own0(r), lab, ++nl);
      if (cells.length < MINC) continue;
      let cx = 0, cz = 0; for (const q of cells) { cx += cx_(q); cz += cz_(q); } cx /= cells.length; cz /= cells.length;
      if (!dense(cx, cz, 100)) continue;
      const wide = [...cells]; for (const q of cells) BY[q] = 1;
      for (let k = 0; k < wide.length; k++) { const q = wide[k], i = q % n, j = (q - i) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; const r = jj * n + ii; if (!BY[r] && DB[r] >= WIDE && !BX[r]) { BY[r] = 1; wide.push(r); } } }
    }
    yield;
    const DH = cham(q => K[q] === 1 || K[q] === 2), DX = cham(q => !X[q]), DY = cham(q => !BY[q]), DBm = cham(q => !BM[q]);
    yield;
    const bN = (x, z, R) => { let c = 0; for (const [bx, bz] of bc) if (Mabs(bx - x) < R && Mabs(bz - z) < R && Mhypot(bx - x, bz - z) < R) c++; return c; };
    const bigNear = (x, z, R) => roads.some(r => r.c <= 3 && r.pts?.some(([a, b]) => Mhypot(a - x, b - z) < R));
    const lamps = [];
    const clear = (x, z) => lamps.every(l => Mhypot(l.x - x, l.z - z) >= GAP);
    const free = (x, z, d) => !inB(x, z) && !rd(x, z, d, 9, 0, 1);
    // one lamp: pole, arm toward (ax, az), head (lh); dropped if the foot is in a building or on a road, or the head in a building
    const lamp = (x, z, ax, az, ht, arm, w, k) => {
      if (pavementLevel(x,z) != null) return false;
      const hx = x + ax * arm, hz = z + az * arm;
      // [BLDG-B] none by the palace lanterns either (block-yards.js nearLantern)
      if (!free(x, z, 0.3) || inB(hx, hz) || !clear(x, z) || nearLantern(x, z) || mapped?.('lamp', x, z)) return false; // mapped: a lamp of the map stands near
      if (yardExclusions.some(p => pip(x, z, p) || pip(hx, hz, p))) return false;
      const g = H(x, z), yaw = Matan2(ax, az);
      out.push({ x, y: g + ht / 2, z, yaw, s: [w, ht, w], col: POLE, k });
      out.push({ x: x + ax * arm / 2, y: g + ht - 0.05, z: z + az * arm / 2, yaw, s: [0.08, 0.08, arm], col: POLE, k });
      out.push({ x: hx, y: g + ht - 0.2, z: hz, yaw, s: [0.42, 0.16, 0.28], col: HEAD, lh: 1, k });
      lamps.push({ x, z, k }); rec[k]++;
      return true;
    };
    // 1. open hard ground
    // paving (cover 0) is lit only within 60 m of a building (a plaza, not a vacant tract); lot cover always
    const near = (x, z) => { const q = Mfloor((z - z0) / G) * n + Mfloor((x - x0) / G); return K[q] === 2 || DBm[q] <= 60; };
    const cand = q => own0(q) && DH[q] >= CLR && DX[q] >= XCLR && DY[q] >= BYCLR;
    const cl = new Int32Array(N); let nc = 0;
    for (let s = 0; s < N; s++) {
      if (cl[s] || !cand(s)) continue;
      const cells = flood(s, cand, cl, ++nc);
      if (s % 8 === 0) yield;
      if (cells.length < MINL) continue;
      let cx = 0, cz = 0; for (const q of cells) { cx += cx_(q); cz += cz_(q); } cx /= cells.length; cz /= cells.length;
      if (bN(cx, cz, 150) < 2 || !bigNear(cx, cz, 250)) continue;
      rec.clumps.push({ x: cx, z: cz, cells: cells.length });
      let sxx = 0, szz = 0, sxz = 0;
      for (const q of cells) { const dx = cx_(q) - cx, dz = cz_(q) - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
      const th = 0.5 * Matan2(2 * sxz, sxx - szz), ux = Mcos(th), uz = Msin(th), vx = -uz, vz = ux;
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const q of cells) { const dx = cx_(q) - cx, dz = cz_(q) - cz, u = dx * ux + dz * uz, v = dx * vx + dz * vz; u0 = Mmin(u0, u); u1 = Mmax(u1, u); v0 = Mmin(v0, v); v1 = Mmax(v1, v); }
      const at = (x, z) => { const i = Mfloor((x - x0) / G), j = Mfloor((z - z0) / G); return i >= 0 && j >= 0 && i < n && j < n && cl[j * n + i] === nc; };
      let got = 0;
      for (let u = Mfloor(u0 / SP) * SP + SP / 2; u <= u1; u += SP) for (let v = Mfloor(v0 / SP) * SP + SP / 2; v <= v1; v += SP) {
        const x = cx + ux * u + vx * v, z = cz + uz * u + vz * v;
        if (at(x, z) && near(x, z) && lamp(x, z, ux, uz, 6.5, 1.2, 0.16, 'plaza')) got++;
      }
      if (!got) { let b = -1; for (const q of cells) if ((b < 0 || DH[q] > DH[b]) && near(cx_(q), cz_(q))) b = q; if (b >= 0) lamp(cx_(b), cz_(b), ux, uz, 6.5, 1.2, 0.16, 'plaza'); }
    }
    yield;
    // 2. park paths
    // class <= 5 roads within d (rd only sees segments whose box, padded by its own small margin, covers the query cell)
    const RG = new Map(), RC = 25, rk = (i, j) => i * 100003 + j, RD = 8;
    for (const r of roads) if (r.c <= 5 && r.pts?.length > 1) for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], m = r.w / 2 + RD, a = [ax, az, bx, bz, r.w / 2];
      for (let gi = Mfloor((Mmin(ax, bx) - m) / RC); gi <= Mfloor((Mmax(ax, bx) + m) / RC); gi++) for (let gj = Mfloor((Mmin(az, bz) - m) / RC); gj <= Mfloor((Mmax(az, bz) + m) / RC); gj++) { const k = rk(gi, gj); let l = RG.get(k); if (!l) RG.set(k, l = []); l.push(a); }
    }
    const street = (x, z) => (RG.get(rk(Mfloor(x / RC), Mfloor(z / RC))) || []).some(([ax, az, bx, bz, hw]) => { const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, t = l2 ? Mmax(0, Mmin(1, ((x - ax) * vx + (z - az) * vz) / l2)) : 0; return Mhypot(x - ax - vx * t, z - az - vz * t) < hw + RD; });
    const inX = (x, z) => { const i = Mfloor((x - x0) / G), j = Mfloor((z - z0) / G); return i < 0 || j < 0 || i >= n || j >= n || X[j * n + i]; };
    // [BLDG-B] VILLAGE_LAMPS circles in world metres (O: the manifest origin; none without one)
    const vil = O ? VILLAGE_LAMPS.map(([, la, lo, rr]) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz, rr]) : [];
    const inVil = (x, z) => vil.some(([vx, vz, vr]) => Mhypot(x - vx, z - vz) <= vr);
    // [BLDG-B] a garden park lamp at (x, z) for the way spot (px, pz) running (dx, dz)
    const parkLamp = (px, pz, x, z, dx, dz) => { if (!inX(x, z) && cover(x, z) !== 3 && !lit?.(px, pz, 8) && !garden.avoid(x, z)) lamp(x, z, dz, -dx, 4.2, 0.8, 0.12, 'park'); };
    let k = 0;
    for (const r of roads) {
      const vl = vil.length && r.c >= 4 && r.c <= 7 && r.pts?.length > 1 && r.pts.some(([x, z]) => inVil(x, z));
      // [BLDG-B] a garden lane: class above the area's keep, up to 7, with a point inside a garden outline
      const gl = garden && r.c <= 7 && r.pts?.length > 1 && r.pts.some(([x, z]) => { const a = garden.areaAt(x, z); return a && r.c > a.keep; });
      if (((r.c !== 6 && r.c !== 7) && !vl && !gl) || r.bridge || !(r.pts?.length > 1)) continue;
      if (++k % 16 === 0) yield;
      const off = r.w / 2 + 0.7;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], Ls = Mhypot(bx - ax, bz - az); if (Ls < 1) continue;
        const dx = (bx - ax) / Ls, dz = (bz - az) / Ls, g0 = ax * dx + az * dz;
        for (let s = ((PSP - (g0 % PSP)) % PSP + PSP) % PSP; s <= Ls; s += PSP) {
          const px = ax + dx * s, pz = az + dz * s;
          if (Mfloor(px / C0) !== tx || Mfloor(pz / C0) !== tz) continue;
          // left of the way, arm back over it
          const x = px - dz * off, z = pz + dx * off;
          if (vl && inVil(px, pz)) { if (!inX(x, z) && cover(x, z) !== 3) lamp(x, z, dz, -dx, 3, 0.5, 0.1, 'vil'); continue; }
          if (gl && garden.areaAt(px, pz)) { parkLamp(px, pz, x, z, dx, dz); continue; }
          if (r.c !== 6 && r.c !== 7) continue;
          if (!park(cover(px, pz)) || !park(cover(x, z)) || street(px, pz) || inX(x, z) || cover(x, z) === 3 || lit?.(px, pz, 8) || bN(px, pz, 250) < 3) continue;
          lamp(x, z, dz, -dx, 4.2, 0.8, 0.12, 'path');
        }
      }
    }
    // [BLDG-B] the garden park walks (park-walks.json lines or bldg-d's garden paths), left at their offset
    if (garden) for (const [P, off] of garden.walks) {
      if (!P.some((v, i) => !(i & 1) && v >= tx * C0 - 30 && v <= (tx + 1) * C0 + 30 && P[i + 1] >= tz * C0 - 30 && P[i + 1] <= (tz + 1) * C0 + 30)) continue;
      for (let i = 2; i + 1 < P.length; i += 2) {
        const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], Ls = Mhypot(bx - ax, bz - az); if (Ls < 1) continue;
        const dx = (bx - ax) / Ls, dz = (bz - az) / Ls, g0 = ax * dx + az * dz;
        for (let s = ((PSP - (g0 % PSP)) % PSP + PSP) % PSP; s <= Ls; s += PSP) {
          const px = ax + dx * s, pz = az + dz * s;
          if (Mfloor(px / C0) !== tx || Mfloor(pz / C0) !== tz || !garden.areaAt(px, pz)) continue;
          parkLamp(px, pz, px - dz * off, pz + dx * off, dx, dz);
        }
      }
    }
    rec.lamps = lamps;
    return out;
  }
  const MAX = 3000, LMAX = 800, LED = [1, 0.82, 0.64], GLOW = 9, LIFT = 0.29;
  // [BLDG-B] SIZE_MORE: the kinds after 'vil' (garden park lamps as the village ones)
  const SIZE = { plaza: [9, 9], path: [8, 6], vil: [11, 9] }, SIZE_MORE = { park: [11, 9] }, VIL_IN = 0.55, KS = [1, 0.8, 0.6, 0.45], KS_VIL = [...KS, 0.3];
  const RING = Array.from({ length: 8 }, (_, i) => [Mcos(i * PI / 4), Msin(i * PI / 4)]);
  // pool spot or null (promenades.js poolAt): shrink until the ground around is flat
  const poolAt = (Hf, it) => {
    const g = Hf(it.x, it.z), c = Mcos(it.yaw), s = Msin(it.yaw), [PX, PZ] = SIZE[it.k] || SIZE_MORE[it.k] || SIZE.path;
    for (const k of it.k === 'vil' || it.k === 'park' ? KS_VIL : KS) if (RING.every(([u, v]) => { const lx = u * PX * k, lz = v * PZ * k; return Mabs(Hf(it.x + lx * c + lz * s, it.z - lx * s + lz * c) - g) <= 0.35; })) return { x: it.x, y: g + LIFT, z: it.z, yaw: it.yaw, sx: PX * k, sz: PZ * k };
    return null;
  };
  const create = o => {
    const { scene } = o, Hf = o.heightAt, mk = AL.circlesOf(o);
    let ex = o.openLampsEx || null, parks = o.openLampsParks || null, litF = o.openLampsLit || null, litP = null, gardenF = o.openLampsGarden || null;
    const get = u => fetch(new URL(u, import.meta.url)).then(r => (r.ok ? r.json() : null)).catch(() => null);
    if (!parks) import('./small-parks-data.js').then(m => { parks = parksOf(m.SMALL_PARKS); }).catch(() => { parks = []; });
    let rails = o.openLampsRails === undefined ? undefined : o.openLampsRails;
    if (!ex) {
      Promise.all([get('../props-ext/ktx-stations.json'), get('../data/lot-gates.json'), get('./rest-areas.json'), import('../traffic-ext/toll-gates/load.js').then(m => m.tollCircles()).catch(() => [])]).then(a => { ex = [...exOf(a), ...a[3]]; });
    }
    // [BLDG-B] the rail lines round the KTX stations (public/korea/rw_{gx}_{gz}.json, 16 km tiles; tracks [cls, deltas x10]); null when a
    //   tile fails (the whole station circle is then left out as before)
    if (rails === undefined) get('../props-ext/ktx-stations.json').then(async k => {
      const S = (k?.s || []).map(q => [q[1], q[2]]), T = [...new Set(S.map(([x, z]) => Mfloor(x / 16000) + '_' + Mfloor(z / 16000)))], out = [];
      for (const t of T) {
        const j = await get('../korea/rw_' + t + '.json'); if (!j) { rails = null; return; }
        for (const [, a] of j.t || []) { let x = 0, z = 0, px = null, pz = null; for (let i = 0; i + 2 < a.length; i += 3) { x += a[i]; z += a[i + 1]; const X = x / 10, Z = z / 10; if (px !== null && S.some(([sx, sz]) => Mhypot(X - sx, Z - sz) < 800)) out.push([px, pz, X, Z]); px = X; pz = Z; } }
      }
      rails = out;
    });
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...HEAD), emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
    const hg = new THREE.BoxGeometry(0.42, 0.16, 0.28);
    const heads = new THREE.InstancedMesh(hg, hm, LMAX);
    heads.name = 'open-lamp-heads'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
    pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    let pools = null, src = null, lit = [], dirty = false;
    const glow = () => src?.material?.uniforms?.uGlow?.value || 0;
    const fill = () => {
      heads.count = 0;
      for (const it of lit) { if (heads.count >= LMAX) break; heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(1, 1, 1))); }
      heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere();
      if (pools) {
        pools.count = 0;
        for (const it of lit) {
          const p = pools.count < LMAX && Hf && poolAt(Hf, it); if (!p) continue;
          pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), S.set(p.sx, 1, p.sz)));
          // [BLDG-B] village lamps: the brighter core
          if (it.k === 'vil' && pools.count < LMAX) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y + 0.01, p.z), Q.setFromAxisAngle(UP, p.yaw), S.set(p.sx * VIL_IN, 1, p.sz * VIL_IN)));
          // [BLDG-B] and the garden park lamps
          if (it.k === 'park' && pools.count < LMAX) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y + 0.01, p.z), Q.setFromAxisAngle(UP, p.yaw), S.set(p.sx * VIL_IN, 1, p.sz * VIL_IN)));
        }
        pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere();
      }
      dirty = false;
    };
    const formerBuildings = (o.streamer?.yardClips || []).flatMap(c => c.blocks);
    const inner = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [420, 260], move: 60, target: 'coll', col: true,
      compute: function* (ctx) {
        if (!isKr(o, ctx)) return [];
        // the lit lines (about 250 KB) are fetched on the first regional chunk
        // [BLDG-B] with the garden park data (park-walks.json; bldg-d's garden-walks.json when there)
        if (!litF) litP ||= Promise.all([get('./river-parks.json'), get('../traffic-ext/bike-paths.json'), get('./seafronts.json'), get('./promenades.json'), get('./park-walks.json'), get('./garden-walks.json')]).then(a => { gardenF = gardenOf(a.slice(4)); litF = litOf(a); });
        while (!ex || !parks || !litF || rails === undefined) yield 'wait';
        yield* waitForPlaygrounds(ctx); // mapped playgrounds are left out like small parks
        return yield* placeSteps({ ...ctx, cover: o.coverAt, ex, parks: parks.concat(boxesRound((ctx.tx + 0.5) * 500, (ctx.tz + 0.5) * 500, 450)), mk, lit: litF, rails, O: o.manifest?.origin, garden: gardenF, formerBuildings, mapped: yield* mappedPoints(ctx), yardExclusions: o.streamer?.yardExclusions });
      },
      write: (it, i, m) => { m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s))); m.setColorAt(i, C.setRGB(...it.col)); },
      onRebuild: placed => { lit = placed.filter(it => it.lh); dirty = true; },
    });
    inner.mesh.name = 'open-lamps';
    return {
      get items() { return inner.items; }, get busy() { return inner.busy; }, mesh: inner.mesh, heads, get pools() { return pools; },
      update(t, p) {
        inner.update(t, p);
        if (!src) {
          src = scene.getObjectByName?.('streetlight-pools') || null;
          if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, LMAX); pools.name = 'open-lamp-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); dirty = true; }
        }
        const gl = glow();
        if (dirty && gl > 0.01) fill();
        hm.emissiveIntensity = GLOW * gl;
        heads.visible = heads.count > 0 && gl > 0.01;
        if (pools) pools.visible = pools.count > 0 && gl > 0.01;
      },
      dispose() { inner.dispose(); scene.remove(heads); hg.dispose(); hm.dispose(); if (pools) { scene.remove(pools); pools.dispose?.(); } pg.dispose(); },
    };
  };
  return { placeSteps, place: o => run(placeSteps(o)), exOf, parksOf, litOf, gardenOf, create, poolAt, SIZE, SIZE_MORE, VIL_IN };
}
