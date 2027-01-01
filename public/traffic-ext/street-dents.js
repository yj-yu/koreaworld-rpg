// 번들 밖 모듈(impacts.js 가 부름)
// 들이받은 거리 차도 닿은 자리가 찌그러진다. 깊이와 주름은 내 차와 같은 계산이다(app-ext/car-dents.js).
// 거리 차는 차종마다 한 묶음으로 그려 한 대만 모양을 바꿀 수 없다. 그래서 찌그러진 차는 묶음에서 빼고 같은 재질의 제 형상으로 따로 그린다.
// 따로 그리는 차는 두 대까지(무늬를 한 번 더 그리는 순찰차는 두 대 몫)라 그리기는 많아야 2회 늘고, 부딪힌 적이 없으면 0회다.
// 자리가 없으면 화면 밖이나 40 m 밖의 차부터 원래 묶음으로 돌아가고, 모두 가까이 보이면 새 차가 찌그러지지 않는다(단순화). 눈앞에서 저절로 펴지지는 않는다.
// 이륜차는 넘어질 때 긁히고 휜다(app-ext/scooter-scars.js).
// 사람이 내리고 타는 거리 차의 문도 여기서 연다. 문짝만 움직이도록 그 차를 같은 방식으로 따로 그리고, 다 닫히면 원래 묶음으로 돌려보낸다.
import { V0, addDent, dented, paintedWheels, ringGlass, seat } from '../app-ext/car-dents.js';
import { addFall, FALL } from '../app-ext/scooter-scars.js';

