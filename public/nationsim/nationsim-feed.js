// NationSim tile feed: reference client decoder (ES module, no dependencies, NOT imported by the game).
// The client never simulates: it decodes trip segments and interpolates positions on demand.
// Wire format: research/nationsim/tiles.py. Frame: meters from SEOUL_ORIGIN, x east, z south, 1 km tiles.
// Intended to be copied to public/nationsim/ and loaded lazily only when a flag is on
// (URL ?nationsim=<ws-url or 1>, or localStorage 'nationsim').

const HEADER = 56, REC = 20, TILE = 1000;
export const ACT = ['home', 'work', 'school', 'shop', 'leisure', 'transit'];

/** Game milliseconds since the clock origin (clock.py): 90 real s per game hour = 25 real ms per game second. */
export function gameMsFromUtc(utcMs, { originUtcMs = 0, realMsPerGameSecond = 25 } = {}) {
  return ((utcMs - originUtcMs) / realMsPerGameSecond) * 1000;
}

/** World clock (clock.py): { day, hour, weekday (0 = Monday), weekend } at UTC ms; never the local time zone. */
export function gameClock(utcMs, clock = {}) {
  const s = gameMsFromUtc(utcMs, clock) / 1000, day = Math.floor(s / 86400), weekday = (((clock.originWeekday || 0) + day) % 7 + 7) % 7;
  return { day, hour: (s - day * 86400) / 3600, weekday, weekend: weekday >= 5 };
}

export const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)];

/** Decode one tile message. Positions in meters (absolute frame), times in game ms. With the identity block
 * (header flag 8) each record also has hx, hz (home), wx, wz (work or school) in meters and age (band 0..13).
 * With the path block (flag 16) a transit record may have path = [x, z, g, ...]: waypoints along roads, g = fraction
 * of [t0, t1] (first = position at t0), ending with tx, tz, 1. Flag 32: ug = [1 if underground from this waypoint on, 0].
 * Flag 64: path and ug from the compact block. */
export function decodeTile(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4d49534e || dv.getUint8(4) !== 1 || dv.getUint16(6, true) !== REC) throw new Error('not an NSIM v1 tile');
  const tx = dv.getInt32(8, true), tz = dv.getInt32(12, true), snapMs = dv.getFloat64(16, true), count = dv.getUint32(24, true);
  const ox = tx * TILE, oz = tz * TILE, density = [], recs = new Array(count), fl = dv.getUint8(5), io = HEADER + count * REC;
  let po = io + (fl & 8 ? count * 10 : 0), withPath = [];
  const T = [], S = [], vr = () => { let v = 0, s = 1, b; do { b = dv.getUint8(po++); v += (b & 127) * s; s *= 128; } while (b > 127); return v; };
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
      const n = dv.getUint8(po++);
      if (n) { const r = recs[i], p = r.path = []; for (let k = 0; k < n; k++, po += 6) p.push(ox + dv.getInt16(po, true) * 0.1, oz + dv.getInt16(po + 2, true) * 0.1, dv.getUint16(po + 4, true) / 65535); p.push(r.tx, r.tz, 1); withPath.push(r); }
    }
    if (fl & 64) {
      const h = vr(), n = h >> 2, r = recs[i], p = [], d = [0];
      let x = mt(o + 8), z = mt(o + 10), q, L = 0, j, k, g = 0, e = 0;
      if (h & 1) { x += zz(); z += zz(); }
      for (k = 0; k < n; k++) {
        if (k) {
          const a = L-- > 0 ? 0 : vr(), lx = x, lz = z;
          if (a & 1) { x += zz(a >> 1); z += zz(); j = T.push([x, z]) - 1; } else if (a & 2) j = T.length - 1 - (a >> 2); else { if (a) L = a >> 2; j = S[q]; }
          S[q] = q = j; [x, z] = T[j]; d[k] = Math.floor(Math.sqrt((x - lx) ** 2 + (z - lz) ** 2) + 0.5);
          j = Math.min(65535, d[k - 1] ? g + Math.floor((g - e) * d[k] / d[k - 1] + 0.5) : g) + zz(); e = g; g = j;
        }
        p.push(ox + x, oz + z, g / 65535);
      }
      if (n) {
        p.push(r.tx, r.tz, 1); r.path = p;
        if (fl & 32) for (let v = 0, c, u = r.ug = []; u.length < n; v ^= 1) for (c = h & 2 ? vr() : n; c--;) u.push(v);
      }
    }
  }
  if (fl & 16 && fl & 32) for (const r of withPath) { const n = r.path.length / 3 - 1; r.ug = []; for (let k = 0; k < n; k++) r.ug.push(dv.getUint8(po + (k >> 3)) >> (k & 7) & 1); po += (n + 7) >> 3; }
  return { tx, tz, flags: fl, snapMs, agentScale: dv.getFloat32(28, true), density, recs };
}


