// Snow on the paved ground of the city is trodden: grey, flat stretches where people walk, white where few do.
// Lawns, soil, sealed lots, water and rock keep clean snow, and nothing changes without snow.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('data/shaders/streamer-shaders/terrain.1.glsl', 'utf8');
const line = src.split('\n').find(l => l.startsWith('float trTread='));
assert.ok(line, 'the terrain shader knows trodden snow');
for (const off of ['trSn', 'lotWalk', '(1.-tG)', '(1.-max(gM,tRk))', 'S(.3,1.,uSnow)'])
  assert.ok(line.includes(off), 'trodden snow is held back by ' + off);
const walk = src.split('\n').find(l => l.startsWith('lotWalk='));
for (const off of ['tU', '(1.-tAs)', '(1.-ballast)', '(1.-earth)', '(1.-yardSoil)'])
  assert.ok(walk?.includes(off), 'paved city ground leaves out ' + off);
assert.ok(!walk.includes('aged'), 'whatever the age of the road surface is set to (that setting only swaps the picture of the paving)');
// Every name the two lines use is declared at that depth: a name from inside a block breaks the whole ground shader, which
// then falls back to plain grey (seen once in the browser).
{ const lines = src.split('\n'), seen = [new Set()]; let ok = true;
  for (const l of lines) { const code = l.split('//')[0];
    if (code.startsWith('float trTread=')) for (const n of ['trSn', 'lotWalk', 'tG', 'gM', 'tRk', 'tMi']) if (!seen.some(s => s.has(n))) { ok = false; console.log('out of scope: ' + n); }
    for (const m of code.matchAll(/(?:^|[,;{(\s])(?:float\s+)?([A-Za-z_]\w*)\s*=(?!=)/g)) if (/float/.test(code)) seen[seen.length - 1].add(m[1]);
    for (const ch of code) { if (ch === '{') seen.push(new Set()); else if (ch === '}' && seen.length > 1) seen.pop(); } }
  assert.ok(ok, 'trodden snow uses only names that are in scope'); }
const mixLine = src.split('\n').find(l => l.startsWith('tL=mix(tL*mix(1.,mix(.78,.62,gM),wetHere'));
assert.ok(mixLine && mixLine.endsWith(',trSn);\\'), 'the snow colour is laid on by the cover of snow alone');
assert.ok(src.indexOf('float trTread=') < src.indexOf(mixLine), 'worked out before it is used');

// the colour as the shader writes it, by day and by night
const tone = /mix\(WSN,vec3\(([\d.]+),([\d.]+),([\d.]+)\)\*mix\(vec3\(1\.\),vec3\(([\d.]+),([\d.]+),([\d.]+)\),uNight\),mix\(([\d.]+),([\d.]+),uNight\)\*trTread\)\*\(\.94\+\.12\*tMi\)\*\(1\.-([\d.]+)\*trTread\)/.exec(mixLine);
assert.ok(tone, 'grey of packed snow, a share of it, and a shade');
const [, r, g, b, , , , day, night, shade] = tone.map(Number);
const road = fs.readFileSync('data/shaders/streamer-shaders/road.1.1.glsl', 'utf8');
assert.ok(road.includes(`vec3(${tone[1]},${tone[2]},${tone[3]})*mix(vec3(1.),vec3(${tone[4]},${tone[5]},${tone[6]}),uNight)`), 'the same grey as trodden snow on a pavement');
const wsn = /#define WSN \(mix\(vec3\(([\d.]+),([\d.]+),([\d.]+)\)/.exec(fs.readFileSync('data/shaders/streamer-shaders/terrain.0.glsl', 'utf8'));
assert.ok(wsn, 'the white of snow is in terrain.0.glsl');
const white = +wsn[2], at = k => (white + (g - white) * day * k) * (1 - shade * k);
assert.ok(at(0) === white, 'untrodden snow is as white as before');
assert.ok(at(1) / white > .45 && at(1) / white < .8, `fully trodden snow is ${(at(1) / white).toFixed(2)} of clean snow: grey, never asphalt`);
assert.ok(night < day && r === g && Math.abs(b - g) < .01, 'neutral grey, less of it at night');
console.log(`trodden snow ok: ${(at(1) / white).toFixed(2)} of clean snow where feet pack it`);
