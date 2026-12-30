// 서울 밖 기차역 목록(public/data/small-stations.json, scripts/bake-small-stations.mjs). 역 꾸밈과 승강장 역명판이 함께 쓰고 한 번만 받는다.
//   { name, en, x, z, near [이웃 역 번호], house null 또는 { P 꼭짓점, front 앞 변, h, roof, over 선로 위에 걸친 역사 } }. 번호는 regional-trains.json의 역 번호와 같다.
// Pangyo is two different stops. Keep the province wherever the board is read.
export function signTitle(name) {
  const cut = name.indexOf('(');
  return cut < 0 || name.startsWith('판교(') ? name : name.slice(0, cut);
}
const getJson = url => fetch(url).then(r => (r.ok ? r.json() : null));
export const decode = j => j.s.map(([name, en, x, z, near, b]) => ({ name, en, x, z, near, house: b ? { P: b[0].map(v => v / 10), front: b[1], h: b[2], roof: b[3] || null, over: !!b[4] } : null }));
let asked = null;
export const loadStations = (ask = getJson) => asked ||= ask(new URL('data/small-stations.json', document.baseURI)).then(j => (j ? decode(j) : [])).catch(() => { asked = null; return []; });
/** 축 (ux, uz) 방향과 그 반대 방향의 이웃 역 [뒤, 앞]. 없으면 null. 갈림길에서는 그 방향에 가장 곧은 역 */
export function alongAxis(stations, i, ux, uz) {
  const a = stations[i], out = [null, null]; let lo = -.15, hi = .15; if (!a) return out;
  for (const k of a.near) { const b = stations[k], dx = b.x - a.x, dz = b.z - a.z, c = (dx * ux + dz * uz) / (Math.hypot(dx, dz) || 1); if (c > hi) { hi = c; out[1] = b; } if (c < lo) { lo = c; out[0] = b; } }
  return out;
}
