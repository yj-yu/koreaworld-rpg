// Farms of the mainland: ranks of plastic tunnels in Seongju, Jinju and Buyeo, apple rows in Cheongsong, black shades over ginseng in Geumsan and Jinan, wrapped
// straw bales on the winter paddies of Honam, cattle sheds in Hongseong, garlic and onion under film in Muan and Changnyeong. farmland-plan.js decides what
// stands where from public/data/nature/farmland.json (scripts/bake-farm-regions.mjs), farmland-shapes.js draws it.
// Only on farmland of the land cover map, off roads, buildings and water. Jeju has its own fields (jeju-fields.js), the North its own modules.
// Two instanced meshes, so at most two draw calls: MOST pieces of 30 triangles and TREES trees of 6. No texture, no shadow pass. Blocks are laid out one at a
// time in slices of a millisecond and kept while the player is near.
// ESTIMATED: which field grows what, all shapes and colours, the hours of light in the greenhouses.
import {
  filmed, CELL, TUNNEL, SHED, SPAN, BALE, FARMS, regionAt, changedDistrict, farmOf, layBlock, treesNear, everyProbe, leaves, blossom, ripe, inMarsh,
} from './farmland-plan.js';
import {
  SECTIONS, strip, cross, PIECE_HEAD, PIECE_NORMAL, PIECE_PLACE, PIECE_PAINT, TREE_HEAD, TREE_PLACE, TREE_PAINT,
} from './farmland-shapes.js';
import { PAN, STORE, making, saltBlocks } from './salt-pans.js';
import { openFields } from './winter-birds-plan.js';
import { latitude } from '../countryside/field/calendar.js';
import { cropOf } from '../countryside/paddy/blocks.js';
import { yearOf, RICE } from '../countryside/paddy/calendar.js';
import { secondCrops } from '../countryside/paddy/regions.js';
import { RACK, hung, placeYards, standing, yardAt } from './drying-racks.js';
import { NET, ROOF, dried, placeSheds } from './drying-sheds.js';
import { gameDay } from '../lib/game-day.js';
import { readFarmDistricts } from './farm-districts.js';

const { hypot, floor, ceil, round, max, min, abs, atan2, cos, sin, PI } = Math;

export const MOST = 440;
export const TREES = 900;
export const SEEN = 1300;
const NEAR_BLOCKS = 560; // up to here a block is laid out with all its pieces
const TREE_REACH = 62;
const SOLID = 70;
const BY_RACK = 34; // racks stand close together: fewer of them need to be solid
const HOME = 13000; // metres round Seoul City Hall without farms of this module
const JEJU = 43e4;
const FARMLAND = 11;
const SOIL = 12;
const SLICE = 1; // ms

/** Day of the year in Korea, 0 to 365 */
export function today(now = Date.now()) {
  const d = new Date(now + 324e5);
  return floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5);
}

/** Straw is off a paddy before barley or ryegrass is sown on it, so blocks under a winter crop carry no bales. lat: degrees north */
export function cleared(i, j, county, lat, day) {
  const crop = cropOf(i, j, secondCrops(county, lat));
  return crop !== RICE && (day < 200 || day >= yearOf(crop, lat, 0).sow);
}

