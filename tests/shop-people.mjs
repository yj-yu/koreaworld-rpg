// 가게 안 사람들 (public/interact/shop-people.js, interiors.js real 모드):
//   손님과 직원이 거리 시민 명단에서 온 실제 시민인지, 직원은 가게마다 같은 사람인지, 시간대 곡선대로 붐비고 비는지,
//   손님이 들어와 앉고 먹고 계산하고 나가는지, 가까이 가면 말 걸기가 나오는지 본다. 브라우저 없이 three와 가짜 캔버스로 돌린다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { open as openRoom, lend, roomId } from '../public/online/place.js';
import { shopEntry, serviceMenu, pastChairs } from '../public/interact/city-interact.js';

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : t[k] ?? (() => {})), set: (t, k, v) => ((t[k] = v), true) });
const el = () => ({ getContext: () => ctx, style: {}, remove() {}, width: 0, height: 0 });
globalThis.document = { createElement: el, body: { appendChild() {} }, baseURI: 'http://localhost/' };
globalThis.innerWidth = 960; globalThis.innerHeight = 600;
THREE.CanvasTexture.prototype.dispose = () => {};

const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const { buildInterior, LAYER } = await import('../public/interact/interiors.js');
const { shopPeople, shopStaff, shopGrid, seatApproach, partyCanEnter, betweenVisits } = await import('../public/interact/shop-people.js');
const { sharedOrder } = await import('../public/npc/bond-greeting.js');

// 가짜 시민 명단: 나이 고르게, 절반은 지금(12~13시) 점심 일과
const citizens = Array.from({ length: 160 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 8 + (i * 7) % 80, sex: i % 2 ? '남자' : '여자', plan: i % 2 ? [[12, 13, 'lunch_local', 'work']] : [[9, 18, 'work_focus', 'work']] }));
const mkN = () => ({ pool: () => citizens, citizens, guests: [], guestOnly: false, open: false, opened: null, openDrawer(u) { this.opened = u; } });
const board = J.board.food.map(r => [r[0], r[1]]);
function open(sk, hour, name = '석촌 손칼국수', opts = {}) {
  const kind = J.rooms[sk], room = opts.stagedRoom || buildInterior(THREE, kind, name, J.menu[kind], sk, { real: true, board }), N = opts.N || mkN();
  new THREE.Scene().add(room.group);
  const sp = shopPeople({ G: {}, N, room, O: new THREE.Vector3(100, 20, 200), name, kind, sk, J, hourNow: () => hour, T: J.t, fmt: (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''), THREE, LAYER, ...opts });
  return { room, N, sp };
}

// Meeting a cashier at another branch a few steps away should not duplicate a shift.
for (const sk of ['conv', 'cafe', 'food']) {
  const diners = new Map(), teams = new Map(), G = { manifest: { worldId: 'city' }, life: { state: {} } }, N = mkN();
  const door = { x: 112, z: 53, groundFloor: true, signY: 2, clockId: '은하수@112,53' };
  let now = 1e6, room;
  function visit(shop, h = 12.5) {
    const entry = open(sk, h, '은하수', { N, G, shop, stagedRoom: room, low: true, diners, teams, now: () => now });
    const { sp } = entry;
    room = entry.room;
    const roles = N.guests.filter(q => q.duty && q.npc).map(q => q.id);
    const all = N.guests.filter(q => q.npc).map(q => q.id);
    assert.equal(new Set(all).size, all.length);
    if (roles.length) {
      const keeper = sp.crew.keeper;
      assert.ok(keeper.c);
      const here = [];
      sp.near(keeper.x, keeper.z, here);
      assert.ok(here.length);
      N.opened = null;
      here[0].run();
      assert.equal(N.opened, keeper.c.uuid, 'the person I speak to must be the one at this counter');
    }
    const present = new Set();
    sp.reserveStaff(present);
    assert.deepEqual(present, new Set(roles));
    sp.depart(); sp.dispose();
    now += 1000;
    return { roles, all };
  }
  const first = visit(door);
  const saved = teams.values().next().value;
  assert.equal(saved.staff.length, first.roles.length);
  assert.deepEqual(shopStaff(teams, 'city', 12.5, now), new Set(first.roles));
  assert.equal(shopStaff(new Map(teams), 'elsewhere', 12.5, now).size, 0);
  assert.equal(shopStaff(new Map(teams), 'city', 12, now).size, 0);
  assert.ok(saved.staff.every(([id, post]) => first.roles.includes(id) && typeof post === 'string'));
  assert.ok(first.roles.length);
  // If only the first team's IDs are loaded there is no second team to borrow.
  N.pool = () => citizens.filter(c => first.roles.includes(c.uuid));
  const sparse = visit({ ...door, x: 190, clockId: '은하수@190,53' });
  assert.deepEqual(sparse.all, []);
  N.pool = () => citizens;
  const next = visit({ ...door, x: 190, clockId: '은하수@190,53' });
  assert.ok(next.roles.length);
  assert.ok(first.roles.every(id => !next.all.includes(id)), sk + ' staff in both branches');
  const upstairs = visit({ ...door, groundFloor: false, signY: 5.5 });
  assert.ok(upstairs.roles.length);
  assert.ok([...first.roles, ...next.roles].every(id => !upstairs.all.includes(id)), sk + ' staff moved upstairs');
  N.pool = () => [...citizens].reverse();
  // Different leaves sharing a pin lead to the same counter. The pool may be in another order.
  assert.deepEqual(visit({ ...door, x: 120, signY: 3.62 }).roles, first.roles);
  const away = first.roles[0];
  N.active = [{ npc: citizens.find(c => c.uuid === away) }];
  const cover = visit(door);
  assert.ok(!cover.all.includes(away), 'the same worker is outside');
  assert.equal(cover.roles.length, first.roles.length);
  assert.deepEqual(cover.roles.slice(1), first.roles.slice(1));
  N.active = [];
  assert.deepEqual(visit(door).roles, cover.roles, 'the replacement stays at the counter');
  now += saved.until * 1000 + 1;
  assert.equal(shopStaff(teams, 'city', 12.5, now).size, 0);
  assert.equal(teams.size, 0, 'expiry does not need a second visit');
  N.pool = () => citizens;
  assert.deepEqual(visit(door).roles, first.roles);
  assert.equal(teams.size, 1);
  G.manifest.worldId = 'another';
  visit(door);
  assert.equal(teams.size, 1);
  assert.equal(teams.values().next().value.world, 'another');
  assert.deepEqual(G.life.state, {});
  room.dispose();
}

