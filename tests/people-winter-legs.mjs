// A Seoul street in December (public/people/wardrobe.js streetWear, public/avatar/look.js PUFF_P): nobody shows skin below the
// knee (socks count as covered: tests/people-socks.mjs), padded jackets outnumber wool coats, office workers wear them too, and khaki padded jackets are as common as their
// palette says. The share of padded jackets is held against the one published ratio found (second hand trade of 2022: padded 44,
// winter coats 34, https://economist.co.kr/article/view/ecn202211170104); the rest are estimates. Plain node: node tests/people-winter-legs.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { citizenAvatar } from '../public/npc/citizen-avatar.js';
import { lookFrom, piece } from '../public/people/wardrobe.js';
import { createStore, createShelf } from '../public/people/pack.js';
import { bareSkin } from '../public/people/shape.js';
import { hemOf, needsShorts, shortsFrom, openBelow } from '../public/people/shorts.js';
import { SOCK } from '../public/people/materials.js';

let bad = 0;
const ok = (c, m) => { console.log(`[${c ? 'PASS' : 'FAIL'}] ${m}`); if (!c) bad++; };
const ARCHS = { 'kr-office-m': 18, 'kr-office-f': 17, 'kr-youth-m': 17, 'kr-youth-f': 18, 'kr-worker': 4, 'kr-senior-m': 8, 'kr-senior-f': 9, 'kr-child-boy': 4.5, 'kr-child-girl': 4.5 };          // how many of each on a street: an estimate, for this count only
const AGES = { office: [26, 58], youth: [14, 34], worker: [32, 60], senior: [65, 82], child: [7, 12] }, EACH = 500;
function street(when) {
  const all = [];
  for (const arch in ARCHS) for (let i = 0; i < EACH; i++) { const job = arch.split('-')[1], [a, b] = AGES[job], age = a + i % (b - a + 1), uuid = `legs-${arch}-${i}`; all.push({ arch, job, age, weight: ARCHS[arch], look: lookFrom(citizenAvatar({ uuid, age }, arch), { id: uuid, age, job, ...when }) }); }
  return all;
}
const pct = x => (x * 100).toFixed(1) + '%', sum = (list, f) => list.reduce((a, p) => a + (f(p) ? p.weight : 0), 0), share = (list, f) => sum(list, f) / sum(list, () => true);
const low = p => p.look.wear.filter(w => /jeans|chinos|cargo|joggers|slacks|skirt|shorts|leggings|dress|pants/.test(w.name)).map(w => w.name), skirt = p => low(p).some(n => /skirt|dress/.test(n)), over = p => p.look.wear.findLast(w => !/^work-vest/.test(w.name)).name;
const OPEN = /^(pumps|flats|loafers|mary-janes|slip-ons|slides)$/;

