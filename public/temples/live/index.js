// Who and what is at the temple the player is near: the part of the day, monks, visitors, incense, what is heard and what can be done. Made by ../theme.js at the
// first temple; one temple at a time, emptied when the player leaves.
import { followNearby } from '../../lib/nearby.js';
import { makeKit } from '../../visit/kit.js';
import { createActs as createHands } from '../../visit/west/kit/act.js';
import { kimchiDay, wet } from '../season.js';
import { BELLS, createPlayer, roundStrokes } from '../strokes.js';
import { timetable } from '../day.js';
import { BEGINS, greeting } from '../words.js';
import { createActs } from './acts.js';
import { AWAIT, createClock, SET } from './clock.js';
import { crewOf, send } from './crew.js';
import { createFolk } from './folk.js';
import { createMonks } from './monks.js';
import { createSmoke } from './smoke.js';
import { createVoices } from './sound.js';

const YARD = 60; // metres from the middle of the yard at which the temple greets
const ROUND_LONG = 3600;
const CALM = 1.5; // m/s of wind below which the wind bells rest
const AIR = { celsius: 8, humidity: .6, wind: 1.5 };

export function createLive(env, scene) {
  const { THREE } = env;
  const G = () => globalThis.__game;
  const ground = (x, z, y) => G().surfaceAt(x, z, (y ?? G().heightAt(x, z)) + .6, 1.2);
  let here = null; // the temple
  let at = null; // what belongs to this visit
  let t = null; // the moment, read twice a second by the theme

  function enter(place) {
    const K = makeKit({ THREE, scene, place: { id: 'temples', x: place.x, z: place.z } });
    const kimchi = kimchiDay(place, t.ms) > 0;
    const groups = crewOf(place, { low: env.low, kimchi, snow: t.snow });
    const folk = createFolk(K, place, { low: env.low });
    place.table ||= timetable(place.day);
    here = place;
    at = {
      K, groups, kimchi, snow: t.snow,
      clock: createClock(place.table, place.order),
      monks: createMonks(THREE, scene, place, groups, { winter: t.winter, low: env.low, ground, folk: folk.list }),
      folk,
      acts: createActs(K, createHands(K), place, () => t),
      smoke: createSmoke(THREE, scene),
      voices: createVoices(() => G().st.pos),
      strike: null, told: new Set(), arrived: true, look: 0, brush: 1, gust: 4, time: 0, last: -9,
    };
  }
  function leave() {
    if (!at) return;
    at.monks.dispose();
    at.smoke.dispose();
    at.K.clear();
    at = here = null;
  }

  /** Where the instruments sound: the pavilion, the bell where it has a pavilion of its own, else the far edge of the yard */
  function source(what) {
    const [x, z] = (what === 'bell' && here.bell) || here.pavilion || [Math.sin(here.front) * 240, Math.cos(here.front) * 240];
    return [here.x + x / 10, here.z + z / 10];
  }
  function strike({ what, gain }) {
    const [x, z] = source(what);
    at.voices[what](x, z, gain);
    if (what === 'bell') at.folk.listen(x, z);
  }
  function knock({ gain }) {
    const [{ walkers: [w] }] = at.groups;
    at.last = at.time;
    at.voices.knock(w.x, w.z, gain);
  }
  /** A new part of the day has begun, or the player has come in the middle of one */
  function turn(id) {
    const { clock } = at;
    at.part = id;
    at.strike = null;
    if (id === 'round') at.strike = { player: createPlayer(roundStrokes(ROUND_LONG), knock), wait: 0 };
    else if (SET[id]) at.strike = { player: createPlayer(clock.set.strokes, strike), wait: AWAIT };
  }
  function tell(id, near) {
    if (!near || at.told.has(id)) return;
    at.told.add(id);
    const line = BEGINS[id];
    if (line) at.K.say(line, { n: BELLS[SET[id]] });
  }
  function work(dt, P) {
    if ((at.brush -= dt) < 0) {
      at.brush = .9 + .5 * Math.random();
      for (const { what, w } of at.monks.all) if (what === 'sweep' && w.seen && !w.going && Math.hypot(w.x - P.x, w.z - P.z) < 25) at.voices[at.snow ? 'shovel' : 'broom'](w.x, w.z);
    }
    const wind = G().weather?.liveData?.windSpeedMs ?? AIR.wind;
    if (here.chime !== false && wind >= CALM && (at.gust -= dt) < 0) {
      at.gust = 3 + 9 * Math.random() / Math.min(3, wind / 2);
      at.voices.chime(here.x + here.door[0] / 10 + 6 * Math.cos(here.front), here.z + here.door[1] / 10 - 6 * Math.sin(here.front), Math.min(1.4, wind / 3), 1 + Math.floor(Math.random() * 3));
    }
  }

  const unfollow = followNearby(scene, {
    period: .5,
    scan(P, below) {
      if (below) leave();
      return !!at;
    },
    near(x, z, out) { at?.acts.near(x, z, out); },
    step(dt, P) {
      if (!at) return;
      at.time += dt;
      const { clock, groups, monks } = at;
      clock.step(dt, env.hour);
      if (clock.id !== at.part || at.arrived) turn(clock.id);
      const weather = G().weather;
      if ((at.look -= dt) < 0 || at.arrived) {
        at.look = .5;
        const near = Math.hypot(P.x - here.x, P.z - here.z) < YARD;
        send(groups, clock, t, { wet: wet(weather), kimchi: at.kimchi, arrived: at.arrived });
        at.folk.tick(t, wet(weather));
        const live = weather?.liveData;
        at.smoke.show(here, P.x, P.z, { celsius: live?.tempC ?? AIR.celsius, wind: live?.windSpeedMs ?? AIR.wind }, env.H, t.dark ? 1 : 0);
        if (near && !at.greeted) {
          at.greeted = true;
          const line = greeting(here, t);
          if (line) at.K.say(...line);
        }
        tell(clock.id, near);
      }
      at.arrived = false;
      if (at.strike && clock.seconds >= at.strike.wait) at.strike.player.step(clock.seconds - at.strike.wait);
      monks.step(dt, at.time, at.time - at.last, at.snow, P);
      work(dt, P);
    },
  });

  return scene.userData.temples = {
    get here() { return here; },
    get visit() { return at; },
    /** The part of the day that is played there, for the shoes before the hall; undefined where the clock alone decides */
    part: place => (place === here ? at?.clock.id : undefined),
    /** Twice a second from the theme: the temple the player is at or null, and the moment */
    show(place, moment) {
      t = moment;
      // snow that begins to fall and the first day of the kimchi bring other people and other tools
      if (place === here && (!at || (t.snow === at.snow && (kimchiDay(place, t.ms) > 0) === at.kimchi))) return;
      leave();
      if (place) enter(place);
    },
    dispose() { leave(); unfollow(); delete scene.userData.temples; },
  };
}
