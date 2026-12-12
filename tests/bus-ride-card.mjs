// 지방 버스 타기 칸(public/journey/bus-ride-core.js, city-discovery.js checkBus, src/traffic/index.js riding 의 노선 차례):
// 광역시 시내버스를 타는 동안 다음 정류장 3곳(정류장 자료 이름을 일반 지명으로 줄임, 남은 거리)과 교통카드 '요금 냄' 도장(탈 때마다 한 번, 돈은 안 뺌)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const B = await import('../public/journey/bus-ride-core.js');
const { nextStops, stopName, createBusRide, rideCard, NEXT_N, BUS_FARE, BUS_CITIES } = B;

// 1. 다음 정류장: 노선 차례를 따라, 지난 정류장은 빼고, 끝에서는 loop 부터
const E = (L, sn, stopS = -1) => ({ L, sn: sn || '', stopS: sn ? stopS : -1 });
const e0 = E(100, '서면역 앞', 40), e1 = E(80), e2 = E(120, '부산진구청 건너편', 60), e3 = E(50, '범내골시장', 20), e4 = E(200, '전포동 행정복지센터', 100);
const seq = [e0, e1, e2, e3, e4];
const r = (e, s, i = seq.indexOf(e), loop = 0) => ({ seq, i, e, s, loop });
assert.deepEqual(nextStops(r(e0, 10)), [{ name: '서면역', d: 30 }, { name: '부산진구청', d: 90 + 80 + 60 }, { name: '범내골시장', d: 90 + 80 + 120 + 20 }]);
assert.deepEqual(nextStops(r(e0, 39)).map(s => s.name), ['부산진구청', '범내골시장', '전포동'], 'a stop 1 m ahead counts as passed (the bus is at it)');
// 끝 가까이: 남은 것 다음 처음(loop 0)부터 다시
const late = nextStops(r(e4, 150));
assert.deepEqual(late.map(s => s.name), ['서면역', '부산진구청', '범내골시장']);
assert.equal(late[0].d, 50 + 40);
// 올가미(loop 2): 끝 다음 e2 부터
assert.deepEqual(nextStops({ ...r(e4, 150), loop: 2 }).map(s => s.name), ['부산진구청', '범내골시장', '전포동'], 'lasso goes on at loop and reaches this edge stop again');
// 같은 노선에 정류장이 적으면 있는 만큼, 한 바퀴 넘게 되풀이하지 않음
assert.deepEqual(nextStops({ seq: [e1, e3], i: 0, e: e1, s: 0, loop: 0 }).map(s => s.name), ['범내골시장']);
assert.equal(nextStops(r(e0, 0), 2).length, 2); assert.equal(NEXT_N, 3);
// 차례 번호가 어긋나도 지금 가장자리를 찾아 씀, 노선 밖이면 없음
assert.equal(nextStops({ seq, i: 0, e: e2, s: 0, loop: 0 })[0].name, '부산진구청');
for (const bad of [null, {}, { seq: [], e: e0 }, { seq, i: 0, e: E(10), s: 0 }, { seq: null, e: e0 }]) assert.deepEqual(nextStops(bad), []);

// 2. 일반 지명: 위치 말(앞,건너편,입구)과 상호 같은 말은 빼고, 못 줄이면 '정류장'
assert.equal(stopName('서면역 앞'), '서면역'); assert.equal(stopName('범내골시장'), '범내골시장');
assert.equal(stopName('XX마트 앞'), '쇼핑센터'); assert.equal(stopName('XX3단지아파트'), '아파트 단지'); assert.equal(stopName('(주)XX전자'), '공장 지대');
assert.equal(stopName('느티나무'), '정류장'); assert.equal(stopName(''), '정류장');
// 실제 정류장 자료(public/korea/bs_*.json) 이름 모두: 상호 같은 말이 남지 않음, 대부분 지명으로 줄어듦
const BAD = /마트|백화점|호텔|모텔|은행|빌라|오피스텔|주유소|프라자|플라자|푸르지오|래미안|롯데|현대아파트|\(주\)/;
let n = 0, named = 0;
for (const f of readdirSync(new URL('../public/korea/', import.meta.url)).filter(f => /^bs_-?\d+_-?\d+\.json$/.test(f))) {
  for (const st of JSON.parse(rd('public/korea/' + f))) {
    const nm = stopName(st[4]); n++; if (nm !== '정류장') named++;
    // 동,읍,면,리 이름은 상호 같은 글자가 있어도 지명(은행동, 삼성동)
    assert.ok((!BAD.test(nm) || /^[가-힣]{1,4}[동읍면리]$/.test(nm)) && !/(앞|건너편|맞은편|입구)$/.test(nm), `${st[4]} -> ${nm}`);
  }
}
assert.ok(n > 1000 && named / n > .6, `real stops: ${named}/${n} named`);

