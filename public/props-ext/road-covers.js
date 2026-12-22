// Iron covers in the road surface that every Seoul street view shows: storm drain grates (빗물받이) in the gutter along the kerb and
//   round manhole covers (맨홀) on the carriageway, plus square utility vault covers. Before this the asphalt was spotless.
//   Where: grates at both road edges of class 1 to 5 ways about every 25 m (the usual design spacing is 20 to 30 m), the long side along
//   the kerb; manholes about every 45 m along each way at a random lane position, a square cover at one in four of those spots.
//   Every spot must be drawn road on all corners (collider kindAt 1), off crossing and stop bar paint, and nearly level.
//   Positions and spacing are estimates (the city's sewer and utility maps are not public in a usable form).
//   Drawing: one instanced flat mesh (+1 draw call within 220 m, 140 m on the low tier); the pattern (bars, rings, studs, rust) is drawn
//   in the shader from the cover kind in the instance y scale. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
// Tactile paving (점자블록, 2026-12-19) rides in the same mesh: kind 3 = warning dots (점형블록) across each painted crossing's landing,
//   0.3 m behind the kerb and 0.6 m deep, about as wide as the zebra; kind 4 = a 0.3 m guide strip (선형블록) leading from it into the
//   pavement (up to 2.4 m, while paved and clear). Crossings come from the drawn zebras (npc/crosswalk.js paintedCrossings). Layout follows
//   the Korean barrier-free rule of thumb; each site's real blocks are not surveyed (estimate).
const R = 220, RLOW = 140, MAX = 4500, BMAX = 1200, GRATE = 25, HOLE = 45;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// cover kinds: [length along the road, width across, name]
export const KIND = [[.9, .9, 'manhole'], [.9, .42, 'grate'], [.75, .75, 'vault'], [.6, 1, 'warning'], [1, .3, 'guide'], [2, 1, 'patch'], [6, .3, 'crack seal']]; // kind 7: bollard (own mesh)
import { paintedCrossings } from '../npc/crosswalk.js';

// tactile pads of one painted crossing end: [x, z, yaw, kind, along, across] or null
//   paved(x, z) -> pavement height or null (pavement, not road or paint, no building, no solid furniture)
// bollards across a crossing landing (Seoul guideline: 0.3 m behind the kerb, about 1.5 m apart, 0.8 to 1 m tall), at an estimated
//   55 % of landings: [x, z, yaw] for one warning pad [x, z, y, yaw, kind 3, along, across], placed on the road side of the pad
export const BOLLARD_SHARE = .55;
export function bollardLine(pad, seed) {
  if (hash(seed, 91) >= BOLLARD_SHARE) return [];
  const [x, z, , yaw, , along, across] = pad, ux = Math.cos(yaw), uz = -Math.sin(yaw), out = [];
  // pad local x runs from the kerb into the pavement: the line sits a little toward the kerb from the pad's front edge
  const cx = x - ux * (along / 2 + .05), cz = z - uz * (along / 2 + .05), n = Math.max(2, Math.ceil(across / 1.5 - 1e-9) + 1), sp = across / (n - 1);
  for (let i = 0; i < n; i++) { const s = -across / 2 + i * sp; out.push([cx + uz * s, cz - ux * s, yaw]); }
  return out;
}

export function tactileEnd(bar, dir, paved, clear = () => true) {
  const { x, z, ux, uz, w, depth } = bar, dx = ux * dir, dz = uz * dir, at = (t, s) => [x + dx * t - s * dz, z + dz * t + s * dx];
  let t0 = -1;
  for (let t = Math.max(.5, w - 1); t <= w + 3; t += .1) if (paved(...at(t, 0)) != null) { t0 = t; break; }
  if (t0 < 0) return null;
  const yaw = Math.atan2(-dz, dx);
  for (const pw of [Math.min(4.2, Math.max(1.2, (depth || 3.6) - .4)), 1.8, 1.2]) {
    const ys = [];
    for (const t of [t0 + .3, t0 + .9]) for (const s of [-pw / 2, 0, pw / 2]) { const y = paved(...at(t, s)); if (y == null) { ys.length = 0; break; } ys.push(y); }
    if (ys.length < 6 || Math.max(...ys) - Math.min(...ys) > .12) continue;
    const out = [[...at(t0 + .6, 0), Math.max(...ys), yaw, 3, .6, pw]];
    let L = 0;
    for (let t = t0 + .9 + .3; t <= t0 + .9 + 2.4 + 1e-6; t += .3) { const y = paved(...at(t, 0)); if (y == null || Math.abs(y - ys[0]) > .2 || !clear(...at(t, 0))) break; L = t - (t0 + .9); }
    if (L >= .9) { const y = paved(...at(t0 + .9 + L / 2, 0)); out.push([...at(t0 + .9 + L / 2, 0), Math.max(y, ys[0]), yaw, 4, L, .3]); }
    return out;
  }
  return null;
}

