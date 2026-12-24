// 번들 밖 모듈(impacts.js 가 부름)
// 들이받은 거리 차도 닿은 자리가 찌그러진다. 깊이와 주름은 내 차와 같은 계산이다(app-ext/car-dents.js).
// 거리 차는 차종마다 한 묶음으로 그려 한 대만 모양을 바꿀 수 없다. 그래서 찌그러진 차는 묶음에서 빼고 같은 재질의 제 형상으로 따로 그린다.
// 따로 그리는 차는 두 대까지(무늬를 한 번 더 그리는 순찰차는 두 대 몫)라 그리기는 많아야 2회 늘고, 부딪힌 적이 없으면 0회다.
// 자리가 없으면 화면 밖이나 40 m 밖의 차부터 원래 묶음으로 돌아가고, 모두 가까이 보이면 새 차가 찌그러지지 않는다(단순화). 눈앞에서 저절로 펴지지는 않는다.
// 이륜차는 찌그러뜨리지 않는다.
import { V0, addDent, dented, paintedWheels, seat } from '../app-ext/car-dents.js';

export const OWN = 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createStreetDents(THREE, specs) {
  const cars = new Map(); // ag -> { ag, im, spec, list, fresh, mesh, geo }
  const white = new THREE.Color(0xffffff);
  let publish = null;
  const specOf = ag => specs[ag.im?.vehicleModel ?? ag.model];

  /** 부딪힌 거리 차 ag. v 는 이 차의 빠르기가 바뀐 만큼(m/s), x, z 는 차 가운데에서 닿은 자리까지, nx, nz 는 닿은 면이 바깥을 보는 방향, half 는 닿은 폭의 절반 */
  function hit(ag, v, x, z, nx, nz, half) {
    if (!(v > V0) || !ag.im) return false;
    const spec = specOf(ag); if (spec?.kind === 'moto') return false;
    const fx = Math.sin(ag.motion[9]), fz = Math.cos(ag.motion[9]), left = (a, b) => a * fz - b * fx, ahead = (a, b) => a * fx + b * fz;
    const r = cars.get(ag) || { ag, im: ag.im, spec: spec || { length: ag.len, width: ag.wid, height: 1.5 }, list: [], mesh: null, geo: null, room: null, seen: 0 };
    r.room ||= overhangs(source(ag.im, true).geometry);
    if (!addDent(r.list, r.spec, v, { x: left(x, z), z: ahead(x, z), ox: left(nx, nz), oz: ahead(nx, nz), half }, r.room)) return false;
    if (!cars.has(ag)) { if (!vacate(OWN - draws(ag))) return false; cars.set(ag, r); }
    r.fresh = true;
    return true;
  }
  const draws = ag => (ag.police && ag.kind !== 'swat' ? 2 : 1); // 순찰차는 몸과 무늬(carjack/parts.js)
  // 그리기 left 회만 남을 때까지 화면에 없던 차, 그다음 먼 차를 돌려보낸다. 가까이 보이는 차뿐이면 false
  function vacate(left) {
    const p = globalThis.__game?.st?.pos, all = [...cars.values()].map(r => {
      const m = r.ag.motion; return [r.ag, (r.mesh?.count ? 0 : 1e9) + (p ? (m[4] - p.x) ** 2 + (m[6] - p.z) ** 2 : 0)];
    }).sort((a, b) => b[1] - a[1]);
    let n = all.reduce((k, [ag]) => k + draws(ag), 0); const out = [];
    for (const [ag, d] of all) { if (n <= left) break; if (d < 1600) return false; n -= draws(ag); out.push(ag); }
    out.forEach(drop); return true;
  }
  // 버스는 가까이에서 고정밀 모델로 그린다. 저사양의 버스 묶음은 노선끼리 나눠 쓰므로 기본 형상을 쓴다
  const source = (im, fine) => {
    const h = im.hiIM; if (h?.visible && h.material.wR && h.geometry !== im.rIM.geometry && im.fi) return h;
    return !fine && im.rIM.std || im.rIM;
  };
  /** 바퀴 앞뒤로 눌릴 수 있는 깊이 [앞, 뒤]. 거리 형상은 바퀴에 표시가 있다 */
  function overhangs(geo) {
    const wheel = paintedWheels(geo), p = geo.attributes.position; let f = -9, b = 9, F = -9, B = 9;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i); if (z > F) F = z; if (z < B) B = z;
      if (wheel?.(i)) { if (z > f) f = z; if (z < b) b = z; }
    }
    return f < b ? [.5, .5] : [clamp(F - f + .02, .1, .5), clamp(b - B + .02, .1, .5)];
  }
  function build(r, fine) {
    r.fresh = false;
    const src = source(r.im, fine), base = src.geometry, list = r.list.map(k => ({ ...k, s: null }));
    seat(list, base.attributes.position, r.spec);
    const g = dented(THREE, base, list, [0, 0, 0], paintedWheels(base), { high: r.spec.height > 2.2, scuff: false, fine: .2 });
    if (!g) return;
    // 차마다 하나인 값은 이 차 한 대 몫만 가진다
    for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute) g.setAttribute(k, new a.constructor(new a.array.constructor(a.itemSize), a.itemSize, a.normalized)); }
    g.busRows = base.busRows; g.cabOf = base.cabOf || base;
    clear(r);
    const m = r.mesh = new THREE.InstancedMesh(g, src.material, 1);
    m.name = src.name + '-dented'; m.frustumCulled = false; m.receiveShadow = src.receiveShadow; m.castShadow = src.castShadow; m.count = 0;
    m.sigA = g.attributes.aSig.array; m.setColorAt(0, white);
    // 순찰차의 무늬도 같은 자국을 따라 휜다
    m.press = geo => dented(THREE, geo, list, [0, 0, 0], null, { scuff: false }) || geo;
    if (draws(r.ag) > 1) (r.im.rIM.own ||= []).push(m);
    src.parent.add(m);
  }
  function clear(r) {
    if (!r.mesh) return;
    const o = r.im.rIM.own, i = o ? o.indexOf(r.mesh) : -1; if (i >= 0) o.splice(i, 1);
    r.mesh.removeFromParent(); r.mesh.geometry.dispose(); r.mesh.dispose(); r.mesh = null;
  }
  function drop(ag) {
    const r = cars.get(ag); if (!r) return;
    clear(r); cars.delete(ag);
    if (![...cars.values()].some(o => o.im === r.im)) r.im.dent = undefined;
  }
  /** 한 프레임을 그리기 전에. 부딪힌 순간에는 내 차의 형상을 만드느라 바쁘므로 상대 차는 다음 프레임부터 한 대씩 만든다 */
  function begin(send, fine) {
    if (!cars.size) return;
    publish = send; let made = false;
    for (const r of cars.values()) {
      if (r.fresh && !made && r.wait) { build(r, fine); made = true; r.wait = false; } else if (r.fresh) r.wait = true;
      if (r.mesh) { r.mesh.count = 0; r.im.dent = own; }
    }
  }
  /** 묶음 im 의 칸 slot 이 찌그러진 차면 따로 그리고 true */
  function own(im, slot, M, C, sig) {
    for (const r of cars.values()) {
      if (r.im !== im || r.ag.slot !== slot || !r.mesh) continue;
      const m = r.mesh, T = m.instanceMatrix.array, K = m.instanceColor.array;
      for (let k = 0; k < 16; k++) T[k] = M[slot * 16 + k];
      if (C) for (let k = 0; k < 3; k++) K[k] = C[slot * 3 + k];
      m.sigA[0] = sig; publish(m, 1);
      return true;
    }
    return false;
  }
  return { hit, drop, begin, cars,
    /** 이 차의 자국. 빼앗아 타면 내 차로 옮겨 간다 */
    of: ag => cars.get(ag)?.list.map(k => ({ ...k, s: null })),
    dispose() { for (const ag of [...cars.keys()]) drop(ag); } };
}
