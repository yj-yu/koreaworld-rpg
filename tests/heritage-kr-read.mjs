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
// A name the words cannot place with confidence gets no account of a form (about one site in four), never one of another kind.
assert(sites > 5000 && told / sites > .75, `only ${told} of ${sites} names have an account of their form`);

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

// A word inside a longer word, a place name or a thing of another kind does not choose the account.
const forms = name => reading(name, '없는 종목').slice(0, -1);
for (const [name, ...want] of [
  ['부산 동삼동 패총', '패총'], ['금산 칠백의총'], ['의구총'], ['연천학곡리적석총'],
  ['고창 죽림리 지석묘군', '고인돌'], ['용인 왕산리 지석묘', '고인돌'], ['안동태사묘', '사당'], ['함양 하륜 부조묘', '사당'], ['남원 관왕묘'], ['밀양 박익 벽화묘'],
  ['허준묘', '조선 시대의 무덤'], ['문경새재'], ['충주 계립령로 하늘재'], ['삼척흥전리삼층석탑재', '석탑'], ['옥천 영모재', '이름이 재로 끝나는 집'],
  ['연천 호로고루', '옛 성'], ['장수 호룡보루', '옛 성'], ['보령경찰서망루'], ['공주 고마나루'], ['경주 나정'], ['분황사석정'], ['창원 몽고정'],
  ['담양 송강정', '정자와 누각'], ['취석정', '정자와 누각'], ['영남루', '정자와 누각'], ['공산성쌍수정', '정자와 누각'],
  ['제주 송악산 해안 일제 동굴진지'], ['군산 해망굴'], ['구억리노랑굴'], ['군위 아미타여래삼존 석굴', '여래'], ['제주 김녕굴과 만장굴', '석회암 동굴'],
  ['익산미륵산성', '산성', '옛 성'], ['통영 미륵산 봉수대', '봉수'], ['충주 미륵리 요지', '요지'], ['청주 보살사 오층석탑', '석탑'], ['충주 미륵리 석조여래입상', '여래'],
  ['제주 가마오름 일제 동굴진지'], ['여주이포리옹기가마', '요지'], ['제주연안 연산호 군락'], ['울릉 성인봉 원시림'], ['장성 요월정 원림'], ['성주 경산리 성밖숲', '마을 숲'], ['남해 물건리 방조어부림', '마을 숲'],
  ['연천역 급수탑'], ['신흥리방사탑'], ['함허당득통탑', '승탑'], ['여주 고달사지 원종대사탑비', '탑비', '비석'], ['적상산성 호국사비', '비석'], ['금산위성통신 제1지구국 안테나설비'],
  ['신안 흑산성당', '19세기 말 개항 뒤에 지'], ['수성당'], ['안동 일성당 고택', '조선 시대 양반 집'], ['무량사당간지주', '당간지주'], ['담양 객사리 석당간', '당간지주'],
  ['설악산 공룡능선'], ['태백 장성 오르도비스기 화석산지'], ['의성 제오리 공룡발자국 화석산지', '한국 남해안에'], ['석수동마애종'], ['암치리선각석불좌상', '여래'],
  ['보은 서원리 소나무'], ['동죽서원', '서원'], ['철원충렬사지'], ['귀정사지', '사지'], ['수운교석종'], ['여주 신륵사 보제존자석종', '승탑'],
]) assert.ok(forms(name).length === want.length && want.every((w, i) => forms(name)[i].startsWith(w)), name + ': ' + forms(name).map(t => t.slice(0, 12)));

const markers = new Map([
  ['a', { heritage: '가', x: 0, z: 3, y: 10 }], ['b', { heritage: '나', x: 2, z: 0, y: 10 }],
  ['c', { gate: '입구', x: 0, z: 0, y: 10 }], ['d', { heritage: '다', x: 0, z: 1, y: 30 }],
]);
assert.equal(nearest(markers, 0, 10, 0).key, 'b');
assert.equal(nearest(markers, 0, 10, 9), null);
assert.equal(nearest(null, 0, 0, 0), null);
console.log(`heritage notices: ${told} of ${sites} sites tell of their form, ${FORMS.length} forms, ${index.classes.length} classes`);
