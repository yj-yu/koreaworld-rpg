// School zone rectangles (어린이보호구역) for the whole country, shared by everything that draws or uses them.
//   Seoul: public/data/school-zones.json, read at once as before.
//   Elsewhere: public/data/school-zones-korea.bin (scripts/build-school-zones.mjs --korea), read the first time the player stands
//   on a tile outside Seoul, so a visit to Seoul alone never pays for it (71 KB once, about 5,800 zones).
//   Both come from the same rule: the school ground from OpenStreetMap (through Overture Maps, ODbL) plus 18 m. They are estimates
//   of the designated zones, not the official list.
//   A zone is [cx, cz, ux, uz, hx, hz]: centre, unit vector of the long side, half sizes (metres, world coordinates).
//   watchZones(fn): fn(list) now if a list is there and again whenever it grows. The Seoul zones keep their places in the list,
//   so an index that a reader stored stays good. The road surface of the streamer gets the zones near the player (schoolZones).
//   Adding another nationwide list of this kind: copy this file's three parts (read, grow on leaving Seoul, tell the readers).
const NEAR = 3000, STEP = 500;
const subs = new Set();
let list = [], seoul = null, korea = null, asked = false, started = false, sent = null, sx = 1e12, sz = 0;

export function decodeZones(buf) {
  const v = new DataView(buf), out = [];
  if (v.byteLength < 8 || v.getUint32(0, true) !== 0x315a534b) return out; // 'KSZ1'
  const n = Math.min(v.getUint32(4, true), (v.byteLength - 8) / 14 | 0);
  for (let i = 0; i < n; i++) {
    const o = 8 + i * 14, a = v.getInt16(o + 8, true) * Math.PI / 18000;
    out.push([v.getInt32(o, true) / 10, v.getInt32(o + 4, true) / 10, Math.round(Math.cos(a) * 1000) / 1000, Math.round(Math.sin(a) * 1000) / 1000, v.getUint16(o + 10, true) / 10, v.getUint16(o + 12, true) / 10]);
  }
  return out;
}
export const zonesNear = (zones, x, z, r = NEAR) => zones.filter(q => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r);

function tell() {
  list = korea ? (seoul || []).concat(korea) : seoul || [];
  sx = 1e12;
  for (const f of subs) { try { f(list); } catch (e) { console.warn('[school-zones]', e); } }
}
const url = f => new URL(f, document.baseURI);
function follow() {
  const g = globalThis.__game, p = g?.st?.pos, chunks = g?.manifest?.chunks;
  if (!p || !chunks) return;
  if (!asked && !chunks[Math.floor(p.x / 500) + ',' + Math.floor(p.z / 500)]) {
    asked = true;
    // A failed read is tried again on a later step outside Seoul: the game goes on with the zones it has.
    fetch(url('data/school-zones-korea.bin')).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
      .then(b => { korea = decodeZones(b); tell(); }, () => { setTimeout(() => { asked = false; }, 30000); });
  }
  // The road shader paints the twelve nearest zones. It has the Seoul list of its own, so it needs this one only once there is more.
  if (korea && (Math.abs(p.x - sx) > STEP || Math.abs(p.z - sz) > STEP)) {
    const set = g.streamer?.schoolZones;
    if (!set) return;
    sx = p.x; sz = p.z;
    const near = zonesNear(list, sx, sz);
    if (!sent || near.length !== sent.length || near.some((q, i) => q !== sent[i])) set(sent = near);
  }
}
export function watchZones(fn) {
  subs.add(fn);
  if (list.length) fn(list);
  if (!started && globalThis.document) {
    started = true;
    fetch(url('data/school-zones.json')).then(r => r.json()).then(a => { seoul = a || []; tell(); }, () => { seoul = []; tell(); });
    setInterval(follow, 1000);
  }
  return () => subs.delete(fn);
}
