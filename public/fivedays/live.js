// What moves at a market and what can be done there, while the player is near: traders and customers, their calls, steam, the bang of the rice popper, buying at the
// E key, streets closed to cars. One group of public/lib/nearby.js for all markets; nothing runs away from them.
import { followNearby } from '../lib/nearby.js';
import { visitor } from '../lib/visitor.js';
import { makeKit } from '../visit/kit.js';
import { createActs } from '../visit/west/kit/act.js';
import { createPeople } from '../visit/west/kit/people.js';
import { createSounds } from '../visit/west/kit/sound.js';
import { roundAt } from './bang.js';
import { dateKey } from './calendar.js';
import { createFolk } from './folk.js';
import { createParked } from './parked.js';
import { cutOf, keep, offers, priceOf } from './shop.js';
import { createSteam, puffsOf } from './steam.js';
import { createClosures } from './streets.js';
import { CALLS, GREAT, WARNING } from './words.js';

const REACH = 2.4;       // metres from the counter at which one can buy
const CALL = [7, 16];    // seconds between two calls
const HEARD = 22;

export function createLive(env, scene) {
  const { THREE } = env;
  const G = () => globalThis.__game;
  const seconds = () => performance.now() / 1000 % 36000;
  const steam = createSteam(THREE, scene);
  const closures = createClosures(() => G()?.traffic);
  const parked = createParked(scene);
  let market = null;
  let at = null;       // what belongs to this visit: kit, people, hands, sounds
  let version = -1;
  let slow = 0;
  let call = 5;
  let greeted = '';
  const parts = new Map(); // popper -> part of its round

  function enter(m) {
    const K = makeKit({ THREE, scene, place: { id: 'fivedays', x: m.x, z: m.z } });
    const people = createPeople(K);
    at = { K, people, folk: createFolk(people), acts: createActs(K), sounds: createSounds(() => G().st.pos), stock: new Map(), day: m.now.number };
    market = m;
    version = -1;
  }

  function leave() {
    if (!at) return;
    at.people.dispose();
    at.acts.dispose();
    at.K.clear();
    at = null;
    market = null;
    parts.clear();
    steam.show([], 0, 0, 0);
    closures.update(null);
    parked.update([], '');
  }

  const height = (x, z) => G().heightAt(x, z);
  const bursting = t => roundAt(seconds(), t.seed).part === 'burst';
  const today = () => dateKey(market.now);
  const open = i => market.states[i]?.phase === 'open';

  /** The popper turns, the man warns, the drum opens */
  function pop(P) {
    let changed = false;
    market.traders.forEach((t, i) => {
      if (t.kind !== 'popper' || !open(i)) return;
      const { part } = roundAt(seconds(), t.seed);
      if (parts.get(t.no) === part) return;
      const known = parts.has(t.no);
      parts.set(t.no, part);
      if (!known) return;
      changed = true;
      const { x, z } = market.pitches[t.no];
      const near = Math.hypot(x - P.x, z - P.z) < HEARD * 2;
      if (part === 'warn') {
        for (const delay of [0, .35]) at.sounds.tone(x, z, { from: 2350, to: 2500, seconds: .26, gain: .12, reach: 40, delay });
        const man = at.folk.trader(market, t.no);
        if (man && near) at.people.tell(man, WARNING, 3.5);
      } else if (part === 'burst') {
        at.sounds.tone(x, z, { from: 130, to: 34, seconds: .5, gain: .9, reach: 70 });
        at.sounds.rush(x, z, { hz: 700, q: .4, seconds: .45, gain: .7, reach: 70 });
        at.sounds.fizz(x, z, 1.6, .2);
      }
    });
    return changed;
  }

  /** Somebody near praises what he has */
  function shout(P) {
    const list = market.traders.filter((t, i) => open(i) && CALLS[t.kind] && Math.hypot(market.pitches[t.no].x - P.x, market.pitches[t.no].z - P.z) < HEARD);
    const t = list[Math.floor(Math.random() * list.length)];
    const who = t && at.folk.trader(market, t.no);
    if (who) at.people.tell(who, CALLS[t.kind][Math.floor(Math.random() * CALLS[t.kind].length)], 3);
  }

  function clock(P) {
    closures.update(market);
    if (market.traders.length) parked.update(market.pitches, market.name, market.lorries);
    else parked.update([], '');
    at.folk.gather(market, P.x, P.z);
    const burst = pop(P);
    const moved = !at.seen || Math.hypot(at.seen[0] - P.x, at.seen[1] - P.z) > 12;
    if (burst || moved || version !== market.version) {
      version = market.version;
      at.seen = [P.x, P.z];
      steam.show(puffsOf(market, P.x, P.z, height, bursting), P.x, P.z, seconds());
    }
    if (market.great && greeted !== market.name + today() && market.traders.some((t, i) => open(i))) {
      greeted = market.name + today();
      at.K.say(GREAT);
    }
  }

  // Keep just the counters visited today. Repeated proximity scans do not
  // rebuild the same offer list, and a new market day starts with its own crop.
  function counter(t) {
    if (at.day !== market.now.number) {
      at.stock.clear();
      at.day = market.now.number;
    }
    let row = at.stock.get(t.no);
    if (!row || row.kind !== t.kind) {
      row = { kind: t.kind, items: offers(t, market, market.now.month), next: 0 };
      at.stock.set(t.no, row);
    }
    return row;
  }

  function buy(trader, index, item, spot, row, won) {
    const { K, acts, day } = at;
    const m = market, turn = row.next, still = visitor(K);
    // The E candidate may survive closing time, a change of body or a
    // different bargain. Check again inside pay, after the wallet loads.
    const current = () => still() && market === m && m.now?.number === day &&
      m.traders[index] === trader && open(index) && row.next === turn &&
      K.onFoot() && !acts.away(spot, REACH) &&
      priceOf(item.price, cutOf(scene.userData.fiveDays?.bargain, m.name, today())) === won;
    return acts.only(async () => {
      if (!current()) return;
      if (!await acts.touch({ x: spot.x, y: height(spot.x, spot.z) + .85, z: spot.z })) return;
      if (!await acts.buy(won, current) || !still()) return;
      row.next++;
      const towns = keep(K.kept, item.name, m.name);
      K.save();
      K.say('{icon} {s} {n}원. 까만 봉지에 담아 주셨어요 (오일장 {k}곳에서 장을 봤어요)', { icon: item.icon, s: K.L(item.name), n: won.toLocaleString('ko-KR'), k: towns });
      const who = at?.folk.trader(m, trader.no);
      if (who) at.people.act(who, 'nod', 1.2);
    });
  }

  /** The counter in front of the player: the one stall whose customers' side he stands on */
  function near(x, z, out) {
    if (!at || !market.pitches || !at.K.onFoot()) return;
    let best = null;
    market.traders.forEach((t, i) => {
      if (!open(i)) return;
      const p = market.pitches[t.no];
      const spot = { x: p.x + Math.sin(p.yaw) * .7, z: p.z + Math.cos(p.yaw) * .7 };
      const d = Math.hypot(spot.x - x, spot.z - z);
      if (d < REACH && (!best || d < best.d)) best = { t, i, spot, d };
    });
    if (!best) return;
    const { t, i, spot } = best;
    const row = counter(t);
    const item = row.items[row.next % row.items.length];
    const won = priceOf(item.price, cutOf(scene.userData.fiveDays?.bargain, market.name, today()));
    at.acts.offer(out, x, z, 'stall' + t.no, spot, item.icon, '{s} 사기 {n}원', buy(t, i, item, spot, row, won), { r: REACH, slots: { s: at.K.L(item.name), n: won.toLocaleString('ko-KR') } });
  }

  const unfollow = followNearby(scene, {
    period: .5,
    scan(P, below) {
      if (below) leave();
      return !!at;
    },
    near,
    step(dt, P) {
      if (!at) return;
      at.people.step(dt);
      steam.step(seconds(), G().env?.dark || 0);
      if ((slow -= dt) <= 0) {
        slow = .5;
        clock(P);
      }
      if ((call -= dt) <= 0) {
        call = CALL[0] + Math.random() * (CALL[1] - CALL[0]);
        shout(P);
      }
    },
  });

  return {
    get market() { return market; },
    get people() { return at?.people || null; },
    get closures() { return closures; },
    steam,
    /** From the look round of the theme, twice a second: the market the player is at, or null */
    visit(m) {
      if (m === market || (m && !m.pitches)) return;
      leave();
      if (m) enter(m);
    },
    dispose() {
      leave();
      unfollow();
      closures.dispose();
      parked.dispose();
      steam.dispose();
    },
  };
}
