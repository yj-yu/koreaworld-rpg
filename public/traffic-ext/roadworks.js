// [BLDG-B] Regional road works (out of the bundle, loaded by src/traffic/index.js once traffic-ext/freight.js knows the construction sites).
// Near some construction sites (public/data/site-veh dump-truck spots = OSM landuse=construction, scripts/bake-site-vehicles.mjs) the
// kerb lane of the nearest regional arterial (c 2 to 4, 2 lanes or more, the carriageway on the site's side) is closed for a stretch:
//   cones taper in over TAPER m, run along the lane line for WORK m and taper out over TAPER_OUT m; an arrow board and a flagger in a
//   hi-vis vest stand inside the closed lane, facing the traffic, and ([BLDG-A] V55) a small tracked excavator (about 1.5 x 3.4 m, plain
//   yellow and dark grey, no marks) digs in the middle of the closed lane EXC_AT m into the works (all one merged mesh, one draw call).
// Traffic merges: a car in the closed lane moves one lane in from MERGE_AHEAD m before the taper (signal, then a gap, the usual lane
// change), slows to the work-zone speed, and if it found no gap it stops at the taper and waits; the first car behind it in the open
// lane leaves it a gap (zipper merge). Trucks, buses and freight that keep to the kerb lane come back to it after the works.
// Generic and estimated: which sites have works (SHARE of them), the hours (HOURS, daytime off-peak), the lengths and the speed are
// guesses, not road-works permits or traffic data.
import { restDay, wetWx, heatStop } from './freight.js';
import { createSchoolCam } from './school-cam.js';
import { roadVehicle } from '../lib/road-vehicle.js';
export const SHARE = 0.45, HOURS = [9, 17], SITE_R = 250, NEAR = 900, FAR = 1300;
export const EXC_AT = 28, TAPER = 30, WORK = 50, TAPER_OUT = 15, MERGE_AHEAD = 150, VZ = 8.3, STOP_IN = 4, RUN_IN = 90, RUN_OUT = 45;
export const MIN_EDGE = RUN_IN + TAPER + WORK + TAPER_OUT + RUN_OUT;
const rh = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// a site has works today: SHARE of the sites (hashed from the position at 10 m, so it stays put)
export const siteWorks = (x, z, share = SHARE) => rh(Math.round(x / 10), Math.round(z / 10)) < share;
// winter: road digging is put off while the ground is frozen and the asphalt patch cannot be laid (road works standard specification: no
// asphalt paving at 5 C or below; Seoul bans road excavation from December to February, urgent works aside). Here: while the normal daily
// mean temperature at the player's place (weather.normalDays, stations blended by position and altitude) is under COLD_MEAN, only
// WINTER_SHARE of the sites keep works (urgent ones). Seoul about late November to early March, Busan January, Jeju never. ESTIMATED
export const COLD_MEAN = 5, WINTER_SHARE = 0.1;
export const winterCut = (W = globalThis.__game?.weather, t = Date.now()) => { const d = W?.normalDays?.(t, 1)?.[0]; return !!d && (d.lo + d.hi) / 2 < COLD_MEAN; };
export const workHours = h => h >= HOURS[0] && h < HOURS[1];
// works go on only on working days, and not in rain or snow (asphalt is not laid in rain, road works standard specifications; digging
// in the wet is put off): Sundays and public holidays off (freight.js restDay, Saturday works on), and with the weather mode rain or snow
// (live or chosen) no new closures are set out. ESTIMATED: some urgent works do run on holidays and in light rain
export const worksDay = (rest = restDay(), m = globalThis.__game?.weather?.mode) => !rest && !wetWx(m);
// 연말연시 음주운전 특별단속 검문(경찰청 2026-11-30 발표: 12월 1일 ~ 1월 31일, 매주 금요일 전국 동시 단속, 시도경찰청 주 2회 이상 일제 단속,
//   위키트리 2026-11-30, 12-05). 여기서는 그 기간 수요일, 금요일 밤 CHK_H(22시 ~ 다음날 2시, 새벽은 전날 밤으로 셈)에 플레이어 둘레
//   CHK_R m 안 간선(c 2~3, 2차로 이상) 한 곳에 검문소: 바깥 차로를 라바콘으로 막고(공사와 같은 차선 줄임), 순찰차와 형광 조끼 경찰관이 선다.
//   열린 차로의 차는 경찰관 앞에서 CHK_STOP초 서서 감지기 검사를 받고 간다. 요일, 시간, 자리, 서는 시간은 추정(단속 장소는 공개하지 않음).
//   단속 밤 다음날 아침 출근길 CHK_AM(6.5~8.5시, 목요일과 토요일)에도 숙취 운전 검문(같은 발표: 출근길, 점심시간에도 단속; 시간은 추정).
//   요일을 고정한 점검(__game.weekday)에서는 __game.chk가 참일 때만
export const CHK_H = [22, 26], CHK_AM = [6.5, 8.5], CHK_R = [250, 700], CHK_STOP = 3, CHK_AT = 2;
export function checkpointOn(h, t = Date.now(), g = globalThis.__game) {
  if (!Number.isFinite(h)) return false;
  const x = h < 6 ? h + 24 : h, am = h >= CHK_AM[0] && h < CHK_AM[1];
  if ((x < CHK_H[0] || x >= CHK_H[1]) && !am) return false;
  if (Number.isInteger(g?.weekday)) return !!g.chk;
  const d = new Date(t + 9 * 36e5 - (h < 6 ? 864e5 : 0)), m = d.getUTCMonth() + 1, wd = d.getUTCDay();
  return (m === 12 || m === 1) && (am ? wd === 4 || wd === 6 : wd === 3 || wd === 5);
}
// 그날 밤 검문 자리 고르기: 가까운 간선 가운데 (자리 50 m 칸, 날짜) 해시가 가장 작은 곳(같은 밤에는 같은 곳)
// 플레이어가 차로 검문을 지날 때: 경찰관 CHK_ME m 안에서 1.5초 서면 감지기 검사 통과 알림(가게에서 술을 마신 뒤 interact/city-interact.js
//   J.dui.ms 안이면 감지기가 울렸다는 알림, __game.drankRecent), 서지 않고 CHK_FAST m/s 넘게 지나치면 주의 알림(차마다 한 번)
export const CHK_ME = 5, CHK_FAST = 6;
export const CHK_MSG = { ok: '🚓 음주 감지기 검사: 이상 없음. 안전 운전하세요', dui: '🚓 음주 감지기가 울렸어요. 술 마신 뒤 운전은 단속 대상이에요(0.03% 넘으면 면허 정지). 차를 두고 대리운전이나 택시를 부르세요', skip: '🚓 음주 검문을 서지 않고 지나쳤어요. 경찰관 앞에서는 멈추세요' };
export const chkNight = (t = Date.now(), h = 23) => Math.floor((t + 9 * 36e5 - (h < 6 ? 864e5 : 0)) / 864e5);

