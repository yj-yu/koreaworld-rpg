// Snow on busy streets (data/shaders/streamer-shaders/road.1.1.glsl, the snow block of road[1][1]):
// 1. carriageway: wheels churn the snow between the tracks into grey slush, deep untouched snow (kerb band) stays white,
//    bare tracks are wet and darker than dry asphalt. Frost (thin cover, dry) gets neither.
// 2. pavement: trodden from about a metre off the kerb (thinner, greyer), the strip by the kerb stays white.
// Tones and widths are estimates by eye. The statements are scalar GLSL, evaluated here as JS from the shader's own text.
// A browser compile and the look are checked by a before and after shot, not here.
// Run: node tests/snow-slush.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const road = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8')).road[1][1];
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, step = (e, x) => x < e ? 0 : 1;
const run = (code, env, outs) => {
  const js = code.replace(/\bfloat\s+/g, 'let ').replace(/(\d)\.(?!\d)/g, '$1.0').replace(/diffuseColor\.rgb/g, 'base');
  const keys = Object.keys(env);
  return new Function('S', 'mix', 'step', 'max', ...keys, `${js};return {${outs.join(',')}};`)(S, mix, step, Math.max, ...keys.map(k => env[k]));
};
const stmt = (start, end) => { const a = road.indexOf(start); assert.ok(a >= 0, 'found ' + start); const b = road.indexOf(end, a); assert.ok(b > a, 'found ' + end); return road.slice(a, b); };
let fail = 0;
const ok = (c, m) => { console.log(`[${c ? 'PASS' : 'FAIL'}] ${m}`); if (!c) fail = 1; };

// 1. carriageway slush and wet tracks
const sl = stmt('float thaw=', 'diffuseColor.rgb=mix(').split('}else rdSn=0.;')[0];
const cw = (uSnow, rdAsp, depth, rdSn, rdGrime = .4, tread = 0, calm = 0) => run(sl, { uSnow, rdAsp, depth, rdSn, rdGrime, tread, calm, rdShade: 1, base: 1 }, ['rdGrime', 'rdShade', 'base', 'slush']);
// colour of lying snow as the shader mixes it: clean snow .87, grime grey .385 at 72 percent
const tone = o => mix(.87, .385, .72 * o.rdGrime) * o.rdShade;
const lane = cw(1, 1, .6, 1), line = cw(1, 1, 1.1, 1), band = cw(1, 1, 1.1, 1, .4, 0, 1), track = cw(1, 1, .1, 0), dry = cw(0, 1, 0, 0), frost = cw(.2, 1, .4, 1), frostBare = cw(.2, 1, 0, 0);
ok(tone(lane) < .45 && tone(lane) > .25, `slush between the tracks is grey, not white: ${tone(lane).toFixed(2)} (clean snow 0.87)`);
ok(tone(line) < .5 && tone(line) > tone(lane), `deep lumps on the lane lines are slush too, a little lighter: ${tone(line).toFixed(2)}`);
ok(band.slush === 0 && tone(band) > .7, `deep untouched snow by the kerb stays white: ${tone(band).toFixed(2)}`);
ok(track.base <= .62 && track.base >= .5, `bare track runs with melt water: ${track.base.toFixed(2)} of dry asphalt`);
ok(dry.base === 1 && dry.slush === 0, 'no snow: asphalt unchanged');
ok(frost.slush === 0 && frost.rdShade === 1 && frostBare.base === 1, 'frost stays white and the asphalt beside it dry');
const alley = cw(1, .7, .6, 1, .4, 0, 1), walk = cw(1, .6, .6, 1), walkBare = cw(1, .6, 0, 0);
ok(alley.slush < .2 && alley.slush > 0, `quiet local road keeps most of its white: slush ${alley.slush.toFixed(2)}`);
ok(walk.slush === 0 && walk.rdGrime === .4 && walkBare.base === 1, 'pavement gets no wheel slush or wet darkening');
const trod = cw(1, .6, .6, 1, .9, 1);
ok(tone(trod) > tone(lane) + .05 && tone(trod) < .6 && cw(.2, .6, .4, 1, 0, 1).rdShade === 1, `trodden pavement snow is grey but lighter than road slush: ${tone(trod).toFixed(2)}, frost untouched`);
ok(cw(1, 1, 0, .5).base > track.base && cw(1, 1, 0, .5).base < 1, 'darkening follows the cleared share');

// 2. trodden pavement
const tr = stmt('float tread=isWalk', 'float depth=');
const tv = (x, isWalk = 1, lump = .5, mac = .5, rdSn = 1, out = 'tread') => run(tr, { isWalk, vRdUv: { x }, lump, mac, rdSn }, [out])[out];
ok(tv(0, 0, .5, .5, 1, 'calm') === 1 && tv(0, 0, .5, .5, .82, 'calm') === 0, 'calm snow: the kerb band (cover 1), not the lanes (cover up to 0.82)');
ok(tv(.3) === 0 && tv(.3, 1, 1, 1) === 0, 'strip by the kerb (0.3 m) is not trodden');
ok(tv(2.4) > .7 && tv(2.4, 1, .5, 1) === 1, `walking line 2.4 m from the kerb is trodden: ${tv(2.4).toFixed(2)}`);
ok(tv(2.4, 1, .5, 0) === .5, 'quiet stretches are trodden half as much');
ok(tv(2.4, 0) === 0 && tv(-20) === 0, 'not on carriageways or decks');
assert.match(road, /float depth=mix\(uSnow,\.3\+\.7\*uSnow,max\(uSnowAge,0\.\)\)\*rdSn\*\(1\.-\.38\*tread\)\+/, 'trodden snow lies thinner');
const gr = stmt('if(isWalk>.5)rdGrime=', ';').replace('if(isWalk>.5)', '');
const gv = (tread, crumb = .5, lump = .5, uSnow = 1) => run(gr, { tread, crumb, lump, uSnow, uSnowAge: 0, rdGrime: 0 }, ['rdGrime']).rdGrime;
ok(gv(1) >= .7 && gv(0) < .3 && gv(1, .5, .5, .2) === 0, `trodden snow is greyer: ${gv(1).toFixed(2)} against ${gv(0).toFixed(2)}, frost none`);
// the earlier masks are still there (tests/snow-view.mjs checks their values)
ok(/float rdSl=uSnow\*[^;]*rdAsp\*\(rdWt\*\.85\+\.25\)\*\(1\.-rdSn\)/.test(road), 'slush wetness line kept');
ok(!/[\u00b7\u2013\u2014]/.test(readFileSync(new URL('../data/shaders/streamer-shaders/road.1.1.glsl', import.meta.url), 'utf8')), 'no banned punctuation');
process.exit(fail);
