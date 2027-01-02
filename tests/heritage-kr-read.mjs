#!/usr/bin/env node
// The notice a visitor reads at a heritage board (public/heritage-kr/read.js, notes.js): every class of the tiles has its account, most names
// get an account of their form, the narrower word wins, every sentence has English, and only a board within reach is offered.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CLASS, FORMS, SOURCE, reading } from '../public/heritage-kr/notes.js';
import { nearest } from '../public/heritage-kr/read.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/data/heritage-kr');
const index = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));

for (const c of index.classes) assert(CLASS[c]?.startsWith(c + ': '), 'no account of the class ' + c);
for (const text of [...Object.values(CLASS), ...FORMS.map(f => f[1]), SOURCE, '국가유산 안내판 읽기', '안내문을 불러오지 못했습니다.']) {
  assert(en[text] && !/[가-힣]/.test(en[text]), 'no English for: ' + text);
  assert(!/[\u2014\u2013\u00B7]/.test(text + en[text]));
}

let sites = 0, told = 0;
for (const key of index.s) for (const row of JSON.parse(fs.readFileSync(path.join(DIR, `s_${key}.json`), 'utf8'))) {
  const lines = reading(row[3], index.classes[row[4]]);
  sites++;
  assert(lines.length >= 2 && lines.length <= 4 && lines[0] === CLASS[index.classes[row[4]]] && lines.at(-1) === SOURCE, row[3]);
  if (lines.length > 2) told++;
}
assert(sites > 5000 && told / sites > .8, `only ${told} of ${sites} names have an account of their form`);

const first = (name, rank = '보물') => reading(name, rank)[1];
assert.match(first('안동 법흥사지 칠층전탑'), /^전탑은/);
assert.match(first('영양 산해리 오층모전석탑'), /^모전석탑은/);
assert.match(first('양주 회암사지 선각왕사비'), /^비석은/);
assert.match(first('여주 고달사지 원종대사탑비'), /^탑비는/);
assert.match(first('여주 고달사지 원종대사탑'), /^승탑은/);
assert.match(first('홍천 괘석리 사사자 삼층석탑'), /^석탑은/);
assert.match(first('강릉 수문리 당간지주'), /^당간지주는/);
assert.match(first('고창 죽림리 지석묘군'), /^고인돌은/);
assert.match(first('함양척화비'), /^척화비는/);
assert.match(first('김해향교'), /^향교는/);
assert.match(first('남한산성', '사적'), /^산성은/);
assert.equal(reading('이름 없는 곳', '없는 종목').length, 1);

const markers = new Map([
  ['a', { heritage: '가', x: 0, z: 3, y: 10 }], ['b', { heritage: '나', x: 2, z: 0, y: 10 }],
  ['c', { gate: '입구', x: 0, z: 0, y: 10 }], ['d', { heritage: '다', x: 0, z: 1, y: 30 }],
]);
assert.equal(nearest(markers, 0, 10, 0).key, 'b');
assert.equal(nearest(markers, 0, 10, 9), null);
assert.equal(nearest(null, 0, 0, 0), null);
console.log(`heritage notices: ${told} of ${sites} sites tell of their form, ${FORMS.length} forms, ${index.classes.length} classes`);
