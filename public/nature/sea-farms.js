// Sea farms of the south and west coast and set nets of the east: laver on floats off Haenam and Jindo, abalone cages round Nohwado and Bogildo, white oyster floats
// in the bay of Tongyeong, fish cages off Sanyang and Dolsan. sea-farms-plan.js decides what floats where, sea-farms-shapes.js draws it, the regions are in
// public/data/nature/sea-farms.json.
// One instanced mesh, one draw call: MOST pieces of 14 triangles, no texture, no shadow. Blocks are laid out in slices of a millisecond and kept while near.
// Kept clear: harbours of the passenger ships, bridges and everything within a few hundred metres of the shore. Nothing here stops a boat or a swimmer.
import { CELL, farmAt, inSeason, layBlock, placed, probes, stands } from './sea-farms-plan.js';
import { ENDS, HEAD, PAINT, PLACE, mesh } from './sea-farms-shapes.js';
import { harbour } from './tidal-flats.js';
import { gameDay } from '../lib/game-day.js';

const { hypot, floor, ceil, round, min, max, cos, sin, atan2 } = Math;
export const MOST = 640;
export const SEEN = 1700;
const SLICE = 1; // ms
const SEA = 3;

/** Direction of the shore near a point, from the slope of the distance to it. at(x, z): metres to the shore or null */
export function coastline(at, x, z) {
  const e = 120;
  const [w, o, n, s] = [at(x - e, z), at(x + e, z), at(x, z - e), at(x, z + e)];
  if ([w, o, n, s].includes(null)) return null;
  const gx = o - w;
  const gz = s - n;
  // b of a block points out to sea: (sin, cos) of the angle
  return hypot(gx, gz) < 20 ? 0 : atan2(gx, gz);
}

