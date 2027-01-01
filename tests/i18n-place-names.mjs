// 11차 비평 W2: 영어 장소 이름 (public/i18n/i18n.js __i18n.place, tr). 시민 앵커 이름표, 지하철역, 호텔 이름을 실제 자료에서 모아
// 한글 0, 겹친 역(Station Station), 지구를 구로 읽음, 고속터미널 같은 뜻 있는 역 이름의 로마자, 종류 말만 남은 이름 0건, 역 이름은 #near 와 같음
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
// 시민 앵커 (서울 25개 구, 8개 구가 비평 표본: 성동, 강남, 종로, 마포, 영등포, 용산, 중랑, 광진)
const cits = J('public/data/npc/seoul-citizens.json').citizens;
const labels = new Set();
for (const c of cits) for (const a of Object.values(c.anchors || {})) a?.label && labels.add(a.label);
const eight = /성동|강남|종로|마포|영등포|용산|중랑|광진/;
assert.ok(cits.filter(c => eight.test(c.districtShort)).length >= 40);
// 지하철역 이름표와 비평에 나온 것
const stations = J('public/data/subway-stations.json').stations.map(s => s.name);
for (const s of stations) labels.add(s + '역');
for (const s of ['종로3가역', '여의도 금융업무지구', '서울역역', '고속터미널역', '동대문역사문화공원역', '어린이대공원역', '강남역 사거리', '여의도역', '여의도동', '잠실,송파 상업지구', '성수동 크리에이티브 지구', '관악구 대학동', '대학로']) labels.add(s);
const BAD = /Station Station|Geumyung|eommuji|(?<!-)Sageori(?! Station)|Teomineol|yeoksamunhwa|Eorinidae|^Hotel( \d+)?$|Yeoui-do|Universities-|Seong-dong-gu|Gang-dong-gu/i; // 12차: 대소문자 무시 (역 공식 영문 Mia-sageori Station 은 그대로)
const bad = [];
for (const k of labels) {
  const v = I.place(k);
  if (/[가-힣]/.test(v) || BAD.test(v) || (/-gu$/.test(v) && !/구$/.test(k))) bad.push(k + ' => ' + v);
}
assert.deepEqual(bad, [], 'bad place names: ' + bad.slice(0, 12).join(' | '));
// 역 이름표 = #near 의 역 이름 ('{0}역 {1}m' -> '{0} Stn. {1}m'), 줄기가 같아야 한다
const diff = [];
for (const s of stations) { const a = I.place(s + '역').replace(/ Station$/, ''), b = I.tr(s.replace(/역$/, '') + '역 120m').replace(/ Stn\. 120m$/, ''); /* #near: '{0}역 {1}m' */ if (a !== b) diff.push(`${s}: ${a} / ${b}`); }
assert.deepEqual(diff, [], 'station label differs from #near: ' + diff.slice(0, 8).join(' | '));
assert.equal(I.place('종로3가역'), 'Jongno 3-ga Station');
assert.equal(I.place('고속터미널역'), 'Express Bus Terminal Station');
assert.equal(I.place('서울역역'), 'Seoul Station');
assert.equal(I.place('여의도 금융업무지구'), 'Yeouido financial business district');
assert.equal(I.place('강남역 사거리'), 'Gangnam Station Intersection');
assert.equal(I.place('마포구'), 'Mapo-gu');
assert.equal(I.place('경기도'), 'Gyeonggi-do');
assert.equal(I.place('상업지역'), 'commercial area');
// 택시 줄(건물 이름, 기본 종류 'Building'): 종류 말만 남지 않는다
const TYPES = /^(?:Hotel|Building|Tower|Center|Plaza|Mall|Residences|Officetel|Apartment complex|Office park)(?: \d+)?$/;
const m = J('public/chunks/manifest.json'), names = [...m.namedBuildings.map(b => b[3]), ...m.places.map(p => p.name)];
const bare = names.filter(n => /[가-힣]/.test(n)).map(n => [n, I.place(n, 'Building')]).filter(([, v]) => TYPES.test(v) || /[가-힣]/.test(v));
assert.deepEqual(bare.slice(0, 10), [], 'bare type or Hangul: ' + bare.slice(0, 10).map(x => x.join(' => ')).join(' | '));
// 12차 비평: 성동구, 강동구 로마자, 건물 한 동(아이에프씨동)은 행정동이 아님, 긴 로마자 덩어리(12자 넘는 낱말) 25 % 미만
assert.equal(I.place('성동구'), 'Seongdong-gu');
assert.equal(I.place('강동구'), 'Gangdong-gu');
const ifc = I.place('서울 국제금융 센터 쓰리 아이에프씨동', 'Building');
assert.ok(/IFC/.test(ifc) && !/-dong/i.test(ifc), ifc);
const hn = [...new Set(m.namedBuildings.map(b => b[3]))].filter(n => /[가-힣]/.test(n));
const blob = hn.filter(n => I.place(n, 'Building').split(/\s+/).some(w => w.length >= 12 && /^[A-Za-z0-9]+$/.test(w) && !/Apartment|Residence|International|Department|University|Engineering|Construction|Headquarters|Development/.test(w)));
assert.ok(blob.length / hn.length < .25, `long romanized words in ${(blob.length / hn.length * 100).toFixed(1)}% of building names`);
assert.ok(hn.every(n => !BAD.test(I.place(n, 'Building'))), 'banned pattern in a building name');
// 13차 비평: 외래어 첫 음절에 성씨 규칙(Lee Biseu, Noh Botel), 상표(Sin World), 지점(Kang Namjeom), 본관동이 Sogong-dong, Hospital Hospital, 두 음절 -eu 조각
assert.equal(I.place('이비스 스타일 앰배서더 호텔 용산', 'Building'), 'Ibis Styles Ambassador Hotel Yongsan');
assert.ok(/^Novotel /.test(I.place('노보텔 앰배서더 서울 용산', 'Building')));
assert.equal(I.place('부띠크 모나코', 'Building'), 'Boutique Monaco');
assert.equal(I.place('신세계백화점 강남점', 'Building'), 'Shinsegae Department Store Gangnam branch');
assert.equal(I.place('현대백화점 목동점', 'Building'), 'Hyundai Department Store Mokdong branch');
assert.equal(I.place('코엑스'), 'COEX');
assert.ok(/main building$/.test(I.place('롯데호텔 및 백화점 본관동', 'Building')));
assert.ok(/^Yonsei University/.test(I.place('연세대학교 세브란스빌딩', 'Building')));
const hosp = I.place('강동경희대학교병원 병원동', 'Building');
assert.ok(/Kyung Hee/.test(hosp) && !/Hospital Hospital/.test(hosp), hosp);
const r13 = hn.map(n => I.place(n, 'Building'));
assert.ok(!r13.some(v => /Lee Biseu|Noh Botel|Sin World|Hospital Hospital|Boo Ttikeu/.test(v)), 'r13 banned names');
const euShare = r13.filter(v => /[A-Z][a-z]*eu [A-Z]/.test(v)).length / hn.length;
assert.ok(euShare < .03, `-eu chunk share ${(euShare * 100).toFixed(1)}%`);
// 14차 비평: HUD와 E 안내의 가게 이름 (data-ps, I.shop). 외래어 조각, 'X점' 지점, 'OO네', 슈퍼마켓
const SH = { 미스터브리즈커피: 'Mr. Breeze Coffee', 무인플러스마트: 'Self-service Plus Mart', 프린트카페서울과기대점: 'Print Cafe Seoul Tech Univ. branch', 총각네야채가게장미: 'Chonggak’s Veg Shop Jangmi', 동훈이네과일: 'Donghun’s Fruit', 슈퍼마켓: 'Supermarket', 타코벨: 'Taco Bell', 샌드프레소: 'Sandpresso', 아티제: 'Artisee', 빽다방: 'Paik’s Coffee', '신세계백화점 강남점': 'Shinsegae Department Store Gangnam branch' };
for (const [k, v] of Object.entries(SH)) assert.equal(I.shop(k), v, k);
// 15차 비평: 외래어 가게 이름(벙커, 사이다, 신스, 노마드, 프랑스, 엔제이)과 붙은 이름 안의 별관, 점직영
const SH15 = { 벙커: 'Bunker', 사이다: 'Cider', 신스1982: 'Since 1982', 유목민노마드: 'Nomad', 엔제이푸드: 'NJ Food', 프랑스슈퍼: 'France Super', 라화쿵부: 'Rahwa Kung Fu', 풀뜯는돼지별관: 'Pultteunneundwaeji Annex', 큰집닭강정마들점직영: 'Keunjip Dakgangjeong Madeul branch' };
for (const [k, v] of Object.entries(SH15)) assert.equal(I.shop(k), v, k);
assert.ok(!/[가-힣]/.test(I.shop('본죽엔비빔밥카페역삼특')) && /Bibimbap Cafe Yeoksam$/.test(I.shop('본죽엔비빔밥카페역삼특')), I.shop('본죽엔비빔밥카페역삼특'));
// 역 이름 줄기는 사람 이름이 아니다 (Noh Ryangjin)
assert.equal(I.tr('노량진역 120m'), 'Noryangjin Stn. 120m');
// 직업은 문장 가운데서 소문자
assert.equal(I.tr('소규모 상점 경영자 일, 오늘 안에 끝낼 수 있을까.'), 'Can I finish the small shop owner work today?');
console.log(`[PASS] i18n place names: ${labels.size} anchor and station labels, ${stations.length} stations match #near, ${names.length} taxi place names without a bare type word, long romanized words ${(blob.length / hn.length * 100).toFixed(1)}% of ${hn.length}`);
// 16차 비평: 영어 화면의 길 대화 말풍선이 한국어였다 (public/npc/core.js 가 틀을 한국어 시간대, 장소로 채운 뒤 보였다).
//   socSay 는 틀과 값을 따로 옮긴다. 모든 틀(T.soc.ln) x 화제, 장소, 동네, 시간대 표본에서 한글 0
{
  const { socSay, fmtTpl } = await import('../public/npc/core.js');
  const T = J('public/data/npc/templates.json'), topics = ['', ...Object.values(T.soc.tm).slice(0, 12)], places = ['북서울꿈의숲', '성수동 카페거리', '망원시장', '신림역'], dists = ['강북구', '마포구', '관악'];
  const bad = [];
  let n = 0;
  for (const lv of Object.keys(T.soc.ln)) for (const k of ['t', 'c']) for (const tpl of T.soc.ln[lv][k]) for (let i = 0; i < 4; i++) {
    const args = [topics[(n + i) % topics.length], places[i], dists[i % 3], T.tk[i]], e = { tpl, args, reply: fmtTpl(tpl, args) };
    const r = socSay(e, I); n++;
    if (/[가-힣]/.test(r) || /\{\d\}/.test(r)) bad.push(r);
  }
  assert.deepEqual(bad.slice(0, 5), [], `Hangul in English street chat: ${bad.length}/${n}`);
  assert.equal(socSay({ reply: '안녕' }, { on: false }), '안녕', 'Korean mode keeps the original line');
}
console.log('[PASS] i18n street chat: every social template reads in English with romanized places and English time of day');
// 16차 비평: 택시 줄 'SKrideoseubyu', 가게 Gimgane, Reokki, Tichyeo, Peotin
assert.equal(I.place('SK리더스뷰', 'Building'), 'SK Leaders View');
assert.equal(I.place('디오슈페리움2', 'Building'), 'Dio Superium 2');
assert.equal(I.shop('김가네'), 'Kim’s');
assert.equal(I.shop('럭키하이마트'), 'Lucky Hi Mart');
assert.equal(I.shop('커피티쳐'), 'Coffee Teacher');
assert.equal(I.shop('퍼틴코리아'), 'Fourteen Korea');
// The Korean original in brackets is kept as it is, its exit number too.
assert.equal(I.tr('Yeoksam Tax Office (강남역1번출구.역삼세무서)'), 'Yeoksam Tax Office (강남역1번출구.역삼세무서)');
// 뜻 있는 낱말과 글자가 같은 땅 이름은 뜻으로 읽지 않는다 (신정역 "New Year's Day Station", 남성역 'Male Station', 화성시 'Mars-si')
const { romanizeKo } = await import('../src/road-name-roman.js');
for (const [k, v] of Object.entries({ 신정: 'Sinjeong', 남성: 'Namseong', 토성: 'Toseong', 대화: 'Daehwa', 국수: 'Guksu', 보정: 'Bojeong', 도심: 'Dosim', 구성: 'Guseong', 별내: 'Byeollae', 학여울: 'Hangnyeoul', 센트럴파크: 'Central Park', 인천대공원: 'Incheon Grand Park' })) {
  assert.equal(I.place(k + '역'), v + ' Station');
  assert.equal(I.tr(k + '역 120m'), v + ' Stn. 120m');
}
assert.equal(I.place('학동,증심사입구역'), 'Hakdong, Jeungsimsa Entrance Station');
assert.equal(I.tr('신정'), "New Year's Day"); // 역이 아닌 자리의 낱말 뜻은 그대로
// 전국 시, 군, 구와 읍, 면, 동: 줄기가 도로명과 같은 로마자여야 한다. 사전에 통째로 있는 이름과 번호 동은 뺀다
const adm = new Set(), flat = x => x.toLowerCase().replace(/[^a-z]/g, '');
for (const r of J('public/data/kr-dong-points.json').names) { const [, b, c] = r.split('|'); for (const x of b.split(' ')) adm.add(x); adm.add(c); }
const off = [...adm].filter(k => k !== '신관동' && /^[가-힣]{2,}[시군구읍면동]$/.test(k) && !dict[k] && !flat(I.place(k)).startsWith(flat(romanizeKo(k.slice(0, -1)))));
assert.ok(adm.size > 2500);
assert.deepEqual(off.map(k => k + ' => ' + I.place(k)), [], 'administrative names read as words');
assert.equal(I.place('공주시 신관동'), 'Gongju-si Singwan-dong');
assert.equal(I.place('순천시'), 'Suncheon-si');
assert.equal(I.place('화성'), 'Hwaseong');
assert.equal(I.place('순천역'), 'Suncheon Station');
assert.equal(I.place('신관동'), I.place('신관동', 'Building')); // 시 이름 없이 혼자면 건물 한 동
console.log('[PASS] i18n r16 names: SK Leaders View, Kim’s, Lucky, Teacher, Fourteen');
