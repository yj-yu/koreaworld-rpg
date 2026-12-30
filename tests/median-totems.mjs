// Subway pole signs (bake slot 20, seoul-subway-totem) stay out of medians and junction boxes (scripts/lib/totem-fit.mjs).
// The rule on made-up streets, then the rows that are baked: none stands between two opposite carriageways, and the middle of the
// Jamsil junction, where a pole stood on the asphalt, has none.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { totemFits } from '../scripts/lib/totem-fit.mjs';

// a divided avenue along x: two carriageways 12 m wide, centre lines 9 m either side of z = 0, so a 6 m median
const avenue = [{ c: 1, w: 12, pts: [[-200, -9], [200, -9]] }, { c: 1, w: 12, pts: [[200, 9], [-200, 9]] }];
// the same avenue crossed by another one along z: the four carriageways leave a 6 m box open in the middle
const cross = [...avenue, { c: 1, w: 12, pts: [[-9, -200], [-9, 200]] }, { c: 1, w: 12, pts: [[9, 200], [9, -200]] }];
assert.equal(totemFits(40, 0, avenue), false, 'in the median');
assert.equal(totemFits(40, 1.6, avenue), false, 'in the median, off its middle');
assert.equal(totemFits(40, -16.4, avenue), true, 'on the pavement, 1.4 m from the outer kerb');
assert.equal(totemFits(0, 0, cross), false, 'in the middle of the junction');
assert.equal(totemFits(1.7, -1.6, cross), false, 'in the box between the four carriageways');
assert.equal(totemFits(-16.4, -16.4, cross), true, 'on the street corner');
// a pavement between a main road and a side street leaving it at a right angle, and a strip wider than a median
assert.equal(totemFits(8, -8, [{ c: 1, w: 12, pts: [[-200, 0], [200, 0]] }, { c: 3, w: 6, pts: [[0, -6], [0, -200]] }]), true, 'beside a side street');
assert.equal(totemFits(0, 0, [{ c: 1, w: 12, pts: [[-200, -20], [200, -20]] }, { c: 1, w: 12, pts: [[200, 20], [-200, 20]] }]), true, 'a 28 m strip is not a median');
// lanes and alleys do not make a median
assert.equal(totemFits(0, 0, [{ c: 1, w: 12, pts: [[-200, -9], [200, -9]] }, { c: 5, w: 4, pts: [[200, 5], [-200, 5]] }]), true, 'an alley on the other side');

// the baked rows follow the rule
const out = execFileSync(process.execPath, ['scripts/trim-median-totems.mjs', '--check'], { encoding: 'utf8' });
assert.match(out, /, 0 to take out/, out);
const meta = JSON.parse(fs.readFileSync('public/chunks/bake-meta.json', 'utf8')), slot = meta.names.indexOf('seoul-subway-totem');
assert.equal(slot, 20);
const rows = JSON.parse(fs.readFileSync('public/chunks/bake.json', 'utf8')).filter(r => r[0] === slot);
assert.ok(rows.length > 250, 'most stations keep their pole: ' + rows.length);
// Jamsil: the junction of Olympic-ro and Songpa-daero, world metres of 37.513359, 127.099976
assert.ok(!rows.some(r => Math.hypot(r[1] - 10762.8, r[3] - 5896) < 30), 'no pole in the Jamsil junction');
const tile = JSON.parse(fs.readFileSync('public/chunks/bake_10_5.json', 'utf8'));
assert.ok(!tile.some(r => r[0] === slot && Math.hypot(r[1] - 10762.8, r[3] - 5896) < 30), 'nor in the tile the game loads');
console.log(`median-totems: ${rows.length} baked pole signs, none between two carriageways`);
