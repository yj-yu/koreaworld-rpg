// The telescope of a viewpoint: a coin, a narrow view that one turns slowly, two strengths. Where it stands: public/grounds/standing/views.js deck().
//   ESTIMATED: 500 won for two minutes, as such telescopes usually take, and what they enlarge.
import { world } from '../school/course-map.js';
import { bearing, pointOf } from './read.js';
import { built } from './bench.js';

const PRICE = 500;
const TIME = 120;              // seconds for a coin
const VIEWS = [11, 5];         // degrees of the picture from its lower to its upper edge
const TURN = 75 * Math.PI / 180; // to both sides
const [LOW, HIGH] = [-.5, .35];  // radians down and up
const EYE = 1.42;              // metres over the deck
const FLOOR = .16;
const { cos, sin, max, min, PI } = Math;

/** Where the telescope stands on its deck: { x, z, yaw } and the place of who looks through */
export function scopeOf(site) {
  const [u, v] = [site.wide * .22, site.deep / 2 - .06 - .55];
  const [x, z] = world(site, u, v);
  return { x, z, yaw: site.yaw, u, v, stand: world(site, u, v - .55), lens: world(site, u, v + .38) };
}

export function create(K) {
  async function pay(site, at) {
    if (!await K.pay(PRICE, () => K.onFoot())) return K.say('가진 돈이 모자랍니다');
    K.of = 'scope';
    K.cue('switch', .4);
    start(site, at);
  }

  function start(site, at) {
    const H = K.G().heightAt;
    const [a, b] = [site.wide / 2, site.deep / 2];
    const ground = max(...[-1, 0, 1].flatMap(p => [-1, 0, 1].map(q => H(...world(site, p * a, q * b)))));
    const y = ground + FLOOR;
    let [yaw, pitch] = [at.yaw, 0];
    let last = null;
    let n = 0;
    const strength = () => K.tools([{ id: 'zoom', icon: '🔭', label: n ? '넓게 보기' : '크게 보기', key: 'Q', run: () => { n = 1 - n; strength(); K.cue('switch', .2); } }]);
    const back = K.G().st.camDist;
    const ok = K.begin({
      icon: '🔭', stop: '망원경에서 눈 떼기', seat: { sit: 0, doing: null, free: Infinity },
      step(dt, o) {
        [o.x, o.y, o.z, o.yaw] = [at.stand[0], y, at.stand[1], yaw];
        const st = K.G().st;
        // the mouse and the finger turn an enlarged picture as much more gently as it is enlarged
        const gentle = VIEWS[n] / 65;
        if (last) {
          yaw += K.wrap(st.camYaw - last[0]) * gentle;
          pitch -= (st.camPitch - last[1]) * gentle;
        }
        const [side, ahead] = K.lean();
        yaw -= side * dt * gentle * 1.2;
        pitch += ahead * dt * gentle * 1.2;
        yaw = at.yaw + max(-TURN, min(TURN, K.wrap(yaw - at.yaw)));
        pitch = max(LOW, min(HIGH, pitch));
        // the camera of the walk is kept off its stops, so that one can go on turning
        st.camPitch = .15;
        last = [st.camYaw, st.camPitch];
        const way = bearing(Math.atan2(cos(yaw), sin(yaw)) * 180 / PI);
        K.hud.say(K.L('{way}쪽 {d}도, 남은 시간 {s}초', { way: K.L(pointOf(way)), d: Math.round(way), s: Math.ceil(TIME - this.t) }));
        if (this.t < TIME) return true;
        K.say('🔭 시간이 다 되어 덮개가 닫혔습니다');
        K.cue('shutter', .4);
        return false;
      },
      view(camera, target) {
        camera.position.set(at.lens[0], y + EYE, at.lens[1]);
        target.set(at.lens[0] + sin(yaw) * cos(pitch) * 100, y + EYE + sin(pitch) * 100, at.lens[1] + cos(yaw) * cos(pitch) * 100);
        if (camera.fov !== VIEWS[n]) {
          camera.fov = VIEWS[n];
          camera.updateProjectionMatrix();
        }
      },
      end() {
        K.G().st.camDist = back;
        K.look(at.yaw, .15);
        return { x: at.stand[0], z: at.stand[1], y: K.ground(at.stand[0], at.stand[1], y) };
      },
    });
    if (!ok) return;
    K.hud.scope(true);
    strength();
  }

  return {
    near(x, z, items, offer) {
      for (const site of items) {
        if (!built(K, site)) continue;
        const at = scopeOf(site);
        offer(at.x, at.z, 1.7, '🔭', '망원경 보기 {w}원', () => pay(site, at), { w: PRICE });
      }
    },
  };
}