// ---- the body under the clothes: skin that no piece hides, below the knee, on the bodies as they are drawn
const packs = fileURLToPath(new URL('../public/people-packs/', import.meta.url)), read = async f => { const b = fs.readFileSync(f.replace(/\?.*/, '')); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const store = createStore(packs, read, { shelf: createShelf(packs, read) }), seen = new Map();
async function skinBelowKnee(sex, names, sock = false) {          // square centimetres. sock: the skin of foot and ankle is dyed as a sock (people.js), so it does not count
  const key = sex + names.join('+') + sock; if (seen.has(key)) return seen.get(key);
  const body = await store('body-' + sex), pieces = []; for (const n of names) pieces.push(await store(`${n}-${sex}`));
  let hem = 0; if (pieces.some(p => p.skirt && p.layer <= 2)) { hem = hemOf(body, pieces); if (needsShorts(pieces)) pieces.unshift(shortsFrom(await store('leggings-' + sex), body, hem)); }
  const t = body.a['skin.t'], from = body.a['skin.from'], P = body.a.position, bare = bareSkin(t, from, hem ? openBelow(pieces, body, hem) : pieces), top = sock ? body.a.joint[[...body.bones, ...(body.tips || [])].indexOf('Foot.L') * 3 + 1] + SOCK : -1; let area = 0;
  for (let i = 0; i < bare.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => from[bare[i + k]] * 3); if (Math.max(P[a + 1], P[b + 1], P[c + 1]) >= .55 || Math.max(P[a + 1], P[b + 1], P[c + 1]) < top) continue; const u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
  seen.set(key, area * 1e4); return area * 1e4;
}
const bareLegs = async list => { let n = 0, worst = ''; for (const p of list) { const cm = await skinBelowKnee(p.look.sex, [...low(p), p.look.shoes.name], !!p.look.shoes.sock); if (cm > 15) { n += p.weight; worst ||= `${p.arch}: ${low(p).join('+')} with ${p.look.shoes.name}, ${Math.round(cm)} cm2`; } } return [n / sum(list, () => true), worst]; };

// ---- near freezing (no live weather: 1 degree) and in hard frost
for (const [name, when] of [['near freezing', { season: 'w' }], ['at 8 below', { season: 'w', temp: -8 }], ['in snow', { season: 'w', temp: -2, wet: true }]]) {
  const cold = street(when), skirts = cold.filter(skirt), [bare, worst] = await bareLegs(cold);
  ok(skirts.length > 200 && skirts.every(p => low(p).includes('leggings')), `${name}: tights under every skirt (${skirts.length} of ${cold.length} people wear one, ${skirts.filter(p => /skirt-long/.test(low(p))).length} of them a long one)`);
  const open = share(cold, p => OPEN.test(p.look.shoes.name)), limits = when.temp < -3 || when.wet ? [.02, .09] : [.07, .2];          // fewer in hard frost and in snow or rain
  ok(cold.every(p => Array.isArray(p.look.shoes.sock) && p.look.shoes.sock.length === 3 && p.look.shoes.sock.every(x => x >= 0 && x <= 1)), `${name}: everybody wears socks or the foot of tights`);
  ok(open > limits[0] && open < limits[1] && cold.every(p => p.look.shoes.name !== 'slides'), `${name}: pumps, flats, loafers and slip-ons are worn over socks by ${pct(open)}, no slides`);
  ok(skirts.every(p => p.look.shoes.sock.join() === p.look.wear.find(w => w.name === 'leggings').tint.map((x, i) => Math.round(x * [.6, .585, .565][i] * 1000) / 1000).join()), `${name}: under a skirt the sock is the foot of the tights, in their colour`);
  ok(cold.every(p => !low(p).includes('jeans-skinny') || /boots|derby/.test(p.look.shoes.name)), `${name}: narrow jeans end in boots`);
  ok(bare === 0, `${name}: nobody shows skin below the knee (${pct(bare)} of the street${worst ? ', for one ' + worst : ''})`);
  ok(cold.every(p => !low(p).some(n => /shorts/.test(n))), `${name}: no shorts`);
}

// ---- outerwear near freezing
const cold = street({ season: 'w' }), padded = p => /^puffer/.test(over(p)), wool = p => /^coat/.test(over(p)), all = share(cold, padded), coats = share(cold, wool);
ok(all / coats >= 44 / 34 && all > .45 && all < .68, `padded jackets ${pct(all)}, wool coats ${pct(coats)}: at least the 44 to 34 of the trade figures, and not everybody`);
const office = cold.filter(p => p.job === 'office'), desk = share(office, padded);
ok(desk > .35 && desk < .6, `office workers in padded jackets ${pct(desk)}, fewer than the young (${pct(share(cold.filter(p => p.job === 'youth'), padded))})`);
ok(share(office.filter(padded), p => over(p) === 'puffer-short') < .08, 'hardly any office worker in a short padded jacket');
ok(desk < share(cold.filter(p => p.job === 'youth'), padded), 'the young wear more of them than office workers');
const frost = street({ season: 'w', temp: -8 });
ok(share(frost, p => over(p) === 'puffer-long') > 1.8 * share(cold, p => over(p) === 'puffer-long'), `long padded coats in hard frost ${pct(share(frost, p => over(p) === 'puffer-long'))}, near freezing ${pct(share(cold, p => over(p) === 'puffer-long'))}`);
// khaki: 7 in 100 padded jackets are sold in it (avatar/look.js PUFF), and it is no loud colour that gets swapped for a neutral one
const khaki = piece('puffer', '#4d4f3c').tint.join(), down = cold.filter(p => padded(p) && p.job !== 'worker'), green = share(down, p => p.look.wear.findLast(w => /^puffer/.test(w.name)).tint.join() === khaki);
ok(green > .045 && green < .1, `khaki among padded jackets ${pct(green)} (the palette says 7%, less the 8% who keep their own colour)`);

// ---- what must not change
const mild = street({ season: 'm', temp: 16 }), summer = street({ season: 's', temp: 29 });
ok(summer.every(p => !p.look.shoes.sock), 'in summer the feet are as they were: no sock is dyed');
// spring and autumn have their own rule since (tests/people-socks.mjs): socks in every closed shoe, bare feet only in open ones and only as it gets warm
ok(mild.every(p => p.look.shoes.sock || /^(loafers|flats|pumps|mary-janes|slip-ons)$/.test(p.look.shoes.name)) && mild.some(p => !p.look.shoes.sock), 'at 16 degrees only loafers, flats and the like are worn on bare feet');
ok(mild.some(p => OPEN.test(p.look.shoes.name)) && summer.some(p => /^(pumps|flats|loafers)$/.test(p.look.shoes.name)) && summer.some(p => p.look.shoes.name === 'slides'), 'pumps, flats and loafers are back in spring, slides in summer');
ok(summer.every(p => !low(p).includes('leggings')) && mild.some(p => /skirt-long/.test(low(p)) && !low(p).includes('leggings')), 'no tights in summer, none under a long skirt at 16 degrees');
const again = street({ season: 'w' });
ok(JSON.stringify(again[2345].look) === JSON.stringify(cold[2345].look), 'the same person looks the same every time');

console.log(bad ? `\n${bad} check(s) failed` : '\nwinter legs and outerwear: all checks passed');
process.exit(bad ? 1 : 0);
