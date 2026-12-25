// 불이 나면 소방차를 부르고 끄는 일 (번들 밖 모듈, traffic-ext/dispatch.js 에 붙는다).
// 무엇이 타는지는 vehicle-wear.js 의 fires() 가 알려 준다: 내 차, 거리의 차, 세워 둔 차, 터진 여객기와 헬기. 그 밖에는 소식(news.js)의 상가 화재가
//   G.fires 에 자리를 적는다. 한 대가 와서 한 자리의 불을 다 끄고 둘레 NEXT m 안의 불도 이어서 끈다. 모양은 fire-crew.js.
// 게임적 단순화: 실제 차량 화재는 신고에서 완전히 끌 때까지 수십 분이고 물도 톤 단위로 든다. 여기서는 승용차 한 대를 20초쯤에 끈다(추정).
import { wear } from './vehicle-wear.js';
import { witness } from '../life/witness.js';

const { hypot, max, min } = Math;
const SEE = 380, CALL = 3, ALONE = 14, LATE = 40, NEXT = 32, REACH = 55, LONG = 95, TRIES = 14;          // 플레이어 둘레 m, 누가 알아채기까지 초, 본 사람이 없을 때의 신고 초, 신고 목록이 멈춰도 부르는 초, 이어서 끄는 거리, 호스가 닿는 거리, 소방차가 불 앞까지 못 들어갈 때 호스를 이어 가는 거리, 길을 찾아보는 횟수
/** 물이 닿는 동안 불을 다 끄는 데 드는 초: 승용차 20, 버스 34, 여객기 90까지 (추정) */
export const secondsFor = length => min(90, max(9, 12 + 1.9 * length));

