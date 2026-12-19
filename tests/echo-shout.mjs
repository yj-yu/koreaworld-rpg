// 야호 메아리(public/journey/echo-core.js, city-discovery.js checkEcho,echoAct,echoCard, quests.js J 카드): 지방 도시 언덕 위(둘레보다 HILL_M 높음)나 숲,모래사장에서
// '야호'를 외치면 땅 높이와 건물 지붕으로 둘레 반사면을 찾아 메아리가 2d / 343 m/s 뒤에 칸에 하나씩 보이고, 소리 켬이면 같은 때에 작고 둔한 '야호'를 그 방향에서.
// 도시마다 가장 먼 메아리와 처음 GOAL_M 넘긴 XP. 메시,프레임 없음
// Run: node tests/echo-shout.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as THREE from 'three';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { createEcho, echoesAt, prominence, dirName, SOUND, NEAR_M, FAR_M, MAX_ECHO, GAP_S, MIN_GAIN, GOAL_M, ECHO_XP, COOL_MS, ECHO_COVER, HILL_M } = await import('../public/journey/echo-core.js');

// 1. 규칙(땅 모양을 함수로)
const ramp = (from, k, top = 40) => Math.min(top, Math.max(0, from * k)); // 0 에서 시작해 기울기 k 로 오름
const northWall = (x, z) => ramp(-200 - z, .5), eastWall = (x, z) => ramp(x - 300, .6);
const hillAndRidge = (x, z) => Math.max(Math.max(0, 50 - Math.hypot(x, z) * .15), x > 600 ? (x - 600) * .5 : 0);
{
  assert.equal(dirName(0, -1), '북쪽'); assert.equal(dirName(1, 0), '동쪽'); assert.equal(dirName(0, 1), '남쪽'); assert.equal(dirName(-1, 0), '서쪽'); assert.equal(dirName(.7, -.7), '북동쪽');
  assert.equal(echoesAt(0, 0, () => 0).length, 0, 'open flat ground: no echo');
  // 골짜기 북쪽 비탈(기울기 0.5, 200 m 에서 시작): 가장 센 메아리가 북쪽, 소리 빠르기로 돌아오는 때
  const v = echoesAt(0, 0, northWall), n = v.reduce((a, b) => (b.gain > a.gain ? b : a));
  assert.equal(n.dir, '북쪽'); assert.ok(n.d >= 200 && n.d <= 215, String(n.d)); assert.ok(Math.abs(n.delay - 2 * n.d / SOUND) < 1e-9);
  assert.ok(v.every(e => e.gain >= MIN_GAIN && e.gain <= 1 && !e.wall) && v.length <= MAX_ECHO);
  for (let i = 1; i < v.length; i++) assert.ok(v[i].delay - v[i - 1].delay > GAP_S, 'heard apart, in time order');
  // 비스듬한 비탈은 약함(마주 볼수록 셈)
  assert.ok(v.filter(e => e !== n).every(e => e.gain < n.gain * .6), 'oblique faces weaker');
  // 두 비탈: 북쪽, 동쪽 둘 다
  const two = echoesAt(0, 0, (x, z) => northWall(x, z) + eastWall(x, z));
  assert.ok(two.some(e => e.dir === '북쪽' && e.d < 220) && two.some(e => e.dir === '동쪽' && e.d >= 300 && e.d < 320), JSON.stringify(two.map(e => [e.dir, e.d])));
  // 언덕 위(둘레보다 높음) -> 700 m 동쪽 산줄기에서 4초 넘어 돌아옴
  assert.ok(prominence(0, 0, hillAndRidge) >= HILL_M && prominence(0, 0, () => 0) === 0);
  const h = echoesAt(0, 0, hillAndRidge);
  assert.equal(h[0].dir, '동쪽'); assert.ok(h[0].d > 700 && h[0].d < 730 && h[0].delay > 4, JSON.stringify(h[0]));
  // 같은 비탈에 서서 올려다보면 소리가 비탈을 스쳐 안 돌아옴. 완만한(0.1) 먼 비탈은 약하게
  assert.equal(echoesAt(0, 0, (x, z) => -z * .1).length, 0, 'standing on the slope itself');
  const g = echoesAt(0, 0, (x, z) => ramp(-z - 300, .1)); assert.ok(g.length && g[0].dir === '북쪽' && g[0].gain < n.gain, 'gentle far slope weaker');
  // 건물 벽(지붕 20 m, 40 ~ 60 m 동쪽 띠): 동쪽, 벽 표시. 마당(동서 30 m, 남북 70 m 벽): 두 메아리
  const b = echoesAt(0, 0, () => 0, (x, z) => (x > 40 && x < 60 ? 20 : -Infinity));
  assert.equal(b.length, 1); assert.equal(b[0].dir, '동쪽'); assert.ok(b[0].wall && b[0].gain > .6);
  const court = echoesAt(0, 0, () => 0, (x, z) => (Math.abs(x) > 30 && Math.abs(x) < 50 || Math.abs(z) > 70 && Math.abs(z) < 90 ? 15 : -Infinity));
  assert.ok(court.length === 2 && court[0].d < court[1].d && court.every(e => e.wall), JSON.stringify(court.map(e => [e.dir, e.d])));
  // NEAR_M 안 벽은 목소리와 겹쳐 안 셈, FAR_M 밖은 안 들림
  assert.equal(echoesAt(0, 0, () => 0, (x, z) => (Math.hypot(x, z) < NEAR_M - 5 && Math.hypot(x, z) > 10 ? 20 : -Infinity)).length, 0);
  assert.equal(echoesAt(0, 0, (x, z) => ramp(x - FAR_M - 50, 1)).length, 0);
  // 저장: 도시마다 가장 먼 메아리, 처음 GOAL_M 넘기면 goal 한 번, 쉬는 시간, 잘못된 저장 고침
  const sv = {}, Ec = createEcho(sv);
  assert.equal(Ec.shout(null, 0, 0, northWall, null, 0), null, 'needs a city');
  const e1 = Ec.shout('부산', 0, 0, () => 0, null, 1000); assert.deepEqual([e1.echoes.length, e1.far, e1.rec], [0, 0, false]); assert.equal(sv.echo.shouts, 1);
  assert.equal(Ec.shout('부산', 0, 0, northWall, null, 1000 + COOL_MS - 1), null, 'cool down');
  const e2 = Ec.shout('부산', 0, 0, (x, z) => ramp(-100 - z, .5), null, 1000 + COOL_MS); assert.ok(e2.rec && e2.far > 0 && e2.far < GOAL_M && !e2.goal, String(e2.far));
  const e3 = Ec.shout('부산', 0, 0, hillAndRidge, null, 1000 + 2 * COOL_MS); assert.ok(e3.rec && e3.goal?.first && e3.goal.n === 1 && e3.goal.d === e3.far);
  const e4 = Ec.shout('부산', 0, 0, hillAndRidge, null, 1000 + 3 * COOL_MS); assert.ok(!e4.rec && !e4.goal, 'goal once');
  assert.equal(sv.echo.cities['부산'].d, e3.far); assert.ok(sv.echo.cities['부산'].n >= e3.echoes.length);
  const bad = { echo: { cities: { a: { d: -1 }, b: { d: 3, n: -2 }, c: null }, shouts: 1.5 } }; createEcho(bad);
  assert.deepEqual(bad.echo.cities, { b: { d: 3, n: 0, t: 0 } }); assert.equal(bad.echo.shouts, 0);
}

