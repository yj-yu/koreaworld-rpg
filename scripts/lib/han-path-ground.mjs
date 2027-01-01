// Ground under the cycle paths of the Hangang parks: data/hangang/han-path-ground.json, written by scripts/grade-han-paths.mjs --rebuild.
// The levee step reads it as a ceiling, so it never piles the slope of the levee back onto a path.
import fs from 'node:fs';
const FILE = new URL('../../data/hangang/han-path-ground.json', import.meta.url);
export const pathGround = () => {
  const out = new Map(); if (!fs.existsSync(FILE)) return out;
  for (const [x, z, ...h] of JSON.parse(fs.readFileSync(FILE, 'utf8')).rows) h.forEach((v, i) => v === null || out.set(x + i * 10 + ',' + z, v)); // heights in 0.1 m
  return out;
};
export function pathCeiling() { const m = pathGround(); return (x, z) => { const h = m.get(Math.round(x) + ',' + Math.round(z)); return h === undefined ? Infinity : h / 10; }; }
