// Night rubbish at shop fronts (종량제 봉투 내놓기): in Seoul, shops and houses put their volume-rate rubbish bags, clear recycling
//   bags, tied cardboard and restaurant food waste bins out on the pavement in the evening, and the district crews collect them
//   overnight, street by street. A late walk past closed shops looks like that; by morning the pavement is clear again.
//   Who: the real shops of the chunk (streamer.shopsAt, the same POIs as the shop signs). Food places (category 0) put out bags and
//   often a food waste bin, shops (1) bags and cardboard, other trades sometimes one bag. Which shop puts rubbish out on a given night,
//   the pile and its times are estimates (hash per shop and day): out between 20:00 and 23:30 (food places later, after closing),
//   collected between 00:30 and 05:30. Most districts ask for rubbish out after sunset and collect overnight; the exact hours vary by
//   district and are not modelled. General waste goes in the white printed bag (no district name or logo), recycling in a clear one.
//   Where: the pavement point nearest the shop (collider sidewalk, outside buildings), piles at least 1.6 m apart.
//   Drawing: 4 instanced meshes (bags near and far, cardboard, food bins), only within 230 m and only while some pile is out (+0 draw calls by day).
//   Households put theirs out too, at gates and poles: house-goods.js.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player and the game clock by itself.
import { drawBagPrint } from './street-clutter.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { streetLit } from '../app-ext/prop-wear.js';
const R = 230, MAX = { bag: 900, box: 260, bin: 260 };
// A bag keeps its full shape (368 triangles) only near the player. Beyond NEAR it is at most a dozen pixels wide (45 cm at 45 m on a
// 1080p screen) and gets the coarse lump that household bags have at a distance (54 triangles, house-goods.js). A shop street at
// night had 270 bags in range: 99,000 triangles in every frame, most of them smaller than a pixel.
// The two are dealt out again after every STEP metres walked, so a coarse bag is never closer than NEAR - STEP.
export const NEAR = 45, STEP = 8, FAR_BAG = [6, 4];
export const fine = (x, z, px, pz, near = NEAR) => (x - px) ** 2 + (z - pz) ** 2 < near * near;

// deterministic 0..1
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// [out hour, collected hour] for a shop on a night, or null when it puts nothing out
export function pileTimes(cat, seed, day) {
  const p = cat === 0 ? .7 : cat === 1 ? .55 : .2;
  if (hash(seed, day * 7 + 1) >= p) return null;
  const out = cat === 0 ? 21.5 + 2 * hash(seed, day * 7 + 2) : 20 + 2.5 * hash(seed, day * 7 + 2);
  return [out, .5 + 5 * hash(seed, day * 7 + 3)];
}
// is the pile on the pavement at hour h (0..24)? A night runs from noon to noon: the "day" of 01:00 is the evening before.
export const nightOf = (dayNo, h) => h < 12 ? dayNo - 1 : dayNo;
export const isOut = (t, h) => !!t && (h >= 12 ? h >= t[0] : h < t[1]);

// what one pile holds: bags [[dx, dz, scale, clear?]], cardboard, food bin
export function pileOf(cat, seed) {
  const r = k => hash(seed, 97 + k), bags = [], n = cat === 0 ? 1 + Math.floor(r(1) * 3) : cat === 1 ? 1 + Math.floor(r(1) * 2) : 1;
  for (let i = 0; i < n; i++) bags.push([(i - (n - 1) / 2) * .5 + (r(2 + i) - .5) * .15, (r(6 + i) - .5) * .25, .75 + .45 * r(10 + i), r(14 + i) < .25]);
  return { bags, box: cat === 1 && r(20) < .6, bin: cat === 0 && r(21) < .55 };
}

