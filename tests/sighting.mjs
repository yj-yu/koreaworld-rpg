// 목격담 (public/god/sighting.js): 소식 기준, 제목 틀과 영어, 피드 글 자리표시
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shouldPost, headline, NEWS_AT } from '../public/god/sighting.js';

assert.equal(NEWS_AT, 5);
assert.ok(!shouldPost(4, false)); assert.ok(shouldPost(5, false)); assert.ok(!shouldPost(9, true), 'one post per district per day');
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
assert.equal(headline('{0}', '{1}'), '{0} 하늘에 사람이 날아다닌다는 목격담 {1}건');
for (const k of [headline('{0}', '{1}'), '동네 목격담', '사진 {0}장']) assert.ok(en[k], k);
const F = JSON.parse(fs.readFileSync('public/data/phone-feed.json', 'utf8'));
for (const k of ['n', 'ph']) for (const t of F.sg[k]) { assert.ok(en[t], t); for (const v of t.match(/\{(\w+)\}/g) || []) assert.equal(v, '{p}', t); }
console.log('sighting ok');
