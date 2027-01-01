// The driving range: a place on the lower floor of the hall, three clubs, and how far the ball would go. flight.js
//   ESTIMATED: the price of a box of balls and their number. A net of the map stops the ball that is seen; what is told is the way without it.
import { store } from '../../grounds/golf/real.js';
import { BAY } from '../../grounds/golf/range.js';
import { BAYS_DEEP } from '../../grounds/golf/format.js';
import { local, world } from '../school/course-map.js';
import { createCharge } from '../charge.js';
import { club, hold, stance } from './club.js';
import { CLUBS, carryOf, step, strike } from './flight.js';

const PRICE = 10000;
const BALLS = 40;
const UNEVEN = 1.2;  // public/grounds/golf/range.js builds no hall on rougher ground
const FLOOR = .13;   // of the mat over the floor
const HIT = .62;     // seconds from the top of the swing to the ball
const NAMES = { driver: '드라이버', iron: '7번 아이언', wedge: '피칭 웨지' };
const WIDEST = .3;   // radians to both sides
let box = 0;         // balls left of the last box, wherever one goes

/** Height of the floor of the hall, or null where there is none */
function floorOf(K, site) {
  const all = [-1, 0, 1].flatMap(a => [-1, 1].map(b => K.G().heightAt(...world(site, a * site.long / 2, b * BAYS_DEEP / 2))));
  const top = Math.max(...all);
  return top - Math.min(...all) > UNEVEN ? null : top + FLOOR;
}

/** Where a ball that goes from (x, z) to (u, w) meets a net: the share of the way, or null */
export function meets(net, x, z, u, w) {
  const [ax, az, bx, bz] = [net.x - net.end[0], net.z - net.end[1], net.x + net.end[0], net.z + net.end[1]];
  const [dx, dz, ex, ez] = [u - x, w - z, bx - ax, bz - az];
  const D = dx * ez - dz * ex;
  if (Math.abs(D) < 1e-9) return null;
  const t = ((ax - x) * ez - (az - z) * ex) / D;
  const s = ((ax - x) * dz - (az - z) * dx) / D;
  return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? t : null;
}

