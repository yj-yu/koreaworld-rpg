// Woods right behind the beaches of the east coast are planted black pine (해송, 곰솔), kept against wind and sand. The forest estimate of the chunk
// worker knows no kinds and gives them mostly round oak crowns. Trees of a chunk that stand on the land side of a listed shore become pines.
//   BELTS: [name, metres inland, [lon, lat], ...] along the water from south to north (the land on the left). How far the pines reach was read by
//   eye from satellite pictures (looked at only), single trees and heights stay estimates. Other coasts can add their lines here.
const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950, { hypot, max, min, floor } = Math;
export const BELTS = [
  ['gyeongpo', 170, [128.9180, 37.7970], [128.9155, 37.7991], [128.9119, 37.8024], [128.9095, 37.8050], [128.9063, 37.8072], [128.9012, 37.8107]],
  ['songjeong', 330, [128.9424, 37.7770], [128.9330, 37.7840], [128.9250, 37.7905], [128.9186, 37.7955]],
  ['anmok', 120, [128.9498, 37.7719], [128.9472, 37.7737], [128.9424, 37.7770]],
  ['naksan', 430, [128.6446, 38.1087], [128.6394, 38.1129], [128.6358, 38.1165], [128.6330, 38.1193], [128.6320, 38.1212]],
  ['jukdo', 110, [128.7616, 37.9723], [128.7602, 37.9741], [128.7599, 37.9760], [128.7606, 37.9780]],
  ['maengbang', 230, [129.2369, 37.3883], [129.2343, 37.3893], [129.2300, 37.3919], [129.2258, 37.3944]],
  ['dadaepo', 270, [128.9641, 35.0468], [128.9650, 35.0456], [128.9663, 35.0450], [128.9680, 35.0437]],
].map(([name, deep, ...P]) => { const p = P.map(([a, b]) => [X(a), Z(b)]), xs = p.map(q => q[0]), zs = p.map(q => q[1]); return { name, deep, p, x0: min(...xs) - deep, x1: max(...xs) + deep, z0: min(...zs) - deep, z1: max(...zs) + deep }; });

/** Is this place in one of the pine belts? */
export function inBelt(x, z, list = BELTS) {
  for (const b of list) {
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
    let best = Infinity, side = 0;
    for (let i = 1; i < b.p.length; i++) {
      const [ax, az] = b.p[i - 1], u = b.p[i][0] - ax, v = b.p[i][1] - az, t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v))), d = hypot(x - ax - u * t, z - az - v * t);
      if (d < best) { best = d; side = u * (z - az) - v * (x - ax); }
    }
    if (best < b.deep && side < 0) return true; // z runs south, so left of the walk is negative
  }
  return false;
}
const LOW = .82; // against the oaks of the estimate: the wind off the sea keeps them shorter

/** Moves the round crowned trees of a chunk that stand in a belt to its pines */
export function coastPines(built) {
  const a = built.trees1Mats; if (!a) return 0;
  const x = built.tx * 500, z = built.tz * 500, list = BELTS.filter(b => b.x0 < x + 500 && b.x1 > x && b.z0 < z + 500 && b.z1 > z); if (!list.length) return 0;
  const go = []; for (let i = 0; i < a.length; i += 16) if (inBelt(a[i + 12], a[i + 14], list)) go.push(i);
  if (!go.length) return 0;
  const was = built.trees0Mats, n = was?.length || 0, pine = new Float32Array(n + go.length * 16), rest = new Float32Array(a.length - go.length * 16); if (n) pine.set(was);
  for (let i = 0, k = 0, p = n, r = 0; i < a.length; i += 16) {
    const m = a.subarray(i, i + 16);
    if (go[k] !== i) { rest.set(m, r); r += 16; continue; }
    pine.set(m, p); for (const j of [0, 2, 5, 8, 10]) pine[p + j] *= LOW; k++; p += 16;
  }
  built.trees0Mats = pine; built.trees1Mats = rest.length ? rest : null;
  return go.length;
}
