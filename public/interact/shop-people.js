// 가게 안 사람들: 손님과 직원을 거리 시민과 같은 모델(public/npc/npc.js guests 인스턴스)로 그린다.
//   손님과 직원은 이 동네 시민 명단(npc.pool)에서 온 실제 시민이다. 가까운 가게에서 일하던 직원은 잠깐 자리를 비워도 같은 지점을 맡고,
//   손님은 지금 시각의 일과(routines plan)가 밥, 카페, 여가인 사람을 더 자주 고른다. 말을 걸면 거리에서처럼 시민 대화 창이 열린다.
//   붐비는 정도는 업종별 시간대 곡선(city-interact.json crowd, 추정)을 따르고, 손님은 문으로 들어와 자리에 앉고, 음식을 받고, 계산하고 나간다.
//   머무는 시간은 실제(식사 30~60분)보다 짧게 줄였다(단순화: 가게 안에 몇 분 있는 동안 드나듦이 보이도록).
import { friends, seatedAt } from '../online/place.js';
import { createCrew, CREW } from './shop-crew.js'; // greeting, small work, browsing, the queue, talk at the tables
import { blocked } from './shop-floor.js';
import { gameDay } from '../lib/game-day.js';
import { canDraw } from '../people/switch.js';
const { sin, cos, atan2, hypot, min, max, floor, random, PI, abs, round } = Math;
const h32 = t => { let x = 2166136261; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619); return x >>> 0; };
const ang = a => atan2(sin(a), cos(a));
let FM = null;

const serverSpeed = 1.1, handover = 2.5, prep = 18;
function tableStop(tb) {
  const cx = tb.reduce((a, s) => a + s.x, 0) / tb.length;
  const cz = tb.reduce((a, s) => a + s.z, 0) / tb.length;
  return [cx + (cx >= 0 ? -1 : 1) * .98, cz, cx];
}

// Walk the unspent part of a route planned in this room. This keeps a
// server on the aisle through a quick trip outside, even around a corner.
function alongAisle(route, seconds = Infinity, speed = serverSpeed) {
  let { x, z, yaw } = route, travel = 0, k = 0;
  for (const [tx, tz] of route.points) {
    const dx = tx - x, dz = tz - z, dt = hypot(dx, dz) / speed;
    if (dt) yaw = atan2(dx, dz);
    if (travel + dt > seconds) {
      const u = (seconds - travel) / dt;
      x += dx * u; z += dz * u;
      break;
    }
    travel += dt; x = tx; z = tz; k++;
  }
  return { x, z, yaw, k, travel };
}

// A cook need not tie up the waiter. Between visits use the same priority
// as serverJob: finish a trip, serve ready dishes, then take new orders.
// Estimate unseen walks by direct distance, without running the indoor A*.
export function betweenVisits(rows, server, pass, clock) {
  const jobs = [...rows].filter(([,r]) => r.wait == null);
  let free = 0, { x, z } = server;
  while (jobs.length) {
    const busy = jobs.find(([g,r]) => g.bring || g.taking && r.cook == null);
    const dueAt = r => r.cook ?? r.arrive ?? 0;
    const job = busy || jobs.find(([,r]) => r.cook != null && r.cook <= free)
      || jobs.find(([,r]) => r.cook == null && dueAt(r) <= free)
      || jobs.reduce((a,b) => dueAt(a[1]) < dueAt(b[1]) ? a : b);
    const [g,r] = job, [sx,sz] = tableStop(g.tb);
    const take = r.cook == null, due = take ? g.takeBy : g.serveBy;
    if (dueAt(r) > free) { free = dueAt(r); [x,z] = pass; }
    if (busy && server.c) {
      // A route may still be loading at the door. Keep the starting point too.
      const points = server.wait > 0 ? [] : server.pts?.slice(server.k);
      r.route = { id:server.c.uuid, x, z, yaw:server.yaw, points };
    }
    // A partly walked order run cannot shorten the later trip from the kitchen.
    const route = busy && r.route?.points;
    const travel = route ? alongAisle(r.route).travel : hypot(sx - x, sz - z) / serverSpeed;
    const trip = busy && server.wait > 0 ? server.wait : travel + handover;
    // A live route or handover supersedes the previous estimate. Unstarted
    // trips keep their remaining time across several short visits.
    free += !route && due > clock + free ? min(trip, due - clock - free) : trip;
    x = sx; z = sz;
    if (take) { r.take = free; r.cook = free + prep; }
    else { r.wait = free; jobs.splice(jobs.indexOf(job),1); }
  }
}

// The indoor A* solver expects eight metres of padding. Mark it as wall in
// one pass and only test furniture inside the room. One grid per visit.
export function shopGrid(room, kind) {
  // At the widest table setting the chair centre is at 3.21 and the
  // fridge handle at 3.96. Put a column at 3.75 on the same 20 cm grid.
  const rest = kind === 'rest', C = .2, pad = 45;
  const x0 = -room.W / 2 - pad * C + (rest ? .05 : 0), z0 = -room.D / 2 - pad * C;
  const nx = Math.ceil(room.W / C) + 2 * pad + 1, nz = Math.ceil(room.D / C) + 2 * pad + 1;
  const blk = new Uint8Array(nx * nz).fill(1);
  for (let j = pad; j < nz - pad; j++) for (let i = pad; i < nx - pad; i++)
    blk[j * nx + i] = +blocked(room, x0 + i * C, z0 + j * C, .2);
  if (rest || kind === 'cafe') {
    const limit = rest ? .54 ** 2 : .32;
    for (const [x, z] of room.seats) {
      const ix = round((x - x0) / C), iz = round((z - z0) / C);
      for (let j = iz - 3; j <= iz + 3; j++) for (let i = ix - 3; i <= ix + 3; i++)
        if ((x0 + i * C - x) ** 2 + (z0 + j * C - z) ** 2 < limit) blk[j * nx + i] = 1;
    }
  }
  return { x0, z0, C, nx, nz, blk, kind: new Uint8Array(nx * nz), hgt: new Float32Array(nx * nz), dyn: [] };
}

// The tables free up before the party clears the only doorway. Wait for
// the departing diners, for at most the time needed to cross the room.
export function partyCanEnter(people, waited) {
  return waited > 10 || !people.some(p => p.st === 'out' && !p.q.held);
}

// Leave a pair of restaurant chairs on opposite sides. At a round table
// take the centre aisle when the two chairs turn through 90 degrees.
export function seatApproach(kind, seat, table, towardZ) {
  if (kind === 'rest') {
    const mate = table.find(s => s !== seat && s.z === seat.z);
    if (mate) return [seat.x < mate.x ? -.60 : .60, -.035 * cos(seat.yaw)];
  }
  if (kind === 'cafe') {
    // two on one sofa of an old tea room: each leaves by the own end
    const mate = table.find(s => s !== seat && s.z === seat.z && s.yaw === seat.yaw && abs(s.x - seat.x) < .8);
    if (mate && abs(cos(seat.yaw)) > .9) return [seat.x < mate.x ? -.60 : .60, 0];
  }
  if (seat.h > .6) return [-.54, .08];
  if (kind === 'cafe' && abs(cos(seat.yaw)) > .9) return [seat.x > 0 ? -.60 : .60, 0];
  return [0, towardZ < seat.z ? -.60 : .60];
}


