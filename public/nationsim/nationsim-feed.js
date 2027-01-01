// NationSim tile feed: reference client decoder (ES module, no dependencies, NOT imported by the game).
// The client never simulates: it decodes trip segments and interpolates positions on demand.
// Wire format: research/nationsim/tiles.py. Frame: meters from SEOUL_ORIGIN, x east, z south, 1 km tiles.
// Intended to be copied to public/nationsim/ and loaded lazily only when a flag is on
// (URL ?nationsim=<ws-url or 1>, or localStorage 'nationsim').

const HEADER = 56, REC = 20, TILE = 1000;
export const ACT = ['home', 'work', 'school', 'shop', 'leisure', 'transit'];

/** Game milliseconds since the clock origin (clock.py): 90 real s per game hour = 25 real ms per game second. */
export function gameMsFromUtc(utcMs, { originUtcMs = 0, realMsPerGameSecond = 25 } = {}) {
  const step = Number.isFinite(realMsPerGameSecond) && realMsPerGameSecond > 0 ? realMsPerGameSecond : 25;
  const u = Number.isFinite(utcMs) ? utcMs : 0;
  const o = Number.isFinite(originUtcMs) ? originUtcMs : 0;
  return ((u - o) / step) * 1000;
}

/** World clock (clock.py): { day, hour, weekday (0 = Monday), weekend } at UTC ms; never the local time zone. */
export function gameClock(utcMs, clock = {}) {
  const s = gameMsFromUtc(utcMs, clock) / 1000, day = Math.floor(s / 86400), weekday = (((clock.originWeekday || 0) + day) % 7 + 7) % 7;
  return { day, hour: (s - day * 86400) / 3600, weekday, weekend: weekday >= 5 };
}

export const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)];

// Check the fixed blocks while indexing, without decoding every path in the city.
function checkTile(dv, off, size) {
  if (size < HEADER) throw new Error('truncated NSIM tile');
  if (dv.getUint32(off, true) !== 0x4d49534e || dv.getUint8(off + 4) !== 1 || dv.getUint16(off + 6, true) !== REC) {
    throw new Error('not an NSIM v1 tile');
  }
  const fl = dv.getUint8(off + 5), count = dv.getUint32(off + 24, true);
  const stride = REC + (fl & 8 ? 10 : 0) + (fl & (16 | 64) ? 1 : 0);
  if (HEADER + count * stride > size) throw new Error('truncated NSIM tile records');
  const ms = dv.getFloat64(off + 16, true);
  if (!Number.isFinite(ms) || !Number.isFinite(dv.getFloat32(off + 28, true)) || (fl & 16 && fl & 64)) {
    throw new Error('invalid NSIM tile header');
  }
  return ms;
}

/** Decode one tile message. Positions in meters (absolute frame), times in game ms. With the identity block
 * (header flag 8) each record also has hx, hz (home), wx, wz (work or school) in meters and age (band 0..13).
 * With the path block (flag 16) a transit record may have path = [x, z, g, ...]: waypoints along roads, g = fraction
 * of [t0, t1] (first = position at t0), ending with tx, tz, 1. Flag 32: ug = [1 if underground from this waypoint on, 0].
 * Flag 64: path and ug from the compact block. */
