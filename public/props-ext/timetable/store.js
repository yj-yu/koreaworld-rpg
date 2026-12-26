// 서울 밖 여객 열차 시각표를 타일로 받아 둔다. 굽는 쪽: scripts/bake-regional-trains.mjs
//   data/regional-trains.json(역, 열차)은 처음 한 번, korea/tt_{gx}_{gz}.json(16 km 타일)은 사는 자리 REACH m 안에 걸친 것만. 멀어진 타일은 버린다(최대 KEEP개).
//   압축을 푼 크기로 타일 하나가 30 KB 안이라 휴대폰에서도 몇 개를 함께 둘 수 있다.
export const TILE = 16000, REACH = 3500, KEEP = 6;

/** 받은 타일을 쓰기 좋게: 길마다 점 배열 p, 거리 D, 전체 길이 L, 상자 x0~z1 */
export function decodeTile(j) {
  const ways = j.w.map(a => {
    const n = a.length / 2, p = new Float32Array(a.length), D = new Float32Array(n);
    p[0] = a[0]; p[1] = a[1]; let x0 = a[0], x1 = x0, z0 = a[1], z1 = z0;
    for (let i = 1; i < n; i++) { p[2 * i] = p[2 * i - 2] + a[2 * i]; p[2 * i + 1] = p[2 * i - 1] + a[2 * i + 1]; D[i] = D[i - 1] + Math.hypot(a[2 * i], a[2 * i + 1]); x0 = Math.min(x0, p[2 * i]); x1 = Math.max(x1, p[2 * i]); z0 = Math.min(z0, p[2 * i + 1]); z1 = Math.max(z1, p[2 * i + 1]); }
    return { p, D, L: D[n - 1], x0, x1, z0, z1 };
  });
  const passes = j.p.map(a => {
    const stops = []; for (let i = 4; i < a.length; i += 3) stops.push({ st: a[i], arr: a[i + 1], wait: a[i + 2] });
    return { way: a[0] >> 1, back: a[0] & 1, train: a[1], t0: a[2], t1: a[3], stops };
  });
  return { ways, passes, gap: !!j.g };
}
/** (x, z)에서 REACH 안에 걸친 타일 이름 */
export function keysNear(x, z, r = REACH) {
  const out = [], f = v => Math.floor(v / TILE);
  for (let gx = f(x - r); gx <= f(x + r); gx++) for (let gz = f(z - r); gz <= f(z + r); gz++) out.push(gx + '_' + gz);
  return out;
}

const getJson = url => fetch(url).then(r => (r.ok ? r.json() : null));
export function createStore(base = document.baseURI, ask = getJson) {
  let index = null, asked = null, have = null, gaps = null; const tiles = new Map();
  const start = () => asked ||= ask(new URL('data/regional-trains.json', base)).then(j => { if (j) { index = j; have = new Set(j.tiles); gaps = new Set(j.gaps); } }).catch(() => { asked = null; });
  return {
    get index() { return index; }, tiles,
    /** 가까운 타일. 아직 다 받지 못했으면 null, 다 받았으면 [{ key, ways, passes, gap }] (없으면 빈 배열) */
    near(x, z) {
      if (!index) { start(); return null; }
      const out = []; let wait = false;
      for (const key of keysNear(x, z)) {
        if (!have.has(key)) { if (gaps.has(key)) out.push({ key, ways: [], passes: [], gap: true }); continue; }
        const t = tiles.get(key);
        if (t === undefined) { tiles.set(key, null); ask(new URL(`korea/tt_${key}.json`, base)).then(j => { if (j) tiles.set(key, { key, ...decodeTile(j) }); else tiles.delete(key); }).catch(() => tiles.delete(key)); wait = true; }
        else if (t) { tiles.delete(key); tiles.set(key, t); out.push(t); } else wait = true;
      }
      while (tiles.size > KEEP) { const old = [...tiles].find(([, t]) => t && !out.includes(t)); if (!old) break; tiles.delete(old[0]); }
      return wait ? null : out;
    },
  };
}
