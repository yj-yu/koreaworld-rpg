// Real power plants of South Korea as game data: reading public/data/energy/power-plants.json, capacity and mix by province,
// a merit-order dispatch and the rows the place search shows. No DOM, no three.js, no fetch: node tests and the research models import it as is.
// The file comes from the Global Power Plant Database v1.3.0 (2021, CC BY 4.0, scripts/bake-power-plants.mjs). Capacities are the
// plant sizes of that release, not today's: units retired or added since are not in it, so every figure derived here is an estimate.

export const SCHEMA = 'koop.power-plants.v1';

// Upstream fuel names with the kind of plant shown to the player. The Korean words are keys of public/i18n/en.json.
export const FUELS = Object.freeze({
  Nuclear: '원자력 발전소',
  Coal: '석탄 발전소',
  Gas: '가스 발전소',
  Oil: '석유 발전소',
  Hydro: '수력 발전소',
  'Wave and Tidal': '조력 발전소',
  Biomass: '바이오매스 발전소',
  Waste: '폐기물 발전소',
});

// Model assumption, not data: cheapest running cost first. Tidal and nuclear run whenever they can, waste and biomass burn what arrives,
// coal before gas, reservoirs and pumped storage (both "Hydro" upstream) for the peak, oil last.
export const MERIT_ORDER = Object.freeze(['Wave and Tidal', 'Nuclear', 'Waste', 'Biomass', 'Coal', 'Gas', 'Hydro', 'Oil']);

// Rows of the file as objects. fuel is the upstream name, sido an index into doc.sido, year and gwh2017 null where upstream has none.
export function plantsOf(doc) {
  if (!doc || doc.schema !== SCHEMA || !Array.isArray(doc.plants)) throw new Error('not a ' + SCHEMA + ' file');
  const at = Object.fromEntries(doc.cols.map((c, i) => [c, i]));
  return doc.plants.map(r => ({
    id: r[at.id], name: r[at.name], fuel: doc.fuels[r[at.fuel]], mw: r[at.mw], lat: r[at.lat], lon: r[at.lon],
    sido: r[at.sido], sgg: doc.sgg[r[at.sgg]], by: r[at.by] ? 'nearest' : 'dong', year: r[at.year] || null, gwh2017: r[at.gwh2017] ?? null,
  }));
}

const sum = (map, key, v) => { map[key] = (map[key] || 0) + v; };
const round1 = v => Math.round(v * 10) / 10;

// Dispatch runs once per simulated minute while a player revisits a station. Cache only
// immutable row lookups; availability and the output maps remain per call.
const dispatchMeta = new WeakMap();
function metaFor(doc) {
  let meta = dispatchMeta.get(doc);
  if (meta) return meta;
  const at = Object.fromEntries(doc.cols.map((c, i) => [c, i]));
  const fuel = new Array(doc.plants.length), mw = new Array(doc.plants.length), sido = new Array(doc.plants.length);
  for (let i = 0; i < doc.plants.length; i++) {
    const row = doc.plants[i];
    fuel[i] = doc.fuels[row[at.fuel]];
    mw[i] = row[at.mw];
    sido[i] = row[at.sido];
  }
  meta = { fuel, mw, sido };
  dispatchMeta.set(doc, meta);
  return meta;
}

// Share of each fuel in a { fuel: MW } table, in percent with one decimal, largest first. Empty table gives [].
export function mixOf(byFuel) {
  const total = Object.values(byFuel).reduce((a, b) => a + b, 0);
  if (!(total > 0)) return [];
  return Object.entries(byFuel).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([fuel, mw]) => ({ fuel, mw: round1(mw), pct: round1(mw / total * 100) }));
}

// One entry per province of doc.sido, in that order: { sido, plants, mw, byFuel: { fuel: MW }, gwh2017, mix, top }.
// gwh2017 sums the upstream model estimate of the year 2017 where a plant has one (estimated, never metered).
export function capacityBySido(doc) {
  const out = doc.sido.map(sido => ({ sido, plants: 0, mw: 0, byFuel: {}, gwh2017: 0 }));
  for (const p of plantsOf(doc)) { const s = out[p.sido]; s.plants++; s.mw += p.mw; sum(s.byFuel, p.fuel, p.mw); s.gwh2017 += p.gwh2017 || 0; }
  for (const s of out) { s.mw = round1(s.mw); s.gwh2017 = Math.round(s.gwh2017); s.mix = mixOf(s.byFuel); s.top = s.mix[0]?.fuel ?? null; }
  return out;
}

export function nationalByFuel(doc) {
  const byFuel = {};
  for (const p of plantsOf(doc)) sum(byFuel, p.fuel, p.mw);
  return byFuel;
}

// Meets loadMw with the fleet in merit order. Every plant of a fuel runs at the same fraction of its capacity, so a province's
// output follows where the plants of the marginal fuel stand. availability: { fuel: 0..1 } share of capacity that can run (default 1).
// Returns { loadMw, servedMw, unservedMw, marginal, byFuel: { fuel: MW }, bySido: [MW], estimated: true }.
export function dispatch(doc, loadMw, { order = MERIT_ORDER, availability = {} } = {}) {
  // Dispatch needs only three columns. Keep the input order for the regional
  // sums without allocating a full set of plant descriptions for every hour.
  if (!doc || doc.schema !== SCHEMA || !Array.isArray(doc.plants)) throw new Error('not a ' + SCHEMA + ' file');
  const { fuel, mw: size, sido } = metaFor(doc);
  const cap = {}, load = Number.isFinite(loadMw) && loadMw > 0 ? loadMw : 0;
  const avail = fuel => { const a = availability[fuel]; return Number.isFinite(a) ? Math.min(1, Math.max(0, a)) : 1; };
  for (let i = 0; i < fuel.length; i++) sum(cap, fuel[i], size[i] * avail(fuel[i]));
  const ranked = [...order.filter(f => cap[f] > 0), ...Object.keys(cap).filter(f => !order.includes(f) && cap[f] > 0).sort()];
  const run = {}, byFuel = {}; let left = load, marginal = null;
  for (const fuel of ranked) {
    const mw = Math.min(left, cap[fuel]);
    if (mw <= 0) break;
    run[fuel] = mw / cap[fuel]; byFuel[fuel] = round1(mw); left -= mw; marginal = fuel;
  }
  const bySido = doc.sido.map(() => 0);
  for (let i = 0; i < fuel.length; i++) {
    const f = fuel[i];
    if (run[f]) bySido[sido[i]] += size[i] * avail(f) * run[f];
  }
  return { loadMw: round1(load), servedMw: round1(load - left), unservedMw: round1(left), marginal, byFuel, bySido: bySido.map(round1), estimated: true };
}

// Rows for the place search: { name, detail, kind, lat, lon } with the upstream English name ('Power Plant' added where the name is a bare place such as Taean). The search translates the detail part
// by part at each comma: kind of plant, size, the year the figures stand for (doc.asOf.ko), then province and city or county.
export function placeRows(doc) {
  return plantsOf(doc).map(p => {
    const mw = p.mw >= 10 ? Math.round(p.mw) : p.mw;
    return { name: /power (station|plant)$/i.test(p.name) ? p.name : p.name + ' Power Plant', detail: `${FUELS[p.fuel]}, ${mw} MW, ${doc.asOf.ko}, ${doc.sido[p.sido]} ${p.sgg}`, kind: 'l', lat: p.lat, lon: p.lon };
  });
}
