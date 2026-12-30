// 서울 밖 여객 열차 시각표를 타일로 받아 둔다. 굽는 쪽: scripts/bake-regional-trains.mjs
//   data/regional-trains.json(역, 열차)은 처음 한 번, korea/tt_{gx}_{gz}.json(16 km 타일)은 사는 자리 REACH m 안에 걸친 것만. 멀어진 타일은 버린다(최대 KEEP개).
//   압축을 푼 크기로 타일 하나가 30 KB 안이라 휴대폰에서도 몇 개를 함께 둘 수 있다.
export const TILE = 16000, REACH = 3500, KEEP = 6;

const valid = (id, n) => Number.isInteger(id) && id >= 0 && id < n;

/** 받은 타일을 쓰기 좋게: 길마다 점 배열 p, 거리 D, 전체 길이 L, 상자 x0~z1 */
export function decodeTile(j, index) {
  const ways = j.w.map(a => {
    // Coordinates and cumulative distances always leave the tile together.
    const n = a.length / 2, buffer = new ArrayBuffer(3 * n * Float32Array.BYTES_PER_ELEMENT);
    const p = new Float32Array(buffer, 0, a.length), D = new Float32Array(buffer, p.byteLength, n);
    p[0] = a[0]; p[1] = a[1]; let x0 = a[0], x1 = x0, z0 = a[1], z1 = z0;
    for (let i = 1; i < n; i++) {
      const k = 2 * i, dx = a[k], dz = a[k + 1];
      p[k] = p[k - 2] + dx;
      p[k + 1] = p[k - 1] + dz;
      D[i] = D[i - 1] + Math.sqrt(dx * dx + dz * dz);
      x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]);
      z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]);
    }
    return { p, D, L: D[n - 1], x0, x1, z0, z1 };
  });
  // Drop the four route fields after decoding them. Each
  // call is a triple [station, arrival minute, dwell minutes]. Only the
  // selected train and displayed departures need expanded stop objects.
  const empty = [];
  // A tile can come from a different release than its station and train
  // index. Reject the whole tile before a bad reference reaches dispatch.
  if (!Array.isArray(j.p)) throw new TypeError('Invalid train passages');
  const passes = new Array(j.p.length);
  const trainCount = index?.trains.length ?? Infinity, stationCount = index?.stations.length ?? Infinity;
  for (let k = 0; k < passes.length; k++) {
    const a = j.p[k];
    if (!Array.isArray(a) || a.length < 4 || (a.length - 4) % 3 || !valid(a[0], 2 * ways.length) ||
        !valid(a[1], trainCount)) throw new RangeError('Invalid train passage');
    for (let i = 4; i < a.length; i += 3) {
      if (!valid(a[i], stationCount)) throw new RangeError('Invalid train stop');
    }
    // Most stopping passes have exactly one call.
    const calls = a.length === 4 ? empty : a.length === 7 ? [a[4], a[5], a[6]] : a.slice(4);
    passes[k] = { way: a[0] >> 1, back: a[0] & 1, train: a[1], t0: a[2], t1: a[3], calls };
  }
  return { ways, passes, gap: !!j.g };
}
/** (x, z)에서 REACH 안에 걸친 타일 이름 */
export function keysNear(x, z, r = REACH) {
  const out = [], f = v => Math.floor(v / TILE);
  for (let gx = f(x - r); gx <= f(x + r); gx++) for (let gz = f(z - r); gz <= f(z + r); gz++) out.push(gx + '_' + gz);
  return out;
}

const getJson = (url, signal) => fetch(url, { signal }).then(r => (r.ok ? r.json() : null));

export function createStore(base = document.baseURI, ask = getJson) {
  let index = null, have, gaps;
  const tiles = new Map(), pending = new Map(), retries = new Map();

  // A visit owns at most the four intersecting tiles. Use the existing
  // near() poll for backoff, never an independent retry loop.
  function cancel(key, job) {
    pending.delete(key);
    clearTimeout(job.timer);
    job.controller.abort();
  }
  function start(key) {
    if (pending.has(key)) return;
    const last = retries.get(key);
    if (last && performance.now() < last.at) return;
    const job = { controller: new AbortController() };
    pending.set(key, job);
    function failed() {
      if (pending.get(key) !== job) return;
      const delay = last ? Math.min(last.delay * 4, 60000) : 1000;
      retries.set(key, { at: performance.now() + delay, delay });
      cancel(key, job);
    }
    job.timer = setTimeout(failed, 15000);
    async function load() {
      const { signal } = job.controller;
      const data = key === 'index'
        ? await ask(new URL('data/regional-trains.json', base), signal)
        : await ask(new URL('korea/tt_' + key + '.json', base), signal);
      if (pending.get(key) !== job) return;
      if (!data) return failed();
      if (key === 'index') {
        if (!Array.isArray(data.tiles) || !Array.isArray(data.stations) || !Array.isArray(data.trains)) return failed();
        have = new Set(data.tiles);
        gaps = new Set(data.gaps);
        index = data;
      } else {
        try {
          tiles.set(key, { key, ...decodeTile(data, index) });
        } catch {
          failed();
          if (!last) globalThis.dispatchEvent?.(new Event('koop:skew'));
          return;
        }
      }
      clearTimeout(job.timer);
      retries.delete(key);
      pending.delete(key);
    }
    load().catch(failed);
  }

  return {
    get index() { return index; }, tiles,
    // With no tracks, near() will no longer run to retire old requests.
    // Keep completed tiles under KEEP for quick trips back.
    leave() {
      if (pending.size) for (const [key, job] of pending) cancel(key, job);
      if (retries.size) retries.clear();
    },
    /** 가까운 타일을 모두 받기 전에는 null. 노선이 없는 곳은 빈 배열. */
    near(x, z) {
      if (!index) { start('index'); return null; }
      const keys = keysNear(x, z), out = [];
      for (const [key, job] of pending) if (!keys.includes(key)) cancel(key, job);
      for (const key of retries.keys()) if (!keys.includes(key)) retries.delete(key);
      let wait = false;
      for (const key of keys) {
        if (!have.has(key)) {
          if (gaps.has(key)) out.push({ key, ways: [], passes: [], gap: true });
          continue;
        }
        const tile = tiles.get(key);
        if (!tile) {
          start(key);
          wait = true;
        } else {
          tiles.delete(key);
          tiles.set(key, tile);
          out.push(tile);
        }
      }
      // Reserve room before responses arrive. Keys touched above are the
      // newest, and the full window fits in KEEP.
      while (tiles.size + pending.size > KEEP) tiles.delete(tiles.keys().next().value);
      return wait ? null : out;
    },
  };
}
