// The year of the rice paddies of the whole country outside Seoul: stubble with straw in winter, dark ploughed soil in April, water that mirrors the sky before and
// after transplanting, green in July, ears in August, gold from September, the tracks of the combines in October, and green barley or ryegrass in winter
// where the south grows a second crop. Neighbouring paddies are some days apart, so the plain is a patchwork while planting and harvest go on.
//   calendar.js  the days of a paddy, with sources      regions.js  where second crops grow      look.js     colours, water and plants of a day
//   blocks.js    which paddy a place belongs to         uniforms.js numbers for the ground shader
//   rows.js      where plants stand near the player     plants.js   their mesh
// The ground is painted by the terrain shader: no mesh, no draw and no texture. Near the player one draw call of at most 9,000 triangles stands on it.
// Blocks without paddies are asked of ../dryfield: its looks lie behind the numbers of uPad and its plants are instances of the same mesh.
// The rows, dikes and kinds of farms are those of public/nature/farmland.js, which also lays the bales. Jeju grows no paddy rice to speak of and is left out.
import { CELL } from '../../nature/farmland-plan.js';
import { outside } from '../index.js';
import { latitude } from '../field/calendar.js';
import { LENGTH, createDryfields } from '../dryfield/index.js';
import { dryNear } from '../dryfield/rows.js';
import { KEPT, blockCache, codeOf } from './blocks.js';
import { standsOf } from './look.js';
import { plantMesh, writePlants } from './plants.js';
import { secondCrops } from './regions.js';
import { MOST, REACH, plantsNear } from './rows.js';
import { SIDE, firstBlock, writeLooks, writeMap } from './uniforms.js';

const SLICE = 1; // ms of a frame while plants are placed
const MOVED = 7; // metres after which they are placed again
const FARMLAND = 11;
const SPOT = 3; // metres between places that are asked for roads, houses and props
const KEEP = 4000;
const HIGH = 14; // metres above the ground from which no plants are placed
const RICE_LAND = .85; // share of the level blocks beyond the map that are drawn as paddies. ESTIMATED: the rest are greenhouses, orchards and dry fields
const JEJU = 43e4;

// The terrain uniforms can outlive a scene. Remember the last writer without
// retaining its renderer, so closing an earlier visit cannot erase a new one.
const writers = new WeakMap();

