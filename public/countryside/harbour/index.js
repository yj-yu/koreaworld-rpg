// Quays and shores of small fishing villages by sea and season: pots, nets, floats and boxes, squid, laver, seaweed and anchovies drying, oyster shells, the stone rings
// of Jeju's divers, tetrapods. A site module of public/countryside. Moored boats, lighthouses, container quays and sea walls belong to other modules.
//   Where: spots.js and scripts/bake-country-harbours.mjs. What stands there and when: plan.js, regions.js, seasons.js (sources are named there and in the shapes).
import { visitor } from '../../lib/visitor.js';
import * as beds from './beds.js';
import { shoreRound } from '../../grounds/shore/real.js';
import { footing } from './footing.js';
import * as landing from './landing.js';
import * as lines from './lines.js';
import * as nets from './nets.js';
import { createPen } from './pen.js';
import { RADIUS, kindOf, layout, phaseOf } from './plan.js';
import * as pots from './pots.js';
import { shellHeap } from './seasons.js';
import * as shore from './shore.js';
import { createSpots } from './spots.js';

export const id = 'harbour';
export const R = 190;
export const FINE = 34;
// Let the nature pool retire sites that disappear entirely between
// seasons, including a build that finished after the clock jumped.
export const follows = 'at:';
export const SHAPES = { ...beds, ...landing, ...lines, ...nets, ...pots, ...shore };

const BESIDE = 2;   // metres round a mapped pier or breakwater that are left to it
const SUNK = -.55; // metres: foot of a tetrapod against the sea

// Nets and their menders use the same survey. The harbour theme owns
// seasonal fields on each spot, crews only read its fixed coordinates.
// A countryEnv belongs to one visit, including its request's abort signal.
const surveys = new WeakMap();
export async function load(env) {
  let pending = surveys.get(env);
  if (!pending) {
    pending = Promise.resolve(env.json('country/harbours.json')).then(raw => createSpots(raw, 128));
    surveys.set(env, pending);
  }
  try {
    return await pending;
  } catch (error) {
    if (surveys.get(env) === pending) surveys.delete(env);
    throw error;
  }
}
export function away(data) {
  retire(data);
  data.clear();
}

// These shore districts have no matching KHOA survey rows. The bake test
// checks this exclusion against both inputs, including municipal subdivisions.
const missingSurvey = new Set([
  '경기 평택시', '부산 중구', '울산 남구', '인천 동구',
  '전남 광양시', '전남 영암군', '전북 김제시', '충남 아산시',
]);

// Registration lasts for the scene. The inactive provider holds no terrain,
// game, dialog or location, even after a second shore visit in the same scene.
const readers = new WeakMap();
function retire(spots) {
  const site = spots.reading;
  if (!site) return;
  if (site.slot.site === site) site.slot.site = null;
  site.signal?.removeEventListener('abort',site.detach);
  site.close?.();
  spots.reading = null;
}

function offer(slot,x,z,list) {
  const site = slot.site;
  if (!site?.active()) return;
  const p = site.st.pos;
  if (x !== p.x || z !== p.z) return;
  const marker = site.marker;
  list.push({
    kind:'visit', icon:'🐚', x:marker.x, z:marker.z, r:5,
    d:Math.hypot(x-marker.x,z-marker.z),
    label:globalThis.__i18n?.on ? 'Fishing ground notes' : '어장 학습 도감',
    async run() {
      if (!site.active()) return;
      try {
        const survey = await import(new URL('./survey.js',import.meta.url).href);
        if (site.active()) await survey.openSurvey(site);
      } catch {
        if (!site.active()) return;
        site.interact.show('어장 학습 도감', ['어장 조사 자료를 불러오지 못했습니다.'], []);
      }
    },
  });
}

