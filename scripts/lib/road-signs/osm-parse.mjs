// Raw Overpass elements to what the signs need: named junctions, numbered roads and the destinations signed on ramps.
// Nothing is invented here. A road without a readable number, or a junction without a name, is left out.

// Network of a road route relation to the letter of a shield: e expressway, n national road, p provincial road.
const NETWORK = { 'KR:expressway': 'e', 'KR:national': 'n', 'KR:local': 'p' };
const RANK = { e: 0, n: 1, p: 2 };
const number = ref => /^\d{1,4}$/.test(ref || '') ? String(+ref) : '';
// Makers of vehicles stay off the signs (repository rule on real brands), as do entries that are not a place name.
const BARRED = /(현대|기아|쌍용|대우|르노)\s*(자동차|모터스|차|중공업)|자동차\s*공장/;
const MAX_NAME = 9;

// "진주;사천 " to ['진주', '사천']: Korean place names only, three at most
export function destinations(tag) {
  const out = [];
  for (const raw of String(tag || '').split(/[;,\/]/)) {
    const name = raw.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
    if (!name || !/[가-힣]/.test(name) || [...name].length > MAX_NAME || BARRED.test(name) || out.includes(name)) continue;
    out.push(name);
    if (out.length === 3) break;
  }
  return out;
}

// A junction name as the board carries it: "진주 나들목" and "진주IC" both read 진주IC, "진주 분기점" 진주JC
export function junctionName(name) {
  const s = String(name || '').replace(/\(.*?\)/g, '').replace(/\s+/g, '').replace(/나들목$|인터체인지$/, 'IC').replace(/분기점$|갈림목$/, 'JC').replace(/(톨게이트|요금소)$/, 'TG');
  return /[가-힣]/.test(s) && [...s].length <= 12 && !BARRED.test(s) ? s : '';
}

const key = (lon, lat) => lon.toFixed(7) + ',' + lat.toFixed(7);

// boxes: the saved answers of scripts/fetch-osm-road-signs.mjs. An element on a border comes in two boxes and counts once.
export function parseOsm(boxes) {
  const nodes = new Map(), ways = new Map(), routes = new Map();
  for (const { elements } of boxes) for (const e of elements) {
    if (e.type === 'node') nodes.set(e.id, e);
    else if (e.type === 'way' && e.geometry?.length > 1) ways.set(e.id, e);
    else if (e.type === 'relation') {
      const net = NETWORK[e.tags?.network], ref = number(e.tags?.ref);
      if (!net || !ref) continue;
      for (const m of e.members) if (m.type === 'way') {
        const old = routes.get(m.ref), id = net + ref;
        if (!old || RANK[net] < RANK[old[0]] || (net === old[0] && +ref < +old.slice(1))) routes.set(m.ref, id);
      }
    }
  }
  const junctions = [...nodes.values()].sort((a, b) => a.id - b.id).map(n => ({
    id: n.id, lon: n.lon, lat: n.lat, key: key(n.lon, n.lat), name: junctionName(n.tags?.name), ref: /^[0-9A-Za-z-]{1,5}$/.test(n.tags?.ref || '') ? n.tags.ref : '',
  })).filter(j => j.name);
  const roads = [];
  for (const w of [...ways.values()].sort((a, b) => a.id - b.id)) {
    const t = w.tags || {}, link = t.highway.endsWith('_link'), kind = t.highway.replace('_link', '');
    // A route relation names the network. Without one the number decides only where it cannot be read two ways: a motorway
    // carries an expressway number, and three or four digits on another road are a provincial road (national roads stop at 99).
    const ref = number(t.ref), route = link ? '' : routes.get(w.id) || (!ref ? '' : kind === 'motorway' ? 'e' + ref : ref.length > 2 ? 'p' + ref : '');
    const oneway = t.oneway === '-1' ? -1 : t.oneway === 'yes' || (t.oneway !== 'no' && (kind === 'motorway' || link || t.junction === 'roundabout')) ? 1 : 0;
    const pts = w.geometry.map(p => [p.lon, p.lat]);
    if (oneway < 0) pts.reverse();
    roads.push({ id: w.id, kind, link, route, oneway: oneway ? 1 : 0, dest: destinations(t.destination), pts, keys: pts.map(p => key(p[0], p[1])) });
  }
  return { junctions, roads };
}