// zone along a chain of length L (chain metres, see chainAt) centred near s: [s0 taper start, s1 closed, s2 works end, s3 taper out end]; null if it does not fit
// (RUN_IN m after the chain start, so a car coming onto the chain in the kerb lane has room to merge, and RUN_OUT m before its end so
// turning cars can still reach the kerb lane)
export function zoneSpan(L, s) {
  const len = TAPER + WORK + TAPER_OUT, lo = RUN_IN, hi = L - RUN_OUT - len;
  if (hi < lo) return null;
  const s0 = Math.max(lo, Math.min(hi, s - TAPER - WORK / 2));
  return [s0, s0 + TAPER, s0 + TAPER + WORK, s0 + len];
}

// the lane a car on edge e at s wants, given the lane it would want without the works
export function wantLane(z, s, want) {
  return want === z.lane && s > z.s0 - MERGE_AHEAD && s < z.s3 ? z.lane - 1 : want;
}

// speed cap on a zone edge: work-zone speed from 30 m before the taper to its end (eased in at 1.5 m/s2); a car still in the closed lane
// stops STOP_IN m into the taper (front bumper); hl = half the car length
export function zoneSpeed(z, s, lane, hl, sp) {
  const a = z.s0 - 30;
  if (s < z.s3 + hl) sp = Math.min(sp, s >= a ? VZ : Math.sqrt(VZ * VZ + 3 * (a - s)));
  if (lane === z.lane && s < z.s1) sp = Math.min(sp, Math.sqrt(3 * Math.max(0, z.s0 + STOP_IN - s - hl)));
  return sp;
}

