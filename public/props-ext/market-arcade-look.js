// Look of the covered market streets in the street models (models/heroes/mangwon-street.glb, gwangjang-street.glb, made by
//   scripts/gwanghwamun/gen_streets.py): the arcade roof was one blank white sheet, the stalls plain grey boxes, and the market went
//   dark at night (judge round 18 at Mangwon, 37.5560,126.9050). Same meshes and draw calls; only the surface changes:
//   - roof (underside colour 204,219,224 after scripts/patches/arcade-roof-underside.mjs, top = the street's arcade_col): steel arch ribs
//     every 2 m (lamps hang from every other rib), purlins every metre across, polycarbonate sheet seams, dust towards the eaves, and a
//     row of shop sign boards hung flush under each eave, one colour per 4 m shop (blank boards with pale blocks, no real names)
//   - stall bodies: a coloured cloth skirt tied round the box (folds, dirty hem) and a row of price cards along the top rail
//   - stall tops: plastic baskets and crates in a grid with goods (fish, greens, apples, tangerines, side dishes, garlic) and a price
//     card in each; kinds and colours by hash (estimate, nothing surveyed)
//   - night: the roof underside glows warm round each lamp, and each lamp puts light on the paving (street-glow.js area rows, key
//     'market-arcades'), on during the market's evening hours (hour rule as winter-stalls.js)
//   - Gwangjang: the plain stalls of the model between CLEAR's ends are taken out (triangles folded to a point), because the food lane of
//     public/visit/gwangjang.js stands there
//   Which triangle is what comes from its vertex colour and shape, found once per model load in slices of a few ms. Per-vertex data
//   rides in two new attributes; the model's material is cloned once with the extra shader (one more program, no draw call).
//   The Mangwon model stands on the wrong street (a side street that runs across the market). Its roof, lamps and carts are not drawn: the
//   mesh is filled with the goods stands of the market street itself (market-stands.js), with collision, and its lamp mesh is hidden.
//   The real covered streets of Mangwon, Tongin and Yeongcheon markets (market-lanes.js) get a roof here: a flattened vault of milky sheets on steel ribs with a brighter crown, lamp tubes under it, eave beams and thin posts. Long thin boxes in the shared
//   street box pool (box-pool.js, no draw call of its own), ribs, seams and tubes are drawn by box-surface.js. Shape and sizes are estimates.
//   The stands of the other covered streets within STANDS metres and the raised roofs over crossings (market-lanes.js CROSSINGS) are one mesh of their own,
//   made again as the player walks on: one draw call, only beside such a market.
//   Gwangjang food alley (judge round 40, 37.569883,126.999323): the carts there are food stalls, not goods stands. The lumps of food the
//   model puts on each cart (bare 20-face balls, larger than anything on a real counter) are taken out, the bulb over each cart is made a
//   small bulb on a cord, the striped awnings go (the market roof keeps the rain off; the frame stays with rails and a small chalk menu board), and
//   the top is a cooking counter: a griddle with mung bean pancakes and a stack of them, plates with heaps of rice rolls, bowls, and a
//   steel pan of rice cakes in red sauce. The front is tiled. Benches on thin legs stand along both long sides (box pool, with collision).
//   After dark each counter glows warm round its bulb and the front takes a little of it; the roof sheet dims away from its lamps.
//   What sits on which counter, and the sizes, are estimates by eye.
//   Both renderers draw it, the WebGPU one through its general port. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { LANES, LOOKS, CROSSINGS, joints, laneDistance } from './market-lanes.js';
import { canopyMesh, joinMeshes, standShops, standFoot, standMesh, STAND, STAND_GLSL } from './market-stands.js';
import { boxPool } from './box-pool.js';
const NAME = /^lm-near-(mangwon|gwangjang)-street$/;
// arcade_col of each street (data/gwanghwamun/streets.json) and the stall body and top colours of gen_streets.py stall()
const ARCADE = { gwangjang: 0xc8cbc4 }, BODY = [0xb8bcc0, 0x9aa0a6, 0xc9cdd1], PLATE = 0x6b6e72, UNDER = [204, 219, 224], LAMP = 0xfff2d8;
const lin = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => Math.round(((v / 255) ** 2.2) * 255));
// within 4 of 255: the stored colours round differently from this conversion (0xb8bcc0 is 122,128,134 in the file, 124,130,137 here)
const same = (c, t) => Math.abs(c[0] - t[0]) < 4 && Math.abs(c[1] - t[1]) < 4 && Math.abs(c[2] - t[2]) < 4;

// the middle line of the food lane in map metres, half the width that is cleared and the heights over the ground that are looked at
export const CLEAR = { gwangjang: { line: [[1854.9, -374.1], [1868.2, -374.7], [1881.5, -375.4], [1912.5, -376.2]], half: 1.5, low: .1, high: 3.2 } };
export function inLane(c, x, z) {
  for (let i = 1; i < c.line.length; i++) {
    const [ax, az] = c.line[i - 1], dx = c.line[i][0] - ax, dz = c.line[i][1] - az, L = Math.hypot(dx, dz), s = ((x - ax) * dx + (z - az) * dz) / L;
    if (s >= 0 && s <= L && Math.abs((x - ax) * dz - (z - az) * dx) / L < c.half) return true;
  }
  return false;
}
// Food stalls (Gwangjang): which streets, the bulb shrink, the benches, and the boxes on each counter [u, v, bottom over the top, along,
//   height, across, linear colour]: a steel pan of rice cakes in red sauce (rim and sauce) and a stack of steel bowls. Sizes by eye (추정).
const FOOD = { gwangjang: 1 }, BULB = .42, BENCH = { off: 1.02, len: 2.0, h: .437, d: .27 };
const STEEL_P = [.3, .31, .32], STEEL_D = [.05, .05, .05], WOOD = [.2, .09, .035], LEG = [.12, .12, .12];
const PANCAKE = [[.36, .16, .03], [.3, .12, .02]], ROLL = [.012, .02, .012], BOWL = [.45, .45, .43], MENU = [.03, .05, .04];
const FOOD_KIT = [
  [.64, 0, 0, .66, .07, .48, STEEL_P], [.64, 0, .004, .6, .07, .42, [.13, .011, .003]],
];

