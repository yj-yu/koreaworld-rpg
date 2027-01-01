#!/usr/bin/env node
// What the map knows about a place, in metres: outlines of buildings, roads, ground heights.
//   node scripts/regional-landmarks/survey.mjs <lat> <lon> [radius 150] [ry 0]
// ry is meta.ry of the model. Rows give it for each building (long side along local x). Add PI to turn the front round.
// Local x to the right, +z to the front. With ry 0 that is east and south. Outlines are what the game would draw there.
import { survey, toWorld, groundAt } from '../lib/modern-kit.mjs';

const [lat, lon, r = 150, ry = 0] = process.argv.slice(2).map(Number);
const S = survey(lat, lon, ry, r);
for (const o of S.buildings.filter(o => o.area > 60).slice(0, 24)) console.log(`${String(o.area).padStart(6)} m2 at ${o.lat},${o.lon} local ${o.at} ry ${o.angle}  ${JSON.stringify(o.P)}`);
const near = S.roads.map(w => ({ ...w, d: Math.min(Math.hypot(...w.a), Math.hypot(...w.b)) })).sort((a, b) => a.d - b.d).slice(0, 14);
console.log('roads (class 0 widest), half width'); for (const w of near) console.log(`  ${w.cls} hw ${w.hw} ${w.a} -> ${w.b}`);
const g = []; for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) g.push([x * r / 3, z * r / 3]);
const at = g.map(([x, z]) => { const [a, c] = toWorld(x, z, ry); return [S.X + a, S.Z + c]; });
for (const [t, town] of [['in a town (building mounds removed)', true], ['raw, for hills and parks', false]]) {
  const H = groundAt(at, town);
  console.log(`ground ${t}, step ${(r / 3).toFixed(0)} m, rows back to front:`); for (let i = 0; i < 5; i++) console.log('  ' + H.slice(i * 5, i * 5 + 5).map(v => String(v).padStart(7)).join(' '));
}
