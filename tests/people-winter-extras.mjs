// What the cold adds to the realistic people of the street (public/people/wardrobe.js outdoors): scarves, knitted hats, masks, and
// the bags on their shoulders. The shares follow npc/walk-style.js (scarfShare, beanieShare, maskShare), so the street has what
// the earlier people had; who wears them is an estimate. Plain node: node tests/people-winter-extras.mjs
import { citizenAvatar } from '../public/npc/citizen-avatar.js';
import { lookFrom } from '../public/people/wardrobe.js';
import { castLooks } from '../public/people/walkers.js';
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
}

console.log(bad ? `people-winter-extras: ${bad} failed` : 'people-winter-extras: ok');
process.exit(bad ? 1 : 0);
