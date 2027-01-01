// Yeonmujang-gil in Seongsu-dong, Seoul (37.5424 N, 127.0564 E): a street of shoe factories and warehouses that became the street of pop-up stores.
//   Outside: brick, saw-tooth and pitched roofs, steel windows, wrapped fronts and a big sleeping rice sack, laid over the buildings of the
//   game's map (seongsu-popups-street.js). Inside: two halls reached after a short queue, seongsu-popups-scent.js and seongsu-popups-rice.js.
// Sources: streets and outlines, OpenStreetMap contributors (ODbL). That the area was shoe making and warehouses and is now known for pop-up
//   stores in old brick buildings: Seoul mediahub archives 2008630 and 2013658.
// Estimates (추정): which house has which front, all sizes of windows, teeth and gables, waiting times, opening hours 10 to 22.
// Invented: 내음공작소, 쌀잠상회, 느린창고, 성동정밀제화, everything they show or sell, the mural and the posters.
import { outside } from './seongsu-popups-art.js';
import { street, WALLS } from './seongsu-popups-street.js';
import { speak, bubble } from '../street/encounters.js';

const { sin, cos, atan2, hypot, min, max, PI, random } = Math, wait = ms => new Promise(r => setTimeout(r, ms));
const FAR = 130, NEAR = 85, OPEN = 10, SHUT = 22;
const SHOWS = {
  scent: { name: '내음공작소', file: './seongsu-popups-scent.js', ahead: 3, col: 0x7d3a20, hello: '어서 오세요. 태블릿에 이름만 적어 주세요', ok: '{n}님, 확인됐어요. 안에서 향 세 가지를 골라 보세요', busy: '지금 안이 조금 붐벼요. 금방 불러 드릴게요' },
  rice: { name: '쌀잠상회', file: './seongsu-popups-rice.js', ahead: 2, col: 0x5b6852, hello: '안녕하세요. 여기 이름 적고 들어가시면 돼요', ok: '{n}님 들어가세요. 도장 셋 모으면 선물 있어요', busy: '앞에 두 분 먼저 모실게요' },
};

