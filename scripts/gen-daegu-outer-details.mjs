#!/usr/bin/env node
// Gimcheon, outer Daegu, Chilgok, Eonyang and Dongnae landmarks with close-up detail.
// Usage: node scripts/gen-daegu-outer-details.mjs [id ...]
// Plans and positions: OpenStreetMap footprints (ODbL) in public/korea where mapped.
// Facts: Encyclopedia of Korean Culture (encykorea.aks.ac.kr) E0014147 (Daegu
// Hyanggyo), E0036174 (Eonyang wall) and E0016385 (Dongnae wall).
// Everything else (heights, bay widths, colours, joinery, joints) is estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';

const make = {
  'station-ktx-gimcheon-gumi': async () => (await import('./lib/daegu-outer/station.mjs')).station(),
  'hyanggyo-daegu': async () => (await import('./lib/daegu-outer/hyanggyo.mjs')).hyanggyo(),
  'bike-daegu-gangjeong': async () => (await import('./lib/daegu-outer/gangjeong.mjs')).gangjeong(),
  'memorial-chilgok-dabudong': async () => (await import('./lib/daegu-outer/dabudong.mjs')).dabudong(),
  'fort-ulsan-eonyang-eupseong': async () => (await import('./lib/daegu-outer/eonyang.mjs')).eonyang(),
  'fort-busan-dongnae-eupseong': async () => (await import('./lib/daegu-outer/dongnae.mjs')).dongnae(),
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  const model = await make[id]();
  console.log(JSON.stringify(id === 'station-ktx-gimcheon-gumi' ? model : await exportLeveled(model.L, id)));
}
