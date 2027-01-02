// 노선 종류에 맞는 버스 모델: 빨간 광역버스, 2층 광역버스, 짧은 마을버스 (번들 밖, src/traffic/index.js가 부른다).
// 시내버스 대원(12대)은 그대로 두고 겉모습만 바꾼다. 어떤 노선을 맡는지는 bus-service.js가 안다. 모델 파일은 그 종류의 노선이 가까이 올 때 받고,
// 받기 전이나 플레이어가 보고 있는 버스는 시내버스 모습 그대로 둔다. 찌그러진 모습은 이 모델들에는 아직 없다(단순화).
// The bus that fits the route: red metropolitan coach, double-decker, short village bus. Models: scripts/bake-bus-forms.mjs.
import { formOf, setForm } from './bus-doors.js';

/** len, wid: 차체(m). at: 행선 LED와 번호판 자리(veh.3.glsl uBusAt: 옆 z, 옆 폭, 옆 y, 앞 y, 번호판 z, y). gates: 문 [z0, z1]. top: 문 위 끝(m).
 *  광역은 고속버스와 같은 차체(문 하나), 2층은 국내 2층 전기버스 제원, 마을은 9 m급 저상버스 제원이다. 문 자리는 scripts/lib/fleet-bake 의 SHORT, DECK와 같다 */
export const FORMS = {
  metro: { name: 'metrocoach', len: 11.88, at: [3.63, 1.42, 2.865, 2.945, 1.275, 1.02], gates: [[4.68, 5.42]], top: 2.3 },
  double: { name: 'doublecoach', len: 12.99, at: [3.65, 1.54, 2.355, 2.38, 1.41, .72], gates: [[4.80, 5.905], [-.43, .835]], top: 2.12 },
  village: { name: 'villageBus', len: 9.045, at: [1.80, 1.55, 2.615, 2.66, 1.06, 1.02], gates: [[2.92, 3.69], [-.62, .38]], top: 2.3 },
  // 노선 없는 경찰 기동대 버스(riot-bus.js가 부른다): 고속버스 차체, 문 하나. route: false면 행선 LED와 옆 번호를 그리지 않는다
  police: { name: 'policecoach', len: 11.88, at: [3.63, 1.42, 2.865, 2.945, 1.275, 1.02], gates: [[4.68, 5.42]], top: 2.3, route: false },
};
// 2층버스가 다니는 노선: 경기버스정보(gbis.go.kr) 2층버스 목록, 2026-12-25에 읽은 것. 한 노선에서 2층버스가 차지하는 몫은 목록에 없어 절반으로 둔다(추정)
const DECKS = Object.fromEntries(Object.entries({
  gimpo: '6601 7000 7100 8600 M6427', namyangju: '8002', seongnam: '3330', suwon: '3008 G5100 7770 7780 7800', siheung: '3200 3300 3400', ansan: '5609', anseong: '4401', osan: '1311 5300',
  yongin: '5000 5001B 5002A 5002B 5003A 5003B 5005 5006 5500-2', uijeongbu: 'G6000', pyeongtaek: '6600 M5438', pocheon: '3006', hanam: '3000 9302',
  hwaseong: '1006 7790 8155 4108 4403 6001 6002 6003 4130 4137 4448 G6009 M4108 M4403 M4130 M4137 M4448 5609', // 4130, 4137, 4448은 M 노선의 숫자만 적힌 것으로 본다
}).flatMap(([c, s]) => s.split(' ').map(n => [c + ':' + n, 1])));
const SHARE = .5;
const bare = no => String(no).replace(/\s*\(?(예약|출근|퇴근)\)?$/, '');
export const isMetro = r => r.kind === 'metro' || /^(9\d{3}|M\d)/.test(r.no);
/** 노선 r의 u번째(0..1) 버스가 쓰는 모델 이름, 시내버스면 null */
export function formFor(r, u = 0) {
  if (!r || r.coach) return null;
  if (DECKS[r.id?.split(':')[0] + ':' + bare(r.no)] && u < SHARE) return 'double';
  return isMetro(r) ? 'metro' : r.kind === 'village' ? 'village' : null;
}
const RED = 0xd42930, GREEN = 0x37932b, BLUE = 0x165cc7, YELLOW = 0xe8b81a;
/** 칠: 한 색 또는 [몸, 띠, 무늬]. 광역은 전국이 빨강, 나머지는 서울이면 서울 색, 아니면 그 지역 시내버스 색(L). 순환 띠의 자리는 추정 */
export function paintOf(r, seoul, L, slot = 0) {
  if (isMetro(r)) return RED;
  if (!seoul && L) return slot % 3 ? L : [L[1], L[0], L[2]];
  return r.kind === 'loop' ? [GREEN, YELLOW, 2] : r.kind === 'village' || /^[1-8]\d{3}/.test(r.no) ? GREEN : BLUE;
}

