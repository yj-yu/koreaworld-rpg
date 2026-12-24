// Writes public/carjack/car-tops.js: how high the outside of each vehicle is, seen from above, every 20 cm along it and in four strips
// from the middle to the side. Whoever climbs a car stands on this. Run again after a vehicle model has changed:
//   node scripts/bake-car-tops.mjs          (--check only compares, tests/car-climb.mjs does that)
import fs from 'node:fs';
import * as T from 'three';

const dir = new URL('../public/', import.meta.url), read = p => fs.readFileSync(new URL(p, dir)), out = new URL('carjack/car-tops.js', dir);
const MODELS = ['sedan_c', 'sedan_mid', 'sedan_l', 'kcar_box', 'suv_c', 'suv_mid', 'suv_ev', 'police_ev', 'truck_1t', 'pickup_ev', 'cab_2s', 'roadster', 'shuttle', 'ambulance', 'firetruck', 'swat'];
export const STEP = .2, STRIPS = 4;

export async function bake() {
  const was = { fetch: globalThis.fetch, document: globalThis.document };
  globalThis.fetch = async url => new Response(read(String(url).replace('fleet-core', 'fleet-pack')));
  globalThis.document = { baseURI: dir.href, getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
  const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js'), specs = setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
  await loadFleetPack('models/fleet-pack.fmb'); (await import('../src/fleet/exterior.js')).setPlateFinish(JSON.parse(read('data/streamer-shaders.json')).plate);
  const st = { mode: 'drive', pos: new T.Vector3(), yaw: 0, car: { pos: new T.Vector3(), yaw: 0 } }, fleet = createFleetManager({ scene: new T.Scene(), st, coll: { push: () => null }, heightAt: () => 0, clampWorld() {}, onModeChange() {} });
  const tops = {}; for (const id of MODELS) if (specs[id]) tops[id] = heights(fleet.model(id), specs[id]);
  Object.assign(globalThis, was); return tops;
}
// rows from the tail to the nose, each with STRIPS heights in centimetres
function heights(model, spec) {
  const rows = Math.round(spec.length / STEP), wide = (spec.body || spec.width) / 2 / STRIPS, grid = new Float32Array(rows * STRIPS), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!o.isMesh || !o.visible) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, at = (i, v) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      at(i, a); at(i + 1, b); at(i + 2, c); const D = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z); if (Math.abs(D) < 1e-9) continue;
      const lo = Math.min(a.z, b.z, c.z), hi = Math.max(a.z, b.z, c.z), r0 = Math.max(0, Math.floor((lo + spec.length / 2) / STEP - .5)), r1 = Math.min(rows - 1, Math.ceil((hi + spec.length / 2) / STEP));
      for (let r = r0; r <= r1; r++) for (let k = 0; k < STRIPS; k++) for (const s of [-1, 1]) {
        const z = (r + .5) * spec.length / rows - spec.length / 2, x = s * (k + .5) * wide, u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / D, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / D;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = u * a.y + v * b.y + (1 - u - v) * c.y, q = r * STRIPS + k; if (y > grid[q]) grid[q] = y;
      }
    }
  });
  // rounded corners of the bumpers: as high as the part beside them. A lone aerial or lamp is nothing to stand on
  for (let r = 0; r < rows; r++) for (let k = 1; k < STRIPS; k++) if (!grid[r * STRIPS + k]) grid[r * STRIPS + k] = grid[r * STRIPS + k - 1];
  const flat = grid.slice(), at = (r, k) => flat[Math.max(0, Math.min(rows - 1, r)) * STRIPS + Math.min(STRIPS - 1, k)];
  for (let r = 0; r < rows; r++) for (let k = 0; k < STRIPS; k++) { const most = Math.max(at(r - 1, k), at(r + 1, k), at(r, k + 1)); if (at(r, k) > most + .08) grid[r * STRIPS + k] = most; }
  return Array.from(grid, y => Math.round(y * 100));
}
export function source(tops) {
  return `// Heights of the vehicles from above in cm, from the tail to the nose, ${STRIPS} strips from the middle to the side in every row.\n// Made by scripts/bake-car-tops.mjs from the vehicle models. Do not edit by hand.\nexport const STRIPS = ${STRIPS};\nexport const TOPS = {\n${Object.entries(tops).map(([id, t]) => `  ${id}: [${t.join(',')}],`).join('\n')}\n};\n`;
}
if (process.argv[1]?.endsWith('bake-car-tops.mjs')) {
  const text = source(await bake()); if (process.argv.includes('--check')) { if (fs.readFileSync(out, 'utf8') !== text) { console.error('car-tops.js is out of date: node scripts/bake-car-tops.mjs'); process.exit(1); } console.log('car tops up to date'); } else { fs.writeFileSync(out, text); console.log(`car tops: ${text.length} bytes`); }
}
