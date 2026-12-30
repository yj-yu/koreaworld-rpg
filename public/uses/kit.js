// What everything here shares: the kit of public/visit (words, money, saved records, meshes) and one thing done at a time, with its screen, its keys and its way out.
//   K.begin({ icon, stop, step, end, ... }) starts it, K.stop() ends it: the E key and its touch button, Escape, a jump on the map, a car, the subway and a change of the body
//   all go through the same door, and the player always ends on their feet on the ground.
import { makeKit } from '../visit/kit.js';
import { startRide } from '../visit/east/ride.js';
import { puppet, shapes } from '../visit/rig.js';
import { visitor } from '../lib/visitor.js';
import { createHud } from './hud.js';
import './moves.js';

const { PI, atan2, cos, hypot, min, sin } = Math;
const JUMP = 40;       // metres in one frame that only a jump on the map makes
export const wrap = a => atan2(sin(a), cos(a));

export function createKit(scene, env) {
  const { THREE } = globalThis.__game;
  const K = makeKit({ THREE, scene, place: { id: 'uses' } });
  const { G } = K;
  const S = { G, ride: null };
  const hud = createHud();
  let act = null;
  const st = () => G().st;
  const cue = (name, gain = .4, x, z, o) => globalThis.__koopSfx?.cue?.(name, gain, x, z, o);

  // while something is done, Escape belongs to it and not to the menus of the game, and so does Q where one of its buttons has that key
  const second = () => act?.tools?.find(b => b.key === 'Q');
  const mine = e => !!act && !hud.open && (e.code === 'Escape' || (e.code === 'KeyQ' && !!second()));
  const claims = globalThis.__keyClaims ||= new Set(); // src/key-claims.js
  claims.add(mine);
  const onKey = e => {
    if (hud.open && e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      hud.shut();
      return;
    }
    if (!mine(e) || e.repeat) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') K.stop();
    else second().run();
  };
  globalThis.addEventListener?.('keydown', onKey, true);

  function finish(why, o) {
    const a = act;
    if (!a) return;
    act = null;
    hud.clear();
    const s = st();
    if (a.view && s.airView === a.view) {
      s.airView = null;
      const who = G().getPerson?.();
      if (who) who.visible = s.mode !== 'drive';
      s.camPitch = Math.max(-.2, min(.5, s.camPitch));
    }
    const moved = why === 'moved' || why === 'below' || s.mode !== 'walk';
    // where one gets off: { x, z, y (of the floor there, if it is not the ground) }
    const land = a.end?.(why, o);
    if (land && !moved) s.pos.set(land.x, land.y ?? K.ground(land.x, land.z), land.z);
    a.gone?.();
  }

  Object.defineProperties(K, Object.getOwnPropertyDescriptors({
    env, hud, cue, wrap,
    get act() { return act; },
    of: '',
    get day() { return env.day; },
    get wet() { return ['rain', 'snow', 'storm', 'typhoon'].includes(G().weather?.mode); },
    get touch() { return !!globalThis.document?.body.classList.contains('mb-touch'); },
    /** Words for the keyboard, others for a phone */
    byHand: (keys, touch) => K.L(K.touch ? touch : keys),
    held: (id = 'main') => (id === 'main' && !!G().keys?.has('Space')) || hud.down(id),
    /** -1 left to 1 right, with the walking keys or the stick; and -1 back to 1 ahead */
    lean() {
      const k = G().keys;
      const on = (...c) => c.some(q => k?.has(q));
      return [on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown')];
    },
    /** Where the player looks over the ground: 0 along +z, a quarter turn along +x */
    looking: () => wrap(st().camYaw + PI),
    look(yaw, pitch) {
      st().camYaw = yaw + PI;
      if (pitch !== undefined) st().camPitch = pitch;
    },
    /** The view turns after a way, unless a hand is on it */
    follow(yaw, dt, rate = 1.6) {
      if (performance.now() - (st().lastMouse || 0) < 1500) return;
      st().camYaw += wrap(yaw + PI - st().camYaw) * min(1, dt * rate);
    },
    /**
     * o: { icon, stop: words of the way out, step(dt, o) -> false at the end, end(why, o) -> where to get off, tools: buttons, seat: { sit, doing, arg, free } to hold the player,
     *   view(camera, target): another eye }. Without a seat the player walks or drives on. false when something else is going on
     */
    begin(o) {
      if (act || st().seat || st().airView && o.view) return false;
      const a = { of: K.of, valid: visitor(K), t: 0, ...o };
      act = a;
      if (o.seat) {
        let last = null;
        const ride = startRide(S, {
          sit: 0, doing: null, free: Infinity, ...o.seat,
          place(dt, at) {
            const p = st().pos;
            if (last && hypot(p.x - last[0], p.z - last[1]) > JUMP || !a.valid()) {
              a.why = 'moved';
              return false;
            }
            a.t += dt;
            const goes = a.step(dt, at) !== false && act === a;
            last = [at.x, at.z];
            if (!goes) a.why ||= 'over';
            return goes;
          },
          leave: at => finish(a.why || (last && hypot(st().pos.x - last[0], st().pos.z - last[1]) > JUMP ? 'moved' : 'left'), at),
        });
        if (!ride) {
          act = null;
          a.gone?.();
          return false;
        }
        a.ride = ride;
        a.body = ride.act;
      }
      if (o.view) {
        const who = G().getPerson?.();
        a.view = { model: null, inside: true, step() {}, next() {}, act: () => { K.stop(); return true; }, dispose: () => { if (act === a) K.stop('gone'); }, apply(camera, target) {
          if (act !== a) return;
          if (who) who.visible = false;
          o.view(camera, target);
        } };
        st().airView = a.view;
      }
      if (a.tools) K.tools(a.tools);
      return true;
    },
    /** Changes the buttons of what is going on */
    tools(list) {
      if (act) act.tools = list;
      hud.buttons(list.map(b => ({ ...b, label: K.L(b.label, b.slots) })));
    },
    /** The button to hold, the same everywhere */
    hold: label => ({ id: 'main', icon: '✊', label, key: 'Space' }),
    stop(why = 'left') {
      const a = act;
      if (!a) return;
      a.why = why;
      if (a.ride) a.ride.stop();
      if (act === a) finish(why, null);
    },
    step(dt) {
      const a = act;
      if (!a || a.ride) return;
      if (!a.valid() || st().metro) return K.stop('moved');
      a.t += dt;
      if (a.step(dt) === false && act === a) finish('over', null);
    },
    /**
     * A mesh of parts that move, one draw call while something is done. make(T): the shapes of public/visit/rig.js. at: [x, y, z] near them.
     * Answers { put(part, x, y, z, yaw, rx, rz) in the world, hide(part), flush(), free() }
     */
    rig(count, at, reach, make) {
      const T = shapes(THREE);
      make(T, THREE);
      const R = puppet(THREE, T, count, { name: 'uses', x: at[0], y: at[1], z: at[2], reach });
      K.show(R.mesh);
      R.mesh.updateMatrixWorld();
      let there = true;
      return {
        mesh: R.mesh,
        put: (b, x, y, z, yaw = 0, rx = 0, rz = 0) => R.put(b, x - at[0], y - at[1], z - at[2], yaw, rx, rz),
        hide: b => R.hide(b),
        flush: () => R.flush(),
        free() {
          if (!there) return;
          there = false;
          K.drop(R.mesh);
          R.free();
        },
      };
    },
    /** Something that did the player good, for their needs: fx is one of the acts of public/data/life.json, w the share of it */
    fun(icon, fx = 'leisure', w = .5) {
      globalThis.dispatchEvent?.(new CustomEvent('koop:act', { detail: { fx, icon, w } }));
    },
    /** Keeps the better of two numbers under a name. Answers whether this one is new, first: no older one */
    best(name, value, better = Math.max) {
      const { kept } = K;
      const old = kept[name];
      const now = old === undefined ? value : better(old, value);
      if (now !== old) {
        kept[name] = now;
        K.save();
      }
      return { best: now, record: now !== old, first: old === undefined };
    },
    dispose() {
      K.stop('gone');
      claims.delete(mine);
      globalThis.removeEventListener?.('keydown', onKey, true);
      hud.dispose();
      K.clear();
    },
  }));
  return K;
}

/** cos and sin of the way a yaw points over the ground, as [x, z] */
export const wayOf = yaw => [sin(yaw), cos(yaw)];
export const toLeft = yaw => [cos(yaw), -sin(yaw)];
