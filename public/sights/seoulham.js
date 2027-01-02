// Seoul Battleship Park (서울함공원) in Mangwon Hangang Park: three ships retired from the navy and the visitor centre, ./seoulham-ships.js.
// A visitor buys a ticket at the foot of the gangway and walks the open decks of the frigate. The rooms below are not built.
// Hours, closing days and fares: hangang.seoul.go.kr, page of the park, January 2025. The ticket desk is in the centre there; here it is at the gangway.
import { build, frigateSolids, boatSolids, centreSolids, FRIGATE, BOAT, CENTRE, QUAY, WATER, BOAT_UP, HOUSE_AT, STANDS } from './seoulham-ships.js';
import { boatGeo, boatMaterial, litAt } from '../traffic-ext/boat-geometry.js';
import { visitor } from '../lib/visitor.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, min, max } = Math;

// ---------------------------------------------------------------- rules, no game needed (tests/sights-seoulham.mjs)
/** closed on Mondays and on 1 January (the holidays of the lunar calendar are left out). day: 0 Sunday, month 1 to 12 */
export const closedOn = (day, month, date) => day === 1 || month === 1 && date === 1;
/** opening hours [from, to] by day and month */
export const hours = (day, month) => [10, month < 3 || month > 10 ? 18 : day === 0 || day === 6 ? 20 : 19];
export const openAt = (hour, day, month, date) => { const [a, b] = hours(day, month); return !closedOn(day, month, date) && hour >= a && hour < b; };
/** won. Six and under are free */
export const fare = age => (!(+age >= 0) || age == null || age >= 19 ? 3000 : age >= 13 ? 2000 : age >= 6 ? 1000 : 0);

