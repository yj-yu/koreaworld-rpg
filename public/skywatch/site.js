// One observatory while the player is near: puts live domes in the place of those of the model, opens them on clear nights, has the telescopes follow the sky and lets
//   visitors look. A visit of public/visit: create(K) -> { near, step, dispose }. One draw call; a second one only for somebody at the eyepiece.
import { momentOf } from './almanac.js';
import { hideOld } from './hide.js';
import { span } from './hours.js';
import { createMotion } from './motion.js';
import { enter } from './observer.js';
import { closed, sights, turnOf } from './programme.js';
import { buildRig, spot } from './rig.js';
import { createMotor } from './sound.js';
import { about, why } from './text.js';

const { hypot, min, max } = Math;
const SLICE = 2; // ms of building in one frame
const LOOK = .5; // seconds between two looks at clock, weather and model
const SKY = 8; // looks after which the sky is worked out anew
const WALL = 4.5; // metres from the wall of the house at which the staff answer
const PAUSE = 4.5; // seconds between two lines

let file = null;
function figures() {
  file ||= fetch(new URL('../data/skywatch/sites.json', import.meta.url)).then(r => { if (!r.ok) throw new Error(`skywatch/sites.json ${r.status}`); return r.json(); });
  file.catch(() => { file = null; });
  return file;
}
export const open = id => ({
  async create(K) {
    const { sites } = await figures();
    return createSite(K, sites.find(s => s.id === id));
  },
});

