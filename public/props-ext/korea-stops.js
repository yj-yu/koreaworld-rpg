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
  const controller = new AbortController(), { signal } = controller;
  let timer, delay = 1000;
  async function attempt() {
    if (signal.aborted) return;
    let data;
    try {
      const response = await request(signal);
      if (response.ok && !signal.aborted) data = read(await response.json());
    } catch { /* A failed request or truncated JSON can be retried. */ }
    if (signal.aborted) return;
    if (data) { ready(data); return; }
    timer = setTimeout(attempt, delay);
    delay = Math.min(delay * 4, 60000);
  }
  attempt();
  return () => { clearTimeout(timer); controller.abort(); };
}

function index(data) {
  const k = data?.k;
  if (Array.isArray(k) && !(k.length % 2) && k.every(Number.isSafeInteger)) return k;
}

function stops(rows) {
  if (!Array.isArray(rows)) return;
  for (const s of rows) {
    if (!Array.isArray(s) || typeof s[4] !== 'string' ||
        !Number.isFinite(s[0]) || !Number.isFinite(s[1]) ||
        !Number.isFinite(s[2]) || !Number.isFinite(s[3]) || !(s[2] || s[3])) return;
  }
  return rows;
}

function nearby(tiles, px, pz) {
  const xs = [], seen = new Set(), grid = new Map();
  const cell = x => Math.floor(x / NEIGHBOR);
  // Count the same unique stops that can be displayed, including
  // neighbours just outside the player's 1.5 km display radius.
  for (const { rows } of tiles) for (const s of rows) {
    const x = s[0] / 10, z = s[1] / 10, d2 = (x - px) ** 2 + (z - pz) ** 2;
    if (d2 >= SEARCH * SEARCH) continue;
    const id = Math.round(x) + ',' + Math.round(z) + ',' + s[4];
    if (seen.has(id)) continue;
    seen.add(id);
    const k = cell(x) + ',' + cell(z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(x, z);
    if (d2 < R * R) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] });
  }
  // 마을 정류장은 400 m 안에 자기 자신과 맞은편 짝까지 두 곳 이하.
  // rural-stops.js가 작은 쉘터나 기둥을 세운다. 노선과 정차는 그대로다.
  outer: for (const s of xs) {
    let n = 0;
    const cx = cell(s.x), cz = cell(s.z);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const a = grid.get(i + ',' + j);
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
        tile = { rows: [] };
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
