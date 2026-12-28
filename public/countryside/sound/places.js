// Where the sounds come from: only places that the game itself has. Paddies and what stands on them from ../paddy, woods and grass from the land cover, cocks and
// dogs from the yards of ../animals, cattle from the sheds, loudspeakers and shade trees from ../village, geese from the flocks of ../birds, graves of ../hill on the day they are
// mown, temples from the official register of heritage (public/data/heritage-kr), bamboo from the groves of the atlas of the game.
// Each kind is looked up again when the player has moved on, in slices of SLICE ms, twice a second.
// ESTIMATED: that a pagoda or stupa "of" a temple stands near its halls, the size of the groves, which paddies have their dikes mown on a day.
import { hash } from '../../nature/kit.js';
import { CELL } from '../../nature/farmland-plan.js';
import { catalogue, tileReader } from '../../heritage-kr/tiles.js';
import { shedsOf } from '../animals/sheds.js';
import { yardHerds } from '../animals/yards.js';
import { ROUTINE } from '../birds/species.js';
import { latitude } from '../field/calendar.js';
import { graves } from '../hill/graves-plan.js';
import { grass } from '../hill/seasons.js';
import { codeOf, decode, paddyAt } from '../paddy/blocks.js';
import { stageOf } from '../paddy/calendar.js';
import { secondCrops } from '../paddy/regions.js';
import { sites as villageSites } from '../village/index.js';

const { ceil, floor, hypot, round } = Math;
const MOVED = 30;   // metres after which a kind is looked up again
const AGAIN = 12;   // seconds after which it is anyway, because ground and tiles arrive bit by bit
const SLICE = 1;    // ms in one look
const JUMP = 500;   // metres: nothing found before is near any more
const WOOD = 1;
const FARMLAND = 11;
const GRASS = new Set([2, 5, 7, 32]);
const TEMPLE = /(^| )[가-힣]{1,5}사 /;
const GEESE = 1600;
const CROWN = 7;    // metres above the ground at which birds and cicadas sit

/** Bamboo groves that one can walk in, positions as in public/data/korea-atlas.json */
export const GROVES = [
  { name: 'Juknokwon, Damyang', lat: 35.3278, lon: 126.9854, r: 170 },
  { name: 'Taehwagang garden, Ulsan', lat: 35.5478, lon: 129.2952, r: 150 },
];

/** Whether a name of the register belongs to a temple that stands, not to the site of a lost one */
export const isTemple = name => TEMPLE.test(name) && !/사지|서원사|절터/.test(name);

/** Fixed places of a grid of `step` metres within r, each moved a little in its cell */
function* around(x, z, r, step, seed) {
  for (let i = floor((x - r) / step); i <= ceil((x + r) / step); i++) {
    for (let j = floor((z - r) / step); j <= ceil((z + r) / step); j++) {
      const px = (i + .2 + .6 * hash(i, j, seed)) * step;
      const pz = (j + .2 + .6 * hash(i, j, seed + 1)) * step;
      if (hypot(px - x, pz - z) < r) yield [px, pz, i, j];
    }
  }
}

