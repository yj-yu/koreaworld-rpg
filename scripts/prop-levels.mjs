#!/usr/bin/env node
// Lists the detailed (X-hi.glb) and far (X-far.glb) versions of the street props in public/models and writes
// public/data/prop-levels.json, one line per prop: triangles of each version and the space the detailed one needs.
//   node scripts/prop-levels.mjs           write the list (also the way to settle a merge conflict in it)
//   node scripts/prop-levels.mjs --check   fail when the list is out of date or the versions do not belong together
// Rules and budgets: design-principle/static-assets/README.md. Switching: public/app-ext/prop-levels.js.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), MODELS = path.join(ROOT, 'public/models'), OUT = path.join(ROOT, 'public/data/prop-levels.json');
export const MOST = { std: 3300, hi: 6000, far: 900 }; // the largest class; smaller props have smaller budgets

export function measure(file) {
  const b = fs.readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const p = j.meshes[0].primitives[0], a = j.accessors, pos = a[p.attributes.POSITION];
  const n = p.indices == null ? pos.count : a[p.indices].count;
  const float3 = k => a[p.attributes[k]]?.componentType === 5126 && a[p.attributes[k]].type === 'VEC3';
  return { triangles: n / 3, room: [pos.count, n], min: pos.min, max: pos.max, meshes: j.meshes.length, primitives: j.meshes[0].primitives.length,
    plain: float3('POSITION') && float3('NORMAL') && p.attributes.COLOR_0 != null };
}

export function propLevels(dir = MODELS) {
  const slots = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rooftop-props-meta.json'))).files), names = new Set(), list = {}, faults = [];
  for (const f of fs.readdirSync(dir)) { const m = f.match(/^(.+)-(hi|far)\.glb$/); if (m && slots.has(m[1])) names.add(m[1]); }
  for (const name of [...names].sort()) {
    const row = {}, seen = {};
    for (const [key, tag] of [['std', ''], ['hi', '-hi'], ['far', '-far']]) {
      const file = path.join(dir, name + tag + '.glb');
      if (!fs.existsSync(file)) continue;
      const m = seen[key] = measure(file);
      row[key] = m.triangles;
      if (key === 'hi') row.room = m.room;
      if (m.meshes !== 1 || m.primitives !== 1 || !m.plain) faults.push(`${name}${tag}: needs one mesh with float POSITION and NORMAL (VEC3) and COLOR_0`);
      if (m.triangles > MOST[key]) faults.push(`${name}${tag}: ${m.triangles} triangles, the largest class allows ${MOST[key]}`);
    }
    for (const key of ['hi', 'far']) if (seen[key]) for (let i = 0; i < 3; i++) {
      const size = seen.std.max[i] - seen.std.min[i], off = Math.max(Math.abs(seen[key].min[i] - seen.std.min[i]), Math.abs(seen[key].max[i] - seen.std.max[i]));
      if (off > Math.max(.04, size * .06)) faults.push(`${name}-${key}: outline is ${off.toFixed(3)} m off the standard version along ${'xyz'[i]}`);
    }
    list[name] = row;
  }
  const text = '{\n' + Object.entries(list).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n';
  return { list, text, faults };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { list, text, faults } = propLevels();
  if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) faults.push('public/data/prop-levels.json is out of date: run node scripts/prop-levels.mjs'); }
  else fs.writeFileSync(OUT, text);
  for (const [k, v] of Object.entries(list)) console.log(`${k}: detailed ${v.hi ?? '-'}, standard ${v.std}, far ${v.far ?? '-'}`);
  for (const f of faults) console.error(f);
  console.log(`${Object.keys(list).length} props with more than one version`);
  process.exitCode = faults.length ? 1 : 0;
}
