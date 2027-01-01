// 걸어오는 119 구조대 (번들 밖 모듈, ambulance.js가 부른다): 구급차가 설 길이 없고 날씨나 자리 때문에 헬기도 못 올 때 두 사람이 들것을 밀고 걸어온다.
// propose(환자): 안 보이는 쪽의, 환자까지 걸어갈 수 있는 자리를 몇 프레임에 나눠 찾는다. call(계획): 거기서 나타난다. 그다음은 ambulance.js의 순서(kit.foot)를 쓴다.
// 단순화: 실제로는 차를 세운 데서부터 몇십 분을 걷고, 산에서는 바퀴 없는 들것을 든다. 여기서는 WALK초 뒤에 가까이에서 나타나고 병원까지의 길은 보여 주지 않는다. 시간은 추정이다.
import { noVan } from './ambulance-kit.js';
const { sin, cos, atan2, hypot, abs, PI } = Math;
const WALK = 12, SEARCH = 10, LOST = 700, RINGS = [34, 26, 42, 18, 12], WAYS = 14, SLICE = 1.2; // 걸어온 것으로 치는 시간(초), 자리를 찾는 한도(초), 플레이어가 떠난 거리(m), 나타날 거리(m), 둘레의 방향 수, 한 프레임에 찾는 시간(ms)

/** env: air-ambulance.js의 env (free, ground, cover, way). view: () => 카메라가 보는 방향 [x, z] 또는 null */
export function createTeam(c, env, view = () => null) {
  const { THREE, st } = c; let q = null, run = null, serial = 0, clk = 0;
  function* seek(e) {
    const v = view(), L = [];
    RINGS.forEach((d, k) => { for (let i = 0; i < WAYS; i++) { const a = (i + k % 2 / 2) / WAYS * 2 * PI, u = sin(a), w = cos(a); L.push({ x: e.x + u * d, z: e.z + w * d, k: k + (v && u * v[0] + w * v[1] > .3 ? 10 : 0) }); } }); // 화면 앞쪽은 맨 나중에
    L.sort((a, b) => a.k - b.k);
    for (const p of L) {
      yield; const y = env.ground(p.x, p.z); if (!Number.isFinite(y) || abs(y - e.y) > 9 || env.cover(p.x, p.z) === 3 || !env.free(p.x, p.z)) continue;
      if (yield* env.way([p.x, p.z], [e.x, e.z])) return { x: p.x, z: p.z, y, yaw: atan2(e.x - p.x, e.z - p.z) };
    }
    return null;
  }
  /** 걸어올 자리, 아직 찾는 중이면 'wait', 걸어갈 수 없는 곳이면 null */
  function propose(e) {
    if (q?.id !== e.id) q = { id: e.id, t: clk, job: seek(e), plan: null };
    if (q.job && clk - q.t > SEARCH) q.job = null;
    return q.job ? 'wait' : q.plan;
  }
  function call(e, plan, { onStop, onEnd }) {
    const m = new Float64Array(16), ag = { active: true, spawnN: ++serial, motion: m, len: 2, wid: .8 }; q = null;
    m[4] = plan.x; m[5] = plan.y; m[6] = plan.z; m[7] = sin(plan.yaw); m[8] = cos(plan.yaw); m[9] = plan.yaw;
    const me = run = {
      ag, base: null, plan, state: 'drive', left: hypot(e.x - plan.x, e.z - plan.z), wait: WALK, x: e.x, z: e.z, quiet: true, aim() {},
      place(side, ahead) { return [m[4] + m[7] * ahead + m[8] * side, m[6] + m[8] * ahead - m[7] * side]; },
      goTo() { return true; }, release() { end('done'); }, cancel() { end('cancel'); },
      kit: { foot: true, by: 'team', wear: '119', dist: 6, title: '119 구조대가 들것으로 옮기고 있어요', seats: [[0, -1.75], [.5, 1.9]], open: () => noVan(THREE, m[4], m[5], m[6]) },
      stop: onStop,
    };
    function end(why) { if (me.state === 'end') return; me.state = 'end'; if (run === me) run = null; onEnd?.(me, why); }
    me.end = end; stats.calls++;
    return me;
  }
  function frame(dt) {
    clk += dt;
    if (q?.job) for (const t0 = performance.now(); performance.now() - t0 < SLICE;) { const s = q.job.next(); if (s.done) { q.plan = s.value; q.job = null; break; } }
    if (!run) return;
    if (hypot(run.x - st.pos.x, run.z - st.pos.z) > LOST) { run.end('far'); return; }
    if (run.state === 'drive' && (run.wait -= dt) <= 0) { run.state = 'there'; run.left = 0; const f = run.stop; run.stop = null; f?.(run); }
  }
  const stats = { calls: 0 };
  return { propose, call, frame, stats, get run() { return run; }, dispose() { run?.end('cancel'); q = null; } };
}
