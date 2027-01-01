// Written by scripts/nature/hill-walks.mjs. Rest pavilions of Seoul's hills that the building tiles hold as closed houses 3.5 to 9.5 m high
//   (OpenStreetMap contributors, ODbL). The chunk worker leaves these houses out, public/nature/hill-walks.js builds the open pavilion there. The first 7 pairs stand in the river parks, the last 18 pairs are houses across boardwalks that
//   the satellite picture does not show (list and reasons in that script).
const LOTS = [-7080,2447,-7067,2450,-6746,2531,-802,5503,8271,4075,8118,4098,8075,4203,-12589,9329,-4729,11685,-3555,9707,-3606,9584,-2645,7468,4748,9496,-3180,-438,-3179,-458,-2307,-428,-1984,-407,-1414,98,852,1646,3454,1439,2347,1827,3317,1641,3411,1607,3454,1606,3439,1645,3746,2427,2829,3015,2682,3124,2736,2448,2724,2535,2916,2361,2236,2300,1767,2358,1909,2462,510,3044,-2948,-1555,-2933,-1475,-3298,-1568,-3470,-1647,-3476,-1508,-3278,-1509,-3318,-1235,-3077,-1014,-3048,-901,-2988,-825,-2785,-876,-2777,-786,-2898,-743,-2960,-821,-2940,-738,-2390,-530,-2151,-590,-2216,-635,-2224,-689,-2407,-872,-2436,-1195,-2238,-1837,-2132,-1624,-2239,-1210,-2196,-1295,-2151,-1242,-1909,-1259,-1913,-1294,-1905,-1291,-1926,-1414,-2055,-1381,-2077,-1655,-1971,-1071,-1083,-2470,-1072,-2706,-1611,-2039,-2395,-2470,-2262,-2031,-2452,-2423,-2136,-2707,-2266,-3029,1319,-2805,457,-2605,374,-2676,558,-2509,3539,1544,881,1462,1039,1911,1258,1807,-2530,-1390,-1982,-299,-1383,-1812,-1376,-1781,-1348,-1763,-1310,-1747,-1330,-1729,-1398,-1758,-1323,-1784,-1268,-1788,-1254,-1768,-1283,-1733,-1296,-1727,-1245,-1752], C = new Map(), key = (x, z) => Math.floor(x / 500) * 4096 + Math.floor(z / 500);
for (let i = 0; i < LOTS.length; i += 2) { const k = key(LOTS[i], LOTS[i + 1]); C.get(k)?.push(LOTS[i], LOTS[i + 1]) || C.set(k, [LOTS[i], LOTS[i + 1]]); }
// buildings of one chunk: the slot stays (building tables go by position), the footprint shrinks to nothing
export function clearPavilions(buildings, veto) {
  for (let i = 0; i < buildings.length; i++) {
    const p = buildings[i].pts, n = p.length / 2; if (n < 4 || n > 20) continue; let x = 0, z = 0; for (let j = 0; j < n; j++) { x += p[j * 2] / n; z += p[j * 2 + 1] / n; }
    const L = C.get(key(x, z)); if (L) for (let j = 0; j < L.length; j += 2) if (Math.abs(L[j] - x) < 3 && Math.abs(L[j + 1] - z) < 3) { veto.push(i); buildings[i] = { ...buildings[i], pts: p.slice(0, 2) }; break; }
  }
}