function merge(THREE, parts) {
  const P = [], I = [], U = [];
  for (const g of parts) {
    U.push(...g.attributes.uv.array);
    const p = g.attributes.position.array, o = P.length / 3;
    for (let i = 0; i < p.length; i++) P.push(p[i]);
    const idx = g.index ? g.index.array : [...Array(p.length / 3).keys()];
    for (let i = 0; i < idx.length; i++) I.push(idx[i] + o);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// a full bag: a soft lump, flat where it sits, gathered into a tied neck. Local y = 0 on the ground, about 0.45 m wide.
export function bagGeometry(THREE, w = 14, h = 10) {
  const body = new THREE.SphereGeometry(.24, w, h), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const lump = 1 + .1 * Math.sin(x * 23 + z * 7) * Math.cos(y * 19 - z * 11) + .06 * Math.sin(z * 31 + y * 5);
    x *= lump * 1.05; z *= lump * .9; y = y < -.12 ? -.12 - (y + .12) * .25 : y;
    const top = Math.max(0, y - .12) / .12;
    x *= 1 - .55 * top; z *= 1 - .55 * top;
    p.setXYZ(i, x, y + .15, z);
  }
  const knot = new THREE.SphereGeometry(.045, ...w > 12 ? [8, 6] : [w >> 1, 3]);
  knot.translate(0, .41, 0);
  const ear = new THREE.SphereGeometry(.035, ...w > 12 ? [6, 4] : [3, 2]);
  ear.scale(1.6, .7, .8); ear.translate(.05, .44, 0);
  for (const g of [knot, ear]) g.attributes.uv.array.fill(0); // the print is on the body only
  return merge(THREE, [body, knot, ear]).translate(0, -.035, 0); // the lowest lump touches the ground
}
// the bag material: a print on one side of the white bags, the contents showing through the clear ones (their colour is bluish)
export function bagMaterial(THREE, print) {
  const m = new THREE.MeshStandardMaterial({ roughness: .42, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.tPrint = { value: print };
    sh.vertexShader = 'varying vec3 vBagP;\nvarying vec2 vBagU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBagP = position; vBagU = uv;');
    sh.fragmentShader = `uniform sampler2D tPrint;
varying vec3 vBagP;
varying vec2 vBagU;
float bagH(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q = vec2((vBagU.x - .09) / .32, (vBagU.y - .3) / .36), e = step(abs(q - .5), vec2(.485));
  vec3 pr = texture2D(tPrint, clamp(q, vec2(.01), vec2(.99))).rgb;
  float clear = step(diffuseColor.r + .02, diffuseColor.b);
  // bottles, cans and packs behind clear film
  vec3 g = vBagP * vec3(13., 9., 13.) + .35 * sin(vBagP.yzx * 31.); float h = bagH(g), v = bagH(g + 57.);
  vec3 it = h < .3 ? vec3(.56, .64, .68) : h < .45 ? vec3(.13, .29, .5) : h < .58 ? vec3(.14, .34, .18) : h < .76 ? vec3(.7, .7, .67) : h < .86 ? vec3(.45, .14, .09) : vec3(.36, .27, .16);
  vec3 c = abs(fract(g) - .5);
  diffuseColor.rgb = clear > .5 ? mix(it * (.75 + .4 * v), diffuseColor.rgb, .38 + .4 * smoothstep(.3, .5, max(c.x, max(c.y, c.z)))) : diffuseColor.rgb * mix(vec3(1.), pr / vec3(.716, .723, .686), e.x * e.y); }`);
  };
  m.customProgramCacheKey = () => 'night-bag-2';
  return m;
}
function printTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d'); if (g) drawBagPrint(g, 0);
  const t = restCanvas(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// flattened boxes tied in a stack
function boxGeometry(THREE) {
  const parts = [];
  for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(.72 - i * .03, .05, .52 - i * .02); b.rotateY((i % 2 ? 1 : -1) * .05 * i); b.translate(0, .025 + i * .05, 0); parts.push(b); }
  const strap = new THREE.BoxGeometry(.02, .215, .54); strap.translate(.15, .105, 0); parts.push(strap);
  const strap2 = new THREE.BoxGeometry(.02, .215, .54); strap2.translate(-.15, .105, 0); parts.push(strap2);
  return merge(THREE, parts);
}
// a lidded food waste bin, about 45 cm tall
function binGeometry(THREE) {
  const body = new THREE.CylinderGeometry(.19, .16, .4, 14); body.translate(0, .2, 0);
  const lid = new THREE.CylinderGeometry(.205, .205, .05, 14); lid.translate(0, .425, 0);
  const grip = new THREE.BoxGeometry(.16, .03, .05); grip.translate(0, .46, -.08);
  return merge(THREE, [body, lid, grip]);
}

