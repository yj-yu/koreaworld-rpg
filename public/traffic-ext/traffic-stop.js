// 경찰이 세운 차 (번들 밖 모듈, dispatch.js가 부른다): 멈추라는 말에 차를 세우면 순찰차가 뒤에 서고, 경찰관 한 명이 내려 창가로 와 이야기한다.
// 벌금을 내면 수배가 풀리고 서로 갈 길을 간다. 체포도 견인도 없다. 언제 이렇게 되는지는 chase.js(halt)가 정한다: ★ wanted.talk 까지, 마지막 고지 전에 섰을 때.
// 거부하면 마지막 고지까지 어긴 것으로 친다: 순찰차가 둘러싸고 체포하러 온다. 이야기 도중 달아나면 ★이 오르고 경찰관은 뛰어 돌아가 다시 쫓는다.
// 벌금은 체포되었을 때와 같은 표(traffic-meta wanted.fine, 추정)를 쓰고, 가진 돈이 모자라면 있는 만큼만 낸다(고지서와 미납 처리는 단순화).
import { createCrew } from './emergency-crew.js';
import { openCar, readyDoors } from './car-door.js';
import { officerWear } from '../npc/citizen-double.js';
import { sayAt } from '../npc/speech-bubble.js';
import { logSpend } from '../lib/spend-log.js';

const { max, min, sin, cos, hypot } = Math;
const WALK = 1.6, RUN = 4.8, REACH = 28, ASK = 21; // 걷기, 뛰기(m/s), 창가까지 걷는 시간의 끝(초), 답을 기다리는 시간(초)
const L = s => globalThis.__i18n?.tr?.(s) ?? s, fill = (s, o) => L(s).replace(/\{(\w)\}/g, (m, k) => o[k] ?? m), won = n => n.toLocaleString();
export const TEXTS = {
  kick: '경찰 정지', say: '“안녕하세요, 경찰입니다. {r} 신고로 차를 세웠습니다. 벌금은 {w}원입니다.”', plain: '“안녕하세요, 경찰입니다. 위반이 있어 차를 세웠습니다. 벌금은 {w}원입니다.”',
  pay: '벌금 {w}원 내기', no: '거부하기 (체포)', paid: '👮 "협조해 주셔서 감사합니다. 안전 운전하세요." 벌금 {w}원을 냈습니다', short: '👮 벌금 {w}원 가운데 가진 {p}원을 냈습니다. 안전 운전하세요', spend: '교통 벌금',
};