export function decodeTile(buf) {
  if (!buf) throw new Error('truncated NSIM tile');
  const dv = new DataView(buf), snapMs = checkTile(dv, 0, buf.byteLength);
  const tx = dv.getInt32(8, true), tz = dv.getInt32(12, true), count = dv.getUint32(24, true);
  const ox = tx * TILE, oz = tz * TILE, density = [], fl = dv.getUint8(5), io = HEADER + count * REC;
  const recs = new Array(count);
  let po = io + (fl & 8 ? count * 10 : 0), withPath = [];
  // Store shared points in parallel arrays, with no per-waypoint object allocation.
  const xs = [], zs = [], successor = [], bytes = new Uint8Array(buf);
  const vr = () => {
    let v = 0;
    for (let s = 0; s <= 28 && po < bytes.length; s += 7) {
      const b = bytes[po++];
      if (s === 28 && b > 15) break;
      v |= (b & 127) << s;
      if (b < 128) return v >>> 0;
    }
    throw new Error('invalid NSIM path integer');
  };
  const zz = (v = vr()) => (v & 1 ? -(v + 1) / 2 : v / 2), mt = q => Math.floor((dv.getInt16(q, true) + 5) / 10);
  for (let k = 0; k < 6; k++) density.push(dv.getUint32(32 + 4 * k, true));
  for (let i = 0, o = HEADER; i < count; i++, o += REC) {
    const flags = dv.getUint8(o + 6), u = flags & 1 ? 10 : 0.1;
    recs[i] = {
      id: dv.getUint32(o, true), act: dv.getUint8(o + 4), arch: dv.getUint8(o + 5), flags, dest: dv.getUint8(o + 7),
      fx: ox + dv.getInt16(o + 8, true) * 0.1, fz: oz + dv.getInt16(o + 10, true) * 0.1,
      tx: ox + dv.getInt16(o + 12, true) * u, tz: oz + dv.getInt16(o + 14, true) * u,
      t0: snapMs + dv.getInt16(o + 16, true) * 1000, t1: snapMs + dv.getUint16(o + 18, true) * 1000,
    };
    if (fl & 8) {
      const q = io + i * 10, rc = recs[i];
      rc.hx = ox + dv.getInt16(q, true) * 10; rc.hz = oz + dv.getInt16(q + 2, true) * 10;
      rc.wx = ox + dv.getInt16(q + 4, true) * 10; rc.wz = oz + dv.getInt16(q + 6, true) * 10; rc.age = dv.getUint8(q + 8);
    }
    if (fl & 16) {
      if (po >= buf.byteLength) throw new Error('truncated NSIM path');
      const n = dv.getUint8(po++);
      if (!n) continue;
      if (po + n * 6 > buf.byteLength) throw new Error('truncated NSIM waypoints');
      const r = recs[i], p = r.path = [];
      let g = 0;
      for (let k = 0; k < n; k++, po += 6) {
        const next = dv.getUint16(po + 4, true);
        if ((!k && next) || next < g) throw new Error('invalid NSIM path fraction');
        g = next;
        p.push(ox + dv.getInt16(po, true) * 0.1, oz + dv.getInt16(po + 2, true) * 0.1, g / 65535);
      }
      p.push(r.tx, r.tz, 1);
      withPath.push(r);
    }
    if (fl & 64) {
      const h = vr(), n = h >>> 2;
      if (!h) continue;
      if (!n || (h & 2 && !(fl & 32)) || n - 1 > buf.byteLength - po) throw new Error('invalid NSIM path header');
      const r = recs[i], p = r.path = [];
      let x = mt(o + 8), z = mt(o + 10), prev = -1, run = 0, g = 0, dg = 0, distance = 0;
      if (h & 1) { x += zz(); z += zz(); }
      p.push(ox + x, oz + z, 0);
      for (let k = 1; k < n; k++) {
        const lx = x, lz = z;
        let j;
        if (run) {
          run--;
          j = successor[prev];
        } else {
          const a = vr();
          if (a & 1) {
            j = xs.length;
            xs.push(x + zz(a >>> 1));
            zs.push(z + zz());
          } else if (a & 2) j = xs.length - 1 - (a >>> 2);
          else { run = a >>> 2; j = successor[prev]; }
        }
        if (j === undefined || j < 0 || run >= n - k) throw new Error('invalid NSIM waypoint reference');
        if (prev >= 0) successor[prev] = j;
        prev = j;
        x = xs[j];
        z = zs[j];
        const step = Math.floor(Math.sqrt((x - lx) ** 2 + (z - lz) ** 2) + 0.5);
        const predicted = distance ? Math.min(65535, g + Math.floor(dg * step / distance + 0.5)) : g;
        dg = predicted + zz() - g;
        g += dg;
        if (dg < 0 || g > 65535) throw new Error('invalid NSIM path fraction');
        distance = step;
        p.push(ox + x, oz + z, g / 65535);
      }
      p.push(r.tx, r.tz, 1);
      if (fl & 32) {
        const u = r.ug = [];
        for (let v = 0; u.length < n; v ^= 1) {
          const c = h & 2 ? vr() : n;
          if (c > n - u.length || (!c && (v || u.length))) throw new Error('invalid NSIM underground run');
          for (let k = 0; k < c; k++) u.push(v);
        }
      }
    }
  }
  if (fl & 16 && fl & 32) for (const r of withPath) {
    const n = r.path.length / 3 - 1, bytes = (n + 7) >> 3;
    if (po + bytes > buf.byteLength) throw new Error('truncated NSIM underground flags');
    r.ug = [];
    for (let k = 0; k < n; k++) r.ug.push(dv.getUint8(po + (k >> 3)) >> (k & 7) & 1);
    po += bytes;
  }
  return { tx, tz, flags: fl, snapMs, agentScale: dv.getFloat32(28, true), density, recs };
}


