// Bare street trees: thin twigs stay continuous instead of breaking into dots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ShaderLib } from 'three';

const streamer = readFileSync('src/streamer.js', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
const ui = JSON.parse(readFileSync('public/data/streamer-shaders.json', 'utf8')).ui;

// The cut-out threshold the leaf and twig cards used on every screen.
const cut = ui.mats.tree1.at;
assert.equal(cut, ui.mats.tree0.at);
assert.ok(cut > .3 && cut < .6, 'alpha test ' + cut);

// One season decides both the baked texture and the shader, so a twig
// texture can never meet the leaf path or the other way round.
assert.match(streamer, /const szn = treeSeason\(\), pTex = folTex\(1, szn\), lTex = folTex\(0, szn\)/);
const block = /if \(msaa && szn\.k === 'bare'\) \{ const m = mats\.tree1, sway = m\.onBeforeCompile; m\.alphaToCoverage = true; hookM\(m, UI\.hk2\[0\] \+ '-sway-bl-twig', s => \{ sway\(s\); s\.uniforms\.uTwigCut = cityLight\.uTwigCut; s\.fragmentShader = 'uniform float uTwigCut;\\n' \+ s\.fragmentShader\.replace\('\+2\.2\*smoothstep\(\.012,\.05,shrunk\)', '\+\(uTwigCut>0\.\?0\.:2\.2\)\*smoothstep\(\.012,\.05,shrunk\)'\)\.replace\('#include <alphatest_fragment>', '([^']+)'\); \}\); \}/.exec(streamer);
assert.ok(block, 'twig coverage only for bare broadleaf crowns on a multisampled canvas');
assert.equal(streamer.split('alphaToCoverage').length, 3, 'pines and leafy seasons keep the plain alpha test');
assert.match(streamer, /const farBare = msaa && szn\.k === 'bare';/);
assert.match(streamer, /if \(farBare\) mats\.farLeaf\.alphaToCoverage = true;/, 'far crowns follow the same season and canvas rule');
// Small mips lose cover, so the leaf shader lifts them. The reflection capture must not get that lift, or crowns turn solid there again.
assert.ok(JSON.parse(readFileSync('public/data/streamer-shaders.json', 'utf8')).misc.fol.some(p => p[1].includes('+2.2*smoothstep(.012,.05,shrunk)')), 'the lift the twig shader switches off');
assert.match(streamer, /export function createChunkStreamer\(scene, manifest, overviewBuf, hlodBuf, zeroHitch = null, msaa = false\)/);
assert.match(main, /createChunkStreamer\(scene, manifest, overviewBuf, hlodBuf, zeroHitch, renderer\.getContextAttributes\(\)\.antialias\)/);

// Three must still expose the hook and keep alpha when coverage is on.
assert.equal(ShaderLib.standard.fragmentShader.split('#include <alphatest_fragment>').length, 2);
assert.match(readFileSync('node_modules/three/src/renderers/webgl/WebGLPrograms.js', 'utf8'),
  /opaque: material\.transparent === false && material\.blending === NormalBlending && material\.alphaToCoverage === false/);

// The shader line, evaluated as written.
const [, bias, gain] = /^diffuseColor\.a=clamp\(\(diffuseColor\.a-([.\d]+)\)\*([.\d]+),0\.,1\.\);if\(diffuseColor\.a<=uTwigCut\)discard;$/.exec(block[1]).map(Number);
const coverage = a => Math.min(1, Math.max(0, (a - bias) * gain));

// A 1 px twig is drawn at alpha 0.97 on the 512 px card. Each mip level
// halves how much of a texel it fills.
const twig = level => .97 / 2 ** level;
assert.ok(twig(1) > cut && twig(2) < cut, 'the old test dropped the twig from the second mip level');
for (const level of [1, 2, 3]) assert.ok(coverage(twig(level)) >= .15, 'twig kept at mip ' + level + ': ' + coverage(twig(level)));
// Four samples per pixel: the twig keeps at least one down to the third level.
assert.ok(coverage(twig(3)) * 4 >= .75);
// It thins out with distance and never grows wider than it was drawn.
for (let level = 1; level < 6; level++) assert.ok(coverage(twig(level)) <= coverage(twig(level - 1)));
assert.equal(coverage(0), 0, 'empty texels are discarded');
assert.equal(coverage(bias), 0);
// Thick branches stay solid, so the crown is not see-through.
assert.equal(coverage(.5), 1);
assert.equal(coverage(1), 1);
assert.ok(coverage(cut) > .85, 'what passed the old test is still almost fully covered');

// The street capture has one sample per texel, so it drops the faint twigs that would all turn solid there.
const capture = +/uTwigCut\.value=([.\d]+);/.exec(readFileSync('public/app-ext/skyline-light.js', 'utf8'))[1];
assert.ok(coverage(twig(1)) > capture && coverage(twig(2)) < capture, 'crowns stay bare in the reflections');

console.log('[PASS] winter twigs: coverage ' + [1, 2, 3].map(l => coverage(twig(l)).toFixed(2)).join(', ') + ' at mip 1 to 3 (old test kept 1, 0, 0)');
