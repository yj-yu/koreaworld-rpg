// Lying snow and rain on street furniture: shelters, benches, bins, bollards, planters, awnings, sign tops, lamp arms, rails, parked
// bikes and scooters, equipment on roofs. Loaded by src/tree-wind.js the first time anything is wet or white, so clear weather never
// pays for it. It adds a few shader lines to the materials those props already have: no mesh, no texture, no draw call. The new
// program of a material is built behind a stand-in that is not drawn, and the material changes over when it is ready.
// Trees, cars, ground, walls and building roofs have snow of their own. How much lies where is by eye (estimated).
const NOISE = `uniform float uSnCov,uSnWet,uSnFoot;uniform vec3 uSnEye;
float snH(vec2 v){vec3 q=fract(v.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float snN(vec2 v,float p){
vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
vec2 b=mod(a,p),c=mod(a+1.,p);
return mix(mix(snH(b),snH(vec2(c.x,b.y)),t.x),mix(snH(vec2(b.x,c.y)),snH(c),t.x),t.y);
}`;
// After the normal is final. uSnEye is the camera within a 64 m tile, so the pattern keeps its precision anywhere in Korea.
const COVER = `if(uSnCov+uSnWet>0.){
float snU=dot(normal,viewMatrix[1].xyz);
vec2 snQ=uSnEye.xz-vec2(dot(viewMatrix[0].xyz,vViewPosition),dot(viewMatrix[2].xyz,vViewPosition));
float snG=.55*snN(snQ*5.,320.)+.29*snN(snQ*17.,1088.)+.16*snN(snQ*61.,3904.),snF=smoothstep(.38,.82,snU);
SNLEAFfloat snM=smoothstep(0.,.17,1.8*uSnCov*snF-snG*(.3+.95*(1.-uSnCov)));
snM=max(snM,snF*min(3.*uSnCov,.6)*(.35+.65*snN(snQ*131.,8384.)))SNKEEP;
SNTROD
#ifdef PROP_SOAK
float snW=0.;
#else
float snW=uSnWet*(1.-snM)SNKEEP;
#endif
diffuseColor.rgb*=1.-snW*(.2+.12*step(.38,snU));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.835,.89)*(.8+.2*smoothstep(.2,1.,snM))*(.92+.12*snG)SNGREY,snM);
#ifdef STANDARD
roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,mix(.36,.2,snF*smoothstep(.4,.62,snG))),snW),.92,snM);
metalnessFactor*=1.-snM;
#endif
}`;
export const COVER_GLSL = [NOISE, COVER];

// The paving of a busy square: people cross it on a few lines, which wind a little, cross each other and fray into single steps.
// There the snow is thin, grey and pressed down to the slabs. Lines run in whole numbers over the 64 m tile, so they meet at its
// edge. Where they lie is a guess, not a count of people.
const TROD = `float snB=snN(snQ*.125,8.),snC=snN(snQ*2.,128.);
vec2 snL=abs(fract(vec2(dot(snQ,vec2(1.,2.)),dot(snQ,vec2(3.,-1.)))/64.+(snB-.5)*vec2(.16,.22))-.5)*vec2(28.6,20.2);
float snT=snF*(1.-smoothstep(.3,1.9,min(snL.x,snL.y)+1.5*(snC-.5)+.9*(snG-.5)));
snM*=1.-snT*(.35+.5*smoothstep(.42,.6,snG));`;

// Leaves and twigs drawn on upright cards face sideways, so their normal says nothing. Snow sits on the upper 2 cm of each leaf
// instead: where the picture ends just above. A leaf thinner than a pixel turns partly white (share by eye).
const LEAF = `#ifdef USE_MAP
vec2 snY=dFdy(vMapUv);
float snPx=length(dFdy(vViewPosition)),snEnd=clamp((diffuseColor.a-texture2D(map,vMapUv+snY*clamp(.02/max(snPx,1e-5),1.,24.)).a)*2.,0.,1.);
snF=max(.14*snF,mix(snEnd,.13,smoothstep(.01,.04,snPx)));
#endif
`;

