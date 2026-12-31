// The wait uses elapsed wall time, independent of the game clock and time zone.
// This is a local keepsake. A save code is portable, not a secret or a time authority.
export const WAIT = 30 * 86400000;
export const RETURN_RADIUS = 20;
export const MAX_NOTE = 120;

const point = n => Number.isFinite(n) && Math.abs(n) <= 1500000;
const instant = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000 - WAIT;
const text = (s, size) => typeof s === 'string' && s.trim() && s.length <= size &&
  !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s);
const record = (v, keys) => v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).every(k => keys.includes(k));

function citizen(v) {
  if (!record(v, ['u', 'name', 'cell']) || !text(v.name, 64) || !text(v.u, 96) ||
      !/^[a-zA-Z0-9_가-힣:.-]+$/.test(v.u)) return null;
  const out = { u: v.u, name: v.name };
  if (v.cell !== undefined) {
    if (!/^census:[1-9]\d{0,9}$/.test(v.u) || typeof v.cell !== 'string' ||
        !/^-?\d{1,3}_-?\d{1,3}$/.test(v.cell)) return null;
    out.cell = v.cell;
  }
  return out;
}

// The save reader and live game both rebuild the same bounded record. Never
// accept a serialized plan, a custom unlock time or a link to external media.
export function readCapsule(v) {
  if (!record(v, ['sealed', 'opened', 'x', 'z', 'gift', 'note', 'people']) ||
      !instant(v.sealed) || !point(v.x) || !point(v.z) || !text(v.note, MAX_NOTE) ||
      !text(v.gift, 64) || !Array.isArray(v.people) || v.people.length > 3) return null;
  const people = [];
  for (const raw of v.people) {
    const person = citizen(raw);
    if (!person || people.some(p => p.u === person.u)) return null;
    people.push(person);
  }
  const copy = { sealed: v.sealed, x: v.x, z: v.z, gift: v.gift, note: v.note, people };
  if (v.opened !== undefined) {
    if (!instant(v.opened) || v.opened < v.sealed + WAIT) return null;
    copy.opened = v.opened;
  }
  return copy;
}

// Never compose one person's note, another spot and an unrelated opening.
// For the same keepsake, preserve the first successful opening across devices.
export function mergeCapsule(local, incoming) {
  if (!incoming.opened || (local.opened && local.opened <= incoming.opened)) return local;
  for (const key of ['sealed', 'x', 'z', 'gift', 'note']) if (local[key] !== incoming[key]) return local;
  if (JSON.stringify(local.people) !== JSON.stringify(incoming.people)) return local;
  return incoming;
}

export function distance(place, pos) {
  if (!point(pos?.x) || !point(pos?.z)) return Infinity;
  return Math.hypot(place.x - pos.x, place.z - pos.z);
}

export function stage(capsule, pos, now) {
  if (!capsule) return 'empty';
  if (capsule.opened) return 'open';
  if (!instant(now) || now < capsule.sealed + WAIT) return 'waiting';
  return distance(capsule, pos) <= RETURN_RADIUS ? 'ready' : 'away';
}

export function nearbyPeople(npc, pos, cellOf) {
  const nearby = [];
  for (const actor of npc?.active || []) {
    const n = actor?.npc;
    if (!n || n.uuid === npc.life?.n?.uuid || !point(actor.x) || !point(actor.z)) continue;
    const d = distance(actor, pos);
    if (d > 60) continue;
    const item = citizen({ u: n.uuid, name: n.displayName });
    if (!item) continue;
    const previous = nearby.findIndex(row => row.item.u === item.u);
    if (previous >= 0) {
      if (nearby[previous].d <= d) continue;
      nearby.splice(previous, 1);
    }
    if (nearby.length === 3 && nearby[2].d <= d) continue;
    nearby.push({ item, d, n });
    nearby.sort((a, b) => a.d - b.d);
    if (nearby.length > 3) nearby.pop();
  }
  return nearby.map(({ item, n }) => {
    const home = n.anchors?.home;
    if (item.u.startsWith('census:') && Number.isFinite(home?.lat) && Number.isFinite(home.lon)) {
      return citizen({ ...item, cell: cellOf(home) }) || item;
    }
    return item;
  });
}

export function seal({ pos, gift, note, people, now, souvenirs }) {
  if (!point(pos?.x) || !point(pos?.z) || !souvenirs.some(s => s.got && s.id === gift)) return null;
  return readCapsule({ sealed: now, x: Math.round(pos.x), z: Math.round(pos.z),
    gift, note: typeof note === 'string' ? note.trim() : '', people });
}

// Write before publishing to the live journey. A full storage quota or
// another tab's changed letter must not make a keepsake disappear.
export function commitCapsule(storage, key, saved, expected, next) {
  const snapshot = JSON.stringify(expected);
  try {
    if (JSON.stringify(saved.capsule) !== snapshot) return false;
    const raw = storage.getItem(key);
    const disk = raw === null ? {} : JSON.parse(raw);
    if (!disk || typeof disk !== 'object' || Array.isArray(disk) ||
        JSON.stringify(disk.capsule) !== snapshot) return false;
    const clean = next === undefined ? undefined : readCapsule(next);
    if (next !== undefined && !clean) return false;
    storage.setItem(key, JSON.stringify({ ...disk, capsule: clean }));
    if (clean) saved.capsule = clean;
    else delete saved.capsule;
    return true;
  } catch { return false; }
}
