// One sports ground while the player is near: asks the calendar what goes on, builds the people of that scene in small steps and moves them. A visit of public/visit:
//   create(K) -> { near, step, dispose }. One draw call for all people and things, a second one for the light on the grass on a dark evening.
// Stands, roof, pitch, masts and boards belong to the model of the ground (public/models/heroes). Nothing is shown until that model stands.
import { puppet, shapes } from '../visit/rig.js';
import { momentOf, nextMatch, programme } from './calendar.js';
import { BLOCKS, addCrowd, moveCrowd } from './crowd.js';
import { createWash } from './lamps.js';
import { createPlace } from './place.js';
import { footballScene, trainingScene } from './scenes/football.js';
import { baseballScene } from './scenes/baseball.js';
import { joggingScene, mowingScene, ridingScene } from './scenes/quiet.js';
import { FULL_TIME, KICK_OFF, createVoice, whistle } from './sound.js';

const SLICE = 2; // ms of building in one frame
const LOOK = .5; // seconds between two looks at clock and weather
const DARK = .35; // glow of the street lamps from which the floodlights show
const HEARD = 260; // metres to the middle within which the news of a match is told
const FEW = 140; // seats of the sample on a weak phone
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const { abs, ceil, hypot, max, min, floor } = Math;

let file = null;
function figures() {
  file ||= fetch(new URL('../data/grounds/grounds.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(`grounds.json ${r.status}`); return r.json(); });
  file.catch(() => { file = null; });
  return file;
}
export const open = id => ({
  async create(K) {
    const { grounds } = await figures();
    const row = grounds.find(g => g.id === id);
    const base = createGround(K, row);
    if (row.kind !== 'baseball' || !K.G().landmarks?.get?.(id)?.park) return base;
    const { outside } = await import('./kbo/visit.js');
    return outside(K, id, base);
  },
});
export const seedOf = id => [...id].reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0) | 0, 7) >>> 8;