export function createService(c) {
  const { THREE, scene, st, toast } = c, G = () => globalThis.__game, W = () => G()?.traffic?.wanted, CH = () => c.pursuit?.()?.chase;
  const crew = createCrew(c, { blows: () => 'officer' }), stats = { stops: 0, paid: 0, refused: 0, fled: 0 };
  const card = c.card || (async (...a) => (await import('../god/visit.js')).sideCard(...a));
  let job = null;

  const mine = j => j.ag.active && j.ag.spawnN === j.spawn && j.ag.respawn !== 3 && !j.ag.skid;
  const door = j => { const m = j.ag.motion, s = (j.ag.wid || 1.9) / 2 + .55; return [m[4] + m[7] * .2 + m[8] * s, m[6] + m[8] * .2 - m[7] * s]; };
  // 내 운전석 창가(걷는 중이면 내 앞). 경찰관은 창보다 조금 뒤에 선다
  function spot() {
    if (st.mode !== 'drive') return [st.pos.x, st.pos.z, 1.35];
    const C = st.car, w = (+G()?.fleet?.currentSpec?.width || 1.85) / 2 + .62, fx = -sin(C.yaw), fz = -cos(C.yaw);
    return [C.pos.x + fz * w - fx * .25, C.pos.z - fx * w - fz * .25, .4];
  }
  const face = () => { const p = st.mode === 'drive' ? st.car.pos : st.pos; return [p.x, p.z]; };
  const pause = function* (j, s) { for (let t = 0; t < s && !cut(j); t += j.dt) yield; };
  const cut = j => j.answer !== 'paid' && (j.h.over || !mine(j)); // 달아났거나 순찰차가 없어졌다. 낸 뒤에는 끊기지 않는다
  function* swing(j, to) { const v = j.door; globalThis.__koopSfx?.cue?.(to ? 'door_open' : 'door_close', .4, j.ag.motion[4], j.ag.motion[6]); if (!v) return; const a = v.open; for (let t = 0; t < .5; t += j.dt) { v.swing(a + (to - a) * t / .5); yield; } v.swing(to); }

  async function offer(j) {
    const w = W(), fine = G()?.traffic?.wantedSpec?.fine?.[j.h.lvl] ?? j.h.lvl * 50000, why = w?.reason, esc = s => s.replace(/[&<>]/g, x => `&#${x.charCodeAt(0)};`);
    j.fine = fine;
    try {
      const el = await card(`<div class="k" translate="no">${esc(L(TEXTS.kick))}</div><p class="t" translate="no">${esc(fill(why ? TEXTS.say : TEXTS.plain, { r: L(why || ''), w: won(fine) }))}</p>`, [{ t: fill(TEXTS.pay, { w: won(fine) }) }], () => { j.answer ||= 'pay'; }, TEXTS.no);
      if (j.over || j.answer || cut(j)) return void el?.remove();
      j.card = el; el?.addEventListener?.('click', e => { if (e.target.closest?.('[data-i="-1"]')) j.answer ||= 'no'; });
    } catch (e) { console.warn('[traffic-stop]', e); j.answer ||= 'pay'; }
  }
  async function settle(j) {
    const q = await G()?.ensureQuests?.().catch(() => null), have = q?.addWon ? q.stats?.().won ?? 0 : j.fine, p = max(0, min(have, j.fine));
    if (p && q?.addWon && q.addWon(-p) !== false) logSpend('👮', L(TEXTS.spend), p);
    if (p < j.fine) toast?.(fill(TEXTS.short, { w: won(j.fine), p: won(p) }));
    else sayAt(fill(TEXTS.paid, { w: won(j.fine) }), () => { const o = j.man?.o; return o?.parent ? { x: o.position.x, y: o.position.y + 2, z: o.position.z } : null; }, toast, 'must', j);
  }

  function* story(j) {
    const { ag, h } = j, m = ag.motion;
    yield* pause(j, .7); if (cut(j)) return;
    const [x, z] = door(j), p = j.man = crew.add({ id: 'police-foot-' + ag.slot + 'l', dress: officerWear, x, z, y: m[5], yaw: m[9] + Math.PI / 2, color: 0x283e60 });
    p.mortal = 'officer'; p.o.visible = false;
    for (let t = 0; !p.ready && t < 8; t += j.dt) { if (cut(j)) return; yield; }
    if (ag.im?.rIM?.geometry?.attributes?.aSig && !ag.im.riderSlots) try { j.door = openCar(THREE, scene, ag, c.veil); } catch (e) { console.warn('[traffic-stop]', e); }
    ag.vacant = j; yield* swing(j, 1); p.o.visible = true; yield* pause(j, .4); yield* swing(j, 0);
    for (let t = 0; t < REACH && !cut(j); t += j.dt) { const [a, b, near] = spot(); if (p.go(a, b, { speed: WALK, near, face: face() }) && !p.down) break; yield; }
    if (!cut(j)) {
      p.stop(); p.face(face()); p.n.d?.acts?.start?.('bow', { side: 'R' }); yield* pause(j, 1.2);
      if (!cut(j)) { offer(j); let t = 0, g = 0; while (!cut(j) && !j.answer) { if ((g += j.dt) > 3.5) { g = 0; p.n.d?.acts?.start?.('talk_hand', { side: 'R' }); } if ((t += j.dt) > ASK || j.card && !j.card.isConnected && t > 1) j.answer ||= 'pay'; yield; } } // 고르지 않으면 경찰관이 고지서를 끊는다
    }
    if (!cut(j)) {
      if (j.answer === 'no') { stats.refused++; CH()?.finish(h, false); }
      else {
        j.answer = 'paid'; stats.paid++; settle(j); CH()?.finish(h, true); W()?.clear?.(); p.n.d?.acts?.start?.('take', { side: 'R' }); yield* pause(j, 1.6); p.n.d?.acts?.start?.('bow', { side: 'R' }); yield* pause(j, 1.4);
      }
    } else if (h.over) stats.fled++;
  }
  // 차로 돌아가 탄다. 달아난 사람을 쫓을 때는 뛴다
  function* home(j) {
    const p = j.man; if (!p) return;
    p.act(null);
    for (let t = 0; t < 40 && mine(j); t += j.dt) { const [x, z] = door(j); if (p.go(x, z, { speed: j.answer === 'paid' ? WALK : RUN, near: .4, face: j.ag.motion[9] }) && !p.down) break; yield; }
    while (p.down) yield;
    if (mine(j) && p.o.visible) { yield* swing(j, 1); p.o.visible = false; yield* swing(j, 0); }
  }
  function* whole(j) { yield* story(j); shut(j); yield* home(j); }
  function shut(j) { j.card?.remove?.(); j.card = null; }
  function end(j) {
    if (j.over) return; j.over = true; shut(j); j.man?.remove(); j.door?.dispose(); j.door = null;
    if (j.ag.vacant === j) j.ag.vacant = null;
    if (j.ag.spawnN === j.spawn && j.ag.motion[2] > 1e5) j.ag.motion[2] = .05;
    if (!j.h.over) CH()?.finish(j.h, true);
    if (job === j) job = null;
  }
  return {
    crew, stats, get job() { return job; },
    frame(dt, now, addOb) {
      if (!dt) return;
      const h = CH()?.halt;
      if (h && !job && h.ag.active) { job = { h, ag: h.ag, spawn: h.spawn, dt, answer: null, over: false }; stats.stops++; readyDoors(); h.ag.motion[1] = 0; h.ag.motion[2] = 1e6; job.run = whole(job); }
      if (job) { const j = job; j.dt = dt; j.door?.step?.(); try { if (j.run.next().done) end(j); } catch (e) { console.warn('[traffic-stop]', e); end(j); } }
      if (crew.list.length) crew.frame(dt, addOb);
    },
    dispose() { if (job) end(job); crew.dispose(); },
  };
}