function spoonShape(T,chop) {
  const xyz = [], ix = [];
  if (chop) {
    for (const side of [-1,1]) {
      const n = xyz.length/3;
      for (const [z,r,x] of [[-.065,.003,.006],[.146,.002,.0025]]) {
        for (let i=0;i<4;i++) xyz.push(side*x+(i<2?-r:r), i===0||i===3?-r:r, z);
      }
      for (let i=n;i<n+4;i++) {
        const j = i===n+3 ? n : i+1;
        ix.push(i,j,i+4,j,j+4,i+4);
      }
    }
  } else for (const [z,w,y,d=0] of [[-59,4,3],[-53,7,3],[-40,7,2],[60,4,1],[90,4,0],[98,10,0,3],
    [111,17,1,7],[125,19,1,8],[135,17,1,6],[143,10,1,3],[146,3,1]]) {
    const n = xyz.length/3;
    for (const x of [-w,0,w]) xyz.push(x*.001, (x?y:y-d)*.001, z*.001);
    if (n) for (const i of [n,n+1]) ix.push(i-3,i,i-2,i-2,i,i+1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(ix); g.computeVertexNormals();
  return g;
}

function elapsedAway(r, world, day, at, h) {
  const days = day === r.day ? 0 : (Date.parse(day) - Date.parse(r.day)) / 864e5;
  const hours = days * 24 + h - r.h;
  return r.world !== world || at < r.at || hours < 0 ? Infinity : max((at - r.at) / 1000, hours * 120);
}

// The next street roster must not turn a cashier into a passer-by on exit.
// This is queried on a roster change, even when no further shop is opened.
export function shopStaff(teams, world, h, at = Date.now()) {
  const day = gameDay(at), ids = new Set();
  for (const [id, r] of teams) {
    if (elapsedAway(r, world, day, at, h) >= r.until) teams.delete(id);
    else for (const [u] of r.staff) ids.add(u);
  }
  return ids;
}

export function shopPeople({ online, diners, teams, arrivalTime, now = Date.now, occupied, G, N, room, O, name, kind, sk, J, hourNow, T, fmt, THREE, LAYER, low, dayMul = 1, shop, admission }) {
  const C = J.crowd || {}, curve = C[sk] || C[kind] || C.def || [[0, 24, 0.3]], stayR = (C.stay || {})[sk] || (C.stay || {})[kind] || [120, 300];
  const ageW = (C.age || {})[sk] || (C.age || {})[kind];
  const party = (C.party || {})[sk] || (C.party || {})[kind] || [1];
  let clock = 0;
  const me = N.life?.n?.uuid, used = new Set(me ? [me] : []), out = [], P = [];
  // Reserve both IDs without renumbering the seeded cast for regulars.
  if (N.life?.n?.streetId) used.add(N.life.n.streetId);
  const pool = (N.pool?.(O.x, O.z) || N.citizens || []).filter(c => c && c.uuid);
  const ageOk = { ski: [6, 72], pc: [13, 45], pub: [20, 80], bank: [19, 90], cafe: [14, 85], kara: [14, 70], gym: [16, 75], hair: [6, 90] }[sk === 'pub' ? 'pub' : kind] || [4, 95];
  const hourAt = () => hourNow();
  // 지금 시각의 일과 한 칸: [시작, 끝, 활동, 장소 ...]. 밥, 카페, 여가 칸이면 가게에 올 만하다
  const planNow = (c, h) => (c.plan || []).find(b => h >= b[0] && h < b[1]);
  const fitW = (c, h) => {
    const a = +c.age || 40; if (a < ageOk[0] || a > ageOk[1]) return 0;
    const ag = ageW ? Math.exp(-(((a - ageW[0]) / ageW[1]) ** 2) / 2) + 0.08 : 1; // 업종별 손님 나이대 (crowd.age, 추정)
    const b = planNow(c, h); if (!b) return ag;
    const s = b.join(' ');
    if (/lunch|meal|dinner|cafe|social|leisure|errand|shop/.test(s)) return 3.2 * ag;
    if (/sleep|home_rest/.test(s)) return 0.15 * ag;
    if (/work|school|commute/.test(s)) return 0.5 * ag;
    return ag;
  };
  // 시민 고르기: 명단에서 무게(일과, 나이)대로. seed가 있으면 같은 사람이 나온다(직원)
  function pickCit(wf, seed) {
    if (!pool.length) return null;
    if (seed != null) { const n = pool.length, s = h32(seed); for (let i = 0; i < n; i++) { const c = pool[(s + i * 7919) % n]; if (!used.has(c.uuid) && wf(c) > 0) { used.add(c.uuid); return c; } } return null; }
    let best = null, bw = 0;
    for (let i = 0; i < 48; i++) { const c = pool[floor(random() * pool.length)]; if (used.has(c.uuid)) continue; const w = wf(c) * (0.3 + random()); if (w > bw) { bw = w; best = c; } }
    if (best) used.add(best.uuid); return best;
  }
  const shopTarget = {label:name}, activity = kind === 'cafe' ? 'cafe_break' : kind === 'rest' ? 'lunch_local' : 'errand_shop';
  // What a room serves at its tables: a ski house has a food court among other things. Its benches are for boots, not for meals.
  const serves = room.eats || kind, bench = s => !!room.bench?.has(s?.i), rider = kind === 'ski';
  let serial = 0;
  const mkQ = (c, extra) => ({ npc:c, target:shopTarget, spawnTag:name, activity:extra?.duty ? 'work_focus' : activity, guestScene:room.group.parent, inside: true, guestLayer:LAYER, id: c ? c.uuid : 'shop:' + name + ':' + serial++, age: +c?.age || 35, sex: c?.sex || (random() < 0.5 ? '여자' : '남자'), kid: (+c?.age || 35) < 13, x: 0, y: 0, z: 0, yaw: 0, mode: 'stand', p: random(), ...(rider && !extra?.duty && { sport: 'snow' }), ...extra });
  function add(c, o) { const p = { c, q: mkQ(c, o.q), x: o.x, z: o.z, yaw: o.yaw || 0, y0: o.y0 || 0, mode: o.mode || 'stand', an: o.an, role: o.role, st: o.st || 'idle', t: 0, ...o.p };
    // The crowd casts an outfit for this walk. Keep it through the
    // door without handing the room the street actor's pose or bags.
    if (p.arrival) {
      const { arch, hs0 } = p.arrival.a;
      p.q.streetLook = { arch, hs0 };
    }
    P.push(p); out.push(p.q); pose(p); return p;
  }

  let grid = null, NAV = null;
  async function route(sx, sz, tx, tz) {
    try { NAV ||= import(new URL('nav/nav.js', document.baseURI).href); const m = await NAV, r = await m.plan(G, sx, sz, tx, tz, { grid: grid ||= shopGrid(room, room.eats ? 'cafe' : kind), goalR: 8 }); const pts = r.pts.slice(1); pts.push([tx, tz]); return pts; } catch { return [[tx, tz]]; }
  }
  function go(p, tx, tz, then) {
    const tok = p.goT = {}; p.mode = 'walk'; p.pts = null; p.k = 0; p.then = then;
    const transfer = p.q.transfer;
    route(transfer?.x ?? p.x, transfer?.z ?? p.z, tx, tz).then(pts => {
      if (p.goT !== tok) return;
      p.pts = pts;
      if (p.walked > 0) {
        // Use the actual aisle for a walk begun while the street was
        // visible. Let step() run the arrival callback exactly once.
        const { x, z, yaw, k } = alongAisle({ x: p.x, z: p.z, yaw: p.yaw, points: pts }, p.walked, guestSpeed);
        p.x = x; p.z = z; p.yaw = yaw; p.k = min(k, pts.length - 1); p.walked = 0;
      }
    });
  }

  // 자리: 같은 탁자 자리끼리 묶는다(일행이 같은 탁자에 앉게)
  const seats = room.seats.map(([x, z, yaw, h], i) => ({ x, z, yaw, h, i, who: null, g: i, held: room.spare?.has(i) }));
  // Of the chairs before the mirrors of a hairdresser the last stays free for the player. The one between belongs to a customer of the room (interiors.js)
  { const c = kind === 'hair' ? seats.filter(s => s.h > .55) : []; if (c.length > 1) c.at(-1).held = true; }
  // Floor plans own dining assignments. Only older or non-dining rooms need proximity grouping.
  const tables = room.seatTables?.length === seats.length ? room.seatTables : null;
  const th = kind === 'cafe' ? 1.8 : 1.35;
  const root = tables ? i => tables[i] : i => seats[i].g === i ? i : (seats[i].g = root(seats[i].g));
  if (!tables) for (const a of seats) for (const b of seats) if (a.i < b.i && hypot(a.x - b.x, a.z - b.z) < th) seats[root(b.i)].g = root(a.i);
  const groups = new Map(); for (const s of seats) { const r = root(s.i); groups.get(r)?.push(s) || groups.set(r, [s]); }
  const tableOf = s => groups.get(root(s.i));
  const guestSpeed = .85;
  const door = room.door, inDoor = [door[0], door[1] - 0.3];
  // 좌석을 배정하는 손님과 같은 장부. 탭 직전 들어온 일행, 일어났다가 다시 앉은 경우를 구별한다.
  // A chair of a friend playing together (online/place.js) is taken too, and their table is left to them and the player.
  const busySeat = (x, z) => !!seatedAt(x, z, undefined, online);
  const mate = s => busySeat(s.x, s.z), ours = t => friends(online).length > 0 && t.some(s => s === mine?.seat || mate(s));
  const taken = (x, z) => busySeat(x, z) || seats.some(s => s.who && hypot(s.x - x, s.z - z) < 0.2) || P.some(p => p.mode !== 'sit' && hypot(p.x - x, p.z - z) < 0.35);
  const owner = N.life, sv = G.life?.state, world = G.manifest?.worldId;
  const key = me && sv && (kind === 'cafe' || kind === 'rest') && Number.isFinite(shop?.x) && Number.isFinite(shop?.z)
    ? JSON.stringify([world, me, sk, round(shop.x * 10), round(shop.z * 10), name]) : null;
  const same = () => key && sv === G.life?.state && world === G.manifest?.worldId && owner === N.life && owner.n?.uuid === me;
  const history = () => Array.isArray(sv.dining) ? sv.dining.filter(Array.isArray).slice(0, 4) : [];
  const visits = key && history().filter(r => r[0] === key);
  const last = visits?.[0];
  // Existing saves use coordinates. New shared visits also keep the two
  // chair indices, so a rearranged table can move without losing the pair.
  function rememberedSeat() {
    const [,x,z,yaw] = last;
    if (Number.isInteger(last[7]) && seats[last[7]]) return seats[last[7]];
    const exact = seats.find(s => s.x === x && s.z === z && s.yaw === yaw);
    if (exact || !tables) return exact;
    // Before the refit, solo visits stored only coordinates. Match an
    // authored chair at that storefront, never just the nearest stranger.
    const at = (a,b,r) => abs(x-a) < .001 && abs(z-b) < .001 && yaw === r;
    if (kind === 'cafe' && seats.length === 11) {
      for (const side of [-1,1]) for (const tx of [-2.6,2.6,2]) for (const tz of [-.6,2.2]) {
        if (at(tx+side*.85,tz,-side*PI/2))
          return seats[3 + (tz>0?4:0) + (tx>0?2:0) + (side>0?1:0)];
      }
    } else if (kind === 'rest' && seats.length === 28) {
      for (let i=0; i<24; i++) {
        const tx = (floor(i/4)%3-1)*2.75, side = i%4 < 2 ? -1 : 1;
        if (at(tx + (i%2 ? .35 : -.35), (i<12 ? -1.85 : 1) + .65*side, side>0 ? PI : 0)) return seats[i];
      }
    }
  }
  let familiar = last && rememberedSeat(), mine, porder = null;
  const previous = familiar;
  // One venue per address, even for two branches of the same cafe.
  // Like the indoor crowd, stays are in shortened seconds. During an
  // accelerated walk the street clock runs one hour per 120 seconds.
  const venue = diners && world && (kind === 'cafe' || kind === 'rest') && Number.isFinite(shop?.x) && Number.isFinite(shop?.z)
    ? JSON.stringify([world, sk, round(shop.x * 10), round(shop.z * 10), round(shop.signY ?? shop.floorY ?? 0), name]) : null;
  // A corner shop can have two ground-floor signs at different heights.
  const branch = diners && teams && world && Number.isFinite(shop?.x) && Number.isFinite(shop?.z)
    ? JSON.stringify([world, sk, shop.clockId ?? [name, round(shop.x * 10), round(shop.z * 10)], shop.groundFloor ? 'ground' : round(shop.floorY ?? shop.signY ?? 0)]) : null;
  let lastRoom, lastTeam, away = 0;
  if (diners && world) {
    const { at, h } = arrivalTime || {at: now(), h: hourAt()};
    const day = gameDay(at);
    for (const [id, r] of teams || []) {
      if (elapsedAway(r, world, day, at, h) >= r.until) teams.delete(id);
      else if (id === branch) lastTeam = r.staff;
    }
    for (const [id, r] of diners) {
      const age = elapsedAway(r, world, day, at, h);
      if (age >= r.until) {
        diners.delete(id);
      } else if (id === venue) {
        lastRoom = r; away = age;
      } else {
        for (const g of r.groups) if (age < g.left + g.wait)
          for (const [uuid] of g.people) used.add(uuid);
      }
    }
  }
  // Exclude the person at the door from the staff lottery. A shop that
  // cannot offer two seats leaves the walk available.
  const invite = !occupied && key && tables && admission !== null && N.takeCompanion?.(shop,true,admission);
  const peer = invite && !used.has(invite.uuid) ? invite : null;
  if (peer) used.add(peer.uuid);
  // A person followed through the glass already has an identity.
  // Take that place out of the cast before staffing the counter or
  // seating a party. Other shops cannot borrow this customer either.
  const arrivals = [];
  if ((CREW.has(kind) || venue && kind === 'rest') && !rider) {
    for (const v of N.scenes?.shoppers?.(shop) || []) {
      const id = v.a.npc.uuid;
      if (used.has(id) || N.hide?.has(id) || !N.crowd?.includes(v.a) || N.active?.some(a => a.npc?.uuid === id)) continue;
      if (v.state?.points) v.state = { ...v.state, ...alongAisle(v.state, max(0,v.away - (v.state.rise || 0)), guestSpeed) };
      used.add(id); arrivals.push(v);
    }
  }
  // The last party can finish eating before they reach the till.
  // If the room has expired or left the cache, its street walkers
  // still own their rows, all saved at the same closing time.
  if (!lastRoom && kind === 'rest') {
    const saved = arrivals.filter(v => v.state?.meal);
    if (saved.length) {
      lastRoom = { groups: saved.map(v => v.state.meal), arrival: 0 };
      away = saved[0].away;
    }
  }
  const returning = lastRoom && new Map();
  for (const v of N.scenes?.buying || []) if (v.who && v.a.ab && v.who === v.a.npc) used.add(v.who.uuid);
  if (branch || venue || CREW.has(kind) && !rider) {
    // The companion crossed the door. Other people still on the street
    // cannot also fill a shift or a chair inside.
    for (const a of N.active || []) if (a.npc) used.add(a.npc.uuid);
    for (const a of N.crowd || []) if (a.npc) used.add(a.npc.uuid);
    for (const uuid of N.hide || []) used.add(uuid);
    // If a staff member is now in the street, do not fill the shift by
    // pulling a customer out of an unfinished meal.
    if (lastRoom) for (const g of lastRoom.groups) {
      if (away >= g.wait + g.left) continue;
      for (const [id] of g.people) if (!used.has(id)) { returning.set(id, null); used.add(id); }
    }
  }
  // The receipt belongs to this pair at this shop. The chairs can be
  // occupied on a later visit without changing what they ate together.
  const shared = peer && visits.find(r => r.length === 8 && r[5] === peer.uuid &&
    Number.isInteger(r[6]) && Number.isInteger(r[7]) && r[6] !== r[7] && seats[r[6]] && seats[r[7]]);
  let guest, repeat = false;
  const together = s => guest && tableOf(s) === tableOf(guest.seat) && N.canContact?.(guest.c.uuid) !== false;
  function stand() {
    if (!mine) return;
    // Only interrupt work on this order. During cooking the server may
    // be serving a different party. Invalidate any outstanding route too.
    if (porder?.stage === 'taking' || porder?.stage === 'bringing') {
      server.goT = server.pts = server.then = server.after = null;
      server.mode = 'stand'; server.st = 'work'; server.wait = 0;
    }
    porder = null;
    mine.seat.who = null; mine = null;
    if (guest) { guest.q.table = null; guest.recallAt = -Infinity; }
  }
  function tableTalk(probe = false) {
    const sitting = mine, p = guest;
    if (!sitting || !same() || !together(sitting.seat) || !N.openDrawer) return;
    if (probe) return true; // The nearby prompt polls. Build the row only on tap.
    return ['💬 ' + fmt(tr(T.talkTo), {n:p.c.displayName}),null,() => {
      if (sitting === mine && p === guest && same() && together(sitting.seat)) N.openDrawer(p.c.uuid);
    }];
  }
  function sit(x, z) {
    const seat = seats.find(s => hypot(x - s.x, z - s.z) < 0.2);
    if (!seat || taken(seat.x, seat.z)) return false;
    stand(); mine = { seat }; seat.who = true; familiar = null;
    if (guest && !together(seat)) {
      // A different table declines the shared meal. The visitor stays a
      // normal customer. Do not move them or save a joint visit.
      guest.q.chat = false; guest.q.nod = 0;
      guest.st = 'eat'; guest.grp = {left:stayR[0],served:true,tb:tableOf(guest.seat)};
      guest = null; foodDirty = true;
    } else if (guest) {
      if (!guest.table && repeat && seat.i === shared[7]) guest.recallAt = clock;
      guest.q.table = guest.table ||= {again:repeat,last:typeof shared?.[4] === 'string' && shared[4]};
      guest.toward = max(-.62,min(.62,ang(atan2(seat.x-guest.x,seat.z-guest.z) - guest.seat.yaw)));
    }
    return true;
  }
  // 카페는 선불, 식당은 후불. 지불과 그 자리에 앉아 받은 서빙이 모두 확인된 주문만 남긴다.
  function ticket(dish) {
    if (!mine || !same()) return;
    const visit = mine, s = visit.seat;
    let paid = false, served = false;
    return step => {
      if ((paid && served) || !same()) return;
      if (step === 'paid') paid = true;
      if (step === 'served' && mine === visit) {
        served = true;
        if (together(s)) {
          // Recall the first shared dish only, even if a refill gets another ticket.
          if (guest.st === 'company' && dish && dish === guest.table.last && clock - guest.recallAt >= 1.6) guest.recallAt = clock;
          guest.table.served = dish; visit.peer = [guest.c.uuid, guest.seat.i, s.i]; guest.st = 'eat'; foodDirty = true;
        }
      }
      if (!paid || !served) return;
      const rows = history();
      visit.dish ||= dish; // Extra rice or drinks never replace the first main.
      const entry = [key, s.x, s.z, s.yaw, visit.dish || null];
      // Payment can follow standing up, or run after the room is gone.
      const peer = visit.peer;
      if (peer && N.canContact?.(peer[0]) !== false) entry.push(...peer);
      if (rows[0]?.length === entry.length && entry.every((v, i) => rows[0][i] === v)) return;
      // The latest usual and the last shared order can differ. Keep one
      // of each here, without making an older invitation look more recent.
      const keep = !entry[5] && rows.find(r => r[0] === key && r.length === 8);
      const rest = rows.filter(r => r[0] !== key || r === keep);
      if (rest.length === 4) rest.splice(rest[3] === keep ? 2 : 3, 1);
      sv.dining = [entry, ...rest];
      G.life.save?.();
    };
  }
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  function welcome() {
    if (!same()) return;
    const peer = guest?.c || (last?.[5] && N.canContact?.(last[5]) && N.who?.(last[5]));
    if (!guest && peer?.displayName && previous && !mine && taken(previous.x,previous.z))
      return fmt(tr(T.sharedBusy), {n:peer.displayName});
    if (!familiar || taken(familiar.x, familiar.z)) return;
    if (peer?.displayName) {
      const line = guest && !repeat ? T.savedSeat : T.sharedSeat;
      const side = familiar.x < door[0] - .5 ? T.seatLeft : familiar.x > door[0] + .5 ? T.seatRight : T.seatAhead;
      return fmt(tr(line), { n:peer.displayName }) + ' ' + tr(side);
    }
    return tr(familiar.x < door[0] - .5 ? T.oldSeatLeft : familiar.x > door[0] + .5 ? T.oldSeatRight : T.oldSeatAhead);
  }


  // 음식: 앉은 손님 앞 탁자에 그릇(식당), 잔(카페). 인스턴스 하나
  const dining = serves === 'rest' || serves === 'cafe', trays = dining ? room.trays?.(seats.length) : null;
  // Single instanced utensil mesh. +Z points from the grip to the tip.
  const sm = serves === 'rest' && trays?.bite(1) ? new THREE.InstancedMesh(
    spoonShape(THREE,trays.chop), FM ||= new THREE.MeshStandardMaterial({ side:THREE.DoubleSide, roughness:.38, color:0xc9ccd0 }), seats.length) : null;
  if (sm) { sm.name = 'dining-spoons'; sm.count = 0; sm.frustumCulled = false; sm.layers.set(LAYER); room.group.add(sm); }
  const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  let foodDirty = true, crew = null;
  // A close-up hand overrides the resting transform later in this frame.
  function place(grip, axis) {
    X.set(axis.z,0,-axis.x).normalize();
    Y.crossVectors(axis,X);
    sm.setMatrixAt(this.i, M4.makeBasis(X,Y,axis).setPosition(V.subVectors(grip,O)));
  }
  function drawSpoons() {
    if (!sm) return;
    let k = 0, dirty = false;
    for (const p of P) {
      const q = p.q;
      if (p.st !== 'eat' || p.mode !== 'sit' || !p.seat || bench(p.seat)) { q.spoon = null; continue; }
      const side = q.lk?.carry ? 1 : -1;
      const s = q.spoon ||= { place, rest:new THREE.Vector3(), since:clock };
      if (s.side !== side || s.ready !== trays.plated) {
        s.i = -1; s.side = side; s.ready = trays.plated;
        const fy = sin(p.seat.yaw), fz = cos(p.seat.yaw);
        const [x,d,y] = trays.bite(side);
        s.x=q.x+fy*d+fz*x; s.z=q.z+fz*d-fy*x; s.y=q.y+y;
        s.tableY=q.y+trays.tableHeight;
        s.rest.set(-fy*.22-side*fz,(y-.824)/.146,-fz*.22+side*fy).normalize();
      }
      if (!q.lk?._av || q.chat && !s.weight) {
        s.since = clock;
        // No new matrix or upload for an unchanged distant place setting.
        if (!s.weight && s.i === k) { k++; continue; }
      }
      dirty = true;
      s.i = k++;
      // Pick up on arrival; return the same way before the party leaves.
      const left = p.grp?.left ?? Infinity, t = min(clock-s.since,left);
      s.weight = min(1,t/.84);
      s.pick = max(0,min(1,(t-.84)/.28));
      if (s.pick < 1) s.eating = false;
      else if (!q.lean) s.eating = true;
      s.lift = s.eating ? Math.cbrt(q.lean/.16) * max(0,min(1,(left-1.1)*1.4)) : 0;
      s.place(V.set(s.x,s.y,s.z).addScaledVector(s.rest,-.146),s.rest);
    }
    sm.count = k;
    if (dirty) sm.instanceMatrix.needsUpdate = true;
  }
  // Nobody is seen while the people are put away (people/switch.js), so nobody can serve at the till either.
  const drawn = () => !!N.nearAv;
  // Guests lift the cup itself; the slow sine that bends them over it leads the hand.
  function placeCup(at, tilt) { trays.lift(this.seat, V.subVectors(at, O), tilt); }
  function sipping(p) {
    const q = p.q; if (kind !== 'cafe' || p.st !== 'eat' || p.mode !== 'sit' || !p.seat) { q.cup = null; return; }
    const s = p.seat, bar = s.x > room.W / 2 - .9, c = q.cup ||= { side: 'R', place: placeCup }; c.seat = s;
    c.x = q.x + sin(s.yaw) * (bar ? .45 : .54); c.z = q.z + cos(s.yaw) * (bar ? .45 : .54); c.y = O.y + (bar ? 1.077 : .827);
    const k = Math.cbrt(min(1, q.lean / .07)); c.near = min(1, k * 4); c.lift = max(0, min(1, (k - .3) / .5));
  }
  // What the hands of the staff are busy with.
  const taskOf = p => (p.role === 'cook' && p.mode === 'stand' && p.st === 'cook' ? 'prep' : p.role === 'server' && p.st === 'bring' ? (p.mode === 'walk' ? 'tray' : p.wait > 0 ? 'serve' : null) : null);
  function drawFood() {
    trays?.place(seats.filter(s => s.who?.st === 'eat' && s.who.mode === 'sit' && !bench(s)));
    foodDirty = false;
  }

  // 직원과 고정 손님(약국, 은행 ATM, 편의점 둘러보기, 헬스 러닝머신 등): buildInterior의 cast
  const JOB = { pharm: 'pharm', hosp: 'nurse', gym: 'trainer', bank: 'clerk', cloth: 'clerk', book: 'clerk', photo: 'clerk' }[kind] || 'staff'; // what they wear: people/street.js
  // Reserve returning workers before filling vacancies or casting customers.
  // A person actually on the street, at a table or invited in has priority.
  if (teams && diners && world) for (const { staff } of teams.values()) if (staff !== lastTeam) {
    for (const [id] of staff) used.add(id);
  }
  const working = p => p.staffPost && p.c && !p.q.held && !p.q.scared && !p.gone;
  const onDuty = new Map();
  const eligible = (slot, c) => {
    const a = +c.age || 40;
    return slot === 'server' ? a >= 19 && a <= 66 : a >= 20 && a <= 64;
  };
  if (lastTeam) {
    const posts = new Map(lastTeam);
    for (const c of pool) {
      const slot = posts.get(c.uuid);
      if (slot && !used.has(c.uuid) && eligible(slot, c)) {
        used.add(c.uuid); onDuty.set(slot, c);
        if (onDuty.size === posts.size) break;
      }
    }
  }
  const worker = slot => onDuty.get(slot) || pickCit(c => eligible(slot, c), (branch || name) + ':' + slot);
  const staffCol = parseInt(String(room.c1 || '#555555').slice(1), 16);
  room.cast.forEach((cs, i) => {
    const staff = cs.role !== 'cust'; if (!staff && cs.m !== 'sit' && CREW.has(kind)) return; // shop-crew.js sends its own customers
    const slot = staff ? cs.role + ':' + i : null;
    const c = staff ? worker(slot) : pickCit(c => fitW(c, hourAt()));
    const run = cs.m === 'run', sit = cs.m === 'sit' || cs.m === 'eat' || cs.m === 'type';
    add(c, { x: cs.x, z: cs.z, yaw: cs.yaw, y0: cs.y0, role: cs.role, mode: run ? 'walk' : sit ? 'sit' : 'stand', an: run ? 2 : cs.m === 'stand' && random() < 0.4 ? -1 : undefined, st: staff ? (cs.role === 'cook' ? 'cook' : 'work') : run ? 'run' : cs.path ? 'browse' : 'wait',
      q: staff ? { duty: cs.role === 'staff' ? JOB : cs.role, col: cs.role === 'cook' ? 0x34404a : staffCol } : {}, p: { staffPost: slot, base: cs.yaw, path: cs.path, ph: random() * 6.28 } });
  });
  // 식당 홀 직원: 주문 받고 음식 나르기 (배식 창구 앞에서 기다린다)
  const pass = kind === 'rest' ? [-1.4, -room.D / 2 + 2.15] : null;
  const server = pass && add(worker('server'), { x: pass[0], z: pass[1], yaw: 0, role: 'server', st: 'work', q: { duty: 'server', col: staffCol }, p: { staffPost: 'server', base: 0 } });

  // 손님 무리: 같은 탁자의 빈자리에 1~4명
  const occ = h => { for (const [a, b, v] of curve) if (h >= a && h < b) return min(0.95, v * dayMul); return 0; }; // dayMul: 요일 배율 (lib/shop-hours.js crowdDayMul)
  const pickN = () => { let r = random(), s = 0; for (let i = 0; i < party.length; i++) if ((s += party[i]) >= r) return i + 1; return 1; };
  function freeTable(n, initial) {
    const open = [...groups.values()].filter(t => !ours(t)), tbs = open.filter(t => t.every(s => !s.who && !s.held) && t.length >= n);
    const any = tbs.length ? tbs : open.filter(t => t.filter(s => !s.who).length >= n && t.length > 3);
    if (!any.length) return null;
    const i = floor(random() * any.length);
    // 입장 시에만 같은 조건의 다른 빈 탁자를 먼저 쓴다. 이후 들어오는 손님에게는 평범한 빈자리다.
    return initial && familiar && any[i].includes(familiar) ? any[(i + 1) % any.length] : any[i];
  }
  function seatParty(now) {
    const n = min(pickN(), cap - seated()), tb = freeTable(n, now) || freeTable(1, now); if (!tb) return 0;
    const free = tb.filter(s => !s.who && (!guest || s !== familiar)).slice(0, min(n, tb.length)), h = hourAt(), stay = stayR[0] + random() * (stayR[1] - stayR[0]);
    const grp = { left: stay * (now ? 0.25 + random() * 0.75 : 1), served: now && random() < 0.8, tb };
    free.forEach((s, i) => {
      const c = pickCit(c => fitW(c, h)); if (!c && pool.length) return;
      const p = add(c, { x: now ? s.x : inDoor[0], z: now ? s.z : inDoor[1], yaw: now ? s.yaw : PI, role: 'cust', mode: now ? 'sit' : 'stand', st: now ? (grp.served || !dining || bench(s) ? 'eat' : 'wait') : 'in', p: { seat: s, grp, delay: now ? 0 : i * 1.1 } });
      s.who = p;
    });
    lookAcross(free, now);
    foodDirty = true; return free.length;
  }
  function lookAcross(free, now) {
    // Only look toward an actual companion. The first add() already
    // called pose() before the second guest was assigned.
    for (let i = 0; i < free.length; i++) {
      const seat = free[i], p = seat.who, mate = free[i ^ 1] || free[0];
      if (!p || mate === seat || !mate.who) continue;
      p.glance = max(-.28, min(.28, ang(atan2(mate.x - seat.x, mate.z - seat.z) - seat.yaw)));
      if (now) pose(p);
    }
  }
  const cap = low ? 8 : 40, seated = () => P.filter(p => p.seat).length;
  let target = 0, arrT = 2 + random() * 4, tgtT = 0;
  const reTarget = () => { target = min(cap, round(seats.length * occ(hourAt()) * (0.75 + random() * 0.5))); }; // 폰은 앉은 손님 8명까지 (시민 한 명이 삼각형 수천 개)
  // Pause only the rendering. Keep IDs, chairs and the phase of a bite,
  // leaving meshes, conversations and player orders behind. No background timers.
  // The street owns the walker until they come out of the same door.
  // A seated visit borrows its existing row. No second saved party,
  // independent food timer, or reference to this room's meshes.
  const dinersAtDoor = kind === 'rest' ? arrivals : [];
  // A doorway can hide the short turn and rise too. The cue has
  // numbers only. Keep the chair until the feet leave it.
  function resumeTurn(p, cue, seconds) {
    const seat = seats[cue.chair];
    if (!seat || seat.held || seat.who && seat.who !== p) return;
    const r = p.q.transfer = { ...cue };
    const t = r.elapsed + .38*r.stand + (r.entering ? -seconds : seconds);
    r.elapsed = min(r.duration, max(0,t));
    r.stand = min(1, max(0,(t-r.duration)/.38));
    seat.who = p; p.mode = 'walk';
    seatStep(p,0,r);
    pose(p);
  }
  function reserveMeal(v) {
    const c = v.a.npc, s = v.state;
    const approach = s?.approach;
    if (s && !(approach && away < s.meal.arrive)) {
      if (s.meal && lastRoom?.groups.includes(s.meal) && away < s.meal.wait + s.meal.left) return;
      const elapsed = s.meal ? max(0, away - s.meal.wait - s.meal.left) : v.away;
      const till = room.counter, payment = s.st === 'pay' && till.length;
      const atTill = payment && elapsed >= s.toTill;
      const x = atTill ? till[0] : s.x, z = atTill ? till[1] : s.z;
      const p = add(c,{x,z,yaw:s.yaw,role:'cust',st:s.st,p:{arrival:v}});
      if (elapsed < s.rise) resumeTurn(p,s.cue,elapsed);
      // A saved aisle has already been walked for the time away.
      // Only advance a new leg, e.g. when payment finished outside.
      if (payment && elapsed < s.toTill + s.pause) {
        if (!s.points) p.walked = max(0, elapsed - (s.rise || 0));
        checkout(p, till, s.pause - max(0,elapsed - s.toTill), atTill);
      } else {
        if (payment || !s.points) p.walked = max(0, elapsed - s.toTill - s.pause - (!payment && s.rise || 0));
        checkout(p);
      }
      return;
    }
    if (seated() >= cap) return;
    const ok = seat => seat && !seat.held && !taken(seat.x,seat.z) && !ours(tableOf(seat)) && (!guest || seat !== familiar);
    const prior = seats[approach?.chair], seat = ok(prior) ? prior : freeTable(1,true)?.find(ok);
    if (!seat) return;
    const left = s?.meal.left ?? stayR[0] + random() * (stayR[1] - stayR[0]);
    const grp = { tb:tableOf(seat), left };
    const start = approach?.points ? alongAisle(approach,away,guestSpeed) : approach;
    seat.who = add(c, { x:start?.x ?? inDoor[0],z:start?.z ?? inDoor[1],yaw:start?.yaw ?? PI,role:'cust',st:'in',
      p:{ seat,grp,arrival:v,walked:approach?.points || approach?.cue ? 0 : v.away } });
    if (approach?.cue && seat === prior) resumeTurn(seat.who,approach.cue,away);
  }
  function timeToSeat(p) {
    const r = p.q.transfer || changeSeat(p,p.seat,true,inDoor[1]);
    const points = p.pts?.slice(p.k) || [[r.x,r.z]];
    const walk = p.q.transfer ? 0 : alongAisle({x:p.x,z:p.z,points},Infinity,guestSpeed).travel;
    return walk + .38*r.stand + r.elapsed;
  }
  function saveMeal(p, row) {
    const { arrival, x, z, yaw, st, seat } = p;
    if (!row && st !== 'pay' && st !== 'out') return;
    const till = room.counter, pay = (row || st === 'pay') && till.length;
    const points = p.pts?.slice(p.k);
    const cue = p.q.transfer && { ...p.q.transfer };
    const approach = row?.arrive ? {x,z,yaw,points,chair:seat.i,cue} : null;
    const up = row && changeSeat(p,seat,false,(pay ? till : inDoor)[1]);
    const rise = cue && !cue.entering && cue.stand < 1 ? cue.duration - cue.elapsed + .38*(1-cue.stand) : 0;
    const route = up ? {x:up.x,z:up.z,yaw:seat.yaw} : rise ? {x:cue.x,z:cue.z,yaw,points,rise,cue} : {x,z,yaw,points};
    const distance = (a,b) => hypot(a[0]-b[0],a[1]-b[1])/guestSpeed;
    const from = [route.x,route.z], travel = route.points ? alongAisle(route,Infinity,guestSpeed).travel : null;
    const toTill = pay ? rise + (travel ?? distance(from,till)) : 0;
    const pause = pay ? (p.wait > 0 ? p.wait : 4.5) : 0;
    const exit = pay ? distance(till,inDoor) : rise + (travel ?? distance(from,inDoor));
    if (row) row.street = true;
    arrival.leave(clock,{ ready:0,...route,meal:row,approach,toTill,pause,st:pay?'pay':'out' },
      (row ? row.left + row.wait : 0) + toTill + pause + exit);
  }
  let departed = false;
  function depart() {
    if (departed || shut || N.guests !== out || world !== G.manifest?.worldId) return;
    departed = true;
    N.scenes?.passShopTime?.(clock);
    crew.depart();
    for (const v of dinersAtDoor) v.leave(clock,{ready:0},0);
    // Keep only IDs for a short return, using this room's existing stay window.
    // Remembering a counter must never evict a table with an order in progress.
    if (branch && pool.length) {
      const staff = [];
      for (const p of P) if (working(p)) staff.push([p.c.uuid, p.staffPost]);
      teams.delete(branch);
      if (staff.length) {
        const at = now();
        teams.set(branch, { world, at, h: hourAt(), day: gameDay(at), until: stayR[1], staff });
        if (teams.size > 16) teams.delete(teams.keys().next().value);
      }
    }
    if (!venue || !pool.length && !dinersAtDoor.length) return;
    const rows = new Map();
    for (const p of P) {
      const g = p.grp;
      if (!g || !p.c || !p.seat || p.q.held || p.q.scared) continue;
      const walking = p.arrival && p.st === 'in';
      if (!walking && (p.mode !== 'sit' || p.st !== 'wait' && p.st !== 'eat')) continue;
      if (!rows.has(g)) {
        // The cook keeps working. Estimate an unseen table run from
        // the existing staff speed and handover time, in service order.
        const cook = g.ready ? 0 : g.orderT > 0 ? g.orderT : null;
        const arrive = walking ? timeToSeat(p) : 0;
        const wait = p.st === 'eat' || bench(p.seat) ? arrive : !server ? arrive + max(0, 20 - (g.w || 0)) : null;
        const left = wait == null ? max(g.left, stayR[0] * .6) : g.left;
        rows.set(g, { people: [], left, wait, cook, arrive, elapsed: (g.elapsed || 0) + clock });
      }
      rows.get(g).people.push([p.c.uuid, p.seat.i, p.ph]);
    }
    const groups = [...rows.values()];
    if (server) betweenVisits(rows, server, pass, clock);
    if (dinersAtDoor.length) for (const p of P) if (p.arrival) saveMeal(p,rows.get(p.grp));
    const at = now(), day = gameDay(at);
    const until = max(stayR[1], ...groups.map(g => g.left + g.wait));
    diners.delete(venue);
    diners.set(venue, { world, at, h: hourAt(), until, day, groups, arrival: arrT });
    if (diners.size > 16) diners.delete(diners.keys().next().value);
  }
  function resume() {
    for (const id of returning.keys()) used.delete(id);
    for (const c of pool) if (returning.has(c.uuid)) returning.set(c.uuid, c);
    for (const row of lastRoom.groups) {
      const arrival = row.street && dinersAtDoor.find(v => v.state?.meal === row && v.a.npc.uuid === row.people[0][0]);
      if (row.street && (!arrival || away < row.arrive)) continue;
      const left = row.left - max(0, away - row.wait);
      if (left <= 0) continue;
      const served = away >= row.wait;
      const free = [], group = { left, served, elapsed: row.elapsed + away };
      if (!served) {
        if (!server) group.w = 20 - (row.wait - away);
        else {
          group.serveBy = row.wait - away;
          if (row.take > away) group.takeBy = row.take - away;
          else {
            group.taking = 1;
            if (row.cook <= away) group.ready = 1;
            else group.orderT = row.cook - away;
          }
        }
      }
      for (const [uuid, index, ph] of row.people) {
        const c = arrival ? arrival.a.npc : returning.get(uuid), s = seats[index];
        if (!c || !s || !arrival && used.has(uuid) || s.held || taken(s.x,s.z) || seated() >= cap) continue;
        const tb = tableOf(s);
        if (ours(tb) || group.tb && group.tb !== tb) continue;
        group.tb = tb;
        used.add(uuid); free.push(s);
        s.who = add(c, { x:s.x, z:s.z, yaw:s.yaw, role:'cust', mode:'sit', st:served ? 'eat' : 'wait', p:{seat:s,grp:group,ph,arrival} });
      }
      lookAcross(free, true);
      if (!free.length) continue;
      foodDirty = true;
      const end = row.take ?? row.wait;
      if (row.route && end > away && server?.c?.uuid === row.route.id)
        serveTable(group, row.route, end - away);
    }
    arrT = lastRoom.arrival - away;
  }
  // The roster can finish loading after the player has already sat down.
  // Claim the live chair before assigning a companion or a lunch party.
  if (occupied && !occupied.lean) sit(occupied.x - O.x, occupied.z - O.z);
  reTarget();
  if (lastRoom) resume();
  // One ordinary customer slot and one empty table.
  function findPair() {
    const empty = [...groups.values()].filter(t => t.length >= 2 && t.every(s => !taken(s.x,s.z)));
    const distance = s => hypot(s.x-door[0],s.z-door[1]);
    const pair = shared && seats[shared[7]];
    const seat = [pair, familiar].find(s => s && empty.includes(tableOf(s))) ||
      empty.flat().sort((a,b) => distance(a) - distance(b))[0];
    if (!seat) return;
    const sides = tableOf(seat).filter(s => s !== seat);
    const prior = seat === pair && sides.find(s => s.i === shared[6]);
    const other = prior || sides.sort((a,b) => hypot(a.x-seat.x,a.z-seat.z) - hypot(b.x-seat.x,b.z-seat.z))[0];
    return { seat, other, again:!!prior };
  }
  if (peer && target < seats.length && seated() < cap) {
    const pair = findPair();
    if (pair && N.takeCompanion(shop,false,admission)?.uuid === peer.uuid) {
      repeat = pair.again; familiar = pair.seat;
      const s = pair.other;
      guest = s.who = add(peer, {x:s.x,z:s.z,yaw:s.yaw,role:'cust',mode:'sit',st:'company',p:{seat:s,recallAt:-Infinity,bitePhase:0,focus:0}});
    }
  }
  for (const v of dinersAtDoor) reserveMeal(v);
  for (let guard = 0; seated() < target && guard < 20; guard++) {
    if (lastRoom && arrT > 0) break;
    if (!seatParty(true)) break;
    if (lastRoom) arrT += 5 + random() * 9;
  }

  // 걷기와 자세
  // A companion keeps the chair fixed. Finish a bite before answering
  // and let the gaze return to the bowl before starting another one.
  function companion(p, dt) {
    const q = p.q, s = q.spoon, t = clock - p.recallAt;
    // Near the ends of the cycle the cup lean is under .002 rad or the
    // spoon has barely left the bowl. A new conversation can still start.
    const phase = p.bitePhase, edge = kind === 'cafe' ? .52 : .13;
    const busy = phase > edge && phase < PI - edge || s?.weight && s.pick < 1;
    q.chat = !!(!busy && q.table && (t < 1.6 || N.talkingTo === p.c.uuid) && same());
    p.focus += (+q.chat - p.focus) * min(1,dt*5);
    q.nod = q.chat && t > .42 && t < 1.2 ? .82 * sin(PI*(t-.42)/.78)**2 : 0;
    if (p.focus > .025) p.bitePhase = 0;
    else if (p.st === 'eat' && (!sm || !q.lk?._av || s?.pick === 1 || phase))
      p.bitePhase = (phase + dt * (kind === 'cafe' ? .7 : 1.5)) % (2*PI);
    return Math.pow(max(0,sin(p.bitePhase)),6);
  }
  function pose(p, dt = 0) {
    const q = p.q; q.x = O.x + p.x; q.z = O.z + p.z; q.y = O.y + (p.mode === 'sit' ? 0 : p.y0 || 0); q.yaw = p.yaw;
    const walking = p.mode === 'walk' && (p.pts || p.st === 'run');
    q.mode = p.mode === 'sit' ? 'sit' : walking ? 'walk' : 'stand';
    q.an = p.an; q.lean = q.hdY = 0;
    if (p.mode === 'sit') q.seatHeight = p.seat?.h ?? (kind === 'hair' ? .61 : .45);
    if (p.mode === 'sit' && p.seat) {
      const boots = bench(p.seat); if (dining && !boots) q.tableYaw = p.seat.yaw;
      // 먹기: 몇 초마다 그릇 쪽으로 몸을 숙였다 편다(한 입). 카페는 잔을 들 때처럼 얕게. 발은 의자에 두고 한 입 사이에만 일행을 슬쩍 본다
      const ph = p.ph ?? (p.ph = random() * 6.28);
      const elapsed = clock + (p.grp?.elapsed || 0);
      const bite = p === guest ? companion(p,dt)
        : p.st === 'eat' ? Math.pow(max(0, sin(elapsed * (kind === 'cafe' ? 0.7 : 1.5) + ph)), 6) : 0;
      q.lean = boots ? .34 * min(1, max(0, sin(clock * .24 + ph) * 3 - .9)) + .02 * sin(clock * 2.1 + ph) : bite * (serves === 'cafe' ? 0.07 : serves === 'rest' ? 0.16 : 0.05); // bent over the buckles, then up again
      const look = sin(elapsed * .31 + ph * 3);
      const calm = p.satAt == null ? 1 : min(1, (clock - p.satAt) * 2);
      q.lean *= calm;
      q.hdY = calm * (p.glance ? p.glance * (.5 + .5 * look) : .08 * look) * (1 - bite);
      if (p === guest && p.focus) q.hdY += p.focus * (p.toward * (.9 + .09*look) - q.hdY);
    }
    if (q.transfer) {
      q.mode = 'stand';
      q.tableYaw = p.yaw + q.transfer.rest * (1 - q.transfer.turn);
      q.seatHeight = q.transfer.height;
      q.lean = q.transfer.lean;
      q.hdY = q.transfer.look * (1 - q.transfer.turn);
    }
    // Hands stay free on duty. Acknowledge the order once, bow further to serve.
    if (q.duty) {
      q.an = undefined;
      const cue = p.mode !== 'stand' ? null : p.wait > 0 && (p.st === 'take' || p.st === 'bring')
        ? p.st : p.talkT > 0 ? 'reply' : null;
      if (cue !== p.cue) { p.cue = cue; p.cueAt = clock; }
      const serve = cue === 'bring';
      const t = (clock - p.cueAt - (cue === 'take' ? .16 : 0)) / (serve ? 1.16 : .76);
      const pulse = cue && t > 0 && t < 1 ? sin(PI * t) ** 2 : 0;
      q.lean = pulse * (serve ? .11 : .035);
      q.nod = pulse * (serve ? .38 : .78);
    } else if (p.mode === 'stand' && p.wait > 0 && p.st === 'pay') q.an = -1;
    q.task = p.task || (q.duty ? taskOf(p) : null); sipping(p); crew?.extra(p);
  }
  function changeSeat(p, seat, entering, towardZ) {
    const [dx, dz] = bench(seat) ? [.56 * sin(seat.yaw), .56 * cos(seat.yaw)] : seatApproach(serves, seat, tableOf(seat), towardZ);
    const initial = entering ? seat.yaw : p.q.yaw;
    const sweep = ang(atan2(dx, dz) - initial), duration = max(.55, abs(sweep) * .44);
    // A hidden rig can keep its turn cue. A seat object would keep
    // the occupant, the room and its entire scene alive through seat.who.
    return { chair: seat.i, height: seat.h, entering, x: seat.x+dx, z: seat.z+dz, dx, dz, initial, sweep, duration,
      rest: ang(seat.yaw - initial), lean: p.q.lean, initialLean: p.q.lean, look: p.q.hdY,
      elapsed: entering ? duration : 0, stand: +entering, turn: +entering,
      sitting: !entering, standing: true, arc: 0 };
  }
  // Reuse the standing turn cue. The feet settle before the next step.
  function align(p, r, arc, dt) {
    if (abs(arc) < .02) { r.arc = 0; return false; }
    const step = max(-3.5 * dt, min(3.5 * dt, arc));
    p.yaw += step;
    r.arc = arc - step;
    return true;
  }
  // Move in reverse on arrival. Turn in the chair, then shift weight
  // onto the feet over the same .38 s used by the crowd's seated blend.
  function seatStep(p, dt, r) {
    if (r.entering) {
      if (r.stand === 1 && align(p, r, ang(r.initial + r.sweep - p.yaw), dt)) return;
      r.sitting = true;
      if (r.stand) r.stand = max(0, r.stand - dt/.38);
      else r.elapsed = max(0, r.elapsed - dt);
    } else {
      r.elapsed = min(r.duration, r.elapsed + dt);
      r.sitting = r.elapsed < r.duration;
      if (!r.sitting) r.stand = min(1, r.stand + dt/.38);
    }
    const u = r.elapsed / r.duration, v = r.stand, w = v*v*(3-2*v);
    r.turn = u*u*(3-2*u);
    const shift = .06*r.turn + .94*w*w;
    const seat = seats[r.chair];
    p.x = seat.x + r.dx*shift;
    p.z = seat.z + r.dz*shift;
    p.yaw = r.initial + r.sweep*r.turn;
    r.lean = r.initialLean*(1-r.turn) + .06*r.turn*(1-w) + .08*sin(PI*v);
    if (r.entering && !r.elapsed) { p.q.transfer = null; p.satAt = clock; occupy(p); }
    if (!r.entering && v === 1) seat.who = null;
  }
  function occupy(p) {
    p.x = p.seat.x; p.z = p.seat.z; p.yaw = p.seat.yaw;
    p.mode = 'sit'; p.st = dining && !bench(p.seat) ? 'wait' : 'eat'; foodDirty = true;
  }
  function step(p, dt) {
    const r = p.q.transfer;
    if (r && (r.entering || r.stand < 1)) return seatStep(p, dt, r);
    if (!p.pts) return false;
    const last = p.k >= p.pts.length - 1, Tg = p.pts[min(p.k, p.pts.length - 1)], dx = Tg[0] - p.x, dz = Tg[1] - p.z, d = hypot(dx, dz);
    if (d < (last && dining && p.st === 'in' ? .005 : .08)) {
      if (!last) { p.k++; return false; }
      p.pts = null; p.q.transfer = null; p.mode = 'stand';
      const f = p.then; p.then = null; f?.(); return true;
    }
    const arc = ang(atan2(dx, dz) - p.yaw), limit = 3.5 * dt;
    if (r) {
      if (align(p, r, arc, dt)) return;
      p.q.transfer = null;
    }
    const sp = (p.role === 'server' ? serverSpeed : guestSpeed) * dt, m = min(sp, d); p.x += dx / d * m; p.z += dz / d * m;
    for (const o of P) if (o.q.held && o !== p) { // round somebody who lies on the floor or fights, where the furniture leaves room
      const x = o.x - p.x, z = o.z - p.z, r = hypot(x, z); if (r > 1.05 || x * dx + z * dz < -.3 * d) continue; const k = (x * dz - z * dx >= 0 ? -1.4 : 1.4) * sp / d, u = p.x + dz * k, w = p.z - dx * k; if (!blocked(room, u, w, .2)) { p.x = u; p.z = w; }
    }
    const turn = arc * min(1, dt * 8);
    p.yaw += dining && p.role === 'cust' ? max(-limit, min(limit, turn)) : turn;
    return false;
  }
  function leave(p) {
    const s = p.seat; p.st = 'out'; p.mode = 'stand';
    const pay = p.payer && !CREW.has(kind) && room.counter.length ? [room.counter[0], room.counter[1]] : null;
    if (s) {
      if (dining) { p.q.transfer = changeSeat(p, s, false, (pay || inDoor)[1]); p.yaw = p.q.yaw; }
      else s.who = null;
      p.seat = null; foodDirty = true;
    }
    checkout(p, pay);
  }
  function checkout(p, pay, wait, arrived = false) {
    const toDoor = () => { p.st = 'out'; go(p, inDoor[0], inDoor[1], () => { p.gone = true; }); };
    if (!pay) return toDoor();
    p.st = 'pay';
    const settle = () => { p.wait = wait ?? 3 + random() * 3; p.after = toDoor; };
    if (arrived) settle();
    else go(p, pay[0], pay[1], settle);
  }
  // 플레이어 주문: 직원이 자리로 와서 받고(take), 조리(cook) 뒤 가져온다(bring). 직원이 없는 가게면 false (부른 쪽이 잠시 뒤 처리)
  function orderFor(x, z, cb) {
    if (!server) return false;
    let best = seats[0], bd = 1e9; for (const s of seats) { const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
    const tb = tableOf(best), cx = tb.reduce((a, s) => a + s.x, 0) / tb.length, cz = tb.reduce((a, s) => a + s.z, 0) / tb.length;
    if (porder) { const prev = porder.cb, sameTable = tb === porder.tb; porder.cb = () => { prev(); cb(sameTable); }; return true; } // 더 시키면 같이 가져온다
    porder = { tb, cx, cz, stage: 'take', cb }; return true;
  }
  function goTable(p, cx, cz, after) { const sx = cx + (cx >= 0 ? -1 : 1) * 0.98; go(p, sx, cz, () => { p.yaw = atan2(cx - sx, 0); p.wait = 2.5 + random() * 1.5; p.after = after; }); }
  // 홀 직원 일: 플레이어 주문 먼저, 주문을 기다리는 탁자 -> 주문 받기, 준비된 탁자 -> 음식 나르기, 없으면 창구 앞
  function serverJob() {
    const p = server; if (!p || p.mode === 'walk' || p.wait > 0) return;
    if (porder && porder.stage === 'take') { porder.stage = 'taking'; p.st = 'take'; const o = porder; goTable(p, o.cx, o.cz, () => { o.stage = 'cook'; o.t = 14 + random() * 10; }); return; }
    if (porder && porder.stage === 'ready') { porder.stage = 'bringing'; p.st = 'bring'; const o = porder; goTable(p, o.cx, o.cz, () => { porder = null; o.cb(); }); return; }
    const wait = P.filter(q => q.st === 'wait' && q.mode === 'sit' && q.seat && !q.grp.taking);
    const ready = P.filter(q => q.st === 'wait' && q.grp.ready && !q.grp.bring);
    const g = ready[0]?.grp || wait[0]?.grp;
    if (!g) { if (hypot(p.x - pass[0], p.z - pass[1]) > 0.3) { p.st = 'work'; go(p, pass[0], pass[1], () => { p.yaw = PI; p.wait = 2; }); } return; }
    serveTable(g);
  }
  function serveTable(g, route, remaining) {
    const p = server, [sx, cz, cx] = tableStop(g.tb);
    const bring = !!g.ready; if (bring) g.bring = 1; else g.taking = 1;
    p.st = bring ? 'bring' : 'take';
    const arrive = () => {
      p.yaw = atan2(cx - sx, 0);
      p.wait = route ? handover : handover + random() * 2;
      p.after = () => {
        if (bring) {
          for (const q of P) if (q.grp === g) q.st = 'eat';
          foodDirty = true;
          g.left = max(g.left, stayR[0] * .6);
        } else g.orderT = prep + random() * 15;
      };
    };
    if (!route) return go(p, sx, cz, arrive);
    if (!route.points) {
      p.x = route.x; p.z = route.z; p.yaw = route.yaw;
      pose(p);
      return go(p, sx, cz, arrive);
    }
    const { x, z, yaw, k } = alongAisle(route, away);
    p.x = x; p.z = z; p.yaw = yaw;
    if (k === route.points.length) { arrive(); p.wait = remaining; }
    else { p.mode = 'walk'; p.pts = route.points; p.k = k; p.then = arrive; }
    pose(p);
  }


  // The hairdresser comes to the player's chair and stands behind it to one side. working: hands at the hair. null: back to the old place
  let dresser = null;
  function attend(seat, working = false) {
    if (!seat) { const p = dresser?.p, h = dresser?.home; dresser = null; if (p) { p.task = p.handAt = null; go(p, h[0], h[1], () => { p.base = p.yaw = h[2]; }); } return; }
    if (dresser) { dresser.working = working; return; }
    const p = P.filter(p => p.role === 'staff' && p !== crew.keeper && p.st === 'work').sort((a, b) => hypot(a.x - seat.x, a.z - seat.z) - hypot(b.x - seat.x, b.z - seat.z))[0]; if (!p) return;
    const fx = sin(seat.yaw), fz = cos(seat.yaw), x = seat.x - fx * .4 + fz * .4, z = seat.z - fz * .4 - fx * .4;
    dresser = { p, working, seat, home: [p.x, p.z, p.base] }; const d = dresser; go(p, x, z, () => { p.base = p.yaw = atan2(seat.x + fx * .1 - p.x, seat.z + fz * .1 - p.z); d.there = true; });
  }
  let own = null; const pairUp = () => { // the hairdresser who already works on somebody
    if (kind === 'hair') for (const c of P) if (c.role === 'cust' && c.mode === 'sit' && !c.seat) { const p = P.find(p => p.role === 'staff' && p !== crew.keeper && hypot(p.x - c.x, p.z - c.z) < 1); if (p) return { p, seat: { x: c.x, z: c.z, h: .61 } }; } return {};
  };
  function dressing({ p, seat, there = true, working = true }) { // one hand moves about the head
    const t = clock * 2.6; if (!there) return; p.task = 'hand'; const k = working ? 1 : .35;
    p.handAt = { x: O.x + seat.x + sin(t * .7) * .1 * k + (p.x - seat.x) * .1, y: O.y + seat.h + .77 + sin(t * 1.7) * .06 * k, z: O.z + seat.z + cos(t) * .09 * k + (p.z - seat.z) * .1 };
  }

  // Every device seats its own guests, so a friend may sit down where somebody sits here: that party goes to a free table at once.
  let lookT = 0;
  function makeWay(s) {
    const own = q => q.who && q.who !== true && q.who !== guest && q.who.mode === 'sit' && !q.who.q.transfer && !q.who.q.held, party = tableOf(s).filter(own); if (!own(s)) return;
    const to = [...groups.values()].find(t => t.length >= party.length && !ours(t) && t.every(q => !q.who && !q.held)); if (!to) return party.forEach(q => leave(q.who)); // full house: they get up and go
    const people = party.map(q => { const p = q.who; q.who = null; return p; });
    people.forEach((p, i) => { const q = to[i]; q.who = p; p.seat = q; p.x = q.x; p.z = q.z; p.yaw = q.yaw; p.glance = 0; if (p.grp) p.grp.tb = to; }); foodDirty = true;
  }
  function update(dt, lx, lz) {
    if ((lookT -= dt) <= 0) {
      lookT = .5;
      if (friends(online).length) {
        // The room can finish loading after someone else has sat down.
        // Move the invitation, never a meal or the player.
        if (guest && familiar && !mine && !guest.table && !guest.q.held && (mate(familiar) || mate(guest.seat))) {
          const pair = findPair();
          if (pair) {
            guest.seat.who = null;
            const s = pair.other;
            s.who = guest; guest.seat = s; guest.x = s.x; guest.z = s.z; guest.yaw = s.yaw;
            familiar = pair.seat; repeat = pair.again;
          }
        }
        for (const s of seats) if (s.who && s.who !== true && mate(s)) makeWay(s);
      }
    }
    if (dresser) dressing(dresser); own ??= pairUp(); if (own.p && dresser?.p !== own.p && own.p.mode === 'stand') dressing({ ...own, working: sin(clock * .5) > -.6 });
    clock += dt; crew.update(dt, lx, lz); if (said) { const on = clock < said.end; said.p.q.murmur = on ? '.' : ''; if (!on) said = null; }
    if (porder?.stage === 'cook' && (porder.t -= dt) <= 0) porder.stage = 'ready';
    if ((tgtT -= dt) <= 0) { tgtT = 20; reTarget(); }
    if ((arrT -= dt) <= 0 && (!dining || partyCanEnter(P, -arrT))) {
      arrT = 5 + random() * 9;
      if (seated() < target) seatParty(false);
    }
    const groupsSeen = new Set();
    for (const p of P) {
      if (p.q.held) { p.hold ||= [p.x, p.z, p.yaw]; [p.x, p.z, p.yaw] = p.hold; if (p.q.mode === 'walk') p.q.mode = 'stand'; continue; } p.hold = null; // hit or fighting: npc/room-reacts.js
      if (p.q.scared && p.role === 'cust' && p.seat && p.mode === 'sit' && p !== guest) { p.q.scared = false; leave(p); } // they have seen enough
      if (p.delay > 0) { p.delay -= dt; if (p.delay > 0) { p.q.y = -1e4; continue; } }
      if (p.st === 'in' && !p.goT && !p.q.transfer) {
        if (dining) {
          const r = changeSeat(p, p.seat, true, inDoor[1]);
          go(p, r.x, r.z, () => { p.q.transfer = r; p.mode = 'walk'; });
        } else go(p, p.seat.x - .05*sin(p.seat.yaw), p.seat.z, () => occupy(p));
      }
      if (p.mode === 'walk') step(p, dt);
      else if (p.wait > 0) { if ((p.wait -= dt) <= 0) { const f = p.after; p.after = null; f?.(); } }
      // 고정 역할 움직임
      if (p.path && p.mode !== 'walk') { // 편의점 진열대 사이를 오가며 가끔 멈춰 본다
        const [ax, az, bx, bz] = p.path, L = hypot(bx - ax, bz - az), cyc = (clock * 0.45 + p.ph * 3) % (2 * L + 6), s = cyc < L ? cyc : cyc < L + 3 ? L : cyc < 2 * L + 3 ? 2 * L + 3 - cyc : 0, mv = cyc < L || (cyc > L + 3 && cyc < 2 * L + 3);
        p.x = ax + (bx - ax) * s / L; p.z = az + (bz - az) * s / L; if (mv) { p.yaw = atan2((bx - ax) * (cyc < L ? 1 : -1), (bz - az) * (cyc < L ? 1 : -1)); }
        pose(p); p.q.mode = mv ? 'walk' : 'stand'; continue;
      }
      if (p === crew.keeper) { pose(p, dt); continue; } // shop-crew.js
      if ((p.st === 'work' || p.st === 'cook') && p.mode !== 'walk' && p.role !== 'server') { // 직원은 가까이 온 손님(플레이어) 쪽으로 몸을 돌린다. 요리사는 화구를 오간다
        if (p.st === 'cook') { if ((p.t -= dt) <= 0) { p.t = 6 + random() * 8; p.tx = (room.stove?.[0] ?? -3.3) + floor(random() * 3) * (room.stove?.[1] ?? 0.9); } p.x += max(-dt * 0.6, min(dt * 0.6, (p.tx ?? p.x) - p.x)); pose(p); p.q.mode = abs((p.tx ?? p.x) - p.x) > 0.02 ? 'walk' : 'stand'; continue; }
        const want = p.task === 'hand' ? p.base : hypot(lx - p.x, lz - p.z) < 5 ? atan2(lx - p.x, lz - p.z) : p.base + sin(clock * 0.3 + p.ph) * 0.4;
        const d = max(-1.2, min(1.2, ang(want - p.base))); p.yaw += ang(p.base + d - p.yaw) * min(1, dt * 3);
      }
      if (p.talkT > 0 && p.mode === 'stand') { p.talkT -= dt; p.yaw += ang(atan2(lx - p.x, lz - p.z) - p.yaw) * min(1, dt * 5); }
      // 앉은 손님: 음식 기다리기, 먹기, 무리가 함께 일어나기
      if (p.seat && p.mode === 'sit' && p.grp && !groupsSeen.has(p.grp)) {
        const g = p.grp; groupsSeen.add(g);
        if (g.orderT > 0 && (g.orderT -= dt) <= 0) g.ready = 1;
        if (!server && p.st === 'wait' && (g.w = (g.w || 0) + dt) > 20) { for (const q of P) if (q.grp === g) q.st = 'eat'; foodDirty = true; }
        if (P.some(q => q.grp === g && q.st === 'eat') && (g.left -= dt) <= 0 && !P.some(q => q.grp === g && q.mode !== 'sit') && !(N.talkingTo && P.some(q => q.grp === g && q.c?.uuid === N.talkingTo))) { let first = true; for (const q of P) if (q.grp === g && q.seat) { q.payer = first; first = false; leave(q); } }
      }
      pose(p, dt);
    }
    if (mirror) { seenBy.length = 0; for (const p of P) if (p.c) seenBy.push(p.c.uuid); mirror.step(seenBy); }
    serverJob();
    for (let i = P.length - 1; i >= 0; i--) if (P[i].gone) { const p = P[i]; P.splice(i, 1); out.splice(out.indexOf(p.q), 1); if (p.c && !p.arrival) used.delete(p.c.uuid); }
    if (foodDirty) drawFood();
    drawSpoons();
  }

  let said = null; // one bubble at a time: { p, text, end }
  const say = (p, text, sec = 2.2) => { said = { p, text, end: clock + sec }; };
  crew = createCrew({ room, kind, O, P, J, T, tr, add, go, say, low, inDoor, arrivals, alongAisle, guestSpeed, occ: () => occ(hourAt()),
    pickCustomer: () => pickCit(c => fitW(c, hourAt())) || (pool.length ? false : null) });

  // E 후보: 가까운 사람에게 말 걸기 (시민 대화 창, 직원도 실제 시민)
  function near(lx, lz, list) {
    let best = null, bd = 1.25;
    for (const p of P) { if (!p.c || p.delay > 0) continue; const d = hypot(lx - p.x, lz - p.z); if (d < bd) { bd = d; best = p; } }
    if (!best || guest && familiar && hypot(lx-familiar.x,lz-familiar.z) < 1.1 && !taken(familiar.x,familiar.z)) return;
    const p = best;
    list.push({ kind: 'talk', d: bd, r: 1.25, icon: '💬', label: fmt(T.talkTo, { n: p.c.displayName || p.c.name || '' }), run: () => { p.talkT = 6; N.openDrawer?.(p.c.uuid); } });
  }
  // 이름표: 가장 가까운 사람(3m 안) 머리 위에 이름, 나이, 지금 하는 일
  const tag = document.createElement('div'); tag.className = 'ci-tag'; document.body.appendChild(tag);
  const V2 = new THREE.Vector3();
  function label(cam, lx, lz) {
    let best = null, bd = 3.2;
    for (const p of P) { if (!p.c || p.delay > 0) continue; const d = hypot(lx - p.x, lz - p.z); if (d < bd) { bd = d; best = p; } }
    // 빈자리 표시도 기존 이름표 한 장만 잠시 빌려 쓴다. 가까운 대화나 카메라 뒤 좌석은 가리지 않는다.
    if (familiar?.who) familiar = null;
    if (familiar && clock < 7 && cam && !N.open && bd > 1.25 && same() && !taken(familiar.x, familiar.z)) {
      V2.set(O.x + familiar.x, O.y + room.seats[familiar.i][3] + .04, O.z + familiar.z).project(cam);
      if (abs(V2.z) < 1 && abs(V2.x) < .88 && abs(V2.y) < .86) return showTag('↓');
    }
    tag.classList?.toggle('ci-say', !!said);
    if (said && cam && !N.open) { // what somebody says goes before the names
      const q = said.p.q; V2.set(q.x, q.y + 1.95, q.z).project(cam); if (abs(V2.z) > 1) { tag.style.display = 'none'; return; }
      const half = min(150, .39 * innerWidth, said.text.length * 7 + 20), side = max(0, 1 - 2 * (half + 6) / innerWidth); V2.x = max(-side, min(side, V2.x)); V2.y = max(-.5, min(.78, V2.y)); return showTag(said.text);
    }
    if (!best || !cam || N.open || N.room?.says(best.q) || crew.cmd || crew.F && drawn() && hypot(lx - crew.F.x, lz - crew.F.z) < 1) { tag.style.display = 'none'; return; }
    const p = best, k = { eat: { cafe: 'drink', pc: 'game', book: 'read', rest: 'eat' }[bench(p.seat) ? '' : serves] || 'wait', wait: serves === 'rest' ? 'waitFood' : 'wait', work: 'work', cook: 'cook', take: 'take', bring: 'bring', pay: 'pay', out: 'out', in: 'in', browse: 'browse', queue: 'queue', run: 'run' }[p.st] || 'wait';
    V2.set(p.q.x, p.q.y + (p.mode === 'sit' ? 1.45 : 1.95) * (p.q.kid ? 0.78 : 1), p.q.z).project(cam);
    if (abs(V2.z) > 1 || abs(V2.x) > 0.95 || abs(V2.y) > 0.95) { tag.style.display = 'none'; return; }
    { const en = globalThis.__i18n?.on; showTag(fmt(en ? '{n}, {a}, {s}' : T.tagF, { n: en ? tr(p.c.displayName || '') : p.c.displayName || '', a: +p.c.age || '', s: tr((T.tagS || {})[k] || '') })); } // 17차: 틀 '{n}, {a}세, {s}'는 자리 키라 통째로 옮겨지지 않는다 (en.json 값과 같은 영어 틀)
  }
  function showTag(text) {
    tag.textContent = text;
    tag.style.display = 'block'; tag.style.left = ((V2.x * 0.5 + 0.5) * innerWidth | 0) + 'px'; tag.style.top = ((-V2.y * 0.5 + 0.5) * innerHeight | 0) + 'px';
  }

  // Whoever stands in front of a wall of mirror shows in it (public/people/mirror.js), the player too.
  let mirror = null, shut = false; const seenBy = [];
  if (room.mirror && canDraw()) import('../people/mirror.js').then(m => m.createMirror({ axis: room.mirror.axis, plane: (room.mirror.axis ? O.z : O.x) + room.mirror.at, player: () => G.scene?.getObjectByName('seoul-quaternius-avatar') })).then(m => { if (shut) m.dispose(); else mirror = m; }).catch(e => console.warn('mirror', e));

  N.guests = out; N.guestOnly = true;
  return {
    update, near, label, orderFor, sit, stand, taken, attend, ticket, welcome, tableTalk, depart,
    reserveStaff(ids) {
      for (const p of P) if (working(p)) ids.add(p.c.uuid);
    },
    occupiedChair: i => seats[i].who?.mode === 'sit' || mate(seats[i]),
    usual: () => mine && same() ? last?.[4] : null,
    seatLabel: (x, z) => familiar && !familiar.who && x === familiar.x && z === familiar.z && same() ? tr(guest ? T.sitWith : T.sitAgain) : T.sitIn,
    crew, get live() { return !!crew.keeper && !crew.keeper.q.held && drawn(); }, thank() { const c = crew.keeper || P.find(p => p.role === 'staff' && p.c); if (c) { c.talkT = 3; } }, // 계산대 직원이 플레이어 쪽을 본다
    info: () => ({ o: [O.x, O.y, O.z], n: P.length, seated: seated(), target, seats: seats.length, staff: P.filter(p => p.role !== 'cust').map(p => p.c?.displayName), list: P.map(p => [p.c?.displayName, p.c?.age, p.role, p.st, p.mode, +p.x.toFixed(2), +p.z.toFixed(2)]) }),
    dispose() { shut = true; mirror?.dispose(); mirror = null; stand(); if (N.guests === out) N.guests = []; N.guestOnly = false; tag.remove(); trays?.dispose(); if (sm) { room.group.remove(sm); sm.dispose(); sm.geometry.dispose(); } /* 재질은 다음 가게에서 다시 쓴다 (셰이더 다시 컴파일 안 함) */ },
  };
}
