// The live side of the crafts: the people at work, what burns, steams and sounds, and what the player can do. Made by ../theme.js at the first place and emptied when none is
// near. tick() comes twice a second; a frame costs the blending of the poses in ../folk and the clock of the smoke.
import { around } from '../../retreats/theme.js';
import { createRising } from '../../retreats/live/air.js';
import { createProviders } from '../../retreats/live/index.js';
import { makeKit } from '../../visit/kit.js';
import { working } from '../calendar.js';
import { createFolk } from '../folk/index.js';
import { rising } from './air.js';
import { createHands } from './hands.js';
import { createSounds } from './sounds.js';
import { TOLD } from './words.js';

const { hypot, min } = Math;
const READ = 2.6;
const providerFor = createProviders();
const burns = p => p.spot && ((p.role === 'kiln' || p.role === 'tunnel') && p.state.startsWith('fire') || p.role === 'forge' && p.state === 'fire');

export function createLive(env, scene) {
  let live = null;
  let pieces = [];
  let moment = null;
  let joined = null;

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
    live.hands.stop();
    live.folk.dispose();
    live.air.dispose();
    live.K.clear();
    live = null;
    pieces = [];
  }
  function near(x, z, out) {
    if (!live) return;
    live.hands.near(pieces, x, z, moment, place => working(place, moment), out);
    if (!live.K.onFoot()) return;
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
      live.folk.show(pieces, moment, x, z, { low: own.low, fill: globalThis.__game?.streamer?.mats?.road?.emissive });
      live.air.show(pieces, x, z, around(own).air, own.H, moment.dark ? 1 : 0);
      live.sounds.tick(x, z, min(Infinity, ...pieces.filter(burns).map(p => hypot(p.x - x, p.z - z))));
    },
    close,
  };
}