export function createService(ctx) {
  const { toast, dispatch, G } = ctx, given = new Map(), held = new Map();          // given: 갈 수 없는 불 → 다시 물어볼 시각
  let run = null, F = null, crew = null, crewP = null, wait = 0, seen = new Map(), told = false, named = false, seenBy = false, heard = 0, closed = false;
  const stats = { called: 0, out: 0, failed: 0, water: 0 };
  const say = s => toast?.(s);

  // 지금 타는 것들. 하늘에 떠 있는 것은 빼고, 불마다 douse(몫) 과 tend(켬) 을 붙인다
  const noPost = new Map(); // 불마다 물을 쏠 자리를 못 찾고 돌아간 횟수
  function list() {
    const W = wear(), out = [];
    for (const f of W.fires?.() || []) if (!f.aloft && f.strength > 0) { const r = W.recs.get(f.id) || G()?.st?.car; out.push({ ...f, yaw: r?.yaw, height: r?.height || 1.4, douse: k => W.douse(f.id, k), tend: v => W.tend(f.id, v) }); }
    for (const f of G()?.fires || []) if (f.strength > 0) out.push({ height: 3, ...f, douse: k => (f.strength = f.strength - k < .02 ? 0 : f.strength - k), tend() {} });
    return out;
  }
  const load = () => crewP ||= import('./fire-crew.js').then(m => { if (!closed) crew = m.createFireCrew(ctx); }).catch(e => { console.warn('[fires]', e); });
  const wind = () => { const W = G()?.weather?.liveData, a = (+W?.windDirDeg || 0) * Math.PI / 180; return W?.windSpeedMs > 1.5 ? { x: -Math.sin(a), z: Math.cos(a) } : null; };
  const engine = r => { const m = r.ag.motion; return { x: m[4], y: m[5], z: m[6], fx: m[7], fz: m[8], length: r.ag.len, width: r.ag.wid }; };

  // 시민이 보고 전화하면(life/witness.js) 그때 출동한다. 본 사람이 없으면 지나가던 운전자나 창가의 사람이 조금 늦게 신고한 것으로 친다(추정)
  const reported = f => witness.call({ id: 'fire:' + f.id, kind: 'fire', to: 119, x: f.x, y: f.y, z: f.z, see: 60, near: NEXT, alone: ALONE });
  function send(f, now, by) {
    const r = dispatch.call({ kind: 'firetruck', x: f.x, z: f.z, y: f.y, along: 15 + f.length / 2, min: 11 + f.length / 2, wide: LONG - 5, onStop: arrived, onEnd: ended });
    if (!r) {
      const g = given.get(f.id) || { n: 0 }; g.at = now + 3; if (dispatch.why !== 'busy') g.n++;
      if (g.n > TRIES) { g.at = now + 60; g.n = TRIES - 3; f.tend(false); stats.failed++; } else f.tend(true);          // 올 수 있을지 묻는 동안은 불이 저절로 꺼지지 않는다
      given.set(f.id, g); return;
    }
    run = r; F = f; f.tend(true); stats.called++; told = named = false; seenBy = !!by; given.delete(f.id); load();
  }
  function arrived(r) {
    if (r !== run) return;
    const e = engine(r);
    if (!F || !crew || hypot(F.x - e.x, F.z - e.z) > LONG || !crew.deploy(e, F, wind())) { if (F && crew) r.nopost = noPost.set(F.id, (noPost.get(F.id) || 0) + 1).get(F.id); r.release(); }
  }
  function ended(r, why) {
    if (r !== run) return;
    run = null; crew?.dismiss(); for (const x of held.values()) x.tend(false); held.clear(); if (F && (why !== 'done' || r.nopost)) F.tend(false); if (F) given.set(F.id, { n: 0, at: dispatch.now + (r.nopost ? min(600, 60 * 3 ** r.nopost) : 20) }); /* 물을 쏠 자리가 없던 불(건물 사이)에는 한참 뒤에 다시 온다 */ F = null; wait = 4;
  }

  function frame(dt, now, addOb) {
    if (closed) return;
    const st = G()?.st, P = st?.mode === 'drive' && st.car?.pos ? st.car.pos : st?.pos, fx = wear().fx;
    if (P && dt > 0) for (const f of G()?.fires || []) { // 건물의 불: 가까이서는 차의 불과 같은 불길로 그린다
      const d = hypot(f.x - P.x, f.z - P.z); f.near = fx?.blaze && f.strength > 0 ? min(1, max(0, (320 - d) / 60)) : 0; f.wet = !!(F?.id === f.id && crew?.spraying);
      if (f.near > 0) fx.blaze(f, dt);
    }
    if ((heard -= dt) <= 0) { heard = .15; for (const f of list()) if (f.id !== 'me') globalThis.__koopSfx?.hold?.('fire', .35 * f.strength, f.x, f.z, { ref: 8, far: 180 }); } // 타는 소리. 내 차의 불은 sfx.js가 낸다
    if (!run && (wait -= dt) > 0) { if (crew?.busy) crew.update(dt); return; }
    if (!run) wait = .5;
    const L = list();
    if (!run) {
      if (crew?.busy) crew.update(dt);
      if (!L.length || !P) { if (seen.size) seen.clear(); return; }
      const now2 = new Map(); let best = null, bd = SEE, by = null;
      for (const f of L) {
        const t0 = seen.get(f.id) ?? now; now2.set(f.id, t0); const d = hypot(f.x - P.x, f.z - P.z);
        if (now - t0 >= CALL && d < bd && !(given.get(f.id)?.at > now)) { const c = reported(f); if (c.state === 'done' || now - t0 > LATE) { best = f; bd = d; by = c.by; } }
      }
      seen = now2; if (best) send(best, now, by); return;
    }
    // 출동 중: 같은 불의 지금 모습을 따라간다
    const f = F && L.find(x => x.id === F.id); if (f) F = f;
    if (run.state === 'drive') {
      if (!f) { run.release({ siren: false }); return; }          // 치워졌거나 저절로 꺼졌다
      if (!named && !run.job && run.plan) { named = true; const from = run.base?.name; say(seenBy ? from ? `🚒 지나가던 시민이 119에 신고해 ${from}에서 소방차가 출동했습니다` : '🚒 지나가던 시민이 119에 신고해 소방차가 출동했습니다' : from ? `🚒 119에 화재 신고가 들어가 ${from}에서 소방차가 출동했습니다` : '🚒 119에 화재 신고가 들어가 소방차가 출동했습니다'); }          // 갈 길이 정해져야 어느 소방서인지 안다
      f.tend(true); run.aim(f.x, f.z); if (crew && run.left < 160) crew.recruit(run.ag.slot + '-' + stats.called);
      return;
    }
    if (run.state !== 'there' || !crew?.phase) { if (run?.state === 'there') run.release(); return; }
    crew.update(dt, F, addOb);
    for (const x of L) if (x.id !== F.id && hypot(x.x - F.x, x.z - F.z) < NEXT && !held.has(x.id)) { held.set(x.id, x); x.tend(true); }          // 곧 끌 옆의 불은 저절로 꺼지지 않는다
    if (crew.spraying && f) {
      f.tend(true); stats.water += dt;
      globalThis.__koopSfx?.hold?.('water_jet', .4, f.x, f.z, { ref: 10, far: 150 }); // 물줄기가 닿는 자리
      if (f.douse(dt / secondsFor(f.length)) <= 0) { stats.out++; next(L.filter(x => x.id !== F.id)); }
    } else if (!f && /advance|aim|spray|move/.test(crew.phase)) next(L);
    if (crew?.phase === 'aboard') run.release();
  }
  function next(L) {
    const e = engine(run), n = L.filter(x => hypot(x.x - e.x, x.z - e.z) < REACH && hypot(x.x - F.x, x.z - F.z) < NEXT).sort((a, b) => hypot(a.x - F.x, a.z - F.z) - hypot(b.x - F.x, b.z - F.z))[0];
    if (n && crew.move(n)) { F = n; n.tend(true); return; }
    if (!told) { told = true; say('🚒 소방대원이 불을 껐습니다'); }
    crew.finish();
  }
  return { frame, stats, get run() { return run; }, get fire() { return F; }, get crew() { return crew; }, list, dispose() { closed = true; run?.cancel(); crew?.dispose(); crew = null; } };
}