/** Index an hour pack (bake_static.pack_hour: "NSPK" header, entries tx, tz, offset, length, then the tile blobs).
 * Returns Map "tx_tz" -> ArrayBuffer slice that decodeTile reads unchanged. */
export function unpackHour(buf) {
  const dv = new DataView(buf), out = new Map();
  if (dv.getUint32(0, true) !== 0x4b50534e || dv.getUint8(4) !== 1) throw new Error('not an NSPK v1 hour pack');
  const size = dv.getUint16(6, true), count = dv.getUint32(8, true);
  for (let i = 0, o = 16; i < count; i++, o += size) {
    const off = dv.getUint32(o + 8, true);
    out.set(`${dv.getInt32(o, true)}_${dv.getInt32(o + 4, true)}`, buf.slice(off, off + dv.getUint32(o + 12, true)));
  }
  return out;
}

/** Position of a decoded record at game time nowMs (game milliseconds). Returns [x, z]. Follows the waypoints
 * (path block) when the record has them. */
export function positionAt(rec, nowMs) {
  const f = frac(rec, nowMs), p = rec.path;
  if (!p) return [rec.fx + (rec.tx - rec.fx) * f, rec.fz + (rec.tz - rec.fz) * f];
  const i = seek(p, f), d = p[i + 5] - p[i + 2], u = d > 0 ? (f - p[i + 2]) / d : 1;
  return [p[i] + (p[i + 3] - p[i]) * u, p[i + 1] + (p[i + 4] - p[i + 1]) * u];
}
const frac = (rec, nowMs) => Math.min(1, Math.max(0, (nowMs - rec.t0) / Math.max(rec.t1 - rec.t0, 1e-3)));
const seek = (p, f) => { let i = 0; while (p[i + 5] < f) i += 3; return i; };

/** True while the record's agent is underground (subway) at nowMs. */
export function underAt(rec, nowMs) {
  const f = frac(rec, nowMs);
  return !!rec.ug && f < 1 && rec.ug[seek(rec.path, f) / 3] === 1;
}

/**
 * Subscribe to the 3x3 tiles around the player. Never throws into the caller.
 * opts: wsUrl, staticBase (`${staticBase}/nsim_${tx}_${tz}_${hour}.bin`, or with pack: true one hour pack
 * `${staticBase}/nsim_h${hour}.bin` fetched once per game hour and cached), getPlayerXZ() -> [x, z] or {x, z},
 * nowMs() -> UTC ms (default Date.now), clock: { originUtcMs, realMsPerGameSecond, originWeekday }.
 * Returns { segmentsNear(x, z, radiusM) -> [{ id, activity, archetype, x, z, hx, hz, wx, wz, age, path, under }],
 * agent(id) -> latest segment of one agent or null (for click or talk; scans the cached tiles, call it on demand only),
 * ask(id, ms = 4000) -> Promise of the server's facts about one agent (talk.py: archetype, region, today's plan, day
 * context) or null (static mode, no link, timeout, refused); one {"agent": id, "rid": n} text request per call,
 * clock() -> gameClock(now), busy() -> true while the first tiles of the current area are still on their way,
 * agentScale(), stop() }. hx, hz, wx, wz, age are undefined when the tile has no identity block, path without a path block,
 * under (true while in the subway) without an underground block.
 * Static hourly tiles hold one baked day; their times are shifted to the current game day.
 */
