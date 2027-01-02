// 17차 비평, 사용자 규칙 (2026-12-19): 영어 화면에는 한국어가 뜨지 않거나, 뜨더라도 영어 뒤 괄호 안에만 ('Insudang Pharmacy (인수당약국)').
// 실제 자료(가게, 버스 정류장, 따릉이 대여소, 교차로, 커뮤니티 명소)에서 이름 200개를 골라 public/i18n/i18n.js의
// __i18n.name(목록 이름)과 __i18n.tr(마지막 수단 포함)을 돌리고, 결과에 괄호 밖 한글이 없는지 본다. 브라우저 없이 몇 초.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url);
const J = f => JSON.parse(fs.readFileSync(new URL(f, root), 'utf8'));
const dict = J('public/i18n/en.json'), win = { __i18nStrict: false };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: async () => ({ ok: true, json: async () => dict }) });
vm.runInContext(fs.readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
const I = win.__i18n;
const HAN = /[가-힣]/;
// 괄호 밖에 한글이 없고, 한글이 있다면 괄호 앞에 라틴 글자가 있어야 한다
const ok = s => { const out = String(s).replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ''); return !HAN.test(out) && (!HAN.test(s) || /[A-Za-z]{2,}/.test(out)); };
// 결정적 고르기: 고른 간격으로 n개
const pick = (a, n) => { const u = [...new Set(a.filter(x => typeof x === 'string' && HAN.test(x)))]; if (u.length <= n) return u; const s = u.length / n; return Array.from({ length: n }, (_, i) => u[Math.floor(i * s)]); };

// 가게 (상가정보 청크): 음식(0)과 생활(4)
const sh = [];
const sfiles = fs.readdirSync(new URL('public/chunks/', root)).filter(f => /^s_-?\d+_-?\d+\.json$/.test(f)).sort();
for (const f of sfiles.filter((_, i) => i % 40 === 0)) for (const r of J('public/chunks/' + f)) if (r[4] && r[4] !== '업소명없음') sh.push(r[4]);
// 버스 정류장 (OSM 타일)
const bus = [];
for (const f of fs.readdirSync(new URL('public/busb/', root)).sort().filter((_, i) => i % 4 === 0)) { const o = J('public/busb/' + f); for (const c in o) for (const s of o[c]) bus.push(s[2]); }
// 따릉이 대여소와 정류소 (seoul-transit-points.bin, 이름 줄)
const bin = fs.readFileSync(new URL('public/data/seoul-transit-points.bin', root)), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
const count = dv.getUint32(8, true), nb = dv.getUint32(12, true), oN = 16 + count * 4 + count + (count & 1), oS = oN + count * 2;
const bike = new TextDecoder().decode(bin.subarray(oS, oS + nb)).split('\n');
// 교차로, 커뮤니티 명소
const ix = J('public/data/intersections.json').rows.map(r => r[0]);
const com = J('public/data/community.json').places.flatMap(p => [p.n, p.sign, p.reg]);

const sample = [
  ...pick(sh, 60).map(n => [n, 'shop']),
  ...pick(bus, 45).map(n => [n, 'place']),
  ...pick(bike, 45).map(n => [n, 'place']),
  ...pick(ix, 35).map(n => [n, 'place']),
  ...pick(com, 15).map(n => [n, 'place']),
];
assert.ok(sample.length >= 190, 'sample too small: ' + sample.length);
const bad = [];
for (const [n, k] of sample) {
  const a = I.name(n, k), b = I.tr(n);
  if (!ok(a)) bad.push(`${k} ${n} => ${a}`);
  if (!ok(b)) bad.push(`tr ${n} => ${b}`);
}
assert.deepEqual(bad, [], 'Hangul outside parentheses: ' + bad.slice(0, 12).join(' | '));