// ---- geometry: cone, arrow board, flagger, excavator (vertex colours) ----
function builder() {
  const P = [], N = [], C = [];
  const tri = (a, b, c, col) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); C.push(col[0], col[1], col[2]); }
  };
  const quad = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
  // T: local -> world (x right, y up, z forward; yaw turns forward toward (sin, cos))
  const mk = (ox, oy, oz, yaw) => { const s = Math.sin(yaw), c = Math.cos(yaw); return (x, y, z) => [ox + x * c + z * s, oy + y, oz - x * s + z * c]; };
  // axis-aligned box in local space
  const box = (T, x0, y0, z0, x1, y1, z1, col) => {
    const v = (x, y, z) => T(x, y, z);
    quad(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1), col); quad(v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0), col);
    quad(v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1), col); quad(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0), col);
    quad(v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0), v(x0, y1, z0), col);
  };
  // frustum around the local y axis, k sides
  const frustum = (T, y0, r0, y1, r1, col, k = 8) => {
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2, b = ((i + 1) / k) * Math.PI * 2;
      const p = (r, y, t) => T(Math.cos(t) * r, y, Math.sin(t) * r);
      if (r1 > 0) quad(p(r0, y0, b), p(r0, y0, a), p(r1, y1, a), p(r1, y1, b), col); else tri(p(r0, y0, b), p(r0, y0, a), T(0, y1, 0), col);
    }
  };
  return { P, N, C, box, frustum, mk, quad };
}
// [BLDG-A] V55 excavator colours: EXC body yellow (distinct from the board's YEL so tests can find it), GLASS cab windows
export const EXC = [0.93, 0.62, 0.06], EXC_DARK = [0.16, 0.16, 0.17], GLASS = [0.18, 0.24, 0.3];
export const GLOW_DAY = 0.15, GLOW_DUSK = 0.6;
const ORANGE = [1, 0.36, 0.05], WHITE = [0.95, 0.95, 0.95], DARK = [0.1, 0.1, 0.11], VEST = [0.78, 1, 0.12], YEL = [1, 0.8, 0.1], SKIN = [0.85, 0.66, 0.52], NAVY = [0.13, 0.16, 0.25], RED = [1, 0.12, 0.08];
export function cone(G, x, y, z) {
  const T = G.mk(x, y, z, 0);
  G.box(T, -0.19, 0, -0.19, 0.19, 0.03, 0.19, DARK);
  G.frustum(T, 0.03, 0.15, 0.3, 0.105, ORANGE); G.frustum(T, 0.3, 0.105, 0.42, 0.08, WHITE); G.frustum(T, 0.42, 0.08, 0.68, 0.02, ORANGE);
}
// arrow board on a stand, facing yaw (toward oncoming traffic); the chevrons point to the open lane (side -1 left, +1 right as seen by drivers)
export function arrowBoard(G, x, y, z, yaw, side) {
  const T = G.mk(x, y, z, yaw);
  G.box(T, -0.05, 0, -0.05, 0.05, 1.3, 0.05, DARK); G.box(T, -0.6, 0, -0.3, 0.6, 0.06, 0.3, DARK);
  G.box(T, -0.8, 1.3, -0.04, 0.8, 2.2, 0.04, DARK);
  // drivers face the board (looking along -forward): their right is the board's local -x
  const d = -side;
  for (let k = 0; k < 3; k++) {
    const cx = (-0.45 + k * 0.45) * d, t = 0.07;
    // chevron: two slanted bars meeting at the tip (x = cx + 0.18 d)
    const a = [cx - 0.12 * d, 1.92], tip = [cx + 0.15 * d, 1.75], b = [cx - 0.12 * d, 1.58];
    for (const [p, q] of [[a, tip], [tip, b]]) {
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = -dy / l * t, ny = dx / l * t;
      G.quad(T(p[0] - nx, p[1] - ny, 0.05), T(q[0] - nx, q[1] - ny, 0.05), T(q[0] + nx, q[1] + ny, 0.05), T(p[0] + nx, p[1] + ny, 0.05), YEL);
    }
  }
}
// flagger: helmet, hi-vis vest, the arm toward the open lane raised with a red baton (side as for the arrow board)
// Seen from far away only: within npc/role-people.js IN m the same citizen avatar as the street crowd stands here instead
export function flagger(G, x, y, z, yaw, side, hat = WHITE) {
  const T = G.mk(x, y, z, yaw), d = -side;
  G.box(T, -0.17, 0, -0.1, -0.03, 0.85, 0.1, NAVY); G.box(T, 0.03, 0, -0.1, 0.17, 0.85, 0.1, NAVY);
  G.box(T, -0.22, 0.85, -0.13, 0.22, 1.45, 0.13, VEST); G.box(T, -0.22, 1.12, -0.135, 0.22, 1.17, 0.135, WHITE);
  G.box(T, -0.1, 1.45, -0.1, 0.1, 1.68, 0.11, SKIN); G.box(T, -0.13, 1.66, -0.13, 0.13, 1.78, 0.13, hat);
  // arm down (other side), arm out and up holding the baton
  G.box(T, -0.3 * d - 0.04, 0.9, -0.05, -0.3 * d + 0.04, 1.42, 0.05, VEST);
  const sx = 0.26 * d, ex = 0.62 * d;
  G.box(T, Math.min(sx, ex), 1.34, -0.05, Math.max(sx, ex), 1.42, 0.05, VEST);
  G.box(T, ex - 0.03, 1.38, -0.03, ex + 0.03, 1.95, 0.03, RED);
}

// [BLDG-A] V55 small tracked excavator facing yaw (its arm reaches forward, local +z): two tracks 1.5 m across, a turning house with
//   counterweight and a cab on the left, a boom and arm over the right front down to a bucket on the road. Footprint x -0.75..0.75,
//   z -0.95..2.45 (local), 2.25 m tall at the cab roof. Generic: plain yellow, dark grey, no marks.
export function excavator(G, x, y, z, yaw) {
  const T = G.mk(x, y, z, yaw);
  // beam between local points p and q in the x = cx plane, w wide (x), t thick
  const beam = (cx, p, q, w, t, col) => {
    const dy = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dy, dz) || 1, ny = -dz / l * t / 2, nz = dy / l * t / 2, x0 = cx - w / 2, x1 = cx + w / 2;
    const c = [[p[0] - ny, p[1] - nz], [q[0] - ny, q[1] - nz], [q[0] + ny, q[1] + nz], [p[0] + ny, p[1] + nz]];
    const v = (xx, k) => T(xx, c[k][0], c[k][1]);
    G.quad(v(x1, 0), v(x1, 1), v(x1, 2), v(x1, 3), col); G.quad(v(x0, 3), v(x0, 2), v(x0, 1), v(x0, 0), col);
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; G.quad(v(x0, k), v(x0, n), v(x1, n), v(x1, k), col); }
  };
  G.box(T, -0.75, 0, -0.9, -0.42, 0.42, 0.9, EXC_DARK); G.box(T, 0.42, 0, -0.9, 0.75, 0.42, 0.9, EXC_DARK);
  G.box(T, -0.42, 0.12, -0.6, 0.42, 0.4, 0.6, EXC_DARK);
  G.box(T, -0.72, 0.42, -0.75, 0.72, 1.05, 0.55, EXC); G.box(T, -0.7, 0.45, -0.95, 0.7, 1.0, -0.75, EXC_DARK);
  G.box(T, -0.7, 1.05, -0.4, -0.02, 2.15, 0.48, GLASS); G.box(T, -0.72, 2.15, -0.42, 0, 2.25, 0.5, EXC);
  beam(0.35, [1.0, 0.5], [2.05, 1.45], 0.26, 0.28, EXC);
  beam(0.35, [2.05, 1.45], [0.55, 2.2], 0.2, 0.22, EXC);
  G.box(T, 0.12, 0.08, 2.05, 0.58, 0.55, 2.45, EXC_DARK);
}