export function start({ wsUrl, staticBase, pack = false, getPlayerXZ, nowMs = Date.now, clock = {} } = {}) {
  const tiles = new Map();
  let ws = null, center = '', hour = -1, timer = 0, logged = false, stopped = false, useStatic = !wsUrl, inflight = 0, subT = 0, packH = -1, packP = null, rid = 0;
  const asks = new Map(), done = (r, v) => { asks.get(r)?.(v); asks.delete(r); }, fail = () => { for (const r of [...asks.keys()]) done(r, null); };
  const log = (e) => { if (!logged) { logged = true; console.warn('[nationsim] feed disabled or degraded:', e?.message || e); } };
  const gameNow = () => gameMsFromUtc(nowMs(), clock);
  const around = () => {
    const p = getPlayerXZ(), [cx, cz] = tileOf(Array.isArray(p) ? p[0] : p.x, Array.isArray(p) ? p[1] : p.z), keys = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) keys.push(`${cx + dx}_${cz + dz}`);
    return keys;
  };
  // shift: whole game days between the tile snapshot and now (static tiles are one baked day; live tiles 0)
  const put = (buf) => { const t = decodeTile(buf); t.shift = Math.round((gameNow() - t.snapMs) / 864e5) * 864e5; tiles.set(`${t.tx}_${t.tz}`, t); subT = 0; };
  const seg = (rec, x, z, now) => ({ id: rec.id, activity: ACT[rec.act] || 'home', archetype: rec.arch, x, z, hx: rec.hx, hz: rec.hz, wx: rec.wx, wz: rec.wz, age: rec.age, path: rec.path, ...(rec.ug && { under: underAt(rec, now) }) });
  const prune = (keys) => { for (const k of tiles.keys()) if (!keys.includes(k)) tiles.delete(k); };
  const fetchStatic = (keys, h) => {
    if (!staticBase) return;
    if (pack) { // one request per game hour; a tile change inside the hour slices the cached pack
      if (packH !== h) { packH = h; packP = fetch(`${staticBase}/nsim_h${h}.bin`).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => b && unpackHour(b)); }
      inflight++;
      packP.then(m => { if (m && !stopped && h === hour) for (const k of keys) { const b = m.get(k); if (b) put(b); } }).catch(log).finally(() => inflight--);
      return;
    }
    for (const k of keys) {
      inflight++;
      fetch(`${staticBase}/nsim_${k}_${h}.bin`).then(r => (r.ok ? r.arrayBuffer() : null))
        .then(b => { if (b && !stopped) put(b); }).catch(log).finally(() => inflight--);
    }
  };
  const toStatic = (e) => { if (e) log(e); useStatic = true; ws = null; center = ''; fail(); };
  const connect = () => {
    try {
      ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => { center = ''; poll(); };
      ws.onmessage = (ev) => { try { if (typeof ev.data !== 'string') put(ev.data); else if (ev.data.startsWith('{"agent"')) { const m = JSON.parse(ev.data); done(m.rid, m.agent || null); } } catch (e) { log(e); } };
      ws.onerror = () => { if (!stopped) toStatic(new Error('websocket error')); };
      ws.onclose = () => { if (!stopped) toStatic(null); };
    } catch (e) { toStatic(e); }
  };
  function poll() {
    try {
      const keys = around(), c = keys[4], h = Math.floor(gameNow() / 3.6e6) % 24;
      if (useStatic) {
        if (c !== center || h !== hour) { center = c; hour = h; prune(keys); fetchStatic(keys, h); }
      } else if (ws && ws.readyState === 1 && c !== center) {
        center = c; prune(keys); subT = Date.now(); ws.send(JSON.stringify({ sub: keys }));
      }
    } catch (e) { log(e); }
  }
  try {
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
      const r = ++rid;
      return new Promise((ok) => { asks.set(r, ok); setTimeout(() => done(r, null), ms); try { ws.send(JSON.stringify({ agent: id, rid: r })); } catch { done(r, null); } });
    },
    clock: () => gameClock(nowMs(), clock),
    busy: () => inflight > 0 || (!useStatic && (!ws || ws.readyState === 0 || (subT > 0 && Date.now() - subT < 3000))),
    agentScale: () => { for (const t of tiles.values()) return t.agentScale; return 1; },
    stop() { stopped = true; clearInterval(timer); try { ws?.close(); } catch { /* ignore */ } tiles.clear(); fail(); },
  };
}
