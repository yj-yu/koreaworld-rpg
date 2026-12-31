// The live side of the crafts: the people at work, what burns, steams and sounds, and what the player can do. Made by ../theme.js at the first place and emptied when none is
// near. tick() comes twice a second; a frame costs the blending of the poses in ../folk and the clock of the smoke.
import { around } from '../../retreats/theme.js';
import { createRising } from '../../retreats/live/air.js';
import { createProviders } from '../../retreats/live/index.js';
import { makeKit } from '../../visit/kit.js';
import { visitor } from '../../lib/visitor.js';
import { BENCHES } from '../benches.js';
import { open as isOpen, working } from '../calendar.js';
import { createFolk } from '../folk/index.js';
import { rising } from './air.js';
import { createHands } from './hands.js';
import { createSounds } from './sounds.js';
import { TOLD } from './words.js';

const { hypot, min } = Math;
const READ = 2.6;
const patterns = () => import('../studio/patterns.js');
const loadStudio = {
  wheel: () => import('../studio/view.js'),
  loom: () => import('../studio/textiles.js'),
  forge: () => import('../studio/gong.js'),
  meju: () => import('../studio/yard.js'),
  culms: () => import('../studio/bamboo.js'),
  still: () => import('../studio/gallery.js'),
  sheets: patterns,
  lines: patterns,
};
const providerFor = createProviders();
const burns = p => p.spot && ((p.role === 'kiln' || p.role === 'tunnel') && p.state.startsWith('fire') || p.role === 'forge' && p.state === 'fire');

export function createLive(env, scene, all = []) {
  let live = null;
  let pieces = [];
  let moment = null;
  let joined = null;
  let studio = null;
  let pending = null;
  const stations = [];

  // Reuse the position and opening state until the next craft clock tick.
  function refreshStations() {
    stations.length = 0;
    for (const p of pieces) {
      const bench = BENCHES.get(p.role);
      if (!bench || !p.spot || !isOpen(p.place, moment)) continue;
      const [anchor, icon, label] = bench;
      const [wx, wz] = p.spot.point(anchor.u, anchor.v);
      stations.push({ p, icon, label, wx, wz });
    }
  }

  function offerStudio({ p, icon, label, wx, wz }, x, z, out) {
    const d = hypot(wx - x, wz - z);
    if (d >= READ) return;
    const { K } = live;
    const current = visitor(K);
    const valid = () => {
      if (!current() || !K.onFoot() || !p.spot || !pieces.includes(p) || !isOpen(p.place, moment)) return false;
      const pos = K.G().st.pos;
      return hypot(pos.x - wx, pos.z - wz) < READ;
    };
    async function run() {
      if (pending || studio?.active() || !valid()) return;
      pending = valid;
      try {
        const { startStudio } = await loadStudio[p.role]();
        if (pending === valid && valid()) studio = startStudio(K, p.place, valid, TOLD[p.place.crafts[0]], () => ({ places: all, moment }));
      } catch {
        if (valid()) K.say('공방을 열지 못했어요. 다시 시도해 주세요.');
      } finally {
        if (pending === valid) pending = null;
      }
    }
    out.push({ kind: 'visit', x: wx, z: wz, d, r: READ, low: -2, icon, label: K.L(label), run });
  }

  function open() {
    const K = makeKit({ THREE: env.THREE, scene, place: { id: 'crafts' } });
    const folk = createFolk(env.THREE, scene, env);
    live = { K, folk, hands: createHands(K), air: createRising(env.THREE, scene, rising, 'craft-air'), sounds: createSounds(folk) };
    const { interact } = K.G();
    if (!interact?.register) return;
    joined = providerFor(interact);
    joined.active = near;
  }
  function close() {
    if (!live) return;
    if (joined?.active === near) joined.active = null;
    joined = null;
    pending = null;
    studio?.close();
    studio = null;
    live.hands.stop();
    live.folk.dispose();
    live.air.dispose();
    live.K.clear();
    live = null;
    pieces = [];
    stations.length = 0;
  }
  function near(x, z, out) {
    if (!live) return;
    live.hands.near(pieces, x, z, moment, place => working(place, moment), out);
    if (!live.K.onFoot()) return;
    if (!live.hands.busy && !studio?.active()) {
      for (const station of stations) offerStudio(station, x, z, out);
    }
    const p = pieces.find(q => q.role === 'board' && q.spot && hypot(q.spot.x - x, q.spot.z - z) < READ);
    if (!p) return;
    const read = () => { for (const craft of p.place.crafts) live?.K.say(TOLD[craft]); };
    out.push({ kind: 'visit', x: p.spot.x, z: p.spot.z, d: hypot(p.spot.x - x, p.spot.z - z), r: READ, low: -1, icon: '📋', label: live.K.L('안내판 읽기'), run: read });
  }

  return {
    get state() { return live && { people: live.folk.stats.people, triangles: live.folk.stats.triangles, rising: live.air.count }; },
    /** places: those near the player, from ../places.js */
    tick(places, x, z, own, now) {
      if (!places.length) { close(); return; }
      if (!live) open();
      moment = now;
      pieces = places.flatMap(p => p.pieces).filter(p => p.state !== undefined);
      refreshStations();
      if (pending && !pending()) pending = null;
      if (studio && !studio.active()) {
        studio.close();
        studio = null;
      }
      live.folk.show(pieces, moment, x, z, { low: own.low, fill: globalThis.__game?.streamer?.mats?.road?.emissive });
      live.air.show(pieces, x, z, around(own).air, own.H, moment.dark ? 1 : 0);
      live.sounds.tick(x, z, min(Infinity, ...pieces.filter(burns).map(p => hypot(p.x - x, p.z - z))));
    },
    close,
  };
}