export function createGround(K, row) {
  const { THREE, G, scene } = K;
  const seed = seedOf(row.id);
  const voice = createVoice();
  const night = { value: 0 };
  const reach = row.seats.reduce((m, _, i, a) => (i % 3 ? m : max(m, hypot(a[i] / 10 - row.at[0], a[i + 2] / 10 - row.at[2]))), 60) + 20;
  let entry = null;
  let at = null;
  let plan = null;
  let key = '';
  let job = null;
  let made = null;
  let wait = 0;
  let t = 0; // seconds since the start of what goes on
  let rate = 1;
  let told = 0;
  let glad = 0;
  let far = 1e9;

  const raining = () => ['rain', 'storm', 'typhoon'].includes(G().weather?.mode);
  const low = () => !!G().mobile?.lowSpecActive || G().env?.quality === 'low';
  const cold = md => md < 401 || md > 1031;

  function sceneOf(now) {
    const { does, n } = plan;
    if (does === 'league' || does === 'amateur') return (row.kind === 'baseball' ? baseballScene : footballScene)(at, seed, now.number);
    if (does === 'training') return trainingScene(at, seed, n);
    if (does === 'mowing') return mowingScene(at, row.kind);
    if (does === 'jogging') return joggingScene(at, seed, n, cold(now.md));
    return ridingScene(row.line.map(at.point), n);
  }
  function* prepare(now) {
    const act = sceneOf(now);
    const T = shapes(THREE);
    T.lit = .4;
    const all = plan.does === 'league' ? 1 : plan.share;
    const seats = [];
    const most = min(row.seats.length / 3, low() ? FEW : Infinity);
    for (let i = 0; i < ceil(most * all); i++) seats.push(at.point(row.seats.slice(i * 3, i * 3 + 3).map(v => v / 10)));
    const crowd = seats.length ? BLOCKS : 0;
    yield* act.build(T, crowd);
    const look = row.kind === 'baseball' ? [...at.flat(18, 0)] : [0, 0];
    for (let i = 0; i < seats.length; i += 6) { addCrowd(T, 0, seats.slice(i, i + 6), look, cold(now.md), i); yield; }
    const rig = puppet(THREE, T, crowd + act.bones, { name: 'sports-ground', x: at.x, y: at.y, z: at.z, reach: reach + 40, night });
    rig.mesh.castShadow = false;
    const wash = plan.lamps ? createWash(THREE, at, row.kind) : null;
    return { act, rig, crowd, wash };
  }
  function takeDown() {
    if (!made) return;
    const { rig, wash } = made;
    rig.mesh.removeFromParent();
    rig.mesh.geometry.dispose();
    rig.mat.dispose();
    rig.free();
    wash?.dispose();
    made = null;
  }
  function put(next) {
    takeDown();
    made = next;
    scene.add(next.rig.mesh);
    if (next.wash) scene.add(next.wash.mesh);
    told = t;
    seat();
  }
  /** The model may be seated anew when finer ground comes in */
  function seat() {
    const { rig, wash } = made;
    rig.mesh.position.set(at.x, at.y, at.z);
    wash?.mesh.position.set(at.x, at.y, at.z);
  }

  function look() {
    const { pos } = G().st;
    entry ||= G().landmarks?.entries?.find(e => e.id === row.id) || null;
    if (!entry || !Number.isFinite(entry.y)) return;
    // The walkable bowl replaces the survey shell, including its old
    // field height and seat sample. Wait for the same plan as the mesh.
    if (!at && entry.park) {
      if (!entry.parkVisit?.match) return;
      row = { ...row, ...entry.parkVisit.match };
    }
    at ||= createPlace(entry, row);
    far = hypot(pos.x - at.x, pos.z - at.z);
    const now = momentOf(K.kst().getTime() - 9 * 36e5, K.hour());
    plan = programme(row, seed, now, raining());
    // the clock of the game may stand still or jump: a small lead or lag is run off, a large one taken over at once
    if (abs(plan.t - t) > 5) { t = plan.t; told = t; }
    rate = 1 + max(-.5, min(.5, (plan.t - t) * .2));
    const want = plan.does === 'closed' ? '' : `${plan.does} ${plan.n} ${now.number} ${cold(now.md)}`;
    if (want !== key) {
      key = want;
      job = want ? prepare(now) : null;
      if (!want) takeDown();
    }
    night.value = plan.lamps ? min(1, (scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow?.value ?? 0) * 1.4) : 0;
    if (made) {
      const shown = !!entry.nearLoaded && entry.nearGroup.visible;
      made.rig.mesh.visible = shown;
      if (made.wash) made.wash.mesh.visible = shown && night.value > DARK;
      seat();
    }
    voice.set(made?.rig.mesh.visible && plan.does === 'league' ? plan.share : 0, glad, far);
  }

  function announce() {
    const news = made.act.news?.(told, t);
    told = t;
    if (!news || far > HEARD || !made.rig.mesh.visible) return;
    if (row.kind === 'football') whistle(far, news === 'end' ? FULL_TIME : KICK_OFF);
    const [text, slots] = made.act.tell(t, raining());
    const line = K.L(text, { ...slots, name: K.L(row.name) });
    if (news === 'goal') K.say('⚽ 골! {line}', { line });
    if (news === 'homer') K.say('⚾ 홈런! {line}', { line });
  }

  /** What goes on here, or when the next match is */
  function read() {
    const name = K.L(row.name);
    if (made && plan.does !== 'closed') {
      const [text, slots] = made.act.tell(t, raining());
      return K.say(text, { ...slots, name });
    }
    const next = nextMatch(row, seed, K.kst().getTime() - 9 * 36e5, K.hour());
    if (next) return K.say('{name}: 다음 경기는 {m}월 {d}일 {w}요일 {h}시 {min}분이에요 (게임 속 일정)', { name, m: floor(next.md / 100), d: next.md % 100, w: K.L(DAYS[next.wd]), h: floor(next.start), min: String(next.start % 1 * 60).padStart(2, '0') });
    return K.say(row.use === 'league' ? '{name}: 지금은 경기가 없는 기간이에요' : '{name}: 지금은 운동장이 비어 있어요', { name });
  }

  return {
    get made() { return made; },
    get plan() { return plan; },
    near(x, z, out) {
      if (!at || !plan || !K.onFoot()) return;
      if (hypot(x - at.x, z - at.z) > reach) return;
      // the whole ground answers, but anything close by goes first
      out.push({ kind: 'visit', x, z, d: 2.9, r: 3, low: -2, icon: row.kind === 'baseball' ? '⚾' : row.kind === 'velodrome' ? '🚴' : '⚽', label: K.L('경기장 소식 보기'), run: read });
    },
    step(dt) {
      t += dt * rate;
      if ((wait -= dt) <= 0) { wait = LOOK; look(); }
      if (job) {
        const end = performance.now() + SLICE;
        let r;
        do r = job.next(); while (!r.done && performance.now() < end);
        if (r.done) { job = null; put(r.value); }
      }
      if (!made) return;
      announce();
      if (!made.rig.mesh.visible) return;
      const { act, rig, crowd } = made;
      const joy = act.step(rig, crowd, t, dt, raining());
      glad += (joy - glad) * min(1, dt * (joy > glad ? 4 : .5));
      if (crowd) moveCrowd(rig, 0, plan.does === 'league' ? plan.share : 1, glad, t);
      rig.flush();
    },
    dispose() {
      job = null;
      voice.stop();
      takeDown();
    },
  };
}
