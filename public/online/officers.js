// The officers and guards round another player (함께하기, public/online/univ-online.js). Every device makes its own police, so without this
// the others would see somebody held and led away by nobody. Whoever the police are after tells the channel who stands round them: up to
// four people, where they are and what they do. The others draw those four.
//   gather()                      the officers of this device near the player: indoors npc/room-help.js, in the street traffic-ext/police-foot.js and custody.js
//   write(list), read(token)      16 letters among those of the look, in the turn of the clothes (turn())
//   createOfficers().step(e, ...) draws those of one other player. .off(e) when they are gone
// Not sent: what they say, their patrol car, their faces (every device picks its own), a stretcher.
import { loadPerson, releaseCitizen, keepDoing, officerWear, citizenWear, SWAT_TOP } from '../npc/citizen-double.js';
import { WEAR } from '../npc/place-police.js';

const { sin, cos, atan2, hypot, min, max, abs, round, exp } = Math;
export const MOST = 4, REACH = 12.4, STEP = .25, SIDE = 100;
// Append only, all three: the number is what other players receive. The first of ACTS means that nobody is there; no more than 16
export const ACTS = ['-', '', 'baton_warn', 'baton_ready', 'baton_swing', 'restrain', 'tend', 'hit', 'aim', 'lead_by_arm', 'knocked_down', 'open_door'];
export const COPS = ['officer', 'rail', 'swat'], GUARDS = ['', 'marshal', 'airport', 'store', 'hospital'];
export const TOKEN = /^n[0-9a-z]{15}$/;
const COPN = 4, ONE = BigInt(SIDE * SIDE * 16);

/** list: four places, each null or { x, z, act, wear }: metres from the player, in the axes the player's own place is sent in. '' for nobody */
export function write(list) {
  if (!list.some(Boolean)) return '';
  let cop = 0, guard = 0, mask = 0, v = 0n;
  for (let i = 0; i < MOST; i++) { const o = list[i]; if (!o) continue; const g = GUARDS.indexOf(o.wear); if (g > 0) { guard = g; mask |= 1 << i; } else cop = max(0, COPS.indexOf(o.wear)); }
  v = BigInt((cop * GUARDS.length + guard) * 16 + mask);
  const cell = a => max(0, min(SIDE - 1, round(a / STEP) + SIDE / 2));
  for (let i = 0; i < MOST; i++) { const o = list[i]; v = v * ONE + (o ? BigInt((cell(o.x) * SIDE + cell(o.z)) * 16 + max(1, ACTS.indexOf(o.act || ''))) : 0n); }
  return 'n' + v.toString(36).padStart(15, '0');
}
export function read(token) {
  if (!TOKEN.test(token || '')) return null;
  let v = 0n; for (const c of token.slice(1)) v = v * 36n + BigInt(parseInt(c, 36));
  const list = []; for (let i = MOST; i--;) { let n = Number(v % ONE); v /= ONE; const act = n % 16; n = (n - act) / 16; list[i] = act && ACTS[act] !== undefined ? { x: ((n - n % SIDE) / SIDE - SIDE / 2) * STEP, z: (n % SIDE - SIDE / 2) * STEP, act: ACTS[act] } : null; }
  const h = Number(v), mask = h % 16, w = (h - mask) / 16, guard = GUARDS[w % GUARDS.length], cop = COPS[(w - w % GUARDS.length) / GUARDS.length]; if (h >= COPN * GUARDS.length * 16) return null;
  list.forEach((o, i) => { if (o) o.wear = mask >> i & 1 ? guard || 'store' : cop || 'officer'; }); return list;
}
/** What the third place of the look carries while officers are there: 'v' the first half of the clothes, 'x' the second, both rarely and briefly, else 'n' */
export const turn = now => { const t = now % 16000; return t < 600 ? 'v' : t >= 8000 && t < 8600 ? 'x' : 'n'; };

/** The officers after the player of this device: add({ key, x, y, z, act, wear }) in metres of the world */
export function gather(add, G = globalThis.__game) {
  const help = globalThis.__koopRoomHelp; if (help?.officers?.(add)) return;             // inside a place nobody from the street counts
  const C = G?.traffic?.dispatch?.custody, doing = n => (n?.doing && !n.doing.ending ? n.doing.g.name : '');
  for (const o of C?.pursuit?.officers || []) if (o.n?.d && !o.n.closed && o.n.o.visible) add({ key: o.n, x: o.x, y: o.y, z: o.z, wear: o.swat || o.car?.kind === 'swat' ? 'swat' : 'officer', act: o.down ? 'knocked_down' : doing(o.n) });
  for (const m of C?.job?.crew || []) if (m.ready && !m.gone && m.n?.d && m.o.visible) add({ key: m.n, x: m.x, y: m.y, z: m.z, wear: 'officer', act: m.down ? 'knocked_down' : doing(m.n) });
}

