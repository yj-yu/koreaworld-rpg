// Out-of-bundle modules (public/hanriver, public/traffic-ext, public/app-ext and more) receive THREE as src/three-ns.js,
// a picked set of exports. A symbol missing there throws at runtime (e.g. THREE.InstancedBufferAttribute is not a constructor),
// and han-water only logs it as a warning, so farm vehicles and port boats were never built. Every THREE.X these modules use
// must be exported by three-ns.js, or be feature-tested (THREE.X ? ... : ...).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ns = fs.readFileSync('src/three-ns.js', 'utf8');
const exported = new Set([...ns.matchAll(/^\s*([A-Za-z0-9_]+),?\s*$/gm)].map(m => m[1]));
assert.ok(exported.has('InstancedMesh') && exported.has('BufferAttribute'), 'three-ns export list parsed');

const dirs = ['public/hanriver', 'public/nature', 'public/traffic-ext', 'public/props', 'public/journey', 'public/app-ext', 'public/props-ext', 'public/structs', 'src/traffic'];
const bad = [];
for (const d of dirs) {
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(d, f), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    // Named imports (e.g. InstancedBufferAttribute) do not supply THREE.*
    // to the road sign texture. Skip only a direct namespace import.
    if (/import\s+\*\s+as\s+THREE\s+from\s+['"]three['"]/.test(src)) continue;
    // Several lazy builders take the same namespace as T. Local transforms
    // also have one-letter fields such as T.W, which are not Three exports.
    for (const [, alias, sym] of src.matchAll(/\b(THREE|T)\.([A-Z][A-Za-z0-9_]*)/g)) {
      if (alias === 'T' && sym.length === 1) continue;
      if (exported.has(sym)) continue;
      const ref = alias + '\\.' + sym + '\\b';
      const guarded = new RegExp(ref + '\\s*(\\?|&&|\\|\\|)|if\\s*\\(\\s*!?\\s*' + ref + '\\s*\\)').test(src);
      if (!guarded) bad.push(d + '/' + f + ': ' + alias + '.' + sym);
    }
  }
}
assert.deepEqual([...new Set(bad)], [], 'THREE symbols not exported by src/three-ns.js');
console.log('lazy-three-ns-symbols: ok');