// 순찰차(일반 흰 승용차, 검은 창, 지붕 경광등 빨강 파랑, 옆 파란 띠; 상표, 글자 없음): 길이 4.8 m, 앞이 local +z
const BLUE = [0.1, 0.3, 0.95], POL_STRIPE = [0.12, 0.25, 0.6];
export function patrolCar(G, x, y, z, yaw) {
  const T = G.mk(x, y, z, yaw);
  G.box(T, -0.9, 0.18, -2.4, 0.9, 0.85, 2.4, WHITE); G.box(T, -0.91, 0.45, -2.2, 0.91, 0.58, 2.2, POL_STRIPE);
  G.box(T, -0.8, 0.85, -1.3, 0.8, 1.38, 1.0, GLASS); G.box(T, -0.78, 1.38, -1.2, 0.78, 1.44, 0.9, WHITE);
  G.box(T, -0.6, 1.44, -0.25, -0.02, 1.56, 0.1, RED); G.box(T, 0.02, 1.44, -0.25, 0.6, 1.56, 0.1, BLUE);
  for (const [wx, wz] of [[-0.85, -1.5], [0.85, -1.5], [-0.85, 1.5], [0.85, 1.5]]) G.box(T, wx - 0.12, 0, wz - 0.33, wx + 0.12, 0.62, wz + 0.33, DARK);
}

// Regional edges end at every node (most are 10 to 150 m), so a zone lies along a chain: the edges a car drives straight through from
// one to the next (continuation within 20 degrees, same class and lane count, not the way back), measured in chain metres. Each chain
// edge carries e.rw = { z, o } (o: chain metres at its start). No side road may join along the cones (clearSpan).
const STRAIGHT = Math.cos(20 * Math.PI / 180), BACK = 400, AHEAD = 400, JUNC_R = 7, SLIDE = 150;
// ctx: { edgesNear(x, z, r), out(e) (edges leaving e's end node), laneCount(e), laneOff(e, lane, s), kerbOff(e, s), at(e, s, off) -> [x, z],
//   yAt(e, x, z), agentsOn(e), unseen(x, z) }
const okEdge = (e, ctx) => e && (ctx.ok ? ctx.ok(e) : e.kr) && !e.dead && !e.ys && !e.rw && e.c >= 2 && e.c <= 4 && ctx.laneCount(e) >= 2;
function straightNext(e, ctx) {
  let best = null, bd = STRAIGHT;
  for (const c of ctx.out(e)) { if (c === e || c.v === e.u || c.c !== e.c || !okEdge(c, ctx) || ctx.laneCount(c) !== ctx.laneCount(e)) continue; const d = e.dx1 * c.dx0 + e.dz1 * c.dz0; if (d > bd) { bd = d; best = c; } }
  return best;
}
function straightPrev(e, ctx) {
  let best = null, bd = STRAIGHT;
  for (const c of ctx.edgesNear(e.pts[0], e.pts[1], 60)) { if (c === e || c.v !== e.u || c.u === e.v || c.c !== e.c || !okEdge(c, ctx) || ctx.laneCount(c) !== ctx.laneCount(e)) continue; const d = c.dx1 * e.dx0 + c.dz1 * e.dz0; if (d > bd && straightNext(c, ctx) === e) { bd = d; best = c; } }
  return best;
}
// chain through e at s: [{ e, o }], total length, site position in chain metres
export function chainAt(e, s, ctx) {
  const back = [];
  for (let c = e, L = s; L < BACK && back.length < 30;) { const p = straightPrev(c, ctx); if (!p || back.some(b => b === p)) break; back.push(p); L += p.L; c = p; }
  const ch = [...back.reverse(), e], fw = [];
  for (let c = e, L = e.L - s; L < AHEAD && fw.length < 30;) { const n = straightNext(c, ctx); if (!n || ch.includes(n) || fw.includes(n)) break; fw.push(n); L += n.L; c = n; }
  ch.push(...fw);
  let o = 0; const out = ch.map(x => { const r = { e: x, o }; o += x.L; return r; });
  return { ch: out, L: o, s: out.find(r => r.e === e).o + s };
}
// chain metres -> [edge, s on it]
export const chainLoc = (ch, S) => { let r = ch[0]; for (const c of ch) { if (c.o <= S) r = c; else break; } return [r.e, Math.max(0, Math.min(r.e.L, S - r.o))]; };

