// 불이 나면 소방차를 부르고 끄는 일 (번들 밖 모듈, traffic-ext/dispatch.js 에 붙는다).
// 무엇이 타는지는 vehicle-wear.js 의 fires() 가 알려 준다: 내 차, 거리의 차, 세워 둔 차, 터진 여객기와 헬기. 그 밖에는 소식(news.js)의 상가 화재가
//   G.fires 에 자리를 적는다. 한 대가 와서 한 자리의 불을 다 끄고 둘레 NEXT m 안의 불도 이어서 끈다. 불이 여러 자리거나 한 자리에 많으면 여러 소방서에서 여러 대가 온다. 모양은 fire-crew.js.
// 게임적 단순화: 실제 차량 화재는 신고에서 완전히 끌 때까지 수십 분이고 물도 톤 단위로 든다. 여기서는 승용차 한 대를 20초쯤에 끈다(추정).
import { wear } from './vehicle-wear.js';
import { witness } from '../life/witness.js';

const { hypot, max, min } = Math;
const SEE = 380, CALL = 3, ALONE = 14, LATE = 40, NEXT = 32, REACH = 55, LONG = 95, TRIES = 14, PER = 2;          // 플레이어 둘레 m, 누가 알아채기까지 초, 본 사람이 없을 때의 신고 초, 신고 목록이 멈춰도 부르는 초, 이어서 끄는 거리, 호스가 닿는 거리, 소방차가 불 앞까지 못 들어갈 때 호스를 이어 가는 거리, 길을 찾아보는 횟수, 소방차 한 대가 맡는 불의 수
/** 물이 닿는 동안 불을 다 끄는 데 드는 초: 승용차 20, 버스 34, 여객기 90까지 (추정) */
export const secondsFor = length => min(90, max(9, 12 + 1.9 * length));

