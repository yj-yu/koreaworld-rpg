// Every avatar today's wardrobe can make must have a realistic counterpart, and reading one must not change it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as W from '../public/people/wardrobe.js';
import { BROWS, MOODS, faceFor } from '../public/people/faces.js';
import { collection, trimFor } from '../public/avatar/collection.js';
import { archAvatar, ARCH, archLook } from '../public/avatar/look.js';

const json = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const manifest = json('../public/avatar-assets/manifest.json'), meta = json('../public/data/avatar-meta.json'), S = meta.style, U = meta.ui;
const hairStyles = json('../public/data/world-static.json').avatarUi.hairStyles, hairCuts = [...readFileSync(new URL('../public/avatar/avatar.js', import.meta.url), 'utf8').match(/hairCuts = \[([\s\S]+?)\n\]/)[1].matchAll(/\['([\w-]+)'/g)].map(m => [m[1]]);
const cast = readFileSync(new URL('../scripts/people/cast.py', import.meta.url), 'utf8'), block = s => cast.slice(cast.indexOf(s)).split('\n}')[0];
const sewn = readFileSync(new URL('../scripts/people/costumes.py', import.meta.url), 'utf8');
const WOMEN = new Set(['skirt-slim', 'dress-shirt', 'knit-fit', 'skirt-school', 'skirt-short', 'dress-long', 'dress-summer', 'dress-witch', 'jacket-scifi', 'trousers-scifi', 'tunic-medieval', 'skirt-long', 'skirt-pleats', 'skirt-knee', 'dress-knit', 'chima', 'flats', 'pumps', 'jacket-fur', 'cardigan-crop', 'skirt-denim', 'skirt-plaid', 'skirt-tiered', 'top-shoulder', 'top-crop', 'top-strap', 'blouse-tied', 'shorts-denim', 'jeans-skinny', 'cardigan-nordic', 'long-boots', 'mary-janes', 'sweater-aran']);
const clothes = new Set([block('WARDROBE = {'), sewn].flatMap(t => [...t.matchAll(/^ {4}'([\w-]+)':/gm)]).map(m => m[1])), shoes = new Set([...cast.match(/^SHOES = .* in \((.+?)\)/m)[1].match(/[\w-]+/g), ...[...block('SHOES |=').matchAll(/^ {4}\('([\w-]+)', /gm)].map(m => m[1])]), hairs = Object.fromEntries([...cast.match(/^HAIR = (.+)$/m)[1].matchAll(/'([fm])': \[(.+?)\]/g)].map(m => [m[1], new Set(m[2].match(/[\w-]+/g))]));
const deep = o => { if (o && typeof o === 'object') { Object.values(o).forEach(deep); Object.freeze(o); } return o; };
const parts = Array.isArray(manifest.parts) ? manifest.parts : Object.entries(manifest.parts).map(([id, p]) => ({ id, ...p })), partOf = new Map(parts.map(p => [p.id, p]));
assert.ok(parts.length > 80 && clothes.size > 20 && shoes.size >= 11 && hairs.f.size > 8 && hairs.m.size > 6);

let looks = 0;
function check(raw, opts) {
  const before = JSON.stringify(raw), look = W.lookFrom(deep(raw), opts), tag = before + JSON.stringify(opts || {}); looks++;
  assert.equal(JSON.stringify(raw), before, 'the profile was changed');
  assert.deepEqual(look, W.lookFrom(raw, opts), 'the same profile must give the same look');
  const s = look.sex; assert.ok(s === 'f' || s === 'm');
  for (const w of look.wear) { assert.ok(clothes.has(w.name), w.name + ' is not in the library ' + tag); assert.ok(s === 'f' || !WOMEN.has(w.name), w.name + ' for a man'); assert.ok(w.tint.length === 3 && w.tint.every(x => x > 0 && x < 7), tag); assert.ok(!w.pattern || W.TRIMS.includes(w.pattern) || opts?.season && w.pattern === 'herringbone'); }
  assert.ok(shoes.has(look.shoes.name) && (s === 'f' || !WOMEN.has(look.shoes.name)), look.shoes.name); assert.ok(hairs[s].has(look.hair.style) || (raw?.hair && raw.hair[0] !== s && hairs[raw.hair[0]].has(look.hair.style)), look.hair.style); assert.ok(Number.isInteger(look.hair.colour));
  assert.ok(BROWS.includes(look.brows.style)); for (const k in look.mood) assert.ok(MOODS.includes(k), k);
  for (const v of [...Object.values(look.face), ...Object.values(look.form)]) assert.ok(Number.isFinite(v) && Math.abs(v) <= 1, tag);
  const has = r => look.wear.some(w => r.test(w.name)); assert.ok(has(/jeans|chinos|cargo|joggers|slacks|skirt|shorts|leggings|dress|pants|trousers|overalls/) && has(/^knit-|sweater|shirt|hoodie|blouse|tee|dress|tank|tunic|suit-space|^top-|polo|cardigan-nordic/), 'undressed ' + tag);
  assert.ok(!(has(/hoodie/) && has(/coat|puffer|fleece|jacket|windbreaker/)), 'hood under a collar'); if (has(/cardigan(?!-nordic)|blazer|sweater-v/)) assert.ok(has(/shirt|blouse|tee|top-crop/)); if (has(/skirt-(plaid|tiered)/)) assert.ok(!has(/sweater|sweatshirt|hoodie|^shirt|cardigan$/), 'its folds would cut into a long top');
  assert.ok(look.scale > .59 && look.scale < 1.26 && Number.isFinite(look.height));
  for (const p of look.props) assert.ok(p.name && /^#[0-9a-f]{6}$/i.test(p.colour), JSON.stringify(p)); return look;
}

// every part, on its own and with each colour
const set = b => ({ version: 2, body: b, head: `${b}-suit-head`, top: `${b}-suit-top`, legs: `${b}-suit-legs`, feet: `${b}-suit-feet`, colors: {}, acc: {} });
for (const p of parts) {
  const id = p.id, b = id[0], slot = id.split('-').at(-1), key = id.slice(0, -slot.length - 1);
  assert.ok(slot === 'head' ? W.HEADS[id] : { top: W.TOPS, legs: W.LEGS, feet: W.FEET }[slot][key], 'no counterpart for ' + id);
  const plain = check({ ...set(b), [slot]: id }), read = W.readProfile({ ...set(b), [slot]: id }); assert.equal(read[slot], id);
  check({ ...set(b), [slot]: id, sleeve: true, colors: { top: '#ffffff', bottom: '#000000', shoes: '#ff0000', hair: '#00ff00', skin: '#8d5524' } }); assert.ok(plain.wear.length > 1);
}
for (const table of [W.TOPS, W.LEGS, W.FEET]) for (const k in table) assert.ok(partOf.has(`${k}-${table === W.TOPS ? 'top' : table === W.LEGS ? 'legs' : 'feet'}`), k + ' is no longer a part');

// presets saved by the first version carry only a name; the parts and colours must be the manifest's
for (const p of manifest.presets) for (const raw of [{ preset: p.id }, { outfit: p.id }, { version: 2, body: p.body, preset: p.id }]) {
  const r = W.readProfile(raw); for (const s of ['body', 'head', 'top', 'legs', 'feet']) assert.equal(r[s], p[s], p.id + ' ' + s);
  if (p.colors && raw.version !== 2) for (const k in p.colors) assert.equal(r.colors[k], p.colors[k]); check(raw);
}
for (const p of collection) { const l = check({ ...p, version: 2, trim: trimFor(p.top, p.trim) || undefined }); for (const k in p.acc) assert.ok(l.props.some(x => x.colour === p.acc[k][1]), p.label[1] + ' lost its ' + k); if (p.trim) assert.ok(l.wear.some(w => w.pattern === p.trim)); }

// every list of the wardrobe: same length here, and each choice shows
const lists = { face: U.faces, brow: U.brows, mouth: U.mouths, cheek: U.cheeks, fs: S.faceShape, ns: S.noseShape };
for (const [k, list] of Object.entries(lists)) { if (!list) continue; assert.equal(W.OPTIONS[k], list.length, `${k}: the wardrobe has ${list.length} choices`); for (const b of 'fm') { const all = list.map((_, i) => JSON.stringify(check({ ...set(b), [k]: i }))); assert.ok(new Set(all).size >= list.length - 1, k + ' choices look the same'); } }
for (const k of ['eyeSize', 'eyeGap', 'eyeTilt', 'irisSize', 'ht', 'hs', 'bw']) for (const b of 'fm') assert.equal(new Set([-2, -1, 0, 1, 2].map(v => JSON.stringify(check({ ...set(b), [k]: v })))).size, 5, k);
for (let bd = 0; bd < 5; bd++) { const l = check({ ...set('m'), bd }); assert.equal(!!(l.stubble || l.props.some(p => /beard/.test(p.name))), bd > 0); }
for (const h of [...(U.hairStyles || []), ...(S.hairCuts || [])].map(x => x[0])) check({ ...set(h[0]), hair: h });
// each hairstyle of the panel is a different one, on women and on men
const shelf = [...hairCuts, ...hairStyles].map(x => x[0]); for (const b of 'fm') assert.equal(new Set(shelf.map(h => check({ ...set(b), hair: h }).hair.style)).size, shelf.length, 'two hairstyles look the same');
for (const h of Object.keys(W.CUTS)) assert.equal(check({ ...set(h[0]), hair: h }).hair.style, W.CUTS[h]);
for (const [k, a] of Object.entries(S.acc)) for (const it of a.items) { const l = check({ ...set('f'), acc: { [k]: [it[0], '#123456'] } }); assert.ok(l.props.some(p => p.colour === '#123456'), `${k} ${it[0]} has no counterpart`); }
for (const trim of W.TRIMS) check({ ...set('m'), top: 'm-casualhoodie-top', trim });

// heights come out as saved
const TALL = { f: 1.6237, m: 1.7404 };
for (const b of 'fm') for (const heightM of [.95, 1.2, 1.5, 1.6, 1.75, 1.95, 2.2]) { const l = check({ ...set(b), heightM }); assert.equal(l.height, heightM); if (heightM > 1.45 && heightM < 1.9) assert.ok(l.scale > .97 && l.scale <= 1.001, `${b} ${heightM} ${l.scale}`); }
assert.ok(check({ ...set('f'), heightM: 1.2 }).shape.child > .5 && !check({ ...set('f'), heightM: 1.6 }).shape.child);

// people of the street, all year round; damaged or foreign data still gives a dressed person
const seasons = 'wms'; const wear = new Set(), FIT = { pin: /^(blazer|shirt)/, check: /^(blazer|shirt)/, herringbone: /^coat/, stripe: /^(tee|sweater|cardigan)$/, argyle: /^(sweater|sweater-v|cardigan)$/, varsity: /^hoodie$/, track: /^hoodie$/ }; let street = 0, patterned = 0, down = 0;
for (const arch in ARCH) for (let i = 0; i < 60; i++) for (const season of seasons) {
  const job = arch.split('-')[1], age = { child: 9, youth: 26, office: 40, senior: 71, worker: 46 }[job], n = { uuid: arch + i, age }, look = archLook(n, arch), raw = archAvatar(n, arch, { heightM: job === 'child' ? 1.3 : 1.66 }, look);
  const l = check(raw, { id: n.uuid, age, season, job }); l.wear.forEach(w => wear.add(w.name)); wear.add(l.shoes.name); street++; patterned += l.wear.some(w => w.pattern); down += /^puffer|^fleece/.test(l.wear.at(-1).name);
  assert.ok(!l.wear.some(w => w.name === 'jacket-field') || !l.wear.some(w => /skirt/.test(w.name)), 'the hips of a skirt come through the hem of a field jacket');
  for (const w of l.wear) if (w.pattern) assert.match(w.name, FIT[w.pattern], w.pattern + ' cloth is not made into a ' + w.name);
  if (season === 's') assert.ok(!l.wear.some(w => /coat|puffer|fleece|leggings/.test(w.name))); if (season === 'w') assert.ok(!l.wear.some(w => /shorts|tee/.test(w.name)) && l.shoes.name !== 'slides');
}
assert.ok(wear.size > 60, 'the street wears only ' + [...wear]);
// the weather decides within a season: long down in hard frost, light down when it is mild, no suede in the rain
const crowd = air => { const n = {}; for (let i = 0; i < 1500; i++) { const uuid = 'w' + i, arch = i % 2 ? 'kr-youth-f' : 'kr-youth-m', p = { uuid, age: 16 + i % 45 }, l = W.lookFrom(archAvatar(p, arch, { heightM: 1.66 }, archLook(p, arch)), { id: uuid, age: p.age, job: 'youth', ...air }); for (const w of [...l.wear, l.shoes]) n[w.name] = (n[w.name] || 0) + 1; } return k => n[k] || 0; };
// between 8 and 12 degrees a coat or jacket is worn by most, at 18 by few, and strong blue trousers are rare
const coats = n => ['coat', 'coat-mac', 'fleece', 'puffer-light', 'windbreaker', 'jacket-crop', 'jacket-denim', 'jacket-varsity', 'jacket-varsity-green', 'jacket-field', 'jacket-suede', 'track-top', 'hoodie-zip'].reduce((a, k) => a + n(k), 0) / 1500, cool = coats(crowd({ season: 'm', temp: 10 })), soft = coats(crowd({ season: 'm', temp: 18 }));
assert.ok(cool > .65 && soft < .45, `coats and jackets: ${cool} at 10 degrees, ${soft} at 18`);
const frost = crowd({ season: 'w', temp: -8 }), mild = crowd({ season: 'w', temp: 6 }), rain = crowd({ season: 'm', temp: 15, wet: true }), dry = crowd({ season: 'm', temp: 15 }), snow = crowd({ season: 'w', temp: -8, wet: true });
assert.ok(frost('puffer-long') > 1.8 * mild('puffer-long') && !frost('puffer-light') && mild('puffer-light') > 100 && !frost('jacket-varsity')); assert.ok(rain('windbreaker') > 1.3 * dry('windbreaker')); assert.ok(frost('fur-boots') && !snow('fur-boots')); assert.ok(dry('jeans-wide') > dry('jeans-skinny') * 2);
// in the cold most coats are buttoned up to the neck, and a few still stand open
for (const [n, name] of [[frost, 'frost'], [mild, 'mild winter']]) { const shut = n('coat-mac'), open = n('coat') + n('coat-long'); assert.ok(shut > open && open > shut * .15, `${name}: ${shut} coats closed, ${open} open`); }
// what teens and people in their twenties wear now is on the street, but not on everybody
const now = n => ['jacket-field', 'jacket-shearling', 'jacket-fur', 'jacket-suede', 'sweatshirt-number'].reduce((a, k) => a + n(k), 0) / 1500; assert.ok(now(mild) > .06 && now(mild) < .3 && now(frost) < now(mild), `${now(mild)} in this winter's jackets`); assert.ok(!snow('jacket-fur') && !rain('jacket-suede') && dry('jacket-suede'));
// padded jackets and fleece are sold plain, so the lower bound counts the others
assert.ok(patterned > (street - down) * .02 && patterned < street * .15, `${patterned} of ${street} people wear a pattern, most should be in plain cloth`);
for (const raw of [null, undefined, 5, {}, { body: 'x' }, { body: 'f', head: 'm-suit-head', top: 'zz', hair: 7, acc: { hat: 'cap', nope: [1] }, colors: { top: 'red' } }, { face: 99, mouth: -1, heightM: 'tall', version: 1, acc: null, colors: null }]) check(raw);
// every reward outfit is sewn, and keeps its painted colours until one is chosen
for (const [k, wear, props] of [['m-spacesuit', 'suit-space trousers-space', 'space-rig helmet-space'], ['m-king', 'tunic-king', 'plate-armour crown'], ['m-swat', 'vest-tactical', 'pouches knee-pads helmet-tactical'], ['f-scifi', 'jacket-scifi trousers-scifi', ''], ['f-medieval', 'tunic-medieval', 'hood'], ['f-witch', 'dress-witch', 'pointed'], ['f-soldier', 'vest-tactical', 'pouches knee-pads']]) {
  const all = { version: 2, body: k[0], head: W.HEADS[k + '-head'] ? k + '-head' : 'f-suit-head', top: k + '-top', legs: k + '-legs', feet: k + '-feet', colors: {}, acc: {} }, l = check(all), red = check({ ...all, colors: { top: '#a02020' } });
  assert.ok(l.costume); for (const n of wear.split(' ')) assert.ok(l.wear.some(w => w.name === n), n); for (const n of props.split(' ').filter(Boolean)) assert.ok(l.props.some(p => p.name === n), k + ' lacks ' + n); assert.notDeepEqual([red.wear, red.props], [l.wear, l.props], k + ' ignores its colour');
}
// a role keeps its cloth whatever the season
const officer = check(set('m'), { id: 'p1', season: 's', gear: { hat: ['duty', '#1a2338'], chest: ['badge', 'name', 'radio', 'police', ['belt', '#141518']], sleeve: '#17233c' } }); for (const n of ['duty-cap', 'badge', 'name-tag', 'radio', 'police-mark', 'belt']) assert.ok(officer.props.some(p => p.name === n), n);

// The guard changes uniforms with his relief. No glasses or earrings from
// his street profile may clip the hat cords. Both captains keep the beard.
{
  const { uniform } = await import('../public/visit/guards.js');
  for (const index of [0, 1, 7, 13]) {
    const id = 'royal-guard-' + index, chief = index === 0 || index === 7, age = chief ? 41 : 24;
    const profile = { ...archAvatar({ uuid: id, age }, 'kr-office-m', {}), acc: { glasses: ['round', '#b99974'], ear: ['hoops', '#ffd106'] } };
    const gear = { outfit: uniform({ chief, robe: 0xb8151f }) }, worn = W.lookFrom(profile, { id, age, gear });
    assert.deepEqual(worn.hair, { style: 'crop', colour: 0x171418 });
    assert.deepEqual(worn.props.map(p => p.name), chief ? ['beard-ceremonial'] : []);
    const plain = W.lookFrom(profile, { id, age });
    assert.ok(plain.props.some(p => p.name.startsWith('glasses-')));
    assert.deepEqual(worn.face, plain.face);
    assert.ok(Number.isFinite(plain.face.noseOut));
    assert.deepEqual(plain.face, W.lookFrom(profile, { id, age }).face);
    const saved = W.lookFrom({ ...profile, faceCode: plain.code }, { id, age });
    assert.deepEqual(saved.face, faceFor(plain.code, { age, sex: 'm', weight: W.readProfile(profile).bw / 2 }).face);
  }
}

console.log(`people-wardrobe: ${looks} looks from every option, preset, height and street profile, ${(patterned / street * 100).toFixed(1)}% of the street in patterned cloth`);
