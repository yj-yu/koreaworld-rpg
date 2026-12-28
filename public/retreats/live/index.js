// The live side of the retreats: what rises, sounds and can be used while one is near. Made by ../theme.js at the first of them and emptied when none is near.
// tick() comes twice a second; frames are only asked for while somebody sits there.
import { makeKit } from '../../visit/kit.js';
import { around } from '../theme.js';
import { createPeople } from './people.js';
import { createRising } from './air.js';
import { createSeats } from './seats.js';
import { createVoices } from './voices.js';

const { hypot } = Math;

// The interaction registry is append-only. Keep a single forwarding
// provider per registry, detached from the scene between visits.
const providers = new WeakMap();
function providerFor(interact) {
  let provider = providers.get(interact);
  if (!provider) {
    provider = { active: null, near(x, z, out) { provider.active?.(x, z, out); } };
    interact.register(provider);
    providers.set(interact, provider);
  }
  return provider;
}

/** What the board says to somebody who cannot read the sign: [text, slots] */
export function told(place) {
  switch (place.kind) {
    case 'spring': return place.depth ? ['{name}. 온천수 {c}도, 깊이 {m}m, pH {ph}', { name: place.name, c: place.degrees, m: place.depth, ph: place.ph }] : ['{name}. 온천수 {c}도, pH {ph}', { name: place.name, c: place.degrees, ph: place.ph }];
    case 'forest': return place.opened ? ['{name} 자연휴양림. {y}년에 문을 열었어요.', { name: place.name, y: place.opened }] : ['{name} 자연휴양림', { name: place.name }];
    case 'grove': return ['{name}', { name: place.name }];
    default: return place.pitches ? ['{name} 캠핑장. 야영 자리 {n}면', { name: place.name, n: place.pitches }] : ['{name} 캠핑장', { name: place.name }];
  }
}

export function createLive(env, scene) {
  let live = null;
  let pieces = [];
  let joined = null;
  let raf = 0;
  let last = 0;

  function open() {
    const K = makeKit({ THREE: env.THREE, scene, place: { id: 'retreats' } });
    live = { K, people: createPeople(K), seats: createSeats(K), voices: createVoices(), air: createRising(env.THREE, scene) };
    const { interact } = K.G();
    if (interact?.register) {
      joined = providerFor(interact);
      joined.active = near;
    }
  }
  function close() {
    if (!live) return;
    if (joined?.active === near) joined.active = null;
    joined = null;
    cancelAnimationFrame(raf);
    raf = 0;
    live.seats.stop();
    live.people.dispose();
    live.air.dispose();
    live.K.clear();
    live = null;
    pieces = [];
  }
  function near(x, z, out) {
    if (!live) return;
    live.seats.near(pieces, x, z, live.people.taken, out);
    if (!live.K.onFoot()) return;
    const p = pieces.find(q => q.role === 'board' && q.spot && hypot(q.spot.x - x, q.spot.z - z) < 2.6);
    if (p) out.push({ kind: 'visit', x: p.spot.x, z: p.spot.z, d: hypot(p.spot.x - x, p.spot.z - z), r: 2.6, low: -1, icon: '📋', label: live.K.L('안내판 읽기'), run: () => live?.K.say(...told(p.place)) });
  }
  function frame(now) {
    raf = 0;
    if (!live?.people.moving) return;
    live.people.step(Math.min(.1, (now - last) / 1000));
    last = now;
    raf = requestAnimationFrame(frame);
  }

  return {
    get state() { return live && { rising: live.air.count, people: live.people.here.size, calls: live.voices.heard.calls }; },
    /** places: those near the player, from ../places.js */
    tick(places, x, z, own, snapshot) {
      if (!places.length) { close(); return; }
      if (!live) open();
      const { moment, air } = snapshot ?? around(own);
      pieces = places.flatMap(p => p.pieces).filter(p => p.state !== undefined || p.role === 'vent');
      live.air.show(pieces, x, z, air, own.H, moment.dark ? 1 : 0);
      const fires = pieces.filter(p => p.role === 'pitch' && p.place.fire && p.state.startsWith('fire'));
      live.voices.tick(moment, Math.min(Infinity, ...fires.map(p => hypot(p.x - x, p.z - z))));
      live.people.tick(pieces, x, z, moment, own.low);
      if (live.people.moving && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    close,
  };
}
