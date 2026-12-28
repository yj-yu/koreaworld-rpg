// 서울 밖 전국 버스정류장 자리 (public/data/korea-bus-stops.json 목록, public/korea/bs_*.json 16 km 타일, scripts/build-korea-bus-stops.mjs, OSM via Overture, ODbL).
// 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다. 플레이어 1.5 km 안 정류장을 scene.userData.xs(쉘터 자리 {name, x, z, tx, tz})로 넘기고
// xsV를 올리면 src/props/bus-stops.js가 서울 정류장과 같은 쉘터,BIS를 빌드 때 정한 자리(차도 밖, 정류장 쪽)에 세운다. 600 m 움직일 때마다 다시 고른다.
const R = 1500, NEIGHBOR = 400, TILE = 16000;
// Tiles are keyed by the survey point. The road projection, kerb offset
// and sidewalk clearance in build-korea-bus-stops can move the shelter
// across the tile boundary. Keep a small extra margin for those shifts.
const SEARCH = R + NEIGHBOR, LOAD = SEARCH + 64;

// Each visit owns the request and its retry. An old response cannot
// replace a newer one even if the player returns to the same tile.
function load(request, read, ready) {
  let current, timer, delay = 1000, closed = false;
  function retry() {
    clearTimeout(timer);
    current = null;
    timer = setTimeout(attempt, delay);
    delay = Math.min(delay * 4, 60000);
  }
  async function attempt() {
    if (closed) return;
    const job = new AbortController();
    current = job;
    // Cover both the headers and the body. Some caches can finish a
    // stale response even after abort, so only the active job can publish.
    timer = setTimeout(() => {
      if (current !== job) return;
      retry();
      job.abort();
    }, 15000);
    let data;
    try {
      const response = await request(job.signal);
      if (response.ok && current === job) {
        const raw = await response.json();
        if (current === job) data = read(raw);
      }
    } catch { /* Retry failed requests and truncated responses. */ }
    if (current !== job) return;
    if (!data) { retry(); return; }
    clearTimeout(timer);
    current = null;
    ready(data);
  }
  attempt();
  return () => {
    closed = true;
    clearTimeout(timer);
    current?.abort();
    current = null;
  };
}

function index(data) {
  const k = data?.k;
  if (Array.isArray(k) && !(k.length % 2) && k.every(Number.isSafeInteger)) return k;
}

function stops(rows) {
  if (!Array.isArray(rows)) return;
  // Keep the seven values together in survey order. This avoids retaining
  // a separate array and backing store for every stop in a 16 km tile.
  const flat = new Array(rows.length * 7);
  let p = 0;
  for (const s of rows) {
    if (!Array.isArray(s) || typeof s[4] !== 'string' ||
        !Number.isFinite(s[0]) || !Number.isFinite(s[1]) ||
        !Number.isFinite(s[2]) || !Number.isFinite(s[3]) || !(s[2] || s[3])) return;
    for (let j = 0; j < 7; j++) flat[p++] = s[j];
  }
  return flat;
}

function nearby(tiles, px, pz) {
  const xs = [], seen = new Map(), grid = new Map();
  const cell = x => Math.floor(x / NEIGHBOR);
  // Only the local search disc enters these maps. Distinct rows span at
  // most 3800 rounded metres and 11 cells, even across tile boundaries.
  const ox = Math.round(px), oz = Math.round(pz);
  const cx0 = cell(px), cz0 = cell(pz);
  const key = (i, j) => (i - cx0) * 16 + (j - cz0);
  for (const { rows } of tiles) {
    if (!rows) continue;
    for (let p = 0; p < rows.length; p += 7) {
      const x = rows[p] / 10, dx = x - px;
      if (Math.abs(dx) >= SEARCH) continue;
      const z = rows[p + 1] / 10, d2 = dx * dx + (z - pz) ** 2;
      if (d2 >= SEARCH * SEARCH) continue;
      const name = rows[p + 4];
      const id = (Math.round(x) - ox) * 4096 + (Math.round(z) - oz);
      const prior = seen.get(id);
      if (prior === name) continue;
      if (prior === undefined) seen.set(id, name);
      else if (typeof prior === 'string') seen.set(id, new Set([prior, name]));
      else if (prior.has(name)) continue;
      else prior.add(name);
      const k = key(cell(x), cell(z));
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(x, z);
      if (d2 < R * R) xs.push({ name, x, z, tx: rows[p + 2] / 1000, tz: rows[p + 3] / 1000, ref: rows[p + 5], routes: rows[p + 6] });
    }
  }
  // 마을 정류장은 400 m 안에 자기 자신과 맞은편 짝까지 두 곳 이하.
  // rural-stops.js가 작은 쉘터나 기둥을 세운다. 노선과 정차는 그대로다.
  outer: for (const s of xs) {
    let n = 0;
    const cx = cell(s.x), cz = cell(s.z);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const a = grid.get(key(i, j));
      if (!a) continue;
      for (let q = 0; q < a.length; q += 2) {
        if ((a[q] - s.x) ** 2 + (a[q + 1] - s.z) ** 2 < NEIGHBOR ** 2 && ++n > 2) continue outer;
      }
    }
    s.v = 1;
  }
  return xs;
}

export function createKoreaStops(scene) {
  let keys, last, bucket, disposed = false;
  const cache = new Map(), ud = scene.userData;
  function again() {
    bucket = null;
    if (last) update(...last);
  }
  const cancelIndex = load(signal => fetch(new URL('data/korea-bus-stops.json', document.baseURI), { signal }),
    index, k => { keys = k; again(); });

  function publish(xs) {
    if (!xs.length && !ud.xs?.length) return;
    ud.xs = xs;
    ud.xsV = (ud.xsV | 0) + 1;
  }

  function update(px, pz) {
    if (disposed || !Number.isFinite(px) || !Number.isFinite(pz)) return;
    last = [px, pz];
    if (!keys) return;
    const k = Math.round(px / 600) + ',' + Math.round(pz / 600);
    if (k === bucket) return;
    bucket = k;
    const active = [];
    for (let i = 0; i < keys.length; i += 2) {
      const gx = keys[i], gz = keys[i + 1];
      const dx = Math.max(gx * TILE - px, px - (gx + 1) * TILE, 0);
      const dz = Math.max(gz * TILE - pz, pz - (gz + 1) * TILE, 0);
      if (dx * dx + dz * dz >= LOAD * LOAD) continue;
      const t = gx + '_' + gz;
      let tile = cache.get(t);
      if (!tile) {
        tile = { rows: null };
        tile.cancel = load(signal => fetch(new URL(`korea/bs_${t}.json`, document.baseURI), { signal }),
          stops, rows => { tile.rows = rows; again(); });
        cache.set(t, tile);
      }
      active.push(tile);
    }
    for (const [t, tile] of cache) if (!active.includes(tile)) {
      tile.cancel();
      cache.delete(t);
    }
    publish(nearby(active, px, pz));
  }

  return { update, dispose() {
    if (disposed) return;
    disposed = true;
    cancelIndex();
    for (const tile of cache.values()) tile.cancel();
    cache.clear();
    last = keys = null;
    publish([]);
  } };
}
