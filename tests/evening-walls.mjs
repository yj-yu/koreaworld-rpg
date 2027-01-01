// The modelled Gangnam blocks take street light and sky glow after dark (eveningWall in src/surface-highlights.js).
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { eveningFill, eveningWall, prepareLandmarkMaterial } from '../src/surface-highlights.js';

const make = name => { const m = new THREE.MeshStandardMaterial(); m.name = name; prepareLandmarkMaterial(m); return m; };
const compile = m => { const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); return s; };
const keys = new Set();
for (const name of ['Masonry', 'Sky glazing', 'Window frames', 'Recessed lights']) {
  const m = make(name), plain = compile(m);
  eveningWall(m);
  const s = compile(m), at = s.fragmentShader.indexOf('uFacadeFill > 0.');
  // One shared switch: 0 by day, set with the time of day.
  assert.equal(s.uniforms.uFacadeFill, eveningFill, name);
  assert.ok(at > s.fragmentShader.indexOf('#include <emissivemap_fragment>') && at < s.fragmentShader.indexOf('#include <lights_physical_fragment>'), name);
  assert.ok(!s.fragmentShader.includes('#include <evening>'), name);
  // Nothing of the part's own shader is lost.
  for (const line of plain.fragmentShader.split('\n')) if (line.trim()) assert.ok(s.fragmentShader.includes(line), name + ': ' + line);
  keys.add(m.customProgramCacheKey());
}
assert.equal(keys.size, 3, 'stone, glass and frames keep their own programs, frames and lamps share one');
const sign = make('Station screens'), before = sign.onBeforeCompile;
eveningWall(sign);
assert.equal(sign.onBeforeCompile, before, 'screens are left alone');
assert.equal(eveningFill.value, 0);
console.log('[PASS] evening walls');