/** 한 차의 세 형상은 점의 40 % 남짓이 똑같다. 점을 한 벌로 모으고 삼각형 목록만 따로 두면 그래픽 메모리가 거의 절반이 된다. 법선은 파일처럼 한 바이트로 보낸다(값은 그대로).
 *  The three shapes of a bus keep one list of points and their own triangles; every point keeps its exact values */
export function sharePoints(THREE, shapes) { for (const _ of shareSteps(THREE, shapes)); }
/** The same in steps of `every` points, so a page can draw between them (one bus kind took up to 64 ms in one go). */
export function* shareSteps(THREE, shapes, every = 4096) {
  const names = ['position', 'color', 'aCoat'], from = [], first = new Map(), next = [], R = Math.round;
  const same = (a, i, b, j) => { for (const n of ['position', 'normal', 'color', 'aCoat']) { const p = a[n], q = b[n], w = p.itemSize; for (let k = 0; k < w; k++) if (p.array[i * w + k] !== q.array[j * w + k]) return false; } return true; };
  const lists = [];
  for (const g of shapes) {
    const A = g.attributes, P = A.position.array, to = new Uint32Array(A.position.count);
    for (let i = 0; i < to.length; i++) {
      const key = ((R(P[i * 3] * 2000) + 32768) * 65536 + R(P[i * 3 + 1] * 2000) + 32768) * 65536 + R(P[i * 3 + 2] * 2000) + 32768;
      let at = first.get(key) ?? -1; const head = at;
      while (at >= 0 && !same(from[at][0], from[at][1], A, i)) at = next[at];
      if (at < 0) { at = from.push([A, i]) - 1; next[at] = head; first.set(key, at); }
      to[i] = at;
      if (i % every === every - 1) yield;
    }
    lists.push(g.index.array.map(i => to[i]));
  }
  if (from.length > 65535) return; // 16비트 목록에 담기지 않으면 원래대로 둔다
  const one = {}, normal = new Int8Array(from.length * 4); // 네 바이트씩 맞춘다
  yield;
  for (const n of names) {
    const { itemSize: w, normalized, array } = shapes[0].attributes[n], out = new array.constructor(from.length * w);
    from.forEach(([A, i], at) => { const a = A[n].array; for (let k = 0; k < w; k++) out[at * w + k] = a[i * w + k]; });
    one[n] = new THREE.BufferAttribute(out, w, normalized);
  }
  from.forEach(([A, i], at) => { for (let k = 0; k < 3; k++) normal[at * 4 + k] = R(A.normal.array[i * 3 + k] * 127); });
  one.normal = new THREE.BufferAttribute(normal, 4, true);
  shapes.forEach((g, i) => { for (const n in one) g.setAttribute(n, one[n]); g.setIndex(new THREE.BufferAttribute(lists[i], 1)); });
}

/** The lists a shape is made with are replaced by the shared ones above and nobody reads them again: 2 MB of floats for one bus kind
 *  that waited for the browser's clean up. Call before sharing; the returned function empties every list the shapes no longer use.
 *  Only for shapes whose lists nobody else holds (a pack read with keep = false). */
export function shedLists(shapes) {
  const lists = () => shapes.flatMap(g => [...Object.values(g.attributes), g.index]), was = lists();
  return () => { const now = new Set(lists()); for (const a of was) { const b = !now.has(a) && a?.array?.buffer; if (b instanceof ArrayBuffer && b.byteLength) b.transfer?.(0); } };
}