// candidate covers of one way: [x, z, yaw, kind] (yaw turns local x onto the road direction), before the surface checks
export function coverSpots(w, seed) {
  const out = [], P = w.pts;
  if (!P || P.length < 2 || w.bridge || w.ys || !(w.c >= 1 && w.c <= 5)) return out;
  const hw = (w.w || 4) / 2;
  let s0 = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, yaw = Math.atan2(-uz, ux);
    // grates on both edges at fixed spacing along the whole way (phase from the way seed), never within 6 m of a segment end
    const ph = hash(seed, 61) * GRATE;
    for (let s = Math.ceil((s0 - ph) / GRATE) * GRATE + ph; s < s0 + L; s += GRATE) {
      const t = s - s0;
      if (t < 6 || t > L - 6) continue;
      for (const sd of [-1, 1]) {
        if (hash(seed + Math.round(s), 62 + sd) < .12) continue; // some are missing or under parked cars
        const o = (hw - .34) * sd;
        out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, 1]);
      }
    }
    // wide arterials carry more utility lines under them (power, telecom, water, sewer, district heat): covers closer together as the
    //   road widens past 10 m (estimate: about every 21 m on a 21 m way)
    const HS = HOLE / Math.max(1, hw / 5), ph2 = hash(seed, 63) * HS;
    for (let s = Math.ceil((s0 - ph2) / HS) * HS + ph2; s < s0 + L; s += HS) {
      const t = s - s0 + (hash(seed + Math.round(s), 64) - .5) * 10;
      if (t < 5 || t > L - 5 || hw < 1.6) continue;
      const o = (hash(seed + Math.round(s), 65) * 2 - 1) * (hw - 1.1);
      out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, hash(seed + Math.round(s), 66) < .25 ? 2 : 0]);
    }
    // asphalt repair patches (굴착 복구 자국) on neighbourhood roads and alleys (c4, c5): a utility trench along one side, a square cut
    //   off the centre, or (alleys) a trench across the whole lane. About one per 35 m, sizes and spots estimated.
    if ((w.c === 4 || w.c === 5) && hw >= 1.5 && hw <= 4) {
      const ph3 = hash(seed, 67) * 35;
      for (let s = Math.ceil((s0 - ph3) / 35) * 35 + ph3; s < s0 + L; s += 35) {
        const r = hash(seed + Math.round(s), 68), t = s - s0 + (hash(seed + Math.round(s), 69) - .5) * 12, sd = hash(seed + Math.round(s), 70) < .5 ? -1 : 1;
        if (r < .45 || t < 4 || t > L - 4) continue;
        const kind = hash(seed + Math.round(s), 71);
        let o, l, b;
        if (kind < .45) { l = 2.4 + kind * 3.5; b = .6 + kind * .6; o = (hw - .45 - b / 2) * sd; }
        else if (kind < .8 || w.c !== 5) { l = 1.1 + (kind - .45) * 3; b = .9 + (kind - .45) * 2; o = Math.min(hw * .45, hw - .4 - b / 2) * sd; }
        else { l = .6 + (kind - .8) * 2; b = 2 * hw - .5; o = 0; }
        if (b < .4) continue;
        out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, 5, l, b]);
      }
    }
    // crack sealing (균열 실링): black tar lines poured into cracks on the main roads (c1 to c3), mostly along the wheel paths, some across
    //   a lane; about one per 30 m of road (estimate)
    if (w.c >= 1 && w.c <= 3 && hw >= 3) {
      const ph4 = hash(seed, 72) * 30;
      for (let s = Math.ceil((s0 - ph4) / 30) * 30 + ph4; s < s0 + L; s += 30) {
        const h = hash(seed + Math.round(s), 73), t = s - s0 + (hash(seed + Math.round(s), 74) - .5) * 14, o = (hash(seed + Math.round(s), 75) * 2 - 1) * (hw - 1.2);
        if (h < .3 || t < 6 || t > L - 6) continue;
        if (h < .75) { const l = 3 + h * 6; if (t - l / 2 < 2 || t + l / 2 > L - 2) continue; out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw + (h - .5) * .12, 6, l, .3]); }
        else out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw + Math.PI / 2 + (h - .87) * .6, 6, 2.2 + h * 1.2, .3]);
      }
    }
    s0 += L;
  }
  return out;
}