// 비평에 나온 것: 상표 사전, 위치 말(앞, 옆, 방향), 붙은 문구
assert.equal(I.name('빽다방', 'shop'), 'Paik’s Coffee');
assert.equal(I.name('메가엠지씨커피', 'shop'), 'Mega MGC Coffee');
assert.match(I.name('인수당약국', 'place'), /Pharmacy \(인수당약국\)$/);
assert.equal(I.name('종로6가역 버스정류장(동대문 방향)', 'place'), 'Jongno 6-ga Station bus stop (toward Dongdaemun)');
assert.equal(I.name('종로꽃시장 입구 옆', 'place'), 'Next to Jongno Flower Market Entrance');
assert.match(I.name('맥스타일 앞', 'place'), /^In front of .+ \(맥스타일 앞\)$/);
// Bus stops at a transfer centre, a numbered platform or the centre lane read 'Beoshwanseungsenteo(3Beonseunggangjang)' and '(Jung)'.
assert.equal(I.name('서울역버스환승센터(3번승강장)', 'place'), 'Seoul Station Bus Transfer Center, Platform 3');
assert.equal(I.name('서울역버스환승센터(6번승강장)(중)', 'place'), 'Seoul Station Bus Transfer Center, Platform 6, center lane');
assert.equal(I.name('당산역광역환승센터(2번승강장)', 'place'), 'Dangsan Station Regional Transfer Center, Platform 2');
assert.equal(I.name('복정역환승센터1번승강장', 'place'), 'Bokjeong Station Transfer Center, Platform 1');
assert.equal(I.name('영천시장(중)', 'place'), 'Yeongcheon Market, center lane');
// A finished label is page text next and is read once more: the original in the brackets has to stay as it is
// ('Singyo-dong (Singyo-dong)', 'Gangbuk Seongsim Hospital (Gangbukseongsim Hospital)').
for (const n of ['신교동', '강북성심병원', '서대문역사거리.적십자병원', '성수역(스마트도서관)', '이대부고(봉원동입구)', ...pick(bus, 300)]) {
  const label = I.name(n, 'place');
  assert.equal(I.tr(label), label, 'label of ' + n + ' read twice');
  assert.equal(I.tr(label + ' '), label + ' ');
}
assert.equal(I.tr('1일 전'), '1d ago');
assert.equal(I.tr('⛅ 구름많음'), '⛅ Mostly cloudy');
assert.ok(ok(I.tr('Gangnam Station ,테헤란로')));
// 18차 비평: 반만 옮긴 이름 ('Ap Junction', '11Gugan', 'Sanggo', 'Gyeongbokgogyo', 'Jeongbo', 'Junggae', 'Beondong D')
for (const [ko, k, en] of [
  ['청운초등학교앞 삼거리', 'place', 'Cheongun Elementary School Junction'],
  ['한양도성 성곽 11구간', 'place', 'Seoul City Wall section 11'],
  ['경기상고', 'place', 'Gyeonggi Commercial High School'],
  ['경복고교', 'place', 'Gyeongbok High School'],
  ['강북문화정보도서관', 'place', 'Gangbuk Culture Information Library'],
  ['경복궁부동산중개사무소', 'shop', 'Gyeongbokgung Real Estate Agency'],
  ['경복궁부동산중개사무소', 'place', 'Gyeongbokgung Real Estate Agency'],
  ['한국맥도날드 서울번동D', 'shop', 'Korea McDonald’s Seoul Beon-dong'],
  ['신의주찹쌀순대 쭈꾸미', 'shop', 'Sinuiju Chapssal Sundae Jjukkumi'],
]) assert.equal(k === 'shop' ? I.shop(ko) : I.place(ko), en, ko);
// 흔한 말만 남은 조각은 로마자로 읽지 않는다 ('쉬는 중'이 'Swineun Jung'), 다 빠지면 원문 괄호 앞에 로마자를 둔다
assert.doesNotMatch(I.tr('🍙 쉬는 중'), /Swineun|Jung/);
assert.ok(ok(I.tr('수다 떨기 좋은')));
// 24차 비평: 틀 글을 먼저 옮기고 자리를 채우는 곳(장면 카드 '선택지 {n}개')이 'Seontaekji {n}Gae'로 읽혔다
assert.equal(I.tr('선택지 {n}개'), '{n} choices');
assert.equal(I.tr('선택지 3개'), '3 choices');
console.log('i18n-names-en ok:', sample.length, 'names');
// 25차 비평: 폰 얼굴 칸의 성 한 글자 '구'가 'District', '김'이 'Gim (김)'으로 이름 로마자(Kim)와 달랐다.
//   phone.js face는 영어면 __i18n.person(이름)의 첫 글자를 쓴다: 그 첫 글자가 이름 로마자의 첫 글자와 같아야 한다
for (const ko of ['구민지', '김성헌', '이정자', '최유진', '박현']) {
  const en = I.person(ko);
  assert.ok(/^[A-Z][a-z]+ [A-Z]/.test(en) && !HAN.test(en), ko + ' => ' + en);
  assert.notEqual(en[0], 'D', ko + ' must not read as District');
}
assert.equal(I.person('김성헌')[0], 'K');
assert.match(I.person('구민지'), /^(?:Koo|Gu|Ku) Minji$/);
// 번호 없는 운행 버스 (phone.json liveBusAny): 'Bus (운행 중인 번 버스)' 대신
assert.equal(I.tr('🚌 운행 중인 버스'), '🚌 Bus in service');
assert.equal(I.tr('🚌 운행 중인 5528번 버스'), '🚌 Bus 5528 in service');
// 28차 비평: 서울 밖 장소판이 'Sujin 1-dong, ... (수진1동 수정구 성남시 경기)'로 두 배 길고, 폰 날씨 줄 뒤 '(평년 추정)'이 옮겨지지 않고,
//   목격담 소식이 'Choryang2Dong (동)'이었다. 서울처럼 괄호 없이, 소식의 동은 장소판과 글자까지 같게, 날씨는 '(seasonal estimate)'
{
  const { headline } = await import('../public/god/sighting.js');
  for (const [ko, en] of [['수진1동, 수정구, 성남시, 경기', 'Sujin 1-dong, Sujeong-gu, Seongnam-si, Gyeonggi'], ['초량2동, 동구, 부산', 'Choryang 2-dong, Dong-gu, Busan'],
    ['은행동, 중구, 대전', 'Eunhaeng-dong, Jung-gu, Daejeon'], ['풍남동, 완산구, 전주시, 전북', 'Pungnam-dong, Wansan-gu, Jeonju-si, Jeonbuk']]) {
    assert.equal(I.tr(ko), en, ko);
    const dong = ko.split(', ')[0], news = I.tr(headline(dong, 7));
    assert.ok(news.includes(en.split(', ')[0]) && ok(news) && !/\(/.test(news), 'sighting ' + news);
    assert.equal(I.tr(dong), en.split(', ')[0], 'drive line dong ' + dong);
  }
  assert.equal(I.tr('(평년 추정)'), '(seasonal estimate)');
  assert.equal(I.tr('☀️ 10:29 초량2동, 동구, 부산'), '☀️ 10:29 Choryang 2-dong, Dong-gu, Busan'); // 친구 창 아래 줄 (시각 앞)
  // 전국 행정동 장소판 글(public/data/kr-dong-points.json, kr-dongs.js place와 같은 순서) 모두 괄호 한국어 없이 영어만
  const kd = J('public/data/kr-dong-points.json'), left = [];
  for (const s of kd.names) { const [si, gu, dong] = s.split('|'), pl = [dong, ...gu.split(' ').reverse(), kd.sido[+si]].join(', '), e = I.tr(pl); if (HAN.test(e) || /\(/.test(e)) left.push(pl + ' => ' + e); }
  assert.deepEqual(left.slice(0, 8), [], left.length + ' dong labels keep Korean');
  // 좁은 폰 운전 줄과 큰 창 머리는 잘릴 때 괄호부터 뺀다 (괄호가 열린 채 남지 않게)
  assert.match(fs.readFileSync(new URL('src/main.js', root), 'utf8'), /const unclip = s =>/);
  assert.match(fs.readFileSync(new URL('public/ui/screens.js', root), 'utf8'), /e\.scrollWidth > e\.clientWidth \+ 1 && \/ \\\(\[\^\(\)\]\*\\\)\$\/\.test/);
  assert.equal(I.tr('광화문,경복궁'), 'Gwanghwamun, Gyeongbokgung Palace'); // 검색, 홈 위젯 이름의 쉼표 뒤 빈칸
  console.log('i18n-names-en regional places ok:', kd.names.length, 'dong labels');
}
// 29차 비평: 폰 날씨 'Gureummaneum 8° (구름많음)', 지도 'Sillak Children Gongwon', 'Haengbokhan Sogong Won', 'World Keomno',
//   검색 'KTX Gyeongbuseon (🚄 KTX 경부선)', 'Busan Dong-gu Busan Station (부산 동구 부산역)', 같은 가게가 'Beuresbrueos (브레스브루어스)'와 'Beures Brew Eoseu'
{
  for (const [ko, en] of [['구름많음', 'Mostly cloudy'], ['맑음', 'Clear'], ['흐림', 'Cloudy'], ['안개', 'Fog'], ['비', 'Rain'], ['눈', 'Snow'], ['⛅ 구름많음', '⛅ Mostly cloudy']]) assert.equal(I.tr(ko), en, ko);
  // 폰 홈은 하늘 말과 온도를 따로 옮긴다 (한 글 마디면 '⛅ 구름많음 8°'가 이름 읽기로 샌다)
  assert.match(fs.readFileSync(new URL('public/phone/phone.js', root), 'utf8'), /<b><span>\$\{esc\(sky\)\}<\/span> \$\{weather\}<\/b>/);
  for (const [ko, en] of [['신락어린이공원', /^Sillak Children's Park/], ['행복한소공원', /^Haengbokhan Pocket Park/], ['월드컵로', /^World Cup-ro$/], ['세종대로', /^Sejong-daero$/],
    ['주교7호어린이공원', /^Jugyo 7 Children's Park/], ['미사소공원1', /^Misa Pocket Park 1/], ['서울특별시립어린이병원', /^Seoul Metropolitan/]]) assert.match(I.place(ko), en, ko);
  // 큰 지도 이름표(public/data/seoul-labels.json) 전부: 종류 말 로마자 없이
  const labels = [...new Set(J('public/data/seoul-labels.json').map(r => r[1]))], half = labels.map(n => [n, I.place(n)]).filter(([, e]) => /Gongwon|Sogong(?!-ro)|Keomno|Teukbyeol/.test(e));
  assert.deepEqual(half.slice(0, 8), [], half.length + ' map labels half romanized');
  // 검색 부제와 주소 순서
  assert.equal(I.name('🚄 KTX 경부선', 'place'), '🚄 KTX Gyeongbu Line');
  assert.equal(I.name('부산 동구 부산역', 'place'), 'Busan Station, Dong-gu, Busan');
  assert.doesNotMatch(I.name('서울 종로구 경복궁', 'place'), /\(/);
  // 가게 이름: 아는 조각이 외래어 가운데 끼인 두 글자뿐이면 지명 읽기와 같게. F 단추(nearby.js caption)는 원래 이름(data-n)으로 같은 읽기
  assert.equal(I.name('브레스브루어스', 'shop'), I.name('브레스브루어스', 'place'));
  assert.doesNotMatch(I.shop('브레스브루어스'), /Brew/);
  assert.equal(I.name('메가엠지씨커피', 'shop'), 'Mega MGC Coffee');
  assert.match(fs.readFileSync(new URL('public/ui/nearby.js', root), 'utf8'), /n\.dataset\?\.n && I\?\.on && I\.name \? I\.name\(n\.dataset\.n/);
  assert.match(fs.readFileSync(new URL('public/interact/city-interact.js', root), 'utf8'), /<span data-ps data-ko data-n="/);
  console.log('i18n-names-en round 29 ok:', labels.length, 'map labels');
}
