// One lighthouse while the player is near: the tower as one mesh, its wall for walkers, the horn in fog, and the E key at its door. Its beam belongs to
//   public/nature/sea-lights.js. A visit of public/visit: create(K) -> { near, step, dispose }.
import { naturePool, sculpt } from '../nature/kit.js';
import { createHorn, foggy } from './horn.js';
import { buildTower } from './towers.js';

const { hypot, max, abs, sin, cos, PI } = Math;
const LOOK = .5;
const DOOR = 5;

export const open = group => ({ create: K => createLighthouse(K, group) });

/** What can be read at the door: [text, values] */
export function facts(s) {
  const out = [['높이 {high}m의 등대예요', { high: s.high }]];
  if (s.form === 'drum') out.length = 0; // one source only
  if (s.lamp) {
    out.push(['바다에서 들어오는 배의 오른쪽을 알리는 붉은 등대예요. 왼쪽에는 흰 등대가 서고 초록빛을 비춰요', {}], ['{period}초마다 붉은빛을 한 번 비춰요', { period: s.period }]);
    return out;
  }
  out.push(s.id === 'geojin' || s.id === 'sokcho' ? ['지금 등대는 {year}년에 새로 세웠어요', { year: s.since }] : ['{year}년에 처음 불을 밝혔어요', { year: s.since }]);
  if (s.red) out.push(['흰빛과 붉은빛을 번갈아 비춰요. 한 바퀴에 {period}초가 걸려요', { period: s.period }]);
  else out.push(s.flashes > 1 ? ['{period}초마다 흰빛을 {flashes}번 이어서 비춰요', { period: s.period, flashes: s.flashes }] : ['{period}초마다 흰빛을 한 번 비춰요', { period: s.period }]);
  if (s.range) out.push(['불빛은 {km}km 떨어진 바다에서도 보여요', { km: Math.round(s.range * 1.852) }]);
  return out;
}

/** group: the station that the visit is about, then the lamps of its harbour */
export function createLighthouse(K, group) {
  const { G, scene } = K;
  const [s] = group;
  const units = group.map(u => {
    const [x, z] = K.xz(u.lat, u.lon);
    return { u, x, z, foot: null, reach: 0, shape: null, solid: null };
  });
  const [main] = units;
  const horn = createHorn();
  const lines = facts(s);
  const pool = naturePool(K.THREE, scene, m => m, null, 'lighthouse-' + s.id);
  pool.mesh.castShadow = false;
  const a = PI - s.door * PI / 180;
  let wait = 0;
  let line = -1;
  let lamps = null;
  let door = null;

  function lift(unit) {
    if (unit.solid) G().streamer?.collider?.removeExtra([unit.solid]);
    unit.solid = null;
  }
  function build(unit, y) {
    const { u, x, z } = unit;
    const S = sculpt();
    S.at(x, y, z);
    unit.reach = buildTower(S, u);
    unit.shape = S.done(main.x, main.z);
    unit.foot = y;
    lift(unit);
    const r = unit.reach;
    if (unit === main) door = { x: x + sin(a) * (r + 1), z: z + cos(a) * (r + 1) };
    const pts = new Float32Array(16);
    for (let i = 0; i < 8; i++) { pts[i * 2] = x + sin(i / 8 * 2 * PI) * r; pts[i * 2 + 1] = z + cos(i / 8 * 2 * PI) * r; }
    unit.solid = { pts, x0: x - r, z0: z - r, x1: x + r, z1: z + r, top: y + u.high * .6, visit: 1 };
    G().streamer.collider.addExtra([unit.solid]);
  }
  function look() {
    const { streamer, st, weather } = G();
    if (!streamer?.collider?.addExtra) return;
    let changed = false;
    for (const unit of units) {
      const y = max(unit.u.ground, G().heightAt(unit.x, unit.z));
      if (!Number.isFinite(y) || unit.foot !== null && abs(y - unit.foot) <= .15) continue;
      build(unit, y); // the ground comes in finer while one walks up
      changed = true;
    }
    if (changed) pool.show(units.filter(q => q.shape).map(q => ({ id: q.u.id + q.foot, g: q.shape })));
    lamps ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null;
    pool.U.uNatGlow.value = lamps?.value ?? 0;
    const fill = streamer.mats?.road?.emissive;
    if (fill) pool.U.uNatFill.value.copy(fill);
    if (s.horn) horn.step(foggy(weather), Date.now() / 1000, hypot(st.pos.x - main.x, st.pos.z - main.z));
  }
  function read() {
    line = (line + 1) % lines.length;
    const [text, values] = lines[line];
    K.say('{name}: {fact}', { name: K.L(s.name), fact: K.L(text, values) });
  }
  return {
    get state() { return { units, pool, horn }; },
    destination() {
      if (!door || !K.onFoot()) return null;
      // The Daejin door faces a mapped building. Stand beside it, inside reading distance.
      const off = s.id === 'daejin' ? 2.5 : 0;
      return { x: door.x + off, z: door.z + off, r: DOOR - hypot(off, off), label: K.L('등대 안내 읽기') };
    },
    near(px, pz, out) {
      if (!door || !K.onFoot()) return;
      const d = hypot(px - door.x, pz - door.z);
      if (d < DOOR) out.push({ kind: 'visit', x: door.x, z: door.z, d, r: DOOR, low: -2, icon: '🗼', label: K.L('등대 안내 읽기'), run: read });
    },
    step(dt) { if ((wait -= dt) <= 0) { wait = LOOK; look(); } },
    dispose() { door = null; horn.stop(); for (const unit of units) lift(unit); pool.dispose(); },
  };
}