// What takes it: every instanced prop of the street, the few props merged into one mesh, and the modelled tables, parasols and
// planters of the famous streets (landmark parts named lm-near-...-street). What does not: things with snow of
// their own, people, flat marks and decals, lit letters, water and tunnels. Modelled buildings (lm-near, lm-far) take it on
// upward faces only, and from 4 m above their foot, so the floor of a lobby behind glass stays dry. Below that height a
// near model takes it where its ground lies open to the sky (aSky, measured by openSky below): plaza, steps, terraces.
const ALSO = /^(seoul-street-(furniture|details)|traffic-light-poles|streetlights|bus-stops|mountain-decks)/;
const NOT = /chunk-streamer|skyline|crowd|pedestrian|cyclist|npc(?!-parked)|rider|breath|avatar|traffic-(?!light-poles|road-signs)|vehicle|lamps$|legend|letter|glyph|names?$|fins|leaves|covers|stickers|marking|hump|grate|shadow|pool|water|glow|exhaust|boat|ferr|metro|subway|window|glass|cross|panels|lm-|kart|person|people|flag|fire|smoke|bird/i;
const OWN = /uSnow|uVSnow|uniforms\.u[BT] ?=/, NOTB = /water|glow|flag|letter|sign|screen|legend|shadow|person|people/i, FOOT = 4;
// Modelled ground under the open sky: famous streets, and the squares, which would else stay bare in deep snow.
const OPEN = /^lm-near-(.*-street|(seoul|cheonggye)-plaza|gwanghwamun-square)$/;
const onSquare = o => { for (let p = o; p; p = p.parent) if (OPEN.test(p.name || '')) return true; return false; };
// the group of the modelled building a mesh belongs to
export function building(o) {
  for (let p = o; p; p = p.parent) if (/^lm-(near|far)-/.test(p.name || '')) return OPEN.test(p.name) ? null : p;
  return null;
}
export const fabricRoof = name => /greenhouse|awning|market-tent|canopy|tarpaulin/i.test(name);
export function takesSnow(o, m) {
  if (!m || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) || m.isMeshToonMaterial) return false;
  let dressing = 0;
  if (building(o)) return !m.transparent && !o.isSkinnedMesh && !NOTB.test(o.name + m.name) && !OWN.test('' + m.onBeforeCompile);
  if (onSquare(o)) dressing = 1;
  if (!(dressing || o.isInstancedMesh || ALSO.test(o.name)) || o.isSkinnedMesh || m.transparent && !/^bus-stops/.test(o.name)) return false;
  for (let p = o; p && !dressing; p = p.parent) if (NOT.test(p.name || '')) return false;
  return !OWN.test('' + m.onBeforeCompile);
}
// Wet ground seen from far and low: the pools are 20 cm across and would glitter from pixel to pixel, so where a pixel spans
// more than one they give way to their mean, an even sheen (from 12 cm a pixel, by eye, estimated).
const POOLS = 'snF*smoothstep(.4,.62,snG)', SHEEN = 'snF*mix(smoothstep(.4,.62,snG),.5,min(1.,8.*length(fwidth(snQ))))';
export function coverMaterial(m, uniforms, keep = '', leaf = false, trod = false) {
  const sky = keep.includes('vSky'), text = COVER.replaceAll('SNKEEP', keep).replace('SNLEAF', () => leaf ? LEAF : '').replace('SNTROD', () => trod ? TROD : '').replace('SNGREY', () => trod ? '*(1.-.3*snT)' : '').replace(POOLS, () => sky ? SHEEN : POOLS);
  const before = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : () => '' + before;
  m.onBeforeCompile = function (s, r) {
    before.call(this, s, r);
    if (s.fragmentShader.includes('uSnCov') || /uniform float uSnow/.test(s.fragmentShader)) return;
    Object.assign(s.uniforms, uniforms);
    // Worn props (prop-wear.js) get wet in their own way, and their stains lie under the snow, so the snow goes in after them.
    const worn = s.fragmentShader.match(/#include <lights_(physical|lambert)_fragment>/)?.[0], after = s.fragmentShader.includes('PROP_SOAK') && worn;
    if (after) s.fragmentShader = '#define PROP_SOAK\n' + s.fragmentShader;
    // aSky is missing until it is measured, and on shapes that have no low ground: it reads 0 there, deep under cover, the old rule.
    const start = '#include <begin_vertex>', open = sky && s.vertexShader.includes(start);
    if (open) s.vertexShader = s.vertexShader.replace('#include <common>', () => '#include <common>\nattribute float aSky;\nvarying float vSky;').replace(start, () => start + '\n' + SKY_GLSL);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', () => '#include <common>\n' + (open ? 'varying float vSky;\n' : sky ? '#define vSky -9.\n' : '') + NOISE + '\n')
      .replace(after || '#include <normal_fragment_maps>', a => after ? text + '\n' + a : a + '\n' + text + '\n');
  };
  m.customProgramCacheKey = function () { return key.call(this) + '|cover1' + keep + (leaf ? 'leaf' : '') + (trod ? 'trod' : ''); };
  return m;
}

// Ground of a modelled building under the open sky. Its plaza, steps and terraces lie below FOOT, where the model may also hold
// a lobby floor, so the low faces that look up are asked once what stands over them. The model's triangles are drawn from above
// into a grid of top heights. Cover is whatever stands more than CLEAR over a point of a face (a kerb, a step, a bench is none)
// and is at least three cells wide (a rail, a lamp arm, a sign is none). Each corner then gets its distance to the nearest edge
// of a cover that runs through one of its own triangles: above zero in the open, below zero under a roof, a canopy or the storeys
// of the model (aSky). Distance runs straight across a triangle, so a large slab that passes under a wall changes on the wall
// line, not from corner to corner, and a floor that ends on the wall line is dry all over. What it cannot show: a roof that lies
// wholly inside one triangle of the ground. A shape with less open ground than AREA gets no answer and keeps the old rule: the
// answer is one more number read at every corner of the shape on each frame (0.07 to 0.09 ms for a third of a million corners
// around Gwanghwamun and Seoul Plaza, measured on an M5), too much for a doorstep. Sizes are by eye (estimated).
const CELL = .5, CELLS = 1 << 19, CLEAR = .6, FAR = 512, LOW = FOOT + 1.5, AREA = 30, AIR = /jets|flag|shadow/i;
// One byte a corner: 126 steps either way of 128, each 6% longer than the one before, from 1.5 cm at the edge to nearly FAR. The
// corner turns it back into metres, so what runs across the triangle is the distance itself. A shape without aSky reads whatever
// was last set for that slot, 0 unless some other shader left a 1 there: both ends of the byte mean no answer, far under cover.
const UNIT = .25, RATE = Math.log2(FAR / UNIT + 1) / 127, SKY_GLSL = `float skN=aSky>.998?-128.:aSky*255.-128.;vSky=sign(skN)*${UNIT}*(exp2(abs(skN)*${RATE.toFixed(6)})-1.);`;
export const skyByte = m => 128 + (m < 0 ? -1 : 1) * Math.min(126, Math.round(Math.log2(Math.abs(m) / UNIT + 1) / RATE));
export const skyMetres = v => v > 254 ? skyMetres(0) : Math.sign(v - 128) * UNIT * (2 ** (Math.abs(v - 128) * RATE) - 1);
const ground = (o, b) => /^lm-near/.test(b.name) && !o.isBatchedMesh;
// parts: { pos: corners as x, y, z in the model's own metres, idx: its triangles or null, take: wants an answer }. low: the height
// from which the old rule covers everything, least: the open ground in square metres a part needs. Returns one Uint8Array a part
// that has that much, else null.
export function* openSky(parts, low = LOW, least = AREA) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, work = 0;
  for (const { pos } of parts) for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (!(x1 >= x0)) return parts.map(() => null);
  const c = Math.max(CELL, Math.sqrt((x1 - x0) * (z1 - z0) / CELLS)), W = Math.ceil((x1 - x0) / c) + 1, H = Math.ceil((z1 - z0) / c) + 1, top = new Float32Array(W * H).fill(-1e9), tmp = new Float32Array(W * H);
  // cell i, j has its middle at whole numbers here
  const X = x => (x - x0) / c, Z = z => (z - z0) / c;
  for (const { pos, idx } of parts) for (let t = 0, n = idx ? idx.length : pos.length / 3; t + 2 < n; t += 3) {
    const a = (idx ? idx[t] : t) * 3, b = (idx ? idx[t + 1] : t + 1) * 3, d = (idx ? idx[t + 2] : t + 2) * 3;
    const ax = X(pos[a]), az = Z(pos[a + 2]), ay = pos[a + 1], bx = X(pos[b]) - ax, bz = Z(pos[b + 2]) - az, by = pos[b + 1] - ay, dx = X(pos[d]) - ax, dz = Z(pos[d + 2]) - az, dy = pos[d + 1] - ay, det = bx * dz - dx * bz;
    if ((work += 4) > 4e4) { work = 0; yield; }
    if (Math.abs(det) < 1e-6) continue; // upright, or nothing at all
    const i0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, dx))), i1 = Math.min(W - 1, Math.floor(ax + Math.max(0, bx, dx))), j1 = Math.min(H - 1, Math.floor(az + Math.max(0, bz, dz)));
    for (let j = Math.max(0, Math.ceil(az + Math.min(0, bz, dz))); j <= j1; j++) {
      if ((work += i1 - i0 + 1) > 4e4) { work = 0; yield; }
      for (let i = i0, k = j * W + i0; i <= i1; i++, k++) {
        const u = ((i - ax) * dz - dx * (j - az)) / det, v = (bx * (j - az) - (i - ax) * bz) / det;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        const y = ay + u * by + v * dy;
        if (y > top[k]) top[k] = y;
      }
    }
  }
  // thin things away: the lowest of three cells each way, then the highest
  for (const [src, dst, step, f] of [[top, tmp, 1, Math.min], [tmp, top, W, Math.min], [top, tmp, 1, Math.max], [tmp, top, W, Math.max]]) for (let j = 0, k = 0; j < H; j++) {
    if ((work += W * 4) > 4e4) { work = 0; yield; }
    for (let i = 0; i < W; i++, k++) dst[k] = f(src[k], (step > 1 ? j : i) ? src[k - step] : -1e9, (step > 1 ? j < H - 1 : i < W - 1) ? src[k + step] : -1e9);
  }
  const out = [], row = [new Uint8Array(W), new Uint8Array(W)], q = [0, 0, 0], near = [0, 0, 0], own = [0, 0, 0], side = [0, 0, 0];
  for (const { pos, idx, take } of parts) {
    if (!take) { out.push(null); continue; }
    // metres to the edge of a cover inside a triangle of the corner, and whether its triangles lie in the open (1), under cover (2)
    // or some here and some there (3: the corner is on the edge itself)
    const nv = pos.length / 3, far = new Float32Array(nv).fill(Infinity), lies = new Uint8Array(nv);
    let open = 0;
    for (let t = 0, n = idx ? idx.length : nv; t + 2 < n; t += 3) {
      if ((work += 30) > 4e4) { work = 0; yield; }
      for (let e = 0; e < 3; e++) q[e] = (idx ? idx[t + e] : t + e) * 3;
      const [a, b, d] = q;
      if (Math.min(pos[a + 1], pos[b + 1], pos[d + 1]) > low) continue;
      const ax = X(pos[a]), az = Z(pos[a + 2]), ay = pos[a + 1], bx = X(pos[b]) - ax, bz = Z(pos[b + 2]) - az, by = pos[b + 1] - ay, dx = X(pos[d]) - ax, dz = Z(pos[d + 2]) - az, dy = pos[d + 1] - ay, det = bx * dz - dx * bz;
      // either side may be the front (mirrored parts): the shader knows which faces look up
      if (det * det < .09 * (det * det + ((by * dz - bz * dy) ** 2 + (bx * dy - by * dx) ** 2) / (c * c)) || Math.abs(det) < 1e-6) continue;
      const i0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, dx))), i1 = Math.min(W - 1, Math.floor(ax + Math.max(0, bx, dx))), j0 = Math.max(0, Math.ceil(az + Math.min(0, bz, dz))), j1 = Math.min(H - 1, Math.floor(az + Math.max(0, bz, dz)));
      near.fill(1e9); own.fill(1e9); side.fill(0);
      let en = 0, ex = 0, ez = 0, exx = 0, exz = 0, ezz = 0, pts = 0, clear = 0;
      // what a corner stands in is read at the point of the triangle next to it, and an edge of cover between two points is theirs
      const edge = (x, z) => { en++; ex += x; ez += z; exx += x * x; exz += x * z; ezz += z * z; for (let e = 0; e < 3; e++) { const m = (x - X(pos[q[e]])) ** 2 + (z - Z(pos[q[e] + 2])) ** 2; if (m < near[e]) near[e] = m; } };
      const point = (i, j, s) => { for (let e = 0; e < 3; e++) { const m = (i - X(pos[q[e]])) ** 2 + (j - Z(pos[q[e] + 2])) ** 2; if (m < own[e]) { own[e] = m; side[e] = s; } } };
      for (let j = j0; j <= j1; j++) {
        if ((work += (i1 - i0 + 1) * 2) > 4e4) { work = 0; yield; }
        const was = row[j - j0 + 1 & 1], now = row[j - j0 & 1];
        for (let i = i0, k = j * W + i0, left = 0; i <= i1; i++, k++) {
          const u = ((i - ax) * dz - dx * (j - az)) / det, v = (bx * (j - az) - (i - ax) * bz) / det;
          const s = u < -1e-4 || v < -1e-4 || u + v > 1.0001 ? 0 : top[k] > ay + u * by + v * dy + CLEAR ? 2 : 1;
          if (s) { point(i, j, s); pts++; if (s < 2) clear++; if (left && left !== s) edge(i - .5, j); if (j > j0 && was[i] && was[i] !== s) edge(i, j - .5); }
          now[i] = left = s;
        }
      }
      // smaller than a cell: one answer for all of it
      if (own[0] === 1e9) { const i = Math.round(ax + (bx + dx) / 3), j = Math.round(az + (bz + dz) / 3); side.fill(i >= 0 && j >= 0 && i < W && j < H && top[j * W + i] > ay + (by + dy) / 3 + CLEAR ? 2 : 1); }
      // its share of open ground, in cells
      open += Math.abs(det) / 2 * (pts ? clear / pts : 2 - side[0]);
      // one straight edge, a wall line: the distance to the whole line, so that the change falls on it from end to end
      if (en > 2) {
        const mx = ex / en, mz = ez / en, p = exx / en - mx * mx, r = exz / en - mx * mz, w = ezz / en - mz * mz, turn = .5 * Math.atan2(2 * r, p - w);
        if ((p + w) / 2 - Math.hypot((p - w) / 2, r) < .4) for (let e = 0; e < 3; e++) near[e] = Math.min(near[e], ((X(pos[q[e]]) - mx) * Math.sin(turn) - (Z(pos[q[e] + 2]) - mz) * Math.cos(turn)) ** 2);
      }
      for (let e = 0; e < 3; e++) { const i = q[e] / 3; far[i] = Math.min(far[i], FAR, Math.sqrt(near[e]) * c); lies[i] |= side[e]; }
      row[0].fill(0, i0, i1 + 1); row[1].fill(0, i0, i1 + 1);
    }
    out.push(open * c * c >= least ? Uint8Array.from(far, (v, i) => lies[i] ? skyByte(lies[i] > 2 ? 0 : lies[i] > 1 ? -v : v) : 0) : null);
  }
  return out;
}
// One near model: read its shapes (they may rest on the graphics card or on disk, lib/geometry-rest.js), ask, and hang the answers on them.
function* measure(b, G, laid) {
  const T = G.THREE, inv = new T.Matrix4(), m = new T.Matrix4(), list = [], parts = [];
  b.updateWorldMatrix(true, false); inv.copy(b.matrixWorld).invert();
  b.traverse(o => { if (o.isMesh && o.visible && o.layers.mask & 1 && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.geometry?.attributes.position && !AIR.test(o.name)) list.push(o); });
  for (const o of list) {
    const g = o.geometry, p = g.attributes.position, pos = new Float32Array(p.count * 3), e = m.multiplyMatrices(inv, o.matrixWorld).elements;
    for (let tries = 0; !(globalThis.__koopRest?.whole(g) ?? true); ) { if (++tries > 200) return; yield 1; }
    // numbers that rest on the graphics card come back in one go of about 3 ms: each at the start of a turn of its own
    for (const a of [p, g.index]) if (a?._r?.asleep) { yield 2; a.array; }
    for (let i = 0, k = 0; i < p.count; i++, k += 3) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      pos[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if ((i & 8191) === 8191) yield;
    }
    parts.push({ pos, idx: g.index?.array || null, take: [].concat(o.material).some(q => q && !q.transparent && (q.isMeshStandardMaterial || q.isMeshLambertMaterial || q.isMeshPhongMaterial) && !NOTB.test(o.name + q.name)) });
    yield;
  }
  // WebGPU has no single byte among its vertex formats, and Three leaves the whole mesh out of the picture. There the same number is a float.
  const sky = bytes => G.renderer?.isWebGPURenderer ? new T.BufferAttribute(Float32Array.from(bytes, v => v / 255), 1) : new T.BufferAttribute(bytes, 1, true);
  const out = yield* openSky(parts, LOW / (b.scale.y || 1), AREA / (b.scale.x * b.scale.z || 1));
  list.forEach((o, i) => { laid.add(o.geometry); if (out[i] && o.parent) o.geometry.setAttribute('aSky', sky(out[i])); });
}