/** Keeps everybody in the place among the four they had, so that nobody turns into somebody else on the way. at: the player, turned: from the axes of the world to those that are sent */
export function createWatch(find = gather) {
  const slots = [null, null, null, null];
  return (at, turned = 0) => {
    const L = []; find(o => { const x = o.x - at.x, z = o.z - at.z, d = hypot(x, z); if (d < REACH && abs(o.y - at.y) < 2.2) L.push({ ...o, dx: x, dz: z, d }); });
    L.sort((a, b) => a.d - b.d); L.length = min(L.length, MOST);
    for (let i = 0; i < MOST; i++) if (slots[i] && !L.some(o => o.key === slots[i])) slots[i] = null;
    for (const o of L) if (!slots.includes(o.key)) slots[slots.indexOf(null)] = o.key;
    if (!L.length) return '';
    const s = sin(turned), c = cos(turned); return write(slots.map(k => { const o = k && L.find(q => q.key === k); return o ? { x: o.dx * c + o.dz * s, z: o.dz * c - o.dx * s, act: ACTS.indexOf(o.act) > 0 ? o.act : '', wear: o.wear } : null; }));
  };
}

const DRESS = { ...WEAR, officer: officerWear, swat: (look, id) => citizenWear(id, SWAT_TOP)(look) };
const LOST = 2600, AGAIN = 560, RUN = 5.6;          // ms without news (the clothes in between take 1.2 s), ms between two looks the server takes; m/s

export function createOfficers({ THREE, seen = () => {}, load = loadPerson, drop = releaseCitizen, most = MOST }) {
  let bodies = 0;
  const gone = m => { bodies--; m.n.o.removeFromParent(); drop(m.n); };
  function off(e) { for (const m of e.officers || []) if (m) gone(m); e.officers = null; e.crewWas = ''; }
  function make(e, i, wear) {
    const o = new THREE.Group(), n = { o, keep: true, own: true, pose: { gesture: 'none', yaw: 0 } }, id = 'mp-officer-' + e.id + i; o.name = 'mp-officer'; bodies++;
    // the third shape at most (9,000 triangles, the second has 33,000): two metres away in a train the two can hardly be told apart
    load(n, look => DRESS[wear](look, id)).then(() => { if (n.d) { seen(o); if (n.d.body) n.d.body.least = 2; } });
    return { n, wear, x: 0, z: 0, tx: 0, tz: 0, yaw: 0, v: 0, act: '', fresh: true };
  }
  /** e: the other player, whose own body has been placed. now: ms. base: { x, z } where they are in the axes that are sent, news: the same as the last news had it,
   *  turned: from those axes to the ones they are drawn in, shown: they can be seen, floor(x, z): how much lower somebody stands there */
  function step(e, dt, now, { base, news = base, turned = 0, shown = true, floor = null }) {
    if (!e.crewTok || (e.heardAt ?? now) - e.crewAt > LOST) /* by the news that came: a slow device must not lose them */ { if (e.officers) off(e); return; }
    const L = e.officers ||= [null, null, null, null];
    // the same news again after its turn: they went along with the player, who is led away
    if (e.crewWas !== e.crewTok || e.crewAt > e.crewSet + AGAIN) {
      e.crewWas = e.crewTok; e.crewSet = e.crewAt; const list = read(e.crewTok) || [];
      for (let i = 0; i < MOST; i++) {
        const o = list[i]; let m = L[i]; if (m && (!o || o.wear !== m.wear)) { gone(m); m = L[i] = null; } if (!o) continue;
        if (!m) { if (bodies >= most) continue; m = L[i] = make(e, i, o.wear); }
        m.tx = news.x + o.x; m.tz = news.z + o.z; m.act = o.act; if (m.fresh || hypot(m.tx - m.x, m.tz - m.z) > 8) { m.x = m.tx; m.z = m.tz; m.fresh = false; m.yaw = atan2(-o.x, -o.z); }
      }
    }
    const s = sin(turned), c = cos(turned), P = e.root.position;
    for (const m of L) {
      if (!m) continue; const { n } = m, dx = m.tx - m.x, dz = m.tz - m.z, d = hypot(dx, dz), lies = m.act === 'knocked_down';
      // the news comes twice a second, a quarter of a metre fine: walk between, and do not shuffle on the spot
      const want = lies || d < (m.v > .1 ? .06 : .28) ? 0 : min(RUN, .4 + d * 2.2); m.v += (want - m.v) * (1 - exp(-dt * 9)); if (!want && m.v < .05) m.v = 0;
      const go = min(d, m.v * dt); if (d > 1e-4) { m.x += dx / d * go; m.z += dz / d * go; }
      const px = base.x - m.x, pz = base.z - m.z, look = m.v > .5 && d > .5 ? atan2(dx, dz) : atan2(px, pz); if (!lies) { const q = atan2(sin(look - m.yaw), cos(look - m.yaw)); m.yaw += q * min(1, dt * 8); }
      const { o } = n; if (o.parent !== e.root.parent) e.root.parent?.add(o);
      o.visible = shown; if (!shown) continue;
      o.position.set(P.x - px * c - pz * s, P.y - (floor?.(m.x, m.z) || 0), P.z - pz * c + px * s); const yaw = m.yaw + turned; o.rotation.y = yaw;
      if (!n.d) continue; const b = 1 / (n.d.body?.size || 1), ys = sin(m.yaw), yc = cos(m.yaw), low = m.act === 'tend';
      const arg = m.act === 'restrain' || low ? { p: [(px * yc - pz * ys) * b, (low ? .24 : 1.18) * b, (px * ys + pz * yc) * b] } : undefined;
      keepDoing(n, m.act || null, arg ? { arg } : {}); n.pose.yaw = yaw; n.d.step(dt, m.v > .15 ? m.v : 0, undefined, n.pose);
    }
  }
  return { step, off, get bodies() { return bodies; } };
}
