// Inside the fabric market (동대문종합시장): one stretch of three lanes and 48 stalls, on four of its floors, reached by the lift.
//   From photos of Seoul's mediahub (December 2020, March 2026): speckled floor with a yellow line along the stalls, cream ceiling with round lamps, open stalls with a cream or
//   blue board, small number signs, racks of ribbon and beads, cloth folded up to the ceiling, blue shutters on closed stalls, cartons in the lanes.
//   Estimates: the plan (the real floors are far larger), who sells what where, numbers of the stalls, prices, all people.
import { openHall } from '../places/hall.js';
import { sideCard } from '../god/visit.js';
import { gameDay } from '../lib/game-day.js';
import { builder, letGo, paint, shade } from './dongdaemun-art.js';
import { CARTON, CLOTHS, bolt, cartons, pick } from './dongdaemun-things.js';
import { plateOf } from './dongdaemun-signs.js';
import { CLOTH, ERRAND, FLOORS, HALL, LIFT, MA, START, hallHit, isOpen, errandOf, price, rand, stalls } from './dongdaemun-rules.js';
const { PI, sin, cos, round, hypot, floor, random, min } = Math, won = n => n.toLocaleString('ko-KR');
const STALLS = stalls(), PIC = { bed: ['beds', 'drapes', 'beds'], yarn: ['yarn', 'yarn', 'yarn'], button: ['tubes', 'tubes', 'ribbon'], lace: ['ribbon', 'drapes', 'swatch'], ribbon: ['ribbon', 'ribbon', 'tubes'], cloth: ['bolts', 'swatch', 'rolls'], bead: ['charms', 'strings', 'charms'] };
const LINES = { b1: ['커튼은 창 크기부터 재 오세요', '털실은 같은 번호로 한 번에 사세요'], f1: ['단추는 열 개씩 묶어 팔아요', '레이스 폭 보여 드릴까요?'], f2: ['견본 떼어 가셔도 돼요', '한 마부터 끊어 드려요', '원단은 창고에서 바로 와요'], f5: ['바구니에 골라 담으세요', '고리는 저쪽 벽에 있어요'] };
/** which cloth a stall of the second floor sells: twelve kinds, each at one stall, the others mixed */
export const clothAt = i => { const k = (i * 5 + 3) % 48; return k < CLOTH.length ? k : -1; };
const shutAt = (f, i) => rand(f * 97 + i * 13 + 5)() < .08 && !(f === 2 && clothAt(i) >= 0);

