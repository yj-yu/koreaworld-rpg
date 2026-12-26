// The painted line along the kerb: yellow (no stopping or parking) on Seoul streets of four lanes or more,
// white on expressways, bridges, roundabouts and narrow streets. Outside the Seoul survey box it is yellow, solid, dashed or
// double, only where the national survey says so (public/traffic-ext/road-marks/kerb-lines.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from '../scripts/shaders.mjs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const dir = 'data/shaders/streamer-shaders/';
const sources = new Map(fs.readdirSync(new URL('../' + dir, import.meta.url)).map(f => [f, read(dir + f)]));
const frag = JSON.parse(build(sources)).road.find(([hook]) => hook === 'color_fragment')[1];

const block = frag.match(/float kMask=0\.;\nif\(([^\n]*)\)\{\n([\s\S]*?)\n\}\n/);
assert.ok(block, 'the kerb line has its own block');
const [, drawn, body] = block;
assert.doesNotMatch(body, /\b(texture\w*|for|while|discard)\b/, 'no texture read, loop or cut for one line of paint');

// The same GLSL, run as written.
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const glsl = code => code.replace(/\bfloat /g, 'var ').replace(/\b(abs|max|min)\(/g, 'Math.$1(');
const run = new Function('S', 'rdDash', 'v', `with(v){var kMask=0.;if(${glsl(drawn)}){${glsl(body)}}return [kMask,wMask];}`);
const dash = (at, period, duty) => (at % period) / period < duty ? 1 : 0;
const road = (o = {}) => {
  const v = { hw: 14, ow: 0, isOne: 0, isRbt: 0, isExp: 0, sharedRoad: false, aa: .01, edgeF: 1, yF: 1, laneKeep: 1, wMask: 0, ac: 0,
    vRdDash: { x: 0, y: 0 }, vRdControl: { w: 0 }, al: 0, rdAz: .01, vR01W: { x: -2213, z: 9467 }, ...o };
  if (o.side) v.ac = o.side * (v.hw - .52);
  return run(S, dash, v);
};
const yellow = o => { const [k, w] = road(o); return k > .99 && w < .01; };
const white = o => { const [k, w] = road(o); return k < .01 && w > .99; };
const none = o => { const [k, w] = road(o); return k < .01 && w < .01; };

assert.ok(yellow({ side: 1 }) && yellow({ side: -1 }), 'both kerbs of a wide two-way street');
assert.ok(none({ ac: 0 }) && none({ ac: 6 }), 'only the line itself');
assert.ok(yellow({ side: 1, hw: 6.5 }) && white({ side: 1, hw: 6.4 }), 'four lanes or more (13 m)');
assert.ok(white({ side: 1, isExp: 1 }) && white({ side: -1, isExp: 1 }), 'expressways and bridges keep the white edge line');
assert.ok(white({ side: 1, isRbt: 1 }) && white({ side: -1, isRbt: 1 }), 'roundabouts keep the white edge line');
assert.ok(yellow({ side: 1, ow: 1, isOne: 1 }) && none({ side: -1, ow: 1, isOne: 1 }), 'a one-way carriageway has a kerb on one side');
assert.ok(yellow({ side: 1, ow: 1, isOne: 1, sharedRoad: true, hw: 5 }) === false, 'narrow shared road stays white');
assert.ok(none({ side: 1, edgeF: 0 }), 'the line stops at the junction with the old fade');
const line = road({ side: 1, edgeF: .5 })[0];
assert.ok(Math.abs(line - .5) < .01, 'fades with the old junction fade');
// A street of 6 m or more has a zebra at each junction. The white line ends before it, the yellow one only before a surveyed zebra.
assert.ok(none({ side: 1, hw: 4, yF: 0 }) && none({ side: -1, hw: 4, yF: 0 }), 'no white edge line through a zebra');
assert.ok(yellow({ side: 1, yF: 0 }) && none({ side: 1, laneKeep: 0 }), 'the yellow line stops at surveyed zebras');
assert.ok(white({ side: 1, isExp: 1, yF: 0 }), 'the edge line of an expressway runs on');
// 17 cm wide, as before: full at the middle, half at 8.5 cm, gone by 10 cm.
assert.ok(road({ ac: 14 - .52 + .085 })[0] > .4 && road({ ac: 14 - .52 + .085 })[0] < .6 && none({ ac: 14 - .52 + .1 }), 'width unchanged');

// Only inside the box that the Seoul line survey covers (traffic-ext/hd-roads.js cityLines).
const box = read('public/traffic-ext/hd-roads.js').match(/x < -(\d+) \|\| x > (\d+) \|\| z < -(\d+) \|\| z > (\d+)/);
assert.ok(box && box[1] === box[2] && box[3] === box[4], 'the survey box is symmetric');
const [bx, bz] = [+box[1], +box[3]];
assert.ok(body.includes(`abs(vR01W.x)<${bx}.&&abs(vR01W.z)<${bz}.`), 'same box as the city survey');
assert.ok(yellow({ side: 1, vR01W: { x: bx - 1, z: -bz + 1 } }), 'inside the box');
assert.ok(white({ side: 1, vR01W: { x: bx + 1, z: 0 } }) && white({ side: 1, vR01W: { x: 0, z: -bz - 1 } }), 'a national road outside Seoul keeps white');

// The surveyed line outside Seoul, on any road that has a line along its kerb.
const far = { vR01W: { x: 180000, z: 260000 } }, at = (w, o) => ({ ...far, vRdControl: { w }, ...o });
assert.ok(yellow(at(1, { side: 1 })) && yellow(at(1, { side: -1, hw: 3.5 })) && yellow(at(.8, { side: 1 })), 'one solid yellow line');
assert.ok(white(at(.3, { side: 1 })) && white(at(-.3, { side: 1 })), 'halfway to an unmarked cross-section it turns white again');
assert.ok(yellow(at(-1, { side: 1, al: 1 })) && none(at(-1, { side: 1, al: 4 })), 'a dashed line has gaps, not white paint');
assert.ok(none(at(3, { side: 1 })) && yellow(at(3, { ac: 14 - .52 + .14 })) && yellow(at(3, { ac: 14 - .52 - .14 })), 'two lines with a gap');
assert.ok(none(at(3, { ac: 14 - .52 + .26 })), 'the outer line stays on the road');

// Same pigment, wear and gloss as the yellow centre line, and it counts as paint for the asphalt below.
assert.ok(frag.includes('col=mix(col,vec3(.70,.44,.03)*pChip,max(yMask,kMask)*pAlpha);'), 'centre line yellow, worn alike');
assert.ok(frag.includes('float anyP=clamp(max(max(wMask,max(yMask,kMask)),blueLine),0.,1.);'), 'counts as paint');
assert.ok(frag.indexOf('float kMask=0.;') < frag.indexOf('max(yMask,kMask)*pAlpha'), 'declared before use');
// A comment after a line continuation would swallow the next line.
for (const m of frag.matchAll(/\\\n\/\/[^\n]*/g)) assert.fail('comment after a continued line: ' + m[0].slice(0, 60));
assert.doesNotMatch(body + drawn, /[^\x00-\x7F]/, 'ASCII only');
console.log('[PASS] kerb line: yellow on wide Seoul streets, white on expressways, bridges, roundabouts and outside the survey');
