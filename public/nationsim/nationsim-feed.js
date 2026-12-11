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

export const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)];

/** Decode one tile message. Positions in meters (absolute frame), times in game ms. */
export function decodeTile(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x4d49534e || dv.getUint8(4) !== 1 || dv.getUint16(6, true) !== REC) throw new Error('not an NSIM v1 tile');
  const tx = dv.getInt32(8, true), tz = dv.getInt32(12, true), snapMs = dv.getFloat64(16, true), count = dv.getUint32(24, true);
  const ox = tx * TILE, oz = tz * TILE, density = [], recs = new Array(count);
  for (let k = 0; k < 6; k++) density.push(dv.getUint32(32 + 4 * k, true));
  for (let i = 0, o = HEADER; i < count; i++, o += REC) {
    const flags = dv.getUint8(o + 6), u = flags & 1 ? 10 : 0.1;
    recs[i] = {
      id: dv.getUint32(o, true), act: dv.getUint8(o + 4), arch: dv.getUint8(o + 5), flags, dest: dv.getUint8(o + 7),
      fx: ox + dv.getInt16(o + 8, true) * 0.1, fz: oz + dv.getInt16(o + 10, true) * 0.1,
      tx: ox + dv.getInt16(o + 12, true) * u, tz: oz + dv.getInt16(o + 14, true) * u,
      t0: snapMs + dv.getInt16(o + 16, true) * 1000, t1: snapMs + dv.getUint16(o + 18, true) * 1000,
    };
  }
  return { tx, tz, flags: dv.getUint8(5), snapMs, agentScale: dv.getFloat32(28, true), density, recs };
}

/** Position of a decoded record at game time nowMs (game milliseconds). Returns [x, z]. */
export function positionAt(rec, nowMs) {
  const span = Math.max(rec.t1 - rec.t0, 1e-3), f = Math.min(1, Math.max(0, (nowMs - rec.t0) / span));
  return [rec.fx + (rec.tx - rec.fx) * f, rec.fz + (rec.tz - rec.fz) * f];
}

/**
 * Subscribe to the 3x3 tiles around the player. Never throws into the caller.
 * opts: wsUrl, staticBase (`${staticBase}/nsim_${tx}_${tz}_${hour}.bin`), getPlayerXZ() -> [x, z] or {x, z},
 * nowMs() -> UTC ms (default Date.now), clock: { originUtcMs, realMsPerGameSecond }.
 * Returns { segmentsNear(x, z, radiusM) -> [{ id, activity, archetype, x, z }], stop() }.
 */
export function start({ wsUrl, staticBase, getPlayerXZ, nowMs = Date.now, clock = {} } = {}) {
  const tiles = new Map();
  let ws = null, center = '', hour = -1, timer = 0, logged = false, stopped = false, useStatic = !wsUrl;
  const log = (e) => { if (!logged) { logged = true; console.warn('[nationsim] feed disabled or degraded:', e?.message || e); } };
  const gameNow = () => gameMsFromUtc(nowMs(), clock);
  const around = () => {
    const p = getPlayerXZ(), [cx, cz] = tileOf(Array.isArray(p) ? p[0] : p.x, Array.isArray(p) ? p[1] : p.z), keys = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) keys.push(`${cx + dx}_${cz + dz}`);
    return keys;
  };
  const put = (buf) => { const t = decodeTile(buf); tiles.set(`${t.tx}_${t.tz}`, t); };
  const prune = (keys) => { for (const k of tiles.keys()) if (!keys.includes(k)) tiles.delete(k); };
  const fetchStatic = (keys, h) => {
    if (!staticBase) return;
    for (const k of keys) {
      fetch(`${staticBase}/nsim_${k}_${h}.bin`).then(r => (r.ok ? r.arrayBuffer() : null))
        .then(b => { if (b && !stopped) put(b); }).catch(log);
    }
  };
  const toStatic = (e) => { if (e) log(e); useStatic = true; ws = null; center = ''; };
  const connect = () => {
    try {
      ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';
      ws.onopen = () => { center = ''; poll(); };
      ws.onmessage = (ev) => { try { if (typeof ev.data !== 'string') put(ev.data); } catch (e) { log(e); } };
      ws.onerror = () => toStatic(new Error('websocket error'));
      ws.onclose = () => { if (!stopped) toStatic(null); };
    } catch (e) { toStatic(e); }
  };
  function poll() {
    try {
      const keys = around(), c = keys[4], h = Math.floor(gameNow() / 3.6e6) % 24;
      if (useStatic) {
        if (c !== center || h !== hour) { center = c; hour = h; prune(keys); fetchStatic(keys, h); }
      } else if (ws && ws.readyState === 1 && c !== center) {
        center = c; prune(keys); ws.send(JSON.stringify({ sub: keys }));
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
            const [px, pz] = positionAt(rec, now);
            if ((px - x) ** 2 + (pz - z) ** 2 <= r2) out.push({ id: rec.id, activity: ACT[rec.act] || 'home', archetype: rec.arch, x: px, z: pz });
          }
        }
      } catch (e) { log(e); return []; }
      return out;
    },
    stop() { stopped = true; clearInterval(timer); try { ws?.close(); } catch { /* ignore */ } tiles.clear(); },
  };
}