/** Metres from a point to the outline of a footprint of the house, 0 inside */
export function gap({ pts }, x, z) {
  let best = Infinity;
  let inside = false;
  for (let i = 0, n = pts.length, j = n - 2; i < n; j = i, i += 2) {
    const [ax, az, bx, bz] = [pts[j], pts[j + 1], pts[i], pts[i + 1]];
    const [dx, dz] = [bx - ax, bz - az];
    const k = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = min(best, hypot(x - ax - dx * k, z - az - dz * k));
    if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside ? 0 : best;
}

export function createSite(K, site) {
  const { THREE, G, scene } = K;
  const glow = { value: 0 };
  const motor = createMotor();
  const motions = site.domes.map(() => createMotion());
  const targets = site.domes.map(() => null);
  const lines = [];
  let entry = null;
  let part = null; // first mesh of the model whose old dome is folded away
  let undo = null;
  let rig = null;
  let job = null;
  let wait = 0;
  let turns = 0;
  let reason = 'day';
  let night = null;
  let moment = 0;
  let chosen = '';
  let visit = null;
  let hush = 0;
  let fresh = true;

  function takeDown() {
    visit?.end();
    if (part?.parent) undo?.();
    rig?.dispose();
    rig = undo = part = job = null;
    fresh = true;
  }
  function* prepare() {
    const group = entry.nearGroup;
    const first = group.children[0];
    const next = yield* buildRig(THREE, site, entry, glow);
    const back = yield* hideOld(THREE, group, site.domes);
    return { next, back, first };
  }
  function put({ next, back, first }) {
    rig = next;
    undo = back;
    part = first;
    motions.forEach((m, i) => { if (fresh) m.settle(); rig.pose(i, m); });
    fresh = false;
    scene.add(rig.mesh);
  }

  const stands = () => !!entry?.nearLoaded && !!entry.nearObj?.children.length;
  /** what each telescope is turned to: a wish of the visitor, else the programme of the evening */
  function aim() {
    moment = momentOf(Date.now(), K.hour());
    const was = reason;
    reason = closed(site, moment, G().weather);
    if (turns++ % SKY === 0 || was !== reason) night = reason ? null : sights(site, site.domes[0].mm, moment);
    site.domes.forEach((d, i) => {
      const list = night?.list || [];
      targets[i] = !i && list.find(o => o.id === chosen) || turnOf(list, moment + i * 20 * 60e3);
      motions[i].aim(targets[i]);
    });
    if (!visit || !reason) return;
    if (reason !== was) tell(why(reason, K.L(site.name), span(site, moment)));
    visit.wait();
    if (reason === 'late' || reason === 'day') visit.end();
  }
  function look() {
    entry ||= G().landmarks?.entries?.find(e => e.id === site.id) || null;
    aim();
    if (!stands()) { if (rig || job) takeDown(); return; }
    if (part && part.parent !== entry.nearObj) takeDown(); // the model went and came back
    glow.value = scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow?.value ?? 0;
    if (!rig) { job ||= prepare(); return; }
    rig.seat();
    const { pos } = G().st;
    motor.set(motions.some(m => m.moving), visit ? 2 : hypot(pos.x - rig.mesh.position.x, pos.z - rig.mesh.position.z));
  }

  const tell = (...said) => lines.push(...said);
  const describe = () => tell(...about(targets[0], site.domes[0], night, K.L));
  function up() {
    const name = K.L(site.name);
    if (reason) return tell(why(reason, name, span(site, moment)));
    if (!rig || !targets[0]) return tell(['{name}: 지금은 볼 만한 천체가 떠 있지 않아요', { name }]);
    const [x, y, z] = spot(entry, site.domes[0].at);
    visit = enter(K, { at: [x, y, z], r: site.domes[0].r, mount: motions[0].mount }, () => ({ target: targets[0], night, dome: site.domes[0], t: moment, ready: motions[0].settled() }), back => {
      visit = null;
      chosen = '';
      if (!back) { lines.length = 0; hush = 0; }
    });
    tell(['🔭 {name} 주관측실이에요. 구경 {mm}mm 망원경으로 봅니다. 걸으면 내려갑니다', { name, mm: site.domes[0].mm }]);
  }
  function next() {
    const list = night?.list || [];
    if (!list.length) return;
    chosen = list[(list.findIndex(o => o.id === targets[0]?.id) + 1) % list.length].id;
    aim();
    if (!motions[0].settled()) visit.wait();
    describe();
  }
  /** houses without an evening for visitors */
  function ask() {
    const slots = { name: K.L(site.name), mm: site.domes[0].mm };
    tell([site.use === 'research' ? '{name}: 연구용 천문대예요. 구경 {mm}mm 망원경으로 맑은 밤마다 관측해요' : '{name}: 구경 {mm}mm 망원경이 있어요. 관측은 단체 예약으로 진행해요', slots]);
    if (targets[0]) tell(['지금 망원경은 {o} 쪽을 보고 있어요', { o: K.L(targets[0].name) }]);
    else if (reason !== 'late') tell(why(reason, slots.name));
  }

  return {
    get state() { return { rig, reason, night, targets, motions, visit, entry, moment }; },
    near(x, z, out) {
      const offer = (label, icon, run, d = 0) => out.push({ kind: 'visit', x, z, d, r: 3, low: -1, icon, label: K.L(label), run });
      if (visit) {
        if (reason) return;
        if (visit.looking) return offer('다음 천체 보기', '✨', next);
        return offer('접안렌즈 들여다보기', '🔭', () => { visit?.look(); describe(); });
      }
      if (!rig || !K.onFoot()) return;
      const near = (entry.footprints || []).reduce((m, f) => (f.pts ? min(m, gap(f, x, z)) : m), Infinity);
      if (near > WALL) return;
      if (site.use === 'public') offer('천문대 관측실 올라가기', '🔭', up, 1.5);
      else offer('천문대 소식 듣기', '🔭', ask, 1.5);
    },
    step(dt) {
      if ((wait -= dt) <= 0) { wait = LOOK; look(); }
      if (job) {
        const end = performance.now() + SLICE;
        let r;
        do r = job.next(); while (!r.done && performance.now() < end);
        if (r.done) { job = null; put(r.value); }
      }
      if (!rig) return;
      motions.forEach((m, i) => { const was = m.moving; if (m.step(dt) || was) rig.pose(i, m); });
      rig.mesh.visible = entry.nearObj?.visible || !!visit;
      visit?.step(dt);
      if ((hush -= dt) <= 0 && lines.length) { hush = PAUSE; K.say(...lines.shift()); }
    },
    dispose() {
      takeDown();
      motor.stop();
      lines.length = 0;
    },
  };
}