function selectReader(spots,env,marker,spot) {
  const game = globalThis.__game;
  const interact = game?.interact;
  const old = spots.reading;
  if (old && old.slot.site === old && old.marker === marker && old.game === game && old.st === game?.st &&
      old.interact === interact && old.valid() && !env.signal?.aborted && (!old.close || old.active())) return;
  retire(spots);
  if (!marker || game?.st?.mode !== 'walk' || game.st.metro || game.st.home?.active ||
      !interact?.register || env.signal?.aborted) return;
  let slot = readers.get(interact);
  if (!slot) {
    slot = { site:null, near(x,z,list) { offer(this,x,z,list); } };
    readers.set(interact,slot);
    interact.register(slot);
  }
  slot.site?.detach();
  const { st } = game;
  const key = 'harbour:' + spot.key;
  const site = {
    st, game, marker, slot, interact, county:spot.county,
    signal:env.signal,
    valid:visitor({ G:() => globalThis.__game }),
    detach() { if (spots.reading === site) retire(spots); },
    active() {
      const p = st.pos;
      return slot.site === site && game === globalThis.__game && game.st === st && site.valid() &&
        game.interact === interact && !env.signal?.aborted && env.markers?.get(key) === marker &&
        st.mode === 'walk' && !st.metro && !st.home?.active &&
        Math.abs(p.y-marker.y) < 4 && Math.hypot(p.x-marker.x,p.z-marker.z) <= 5;
    },
  };
  slot.site = spots.reading = site;
  site.signal?.addEventListener('abort',site.detach,{ once:true });
}

export function sites(spots, x, z, r, env) {
  const { day, hour } = env;
  const light = hour >= 8 && hour < 18;
  const out = [];
  let marker, candidate, distance = 9;
  for (const spot of spots.near(x, z, r + RADIUS)) {
    if (spot.day !== day || (spot.kind === 'drying' && spot.light !== light)) {
      const kind = kindOf(spot, day);
      spot.day = day;
      spot.kind = kind;
      spot.light = light;
      if (!kind) continue;
      const base = follows + spot.x + ',' + spot.z + ',' + phaseOf(spot, kind, day);
      const k = kind === 'drying' ? base + (light ? '+' : '-') : base;
      if (spot.key !== k) {
        spot.was = spot.key || (kind === 'drying' ? base + (light ? '-' : '+') : undefined);
        spot.key = k;
      }
    }
    // built anew once the mapped piers and breakwaters of the place are known: this guess gives way to them
    if (spot.kind && env.markers && Math.abs(spot.x-x) <= RADIUS+9 && Math.abs(spot.z-z) <= RADIUS+9) {
      const point = env.markers.get('harbour:' + spot.key);
      if (point?.kind === 'survey') {
        const d = Math.hypot(point.x-x,point.z-z);
        if (d < distance) { marker = point; candidate = spot; distance = d; }
      }
    }
    if (spot.kind) out.push({ version: shoreRound(spot.x, spot.z, RADIUS).any ? 1 : 0, k: spot.key, was: spot.was, x: spot.x, z: spot.z, r: RADIUS, spot, kind: spot.kind, day, hour });
  }
  if (marker || spots.reading) selectReader(spots,env,marker,candidate);
  return out;
}

export function* build(site, env, out) {
  // Queued generators can yield across a day or night change. Use the
  // same catch and tide-side gear that selected this build's key.
  const { spot, kind, day = env.day, hour = env.hour } = site;
  const foot = footing(spot, env);
  if (!foot) return;
  const real = shoreRound(spot.x, spot.z, RADIUS);
  yield;
  for (const piece of layout(spot, kind, day, hour)) {
    const inSea = piece.v === undefined;
    const v = inSea ? foot.brink(piece.u) : piece.v;
    if (v === null) continue;
    const [x, z] = foot.at(piece.u, inSea ? v + 1.3 : v);
    if (Math.hypot(x - spot.x, z - spot.z) + piece.r > RADIUS || real.covers(x, z, inSea ? BESIDE + piece.r : 0)) continue;
    const pen = createPen(env, out, x, z, foot.yaw + piece.turn);
    if (inSea) {
      if (env.road(x, z, piece.r)) continue;
      pen.sink(Math.max(SUNK, env.H(x, z) - .3));
    }
    if (piece.shape === 'mound') piece.full = shellHeap(day);
    SHAPES[piece.shape](pen, piece);
    yield;
  }
  // Require a small collision footprint from a rendered piece. Skip submerged
  // blocks, ceremonial rings, bare shores and props hidden by a mapped quay.
  if (kind === 'armour' || kind === 'bulteok' || missingSurvey.has(spot.county)) return;
  const point = out.coll?.find(c => c.x1-c.x0 <= 2 && c.z1-c.z0 <= 2);
  if (point) {
    const x = (point.x0+point.x1)/2, z = (point.z0+point.z1)/2;
    out.marker = { kind:'survey', x, z, y:env.H(x,z) };
  }
}
