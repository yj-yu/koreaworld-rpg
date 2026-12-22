// node tests/stripped-three-calls.mjs
// The production three build replaces some WebGLRenderer methods with warnings
// (scripts/vite-three-lean.mjs). Game code that calls them works on the dev server
// and draws nothing in the deployed game: citizen portraits and the garage
// turntable were empty this way. Read render targets through public/ui/read-target.js.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const lean = readFileSync('scripts/vite-three-lean.mjs', 'utf8');
const dropped = JSON.parse(lean.match(/RENDERER_DROP = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
assert.ok(dropped.includes('readRenderTargetPixels'));
const skip = /vendor|node_modules|three-tools/;
// src/webgpu runs only in the separate WebGPU build, on a renderer that keeps
// these methods. Exempt it only while that build leaves the stripping plugin out
// and the game itself never imports the folder.
const webgpu = path.join('src', 'webgpu');
const keep = readFileSync('vite.webgpu.config.js', 'utf8').match(/const keep = new Set\((\[[^\]]*\])\);/);
assert.ok(keep && !keep[1].includes('seoul-three-lean'), 'The WebGPU build must not strip three methods');
const bad = [];
const walk = dir => {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (skip.test(p) || p === webgpu) continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(m?js)$/.test(name)) {
      const s = readFileSync(p, 'utf8');
      if (/(?:from|import)\s*\(?\s*['"][^'"]*\/webgpu\//.test(s)) bad.push(`${p}: imports src/webgpu`);
      for (const m of dropped) if (new RegExp(`\\.${m}\\s*\\(`).test(s)) bad.push(`${p}: ${m}`);
    }
  }
};
walk('src'); walk('public');
assert.deepEqual(bad, [], 'Calls to methods stripped from the production three build:\n' + bad.join('\n'));
console.log('stripped-three-calls ok');