// 1. 실제 모드에서는 구 인형을 만들지 않고 cast로 넘긴다. 식당: 계산대 직원과 요리사, 좌석 28
{
  const { room } = open('food', 12.5);
  assert.ok(room.cast.some(c => c.role === 'cook') && room.cast.some(c => c.role === 'staff'), 'restaurant has cook and counter staff');
  assert.equal(room.seats.length, 28, '7 four-seat tables');
  assert.ok(!room.group.children.some(o => o.isInstancedMesh && o.geometry.type === 'SphereGeometry'), 'no sphere-doll people in real mode');
  assert.ok(!room.group.getObjectByProperty('isPointLight', true), 'lamps are worked into the vertex colours');
  const r2 = buildInterior(THREE, 'cafe', 'y', [], 'cafe', { real: true }), mOf = r => r.group.getObjectByName('room-matte').material;
  assert.equal(mOf(room), mOf(r2), 'rooms share one material, so re-entering does not recompile shaders'); r2.dispose(); assert.ok(!mOf(room).__disposed, 'shared material kept');
  const old = buildInterior(THREE, 'rest', 'x', [], 'food');
  assert.ok(old.group.children.some(o => o.isInstancedMesh && o.geometry.type === 'SphereGeometry'), 'fallback dolls kept when NPC models are missing');
}
// A selected local and their street actor share one place in the cast.
// Do not reshuffle a regular shop when changing to an unrelated resident.
{
  const visit = n => {
    const N = { ...mkN(), life: { n } }, { sp, room } = open('food', 12.5, '휴먼푸드', { N, low:true });
    const staff = sp.info().list.findIndex(r => r[2] === 'staff');
    const result = { cashier:N.guests[staff].id, ids:N.guests.map(q => q.id) };
    sp.dispose(); room.dispose(); return result;
  };
  const { cashier } = visit(null), player = { uuid:'national:test:' + cashier, streetId:cashier };
  const first = visit(player), revisit = visit({...player});
  assert.ok(!first.ids.includes(cashier) && !revisit.ids.includes(cashier));
  assert.equal(first.cashier, visit({uuid:cashier}).cashier);
  assert.equal(revisit.cashier, first.cashier);
  assert.equal(visit({ ...player, streetId:'other:' + cashier }).cashier, cashier);
}
// 2. 점심 식당: 손님이 차 있고, 모두 명단의 시민, 직원은 같은 가게면 같은 사람
{
  const a = open('food', 12.5), b = open('food', 12.5), ia = a.sp.info(), ib = b.sp.info();
  assert.ok(ia.seated >= 8, `lunch restaurant is busy (${ia.seated})`);
  assert.deepEqual(ia.staff, ib.staff, 'same staff every visit');
  assert.ok(a.N.guests.length === ia.n && a.N.guestOnly, 'guests handed to npc.js, street drawing paused');
  assert.ok(a.N.guests.every(q => citizens.includes(q.npc) && q.npc.uuid === q.id && q.guestScene === a.room.group.parent && q.guestLayer === LAYER));
  for (const q of a.N.guests) if (q.mode === 'sit') {
    const seat = a.room.seats.find(([x,z]) => Math.hypot(x + 100 - q.x,z + 200 - q.z) < .001);
    assert.equal(q.seatHeight,seat[3]);
    assert.equal(q.y,20);
  }
  const kids = ia.list.filter(r => r[2] === 'cust' && r[1] < 13).length;
  assert.ok(kids <= 2, 'few unaccompanied children at lunch');
  // 시간이 가면 먹고, 계산하고, 나가고, 새 손님이 들어온다
  const first = new Set(ia.list.filter(r => r[2] === 'cust').map(r => r[0])), seen = new Set();
  for (let i = 0; i < 9000; i++) { a.sp.update(0.1, 0, 3); for (const r of a.sp.info().list) seen.add(r[3]); if (i % 5 === 0) await new Promise(r => setImmediate(r)); } // 길 찾기 약속이 풀리게 가끔 양보
  const now = a.sp.info();
  assert.ok(['pay', 'out', 'in', 'eat'].every(s => seen.has(s)), 'states seen: ' + [...seen]);
  assert.ok(now.list.filter(r => r[2] === 'cust').some(r => !first.has(r[0])), 'new customers came in');
  assert.ok(seen.has('take') && seen.has('bring'), 'server takes orders and brings food');
  // The crowd pose has no finger bones. Leave the spoon on the dish until
  // that particular diner is promoted. Do not add one draw per guest.
  for (let i=0;i<1200 && !b.N.guests.some(q=>q.spoon);i++) {
    b.sp.update(.1,0,3);
    if(i%5===0) await new Promise(r=>setImmediate(r));
  }
  const spoons = b.room.group.children.filter(o => o.name === 'dining-spoons');
  assert.equal(spoons.length,1);
  const spoon = spoons[0], M = new THREE.Matrix4(), tip = new THREE.Vector3();
  assert.ok(spoon.isInstancedMesh && spoon.geometry.index.count/3 <= 40);
  const diners = b.N.guests.filter(q => q.spoon);
  assert.ok(diners.length>0);
  assert.equal(diners.length,spoon.count);
  assert.equal(spoon.count,b.sp.info().list.filter(r=>r[3]==='eat' && r[4]==='sit').length);
  for (const {spoon:s} of diners) {
    assert.equal(s.tableY, 20.75);
    spoon.getMatrixAt(s.i,M);
    tip.set(0,0,.146).applyMatrix4(M);
    assert.ok(tip.distanceTo(new THREE.Vector3(s.x-100,s.y-20,s.z-200)) < .001);
    assert.equal(s.lift,0);
  }
  const version = spoon.instanceMatrix.version;
  b.sp.update(0,0,3);
  assert.equal(spoon.instanceMatrix.version,version,'stationary distant utensils need no buffer upload');
  for (const q of diners) q.lk={_av:1};
  let bite = false;
  for (let i=0;i<75;i++) {
    b.sp.update(.1,0,3);
    for (const {spoon:s} of diners) if (s?.lift>.99) {
      assert.equal(s.weight,1);
      bite=true;
    }
  }
  assert.ok(bite,'at least one complete bite after pickup');
  for (const q of diners) q.lk._av=0;
  b.sp.update(.1,0,3);
  for (const q of diners) if (q.spoon) assert.equal(q.spoon.weight,0);
  // 플레이어 주문: 홀 직원이 받으러 오고(take), 조리 뒤 가져오면(bring) 콜백. 더 시키면 같이 온다
  let got = 0; const s0 = a.room.seats[0];
  assert.ok(a.sp.orderFor(s0[0], s0[1], () => got++) && a.sp.orderFor(s0[0], s0[1], () => got++), 'server takes player orders');
  const st2 = new Set(); for (let i = 0; i < 1200 && got < 2; i++) { a.sp.update(0.1, 0, 3); st2.add(a.sp.info().list.find(r => r[2] === 'server')?.[3]); if (i % 5 === 0) await new Promise(r => setImmediate(r)); }
  assert.equal(got, 2, 'both dishes arrive (' + [...st2] + ')');
  assert.ok(st2.has('take') && st2.has('bring'));
  // 말 걸기
  // 배달을 기다리는 동안 기존 손님은 식사를 마치고 나갈 수 있다.
  const c = a.sp.info().list.find(r => r[2] === 'cust' && r[4] === 'sit'), out = [];
  assert.ok(c, 'a seated customer remains after serving');
  a.sp.near(c[5] + 0.5, c[6], out);
  assert.equal(out[0]?.kind, 'talk'); out[0].run(); assert.ok(a.N.opened, 'talk opens the citizen drawer');
  a.sp.dispose(); assert.equal(a.N.guests.length, 0); assert.equal(a.N.guestOnly, false);
}
// 3. 새벽 3시 식당은 비고, 카페 손님 나이대는 젊다
{
  assert.equal(open('food', 3).sp.info().seated, 0, 'restaurant empty at 3 am');
  let sum = 0, n = 0; for (let i = 0; i < 6; i++) for (const r of open('cafe', 14).sp.info().list) if (r[2] === 'cust') { sum += r[1]; n++; }
  assert.ok(n && sum / n < 48, `cafe customers skew young (${(sum / n).toFixed(1)})`);
}

// 같은 의자를 예약한 손님과 겹치지 않는다. 서빙과 결제 사이에 일어서도 받은 자리만 남긴다.
{
  const shop = { x: -2275.8, z: 9387.7 }, G = { life: { state: {} }, manifest: { worldId: 'a' } };
  const N = Object.assign(mkN(), { life: { n: citizens[0] } });
  const visit = (opt = {}) => open('food', 3, '진우리참치', { G, N, shop, ...opt });
  const first = visit(), s = first.room.seats[0], p = first.sp;
  assert.equal(p.sit(...s), true);
  assert.ok(p.taken(...s)); assert.equal(p.sit(...s), false);
  const cold = p.ticket();
  cold('paid'); p.stand();
  assert.equal(p.taken(...s), false);
  assert.ok(p.sit(...s)); cold('served');
  assert.equal(G.life.state.dining, undefined, 'left before service, sitting back down is a new visit');
  const tab = p.ticket('참치초밥');
  tab('served'); p.stand(); p.dispose();
  assert.equal(G.life.state.dining, undefined, 'unpaid');
  tab('paid');
  G.life.state = JSON.parse(JSON.stringify(G.life.state));
  const repeat = visit();
  assert.equal(repeat.sp.welcome(), J.t.oldSeatLeft);
  assert.equal(repeat.sp.seatLabel(s[0], s[1]), J.t.sitAgain);
  assert.ok(repeat.sp.sit(...s)); assert.ok(!repeat.sp.welcome());
  assert.equal(repeat.sp.usual(), '참치초밥');
  repeat.sp.dispose();
  for (const opt of [{ shop: { ...shop, x: -2222.9 } }, { N: { ...N, life: { n: citizens[1] } } }, { G: { ...G, manifest: { worldId: 'b' } } }]) {
    const other = visit(opt); assert.ok(!other.sp.welcome(), 'another branch, player, or world');
    assert.ok(other.sp.sit(...s)); assert.ok(!other.sp.usual()); other.sp.dispose();
  }
  // 점심에 세 명씩 와도 폰의 착석 손님은 여덟 명 이하. 이미 들어온 일행의 자리는 누를 수 없다.
  const busy = visit({ low: true, J: { ...J, crowd: { food: [[0, 24, .95]], party: { food: [0, 0, 1] } } } });
  assert.equal(busy.sp.info().seated, 8);
  assert.ok(!busy.sp.taken(...s), 'other tables were available at opening');
  const used = busy.room.seats.find(a => busy.sp.taken(...a));
  assert.equal(busy.sp.sit(...used), false);
  busy.sp.dispose();
  // A delayed roster must adopt the live seat in room coordinates, even
  // when the next arriving party could fill the entire table.
  const occupied = { x:s[0]+100, z:s[1]+200 };
  const late = visit({ occupied, J:{ ...J, crowd:{ food:[[0,24,.95]], party:{food:[0,0,0,1]} } } });
  assert.equal(late.sp.usual(), '참치초밥');
  assert.ok(late.sp.taken(...s));
  assert.ok(!N.guests.some(q => q.x === occupied.x && q.z === occupied.z));
  late.sp.stand();
  assert.ok(!late.sp.taken(...s));
  late.sp.dispose(); late.room.dispose();
  const leaning = visit({ occupied:{ ...occupied, lean:true } });
  assert.ok(!leaning.sp.taken(...s));
  leaning.sp.dispose(); leaning.room.dispose();
}
// Back-to-back dining chairs can be closer than the opposite side of the same table.
{
  const { room, sp, N } = open('food', 3);
  const server = N.guests.find(q => q.duty === 'server');
  assert.ok(server && N.guests.some(q => q.duty === 'cook'));
  const desk = N.guests.find(q => q.duty === 'staff');
  sp.thank();
  for (let i=0;i<10;i++) {
    sp.update(.1,0,1);
    assert.ok(N.guests.every(q=> !q.duty || q.an !== -1));
    if (i === 4) assert.ok(desk.nod > .7, 'thank the customer once');
  }
  assert.equal(desk.nod,0);
  assert.equal(new Set(room.seatTables).size, 7);
  for (const first of [12, 24]) {
    const seats = room.seats.slice(first, first + 4), [x, z] = seats[0];
    const cx = seats.reduce((v, s) => v + s[0], 0) / 4, cz = seats.reduce((v, s) => v + s[1], 0) / 4;
    assert.ok(sp.sit(x, z));
    let served = false;
    const stops = new Set();
    let nod = 0, bow = 0;
    assert.ok(sp.orderFor(x, z, () => { served = true; }));
    for (let i = 0; i < 800 && !served; i++) {
      sp.update(.1, x, z);
      const [, , , job, mode, sx, sz] = sp.info().list.find(r => r[2] === 'server');
      if (mode === 'stand' && (job === 'take' || job === 'bring')) {
        assert.ok(Math.hypot(sx - cx - .98, sz - cz) < .1, job + ' at the correct table');
        assert.notEqual(server.an, -1, 'no personal phone at the table');
        if (job === 'take') nod = Math.max(nod, server.nod);
        else bow = Math.max(bow, server.lean);
        stops.add(job);
      }
      if (i % 10 === 0) await new Promise(r => setImmediate(r));
    }
    assert.ok(served && stops.has('take') && stops.has('bring'));
    assert.ok(nod > .7 && bow > .1, 'acknowledges and presents the meal');
    sp.stand();
  }
  sp.dispose(); room.dispose();
}
// A café with pairs should fill the four round tables, leaving the three bar stools free.
{
  const crowd = { cafe: [[0, 24, .95]], party: { cafe: [0, 1] } };
  const { room, sp } = open('cafe', 13, '카페', { low: true, J: { ...J, crowd } });
  const sizes = [...new Set(room.seatTables)].map(k => room.seatTables.filter(i => i === k).length);
  assert.deepEqual(sizes.sort(), [1, 1, 1, 2, 2, 2, 2]);
  assert.equal(sp.info().seated, 8);
  for (const [x, z, , h] of room.seats) assert.equal(sp.taken(x, z), h < .6, 'pairs belong at a table');
  sp.dispose(); room.dispose();
}

