#!/usr/bin/env node
// Daegu and Chilgok landmarks, round four, with close-up detail.
// Usage: node scripts/gen-r4-daegu-details.mjs [id ...]
// Plans and positions: OpenStreetMap footprints (ODbL) in public/korea where mapped.
// Facts: korean.visitkorea.or.kr and encykorea.aks.ac.kr E0012223 (Bonri village),
// yeongnam.com 2026-02-14 (cable car), smart80.kr (Gasan south gate), daegu.go.kr
// menu 00000952 (arboretum). Each lib file lists what is published and what is estimated.
import { exportLeveled } from './lib/leveled-kit.mjs';

const make = {
  'folk-dalseong-nampyeong-mun': async () => (await import('./lib/r4-daegu/bonri.mjs')).bonri(),
  'npark-palgongsan-donghwasa': async () => (await import('./lib/r4-daegu/visitor.mjs')).visitor(),
  'cablecar-palgongsan': async () => (await import('./lib/r4-daegu/cablecar.mjs')).cablecar(),
  'arboretum-daegu': async () => (await import('./lib/r4-daegu/arboretum.mjs')).arboretum(),
  'fort-chilgok-gasan': async () => (await import('./lib/r4-daegu/gasan.mjs')).gasan(),
  'tech-daegu-technopolis': async () => (await import('./lib/r4-daegu/technopolis.mjs')).technopolis(),
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(make)) {
  if (!make[id]) throw Error(`unknown id ${id}`);
  console.log(JSON.stringify(await exportLeveled((await make[id]()).L, id)));
}
