// Two things a passer-by saw on people of the winter street (public/people):
// 1. a long flared skirt came through the long coat worn over it in ragged patches (shorts.js underCoat, people.js make);
// 2. at night a bag, a phone or an umbrella in the hand stayed black beside a coat lit by the lamps (held.js lit);
// 3. the face of an older person was dark beside pale hands for the first seconds near them (levels.js dressed).
// Plain node, with the published packs: node tests/people-street-fit.mjs
import fs from 'node:fs';
import * as THREE from 'three';
import { createStore, createShelf } from '../public/people/pack.js';
import { follow } from '../public/people/shape.js';
import { underCoat } from '../public/people/shorts.js';
import { lit } from '../public/people/held.js';
import { propMaterial } from '../public/people/props.js';
import { createMaterials } from '../public/people/materials.js';

let bad = 0;
const ok = (c, m) => { console.log(`[${c ? 'PASS' : 'FAIL'}] ${m}`); if (!c) bad++; };

// ---- 1. skirts under coats, on the plain body of the packs
const packs = (process.env.PEOPLE_PACKS || 'public/people-packs') + '/', read = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const shelf = await createShelf(packs, async f => JSON.parse(fs.readFileSync(f))).ready, store = createStore(packs, async f => read(f.replace(/\?.*/, '')), { shelf });
const body = await store('body-f'), still = new Float32Array(body.a.position.length), hips = body.bones.indexOf('Hips'), mid = [body.a.joint[hips * 3], body.a.joint[hips * 3 + 2]];
const arm = body.bones.map(n => /Arm|Hand|Wrist|Thumb|Index|Middle|Ring|Pinky|Finger|Shoulder/.test(n));
const round = (x, z) => [Math.atan2(x - mid[0], z - mid[1]), Math.hypot(x - mid[0], z - mid[1])];
// points of the skirt under the coat that lie further out than the coat right beside them (3 cm in height, 8 degrees around)
function through(q, coat, c) {
  const cm = []; for (let i = 0; i < c.length; i += 3) if (!arm[coat.a.joints[i / 3 * 4]]) cm.push([c[i + 1], ...round(c[i], c[i + 2])]);
  let n = 0, most = 0; for (let i = 0; i < q.length; i += 3) {
    const y = q[i + 1], [a, d] = round(q[i], q[i + 2]); let near = 9, hem = 9;
    for (const [cy, ca, cd] of cm) { let da = Math.abs(ca - a); if (da > Math.PI) da = 2 * Math.PI - da; if (da >= .14) continue; hem = Math.min(hem, cy); if (Math.abs(cy - y) < .03) near = Math.min(near, cd); }
    if (y >= hem + .05 && d > near) { n++; most = Math.max(most, d - near); }          // 5 cm up: the hem of a padded coat curls in under itself, and what is compared lies up to 3 cm lower
  }
  return { n, most };
}
// points of the legs below the coat's hem that lie further out than the skirt right beside them: skin through the skirt
function bare(q, coat, c) {
  const cm = [], sm = [], skin = body.a.position; for (let i = 0; i < c.length; i += 3) if (!arm[coat.a.joints[i / 3 * 4]]) cm.push([c[i + 1], round(c[i], c[i + 2])[0]]); for (let i = 0; i < q.length; i += 3) sm.push([q[i + 1], ...round(q[i], q[i + 2])]);
  const close = (a, b) => { let d = Math.abs(a - b); if (d > Math.PI) d = 2 * Math.PI - d; return d < .1; }; let n = 0;
  for (let i = 0; i < skin.length; i += 3) { if (arm[body.a.joints[i / 3 * 4]]) continue; const y = skin[i + 1], [a, d] = round(skin[i], skin[i + 2]); let hem = 9, near = 9; for (const [cy, ca] of cm) if (close(ca, a)) hem = Math.min(hem, cy); if (y >= hem) continue; for (const [sy, sa, sd] of sm) if (Math.abs(sy - y) < .025 && close(sa, a)) near = Math.min(near, sd); if (near < 9 && d > near + .006) n++; }
  return n;
}
const width = (q, y0, y1) => { let w = 0; for (let i = 0; i < q.length; i += 3) if (q[i + 1] >= y0 && q[i + 1] < y1) w = Math.max(w, Math.abs(q[i])); return w; }, lowest = q => { let y = 9; for (let i = 1; i < q.length; i += 3) y = Math.min(y, q[i]); return y; };
for (const [s, c] of [['skirt-long', 'coat-long'], ['skirt-pleats', 'coat-long'], ['skirt-long', 'puffer-long'], ['skirt-pleats', 'puffer-long'], ['skirt-long', 'coat'], ['skirt-slim', 'coat-long'], ['skirt-knee', 'coat-long'], ['skirt-denim', 'puffer-long']]) {
  const skirt = await store(s + '-f'), coat = await store(c + '-f'), at = follow(coat, still), was = follow(skirt, still), q = follow(skirt, still), before = through(was, coat, at);
  underCoat(q, [{ at, joints: coat.a.joints }], arm, mid, body.a.position, body.a.joints); const after = through(q, coat, at), legs = [bare(was, coat, at), bare(q, coat, at)];
  ok(after.n <= 8 && after.most < .004, `${s} under ${c}: ${before.n} points came through the coat by up to ${(before.most * 100).toFixed(1)} cm, now ${after.n} by ${(after.most * 1000).toFixed(1)} mm`);
  let up = 0, far = 0; for (let i = 0; i < q.length; i += 3) { up = Math.max(up, Math.abs(q[i + 1] - was[i + 1])); far = Math.max(far, round(q[i], q[i + 2])[1] - round(was[i], was[i + 2])[1]); }
  ok(up === 0 && far < 1e-6, `  it is only gathered: no point moves up, down or outwards`);
  ok(legs[1] <= legs[0] + 12, `  and the legs stay inside the gathered skirt below the coat (${legs[0]} points of skin outside it before, ${legs[1]} now, right under the hem; here on legs as thick as without a skirt)`);
  const hem = lowest(at), end = lowest(q); if (end < hem - .05) ok(width(q, end, end + .03) >= width(q, hem, hem + .03) - .002 && width(q, end, end + .03) <= width(was, end, end + .03) + 1e-6, `  below the coat it hangs on and opens a little: ${(width(q, end, end + .03) * 200).toFixed(0)} cm wide at its hem, ${(width(q, hem, hem + .03) * 200).toFixed(0)} cm where the coat ends`);
}
// the light shapes of people further away have so few points that a skirt came out where no point of the coat was close
for (const [s, c] of [['skirt-pleats', 'coat-mac'], ['skirt-long', 'coat-mac'], ['skirt-pleats', 'coat-long']]) {
  const wide = async (get, t) => { const skirt = await get(s + '-f'), coat = await get(c + '-f'), q = follow(skirt, still); underCoat(q, [{ at: follow(coat, still), joints: coat.a.joints, t: t && coat.a.lod0 }], arm, mid, body.a.position, body.a.joints); const rows = {}; for (const v of new Set(skirt.a.lod0)) { const y = Math.floor(q[v * 3 + 1] / .08); rows[y] = Math.max(rows[y] || 0, round(q[v * 3], q[v * 3 + 2])[1]); } return rows; };
  const full = await wide(store, true), light = await wide(store.small, true), loose = await wide(store.small, false), more = r => Math.max(...Object.keys(r).filter(y => full[y]).map(y => r[y] - full[y]));
  ok(more(light) < .02, `${s} under ${c}, light shapes: at most ${(more(light) * 100).toFixed(1)} cm wider than the full ones (${(more(loose) * 100).toFixed(1)} cm when only the points of the coat are looked at)`);
}
{ // nothing to do where nothing hangs over the skirt, and a skirt that is narrower than the coat stays as it was cut
  const skirt = await store('skirt-long-f'), q = follow(skirt, still); ok(underCoat(q, [], arm, mid, body.a.position, body.a.joints) === 0 && q.every((x, i) => x === follow(skirt, still)[i]), 'a skirt without a coat stays as it is');
}
{ // people.js is where the street's people are made: the fit has to be wired in there for skirts under whatever covers the legs
  const src = fs.readFileSync('public/people/people.js', 'utf8'); ok(/if \(isSkirt\(p\)\)[^\n]*o\.legs && o\.skirt && o\.layer > p\.layer[^\n]*underCoat\(q,[^\n]*deep, body\.a\.joints\)/.test(src), 'people.make() gathers every skirt under a coat that covers the legs');
}