// 4. 연결: city-interact가 real 모드와 손님 메시를 실내 그리기에 넣는다
{
  const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
  assert.match(src, /shopPeople\(\{ occupied: seatAt/);
  assert.match(src, /shop-people\.js'.*\.href \+ retry\)\.catch\([\s\S]*?peopleMod = null/);
  assert.match(src, /orderSeat\(/); assert.match(src, /T\.exitPay/); assert.match(src, /tabShort/);
  assert.match(src, /shopPeople\(/); assert.match(src, /people\?\.taken/);
  assert.match(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), /guestOnly \|\|/);
}
// Only a diner currently in conversation waits through the departure tick.
{
  const crowd={cafe:[[0,24,.1]],stay:{cafe:[1,1]},party:{cafe:[1]}};
  const {room,sp,N}=open('cafe',12,'잠깐의 대화',{J:{...J,crowd}});
  const visitor=N.guests.find(q=>q.mode==='sit' && q.npc);
  assert.ok(visitor);
  N.talkingTo=visitor.id;
  for(let i=0;i<100;i++) sp.update(.25,visitor.x-100,visitor.z-200);
  assert.equal(visitor.mode,'sit');
  N.talkingTo=null;
  sp.update(.25,visitor.x-100,visitor.z-200);
  assert.notEqual(visitor.mode,'sit');
  sp.dispose();room.dispose();
}

// A real friend uses one existing customer slot. A paid order, rather
// than the doorway animation, persists the pair of chairs for this body.
for (const sk of ['cafe','food']) {
  const name = '카페돌담콩', shop = {name,x:-156.43,z:184.66}, me = citizens[0];
  const G = {life:{state:{}},manifest:{worldId:'seoul'}};
  const peer = {uuid:'visitor',age:41,displayName:'김금순'};
  const N = {...mkN(),life:{n:me},who:id=>id===peer.uuid && peer,canContact:id=>id===peer.uuid};
  const start = () => open(sk,12.7,name,{G,N,shop,low:true});
  const close = v => { v.sp.dispose(); v.room.dispose(); };
  const base=start(), staff=base.sp.info().staff;
  close(base);
  let admitted=0;
  N.takeCompanion=(c,preview)=>{ if (!preview) admitted++; return c===shop && peer; };
  const single=open(sk,12.7,name,{G,N,shop,admission:null});
  assert.ok(!N.guests.some(q=>q.npc===peer),'a solo tap stays solo');
  close(single);
  const reserve=N.pool;
  N.pool=()=>[peer];
  const together=start();
  assert.equal(N.guests.filter(q=>q.npc===peer).length,1);
  assert.ok(together.room.seats.some(p=>together.sp.seatLabel(...p)===J.t.sitWith),
    'a walking companion cannot be recruited as a cashier');
  close(together);
  N.pool=reserve;
  assert.equal(admitted,1);
  const first=start(), s=first.room.seats.find(p=>first.sp.seatLabel(...p)===J.t.sitWith);
  assert.equal(admitted,2);
  assert.ok(s && first.sp.welcome().includes(peer.displayName));
  assert.ok(!first.sp.taken(...s));
  assert.equal(N.guests.filter(q=>q.npc===peer).length,1);
  assert.deepEqual(first.sp.info().staff,staff);
  assert.ok(first.sp.info().seated<=8);
  const out = [];
  first.sp.near(s[0],s[1],out);
  assert.equal(out.length,0,'offer the reserved seat before talk');
  assert.equal(first.sp.tableTalk(),undefined);
  assert.equal(first.sp.tableTalk(true),undefined);
  assert.ok(first.sp.sit(...s));
  const friend = N.guests.find(q=>q.npc===peer);
  assert.equal(friend.target.label,name);
  assert.equal(friend.activity,sk==='cafe'?'cafe_break':'lunch_local');
  assert.equal(friend.table.again,false);
  const table = friend.table; assert.ok(!table.last && !table.served);
  function watch(v,q,frames=48,at=s) {
    let nods=0, down=false, turn=0, lean=0;
    for (let i=0;i<frames;i++) {
      v.sp.update(.05,...at);
      assert.equal(q.tableYaw,q.yaw);
      if (q.nod>.1 && !down) nods++;
      down=q.nod>.1;
      if (Math.abs(q.hdY)>Math.abs(turn)) turn=q.hdY;
      lean=Math.max(lean,q.lean);
      if (q.chat) assert.ok(!q.lean && !q.spoon?.lift,'never answer with a raised spoon');
    }
    return {nods,turn,lean};
  }
  assert.equal(watch(first,friend).nods,0);
  assert.equal(first.sp.tableTalk(true),true);
  const [label,price,talk] = first.sp.tableTalk();
  assert.ok(label.includes(peer.displayName) && price===null);
  talk(); assert.equal(N.opened,peer.uuid);
  N.opened=null;
  const tab=first.sp.ticket('오늘의 메뉴');
  const order=sk==='food' ? ['served','paid'] : ['paid','served'];
  tab(order[0]);
  assert.equal(G.life.state.dining,undefined,'neither a charge nor a tray alone counts');
  if(sk==='food') {
    first.sp.update(.05,0,3);
    const q=N.guests.find(g=>g.npc===peer);
    assert.ok(q.spoon && Number.isFinite(q.spoon.weight),'invited diner has no timed party');
    first.sp.stand();
  }
  tab(order[1]); tab('paid');
  assert.equal(table.served,'오늘의 메뉴');
  const row=G.life.state.dining[0];
  assert.equal(row[5],peer.uuid); assert.notEqual(row[6],row[7]);
  assert.equal(first.room.seatTables[row[6]],first.room.seatTables[row[7]]);
  assert.equal(row[7],first.room.seats.indexOf(s));
  close(first);
  talk(); assert.equal(N.opened,null,'old menu no longer owns this sitting');
  G.life.state=JSON.parse(JSON.stringify(G.life.state));
  const repeat=start();
  assert.ok(repeat.sp.welcome().includes('앉았던'));
  assert.equal(repeat.sp.seatLabel(...s),J.t.sitWith);
  const companion=repeat.room.seats[row[6]];
  assert.ok(repeat.sp.taken(...companion) && !repeat.sp.sit(...companion));
  assert.ok(repeat.sp.sit(...s));
  assert.equal(N.guests.find(q=>q.npc===peer).table.again,true);
  const q=N.guests.find(q=>q.npc===peer);
  assert.equal(q.table.last,'오늘의 메뉴');
  q.lk={_av:1};
  const greeting=watch(repeat,q);
  assert.equal(greeting.nods,1);
  if (sk==='food') {
    const side=(s[0]-companion[0])*Math.cos(q.yaw)-(s[1]-companion[1])*Math.sin(q.yaw);
    assert.ok(greeting.turn*Math.sign(side)>.4 && Math.abs(greeting.turn)<.65);
  } else assert.ok(Math.abs(greeting.turn)<.09,'already facing across the table');
  repeat.sp.stand();
  assert.ok(repeat.sp.sit(...s));
  assert.equal(watch(repeat,q).nods,0,'no greeting loop when changing seats');
  const main=repeat.sp.ticket('오늘의 메뉴');
  main('served'); main('served');
  assert.equal(watch(repeat,q).nods,1,'recognize the shared main once');
  for (let i=0;i<150 && q.lean<.04;i++) repeat.sp.update(.05,...s);
  assert.ok(q.lean>=.04 && (sk==='cafe' || q.spoon.lift>.5));
  repeat.sp.tableTalk()[2]();
  assert.equal(N.opened,peer.uuid);
  N.talkingTo=N.opened;
  watch(repeat,q,80); // let this mouthful finish
  assert.ok(q.chat);
  repeat.sp.ticket('오늘의 메뉴')('served');
  const paused=watch(repeat,q,130);
  assert.equal(paused.nods,0,'no replay on a second helping');
  assert.equal(paused.lean,0);
  assert.equal(q.table.served,q.table.last);
  N.talkingTo=N.opened=null;
  assert.ok(watch(repeat,q,130).lean>.04,'resume eating after the drawer closes');
  repeat.sp.stand();
  assert.equal(repeat.sp.tableTalk(),undefined);
  close(repeat);
  delete N.takeCompanion;
  // Keep another table free for this branch even with the highest
  // occupancy roll. The packed branch below tests the opposite outcome.
  const alone=open(sk,12.7,name,{G,N,shop,low:true,dayMul:.15});
  assert.ok(!N.guests.some(q=>q.npc===peer) && alone.sp.welcome().includes(peer.displayName));
  assert.equal(alone.sp.seatLabel(...s),J.t.sitAgain);
  assert.ok(alone.sp.sit(...s)); assert.equal(alone.sp.usual(),'오늘의 메뉴');
  assert.equal(alone.sp.tableTalk(),undefined);
  close(alone);
  // A full room must not displace an existing customer, nor tell
  // someone to sit on top of them. The previous order still works.
  const packed=open(sk,12.7,name,{G,N,shop,J:{...J,crowd:{[sk]:[[0,24,2]],party:{[sk]:[1]}}}});
  if (sk==='cafe') {
    assert.ok(packed.sp.taken(...s));
    assert.ok(packed.sp.welcome()?.includes('다른 손님'));
    assert.ok(!packed.sp.sit(...s));
    assert.notEqual(packed.sp.seatLabel(...s),J.t.sitAgain);
    const other=packed.room.seats.find(p=>!packed.sp.taken(...p));
    assert.ok(other && packed.sp.sit(...other));
    assert.equal(packed.sp.usual(),'오늘의 메뉴');
  }
  close(packed);
  // The same regular comes back alone, changes chairs and orders something
  // else. Keep their friend's memory separate from the new menu shortcut.
  const evening = (at=shop, online) => open(sk,21.8,name,{G,N,shop:at,online,low:true,dayMul:0});
  function finish(v,dish) {
    const receipt=v.sp.ticket(dish);
    order.forEach(receipt);
    close(v);
    G.life.state=JSON.parse(JSON.stringify(G.life.state));
    assert.ok(G.life.state.dining.length<=4);
  }
  for (let i=1; i<=3; i++) {
    const other=evening({...shop,x:shop.x+i});
    assert.ok(!other.sp.welcome() && other.sp.sit(...s));
    finish(other,'다른 지점 '+i);
  }
  const aloneAgain=evening(), seat=aloneAgain.room.seats.find((p,i)=>aloneAgain.room.seatTables[i]!==aloneAgain.room.seatTables[row[7]]);
  assert.ok(aloneAgain.sp.sit(...seat));
  finish(aloneAgain,'혼자 먹은 메뉴');
  assert.deepEqual(G.life.state.dining.map(r=>r[4]),['혼자 먹은 메뉴','다른 지점 3','다른 지점 2','오늘의 메뉴']);
  assert.equal(sharedOrder(G,me.uuid,peer.uuid).dish,'오늘의 메뉴');
  const quiet=evening();
  assert.equal(quiet.sp.seatLabel(...seat),J.t.sitAgain);
  assert.ok(quiet.sp.sit(...seat) && !quiet.sp.tableTalk(true));
  const usual=sk==='cafe' ? '아메리카노' : '칼국수';
  finish(quiet,usual);
  const otherPeer={...peer,uuid:'visitor2'}, contact=N.canContact;
  N.canContact=()=>true;
  N.takeCompanion=()=>otherPeer;
  const separate=evening(), here=separate.room.seats.find(p=>separate.sp.seatLabel(...p)===J.t.sitWith);
  assert.ok(here && separate.sp.sit(...here));
  const stranger=N.guests.find(q=>q.npc===otherPeer).table;
  assert.ok(!stranger.again && !stranger.last,'same name is not the same friend');
  separate.sp.ticket('오늘의 메뉴')('served');
  assert.equal(watch(separate,N.guests.find(q=>q.npc===otherPeer)).nods,0);
  close(separate);
  N.canContact=contact;
  N.takeCompanion=()=>peer;
  // Another player has taken the old chair. The table is different,
  // but the friend knows what we ate together, not my last solo order.
  let priorChair = s;
  const online = {id:roomId('shop'+sk,name,shop.x,shop.z), at:{x:shop.x,z:shop.z}};
  let moved, leave;
  try {
    // Staff and regulars get seats before the loading screen opens
    // this room to the network. The other player is already inside.
    lend(p => p.id === online.id && p.at.x === shop.x && p.at.z === shop.z
      ? [{x:priorChair[0], z:priorChair[1], sit:true}] : []);
    const elsewhere = evening(shop,{...online, id:'elsewhere'});
    assert.equal(elsewhere.sp.seatLabel(...s),J.t.sitWith);
    close(elsewhere);
    const claimed = evening(shop,online);
    assert.ok(claimed.sp.taken(...s) && !claimed.sp.sit(...s));
    assert.notEqual(claimed.sp.seatLabel(...s),J.t.sitWith);
    close(claimed);
    // While shaders load, a peer can sit in either half of the pair.
    for (const old of [s,companion]) {
      priorChair = [500,500];
      const waiting = evening(shop,online);
      assert.equal(waiting.sp.seatLabel(...s),J.t.sitWith);
      const seatsBefore = admitted;
      priorChair = old;
      const done = openRoom(online);
      try {
        for (let i=0;i<12;i++) waiting.sp.update(.05,0,0);
        assert.notEqual(waiting.sp.seatLabel(...s),J.t.sitWith,'room changed during loading');
        const free = waiting.room.seats.find(p => waiting.sp.seatLabel(...p) === J.t.sitWith);
        assert.ok(free && waiting.sp.sit(...free) && waiting.sp.tableTalk(true));
        assert.equal(admitted,seatsBefore,'still the same invitation');
      } finally { close(waiting); done(); }
    }
    priorChair = companion;
    moved = evening(shop,online);
    assert.notEqual(moved.sp.seatLabel(...s),J.t.sitWith,'the other player was seated first');
    leave = openRoom(online);
    const next = moved.room.seats.find(p => moved.sp.seatLabel(...p) === J.t.sitWith);
    assert.ok(next && moved.sp.taken(...priorChair) && moved.sp.sit(...next));
    const friendHere = N.guests.find(q => q.npc === peer);
    assert.ok(!friendHere.table.again, 'no claim to the same seat');
    assert.equal(moved.sp.usual(), usual);
    assert.equal(friendHere.table.last,'오늘의 메뉴');
    const nods = () => watch(moved,friendHere,48,next).nods;
    assert.equal(nods(),0);
    moved.sp.ticket('오늘의 메뉴')('served');
    assert.equal(nods(),1,'one nod on recognizing the dish');
    moved.sp.ticket('오늘의 메뉴')('served');
    assert.equal(nods(),0,'no second nod for a refill');
  } finally {
    if (moved) close(moved);
    lend(null); leave?.();
  }
  const reunion=evening();
  assert.equal(reunion.sp.seatLabel(...s),J.t.sitWith);
  assert.ok(reunion.sp.sit(...s));
  assert.equal(reunion.sp.usual(),usual);
  const remembered=N.guests.find(q=>q.npc===peer).table;
  assert.ok(remembered.again && remembered.last==='오늘의 메뉴');
  const known=N.guests.find(q=>q.npc===peer);
  assert.equal(watch(reunion,known).nods,1);
  reunion.sp.ticket(usual)('served');
  assert.equal(watch(reunion,known).nods,0,'a solo favorite is not shared history');
  finish(reunion,'새 메뉴');
  assert.equal(sharedOrder(G,me.uuid,peer.uuid).dish,'새 메뉴');
  assert.equal(G.life.state.dining.filter(r=>r[0]===row[0]).length,1);
  G.life.state={};
  const no=start(), i=no.room.seats.findIndex((p,i)=>no.room.seatTables[i]!==no.room.seatTables[row[7]] && !no.sp.taken(...p));
  assert.ok(i>=0 && no.sp.sit(...no.room.seats[i]));
  assert.equal(no.sp.tableTalk(),undefined);
  const solo=no.sp.ticket('주문'); solo('paid'); solo('served');
  assert.equal(G.life.state.dining[0][5],undefined,'a different table declines');
  close(no);
  G.life.state={};
  const switched=start();
  assert.ok(switched.sp.sit(...s));
  const staleTalk=switched.sp.tableTalk()[2];
  const stale=switched.sp.ticket('주문');stale('served');N.life={n:me};stale('paid');
  staleTalk();assert.equal(N.opened,null);
  N.talkingTo=peer.uuid;
  const former=N.guests.find(q=>q.npc===peer);
  watch(switched,former);
  assert.ok(!former.chat,'a different life has no claim on the conversation');
  assert.equal(G.life.state.dining,undefined,'even returning to the same body cannot complete an old order');
  close(switched);
}
// The cafe chairs and high stools have no slats beside the customer. Keep
// the furniture yaw separate from the torso turning to face a friend.
{
  const {room,N,sp}=open('cafe',14,'엔제리너스',{low:true,J:{...J,crowd:{...J.crowd,cafe:[[0,24,.95]]}}});
  sp.update(.05,0,2);
  const seated=N.guests.filter(q=>q.mode==='sit');
  assert.ok(seated.length);
  for (const q of seated) {
    const seat=room.seats.find(([x,z])=>Math.hypot(100+x-q.x,200+z-q.z)<.001);
    assert.equal(q.tableYaw,seat[2]);
    assert.equal(q.seatHeight,seat[3]);
  }
  sp.dispose();
}
// A party that was already seated when the room opened can see each other.
{
  const crowd={...J.crowd,food:[[0,24,1]],party:{food:[0,1]}};
  const {sp,room,N}=open('food',12.5,'식탁',{low:true,J:{...J,crowd}});
  const seats=N.guests.filter(q=>q.mode==='sit');
  assert.equal(seats.length,8);
  let glance=0;
  for(let i=0;i<210;i++) { // one full gaze cycle before any diner leaves
    sp.update(.1,0,2);
    for(let j=0;j<seats.length;j++) {
      const q=seats[j], mate=seats[j^1];
      const side=(mate.x-q.x)*Math.cos(q.yaw)-(mate.z-q.z)*Math.sin(q.yaw);
      assert.equal(q.yaw,q.tableYaw,'feet turned away from the table');
      assert.ok(q.hdY*side>=0 && Math.abs(q.hdY)<=.28,'wrong companion');
      glance=Math.max(glance,Math.abs(q.hdY));
    }
  }
  assert.ok(glance>.10,'pair treated as two isolated diners');
  sp.dispose(); room.dispose();
}
// A paid table is already free while diners are still headed to the door.
{
  const paying = { st: 'pay', q: {} }, leaving = { st: 'out', q: {} };
  assert.ok(partyCanEnter([paying], 0));
  assert.ok(!partyCanEnter([paying, leaving], 0));
  assert.ok(partyCanEnter([leaving], 10.1), 'arrival cannot starve');
  leaving.q.held = true;
  assert.ok(partyCanEnter([leaving], 0), 'an interrupted exit is no longer moving');
}

// Check the real indoor A* grid in both directions. The usual HTTP fixture
// falls back to a direct segment in Node, even if a chair blocks that line.
{
  const uri=document.baseURI;
  document.baseURI=new URL('../public/',import.meta.url).href;
  await import('../public/nav/nav.js');
  for (const sk of ['cafe','food']) {
    const dt=sk==='food' ? .1 : 1/30;
    const crowd={...J.crowd,[sk]:[[0,24,1]],stay:{[sk]:[6,6]},party:{[sk]:[1]}};
    const {sp,room,N}=open(sk,12.5,'식탁',{low:true,J:{...J,crowd}});
    const before=new WeakMap();
    let seated=0, left=0;
    for (let i=0;i<2400 && (!seated || !left);i++) {
      sp.update(dt,0,2);
      for (const q of N.guests) {
        if (q.duty) continue;
        const prev=before.get(q), r=q.transfer;
        if (q.mode==='walk') {
          for (const [x,z] of room.seats)
            assert.ok(Math.hypot(q.x-100-x,q.z-200-z)>.36,sk+' path crosses a chair');
        }
        if (prev && (prev.turn || r)) {
          const arc=q.yaw-prev.yaw;
          assert.ok(Math.abs(q.hdY-prev.hdY)<1.45*dt+.01,sk+' snapped head at seat');
          assert.ok(Math.abs(Math.atan2(Math.sin(arc),Math.cos(arc)))<3.6*dt+.01,sk+' spun at seat');
          assert.ok(Math.hypot(q.x-prev.x,q.z-prev.z)<3.25*dt,sk+' jumped at seat');
          if (r) {
            if (!prev.turn) assert.ok(Object.values(r).every(v=>typeof v!=='object'), 'cached cue must not retain the room');
            if (r.stand<1) assert.ok(sp.taken(...room.seats[r.chair]),sk+' chair released too soon');
          } else if (prev.turn.entering) {
            assert.equal(q.mode,'sit');
            assert.equal(q.seatHeight,room.seats[prev.turn.chair][3]);
            seated++;
          } else {
            assert.equal(q.mode,'walk');
            const [x,z]=room.seats[prev.turn.chair];
            assert.ok(Math.hypot(q.x-100-x,q.z-200-z)>.44,sk+' walked through chair');
            left++;
          }
        }
        before.set(q,{x:q.x,z:q.z,yaw:q.yaw,hdY:q.hdY,turn:r});
      }
      if (i%4===0) await new Promise(r=>setImmediate(r));
    }
    assert.ok(left && seated,sk+' should both stand up and sit down');
    sp.dispose(); room.dispose();
  }
  document.baseURI=uri;
}

// Search with the same player clearance as the indoor movement controller.
// Check the actual approach to each display, including both split islands.
function displayRoute(room) {
  const seen = new Set(), q = [shopEntry(room).map(v => Math.round(v*10))];
  for (let i=0; i<q.length; i++) {
    const [u,v] = q[i], key = u*1000+v;
    if (seen.has(key)) continue;
    const x=u/10, z=v/10;
    if (Math.abs(x)>room.W/2-.35 || Math.abs(z)>room.D/2-.35 ||
        room.solid.some(([a,b,c,d]) => x>a-.3 && x<c+.3 && z>b-.3 && z<d+.3)) continue;
    seen.add(key);
    q.push([u-1,v],[u+1,v],[u,v-1],[u,v+1]);
  }
  if (room.kind!=='laundry') assert.deepEqual([...new Set(room.spots.map(s=>s[4]))].sort(), J.shelf[room.kind].map((_,i)=>i));
  for (const [x,z] of [room.door,room.counter,...room.spots]) {
    assert.ok(seen.has(Math.round(x*10)*1000+Math.round(z*10)), room.kind+' unreachable fixture '+[x,z]);
  }
  const meshes=[]; room.group.traverse(o=>{ if (o.isMesh) meshes.push(o); });
  const goods=meshes.find(o=>o.geometry.attributes.color && o.geometry.index && !o.isInstancedMesh);
  assert.ok(goods?.geometry.index && goods.layers.isEnabled(LAYER));
  assert.ok(goods.geometry.attributes.position.array.every(Number.isFinite));
  const triangles=meshes.reduce((n,o)=>n+o.geometry.index.count/3*(o.isInstancedMesh?o.count:1),0);
  // The picture in the mirror (room-kit.js reflect) is counted apart: at most half of the smallest room limit again.
  const M=room.mirror; let mirrored=0;
  if (M) for (const o of meshes) { const ix=o.geometry.index, p=o.geometry.attributes.position, e=Math.sign(M.at);
    for (let i=0;i<ix.count;i+=3) if ([0,1,2].some(q=>p.getComponent(ix.getX(i+q),M.axis)*e>M.at*e+.12)) mirrored++; }
  assert.ok(mirrored<20000,'mirror picture '+[mirrored,triangles]);
  return triangles-mirrored;
}

// A party can pick any chair. Cover every end of an aisle, including
// payment on the way out. A partial A* result leaves the last leg to
// straight-line steering, even where that line runs through a table.
async function checkAisles(room, kind) {
  const { plan } = await import('../public/nav/nav.js');
  const { blocked } = await import('../public/interact/shop-floor.js');
  const grid = shopGrid(room, kind), door = [room.door[0], room.door[1] - .3];
  const seats = room.seats.map(([x, z, yaw, h], i) => ({ x, z, yaw, h, table: room.seatTables[i] }));
  for (const [i, seat] of seats.entries()) {
    const table = seats.filter(other => other.table === seat.table);
    for (const [entering, to] of [[true, door], [false, door], [false, room.counter]]) {
      const [dx, dz] = seatApproach(kind, seat, table, to[1]);
      const stand = [seat.x + dx, seat.z + dz];
      const [start, end] = entering ? [door, stand] : [stand, to];
      const path = await plan({}, ...start, ...end, { grid, goalR: 8 });
      const at = kind + ' chair ' + i + ' via ' + start + ' to ' + end;
      assert.ok(path.ok && !path.part, 'incomplete route ' + at);
      assert.ok(Math.hypot(dx, dz) > .44 && !blocked(room, ...stand, .2), 'no room to stand ' + at);
      const pts = [...path.pts, end];
      for (let j = 1; j < pts.length; j++) {
        const [x, z] = pts[j - 1], u = pts[j][0] - x, v = pts[j][1] - z;
        const steps = Math.ceil(Math.hypot(u, v) / .05);
        for (let k = 1; k <= steps; k++) {
          const a = x + u * k / steps, b = z + v * k / steps;
          assert.ok(!blocked(room, a, b, .14), 'walks through furniture ' + at);
          for (const s of seats) assert.ok((s.x - a) ** 2 + (s.z - b) ** 2 > .36 ** 2, 'walks through a chair ' + at);
        }
      }
    }
  }
}

// Storefront coordinates, not the visitor's position or device, select the fit-out.
for (const sk of ['food','cafe','conv','meat','burger','bakery','flower']) {
  const kind = J.rooms[sk], build = (x, low) => buildInterior(THREE, kind, '단골집', J.menu[kind], sk,
    { shop: { x, z: 125 }, real: true, low });
  const layouts = new Set(), old = new Set();
  for (let x = 0; x < 24; x++) {
    const a = build(x, true), b = build(x, false);
    assert.deepEqual(a.seats, b.seats);
    assert.deepEqual(a.solid, b.solid);
    const kit = []; a.group.traverse(o => { if (o.isMesh) kit.push(o); });
    assert.ok(kit.length <= 12, sk + ' is few draws: ' + kit.length); assert.ok(kit.every(o => o.layers.isEnabled(LAYER))); assert.ok(a.group.children[0].userData.triangles < (kind === 'rest' || kind === 'cafe' ? 65000 : 150000), sk + ' triangles: ' + a.group.children[0].userData.triangles);
    if (sk==='bakery' || sk==='flower') {
      assert.deepEqual(a.spots,b.spots);
      assert.deepEqual(a.counter,b.counter);
      // The order prompt keeps priority up to 1.8 m. Never retain it
      // over the exit when returning from a florist's wrapping counter.
      if (sk==='flower') assert.ok(Math.hypot(a.counter[0]-a.door[0],a.counter[1]-a.door[1]) > 1.8);
      const mobile=displayRoute(a), desktop=displayRoute(b);
      const [mobileCap, desktopCap] = [100000,150000];
      assert.ok(mobile < mobileCap && desktop < desktopCap && mobile < desktop, [mobile,desktop].join('/'));
    }
    const layout = JSON.stringify(a.solid);
    if (!layouts.has(layout) && !old.has(layout) && (kind === 'rest' || kind === 'cafe')) await checkAisles(a, kind);
    (a.old ? old : layouts).add(layout);   // rooms of old eating places come on top: old-rooms.mjs
    for (const [px, pz] of [a.door, a.counter, ...a.seats]) {
      assert.ok(!a.solid.some(([l,t,r,d]) => px > l && px < r && pz > t && pz < d), sk+' blocked interaction');
    }
    a.dispose(); b.dispose();
  }
  assert.equal(layouts.size, 3, sk+' distinct furniture layouts');
}
// The rooms of documented old eating places and tea rooms keep the same aisles.
for (const [sk, name, x, z] of [['food','이문설농탕',521,-695], ['food','진아춘',1976,-1816], ['meat','마포진짜원조최대포',-2296,2434], ['cafe','학림다방',2088,-1710]]) {
  const kind = J.rooms[sk], room = buildInterior(THREE, kind, name, J.menu[kind], sk, { shop: { x, z }, real: true, low: true });
  assert.ok(room.old, name); await checkAisles(room, kind); room.dispose();
}
// Check both sides of the entrance and every machine with live sign
// classification. A repair counter must never pay for a self-service wash.
for (const [name,menu] of [
  ['24시셀프빨래방','coin'], ['은하세탁소','laundry'],
  ['종각옷수선','tailor'], ['구두수선대','cobbler']
]) {
  const layouts=new Set();
  for(let x=0;x<12;x++) {
    const shop={name,sk:'laundry',x,z:117};
    const result=serviceMenu(shop,J,(key,icon,id,parent,branch)=>{
      assert.equal(key,menu);
      assert.equal(parent,'laundry');
      assert.equal(branch,name);
      return J.menu[key];
    });
    assert.ok(result.rows.length>=2);
    assert.equal(result.menu,menu);
    const build=low=>buildInterior(THREE,'laundry',name,J.menu.laundry,'laundry',{shop,real:true,low});
    const a=build(true), b=build(false);
    for(const key of ['seats','solid','counter','spots','cast']) assert.deepEqual(a[key],b[key]);
    assert.equal(a.spots.length,menu==='coin'?5:0);
    assert.ok(a.spots.every(v=>v[2]==='wash'));
    assert.equal(a.cast.filter(c=>c.role==='staff').length,menu==='coin'?0:1);
    assert.ok(Math.hypot(a.counter[0],a.counter[1]-a.door[1])>1.8);
    // a kit room: one draw per material
    let draws=0; a.group.traverse(o=>{ if (o.isMesh) { draws++; assert.ok(o.layers.isEnabled(LAYER)); } });
    assert.ok(draws<=12, name+' draws '+draws);
    const mobile=displayRoute(a),desktop=displayRoute(b);
    assert.ok(mobile<40000 && desktop<50000 && mobile<desktop, [name,mobile,desktop].join('/'));
    layouts.add(JSON.stringify(a.solid));
    a.dispose(); b.dispose();
  }
  assert.ok(layouts.size>=2,name+' location variation');
}
assert.equal(J.menu.coin[0][1],J.spotFare.wash);
// The middle chair sits just off the door axis. The first forward step
// used to run into its occupant on the way to the table.
{
  const sk = 'food', kind = J.rooms[sk], name = '토말', shop = {sk,name,x:4700.64,z:7943.57};
  const room = buildInterior(THREE,kind,name,J.menu[kind],sk,{shop,real:true,low:true});
  const [x,z] = shopEntry(room);
  const clearance = (x,z) => Math.min(...room.seats.map(([a,b])=>Math.hypot(a-x,b-z)));
  const move = (axis,from,side,step) => from + pastChairs(room.seats,()=>true,axis,from,side,step);
  let end = z;
  for (let i=0;i<9;i++) end = move(1,end,x,-.11);
  assert.ok(z-end>.8 && clearance(x,end)>.44 && clearance(x,end)<1.1);
  assert.ok(Math.abs(end-move(1,z,x,-2))<1e-6, 'a long step stops at the same chair');
  const backup = move(1,end,x,.21);
  assert.ok(backup>end+.2);
  const aisle = move(0,x,backup,-1.35);
  assert.ok(aisle<x-1.3 && move(1,backup,aisle,-2)<backup-1.9, 'walk round the chair and past the table');
  const [a,b] = room.seats[0];
  const behind = occupied => pastChairs(room.seats,()=>occupied,0,a-.5,b-.39,.5);
  assert.equal(behind(false),.5, 'squeeze behind an empty chair');
  assert.ok(behind(true)<.5, 'leave room for someone sitting down');
  assert.ok(move(0,a+.1,b,.1)>a+.19, 'step out after standing up');
  room.dispose();
}

// Step back over the same sill before another party is due.
for (const sk of ['food','cafe']) {
  const diners = new Map(), G = {manifest:{worldId:'city'},life:{state:{}}}, N = mkN();
  N.life = { n:{uuid:'player'} };
  let now = 1000000;
  const opts = {N,G,shop:{x:112,z:53},low:true,diners,now:()=>now};
  const enter = (extra = {}) => open(sk,12.5,'은하수',{...opts,...extra});
  const tables = ({sp,N}) => sp.info().list.map((a,i)=>[N.guests[i].id,...a.slice(2)])
    .filter(q=>q[1]==='cust'&&q[3]==='sit').sort((a,b)=>a[0].localeCompare(b[0]));
  const out = r => { r.sp.depart(); r.sp.dispose(); r.room.dispose(); };
  const first = enter(), old = tables(first);
  assert.ok(old.length >= 2);
  // Compare with the very same table if we stayed for the next bite.
  const gesture = () => old.map(([id])=>{
    const q = N.guests.find(n=>n.id===id);
    return [q.lean,q.hdY,q.cup?.lift];
  });
  first.sp.depart();
  first.sp.update(.67,0,3);
  const continued = gesture();
  first.sp.dispose(); first.room.dispose();
  now += 670;
  const again = enter();
  assert.deepEqual(tables(again),old,'same diners, chairs and dishes after a quick return');
  assert.ok(tables(again).length<=8);
  assert.deepEqual(gesture(),continued,'a sip or bite continues instead of restarting');
  out(again);
  // The street roster may change during a visit. Nobody at the tables
  // should become a cook or cashier to replace a missing employee.
  const originalPool = N.pool;
  N.pool = () => citizens.filter(c => old.some(([id]) => id===c.uuid));
  const short = enter();
  assert.deepEqual(tables(short),old,'diners keep their chairs when the employee roster changes');
  out(short);
  N.pool = originalPool;
  // A different branch or floor cannot borrow people from the first room.
  const across = enter({shop:{x:116,z:53}});
  assert.ok(!N.guests.some(q => old.some(r => q.id===r[0])));
  out(across);
  assert.equal(diners.size,2);
  const upper = enter({shop:{x:112,z:53,signY:4.3}});
  assert.ok(!N.guests.some(q => old.some(r => q.id===r[0])));
  out(upper);
  assert.equal(diners.size,3);
  const [id,...rest] = old;
  N.active = [{npc:N.citizens.find(c=>c.uuid===id[0])}];
  const returned = enter();
  assert.deepEqual(tables(returned),rest,'someone now outside cannot be seated as well');
  assert.equal(new Set(N.guests.map(q=>q.id)).size,N.guests.length);
  out(returned);
  N.active = [];
  assert.deepEqual(G.life.state,{});
  const later = enter({hourNow:()=>22.5});
  assert.equal(diners.size,0);
  out(later);
  now += 86400000;
  const morning = enter({hourNow:()=>22.5});
  assert.equal(diners.size,0);
  out(morning);
  G.manifest.worldId = 'elsewhere';
  const elsewhere = enter({hourNow:()=>22.5});
  assert.equal(diners.size,0);
  out(elsewhere);
}

// Open a quiet room, then see the first arrival walk in and sit down.
// A few short trips out should add up to the same wait as one long trip.
for (const sk of ['food','cafe']) {
  const diners = new Map(), G = {manifest:{worldId:'city'}}, N = mkN();
  let now = 10000;
  const enter = (dayMul = 0) => open(sk,12.5,'새봄',{N,G,shop:{x:3,z:7},low:true,diners,now:()=>now,dayMul});
  const out = r => { r.sp.depart(); r.sp.dispose(); r.room.dispose(); };
  const first = enter();
  assert.equal(first.sp.info().seated,0);
  out(first);
  now += 670;
  const arrival = enter(1);
  assert.equal(arrival.sp.info().seated,0, 'opening the door cannot summon a party early');
  let id;
  for (let i = 0; i < 400 && !id; i++) {
    arrival.sp.update(.1,0,3);
    const a = arrival.sp.info().list.findIndex(q=>q[2]==='cust' && q[3]==='wait' && q[4]==='sit');
    if (a>=0) id = N.guests[a].id;
    if (i%5===0) await new Promise(r=>setImmediate(r));
  }
  assert.ok(id,'a customer walked to the table');
  out(arrival);
  const booking = () => [...diners.values()][0].groups.find(g=>g.people.some(([u])=>u===id));
  const {wait,left} = booking();
  assert.ok(wait>18 && wait<90 && left>0);
  const start = now;
  for (const seconds of [1,2,wait/2,wait-.1,wait+1]) {
    now = start + seconds*1000;
    const r = enter(), p = N.guests.findIndex(q=>q.id===id);
    assert.ok(p>=0);
    assert.equal(r.sp.info().list[p][3],seconds<wait?'wait':'eat');
    r.sp.update(0,0,3);
    const food = sk==='food' ? N.guests[p].spoon : N.guests[p].cup;
    assert.equal(!!food,seconds>=wait);
    out(r);
    assert.ok(Math.abs(booking().wait - Math.max(0,wait-seconds)) < .001);
  }
  now = start + (wait+left+1)*1000;
  const gone = enter();
  assert.ok(!N.guests.some(q=>q.id===id),'the meal ended during the outing');
  out(gone);
}

// The second party can order while the first meal cooks. The one waiter
// finishing a handover cannot deliver another dish at the same instant.
{
  const waiter = { x:0, z:0, wait:.5 };
  const table = z => [{ x:1, z }, { x:1, z:z+1 }];
  const first = { cook:10, wait:null }, second = { cook:null, wait:null };
  const hot = { cook:0, wait:null }, beingServed = { cook:0, wait:null };
  const jobs = new Map([
    [{tb:table(1)},first], [{tb:table(2)},second],
    [{tb:table(3)},hot], [{tb:table(4),bring:true},beingServed],
  ]);
  betweenVisits(jobs,waiter,[0,0],0);
  assert.equal(beingServed.wait,.5);
  assert.ok(hot.wait > beingServed.wait && second.take > hot.wait);
  assert.ok(second.take < first.cook && first.wait > first.cook);
  assert.ok(second.cook > first.wait && second.wait > second.cook);
  // One metre left to take the order, then a full trip from the kitchen.
  const midway = { x:.02, z:4.5, yaw:0, c:citizens[0], pts:[[.02,5.5]], k:0 };
  const order = { cook:null, wait:null };
  betweenVisits(new Map([[{tb:table(5),taking:1},order]]),midway,[.02,0],0);
  assert.ok(Math.abs(order.take - (1/1.1 + 2.5)) < .001);
  assert.ok(Math.abs(order.wait - order.cook - (5.5/1.1 + 2.5)) < .001);
  // A shift in kitchen timing must not make a waiter skip the walk.
  const delayed = { cook:0, wait:null };
  betweenVisits(new Map([[{tb:table(5),bring:1,serveBy:8.1},delayed]]),midway,[.02,0],8);
  assert.ok(Math.abs(delayed.wait - order.take) < .001);
}

// A short trip out should not send a server mid-delivery back to the kitchen.
{
  const diners = new Map(), G = {manifest:{worldId:'city'}}, N = mkN();
  let now = 10000;
  const enter = (dayMul = 1) => open('food',12.5,'연남식당',{N,G,shop:{x:3,z:7},low:true,diners,now:()=>now,dayMul});
  const out = r => { r.sp.depart(); r.sp.dispose(); r.room.dispose(); };
  const serving = r => r.sp.info().list.find(row=>row[2]==='server');
  const tick = async (r,n=1) => {
    for (let i=0;i<n;i++) {
      r.sp.update(.1,0,3);
      if (i%5===0) await new Promise(resolve=>setImmediate(resolve));
    }
  };
  out(enter(0)); now+=670;
  let run=enter();
  const start=serving(run);
  const distance=(a,b)=>Math.hypot(a[5]-b[5],a[6]-b[6]);
  for (const task of ['take','bring']) for (const mode of ['walk','stand']) {
    let before;
    for (let i=0;i<1400;i++) {
      await tick(run);
      const row=serving(run);
      if(row[3]===task && row[4]===mode && (mode==='stand'||distance(row,start)>.6)) {before=row;break;}
    }
    assert.ok(before,'server '+task+' '+mode);
    out(run);
    now+=100;
    run=enter();
    const back=serving(run);
    assert.equal(back[3],task,'finish the same task on returning');
    assert.ok(distance(before,back)<=.13,'no jump to the kitchen');
  }
  await tick(run,56);
  assert.ok(run.sp.info().list.some(q=>q[2]==='cust'&&q[3]==='eat'));
  out(run);
}
// Two people who walked in ahead of us share the same counter across
// visits. The street keeps the walkers until they can come out again.
{
  const { createStreetScenes } = await import('../public/npc/street-scenes.js');
  const N = mkN(), G = { manifest:{worldId:'shared'}, life:{state:{}} }, diners = new Map();
  const door = { x:5, y:0, z:8, nx:-1, nz:0, front:{x:4.26,z:7.78} };
  const shop = { name:'모퉁이', sk:'cafe', clockId:'corner', x:5, z:8, doors:[door] };
  const scenes = N.scenes = createStreetScenes({ ok:()=>true, hidden:()=>true, rand:()=>.5,
    leaf:{ near:()=>[], take:()=>false } });
  const [a,b] = N.crowd = [citizens[4], citizens[5]].map(npc=>({ npc, ab:1, x:5, y:0, z:8 }));
  N.active = []; N.hide = new Set();
  for (const v of N.crowd) scenes.buying.push({ a:v, who:v.npc, d:door, shop, at:65, seen:v===a ? -12 : 0 });
  const other = { ...shop, clockId:'next-door', x:10, doors:[{...door,x:10}] };
  const neighbour = { npc:citizens[6], ab:1, x:10, y:0, z:8 };
  N.crowd.push(neighbour);
  scenes.buying.push({ a:neighbour, who:neighbour.npc, d:other.doors[0], shop:other,
    at:1.5, seen:0, state:{ready:0,item:{id:'cup',grip:'cup'}} });
  const enter = () => open('cafe',12.5,shop.name,{ N, G, diners, shop, low:true });
  const leave = r => { r.sp.depart(); r.sp.dispose(); r.room.dispose(); };
  const inRoom = a => N.guests.filter(q=>q.npc?.uuid===a.npc.uuid);
  let r = enter();
  for (const v of [a,b]) {
    assert.equal(inRoom(v).length,1);
    assert.equal(inRoom(v)[0].npc,v.npc);
    assert.ok(!inRoom(v)[0].duty);
    assert.equal(v.ab,1);
  }
  assert.equal(inRoom(neighbour).length,0);
  const customer = v => r.sp.crew.shoppers().find(p=>p.c===v.npc);
  assert.ok(customer(b).z>customer(a).z,'second arrival is still at the entrance');
  const until = async test => {
    for(let i=0;i<650&&!test();i++) {
      r.sp.update(.1,1.4,3);
      if(i%5===0) await new Promise(ok=>setImmediate(ok));
    }
    assert.ok(test(),'expected the next step at the counter');
  };
  await until(()=>customer(a)?.st==='pay');
  assert.equal(customer(b).st,'queue');
  leave(r);
  const drink = scenes.buying[0].state.item.id;
  scenes.step(.2,.2,N.crowd,0,0,14);
  r = enter();
  assert.equal(customer(a).st,'pay','finish the ongoing sale');
  await until(()=>customer(a)?.st==='wait');
  leave(r);
  assert.ok(!scenes.shoppers(other).length,'a neighbouring order can finish while we wait');
  scenes.step(.4,.2,N.crowd,0,0,14);
  r = enter();
  assert.equal(customer(a).st,'wait','one order, even while walking aside');
  await until(()=>customer(a)?.st==='out');
  assert.equal(inRoom(a)[0].goods.id,drink);
  await until(()=>!customer(a));
  assert.equal(inRoom(a).length,0);
  assert.equal(a.ab,1);
  leave(r);
  scenes.step(.6,.2,N.crowd,0,0,14);
  assert.equal(a.ab,1,'the leaf is busy');
  assert.ok(!scenes.shoppers(shop).some(v=>v.a===a),'no reappearance behind the counter');
  scenes.step(.8,.2,N.crowd,60,8,14);
  assert.equal(a.ab,0);
  assert.equal(neighbour.ab,0);
  assert.equal(neighbour.buy.id,'cup');
  assert.equal(a.buy.who,a.npc);
  assert.equal(a.buy.id,drink);
  assert.equal(a.buy.sip,true);
  assert.deepEqual(G.life.state,{});
}

// Someone who had just passed a snack over the counter is still
// paying when the player comes back. Their item belongs to that sale.
{
  const { createTill } = await import('../public/interact/till.js');
  const { goodOf } = await import('../public/people/goods.js');
  const N = mkN(), shop = { name:'모퉁이', sk:'conv', clockId:'corner', x:5, z:8 };
  const v = { a:{ npc:citizens[6], ab:1 }, away:.2, state:{ x:0, z:2, yaw:0, paying:true, atTill:1, rank:0, ready:2.6, item:goodOf('감자칩') }, leave() {} };
  N.crowd = [v.a]; N.scenes = { shoppers:()=>[v] };
  const {sp,room} = open('conv',12.5,shop.name,{N,shop,low:true});
  const c = sp.crew, st = { yaw:0,camYaw:0 }, goods = v.state.item, F = c.F;
  const till = createTill({ THREE, layer:LAYER, room, kind:'conv', st, crew:()=>c, basket:()=>[], T:J.t, tr:s=>s, fmt:s=>s, sfx() {}, toast() {}, buzz() {}, poke() {} });
  assert.equal(c.counterGood,goods);
  assert.ok(!N.guests.find(q=>q.npc===v.a.npc).goods);
  const step = () => { sp.update(.05,1.4,3); till.update(.05,1.4,3); };
  step();
  assert.equal(till.meshes.length,1);
  const m = till.meshes[0], near = ([x,z]) => Math.hypot(m.position.x-x,m.position.z-z)<.02;
  assert.equal(m.parent,room.group);
  assert.ok(near(F.scan));
  for(let i=0;i<42;i++) step();
  assert.equal(till.meshes[0],m);
  assert.ok(near(F.give));
  for(let i=0;i<10;i++) step();
  assert.equal(till.meshes.length,0);
  assert.equal(m.parent,null);
  assert.equal(till.total,0);
  assert.equal(till.leave(),null);
  sp.dispose(); room.dispose();

  // Entering later in the same sale uses the remaining 2.6 s to
  // finish paying. The next 1.5 s belong to the walk to the door.
  v.away = 4.1;
  const later = open('conv',12.5,shop.name,{N,shop,low:true});
  const p = later.sp.crew.shoppers().find(p=>p.c===v.a.npc);
  assert.equal(p.st,'out');
  assert.equal(p.goods,goods);
  for (let i=0; i<20 && !p.pts; i++) await new Promise(ok=>setImmediate(ok));
  assert.ok(p.pts?.length);
  assert.ok(Math.abs(Math.hypot(p.x-v.state.x,p.z-v.state.z)-1.5*.85)<.01);
  later.sp.dispose(); later.room.dispose();
}

// A route round a fixture can take longer than the straight line to
// the cashier. Leaving the room must not let the customer cut across.
{
  const N = mkN(), shop = { name:'모퉁이', sk:'cafe', clockId:'corner', x:5, z:8 };
  let state;
  const v = { a:{ npc:citizens[4], ab:1 }, away:0, leave(t,s) { state=s; } };
  N.crowd = [v.a]; N.scenes = { shoppers:()=>[v] };
  const {sp,room} = open('cafe',12.5,shop.name,{N,shop,low:true});
  const F = sp.crew.F, p = sp.crew.shoppers().find(p=>p.c===v.a.npc);
  p.x = F.x+2; p.z = F.z+2; p.k = 1;
  p.pts = [[F.x+3,F.z+2],[F.x,F.z+2],[F.x,F.z]];
  sp.depart();
  assert.ok(Math.abs(state.atTill + 4/.85)<.01);
  assert.equal(state.points.length,2);
  sp.dispose(); room.dispose();
}
// Follow one customer past the cook and out through the till. A short
// absence during each phase must not add a second chair or a second sale.
for (const away of ['short','eating','till']) {
  const { createStreetScenes } = await import('../public/npc/street-scenes.js');
  const N = mkN(), G = { manifest:{worldId:'shared'}, life:{state:{}} }, diners = new Map();
  const door = { x:5, y:0, z:8, nx:-1, nz:0, front:{x:4.26,z:7.78} };
  const shop = { name:'국밥집', sk:'food', clockId:'dinner', x:5, z:8, doors:[door] };
  const scenes = N.scenes = createStreetScenes({ ok:()=>true, hidden:()=>true, rand:()=>.5,
    leaf:{ near:()=>[], take:()=>false } });
  const a = { npc:citizens[5], arch:'kr-worker', hs0:0, ab:1, x:5, y:0, z:8 };
  N.crowd = [a]; N.active = []; N.hide = new Set();
  const visit = { a, who:a.npc, d:door, shop, at:25, seen:0 };
  scenes.buying.push(visit);
  let t = 0, at = Date.UTC(2027,5,11,3,30);
  // Keep other orders out of the two long absences. Give the guest
  // the longest stay so the table record expires before the queue.
  const data = away === 'short' ? J : {...J,crowd:{...J.crowd,food:[[0,24,0]],stay:{...J.crowd.stay,food:[115,115]}}};
  const enter = () => open(shop.sk,12.5,shop.name,{ N, G, diners, shop, low:true, now:()=>at, J:data });
  let r = enter();
  const status = () => r.sp.info().list[N.guests.findIndex(q=>q.npc===a.npc)];
  const { stepGuest, lookFor } = await import('../public/npc/citizen-avatar.js');
  const { hashString, realHs } = await import('../public/npc/core.js');
  const h = 1.72, hM = h * realHs(a.npc,hashString(a.npc.uuid),h);
  const slots = new Map([[a.arch,{h}]]);
  const check = phase => {
    assert.equal(N.guests.filter(q=>q.npc?.uuid===a.npc.uuid).length,1,phase);
    assert.deepEqual(status().slice(2,4),['cust',phase]);
    const q = N.guests.find(q=>q.npc===a.npc);
    const body = stepGuest(q,slots,.03);
    assert.equal(body?.arch,a.arch);
    assert.equal(body.hs0,a.hs0);
    assert.equal(body.hM,hM);
    assert.deepEqual(body.avatar,lookFor(a.npc,a.arch,a.hs0,hM).avatar);
    assert.equal(a.ab,1);
    assert.ok(r.sp.info().seated<=8);
  };
  const tick = async () => { r.sp.update(.1,1.4,3); await new Promise(ok=>setImmediate(ok)); };
  const until = async test => {
    for(let i=0;i<6200&&!test();i++) await tick();
    assert.ok(test(),JSON.stringify(status()));
  };
  const along = async phase => {
    await until(()=>status()?.[3]===phase&&status()[4]==='walk');
    for(let i=0;i<5;i++)await tick();
    const p=back(.75);
    await tick();await tick();
    const q=status(), d = Math.hypot(q[5]-p[5],q[6]-p[6]);
    assert.ok(d<.85*.95+.03,JSON.stringify({phase,p,q,d}));
  };
  const leave = () => { r.sp.depart(); r.sp.dispose(); r.room.dispose(); };
  const advance = dt => {
    at += dt*1000;
    scenes.step(t+=dt,dt,N.crowd,0,0,14);
    r = enter();
  };
  // Finish walking to the table, order and eat before we return.
  if (away !== 'short') {
    check('in');
    for(let i=0;i<5;i++) await tick();
    leave();
    if (away === 'till') {
      const {meal,toTill,pause} = visit.state, end = meal.wait + meal.left;
      assert.ok(end >= diners.values().next().value.until);
      assert.ok(visit.at > end + toTill);
      advance(end + toTill + pause/2);
      check('pay');
      assert.equal(status()[4],'stand');
      assert.equal(r.sp.info().seated,0);
      leave();
      assert.equal(visit.state.meal,undefined);
      assert.ok(visit.at-t < 40);
      continue;
    }
    advance(94);
    check('eat');
    const [,,,,,x,z]=status();
    leave();
    const {meal} = visit.state;
    assert.equal(meal.people.length,1);
    assert.ok(meal.left>0);
    advance(meal.left+.2);
    check('pay');
    assert.ok(Math.hypot(status()[5]-x,status()[6]-z)<1.2);
    leave();
    assert.ok(visit.at-t<40,'the meal cannot start again during checkout');
    assert.equal(visit.state.meal,undefined);
    assert.deepEqual(G.life.state,{});
    continue;
  }
  const back = dt => {
    const p = status();
    leave();
    assert.equal(visit.state.ready,0);
    advance(dt);
    check(p[3]);
    const q = status();
    assert.ok(Math.hypot(q[5]-p[5],q[6]-p[6])<.85*dt+.03);
    return p;
  };
  // Turning to sit or stand must not send them back to the start of
  // the aisle. Their weight keeps shifting on the same chair.
  const cue = () => N.guests.find(q=>q.npc===a.npc)?.transfer;
  const turn = async entering => {
    await until(()=>cue()?.entering===entering && cue().stand>0 && cue().stand<.6);
    const {chair, stand} = cue();
    leave(); advance(.08);
    check(entering?'in':'pay');
    assert.equal(cue()?.chair,chair);
    assert.ok(Math.abs(cue().stand - stand - (entering ? -.08 : .08)/.38)<1e-6);
  };
  check('in');
  for(let i=0;i<4;i++) await tick();
  back(.1);
  await turn(true);
  await until(()=>status()?.[3]==='wait');
  back(.2);
  await until(()=>status()?.[3]==='eat');
  const chair = status().slice(5);
  back(1);
  assert.deepEqual(status().slice(5),chair);
  assert.ok(visit.at>25,'dining replaces the original short street estimate');
  await turn(false);
  await along('pay');
  await until(()=>status()?.[3]==='pay'&&status()?.[4]==='stand');
  back(.2);
  await until(()=>status()?.[3]==='out');
  await along('out');
  await until(()=>!status());
  leave();
  assert.equal(scenes.shoppers(shop).length,0);
  assert.equal(visit.at,t);
  assert.equal(visit.state.item,undefined);
  assert.deepEqual(G.life.state,{});
}
console.log('shop-people ok');
