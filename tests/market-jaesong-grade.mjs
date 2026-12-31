// The aisle rises 34 cm in two metres, with a smaller cross slope.
import assert from 'node:assert/strict';
import { site } from '../public/markets/jaesong.js';
import { layout } from '../public/markets/port-lane.js';
import { loadTable } from '../public/markets/kit/sheets.js';

await Promise.all(site.sheets.map(loadTable));
const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
const grade = (x,z) => 43 + .17*((x-site.x)*s + (z-site.z)*c) - .036*((x-site.x)*c - (z-site.z)*s);
const open = layout(site, grade, true);
const clearance = b => b.top - grade((b.x0+b.x1)/2, (b.z0+b.z1)/2);
const [, left, island, right, bags, cart] = open.solids;
for (const rack of [left, island, right]) assert.ok(Math.abs(clearance(rack)-1) < .07);
assert.ok(clearance(bags) > .14 && clearance(cart) > .43);
const [guest] = open.visitors;
assert.ok(Math.abs(guest.y - grade(guest.x,guest.z)) < .01);
console.log('Jaesong racks, bags, cart and shopper follow the grade');
