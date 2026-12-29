// 지방 버스 타기 칸(public/journey/bus-ride-core.js, city-discovery.js checkBus, src/traffic/index.js riding 의 노선 차례):
// 광역시 시내버스를 타는 동안 다음 정류장 3곳(정류장 자료 이름을 일반 지명으로 줄임, 남은 거리)과 교통카드 '요금 냄' 도장(탈 때마다 한 번, 돈은 안 뺌)
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const B = await import('../public/journey/bus-ride-core.js');
const { doorOpen } = await import('../public/traffic-ext/bus-doors.js');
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

// Older WebViews can lack both methods. Keep the check synchronous so the
// built-ins are restored before any imports or other tests can run.
{
  const hasOwn = Object.hasOwn, at = Array.prototype.at;
  const city = '강원 강릉시', names = Object.create({ inherited: 'other' });
  names[city] = '강릉';
  const ride = createBusRide({}, names);
  const a = E(100, '시장', 20), b = E(100, '시장', 30);
  const bus = { seq: [a, b], i: 0, e: a, loop: -1,
    calls: new Map([[a, { k: 0, i: 4 }], [b, { k: 1, i: 5 }]]),
    ahead: [{ name: a.sn, d: 20 }, { name: b.sn, d: 130 }] };
  try {
    Object.hasOwn = Array.prototype.at = undefined;
    assert.equal(ride.step(bus, 'inherited').boarded, false);
    assert.equal(ride.step(bus, city).boarded, true);
    assert.equal(ride.step(bus, city).boarded, false);
    assert.equal(ride.taps(city), 1);
    assert.deepEqual(nextStops(bus, 3, true).map(s => s.edge), [a, b]);
    assert.equal(ride.step(null, city).ride, null);
  } finally {
    Object.hasOwn = hasOwn;
    Array.prototype.at = at;
  }
}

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
const keys = new Set();
globalThis.addEventListener = (k,f) => { if (k === 'keydown') keys.add(f); };
globalThis.removeEventListener = (k,f) => { if (k === 'keydown') keys.delete(f); };
const [bx, bz] = toXZ(35.1577, 129.0596);
let riding = null;
const G = { st: { pos: { x: bx, z: bz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { get riding() { return riding; }, agents: [] } };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const messages = [];
const cd = createCityDiscovery({ toast: s => messages.push(s), toXZ, G, reward: () => {}, teleport: () => {} });
const box = els.find(e => e.id === 'journey-bus');
assert.ok(box);
assert.equal(cd.checkBus(bx, bz), null); assert.ok(!box.cl.has('on'));
riding = { lineNo: '추정 12', showNo: '12', showName: '서면 ~ 시청', ...r(e0, 10) };
const before = new Set(keys);
const c = cd.checkBus(bx, bz);
assert.ok(box.cl.has('on') && box.innerHTML.includes('🚌 12번 시내버스') && box.innerHTML.includes('<span>서면역</span> <small>30m</small>') && box.innerHTML.includes('💳 교통카드 찍음 1,500원'), box.innerHTML);
assert.equal(c.stops.length, 3);
const saved = () => JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"busFare"'))));
assert.equal(saved().busFare.부산, 1);
riding = { ...riding, ...r(e2, 70) }; cd.checkBus(bx, bz);
assert.ok(box.innerHTML.includes('<span>범내골시장</span>') && !box.innerHTML.includes('<span>부산진구청</span>'), 'moves on as the bus passes stops');
assert.equal(saved().busFare.부산, 1, 'one tap per ride');
// Exercise the actual card and its temporary shortcut. B still alights.
const button = { click() { this.onclick(); } };
box.querySelector = s => s === 'button' ? button : null;
let taps = 0;
G.npc = {busSeat:{ name:'A <B>', offer() { taps++; G.npc.busSeat = {name:this.name}; return true; } }};
cd.checkBus(bx,bz);
assert.ok(box.innerHTML.includes('A &lt;B&gt;') && box.innerHTML.includes('Shift+B'));
const press = [...keys].find(f => !before.has(f));
const key = { code:'KeyB',shiftKey:true, preventDefault() {} };
const claimed = e => [...globalThis.__keyClaims].some(fn => fn(e));
assert.ok(claimed(key) && !claimed({...key,shiftKey:false}));
press({...key,repeat:true});
press({...key,ctrlKey:true});
document.activeElement = {tagName:'INPUT'};
press(key);
document.activeElement = null;
assert.equal(taps,0);
press(key);
assert.equal(taps,1);
assert.ok(box.innerHTML.includes('고마워요') && !box.innerHTML.includes('<button'));
assert.equal(saved().busFare.부산,1);
press(key);
assert.equal(taps,1);
delete G.npc;
// 노선 차례가 없는 버스(서울식 노선 등): 정류장 정보 없음 한 줄
riding = { ...riding, seq: null }; cd.checkBus(bx, bz); assert.ok(box.innerHTML.includes('노선 정류장 정보 없음'));
// 알림 끔이면 숨김, 내리면 숨김
cd.setToastLevel('off'); cd.checkBus(bx, bz); assert.ok(!box.cl.has('on'));
cd.setToastLevel('quiet'); cd.checkBus(bx, bz); assert.ok(box.cl.has('on'), 'a ride guide, not an automatic notice: kept at quiet');
riding = null; cd.checkBus(bx, bz); assert.ok(!box.cl.has('on'));
assert.ok(!keys.has(press) && !claimed(key),'alighting releases the key');
assert.equal(box.innerHTML,'');
// 서울에서는 없음
riding = { showNo: '472', ...r(e0, 10) }; assert.equal(cd.checkBus(0, 0), null);

// Travel through provincial discovery circles and the gaps between them.
// Snapshots and route labels may change while the actual boarding stays put.
{
  const city = cd.core.cities.find(c => c.id === '강원 강릉시');
  const next = cd.core.cities.find(c => c.id === '강원 동해시');
  const a = city.regions[0], b = next.regions[0];
  const original = G.traffic;
  const trip = {};
  G.traffic = { get riding() { return riding; }, busTrip: trip };
  riding = { ...r(e0, 10), showNo: '12', showName: '시청' };
  assert.equal(cd.checkBus(a.x, a.z).stops.length, 3);
  assert.equal(saved().busFare[city.id], 1);
  const first = cd.busRide.ride;
  riding = { ...riding };
  assert.equal(cd.checkBus(b.x, b.z).city, city.id);
  assert.equal(cd.busRide.ride, first);
  assert.equal(cd.checkBus(-900000, -900000).city, city.id);
  riding = { ...riding, showNo: '12-1' };
  cd.checkBus(a.x, a.z);
  assert.ok(box.innerHTML.includes('12-1'));
  assert.equal(cd.busRide.ride.t, first.t);
  assert.equal(saved().busFare[city.id], 1);
  assert.equal(saved().busFare[next.id], undefined);
  // Change buses between polls, without an intervening walking frame.
  G.traffic.busTrip = {};
  cd.checkBus(b.x, b.z);
  assert.equal(saved().busFare[next.id], 1);
  G.traffic.busTrip = {};
  cd.checkBus(b.x, b.z);
  assert.equal(saved().busFare[next.id], 2);
  riding = { ...riding, coach: true };
  assert.equal(cd.checkBus(b.x, b.z), null);
  assert.equal(cd.busRide.ride, null);
  assert.equal(saved().busFare[next.id], 2);
  G.traffic = original;
  riding = null;
  cd.checkBus(b.x, b.z);
}

// Only an explicit choice can alight. Pass the first stop, then change
// the route array and approach the requested kerb with closed doors.
{
  const {createBusSeats} = await import('../public/npc/bus-seat.js');
  const {citizenMemory,canThankForSeat} = await import('../public/npc/citizen-memory.js');
  const bus = {edge:e0,active:true,doorAt:1,spawnN:1,motion:[39,0,5]};
  let trip = {bus,spawn:1}, now = 1000, exits = 0;
  const log = citizenMemory(), seats = createBusSeats({trip:()=>trip,journal:()=>log,self:()=>'',now:()=>now});
  const choices = seq.slice(0,3).map(() => ({click() {this.onclick();}}));
  const distances = choices.map(() => ({textContent:''}));
  box.querySelectorAll = selector => selector === 'button.stop' ? choices : distances;
  G.npc = {get busSeat(){return seats.view();}};
  G.traffic = {get riding(){return riding;}, get busTrip(){return trip;},
    toggleBusRide(){exits++;trip = riding = null;}};
  const arrive = (edge,s,open,route=seq) => {
    bus.edge = edge; bus.motion = [s,0,open ? 6 : 0]; bus.doorAt = open ? ++now : null;
    riding = {showNo:'12',...r(edge,s),seq:route};
    cd.checkBus(bx,bz);
  };
  arrive(e0,39,true);
  seats.board(bus,{uuid:'passenger',displayName:'Rider'});
  cd.checkBus(bx,bz);
  press(key);
  const digit = {...key,code:'Digit2'};
  assert.ok(claimed(digit) && !claimed({...digit,shiftKey:false}));
  assert.ok(box.innerHTML.includes('자동 하차할 곳'));
  const click = choices[0].onclick;
  arrive(e1,10,false);
  assert.equal(choices[0].onclick,click,'a moving bus should not replace a button under a finger');
  assert.equal(distances[0].textContent,'130m');
  choices[0].click();
  assert.ok(box.innerHTML.includes('자동 하차 취소'));
  press(key);
  assert.ok(!box.innerHTML.includes('자동 하차 취소'));
  press(digit);
  cd.setToastLevel('off');
  cd.checkBus(bx,bz);
  assert.ok(!claimed(digit));
  cd.setToastLevel('quiet');
  cd.checkBus(bx,bz);
  assert.ok(!box.innerHTML.includes('자동 하차 취소'),'turning the guide off cancels the selection');
  press(digit);
  assert.match(box.innerHTML, /<b>범내골시장<\/b>/);
  arrive(e2,59,true);
  assert.equal(exits,0);
  assert.equal(log.recall('passenger').seat.guided,undefined);
  arrive(e3,19,false,[...seq]);
  assert.ok(box.innerHTML.includes('짐 챙기세요'));
  assert.equal(exits,0);
  // Door time starts before the panels clear the aisle. The same button
  // rings the bell instead of alighting until the door is half open.
  Object.assign(bus,{ isBus:true, _dw:6.14 });
  Object.assign(G.traffic,{ boarding:{}, busDoor:doorOpen });
  arrive(e3,19,true,[...seq]);
  assert.equal(exits,0,'regional rider must wait for the actual door');
  assert.ok(box.innerHTML.includes('자동 하차 취소'));
  assert.equal(log.recall('passenger').seat.guided,undefined);
  bus.motion[2] = 5.72;
  cd.checkBus(bx,bz);
  delete G.traffic.boarding;
  delete G.traffic.busDoor;
  cd.checkBus(bx,bz);
  assert.equal(exits,1);
  assert.ok(!claimed(digit) && !box.cl.has('on'));
  const reloaded = citizenMemory(JSON.parse(JSON.stringify(log.snapshot())));
  const seat = reloaded.recall('passenger').seat;
  assert.ok(seat.guided && canThankForSeat(seat,now+31000));
  assert.equal(reloaded.recall('other'),undefined);
  assert.ok(reloaded.apply({type:'thankSeat',id:'passenger',at:now+31000}).guided);
  assert.equal(reloaded.apply({type:'guideSeat',id:'passenger',ref:seat.at,at:now+32000}),null);
  assert.ok(!reloaded.apply({type:'seat',id:'passenger',at:now+33000}).guided);
  assert.equal(reloaded.apply({type:'guideSeat',id:'passenger',ref:seat.at,at:now+34000}),null);

  // A real door earlier in the trip ends the personal offer. Preserve
  // the choice, but the reminder cannot earn somebody else's gratitude.
  for (const mode of ['early','cancel','reroute','together','none']) {
    trip = {bus,spawn:1};
    const p = {uuid:'helper-' + mode,displayName:'Helper'};
    arrive(e0,39,true);
    seats.board(bus,p);
    cd.checkBus(bx,bz); press(key);
    arrive(e1,10,false);
    const stale = choices[1].onclick;
    if (mode !== 'none') press(digit);
    arrive(e2,59,true);
    seats.alight(bus,{uuid:'stranger'});
    seats.alight({...bus},p);
    assert.equal(seats.view().left,false);
    if (mode !== 'together') seats.alight(bus,p);
    cd.checkBus(bx,bz);
    if (mode === 'none') {
      stale();
      assert.ok(!claimed(digit) && !box.innerHTML.includes('자동 하차 취소'));
    } else if (mode !== 'together') {
      assert.ok(box.innerHTML.includes('하차 알림') && !box.innerHTML.includes('Helper'));
      if (mode === 'cancel') {
        press(key);
        assert.ok(!box.innerHTML.includes('자동 하차 취소') && !claimed(digit));
      } else if (mode === 'reroute') {
        arrive(e2,59,true,seq.map(e => e === e3 ? {...e} : e));
        assert.ok(!box.innerHTML.includes('Helper') && !box.innerHTML.includes('자동 하차 취소'));
        assert.equal(messages.at(-1),'정류장이 바뀌어 자동 하차를 취소했어요.');
      }
    }
    const beforeExit = exits;
    arrive(e3,19,false);
    if (mode === 'early') assert.ok(box.innerHTML.includes('곧 내릴 곳이에요'));
    if (mode === 'together') {
      bus.edge = e3; bus.motion = [19,0,6]; bus.doorAt = ++now;
      seats.alight(bus,p); // rider is already outside when the UI polls
      cd.checkBus(bx,bz);
    } else arrive(e3,19,true);
    assert.equal(exits - beforeExit, +(mode === 'early' || mode === 'together'));
    if (mode === 'early') assert.equal(messages.at(-1),'범내골시장에 도착했어요.');
    assert.equal(!!log.recall(p.uuid).seat.guided, mode === 'together');
    trip = riding = null; cd.checkBus(bx,bz);
  }

  // A new physical stop with an identical public name cannot inherit a request.
  const s = nextStops(r(e0,39),3,true)[0];
  const twin = {...e2};
  bus.edge = twin;
  const changed = {seq:[twin],i:0,e:twin,s:59};
  const state = () => B.dropState(s,changed,{bus,spawn:1},nextStops(changed,3,true));
  assert.equal(state(),'lost');
  // A streaming rebuild keeps the same kerb but changes edge objects.
  const pts = [15,10, 30,10, 100,10];
  const retired = {...s.edge,kr:1,dead:1,pts,w:12,c:2};
  const rebuilt = {...retired,dead:0,pts:pts.slice()};
  const check = e => B.dropState({...s,edge:retired}, {seq:[e],e,s:s.at},
    {bus:{...bus,edge:e,doorAt:123,motion:[s.at,0,5]},spawn:1}, []);
  assert.equal(check(rebuilt),'open');
  for (const diff of [{pts:pts.slice().reverse()},{pts:[15,10,31,10,100,10]},
    {w:10},{sn:'다른 정류장'},{stopS:s.at+1},{dead:1},{kr:0}]) {
    assert.equal(check({...rebuilt,...diff}),'lost');
  }
  assert.equal(B.dropState({...s,edge:retired},changed,{bus,spawn:1},[{edge:rebuilt,d:95}]),'waiting');
  changed.seq = [e2]; bus.edge = changed.e = e2;
  bus.spawnN++;
  assert.equal(state(),'lost');
}

// Seoul has no fixed route array. The same passenger can offer the next
// physical door opening, with no fare stamp and no invented destination.
{
  const {createBusSeats} = await import('../public/npc/bus-seat.js');
  const {citizenMemory} = await import('../public/npc/citizen-memory.js');
  const log = citizenMemory();
  const bus = {edge:e0,active:true,doorAt:10,spawnN:1,motion:[39,0,9]};
  let trip, exits = 0, now = 1000;
  const seats = createBusSeats({trip:()=>trip,journal:()=>log,self:()=>'',now:()=>++now});
  G.npc = {get busSeat(){return seats.view();}};
  G.traffic = {get riding(){return riding;}, get busTrip(){return trip;},
    toggleBusRide(){exits++;trip=riding=null;}};
  box.querySelector = () => button;
  box.querySelectorAll = sel => sel === 'button.stop' ? [button] : [];
  const digit = {...key,code:'Digit1'};
  const start = id => {
    trip={bus,spawn:bus.spawnN,stops:0};
    riding={showNo:'143',e:e0,s:39,seq:null};
    bus.edge=e0; bus.motion=[39,0,9]; bus.doorAt++;
    seats.board(bus,{uuid:id,displayName:'Rider'});
    cd.checkBus(0,0);
    assert.ok(box.innerHTML.includes('자리 양보하기'));
    assert.ok(!box.innerHTML.includes('교통카드'));
    press(key);
    assert.ok(box.innerHTML.includes('다음 정류장에서 자동 하차'));
    assert.ok(claimed(digit) && !claimed({...digit,code:'Digit2'}));
    press(digit);
    assert.ok(box.innerHTML.includes('자동 하차 취소'));
  };
  G.st.pos = {x:0,z:0};
  start('cancel');
  press(key);
  trip.stops++;bus.doorAt++;
  cd.checkBus(0,0);
  assert.equal(exits,0);
  assert.equal(log.recall('cancel').seat.guided,undefined);
  start('missed');
  trip.stops+=2;bus.doorAt++;
  cd.checkBus(0,0);
  assert.equal(exits,0,'never transfer a request to a later door call');
  start('transfer');
  trip={bus,spawn:bus.spawnN,stops:1};
  cd.checkBus(0,0);
  assert.equal(exits,0);
  Object.assign(bus,{isBus:true, _dw:10});
  Object.assign(G.traffic,{boarding:{},busDoor:doorOpen});
  start('cancel-opening');
  trip.stops++;bus.doorAt++;
  bus.motion[2]=9.9;
  cd.checkBus(0,0);
  press(key);
  bus.motion[2]=9.5;
  cd.checkBus(0,0);
  assert.equal(exits,0,'the rider can still cancel as the doors open');
  assert.equal(log.recall('cancel-opening').seat.guided,undefined);
  start('seoul');
  bus.motion[2]=0;bus.motion[1]=5;
  cd.checkBus(0,0);
  assert.equal(exits,0,'no timer or braking alone can drop the player');
  trip.stops++;bus.doorAt++;
  bus.edge=e2;bus.motion=[59,0,10];riding.e=e2;riding.s=59;
  for (const elapsed of [0,.133,.349]) {
    bus.motion[2]=10-elapsed;
    cd.checkBus(0,0);
    assert.equal(exits,0,'do not ring for another stop during the opening stroke');
    assert.ok(box.innerHTML.includes('자동 하차 취소'));
    assert.equal(log.recall('seoul').seat.guided,undefined);
  }
  bus.motion[2]=9.64;
  cd.checkBus(0,0);cd.checkBus(0,0);
  assert.equal(exits,1);
  assert.ok(log.recall('seoul').seat.guided);
  assert.equal(log.recall('transfer').seat.guided,undefined);
  assert.equal(saved().busFare.서울,undefined);
  assert.ok(!box.cl.has('on')&&!claimed(digit));
}

// 5. 연결 고정: 0.5 s 폴, traffic.riding 이 노선 차례를 넘김
const cdSrc = rd('public/journey/city-discovery.js'), tr = rd('src/traffic/index.js');
assert.ok(cdSrc.includes('safe.checkHaggle(G.st.pos.x, G.st.pos.z); safe.checkBus(G.st.pos.x, G.st.pos.z); safe.checkLegend('));
assert.ok(tr.includes('seq: r?.seq || (w ? [] : null), calls: r?.real ? r.stop : null, ahead: w, i: a.kri, e: a.edge, s: a.motion[0], loop: r?.loop ?? 0 }'));
// 영어
const en = JSON.parse(rd('public/i18n/en.json'));
for (const k of ['🚌 {0}번 시내버스', '다음 정류장', '노선 정류장 정보 없음', '💳 교통카드 찍음 {0}원', '정류장', ...B.STOP_KIND.map(x => x[1])]) assert.ok(en[k] && !/[가-힣]/.test(en[k]), k);
for (const s of [rd('public/journey/bus-ride-core.js'), cdSrc, tr]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

console.log(`[PASS] bus ride card: next ${NEXT_N} stops along the planned route order (passed stops dropped, loop and lasso wrap, distances), generic names from the stop data (${named}/${n} real stops reduce to a place name, no shop-like words); one transit card tap per ride (transfers tap again, ${BUS_FARE.toLocaleString()} won game fare, no money taken, saved per city); live in the 0.5 s poll, follows the bus past stops, hidden when notices are off and after alighting, Seoul seat and next-door help without a regional fare stamp`);
process.exit(0);
