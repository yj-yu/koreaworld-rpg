// On foot over the tidal flats: the ground under the feet is the ground of the shader, one walks at low water and swims at high water, and warnings come in time
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WADE, footing, groundOf, noise } from '../public/nature/flat-ground.js';

const glsl = [0, 1].map(i => readFileSync(`data/shaders/streamer-shaders/terrain.${i}.glsl`, 'utf8')).join('\n');

// ---- the sums of the shader ----

// Every number of the shader's block is one of flat-ground.js. Whoever changes one has to change the other.
const block = glsl.slice(glsl.indexOf('float big=trN(r03(l,.0057'), glsl.indexOf('overM=over*uSea[4].y;'));
for (const piece of [
  'big=trN(r03(l,.0057,1024.)+3.1)', 'mid=trN(r03(l,.037,1024.)+8.7)', 'low=S(.02,.2,fl.x)',
  'bend=vec2(trN(r03(l,.0131,1024.)),trN(r03(l,.0131,1024.)+5.7))',
  'r1=abs(2.*trN(r03(l,.0041,1024.)+bend*.8)-1.)', 'r2=abs(2.*trN(r03(l,.0173,1024.)+bend.yx*1.3+2.9)-1.)',
  'creek=max(1.-S(.01,.05+.09*fl.x,r1),.6*(1.-S(.0,.07,r2))*S(.35,.6,big))*fl.z*low',
  'up=1.-fl.x+((big-.5)*.2+(mid-.5)*.08)*low-.26*creek,over=up-uSea[4].x',
]) assert(block.includes(piece), `the shader changed: ${piece}`);
assert(glsl.includes('flatK=fl.w*(1.-S(.96,1.,fl.x))'));
assert(glsl.includes('p=fract(mod(p,1024.)*vec2(127.1,311.7));') && glsl.includes('p+=dot(p,p+34.23);'));

let [lo, hi, sum] = [1, 0, 0];
for (let k = 0; k < 4000; k++) {
  const v = noise(k * .37 - 700, k * .73 + 90);
  lo = Math.min(lo, v);
  hi = Math.max(hi, v);
  sum += v / 4000;
}
assert(lo >= 0 && hi < 1 && lo < .05 && hi > .95 && Math.abs(sum - .5) < .05, `${lo} ${hi} ${sum}`);
assert(Math.abs(noise(5.999999, 3.4) - noise(6.000001, 3.4)) < 1e-4, 'no step between two cells');
assert(Math.abs(noise(12.25, -7.5) - noise(12.25 + 1024, -7.5)) < 1e-9, 'the same every 1,024');

// ---- ground ----

const MUD = [.5, 1, 1, 1];
assert.equal(groundOf([.5, 1, 1, 0], 10, 20).firm, 0, 'no flat');
assert.equal(groundOf([1, 1, 1, 1], 10, 20).firm, 0, 'beyond the lowest water');
let creeks = 0;
for (let k = 0; k < 3000; k++) {
  const [x, z] = [k * 13.7 - 9000, k * 5.3 + 4000];
  const g = groundOf(MUD, x, z);
  assert(g.up > .05 && g.up < .65, `${g.up}`);
  const [high, deep] = [groundOf([.1, 1, 0, 1], x, z).up, groundOf([.9, 1, 0, 1], x, z).up];
  assert(high > deep, 'the shore is higher than the edge');
  if (g.creek > .5) creeks++;
}
assert(creeks > 60 && creeks < 1500, `${creeks} of 3,000 points in a creek`);

// ---- footing ----

const at = (up, share, mud = 1, creek = 0) => footing({ up, creek, mud, firm: 1 }, share, 8);
assert.equal(at(.5, .1).depth, 0);
assert(Math.abs(at(.5, .1).dry - 3.2) < 1e-9);
assert(at(.5, .55).depth > .39 && at(.5, .55).depth < WADE, 'wading');
assert(at(.5, .9).depth > WADE, 'swimming');
assert(at(.5, .1).slow < .8 && at(.5, .1, 0).slow > .97, 'mud holds the feet, sand does not');
assert(at(.5, .1).sink > 3 * at(.5, .1, 0).sink);
assert(at(.5, .1, 1, 1).slow < at(.5, .1).slow, 'softest in a creek');
for (let s = 0; s <= 1; s += .05) {
  const f = at(.5, s);
  assert(f.slow > .25 && f.slow <= 1 && f.sink < .13, 'nobody gets stuck');
}

// ---- the walker in a game of straw ----

const pos = { x: 1000, y: 0, z: 2000 };
const said = [];
const tide = { share: .1, range: 8 };
let turn = { ms: Date.parse('2026-12-25T17:59:00+09:00'), high: true };
let cover = 3;
const step = [];
globalThis.__game = { st: { pos, mode: 'walk' }, coverAt: () => cover, heightAt: () => 0, toast: t => said.push(t) };
const { createFlatWalk, clock, warning } = await import('../public/nature/flat-walk.js');
const sea = { stats: { tide }, flat: () => [.45, 1, 0, 1], at: () => 400, next: () => turn };
const walk = createFlatWalk(sea, { walk: (...a) => step.push(a), tick() {}, dispose() {} });
const { st } = globalThis.__game;
assert.equal(globalThis.__game.shoal(pos.x, pos.z), true);
let m;
for (let k = 0; k < 60; k++) m = st.mire(pos.x, 0, pos.z, 1 / 30);
assert(m.sink > .03 && m.slow < .85);
assert.equal(step.length, 60, 'every frame leaves its mark to the prints');
walk.tick();
assert.equal(said.length, 1);
assert(said[0].includes('17:59'), said[0]);
walk.tick();
assert.equal(said.length, 1, 'said once');
tide.share = .52;
st.mire(pos.x, 0, pos.z, 1 / 30);
walk.tick();
assert(said[1]?.includes('뭍으로'), 'the water is close');
tide.share = .95;
assert.equal(globalThis.__game.shoal(pos.x, pos.z), false, 'one swims at high water');
for (let k = 0; k < 60; k++) m = st.mire(pos.x, 0, pos.z, 1 / 30);
assert.equal(m, null, 'the feet come out');
assert.equal(st.mud, 0);
tide.share = .1;
for (let k = 0; k < 60; k++) m = st.mire(pos.x, 5, pos.z, 1 / 30);
assert.equal(m, null, 'not on a pier above the flat');
cover = 5;
assert.equal(globalThis.__game.shoal(pos.x, pos.z), false, 'not on land');
walk.dispose();
assert(!st.mire && !globalThis.__game.shoal);

assert.equal(warning({ rising: false, dry: .1, shore: 400 }, {}, 0), '', 'no warning while the water falls');
assert.equal(warning({ rising: true, dry: .1, shore: 20 }, {}, 0), '', 'nor beside the beach');
assert.equal(warning({ rising: true, dry: 2, shore: 400 }, {}, 0), 'turned');
assert.equal(clock(Date.parse('2026-12-26T00:05:00+09:00')), '00:05');

// ---- the hooks ----

const src = f => readFileSync(f, 'utf8');
assert(/if \(st\.swim\?\.\(dt, fwd, side, run\)\) return;[\s\S]{0,400}st\.mire\?\.\(P\.x, P\.y, P\.z, dt\)/.test(src('src/walking.js')), 'asked after the swimmer');
assert(src('public/swim/swim.js').includes('!G.shoal?.(x, z)'));
console.log(`[OK] flats under the feet, ${(creeks / 30).toFixed(0)} % creeks`);
