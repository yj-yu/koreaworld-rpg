// 부동산, 학원 상담을 실제 city-interact로 눌러 보기 (가짜 DOM, transit-transfer.mjs 틀)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildInterior } from '../public/interact/interiors.js';
import { createCityInteract } from '../public/interact/city-interact.js';
import { atMealDoor, tableCompanion } from '../public/npc/bond-greeting.js';

const element = () => ({
  ownerDocument: globalThis.document, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  style: {}, dataset: {}, clientWidth: 360, clientHeight: 480, getContext: () => null,
  appendChild(el) { this.children.push(el); el.parentNode = this; }, append(...items) { for (const item of items) { item.remove(); this.appendChild(item); } }, prepend() {},
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(e => e !== this); this.parentNode = null; },
  set innerHTML(v) { for (const el of [...this.children]) el.remove(); },
  get firstChild() { return this.children[0]; }, addEventListener() {},
  setAttribute(key, value) { this[key] = value; },
  querySelectorAll(selector) {
    assert.equal(selector, '[aria-pressed]');
    return this.children.filter(row => 'aria-pressed' in row);
  },
});
const D = globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, defaultView: globalThis, createElement: element, body: element(), head: element(), getElementById: () => null, querySelector: () => null, addEventListener() {}, removeEventListener() {} };
Object.assign(globalThis, { window: globalThis, innerWidth: 360, innerHeight: 480, location: { search: '' }, addEventListener() {}, dispatchEvent() {}, fetch: async url => new Response(fs.readFileSync(url)), requestAnimationFrame() {}, cancelAnimationFrame() {} });
globalThis.__game = { hour: 14, weekday: 3 };
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camPitch: 0, yaw: 0 };
const toasts = [], wallet = { stats: () => ({ won: 1e5 }), addWon() {} };
let gu = '마포구';
let worker = null;
let wxNow = { mode: 'clear' };
const openPanel = (sido = null, keys = new Set(), scene = new THREE.Scene(), {root, coll, camera = new THREE.PerspectiveCamera()} = {}) => createCityInteract({ THREE, st, keys, coll, camera, scene, toXZ: () => [1e5, 1e5], velVec: new THREE.Vector3(), getPerson: () => new THREE.Group(), heightAt: () => 0, env: { tod: 'noon' }, npc: () => worker, toast: t => toasts.push(t), toLL: () => [37.5, 127], guAt: () => gu, quests: async () => wallet, traffic: () => ({ agents: [], regional: !!sido }), streamer: { root, nearestRoad: () => null, korea: { detectRegion: () => ({ sido }) } }, subway: () => ({ toggleModal() {} }), weather: () => wxNow });
const keys = new Set(), scene0 = new THREE.Scene(), ci = await openPanel(null, keys, scene0);
const all = (cls, el = D.body) => el.children.flatMap(e => e.className === cls ? [e] : all(cls, e));
// A paid row selects an item. Only the footer button commits the purchase.
function pay(row) {
  const card = row.parentNode.parentNode;
  const [confirm] = all('ci-confirm', card);
  row.onclick();
  assert.equal(row['aria-pressed'], 'true');
  assert.equal(confirm.hidden, false);
  return confirm.onclick();
}
const press = async c => { await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, ...c }); const rows = all('ci-row'); assert.ok(rows.length, 'rows ' + c.name); await ('aria-pressed' in rows[0] ? pay(rows[0]) : rows[0].onclick()); return toasts.at(-1); };
// A sign 8.5 m from the entrance is inside the horizontal shop radius at the roof landing.
{
  const sign = [0,8.5,3,'동네식당',0,0,-1,1], signInfo = [sign];
  const root = {children:[{children:[{userData:{signInfo}}]}]};
  const panel = await openPanel(null, undefined, undefined, {root, coll:{roofAt:()=>104}});
  const scan = () => { panel.update(.2); return panel.current?.kind; };
  st.pos.set(0,0,0);
  assert.equal(scan(),'lift');
  const timeout = globalThis.setTimeout;
  try {
    globalThis.setTimeout = fn => fn();
    assert.ok(panel.use());
    assert.equal(st.pos.z,4);
    assert.equal(scan(),'down');
    worker = {life:{goal:{name:sign[3], shop:'food', cat:0, x:0, z:8.5, sx:0, sz:8.5}}};
    assert.equal(scan(),'down');
    assert.ok(panel.use());
    assert.deepEqual(st.pos.toArray(),[0,0,0]);
    assert.equal(scan(),'shop');
  } finally { globalThis.setTimeout = timeout; worker = null; }
  st.pos.set(0,0,8.5);
  assert.equal(scan(),'shop');
  signInfo.length = 0;
  assert.equal(scan(),'shop'); // brief streaming gap, same floor
  st.pos.y = 104;
  assert.notEqual(scan(),'shop'); // same XZ, stale prompt
  signInfo.push(sign);
  assert.notEqual(scan(),'shop');
  sign[2] = 107;
  assert.equal(scan(),'shop'); // a real sign on this level
  st.pos.set(0,0,0);
}
// The 2F and 3F clinics in Gongdeok use one XZ anchor. Moving along
// the normal must reach both, without toggling on tiny changes of distance.
{
  const clinic = (y,name,floor) => [21,32,y,name,2,0,1,floor];
  const lower = clinic(4.5,'공덕마디탄탄의원',2), higher = clinic(5.3,'한스비뇨기과의원',3);
  for (const signInfo of [[lower,higher],[higher,lower]]) {
    const root = {children:[{children:[{userData:{signInfo}}]}]};
    const panel = await openPanel(null, undefined, undefined, {root});
    const check = (d, row) => {
      st.pos.set(21,0,32+d);
      panel.update(.2);
      const {x,z,name} = panel.current;
      assert.deepEqual([x,z,name],[21,32,row[3]]);
    };
    check(1,lower); check(3.05,lower); check(3.4,higher);
    check(2.95,higher); check(2.6,lower);
    worker = {life:{goal:{shop:'clinic',name:higher[3],cat:2,x:21,z:32,sx:21,sz:32}}};
    check(1,higher);
    worker = null;
    signInfo.push(clinic(6.2,'동네약국',4));
    check(1,lower); check(2.8,higher); check(4.6,signInfo[2]);
  }
  st.pos.set(0,0,0);
}
// 영업 시각, 배치, 지갑의 비동기 결과를 실제 E 키 경로로 함께 확인한다.
{
  const scene = new THREE.Scene(), old = wallet.addWon, paid = [], receipts = [];
  const stall = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
  stall.name = 'market-stall-awning';
  stall.setMatrixAt(0, new THREE.Matrix4().makeTranslation(592, 38, 426));
  scene.add(stall);
  const panel = await openPanel(null,new Set(),scene);
  wallet.addWon = n => paid.push(n);
  worker = { life: { n: { age: 28 }, manual: (...args) => receipts.push(args) } };
  const scan = h => { __game.hour = h; panel.update(.2); return panel.current?.kind; };
  st.pos.set(592,38,427); __game.month = 7;
  assert.equal(scan(14),undefined); assert.equal(scan(16),'street');
  st.pos.y = 48; assert.equal(scan(16),undefined);
  st.pos.y = 38;
  for (const change of ['close','hide','leave','cancel','order']) {
    assert.equal(scan(22.5),'street'); assert.ok(panel.use());
    assert.ok(all('ci-sub').some(p => p.textContent.includes('16:00') && p.textContent.includes('23:00')));
    const row = all('ci-row')[0];
    assert.equal(row.children[0].textContent, '떡볶이');
    const pending = [pay(row),pay(row)];
    if (change === 'close') __game.hour = 23;
    if (change === 'hide') stall.visible = false;
    if (change === 'leave') st.pos.x += 10;
    if (change === 'cancel') panel.close();
    await Promise.all(pending);
    assert.equal(panel.open,false);
    if (change !== 'order') assert.deepEqual([paid,receipts],[[],[]]);
    stall.visible = true; st.pos.x = 592;
  }
  assert.deepEqual(paid,[-4000]); assert.deepEqual(receipts,[['street',['떡볶이'],J.t.stallFood,4000]]); // 12차: 낸 값도 일과 완료에 넘긴다 (life-pay)
  assert.equal(scan(23),undefined);
  stall.name = 'hanriver-ramen-kiosk';
  const river = await openPanel(null,new Set(),scene);
  river.update(.2); assert.equal(river.current.kind,'ramen');
  stall.geometry.dispose(); stall.material.dispose(); stall.dispose();
  wallet.addWon = old; worker = null; st.pos.set(0,0,0);
  delete __game.month; __game.hour = 14; toasts.length = 0;
}
// A sign on the far side of the pavement must yield to a newly
// loaded counter. Its vendor's side never captures the shop prompt.
{
  const scene = new THREE.Scene();
  const street = await openPanel(null,new Set(),scene);
  const row = {kind:'shop',sk:'info',x:570,z:318,r:5,name:'가게',label:'가게',icon:''};
  street.register({ near(x,z,out) { out.push({...row,d:Math.hypot(x-row.x,z-row.z)}); } });
  const node = new THREE.Object3D();
  node.name = 'myeongdong-central'; node.count = 1;
  node.instanceMatrix = {array:new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(573,0,318).elements};
  const at = x => { st.pos.set(x,0,318); street.update(.2); return street.current?.kind; };
  __game.hour = 18;
  assert.equal(at(574.2),'shop');
  scene.userData.myeongdongStalls = () => node;
  assert.equal(at(574.2),'street');
  assert.equal(at(571.9),'shop');
  assert.equal(at(574.2),'street');
  delete scene.userData.myeongdongStalls;
  assert.equal(at(574.2),'shop');
  __game.hour = 14; st.pos.set(0,0,0);
}
// 첫날 밤에 고른 간식과 이튿날 친구와 다시 찾은 같은 매대. 실내 합석 기록은 별개다.
{
  const scene = new THREE.Scene(), panel = await openPanel(null,new Set(),scene);
  const node = Object.assign(new THREE.Object3D(),{name:'myeongdong-central',count:1});
  scene.userData.myeongdongStalls = () => node;
  const saved = { timer:setTimeout, now:Date.now, add:wallet.addWon };
  const store = new Map(), key = 'seoulworld-rpg.life.v1', serve = [], paid = [];
  const owner = {n:{uuid:'me1',age:31},done:new Set()}, other = {n:{uuid:'other'}};
  let button, reads = 0;
  Object.defineProperty(all('ci-prompt').at(-1), 'innerHTML', { set:value => { button = value; } });
  const approach = (x=573) => {
    node.instanceMatrix = {array:new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(x,0,318).elements};
    st.pos.set(x+1.2,0,318); panel.update(.2);
    assert.equal(panel.current?.kind,'street');
    return button;
  };
  const visit = x => {
    approach(x); assert.ok(panel.use());
    assert.ok(all('ci-sub').some(p => p.textContent.includes('추정')));
    return all('ci-row').map(r => r.children[0].textContent);
  };
  const leave = () => { const msg = all('ci-sub')[0].textContent; panel.close(); return msg; };
  let now = Date.UTC(2026,6,15,11);
  try {
    Date.now = () => now;
    globalThis.setTimeout = (f,ms) => ms === 1500 ? serve.push(f) : queueMicrotask(f);
    globalThis.localStorage = { getItem(k) { if (k===key) reads++; return store.get(k); }, setItem:(k,v)=>store.set(k,v) };
    __game.manifest = {worldId:'seoul-world'}; __game.hour = 20; __game.month = 7;
    const calls = [];
    worker = {life:owner, greetStall(c) {
      calls.push([worker.life.n.uuid,__game.manifest.worldId,c.x,c.z]);
      return calls.length > 1; // busy on the first scan
    }};
    wallet.addWon = n => paid.push(n);
    assert.deepEqual(visit(),['떡볶이','어묵 꼬치','찐 옥수수']);
    const skew = all('ci-row')[1];
    await Promise.all([pay(skew),pay(skew)]);
    assert.deepEqual(paid,[-1000]); assert.equal(panel.beforeBody(),false);
    const { recentSpend } = await import('../public/lib/spend-log.js');
    assert.deepEqual(recentSpend().map(r => r.slice(2)),[['명동8길 어묵 꼬치',1000]]);
    assert.ok(!store.has(key));
    assert.match(approach(),/노점에서 사 먹기/);
    serve.shift()();
    assert.match(approach(),/어묵 꼬치 먹던 노점/);
    const before = reads;
    for (let i=0; i<8; i++) assert.match(approach(),/어묵 꼬치 먹던 노점/);
    assert.match(approach(582),/노점에서 사 먹기/);
    assert.equal(reads,before,'standing or passing another stall must not poll storage');
    const state = JSON.parse(store.get(key));
    assert.equal(state.stallOrders[0][1],'어묵 꼬치');
    __game.life = {state:{}};
    assert.match(approach(),/노점에서 사 먹기/,'live inventory replaces the earlier snapshot');
    __game.life = {state};
    now += 86400000; __game.weekday = 4;
    assert.equal(visit(582)[0],'떡볶이'); leave();
    worker.life = other; assert.equal(visit()[0],'떡볶이'); leave();
    assert.match(approach(),/노점에서 사 먹기/);
    worker.life = owner; __game.manifest.worldId = 'other';
    assert.match(approach(),/노점에서 사 먹기/);
    assert.equal(visit()[0],'떡볶이'); leave(); __game.manifest.worldId = 'seoul-world';
    assert.match(approach(),/어묵 꼬치 먹던 노점/);
    assert.deepEqual(paid,[-1000],'recognizing a stall is not a purchase');
    assert.equal(visit()[0],'어묵 꼬치');
    assert.equal(all('ci-row')[0].children[1].textContent,(1000).toLocaleString()+'원');
    assert.equal(leave(),'지난번처럼 어묵 꼬치 드릴까요?');
    // Standing by the counter, changing bodies, or trying another world is not a return.
    assert.deepEqual(calls,[]);
    approach(582); __game.hour = 21.5;
    approach(); assert.equal(calls.length,1);
    approach(); assert.equal(calls.length,2);
    st.pos.set(576.9,0,318); panel.update(.2);
    assert.equal(panel.current,null);
    for (let i=0;i<6;i++) { visit(); leave(); }
    assert.deepEqual(calls,Array(2).fill(['me1','seoul-world',573,318]));
    assert.deepEqual(paid,[-1000]);
    __game.hour = 20;
    const w = owner.lastWalk = {id:'p',at:now,body:owner.n.uuid,day:owner.done,start:19,end:21,revision:3};
    const friend = {npc:{uuid:'p',age:35,anchors:{home:{}},plan:[[]]},activity:'social_chat',x:574,z:319,y:0,shared:w};
    const bond = {friends:true,at:now,revision:3};
    worker.takeCompanion = (c,preview) => {
      assert.equal(preview,true);
      if (atMealDoor(w,friend,c)) return tableCompanion(owner,friend,bond,now,20,st,{});
    };
    visit(); assert.equal(leave(),'같이 오셨네요. 지난번에 드신 어묵 꼬치도 있어요.');
    assert.ok(!w.entered && !state.dining && !state.autoOrders);
    w.request = {}; visit(); assert.ok(!leave().includes('같이')); delete w.request;
    friend.x += 4; visit(); assert.ok(!leave().includes('같이')); friend.x -= 4;
    now += 30001; visit(); assert.ok(!leave().includes('같이'));
    // A failed order should mention a real dish the guest can afford.
    // Neither the accepted menu order nor the remembered dish may change.
    const stats = wallet.stats, balanceBefore = paid.slice();
    try {
      const options = visit(), hours = all('ci-sub')[1].textContent;
      let funds = 1000;
      wallet.stats = () => ({won:funds});
      await pay(all('ci-row')[1]);
      assert.deepEqual(all('ci-sub').map(p=>p.textContent), [(3000).toLocaleString()+'원이 더 필요해요. 어묵 꼬치 어떠세요?', hours]);
      assert.deepEqual(all('ci-row').map(r=>r.children[0].textContent), options);
      funds = 0;
      await pay(all('ci-row')[0]);
      assert.deepEqual(all('ci-sub').map(p=>p.textContent), ['이 주문에는 '+(1000).toLocaleString()+'원이 더 필요해요.', hours]);
      assert.deepEqual(paid, balanceBefore);
      assert.equal(serve.length,0);
      assert.equal(state.stallOrders[0][1],'어묵 꼬치');
    } finally { wallet.stats = stats; panel.close(); }
    visit(); wallet.addWon = () => false; await pay(all('ci-row')[1]); panel.close();
    assert.ok(!serve.length); assert.equal(state.stallOrders[0][1],'어묵 꼬치');
    wallet.addWon = n => paid.push(n);
    visit(); await pay(all('ci-row')[1]); worker.life = other; serve.shift()(); worker.life = owner;
    assert.equal(state.stallOrders[0][1],'어묵 꼬치');
    visit(); await pay(all('ci-row')[2]); serve.shift()();
    assert.equal(state.stallOrders.length,1); assert.equal(state.stallOrders[0][1],'찐 옥수수');
    assert.match(approach(),/찐 옥수수 먹던 노점/);
    now = Date.UTC(2026,11,16,11); __game.month = 12; __game.weekday = 3;
    assert.match(approach(),/노점에서 사 먹기/);
    approach(582);
    const winter = visit();
    assert.equal(calls.length,2,'no cue for a dish which has left the menu');
    assert.equal(winter[0],'떡볶이'); assert.ok(!winter.includes('찐 옥수수'));
    assert.ok(!leave().includes('지난번'));
  } finally {
    panel.close(); worker = null; st.pos.set(0,0,0);
    delete __game.manifest; delete __game.life; delete __game.month; __game.hour = 14; __game.weekday = 3;
    Date.now = saved.now; globalThis.setTimeout = saved.timer; wallet.addWon = saved.add;
    delete globalThis.localStorage; toasts.length = 0;
  }
}
// Read the actual interaction rows at a fixed open hour. A dental or
// traditional clinic must not be given a general clinic's vaccinations.
{
  const saved=Date.now;
  try {
    Date.now=()=>Date.UTC(2026,11,16,5);
    for(const [name,kind] of [['경희한의원','kmed'], ['서울치과의원','dent'], ['연세내과의원','hosp']]) {
      await ci.run({kind:'shop', sk:'hosp', inRoom:true, x:-8.7, z:19.7, name, cat:2, icon:'🏥'});
      const rows=all('ci-row').map(row=>row.children[0].textContent);
      assert.ok(rows.includes(J.menu[kind][0][0]), name+' '+rows);
      for (const other of ['kmed','dent','hosp']) if (other!==kind) {
        for (const [service] of J.menu[other]) assert.ok(!rows.includes(service),name+' '+service);
      }
      if (kind==='dent') assert.ok(rows.includes(J.menu.dent[1][0]));
    }
  } finally { ci.close(); Date.now=saved; }
}
// 실제 계산대 카드와 결제 금액. 지갑 한 번으로 같은 업종의 가게를 바꿔도 메뉴와 값이 남지 않는다.
{
  // 선불 주문의 실제 1.5초 대기가 아래 실내 정산 시계와 섞이지 않게 한다.
  const counter = await openPanel(), regional = await openPanel('전북'), prior = wallet.addWon;
  const paid = [], receipts = [];
  worker = { life: { n: { age: 28 }, manual: (...args) => receipts.push(args.slice(0, 3)) } };
  wallet.addWon = n => paid.push(n);
  for (const [shop, name, dish, price] of [[counter, '와플샵', '사과잼 와플', 3200], [counter, '장수왕만두', '고기만두', 5500],
    [regional, '장수왕만두', '고기만두', 5100 /* 5,500 x 전북 외식 물가 .92(참가격 2026-08) */], [counter, '은행골', '모둠초밥', 14000], [counter, '동네식당', J.meal.food[0], J.meal.food[1]]]) {
    await shop.run({ kind: 'shop', sk: 'food', name, x: 0, z: 0, cat: 0, icon: '🍚', inRoom: true });
    const row = all('ci-row')[0];
    assert.equal(row.children[0].textContent, dish);
    assert.equal(row.children[1].textContent, price.toLocaleString() + '원');
    assert.ok(all('ci-sub').some(el => el.textContent.includes('추정')));
    await Promise.all([pay(row), pay(row)]);
    assert.deepEqual(paid.splice(0), [-price]);
    assert.deepEqual(receipts.splice(0), [['food', [dish], name]]);
  }
  // 앉아서 주문한 뒤 계산대에 들르지 않고 퇴장해도 지갑과 시민 기억에 같은 상호가 남는다.
  const saved = { now: Date.now, timer: setTimeout, create: D.createElement }, store = new Map();
  const context = new Proxy({ measureText: () => ({ width: 20 }) }, { get: (o,k) => o[k] ?? (() => {}) });
  D.createElement = () => Object.assign(element(), { getContext: () => context });
  globalThis.localStorage = { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v) };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
  // With no rendered frames the doorway timer passes true to complete the walk.
  const fastTimer = (f, ms, ...args) => queueMicrotask(() => f(...args));
  globalThis.setTimeout = fastTimer;
  Date.now = () => Date.UTC(2026,11,16,5);
  const c = { kind: 'shop', sk: 'food', name: '와플샵', x: 0, z: 0, cat: 0, icon: '🍚' };
  // Entering waits for modules and a fade. A later possession or warp takes precedence.
  for (const swap of [true, false]) {
    const priorWorker = worker;
    const request = ci.run(c);
    if (swap) { ci.beforeBody(); worker = { life: { n: { uuid: 'another', age: 32 } } }; }
    else st.pos.x = 45;
    await request;
    assert.ok(!ci.inside && st.pos.x === (swap ? 0 : 45), swap ? 'stale shop after possession' : 'stale shop after warp');
    st.pos.x = 0; worker = priorWorker;
  }
  // A sudden step cancels the approach even within the shop's seven-metre entry range.
  const interrupted = ci.run(c);
  st.pos.x = 3; st.seat(1 / 60);
  await interrupted;
  assert.ok(!ci.inside && st.pos.x === 3, 'stale shop after interrupted approach');
  st.pos.x = 0;
  // Same entrance on the pavement, two different views through the glass.
  {
    const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene();
    const shop = await openPanel(null, new Set(), scene, { camera });
    const G = globalThis.__game;
    G.renderer = { isWebGLRenderer: true, clearDepth() {}, render() {} };
    for (const floorY of [4.2, undefined]) {
      const level = floorY ?? 0;
      await shop.run({ ...c, floorY });
      assert.ok(shop.inside);
      st.seat(1 / 60);
      assert.equal(st.pos.y, level);
      camera.position.copy(st.pos); camera.position.y += 1.6;
      const here = camera.position.clone();
      st.window(true);
      assert.equal(camera.position.y, level + 1.6);
      scene.userData.outlook.toRoom();
      assert.ok(camera.position.equals(here));
      shop.exitRoom();
      assert.equal(st.pos.y, 0);
      assert.equal(scene.userData.outlook, null);
    }
    delete G.renderer;
  }
  const { recentSpend } = await import('../public/lib/spend-log.js');
  // Approach a real chair with A still down (the phone stick sets the
  // same key). A second E before the next offer must not stand us up.
  {
    await ci.run(c);
    const tick = () => { st.seat(1 / 30); ci.update(1 / 30); };
    for (let i = 0; i < 30; ++i) tick();
    keys.add('KeyA');
    for (let i = 0; i < 75 && ci.current?.kind !== 'seat'; ++i) tick();
    const chair = ci.current;
    assert.equal(chair?.kind, 'seat');
    ci.use();
    st.seat(1 / 30);
    assert.equal(st.seat.netPose()?.sit, chair.seatHeight, 'carried movement keeps the chair');
    ci.use();
    assert.ok(st.seat.netPose(), 'retry before the first seated scan');
    for (let i = 0; i < 7; ++i) tick();
    assert.equal(ci.current?.label, J.t.seatOrder);
    ci.use();
    assert.ok(ci.open, 'the next offer opens the menu');
    ci.close();
    ci.use();
    assert.ok(st.seat.netPose() && !ci.open, 'the press that closed the menu cannot also leave the chair');
    tick();
    assert.equal(ci.current?.label, J.t.seatOrder, 'the order prompt returns on the next frame');
    ci.use();
    assert.ok(ci.open);
    ci.use(); // Dismiss with E, then press again before the next frame.
    ci.use();
    assert.ok(st.seat.netPose() && !ci.open);
    tick();
    keys.clear(); st.seat(1 / 30);
    assert.ok(st.seat.netPose(), 'releasing the stick keeps the chair');
    keys.add('KeyA'); st.seat(1 / 30);
    assert.equal(st.seat.netPose(), null, 'pressing the same direction again stands up');
    assert.equal(ci.current, null, 'no stale ordering prompt after standing');
    ci.run(chair); st.seat(1 / 30);
    assert.ok(st.seat.netPose());
    keys.add('ArrowUp'); st.seat(1 / 30);
    assert.equal(st.seat.netPose(), null, 'another direction works while A is still held');
    keys.clear();
    ci.run(chair); tick();
    const original = worker;
    worker = { life: { n: { uuid: 'next-visitor', age: 30 } } };
    ci.use();
    assert.ok(!ci.open && !st.seat.netPose(), 'a different visitor cannot open the prior order');
    worker = original;
    ci.exitRoom();
  }
  for (const counter of [false, true]) {
    await ci.run(c);
    assert.ok(ci.inside);
    ci.run({ kind: 'seat', x: -.35, z: -2.75, yaw: Math.PI, y: 0, seatHeight: .47 });
    await ci.run({ ...c, inRoom: true });
    const order = all('ci-row')[1];
    assert.equal(order.children[0].textContent, '생크림 와플');
    await pay(order);
    assert.equal(paid.length, 0);
    let pending;
    if (counter) {
      keys.add('KeyW'); st.seat(1 / 60); keys.clear();
      await ci.run({ ...c, inRoom: true });
      pending = pay(all('ci-row')[0]);
    }
    ci.exitRoom(); ci.exitRoom();
    await pending;
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(paid.splice(0), [-3800]);
    assert.deepEqual(receipts.splice(0), [['food', ['생크림 와플'], c.name]]);
    assert.deepEqual(recentSpend().map(r => r.slice(2)), [[c.name, 3800]]);
    store.clear();
  }
  // An old timer can already be queued when a diner stands up. Even at
  // the same chair, it cannot cancel or deliver the replacement order.
  {
    const due = [];
    globalThis.setTimeout = (f, ms, ...args) => {
      if (ms === 9000) due.push(f);
      else fastTimer(f, ms, ...args);
    };
    await ci.run(c);
    const again = async () => {
      ci.run({kind:'seat', x:-.35, z:-2.75, y:0, yaw:Math.PI, seatHeight:.47});
      ci.update(.2); ci.use(); ci.update(.2);
      assert.ok(ci.open);
      await pay(all('ci-row')[1]);
      // A second E two frames after confirming used to cancel this order.
      for (let i = 0; i < 2; i++) { st.seat(1 / 60); ci.update(1 / 60); }
      ci.use();
      assert.ok(ci.open && st.seat.netPose(), 'still seated with the waffle on the way');
      ci.close();
    };
    await again();
    keys.add('KeyW'); st.seat(1/60); keys.clear();
    assert.equal(ci.beforeBody(), undefined);
    await again();
    assert.equal(due.length, 2);
    due[0](); due[1](); due[0]();
    ci.exitRoom(); await ci.beforeBody();
    assert.deepEqual(paid.splice(0), [-3800]);
    assert.deepEqual(receipts.splice(0), [['food',['생크림 와플'],c.name]]);
    store.clear(); globalThis.setTimeout = fastTimer;
  }
  // 실제 직원이 있는 카페. 선불 직후 영수증만으로 자리를 기억하지 않고, 마실 때까지 앉아 있어야 한다.
  const cafe = { ...c, sk: 'cafe', name: '메가MGC커피', x: -2342.3, z: 9403, icon: '☕' };
  // Use the left chair nearest the entrance for this storefront's layout.
  // A position from the former fixed plan can be empty floor.
  const room = buildInterior(THREE, 'cafe', cafe.name, J.menu.cafe, cafe.sk, { shop: cafe, real: true });
  const [sx, sz, yaw, seatHeight] = room.seats.filter(([x]) => x < room.door[0] - .5).sort((a,b) => b[1]-a[1])[0];
  room.dispose();
  const G = globalThis.__game;
  const signals = [];
  G.nationsim = { observe: (...args) => signals.push(args) };
  let savedSeat, serve;
  G.life = { state: {}, save() { savedSeat = JSON.stringify(this.state); } };
  worker = { life: { n: { uuid: 'visitor', age: 28 } }, ready: true, pool: () => [{ uuid: 'counter', age: 28 }] };
  // A visit can still be cancelled while the renderer prepares the room.
  {
    const walk = worker.life.lastWalk = { id: 'peer' };
    const peer = { uuid: walk.id, age: 33, displayName: '동행' };
    worker.takeCompanion = (shop, preview, admission) => {
      if (walk.entered || shop !== c) return;
      if (!preview && admission?.walk === walk) walk.entered = true;
      return peer;
    };
    let compiles = 0;
    G.renderer = { isWebGLRenderer: true, compile() { if (++compiles === 1) ci.beforeBody(); } };
    await ci.run(c);
    assert.ok(compiles && !ci.inside && !worker.guestOnly);
    assert.ok(!walk.entered, 'a cancelled visit must leave the walk available');
    delete G.renderer;
    await ci.run(c);
    assert.ok(ci.inside && walk.entered && ci.people().list.some(r => r[3] === 'company'));
    ci.exitRoom();
    delete worker.takeCompanion;
    delete worker.life.lastWalk;
  }
  for (const receive of [false, true]) {
    await ci.run(cafe);
    const [ox, y, oz] = ci.people().o;
    ci.run({ kind: 'seat', x: ox + sx, z: oz + sz, yaw, y, seatHeight });
    await ci.run({ ...cafe, inRoom: true });
    globalThis.setTimeout = (f, ms, ...args) => ms === 1500 ? (serve = () => f(...args)) : fastTimer(f, ms, ...args);
    await pay(all('ci-row')[0]);
    assert.deepEqual(paid.splice(0), [-3500]); assert.equal(savedSeat, undefined);
    if (!receive) { keys.add('KeyW'); st.seat(1 / 60); keys.clear(); }
    assert.equal(ci.beforeBody(), false, 'give the drink to the payer first');
    serve(); ci.exitRoom(); assert.notEqual(ci.beforeBody(), false);
    assert.equal(!!savedSeat, receive);
  }
  G.life.state = JSON.parse(savedSeat);
  assert.deepEqual(G.life.state.dining[0].slice(1,4), [sx, sz, yaw]);
  await ci.run(cafe);
  assert.equal(toasts.at(-1), J.t.oldSeatLeft);
  ci.exitRoom();
  // Loading a pre-refit receipt should lead to the corresponding chair.
  G.life.state.dining[0].splice(1,3,-1.75,2.2,-Math.PI/2);
  toasts.length = 0;
  await ci.run(cafe);
  assert.equal(toasts.at(-1), J.t.oldSeatLeft);
  ci.exitRoom();
  // 후불 식당에서 받았으면 나갈 때 기억한다. 다시 들어가 먼저 스친 옆자리 문구에 묶이지 않아야 한다.
  globalThis.setTimeout = fastTimer;
  await ci.run(c);
  const [ox, y, oz] = ci.people().o;
  ci.run({ kind: 'seat', x: ox - 3.25, z: oz + 4.1, yaw: Math.PI, y, seatHeight: .47 });
  worker.life.manual = (...args) => receipts.push(args.slice(0, 3));
  await ci.run({ ...c, inRoom: true }); await pay(all('ci-row')[1]);
  assert.equal(ci.beforeBody(), false); assert.equal(toasts.at(-1), J.t.waitMeal);
  for (let i = 0; i < 350; i++) { st.seat(.2); if (i % 5 === 0) await new Promise(r => setImmediate(r)); }
  assert.equal(JSON.parse(savedSeat).dining.length, 1);
  ci.update(.2); assert.ok(ci.current?.inRoom);
  const oldSpends = recentSpend(), priorStats = wallet.stats;
  wallet.then = (_, reject) => reject(new Error('wallet offline'));
  assert.equal(await ci.beforeBody(), false); delete wallet.then;
  assert.equal(toasts.at(-1), J.t.payUnavailable);
  wallet.stats = () => ({ won: 500 });
  assert.equal(await ci.beforeBody(), false); wallet.stats = priorStats;
  assert.deepEqual([paid, receipts, recentSpend()], [[], [], oldSpends]);
  assert.deepEqual(signals, [], 'a coffee, an unpaid tab and a failed debit are not paid meals');
  assert.equal(JSON.parse(savedSeat).dining.length, 1);
  const a = ci.beforeBody(), b = ci.beforeBody();
  ci.exitRoom(); assert.deepEqual(await Promise.all([a, b, ci.beforeBody()]), [true, true, true]);
  assert.deepEqual(receipts.splice(0), [['food', ['생크림 와플'], c.name]]);
  assert.equal(recentSpend().length, oldSpends.length + 1);
  assert.deepEqual(signals.splice(0), [['meal']], 'counter, exit and body switch share one receipt');
  assert.equal(ci.current, null, 'cannot re-open an indoor order just after stepping outside');
  assert.deepEqual(paid.splice(0), [-3800]);
  G.life.state = JSON.parse(savedSeat);
  assert.equal(G.life.state.dining.length, 2);
  // Approach with the original outdoor camera facing directly out of the shop.
  Object.assign(st, { camYaw: 3.0165, camPitch: .28, camDist: 7, yaw: 6.1581 });
  const view = () => [st.camYaw, st.camPitch, st.camDist, st.yaw, ...st.pos.toArray()];
  const before = view();
  await ci.run(c);
  assert.equal(st.camYaw, 0);
  assert.equal(st.yaw, Math.PI);
  assert.ok(st.camDist > 1.7 && st.camDist < 3, 'camera stays inside the front wall');
  const [rx, , rz] = ci.people().o;
  const lookup = D.getElementById, prompt = all('ci-prompt')[0];
  for (const folded of [false, true]) {
    D.getElementById = id => id === 'ci-ui' ? { classList: { contains: cls => folded && cls === 'mini' } } : lookup(id);
    ci.update(.2);
    assert.equal(ci.current?.kind, 'exit');
    assert.equal(prompt.style.display, folded ? 'block' : 'none', 'no second free exit next to the dock');
  }
  D.getElementById = lookup;
  // The first frame now starts 55 cm further into the room. Walk back to the
  // same cross aisle behind the chairs, then pass the neighbouring seat.
  for (const [k, n] of [['KeyS', 7], ['KeyA', 15]]) {
    keys.add(k);
    for (let i = 0; i < n; i++) { st.seat(.1); ci.update(.1); }
    keys.clear();
    if (k === 'KeyS') assert.ok(st.pos.z - rz > 4.4 && st.pos.z - rz < 4.65, 'clear of the chair backs');
  }
  assert.ok(Math.abs(st.pos.x - rx + 3.3) < .01, 'walked to the remembered seat');
  ci.update(.2);
  assert.equal(ci.current.label, J.t.sitAgain); ci.use(); st.seat(.1);
  assert.ok(Math.abs(st.pos.x - ci.people().o[0] + 3.25) < .001);
  assert.ok(Math.abs(st.pos.z - rz - 4.1) < .001);
  // A real main returns once at the top. A second tap appends to the same bill.
  const menu = async () => { await ci.run({ ...c, inRoom:true }); return all('ci-row'); };
  const usual = await menu();
  assert.equal(usual[0].children[0].textContent,'생크림 와플');
  assert.equal(usual.filter(row => row.children[0].textContent === '생크림 와플').length,1);
  assert.equal(usual[0].children[1].textContent,'3,800원');
  assert.ok(all('ci-sub')[0].textContent.includes('생크림 와플'));
  wallet.stats = () => ({ won: 3500 });
  await pay(usual[0]);
  assert.ok(ci.open, 'unaffordable order stays at the menu');
  assert.equal(ci.beforeBody(), undefined);
  assert.match(toasts.at(-1), /3,800/);
  await pay(all('ci-row').find(row => row.children[0].textContent === '사과잼 와플'));
  wallet.stats = () => ({ won: 6000 });
  const more = await menu();
  assert.equal(more[0].children[0].textContent,'생크림 와플');
  assert.ok(!all('ci-sub').some(row => row.textContent.includes('생크림 와플')));
  await pay(more[0]);
  assert.match(toasts.at(-1), /7,000/, 'include the first order when checking funds');
  wallet.stats = priorStats;
  ci.exitRoom();
  await new Promise(r => setImmediate(r));
  assert.equal(toasts.at(-1),J.t.tabSkipped);
  assert.deepEqual([paid,receipts],[[],[]], 'no meal receipt for an unserved order');
  assert.deepEqual(signals, []);

  await ci.run(c);
  ci.run({kind:'seat',x:ox-3.25,z:oz+4.1,yaw:Math.PI,y,seatHeight:.47});
  const order = (await menu()).find(row => row.children[0].textContent === '사과잼 와플');
  await Promise.all([pay(order), pay(order)]);
  for (let i=0; i<350; i++) { st.seat(.2); if (!(i%5)) await new Promise(r=>setImmediate(r)); }
  await pay((await menu()).find(row => row.children[0].textContent === '생크림 와플'));
  ci.exitRoom();
  await ci.beforeBody();
  assert.deepEqual(paid.splice(0),[-3200]);
  assert.deepEqual(receipts.splice(0),[['food',['사과잼 와플'],c.name]]);
  assert.deepEqual(signals.splice(0), [['meal']]);
  assert.equal(JSON.parse(savedSeat).dining[0][4],'사과잼 와플');
  // Stand during order taking, return to the same chair, then cross two
  // tables as the waiter approaches. Only the final dish should arrive.
  {
    await ci.run(c);
    const walk = (key,n) => {
      keys.add(key);
      for (let i=0; i<n; i++) { st.seat(.1); ci.update(.1); }
      keys.clear(); st.seat(.05); ci.update(.2);
    };
    const request = async dish => {
      assert.equal(ci.current?.kind,'seat');
      ci.use(); st.seat(.05); ci.update(.2);
      assert.ok(st.seat.netPose()); ci.use();
      const row = all('ci-row').find(r=>r.children[0].textContent===dish);
      await Promise.all([pay(row),pay(row)]);
      assert.equal(ci.beforeBody(),false);
    };
    const waiter = () => ci.people().list.find(p=>p[2]==='server');
    const until = async ready => {
      for (let i=0; i<380 && !ready(); i++) {
        st.seat(.2); if (!(i%5)) await new Promise(r=>setImmediate(r));
      }
      assert.ok(ready());
    };
    let eaten = 0;
    const dispatch = globalThis.dispatchEvent;
    globalThis.dispatchEvent = e => {
      if (e.type==='koop:act' && e.detail.fx==='eat') eaten++;
      return dispatch(e);
    };
    walk('KeyS',7); walk('KeyA',15);
    await request('사과잼 와플'); st.seat(.05);
    assert.equal(waiter()[3],'take');
    walk('KeyD',1); walk('KeyA',1);
    assert.equal(ci.beforeBody(),undefined,'the first chair has released its order');
    await request('사과잼 와플');
    await until(()=>waiter()[3]==='bring' && waiter()[4]==='walk');
    walk('KeyD',15); walk('KeyW',10);
    assert.notEqual(waiter()[3],'bring','the waiter leaves the old table');
    await request('사과잼 와플');
    walk('KeyD',10);
    await request('생크림 와플');
    await until(()=>eaten>0);
    const a = ci.beforeBody(), b = ci.beforeBody();
    ci.exitRoom(); ci.exitRoom();
    assert.deepEqual(await Promise.all([a,b,ci.beforeBody()]),[true,true,true]);
    globalThis.dispatchEvent = dispatch;
    assert.equal(eaten,1);
    assert.deepEqual(paid.splice(0),[-3800]);
    assert.deepEqual(receipts.splice(0),[['food',['생크림 와플'],c.name]]);
    assert.deepEqual(signals.splice(0),[['meal']]);
  }
  G.life.state.dining[0][4] = '동지 팥죽';
  await ci.run(c);
  ci.run({kind:'seat',x:ox-3.25,z:oz+4.1,yaw:Math.PI,y,seatHeight:.47});
  await menu();
  assert.ok(!all('ci-sub').some(row=>row.textContent.includes('동지 팥죽')), 'never suggest an unavailable dish');
  ci.exitRoom();
  // 명동의 실제 음식명 간판으로 다른 메뉴를 고른 뒤, 저장을 다시 읽고 첫 줄과 가격을 확인한다.
  const restaurant = { ...c, name: '오다리집간장게장', x: 549.8, z: 512 };
  const rest = buildInterior(THREE, 'rest', restaurant.name, J.menu.rest, restaurant.sk, { real: true, shop: restaurant });
  const [x0,z0,turn,high] = rest.seats[0];
  rest.dispose();
  for (const back of [false,true]) {
    if (back) G.life.state = JSON.parse(savedSeat);
    await ci.run(restaurant);
    const [px,py,pz] = ci.people().o;
    ci.run({kind:'seat', x:px+x0, z:pz+z0, yaw:turn, y:py, seatHeight:high});
    await ci.run({...restaurant, inRoom:true});
    const rows = all('ci-row');
    assert.equal(rows[0].children[0].textContent, back ? '양념게장 정식' : '간장게장 정식');
    if (back) {
      assert.equal(rows[0].children[1].textContent,'23,000원');
      assert.ok(all('ci-sub')[0].textContent.includes('양념게장 정식'));
    } else {
      await pay(rows[1]);
      for (let i=0; i<350; i++) { st.seat(.2); if (!(i%5)) await new Promise(r=>setImmediate(r)); }
    }
    ci.exitRoom();
    await ci.beforeBody();
    assert.deepEqual(paid.splice(0),back ? [] : [-23000]);
    assert.deepEqual(receipts.splice(0),back ? [] : [['food',['양념게장 정식'],restaurant.name]]);
    assert.deepEqual(signals.splice(0), back ? [] : [['meal']]);
    assert.equal(JSON.parse(savedSeat).dining[0][4],'양념게장 정식');
  }
  delete G.nationsim;
  delete G.life;
  assert.deepEqual(view(), before, 'exit restores the street camera, heading and coordinates');
  // Use the same canvas and doorway as a real visit. A small mart opens its aisles on a supermarket closing day.
  {
    const realNow = Date.now, text = () => all('ci-sub').map(e => e.textContent).join(' | ');
    delete globalThis.__game.weekday;
    const at = async (t, c) => { Date.now = () => t; await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, cat: 1, icon: '🛒', ...c }); return text(); };
    const sun = Date.UTC(2026, 11, 13, 5), mon = Date.UTC(2026, 11, 14, 5);
    assert.match(await at(sun, { sk: 'mart', name: '이마트 신촌점' }), /의무휴업/);
    assert.ok(!ci.inside);
    ci.close();
    assert.doesNotMatch(await at(sun, { sk: 'mart', name: '행복마트' }), /의무휴업|휴무/);
    assert.equal(ci.room()?.name, '행복마트');
    assert.equal(ci.floor?.kind, 'mart');
    ci.exitRoom();
    assert.match(await at(mon, { sk: 'lib', name: '마포구립도서관' }), /정기 휴무/);
    ci.close();
    Date.now = realNow; globalThis.__game.weekday = 3;
  }
  Date.now = saved.now; globalThis.setTimeout = saved.timer; D.createElement = saved.create;
  delete globalThis.ResizeObserver; delete globalThis.getComputedStyle; delete globalThis.localStorage;
  wallet.addWon = prior; worker = null;
}
assert.match(await press({ sk: 'realty', name: '신촌부동산', cat: 4, icon: '🏠' }), /약 64만 원/);
gu = '강남구'; assert.match(await press({ sk: 'realty', name: '역삼부동산', cat: 4, icon: '🏠' }), /약 93만 원/);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'realty', name: '역삼부동산', cat: 4, icon: '🏠' }); await all('ci-row')[1].onclick(); assert.equal(toasts.at(-1), J.t.realtyTip); // 계약 전 확인(등기부, 반환보증, 전입신고)
assert.equal(await press({ sk: 'acad', name: 'OO수학학원', cat: 3, icon: '✏️' }), J.t.acadCost);
assert.equal(await press({ sk: 'dojo', name: 'OO태권도', cat: 3, icon: '🥋' }), J.t.dojoCost);
assert.equal(await press({ sk: 'travel', name: 'OO여행사', cat: 5, icon: '🧳' }), J.t.travelCost);
// 상담형 새 가게(수요일 14시): 누르면 그 가게 안내 한 줄
for (const [sk, name, cat] of [['pcfix', 'OO컴퓨터수리', 4], ['interior', 'OO인테리어', 5], ['furn', 'OO가구', 1], ['elec', 'OO전자', 1], ['counsel', 'OO심리상담센터', 2], ['aid', 'OO보청기', 1], ['rentcar', 'OO렌트카', 5]])
  assert.equal(await press({ sk, name, cat, icon: '🏪' }), J.t[sk + 'Cost'], sk);
