// Nobody is out of the player's reach. Every body made one by one with npc/citizen-double.js loadPerson() is entered here by itself, so
// whoever writes a new scene has nothing to do: its people are bumped into, hit, cover up or hit back, are seen by the others and fall, by
// the very rules of the room or the street they stand in (room-reacts.js).
//   n.own = true     this person has an answer of its own (police, crews with `blows`, drivers in a car): set it where n is made. It may change, as when a crew takes over an officer
//   n.duty = true    at work here. Without it an apron, a hat or a badge says so
// The scene goes on moving its people as if nothing had happened. While somebody reels, fights or lies on the floor the body is held
// elsewhere (`hold` of the double, people/stage.js), and afterwards they walk back to where their scene has them.
// Left out: under 19 (they are bumped into, never hit), bodies posed joint by joint (riders), and whoever lies already.
// No THREE and no DOM: tests/anybody.mjs runs it. Distances and speeds are estimates.
const { min, max, abs, sin, cos, atan2, hypot } = Math;
const wrap = r => atan2(sin(r), cos(r));
export const NEAR = 14, KEEP = 120, BACK = 1.7, JUMP = 14; // m: seen by the room, kept while they fight or lie. m/s back to their place, at once when that is further than JUMP

const list = globalThis.__koopAnybody ||= new Set();
/** loadPerson() calls this once the body is there. opts: what the body was dressed with { id, age, gear } */
export function enlist(n, opts = {}, look = null) {
  if (!n) return;
  const p = { n, id: String(opts.id ?? n.npc?.uuid ?? ''), age: +(opts.age ?? n.npc?.age ?? look?.age) || 35, work: !!(opts.gear?.chest || opts.gear?.hat), q: null, a: null, off: null, stay: null, shv: null, act: null, run: null, lies: null };
  list.add(p);
  // The street may not gather again for a whole train ride.
  return () => { if (list.delete(p) && p.q) drop(p); };
}
const seed = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 1) + 1; };
let serial = 0;
function open(p) {
  const id = p.id || 'body-' + ++serial, npc = { age: p.age, name: p.n.npc?.name || '' };
  p.q = { id: 'any/' + id + '/' + ++serial, npc, duty: p.n.duty ?? p.work, mode: 'stand' }; p.a = { npc, hs0: seed(id), hM: p.n.height || 1.68, b5: null };
}
const mine = key => key?.startsWith?.('any-');
const away = p => p.q && (p.q.held || p.q.lifted || p.a.kdT > 0 || p.a.act || p.off);
function drop(p) { const d = p.n.d; if (d?.hold) d.hold = null; if (d?.acts?.mute) d.acts.mute = null; if (d?.acts) for (const k of ['any-act', 'any-down']) d.acts.end?.(k); p.q = p.a = p.off = p.stay = p.shv = p.act = p.lies = null; }

/** Adds everybody near P to pairs [q, a, ...] of room-reacts.js, where they stand in this frame */
export function gather(pairs, P, dt) {
  for (const p of list) {
    const { n } = p, d = n.d; if (n.closed) { drop(p); list.delete(p); continue; } if (n.own) { if (p.q) drop(p); continue; }
    const b = d?.base; if (!b) continue; const busy = away(p), far = hypot(b.x - P.x, b.z - P.z);
    if (!b.seen && !(busy && d.hold?.gone) || d.posed || far > (busy ? KEEP : NEAR) || !busy && (d.acts?.playing('knocked_down') || d.acts?.playing('on_stretcher'))) { if (p.q) drop(p); continue; }
    if (!p.q) open(p); const { q, a } = p;
    // held: they stay where they were, whatever their scene does. Then back to it on foot
    if (q.held || q.lifted) { p.stay ||= { x: b.x + (p.off?.x || 0), y: b.y + (p.off?.y || 0), z: b.z + (p.off?.z || 0), yaw: b.yaw }; p.off = null; }
    else if (p.stay) { p.off = { x: p.stay.x - b.x, y: p.stay.y - b.y, z: p.stay.z - b.z }; p.stay = null; }
    let yaw = p.stay?.yaw ?? b.yaw; p.speed = 0;
    if (p.off) {
      const o = p.off, l = hypot(o.x, o.z), s = BACK * dt; if (l <= s + .02 || l > JUMP) p.off = null;
      else { const k = 1 - s / l; o.x *= k; o.y *= k; o.z *= k; p.speed = BACK; const want = l > .5 ? atan2(-o.x, -o.z) : b.yaw; p.yaw = (p.yaw ?? b.yaw) + wrap(want - (p.yaw ?? b.yaw)) * min(1, dt * 8); yaw = p.yaw; }
    } else if (!p.stay) p.yaw = undefined;
    q.mode = p.speed ? 'walk' : 'stand'; const o = p.stay ? { x: p.stay.x - b.x, y: p.stay.y - b.y, z: p.stay.z - b.z } : p.off;
    a.x = b.x + (o?.x || 0); a.y = a._gy = b.y + (o?.y || 0); a.z = b.z + (o?.z || 0); a.yaw = yaw; a.sit = !!d.sits; a.hdY = 0; a.murmur = '';
    p.x = a.x; p.z = a.z; p.face = b.yaw; pairs.push(q, a); p.now = true;
  }
  return pairs;
}

/** What the room has made of them, put on their bodies. After the room's step */
export function apply() {
  for (const p of list) {
    if (!p.now) continue; p.now = false; const { a, q, n } = p, d = n.d, acts = d?.acts; if (!acts) continue;
    if (a.shv !== p.shv) { p.shv = a.shv; if (a.shv) acts.start('bumped', { key: 'any-met', t: 0, seconds: 1.2, arg: a.shv }); }
    const lies = a.kdT > 0 ? a.fell?.bed ? 'on_stretcher' : 'knocked_down' : null;
    if (lies !== p.lies) { acts.end('any-down'); p.lies = lies; if (lies) acts.start(lies, { key: 'any-down', side: 'R', seconds: Infinity }); }
    if (a.act !== p.act) { acts.end('any-act'); p.act = a.act; if (a.act) { const { name, side = 'R', arg, hold } = a.act; acts.start(name, { key: 'any-act', side, arg, t: 0, ...(hold && { seconds: Infinity }) }); } }
    const own = !!(lies || a.act || q.held); acts.mute = own ? key => !mine(key) : null; if (own && n.sayT > 0) n.sayT = 0;
    const moved = own || q.lifted || p.speed || abs(a.x - p.x) + abs(a.z - p.z) > .004 || abs(wrap(a.yaw - p.face)) > .004 || abs(a.hdY) > .01;
    if (!moved) { d.hold = null; continue; }
    const h = d.hold ||= {}; h.x = a.x; h.y = a._gy; h.z = a.z; h.yaw = a.yaw; h.hdY = a.hdY; h.speed = p.speed; h.sits = !!d.sits && a.sit; h.gone = !!a.ab; h.own = own || !!p.speed; h.say = a.murmur || '';
  }
}
/** The place is left: everybody is their scene's again */
export function release() { for (const p of list) if (p.q) { p.now = false; drop(p); } }
export const everybody = list;
