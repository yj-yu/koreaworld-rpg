import assert from 'node:assert/strict';
import { checkAccessibility, allowedFormats, accessibilityChecklist } from '../public/journey/local-heritage/interpretation-accessibility.js';
assert.deepEqual(allowedFormats('학생'), ['해설 패널', '촉각 지도']);
assert.equal(checkAccessibility({ audience: '학생', format: '큰 글씨 설명표' }).ok, false);
assert.equal(checkAccessibility({ audience: '학생', format: '촉각 지도' }).ok, true);
assert.equal(accessibilityChecklist({ audience: '', format: '' })[2].done, false);
console.log('local heritage interpretation accessibility: ok');