export function createSeaFarms(env, scene, sea) {
  const { THREE } = env;
  let date, day, dayNumber;
  const uniforms = {
    uSfEnd: { value: new Float32Array(ENDS.flat(2)) },
    uSfTime: { value: 0 },
    uSfNight: { value: 0 },
    uSfStand: { value: 2 },
    uSfFill: { value: new THREE.Color(0) },
  };
  const stats = { pieces: 0, blocks: 0, farm: '' };
  const blocks = new Map(); // "i,j" -> pieces
  // The work boats must see the same snapshot as the instanced mesh,
  // even while the next layout is being prepared across several frames.
  let visible = new Map();
  let regions = null;
  let asked = false;
  let dead = false;
  let object = null;
  let job = null;
  let raf = 0;
  let lx = 1e9;
  let lz = 1e9;
  let looks = 0;
  let settled = false; // all cells in the last completed scan had their map and terrain
  let sure = true; // false once a block was judged without its ground

  // Both the daily boat draw and the growing season refer to the same
  // Korean calendar date. Ordinary midnights do not rebuild the sea.
  function calendar() {
    const key = gameDay();
    if (key === date) return;
    const ms = Date.parse(key);
    const next = (ms - Date.UTC(Number(key.slice(0, 4)), 0, 1)) / 864e5;
    // Laver and pole nets share a season. A previously empty block can now
    // have a farm, or a different region can win where seasons overlap.
    if (date && (inSeason('laver', next) !== inSeason('laver', day) ||
                 inSeason('kelp', next) !== inSeason('kelp', day))) {
      leave();
    }
    dayNumber = ms / 864e5;
    day = next;
    date = key;
  }

  function leave() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    job = null;
    settled = false;
    blocks.clear();
    visible.clear();
    object?.removeFromParent();
    stats.pieces = stats.blocks = looks = 0;
    stats.farm = '';
    lx = 1e9;
  }

  // ---- mesh ----

  function build() {
    const m = mesh();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.P.map((_, i) => +(i % 3 === 1)), 3)); // lit from above
    g.setIndex(m.I);
    for (const [name, size] of [['aSf', 4], ['aSfB', 2]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(MOST * size), size));
    const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    material.onBeforeCompile = s => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', PLACE);
      s.fragmentShader = 'uniform vec3 uSfFill;\n' + PAINT + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nsfPaint(diffuseColor.rgb);')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uSfFill + vec3(1., .72, .22) * sfLamp * uSfNight;');
    };
    material.customProgramCacheKey = () => 'sea-farms-1';
    object = new THREE.InstancedMesh(g, material, MOST);
    object.name = 'sea-farms';
    object.count = 0;
    object.castShadow = object.receiveShadow = false;
    object.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SEEN + 200);
    object.onBeforeRender = () => { uniforms.uSfTime.value = performance.now() / 1000 % 3600; };
  }

  // ---- layout ----

  /** Whether a piece lies on open water. Where the ground is not loaded yet the map of the sea answers, and the block is asked again later */
  function afloat(p) {
    const st = globalThis.__game.streamer;
    return probes(p).every(([x, z]) => {
      if (st.hasTerrainAt(x, z)) return env.cover(x, z) === SEA;
      sure = false;
      return sea.at(x, z) > 0;
    });
  }

  /** Pieces of a block, or null while the ground or the map of the sea is not there yet */
  function lay(i, j) {
    const x = (i + .5) * CELL;
    const z = (j + .5) * CELL;
    const shore = sea.at(x, z);
    if (shore === null) return null;
    if (shore < 80 || harbour(x, z) > 0) return [];
    const region = farmAt(regions, i, j, shore, day);
    if (!region) return [];
    if (env.road(x, z, CELL * .6)) return []; // a bridge
    const angle = coastline(sea.at, x, z);
    if (angle === null) return null;
    sure = true;
    const out = layBlock(i, j, region.kind, angle).filter(afloat);
    // Keep the numeric grid coordinates while visible. Working boats read
    // them twice a second, without splitting and parsing each map key.
    out.i = i;
    out.j = j;
    out.farm = region.kind;
    out.sure = sure;
    return out;
  }

  function* update(px, pz) {
    const near = [];
    const n = ceil(SEEN / CELL);
    for (let i = floor(px / CELL) - n; i <= floor(px / CELL) + n; i++) {
      for (let j = floor(pz / CELL) - n; j <= floor(pz / CELL) + n; j++) {
        const d = hypot((i + .5) * CELL - px, (j + .5) * CELL - pz);
        if (d < SEEN) near.push({ i, j, d, key: i + ',' + j });
      }
    }
    near.sort((a, b) => a.d - b.d);
    const wanted = new Set(near.map(b => b.key));
    for (const k of blocks.keys()) if (!wanted.has(k)) blocks.delete(k);
    let complete = true;
    for (const b of near) {
      if (blocks.has(b.key) && blocks.get(b.key).sure !== false) continue;
      const pieces = lay(b.i, b.j);
      if (pieces) blocks.set(b.key, pieces);
      if (!pieces || pieces.sure === false) {
        complete = false;
        looks = min(looks, 4); // look again soon
      }
      yield;
    }
    const show = [], next = new Map();
    for (const b of near) {
      const pieces = blocks.get(b.key);
      if (!pieces?.length) continue;
      const room = MOST - show.length;
      const drawn = pieces.length <= room ? pieces : pieces.slice(0, room);
      next.set(b.key, [b.i, b.j, pieces.farm, drawn]);
      show.push(...drawn);
      if (show.length === MOST) break;
    }
    yield;
    fill(show, round(px), round(pz));
    visible = next;
    settled = complete;
    stats.farm = visible.values().next().value?.[2] || '';
  }

  function fill(show, ox, oz) {
    stats.pieces = show.length;
    stats.blocks = blocks.size;
    if (!show.length) {
      object?.removeFromParent();
      return;
    }
    if (!object) build();
    const M = object.instanceMatrix.array;
    const { aSf, aSfB } = object.geometry.attributes;
    show.forEach((p, k) => {
      const c = cos(p.yaw);
      const s = sin(p.yaw);
      M.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, p.x - ox, 0, p.z - oz, 1], k * 16);
      aSf.array.set([p.l, p.w, p.h, p.kind], k * 4);
      aSfB.array.set([p.seed, p.tint], k * 2);
    });
    object.count = show.length;
    for (const a of [object.instanceMatrix, aSf, aSfB]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, show.length * a.itemSize);
      a.needsUpdate = true;
    }
    object.position.set(ox, max(0, env.H(show[0].x, show[0].z)), oz);
    object.updateMatrixWorld();
    if (!object.parent) scene.add(object);
  }

  function pump() {
    raf = 0;
    if (dead || !job) return;
    const t0 = performance.now();
    while (job && performance.now() - t0 < SLICE) if (job.next().done) job = null;
    if (job) raf = requestAnimationFrame(pump);
  }

  return {
    stats,
    /** Farms that are laid out now: [i, j, kind, pieces] and the height of the water, for the boats that work there (work-boats.js) */
    *farms() {
      if (this.here) yield* visible.values();
    },
    hasFarm(key) { return visible.has(key); },
    get season() { return day; },
    get dayNumber() { return dayNumber; },
    get here() { return !!object?.parent; },
    get level() { return object?.position.y || 0; },
    /** fill light of the hour, glow: 0 day to 1 night */
    tick(px, pz, light, glow) {
      if (dead || !sea.stats.on) {
        if (job || blocks.size || object?.parent) leave();
        return;
      }
      if (!regions) {
        if (!asked) {
          asked = true;
          env.json('nature/sea-farms.json').then(d => { regions = placed(d.regions, env.xz); }).catch(() => { asked = false; });
        }
        return;
      }
      calendar();
      if (light) uniforms.uSfFill.value.copy(light);
      uniforms.uSfNight.value = glow || 0;
      uniforms.uSfStand.value = stands(sea.stats.tide.range > 1 ? sea.stats.tide.share : .6);
      // A teleport can happen before the previous scan reaches fill().
      // Retire its frame and mesh before starting at the new coast.
      const moved = hypot(px - lx, pz - lz);
      if ((job || object?.parent) && moved > SEEN) leave();
      if (job || (looks-- > 0 && moved < 90)) return;
      looks = 20;
      // A completed scan never lays its blocks again while we stay here.
      // Keep its instance buffers and the matching boat snapshot. The
      // height can still change independently as water tiles arrive.
      if (settled && px === lx && pz === lz) {
        const first = visible.values().next().value?.[3][0];
        if (first) {
          const y = max(0, env.H(first.x, first.z));
          if (y !== object.position.y) {
            object.position.y = y;
            object.updateMatrixWorld();
          }
        }
        return;
      }
      lx = px;
      lz = pz;
      job = update(px, pz);
      raf ||= requestAnimationFrame(pump);
    },
    dispose() {
      dead = true;
      leave();
      if (!object) return;
      object.geometry.dispose();
      object.material.dispose();
      object.dispose();
    },
  };
}
