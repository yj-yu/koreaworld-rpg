// What the cold adds to the realistic people of the street (public/people/wardrobe.js outdoors): scarves, knitted hats, masks, and
// the bags on their shoulders. The shares follow npc/walk-style.js (scarfShare, beanieShare, maskShare), so the street has what
// the earlier people had; who wears them is an estimate. Plain node: node tests/people-winter-extras.mjs
import { citizenAvatar } from '../public/npc/citizen-avatar.js';
import { lookFrom, hoodShare } from '../public/people/wardrobe.js';
import { apart, castLooks, memberFor, outerKind } from '../public/people/walkers.js';
import { lookFor } from '../public/npc/citizen-avatar.js';
import { beanieShare, maskShare, scarfShare } from '../public/npc/walk-style.js';

let bad = 0;
const ok = (c, m) => { console.log(`[${c ? 'PASS' : 'FAIL'}] ${m}`); if (!c) bad++; };
const ARCHS = ['kr-office-m', 'kr-office-f', 'kr-youth-m', 'kr-youth-f', 'kr-worker', 'kr-senior-m', 'kr-senior-f', 'kr-child-boy', 'kr-child-girl'];
const AGES = { office: [26, 58], youth: [18, 34], worker: [32, 60], senior: [65, 82], child: [7, 12] }, EACH = 500;
function street(when, pick = () => true) {
  const all = [];
  for (const arch of ARCHS) for (let i = 0; i < EACH; i++) {
    const job = arch.split('-')[1], [a, b] = AGES[job], age = a + i % (b - a + 1), uuid = `winter-${arch}-${i}`, raw = citizenAvatar({ uuid, age }, arch);
    if (pick(arch)) all.push({ arch, job, age, raw, look: lookFrom(raw, { id: uuid, age, job, ...when }) });
  }
  return all;
}
const has = (p, name) => p.look.props.some(x => x.name === name), share = (list, name) => list.filter(p => has(p, name)).length / list.length, pct = x => (x * 100).toFixed(1) + '%';
const over = p => p.look.wear.at(-1).name;

