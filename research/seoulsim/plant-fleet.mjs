// Real power plants for the national grid of climate-energy-live.mjs: which provinces hold the nuclear, coal, gas and hydro
// capacity behind the grid's one supply number, and which of them run to meet the week's peak.
// Data: public/data/energy/power-plants.json (Global Power Plant Database v1.3.0, 2021, CC BY 4.0, scripts/bake-power-plants.mjs).
// The capacities are plant sizes of the 2021 release and the dispatch is a merit-order model, so every number here is flagged estimated.
// The grid's own load, supply and reserve are not changed by this module: it reads them.
import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA, capacityBySido, nationalByFuel, dispatch } from '../../public/energy/plants-core.js';

const gw = mw => Math.round(mw) / 1000;

// The fleet by province, or null when the file is absent or not the expected format (the grid model then runs as before)
export function loadPlantFleet(root) {
  let doc;
  try { doc = JSON.parse(fs.readFileSync(path.join(root, 'public', 'data', 'energy', 'power-plants.json'), 'utf8')); } catch { return null; }
  if (!doc || doc.schema !== SCHEMA || !Array.isArray(doc.sido) || doc.sido.length !== 17) return null;
  try {
    const sido = capacityBySido(doc), byFuel = nationalByFuel(doc);
    return Object.freeze({ doc, sido, byFuel, capacityMw: Object.values(byFuel).reduce((a, b) => a + b, 0) });
  } catch { return null; }
}

// What the plants do at the grid's peak. Solar and wind are not in the fleet, so the fleet meets the peak less the grid's renewable share.
// grid = { peakLoadGw, renewableSharePct }. Returns null without a fleet.
export function summarizePlantFleet(fleet, grid) {
  if (!fleet || !grid || !Number.isFinite(grid.peakLoadGw)) return null;
  const share = Math.min(100, Math.max(0, Number.isFinite(grid.renewableSharePct) ? grid.renewableSharePct : 0));
  const run = dispatch(fleet.doc, grid.peakLoadGw * 1000 * (1 - share / 100));
  return {
    source: fleet.doc.source,
    license: fleet.doc.license,
    vintage: fleet.doc.vintage,
    plants: fleet.doc.plants.length,
    capacityGw: gw(fleet.capacityMw),
    capacityByFuelGw: Object.fromEntries(Object.entries(fleet.byFuel).map(([f, mw]) => [f, gw(mw)])),
    residualLoadGw: gw(run.loadMw),
    dispatchByFuelGw: Object.fromEntries(Object.entries(run.byFuel).map(([f, mw]) => [f, gw(mw)])),
    marginalFuel: run.marginal,
    unservedGw: gw(run.unservedMw),
    sido: fleet.sido.map((s, i) => ({ name: s.sido, plants: s.plants, capacityMw: s.mw, topFuel: s.top, dispatchMw: run.bySido[i] })),
    measured: false,
    estimated: true,
    note: 'Plant sizes as published in 2021, provinces by nearest dong point, merit-order dispatch of the peak less the renewable share. Not a record of what ran.',
  };
}
