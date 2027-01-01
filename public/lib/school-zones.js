// Seoul uses its existing Overture school grounds. Regional estimates
// also cover explicitly designated points missing from those grounds.
// One versioned binary, fetched only when leaving Seoul. The Seoul prefix
// is published first so cached fence IDs are stable in either load order.
// KSZ1 holds the original ground rectangles. KSA1 adds road approaches
// without changing those IDs or exposing a road as a playground footprint.
const rowBytes = 14, step = 2000;
function table(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 8 || view.getUint32(0, true) !== 0x315a534b) throw Error('Expected KSZ1');
  const base = view.getUint32(4, true), end = 8 + base * rowBytes;
  let extra = 0;
  if (view.byteLength !== end) {
    if (view.byteLength < end + 8 || view.getUint32(end, true) !== 0x3141534b) throw Error('Expected KSA1');
    extra = view.getUint32(end + 4, true);
    if (end + 8 + extra * rowBytes !== view.byteLength) throw Error('Truncated KSA1');
  }
  const count = base + extra;
  if (count > 65535) throw Error('School zone index exceeded');
  const offset = i => 8 + rowBytes * i + (i < base ? 0 : 8);
  function row(i) {
    const o = offset(i), angle = view.getInt16(o + 8, true) * Math.PI / 18000;
    return [view.getInt32(o, true) / 10, view.getInt32(o + 4, true) / 10,
      Math.round(Math.cos(angle) * 1000) / 1000, Math.round(Math.sin(angle) * 1000) / 1000,
      view.getUint16(o + 10, true) / 10, view.getUint16(o + 12, true) / 10];
  }
  return { base, count, row, offset, view };
}

// Eager decoding is only for offline tools. The client retains the bytes.
export function decodeZones(buffer) {
  const t = table(buffer);
  return Array.from({ length: t.count }, (_, i) => t.row(i));
}

export function regionalZones(seoul, buffer) {
  const { base, count, row, offset, view } = table(buffer);
  const length = count + seoul.length;
  const heads = new Uint16Array(8192), next = new Uint16Array(count);
  const cell = (a, b) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & 8191;
  for (let i = count - 1; i >= 0; i--) {
    const o = offset(i);
    const k = cell(Math.floor(view.getInt32(o, true) / (step * 10)),
                   Math.floor(view.getInt32(o + 4, true) / (step * 10)));
    next[i] = heads[k];
    heads[k] = i + 1;
  }
  // Decode on the first local visit. A fixed ring caps the number of
  // materialised rows even after long trips or repeated teleports.
  const cache = new Array(256);
  function at(i) {
    if (i < seoul.length) return seoul[i];
    const slot = i & 255;
    if (cache[slot]?.i !== i) cache[slot] = { i, zone: row(i - seoul.length) };
    return cache[slot].zone;
  }
  function nearby(x, z, r) {
    const ids = zoneIds(seoul, x, z, r);
    // A very large caller-supplied box is cheaper and safer as one scan.
    if (r > 20000 || Math.max(Math.abs(x), Math.abs(z)) > 1e9) {
      for (let i = 0; i < count; i++) {
        const o = offset(i);
        if (Math.abs(view.getInt32(o, true) / 10 - x) <= r &&
            Math.abs(view.getInt32(o + 4, true) / 10 - z) <= r) ids.push(seoul.length + i);
      }
      return ids;
    }
    const left = Math.floor((x - r) / step), right = Math.floor((x + r) / step);
    const top = Math.floor((z - r) / step), bottom = Math.floor((z + r) / step);
    for (let a = left; a <= right; a++) for (let b = top; b <= bottom; b++) {
      for (let id = heads[cell(a, b)]; id; id = next[id - 1]) {
        const o = offset(id - 1);
        const u = view.getInt32(o, true) / 10, v = view.getInt32(o + 4, true) / 10;
        if (Math.floor(u / step) === a && Math.floor(v / step) === b &&
            Math.abs(u - x) <= r && Math.abs(v - z) <= r) ids.push(seoul.length + id - 1);
      }
    }
    // Preserve the renderer's original order, including ties at the cap.
    return ids.sort((a, b) => a - b);
  }
  return { length, at, nearby, approachStart: seoul.length + base };
}

export function zoneIds(zones, x, z, r) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(r) || r < 0) return [];
  if (zones.nearby) return zones.nearby(x, z, r);
  const ids = [];
  for (let i = 0; i < zones.length; i++) {
    const q = zones[i];
    if (Math.abs(q[0] - x) <= r && Math.abs(q[1] - z) <= r) ids.push(i);
  }
  return ids;
}

const NEAR = 3000, STEP = 500;
const subs = new Set();
let list = [], seoul = null, korea = null, asked = false, sent = null, sx = Infinity, sz = 0;
let session, interval, retry;

export function zonesNear(zones, x, z, r = NEAR, groundsOnly = false) {
  const inside = q => Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r;
  if (Array.isArray(zones)) return zones.filter(inside);
  const ids = zoneIds(zones, x, z, r);
  return (groundsOnly ? ids.filter(i => i < zones.approachStart) : ids).map(i => zones.at(i)).filter(inside);
}

function tell() {
  if (!seoul) return;
  list = korea ? regionalZones(seoul, korea) : seoul;
  sx = Infinity;
  for (const f of subs) {
    try { f(list); } catch (e) { console.warn('[school-zones]', e); }
  }
}

const url = f => new URL(f, document.baseURI);
async function loadRegion(signal) {
  asked = true;
  try {
    const response = await fetch(url('data/school-zones-korea.bin'), { signal });
    if (!response.ok) throw Error(response.status);
    const buffer = await response.arrayBuffer();
    if (signal.aborted) return;
    korea = buffer;
    tell();
  } catch {
    if (signal.aborted) return;
    korea = null;
    retry = setTimeout(() => { asked = false; }, 30000);
  }
}

function follow() {
  const g = globalThis.__game, p = g?.st?.pos, chunks = g?.manifest?.chunks;
  if (!p || !chunks || !session || !seoul) return;
  if (!asked && !chunks[Math.floor(p.x / 500) + ',' + Math.floor(p.z / 500)]) {
    loadRegion(session.signal);
  }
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
  if (!session && globalThis.document) {
    session = new AbortController();
    const { signal } = session;
    fetch(url('data/school-zones.json'), { signal }).then(r => r.json()).catch(() => []).then(rows => {
      if (signal.aborted) return;
      seoul = Array.isArray(rows) ? rows : [];
      tell();
    });
    interval = setInterval(follow, 1000);
  }
  return () => {
    if (!subs.delete(fn) || subs.size || !session) return;
    session.abort();
    clearInterval(interval);
    clearTimeout(retry);
    session = seoul = korea = sent = null;
    list = [];
    asked = false;
    sx = Infinity;
  };
}