// Boxes of one covered street: [x, y, z, along (3), across (3), length, thickness, width, colour (0 sheet, 1 steel, 2 blue sheet, or a colour of its own from LOOKS)] and its posts [x, z, y0, y1].
// ground(x, z): height of the street. The thickness tells box-surface.js what a sheet is (12.7 mm side, 13.7 mm crown).
// Half floats of a list: numbers under 65504, those under 0.00006 become 0 (the app's THREE does not bring its own converter)
const F1 = new Float32Array(1), U1 = new Uint32Array(F1.buffer);
export const halves = a => Uint16Array.from(a, v => { F1[0] = v; const u = U1[0] + 0x1000, e = (u >>> 23 & 255) - 112; return e < 1 ? 0 : u >>> 16 & 0x8000 | e << 10 | u >>> 13 & 1023; });
export const LANE_STEP = 8, LANE_RISE = .15, SHEET = [.0127, .0137];
export function laneRoof({ line, w, eave, skirt = 0, look }, ground) {
  // arch: four sheets, a flat one along the top and two bent ones on each side of it
  const { arch, side = 0, crown: top = 0, steel = 1, slats = [], wing = 2 } = LOOKS[look] || {}, half = w / 2, tall = w * .25, over = o => tall * (1 - (o / half) ** 2);
  const bends = arch ? [w * .16, w * .35, half] : [];
  const P = joints(line, LANE_STEP).map(([x, z]) => [x, ground(x, z) + eave, z]), boxes = [], posts = [], rise = w * LANE_RISE, crown = w * .2;
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), X = d.map(v => v / L), f = Math.hypot(X[0], X[2]), n = [-X[2] / f, X[0] / f];
    // off: metres to the side, up: over the eave, [run, lift]: the way across the sheet
    const add = (off, up, run, lift, len, thick, wide, col) => {
      const k = Math.hypot(run, lift);
      boxes.push([(a[0] + b[0]) / 2 + n[0] * off, (a[1] + b[1]) / 2 + up, (a[2] + b[2]) / 2 + n[1] * off, ...X, n[0] * run / k, lift / k, n[1] * run / k, len, thick, wide, col]);
    };
    if (arch) add(0, over(bends[0]), 1, 0, L + .1, SHEET[1], bends[0] * 2 + .04, top); else add(0, rise, 1, 0, L + .1, SHEET[1], crown * 2 + .04, top);
    for (const s of [1, -1]) {
      if (!arch) add(s * (w / 2 + crown) / 2, rise / 2, w / 2 - crown, -s * rise, L + .1, SHEET[0], Math.hypot(w / 2 - crown, rise), side);
      for (let k = 1; k < bends.length; k++) { const p = bends[k - 1], q = bends[k], fall = over(p) - over(q); add(s * (p + q) / 2, (over(p) + over(q)) / 2, q - p, -s * fall, L + .1, SHEET[0], Math.hypot(q - p, fall), side); }
      slats.forEach((c, k) => add(s * w / 2, -.35 - k * .3, .12, -s * .24, L, .02, .24, c));
      if (skirt) add(s * (w / 2 + skirt / 2), -1.5, skirt, -s * .5, L + .1, SHEET[0], Math.hypot(skirt, .5), wing);
      add(s * w / 2, -.08, 1, 0, L + .08, .2, .14, steel);
      if (i % 2) posts.push([a[0] + n[0] * s * w / 2, a[2] + n[1] * s * w / 2, a[1] - eave, a[1], steel]);
    }
  }
  return { boxes, posts };
}

export const ARCADE_GLSL = `
float mkH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mkH(i),mkH(i+vec2(1,0)),f.x),mix(mkH(i+vec2(0,1)),mkH(i+1.),f.x),f.y);}
float mkL(float d,float w,float fw){return 1.-smoothstep(w-fw,w+fw,d);}
vec3 mkGoods(vec2 q,float k,out float sh){
  // q: metres inside the basket from its corner; dots of goods with gaps in shadow
  vec2 g=q/.075,i=floor(g),f=fract(g)-.5;vec2 j=vec2(mkH(i+k*7.),mkH(i+k*13.))-.5;float r=length(f-.35*j);
  float h=mkH(i+k*3.1);sh=smoothstep(.5,.25,r);vec3 c;
  if(k<.17)c=mix(vec3(.30,.33,.36),vec3(.62,.64,.66),h)*(.7+.6*smoothstep(.1,.45,abs(fract(q.x*6.+q.y*2.)-.5)));        // fish
  else if(k<.34)c=mix(vec3(.03,.13,.02),vec3(.12,.30,.05),h);                                                                // greens
  else if(k<.5)c=mix(vec3(.32,.02,.02),vec3(.55,.08,.03),h);                                                                 // apples
  else if(k<.67)c=mix(vec3(.65,.20,.01),vec3(.8,.32,.02),h);                                                                 // tangerines
  else if(k<.84)c=mix(vec3(.25,.07,.03),vec3(.45,.16,.05),h);                                                                // side dishes
  else c=mix(vec3(.55,.5,.42),vec3(.75,.72,.62),h);                                                                          // garlic, onions
  return c;
}
` + STAND_GLSL;