export function createBusForms({ THREE, buses, base, makeIM, material, geo, pack, warm, hull, packLiv, route, livery, spare }) {
  const sets = new Map(), MAX = buses.length, col = new THREE.Color();
  const kindsOf = im => (im.form ||= []);
  function put(m, e, M, C, i, sig) {
    const T = m.instanceMatrix.array, K = m.instanceColor.array;
    for (let k = 0; k < 16; k++) T[e * 16 + k] = M[i * 16 + k];
    if (C) for (let k = 0; k < 3; k++) K[e * 3 + k] = C[i * 3 + k];
    m.sigA[e] = sig;
  }
  /** 모델 한 벌: 25 m 안, 60 m 안, 먼 것. 안 쓰면 그리지 않는다(대수 0) */
  async function load(kind) {
    const F = FORMS[kind], S = { kind, F, ready: false, made: [], n: [0, 0, 0], fit: null, fails: 0, at: 0 }; sets.set(kind, S);
    try {
      const p = await geo(kind), shapes = [], turn = () => globalThis.__koopWork?.turn?.() ?? new Promise(ok => setTimeout(ok, 0));
      for (const [k, tag] of [['near', ''], ['std', '-std'], ['far', '-far']]) {
        await turn();
        const g = p.getGeo(p.models[k]); S.fit ||= hull(g); g.busRows = F.route === false ? [0, 0] : [0, MAX]; g.busAt = F.at; g.cabOf = shapes[0]?.g;
        shapes.push({ g, tag, mat: material(g, 'traffic-' + F.name, tag === '-far') });
      }
      await turn();
      let t = performance.now(); const shed = shedLists(shapes.map(q => q.g));
      for (const _ of shareSteps(THREE, shapes.map(q => q.g))) if (performance.now() - t > 4) { await turn(); t = performance.now(); }
      shed();
      for (const { g, tag, mat } of shapes) {
        await turn();
        const sigA = new Float32Array(MAX), I = THREE.InstancedBufferAttribute;
        g.setAttribute('aPool', new I(new Int16Array(MAX * 4), 4)).setAttribute('aSig', new I(sigA, 1));
        const m = Object.assign(makeIM(g, mat, MAX, 'traffic-' + F.name + tag, 1), { sigA, count: 0 });
        m.setColorAt(0, col.setHex(0xffffff)); pack(g); warm(m); S.made.push(m);
      }
      S.wait = true;
    } catch { for (const m of S.made) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } sets.delete(kind); late.set(kind, performance.now() + 2e4); }
  }
  const late = new Map(), want = new Map(); // want: 모델을 기다리는 버스 → 종류
  const wear = (a, kind) => { const F = kind ? FORMS[kind] : null; if (formOf(a) === F) return; setForm(a, F); kindsOf(a.im)[a.slot] = kind ? sets.get(kind) : undefined; a.len = F ? F.len : base; };
  const seoul = new WeakMap();
  /** 노선을 맡은 버스에 모델과 칠을 입힌다. inSeoul: 서울 길 위인가 */
  function dress(a, inSeoul) {
    if (a.kind === 'coach') return;
    const r = route(a); want.delete(a); seoul.set(a, inSeoul);
    const kind = r ? formFor(r, (a.slot * .618 + (a.spawnN || 0) * .381966) % 1) : null;
    if (!kind || sets.get(kind)?.ready) wear(a, kind);
    else { wear(a, null); want.set(a, kind); if (!sets.has(kind) && !(performance.now() < late.get(kind))) load(kind); }
    paint(a, r);
  }
  function paint(a, r = route(a)) {
    if (!r || a.kind === 'coach') return;
    const p = paintOf(r, seoul.get(a), livery(), a.slot);
    if (Array.isArray(p)) packLiv(a.im, a.slot, p); else a.im.setColorAt(a.slot, col.setHex(p));
    a.im.instanceColor.needsUpdate = true;
  }
  for (const a of buses) if (a.active && a.edge) dress(a, !a.edge.kr); // 이 모듈이 오기 전에 나온 버스
  return {
    dress, paint, sets,
    /** 노선이 없는 차에 모델을 입힌다. 파일을 받는 동안은 false이고, 입혔으면 true */
    hire(a, kind) { if (sets.get(kind)?.ready) return wear(a, kind), true; if (!sets.has(kind) && !(performance.now() < late.get(kind))) load(kind); return false; },
    /** 노선을 놓을 때 부른다(bus-service.js의 지나감들): 둘레에 있는 종류의 모델을 미리 받는다 */
    expect(passes) { for (const k of new Set(passes.flatMap(p => [formFor(p.r, 0), formFor(p.r, 1)]))) if (k && !sets.has(k) && !(performance.now() < late.get(k))) load(k); },
    /** 한 묶음에서 이 모델로 그릴 칸 i 를 적는다. 거리 제곱 e */
    add(S, M, C, i, sig, e, mid, far) { const k = e < mid ? 0 : e < far ? 1 : 2; put(S.made[k], S.n[k]++, M, C, i, sig); },
    /** 한 프레임의 끝: 적은 만큼 그리게 하고 다음 프레임을 비운다 */
    publish(send) {
      for (const S of sets.values()) {
        if (S.ready) for (let k = 0; k < 3; k++) { if (S.n[k] || S.made[k].count) send(S.made[k], S.n[k]); S.n[k] = 0; }
        else if (S.wait && S.made.every(m => m.visible)) S.ready = true; // 셰이더가 준비되기 전에는 숨어 있다(zero-hitch.js)
      }
      for (const [a, kind] of want) if (!a.active) want.delete(a); else if (sets.get(kind)?.ready && spare(a)) { want.delete(a); wear(a, kind); }
    },
  };
}