export async function create(K) {
  const { THREE, g } = K, ready = () => { const t = {}; for (const k in WALLS) { const h = K.coll()?.roofAt?.(...WALLS[k].in, Infinity); if (h > 0) t[k] = h; } return t; };
  let tops = ready(); for (; Object.keys(tops).length < Object.keys(WALLS).length && !K.closed;) { await wait(500); tops = ready(); }
  if (K.closed) return {};
  const sheet = outside(THREE), B = street(THREE, K, sheet, tops), day = new THREE.MeshStandardMaterial({ vertexColors: true, map: sheet.map, roughness: .86, side: THREE.DoubleSide }), lit = new THREE.MeshStandardMaterial({ vertexColors: true, map: sheet.map, emissiveMap: sheet.map, emissive: new THREE.Color('#ffffff'), emissiveIntensity: .1, roughness: .7 });
  const still = K.add(B.S.mesh(day, 'place-seongsu-popups-levels')), glow = K.add(B.G.mesh(lit, 'place-seongsu-popups-glow')); glow.castShadow = false; for (const m of [still, glow]) m.userData.place = 'seongsu-popups'; K.solid(B.solids);
  const mid = { x: 6965, z: 2712 }, P = g.st, coll = () => K.coll();

  // ---- the people of the queues are kept by the crowd (collider.outdoorVisitors), so they cost no draw of their own
  const mine = [], lines = {};
  const put = (id, at, yaw, o = {}) => { const q = { id: 'seongsu-pop-' + id, uid: 'seongsu-pop-' + id, x: at.x, y: at.y, z: at.z, yaw, mode: 'stand', p: random(), ...o }; mine.push(q); return q; };
  for (const k in B.spots) {
    const s = B.spots[k], c = SHOWS[k], L = lines[k] = { k, s, c, q: [], me: -1, in: false, busy: false };
    L.staff = put(k + '-staff', s.staff, s.staff.yaw, { age: 27, sex: k === 'scent' ? '여자' : '남자', duty: true, col: c.col, task: 'till' });
    for (let i = 0; i < c.ahead + 1; i++) L.q.push(put(k + '-' + i, s.slots[i], s.line + (random() - .5) * .5, { age: 20 + (i * 7 + (k === 'rice' ? 3 : 0)) % 17, sex: i % 3 === 1 ? '남자' : '여자', an: i % 2 ? -1 : 0, slot: i }));
    L.talk = { x: s.staff.x, y: s.staff.y, z: s.staff.z, height: 1.66 };
    L.end = { ...s.slots[c.ahead + 1], r: 2.3, icon: '🧍', label: '줄 서기', ok: () => !L.in && !L.busy && open(), run: () => queue(L) };
    L.go = { ...s.door, r: 2.2, icon: '🚪', label: '팝업 들어가기', ok: () => L.in && !L.busy && open(), run: () => enter(L) };
    L.shut = { ...s.door, r: 2.2, icon: '🌙', label: '오늘은 끝났어요', ok: () => !open(), run: () => K.toast('팝업은 아침 10시부터 밤 10시까지 열어요') };
  }
  // ---- a seat on the benches, a cup from the door of the warehouse cafe
  let rest = null, cup = 0; const seats = B.seats.map(q => ({ ...q, r: 1.35, icon: '🪑', label: '앉아서 쉬기', run: () => { rest = K.hold(q, { seat: q.h, doing: 'hands_lap', focusY: 1.15, onStop: () => { rest = null; } }); K.reward('sit', 20); } }));
  const drink = B.cafe && { ...B.cafe, r: 1.9, icon: '☕', label: '흑임자라테 받기 (6,500원)', ok: () => !cup && !g.st.seat && K.hour() >= 9 && K.hour() < 22, run: async () => { cup = 1; if (!await K.pay(6500)) { cup = 0; return; } if (K.closed) return; g.hands?.react?.('take', { seconds: 1.4 }); K.cue('card_pay', .3); await wait(1400); if (K.closed) return; cup = 180; g.hands?.carry?.('cup'); K.toast('느린창고 흑임자라테예요. 벤치에 앉아 마셔도 돼요'); K.reward('latte', 20, { fx: 'boost', icon: '☕' }); } };
  const open = () => { const h = K.hour(); return h >= OPEN && h < SHUT; };
  const walk = (q, to, dt, v = 1.05) => { const dx = to.x - q.x, dz = to.z - q.z, d = hypot(dx, dz); if (d < .04) { q.mode = 'stand'; return true; } const s = min(d, v * dt); q.x += dx / d * s; q.z += dz / d * s; q.y = K.ground(q.x, q.z, q.y); q.yaw = atan2(dx, dz); q.mode = 'walk'; q.an = 0; return false; };
  let seat = null, jobs = [];
  /** Keeps the player in line: walks them to `at` and turns them to `yaw`. A movement key leaves the line */
  function hold(L) {
    let last = performance.now(), on = true;
    const c = () => {
      const now = performance.now(), dt = min(.1, (now - last) / 1e3); last = now; const ax = K.stick(), k = g.keys;
      if (!on || P.mode !== 'walk' || now - t0 > 700 && (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some(q => k.has(q)) || hypot(ax[0], ax[1]) > .3) || hypot(P.pos.x - c.at.x, P.pos.z - c.at.z) > 9) { stop(); return false; }
      const dx = c.at.x - P.pos.x, dz = c.at.z - P.pos.z, d = hypot(dx, dz), v = d > .03 ? min(1.15, d / max(dt, .001)) : 0; if (v) { P.pos.x += dx / d * v * dt; P.pos.z += dz / d * v * dt; g.velVec.set(dx / d * v, 0, dz / d * v); } else g.velVec.set(0, 0, 0);
      const to = d > .12 ? atan2(dx, dz) : c.yaw; P.yaw += atan2(sin(to - P.yaw), cos(to - P.yaw)) * min(1, dt * 9); P.pos.y = K.ground(P.pos.x, P.pos.z, P.pos.y); P.vy = 0; P.onGround = true; const b = g.getPerson(); if (b) { b.position.copy(P.pos); b.rotation.set(0, P.yaw, 0); } return true;
    };
    const t0 = performance.now(), stop = () => { if (!on) return; on = false; if (P.seat === c) P.seat = null; seat = null; }; c.at = L.s.slots[0]; c.yaw = L.s.line; c.stop = stop; Object.defineProperty(c, 'on', { get: () => on }); P.seat = c; return c;
  }
  const until = (ok, s = 20) => new Promise(done => { jobs.push({ ok, t: s, done }); });
  const settle = L => L.q.forEach((q, i) => { if (q.out) { q.out = 0; q.slot = i; } });
  async function queue(L) {
    if (seat || P.seat || !K.onFoot()) return; L.busy = true; const line = L.q.filter(q => !q.out).sort((a, b) => a.slot - b.slot).slice(0, L.c.ahead); let n = line.length; const late = L.q.filter(q => !line.includes(q)); late.forEach(q => { q.slot = L.c.ahead + 1; });
    seat = hold(L); const me = seat; const at = () => { me.at = L.s.slots[n]; me.yaw = L.s.line; }; at(); line.forEach((q, i) => { q.slot = i; }); speak(L.talk, K.tr(L.c.busy), 3.5); K.say('앞에 {n}명 있어요. 움직이면 줄에서 나가요', { n });
    while (n && me.on) { await until(() => !me.on, 2.2 + random() * 1.2); if (!me.on) break; const q = line.shift(); q.out = 1; K.cue('kiosk_tap', .18, L.s.desk.x, L.s.desk.z); n--; line.forEach((q, i) => { q.slot = i; }); at(); }
    if (me.on) { await until(() => !me.on || K.away(L.s.slots[0]) < .1, 6); }
    if (!me.on || K.closed) { L.busy = false; settle(L); if (!K.closed) K.toast('줄에서 나왔어요'); return; }
    speak(L.talk, K.tr(L.c.hello), 9); let hit = 0; L.sign = { ...L.s.desk, y: P.pos.y, r: 3, icon: '✍️', label: '태블릿에 이름 적기', low: -2, run: () => { hit = 1; } }; await until(() => hit || !me.on, 60); L.sign = null; if (!hit) me.stop();
    if (!hit || !me.on) { L.busy = false; settle(L); return; }
    me.stop(); const D = L.s.desk; await Promise.race([g.hands?.do?.('use_at', { x: D.x, y: D.top, z: D.z }, { hand: 'pinch', via: 'index', times: 3, hold: 1.1, push: .015, palm: [-.3, -.9, .1], touch: () => K.cue('kiosk_tap', .35, D.x, D.z) }) ?? false, wait(6000)]).catch(() => false);
    if (K.closed) return; const n0 = g.npc?.life?.n?.displayName; speak(L.talk, n0 ? K.fill(K.tr(L.c.ok), { n: K.tr(n0) }) : K.tr('확인됐어요. 들어가세요'), 6); L.in = true; L.busy = false; K.cue('shop_chime', .3, D.x, D.z);
  }
  async function enter(L) {
    if (L.busy) return; L.busy = true; try { const m = await import(new URL(L.c.file, import.meta.url).href); if (K.closed) return; const h = await m.enter(K, { onExit: () => { settle(L); L.busy = false; }, onTote: () => setTimeout(() => { if (!K.closed) { g.hands?.carry?.('tote'); bag = true; } }, 300) }); if (h) return; L.busy = false; } catch (e) { console.warn('[places] seongsu-popups', e); L.busy = false; }
  }
  // the lamps of the shops come on at dusk, K.dark() only late at night
  const night = () => max(K.dark(), min(1, max(0, ((g.streamer?.mats?.shop?.emissiveIntensity ?? 0) - .3) / .6)));
  let bag = false, t = 0, own = false, dark = -1;
  function release() { const c = coll(); if (c?.outdoorVisitors === mine) delete c.outdoorVisitors; own = false; }
  return {
    lines, B, // for tests
    near(x, z, out) { if (rest && !g.st.seat) rest = null; if (rest) { out.push({ kind: 'place', d: 0, r: 1, low: -1, icon: '⏹️', label: '일어나기', run: () => rest?.stop() }); return; } if (!seat && !g.st.seat) { for (const q of seats) K.prompt(out, q); if (drink) K.prompt(out, drink); } for (const k in lines) { const L = lines[k]; if (L.sign) K.prompt(out, L.sign); if (!seat) { K.prompt(out, L.end); K.prompt(out, L.go); K.prompt(out, L.shut); } } },
    tick(dt) {
      if (cup > 1 && (cup -= dt) <= 1) { cup = 0; g.hands?.carry?.(bag ? 'tote' : null); }
      if (g.st.home?.active) { for (const n in lines) if (lines[n].talk.el) lines[n].talk.el.hidden = true; return; } const d = hypot(P.pos.x - mid.x, P.pos.z - mid.z), show = d < FAR; if (still.visible !== show) still.visible = glow.visible = show; if (!show) { if (own) release(); return; }
      const k = night(); if (Math.abs(k - dark) > .01) { dark = k; lit.emissiveIntensity = .1 + .8 * k; }
      if ((t -= dt) < 0) { t = .5; const c = coll(), want = d < NEAR + 40 && open(); if (c && want && (!c.outdoorVisitors || !c.outdoorVisitors.length)) c.outdoorVisitors = mine; own = c?.outdoorVisitors === mine; if (own && !want) release(); }
      for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; j.t -= dt; const r = j.ok(); if (r || j.t <= 0) { jobs.splice(i, 1); j.done(!!r); } }
      if (!own) return;
      for (const n in lines) { const L = lines[n]; bubble(L.talk, dt);
        for (const q of L.q) { if (q.out === 1) { if (walk(q, L.s.door, dt)) q.out = 2; } else if (q.out === 2) { if (walk(q, L.s.inn, dt)) { q.out = 3; q.y = -1e4; } } else if (!q.out) { if (q.y === -1e4 && K.away(L.s.door) > 25) { const p = L.s.slots[q.slot]; q.x = p.x; q.z = p.z; q.y = p.y; } if (q.y > -1e3 && walk(q, L.s.slots[min(q.slot, 6)], dt)) q.yaw = L.s.line + sin(q.p * 9) * .3; } } }
    },
    dispose() { release(); rest?.stop(); if (bag || cup) g.hands?.carry?.(null); seat?.stop(); for (const n in lines) lines[n].talk.el?.remove(); jobs.splice(0).forEach(j => j.done(false)); },
  };
}