export const OWN = 2;
// 배달 오토바이(scooter_125 dlv, scripts/lib/fleet-bake/scooter.js 의 load)의 짐 상자 (m): 뚜껑 이음매 높이, 상자 가운데의 앞뒤 자리, 앞쪽 경첩
const LID = { seam: 1.2015, z: -.735, at: [0, 1.203, -.5205], open: 1.75 };
// 닫혀 있으면 보이지 않아 모델에 없는 상자 안쪽: 테두리, 벽, 바닥과 뚜껑 밑면. [뚜껑과 함께 움직이는지, 색, 점들]. 빛이 덜 드는 아래쪽은 어둡다. 깊이와 색은 추정
const inside = () => {
  const ring = (w, d, c, y) => [[w - c, d], [w, d - c], [w, c - d], [w - c, -d], [c - w, -d], [-w, c - d], [-w, d - c], [c - w, d]].map(([x, z]) => [x, y, LID.z + z]);
  const out = ring(.213, .203, .012, 1.2025), rim = ring(.195, .185, .010, 1.2025), low = ring(.188, .178, .010, .93), side = (a, b, k) => a.map((p, i) => [false, k, [p, a[(i + 1) % 8], b[(i + 1) % 8], b[i]]]);
  return [[true, .2, ring(.222, .212, .014, 1.2065).reverse()], ...side(out, rim, .02), ...side(rim, low, [.22, .22, .02, .02]), [false, .02, low]];
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createStreetDents(THREE, specs) {
  const cars = new Map(); // ag -> { ag, im, spec, list, doors, fresh, mesh }
  const white = new THREE.Color(0xffffff);
  let publish = null;
  const specOf = ag => specs[ag.im?.vehicleModel ?? ag.model];

  /** 부딪힌 거리 차 ag. v 는 이 차의 빠르기가 바뀐 만큼(m/s), x, z 는 차 가운데에서 닿은 자리까지, nx, nz 는 닿은 면이 바깥을 보는 방향, half 는 닿은 폭의 절반 */
  function hit(ag, v, x, z, nx, nz, half) {
    if (!(v > V0) || !ag.im) return false;
    const spec = specOf(ag), moto = spec?.kind === 'moto'; if (moto && v <= FALL) return false;
    const fx = Math.sin(ag.motion[9]), fz = Math.cos(ag.motion[9]), left = (a, b) => a * fz - b * fx, ahead = (a, b) => a * fx + b * fz;
    const r = cars.get(ag) || { ag, im: ag.im, spec: spec || { length: ag.len, width: ag.wid, height: 1.5 }, list: [], doors: new Map(), mesh: null, room: null };
    r.room ||= overhangs(source(ag.im, true).geometry);
    if (moto) r.fell = { side: Math.sign(left(nx, nz)) || 1, v: Math.max(v, r.fell?.v || 0), front: ahead(nx, nz) > .5 || !!r.fell?.front };
    else if (!addDent(r.list, r.spec, v, { x: left(x, z), z: ahead(x, z), ox: left(nx, nz), oz: ahead(nx, nz), half }, r.room)) return false;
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
  // 형상을 통째로 옮겨 적고 extra 만큼 정점 자리를 더 둔다
  function copy(geo, extra, more = 0) {
    const g = new THREE.BufferGeometry(), n = geo.attributes.position.count;
    for (const k in geo.attributes) {
      const a = geo.attributes[k]; if (a.isInstancedBufferAttribute) { g.setAttribute(k, a); continue; }
      const o = new a.array.constructor((n + extra) * a.itemSize); o.set(a.array); g.setAttribute(k, new THREE.BufferAttribute(o, a.itemSize, a.normalized));
    }
    const I = geo.index?.array || Uint32Array.from({ length: n }, (_, i) => i);
    g.setIndex(new THREE.BufferAttribute(n + extra > 65535 ? new Uint32Array(I.length + more) : new Uint16Array(I.length + more), 1)); g.index.array.set(I);
    g.userData = { ...geo.userData, tris: geo.userData.tris || I.length / 3 };
    g.boundingSphere = (geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere)).clone(); g.boundingSphere.radius += .15;
    return g;
  }
  // 짐 상자의 이음매 위에 있는 삼각형인지
  const above = (geo, I, t) => { const p = geo.attributes.position; for (let j = t * 3; j < t * 3 + 3; j++) { const v = I ? I[j] : j; if (p.getY(v) < LID.seam || Math.abs(p.getZ(v) - LID.z) > .25 || Math.abs(p.getX(v)) > .24) return false; } return true; };
  // 볼록한 면 하나를 정점 o 부터 적는다. 재질을 나타내는 값은 정점 like 의 것을 쓴다. 다음 인덱스 자리를 돌려준다
  function face(g, like, pts, shade, o, w) {
    const A = g.attributes, [a, b, c] = pts, u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N);
    pts.forEach((p, i) => {
      for (const k in A) if (!A[k].isInstancedBufferAttribute) { const s = A[k].itemSize; A[k].array.copyWithin((o + i) * s, like * s, like * s + s); }
      A.position.setXYZ(o + i, ...p); A.normal?.setXYZ(o + i, ...N.map(x => x / l)); const e = shade[i] ?? shade; A.color?.setXYZ(o + i, e, e, e);
    });
    for (let i = 1; i < pts.length - 1; i++) { g.index.array.set([o, o + i, o + i + 1], w); w += 3; }
    return w;
  }
  // 문짝의 정점을 끝에 따로 두어 문짝만 움직이고, 바뀐 만큼만 올린다
  function split(r, geo) {
    const { from, tris = (geo.index || geo.attributes.position).count / 3 } = geo.userData, I = geo.index?.array, cut = [], n0 = geo.attributes.position.count; let n = n0, faces = 0;
    for (const [key, d] of r.doors) {
      const L = d.leaf, map = new Map(), at = [];
      for (let t = 0, T = I ? I.length / 3 : tris; t < T; t++) {
        if (L.lid) { if (!above(geo, I, t)) continue; } else { const o = from ? from[t] : t; if (o < L.t0 || o >= L.t0 + L.n) continue; }
        for (let j = t * 3; j < t * 3 + 3; j++) { const v = I ? I[j] : j; if (!map.has(v)) map.set(v, n++); at.push(j, map.get(v)); }
      }
      const polys = L.lid && map.size ? inside() : []; let moved = 0; // 뚜껑 밑면이 먼저라 뚜껑의 정점 바로 뒤에 붙는다
      for (const p of polys) { p.push(n); n += p[2].length; faces += p[2].length - 2; if (p[0]) moved += p[2].length; }
      cut.push([key, d, map, at, polys, moved]);
    }
    const g = copy(geo, n - n0, faces * 3), A = g.attributes; let w = g.index.count - faces * 3;
    for (const [, d, map, at, polys, moved] of cut) {
      for (let i = 0; i < at.length; i += 2) g.index.array[at[i]] = at[i + 1];
      for (const [a, b] of map) for (const k in A) if (!A[k].isInstancedBufferAttribute) { const s = A[k].itemSize; A[k].array.copyWithin(b * s, a * s, a * s + s); }
      for (const [, shade, p, o] of polys) w = face(g, map.keys().next().value, p, shade, o, w);
      d.from = map.size ? map.values().next().value : 0; d.count = map.size + moved; d.shown = 0;
      d.P = A.position.array.slice(d.from * 3, (d.from + d.count) * 3); d.N = A.normal?.array.slice(d.from * 3, (d.from + d.count) * 3);
    }
    if (geo !== r.src) geo.dispose();
    return g;
  }
  // 여닫이는 바깥으로 1.12 rad, 미닫이는 바깥으로 7.7 cm 나온 뒤 뒤로 0.83 m (carjack.js showDoor 와 같다)
  function swing(g, d) {
    const { leaf: L, f, P, N } = d, A = g.attributes, a = A.position, b = A.normal, p = a.array, q = b?.array, whole = q && !(q instanceof Float32Array);
    if (L.lid) { // 앞쪽 경첩으로 젖혀진다: 뒤쪽 끝이 위로 간다
      const t = f * LID.open, c = Math.cos(t), s = Math.sin(t), [, hy, hz] = L.at;
      for (let i = 0, o = d.from * 3; i < P.length; i += 3, o += 3) {
        const y = P[i + 1] - hy, z = P[i + 2] - hz; p[o + 1] = hy + c * y - s * z; p[o + 2] = hz + s * y + c * z;
        if (q) { const u = c * N[i + 1] - s * N[i + 2], w = s * N[i + 1] + c * N[i + 2]; q[o + 1] = whole ? Math.round(u) : u; q[o + 2] = whole ? Math.round(w) : w; }
      }
      return sent(d, f, a, b);
    }
    const t = L.slide ? 0 : -L.side * f * 1.12, c = Math.cos(t), s = Math.sin(t), [hx, , hz] = L.at, mx = L.slide ? L.side * Math.min(1, f * 5) * .077 : 0, mz = L.slide ? -.83 * f : 0;
    for (let i = 0, o = d.from * 3; i < P.length; i += 3, o += 3) {
      const x = P[i] - hx, z = P[i + 2] - hz; p[o] = hx + c * x + s * z + mx; p[o + 2] = hz - s * x + c * z + mz;
      if (q) { const u = c * N[i] + s * N[i + 2], w = c * N[i + 2] - s * N[i]; q[o] = whole ? Math.round(u) : u; q[o + 2] = whole ? Math.round(w) : w; }
    }
    sent(d, f, a, b);
  }
  function sent(d, f, ...list) { for (const k of list) if (k) { k.clearUpdateRanges(); k.addUpdateRange(d.from * 3, d.count * 3); k.needsUpdate = true; } d.shown = f; }
  const BOX = { lid: true, at: LID.at }, boxed = new WeakMap(); // 형상마다 짐 상자가 있는지 한 번만 본다
  const lidOf = g => { if (!boxed.has(g)) { const I = g.index?.array; let ok = false; for (let t = 0, T = (I || g.attributes.position.array).length / (I ? 3 : 9); t < T && !ok; t++) ok = above(g, I, t); boxed.set(g, ok); } return boxed.get(g) ? BOX : null; };
  const leafOf = (ag, key) => { const g = ag.im?.rIM?.geometry; if (key === 'lid') return g && (ag.im.vehicleModel ?? ag.model) === 'scooter_125' ? lidOf(g) : null; return g && self.parts?.leaf?.(ag.im.vehicleModel ?? ag.model, g.userData.tris || (g.index || g.attributes.position).count / 3, key) || null; };
  /** 거리 차 ag 의 문 key(0 운전석, 1 조수석, 2 왼쪽 뒤, 3 오른쪽 뒤, 'lid' 배달 오토바이의 짐 상자 뚜껑)를 f(0 닫힘, 1 활짝)만큼 연다. 문을 그릴 수 없으면 false */
  function door(ag, key, f) {
    let r = cars.get(ag), d = r?.doors.get(key);
    if (!d) {
      if (!(f > 0)) return false;
      const leaf = leafOf(ag, key); if (!leaf) return false;
      if (!r) { if (!vacate(OWN - draws(ag))) return false; cars.set(ag, r = { ag, im: ag.im, spec: specOf(ag) || { length: ag.len, width: ag.wid, height: 1.5 }, list: [], doors: new Map(), mesh: null, room: null }); }
      // Keep drawing the current car while the original vertices come back
      // from disk. Only begin() builds a mesh, even if this car leaves first.
      if (!r.reading && globalThis.__koopRest) {
        const reads = [];
        globalThis.__koopRest.whole(r.im.rIM.geometry, reads);
        if (reads.length) {
          r.reading = true;
          Promise.allSettled(reads).then(() => { r.reading = false; });
        }
      }
      r.doors.set(key, d = { leaf, f: 0 }); r.fresh = r.wait = true;
    }
    d.f = clamp(f, 0, 1); rest(r);
    return true;
  }
  const rest = r => { if (!r.out && !r.fell && !r.list.length && [...r.doors.values()].every(o => !o.f)) drop(r.ag); }; // 자국도 열린 문도 없으면 묶음으로
  /** 운전자가 내렸으면(on, 2면 모두 나갔다) 창 안의 운전자를 그리지 않는다. 문을 연 차에만 쓴다 */
  function gone(ag, on) { const r = cars.get(ag); if (!r || (r.out | 0) === (on | 0)) return; r.out = on | 0; rest(r); }
  function build(r, fine) {
    r.fresh = false; fine ||= r.doors.size > 0;
    if (r.fell) { addFall(r.list, -(r.ag.skid?.tip || r.fell.side), r.fell.v, r.fell.front); r.fell = null; } // 넘어지는 쪽은 부딪힌 뒤에 정해진다(impacts.js). skid.tip 은 오른쪽으로 누울 때 +1
    const src = r.doors.size ? r.im.rIM : source(r.im, fine), base = src.geometry, list = r.list.map(k => ({ ...k, s: null }));
    let g = null; r.src = base;
    if (list.length) { seat(list, base.attributes.position, r.spec); g = dented(THREE, base, list, [0, 0, 0], paintedWheels(base), { high: r.spec.height > 2.2, scuff: false, fine: .2 }); }
    if (r.doors.size) g = split(r, g || base);
    if (!g) return;
    const m4 = r.ag.motion, sk = r.ag.skid;
    ringGlass(r.list, [g], { x: m4[4], y: m4[5], z: m4[6], h: m4[9], vx: sk?.vx, vz: sk?.vz });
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
      if (r.fresh && !made && r.wait && !r.reading) { build(r, fine); made = true; r.wait = false; } else if (r.fresh) r.wait = true;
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
      m.sigA[0] = r.out > 1 ? sig + 32 * 2048 : sig; /* 칸 2048부터는 빈 좌석 */ for (const d of r.doors.values()) if (d.P && d.shown !== d.f) swing(m.geometry, d);
      publish(m, 1);
      const S = m.geometry.attributes.aStreet, e = r.out ? 255 : 0; // 셋째 칸: 내린 운전자(scripts/patches/car-cabin.mjs)
      if (S && S.array[2] !== e) { S.array[2] = e; S.needsUpdate = true; }
      return true;
    }
    return false;
  }
  // ---- 손님이 타는 택시의 오른쪽 뒷문. src/traffic 의 hail() 이 부른다
  const taxis = new Map(); // ag -> { f, hold }
  /** 뒷문이 열려도 닿지 않게 기다리는 자리: 차 가운데에서 앞으로 몇 m. 문을 그릴 수 없는 차는 0 */
  const wait = ag => { const h = self.hinge(ag, 3); return h ? h[1] - 1 : 0; };
  /** 손님 a 가 문 앞에 왔으면 문을 열고 안으로 들인다. 다 들어갔으면 true. 문은 그 뒤 저절로 닫힌다(step) */
  function board(ag, a, h, dt) {
    const m = ag.motion, near = Math.hypot(a.x - a.st.x, a.z - a.st.z) < .5;
    if (h.in == null) { if (!near) return false; h.in = 0; }
    const t = taxis.get(ag) || { f: 0, hold: 0 }; taxis.set(ag, t); t.hold = .45; h.in += dt;
    if (h.in > .5 && !h.seat) { const al = self.hinge(ag, 3)?.[1] - .55, s = -ag.wid * .22; h.seat = 1; a.st.x = m[4] + m[7] * al + m[8] * s; a.st.z = m[6] + m[8] * al - m[7] * s; return false; }
    if (!h.seat || !near && h.in < 2.6) return false;
    m[2] = Math.max(m[2], 1.3); return true;
  }
  function step(dt) {
    for (const [ag, t] of taxis) {
      t.hold -= dt; const was = t.f, open = t.hold > 0 && ag.active; t.f = clamp(was + (open ? dt : -dt) / .5, 0, 1);
      const ok = door(ag, 3, t.f * t.f * (3 - 2 * t.f)), p = globalThis.__game?.st?.pos, m = ag.motion, d = p ? Math.hypot(p.x - m[4], p.z - m[6]) : 99;
      if (ok && d < 24 && (!was && t.f || was && !t.f)) globalThis.__koopSfx?.cue?.(t.f ? 'door_open' : 'door_close', .5 * (1 - d / 26));
      if (!t.f && !open) taxis.delete(ag);
    }
  }
  const self = { hit, drop, begin, cars, door, gone, wait, board, step, parts: null,
    /** 문 key 의 경첩 [왼쪽으로, 앞으로] (m). 없으면 null */
    hinge(ag, key) { const l = leafOf(ag, key); return l && [l.at[0], l.at[2]]; },
    /** 이 차의 자국. 빼앗아 타면 내 차로 옮겨 간다 */
    of: ag => { const l = cars.get(ag)?.list; return l?.length ? l.map(k => ({ ...k, s: null })) : undefined; },
    dispose() { for (const ag of [...cars.keys()]) drop(ag); } };
  return self;
}