export function floorMesh(THREE, f, mat) {
  const B = builder(THREE, 'cloth'), F = FLOORS[f], r = rand(50 + f), H = HALL, hi = H.high; B.at(0, 0, 0);
  // floor, yellow lines, ceiling with lamps and cool air outlets, end walls
  for (const [x0, x1, z0, z1] of [...H.cross.map(c => [-H.x, H.x, ...c]), ...H.lanes.flatMap(l => [[l - 1.2, l + 1.2, 2.6, 15.8], [l - 1.2, l + 1.2, 18.2, 31.4]])]) { const a = round((x1 - x0) / 1.25), b = round((z1 - z0) / 1.3), dx = (x1 - x0) / a, dz = (z1 - z0) / b; for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) B.flat(x0 + (i + .5) * dx, 0, z0 + (k + .5) * dz, dx, dz, f === 1 ? '#f2efe8' : '#e6e1d6', B.pic('floor')); }
  for (const l of H.lanes) for (const s of [-1, 1]) for (const [a, b] of [[2.6, 15.8], [18.2, 31.4]]) B.flat(l + s * (H.wide / 2 - .1), .006, (a + b) / 2, .1, b - a, '#d9b13a');
  B.quad([-H.x, hi, 0], [H.x, hi, 0], [H.x, hi, H.z1], [-H.x, hi, H.z1], '#f8f6f0'); for (const l of H.lanes) for (let z = 1.2; z < H.z1; z += 1.75) { const p = k => [l + cos(k / 8 * PI * 2) * .13, hi - .012, z + sin(k / 8 * PI * 2) * .13]; for (let k = 0; k < 8; k += 2) B.quad([l, hi - .012, z], p(k), p(k + 1), p(k + 2), '#fffaf0', null, true); }
  for (const l of H.lanes) for (const z of [9, 25]) { B.box(l + .55, hi - .03, z, .84, .03, .84, '#f4f2ea', { sides: 'flrbu' }); B.box(l + .55, hi - .035, z, .4, .01, .4, '#8f918f', { sides: 'u' }); } for (const [a, b] of H.cross) for (let x = -11; x < 12; x += 4.4) B.box(x, hi - .05, (a + b) / 2, 1.2, .05, .16, '#fffdf4', { sides: 'flrbu', glow: true });
  B.quad([-H.x, 0, 0], [H.x, 0, 0], [H.x, hi, 0], [-H.x, hi, 0], '#efece2').quad([H.x, 0, H.z1], [-H.x, 0, H.z1], [-H.x, hi, H.z1], [H.x, hi, H.z1], '#efece2'); for (const [a, b] of H.cross) for (const s of [-1, 1]) B.side(s * H.x, 0, (a + b) / 2, b - a, hi, -s, '#e6e2d6');
  // the way out and the lift on the near wall, a plan of the floor between them
  B.box(START.x, 0, .06, 2.6, 2.4, .1, '#2a2c2f', { sides: 'flrt' }).face(START.x, .05, .13, 2.3, 2.25, '#b9cfdc', null, true); for (const x of [-1.2, 0, 1.2]) B.box(START.x + x, 0, .14, .07, 2.35, .06, '#c9ccce', { sides: 'flr' });
  B.box(LIFT.x, 0, .06, 2.2, 2.45, .1, '#8f9497').face(LIFT.x - .5, 0, .13, .98, 2.2, '#c6cacc').face(LIFT.x + .5, 0, .13, .98, 2.2, '#bcc0c3').box(LIFT.x + 1.35, 1.05, .05, .16, .3, .05, '#3a3d41', { sides: 'flrt' }); B.box(LIFT.x, 2.5, .08, 1.5, .34, .06, '#1f5f9f'); B.face(LIFT.x, 2.5, .115, 1.5, .34, '#f4f2ea'); if (f) B.number(F.short[0], LIFT.x - .13, 2.52, .12, .3).face(LIFT.x + .14, 2.52, .12, .25, .3, '#ffffff', B.pic('digits', 280 / 384, 0, 320 / 384, 1)); else B.face(LIFT.x, 2.52, .12, .4, .3, '#ffffff', B.pic('digits', 320 / 384, 0, 1, 1));
  B.box(5.4, .9, .05, 2.4, 1.3, .05, '#f7f5ee').board('bDoor', 5.4, 2.24, .03, 2.4, { deep: .05, h: .74 }); for (let k = 0; k < 24; k++) B.face(4.5 + (k % 8) * .26, 1.05 + floor(k / 8) * .36, .08, .22, .28, ['#cfe0ee', '#f0d9a0', '#d8e6c8'][k % 3]);
  // ---- the stalls
  STALLS.forEach((q, i) => {
    B.at(q.x, 0, q.z, q.yaw); const w = q.w, d = q.d, t = F.kinds[i % F.kinds.length], shut = shutAt(f, i), blue = (i * 7 + f) % 5 < 2, own = f === 2 ? clothAt(i) : -1;
    for (const s of [-1, 1]) B.quad([s * w / 2, 0, -d], [s * w / 2, 0, 0], [s * w / 2, hi, 0], [s * w / 2, hi, -d], '#ddd8ca');
    const name = plateOf(F.id, f, i), sw = min(2, w - 1.1); B.box(0, 2.34, .02, w, .5, .1, blue ? '#4a7fae' : '#e9e1cb', { sides: 'flrtbu' }).face(0, 2.84, .02, w, hi - 2.84, '#e6e1d2'); if (name) B.board(name, -.25, 2.36, .07, sw, { deep: .03, h: .46 }); else B.box(-.25, 2.36, .085, sw, .46, .03, blue ? '#3a6a9c' : '#f2efe4', { sides: 'flrtu' }).number(i + 1, -.25, 2.45, .102, .28);
    // number of the stall on a small hanging sign
    const no = String(i + 1), nx = w / 2 - .34; B.box(nx, 2.0, .2, .04, .24, .4, '#f7f5ee', { sides: 'flrtbu' }); for (const [s, c] of [-1, 1].map(s => [s, B.to(nx + s * .024, 0, .2)])) { B.at(c[0], 0, c[2], q.yaw + s * PI / 2); B.number(no, 0, 2.02, 0, .2); } B.at(q.x, 0, q.z, q.yaw);
    if (shut) { for (const s of [-1, 1]) B.face(s * w / 4, 0, -.04, w / 2, 2.34, '#6f9fc4', B.pic('shutter')); return; }
    const [back, sideA, sideB] = PIC[t], hh = min(hi - .15, B.size(back)[1]); B.wall(back, 0, .04, -d + .3, w - .06, hh, r()); if (hh < hi - .4) B.wall(back, 0, .06 + hh, -d + .3, w - .06, hi - .1 - hh, r()); for (const s of [-1, 1]) { let y = .04; for (let row = 0; y < hi - .2 && row < 3; row++) { const n = row ? row % 2 ? pick(r, PIC[t]) : back : s > 0 ? sideA : sideB, [pw, ph] = B.size(n), h = min(ph, hi - .1 - y); let z = -d + .3, u = r(); while (z < -.52) { const e = min(-.5 - z, (1 - u) * pw); B.side(s * (w / 2 - .2), y, z + e / 2, e, h, -s, '#ffffff', B.pic(n, u, 0, u + e / pw, h / ph)); z += e; u = 0; } y += h + .02; } B.box(s * (w / 2 - .11), 0, -.48, .22, 2.32, .06, '#cfc9ba', { sides: 'f' }); }
    B.quad([-w / 2, .003, 0], [w / 2, .003, 0], [w / 2, .003, -d], [-w / 2, .003, -d], '#b9b2a2'); for (const x of [-.7, .7]) B.box(x, hi - .06, -d / 2, .9, .05, .16, '#fffdf4', { sides: 'flrbu', glow: true });
    // a table to the front with drawers, goods on it by trade, a gap where the merchant stands
    const g = i % 2 ? 1 : -1, tw = w - 1.15, tx = -g * .5;
    if (t === 'cloth') {
      B.box(tx, 0, -.42, tw, .5, .7, '#d8cfba', { sides: 'lrt' }).wall('bolts', tx, 0, -.065, tw, .5, r()); const n = 4; for (let k = 0; k < n; k++) { const h = own >= 0 && k < 3 ? CLOTH[own][1] : null, x = tx - tw / 2 + tw * (k + .5) / n, hh = .3 + r() * .42; let y = .5; const c = pick(r, CLOTHS); while (y < .5 + hh) { const e = .045 + r() * .03; B.box(x + (r() - .5) * .03, y, -.42, tw / n - .04, e - .006, .62, shade(h || (r() < .5 ? c : pick(r, CLOTHS)), .92 + r() * .16)); y += e; } }
      for (let k = 0; k < 4; k++) bolt(B, g * (w / 2 - .16), -.9 - k * .24, 1.5 + r() * .4, .05, own >= 0 && k < 2 ? CLOTH[own][1] : pick(r, CLOTHS), .085); B.face(tx, 1.5, -.1, min(1.45, tw), .74, '#ffffff', B.pic('swatch', .02, .52, .98, 1));
      if (own >= 0) B.quad([tx - .3, .72, -.06], [tx + .3, .72, -.06], [tx + .3, 1.3, -.09], [tx - .3, 1.3, -.09], CLOTH[own][1]);
    } else {
      B.box(tx, 0, -.42, tw, .78, .7, '#f3f1ea'); if (t !== 'bead') for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) B.box(tx - tw / 3 + a * tw / 3, .08 + b * .23, -.055, tw / 3 - .06, .2, .02, '#e2ded2', { sides: 'ft' }).box(tx - tw / 3 + a * tw / 3, .16 + b * .23, -.035, .1, .025, .02, '#8a8d8f', { sides: 'ft' });
      const p = t === 'bed' || t === 'yarn' ? null : 'beads'; if (p) B.heap(p, tx, tw, -.76, .98, -.08, .8, r()); else B.quad([tx - tw / 2, .8, -.08], [tx + tw / 2, .8, -.08], [tx + tw / 2, .98, -.76], [tx - tw / 2, .98, -.76], '#efe9dc');
      // what hangs at the front, open below so that the stall can be seen
      if (t === 'bead') B.wall('strings', tx, .05, -.04, tw, .68, r()); if (t === 'lace' || t === 'bead') { B.wall(t === 'bead' ? 'charms' : 'swatch', tx, 1.72, -.12, tw, .56, r()); B.rod([tx - tw / 2, 2.29, -.12], [tx + tw / 2, 2.29, -.12], .012, .012, 4, '#9a9c9d'); }
      if (t === 'bed') for (let k = 0; k < 4; k++) B.box(tx - tw / 3 + (k % 2) * tw / 2, 1.02 + floor(k / 2) * .2, -.45, tw / 2.4, .19, .5, pick(r, ['#e9e0c9', '#c98f9a', '#93a7b8', '#efece2', '#7c3a3e']));
      if (t === 'yarn') for (let k = 0; k < 3; k++) B.box(tx - tw / 3 + k * tw / 3, .98, -.3, .36, .24, .3, pick(r, CARTON), { front: B.pic('box1'), top: B.pic('yarn', .1, .02, .34, .16) });
    }
    if (i % 6 === 4) B.rod([g * (w / 2 - .52), 0, -.72], [g * (w / 2 - .52), .44, -.72], .17, .16, 8, '#2f6fb0', '#3a7fc0');
    if (i % 5 === 2) cartons(B, r, g * (w / 2 - .3), .2, 2 + i % 2, null, .4);
  });
  return B.mesh('dongdaemun-hall-' + F.id, mat);
}
/** where the merchant of a stall stands, and where a customer looks at its goods */
const behind = q => { const g = q.i % 2 ? 1 : -1, a = g * (q.w / 2 - .52), d = -.62; return { x: q.x + cos(q.yaw) * a + sin(q.yaw) * d, z: q.z - sin(q.yaw) * a + cos(q.yaw) * d, yaw: q.yaw }; };
const before = (q, k = .62, a = 0) => ({ x: q.x + sin(q.yaw) * k + cos(q.yaw) * a, z: q.z + cos(q.yaw) * k - sin(q.yaw) * a });