// ---- 2. things in the hand at night
{
  const table = JSON.parse(fs.readFileSync('data/shaders/streamer-shaders/index.json', 'utf8')).misc.lampBody, text = x => (typeof x === 'string' ? x : fs.readFileSync('data/shaders/streamer-shaders/' + x.glsl, 'utf8'));
  const pairs = list => list.map(([k, v]) => [k, text(v)]), put = (s, list) => { for (const [k, v] of list) s = s.replace(`#include <${k}>`, `#include <${k}>\n${v}`); return s; };
  // the game's own hook (src/streamer.js lampBody), with the shader pieces as they are in the repository
  globalThis.__game = { streamer: { lampBody(sh) { sh.uniforms.uLamp = { value: [] }; sh.vertexShader = put(sh.vertexShader, pairs(table[0])); sh.fragmentShader = put(sh.fragmentShader, pairs(table[1])); } } };
  const built = m => { const lib = THREE.ShaderLib.physical, sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; m.onBeforeCompile(sh, {}); return sh; };
  const cloth = built(createMaterials(THREE).cloth({ map: new THREE.Texture(), normalMap: new THREE.Texture(), fine: new THREE.Texture(), tile: 1 })), plain = built(propMaterial(THREE)), solid = lit(propMaterial(THREE)), held = built(solid), glass = built(lit(propMaterial(THREE, true)));
  const fill = /reflectedLight\.indirectDiffuse \+= diffuseColor\.rgb \* uCity[^;]*;/, same = fill.exec(cloth.fragmentShader)?.[0];
  ok(!fill.test(plain.fragmentShader) && !plain.uniforms.uLamp, 'a prop by itself knows nothing of the night (the wardrobe mirror lights it)');
  ok(!!same && fill.exec(held.fragmentShader)?.[0] === same && held.uniforms.uCity === cloth.uniforms.uCity, 'what is held takes the same light of the city at night as cloth');
  ok('GLOW_BODY' in solid.defines && held.uniforms.uLamp && /vStreetLamp/.test(held.fragmentShader), 'and the street lamps, as a body does');
  ok(held.vertexShader.includes('vec4 lw=batchingMatrix*vec4(transformed,1.);') && !held.vertexShader.includes('vec4 lw=vec4(transformed,1.);'), 'the lamps are counted where the thing is in the world: its place comes from its matrix');
  ok(held.vertexShader.indexOf('#include <batching_vertex>') >= 0 && held.vertexShader.indexOf('#include <batching_vertex>') < held.vertexShader.indexOf('batchingMatrix*vec4(transformed'), 'which is known before the lamps are counted');
  ok(fill.test(glass.fragmentShader) && glass.uniforms.uLamp, 'an iced cup too');
  ok(solid.customProgramCacheKey() !== propMaterial(THREE).customProgramCacheKey(), 'with a program of its own, so the mirror keeps the plain one');
  delete globalThis.__game;
}