export function createNightTrash({ THREE }, scene) {
  const G = () => globalThis.__game, shops = new Map(), meshes = {}, o3 = new THREE.Object3D(), col = new THREE.Color();
  // Stable across instance reordering and chunk revisits. Only a completed
  // handoff removes a bag for the night. An interrupted lift restores it.
  const curb = scene.userData.curbBags = {
    available: new Map(), collected: new Set(), held: new Set(),
    homes: [],
    bagSource() { ensure(); return meshes.bag; },
    resetLayout() { this.available.clear(); this.personal?.restore(); },
    setHomes(rows) {
      if (rows.length || this.homes.length) key = '';
      this.homes = rows;
    },
    take(b) {
      if (b.player) return this.personal?.take(b);
      if (this.available.get(b.id) !== b) return false;
      this.held.add(b.id); this.available.delete(b.id);
      b.mesh.setMatrixAt(b.index, o3.matrix.makeScale(0, 0, 0));
      b.mesh.instanceMatrix.needsUpdate = true;
      return true;
    },
    release(b, loaded) {
      if (b.player) return this.personal?.release(b, loaded);
      if (!this.held.delete(b.id)) return;
      if (loaded) this.collected.add(b.id);
      else key = '';
    }
  };
  let key = '', dead = 0, built = false, print = null;
  // The bags of the last rebuild in the order they were placed: matrix and colour by row, and the record the collection crew holds.
  const rowM = new Float32Array(MAX.bag * 16), rowC = new Float32Array(MAX.bag * 3), rows = [], dealt = { x: 0, z: 0 };
  const mk = (name, geo, rough, mat = new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0 }), cap = MAX[name]) => {
    const m = new THREE.InstancedMesh(geo, streetLit(mat), cap);
    m.name = 'night-trash-' + name; m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
    return m;
  };
  const show = m => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    if (m.count && !m.parent) scene.add(m); else if (!m.count && m.parent) m.removeFromParent();
  };
  // Deal the bags out to the full and the coarse mesh by their distance from (px, pz). A bag taken since the rebuild stays away.
  function split(px, pz) {
    const { bag, far } = meshes;
    bag.count = far.count = 0;
    for (let k = 0; k < rows.length; k++) {
      const b = rows[k];
      if (curb.available.get(b.id) !== b) continue;
      const m = fine(b.x, b.z, px, pz) ? bag : far, i = m.count++;
      m.setMatrixAt(i, o3.matrix.fromArray(rowM, k * 16)); m.setColorAt(i, col.fromArray(rowC, k * 3));
      b.mesh = m; b.index = i;
    }
    dealt.x = px; dealt.z = pz;
    show(bag); show(far);
  }
  const ensure = () => {
    if (built) return;
    built = true;
    meshes.bag = mk('bag', bagGeometry(THREE), .42, bagMaterial(THREE, print = printTexture(THREE)));
    meshes.far = mk('bag-far', bagGeometry(THREE, ...FAR_BAG), .42, meshes.bag.material, MAX.bag);
    curb.source = meshes.bag;
    meshes.box = mk('box', boxGeometry(THREE), .9);
    meshes.bin = mk('bin', binGeometry(THREE), .55);
  };
  let trips, loading = false, failed = false;
  function evening(h) {
    if (h < 18 || h >= 24) {
      if (trips) { trips.dispose(); delete scene.userData.bagSetout; trips = null; }
      return;
    }
    if (trips) return trips.reset(dayNo());
    if (loading || failed || typeof window === 'undefined') return;
    loading = true;
    import('./bag-setout.js').then(({ createSetout }) => {
      if (dead || hourNow() < 18) return;
      ensure();
      trips = scene.userData.bagSetout = createSetout(THREE, scene, meshes.bag, () => { key = ''; });
      trips.reset(dayNo());
    }).catch(() => { failed = true; }).finally(() => { loading = false; });
  }
  const hourNow = () => { const g = G(), o = +g?.hour; if (o >= 0) return o % 24; const c = g?.clockH?.(); return Number.isFinite(c) ? c : 12; };
  const dayNo = () => Math.floor((Date.now() + 9 * 36e5) / 864e5);
  // shop list of a chunk, fetched once
  const chunkShops = (tx, tz) => {
    const k = tx + ',' + tz;
    if (!shops.has(k)) { if (shops.size > 63) shops.delete(shops.keys().next().value); shops.set(k, null); Promise.resolve(G()?.streamer?.shopsAt?.(tx, tz)).then(a => { shops.set(k, a || []); key = ''; }, () => shops.set(k, [])); }
    return shops.get(k);
  };
  // pavement spot for a shop point: nearest collider pavement outside buildings, within 14 m
  const spot = (coll, x, z) => {
    for (const r of [0, 1.5, 3, 4.5, 6, 8, 10, 12, 14]) for (let a = 0, n = r ? Math.ceil(r * 2.2) : 1; a < n; a++) {
      const px = x + Math.cos(a / n * 6.2832) * r, pz = z + Math.sin(a / n * 6.2832) * r, y = coll.sidewalkAt(px, pz);
      if (!(y > -1e8) || coll.kindAt?.(px, pz) !== 2 || coll.push?.({ x: px, z: pz }, .45, y)) continue;
      return [px, y, pz];
    }
    return null;
  };
  function rebuild(px, pz, h) {
    const g = G(), coll = g?.streamer?.collider;
    if (!coll?.sidewalkAt) return false;
    const day = nightOf(dayNo(), h), piles = [], n = { bag: 0, box: 0, bin: 0 };
    curb.resetLayout(); rows.length = 0;
    if (day !== curb.day) { curb.day = day; curb.collected.clear(); curb.held.clear(); }
    function write(name, x, y, z, yaw, s, sy, rgb, id) {
      const index = n[name];
      if (index >= MAX[name] || (id && (curb.collected.has(id) || curb.held.has(id)))) return;
      o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(s, sy, s); o3.updateMatrix();
      col.setRGB(...rgb);
      if (name === 'bag') { // which of the two bag meshes it goes to is for split()
        o3.matrix.toArray(rowM, index * 16); col.toArray(rowC, index * 3);
        curb.available.set(id, rows[index] = { id, index, mesh: null, x, y, z, s, sy, color: col.clone() });
      } else { meshes[name].setMatrixAt(index, o3.matrix); meshes[name].setColorAt(index, col); }
      n[name]++;
    }
    for (const [, tint, x, y, z, yaw, s] of curb.homes) {
      write('bag', x, y - .005, z, yaw, s, s, tint ? [.55, .61, .68] : [.87, .85, .8], day + '/home/' + x + '/' + z);
    }
    let cold = false;
    const tx0 = Math.floor((px - R) / 500), tx1 = Math.floor((px + R) / 500), tz0 = Math.floor((pz - R) / 500), tz1 = Math.floor((pz + R) / 500);
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
      for (const s of chunkShops(tx, tz) || []) {
        const [x, z, , cat] = s;
        if ((x - px) ** 2 + (z - pz) ** 2 > R * R || cat > 5) continue;
        const seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
        if (!isOut(pileTimes(cat, seed, day), h)) continue;
        // the collider builds its road cells on demand: warm them a little per tick, try the rest next tick
        if (coll.warmAt && coll.warmAt(x, z, .3) === false) { cold = true; continue; }
        const at = spot(coll, x, z);
        if (!at || piles.some(q => (q[0] - at[0]) ** 2 + (q[2] - at[2]) ** 2 < 2.56)) continue;
        piles.push(at);
        const { bags, box, bin } = pileOf(cat, seed), yaw = hash(seed, 5) * 6.2832, c = Math.cos(yaw), si = Math.sin(yaw);
        const put = (name, dx, dz, sc, sy, rot, rgb, id) => {
          const x2 = at[0] + dx * c - dz * si, z2 = at[2] + dx * si + dz * c, y = coll.sidewalkAt(x2, z2);
          write(name, x2, (y > -1e8 ? y : at[1]) - .01, z2, yaw + rot, sc, sc * sy, rgb, id);
        };
        bags.forEach(([dx, dz, sc, clear], i) => {
          const t = hash(seed, 40 + i);
          if (trips && (at[0] - px) ** 2 + (at[2] - pz) ** 2 < 110 ** 2) {
            const bx = at[0] + dx * c - dz * si, bz = at[2] + dx * si + dz * c;
            const by = coll.sidewalkAt(bx, bz);
            if (trips.shop({ id: x + '/' + z + '/' + i, x: bx, z: bz, y: (by > -1e8 ? by : at[1]) - .01,
              yaw: yaw + t * 6, s: sc, sy: sc * (.85 + .3 * hash(seed, 50 + i)), clear })) return;
          }
          // volume-rate bags: off-white to pale tint; recycling: clear, blue-grey from what is inside
          const rgb = clear ? [.5 + .1 * t, .56 + .1 * t, .62 + .08 * t] : [.82 + .1 * t, .8 + .1 * t, .74 + .12 * (1 - t)];
          put('bag', dx, dz, sc, .85 + .3 * hash(seed, 50 + i), t * 6, rgb, day + '/' + x + '/' + z + '/' + i);
        });
        if (box) put('box', 0, -.55, 1, 1, .2 * hash(seed, 61), [.48, .36, .23]);
        if (bin) put('bin', .55, -.2, 1, 1, hash(seed, 62) * 6, hash(seed, 63) < .5 ? [.85, .62, .12] : [.28, .45, .32]);
      }
    }
    for (const name of ['box', 'bin']) { meshes[name].count = n[name]; show(meshes[name]); }
    split(px, pz);
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P) return;
    const h = hourNow();
    evening(h);
    if (loading) return;
    // by day nothing is out: skip all work (the first evening tick builds the meshes)
    if (h >= 6 && h < 18) { if (key !== 'day') { key = 'day'; curb.resetLayout(); rows.length = 0; curb.route?.dispose(); for (const m of Object.values(meshes)) m.removeFromParent(); } return; }
    const k = nightOf(dayNo(), h) + ',' + Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + Math.round(h * 10) + ',' + (g.streamer?.committedCount >> 3);
    if (k === key) { if (rows.length && !fine(P.x, P.z, dealt.x, dealt.z, STEP)) split(P.x, P.z); return; }
    key = k;
    ensure();
    if (!rebuild(P.x, P.z, h)) key = '';
  }, 1000);
  return {
    update() {},
    dispose() {
      curb.route?.dispose(); curb.personal?.dispose(); delete scene.userData.curbBags;
      dead = 1; clearInterval(tick);
      for (const m of Object.values(meshes)) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
      trips?.dispose(); delete scene.userData.bagSetout;
      print?.dispose();
    },
  };
}