const spot = ({ at: [x, z], way: [fx, fz] }, a, b) => [x + a * fz + b * fx, z - a * fx + b * fz];
const FINE = 260; // metres within which rails and thin bars are drawn
export function create(ctx) {
  const T = ctx.THREE, H = (x, z) => ctx.G().heightAt(x, z), foot = spot(FRIGATE, QUAY[1] + .8, QUAY[0]), ORG = CENTRE.at, bodies = [];
  let run = null, fine = true, mesh = null, mat = null, made = '', dead = false, paid = '', gate = null, open = null;
  const now = () => { const d = new Date(Date.now() + 324e5); return [ctx.hour, d.getUTCDay(), d.getUTCMonth() + 1, d.getUTCDate()]; }, today = () => new Date(Date.now() + 324e5).toISOString().slice(0, 10);
  const age = () => ctx.G().npc?.life?.n?.age;
  /** heights of the ground they stand on. The first terrain is coarse: the ships are set again when finer ground has come */
  function ground() {
    const B = [...STANDS, 6, -6].flatMap(z => [-1, 1].map(x => H(...spot(BOAT, x, z)))), C = []; for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) C.push(H(...spot(CENTRE, x * HOUSE_AT.x, z * HOUSE_AT.z)));
    return { water: WATER, boat: max(...B), boatLow: min(...B), centre: max(...C.slice(6), ...[-13, -5, 3, 11].map(z => H(...spot(CENTRE, HOUSE_AT.x + 3.4, z)))), low: min(...C, H(...spot(CENTRE, -8, -14))), shore: max(WATER + .3, H(...foot)) };
  }
  /** the ships without rails and thin bars first, then with all of them: the first run is drawn from afar and into the shadow map */
  function both(g) {
    const A = build(ORG, g, 1), B = build(ORG, g), o = A.p.length / 3, G = {}; for (const k of 'pncs') G[k] = A[k].concat(B[k]); G.i = A.i.concat(B.i.map(v => v + o));
    const geo = boatGeo(T, G); run = { coarse: [0, A.i.length], full: [A.i.length, B.i.length] }; geo.setDrawRange(...run.full); return geo;
  }
  function clear() { const r = solidsOf(); for (const b of bodies) r?.remove(b); bodies.length = 0; gate = null; if (mesh) { ctx.scene.remove(mesh); mesh.geometry.dispose(); mesh = null; } }
  function place() {
    const g = ground(), key = Object.values(g).map(v => v.toFixed(1)).join(); if (dead || key === made || !Object.values(g).every(Number.isFinite)) return; const reg = solidsOf(); if (!reg) return; clear(); made = key;
    mat ||= boatMaterial(T); mesh = new T.Mesh(both(g), mat); mesh.name = 'sight-seoulham'; mesh.position.set(ORG[0], 0, ORG[1]); mesh.castShadow = mesh.receiveShadow = true; mesh.updateMatrixWorld(); ctx.scene.add(mesh);
    { const geo = mesh.geometry; mesh.onBeforeShadow = () => geo.setDrawRange(...run.coarse); mesh.onAfterShadow = () => geo.setDrawRange(...(fine ? run.full : run.coarse)); mesh.onAfterShadow(); }
    const put = (parts, w, y, way = w.way, at = w.at) => { const b = reg.add(parts); reg.move(b, at[0], y, at[1], ...way); bodies.push(b); return b; }, S = frigateSolids(g.shore - WATER, false), [fx, fz] = FRIGATE.way;
    put(S.ship, FRIGATE, WATER); put(boatSolids(g.boat + BOAT_UP - g.boatLow), BOAT, g.boat + BOAT_UP); put(centreSolids(g.low - g.centre - 1), CENTRE, g.centre);
    // the gangway runs across the ship: ahead = to port
    gate = { shore: g.shore - WATER, at: spot(FRIGATE, 0, QUAY[0]), way: [fz, -fx], y: WATER, body: null, shut: null, put }; bar(true);
  }
  const allowed = () => open && paid === today();
  function bar(force) { const shut = !allowed(); if (!gate || !force && gate.shut === shut) return; const r = solidsOf(); if (gate.body) { r?.remove(gate.body); bodies.splice(bodies.indexOf(gate.body), 1); } gate.shut = shut; gate.body = gate.put(frigateSolids(gate.shore, shut).way, null, gate.y, gate.way, gate.at); }
  let pending = false;
  async function ticket(quote) {
    if (dead || pending) return;
    const [h, d, m, dd] = now(), [a, b] = hours(d, m);
    if (closedOn(d, m, dd)) return ctx.say('⚓ 서울함공원은 월요일과 1월 1일에 쉬어요.');
    if (!openAt(h, d, m, dd)) return ctx.say('⚓ 오늘 관람 시간은 {a}시부터 {b}시까지예요.', { a, b });
    const won = fare(age());
    if (won !== quote) return won ? ctx.say('다시 누르면 {n}원이 결제돼요', { n: won.toLocaleString('en-US') })
      : ctx.say('다시 누르면 무료로 입장해요');
    const day = today(), current = visitor(ctx);
    // The wallet may load after the visitor has gone, or after closing.
    // Revalidate when the money moves and admit just one pending purchase.
    const valid = () => !dead && current() && ctx.foot && paid !== day && today() === day &&
      openAt(...now()) && fare(age()) === won && hypot(ctx.P.x - desk.x, ctx.P.z - desk.z) <= desk.r;
    if (!valid()) return;
    pending = true;
    try {
      if (won && !await ctx.pay(won, null, null, valid)) return;
      paid = day;
    } finally { pending = false; }
    if (dead) return;
    const s = ctx.save('seoulham'); s.day = day; bar(); ctx.cue('note', .3);
    ctx.say('⚓ 표를 샀어요. 다리를 건너 호위함 갑판을 둘러보세요. 길이 102 m, 30년 동안 바다를 지킨 배예요.'); if (!s.first) { s.first = 1; ctx.xp(20, '서울함 갑판에 오르기'); } ctx.keep();
  }
  const [x, z] = spot(FRIGATE, 3, QUAY[0]);
  const deck = { x, z, r: 2, walkOnly: true };
  const desk = { kind: 'sight', placeId: 'seoulham', x: foot[0], z: foot[1], r: 4.5, icon: '⚓' };
  let shown;
  paid = ctx.save('seoulham').day || ''; open = openAt(...now()); place();
  return {
    animate: true,
    destination: () => allowed() ? deck : desk,
    near(x, z, list) {
      const d = hypot(x - foot[0], z - foot[1]);
      if (allowed() || !ctx.foot || d > desk.r) return;
      desk.d = d;
      // The hand prompt may outlive the half-second opening-hours poll.
      // An information button must never become consent to a paid ticket.
      const won = fare(age()), quote = open ? won : null;
      if (shown !== quote) { shown = quote; desk.run = () => ticket(quote); }
      desk.label = ctx.tr(open ? '서울함 관람 ({n}원)' : '서울함 관람 안내', { n: won.toLocaleString('en-US') });
      desk.name = ctx.tr('서울함공원');
      list.push(desk);
    },
    tick() {
      const P = ctx.G().st?.pos; if (P && mesh) { const d = hypot(P.x - ORG[0], P.z - ORG[1]); fine = d < (fine ? FINE + 20 : FINE); mesh.geometry.setDrawRange(...(fine ? run.full : run.coarse)); }
      if (mat) mat.userData.lit.value = litAt(ctx.G().env?.tod); },
    poll() { open = openAt(...now()); place(); bar(); },
    dispose() { dead = true; clear(); mat?.dispose(); mat = null; },
  };
}