export function createPaddies(env, scene) {
  const shared = globalThis.__koopPaddy;
  // streamer.js makes room for the paddies only; the shader reads zeros where nothing was sent
  if (shared && shared.uPad.value.length < LENGTH) shared.uPad.value = new Float32Array(LENGTH);
  const dry = createDryfields(env);
  const writer = {};
  const stats = { on: false, blocks: 0, plants: 0, ms: 0 };
  const spots = new Map(); // "a,b" -> whether plants may stand there
  const map = new Uint16Array(SIDE * SIDE);
  let stands = null;
  let when = '';
  let plants = null; // { mesh, uniforms }
  let job = null;
  let raf = 0;
  let at = null; // where the plants were placed last
  let stale = true;

  const second = (county, z) => secondCrops(county, latitude(z));

  const cachedCode = blockCache((farms, i, j, block) => codeOf(env, farms, i, j, second, block));
  const codeAt = (i, j) => cachedCode(scene.userData?.farms, i, j) ?? 0;

  // Read the exact map published to the ground shader, including while
  // farmland is building its next batch between animation frames.
  function mapped(i, j) {
    const pad = shared.uPad.value;
    return map[i - pad[0] + (j - pad[1]) * SIDE];
  }

  function ground(x, z) {
    const pad = shared.uPad.value;
    const i0 = firstBlock(x, CELL);
    const j0 = firstBlock(z, CELL);
    stats.blocks = 0;
    const list = [];
    const moved = pad[0] !== i0 || pad[1] !== j0;
    const ix = Math.floor(x / CELL), iz = Math.floor(z / CELL);
    // Rows reach 60 m. Only the player's 240 m block and its neighbours
    // can change them as new terrain arrives.
    const record = (i, j, k, code) => {
      if (map[k] !== code && Math.abs(i - ix) <= 1 && Math.abs(j - iz) <= 1) stale = true;
      map[k] = code;
    };
    for (let k = 0; k < map.length; k++) {
      const i = i0 + k % SIDE, j = j0 + Math.floor(k / SIDE);
      const code = codeAt(i, j);
      if (code === KEPT) list.push([i, j, k]);
      else record(i, j, k, code);
      if (code) stats.blocks++;
    }
    dry.look(scene.userData?.farms, x, z, list);
    if (dry.write(pad, z) || moved) stale = true;
    for (const [i, j, k] of list) record(i, j, k, dry.code(scene.userData.farms, i, j));
    writeMap(shared.uPadMap.value, map);
    const county = env.county(x, z);
    const far = county ? second(county.name, z) : { barley: 0, grass: 0 };
    pad.set([i0, j0, 1, county ? 1 : 0, RICE_LAND, far.barley, far.grass, dry.beyond()]);
  }

  function season(z) {
    const now = env.day + '@' + latitude(z).toFixed(1);
    if (now === when) return;
    when = now;
    stands = standsOf(latitude(z), env.day);
    writeLooks(shared.uPadLook.value, stands);
    stale = true;
  }

  function open(x, z) {
    const a = Math.floor(x / SPOT);
    const b = Math.floor(z / SPOT);
    const key = a + ',' + b;
    let free = spots.get(key);
    if (free === undefined) {
      const [cx, cz] = [(a + .5) * SPOT, (b + .5) * SPOT];
      free = outside(cx, cz) && env.cover(cx, cz) === FARMLAND && env.free(cx, cz, SPOT * .6);
      spots.set(key, free);
    }
    return free;
  }

  function* place(x, z) {
    if (spots.size > KEEP) spots.clear();
    const near = env.low ? .7 : 1;
    const list = yield* plantsNear(x, z, { code: mapped, stands, open, near });
    const others = yield* dryNear(x, z, { code: mapped, stands: dry.stands, open, near });
    for (const p of others) list.push(p);
    if (list.length > MOST) list.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    stats.plants = Math.min(list.length, MOST);
    if (!list.length) {
      plants?.mesh.removeFromParent();
      return;
    }
    plants ||= plantMesh(env.THREE);
    writePlants(plants.mesh, list, Math.round(x), Math.round(z), env.H);
    if (!plants.mesh.parent) scene.add(plants.mesh);
  }

  function pump(layout) {
    if (layout !== job) return;
    raf = 0;
    const t0 = performance.now();
    let r;
    do r = job.next(); while (!r.done && performance.now() - t0 < SLICE);
    stats.ms = Math.max(stats.ms, performance.now() - t0);
    if (r.done) job = null;
    else raf = requestAnimationFrame(() => pump(layout));
  }

  function clearPlants() {
    // A pending ground-level job would otherwise put its mesh back in the air.
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    job = null;
    at = null;
    plants?.mesh.removeFromParent();
    stats.plants = 0;
  }

  function off() {
    if (shared && writers.get(shared) === writer) {
      writers.delete(shared);
      shared.uPad.value.fill(0);
    }
    clearPlants();
    stats.on = false;
  }

  return {
    stats,
    /** Every 500 ms. lamp: light of the street lamps on the ground, y: height of the player */
    tick(x, z, lamp, y) {
      if (!shared) return;
      if (z > JEJU) {
        if (stats.on) off();
        return;
      }
      stats.on = true;
      if (writers.get(shared) !== writer) {
        writers.set(shared, writer);
        shared.uPad.value.fill(0); // discard unused dry-field slots from the previous scene
        dry.forget();
        when = ''; // another visit may have written a different season
      }
      season(z);
      ground(x, z);
      if (plants && lamp) plants.uniforms.uPadFill.value.copy(lamp).multiplyScalar(.35);
      if (y - env.H(x, z) > HIGH) {
        clearPlants();
        return;
      }
      // The terrain already uses the new map. A suspended placement must
      // not publish rows from two dates, districts or distant locations.
      if (stale || at && Math.hypot(x - at[0], z - at[1]) > REACH) {
        spots.clear();
        clearPlants();
      }
      if (job || !stale && at && Math.hypot(x - at[0], z - at[1]) < MOVED) return;
      stale = false;
      at = [x, z];
      const layout = place(x, z);
      job = layout;
      raf = requestAnimationFrame(() => pump(layout));
    },
    dispose() {
      off();
      dry.dispose();
      spots.clear();
      if (!plants) return;
      plants.mesh.geometry.dispose();
      plants.mesh.material.dispose();
      plants.mesh.dispose();
      plants = null;
    },
  };
}