// ---- 3. the dark face beside pale hands: an older face mixes in a second picture (uOld), and a near shape was shown before it had arrived
{
  const levels = fs.readFileSync('public/people/levels.js', 'utf8'), skin = fs.readFileSync('public/people/materials.js', 'utf8'), getter = /get dressed\(\) \{ return ([^\n]*?); \}/.exec(levels)?.[1] || '';
  ok(/st\.rgb = mix\(st\.rgb, was\.rgb, aged\)/.test(skin) && /vec4 was = texture2D\(uOld,/.test(skin), 'the skin of a head is mixed with the picture of the older face, by age');
  // the rule itself, with stand-ins for the pictures: shown near only when the skin and, for an aged face, its second picture are there
  const dressed = (slots, ready) => { const art = { skinLayer: n => ({ ready: ready.includes(n) }), oldLayer: n => ({ ready: ready.includes(n) }) }; return new Function('art', `return function () { return ${getter}; }`)(art).call({ info: { slots }, wears: [[]] }); };
  const aged = [{ kind: 'skin', map: 'skin-f', uOld: 'skin-f-old' }], young = [{ kind: 'skin', map: 'skin-f', uOld: 'skin-f' }];
  ok(getter && dressed(aged, ['skin-f']) === false && dressed(aged, ['skin-f', 'skin-f-old']) === true, 'somebody with an aged face is drawn near only once that picture has arrived (until then the far shape, which has its colours in its points)');
  ok(getter && dressed(young, ['skin-f']) === true && dressed(young, []) === false, 'a young face waits for its skin only');
}

console.log(bad ? `people-street-fit: ${bad} failed` : 'people-street-fit: ok');
process.exit(bad ? 1 : 0);