export function createPlaces(env, scene) {
  const found = { paddies: [], woods: [], trees: [], grass: [], cocks: [], dogs: [], sheds: [], speakers: [], geese: [], graves: [], temples: [], groves: [] };
  const codes = new Map(); // "i,j" -> number of a block of paddies
  const herdsOf = new WeakMap(); // village -> { cocks, dogs }
  const seen = {}; // kind -> { x, z, day, at }
  let here = null;
  let turn = 0;
  let job = null; // { kind, steps, was }
  let farm = null;
  let flocks = null;
  let pagodas = null;
  const groves = GROVES.map(g => { const [x, z] = env.xz(g.lat, g.lon); return { x, z, r: g.r, key: g.name }; });

  function load() {
    env.json('country/birds.json').then(d => {
      flocks = d.sites.flatMap(s => s.birds.filter(b => ROUTINE[b.kind] === 'geese').flatMap(b => b.flocks.map(([n, ax, az, bx, bz], i) => (
        { kind: b.kind, season: b.season, n, spots: [[ax, az], [bx, bz]], q: (i + .5) / b.flocks.length }))));
    }, () => {});
    catalogue(env).then(index => {
      pagodas = tileReader(index, 's', (row, x, z, key) => (isTemple(row[3]) ? { x, z, r: 0, key } : null));
    }, () => {});
  }

  function codeAt(i, j) {
    const key = i + ',' + j;
    if (codes.has(key)) return codes.get(key);
    const farms = scene.userData?.farms;
    const code = farms ? codeOf(env, farms, i, j, (county, z) => secondCrops(county, latitude(z))) : 0;
    if (code) codes.set(key, code);
    if (codes.size > 300) codes.delete(codes.keys().next().value);
    return code;
  }

  // Generators that yield between small steps. One answers false when something it needs is not here yet
  const LOOK = {
    * paddies(x, z, day) {
      const list = [];
      let n = 0;
      for (const [px, pz, a, b] of around(x, z, 300, 48, 901)) {
        if (n++ % 4 === 3) yield;
        const [i, j] = [floor(px / CELL), floor(pz / CELL)];
        const code = codeAt(i, j);
        const { crop, draw, angle } = decode(code);
        if (!crop || env.cover(px, pz) !== FARMLAND) continue;
        const { look, edge } = paddyAt(i, j, draw, [Math.cos(angle), Math.sin(angle)], px, pz);
        if (edge < 0) continue;
        const { stage, age, y: year } = stageOf(crop, latitude(pz), look, day);
        list.push({ x: px, z: pz, y: env.H(px, pz), key: a + ',' + b, crop, stage, age, year, mown: hash(a * 400 + day, b, 903) < 1 / 70 });
      }
      found.paddies = list;
    },
    * land(x, z) {
      const woods = [];
      const low = [];
      let n = 0;
      for (const [px, pz, i, j] of around(x, z, 420, 60, 905)) {
        if (n++ % 8 === 7) yield;
        const cover = env.cover(px, pz);
        const at = { x: px, z: pz, y: env.H(px, pz), key: i + ',' + j, i, j };
        if (cover === WOOD) woods.push({ ...at, y: at.y + CROWN });
        // among fields there is grass on the dikes and by the tracks
        if (cover === WOOD || GRASS.has(cover) || cover === FARMLAND && hash(i, j, 907) < .8) low.push(at);
      }
      found.woods = woods;
      found.grass = low;
    },
    * villages(x, z) {
      const near = { cocks: [], dogs: [] };
      let all = true;
      for (const v of env.villages.near(x, z, 450)) {
        const town = env.villages.town(v);
        let own = herdsOf.get(v);
        if (!own && town) {
          own = { cocks: [], dogs: [] };
          for (const y of v.yards) {
            for (const { x: hx, z: hz, key } of yardHerds(y, town)) {
              const kind = key.startsWith('hens:') ? 'cocks' : key.startsWith('dog:') ? 'dogs' : null;
              if (kind) own[kind].push({ x: hx, z: hz, key });
            }
            yield;
          }
          herdsOf.set(v, own);
        }
        all &&= !!own;
        for (const kind of ['cocks', 'dogs']) if (own) near[kind].push(...own[kind].filter(a => hypot(a.x - x, a.z - z) < 450));
      }
      Object.assign(found, near);
      yield;
      const shared = villageSites(null, x, z, 600, env).filter(s => s.from).map(s => ({ x: s.x, z: s.z, key: s.k, i: floor(s.v.x), j: floor(s.v.z), customs: s.customs }));
      found.speakers = shared.filter(s => s.customs.hall.includes('speaker'));
      found.trees = shared.filter(s => s.customs.tree).map(s => ({ ...s, y: env.H(s.x, s.z) + CROWN }));
      return all;
    },
    * sheds(x, z) {
      farm = farm?.parent ? farm : scene.getObjectByName?.('farmland');
      found.sheds = shedsOf(farm, x, z, 380).map(s => ({ x: s.x, z: s.z, key: round(s.x) + ',' + round(s.z) }));
    },
    * geese(x, z) {
      found.geese = (flocks || []).filter(f => f.spots.some(([a, b]) => hypot(a - x, b - z) < GEESE));
      return !!flocks;
    },
    * temples(x, z) {
      found.temples = pagodas ? pagodas.near(env, x, z, 220, []) : [];
      return !!pagodas;
    },
    * graves(x, z, day) {
      const cutOn = s => grass(day - 1, hash(s.seed, 2)) > .1 && grass(day, hash(s.seed, 2)) < .1;
      // the season is known without looking for graves
      found.graves = day > 230 && day < 270 ? graves.near(x, z, 260, env).filter(cutOn) : [];
    },
    * groves(x, z) {
      found.groves = groves.filter(g => hypot(g.x - x, g.z - z) < g.r + 200);
    },
  };
  const KINDS = Object.keys(LOOK);

  /** The next kind that is out of date, or null */
  function next(x, z, day, seconds) {
    for (let n = 0; n < KINDS.length; n++) {
      const kind = KINDS[turn++ % KINDS.length];
      const was = seen[kind];
      if (!was || was.day !== day || seconds - was.at >= AGAIN || hypot(x - was.x, z - was.z) >= MOVED) return { kind, steps: LOOK[kind](x, z, day), was: { x, z, day, at: seconds } };
    }
    return null;
  }

  return {
    found,
    /** Goes on with the kind whose turn it is, for at most SLICE ms. seconds: a clock */
    look(x, z, day, seconds) {
      if (!here) load();
      if (here && hypot(x - here[0], z - here[1]) > JUMP) this.forget();
      here = [x, z];
      const from = performance.now();
      do {
        job ||= next(x, z, day, seconds);
        if (!job) return;
        const { done, value } = job.steps.next();
        if (!done) continue;
        seen[job.kind] = value === false ? null : job.was;
        job = null;
        if (value === false) return; // a file is on its way
      } while (performance.now() - from < SLICE);
    },
    forget() {
      job = null;
      for (const k in found) found[k] = [];
      for (const k in seen) seen[k] = null;
    },
  };
}