export function create(K) {
  async function buy(site, place) {
    if (box <= 0) {
      if (!await K.pay(PRICE, () => K.onFoot())) return K.say('가진 돈이 모자랍니다');
      box = BALLS;
      K.cue('card_pay', .4);
    }
    K.of = 'range';
    start(site, place);
  }

  function start(site, { u, floor }) {
    const out = site.yaw; // +v runs out to the range
    const [tx, tz] = world(site, u, 1.2);
    const charge = createCharge();
    const arg = { a: 0, full: 1 };
    const nets = store.near(site.x, site.z, 420).filter(s => s.kind === 'net');
    let n = 0;
    let went = null; // { t, power, yaw, ball, told, held }
    let longest = 0;
    let word = '';
    const say = () => { word = K.L('{club}, 남은 공 {n}개', { club: K.L(NAMES[CLUBS[n].id]), n: box }); };
    say();
    const make = () => K.rig(2, [tx, floor, tz], 400, (T, THREE) => {
      T.geo(0, new THREE.SphereGeometry(.03, 10, 8), 0xf6f6f2, 0, 0, 0); // larger than it is, to be seen
      club(T, THREE, 1, CLUBS[n].id === 'driver' ? 'driver' : 'iron');
    });
    let rig = make();
    const change = () => {
      if (went) return;
      n = (n + 1) % CLUBS.length;
      rig.free();
      rig = make();
      say();
    };
    const ok = K.begin({
      icon: '🏌️', stop: '연습 그만하기', seat: { sit: 0, doing: 'uses_club', arg },
      tools: [K.hold('누르고 있다가 놓아 치기'), { id: 'club', icon: '🏌️', label: '채 바꾸기', key: 'Q', run: change }],
      step(dt, o) {
        const yaw = went ? went.yaw : out + Math.max(-WIDEST, Math.min(WIDEST, K.wrap(K.looking() - out)));
        const at = stance(tx, tz, yaw);
        [o.x, o.y, o.z, o.yaw] = [at.x, floor, at.z, at.yaw];
        let ball = [tx, floor + .03, tz];
        if (!went) {
          const power = charge.step(dt, K.held());
          K.hud.meter(charge.power);
          arg.a = -2 * charge.power;
          if (power !== null) {
            went = { t: 0, power, yaw, from: arg.a, ball: null, rest: 0 };
            K.hud.meter(null);
          }
        } else {
          went.t += dt;
          const u = went.t / HIT;
          // down slowly at first and fast through the ball, then round to the other side
          arg.a = u < 1 ? went.from * (1 - u * u) : Math.min(2.3, (went.t - HIT) * 9);
          if (u >= 1) {
            if (!went.ball) {
              went.ball = strike(CLUBS[n], yaw, went.power, [tx, floor + .03, tz]);
              went.all = carryOf(CLUBS[n], went.power);
              box--;
              K.cue('hit_prop', .5, tx, tz);
            }
            const b = went.ball;
            if (!went.down) {
              const was = [...b.p];
              if (went.net) b.p[1] -= (went.net += 9.81 * dt) * dt; // it falls down along the net
              else step(b, dt);
              const ground = K.G().heightAt(b.p[0], b.p[2]);
              if (!went.net) for (const net of nets) {
                const share = meets(net, was[0], was[2], b.p[0], b.p[2]);
                if (share === null || b.p[1] > K.G().heightAt(net.x, net.z) + net.tall) continue;
                b.p = was.map((v, i) => v + (b.p[i] - v) * share * .98);
                went.net = .1;
                break;
              }
              if (b.p[1] <= ground + .03 || b.t > 14) {
                b.p[1] = ground + .03;
                went.down = true;
                const { carry, total, top } = went.all;
                longest = Math.max(longest, total);
                const name = CLUBS[n].id;
                const { record, first } = K.best('drive,' + name, Math.round(total));
                word = K.L('날아간 거리 {c}m, 굴러서 모두 {t}m, 최고 높이 {h}m', { c: Math.round(carry), t: Math.round(total), h: Math.round(top) }) + (record && !first ? '  ' + K.L('새 기록!') : '');
              }
            } else went.rest += dt;
            ball = b.p;
            if (went.rest > 1.4) {
              went = null;
              charge.reset();
              if (box <= 0) {
                K.say('🏌️ 공을 다 쳤습니다. 가장 멀리 {m}m', { m: Math.round(longest) });
                return false;
              }
            }
          }
        }
        rig.put(0, ...ball);
        hold(rig, 1, at, floor, arg.a);
        rig.flush();
        K.hud.say(word);
      },
      end() {
        if (longest) K.fun('🏌️');
        const [x, z] = world(site, u, 0);
        return { x, z, y: K.ground(x, z, floor) };
      },
      gone: () => rig.free(),
    });
    if (ok) K.look(out, .12);
  }

  return {
    near(x, z, items, offer) {
      for (const site of items) {
        const [u, v] = local(site, x, z);
        if (Math.abs(u) > site.long / 2 || Math.abs(v) > BAYS_DEEP / 2 + 3) continue;
        const floor = floorOf(K, site);
        if (floor === null) continue;
        const n = Math.round(site.long / BAY);
        const step = (site.long - .3) / n;
        const i = Math.max(0, Math.min(n - 1, Math.round(u / step + n / 2 - .5)));
        const place = { u: (i + .5 - n / 2) * step, floor };
        if (box > 0) offer(x, z, 1, '🏌️', '타석에서 공 치기, 남은 공 {n}개', () => buy(site, place), { n: box });
        else offer(x, z, 1, '🏌️', '연습공 {n}개 치기 {w}원', () => buy(site, place), { n: BALLS, w: PRICE.toLocaleString() });
      }
    },
  };
}
