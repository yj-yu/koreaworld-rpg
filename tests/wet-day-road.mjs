// Rain by day: water stands in the two wheel ruts of each lane and mirrors the overcast sky as pale bands, the crown between
// them keeps a thin dark film, alleys have no ruts, and the road is no mirror seen from above.
// The dry road and the night road are untouched. No rectangles: bands follow the lane frame, outlines come from noise.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const color = read('data/shaders/streamer-shaders/road.1.1.glsl'), rough = read('data/shaders/streamer-shaders/road.2.1.glsl');
const normal = read('data/shaders/streamer-shaders/road.3.1.glsl');
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 1. The block sits inside the gutter block, so a dry road (uWet 0) never runs it.
const gutter = color.indexOf('if(uWet>.01){\n  float gIn='), end = color.indexOf('RoadAge age=RoadAge');
const block = color.slice(color.indexOf('  rdRun=', gutter), end);
assert.ok(gutter > 0 && block.length > 200 && color.indexOf('  rdRun=') < end, 'rut block inside if(uWet>.01)');
assert.match(color.slice(0, 600), /rdRut=0\.,rdRun=0\.,/, 'ruts and run-off start at zero on every surface');
assert.ok(!/texture|for\(|step\(|fract\(/.test(block), 'no texture fetch, no loop, no hard or periodic edge: no rectangles');

// 2. Gates: by day, in full rain, away from junction boxes; wide roads get ruts, alleys none.
const g = block.match(/rdRun=inRoad\*S\(1\.5,5\.,jDist\)\*S\((\d*\.\d+),(\d*\.\d+),hw\)\*\(1\.-S\((\.\d+),(\.\d+),uNight\)\)\*S\((\.\d+),(\.\d+),uWet\);/);
assert.ok(g, 'day, wetness and road width gates');
const G = g.slice(1).map(Number);
const gate = ({ night = 0, wet = 1, hw = 6, jDist = 20 }) => ({ run: S(1.5, 5, jDist) * S(G[0], G[1], hw) * (1 - S(G[2], G[3], night)) * S(G[4], G[5], wet) });
for (const night of [.5, .7, .93, 1]) for (const hw of [2, 3.6, 9]) assert.equal(gate({ night, hw }).run, 0, 'night road: no ruts, as before');
for (const wet of [0, .3, .55]) assert.equal(gate({ wet }).run, 0, 'dry and drying road: none (tyres empty the ruts first)');
assert.equal(gate({ jDist: 1 }).run, 0, 'not inside a junction box, where the lane frame ends');
assert.equal(gate({ hw: 2 }).run, 0, 'alley: no ruts');
assert.equal(gate({ hw: 5 }).run, 1, 'arterial lanes: full ruts');
const two = gate({ hw: 3.6 }).run, six = gate({ hw: 3 }).run; assert.ok(two > .9 && six > .3 && six < .8, `two lane road (7.2 m): ruts at ${two.toFixed(2)}, 6 m road ${six.toFixed(2)}`);

// 3. The band: two per lane on the wheel paths the tyre wear uses, none on the lane centre or under the lane line.
const wheel = color.match(/float wheel=\(abs\(laneU-\.5\)-(\.\d+)\)\*(\d*\.\d+),track=max\(0\.,1\.-wheel\*wheel\)/);
const band = block.match(/float rBand=track\*track\*track;rBand\*=rBand;\n\s*rdRut=rdRun\*\(1\.-max\(0\.,vRdLine\.w\)\)\*mix\(S\((\.\d+),(\.\d+),rBand\*\((\.\d+)\+(\.\d+)\*rDeep\)\+(\.\d+)\*gRag\),(\.\d+),S\(\.22,\.82,rdAx\)\);/);
const deep = block.match(/float rDeep=S\((\.\d+),(\.\d+),(\.\d+)\*trN\(vec2\(mod\(al,4096\.\)\*(\.\d+),[^;]+\)\+(\.\d+)\*mac\);/);
assert.ok(wheel && band && deep, 'rut band, its depth along the road and its ragged edge');
const Bn = band.slice(1).map(Number), D = deep.slice(1).map(Number);
const rut = ({ u, n = .8, mac = .6, rag = 0 }) => { const w = (Math.abs(u - .5) - +wheel[1]) * +wheel[2], t = Math.max(0, 1 - w * w), b = (t * t * t) ** 2, d = S(D[0], D[1], D[2] * n + D[4] * mac); return S(Bn[0], Bn[1], b * (Bn[2] + Bn[3] * d) + Bn[4] * rag); };
assert.ok(Math.abs(D[2] + D[4] - 1) < 1e-9, 'depth weights sum to one');
assert.ok(rut({ u: .5 - +wheel[1] }) > .95 && rut({ u: .5 + +wheel[1] }) > .95, 'water on both wheel paths');
for (const n of [0, .5, 1]) for (const mac of [0, .5, 1]) for (const u of [0, .02, .5, .98, 1]) assert.equal(rut({ u, n, mac }), 0, 'lane centre and lane line carry no rut water');
const lw = 3.15, wide = rag => { let w = 0; for (let u = 0; u < .5; u += .001) if (rut({ u, rag }) > .5) w += .001 * lw; return w; }, width = wide(0);
assert.ok(width > .35 && width < .9, `band ${width.toFixed(2)} m wide`);
assert.equal(rut({ u: .27, n: 0, mac: .2 }), 0, 'a shallow stretch of the rut holds none: the band comes and goes along the road');
const wave = 1 / D[3]; assert.ok(wave > 12 && wave < 40, `depth changes over about ${wave.toFixed(0)} m`);
const wob = wide(.2) - wide(-.2); assert.ok(wob > .12 && wob < .6, `edge wanders ${wob.toFixed(2)} m: ragged, not a ruled stripe`);
assert.ok(Bn[5] > .15 && Bn[5] < .45, 'lanes smaller than a pixel take the average cover');

// 4. Pools: ruts are standing water, the rest of the lane keeps fewer hollows. Identity when the gates are zero.
const pools = color.match(/\nrdPud=max\(rdPud\*\(1\.-(\.\d+)\*rdRun\),rdRut\*wetHere\*\(1\.-rdSn\)\);/);
assert.ok(pools, 'pool lines');
const P = pools.slice(1).map(Number);
const pud = ({ p, run = 0, r = 0 }) => Math.max(p * (1 - P[0] * run), r);
for (const p of [0, .2, .57, 1]) assert.equal(pud({ p }), p, 'night, dry, snow covered and non carriageway surfaces: rdPud unchanged');
assert.ok(color.indexOf(pools[0]) > color.indexOf('rdGut*=1.-rdSn;') && color.indexOf(pools[0]) < color.indexOf('/* rain film */', color.indexOf('rdGut*=1.-rdSn;')), 'after the gutter, before the water mask');
assert.equal(pud({ p: .3, run: 1, r: 1 }), 1, 'rut: standing water');
assert.ok(pud({ p: 1, run: 1 }) < .45, 'crown between the ruts: thin film');

// 5. Tones through the existing film: rut water is smooth and darker underneath, and no mirror from above (Schlick, n = 1.333).
assert.ok(rough.includes('float rdFilm=mix(.60,.26,rdPud);'), 'rdFilm line verbatim (src/webgpu/ports/mirror.js matches it)');
const fr = normal.match(/rdFresnel=(\.\d+)\+\((\.\d+)-(\.\d+)\*roughnessFactor\)\*g\*g\*g\*g\*g;/);
assert.ok(fr, 'fresnel');
const F = (deg, r) => { const gz = 1 - Math.sin(deg * Math.PI / 180); return +fr[1] + (+fr[2] - +fr[3] * r) * gz ** 5; };
const rutF = e => F(e, .26), crownF = e => F(e, .6) * .35;   // film on the crown reflects at most .35 of a pool (road.1 film term)
assert.ok(rutF(60) < .03 && rutF(35) < .06, `no mirror from above: ${rutF(60).toFixed(3)} at 60 deg, ${rutF(35).toFixed(3)} at 35 deg`);
assert.ok(rutF(4) > .5, `sky band at a grazing view: ${rutF(4).toFixed(2)} at 4 deg`);
assert.ok(rutF(6) > 2.5 * crownF(6), 'the rut is the pale band, the crown the dark one');

// 6. Cache key and built table.
assert.ok(read('src/seoul-boot.js').includes("streamer-shaders.json') + '?paint=27'") && read('tests/regress-seoul-data.mjs').includes('streamer-shaders.json?paint=27'), 'shader cache key 23');
const built = new URL('../public/data/streamer-shaders.json', import.meta.url);
if (fs.existsSync(built)) assert.ok(JSON.stringify(JSON.parse(fs.readFileSync(built, 'utf8')).road).includes('rBand*=rBand'), 'run node scripts/shaders.mjs');
for (const c of ['\u2014', '\u2013', '\u00b7']) for (const t of [color, rough]) assert.ok(!t.includes(c));
console.log(`[PASS] wet road by day: rut bands ${width.toFixed(2)} m wide on both wheel paths, ${two.toFixed(2)} on a two lane road, none on alleys, mirror ${rutF(4).toFixed(2)} at 4 deg and ${rutF(60).toFixed(3)} from above; night and dry unchanged`);