export function createService(ctx) {
  const { toast, dispatch, G } = ctx, given = new Map();          // given: 갈 수 없는 불 → 다시 물어볼 시각
  // 소방차 한 대와 그 대원: { run, F 끄는 불, crew, held 곧 끌 옆의 불, told, named, seenBy }
  const teams = [], rest = [];          // rest: 돌아간 대원들의 호스와 물. 땅의 물이 마를 때까지 그리고, 다음 출동이 다시 쓴다
  let kit = null, kitP = null, wait = 0, seen = new Map(), heard = 0, closed = false;
  const stats = { called: 0, out: 0, failed: 0, water: 0, most: 0 };
  const say = s => toast?.(s);

  // 지금 타는 것들. 하늘에 떠 있는 것은 빼고, 불마다 douse(몫) 과 tend(켬) 을 붙인다
  const noPost = new Map(); // 불마다 물을 쏠 자리를 못 찾고 돌아간 횟수
  function list() {
    const W = wear(), out = [];
    for (const f of W.fires?.() || []) if (!f.aloft && f.strength > 0) { const r = W.recs.get(f.id) || G()?.st?.car; out.push({ ...f, yaw: r?.yaw, height: r?.height || 1.4, douse: k => W.douse(f.id, k), tend: v => W.tend(f.id, v) }); }
    for (const f of G()?.fires || []) if (f.strength > 0) out.push({ height: 3, ...f, douse: k => (f.strength = f.strength - k < .02 ? 0 : f.strength - k), tend() {} });
    return out;
  }
  const load = () => kitP ||= import('./fire-crew.js').then(m => { if (!closed) kit = m.createFireCrew; }).catch(e => { console.warn('[fires]', e); });
  const crewOf = q => q.crew ||= kit && (rest.pop() || kit(ctx));
  const wind = () => { const W = G()?.weather?.liveData, a = (+W?.windDirDeg || 0) * Math.PI / 180; return W?.windSpeedMs > 1.5 ? { x: -Math.sin(a), z: Math.cos(a) } : null; };
  const engine = r => { const m = r.ag.motion; return { x: m[4], y: m[5], z: m[6], fx: m[7], fz: m[8], length: r.ag.len, width: r.ag.wid }; };

  // 시민이 보고 전화하면(life/witness.js) 그때 출동한다. 본 사람이 없으면 지나가던 운전자나 창가의 사람이 조금 늦게 신고한 것으로 친다(추정)
  const reported = f => witness.call({ id: 'fire:' + f.id, kind: 'fire', to: 119, x: f.x, y: f.y, z: f.z, see: 60, near: NEXT, alone: ALONE });
  const near = (a, b, r) => hypot(a.x - b.x, a.z - b.z) < r, owner = f => teams.find(q => q.F?.id === f.id);
  /** 이 불에 한 대 더 보내나: NEXT m 안에 온 차가 없거나, 불이 차 한 대에 둘(PER)보다 많다 */
  const wanting = (f, L) => { if (owner(f)) return false; const n = teams.filter(q => q.F && near(q.F, f, NEXT)).length; return !n || L.filter(x => near(x, f, NEXT)).length > n * PER; };
  function send(f, now, by) {
    const q = { run: null, F: f, crew: null, held: new Map(), told: false, named: false, seenBy: !!by };
    const r = dispatch.call({ kind: 'firetruck', x: f.x, z: f.z, y: f.y, along: 15 + f.length / 2, min: 11 + f.length / 2, wide: LONG - 5, onStop: r => arrived(q, r), onEnd: (r, why) => ended(q, r, why) });
    if (!r) {
      const g = given.get(f.id) || { n: 0 }; g.at = now + 3; if (dispatch.why !== 'busy') g.n++;
      if (g.n > TRIES) { g.at = now + 60; g.n = TRIES - 3; f.tend(false); stats.failed++; } else f.tend(true);          // 올 수 있을지 묻는 동안은 불이 저절로 꺼지지 않는다
      given.set(f.id, g); return;
    }
    q.run = r; teams.push(q); stats.most = max(stats.most, teams.length); f.tend(true); stats.called++; given.delete(f.id); load();
  }
  function arrived(q, r) {
    if (r !== q.run) return;
    const e = engine(r), F = q.F, crew = crewOf(q);
    if (!F || !crew || hypot(F.x - e.x, F.z - e.z) > LONG || !crew.deploy(e, F, wind())) { if (F && crew) r.nopost = noPost.set(F.id, (noPost.get(F.id) || 0) + 1).get(F.id); r.release(); return; }
    r.out = () => crew.crew.filter(m => m.out && !m.gone); r.give = m => crew.give(m); // 차를 빼앗기면 내려 있던 대원은 남는다(stranded.js)
  }
  function ended(q, r, why) {
    if (r !== q.run) return;
    const { F, crew } = q, i = teams.indexOf(q); q.run = null; if (i >= 0) teams.splice(i, 1);
    if (crew) { crew.dismiss(); rest.push(crew); } const mine = x => teams.some(t => t.F?.id === x.id || t.held.has(x.id));
    for (const x of q.held.values()) if (!mine(x)) x.tend(false); if (F && (why !== 'done' || r.nopost) && !mine(F)) F.tend(false); if (F) given.set(F.id, { n: 0, at: dispatch.now + (r.nopost ? min(600, 60 * 3 ** r.nopost) : 20) }); /* 물을 쏠 자리가 없던 불(건물 사이)에는 한참 뒤에 다시 온다 */ if (!teams.length) wait = 4;
  }

  function frame(dt, now, addOb) {
    if (closed) return;
    const st = G()?.st, P = st?.mode === 'drive' && st.car?.pos ? st.car.pos : st?.pos, fx = wear().fx;
    if (P && dt > 0) for (const f of G()?.fires || []) { // 건물의 불: 가까이서는 차의 불과 같은 불길로 그린다
      const d = hypot(f.x - P.x, f.z - P.z); f.near = fx?.blaze && f.strength > 0 ? min(1, max(0, (320 - d) / 60)) : 0; f.wet = teams.some(q => q.F?.id === f.id && q.crew?.spraying);
      if (f.near > 0) fx.blaze(f, dt);
    }
    if ((heard -= dt) <= 0) { heard = .15; for (const f of list()) if (f.id !== 'me') globalThis.__koopSfx?.hold?.('fire', .35 * f.strength, f.x, f.z, { ref: 8, far: 180 }); } // 타는 소리. 내 차의 불은 sfx.js가 낸다
    for (const crew of rest) if (crew.busy) crew.update(dt);
    const look = (wait -= dt) <= 0; if (look) wait = teams.length ? 1 : .5;
    if (!look && !teams.length) return;
    const L = list();
    if (look) watch(L, P, now);
    for (const q of [...teams]) if (q.run) step(q, L, dt, addOb);
  }
  // 새로 난 불, 차가 모자란 불을 찾아 한 번에 한 대씩 부른다
  function watch(L, P, now) {
    if (!L.length || !P) { if (seen.size) seen.clear(); return; }
    const now2 = new Map(); let best = null, bd = SEE, by = null;
    for (const f of L) {
      const t0 = seen.get(f.id) ?? now; now2.set(f.id, t0); const d = hypot(f.x - P.x, f.z - P.z);
      if (now - t0 >= CALL && d < bd && !(given.get(f.id)?.at > now) && wanting(f, L)) { const c = reported(f); if (c.state === 'done' || now - t0 > LATE) { best = f; bd = d; by = c.by; } }
    }
    seen = now2; if (best) send(best, now, by);
  }
  // 출동 중: 같은 불의 지금 모습을 따라간다
  function step(q, L, dt, addOb) {
    const { run, crew } = q, f = q.F && L.find(x => x.id === q.F.id); if (f) q.F = f; const F = q.F;
    if (run.state === 'drive') {
      if (!f) { const n = L.find(x => near(x, F, NEXT) && !owner(x)); if (n) { q.F = n; return; } run.release({ siren: false }); return; }          // 치워졌거나 꺼졌다: 곁에 남은 불이 없으면 돌아간다
      if (!q.named && !run.job && run.plan) { q.named = true; const from = run.base?.name; if (teams.length < 2 || quiet(20)) say(q.seenBy ? from ? `🚒 지나가던 시민이 119에 신고해 ${from}에서 소방차가 출동했습니다` : '🚒 지나가던 시민이 119에 신고해 소방차가 출동했습니다' : from ? `🚒 119에 화재 신고가 들어가 ${from}에서 소방차가 출동했습니다` : '🚒 119에 화재 신고가 들어가 소방차가 출동했습니다'); }          // 갈 길이 정해져야 어느 소방서인지 안다
      f.tend(true); run.aim(f.x, f.z); if (run.left < 160) crewOf(q)?.recruit(run.ag.slot + '-' + stats.called);
      return;
    }
    if (run.state !== 'there' || !crew?.phase) { if (run.state === 'there') run.release(); return; }
    crew.update(dt, F, addOb);
    for (const x of L) if (x.id !== F.id && near(x, F, NEXT) && !q.held.has(x.id)) { q.held.set(x.id, x); x.tend(true); }          // 곧 끌 옆의 불은 저절로 꺼지지 않는다
    if (crew.spraying && f) {
      f.tend(true); stats.water += dt;
      globalThis.__koopSfx?.hold?.('water_jet', .4, f.x, f.z, { ref: 10, far: 150 }); // 물줄기가 닿는 자리
      if (f.douse(dt / secondsFor(f.length)) <= 0) { stats.out++; next(q, L.filter(x => x.id !== F.id)); }
    } else if (!f && /advance|aim|spray|move/.test(crew.phase)) next(q, L);
    if (crew.phase === 'aboard') run.release();
  }
  let spoke = -99; const quiet = sec => { const ok = !(dispatch.now - spoke < sec); if (ok) spoke = dispatch.now; return ok; }; // 여러 대가 잇달아 떠날 때 알림은 가끔만
  function next(q, L) {
    const e = engine(q.run), F = q.F, d = x => hypot(x.x - F.x, x.z - F.z) + (owner(x) ? 100 : 0), n = L.filter(x => near(x, e, REACH) && near(x, F, NEXT)).sort((a, b) => d(a) - d(b))[0]; // 다른 차가 끄고 있는 불은 나중에
    if (n && q.crew.move(n)) { q.F = n; n.tend(true); return; }
    if (!q.told) { q.told = true; if (teams.length < 2) say('🚒 소방대원이 불을 껐습니다'); }
    q.crew.finish();
  }
  const lead = () => teams[0];
  return { frame, stats, teams, get run() { return lead()?.run || null; }, get fire() { return lead()?.F || null; }, get crew() { return lead()?.crew || rest.at(-1) || null; }, list, dispose() { closed = true; for (const q of [...teams]) q.run?.cancel(); for (const q of rest) q.dispose(); rest.length = 0; } };
}
