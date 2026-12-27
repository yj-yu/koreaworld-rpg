// Which places are substations. Three kinds of evidence, the strongest first; everything else is left out:
//   1  OpenStreetMap has an object tagged as a substation there (its middle)
//   2  three or more overhead lines stop there, each at a point of its own, spread like the gantries of a yard, away from every known power station
//      (the yard of a power station looks the same in the lines)
//   3  one or two lines stop there and a bus stop beside it is called after a substation
// A stop, a line end or a gap in the map alone proves nothing.
export const LINK = 130; // metres between line ends of one place
export const SPREAD = 25; // metres: ends closer together than this may all sit on one cable tower
export const PLANT = 1600; // metres to a power station, whose own place is one point of a large site
export const STOP = 320; // metres to a bus stop with the name
const { hypot, max, min } = Math;
const far = (a, b) => hypot(a.x - b.x, a.z - b.z);

/** Groups of points that hang together over steps shorter than r */
export function groups(P, r) {
  const cell = new Map(), key = (i, j) => i + ',' + j, at = v => Math.floor(v / r), seen = new Set(), out = [];
  for (const p of P) { const k = key(at(p.x), at(p.z)); cell.has(k) ? cell.get(k).push(p) : cell.set(k, [p]); }
  for (const p of P) {
    if (seen.has(p)) continue;
    const G = [p];
    seen.add(p);
    for (const q of G) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of cell.get(key(at(q.x) + i, at(q.z) + j)) || []) if (!seen.has(o) && far(o, q) < r) { seen.add(o); G.push(o); }
    out.push(G);
  }
  return out;
}

const middle = P => ({ x: P.reduce((n, p) => n + p.x, 0) / P.length, z: P.reduce((n, p) => n + p.z, 0) / P.length });
const spread = P => max(0, ...P.flatMap(a => P.map(b => far(a, b))));
/** Apart from each other: two circuits mapped to the same gantry count once */
const apart = P => P.filter((p, i) => !P.slice(0, i).some(q => far(p, q) < 6));

// 변전소네거리, 변전소사거리, 변전소교차로 name a crossing that may lie some way off; the railway has substations of its own
const NAMED = /변전소/, CROSSING = /변전소(네거리|사거리|교차로)/, RAIL = /전철/;
/** Name on the gate from a stop's name (용산변전소앞 > 용산), '' where the stop does not say which one */
export const nameFrom = stop => (/^(?:한전)?([가-힣]{2,3})변전소/.exec(stop)?.[1] || '').replace(/^(한전|전력)$/, '');

/** class of the game's data: 154, 345 or 765 */
export const classOf = kv => (kv >= 700 ? 765 : kv >= 300 ? 345 : 154);

/** mapped, ends: [{ x, z, kv }]. plants: [{ x, z }]. stops: [{ x, z, name }]. Returns { sites: [{ x, z, kv, evidence, name, ends }], left: counts of what was not used } */
export function findSites({ mapped, ends, plants, stops }) {
  const left = { near: 0, plant: 0, few: 0, tight: 0 };
  const named = stops.filter(s => NAMED.test(s.name) && !CROSSING.test(s.name) && !RAIL.test(s.name));
  const nameAt = p => named.filter(s => far(s, p) < STOP).sort((a, b) => far(a, p) - far(b, p)).map(s => nameFrom(s.name)).find(Boolean) || '';
  const sites = groups(mapped, 200).map(G => ({ ...middle(G), kv: classOf(max(...G.map(g => g.kv))), evidence: 1 }));
  for (const s of sites) s.ends = ends.filter(e => far(e, s) < (s.kv === 154 ? 180 : s.kv === 345 ? 280 : 380));
  const free = ends.filter(e => !sites.some(s => far(s, e) < 350 + (s.kv === 765 ? 100 : 0)));
  for (const G of groups(free, LINK)) {
    const own = apart(G), c = middle(own), stop = min(...named.flatMap(s => G.map(e => far(s, e)))) < STOP;
    if (own.length < 3 && !stop) { left.few++; continue; }
    if (own.length >= 3 && spread(own) < SPREAD) { left.tight++; continue; }
    if (plants.some(p => far(p, c) < PLANT)) { left.plant++; continue; }
    // the voltage that most lines have: one line of a higher voltage passing through does not make the yard
    const high = own.filter(e => classOf(e.kv) > 154).length, kv = high * 2 > own.length ? max(...own.map(e => classOf(e.kv))) : 154;
    sites.push({ ...c, kv, evidence: own.length >= 3 ? 2 : 3, ends: G });
  }
  for (const s of sites) s.name = nameAt(s) || s.ends.map(nameAt).find(Boolean) || '';
  sites.sort((a, b) => a.evidence - b.evidence || b.kv - a.kv || a.x - b.x);
  // a name belongs to the nearest of the places that would take it
  const taken = new Set();
  for (const s of sites) if (s.name) { if (taken.has(s.name)) s.name = ''; else taken.add(s.name); }
  return { sites, left, named };
}