for (const [name, key] of [['OO건축사사무소', 'proArch'], ['OO행정사사무소', 'proAdmin'], ['OO특허사무소', 'proPatent']])
  assert.equal(await press({ sk: 'pro', name, cat: 5, icon: '💼' }), J.t[key], name);
// 물건 파는 새 가게: 메뉴 줄이 보임(인쇄소, 열쇠, 오토바이, 전자담배), 전자담배는 만 19세 미만에게 안 팜
for (const [sk, name, menu] of [['print', 'OO인쇄', 'print'], ['key', 'OO열쇠', 'key'], ['cycle', 'OO오토바이', 'moto'], ['vape', 'OO전자담배', 'vape']]) {
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk, name, cat: 1, icon: '🏪', inRoom: true });
  const txt = all('ci-row').map(r => r.children[0].textContent).join(' | ');
  for (const [n] of J.menu[menu]) assert.ok(txt.includes(n), sk + ' ' + n);
}
{ const w0 = worker; worker = { life: { n: { age: 16 } } };
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'vape', name: 'OO전자담배', cat: 1, icon: '🏪', inRoom: true });
  assert.ok(!all('ci-row').some(r => r.children[0].textContent.includes(J.menu.vape[0][0])), '청소년');
  worker = w0; }
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'mobile', name: 'OO모바일', cat: 1, icon: '📱', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.mobileAsk).onclick(); assert.equal(toasts.at(-1), J.t.mobileTip);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'cycle', name: 'OO자전거', cat: 1, icon: '🚲', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.cycleAsk).onclick(); assert.equal(toasts.at(-1), J.t.cycleTip);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'car', name: 'OO카센터', cat: 4, icon: '🔧', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.carAsk).onclick(); assert.equal(toasts.at(-1), J.t.carTip);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'civic', name: 'OO동 행정복지센터', cat: 5, icon: '🏛️', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.civicAsk).onclick(); assert.equal(toasts.at(-1), J.t.civicTip);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'hosp', name: 'OO내과의원', cat: 2, icon: '🏥', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.hospAsk).onclick(); assert.equal(toasts.at(-1), J.t.hospTip);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'lib', name: 'OO구립도서관', cat: 5, icon: '📚', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.libAsk).onclick(); assert.equal(toasts.at(-1), J.t.libTip);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'pharm', name: 'OO약국', cat: 2, icon: '💊', inRoom: true }); await all('ci-row').find(r => r.children[0].textContent === J.t.pharmAsk).onclick(); assert.equal(toasts.at(-1), J.t.pharmTip);
assert.equal(await press({ sk: 'gallery', name: '갤러리나우', cat: 1, icon: '🖼️' }), J.t.gallerySee);
assert.equal(await press({ sk: 'pro', name: 'OO노무법인', cat: 5, icon: '💼' }), J.t.proLabor);
assert.equal(await press({ sk: 'worship', name: 'OO동성당', cat: 6, icon: '🛐' }), J.t.worCath);
await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'photo', name: '명성스튜디오', cat: 4, icon: '📸', inRoom: true }); assert.match(all('ci-row').map(r => r.children.map(c => c.textContent).join(' ')).join(' | '), /증명사진/);
// 로또: 수요일에 1게임 사면 저장되고, 토요일 20:35 추첨 뒤 다시 오면 당첨 확인 (꽝이면 꽝 안내, 아니면 세후 금액)
{
  const realNow = Date.now, mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  const lot = { sk: 'lotto', name: 'OO복권방', cat: 5, icon: '🍀' };
  Date.now = () => Date.UTC(2026, 11, 16, 3); // 수 12시 KST
  assert.match(await press(lot), /1게임을 샀어요.*12\/19/);
  assert.equal(JSON.parse(mem['seoulworld-rpg.lotto.v1']).length, 1);
  Date.now = () => Date.UTC(2026, 11, 19, 12); // 토 21시: 판매 중지
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, ...lot });
  const r0 = all('ci-row'); assert.match(r0[0].children[0].textContent, /당첨 확인 \(1게임\)/);
  await r0[0].onclick(); assert.match(toasts.at(-1), /꽝|당첨/);
  assert.equal(JSON.parse(mem['seoulworld-rpg.lotto.v1']).length, 0);
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, ...lot }); await pay(all('ci-row')[0]);
  assert.equal(toasts.at(-1), J.t.lottoStop);
  Date.now = realNow; delete globalThis.localStorage;
}
// 우체국(bank 간판, byName post): 2026-07 우편요금(보통 500, 등기 2,900, 소포 4,000)과 ATM, 은행은 ATM만
{
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'bank', inRoom: true, name: '마포우체국', cat: 4, icon: '🏦' });
  const t = all('ci-row').map(r => r.children.map(c => c.textContent).join(' '));
  assert.ok(t[0].startsWith('편지 보내기') && t.some(x => /ATM/.test(x)), t.join(' | '));
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'bank', inRoom: true, name: 'OO은행 신촌지점', cat: 4, icon: '🏦' });
  assert.equal(all('ci-row').length, 2, 'ATM과 금융 사기 안내'); await all('ci-row')[1].onclick(); assert.equal(toasts.at(-1), J.t.bankTip);
}
// 주유소: 5만 원어치를 넣으면 그 시도(서울 모드는 서울) 평균 휘발유 값으로 리터를 알려 준다 (J.fuelPrice.region)
{
  globalThis.setTimeout0 = globalThis.setTimeout; const later = []; globalThis.setTimeout = (f, ms) => (ms === 1500 ? later.push(f) : globalThis.setTimeout0(f, ms), 0);
  st.car = { hp: 100, fuel: 10, tank: 50 }; // 연료통 10 L(app-ext/fleet.js FUEL): 5만 원어치가 다 들어감
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'fuel', inRoom: true, name: 'OO주유소', cat: 4, icon: '⛽' });
  await pay(all('ci-row').find(r => r.children.some(c => c.textContent.includes('주유 5만원어치')))); later.forEach(f => f()); globalThis.setTimeout = globalThis.setTimeout0;
  const l = (J.menu.fuel[0][1] / (J.fuelPrice.region['서울'] + Math.round(J.fuelPrice.self.gap * J.fuelPrice.self.share))).toFixed(1); // OO주유소는 이름 해시로 직원 주유
  assert.ok(toasts.some(t => t.includes(l + ' L') && t.includes('서울 시세') && t.startsWith('⛽ 직원이')), toasts.slice(-3).join(' | '));
  assert.ok(J.fuelPrice.region['대구'] < J.fuelPrice.region['서울'] && Object.keys(J.fuelPrice.region).length === 17);
  assert.ok(Math.abs(st.car.fuel - 10 - +l) < .06, 'fuel ' + st.car.fuel); assert.ok(toasts.at(-1).includes('(연료통 ' + st.car.fuel.toFixed(0) + ' / 50 L)') && !toasts.at(-1).includes('돌려받'), toasts.at(-1));
  assert.ok(toasts.at(-1).includes('휘발유 약'), toasts.at(-1));
  // 셀프 주유소(이름에 셀프, 또는 이름 해시로 61 %): 시도 평균에서 셀프 몫만큼 싸고, 직원 주유는 비쌈. 셀프 몫으로 가중 평균하면 시도 평균
  const { selfStation, fuelOf } = await import('../public/interact/city-interact.js'), S = J.fuelPrice.self, sp = fuelOf(J.fuelPrice, 'suv_c', '서울', '가나셀프주유소'), fp = fuelOf(J.fuelPrice, 'suv_c', '서울', 'OO주유소');
  assert.ok(sp.self && !fp.self && sp.p < J.fuelPrice.region['서울'] && fp.p > J.fuelPrice.region['서울'] && Math.abs(sp.p * S.share + fp.p * (1 - S.share) - J.fuelPrice.region['서울']) < 1, JSON.stringify([sp, fp]));
  assert.equal(fuelOf(J.fuelPrice, 'sedan_mid', '서울', '가나셀프주유소').self, false); // LPG는 셀프 없음
  { let c = 0; for (let i = 0; i < 2000; i++) c += selfStation(S, '주유소' + i); assert.ok(Math.abs(c / 2000 - S.share) < .04, 'self share ' + c); }
  // 차에 맞는 연료: 1톤 탑차는 경유, 택시는 LPG 값으로(J.fuelPrice.kind)
  assert.deepEqual(fuelOf(J.fuelPrice, 'truck_1t', '서울'), { k: 'diesel', p: 1871, self: false }); assert.deepEqual(fuelOf(J.fuelPrice, 'sedan_mid', '전북'), { k: 'lpg', p: 1142, self: false });
  assert.deepEqual(fuelOf(J.fuelPrice, 'suv_c', '없는곳'), { k: 'gas', p: J.fuelPrice.gas, self: false });
  const ledger = [], addWon = wallet.addWon;
  wallet.addWon = n => { ledger.push(n); };
  st.car = { hp: 100, fuel: 10, tank: 50, vid: 'sedan_mid' }; globalThis.setTimeout = (f, ms) => (ms === 1500 ? later.push(f) : globalThis.setTimeout0(f, ms), 0); later.length = 0;
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'fuel', inRoom: true, name: 'OO주유소', cat: 4, icon: '⛽' });
  await pay(all('ci-row').find(r => r.children.some(c => c.textContent.includes('주유 5만원어치')))); later.forEach(f => f()); globalThis.setTimeout = globalThis.setTimeout0;
  assert.ok(toasts.at(-1).includes('LPG 약') && toasts.at(-1).includes('1,238원') && st.car.fuel === 50 && toasts.at(-1).includes('돌려받'), toasts.at(-1)); await new Promise(r => setTimeout(r, 0)); // 돌려받는 돈(비동기)이 다음 블록 지갑에 섞이지 않게. 5만 원 / 1,238원 = 40.4 L > 남은 40 L
  assert.deepEqual(ledger, [-50000, 480]); // 40 L at 1,238 won per litre
  ledger.length = 0;
  // 가득 넣기: 연료통에 남은 만큼(35 L)을 그 값 그대로(1톤 탑차, 서울 경유, OO주유소는 직원 주유)
  st.car = { hp: 100, fuel: 15, tank: 50, vid: 'truck_1t' }; globalThis.setTimeout = (f, ms) => (ms === 1500 ? later.push(f) : globalThis.setTimeout0(f, ms), 0); later.length = 0;
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'fuel', inRoom: true, name: 'OO주유소', cat: 4, icon: '⛽' });
  const rw = all('ci-row'), dp = fuelOf(J.fuelPrice, 'truck_1t', '서울', 'OO주유소').p, fw = Math.round(35 * dp);
  assert.ok(rw[0].children.map(c => c.textContent).join(' ').includes('가득 넣기 (약 35 L)') && rw[0].children.map(c => c.textContent).join(' ').includes(fw.toLocaleString()), rw[0].children.map(c => c.textContent).join(' '));
  await pay(rw[0]); later.forEach(f => f()); globalThis.setTimeout = globalThis.setTimeout0;
  assert.ok(Math.abs(st.car.fuel - 50) < .01 && toasts.at(-1).includes('경유 약 35.0 L') && !toasts.at(-1).includes('돌려받'), st.car.fuel + ' ' + toasts.at(-1));
  await new Promise(r => setTimeout(r, 0));
  assert.deepEqual(ledger, [-fw]);
  // 전기차 급속충전(J.evCharge): 몰고 충전소 12 m 안이면 E 안내, 4칸 지붕형은 100 kW 347.2원, 80 %까지만. 주유소에서는 기름을 안 팖
  { ledger.length = 0; const mode0 = st.mode; st.mode = 'drive'; st.car = { hp: 100, ev: true, cap: 80, batt: 20, pos: { x: 0, z: 0 } }; globalThis.__game.fuelStationsOsm = { evNear: (x, z, r) => r >= 12 ? { x: 3, z: 0, d: 3, bays: 3 } : null };
    ci.update(0.2); assert.equal(ci.current?.kind, 'ev'); assert.ok(ci.current.label.includes('100 kW'), ci.current.label);
    ci.use(); await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
    assert.ok(Math.abs(st.car.batt - 64) < 1e-9, 'batt ' + st.car.batt); assert.deepEqual(ledger, [-15280]); // 44 kWh x 347.2
    assert.ok(toasts.at(-1).includes('44.0 kWh') && toasts.at(-1).includes('약 26분') && toasts.at(-1).includes('80 %'), toasts.at(-1));
    ledger.length = 0; ci.update(0.2); ci.use(); await new Promise(r => setTimeout(r, 0));
    assert.ok(toasts.at(-1).includes('이미 80 %'), toasts.at(-1)); assert.deepEqual(ledger, []);
    // 차가 받는 최대 출력이 낮으면(2인승 택시 50 kW) 100 kW 충전기에서도 그 출력으로: 22 kWh에 약 26분
    { const c0 = st.car; st.car = { ...c0, cap: 30, batt: 2, maxKW: 50 }; ledger.length = 0; ci.update(0.2); ci.use(); await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
      assert.ok(toasts.at(-1).includes('22.0 kWh') && toasts.at(-1).includes('약 26분') && toasts.at(-1).includes('50 kW'), toasts.at(-1)); st.car = c0; ledger.length = 0; }
    globalThis.__game.fuelStationsOsm.evNear = () => ({ x: 3, z: 0, d: 3, bays: 2 }); st.car.batt = 30; ci.update(0.2); assert.ok(ci.current.label.includes('50 kW'));
    { const { restEv } = await import('../public/interact/city-interact.js'), L = new Map([[1, { ox: 1000, oz: 0, ux: 1, uz: 0, nx: 0, nz: 1, lu0: 0, lu1: 60, nA: 0 }]]);
      const r = restEv(L, 1030, 15); assert.ok(r && r.rest && r.bays === 3 && r.d < 1, JSON.stringify(r)); assert.equal(restEv(L, 1030, 80), null); assert.equal(restEv(undefined, 0, 0), null); const { evNearest } = await import('../public/lib/ev-charge.js'), Gx = { fuelStationsOsm: { evNear: (x, z, r) => r >= 900 ? { x: 1900, z: 0, d: 870, bays: 2 } : null }, scene: { userData: { restLots: L } } };
      assert.equal(evNearest(Gx, 1030, 15, 3000).rest, true, '휴게소가 더 가까움'); assert.equal(evNearest(Gx, 2700, 15, 3000).bays, 2, '충전소가 더 가까움'); assert.equal(evNearest({}, 0, 0, 3000), null);
      assert.match(fs.readFileSync('public/phone/phone.js', 'utf8'), /map: \[\(\) => roadView\(\) \+ evCard\(\) \+/); assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /evNear\?\.\(x, z, 12\) \|\| restEv\(g\.scene\?\.userData\?\.restLots, x, z\)/); }
    st.car.ev = false; ci.update(0.2); assert.notEqual(ci.current?.kind, 'ev', '내연기관 차는 충전 안내 없음');
    // 휴게소 주차장: 내연기관 차는 주유 안내(휴게소 주유소), 전기차는 충전
    scene0.userData.restLots = new Map([[1, { ox: 0, oz: -15, ux: 1, uz: 0, nx: 0, nz: 1, lu0: -30, lu1: 30, nA: 0 }]]); globalThis.__game.fuelStationsOsm.evNear = () => null;
    ci.update(0.2); assert.equal(ci.current?.kind, 'shop'); assert.equal(ci.current.sk, 'fuel'); assert.ok(ci.current.label.startsWith('휴게소 주유소'), ci.current.label);
    st.car.ev = true; ci.update(0.2); assert.equal(ci.current?.kind, 'ev'); assert.ok(ci.current.label.includes('100 kW')); delete scene0.userData.restLots;
    st.car = { hp: 100, ev: true, cap: 80, batt: 30 };
    await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'fuel', inRoom: true, name: 'OO주유소', cat: 4, icon: '⛽' });
    const er = all('ci-row'); assert.equal(er.length, 1); assert.ok(er[0].children.map(c => c.textContent).join(' ').includes('전기차는 기름을 넣지 않아요'));
    ci.close(); delete globalThis.__game.fuelStationsOsm; st.mode = mode0; st.car = null; ledger.length = 0; }
  // 폰 지도 앱: 운전 중 30 km 안 가장 가까운 고속도로 휴게소(전국 rest-areas.json)
  { const { restNearest } = await import('../public/lib/ev-charge.js'), S = [{ id: 0, x: 1000, z: 0 }, { id: 1, x: 0, z: 5000 }, { id: 2, x: 40000, z: 0 }];
    assert.equal(restNearest(S, 0, 0, 30000).id, 0); assert.equal(restNearest(S, 0, 4000, 30000).id, 1); assert.equal(restNearest(S, 90000, 0, 30000), null); assert.equal(restNearest([], 0, 0, 1), null);
    const RJ = JSON.parse(fs.readFileSync('public/props/rest-areas.json', 'utf8')); assert.ok(RJ.sites.length > 100 && RJ.sites.every(q => q.o.length === 2 && q.n.length === 2 && Number.isFinite(q.d)));
    const PJ = fs.readFileSync('public/phone/phone.js', 'utf8'); assert.match(PJ, /roadView\(\) \+ evCard\(\) \+ fuelCard\(\) \+ restCard\(\) \+/); assert.ok(PJ.includes('for (const sites of [G.fuelStations, G.fuelStationsOsm])')); assert.ok(PJ.includes('sites.direction(P.x, P.z)')); assert.ok(PJ.includes('for (const q of sites?.drawn?.() || [])')); const PH = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')); assert.ok(PH.t?.fuelLeft || PH.fuelLeft || JSON.stringify(PH).includes('\"fuelLeft\"')); assert.match(PJ, /st\.mode !== 'drive'/); }
  // 휴게소 건물 앞 차양 아래를 걸으면 먹거리 매장(J.menu.restFood, 전국 평균 값)
  { const p0 = { x: st.pos.x, z: st.pos.z }, { restFront } = await import('../public/lib/ev-charge.js');
    const L = new Map([[1, { ox: 0, oz: -15, ux: 1, uz: 0, nx: 0, nz: 1, lu0: -30, lu1: 30, nA: 0, fu: 0, fn: 20, fw: 40 }]]);
    assert.ok(restFront(L, 10, 6)?.d < 2); assert.equal(restFront(L, 40, 5), null); assert.equal(restFront(L, 0, 20), null); assert.equal(restFront(new Map([[1, { ox: 0, oz: 0 }]]), 0, 0), null);
    scene0.userData.restLots = L; st.mode = 'walk'; st.pos.x = 0; st.pos.z = 5; ci.update(0.2);
    assert.equal(ci.current?.kind, 'restFood'); assert.equal(ci.current.label, J.t.restFood);
    await ci.run(ci.current); const rows = all('ci-row').map(r => r.children.map(c => c.textContent).join(' ')).join(' ');
    assert.ok(rows.includes('호두과자') && rows.includes('5,400') && rows.includes('11,500'), rows);
    // 마지막 줄은 잠깐 쉬어 가기(졸음운전 예방 안내 + 생활 행동 reststop: 기력 회복)
    const brk = all('ci-row').at(-1), ev = [], de = globalThis.dispatchEvent; globalThis.dispatchEvent = e => ev.push(e);
    assert.equal(brk.children[0].textContent, J.t.restBreak); await brk.onclick(); globalThis.dispatchEvent = de;
    assert.equal(toasts.at(-1), J.t.restBreakTip); assert.equal(ev[0]?.type, 'koop:act'); assert.equal(ev[0].detail.fx, 'reststop');
    assert.ok(JSON.parse(fs.readFileSync('public/data/life.json', 'utf8')).acts.reststop[0].ene > 0);
    ci.close(); delete scene0.userData.restLots; st.pos.x = p0.x; st.pos.z = p0.z; }
  wallet.addWon = addWon;
}
// 인력사무소(J.dayLabor): 낮에는 안내만, 새벽 6시면 현장에 나가 노임 - 수수료 10 % - 고용보험 0.9 %를 받음
{
  const L = J.dayLabor, got = []; wallet.addWon = n => { got.push(n); };
  const realNow = Date.now, mem = new Map();
  let now = Date.UTC(2026,11,15,21); // Wednesday at 06:00 in Korea
  Date.now = () => now;
  globalThis.localStorage = {getItem:k => mem.get(k) ?? null,setItem:(k,v) => mem.set(k,v)};
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'jobs', name: 'OO직업소개소', cat: 5, icon: '👷' });
  // 처음이면 나가기 대신 건설업 기초안전보건교육(낮에도 받을 수 있음)
  assert.deepEqual(all('ci-row').map(r => r.children[0].textContent), [J.t.jobsAsk, J.t.jobsEduGo], '낮에는 나가기 없음');
  await all('ci-row')[0].onclick(); assert.equal(toasts.at(-1), J.t.jobsEarly);
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'jobs', name: 'OO직업소개소', cat: 5, icon: '👷' });
  await all('ci-row')[1].onclick(); assert.equal(toasts.at(-1), J.t.jobsEduDone, '처음엔 안전교육'); assert.deepEqual(got, []);
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'jobs', name: 'OO직업소개소', cat: 5, icon: '👷' });
  assert.equal(all('ci-row').length, 1, '이수증이 있어도 낮에는 나가기 없음');
  globalThis.__game.hour = 6;
  await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'jobs', name: 'OO직업소개소', cat: 5, icon: '👷' });
  const rows = all('ci-row'); assert.equal(rows.length, 2); await rows[1].onclick();
  const n = Math.floor((L.wage - Math.round(L.wage * L.fee) - Math.round(L.wage * L.ei)) / 10) * 10;
  assert.deepEqual(got, [n]); assert.equal(n, 153310); assert.match(toasts.at(-1), /153,310원/);
  const offer = async (panel = ci) => {
    await panel.run({kind:'shop',x:1,z:1,d:1,r:5,sk:'jobs',name:'다른인력사무소',cat:5,icon:'👷'});
    return all('ci-row');
  };
  globalThis.__game.online = {hour:6};
  const reloaded = await openPanel();
  for (const panel of [ci,reloaded]) {
    const again = await offer(panel);
    assert.equal(again.length,1);
    await again[0].onclick();
    assert.equal(toasts.at(-1),J.t.jobsPaid);
  }
  assert.deepEqual(got,[n]);
  now += 86400000;
  const early = await offer();
  globalThis.__game.hour = 7.5;
  await early[1].onclick();
  assert.deepEqual(got,[n],'stale offer at closing time');
  globalThis.__game.hour = 6;
  wallet.addWon = () => false;
  await (await offer())[1].onclick();
  assert.equal(toasts.at(-1),J.t.jobsRetry);
  wallet.addWon = v => { got.push(v); };
  await (await offer())[1].onclick();
  assert.deepEqual(got,[n,n],'next morning and retry after a failed payment');
  delete globalThis.__game.online;
  delete globalThis.__game.hour;
  worker = {life:{n:{uuid:'resident',age:29},done:new Set()},simH:6};
  await (await offer())[1].onclick();
  assert.equal((await offer()).length,1);
  worker.life.done = new Set();
  await (await offer())[1].onclick();
  assert.deepEqual(got,[n,n,n,n],'a new solo routine day permits another shift');
  // 폭염 날(체감 33도 이상): 일당은 같고 2시간마다 20분 쉰 안내가 뒤따름
  worker.life.done = new Set(); wxNow = { mode: 'clear', feelsC: 34 };
  await (await offer())[1].onclick();
  assert.equal(toasts.at(-1), J.t.jobsHeat); assert.match(toasts.at(-2), /153,310원/); assert.equal(got.length, 5);
  // 체감 38도 이상: 일감 없음(공사장 트럭 HEAT_STOP.all과 같은 값)
  worker.life.done = new Set(); wxNow = { mode: 'clear', feelsC: 39 };
  assert.equal((await offer()).length, 1); await (await offer())[0].onclick(); assert.equal(toasts.at(-1), J.t.jobsHeatStop); assert.equal(got.length, 5);
  { const { HEAT_STOP, COLD_SHIFT } = await import('../public/traffic-ext/freight.js'); assert.equal(J.dayLabor.heatRest[3], HEAT_STOP.all); assert.deepEqual(J.dayLabor.coldStart, [COLD_SHIFT.c, COLD_SHIFT.h]); }
  // 한파(체감 -12도 이하): 일은 하고 9시 시작 안내
  worker.life.done = new Set(); wxNow = { mode: 'clear', feelsC: -14 };
  await (await offer())[1].onclick(); assert.equal(toasts.at(-1), J.t.jobsCold); assert.equal(got.length, 6);
  wxNow = { mode: 'clear' };
  worker = null;
  Date.now = realNow;
  delete globalThis.localStorage;
  globalThis.__game.hour = 14; wallet.addWon = () => {};
}
// 안전상비약(J.otcMed): 24시간 편의점만, 만 12세 미만은 못 삼
{
  const { hoursFor } = await import('../public/lib/shop-hours.js');
  const rowsAt = async (name, x = 0) => { await ci.run({ kind: 'shop', x, z: 0, d: 1, r: 5, sk: 'conv', name, cat: 1, icon: '🏪', inRoom: true }); return all('ci-row').map(r => r.children[0].textContent).join(' | '); };
  const med = J.otcMed.names[0];
  let x = 0; while (hoursFor('conv', J, Date.now(), 'OO편의점@' + x + ',0')?.[0] !== 7) x++;
  let y = 0; while (hoursFor('conv', J, Date.now(), 'OO편의점@' + y + ',0') !== undefined) y++;
  assert.ok((await rowsAt('OO편의점', y)).includes(med), '24시간 가게');
  assert.ok(!(await rowsAt('OO편의점', x)).includes(med), '밤에 닫는 가게');
  const w0 = worker; worker = { life: { n: { age: 10 } } };
  assert.ok(!(await rowsAt('OO편의점', y)).includes(med), '만 12세 미만');
  worker = w0;
  // 날씨 따라 내놓는 물건(J.wxItem): 일회용 우산은 비, 눈 올 때만
  assert.ok(!(await rowsAt('OO편의점', y)).includes('일회용 우산'), '맑은 날');
  wxNow = { mode: 'rain' }; assert.ok((await rowsAt('OO편의점', y)).includes('일회용 우산'), '비');
  wxNow = { mode: 'snow' }; assert.ok((await rowsAt('OO편의점', y)).includes('일회용 우산'), '눈');
  const { manifest, life } = __game, previous = wallet.addWon, npc = worker, paid = [];
  try {
    st.seat?.(.02); // finish returning to the street from the previous room
    assert.equal(st.seat,null);
    __game.manifest = {worldId:'rain-walk'};
    __game.life = { state:{}, save(){} };
    const row = () => all('ci-row').find(r => r.children[0].textContent === '일회용 우산');
    wallet.addWon = () => false;
    await pay(row());
    ci.update(.02);
    assert.equal(st.rainHands,null,'declined card');
    await rowsAt('OO편의점', y);
    wallet.addWon = n => paid.push(n);
    __game.manifest.worldId = 'other';
    await pay(row());
    assert.deepEqual([paid,__game.life.state],[[],{}],'order was opened in a different world');
    __game.manifest.worldId = 'rain-walk';
    await rowsAt('OO편의점', y);
    const crossing = pay(row());
    __game.manifest.worldId = 'other';
    await crossing;
    assert.deepEqual([paid,__game.life.state],[[],{}],'world changed while paying');
    __game.manifest.worldId = 'rain-walk';
    await rowsAt('OO편의점', y);
    const pending = pay(row());
    __game.life.state = { xp:7 };
    await pending;
    assert.deepEqual([paid,__game.life.state],[[],{xp:7}],'active save replaced while paying');
    __game.life.state = {};
    worker = {life:{n:{uuid:'buyer'}}};
    await rowsAt('OO편의점', y);
    const switched = pay(row());
    worker.life.n = {uuid:'someone-else'};
    await switched;
    assert.deepEqual([paid,__game.life.state],[[],{}],'body changed while paying');
    worker = npc;
    wxNow = { mode:'rain' };
    const {createLife} = await import('../public/life/life.js');
    const interval = globalThis.setInterval, companion = {underSharedUmbrella:true};
    let step;
    try {
      globalThis.setInterval = (fn, ms) => { if (ms === 1000) step = fn; };
      __game.life = await createLife({G:{st, npc:companion, ensureWeather:async () => wxNow}});
    } finally { globalThis.setInterval = interval; }
    step();
    const {ml} = __game.life.state;
    assert.equal(ml.rain,undefined, 'stays dry with a companion before buying anything');
    companion.underSharedUmbrella = false;
    step();
    assert.ok(ml.rain > Date.now(), 'caught out in the rain');
    const until = ml.rain = Date.now() + 15000;
    await rowsAt('OO편의점', y);
    await pay(row());
    ci.update(.02);
    assert.deepEqual(paid,[-5000]);
    assert.equal(st.rainHands?.[0].do,'umbrella');
    const again = await openPanel();
    again.update(.02);
    assert.equal(st.rainHands?.length,1);
    assert.equal(st.rainHands[0].need,'umbrella');
    step();
    assert.equal(ml.rain, until, 'the umbrella stops new rain without drying wet clothes immediately');
    delete ml.rain;
    step();
    assert.equal(ml.rain, undefined, 'stays dry while walking under the umbrella');
    wxNow = { mode:'clear' };
    again.update(.02);
    assert.equal(st.rainHands,null);
    assert.deepEqual(paid,[-5000]);
  } finally {
    __game.manifest=manifest; __game.life=life; wallet.addWon=previous; worker=npc; ci.close();
  }
  wxNow = { mode: 'clear' };
}
// 체감 33도 이상이면 행정복지센터에 무더위쉼터 줄, -12도 이하면 한파쉼터 줄, 보통 날은 없음
{
  const civicRows = async () => { await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'civic', name: 'OO동 행정복지센터', cat: 5, icon: '🏛️', inRoom: true }); return all('ci-row'); };
  wxNow = { mode: 'clear', feelsC: 20 }; assert.ok(!(await civicRows()).some(r => /쉼터/.test(r.children[0].textContent)), '보통 날');
  const ev = [], d0 = globalThis.dispatchEvent; globalThis.dispatchEvent = e => { ev.push(e?.detail); return true; };
  wxNow = { mode: 'clear', feelsC: 35 }; await (await civicRows()).find(r => r.children[0].textContent === J.t.civicHeatAsk).onclick(); assert.equal(toasts.at(-1), J.t.civicHeat);
  assert.ok(ev.some(d => d?.fx === 'shelter'), '쉼터에서 쉬기(koop:act shelter)'); globalThis.dispatchEvent = d0;
  assert.ok(JSON.parse(fs.readFileSync(new URL('../public/data/life.json', import.meta.url))).acts.shelter[0].ene > 0);
  wxNow = { mode: 'clear', feelsC: -14 }; await (await civicRows()).find(r => r.children[0].textContent === J.t.civicColdAsk).onclick(); assert.equal(toasts.at(-1), J.t.civicCold);
  wxNow = { mode: 'clear' };
}
// 독감 유행주의보 기간(J.flu)에는 병원 카드에 안내 줄, 기간 밖에는 없음
{
  const realNow = Date.now, rowsOf = async () => { await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'hosp', name: 'OO내과의원', cat: 2, icon: '🏥', inRoom: true }); return all('ci-row'); };
  Date.now = () => Date.UTC(2026, 11, 15, 3); await (await rowsOf()).find(r => r.children[0].textContent === J.t.fluAsk).onclick(); assert.equal(toasts.at(-1), J.t.fluTip);
  Date.now = () => Date.UTC(2026, 7, 19, 3); assert.ok(!(await rowsOf()).some(r => r.children[0].textContent === J.t.fluAsk), '발령 전');
  Date.now = realNow;
}
// 조조(lib/cinema-fare.js): 9시 영화 관람권은 10,000원, 14시 수요일은 주중 14,000원
{ const txt = () => all('ci-row').map(r => r.children.map(c => c.textContent).join(' ')).join(' | ');
  const cin = { kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'cinema', name: 'OO시네마', cat: 5, icon: '🎬', inRoom: true };
  globalThis.__game.hour = 9; await ci.run(cin); assert.match(txt(), /10,000/, '조조');
  globalThis.__game.hour = 14; await ci.run(cin); assert.match(txt(), /14,000/, '주중'); assert.doesNotMatch(txt(), /10,000/); }