// Validate the directory once. The feed only slices tiles near the player.
function indexHour(buf, expectedHour) {
  if (!buf || buf.byteLength < 16) throw new Error('truncated NSPK hour pack');
  const dv = new DataView(buf), entries = new Map();
  if (dv.getUint32(0, true) !== 0x4b50534e || dv.getUint8(4) !== 1) throw new Error('not an NSPK v1 hour pack');
  const size = dv.getUint16(6, true), count = dv.getUint32(8, true), hour = dv.getUint32(12, true);
  if (hour > 23 || (expectedHour !== undefined && expectedHour !== hour)) throw new Error('unexpected NSPK hour');
  let end = 16 + count * size, snapshot;
  if (size < 16 || end > buf.byteLength) throw new Error('invalid NSPK index');
  for (let i = 0, o = 16; i < count; i++, o += size) {
    const tx = dv.getInt32(o, true), tz = dv.getInt32(o + 4, true), key = `${tx}_${tz}`;
    const off = dv.getUint32(o + 8, true), len = dv.getUint32(o + 12, true);
    if (entries.has(key) || off < end || off + len > buf.byteLength) throw new Error('invalid NSPK tile entry');
    const ms = checkTile(dv, off, len);
    if (dv.getInt32(off + 8, true) !== tx || dv.getInt32(off + 12, true) !== tz ||
        (ms % 864e5 + 864e5) % 864e5 !== hour * 36e5 || (i && ms !== snapshot)) {
      throw new Error('mismatched NSPK tile ' + key);
    }
    snapshot = ms;
    end = off + len;
    entries.set(key, o);
  }
  return {
    entries,
    read(key) {
      const o = entries.get(key);
      if (o === undefined) return null;
      const off = dv.getUint32(o + 8, true);
      return buf.slice(off, off + dv.getUint32(o + 12, true));
    },
  };
}

/** A map from tile keys to NSIM blobs. Optionally check against the hour in the filename. */
export function unpackHour(buf, expectedHour) {
  const { entries, read } = indexHour(buf, expectedHour);
  const out = new Map();
  for (const key of entries.keys()) out.set(key, read(key));
  return out;
}

/** Position of a decoded record at game time nowMs (game milliseconds). Returns [x, z]. Follows the waypoints
 * (path block) when the record has them. */
export function positionAt(rec, nowMs) {
  const f = frac(rec, nowMs), p = rec.path;
  if (!p || p.length < 6) return [rec.fx + (rec.tx - rec.fx) * f, rec.fz + (rec.tz - rec.fz) * f];
  const i = seek(p, f), d = p[i + 5] - p[i + 2], u = d > 0 ? Math.min(1, Math.max(0, (f - p[i + 2]) / d)) : 1;
  return [p[i] + (p[i + 3] - p[i]) * u, p[i + 1] + (p[i + 4] - p[i + 1]) * u];
}
const frac = (rec, nowMs) => {
  if (!Number.isFinite(nowMs) || !Number.isFinite(rec?.t0) || !Number.isFinite(rec?.t1)) return 0;
  return Math.min(1, Math.max(0, (nowMs - rec.t0) / Math.max(rec.t1 - rec.t0, 1e-3)));
};
const seek = (p, f) => {
  let i = 0;
  const last = p.length - 6;
  while (i < last && p[i + 5] < f) i += 3;
  return Math.max(0, i);
};

/** True while the record's agent is underground (subway) at nowMs. */
export function underAt(rec, nowMs) {
  const f = frac(rec, nowMs);
  return !!rec.ug && !!rec.path && rec.path.length >= 6 && f < 1 && rec.ug[seek(rec.path, f) / 3] === 1;
}

