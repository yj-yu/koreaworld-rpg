import assert from 'node:assert/strict';
import fs from 'node:fs';
const ui = fs.readFileSync(new URL('../public/journey/local-heritage/steward.js', import.meta.url), 'utf8');
assert.match(ui, /openStewardship/);
assert.match(ui, /local-heritage-stewardship/);
assert.match(ui, /localStorage/);
assert.match(ui, /보존 현장/);
console.log('local heritage stewardship ui contract: ok');
