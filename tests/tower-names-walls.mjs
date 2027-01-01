// Tower names (public/props-ext/sign-extras.js towerNames) hang only on a wall that is really drawn: the building behind the letters
// must be solid at their bottom edge, at the middle and both ends of the line. A building rebuilt lower, replaced or not yet loaded
// leaves no name in the open sky (judge round 12: KT광화문빌딩East over Gwanghwamun with a 14 m building under an 87.5 m name).
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { wallSolid } from '../public/props-ext/sign-extras.js';

// a box building 20 x 20 m around the origin, top at `top`
const box = top => ({ push: (p, r, y) => Math.abs(p.x) < 10 + r && Math.abs(p.z) < 10 + r && y <= top });
// a name on the +x wall (d = 10), 16 m wide line (hw 8), bottom edge at 60 m
assert.equal(wallSolid(box(80), 0, 0, 1, 0, 10, 8, 60), true, 'tall enough building keeps its name');
assert.equal(wallSolid(box(14.4), 0, 0, 1, 0, 10, 8, 60), false, 'a low building drops the name');
assert.equal(wallSolid({ push: () => null }, 0, 0, 1, 0, 10, 8, 60), false, 'no building drops the name');
// a line wider than the wall it sits on (ends beyond the corners) is dropped too
assert.equal(wallSolid(box(80), 0, 0, 1, 0, 10, 20, 60), false, 'a name past the corners is dropped');
// the runtime build uses the check
const src = fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8');
assert.match(src, /if \(coll\?\.push && !wallSolid\(coll,/, 'towerNames checks the wall before drawing a name');
console.log('tower-names-walls ok');