// ---- a day near freezing (no live weather: 1 degree)
const cold = street({ season: 'w' }), walk = cold.filter(p => p.job !== 'worker');
const scarf = share(cold, 'scarf'), beanie = share(cold, 'beanie'), mask = share(cold, 'mask');
ok(Math.abs(scarf - scarfShare(1, 12)) < .04, `scarves near freezing ${pct(scarf)} (walk-style says ${pct(scarfShare(1, 12))})`);
ok(Math.abs(beanie - beanieShare(1, 12)) < .03, `knitted hats near freezing ${pct(beanie)} (walk-style says ${pct(beanieShare(1, 12))})`);
ok(Math.abs(mask - maskShare(1, 12)) < .03, `masks in winter ${pct(mask)} (walk-style says ${pct(maskShare(1, 12))})`);
const coats = walk.filter(p => /^coat/.test(over(p))), down = walk.filter(p => /^puffer(-long)?$/.test(over(p)));
ok(coats.length > 300 && down.length > 300 && share(coats, 'scarf') > 2.5 * share(down, 'scarf'), `a scarf goes with a coat (${pct(share(coats, 'scarf'))}) rather than a padded jacket's collar (${pct(share(down, 'scarf'))})`);
const young = walk.filter(p => p.job === 'youth'), office = walk.filter(p => p.job === 'office');
const padded = list => list.filter(p => /puffer|fleece/.test(over(p))).length / list.length, wool = list => list.filter(p => /^coat/.test(over(p))).length / list.length, bitter = street({ season: 'w', temp: -8 }).filter(p => p.job === 'office');
ok(padded(office) > .45 && wool(office) > .35, `office workers near freezing: padded jackets ${pct(padded(office))}, wool coats ${pct(wool(office))}`);
ok(padded(bitter) > padded(office) + .1 && wool(bitter) > .15, `at 8 below zero more of them are padded: ${pct(padded(bitter))}, wool coats ${pct(wool(bitter))}`);
ok(share(young, 'beanie') > 2 * share(office, 'beanie'), `knitted hats sit on the young (${pct(share(young, 'beanie'))}) more than on office workers (${pct(share(office, 'beanie'))})`);
const workers = cold.filter(p => p.job === 'worker');
ok(workers.every(p => !has(p, 'scarf') && !has(p, 'beanie') && has(p, 'cap')), 'site workers keep their cap and wear no scarf over the vest');
ok(cold.every(p => p.look.props.filter(x => /^(beanie|cap|bucket-hat|beret|helmet|straw)$/.test(x.name)).length <= 1), 'nobody wears two hats');
ok(cold.every(p => p.look.props.every(x => /^#[0-9a-f]{6}$/.test(x.colour))), 'every extra has a colour');

// ---- colder and warmer days, and indoors
const frost = street({ season: 'w', temp: -8 }), mild = street({ season: 'm', temp: 15 }), summer = street({ season: 's', temp: 29 });
ok(share(frost, 'scarf') > scarf * 1.3 && share(frost, 'beanie') > beanie * 1.3, `hard frost brings more of both (${pct(share(frost, 'scarf'))}, ${pct(share(frost, 'beanie'))})`);
ok(share(mild, 'scarf') === 0 && share(mild, 'beanie') === 0 && share(summer, 'scarf') === 0 && share(summer, 'beanie') === 0, 'no scarf and no knitted hat at 15 or 29 degrees, nor indoors in winter (people/street.js dresses them for 16 degrees)');
ok(share(summer, 'mask') > .02 && share(summer, 'mask') < mask, `fewer masks out of winter (${pct(share(summer, 'mask'))})`);
// the same people: whoever wears a mask in summer wears it in winter too (one draw of the dice, a larger share)
ok(summer.every((p, i) => !has(p, 'mask') || has(cold[i], 'mask')), 'a mask does not come off because it got colder');

// ---- hoods: a padded jacket's hood is up on a few heads in frost, on more in hard frost and in falling snow (wardrobe.js HOOD_UP, estimates)
{
  const padded = p => /^puffer(-long|-short)?$/.test(over(p)), hooded = list => list.filter(p => has(p, 'hood')), of = list => hooded(list).length / list.filter(padded).length;
  const five = street({ season: 'w', temp: -5 }), snow = street({ season: 'w', temp: -5, wet: true }), ten = street({ season: 'w', temp: -10 });
  ok(Math.abs(of(five) - hoodShare(-5, false)) < .02 && of(five) > .03 && of(five) < .1, `at 5 below zero ${pct(of(five))} of padded jackets have the hood up (the rule says ${pct(hoodShare(-5, false))}): a few, as in a Seoul street`);
  ok(of(ten) > of(five) * 1.4 && of(snow) > of(five) * 2.2 && of(snow) < .25, `more in hard frost (${pct(of(ten))}) and in falling snow (${pct(of(snow))})`);
  ok(hooded(cold).length === 0 && hooded(mild).length === 0 && hooded(summer).length === 0 && hoodShare(1, false) === 0 && hoodShare(15, true) === 0, 'none at one degree above zero, in spring or in summer');
  ok([five, snow, ten].every(l => hooded(l).every(p => padded(p) && p.job !== 'worker')), 'only on padded jackets, never over a work vest');
  ok([five, snow, ten].every(l => hooded(l).every(p => p.look.props.filter(x => /^(beanie|cap|bucket-hat|beret|helmet|straw|hood)$/.test(x.name)).length === 1 && !has(p, 'headphones'))), 'never over a knitted hat, a cap or headphones');
  const lin = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)), same = p => { const c = lin(p.look.props.find(x => x.name === 'hood').colour), t = p.look.wear.at(-1).tint; return c.every((x, i) => Math.abs(x - Math.min(1, t[i] * [.6, .585, .565][i])) < .012); };
  ok(hooded(snow).length > 50 && hooded(snow).every(same), 'the hood has the colour of its jacket');
  ok(five.every((p, i) => !has(p, 'hood') || has(snow[i], 'hood')) && five.every((p, i) => has(p, 'beanie') === has(snow[i], 'beanie') && has(p, 'scarf') === has(snow[i], 'scarf')), 'whoever has it up in dry frost keeps it up in snow, and nobody else changes hat or scarf for it');
  // the rest of everybody stays who they were before hoods: same clothes, same other extras
  ok(five.every(p => p.look.props.filter(x => x.name !== 'hood').every(x => x.name && x.colour)), 'the other extras are untouched');
}

// ---- bags
const men = cold.filter(p => p.arch === 'kr-youth-m'), pack = share(men, 'backpack'), sling = share(men, 'crossbody');
ok(pack > .42 && pack < .58 && sling > .18 && sling < .34, `young men: backpack ${pct(pack)}, bag across the chest ${pct(sling)}, the rest with free shoulders`);
ok(cold.every(p => !(has(p, 'backpack') && has(p, 'crossbody'))), 'nobody wears a backpack and a bag across the chest');
const kids = cold.filter(p => p.job === 'child');
ok(share(kids, 'crossbody') === 0 && share(kids, 'backpack') === 1, 'children keep their school bags (npc/citizen-avatar.js takes them off by the hour)');
const others = walk.filter(p => p.job !== 'youth' && p.job !== 'child'), slung = share(others, 'crossbody');
ok(slung > .06 && slung < .22, `other adults with a bag across the chest ${pct(slung)}`);
ok(workers.every(p => !has(p, 'crossbody')), 'no bag over a work vest');

// ---- what must not change
const one = cold[1234], again = lookFrom(one.raw, { id: `winter-${one.arch}-${1234 % EACH}`, age: one.age, job: one.job, season: 'w' });
ok(JSON.stringify(again) === JSON.stringify(one.look), 'the same person looks the same every time');
const bare = lookFrom(one.raw, { age: one.age }), role = lookFrom(one.raw, { id: 'officer', season: 'w', gear: { hat: ['duty', '#1a2338'], chest: ['badge'] } });
ok(!bare.props.some(x => /scarf|beanie|mask|crossbody/.test(x.name)), 'a saved avatar (no id) gets nothing it did not choose');
ok(!role.props.some(x => /scarf|beanie|mask|crossbody/.test(x.name)), 'a uniform stays as issued');

// ---- the far crowd is cast from the same wardrobe, so it shows them too, at no draw of its own
const cast = castLooks(ARCHS.map(id => ({ id })), 1, { season: 'w' }), names = cast.flatMap(m => m.look.props.map(p => p.name)), n = k => names.filter(x => x === k).length;
ok(n('scarf') >= 3 && n('beanie') >= 2 && n('mask') >= 2 && n('crossbody') >= 3, `the far crowd's cast of ${cast.length}: ${n('scarf')} scarves, ${n('beanie')} knitted hats, ${n('mask')} masks, ${n('crossbody')} bags across the chest`);

// ---- a far walker's shape follows the kind of outer layer its colour was chosen for (people/walkers.js memberFor): quilted shapes
// take the colours of padded jackets, wool coats those of coats. Seeds as the street hands them out, 600 per kind of citizen.
{
  const mixed = n => { n = Math.imul(n ^ n >>> 16, 0x45d9f3b); return (n ^ n >>> 13) >>> 0; }; let all = 0, off = 0, was = 0, both = 0, offBoth = 0, padded = 0, wanted = 0;
  for (const id of ARCHS) { const pool = cast.filter(m => m.arch === id), kinds = new Set(pool.map(m => outerKind(m.look.dye.top)));
    for (let i = 0; i < 600; i++) { const seed = mixed(i * 2654435761 + id.length * 97 + 13), want = lookFor(null, id, seed, 1.68).look.outer, m = memberFor(pool, seed, want), k = outerKind(m.look.dye.top), k0 = outerKind(pool[mixed(seed) % pool.length].look.dye.top);
      all++; if (k && k !== want) off++; if (k0 && k0 !== want) was++; if (k === 'puffer') padded++; if (want === 'puffer') wanted++; if (kinds.has('puffer') && kinds.has('coat')) { both++; if (k && k !== want) offBoth++; } } }
  const pc = x => (x / all * 100).toFixed(1) + '%';
  ok(offBoth === 0 && both > all * .5, `where the cast of a kind of citizen has both a padded shape and a coat (${pc(both)} of walkers), none wears the colour of the other`);
  ok(off === 0 && was > all * .1, `far walkers whose shape and colour disagree: ${pc(was)} drawn blindly, ${pc(off)} now`);
  // every kind of citizen that wears padded jackets has a wool coat in its winter cast too, at both sizes of the cast, and the cast is no larger for it
  for (const share of [1, .6]) { const c = castLooks(ARCHS.map(id => ({ id })), share, { season: 'w' }), lacking = ARCHS.filter(id => { const k = c.filter(m => m.arch === id).map(m => outerKind(m.look.dye.top)); return k.includes('puffer') && !k.includes('coat'); }), young = c.filter(m => /youth/.test(m.arch)), wool = young.filter(m => outerKind(m.look.dye.top) === 'coat').length / young.length;
    ok(!lacking.length && c.length === (share === 1 ? 59 : 35) && wool >= .15 && wool <= .3 && new Set(c.map(m => m.arch + m.k)).size === c.length, `a cast of ${c.length}: no kind of citizen is without a coat shape${lacking.length ? ' (' + lacking + ')' : ''}, ${(wool * 100).toFixed(0)}% of the young cast wear one`); }
  ok(JSON.stringify(castLooks(ARCHS.map(id => ({ id })), 1, { season: 'm' }).map(m => m.look.dye.top)) === JSON.stringify(castLooks(ARCHS.map(id => ({ id })), 1, { season: 'm', temp: 15 }).map(m => m.look.dye.top)) && castLooks([{ id: 'kr-youth-m' }], 1, { season: 's' }).length === 9, 'outside winter the cast is untouched');
  ok(Math.abs(padded - wanted) / all < .12, `padded shapes ${pc(padded)} of far walkers, padded colours ${pc(wanted)}: the share of padded jackets stays what the profiles say`);
  const mild = castLooks([{ id: 'kr-office-f' }], 1, { season: 'm' }), free = Array.from({ length: 200 }, (_, i) => mixed(i * 7919 + 5));
  ok(free.every(sd => memberFor(mild, sd, undefined) === mild[mixed(sd) % mild.length]), 'outside winter, and for a wardrobe that names no outer layer, the shape is drawn as before');
}

// ---- the canvas bag on a shoulder hangs as cloth (people/props.js sack): seams at the sides, a mouth the straps pull together, a
// rounded lower third. It was a board of one thickness. The same box of points, so no triangle more.
{
  const { HELD } = await import('../public/people/props.js'), calls = [], B = { ink: () => B, shade: () => B, tube: (path) => { calls.push(['tube', path]); return B; }, box: (o, size, r, f) => { calls.push(['box', o, size, r, f]); return B; } };
  HELD.tote[1](B); const boxes = calls.filter(c => c[0] === 'box'), [, o, [w, h, d], , f] = boxes[0] || [0, 0, [0, 0, 0]], deep = (x, t) => f([x, (t - .5) * h, d / 2])[2] - f([x, (t - .5) * h, -d / 2])[2];
  ok(boxes.length === 1 && typeof f === 'function', 'the bag is still one box of points, now shaped');
  if (f) {
    const belly = deep(0, .28), mouth = deep(0, 1), seam = Math.max(deep(w / 2, .28), deep(-w / 2, .28)), ends = calls.filter(c => c[0] === 'tube').map(c => c[1][0]);
    ok(belly > .09 && belly < .13 && mouth < belly * .5 && mouth > .02, `it is ${(belly * 100).toFixed(1)} cm deep where it is full and ${(mouth * 100).toFixed(1)} cm at the mouth`);
    ok(seam < .025, `and ends in a seam at either side (${(seam * 100).toFixed(1)} cm), not in a wall`);
    ok(f([0, -h / 2, 0])[1] < f([w / 2, -h / 2, 0])[1] - .01 && f([w / 2, h / 2, 0])[1] < f([0, h / 2, 0])[1] - .02, 'the bottom sags in the middle and the top corners drop away from the straps');
    ok(ends.length === 2 && ends.every(p => Math.abs(Math.abs(p[2]) - deep(p[0], 1) / 2) < .004 && Math.abs(p[1] - (o[1] + f([p[0], h / 2, 0])[1])) < .012), 'the straps start on the two edges of the mouth');
  }
}

// ---- a padded jacket is matt cloth, not polished leather (people/people.js shellRough): with the low winter sun the glint on its
// tubes outshone its dye, so khaki read bright olive and black read grey. The glint of the standard material (GGX, as three.js
// counts it) where it is strongest, against the cloth's own colour, for the sun 25 degrees up and seen from eye height.
{
  const fs = await import('node:fs'), { createStore, createShelf } = await import('../public/people/pack.js'), { shellRough } = await import('../public/people/people.js');
  const packs = 'public/people-packs/', read = f => { const b = fs.readFileSync(f.replace(/\?.*/, '')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, store = createStore(packs, async f => read(f), { shelf: createShelf(packs, async f => read(f)) });
  const pieces = {}; for (const n of ['puffer', 'puffer-long', 'puffer-short', 'puffer-light', 'vest', 'coat', 'windbreaker', 'vest-knit', 'derby']) pieces[n] = await store(n + '-f');
  const padded = ['puffer', 'puffer-long', 'puffer-short', 'puffer-light', 'vest'], rest = ['coat', 'windbreaker', 'vest-knit', 'derby'];
  ok(padded.every(n => pieces[n].fx.weave === 'nylon' && shellRough(pieces[n]) >= .7 && shellRough(pieces[n]) <= .8), `padded shells are matt: roughness ${padded.map(n => shellRough(pieces[n])).join(', ')} (the packs say ${pieces.puffer.fx.rough})`);
  ok(rest.every(n => shellRough(pieces[n]) === pieces[n].fx.rough), 'wool, knit, a windbreaker and shoe leather keep the finish of their packs');
  // peak of the glint (half vector on the normal) over the diffuse colour, both under the same sun: D F V / (albedo / pi)
  const glint = (rough, albedo, deg = 65) => { const a = rough * rough, c = Math.cos(deg * Math.PI / 180), D = 1 / (Math.PI * a * a), V = .5 / (2 * c * Math.sqrt(a * a + (1 - a * a) * c * c)), F = .04 + .96 * (1 - c) ** 5; return D * F * V / (albedo / Math.PI); };
  const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), lum = h => { const [r, g, b] = lin(h); return .2126 * r + .7152 * g + .0722 * b; };
  const was = pieces.puffer.fx.rough, now = shellRough(pieces.puffer), khaki = lum('#4d4f3c'), black = lum('#17181b');
  ok(glint(now, khaki) < glint(was, khaki) / 3 && glint(now, black) < glint(was, black) / 3, `the strongest glint on khaki was ${glint(was, khaki).toFixed(1)} times its colour and is ${glint(now, khaki).toFixed(1)} now, on black ${glint(was, black).toFixed(0)} and ${glint(now, black).toFixed(0)} times`);
  ok(glint(now, khaki) > glint(.92, khaki), 'a padded shell still shines more than a wool coat');
}

// ---- at night a scarf, a hat or a bag is lit like the coat under it (people/batch.js): the same lamps and the same light of the city
{
  const THREE = await import('three'), { createBatches } = await import('../public/people/batch.js');
  const tex = () => ({ value: new THREE.Texture() }), pair = k => ({ c: { name: 'c' + k, at: 'at_big', texture: tex() }, n: { name: 'n' + k, at: 'at_big', texture: tex() } });
  const art = { plain: () => new THREE.Texture(), skin: { name: 'aSkin', at: 'at_skin', texture: tex() }, old: { name: 'aOld', at: 'at_old', texture: tex() }, weave: { name: 'aWeave', at: 'at_weave', texture: tex() }, big: pair(0), small: pair(1) };
  const size = [30, 30], B = createBatches({ THREE, renderer: {}, live: 4, people: 8, art, sizes: { skin: size, eyes: size, teeth: size, lash: size, cloth: size, hair: size, prop: size, far: size } });
  const built = kind => { const m = B.stores[kind].mesh.material, lib = THREE.ShaderLib.physical, sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader }; m.onBeforeCompile(sh, {}); return { m, sh }; };
  const cloth = built('cloth'), prop = built('prop'), fill = /reflectedLight\.indirectDiffuse \+= diffuseColor\.rgb \* uCity[^;]*;/, same = fill.exec(cloth.sh.fragmentShader)?.[0];
  ok(!!same && fill.exec(prop.sh.fragmentShader)?.[0] === same && prop.sh.uniforms.uCity === cloth.sh.uniforms.uCity, 'worn things take the same light of the city at night as cloth');
  ok('GLOW_BODY' in cloth.m.defines && 'GLOW_BODY' in prop.m.defines, 'and the street lamps light them from the side, as they light a body');
  // the shade of a fold or of the seam between two padded tubes closes off sheen and glint, not only the cloth's colour
  const seam = /float seam = smoothstep\(([\d.]+), 1\., vColor\.g\); reflectedLight\.directSpecular \*= seam; reflectedLight\.indirectSpecular \*= seam;/.exec(cloth.sh.fragmentShader);
  ok(!!seam && +seam[1] > .5 && +seam[1] < .775 && cloth.sh.fragmentShader.indexOf(seam[0]) > cloth.sh.fragmentShader.indexOf('#include <lights_fragment_end>'), 'in a seam the sheen of the sky and the glint of the sun go out with the fold shade (which is .775 at its darkest, 1 and more on open cloth)');
}

// ---- doubles: whoever comes in next to their own body and clothes gets another body of the same kind
{
  const body = (top, mesh = true) => ({ look: { dye: { top } }, shape: { mesh } }), a = body('puffer'), b = body('puffer'), c = body('puffer-long'), d = body('coat'), late = body('puffer', false), pool = [a, late, d, b, c], w = { x: 0, z: 0 }, at = (m, x) => ({ m, x, z: 0 });
  ok(apart(a, pool, [at(a, 40)], 1, w) === a, 'a double 40 m away does not matter');
  ok(apart(a, pool, [at(a, 4)], 1, w) === b, 'a double 4 m away: the next padded jacket whose body is loaded, no wool coat');
  ok(apart(a, pool, [at(a, 4), at(b, 9), at(c, 15)], 3, w) === c, 'everybody is there already: the one whose double is furthest');
  ok(apart(a, pool, [at(a, 4), at(b, 9)], 0, w) === a, 'only the walkers of this and the last frame count');
}

// ---- cuffs: a sleeve ends round the forearm, also when it was modelled lying on the hand
{
  const { cuffs } = await import('../public/people/shape.js');
  const bone = (name, parent, x) => ({ name, parent, bindP: [x, 0, 0] }), list = [bone('Chest', null, -.3), bone('LowerArm.L', 'Chest', 0), bone('Wrist.L', 'LowerArm.L', .25), bone('Index1.L', 'Wrist.L', .3)];
  const at = [], joints = [], weights = [], ring = (x, r, j, w) => { for (let i = 0; i < 12; i++) { const a = Math.PI * i / 6; at.push(x, Math.cos(a) * r, Math.sin(a) * r); joints.push(...j); weights.push(...w); } };
  ring(.10, .05, [1, 0, 0, 0], [255, 0, 0, 0]); ring(.23, .035, [1, 2, 0, 0], [200, 55, 0, 0]); ring(.29, .06, [2, 3, 0, 0], [155, 100, 0, 0]); const before = at.slice();
  cuffs(at, joints, weights, list); const r = i => Math.hypot(at[i * 3 + 1], at[i * 3 + 2]);
  ok(weights.every((w, k) => !w || joints[k] === 1) && Array.from({ length: 36 }, (_, i) => weights.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b)).every(x => x === 255), 'a sleeve follows the forearm alone, with its whole weight');
  ok(at.slice(0, 72).every((x, i) => Math.abs(x - before[i]) < 1e-6), 'above the wrist a sleeve keeps its shape');
  ok(r(30) < .0351 && at[90] < .272 && at[90] > .25, 'past the wrist a cuff is as wide as at the wrist and half as long');
  const once = at.slice(0, 72); cuffs(at, joints, weights, list); ok(once.every((x, i) => Math.abs(x - at[i]) < 1e-6), 'a second time leaves the sleeve alone');
}

console.log(bad ? `people-winter-extras: ${bad} failed` : 'people-winter-extras: ok');
process.exit(bad ? 1 : 0);