function normWs(u) {
  let s = typeof u === 'string' ? u.trim() : '';
  if (!s || s === '0') return '';
  if (/^https:\/\//i.test(s)) s = 'wss://' + s.slice(8);
  else if (/^http:\/\//i.test(s)) s = 'ws://' + s.slice(7);
  else if (/^wss?:\/\//i.test(s)) s = s.replace(/^wss?:/i, p => p.toLowerCase());
  else return '';
  try {
    const p = new URL(s);
    return (p.protocol === 'ws:' || p.protocol === 'wss:') && p.host ? s : '';
  } catch {
    return '';
  }
}

const consentKey = 'seoulworld-rpg.community.allow';
function endpoint(wsUrl) {
  try {
    const u = new URL(wsUrl);
    if (u.username || u.password || u.hash || u.search) return '';
    if (u.protocol === 'wss:' || (u.protocol === 'ws:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))) return u.href;
  } catch { /* no paired server */ }
  return '';
}

function wsConnectUrl(wsStr, tok) {
  const t = typeof tok === 'string' ? tok.trim() : '';
  if (!t || !wsStr) return wsStr;
  try {
    const u = new URL(wsStr);
    if (!u.searchParams.has('token')) u.searchParams.set('token', t);
    return u.href;
  } catch {
    return wsStr;
  }
}

function httpOrigin(wsStr) {
  if (!wsStr) return '';
  try {
    const u = new URL(wsStr);
    if (u.protocol === 'ws:') u.protocol = 'http:';
    else if (u.protocol === 'wss:') u.protocol = 'https:';
    else return '';
    return u.origin;
  } catch {
    return '';
  }
}

function authHeaders(wsStr, tok) {
  let t = '';
  let hasUrlToken = false;
  if (wsStr) {
    try {
      const sp = new URL(wsStr).searchParams;
      if (sp.has('token')) {
        hasUrlToken = true;
        t = (sp.get('token') || '').trim();
      }
    } catch { /* ignore */ }
  }
  if (!hasUrlToken) t = typeof tok === 'string' ? tok.trim() : '';
  return t ? { Authorization: `Bearer ${t}` } : {};
}

/**
 * Subscribe to the 3x3 tiles around the player. Never throws into the caller.
 * opts: wsUrl, staticBase (`${staticBase}/nsim_${tx}_${tz}_${hour}.bin`, or with pack: true one hour pack
 * `${staticBase}/nsim_h${hour}.bin` fetched once per game hour and cached), getPlayerXZ() -> [x, z] or {x, z},
 * nowMs() -> UTC ms (default Date.now), clock: { originUtcMs, realMsPerGameSecond, originWeekday },
 * reconnect (default true when wsUrl is set), reconnectBaseMs (default 1000), reconnectMaxMs (default 30000),
 * token (optional bearer/query auth token for backbone.py --token).
 * Returns { segmentsNear(x, z, radiusM) -> [{ id, activity, archetype, x, z, hx, hz, wx, wz, age, path, under }],
 * agent(id) -> latest segment of one agent or null (for click or talk; scans the cached tiles, call it on demand only),
 * ask(id, ms = 4000) -> Promise of the server's facts about one agent (talk.py: archetype, region, today's plan, day
 * context) or null (static mode, no link, timeout, refused); one {"agent": id, "rid": n} text request per call,
 * status() -> { mode, wsUrl, connected, retries, tiles, lastSnapMs },
 * world(ms = 4000) -> Promise of server world snapshot over WS or GET /api/world fallback, or null,
 * chat(id, text, ms = 8000) -> Promise of citizen chat reply over WS or POST /api/chat fallback, or null,
 * setServer(newWsUrl, { persist = false, token } = {}) -> switch/reconnect/disconnect server at runtime and return status(),
 * clock() -> gameClock(now), busy() -> true while the first tiles of the current area are still on their way,
 * agentScale(), stop() }. hx, hz, wx, wz, age are undefined when the tile has no identity block, path without a path block,
 * under (true while in the subway) without an underground block.
 * Static hourly tiles hold one baked day. Their times are shifted to the current game day.
 * Each view retries failed downloads after one, two and four polls. Missing individual tiles can be empty.
 */
export function start({
  wsUrl = '',
  staticBase,
  pack = false,
  getPlayerXZ,
  areaAt = (x, z) => globalThis.__game?.areaAt?.(x, z),
  nowMs = Date.now,
  clock = {},
  reconnect = true,
  reconnectBaseMs = 1000,
  reconnectMaxMs = 30000,
  token = '',
} = {}) {
  const tiles = new Map();
  const baseMs = Number.isFinite(reconnectBaseMs) && reconnectBaseMs > 0 ? reconnectBaseMs : 1000;
  const maxMs = Number.isFinite(reconnectMaxMs) && reconnectMaxMs >= baseMs ? reconnectMaxMs : Math.max(30000, baseMs);
  let activeToken = typeof token === 'string' ? token.trim() : '';
  let activeWsUrl = normWs(wsUrl);
  let ws = null, center = '', slot = null, timer = 0, reconnTimer = 0, retries = 0, lastSnapMs = null, gen = 0;
  let logged = false, stopped = false, useStatic = !activeWsUrl, loading = null, subT = 0, packH = -1, packP = null, rid = 0;
  let attempts = 0, retryIn = 0, retryKeys = null, subCenter = '';
  const pending = new Map();
  const aborts = new Set();

  const done = (r, v) => {
    const e = pending.get(r);
    if (!e) return;
    pending.delete(r);
    clearTimeout(e.t);
    e.ok(v);
  };
  const fail = () => { for (const r of [...pending.keys()]) done(r, null); };
  const sendReq = (payload, key, ms) => {
    const r = ++rid;
    const waitMs = Number.isFinite(ms) && ms > 0 ? ms : 4000;
    return new Promise((ok) => {
      const t = setTimeout(() => done(r, null), waitMs);
      pending.set(r, { key, ok, t });
      try {
        ws.send(JSON.stringify({ ...payload, rid: r }));
      } catch {
        done(r, null);
      }
    });
  };
  const httpJson = async (path, opts, ms, acceptStructured503 = false) => {
    if (stopped || !activeWsUrl || typeof fetch !== 'function') return null;
    const origin = httpOrigin(activeWsUrl);
    if (!origin) return null;
    const myGen = gen;
    const waitMs = Number.isFinite(ms) && ms > 0 ? ms : 4000;
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    if (ac) aborts.add(ac);
    const t = setTimeout(() => { try { ac?.abort(); } catch { /* ignore */ } }, waitMs);
    try {
      const headers = Object.assign({}, opts?.headers, authHeaders(activeWsUrl, activeToken));
      const r = await fetch(origin + path, Object.assign({}, opts, { headers, signal: ac?.signal }));
      if (!r || stopped || myGen !== gen || ac?.signal?.aborted) return null;
      if (r.ok) {
        const body = await r.json();
        if (stopped || myGen !== gen || ac?.signal?.aborted) return null;
        return body;
      }
      if (acceptStructured503 && r.status === 503) {
        const body = await r.json();
        if (stopped || myGen !== gen || ac?.signal?.aborted) return null;
        if (body && typeof body === 'object' && body.available === false) return body;
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(t);
      if (ac) aborts.delete(ac);
    }
  };

  const log = (e) => { if (!logged) { logged = true; console.warn('[nationsim] feed disabled or degraded:', e?.message || e); } };
  let liveClock = null, state = null, box = null, pairing = 0;
  const gameNow = () => gameMsFromUtc(nowMs(), liveClock || clock);
  const unbind = () => {
    pairing++;
    box?.close();
    box = null;
  };
  const bind = async (create = false) => {
    unbind();
    const turn = pairing, server = endpoint(activeWsUrl);
    if (!server || stopped) return false;
    try {
      const raw = localStorage.getItem(consentKey);
      if (!raw) return false;
      const cfg = JSON.parse(raw);
      if (cfg?.server !== server || !/^[0-9a-f]{32}$/.test(cfg.instance) || !cfg.grant) return false;
      const allowed = () => {
        try { return localStorage.getItem(consentKey) === raw; }
        catch { return false; }
      };
      const { outbox } = await import('./community.js');
      if (turn !== pairing || stopped || !allowed()) return false;
      box = outbox({ server, instance: cfg.instance, grant: cfg.grant, allowed, create,
        send: community => turn === pairing && !stopped && !useStatic && ws?.readyState === 1 && allowed() && state?.instance === cfg.instance
          ? sendReq({ community }, 'community', 4000) : null });
      return state ? box.sync(state) : box.ready;
    } catch { return false; }
  };
  const acceptState = s => {
    if (s?.v !== 1 || s.world !== 'seoulworld-rpg' || !/^[0-9a-f]{32}$/.test(s.instance)
        || !Number.isSafeInteger(s.rev) || s.rev < 0 || !Number.isFinite(s.gameS) || s.gameS < 0
        || !Number.isFinite(s.msPerS) || s.msPerS < 1 / 3.6 || s.msPerS > 1000
        || !Number.isInteger(s.weekday0) || s.weekday0 < 0 || s.weekday0 > 6
        || (state && state.instance !== s.instance)) {
      // A proxy can replace the backend without closing its browser socket.
      // Quarantine this connection before another observation can leave.
      const unexpected = ws;
      dropSocket(new Error('unexpected community handshake'), true);
      try { unexpected?.close(); } catch { /* already gone */ }
      return;
    }
    if (state && s.rev < state.rev) return;
    admitted();
    state = s;
    liveClock = { originUtcMs: nowMs() - s.gameS * s.msPerS, realMsPerGameSecond: s.msPerS, originWeekday: s.weekday0 };
    box?.sync(s);
  };
  const around = () => {
    const p = getPlayerXZ(), [cx, cz] = tileOf(Array.isArray(p) ? p[0] : p.x, Array.isArray(p) ? p[1] : p.z), keys = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) keys.push(`${cx + dx}_${cz + dz}`);
    return keys;
  };
  // shift: whole game days between the tile snapshot and now (static tiles are one baked day; live tiles 0)
  const put = (t) => {
    t.shift = Math.round((gameNow() - t.snapMs) / 864e5) * 864e5;
    lastSnapMs = t.snapMs;
    tiles.set(`${t.tx}_${t.tz}`, t);
    subT = 0;
  };
  const seg = (rec, x, z, now) => ({ id: rec.id, activity: ACT[rec.act] || 'home', archetype: rec.arch, x, z, hx: rec.hx, hz: rec.hz, wx: rec.wx, wz: rec.wz, age: rec.age, path: rec.path, ...(rec.ug && { under: underAt(rec, now) }) });
  const prune = (keys) => { for (const k of tiles.keys()) if (!keys.includes(k)) tiles.delete(k); };
  const readStatic = async (file) => {
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    if (ac) aborts.add(ac);
    const timeout = ac && setTimeout(() => ac.abort(), 8000);
    try {
      const response = await fetch(`${staticBase}/${file}`, ac ? { signal: ac.signal } : undefined);
      if (!response?.ok) {
        // An unoccupied tile normally has no individual file.
        if (!pack && (!response?.status || response.status === 404)) return null;
        throw new Error('failed to load ' + file);
      }
      return await response.arrayBuffer();
    } finally {
      if (ac) { clearTimeout(timeout); aborts.delete(ac); }
    }
  };
  const fetchStatic = async (keys, h) => {
    if (!staticBase) return;
    // Only the latest neighborhood may update the cache, even on a return trip within one hour.
    const batch = loading = {};
    const current = () => !stopped && useStatic && batch === loading;
    const missing = [];
    try {
      if (pack) {
        if (packH !== h || !packP) {
          packH = h;
          packP = readStatic(`nsim_h${h}.bin`).then(b => indexHour(b, h));
        }
        const index = await packP;
        if (!current()) return;
        const next = [];
        for (const key of keys) {
          const b = index.read(key);
          if (b) next.push(decodeTile(b));
        }
        // Decode the entire neighborhood before publishing any of it.
        tiles.clear();
        lastSnapMs = null;
        for (const t of next) put(t);
      } else {
        await Promise.all(keys.map(async key => {
          try {
            const b = await readStatic(`nsim_${key}_${h}.bin`);
            if (!current()) return;
            if (!b) { tiles.delete(key); return; }
            const t = decodeTile(b);
            if (`${t.tx}_${t.tz}` !== key || (t.snapMs % 864e5 + 864e5) % 864e5 !== h * 36e5) {
              throw new Error('mismatched NSIM tile ' + key);
            }
            put(t);
          } catch (e) {
            if (current()) { missing.push(key); log(e); }
          }
        }));
      }
    } catch (e) {
      if (current()) {
        packP = null;
        missing.push(...keys);
        log(e);
      }
    } finally {
      if (current()) {
        loading = null;
        if (!tiles.size) lastSnapMs = null;
        // A transient failure must recover for a stationary player. Bound retries per view.
        if (missing.length && attempts < 3) {
          retryKeys = missing;
          retryIn = 2 ** attempts++;
        }
      }
    }
  };
  const status = () => ({
    mode: stopped || !activeWsUrl ? 'static' : (ws && ws.readyState === 1 ? 'live' : (reconnTimer || ws?.readyState === 0 ? 'reconnecting' : 'static')),
    wsUrl: activeWsUrl,
    connected: !stopped && !!ws && ws.readyState === 1,
    retries: ws?.readyState === 1 ? 0 : retries,
    tiles: tiles.size,
    lastSnapMs,
  });
  const dropSocket = (err, foreign = false) => {
    box?.detach(foreign);
    state = null;
    ws = null;
    subT = 0;
    fail();
    if (err) log(err);
    // Enter local play only once per outage. Failed socket retries must
    // preserve local actors, the hour pack and the per-view fetch limit.
    if (!useStatic) {
      if (liveClock) { tiles.clear(); lastSnapMs = null; }
      useStatic = true;
      center = '';
      slot = null;
      if (!stopped && staticBase) poll();
    }
    if (!stopped && activeWsUrl && reconnect && !reconnTimer) {
      const exp = Math.min(maxMs, baseMs * (2 ** Math.min(retries, 10)));
      const jitter = 0.8 + Math.random() * 0.4;
      retries++;
      reconnTimer = setTimeout(() => {
        reconnTimer = 0;
        if (!stopped && activeWsUrl) connect();
      }, Math.max(10, Math.round(exp * jitter)));
    }
  };
  // An overloaded server can accept the socket and then close with 1013.
  // Keep the local neighborhood and backoff until the first live response.
  function admitted() {
    if (!useStatic) return;
    retries = 0;
    logged = false;
    useStatic = false;
    loading = packP = null;
    tiles.clear();
    lastSnapMs = null;
  }
  const connect = () => {
    if (stopped || !activeWsUrl) return;
    if (reconnTimer) { clearTimeout(reconnTimer); reconnTimer = 0; }
    let sock;
    try {
      sock = new WebSocket(wsConnectUrl(activeWsUrl, activeToken));
      ws = sock;
      sock.binaryType = 'arraybuffer';
    } catch (e) {
      dropSocket(e);
      return;
    }
    sock.onopen = () => {
      if (stopped || ws !== sock) return;
      subCenter = '';
      poll();
    };
    sock.onmessage = (ev) => {
      if (stopped || ws !== sock) return;
      try {
        if (typeof ev.data !== 'string') {
          const b = ev.data instanceof ArrayBuffer ? ev.data : ArrayBuffer.isView(ev.data)
            ? ev.data.buffer.slice(ev.data.byteOffset, ev.data.byteOffset + ev.data.byteLength) : null;
          if (b) {
            const tile = decodeTile(b);
            admitted();
            put(tile);
          }
          return;
        }
        const m = JSON.parse(ev.data);
        if (m && Object.hasOwn(m, 'communityState')) { acceptState(m.communityState); return; }
        // A legacy server may have no actors in any requested tile.
        if (Number.isFinite(m?.hb)) admitted();
        if (!m || typeof m !== 'object' || m.rid === undefined) return;
        const e = pending.get(m.rid);
        if (e) done(m.rid, m[e.key] ?? null);
      } catch (e) {
        log(e);
      }
    };
    sock.onerror = () => {
      if (stopped || ws !== sock) return;
      dropSocket(new Error('websocket error'));
      try { sock.close(); } catch { /* ignore */ }
    };
    sock.onclose = () => {
      if (stopped || ws !== sock) return;
      dropSocket(null);
    };
  };
  function poll() {
    try {
      if (state && !useStatic && !stopped) box?.flush(Date.now());
      const keys = around(), c = keys[4], nextSlot = Math.floor(gameNow() / 3.6e6);
      if (useStatic) {
        if (c !== center || nextSlot !== slot) {
          if (nextSlot !== slot) tiles.clear();
          else prune(keys);
          if (!tiles.size) lastSnapMs = null;
          attempts = retryIn = 0;
          center = c;
          slot = nextSlot;
          fetchStatic(keys, (slot % 24 + 24) % 24);
        } else if (retryIn && --retryIn === 0) {
          fetchStatic(retryKeys, (slot % 24 + 24) % 24);
        }
      }
      if (ws && ws.readyState === 1 && c !== subCenter) {
        subCenter = c;
        if (!useStatic) prune(keys);
        subT = Date.now();
        ws.send(JSON.stringify({ sub: keys }));
      }
    } catch (e) { log(e); }
  }
  try {
    bind();
    if (!useStatic) connect();
    poll();
    timer = setInterval(poll, 1000);
  } catch (e) { log(e); }
  return {
    segmentsNear(x, z, radiusM) {
      const out = [];
      try {
        const now = gameNow(), r2 = radiusM * radiusM;
        for (const t of tiles.values()) {
          const ox = t.tx * TILE, oz = t.tz * TILE;
          if (x < ox - radiusM || x > ox + TILE + radiusM || z < oz - radiusM || z > oz + TILE + radiusM) continue;
          for (const rec of t.recs) {
            const [px, pz] = positionAt(rec, now - t.shift);
            if ((px - x) ** 2 + (pz - z) ** 2 <= r2) out.push(seg(rec, px, pz, now - t.shift));
          }
        }
      } catch (e) { log(e); return []; }
      return out;
    },
    agent(id) {
      try {
        let best = null, bt = null;
        for (const t of tiles.values()) for (const rec of t.recs) if (rec.id === id && (!bt || t.snapMs > bt.snapMs)) { best = rec; bt = t; }
        if (!best) return null;
        const n = gameNow() - bt.shift, [x, z] = positionAt(best, n);
        return Object.assign(seg(best, x, z, n), { dest: ACT[best.dest] || 'home', from: [best.fx, best.fz], to: [best.tx, best.tz], t0: best.t0 + bt.shift, t1: best.t1 + bt.shift, tile: `${bt.tx}_${bt.tz}`, snapMs: bt.snapMs, estimated: !!(bt.flags & 1) });
      } catch (e) { log(e); return null; }
    },
    ask(id, ms = 4000) {
      if (useStatic || stopped || ws?.readyState !== 1) return Promise.resolve(null);
      return sendReq({ agent: id }, 'agent', ms);
    },
    status,
    communityId: () => state?.instance ?? null,
    community() {
      return { instance: state?.instance ?? null, revision: state?.rev ?? null, ...box?.status() };
    },
    // Explicit pairing with a live, trusted host. A URL parameter cannot opt in.
    async joinCommunity(server, instance) {
      const url = endpoint(server);
      if (stopped || !url || url !== endpoint(activeWsUrl) || !state || instance !== state.instance) return false;
      let prior, raw;
      try {
        const current = JSON.parse(localStorage.getItem(consentKey) || 'null');
        if (current?.server === url && current.instance === instance && current.grant) return bind();
        // Never overwrite a pending branch. Switching worlds requires an
        // explicit leave, even when a server reuses the same address.
        if (current) return false;
        prior = localStorage.getItem('nationsim');
        raw = JSON.stringify({ server: url, instance, grant: crypto.randomUUID() });
        localStorage.setItem('nationsim', url);
        localStorage.setItem(consentKey, raw);
        if (await bind(true)) return true;
      } catch { /* No persistence, no consent. */ }
      try {
        if (raw && localStorage.getItem(consentKey) === raw) localStorage.removeItem(consentKey);
        if (raw && localStorage.getItem('nationsim') === url) {
          if (prior) localStorage.setItem('nationsim', prior);
          else localStorage.removeItem('nationsim');
        }
      } catch { /* storage blocked */ }
      return false;
    },
    async leaveCommunity() {
      unbind();
      try {
        const raw = localStorage.getItem(consentKey);
        if (!raw) return true;
        // Keep a compact deletion target that no tab can treat as a grant.
        // A later call can finish after a blocked database or a page close.
        const cfg = JSON.parse(raw);
        const [server, instance, grant] = cfg.drop ?? [cfg.server, cfg.instance, cfg.grant];
        if (!server || !instance || !grant) return false;
        const marker = JSON.stringify({ drop: [server, instance, grant] });
        if (!cfg.drop) {
          try { localStorage.setItem(consentKey, marker); }
          catch {
            // A full profile may still allow removal. Revoke other tabs even
            // when they cannot receive a new marker. Never erase a new grant.
            try { if (localStorage.getItem(consentKey) === raw) localStorage.removeItem(consentKey); }
            catch { /* still invalidate the database record below */ }
          }
        }
        const { forget } = await import('./community.js');
        if (!await forget({ server, instance, grant })) return false;
        if (localStorage.getItem(consentKey) === marker) localStorage.removeItem(consentKey);
        return localStorage.getItem(consentKey) !== raw;
      } catch { return false; }
    },
    observe(kind) {
      // Local play can continue while offline. A connected legacy server
      // without a matching handshake cannot contribute to the saved world.
      if (!box || stopped || (ws?.readyState === 1 && !state)) return false;
      try {
        const p = getPlayerXZ(), [x, z] = Array.isArray(p) ? p : [p.x, p.z];
        if (Number.isFinite(x) && Number.isFinite(z)) return box.observe(kind, areaAt(x, z)?.sido);
      } catch { /* area not loaded */ }
      return false;
    },
    world(ms = 4000) {
      if (stopped || !activeWsUrl) return Promise.resolve(null);
      if (ws && ws.readyState === 1) return sendReq({ world: 1 }, 'world', ms);
      return httpJson('/api/world', { method: 'GET' }, ms, false);
    },
    chat(id, text, ms = 8000) {
      if (stopped || !activeWsUrl) return Promise.resolve(null);
      const payload = { id, text: String(text ?? '') };
      if (ws && ws.readyState === 1) return sendReq({ chat: payload }, 'chat', ms);
      return httpJson('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }, ms, true);
    },
    setServer(newWsUrl, { persist = false, token } = {}) {
      if (stopped) return status();
      gen++;
      if (reconnTimer) { clearTimeout(reconnTimer); reconnTimer = 0; }
      const prev = ws;
      ws = null;
      try { prev?.close(); } catch { /* ignore */ }
      fail();
      for (const ac of aborts) { try { ac.abort(); } catch { /* ignore */ } }
      aborts.clear();
      retries = 0;
      center = '';
      slot = null;
      packH = -1;
      loading = packP = null;
      subT = 0;
      logged = false;
      tiles.clear();
      lastSnapMs = null;
      if (token !== undefined || normWs(newWsUrl) !== activeWsUrl) activeToken = typeof token === 'string' ? token.trim() : '';
      activeWsUrl = normWs(newWsUrl);
      liveClock = state = null;
      bind();
      useStatic = !activeWsUrl;
      if (persist) {
        try {
          if (typeof localStorage !== 'undefined') {
            if (activeWsUrl) localStorage.setItem('nationsim', activeWsUrl);
            else localStorage.removeItem('nationsim');
          }
        } catch { /* ignore */ }
      }
      if (activeWsUrl) connect();
      else poll();
      return status();
    },
    clock: () => gameClock(nowMs(), liveClock || clock),
    hourSeconds() {
      const step = (liveClock || clock).realMsPerGameSecond;
      return Number.isFinite(step) && step > 0 ? step * 3.6 : 90;
    },
    busy: () => !stopped && (!!loading || (!useStatic && (!ws || ws.readyState === 0 || (subT > 0 && Date.now() - subT < 3000)))),
    agentScale: () => { for (const t of tiles.values()) return t.agentScale; return 1; },
    stop() {
      stopped = true;
      state = null;
      unbind();
      gen++;
      if (timer) { clearInterval(timer); timer = 0; }
      if (reconnTimer) { clearTimeout(reconnTimer); reconnTimer = 0; }
      const prev = ws;
      ws = null;
      try { prev?.close(); } catch { /* ignore */ }
      for (const ac of aborts) { try { ac.abort(); } catch { /* ignore */ } }
      aborts.clear();
      packH = -1;
      loading = packP = null;
      tiles.clear();
      lastSnapMs = null;
      fail();
    },
  };
}