export function createRoadworks({ THREE, scene }) {
  const cam = createSchoolCam(); // 어린이보호구역 단속 카메라(플레이어 차, school-cam.js)
  const zones = new Map(), stats = { zones: 0, merges: 0, waited: 0, zipper: 0, maxWait: 0, through: 0, rebuilds: 0, chains: 0, noRoom: 0, relinks: 0 };
  let mesh = null, px = NaN, pz = NaN, dirty = false, retry = -1e9, ckT = 0, px0 = NaN, pz0 = NaN;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  // 밤 불빛: 화살표 판 노란 LED(늘 켬), 순찰차 경광등 빨강, 파랑(번갈아 깜빡임), 신호봉 빨강이 스스로 빛남. 밝기는 하늘 프리셋(env.tod)
  //   밤 1, 노을 GLOW_DUSK, 낮 GLOW_DAY (추정). 같은 재질 한 그리기
  const U = { uGlow: { value: GLOW_DAY }, uT: { value: 0 } };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow, uT;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 vc = vColor.rgb; float fl = step(.5, fract(uT * 1.5));
  float r = step(distance(vc, vec3(${RED})), .03), b = step(distance(vc, vec3(${BLUE})), .03), y = step(distance(vc, vec3(${YEL})), .03);
  totalEmissiveRadiance += uGlow * (vec3(1., .12, .06) * r * (.35 + .65 * fl) + vec3(.1, .3, 1.) * b * (1. - fl) + vec3(1., .75, .1) * y * .8); }`);
  };
  mat.customProgramCacheKey = () => 'roadworks-glow';
  const zAt = (z, S, off, ctx) => { const [e, s] = chainLoc(z.ch, S); return ctx.at(e, s, off(e, s)); };
  // the person with the baton: a road worker, or a police officer at a checkpoint (npc/role-people.js brings the avatar in when the player
  // is near and puts the plain figure back when far). A zone moved onto new edges keeps its person unless the spot itself moved
  const goHome = z => { const off = z.crewOff; z.crewOff = null; off?.(); z.crewOn = false; };
  function crew(z, x, y, zz, yaw, side) {
    if (!globalThis.__game?.ensureAvatar || z.crewAt && Math.hypot(z.crewAt[0] - x, z.crewAt[1] - zz) < 0.3 && Math.abs(z.crewAt[2] - y) < 0.05) return;
    goHome(z); z.crewAt = [x, zz, y];
    let off = null, gone = false;
    z.crewOff = () => { gone = true; off?.(); };
    import('../npc/role-people.js').then(m => {
      if (!gone) off = m.place({ key: 'road-' + z.k, role: z.chk ? 'police' : 'flagger', x, y, z: zz, yaw, side: -side, onShow: on => { if (!gone) { z.crewOn = on; dirty = true; } } });
    }, () => {});
  }
  function rebuild(ctx) {
    stats.rebuilds++;
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    if (!zones.size) return;
    const G = builder();
    for (const z of zones.values()) {
      const L = z.lane, bo = (e, s) => (ctx.laneOff(e, L - 1, s) + ctx.laneOff(e, L, s)) * 0.5, ko = (e, s) => ctx.kerbOff(e, s) - 0.45;
      const y = (S, x, zz) => ctx.yAt(chainLoc(z.ch, S)[0], x, zz);
      const put = (S, off) => { const [x, zz] = zAt(z, S, off, ctx); cone(G, x, y(S, x, zz), zz); };
      for (let S = z.s0; S < z.s1; S += 3) { const t = (S - z.s0) / TAPER; put(S, (e, s) => ko(e, s) + (bo(e, s) - ko(e, s)) * t); }
      for (let S = z.s1; S < z.s2; S += 6) put(S, bo);
      for (let S = z.s2; S <= z.s3 + 0.01; S += 3) { const t = (S - z.s2) / TAPER_OUT; put(S, (e, s) => bo(e, s) + (ko(e, s) - bo(e, s)) * t); }
      // board and flagger face the oncoming traffic (yaw of -tangent), in the closed lane; the open lane is toward lane L-1
      const c0 = () => 0, [ax, az] = zAt(z, z.s1 + 3, c0, ctx), [bx, bz] = zAt(z, z.s1 + 4, c0, ctx), yaw = Math.atan2(-(bx - ax), -(bz - az));
      const lane = (e, s) => ctx.laneOff(e, L, s), [qx, qz] = zAt(z, z.s1 + 8, lane, ctx), [fx, fz] = zAt(z, z.s1 + 2, (e, s) => lane(e, s) + Math.sign(ko(e, s) - bo(e, s)) * 0.3, ctx);
      // seen from the board, the drivers' right is the board's -x
      const [rx, rz] = zAt(z, z.s1 + 8, (e, s) => ctx.laneOff(e, L - 1, s), ctx), rgt = [Math.cos(yaw), -Math.sin(yaw)];
      const side = ((rx - qx) * rgt[0] + (rz - qz) * rgt[1]) > 0 ? -1 : 1;
      arrowBoard(G, qx, y(z.s1 + 8, qx, qz), qz, yaw, side);
      const fy = y(z.s1 + 2, fx, fz);
      crew(z, fx, fy, fz, yaw, side);
      if (!z.crewOn) flagger(G, fx, fy, fz, yaw, side, z.chk ? NAVY : WHITE);
      // [BLDG-A] V55 excavator in the middle of the closed lane, along the road where it stands (a curving road turns it), its arm
      //   toward the oncoming traffic like the board
      const [ex, ez] = zAt(z, z.s1 + EXC_AT, lane, ctx), [gx, gz] = zAt(z, z.s1 + EXC_AT - 1, c0, ctx), [hx, hz] = zAt(z, z.s1 + EXC_AT + 1, c0, ctx);
      if (z.chk) patrolCar(G, ex, y(z.s1 + EXC_AT, ex, ez), ez, Math.atan2(-(hx - gx), -(hz - gz))); // 검문소: 굴착기 대신 순찰차
      else excavator(G, ex, y(z.s1 + EXC_AT, ex, ez), ez, Math.atan2(-(hx - gx), -(hz - gz)));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(G.C, 3));
    g.computeBoundingSphere();
    mesh = Object.assign(new THREE.Mesh(g, mat), { name: 'regional-roadworks' });
    scene.add(mesh);
  }
  // nearest arterial edge to a site, on the site's side: [e, s] or null
  function siteEdge(x, z, ctx) {
    let best = null, bd = SITE_R * SITE_R;
    for (const e of ctx.edgesNear(x, z, SITE_R + 50)) {
      if (!okEdge(e, ctx)) continue;
      const P = e.pts, C = e.cumLen;
      for (let j = 0; j + 3 < P.length; j += 2) {
        const ax = P[j], az = P[j + 1], dx = P[j + 2] - ax, dz = P[j + 3] - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d2 = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
        if (d2 >= bd) continue;
        const s = C[j >> 1] + Math.sqrt(l2) * t, n = ctx.laneCount(e), [kx, kz] = ctx.at(e, s, ctx.laneOff(e, n - 1, s)), [ix, iz] = ctx.at(e, s, ctx.laneOff(e, 0, s));
        // the site is on the kerb lane's side of this carriageway
        if ((x - ix) * (kx - ix) + (z - iz) * (kz - iz) <= 0) continue;
        bd = d2; best = [e, s];
      }
    }
    return best;
  }
  // no side road or junction along the cones, from 20 m before the taper: no other road (not the chain, not its way back) starts or ends
  // within JUNC_R m of the chain there at a crossing angle (cars pick their next edge by where it starts, not only by graph nodes)
  function clearSpan(ch, a, b, ctx) {
    const mine = new Set(ch.map(c => c.e));
    for (let S = a - 20; S <= b + 0.01; S += 8) {
      const [e, s] = chainLoc(ch, S), [x, z] = ctx.at(e, s, 0), C = e.cumLen;
      let j = 0; while (j + 2 < C.length && C[j + 1] < s) j++;
      const tl = Math.hypot(e.pts[j * 2 + 2] - e.pts[j * 2], e.pts[j * 2 + 3] - e.pts[j * 2 + 1]) || 1, tx = (e.pts[j * 2 + 2] - e.pts[j * 2]) / tl, tz = (e.pts[j * 2 + 3] - e.pts[j * 2 + 1]) / tl;
      for (const c of ctx.edgesNear(x, z, 60)) {
        if (mine.has(c) || c.dead || ch.some(q => q.e.u === c.v && q.e.v === c.u)) continue;
        const n = c.pts.length;
        for (const [px, pz, dx, dz] of [[c.pts[0], c.pts[1], c.dx0, c.dz0], [c.pts[n - 2], c.pts[n - 1], c.dx1, c.dz1]])
          if ((px - x) ** 2 + (pz - z) ** 2 < JUNC_R * JUNC_R + 16 && Math.abs(dx * tx + dz * tz) < 0.8) return false;
      }
    }
    return true;
  }
  // zone on the edges near its site again, its centre within 3 m of where it was
  function relink(zn, ctx) {
    for (const { e } of zn.ch) if (e.rw?.z === zn) e.rw = null;
    // A kerb marker can be closer to a different carriageway. On graph
    // replacement prefer the original directed centreline and distance.
    const [old, s] = chainLoc(zn.ch, (zn.s1 + zn.s2) / 2);
    const same = ctx.edgesNear(old.mx, old.mz, 60).find(e =>
      okEdge(e, ctx) && e.c === old.c && ctx.laneCount(e) === zn.lane + 1 &&
      e.pts.length === old.pts.length && e.pts.every((v, i) => v === old.pts[i]));
    const be = same ? [same, s] : siteEdge(zn.sx, zn.sz, ctx);
    if (!be || ctx.laneCount(be[0]) !== zn.lane + 1) return false;
    const C = chainAt(be[0], be[1], ctx), sp = clearZone(C, ctx); if (!sp) return false;
    const nz = { ch: C.ch }, [bx, bz] = zAt(nz, (sp[0] + sp[3]) / 2, () => 0, ctx);
    if (Math.hypot(bx - zn.cx, bz - zn.cz) > 3) return false;
    Object.assign(zn, { ch: C.ch, L: C.L, s0: sp[0], s1: sp[1], s2: sp[2], s3: sp[3], wait: null, yld: null });
    for (const c of C.ch) c.e.rw = { z: zn, o: c.o };
    stats.relinks++;
    return true;
  }
  // the clear span nearest the site along the chain (sliding the works up to SLIDE m either way)
  function clearZone(C, ctx) {
    for (let d = 0; d <= SLIDE; d += 10) for (const sg of d ? [-1, 1] : [1]) {
      const sp = zoneSpan(C.L, C.s + sg * d);
      if (sp && Math.abs((sp[1] + sp[2]) / 2 - C.s) <= SLIDE && clearSpan(C.ch, sp[0], sp[3], ctx)) return sp;
    }
    return null;
  }
  const drop = (k, zn) => { goHome(zn); for (const { e } of zn.ch) e.rw = null; zones.delete(k); dirty = true; };
  return {
    stats, zones,
    get mesh() { return mesh; },
    // sites: [[x, z], ...] (freight.js); h: in-game hour
    update(dt, x, z, h, sites, ctx) {
      cam.update(dt, x, z, h, ctx); stats.cam = cam.stats;
      { const td = globalThis.__game?.env?.tod; U.uGlow.value = td === 'night' ? 1 : td === 'sunset' ? GLOW_DUSK : GLOW_DAY; U.uT.value += dt; }
      const on = workHours(h) && worksDay() && !heatStop(h), ck = checkpointOn(h);
      // drop zones far away, or after hours once out of sight
      for (const [k, zn] of zones) {
        // the regional road graph is rebuilt around the player now and then (edges marked dead, new ones made): the works stay where they
        // are, on the new edges (dropped if the chain no longer gives the same place)
        if (zn.ch.some(c => c.e.dead) && !relink(zn, ctx)) { drop(k, zn); continue; }
        const [cx, cz] = zAt(zn, (zn.s0 + zn.s3) / 2, () => 0, ctx), d = Math.hypot(cx - x, cz - z);
        if (d > FAR || (!(zn.chk ? ck : on) && ctx.unseen(cx, cz))) drop(k, zn);
      }
      // 검문소: 그날 밤 하나, 플레이어에서 CHK_R 안 간선(보이지 않는 곳에만 차림)
      if (ck && ![...zones.values()].some(q => q.chk) && (ckT -= dt) < 0) {
        ckT = 3;
        const night = chkNight(Date.now(), h), cand = [];
        for (const e of ctx.edgesNear(x, z, CHK_R[1])) {
          if (!okEdge(e, ctx) || e.c > 3 || e.L < 20) continue;
          const d = Math.hypot(e.mx - x, e.mz - z); if (d < CHK_R[0] || d > CHK_R[1]) continue;
          cand.push([rh(Math.round(e.mx / 50) ^ night, Math.round(e.mz / 50)), e]);
        }
        cand.sort((a, b) => a[0] - b[0]); stats.chkCand = cand.length;
        for (const [, e] of cand.slice(0, 30)) {
          const C = chainAt(e, e.L / 2, ctx), sp = clearZone(C, ctx);
          if (!sp) { stats.chkNoRoom = (stats.chkNoRoom || 0) + 1; continue; }
          const zn = { k: 'chk:' + night, chk: 1, ch: C.ch, L: C.L, lane: ctx.laneCount(e) - 1, s0: sp[0], s1: sp[1], s2: sp[2], s3: sp[3], wait: null, yld: null, yd: 0 };
          const [cx, cz] = zAt(zn, (sp[0] + sp[3]) / 2, () => 0, ctx), n = ctx.laneCount(e), [kx, kz] = ctx.at(e, e.L / 2, ctx.laneOff(e, n - 1, e.L / 2) + 3);
          if (!ctx.unseen(cx, cz)) continue;
          const [ox, oz] = zAt(zn, sp[1] + CHK_AT, (q, s) => ctx.laneOff(q, zn.lane - 1, s), ctx);
          Object.assign(zn, { cx, cz, sx: kx, sz: kz, ox, oz, pT: 0, told: 0 });
          for (const c of C.ch) c.e.rw = { z: zn, o: c.o };
          zones.set(zn.k, zn); dirty = true; stats.checkpoints = (stats.checkpoints || 0) + 1;
          for (const c of C.ch) for (const a of ctx.agentsOn(c.e)) { const S = c.o + a.motion[0]; if (a.lane === zn.lane && S > zn.s0 - 20 && S < zn.s3) a.respawn = 1; }
          break;
        }
      }
      retry -= dt;
      if (on && sites?.length && (!(Math.hypot(x - px, z - pz) < 120) || retry < 0 && retry > -1e8)) {
        px = x; pz = z; retry = -1e9;
        const share = winterCut() ? WINTER_SHARE : SHARE;
        for (const [sx, sz] of sites) {
          const k = Math.round(sx) + ',' + Math.round(sz);
          if (zones.has(k) || Math.hypot(sx - x, sz - z) > NEAR || !siteWorks(sx, sz, share)) continue;
          const be = siteEdge(sx, sz, ctx); if (!be) continue;
          const C = chainAt(be[0], be[1], ctx), sp = clearZone(C, ctx);
          stats.chains++;
          if (!sp) { stats.noRoom++; continue; }
          const zn = { k, sx, sz, ch: C.ch, L: C.L, lane: ctx.laneCount(be[0]) - 1, s0: sp[0], s1: sp[1], s2: sp[2], s3: sp[3], wait: null, yld: null, yd: 0 };
          const [cx, cz] = zAt(zn, (sp[0] + sp[3]) / 2, () => 0, ctx);
          zn.cx = cx; zn.cz = cz;
          // works appear out of sight only
          if (!ctx.unseen(cx, cz)) { retry = 2; continue; }
          for (const c of C.ch) c.e.rw = { z: zn, o: c.o };
          zones.set(k, zn); dirty = true;
          // a car already beside the cones (out of sight) is placed elsewhere (the traffic's respawn, out of view)
          for (const c of C.ch) for (const a of ctx.agentsOn(c.e)) { const S = c.o + a.motion[0]; if (a.lane === zn.lane && S > zn.s0 - 20 && S < zn.s3) a.respawn = 1; }
        }
      }
      // 플레이어 차가 검문을 지남(알림만, 수배 없음)
      const pv = Number.isFinite(px0) ? Math.hypot(x - px0, z - pz0) / Math.max(dt, 1e-3) : 0; px0 = x; pz0 = z;
      if (ctx.drive?.() && roadVehicle()) for (const zn of zones.values()) if (zn.chk && !zn.told && zn.ox != null) {
        const d = Math.hypot(x - zn.ox, z - zn.oz);
        if (d < CHK_ME && pv < 1.5) { if ((zn.pT += dt) > 1.5) { zn.told = 1; const dr = !!globalThis.__game?.drankRecent?.(); ctx.toast?.(dr ? CHK_MSG.dui : CHK_MSG.ok); dr ? stats.meDui = (stats.meDui || 0) + 1 : stats.meOk = (stats.meOk || 0) + 1; } }
        else if (d < 3 && pv > CHK_FAST && pv < 40) { /* 40 m/s 넘으면 순간이동 */ zn.told = 1; ctx.toast?.(CHK_MSG.skip); stats.meSkip = (stats.meSkip || 0) + 1; }
      }
      stats.zones = zones.size;
      if (dirty) { dirty = false; rebuild(ctx); }
    },
    // traffic hooks (src/traffic/index.js), only called on an edge with e.rw; s on the edge
    want(ag, e, s, want) { return wantLane(e.rw.z, e.rw.o + s, want); },
    // driven onto a zone edge (pl: its lane on the edge before): a car that already merged keeps the lane it is in (trucks and buses are
    // otherwise put in the kerb lane on a new edge, on top of the cones' lane). Placed on one (spawn, pl -1): not beside the cones (the
    // spawn's overlap check runs after this)
    spawn(ag, e, s, pl = -1) {
      const z = e.rw.z, S = e.rw.o + s;
      if (ag.lane !== z.lane || S >= z.s3) return;
      if (pl >= 0) { if (pl !== z.lane && pl < z.lane && S > z.s0 - MERGE_AHEAD) ag.lane = pl; }
      else if (S > z.s0 - 20) ag.lane = z.lane - 1;
    },
    speed(ag, e, s, sp, dt) {
      const z = e.rw.z, S = e.rw.o + s, m = ag.motion, hl = ag.len * 0.5, L = z.lane;
      ag._rwS = S;
      // count merges and cars through
      if (ag._rwZ !== z) { ag._rwZ = z; ag._rwL = ag.lane; ag._rwT = 0; ag._rwP = 0; }
      if (ag._rwL === L && ag.lane === L - 1 && S < z.s1) stats.merges++;
      if (!ag._rwP && S > z.s3) { ag._rwP = 1; stats.through++; }
      ag._rwL = ag.lane;
      sp = zoneSpeed(z, S, ag.lane, hl, sp);
      // 검문: 열린 차로 차는 경찰관(s1 + CHK_AT) 앞에 서서 CHK_STOP초 검사받고 감(차마다 한 번)
      if (z.chk && ag.lane === L - 1 && ag._ckZ !== z && !ag.emg && !ag.isBus && ag.kind !== 'police') { // 긴급차, 순찰차, 버스는 그냥 지나감(추정)
        const stop = z.s1 + CHK_AT - 1.5;
        if (S + hl < stop + 6) { sp = Math.min(sp, Math.sqrt(3 * Math.max(0, stop - S - hl))); if (m[1] < 0.3 && S + hl > stop - 2 && (ag._ckT = (ag._ckT || 0) + dt) > CHK_STOP) { ag._ckZ = z; ag._ckT = 0; stats.checked = (stats.checked || 0) + 1; } }
      }
      if (ag.lane === L && S < z.s1) {
        // waiting at the taper for a gap
        if (m[1] < 0.5 && S + hl > z.s0 + STOP_IN - 3) { if ((ag._rwT += dt) > 1 && !z.wait) { z.wait = ag; stats.waited++; } stats.maxWait = Math.max(stats.maxWait, ag._rwT); }
      } else if (z.wait === ag) z.wait = z.yld = null;
      const w = z.wait;
      if (w && (w.edge?.rw?.z !== z || w.lane !== L || !w.active)) z.wait = z.yld = null;
      else if (w && ag.lane === L - 1 && w !== ag) {
        // zipper: the nearest car behind the waiting one in the open lane stops short of it
        const d = w._rwS - S, need = (ag.len + w.len) * 0.5 + 4, y = z.yld;
        if (d > need - 1 && d < 45 && (!y || y === ag || d < z.yd || !y.active || y.edge?.rw?.z !== z)) {
          if (y !== ag) stats.zipper++;
          z.yld = ag; z.yd = d; sp = Math.min(sp, Math.sqrt(3 * Math.max(0, d - need)));
        }
      }
      return sp;
    },
    dispose() { for (const [k, z] of zones) drop(k, z); if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); } mat.dispose(); mesh = null; },
  };
}