// GLSL factor on the amount, and the height it starts from
const HIGH = 'smoothstep(0.,1.5,uSnEye.y-dot(viewMatrix[1].xyz,vViewPosition)-uSnFoot)';
function place(o) {
  const b = building(o), yard = b && ground(o, b) ? b : null;
  if (b) return { keep: yard ? `*snF*max(smoothstep(-.75,.125,vSky),${HIGH})` : '*snF*' + HIGH, foot: yard ? b.getWorldPosition(o.position.clone()).y + FOOT : -1e4, yard };
  return { keep: /^bus-stops/.test(o.name) ? '*(1.-isKind(1.))' : '', foot: 0, leaf: /^hill-(shrubs|saplings|tufts)$/.test(o.name), trod: onSquare(o) && /pave/i.test(o.material.name) };
}

export default function start(snow, wet) {
  const G = globalThis.__game, done = new WeakSet(), laid = new WeakSet(), yards = new Set(), wait = [], eye = { x: 0, y: 0, z: 0 };
  // the camera is read when the uniform is sent, once per program and frame
  const shared = { uSnCov: snow, uSnWet: wet, uSnEye: { get value() { const e = G.camera.matrixWorld.elements; eye.x = e[12] - 64 * Math.floor(e[12] / 64); eye.y = e[13]; eye.z = e[14] - 64 * Math.floor(e[14] / 64); return eye; } } };
  let timer = 0, job = null;
  const swap = () => {
    timer = 0;
    // The ground of a model is measured before its materials change, in turns of 4 ms, so that its snow arrives in one piece.
    const t = wait[0], y = job?.b || (t ? yards.has(t.yard) && t.yard : yards.values().next().value);
    if (y) {
      job ||= { b: y, steps: measure(y, G, laid) };
      let r; const t0 = performance.now();
      try { do r = job.steps.next(); while (!r.done && !r.value && performance.now() - t0 < 4); } catch (e) { console.warn('snow cover', y.name, e); r = { done: true }; }
      if (r.done) { yards.delete(y); job = null; }
      timer = setTimeout(swap, r.value === 1 ? 30 : 12);
      return;
    }
    // one material a turn: stand-in, wait for its program, change over
    if (!t) return;
    const { o, m, keep, leaf, trod } = t, R = G.renderer, own = { ...shared, uSnFoot: { value: t.foot } };
    try {
      if (!t.stand) {
        const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; c.defines = { ...m.defines };
        coverMaterial(c, own, keep, leaf, trod);
        const s = t.stand = o.isInstancedMesh ? new G.THREE.InstancedMesh(o.geometry, c, 1) : new G.THREE.Mesh(o.geometry, c);
        s.instanceColor = o.instanceColor; s.receiveShadow = o.receiveShadow; t.at = performance.now();
        R.compile(s, G.camera, G.scene);
      }
      const p = R.properties?.get(t.stand.material).currentProgram;
      if (p?.isReady && !p.isReady() && performance.now() - t.at < 4000) { timer = setTimeout(swap, 30); return; }
      coverMaterial(m, own, keep, leaf, trod); m.needsUpdate = true;
      // its program is shared by now: the stand-in lets go of it after the material has been drawn
      const c = t.stand.material; setTimeout(() => c.dispose(), 5000);
    } catch (e) { console.warn('snow cover', o.name, e); }
    wait.shift();
    if (wait.length || yards.size) timer = setTimeout(swap, 30);
  };
  return function sync() {
    if (!(snow.value > .01 || wet.value > .05) || !G?.scene) return;
    G.scene.traverseVisible(o => {
      if (!o.isMesh || o.isInstancedMesh && !o.count) return;
      for (const m of [].concat(o.material)) if (m && !done.has(m)) {
        done.add(m);
        if (takesSnow(o, m)) {
          const t = { o, m, ...place(o) };
          // Fabric sheds snow on curved shoulders, leaving irregular seams at the crown.
          if (fabricRoof(o.name)) t.keep = (t.keep || '') + '*smoothstep(.63,.95,snU+.13*(snG-.5))';
          // the ground of a square comes first, or a player there waits on bare paving for hundreds of small things
          if (onSquare(o)) wait.splice(wait[0]?.stand ? 1 : 0, 0, t); else wait.push(t);
        }
      }
      // a model that arrives later, or shares its materials with one that is here: its shapes are new
      if (o.geometry && !laid.has(o.geometry) && o.layers.mask & 1) { laid.add(o.geometry); const b = building(o); if (b && ground(o, b)) yards.add(b); }
    });
    if ((wait.length || yards.size) && !timer) timer = setTimeout(swap, 30);
  };
}