// 날짜 철: 크리스마스 케이크는 12/15~25에만 빵집에
{ const names = () => all('ci-row').map(r => r.children[0]?.textContent), bk = { kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'bakery', name: 'OO베이커리', cat: 0, icon: '🥐', inRoom: true }, R0 = Date.now;
  Date.now = () => Date.parse('2026-12-20T05:00:00Z'); await ci.run(bk); assert.ok(names().includes('크리스마스 케이크'), 'cake in season: ' + names().join('|'));
  Date.now = () => Date.parse('2026-12-27T05:00:00Z'); await ci.run(bk); assert.ok(!names().includes('크리스마스 케이크') && names().includes('단팥빵'), 'no cake after Christmas'); Date.now = R0; }
// 명절 선물세트(['L', -21, -1]): 2027 설날(2/7) 13일 전엔 편의점에, 3월엔 없음, 2026 추석(9/25) 열흘 전엔 있음
{ const names = () => all('ci-row').map(r => r.children[0]?.textContent), cv = { kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'conv', name: 'OO편의점', cat: 1, icon: '🏪', inRoom: true }, R0 = Date.now, G = '명절 선물세트 (햄, 식용유)';
  Date.now = () => Date.parse('2027-01-25T05:00:00Z'); await ci.run(cv); assert.ok(names().includes(G), 'gift set before seollal');
  Date.now = () => Date.parse('2027-03-03T05:00:00Z'); await ci.run(cv); assert.ok(!names().includes(G), 'none in March');
  Date.now = () => Date.parse('2026-09-15T05:00:00Z'); await ci.run(cv); assert.ok(names().includes(G), 'gift set before chuseok'); Date.now = R0; }
