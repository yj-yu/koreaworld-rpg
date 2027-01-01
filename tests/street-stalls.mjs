// Street stalls: what they sell, their three versions, the streets that have them and the food in the hand
//   (public/props-ext/stall-rules.js, stall-models.js, stall-pictures.js, town-stalls.js, public/sites/street-food.js)
// Run: node tests/street-stalls.mjs
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { SELLS, PRICE, BANNER } = await import('../public/props-ext/stall-rules.js');
const { buildStall, design, seller, FORMS, GOODS, LOOK } = await import('../public/props-ext/stall-models.js');
const { CELLS } = await import('../public/props-ext/stall-pictures.js');
const { TOWNS, openAt, stallOf } = await import('../public/props-ext/town-stalls.js');
const { handful } = await import('../public/sites/street-food.js');

// 1. what is sold: a price on the card that is on the list, no price outside street food in Seoul in 2026
for (const [k, [name, icon, items]] of Object.entries(SELLS)) {
  assert.ok(name && icon && PRICE[k] && BANNER[k] && GOODS[k], k);
  for (const [n, won] of items) assert.ok(n && won >= 1000 && won <= 15000 && won % 500 === 0, n);
  if (items.length && k !== 'bung') assert.ok(items.some(i => i[1].toLocaleString('en') + '원' === PRICE[k][1]), 'card of ' + k);
}
for (const s of JSON.stringify([SELLS, PRICE, BANNER])) assert.ok(!/[\u2014\u2013\u00b7]/.test(s));

// 2. the pictures keep to the sheet and do not lie on each other
const boxes = Object.entries(CELLS);
for (const [k, [l, b, r, t]] of boxes) assert.ok(l >= 0 && b >= 0 && r <= 1 && t <= 1 && r > l && t > b, k);
for (const [i, [a, A]] of boxes.entries()) for (const [b, B] of boxes.slice(i + 1)) assert.ok(A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1], a + ' over ' + b);

// 3. the models: triangles within the budget of a big prop, whole numbers, inside their place, every seller behind the counter
const all = [...Object.keys(SELLS).map(k => design(k, 3)), design('tteok', 4, { form: 'booth' }), design('hats', 5, { form: 'booth' }), design('rice', 5, { form: 'wide' }), design('rice', 5, { form: 'wide', shut: 1 }), design('hats', 6, { form: 'canopy' }), design('socks', 7, { form: 'parasol' })];
for (const o of all) {
  const L = [0, 1, 2].map(l => buildStall(o, l)), n = L.map(q => q.triangles), at = `${o.sell} ${o.form}`;
  assert.ok(n[0] <= 6000 && n[1] <= 3000 && n[2] <= 600 && n[0] > n[1] && n[1] > n[2], at + ' ' + n);
  for (const { solid, clear } of L) for (const part of [solid, clear]) {
    assert.ok(part.P.every(Number.isFinite) && part.I.every(i => i < part.n), at);
    for (let i = 0; i < part.n; i++) assert.ok(Math.abs(part.P[i * 3]) < FORMS[o.form][0] / 2 + .6 && Math.abs(part.P[i * 3 + 2]) < FORMS[o.form][1] / 2 + 1.1 && part.P[i * 3 + 1] > -.02 && part.P[i * 3 + 1] < 3.1, `${at} at ${part.P.slice(i * 3, i * 3 + 3)}`);
  }
  const [x, z] = seller(o.form); assert.ok(Math.abs(x) < FORMS[o.form][0] / 2 && z > 0 && z < FORMS[o.form][1] / 2 + .3, at);
}
// the same number gives the same stall, others differ
assert.deepEqual(design('tteok', 9), design('tteok', 9)); assert.ok(new Set(Array.from({ length: 40 }, (_, i) => { const o = design('tteok', i); return o.cloth; })).size >= 5);
// a closed booth shows no goods
const sauce = o => { const c = buildStall(o, 1).solid; let n = 0; for (let i = 0; i < c.n; i++) if (c.C[i * 4 + 3] >> 4 === LOOK.sauce) n++; return n; };
assert.ok(sauce(design('tteok', 4, { form: 'booth' })) > 0); assert.equal(sauce(design('tteok', 4, { form: 'booth', shut: 1 })), 0);

// 4. the streets: as many as counted, long enough for all, food and goods in Hongdae, only food in Noryangjin
const M = 111195, by = id => TOWNS.filter(t => t.id.startsWith(id)), count = id => by(id).reduce((s, t) => s + t.n, 0);
assert.equal(count('hongdae'), 8); assert.equal(count('yeongjung'), 26); assert.equal(count('noryangjin'), 23);
for (const t of TOWNS) {
  let L = 0; for (let i = 1; i < t.line.length; i++) L += Math.hypot((t.line[i][0] - t.line[i - 1][0]) * M, (t.line[i][1] - t.line[i - 1][1]) * M * Math.cos(37.5 / 57.2958));
  assert.ok(L > t.n * t.gap * 1.2, `${t.id}: ${L.toFixed(0)} m`); assert.ok(openAt(t, 13) && !openAt(t, 4));
  for (let i = 0; i < t.n; i++) for (const w of [true, false]) { const o = stallOf(t, i, w); assert.ok(SELLS[o.sell] && FORMS[o.form], t.id + i); assert.ok(w || !['bung', 'hotteok'].includes(o.sell), 'winter food in summer'); }
}
const sold = id => new Set(by(id).flatMap(t => Array.from({ length: t.n }, (_, i) => stallOf(t, i, true).sell)));
assert.ok(sold('hongdae').has('tteok') && sold('hongdae').has('gear')); for (const k of ['gear', 'hats', 'socks']) assert.ok(!sold('noryangjin').has(k));

// 5. the food in the hand gets less with every bite
for (const [k, [, , items]] of Object.entries(SELLS)) for (const [name, , bites, , how] of items) if (bites) {
  const h = handful(k, how, bites, name); assert.equal(h.ends.length, bites + 1, name); assert.equal(h.ends.at(-1), h.I.length);
  for (let i = 1; i < h.ends.length; i++) assert.ok(h.ends[i] > h.ends[i - 1], name); assert.ok(h.P.every(v => Math.abs(v) < .2) && h.I.length / 3 < 900, name);
}
console.log('street-stalls ok', { looks: all.length, stalls: TOWNS.reduce((s, t) => s + t.n, 0) });