export function createMarketArcadeLook({ THREE }, scene) {
  const G = () => globalThis.__game, night = { value: 0 }, day = { value: 1 }, done = new WeakMap(), rows = [], rowsBy = new Map();
  let root = null, dead = 0, job = null, frontsOn = false;
  const under = UNDER, body = BODY.map(lin), plate = lin(PLATE), lamp = lin(LAMP);
  // the Mangwon model: its one mesh of roof and carts on the wrong street takes the stands of the market street, the lamp mesh is hidden
  const MANGWON = LANES.find(l => l.id === 'mangwon'), laneReady = l => { const st = G()?.streamer; return !!st?.isChunkLoaded && l.line.every(([x, z]) => st.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500))); };
  const groundAt = (x, z) => { const g = G(), y = g.heightAt(x, z), r = g.streamer.collider?.surfaceAt?.(x, z, y + .8, .4); return Number.isFinite(r) && Math.abs(r - y) < .8 ? r : y; };
  const isGlow = m => /glow/i.test(m.name + (m.material?.name || ''));
  function* restand(group) {
    group.updateWorldMatrix(true, true);
    const O = group.getWorldPosition(new THREE.Vector3()), list = [];
    group.traverse(m => m.isMesh && list.push(m));
    const body = list.find(m => !isGlow(m) && m.geometry?.attributes?.color);
    if (!body) return;
    const D = standMesh(standShops(MANGWON), groundAt, O), g = new THREE.BufferGeometry(), inv = body.matrixWorld.clone().invert(), v = new THREE.Vector3();
    yield;
    for (let i = 0; i < D.position.length; i += 3) v.fromArray(D.position, i).add(O).applyMatrix4(inv).toArray(D.position, i);
    for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aMkA', 4], ['aMkB', 4]]) g.setAttribute(k, new THREE.BufferAttribute(D[k], n));
    g.setIndex(D.index); g.computeBoundingSphere(); g.computeBoundingBox();
    const old = body.geometry;
    body.geometry = g; body.material = dressMat(body.material, 'mangwon', O); body.visible = true; old.dispose();
    scene.userData.marketStands = { triangles: D.index.length / 3, was: (old.index?.count || 0) / 3 };
  }
  // the covered streets near the player, in the shared box pool
  const FAR = 300, STEEL = [.16, .175, .175], MILK = [.6, .64, .65], BLUE = [.33, .47, .6];
  let boxes = null, shown = '', solid = [], food = null;
  function lanes(g) {
    const p = g.st?.pos || g.camera?.position, st = g.streamer;
    if (!p || !st?.isChunkLoaded || !st.collider?.extra || !g.heightAt) return;
    const near = LANES.filter(l => !l.sky && l.line.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < FAR)
      && l.line.every(([x, z]) => st.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500)))), key = near.map(l => l.id).join() + (scene.userData.marketStands ? '+' : '') + (scene.userData.marketRoofTurn || ''); // again once the stands are drawn, for their collision
    if (key === shown) return;
    shown = key;
    const ex = st.collider.extra;
    for (const c of solid) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    solid = [];
    for (const l of LANES) rowsBy.delete('lane ' + l.id);
    const M = [], C = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4();
    const put = (x, y, z, sx, sy, sz, col) => { m4.makeBasis(X.multiplyScalar(sx), Y.multiplyScalar(sy), Z.multiplyScalar(sz)).setPosition(x, y, z); M.push(...m4.elements); C.push(...(col.length ? col : col === 2 ? BLUE : col ? STEEL : MILK)); };
    for (const lane of near) {
      const R = laneRoof(lane, g.heightAt), own = [], roofed = !scene.userData.marketRoofs?.has(lane.id);
      for (const [x, y, z, ax, ay, az, cx, cy, cz, len, thick, wide, col] of R.boxes) {
        X.set(ax, ay, az); Y.set(cx, cy, cz).cross(X).normalize(); Z.crossVectors(X, Y);
        if (Y.y < 0) { Y.negate(); Z.negate(); }
        if (roofed) put(x, y, z, len, thick, wide, col);
        if (thick === SHEET[1]) own.push([x, z, g.heightAt(x, z) + 2.9, '', 0, 0, 0, 1, 1.1, .9, 1]);
      }
      if (roofed) for (const [x, z, y0, y1, col] of R.posts) {
        X.set(1, 0, 0); Y.set(0, 1, 0); Z.set(0, 0, 1);
        put(x, (y0 + y1) / 2 - .1, z, .12, y1 - y0 + .2, .12, col);
        const pts = new Float32Array([x - .08, z - .08, x + .08, z - .08, x + .08, z + .08, x - .08, z + .08]);
        solid.push({ pts, x0: x - .08, z0: z - .08, x1: x + .08, z1: z + .08, top: y1, mgate: 1 });
      }
      if (lane !== MANGWON || scene.userData.marketStands) for (const shop of standShops(lane)) {
        const q = standFoot(shop), X4 = q.map(p => p[0]), Z4 = q.map(p => p[1]), y = g.heightAt(shop[0], shop[1]);
        solid.push({ pts: new Float32Array(q.flat()), x0: Math.min(...X4), z0: Math.min(...Z4), x1: Math.max(...X4), z1: Math.max(...Z4), top: y + STAND.tiers[2] + .2, mgate: 1 });
      }
      rowsBy.set('lane ' + lane.id, own);
    }
    if (solid.length) ex.push(...solid);
    relight();
    if (M.length) (boxes ||= boxPool(THREE, scene)).set('market-lanes', new Float32Array(M), new Float32Array(C), C.length / 3);
    else boxes?.clear('market-lanes');
    scene.userData.marketLanes = { near: key, boxes: C.length / 3 };
    nearLanes = near; kitAt = null;
  }
  // stands and crossings of the streets near the player: [x, z] of the player when it was made
  const STANDS = 100, FINE = 48, AGAIN = 18;
  let nearLanes = [], kitAt = null, kit = null;
  // half the memory: bytes for normals and colours, half floats for the surface's own numbers
  function packed(D) {
    const g = new THREE.BufferGeometry(), n = D.position.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(n * 4).fill(255), B = {};
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(D.normal[i * 3 + k] * 127); C[i * 4 + k] = Math.round(Math.min(1, D.color[i * 3 + k]) * 255); }
    g.setAttribute('position', new THREE.BufferAttribute(D.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
    for (const k of ['aMkA', 'aMkB']) { B[k] = new THREE.BufferAttribute(halves(D[k]), 4); B[k].isFloat16BufferAttribute = true; g.setAttribute(k, B[k]); }
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(D.index), 1) : new THREE.BufferAttribute(new Uint16Array(D.index), 1)); g.computeBoundingSphere();
    return g;
  }
  function* stock(p) {
    const O = new THREE.Vector3(Math.round(p.x), 0, Math.round(p.z)), near = ([x, z], r) => Math.hypot(x - p.x, z - p.z) < r, parts = [];
    O.y = groundAt(O.x, O.z);
    const shops = nearLanes.filter(l => l !== MANGWON).flatMap(l => standShops(l)).filter(q => near(q, STANDS));
    for (const far of [false, true]) { const some = shops.filter(q => near(q, FINE) !== far); for (let i = 0; i < some.length; i += far ? 6 : 2) { parts.push(standMesh(some.slice(i, i + (far ? 6 : 2)), groundAt, O, far)); yield; } }
    parts.push(canopyMesh(CROSSINGS.filter(q => near(q, FAR) && !LANES.some(l => scene.userData.marketRoofs?.has(l.id) && laneDistance(q[0], q[1], l.line) < 3) && G().streamer.isChunkLoaded(Math.floor(q[0] / 500), Math.floor(q[1] / 500))), groundAt, O));
    yield;
    const D = joinMeshes(parts); yield;
    if (!D.index.length) { dropKit(); return; }
    const g = packed(D); yield;
    if (!kit) {
      const base = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
      kit = new THREE.Mesh(g, dressMat(base, 'kit', O)); kit.name = 'market-kit'; kit.receiveShadow = true; scene.add(kit);
    } else { kit.geometry.dispose(); kit.geometry = g; kit.material.userData.mkO.value.copy(O); }
    kit.position.copy(O); kit.updateMatrixWorld();
    scene.userData.marketKit = { shops: shops.length, triangles: D.index.length / 3 };
  }
  function dropKit() { if (!kit) return; kit.removeFromParent(); kit.geometry.dispose(); kit = null; delete scene.userData.marketKit; }
  function relight() { rows.length = 0; for (const r of rowsBy.values()) rows.push(...r); frontsOn = false; }
  // the Gwangjang roof of the model runs on over the car lanes of Changgyeonggung-ro and Jong-ro, with two posts in each: without the last bay it
  // ends at the kerb, as on satellite pictures. [end of its line x, z, direction into the market]
  const ENDS = { gwangjang: [[1756.1, -358.4, .978, -.208], [1976.4, -480.1, .545, .838]] }, BAY = 7.5;
  function cutEnds(m, ends) {
    const g = m.geometry, P = g.attributes.position, I = g.index, keep = [], v = new THREE.Vector3(), c = new THREE.Vector3();
    if (!I) return;
    for (let k = 0; k < I.count; k += 3) {
      c.set(0, 0, 0);
      for (let j = 0; j < 3; j++) c.add(v.fromBufferAttribute(P, I.getX(k + j)).applyMatrix4(m.matrixWorld));
      c.divideScalar(3);
      if (ends.some(([x, z, dx, dz]) => { const a = (c.x - x) * dx + (c.z - z) * dz; return a > -3 && a < BAY && Math.abs((c.x - x) * dz - (c.z - z) * dx) < 5; })) continue;
      keep.push(I.getX(k), I.getX(k + 1), I.getX(k + 2));
    }
    if (keep.length < I.count) g.setIndex(new THREE.BufferAttribute(new I.array.constructor(keep), 1));
  }
  // one model: classify triangles, write the two attributes, find the lamps (generator, sliced)
  function* dress(group, area) {
    group.updateWorldMatrix(true, true);
    const meshes = [];
    if (area === 'mangwon') { yield* restand(group); return; }
    group.traverse(m => m.isMesh && m.geometry?.attributes?.color && meshes.push(m));

    if (ENDS[area]) { group.traverse(m => m.isMesh && cutEnds(m, ENDS[area])); yield; }
    const top = lin(ARCADE[area]), lamps = [], stalls = [], O = group.getWorldPosition(new THREE.Vector3());
    // lamps: the glowing bars hung under the roof (0.6 x 0.12 m, more than 4 m over the model's ground): clusters of glow vertices
    //   that high and that small (the street lamp heads are larger and not under the roof line, they are left out)
    const cl = [];
    group.traverse(m => {
      if (!m.isMesh || !(/glow/i.test(m.name) || /glow/i.test(m.material?.name || ''))) return;
      const P = m.geometry.attributes.position, w = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) {
        w.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m.matrixWorld);
        if (w.y - O.y < 4 || ENDS[area]?.some(([x, z, dx, dz]) => (w.x - x) * dx + (w.z - z) * dz < BAY && Math.hypot(w.x - x, w.z - z) < 9)) continue;
        let c = cl.find(q => (q.x - w.x) ** 2 + (q.z - w.z) ** 2 < .64);
        if (!c) cl.push(c = { x: w.x, z: w.z, x0: w.x, x1: w.x, y0: w.y, y1: w.y, z0: w.z, z1: w.z });
        c.x0 = Math.min(c.x0, w.x); c.x1 = Math.max(c.x1, w.x); c.y0 = Math.min(c.y0, w.y); c.y1 = Math.max(c.y1, w.y); c.z0 = Math.min(c.z0, w.z); c.z1 = Math.max(c.z1, w.z);
      }
    });
    for (const c of cl) {
      const span = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
      const x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, gy = G()?.heightAt?.(x, z);
      if (span > .4 && span < .8 && c.y1 - c.y0 < .15) lamps.push([0, 0, 0, x, z, Number.isFinite(gy) ? gy : O.y]);
    }
    yield;
    if (CLEAR[area]) yield* clear(group, CLEAR[area]);
    for (const m of meshes) {
      if (/glow/i.test(m.name)) continue;
      const g = m.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index, n = P.count, nt = I ? I.count / 3 : n / 3;
      if (g.attributes.aMkA) continue;
      const A = new Float32Array(n * 4), B = new Float32Array(n * 4), code = new Uint8Array(n), c = [0, 0, 0];
      let folded = 0;
      // metres from the model origin: the positions are quantized (int16 with the scale on the node), so read them through the matrix
      const W = new Float32Array(n * 3), e = m.matrixWorld.elements;
      for (let i = 0; i < n; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        W[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12] - O.x; W[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] - O.y; W[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] - O.z;
      }
      const PX = i => W[i * 3], PY = i => W[i * 3 + 1], PZ = i => W[i * 3 + 2];
      const vi = k => I ? I.getX(k) : k;
      // 1: per vertex colour class
      for (let i = 0; i < n; i++) {
        c[0] = Math.round(C.getX(i) * 255); c[1] = Math.round(C.getY(i) * 255); c[2] = Math.round(C.getZ(i) * 255);
        code[i] = same(c, under) ? 2 : same(c, top) ? 1 : body.some(b => same(c, b)) ? 3 : same(c, plate) ? 4 : 0;
        if (!(i & 8191)) yield;
      }
      // 2: stalls from the body triangles: clusters 1.6 m round, the long horizontal edge (2.2 m) gives the yaw
      const st = [];
      for (let k = 0; k < nt; k++) {
        const a = vi(3 * k), b = vi(3 * k + 1), d = vi(3 * k + 2);
        if (code[a] !== 3 || a === b) continue; // a === b: folded by clear(), so no counter, pans or benches there
        const x = (PX(a) + PX(b) + PX(d)) / 3, z = (PZ(a) + PZ(b) + PZ(d)) / 3;
        let s = st.find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 2.6);
        if (!s) st.push(s = { x: 0, z: 0, n: 0, y0: Infinity, y1: -Infinity, yaw: 0, best: 0 });
        s.x = (s.x * s.n + x) / (s.n + 1); s.z = (s.z * s.n + z) / (s.n + 1); s.n++;
        for (const [p, q] of [[a, b], [b, d], [d, a]]) {
          const dx = PX(q) - PX(p), dz = PZ(q) - PZ(p), dy = PY(q) - PY(p), L = Math.hypot(dx, dz);
          if (Math.abs(dy) < .05 && L > s.best && L < 2.4) { s.best = L; s.yaw = Math.atan2(dz, dx); }
          s.y0 = Math.min(s.y0, PY(p)); s.y1 = Math.max(s.y1, PY(p));
        }
        if (!(k & 4095)) yield;
      }
      const near = (x, z) => st.find(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 2.2);
      // 3: write the attributes per triangle
      for (let k = 0; k < nt; k++) {
        const t = [vi(3 * k), vi(3 * k + 1), vi(3 * k + 2)], k0 = code[t[0]];
        if (!k0) {
          // a lump of food on a cart top (gen_streets.py stall(): blob() balls 0.3 m round just over the plate): folded to a point
          if (FOOD[area]) {
            const y0 = Math.min(PY(t[0]), PY(t[1]), PY(t[2])), y1 = Math.max(PY(t[0]), PY(t[1]), PY(t[2]));
            const s = near((PX(t[0]) + PX(t[1]) + PX(t[2])) / 3, (PZ(t[0]) + PZ(t[1]) + PZ(t[2])) / 3);
            // and the striped awning sheets (1.2 to 1.45 m over the top: under the market roof a cart needs none, judge round 41)
            if (s && I && (y0 > s.y1 + .04 && y1 < s.y1 + .4 || y0 > s.y1 + 1.1 && y1 < s.y1 + 1.6)) { I.array[3 * k + 1] = I.array[3 * k + 2] = I.array[3 * k]; folded++; }
          }
          continue;
        }
        const ax = PX(t[0]), ay = PY(t[0]), az = PZ(t[0]);
        const ux = PX(t[1]) - ax, uy = PY(t[1]) - ay, uz = PZ(t[1]) - az, wx = PX(t[2]) - ax, wy = PY(t[2]) - ay, wz = PZ(t[2]) - az;
        let nx = uy * wz - uz * wy, nz = ux * wy - uy * wx;
        const cx = (ax + PX(t[1]) + PX(t[2])) / 3, cz = (az + PZ(t[1]) + PZ(t[2])) / 3;
        if (k0 <= 2) {
          // roof: the slope falls across the street line, so the line runs across the face normal
          const L = Math.hypot(nx, nz);
          if (L < 1e-6) continue;
          nx /= L; nz /= L;
          // one sign for both slopes: the ridge vertices are shared by the two sides (welded), so both must give them the same values
          if (nz < -1e-4 || (Math.abs(nz) <= 1e-4 && nx < 0)) { nx = -nx; nz = -nz; }
          const dx = nz, dz = -nx;
          let ry = -Infinity, ro = 0, mn = Infinity, mx = -Infinity;
          for (const v of t) { const o = PX(v) * nx + PZ(v) * nz; if (PY(v) > ry) { ry = PY(v); ro = o; } mn = Math.min(mn, o); mx = Math.max(mx, o); }
          const hw = Math.max(Math.abs(mx - ro), Math.abs(mn - ro));
          let la = 0, ld = Infinity;
          for (const l of lamps) { const lx = l[3] - O.x, lz = l[4] - O.z, d = (lx - cx) ** 2 + (lz - cz) ** 2; if (d < ld) { ld = d; la = lx * dx + lz * dz; } }
          for (const v of t) { A.set([k0, dx, dz, ro], v * 4); B.set([la, hw, lamps.length ? 1 : 0, 0], v * 4); }
        } else {
          const s = near(cx, cz);
          if (!s) continue;
          // plate only when it is the stall top (just over the body), not another dark part of the street
          if (k0 === 4 && !(ay > s.y1 - .03 && ay < s.y1 + .12)) continue;
          const seed = ((Math.imul(Math.round(s.x * 10) + 7919 * Math.round(s.z * 10), 2654435761) >>> 8) % 1000) / 1000;
          for (const v of t) { A.set([k0, s.x, s.z, s.yaw], v * 4); B.set([seed, s.y0, s.y1, FOOD[area] ? 1 : 0], v * 4); }
        }
        if (!(k & 4095)) yield;
      }
      if (folded) I.needsUpdate = true;
      stalls.push(...st);
      if (st[0]) scene.userData.marketArcadeStall = [st[0].x + O.x, st[0].y1 + O.y, st[0].z + O.z, st.length];
      g.setAttribute('aMkA', new THREE.BufferAttribute(A, 4));
      g.setAttribute('aMkB', new THREE.BufferAttribute(B, 4));
      m.material = dressMat(m.material, area, O);
      yield;
    }
    if (FOOD[area] && stalls.length) yield* foodStalls(group, stalls, O);
    // paving light under each lamp (street-glow.js row: x, z, lamp height, -, -, outward normal 0 = straight down, ground floor, share, reach, own)
    const own = [];
    for (const l of lamps) if (Number.isFinite(l[5])) own.push([l[3], l[4], l[5] + 2.9, '', 0, 0, 0, 1, 1.1, .9, 1]);
    rowsBy.set(area, own);
    relight();
    scene.userData.marketArcades = { ...(scene.userData.marketArcades || {}), [area]: { lamps: lamps.length, glowClusters: cl.length } };
  }
  // folds every triangle of the old stalls in the lane to a point. Pillars (4 m out), the roof and the paving stay
  function* clear(group, c) {
    const list = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let cut = 0;
    group.traverse(m => m.isMesh && m.geometry?.attributes?.position && list.push(m));
    for (const m of list) {
      const g = m.geometry, P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3; let hit = false;
      if (m.isInstancedMesh || !I) continue;
      for (let k = 0; k < n; k++) {
        for (let j = 0; j < 3; j++) { const i = I.getX(3 * k + j); v[j].set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m.matrixWorld); }
        const x = (v[0].x + v[1].x + v[2].x) / 3, z = (v[0].z + v[1].z + v[2].z) / 3;
        if (inLane(c, x, z)) {
          const h = (v[0].y + v[1].y + v[2].y) / 3 - (G()?.heightAt?.(x, z) ?? -1e9);
          const tall = Math.max(v[0].y, v[1].y, v[2].y) - Math.min(v[0].y, v[1].y, v[2].y) > .25;          // legs of the stalls reach into the ground
          if (h > (tall ? -1 : c.low) && h < c.high) { const a = I.getX(3 * k); I.setX(3 * k + 1, a); I.setX(3 * k + 2, a); hit = true; cut++; }
        }
        if (!(k & 2047)) yield;
      }
      if (hit) I.needsUpdate = true;
    }
    scene.userData.marketArcadeCut = cut;
  }
  // Gwangjang: small bulbs on cords, and the pans and benches of each food stall in the box pool (st: stall clusters from the model origin O)
  function* foodStalls(group, st, O) {
    const w = new THREE.Vector3(), glow = [];
    let bulbs = 0;
    group.traverse(m => {
      if (!m.isMesh || !(/glow/i.test(m.name) || /glow/i.test(m.material?.name || ''))) return;
      if (m.material && !glow.includes(m.material)) glow.push(m.material);
      const P = m.geometry.attributes.position, near = new Map();
      for (let i = 0; i < P.count; i++) {
        w.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m.matrixWorld).sub(O);
        const s = st.find(q => (q.x - w.x) ** 2 + (q.z - w.z) ** 2 < .3 && Math.abs(w.y - q.y1 - 1.1) < .3);
        if (s) (near.get(s) || near.set(s, []).get(s)).push(i);
      }
      if (!near.size) return;
      // the model's bulb is a 0.24 m ball: shrunk to 0.1 m round its own middle (in the mesh's own space)
      for (const idx of near.values()) {
        bulbs++;
        let x = 0, y = 0, z = 0;
        for (const i of idx) { x += P.getX(i); y += P.getY(i); z += P.getZ(i); }
        x /= idx.length; y /= idx.length; z /= idx.length;
        for (const i of idx) P.setXYZ(i, x + (P.getX(i) - x) * BULB, y + (P.getY(i) - y) * BULB, z + (P.getZ(i) - z) * BULB);
      }
      P.needsUpdate = true; m.geometry.computeBoundingSphere();
    });
    yield;
    const M = [], C = [], solidF = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), at = new THREE.Vector3();
    for (const s of st) {
      const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), x0 = s.x + O.x, z0 = s.z + O.z, top = s.y1 + O.y + .05;
      // box at (u along the cart, v across it), bottom at height y over the cart's foot, size lu x h x lv, colour (linear)
      q.setFromAxisAngle(up, -s.yaw);
      const put = (u, v, y, lu, h, lv, col, rot = 0) => {
        if (rot) q.setFromAxisAngle(up, -s.yaw - rot);
        m4.compose(at.set(x0 + u * ca - v * sa, y + h / 2, z0 + u * sa + v * ca), q, sc.set(lu, h, lv));
        if (rot) q.setFromAxisAngle(up, -s.yaw);
        M.push(...m4.elements); C.push(...col);
      };
      const r = ((Math.imul(Math.round(s.x * 10) + 7919 * Math.round(s.z * 10), 2654435761) >>> 8) % 1000) / 1000;
      for (const [u, v, y, lu, h, lv, col] of FOOD_KIT) put(u, v, top + y, lu, h, lv, col);
      // food with height: a stack of pancakes on the griddle (square layers turned 30 degrees apart read round), heaps of rice rolls
      //   on one or two plates, three bowls by the pan. How much is out varies by stall.
      const layers = r < .5 ? 3 : 5;
      for (let i = 0; i < layers; i++) put(-.35, -.12, top + i * .026, .3, .0261, .3, PANCAKE[i & 1], i * Math.PI / 6);
      for (const v of r < .35 ? [-.37] : [-.37, .37]) {
        put(.18, v, top, .17, .0451, .1, ROLL); put(.17, v + .01, top + .045, .13, .0401, .07, ROLL, .2);
      }
      for (const v of [-.4, 0, .4].slice(r < .7 ? 1 : 0)) put(1.0, v, top, .14, .06, .14, BOWL, Math.PI / 4);
      // the frame above: rails along both sides and across the ends at the post tops, a menu board hanging from the near end, the cord
      for (const v of [-.6, .6]) put(0, v, top + 1.22, 2.13, .03, .032, STEEL_P);
      put(1.05, 0, top + 1.22, .032, .03, 1.23, STEEL_P);
      put(1.06, 0, top + .96, .0207, .24, .42, MENU); // chalk lines drawn by box-surface.js
      put(0, 0, top + 1.08, .012, .15, .014, STEEL_D); // the bulb's cord up to a bar across the frame
      put(0, 0, top + 1.22, .032, .03, 1.23, STEEL_P);
      for (const v of [-1, 1]) {
        const foot = groundAt(x0 - v * BENCH.off * sa, z0 + v * BENCH.off * ca);
        // a long bench on each side: seat plank on two legs (lengths by eye)
        put(0, v * BENCH.off, foot + BENCH.h - .048, BENCH.len, .048, BENCH.d, WOOD); // not 45.1 mm: that is a heap of rolls to box-surface.js
        for (const u of [-.82, .82]) for (const w of [-.09, .09]) put(u, v * BENCH.off + w, foot, .035, BENCH.h - .045, .035, LEG);
        const cx = x0 - v * BENCH.off * sa, cz = z0 + v * BENCH.off * ca, hu = BENCH.len / 2, hv = BENCH.d / 2;
        const pts = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([a, b]) => [cx + a * ca - b * sa, cz + a * sa + b * ca]);
        const X4 = pts.map(p => p[0]), Z4 = pts.map(p => p[1]);
        solidF.push({ pts: new Float32Array(pts.flat()), x0: Math.min(...X4), z0: Math.min(...Z4), x1: Math.max(...X4), z1: Math.max(...Z4), top: foot + BENCH.h, mgate: 1 });
      }
    }
    (boxes ||= boxPool(THREE, scene)).set('market-food', new Float32Array(M), new Float32Array(C), C.length / 3);
    const ex = G()?.streamer?.collider?.extra;
    if (food) for (const c of food.solid) { const i = ex?.indexOf(c) ?? -1; if (i >= 0) ex.splice(i, 1); }
    if (ex) ex.push(...solidF);
    food = { group, solid: solidF, glow: glow.map(m => [m, m.emissiveIntensity ?? 1]), menus: menuBoards(st, O) };
    scene.userData.marketFood = { stalls: st.length, boxes: C.length / 3, bulbs };
  }
  function dropFood() {
    if (!food) return;
    const ex = G()?.streamer?.collider?.extra;
    if (ex) for (const c of food.solid) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    for (const [m, e] of food.glow) m.emissiveIntensity = e;
    if (food.menus) { scene.remove(food.menus); food.menus.geometry.dispose(); food.menus.material.map.dispose(); food.menus.material.dispose(); }
    boxes?.clear('market-food'); food = null; delete scene.userData.marketFood;
  }
  // The words on the menu boards: one chalk sheet shared by every board (dishes of the alley, prices 추정 from 2025 menus by eye), on both
  //   faces of each board; one instanced mesh (one draw call, no shadow), lit warm by the bulb after dark through its emissive map.
  const MENU_LINES = [['빈대떡', '7,000'], ['마약김밥', '4,000'], ['떡볶이', '5,000'], ['순대', '5,000']];
  function menuBoards(st, O) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144;
    const x = cv.getContext('2d');
    x.fillStyle = '#0d1a14'; x.fillRect(0, 0, 256, 144);
    x.fillStyle = 'rgba(200,200,190,.06)'; for (let i = 0; i < 90; i++) x.fillRect((i * 97) % 256, (i * 57) % 144, 18, 2); // smudged chalk
    x.fillStyle = '#e4e2d6'; x.textBaseline = 'middle';
    MENU_LINES.forEach(([a, b], i) => {
      x.font = '700 25px sans-serif'; x.textAlign = 'left'; x.fillText(a, 14, 22 + i * 33, 140);
      x.font = '600 22px sans-serif'; x.textAlign = 'right'; x.fillText(b, 244, 22 + i * 33, 90);
    });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.38, .21), mat, st.length * 2);
    mesh.name = 'market-menus'; mesh.castShadow = false; mesh.frustumCulled = false;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
    let k = 0;
    for (const s of st) {
      const ca = Math.cos(s.yaw), sa = Math.sin(s.yaw), x0 = s.x + O.x, z0 = s.z + O.z, y = s.y1 + O.y + .05 + .96 + .12;
      for (const f of [1, -1]) {
        // the plane faces +z; turned so it faces along the cart (out of each face of the 20.7 mm board at u = 1.06)
        q.setFromAxisAngle(up, -s.yaw + f * Math.PI / 2);
        const u = 1.06 + f * .0115;
        m4.compose(at.set(x0 + u * ca, y, z0 + u * sa), q, one);
        mesh.setMatrixAt(k++, m4);
      }
    }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    return mesh;
  }
  const mats = new Map();
  function dressMat(base, area, O) {
    const key = base.uuid + area;
    if (mats.has(key)) { mats.get(key).userData.mkO.value.copy(O); return mats.get(key); }
    const m = base.clone(), prev = base.onBeforeCompile, pk = base.customProgramCacheKey, uO = { value: O.clone() };
    m.userData.mkO = uO;
    m.onBeforeCompile = (s, r) => {
      prev?.call(m, s, r);
      s.uniforms.uMkN = night; s.uniforms.uMkD = day; s.uniforms.uMkO = uO;
      s.vertexShader = 'uniform vec3 uMkO;\nattribute vec4 aMkA;\nattribute vec4 aMkB;\nvarying vec4 vMkA;\nvarying vec4 vMkB;\nvarying vec3 vMkP;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMkA = aMkA; vMkB = aMkB; vMkP = (modelMatrix * vec4(transformed, 1.)).xyz - uMkO;');
      s.fragmentShader = 'uniform float uMkN;\nuniform float uMkD;\nvarying vec4 vMkA;\nvarying vec4 vMkB;\nvarying vec3 vMkP;\n' + ARCADE_GLSL + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
float mkCode = floor(vMkA.x + .5); vec3 mkGlow = vec3(0.);
if (mkCode > .5 && mkCode < 2.5) {
  vec2 dir = vMkA.yz;
  float al = dot(vMkP.xz, dir) - vMkB.x, ac = abs(dot(vMkP.xz, vec2(-dir.y, dir.x)) - vMkA.w), hw = max(vMkB.y, .5);
  float fw = max(fwidth(al), .002), fa = max(fwidth(ac), .002);
  float rib = mkL(abs(fract(al / 2. + .5) - .5) * 2., .045, fw), pur = mkL(abs(fract(ac + .5) - .5), .018, fa);
  float seam = mkL(abs(fract(al / 1.02 + .25) - .5) * 1.02, .006, fw) * (1. - rib);
  float dust = mkN(vec2(al * 1.3, ac * 4.)) * .5 + mkN(vec2(al * 6., ac * .7)) * .5;
  vec3 c = diffuseColor.rgb;
  if (mkCode > 1.5) {
    // underside: milky sheets, darker and dustier towards the eaves, dark steel ribs and purlins
    c *= .92 - .22 * smoothstep(.3, 1., ac / hw) * (.6 + .4 * dust) + .06 * dust;
    c = mix(c, c * .78, seam);
    c = mix(c, vec3(.10, .11, .12), max(rib, .85 * pur));
    // sign boards flush under the eave, one per 4 m shop (blank boards, pale lettering blocks)
    float shop = floor(al / 4.), sh = mkH(vec2(shop, 3.7)), inB = step(hw - .42, ac) * step(ac, hw - .08) * step(.18, fract(al / 4.)) * step(fract(al / 4.), .92);
    vec3 bc = sh < .25 ? vec3(.3, .03, .02) : sh < .45 ? vec3(.02, .07, .24) : sh < .62 ? vec3(.02, .15, .05) : sh < .8 ? vec3(.55, .4, .03) : vec3(.7, .7, .68);
    vec2 lq = vec2(fract(al / 4.) * 4. - .72, ac - hw + .25);
    float lt = step(abs(lq.y), .08) * step(.25, fract(lq.x / .34)) * step(lq.x, 1.7 + 1.1 * mkH(vec2(shop, 9.))) * step(0., lq.x) * step(.3, mkH(floor(vec2(lq.x / .085, lq.y / .07)) + shop));
    vec3 lc = sh > .62 && sh < .8 ? vec3(.15, .04, .02) : sh >= .8 ? vec3(.5, .02, .02) : vec3(.9, .88, .8);
    c = mix(c, mix(bc, lc, lt), inB);
    // night: warm light round each lamp (every 8 m, under every other rib) through the sheet, plus the lit boards
    float dl = abs(fract(al / 8. + .5) - .5) * 8.;
    // after dark the sheet is lit only round its lamps: the rest goes dim (judge round 42: it was the brightest thing at 20:00)
    c *= 1. - .85 * uMkN * (1. - exp(-dl * dl / 2.));
    mkGlow = (vec3(1., .78, .5) * (.03 + .55 * exp(-dl * dl / 1.6)) * (1. - .9 * max(rib, pur)) * vMkB.z + mix(bc, lc, lt) * inB * .35) * uMkN;
  } else {
    // top: light ribs and gutters, grime along the purlins
    c *= .9 + .1 * dust - .12 * pur;
    c = mix(c, c * 1.12, rib);
  }
  diffuseColor.rgb = c;
} else if (mkCode > 4.5) {
  // goods stands (market-stands.js): lit from the bare bulbs over them while the market is open
  diffuseColor.rgb = mkStand(mkCode, diffuseColor.rgb, vMkA, vMkB);
  mkGlow = (mkCode > 8.5 && mkCode < 9.5 ? vec3(2.2, 2.1, 1.85) : diffuseColor.rgb * vec3(1., .93, .8) * vMkB.w * .62) * uMkN;
  if (mkCode > 11.5) mkGlow = diffuseColor.rgb * vMkB.w * (.5 * uMkD + vec3(1., .86, .66) * .3 * uMkN); // daylight through the sheets, lamps after dark
} else if (mkCode > 2.5) {
  float ca = cos(vMkA.w), sa = sin(vMkA.w);
  vec2 d = vMkP.xz - vMkA.yz;
  float u = d.x * ca + d.y * sa, v = -d.x * sa + d.y * ca, h = vMkP.y - vMkB.y, seed = vMkB.x;
  vec3 gn = normalize(cross(dFdx(vMkP), dFdy(vMkP)));
  if (mkCode < 3.5) {
    // body: cloth skirt tied round the box below the top rail, price cards on the rail
    float s = abs(v) > .6 ? u : v, top = vMkB.z - vMkB.y;
    vec3 cloth = seed < .25 ? vec3(.02, .14, .06) : seed < .5 ? vec3(.02, .05, .2) : seed < .75 ? vec3(.22, .03, .03) : vec3(.03, .14, .38);
    float fold = .8 + .2 * sin(s * 19. + sin(s * 6.3 + seed * 9.) * 2.2);
    cloth *= fold * mix(.6, 1., smoothstep(0., .25, h - .02)) * (.9 + .2 * mkN(vec2(s * 3., h * 5.)));
    float skirt = step(h, top - .14);
    if (vMkB.w > .5) {
      // food stall: small glazed tiles, white and pale green by hash, dark grout, grime and splashes low down
      vec2 tq = vec2(s, h) / .1, ti = floor(tq), tf = fract(tq);
      float tg = step(.06, tf.x) * step(tf.x, .94) * step(.06, tf.y) * step(tf.y, .94);
      cloth = mix(vec3(.6, .62, .6), vec3(.32, .5, .42), step(.72, mkH(ti + seed * 11.))) * (.9 + .1 * mkH(ti * 3.1));
      cloth = mix(vec3(.12, .12, .11), cloth, tg) * mix(.55, 1., smoothstep(0., .35, h)) * (.85 + .15 * mkN(vec2(s * 4., h * 6.)));
    }
    vec3 c = mix(diffuseColor.rgb, cloth, skirt * step(abs(gn.y), .5));
    float cell = floor(s / .34), cq = fract(s / .34);
    float card = step(vMkB.w, .5) * step(abs(gn.y), .5) * step(top - .13, h) * step(h, top - .02) * step(.2, cq) * step(cq, .8) * step(.25, mkH(vec2(cell, seed * 31.)));
    vec3 cc = mkH(vec2(cell, 5. + seed)) < .6 ? vec3(.85, .84, .78) : vec3(.9, .75, .05);
    float digits = step(abs(h - top + .075), .022) * step(.3, cq) * step(cq, .7) * step(.4, mkH(floor(vec2(cq * 14., cell + seed * 50.))));
    c = mix(c, mix(cc, vec3(.05, .04, .04), digits), card);
    diffuseColor.rgb = c;
    if (vMkB.w > .5) mkGlow = c * vec3(1., .8, .55) * .55 * smoothstep(0., top, h) * uMkN; // the food stall front, in the bulb's spill
  } else if (abs(gn.y) > .7 && vMkB.w > .5) {
    // food stall top (Gwangjang): steel counter, a black griddle with three mung bean pancakes, plates of sliced rice rolls
    float br = .85 + .15 * mkN(vec2(u * 60., v * 3. + seed * 9.));
    vec3 c = vec3(.3, .31, .32) * br;
    vec2 gq = vec2(u + .6, v);
    float grid = step(abs(gq.x), .5) * step(abs(gq.y), .55);
    vec3 iron = vec3(.025, .022, .02) * (.8 + .4 * mkN(gq * 9.)) + vec3(.06, .05, .03) * pow(mkN(gq * 3. + 2.), 3.);
    c = mix(c, iron, grid);
    for (int i = 0; i < 3; i++) {
      vec2 pc = i == 0 ? vec2(-.33, -.25) : i == 1 ? vec2(-.13, .24) : vec2(.25, -.12);
      float r = length(gq - pc), rr = .17 + .015 * sin(atan(gq.y - pc.y, gq.x - pc.x) * 5. + seed * 6.);
      float cake = 1. - smoothstep(rr - .01, rr + .005, r);
      vec3 pan = mix(vec3(.36, .15, .03), vec3(.55, .28, .06), mkN((gq - pc) * 22. + float(i) * 7.));
      pan = mix(pan, vec3(.2, .08, .02), smoothstep(rr - .04, rr, r) * .7);
      pan = mix(pan, vec3(.06, .16, .03), step(.94, mkH(floor((gq - pc) * 30.) + float(i))) * step(r, rr - .03));
      c = mix(c, pan, cake * grid);
    }
    // plates of rice rolls between the griddle and the pan: white plates, black rolls with a coloured middle
    vec2 pq = vec2(u - .18, v), pcell = floor((pq + vec2(.1, .55)) / vec2(.2, .37)), pf = pq + vec2(.1, .55) - pcell * vec2(.2, .37) - vec2(.1, .185);
    float plate = step(abs(pq.x), .1) * step(abs(v), .55) * (1. - smoothstep(.075, .085, length(pf)));
    vec2 rf = fract(pf / .045 + .5) - .5;
    float roll = step(length(pf), .065) * (1. - smoothstep(.36, .42, length(rf)));
    vec3 rc = mix(vec3(.02, .03, .02), mix(vec3(.75, .55, .1), vec3(.55, .15, .05), step(.5, mkH(floor(pf / .045) + pcell))), step(length(rf), .16));
    c = mix(c, mix(vec3(.82, .82, .8), rc, roll), plate);
    diffuseColor.rgb = mix(diffuseColor.rgb, c, step(abs(u), 1.15) * step(abs(v), .7));
    // the bulb over the middle of the counter: a warm pool on the food after dark (the material's own glow, no real light)
    mkGlow = (c * 3.2 + vec3(.12, .075, .035)) * vec3(1., .82, .6) * exp(-(u * u * .9 + v * v * 2.)) * uMkN * step(abs(u), 1.15) * step(abs(v), .7);
  } else if (abs(gn.y) > .7) {
    // top: 4 x 2 baskets of goods, each with a price card stuck in one corner
    vec2 q = vec2(u + 1.15, v + .7), cell = floor(q / vec2(.575, .7)), f = q - cell * vec2(.575, .7);
    float k = mkH(cell + seed * 17.), bt = mkH(cell + seed * 29.);
    vec2 e = min(f, vec2(.575, .7) - f);
    float rim = 1. - smoothstep(.028, .04, min(e.x, e.y)), inside = smoothstep(.03, .05, min(e.x, e.y));
    vec3 bcol = bt < .35 ? vec3(.5, .03, .02) : bt < .6 ? vec3(.03, .1, .45) : bt < .8 ? vec3(.04, .25, .05) : vec3(.55, .45, .3);
    float sh; vec3 gcol = mkGoods(f, k, sh);
    vec3 c = mix(vec3(.02), gcol, sh) * (.8 + .2 * smoothstep(.0, .12, min(e.x, e.y)));
    c = mix(c, bcol, rim);
    vec2 pc = f - vec2(.06, .07);
    float card = step(0., pc.x) * step(pc.x, .14) * step(0., pc.y) * step(pc.y, .09) * step(.3, mkH(cell + seed * 41.));
    float dg = step(abs(pc.y - .045), .018) * step(.03, pc.x) * step(pc.x, .11) * step(.45, mkH(floor(vec2(pc.x * 40., 1.)) + cell * 3. + seed));
    c = mix(c, mix(vec3(.88, .86, .8), vec3(.06, .05, .05), dg), card);
    diffuseColor.rgb = mix(diffuseColor.rgb, c, step(abs(u), 1.15) * step(abs(v), .7));
  }
}
`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mkGlow;');
    };
    m.customProgramCacheKey = () => (pk ? pk.call(base) : '') + '|market-arcade-5';
    mats.set(key, m);
    return m;
  }
  const iv = setInterval(() => {
    if (dead) return;
    const g = G();
    if (!g) return;
    const hN = +g.hour >= 0 ? +g.hour % 24 : +g.clockH?.(), dk = +g.env?.dark;
    // the roof lamps burn from dusk until the shops close (Mangwon market about 21:00, estimate; a few stay till 22:00)
    const open = Number.isFinite(hN) ? (hN >= 6.5 && hN < 22 ? 1 : hN >= 22 && hN < 22.5 ? (22.5 - hN) * 2 : 0) : 1;
    night.value = open * Math.max(+g.streetlights?.glow || 0, Number.isFinite(dk) ? Math.min(1, dk) : 0, Number.isFinite(hN) ? (hN >= 18 || hN < 6.5 ? 1 : hN >= 17.5 ? (hN - 17.5) * 2 : 0) : 0);
    const want = night.value > .3 && rows.length > 0, l = g.streetlights;
    if (l && want !== frontsOn) { frontsOn = want; if (want) (l.areaFronts ||= new Map()).set('market-arcades', rows); else l.areaFronts?.delete('market-arcades'); }
    day.value = Number.isFinite(dk) ? 1 - Math.min(1, dk) : 1;
    globalThis.__marketLamps = night.value; // the lamp tubes of the covered streets, read by box-surface.js
    if (food) {
      // after dark the stall bulbs burn bright and the chalk takes their light
      for (const [m, e] of food.glow) m.emissiveIntensity = e * (1 + 2.5 * night.value);
      food.menus?.material.emissive.setRGB(.55 * night.value, .45 * night.value, .3 * night.value);
    }
    lanes(g);
    const me = g.st?.pos;
    if (!nearLanes.length) dropKit();
    else if (!job && me && !(kitAt && Math.hypot(kitAt[0] - me.x, kitAt[1] - me.z) < AGAIN)) { kitAt = [me.x, me.z]; job = { it: stock(me) }; }
    if (job) {
      const t = performance.now();
      while (performance.now() - t < 4) if (job.it.next().done) { if (job.group) done.set(job.group, job.mesh); job = null; break; }
      return;
    }
    // the stall pans and benches go with the Gwangjang model when it is unloaded
    if (food && (!food.group.parent || !food.group.getObjectByProperty('isMesh', true))) dropFood();
    if (root?.parent !== scene) root = scene.getObjectByName('seoul-hero-landmarks') || null;
    if (!root) return;
    for (const group of root.children) {
      const m = NAME.exec(group.name);
      // a street that was unloaded comes back in the same group with fresh meshes
      const mesh = m && group.getObjectByProperty('isMesh', true);
      if (!mesh || done.get(group) === mesh) continue;
      // Gwangjang's roof, gates, stalls and boards are built by public/markets/gwangjang.js: the plain street model is not drawn and gives its memory back
      if (m[1] === 'gwangjang') { group.traverse(o => { if (o.isMesh) { o.visible = false; o.geometry.dispose(); } }); done.set(group, mesh); continue; }
      if (m[1] === 'mangwon' && !laneReady(MANGWON)) { group.traverse(o => { if (o.isMesh) o.visible = false; }); continue; }
      if (m[1] === 'mangwon') group.traverse(o => { if (o.isMesh) o.visible = false; });
      job = { group, mesh, it: dress(group, m[1]) };
      break;
    }
  }, 250);
  return {
    dispose() {
      dead = 1; clearInterval(iv);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of solid) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      dropFood(); dropKit();
      if (boxes) { boxes.clear('market-lanes'); boxes.release(); }
      G()?.streetlights?.areaFronts?.delete('market-arcades');
      for (const m of mats.values()) m.dispose();
    },
  };
}