// 부럼 견과(['L', 10, 14, 0]): 설날 뒤 10~14일(정월대보름 앞)에만, 추석 뒤 같은 날에는 없음
{ const names = () => all('ci-row').map(r => r.children[0]?.textContent), cv = { kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'grocer', name: 'OO청과', cat: 1, icon: '🍎', inRoom: true }, R0 = Date.now, G = '부럼 견과 (땅콩, 호두)';
  Date.now = () => Date.parse('2027-02-19T05:00:00Z'); await ci.run(cv); assert.ok(names().some(n => n?.includes(G)), 'bureom before daeboreum');
  Date.now = () => Date.parse('2026-10-07T05:00:00Z'); await ci.run(cv); assert.ok(!names().some(n => n?.includes(G)), 'not after chuseok'); Date.now = R0; }
// 동지 팥죽(['T', '동지', -2, 1]): 식당 메뉴판(밥 먹기 안)이라 여기선 inSeason 'T' 식만 본다
{ const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'); assert.ok(src.includes("if (r[0] === 'T') return termNear(t, r[1], r[2], r[3]);")); const { termDay } = await import('../public/lib/sun-times.js'); assert.equal(termDay(2026, '동지'), '1222'); }
// 술 마신 뒤 운전 경고(J.dui): 캔맥주를 사고 차를 몰면 2초 안에 한 번 알림
{ await ci.run({ kind: 'shop', x: 0, z: 0, d: 1, r: 5, sk: 'ramen', name: 'OO라면', cat: 0, icon: '🍜', inRoom: true });
  const row = all('ci-row').find(r => r.children[0]?.textContent === '캔맥주'); assert.ok(row, 'beer row: ' + all('ci-row').map(r => r.children[0]?.textContent).join('|'));
  await pay(row); st.mode = 'drive'; await new Promise(r => setTimeout(r, 2300)); assert.ok(toasts.includes(J.t.duiWarn), 'drink-drive warning');
  const n = toasts.filter(t => t === J.t.duiWarn).length; await new Promise(r => setTimeout(r, 2100)); assert.equal(toasts.filter(t => t === J.t.duiWarn).length, n, 'once'); st.mode = 'walk'; }
// Walk from the north face of a café to the next shop (3.65 m between signs).
// Both are still in range. Do not keep the first action by name.
{
  const street = await openPanel(), prompt = all('ci-prompt').at(-1);
  let html;
  Object.defineProperty(prompt, 'innerHTML', { set: value => { html = value; } });
  street.register({ near(x, z, out) {
    for (const [u, name, sk] of [[0, '투썸플레이스', 'cafe'], [3.65, '진우리참치', 'food']])
      out.push({ kind: 'shop', sk, name, label: name + ' 주문하기', x: u, z: 0, d: Math.hypot(x - u, z), r: 5 });
  } });
  __game.hour = 13;
  st.pos.set(0, 0, 1.65); street.update(.2);
  assert.equal(street.current.name, '투썸플레이스');
  assert.ok(html.includes(J.t.enterShop));
  __game.hour = 3; street.update(.2);
  assert.ok(html.includes(J.t.shopHours));
  __game.hour = 13; st.pos.x = 1.9; street.update(.2);
  assert.equal(street.current.name, '투썸플레이스', 'small movement near the middle does not flicker');
  st.pos.x = 3.65; street.update(.2);
  assert.equal(street.current.name, '진우리참치');
}
// Near Daehanmun the second floor projects only 40 cm from the cafe.
{
  const street = await openPanel(), prompt = all('ci-prompt').at(-1);
  let html, here=false;
  Object.defineProperty(prompt, 'innerHTML', { set:value => { html = value; } });
  const cafe={name:'카페돌담콩',x:-156.43,z:184.66,sk:'cafe'};
  const upper={name:'돌담길',x:-156.81,z:184.78,sk:'food'};
  street.register({near(x,z,out) {
    for(const s of [cafe,upper])out.push({...s,kind:'shop',label:s.name,d:Math.hypot(x-s.x,z-s.z),r:5});
  }});
  worker={life:{n:{age:30},lastWalk:{shop:cafe}},takeCompanion(c,preview) {
    assert.equal(preview,true,'a preview cannot spend the visit');
    return c.name===cafe.name && here;
  }};
  st.pos.set(-157.72,40.3,183.78);street.update(.2);
  assert.equal(street.current.name,upper.name,'still waiting to cross');
  here=true;street.update(.2);street.update(.2);
  assert.equal(street.current.name,cafe.name);assert.ok(html.includes(J.t.enterTogether));
  worker=null;street.update(.2);
  assert.equal(street.current.name,upper.name);
  st.pos.x=-156.95;street.update(.2);
  assert.equal(street.current.name,upper.name,'no flicker around the midpoint');
  st.pos.x=-156.6;street.update(.2);
  assert.equal(street.current.name,cafe.name,'both doors remain reachable when alone');
  assert.ok(html.includes(J.t.enterShop));
}
console.log('shop-advice-run OK');
process.exit(0);