export function createFarmland(env, scene) {
  const { THREE } = env;
  let date = gameDay(), day = today(Date.parse(date));
  const uniforms = {
    uFrmCut: { value: SECTIONS.flat().map(([a, y]) => new THREE.Vector2(a, y)) },
    uFrmFill: { value: new THREE.Color(0) },
    uFrmGlow: { value: 0 },
    uFrmLeaf: { value: 0 },
    uFrmBloom: { value: 0 },
    // Distant hedges can be visible without a nearby orchard. Both meshes
    // carry a crop code per instance; grapes use tunnels, not tree shaders.
    uFrmRipe: { value: new Float32Array(4) },
    uFrmHung: { value: 0 },
    uFrmDry: { value: 0 },
    uFrmNear: { value: new THREE.Vector3() }, // set by hanging.js
    uFrmSalt: { value: 0 },
    uFrmSky: { value: new THREE.Color(.45, .62, .78) },
    uFrmGreen: { value: 0 },
  };
  function paintSeason() {
    uniforms.uFrmLeaf.value = leaves(day);
    uniforms.uFrmBloom.value = blossom(day);
    for (let i = 0; i < 4; i++) uniforms.uFrmRipe.value[i] = ripe(day, i);
    uniforms.uFrmHung.value = hung(day) ? 1 : 0;
    uniforms.uFrmDry.value = dried(day);
    uniforms.uFrmSalt.value = making(day) ? 1 : 0;
    uniforms.uFrmGreen.value = day > 110 && day < 290 ? 1 : 0;
  }
  paintSeason();
  const stats = { pieces: 0, trees: 0, blocks: 0, farm: '', ms: 0 };
  const blocks = new Map(); // "i,j" -> { farm, pieces, trees, near } or null while it cannot be laid out yet
  const solids = new Map();
  let data = null;
  // Country themes can arrive before the first field (including on Jeju).
  // Share the scene's request and parsed registry, but let the existing
  // field retry schedule replace a failed request.
  let registryRequest = null;
  function registry() {
    return registryRequest ??= env.json('nature/farmland.json', env.signal).catch(error => {
      registryRequest = null;
      throw error;
    });
  }
  let districtAt = null;
  let pendingDistrict = null;
  let salt = new Set(); // blocks of salt pans
  const wintering = openFields(env.xz); // where cranes and geese feed
  const dryingYards = () => [...(standing(day) ? placeYards(env.xz) : []), ...placeSheds(env.xz)]; // fish, leaves and fruit dried in the wind
  let yards = dryingYards();
  let asked = false;
  let retryAt = 0, retryDelay = 1000;
  // A missing optional file must neither hold up the registry nor be
  // abandoned after the registry succeeds. Poll only on mainland ticks.
  let pendingSalt = null;
  function optional(load) {
    let busy = false, complete = false, after = 0, delay = 5000;
    async function fetchOnce(farms) {
      busy = true;
      try {
        await load(farms);
        complete = true;
        wait = looks = 0;
      } catch {
        after = performance.now() + delay;
        delay = min(120000, delay * 2);
      } finally {
        busy = false;
      }
    }
    return function request(initial = false, farms = data) {
      if (!busy && !complete && (initial || performance.now() >= after)) fetchOnce(farms);
    };
  }
  const requestSalt = optional(async () => {
    const result = await env.json('nature/salt-pans.json', env.signal);
    if (dead) return;
    const at = result?.at;
    if (!Array.isArray(at) || !at.length || at.length % 2 || !at.every(Number.isSafeInteger)) {
      throw Error('Invalid salt-pan coordinates');
    }
    pendingSalt = saltBlocks(result);
  });
  const requestDistrict = env.unzip && optional(async farms => {
    const bytes = await env.unzip('nature/farm-districts.bin', env.signal);
    const registry = await farms;
    if (!dead) pendingDistrict = readFarmDistricts(bytes, registry, CELL);
  });
  function reconnect() {
    retryAt = 0;
    retryDelay = 1000;
  }
  let dead = false;
  let pieces = null;
  let trees = null;
  let job = null;
  let raf = 0;
  let lx = 1e9;
  let lz = 1e9;
  let looks = 0;
  let wait = 0;

  // Keep the shader uniforms shared by both meshes. Fields which can
  // acquire or lose solid pieces use the district-change safety radius.
  function calendar() {
    const key = gameDay();
    if (key === date) return;
    date = key;
    const before = day;
    day = today(Date.parse(key));
    if (day === before) return;
    paintSeason();
    const racksChanged = standing(before) !== standing(day);
    if (racksChanged) yards = dryingYards();
    // A partly generated plan can already contain yesterday's straw or
    // laden rows, even if it has not been inserted into blocks yet.
    if (raf) cancelAnimationFrame(raf);
    job = null;
    raf = wait = looks = 0;
    for (const block of blocks.values()) {
      if (racksChanged || block.farm === 'rice' || block.farm === 'sheds' ||
          (block.farm === 'film' && filmed(before) !== filmed(day))) block.replan = true;
    }
  }

  // ---- meshes ----

  /** Lambert material whose geometry and colour come from our code */
  function material(head, normal, place, paint, key) {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = head + s.vertexShader.replace('#include <begin_vertex>', place);
      if (normal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', normal);
      s.fragmentShader = 'uniform vec3 uFrmFill;\n' + paint + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfrmPaint(diffuseColor.rgb);')
        // a sheet of twigs has no lit and dark side, and daylight comes through the cloth over ginseng
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (normal ? 'if (abs(vFrmK.x - 3.) < .5) normal = normalize(vNormal); else if (vFrmK.x > 7.5 && (vFrmK.x < 8.5 || vFrmK.x > 10.5)) normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);' : 'normal = normalize(vNormal);'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFrmFill;' + (normal ? '\ntotalEmissiveRadiance += vec3(1., .72, .34) * frmLit * uFrmGlow * (.35 + .4 * smoothstep(2.4, .6, vFrm.y));' : ''));
    };
    m.customProgramCacheKey = () => key;
    return m;
  }

  function attribute(geometry, name, count, size) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
    a.usage = THREE.DynamicDrawUsage;
    geometry.setAttribute(name, a);
  }

  function instanced(geometry, mat, count, name) {
    const o = new THREE.InstancedMesh(geometry, mat, count);
    o.name = name;
    o.count = 0;
    o.castShadow = o.receiveShadow = false;
    o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    return o;
  }

  function buildMeshes() {
    const s = strip();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(s.P.map((_, i) => +(i % 3 === 1)), 3)); // replaced in the shader
    g.setIndex(s.I);
    attribute(g, 'aFrm', MOST, 4);
    attribute(g, 'aFrmB', MOST, 4);
    pieces = instanced(g, material(PIECE_HEAD, PIECE_NORMAL, PIECE_PLACE, PIECE_PAINT, 'farmland-2'), MOST, 'farmland');

    const c = cross();
    const t = new THREE.BufferGeometry();
    t.setAttribute('position', new THREE.Float32BufferAttribute(c.P, 3));
    t.setAttribute('normal', new THREE.Float32BufferAttribute(c.P.map((_, i) => +(i % 3 === 1)), 3)); // lit from above, like the crown of a real tree
    t.setAttribute('aFrmUv', new THREE.Float32BufferAttribute(c.U, 2));
    t.setIndex(c.I);
    attribute(t, 'aFrm', TREES, 3);
    trees = instanced(t, material(TREE_HEAD, '', TREE_PLACE, TREE_PAINT, 'farmland-trees-2'), TREES, 'farmland-trees');
  }

  // ---- layout ----

  /** Direction of the longest road near the middle of a block; without one a fixed draw for blocks of 1 km */
  function direction(x, z, i, j) {
    let best = 0;
    let angle = ((floor(i / 4) * 73 + floor(j / 4) * 151) % 180) * PI / 180;
    for (const way of globalThis.__game.streamer.roadWaysAround(x, z, CELL * .8)) {
      const a = way.pts[0];
      const b = way.pts.at(-1);
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best && l > 40) {
        best = l;
        angle = atan2(-(b[1] - a[1]), b[0] - a[0]);
      }
    }
    return angle;
  }

  scene.userData.farms = { blocks, direction, get day() { return day; }, near: uniforms.uFrmNear.value }; // read by public/countryside/paddy, hanging.js and yard-crew.js

  /** Whether a block is worth a farm: most of it farmland, and how steep it is. null: no farm */
  function slopeOf(cx, cz) {
    let farm = 0;
    let lo = 1e9;
    let hi = -1e9;
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        const x = cx + a * 85;
        const z = cz + b * 85;
        if (env.cover(x, z) === FARMLAND) farm++;
        const y = env.H(x, z);
        if (!Number.isFinite(y)) return null;
        lo = min(lo, y);
        hi = max(hi, y);
      }
    }
    return farm >= 4 ? (hi - lo) / 210 : null;
  }

  function allowed(x, z, piece) {
    const cover = env.cover(x, z);
    return (cover === FARMLAND || (piece.salt && cover === SOIL)) &&
      !inMarsh(x, z) && env.free(x, z, piece.kind === BALE ? .7 : 1.6);
  }

  /** Puts a piece on the ground, or drops it: every probe on farmland and free */
  function settle(p) {
    if (p.lead) { // a row below a roof stands as the roof stands, or not at all
      if (p.lead.y === undefined) return false;
      const slope = p.lead.rise / p.lead.l;
      Object.assign(p, { y: p.lead.y, rise: slope * p.l });
      return true;
    }
    if (!everyProbe(p, allowed)) return false;
    const c = cos(p.yaw) * p.l / 2;
    const s = sin(p.yaw) * p.l / 2;
    const ya = env.H(p.x - c, p.z + s);
    const yb = env.H(p.x + c, p.z - s);
    const ym = env.H(p.x, p.z);
    if (!Number.isFinite(ya + yb + ym)) return false;
    // a stiff thing does not bend over a hump
    if (abs(ym - (ya + yb) / 2) > (p.w > 4 ? 1.1 : .6)) return false;
    if (p.kind === NET || p.kind === ROOF) { // and its posts stand on level ground
      const [a, b] = [-1, 1].map(e => env.H(p.x + e * sin(p.yaw) * p.w / 2, p.z + e * cos(p.yaw) * p.w / 2));
      if (!(abs(a - b) < .9)) return false;
    }
    p.y = (ya + yb) / 2 + (p.kind === PAN ? .38 : p.w > 4 && p.kind !== NET && p.kind !== ROOF ? -.12 : 0); // a bed of pans is banked up over the hollows
    p.rise = yb - ya;
    return abs(p.rise) < p.l * .2;
  }

  /** Cuts a long piece in halves where the whole does not fit, twice at most */
  function* fit(p, out, depth = 0) {
    if (settle(p)) {
      out.push(p);
    } else if (depth < 2 && p.l > 44 && ![SHED, SPAN, NET, ROOF].includes(p.kind) && !p.lead) {
      yield;
      const q = p.l / 4;
      for (const e of [-1, 1]) yield* fit({ ...p, l: p.l / 2 - 2, x: p.x + e * q * cos(p.yaw), z: p.z - e * q * sin(p.yaw) }, out, depth + 1);
    }
  }

  function* makeBlock(i, j) {
    const x = (i + .5) * CELL;
    const z = (j + .5) * CELL;
    const none = { farm: '', pieces: [] };
    const slope = slopeOf(x, z);
    if (slope === null) return none;
    const region = regionAt(data, x, z, districtAt);
    if (!region) return none;
    const yard = yardAt(yards, i, j, x, z);
    if (yard && region) region.fish = yard.fish;
    const farm = yard && slope < .24 ? (yard.fish > 1 ? 'sheds' : 'racks') : salt.has(i + ',' + j) && slope < .05 ? 'salt' : wintering(x, z) ? 'rice' : farmOf(i, j, region, slope);
    if (farm === 'plain') return none;
    yield;
    const angle = direction(x, z, i, j);
    if (farm === 'rice' && cleared(i, j, region.name, latitude(z), day)) region.straw = 0;
    const plan = layBlock(i, j, farm, region, angle, day);
    yield;
    const out = [];
    for (const p of plan) {
      p.lit = region.lit;
      yield* fit(p, out);
      yield;
    }
    return { farm, pieces: out, i, j, angle, fruit: region.fruit };
  }

  /** Lays out missing blocks from the nearest outwards, then fills the meshes */
  function* update(px, pz, ready) {
    const list = [];
    const r = ceil(SEEN / CELL);
    const pi = floor(px / CELL);
    const pj = floor(pz / CELL);
    for (let i = pi - r; i <= pi + r; i++) {
      for (let j = pj - r; j <= pj + r; j++) {
        const x = (i + .5) * CELL;
        const z = (j + .5) * CELL;
        const d = hypot(x - px, z - pz);
        if (d < SEEN) list.push({ key: i + ',' + j, i, j, x, z, d });
      }
    }
    list.sort((a, b) => a.d - b.d);
    yield;
    const wanted = new Set(list.map(b => b.key));
    for (const k of blocks.keys()) if (!wanted.has(k)) blocks.delete(k);
    // Switch between passes so an unfinished block cannot reintroduce
    // the nearest-centre profile after the correction has run.
    if (pendingSalt) {
      salt = pendingSalt;
      pendingSalt = null;
      for (const [key, block] of blocks) {
        if (block && salt.has(key)) block.replan = true;
      }
    }
    if (pendingDistrict) {
      districtAt = pendingDistrict;
      pendingDistrict = null;
      for (const b of list) {
        const old = blocks.get(b.key);
        if (old && changedDistrict(data, districtAt, b.x, b.z)) old.replan = true;
      }
    }
    let missing = 0;
    for (const b of list) {
      // Keep solid structures around the player until they move clear.
      if (blocks.has(b.key) && (!blocks.get(b.key).replan || b.d <= CELL + SOLID)) continue;
      if (!ready({ x: b.x, z: b.z, r: CELL / 2 })) {
        missing++;
        continue;
      }
      blocks.set(b.key, yield* makeBlock(b.i, b.j));
      if (b.d < NEAR_BLOCKS && !(blocks.size % 6)) yield* fill(px, pz, list);
      yield;
    }
    yield* fill(px, pz, list);
    if (missing) looks = min(looks, 3); // roads further out are still on their way: look again
  }

  function* fill(px, pz, list) {
    const show = [];
    const wood = [];
    for (const b of list) {
      const block = blocks.get(b.key);
      if (!block) continue;
      for (const p of block.pieces) {
        const d = hypot(p.x - px, p.z - pz);
        if (d >= p.near && d < p.far) show.push([d, p]);
      }
      if (block.farm === 'orchard' && b.d < CELL + TREE_REACH) {
        for (const t of treesNear(block.i, block.j, block.fruit, block.angle, px, pz, TREE_REACH)) {
          const d = hypot(t.x - px, t.z - pz);
          if (d < TREE_REACH) wood.push([d, t]);
        }
      }
      yield;
    }
    show.sort((a, b) => a[0] - b[0]);
    wood.sort((a, b) => a[0] - b[0]);
    show.length = min(show.length, MOST);
    yield;
    const standing = [];
    for (const [d, t] of wood) {
      if (standing.length >= TREES) break;
      if (env.cover(t.x, t.z) === FARMLAND && env.free(t.x, t.z, .8)) standing.push([d, t]);
      if (standing.length % 30 === 0) yield;
    }
    if (!pieces) {
      if (!show.length && !standing.length) return;
      buildMeshes();
      yield;
    }
    const ox = round(px);
    const oz = round(pz);
    write(pieces, show, ox, oz, (p, k, A) => {
      A.aFrm.set([p.l, p.w, p.h, p.kind], k * 4);
      A.aFrmB.set([p.rise, p.seed, p.count || 0, p.lit], k * 4);
      return [p.y, p.l / 2 + p.w, p.h];
    });
    yield;
    write(trees, standing, ox, oz, (t, k, A) => {
      const w = [2.3, 4.6, 4.4, 4.4][t.fruit];
      const h = t.tall * (.88 + .24 * t.seed);
      A.aFrm.set([w, h, t.fruit + t.seed * .98], k * 3);
      return [env.H(t.x, t.z) - .04, w, h];
    });
    block(show, px, pz);
    stats.pieces = show.length;
    stats.trees = standing.length;
    stats.blocks = blocks.size;
    const here = blocks.get(floor(px / CELL) + ',' + floor(pz / CELL));
    stats.farm = here?.farm || '';
  }

  /** Copies the instances into a mesh round the point ox, oz and gives it a sphere that holds them all */
  function write(mesh, rows, ox, oz, row) {
    const M = mesh.instanceMatrix.array;
    const attributes = Object.entries(mesh.geometry.attributes).filter(([, a]) => a.isInstancedBufferAttribute);
    const A = Object.fromEntries(attributes.map(([k, a]) => [k, a.array]));
    const lo = [1e9, 1e9, 1e9];
    const hi = [-1e9, -1e9, -1e9];
    rows.forEach(([, p], k) => {
      const [y, reach, h] = row(p, k, A);
      const c = cos(p.yaw);
      const s = sin(p.yaw);
      const o = k * 16;
      M.fill(0, o, o + 16);
      M[o] = c;
      M[o + 2] = -s;
      M[o + 5] = 1;
      M[o + 8] = s;
      M[o + 10] = c;
      M[o + 12] = p.x - ox;
      M[o + 13] = y;
      M[o + 14] = p.z - oz;
      M[o + 15] = 1;
      const at = [p.x - ox, y, p.z - oz];
      for (let e = 0; e < 3; e++) {
        lo[e] = min(lo[e], at[e] - (e === 1 ? 2 : reach));
        hi[e] = max(hi[e], at[e] + (e === 1 ? h + 2 : reach));
      }
    });
    mesh.count = rows.length;
    if (!rows.length) {
      mesh.removeFromParent();
      return;
    }
    for (const a of [mesh.instanceMatrix, ...attributes.map(q => q[1])]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, rows.length * a.itemSize);
      a.needsUpdate = true;
    }
    mesh.boundingSphere.center.set((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
    mesh.boundingSphere.radius = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    mesh.position.set(ox, 0, oz);
    mesh.updateMatrixWorld();
    if (!mesh.parent) scene.add(mesh);
  }

  /** Greenhouses, sheds and bales close by stop walkers and cars */
  function block(show, px = 0, pz = 0) {
    const collider = globalThis.__game.streamer?.collider;
    if (!collider?.extra) return;
    const want = new Set();
    const across = p => abs(sin(p.yaw) * (px - p.x) + cos(p.yaw) * (pz - p.z));
    for (const [d, p] of show) {
      if (d > SOLID + p.l / 2) continue;
      if ([TUNNEL, SHED, SPAN, BALE, STORE].includes(p.kind) || (p.kind === RACK && across(p) < BY_RACK)) want.add(p);
    }
    const old = new Set();
    for (const [p, b] of solids) {
      if (want.has(p)) continue;
      old.add(b);
      solids.delete(p);
    }
    if (old.size) {
      let n = 0;
      for (const e of collider.extra) if (!old.has(e)) collider.extra[n++] = e;
      collider.extra.length = n;
    }
    for (const p of want) {
      if (solids.has(p)) continue;
      const c = cos(p.yaw);
      const s = sin(p.yaw);
      const pts = [];
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const u = e * p.l / 2;
        const v = f * p.w / 2 * (p.kind === SHED ? .84 : p.kind === RACK ? .16 : 1);
        pts.push(p.x + c * u + s * v, p.z - s * u + c * v);
      }
      const xs = pts.filter((_, k) => k % 2 === 0);
      const zs = pts.filter((_, k) => k % 2 === 1);
      const b = { pts: new Float32Array(pts), x0: min(...xs), z0: min(...zs), x1: max(...xs), z1: max(...zs), top: p.y + p.h };
      solids.set(p, b);
      collider.extra.push(b);
    }
  }

  // ---- clock ----

  function pump() {
    raf = 0;
    if (dead || !job) return;
    const t0 = performance.now();
    let r;
    do r = job.next(); while (!r.done && performance.now() - t0 < SLICE);
    stats.ms = max(stats.ms, performance.now() - t0);
    if (r.done) job = null;
    else raf = requestAnimationFrame(pump);
  }

  function hide() {
    if (!job && !blocks.size && !pieces?.parent && !trees?.parent) return;
    pieces?.removeFromParent();
    trees?.removeFromParent();
    if (solids.size) block([]);
    blocks.clear();
    job = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    stats.pieces = stats.trees = stats.blocks = 0;
    stats.farm = '';
    lx = 1e9;
  }

  return {
    stats,
    get meshes() { return [pieces, trees]; },
    registry,
    get regions() { return data; },
    get district() { return districtAt ?? pendingDistrict; },
    tick(px, pz, ready, lamp, glow) {
      if (dead) return;
      if (pz > JEJU || hypot(px, pz) < HOME) return hide();
      if (!data) {
        if (!asked && (!retryAt || performance.now() >= retryAt)) {
          asked = true;
          if (retryAt) globalThis.removeEventListener?.('online', reconnect);
          // Only first entry and a real online event bypass the optional backoff.
          requestSalt(!retryAt);
          const farms = registry();
          farms.then(d => { if (!dead) data = d; }, () => {
            if (dead) return;
            // A rejected fetch can settle before the very next frame.
            asked = false;
            retryAt = performance.now() + retryDelay;
            retryDelay = min(8000, retryDelay * 2);
            globalThis.addEventListener?.('online', reconnect, { once: true });
          });
          requestDistrict?.(!retryAt, farms);
        }
        return;
      }
      requestSalt();
      requestDistrict?.();
      calendar();
      if (lamp) uniforms.uFrmFill.value.copy(lamp).multiplyScalar(.35);
      if (scene.fog) uniforms.uFrmSky.value.copy(scene.fog.color);
      uniforms.uFrmGlow.value = min(1, glow || 0);
      const travel = hypot(px - lx, pz - lz);
      if (travel > SEEN * 2) hide();
      const moved = travel > 24;
      if (moved) looks = 0;
      if (job || (!moved && (looks > 5 || --wait > 0)) || !ready({ x: px, z: pz, r: 90 })) return;
      lx = px;
      lz = pz;
      wait = 6 + 6 * looks++;
      job = update(px, pz, ready);
      raf ||= requestAnimationFrame(pump);
    },
    dispose() {
      dead = true;
      globalThis.removeEventListener?.('online', reconnect);
      hide();
      districtAt = pendingDistrict = pendingSalt = data = registryRequest = null;
      if (scene.userData.farms?.blocks === blocks) delete scene.userData.farms;
      for (const m of [pieces, trees]) {
        if (!m) continue;
        m.removeFromParent();
        m.geometry.dispose();
        m.material.dispose();
        m.dispose();
      }
    },
  };
}
export { FARMS };