export function createRoadCovers({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D();
  let mesh = null, bol = null, key = '', dead = 0, EX = null;
  // subway exit points (public/data/subway-stations.json): a guide strip stops short of an exit structure (its walls are not solid colliders)
  fetch(new URL('data/subway-stations.json', document.baseURI)).then(r => r.json()).then(j => {
    const o = G()?.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, M = new Map();
    for (const st of j.stations || []) for (const e of st.exits || []) { const x = (e[1] - o.lon) * o.kx, z = -(e[0] - o.lat) * o.kz, k = Math.floor(x / 20) + ',' + Math.floor(z / 20); (M.get(k) || M.set(k, []).get(k)).push([x, z]); }
    EX = M; per.clear(); key = '';
  }, () => { EX = new Map(); });
  const nearExit = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ex, ez] of EX?.get((Math.floor(x / 20) + a) + ',' + (Math.floor(z / 20) + b)) || []) if ((ex - x) ** 2 + (ez - z) ** 2 < 36) return true; return false; };
  // one chunk at a time, in about 4 ms slices (a fresh chunk with many roads and zebras took 60 to 120 ms in one task after a teleport,
  //   measured on a Mac with the Long Animation Frames API); the result is the same as computing it in one go
  let job = null, lastP = null;
  function pump() {
    const t0 = performance.now();
    while (job && performance.now() - t0 < 4) {
      const r = job.it.next();
      if (r.done) { const ok = !!r.value; if (ok) per.set(job.k, r.value); job = null; key = ''; if (ok && lastP && !dead) rebuild(lastP.x, lastP.z); }
    }
    if (job && !dead) setTimeout(pump, 16);
  }
  // (a chunk whose collider cells were not warm yet ends without a result and is tried again on the next 1 s tick)
  function chunkCovers(tx, tz) {
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer;
    if (!st.isChunkLoaded?.(tx, tz) || !EX) return null;
    if (!job) { job = { k, it: coversGen(tx, tz) }; setTimeout(pump, 0); }
    return null;
  }
  function* coversGen(tx, tz) {
    const g = G(), st = g.streamer, coll = st.collider;
    const out = [];
    let nS = 0;
    for (const w of st.roadsOfChunk(tx, tz) || []) {
      const p0 = w.pts?.[0];
      if (!p0) continue;
      yield;
      for (let [x, z, yaw, kind, l0, b0] of coverSpots(w, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        if (!(++nS & 15)) yield;
        if (coll.warmAt && coll.warmAt(x, z, .3) === false) return null;
        if (kind === 1) {
          // a grate lies along the drawn kerb, not the way's centreline (they part where the road bends or widens): find the kerb 1.2 m
          //   either side along the road, set the grate 0.26 m in from it and turn it with the kerb line
          const ux = Math.cos(yaw), uz = -Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw), K = [];
          for (const a of [-1.2, 1.2]) {
            const bx = x + ux * a, bz = z + uz * a;
            let best = null;
            for (let d = 0; d <= 1.6 && !best; d += .05) for (const sd of [1, -1]) {
              const px = bx + nx * d * sd, pz = bz + nz * d * sd;
              if (coll.kindAt(px, pz) !== 1) { best = [px, pz, sd]; break; }
            }
            if (!best) break;
            K.push(best);
          }
          if (K.length < 2 || K[0][2] !== K[1][2]) continue;
          const kx = K[1][0] - K[0][0], kz = K[1][1] - K[0][1], kl = Math.hypot(kx, kz);
          if (kl < 1.8 || kl > 3) continue;
          const sd = K[0][2], ix = -nx * sd, iz = -nz * sd, mx = (K[0][0] + K[1][0]) / 2 + ix * .26, mz = (K[0][1] + K[1][1]) / 2 + iz * .26;
          x = mx; z = mz; yaw = Math.atan2(-kz / kl, kx / kl);
        }
        const [l, b] = l0 ? [l0, b0] : KIND[kind], ca = Math.cos(yaw), sa = Math.sin(yaw), ys = [], pad = kind >= 5 ? .05 : .25;
        let ok = true;
        // corners plus 0.25 m (2 cm across a grate, which lies against the kerb): road surface everywhere, no paint (zebra, stop bar), level within 8 cm
        for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const lx = u * (l / 2 + pad), lz = v * (b / 2 + (kind === 1 ? .02 : pad)), px = x + lx * ca + lz * sa, pz = z - lx * sa + lz * ca;
          const y = coll.roadAt(px, pz);
          if (!(y > -1e8) || coll.kindAt(px, pz) !== 1 || coll.sidewalkAt(px, pz, 2) > -1e8) { ok = false; break; }
          ys.push(y);
        }
        if (!ok || Math.max(...ys) - Math.min(...ys) > (kind === 5 ? .1 : .08)) continue;
        out.push(kind === 6 ? [x, (Math.max(...ys) + Math.min(...ys)) / 2 + .02, z, yaw, kind, l, b] : kind === 5 ? [x, Math.max(...ys) + .008, z, yaw, kind, l, b] : [x, ys[0] + .018, z, yaw, kind]);
      }
    }
    // tactile paving at both ends of every drawn zebra in this chunk
    const pk = coll.hasRoad?.(tx, tz);
    if (pk) {
      const paved = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 && coll.kindAt(x, z) !== 1 && !(coll.roofAt?.(x, z, 1e9) > -1e8) && !coll.hits?.({ x, z }, .12) ? y : null; };
      const bars = (yield* paintedCrossings(pk)) || [];
      for (const bar of bars) for (const dir of (yield, [-1, 1])) for (const [x, z, y, yaw, kind, a, b] of tactileEnd(bar, dir, paved, (x, z) => !coll.hits?.({ x, z }, .45) && !nearExit(x, z)) || []) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        out.push([x, y + .012, z, yaw, kind, a, b]);
        if (kind === 3) for (const [bx, bz] of bollardLine([x, z, y, yaw, kind, a, b], Math.round(x * 4) * 7919 + Math.round(z * 4))) {
          const by = paved(bx, bz);
          if (by != null && Math.abs(by - y) < .15 && !coll.hits?.({ x: bx, z: bz }, .2)) out.push([bx, by, bz, yaw, 7]);
        }
      }
    }
    return out;
  }
  // Night ground fill: the road, terrain and plaza materials get a flat emissive lift after dark (environment.js groundFill through
  //   streamer.setGroundFill). Without the same lift a repair patch was a quarter as bright as the asphalt around it at night and read as
  //   a black hole in the alley. The lift is scaled by the cover's own shade against the asphalt (.17, estimate), never above the road's.
  const uFill = { value: new THREE.Color(0) };
  function make() {
    // bollards: steel post with a domed cap and a yellow reflective band, kerb dirt at the foot (+1 draw call where there are any)
    {
      const P = [], N = [], C = [];
      const part = (g, rgb, y) => { g.translate(0, y, 0); const q = g.toNonIndexed(); q.computeVertexNormals(); const pa = q.attributes.position.array, na = q.attributes.normal.array; for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) C.push(...rgb); g.dispose(); q.dispose(); };
      part(new THREE.CylinderGeometry(.068, .074, .8, 14), [.36, .37, .39], .4);
      part(new THREE.SphereGeometry(.068, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), [.36, .37, .39], .8);
      part(new THREE.CylinderGeometry(.071, .071, .07, 14), [.62, .5, .06], .68);
      part(new THREE.CylinderGeometry(.09, .09, .02, 14), [.25, .25, .26], .01);
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .35 });
      bm.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBY = position.y;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBY;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat bd = 1. - smoothstep(.04, .26, vBY);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .09, .08), bd * .7);\nroughnessFactor = max(roughnessFactor, bd * .9);');
      };
      bm.customProgramCacheKey = () => 'road-bollard-v1';
      bol = new THREE.InstancedMesh(bg, bm, BMAX); bol.name = 'crossing-bollards'; bol.count = 0; bol.frustumCulled = false; bol.castShadow = true; bol.receiveShadow = true;
    }
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    mat.onBeforeCompile = s => {
      s.uniforms.uFill = uFill;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying float vK;\nvarying vec2 vS;\nvarying vec2 vI;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvI = instanceMatrix[3].xz;\nvQ = uv;\nvK = floor(length(instanceMatrix[1].xyz) - .5);\nvS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));');
      // q: metres from the centre; iron base with a lighter worn top, darker gaps, a little rust toward the rim
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying float vK;\nvarying vec2 vS;\nvarying vec2 vI;\nuniform vec3 uFill;\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 q = (vQ - .5) * vS;
vec3 iron = vec3(.17, .165, .16), top = vec3(.33, .31, .29), gap = vec3(.03, .03, .03), rust = vec3(.32, .19, .1);
vec3 c = iron;
float n = h2(floor(q * 40.));
if (vK < .5) {
  // 0.6 m cover in a steel frame, set in a cast collar that has sunk and cracked against the asphalt around it
  float r = length(q), ang = atan(q.y, q.x), t = h2(floor(vI * 3.1));
  float edge = .41 + .035 * sin(ang * 5. + t * 20.) + .02 * sin(ang * 13. + t * 7.);
  if (r > edge) discard;
  if (r > .335) {
    // collar: patched concrete or darker tar, cracks running out, dirt in the joint against the frame
    vec3 col = t < .5 ? vec3(.2, .195, .185) : vec3(.075, .075, .08);
    float crk = step(.985, h2(vec2(floor(ang * 9. + t * 31.), 1.))) * step(abs(fract(ang * 9. + t * 31.) - .5), .06);
    c = col * (.85 + .3 * h2(floor(q * 60.)));
    c = mix(c, vec3(.03), max(crk, 1. - smoothstep(.335, .35, r)) * .8);
  } else {
    float rim = smoothstep(.295, .3, r);
    vec2 g = abs(fract(q * 16.) - .5);
    // three cast patterns by utility (estimate of the mix): studded grid, concentric rings, diamond check
    float pat = t < .45 ? step(max(g.x, g.y), .28) * step(.04, abs(r - .14))
      : t < .75 ? step(.5, fract(r * 26.)) : step(.5, fract((q.x + q.y) * 11.)) * step(.5, fract((q.x - q.y) * 11.) + .25);
    pat *= 1. - step(.24, r);
    // tyres polish the raised pattern and the frame; dirt stays in the low parts and the gap
    c = mix(iron * .8, top * 1.15, pat * .85 + rim * .6);
    c = mix(c, vec3(.03), (1. - smoothstep(.288, .295, r)) * smoothstep(.28, .288, r) * .9);
    c = mix(c, rust, smoothstep(.2, .3, r) * .35 * n * (1. - rim));
  }
} else if (vK < 1.5) {
  // grate: frame and bars across the gutter with dark slots between
  vec2 a = abs(q) / (vS * .5);
  float frame = step(.84, max(a.x, a.y));
  float bar = step(.5, fract(q.x * 14.));
  c = frame > .5 ? mix(iron, top, .4) : mix(gap, top * .85, bar);
  c = mix(c, rust, .25 * n * (1. - bar));
} else if (vK > 5.5) {
  // crack seal: a wandering dark tar line, about 6 cm wide, a little glossy
  float wob = .07 * sin(q.x * 2.3 + vS.x) + .035 * sin(q.x * 7.1 + vS.x * 3.);
  float d = abs(q.y - wob), wd = .028 + .012 * h2(floor(vec2(q.x * 6., vS.x)));
  float endf = smoothstep(vS.x * .5, vS.x * .5 - .4, abs(q.x));
  if (d > wd * endf) discard;
  // sealant weathers to a dark grey with a faint sheen; pure black read as ink at street height
  c = vec3(.075, .075, .08) * (.85 + .3 * h2(floor(q * 40.)));
} else if (vK > 4.5) {
  // repair patch: newer (darker) or older (greyer) asphalt, black tar seal along the cut, a little grain
  vec2 a = abs(q) / (vS * .5), e = (vS * .5 - abs(q));
  float age = h2(floor(vS * 7.3)), seam = 1. - step(.03, min(e.x, e.y));
  vec3 asph = mix(vec3(.085, .085, .09), vec3(.16, .155, .15), age);
  c = asph * (.9 + .2 * h2(floor(q * 25.)));
  c = mix(c, vec3(.04), seam * .8);
} else if (vK > 2.5) {
  // tactile blocks: yellow 0.3 m tiles with dark joints; warning = 6 x 6 domes per tile, guide = 4 raised bars along the walking line
  vec3 ylw = vec3(.8, .52, .03), hi = vec3(.95, .72, .12);
  vec2 t = fract((q + vS * .5) / .3);
  float joint = step(.96, max(t.x, t.y)) + step(max(t.x, t.y), .02);
  float bump = vK < 3.5 ? 1. - smoothstep(.15, .3, length(fract(t * 6.) - .5)) : 1. - smoothstep(.12, .22, abs(fract(t.y * 4.) - .5));
  c = mix(ylw * .82, hi, bump);
  c = mix(c, ylw * .35, min(joint, 1.) * .8);
  c *= .92 + .1 * n;
} else {
  vec2 a = abs(q) / (vS * .5);
  float frame = step(.9, max(a.x, a.y));
  vec2 g = abs(fract(q * 9.) - .5);
  float chk = step(.5, fract(floor(q.x * 9.) * .5 + floor(q.y * 9.) * .5 + .25));
  c = frame > .5 ? top * .9 : mix(iron, top, .3 + .35 * chk * step(max(g.x, g.y), .38));
}
c *= .9 + .2 * n;
diffuseColor.rgb = c;
totalEmissiveRadiance += uFill * min(c / .17, vec3(1.));`);
    };
    mat.customProgramCacheKey = () => 'road-covers-v4';
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'road-covers'; mesh.frustumCulled = false; mesh.receiveShadow = true;
  }
  function rebuild(px, pz) {
    const g = G();
    if (!mesh) make();
    const RR = forceLow || g.mobile?.lowSpecActive ? RLOW : R;
    let n = 0, nb = 0, cold = false;
    for (let tx = Math.floor((px - RR) / 500); tx <= Math.floor((px + RR) / 500); tx++) for (let tz = Math.floor((pz - RR) / 500); tz <= Math.floor((pz + RR) / 500); tz++) {
      const U = chunkCovers(tx, tz);
      if (!U) { cold = true; continue; }
      for (const [x, y, z, yaw, k, a, b] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || n >= MAX) continue;
        if (k === 7) { if (nb < BMAX) { o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); bol.setMatrixAt(nb++, o3.matrix); } continue; }
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(a ?? KIND[k][0], 1 + k, b ?? KIND[k][1]); o3.updateMatrix();
        mesh.setMatrixAt(n++, o3.matrix);
      }
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    bol.count = nb; bol.instanceMatrix.needsUpdate = true;
    if (nb && !bol.parent) scene.add(bol); else if (!nb && bol.parent) bol.removeFromParent();
    scene.userData.roadCovers = { n };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (sr?.mats?.road?.emissive) uFill.value.copy(sr.mats.road.emissive);
    if (!P || !sr?.roadsOfChunk || !sr.collider?.roadAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const k = Math.round(P.x / 50) + ',' + Math.round(P.z / 50) + ',' + (sr.committedCount >> 3);
    if (k === key) return;
    key = k; lastP = { x: P.x, z: P.z };
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() { dead = 1; clearInterval(tick); if (bol) { bol.removeFromParent(); bol.geometry.dispose(); bol.material.dispose(); } if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } },
  };
}