// 3. 교통카드: 탈 때마다 한 번(같은 노선 계속 타는 동안은 안 찍음), 광역시만, 저장
{
  const sv = { busFare: 'x' }, b = createBusRide(sv), R = { showNo: '12', showName: '서면 ~ 시청 (추정)' };
  assert.deepEqual(sv.busFare, {});
  assert.equal(b.step(R, '부산', 1).boarded, true); assert.equal(b.step(R, '부산', 2).boarded, false);
  assert.equal(b.taps('부산'), 1); assert.equal(b.ride.fare, BUS_FARE);
  assert.equal(b.step({ ...R, showNo: '7' }, '부산', 3).boarded, true, 'a transfer is a new tap');
  assert.equal(b.step(null, '부산', 4).ride, null); assert.equal(b.step(R, '부산', 5).boarded, true, 'boarding again');
  assert.equal(sv.busFare.부산, 3);
  assert.equal(b.step(R, null, 6).boarded, false, 'Seoul or outside metros: nothing');
  assert.equal(b.step(R, '강릉', 7).boarded, false);
  assert.deepEqual(BUS_CITIES, ['부산', '대구', '인천', '광주', '대전', '울산']);
  const c = rideCard(b.step(R, '대구', 8).ride, nextStops(r(e0, 10)), '대구');
  assert.equal(c.title, '🚌 12번 시내버스'); assert.equal(c.stamp, '💳 교통카드 찍음 1,500원'); assert.deepEqual(c.stops.map(s => s.icon), ['🔵', '⚪', '⚪']);
}
assert.equal(JSON.parse(rd('public/data/phone.json')).fare.bus, BUS_FARE, 'same game fare as the phone');

// 4. 게임: 실제 city-discovery 를 riding 이 바뀌는 traffic 으로
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const els = [];
const el = () => { const cl = new Set(), e = { classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle() {}, contains: c => cl.has(c) }, cl, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {} }; els.push(e); return e; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const [bx, bz] = toXZ(35.1577, 129.0596);
let riding = null;
const G = { st: { pos: { x: bx, z: bz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { get riding() { return riding; }, agents: [] } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: () => {}, toXZ, G, reward: () => {}, teleport: () => {} });
const box = els.find(e => e.id === 'journey-bus');
assert.ok(box);
assert.equal(cd.checkBus(bx, bz), null); assert.ok(!box.cl.has('on'));
riding = { lineNo: '추정 12', showNo: '12', showName: '서면 ~ 시청', ...r(e0, 10) };
const c = cd.checkBus(bx, bz);
assert.ok(box.cl.has('on') && box.innerHTML.includes('🚌 12번 시내버스') && box.innerHTML.includes('<span>서면역</span> <small>30m</small>') && box.innerHTML.includes('💳 교통카드 찍음 1,500원'), box.innerHTML);
assert.equal(c.stops.length, 3);
const saved = () => JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"busFare"'))));
assert.equal(saved().busFare.부산, 1);
riding = { ...riding, ...r(e2, 70) }; cd.checkBus(bx, bz);
assert.ok(box.innerHTML.includes('<span>범내골시장</span>') && !box.innerHTML.includes('<span>부산진구청</span>'), 'moves on as the bus passes stops');
assert.equal(saved().busFare.부산, 1, 'one tap per ride');
// 노선 차례가 없는 버스(서울식 노선 등): 정류장 정보 없음 한 줄
riding = { ...riding, seq: null }; cd.checkBus(bx, bz); assert.ok(box.innerHTML.includes('노선 정류장 정보 없음'));
// 알림 끔이면 숨김, 내리면 숨김
cd.setToastLevel('off'); cd.checkBus(bx, bz); assert.ok(!box.cl.has('on'));
cd.setToastLevel('quiet'); cd.checkBus(bx, bz); assert.ok(box.cl.has('on'), 'a ride guide, not an automatic notice: kept at quiet');
riding = null; cd.checkBus(bx, bz); assert.ok(!box.cl.has('on'));
// 서울에서는 없음
riding = { showNo: '472', ...r(e0, 10) }; assert.equal(cd.checkBus(0, 0), null);

// 5. 연결 고정: 0.5 s 폴, traffic.riding 이 노선 차례를 넘김
const cdSrc = rd('public/journey/city-discovery.js'), tr = rd('src/traffic/index.js');
assert.ok(cdSrc.includes('safe.checkHaggle(G.st.pos.x, G.st.pos.z); safe.checkBus(G.st.pos.x, G.st.pos.z); safe.checkLegend('));
assert.ok(tr.includes('seq: r?.seq || null, i: a.kri, e: a.edge, s: a.motion[0], loop: r?.loop | 0 }'));
// 영어
const en = JSON.parse(rd('public/i18n/en.json'));
for (const k of ['🚌 {0}번 시내버스', '다음 정류장', '노선 정류장 정보 없음', '💳 교통카드 찍음 {0}원', '정류장', ...B.STOP_KIND.map(x => x[1])]) assert.ok(en[k] && !/[가-힣]/.test(en[k]), k);
for (const s of [rd('public/journey/bus-ride-core.js'), cdSrc, tr]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

console.log(`[PASS] bus ride card: next ${NEXT_N} stops along the planned route order (passed stops dropped, loop and lasso wrap, distances), generic names from the stop data (${named}/${n} real stops reduce to a place name, no shop-like words); one transit card tap per ride (transfers tap again, ${BUS_FARE.toLocaleString()} won game fare, no money taken, saved per city); live in the 0.5 s poll, follows the bus past stops, hidden when notices are off and after alighting, nothing in Seoul`);
process.exit(0);
