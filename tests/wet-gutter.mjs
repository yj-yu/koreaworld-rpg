// Rain by day: wet asphalt is clearly darker than dry, and water stands in the gutter along the kerb as one
// sheet with a ragged edge that follows the kerb (the road's cross fall), widest where the gutter sags, and
// is the last water left as the road dries. No rectangles: the outline comes from noise and the kerb distance.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const color = read('data/shaders/streamer-shaders/road.1.1.glsl'), rough = read('data/shaders/streamer-shaders/road.2.1.glsl');
const patch = read('scripts/patches/wet-pavement.mjs');
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 1. Wet to dry ratio of asphalt by day: about two thirds under a film, about half under standing water.
const m = color.match(/mix\(1\.,mix\((\.\d+),(\.\d+),rdPud\),rdWet\*rdAsp\*\(1\.-\.35\*uNight\)\)/);
assert.ok(m, 'wet darkening of asphalt');
const [film, pool] = [+m[1], +m[2]];
assert.ok(film >= .55 && film <= .7, `wet film ${film} of dry: clearly darker, not black`);
assert.ok(pool >= .45 && pool < film - .08, `standing water ${pool} darker than the film`);

// 2. The gutter sheet. Pull the block out of the shader and run it.
const block = color.slice(color.indexOf('if(uWet>.01){\n  float gIn='), color.indexOf('RoadAge age=RoadAge'));
assert.ok(block.length > 200, 'gutter block');
assert.ok(!/step\(|floor\(al|fract\(/.test(block.replace(/floor\(vR01W\.xz\/400\.\)/, '')), 'no hard or periodic edge: no rectangles');
assert.ok(!/texture|for\(/.test(block), 'no texture fetch, no loop');
const width = block.match(/float gW=\((\.\d+)\+(\d*\.\d+)\*S\((\.\d+),(\.\d+),(\.\d+)\*gSag\+(\.\d+)\*mac\)\)\*\((\.\d+)\+(\.\d+)\*uWet\)/);
const edge = block.match(/rdGut=\(1\.-S\((\.\d+),(\d*\.\d*),gIn\/gW\+gRag\)\)\*S\((\d*\.\d*),(\d*\.\d*),jDist\)\*S\((\.\d+),(\.\d+),uWet\)/);
const rag = block.match(/float gRag=(\.\d+)\*\(trN\([^;]+?-\.5\)\+(\.\d+)\*\(trN\([^;]+?-\.5\)\+(\.\d+)\*stGrain/);
assert.ok(width && edge && rag, 'gutter width, edge and ragged outline');
const W = width.slice(1).map(Number), E = edge.slice(1).map(Number), R = rag.slice(1).map(Number);
const gut = ({ gIn, sag = .5, mac = .5, uWet = 1, jDist = 20, n1 = .5, n2 = .5, grain = 0 }) => {
  const gW = (W[0] + W[1] * S(W[2], W[3], W[4] * sag + W[5] * mac)) * (W[6] + W[7] * uWet);
  const gRag = R[0] * (n1 - .5) + R[1] * (n2 - .5) + R[2] * grain;
  return (1 - S(E[0], E[1], gIn / gW + gRag)) * S(E[2], E[3], jDist) * S(E[4], E[5], uWet);
};
assert.ok(Math.abs(W[6] + W[7] - 1) < 1e-9 && Math.abs(W[4] + W[5] - 1) < 1e-9, 'weights sum to one');
// Deepest at the kerb, gone by the wheel track: it follows the cross fall, never the whole lane.
assert.ok(gut({ gIn: .05, sag: .9, mac: .8 }) > .95, 'water at the kerb face in a sag');
for (const sag of [0, .5, 1]) for (const mac of [0, .5, 1]) for (const n1 of [0, 1]) for (const n2 of [0, 1]) {
  assert.equal(gut({ gIn: 2.2, sag, mac, n1, n2 }), 0, 'never reaches 2.2 m into the lane');
  let last = 2; for (let g = 0; g <= 2.2; g += .05) { const v = gut({ gIn: g, sag, mac, n1, n2 }); assert.ok(v <= last + 1e-9, 'thins out away from the kerb'); last = v; }
}
// Wide in a sag, a trickle on the high stretches between: the width differs along the kerb.
const reach = o => { let g = 0; while (g < 3 && gut({ ...o, gIn: g }) > .5) g += .01; return g; };
assert.ok(reach({ sag: .95, mac: .7 }) > .8 && reach({ sag: .1, mac: .3 }) < .25, `sag ${reach({ sag: .95, mac: .7 }).toFixed(2)} m, high stretch ${reach({ sag: .1, mac: .3 }).toFixed(2)} m`);
// The outline is ragged by tens of centimetres, not a ruled line.
const wob = reach({ sag: .8, n1: 0, n2: 0 }) - reach({ sag: .8, n1: 1, n2: 1 });
assert.ok(wob > .25 && wob < 1.2, `edge wanders ${wob.toFixed(2)} m`);
assert.match(block, /gRag\*=1\.-S\(\.06,\.2,rdFw\)/, 'the ragged edge fades before it is smaller than a pixel');
// Junctions keep their own treatment; dry road has none.
assert.equal(gut({ gIn: .05, sag: .9, jDist: 1 }), 0, 'not inside the junction box');
assert.equal(gut({ gIn: .05, sag: .9, uWet: 0 }), 0, 'dry road: no water');

// 3. Drying: at 30 % wetness the lane crown is dry while the gutter sag still holds water, narrower than in rain.
const dry = /float wetHere=(.+?);/.exec(color)[1];
const lane = new Function('S', 'clamp', 'uWet', 'mac', 'rdWt', 'return ' + dry)(S, (x, a, b) => Math.min(b, Math.max(a, x)), .3, .5, .5);
assert.ok(lane < .05, 'lane dry at 30 %');
assert.ok(gut({ gIn: .05, sag: .9, mac: .8, uWet: .3 }) > .9, 'gutter still wet at 30 %');
assert.ok(reach({ sag: .95, mac: .7, uWet: .3 }) < .6 * reach({ sag: .95, mac: .7 }), 'and narrower than in rain');
assert.match(color, /rdGut\*=1\.-rdSn;wetHere=max\(wetHere,rdGut\);rdWet=max\(rdWet,rdGut\);rdPud=max\(rdPud,rdGut\);/, 'the sheet keeps the kerb wet and pooled, and snow covers it');

// 4. It is one smooth body of water: whole after the near-field break-up into hollows, and smoother than a puddle between stones.
const keep = 'pool=max(pool,rdGut);rdPud=max(rdPud,rdGut);';
assert.ok(color.indexOf(keep) > color.indexOf('rdPud=mix(rdPud,pool,rim*.69);') && color.indexOf(keep) < color.indexOf('rdWater=wetHere*rdAsp'), 'kept whole before the water mask is made');
assert.ok(patch.includes(keep), 'the generator carries the same line');
const f = rough.match(/float rdFilm=mix\((\.\d+),(\.\d+),rdPud\);\n[^\n]*\nrdFilm=max\(rdFilm-(\.\d+)\*rdGut,\.08\);/);
assert.ok(f && +f[2] - +f[3] >= .08 && +f[2] - +f[3] <= .16, 'standing water is nearly smooth');

// 5. The built shader carries it.
const built = new URL('../public/data/streamer-shaders.json', import.meta.url);
if (fs.existsSync(built)) assert.ok(JSON.stringify(JSON.parse(fs.readFileSync(built, 'utf8')).road).includes('gIn/gW+gRag'), 'run node scripts/shaders.mjs');
for (const c of ['\u2014', '\u2013', '\u00b7']) for (const t of [color, rough]) assert.ok(!t.includes(c));
console.log(`[PASS] wet asphalt ${film} of dry (${pool} under water); gutter sheet ${reach({ sag: .95, mac: .7 }).toFixed(2)} m wide in a sag, ${reach({ sag: .1, mac: .3 }).toFixed(2)} m on a high stretch, edge wanders ${wob.toFixed(2)} m, last to dry`);