// 2. 게임: 부산 황령산 근처, 실제 three, 땅은 함수(언덕 위 + 동쪽 산줄기)
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const [bx, bz] = toXZ(35.1568, 129.0855);
let T = Date.parse('2026-12-14T11:00:00+09:00'); Date.now = () => T;
const els = [];
const el = () => { const o = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener(t, f) { (o.on ||= {})[t] = f; } }; els.push(o); return o; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
// 시계: 메아리 칸 다시 그리기를 잡아 둠
const timers = []; globalThis.setTimeout = (f, ms) => (ms === 700 ? 0 : (timers.push({ f, ms }), timers.length)); /* the journey radio's 0.7 s check loop (city-discovery radioChk, wrapped by a context helper) is not an echo redraw */ globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} }); globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.requestAnimationFrame = () => 0; globalThis.cancelAnimationFrame = () => {};
// 소리: 소리 켬이면 오실레이터 시작 때와 왼쪽,오른쪽
const started = [];
class FakeAC {
  constructor() { this.currentTime = 10; this.state = 'running'; this.destination = {}; this.sampleRate = 44100; }
  #p() { const a = { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} }; return a; }
  #n(extra = {}) { return { connect() {}, disconnect() {}, ...extra }; }
  createOscillator() { const o = this.#n({ type: '', frequency: this.#p(), start: t => (o.t = t), stop() {} }); started.push(o); return o; }
  createBiquadFilter() { return this.#n({ type: '', Q: this.#p(), frequency: this.#p() }); }
  createGain() { return this.#n({ gain: this.#p() }); }
  createStereoPanner() { const p = this.#n({ pan: this.#p() }); started.at(-1).pan = p.pan; return p; }
}
globalThis.AudioContext = FakeAC;
const scene = new THREE.Scene();
let cover = 6, roof = () => -Infinity, land = (x, z) => hillAndRidge(x - bx, z - bz);
// 카메라: 북쪽(-z)을 봄, 오른쪽 = +x(동쪽)
const camera = new THREE.PerspectiveCamera(); camera.updateMatrixWorld();
const G = { THREE, scene, camera, st: { pos: { x: bx, z: bz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: (x, z) => land(x, z), coverAt: () => cover, streamer: { collider: { kindAt: () => 0, roofAt: (x, z) => roof(x, z) } }, traffic: { riding: null } };
const all = [], paid = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: (x, w) => paid.push([x, w]), teleport: () => {} });
const box = els.find(o => o.id === 'journey-echo'); assert.ok(box);
const walk = (dx, dz, ms = 1000) => { G.st.pos = { x: G.st.pos.x + dx, z: G.st.pos.z + dz }; T += ms; return cd.checkEcho(G.st.pos.x, G.st.pos.z, T); };
// 평지 콘크리트,공원,운동장(0,2,4)이면 안 뜸. 숲(1),모래사장(8)이면 뜸. 지붕 밑, 차, 서울이면 안 뜸
{
  const keep = land; land = () => 0;
  for (const c of [0, 2, 4, 6]) { cover = c; assert.equal(walk(0, 0), false, 'flat cover ' + c); assert.ok(!box.classList.contains('on')); }
  for (const c of [...ECHO_COVER]) { cover = c; assert.equal(walk(0, 0), true, 'cover ' + c); }
  roof = () => 9; assert.equal(walk(0, 0), false, 'under a roof'); roof = () => -Infinity;
  G.traffic.riding = { id: 1 }; assert.equal(walk(0, 0), false, 'riding'); G.traffic.riding = null;
  const p = G.st.pos; G.st.pos = { x: 0, z: 0 }; assert.equal(walk(0, 0), false, 'not in Seoul'); G.st.pos = p;
  land = keep; cover = 6;
}
// 언덕 위(덮개 6 이어도): 뜸, 버튼
assert.equal(walk(0, 0), true, 'hilltop');
assert.ok(box.classList.contains('on') && box.innerHTML.includes('data-echo="shout"') && box.innerHTML.includes('🏔️ 메아리'));
// 외치기(소리 켬): 메아리가 시계에 맞춰 하나씩, 소리는 내 목소리 + 메아리마다 하나(그 때, 동쪽이면 오른쪽)
mem.set('seoulworld.ui.v1', JSON.stringify({ snd: true }));
const kids = scene.children.length;
box.on.click({ target: { dataset: { echo: 'shout' } } });
const ev = cd.echo.saved.cities['부산'] && cd.echoAct('shout', T + 10);
assert.equal(ev, null, 'cool down');
const E0 = echoesAt(bx, bz, G.heightAt, null);
assert.ok(E0.length >= 1 && E0[0].dir === '동쪽' && E0[0].d > 700, JSON.stringify(E0.map(e => [e.dir, e.d])));
assert.equal(started.length, 1 + E0.length, 'own voice + one per echo');
assert.ok(Math.abs(started[0].t - 10.02) < 1e-9 && started.slice(1).every((o, i) => Math.abs(o.t - (10.02 + E0[i].delay)) < 1e-9), 'echo sounds at their delays');
assert.ok(started[1].pan.value > .5, 'east echo on the right while facing north');
assert.equal(timers.length, E0.length, 'one redraw per echo'); assert.ok(timers.every((t, i) => Math.abs(t.ms - (E0[i].delay * 1000 + 10)) < 1e-6));
assert.ok(box.innerHTML.includes('🏔️ 야호!') && box.innerHTML.includes('귀 기울이는 중') && !box.innerHTML.includes('〰'), 'nothing heard yet');
assert.equal(scene.children.length, kids, 'no meshes added');
// 첫 메아리 때: 한 줄, 다 들리면 가장 먼 메아리, 기록, XP(250 m 넘음)
T += Math.ceil(E0[0].delay * 1000) + 20; timers[0].f();
assert.ok(box.innerHTML.includes(`〰 동쪽 비탈에서 ${E0[0].d} m`), box.innerHTML);
T += 6000; timers.forEach(t => t.f());
assert.ok(box.innerHTML.includes(`가장 먼 메아리 ${Math.max(...E0.map(e => e.d))} m`) && box.innerHTML.includes('이 도시 가장 먼 메아리') && box.innerHTML.includes('🏔️ 다시 외치기'), box.innerHTML);
assert.equal(all.length, 1); assert.ok(/^🏔️ 부산 메아리 \d+ m 듣기 \+10 XP$/.test(all[0]), all[0]); assert.deepEqual(paid, [[ECHO_XP, 0]]);
assert.ok(JSON.parse([...mem.values()].find(v => v.includes('"echo"'))).echo.cities['부산'].d >= GOAL_M, 'saved');
// 좀 지나면 처음 칸으로
T += 10000; walk(0, 0); assert.ok(box.innerHTML.includes('🏔️ 야호 외치기'));
// 메아리 없음: 트인 숲(평지) -> 안내, 기록 아님, XP 한 번뿐
land = () => 0; cover = 1; started.length = 0; timers.length = 0; T += COOL_MS; walk(0, 0);
const e2 = cd.echoAct('shout'); assert.ok(e2 && !e2.echoes.length && !e2.rec);
assert.equal(started.length, 1, 'own voice only'); assert.ok(box.innerHTML.includes('메아리가 안 돌아와요'));
assert.equal(all.length, 1);
// 건물 벽(지붕 30 m, 45 ~ 65 m 서쪽): 건물에서, 왼쪽. 900 m 밖 지붕은 안 물음
roof = x => (x < G.st.pos.x - 45 && x > G.st.pos.x - 65 ? 30 : -Infinity); cover = 8; started.length = 0; timers.length = 0; T += COOL_MS; walk(0, 0);
const asked = []; const r0 = roof; roof = (x, z) => (asked.push(Math.hypot(x - G.st.pos.x, z - G.st.pos.z)), r0(x, z));
const e3 = cd.echoAct('shout'); roof = r0;
// 마주 본 서쪽 벽이 가장 셈(먼저), 비스듬히 맞은 띠는 약함
assert.ok(e3.echoes[0].wall && e3.echoes[0].dir === '서쪽' && e3.echoes[0].gain > .6 && e3.echoes.slice(1).every(e => e.gain < .1), JSON.stringify(e3.echoes.map(e => [e.dir, e.d, e.gain])));
assert.ok(started[1].pan.value < -.5, 'west echo on the left');
assert.ok(asked.length > 0 && Math.max(...asked) <= 900 + 1e-6, 'roofs only within 900 m');
T += 1000; timers.forEach(t => t.f()); assert.ok(box.innerHTML.includes(`〰 서쪽 건물에서 ${e3.echoes[0].d} m`));
// 소리 끔: 오실레이터 없음
mem.set('seoulworld.ui.v1', JSON.stringify({ snd: false })); started.length = 0; T += COOL_MS; walk(0, 0); cd.echoAct('shout'); assert.equal(started.length, 0, 'sound off');
// 두고 감: 60 m 넘게 걸으면 지움
walk(70, 0); assert.ok(!box.innerHTML.includes('〰'));
roof = () => -Infinity;
const card = cd.echoCard(); assert.equal(card.title, '🏔️ 야호 메아리 (도시 1곳)'); assert.ok(card.desc.includes('<span>부산</span> <small>'));

// 3. 연결
const cdSrc = rd('public/journey/city-discovery.js'), qs = rd('public/quests/quests.js');
assert.ok(/const iv = setInterval\(\(\) => \{[^\n]*safe\.checkEcho\(G\.st\.pos\.x, G\.st\.pos\.z\);/.test(cdSrc), 'echo polled every 500 ms');
assert.ok(/pollChecks = \{[^}]*checkEcho/.test(cdSrc));
assert.ok(qs.includes('if (cd.echoCard) { const v = cd.echoCard(); addCard(v.got, v.title, v.desc, []); }'));
for (const s of [rd('public/journey/echo-core.js'), cdSrc, qs]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

// 4. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const vctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), vctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.ok(/^🏔️ Echo heard from \d+ m in .+ \+10 XP$/.test(tr(all[0])) && !/[가-힣]/.test(tr(all[0])), tr(all[0]));
for (const s of ['🏔️ 야호!', '〰 동쪽 비탈에서 715 m', '〰 북동쪽 건물에서 50 m', '〰 남서쪽 비탈에서 30 m', '귀 기울이는 중', '가장 먼 메아리 715 m', '이 도시 가장 먼 메아리', '🏔️ 다시 외치기', '🏔️ 메아리', '🏔️ 야호 외치기',
  '메아리가 안 돌아와요: 둘레가 트였어요. 비탈이나 건물을 마주 보는 데서 외쳐 보세요', `외치기 좋은 데예요. ${GOAL_M} m 넘게 먼 메아리를 들어 보세요`, '🏔️ 야호 메아리 (도시 1곳)',
  '지방 도시 언덕,산 위나 숲,모래사장에서 외쳐요', `(${GOAL_M} m 넘게 먼 메아리면 도시 도장)`]) assert.ok(!/[가-힣]/.test(tr(s)), s + ' -> ' + tr(s));
assert.equal(tr('〰 동쪽 비탈에서 715 m'), '〰 Off a slope to the east, 715 m');

console.log(`[PASS] echo shout: offered on regional hilltops (${HILL_M} m above the 300 m ring), forests and beaches (not flat park, yard or street, roofs, vehicles or Seoul); echoes from slopes and building walls ${NEAR_M} to ${FAR_M} m, strongest face-on, none from the slope you stand on, back after 2d/${SOUND} s;`
  + ` box shows each echo at its time, sound on: own voice + one quieter panned voice per echo (east right, west left); roofs only within 900 m; record per city, first echo over ${GOAL_M} m +${ECHO_XP} XP once; no meshes; J card; English`);
process.exit(0);