let inside = null;
export async function enter(kit) {
  if (inside) return null; const g = kit.G(), THREE = kit.THREE, L = kit.L, xz = [g.st.pos.x, g.st.pos.z], quit = new AbortController(), off = () => quit.abort(); kit.signal.addEventListener('abort', off, { once: true });
  const K = { g, THREE, site: { id: 'dongdaemun-market' }, x: xz[0], z: xz[1], tr: s => L(s), signal: quit.signal, get closed() { return quit.signal.aborted; }, low: !!g.st?.mobile || document.body.classList.contains('mobile'), hour: kit.hour, stick: () => { const v = g.mobile?.moveVector; return v ? [v.side, -v.fwd] : [0, 0]; }, cue: (n, v) => globalThis.__koopSfx?.cue?.(n, v), toast: t => g.toast?.(t), say: (s, o) => g.toast?.(L(s, o)) };
  const S = { level: 1, meshes: [], ask: null, busy: false, hall: null, say: 0 }, U = { glow: { value: .75 } }, day = () => round(Date.parse(gameDay() + 'T00:00:00Z') / 864e5), weekday = () => kit.kst().getUTCDay(), openNow = f => isOpen(FLOORS[f].hours, kit.hour(), weekday());
  const E = await import('../street/encounters.js').catch(() => null), tell = (who, text) => { if (who && E) { const o = who.voice ||= { height: 1.6 }; o.x = who.x; o.y = who.y; o.z = who.z; E.speak(o, L(text), 4.2); S.talk = o; } };
  const root = new THREE.Group(); let mat = null;
  function folk() {
    const r = rand(S.level * 31 + 7), out = []; if (!openNow(S.level)) return out;
    for (const q of STALLS) if (!shutAt(S.level, q.i) && (q.i % 2 === 0 || clothAt(q.i) >= 0 && S.level === 2)) { const p = behind(q), sit = q.i % 6 === 4; out.push({ ...p, stall: q.i, duty: 'cook', age: [34, 72], mode: 'stand', task: ['shelve', 'prep', 'till', null][floor(r() * 4)] || undefined, ...(sit && { mode: 'sit', seatHeight: .45, task: undefined }) }); }
    for (let k = 0; k < 9; k++) { const q = STALLS[floor(r() * 48)], p = before(q, .55 + r() * .3, (r() - .5) * 1.4); out.push({ ...p, yaw: q.yaw + PI, coat: 1, age: [20, 75], mode: 'stand', task: k % 3 ? undefined : 'shelve' }); }
    for (let k = 0; k < 6; k++) { const l = HALL.lanes[k % 3]; out.push({ x: l + (k & 1 ? .45 : -.45), z: 4 + r() * 26, yaw: k & 1 ? 0 : PI, coat: 1, age: [20, 70], mode: 'walk', walk: { a: 2, b: 32, dir: k & 1 ? 1 : -1, v: .8 + r() * .4 } }); }
    out.push({ x: 2.5, z: 1.1, yaw: .4, tailor: 1, age: [30, 60], mode: 'stand' }); // the tailor who waits by the door
    return out;
  }
  function show(f) { S.level = f; const mesh = S.meshes[f] ||= floorMesh(THREE, f, mat); if (mesh.parent !== root) { mesh.traverse(m => m.layers.enable(5)); root.add(mesh); mesh.updateMatrixWorld(true); } S.meshes.forEach((m, i) => { if (m) m.visible = i === f; }); }
  const plan = {
    group: root, start: { ...START, yaw: 0 }, exits: [{ x: START.x, z: .7, r: 1.3, label: '밖으로 나가기' }], hit: (x, z) => hallHit(x, z), block: (x, y, z) => y > HALL.high - .1 || y < .1 || hallHit(x, z), camMax: 3.4, exposure: .86, sky: ['#fffbf2', '#d6cfc2', 2.7], back: '#d8d2c4', lights: [], people: [],
    tick(dt) { for (const q of S.people || []) { const p = q.room; if (!p?.walk || q.held) continue; p.z += p.walk.dir * p.walk.v * dt; if (p.z > p.walk.b || p.z < p.walk.a) { p.walk.dir *= -1; p.x = 2 * HALL.lanes.reduce((a, b) => Math.abs(b - p.x) < Math.abs(a - p.x) ? b : a) - p.x; } p.yaw = p.walk.dir > 0 ? 0 : PI; } if (S.talk) { E.bubble(S.talk, dt); if (!S.talk.el) S.talk = null; } if ((S.say -= dt) < 0) { S.say = 11; const at = S.hall?.at, who = at && (S.people || []).filter(q => q.room?.stall != null && hypot(q.room.x - at.x, q.room.z - at.z) < 5)[0]; if (who && !S.busy) tell(who, LINES[FLOORS[S.level].id][floor(random() * LINES[FLOORS[S.level].id].length)]); } },
    near, dispose() { inside = null; kit.signal.removeEventListener('abort', off); if (S.talk) { S.talk.el?.remove(); } mat?.dispose(); if (mat) letGo('cloth'); },
  };
  const merchant = i => (S.people || []).find(q => q.room?.stall === i), kept = () => kit.kept;
  const card = (html, list, run) => sideCard(html, list.map(t => ({ t })), run, '다음에', '', quit.signal), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), head = (a, b) => `<h4>${esc(L(a))}</h4><p>${esc(b)}</p>`;
  function near(at, out) {
    const H = S.hall; if (!H || S.busy) return; const off = (x, z, r, icon, label, run) => H.offer(out, { x, z, r, icon, label, run });
    off(LIFT.x, LIFT.z, 1.5, '🛗', '승강기 타기', lift); if (!openNow(S.level)) return;
    const job = kept().job; if (S.level === 1) off(2.5, 1.5, 1.6, '✂️', job?.day === day() ? job.done ? '양장점 주인과 이야기하기' : job.got != null ? '끊어 온 천 건네기' : '심부름 견본 다시 보기' : '양장점 심부름 받기', errand);
    for (const q of STALLS) { const p = before(q, .8); if (hypot(p.x - at.x, p.z - at.z) > 1.35 || shutAt(S.level, q.i)) continue;
      if (S.level === 2) { const c = clothAt(q.i); if (c >= 0) off(p.x, p.z, 1.35, '🧵', job && job.day === day() && !job.done && job.got == null ? '견본 대 보기' : '원단 끊어 사기', () => job && job.day === day() && !job.done && job.got == null ? compare(q, c) : buy(q, c)); }
      else if (S.level === 3 && q.i % 3 === 0) off(p.x, p.z, 1.35, '📿', '구슬 골라 열쇠고리 만들기', () => beads(q));
      else if (S.level === 0 && q.i % 3 === 0) off(p.x, p.z, 1.35, '🧶', '털실 한 타래 사기 (3,500원)', () => small(q, '털실', 3500)); else if (S.level === 1 && q.i % 3 === 0) off(p.x, p.z, 1.35, '🪡', '단추 한 봉지 사기 (2,000원)', () => small(q, '단추', 2000)); }
  }
  const act = f => async (...a) => { if (S.busy) return; S.busy = true; try { await f(...a); } finally { S.busy = false; } };
  const live = () => !quit.signal.aborted && inside === S;
  function lift() { const list = [0, 1, 2, 3].filter(f => f !== S.level); card(head('승강기', L('몇 층으로 갈까요?')), list.map(f => L(FLOORS[f].name)), i => ride(list[i])); }
  const ride = act(async f => { if (!live()) return; K.cue('door', .35); await new Promise(r => setTimeout(r, 500)); if (!live()) return; show(f); S.hall.move(LIFT.x, LIFT.z, 0, 0); S.people = S.hall.people(folk()); K.say(FLOORS[f].name); if (!openNow(f)) K.say('이 층은 지금 쉬는 시간이에요'); });
  const small = act(async (q, name, cost) => { const who = merchant(q.i); if (!await kit.pay(cost, live)) return void (live() && tell(who, '돈이 조금 모자라네요')); (kept().things ||= {})[name] = (kept().things[name] || 0) + 1; kit.save(); K.cue('card_pay', .3); if (live()) { tell(who, '봉지에 담아 드릴게요'); K.say('{name} 하나를 샀어요', { name: L(name) }); } });
  function buy(q, c) { const [name, , w] = CLOTH[c]; card(head('원단 끊어 사기', L('{name}, 한 마(91 cm)에 {n}원', { name: L(name), n: won(w) })), MA.map(m => L('{m}마 ({n}원)', { m, n: won(price(w, m)) })), i => cut(q, c, MA[i])); }
  const cut = act(async (q, c, m) => { const [name, , w] = CLOTH[c], who = merchant(q.i); if (!await kit.pay(price(w, m), live)) return void (live() && tell(who, '돈이 조금 모자라네요')); (kept().cloth ||= {})[name] = (kept().cloth[name] || 0) + m; kit.save(); K.cue('card_pay', .3); if (!live()) return; tell(who, '자로 재서 반듯하게 끊어 드릴게요'); K.say('{name} {m}마를 샀어요', { name: L(name), m }); });
  // ---- the errand: carry a small piece of cloth to the second floor and find the stall with the same one
  const errand = act(async () => {
    const who = (S.people || []).find(q => q.room?.tailor), k = kept(), want = errandOf(day()); let job = k.job; if (!live()) return;
    if (job?.day === day() && job.done) return tell(who, '오늘은 덕분에 다 됐어요. 내일 또 부탁해요');
    if (job?.day === day() && job.got != null) { job.done = true; kit.save(); tell(who, '바로 이 색이에요. 수고비 받으세요'); K.cue('reward', .4); K.say('심부름값 {n}원을 받았어요', { n: won(ERRAND.pay) }); return void kit.reward(ERRAND.xp, ERRAND.pay); }
    if (job?.day !== day()) { k.job = job = { day: day(), want, done: false }; kit.save(); }
    tell(who, '이 견본이랑 똑같은 천으로 세 마만 끊어다 주세요'); swatch(want);
  });
  function swatch(c) { sideCard(`<h4>${esc(L('양장점 심부름'))}</h4><p style="display:flex;gap:10px;align-items:center"><span style="flex:none;width:54px;height:54px;border-radius:4px;background:repeating-linear-gradient(90deg,#0001 0 1px,#0000 1px 3px),${CLOTH[c][1]}"></span>${esc(L('이 견본과 같은 천을 2층에서 찾아 {m}마를 끊어 오세요. 천값은 양장점 앞으로 달아 두면 돼요.', { m: ERRAND.ma }))}</p>`, null, null, '다음에', '', quit.signal); }
  const compare = act(async (q, c) => { const k = kept(), job = k.job, who = merchant(q.i), a = CLOTH[job.want], b = CLOTH[c]; if (c === job.want) { job.got = c; kit.save(); K.cue('reward', .3); tell(who, '딱 맞네요! 세 마 끊어서 양장점으로 달아 둘게요'); return void K.say('같은 천을 찾았어요. 1층 양장점 주인에게 가져다주세요'); } const kind = s => s.split(' ').at(-1); tell(who, kind(a[0]) !== kind(b[0]) ? '감촉부터 달라요. 다른 천 집에 가 보세요' : '비슷한데 색이 조금 달라요. 몇 집 더 대 보세요'); });
  // ---- three beads on a ring
  function beads(q) { const N = ['별', '하트', '달', '곰', '진주', '구름', '꽃', '물방울', '리본'], r = rand(day() * 31 + q.i), a = N[floor(r() * 3)], b = N[3 + floor(r() * 3)], c = N[6 + floor(r() * 3)], mix = [[a, b], [b, c], [c, a]]; card(head('구슬 열쇠고리', L('어떤 구슬을 꿸까요? 하나에 4,000원')), mix.map(m => L(m[0]) + ', ' + L(m[1])), i => string(q, mix[i])); }
  const string = act(async (q, m) => { const who = merchant(q.i); if (!await kit.pay(4000, live)) return void (live() && tell(who, '돈이 조금 모자라네요')); (kept().rings ||= []).push(m.join('+')); kept().rings = kept().rings.slice(-12); kit.save(); K.cue('card_pay', .3); if (!live()) return; tell(who, '고리는 제가 채워 드릴게요'); K.say('{a}, {b} 구슬 열쇠고리를 만들었어요', { a: L(m[0]), b: L(m[1]) }); });

  inside = S; mat = paint(kit, 'cloth', U); const seen = await mat.userData.ready.then(() => true, () => false); if (!seen || quit.signal.aborted) { off(); if (!seen) kit.say('문이 잠깐 안 열려요. 조금 있다가 다시 와 주세요'); kit.signal.removeEventListener('abort', off); inside = null; mat.dispose(); letGo('cloth'); return null; } const hall = await openHall(K, { name: '동대문종합시장', build: () => { show(1); return plan; }, onEnter(H) { S.hall = H; S.people = H.people(folk()); tell(S.people.find(q => q.room?.tailor), '저기요, 심부름 하나 해 주실래요?'); }, onExit() { quit.abort(); }, guards: true }).catch(e => { inside = null; throw e; });
  if (!hall) { if (inside === S) { mat.dispose(); letGo('cloth'); } inside = null; kit.signal.removeEventListener('abort', off); } return hall;
}
export const current = () => inside;
