// 사람을 태우는 순찰차와 부른 택시 (번들 밖 모듈, custody.js와 called-taxi.js가 쓴다)
// 길거리 순찰차는 한 덩어리라 뒷문이 열리지 않고 안이 보이지 않는다. 연행하는 동안만 그 차를 감추고 같은 모양의 모는 차 모델(문 넷, 좌석)을
// 그 자리에 그린다. 차는 계속 교통이 몰고, 여기서는 그 자리(ag.motion)를 따라갈 뿐이다.
// 차 좌표: +z 앞, +x 왼쪽. 좌석: 0 운전석, 1 조수석, 2 왼쪽 뒤, 3 오른쪽 뒤.
//
//   const car = await openPatrol({ THREE, scene, g, ag, veil, id, paint });     null when the model is missing
//     id        the driven model to draw, default 'police_ev'.   paint   [r, g, b] of the street car's body, for models that come in several colours
//     car.swing(i, k)      door i (as the seats) 0 shut ~ 1 open
//     car.at(side, ahead) -> [x, z]      a spot beside the car, side > 0 its left
//     car.stand(i), car.handle(i)        [side, ahead] where somebody stands to get in, and to open that door
//     car.board(n, i, { drives, seated })  n { o, d } gets in from where they stand and stays seated. seated: already sits there
//     car.alight(i, height) -> { n, k } whoever sits there gets out to car.stand(i), the way back of board(); k 0: out, n is yours again. null: empty seat
//     car.sit(i, k, from) -> { x, y, z, yaw, seated }     the same way for the player's own body: k 0 standing ~ 1 seated
//     car.free()           it starts to drive: the drawn car glides from where it was parked onto the lane
//     car.roll(path)       drives the drawn car along [[x, z], ...] to where the street car now stands, then free(). car.rolling until it is there
//     car.step(dt)         call it once a frame, before the bodies are drawn
import { cabinOf, sitIn, createPanes } from '../carjack/occupants.js';
import { wheelRig } from '../app-ext/fleet-wheels.js';

const { sin, cos, atan2, hypot, min, max } = Math;
export const SIT = .3, LIFT = .09;                       // 좌석에서 발바닥 기준까지(carjack/occupants.js와 같은 값)
const WIDE = 1.12, GET_IN = 1.15, GLIDE = 2.4;           // 문이 열리는 각, 타는 데 걸리는 시간, 차로로 들어서는 시간
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, turn = (a, b) => atan2(sin(b - a), cos(b - a));

// 모는 차 모델은 문, 무늬, 경광등, 유리가 따로라 14번 그린다. 태우는 동안만 쓰는 차가 화면 예산을 먹지 않게 두 번으로 줄인다:
// 칠한 몸(문 포함) 하나와, 무늬와 유리와 켜진 등 하나. 문은 자기 정점 구간만 돌린다.
/** 메시들을 차 좌표의 한 형상으로. keys: 담을 속성, own(o, i) -> [r, g, b, a] | null 이 있으면 색을 바꿔 적는다. at: 메시마다 [첫 정점, 끝] */
export function joinMeshes(THREE, root, list, keys, own = null) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), e = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), first = list[0].geometry.attributes;
  const total = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0), geo = new THREE.BufferGeometry(), index = [], at = []; let n = 0;
  const out = Object.fromEntries(keys.map(k => { const z = k === 'color' && own ? 4 : first[k]?.itemSize || (k === 'uv' ? 2 : 3), T = k === 'color' && own ? Float32Array : k === 'position' || k === 'normal' || !first[k] ? Float32Array : first[k].array.constructor; return [k, new THREE.BufferAttribute(new T(total * z), z, T !== Float32Array && !!first[k]?.normalized)]; }));
  for (const o of list) {
    const g = o.geometry, A = g.attributes, c = A.position.count, ix = g.index; e.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(e);
    for (let i = 0; i < c; i++) {
      v.fromBufferAttribute(A.position, i).applyMatrix4(e); out.position.setXYZ(n + i, v.x, v.y, v.z);
      if (out.normal && A.normal) { v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); out.normal.setXYZ(n + i, v.x, v.y, v.z); }
      for (const k of keys) if (k !== 'position' && k !== 'normal') { const B = out[k], z = B.itemSize, q = k === 'color' && own?.(o, i); for (let j = 0; j < z; j++) B.array[(n + i) * z + j] = q ? q[j] : A[k] ? A[k].array[i * A[k].itemSize + j] : 0; }
    }
    for (let i = 0; i < (ix ? ix.count : c); i++) index.push(n + (ix ? ix.getX(i) : i)); at.push([n, n + c]); n += c;
  }
  for (const k of ['position', 'normal']) out[k]?.setUsage(THREE.DynamicDrawUsage); // 문이 돌 때 고쳐 쓴다: 쉬는 형상(lib/geometry-rest.js)이 되면 옛 자리로 되돌아간다
  for (const k of keys) geo.setAttribute(k, out[k]); geo.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(index), 1) : new THREE.BufferAttribute(new Uint16Array(index), 1));
  geo.computeBoundingSphere(); return { geo, at };
}
/** 형상의 한 구간을 세로축 둘레로 돌린다. rest: 닫힌 자리의 사본 { position, normal } */
export function turnRange(geo, rest, [a, b], [px, pz], angle) {
  const c = cos(angle), s = sin(angle);
  for (const k of ['position', 'normal']) {
    const R = rest[k], O = geo.attributes[k], x0 = k === 'position' ? px : 0, z0 = k === 'position' ? pz : 0;
    for (let i = a * 3; i < b * 3; i += 3) { const x = R[i] - x0, z = R[i + 2] - z0; O.array[i] = x0 + x * c + z * s; O.array[i + 2] = z0 - x * s + z * c; }
    O.addUpdateRange?.(a * 3, (b - a) * 3); O.needsUpdate = true;
  }
}
const GLASS = .42, RED = 2, BLUE = 3;                    // 색의 네 번째 값: 1 무늬, .42 유리(그만큼 어둡게), 2와 3 켜지는 등
export function decorMaterial(THREE, print, lit) {
  const m = new THREE.MeshStandardMaterial({ map: print?.material.map || null, roughness: .59, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.onBeforeCompile = s => {
    s.uniforms.uLit = lit;
    s.fragmentShader = s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, 'uniform vec2 uLit;\nvoid main() {')
      .replace('#include <map_fragment>', '#ifdef USE_MAP\nif (vColor.a > .9 && vColor.a < 1.5) diffuseColor *= texture2D(map, vMapUv);\n#endif')
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb; if (vColor.a < .9) { if (!gl_FrontFacing) discard; diffuseColor.a = vColor.a; }
if (vColor.a > 1.5) { if ((vColor.a < 2.5 ? uLit.x : uLit.y) < .5) discard; diffuseColor.a = 1.; } else if (diffuseColor.a < .16) discard; else if (vColor.a > .9) diffuseColor.a = 1.;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vColor.a < .9) roughnessFactor = .06;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vColor.a > 1.5) { totalEmissiveRadiance = diffuseColor.rgb; diffuseColor.rgb = vec3(0.); }');
  };
  m.customProgramCacheKey = () => 'patrol-decor'; return m;
}

const SILVER = [.584, .617, .651];                       // 굽은 차 모델의 차체 색 (교통의 은색과 같다)
/** 칠한 면(aCoat 1)만 거리에서 보이던 색으로 */
export function repaint(geo, to) {
  const c = geo.attributes.color, k = geo.attributes.aCoat; if (!c || !k) return;
  for (let i = 0; i < c.count; i++) if (k.getX(i) === 1) c.setXYZ(i, min(1, c.getX(i) / SILVER[0] * to[0]), min(1, c.getY(i) / SILVER[1] * to[1]), min(1, c.getZ(i) / SILVER[2] * to[2]));
}

export async function openPatrol({ THREE, scene, g, ag, veil, id = 'police_ev', paint = null, needed = () => true }) {
  await g.ensureFleet?.();
  if (!needed()) return null;
  let model = g.fleet?.model?.(id); const spec = g.fleet?.specs?.[id];
  for (let i = 0; i < 40 && model?.userData.ph; i++) { await new Promise(r => setTimeout(r, 250)); if (!needed()) return null; model = g.fleet.model(id); } // 처음 쓰는 차는 모델을 받는 동안 기다린다
  if (!model || model.userData.ph || !spec) return null;
  const cabin = cabinOf(id, model, spec); if (!cabin || !ag.active) return null;
  const doors = [0, 1, 2, 3].map(i => model.getObjectByName('door-' + i)), lamp = ['red', 'blue'].map(c => model.getObjectByName('patrol-' + c)).filter(Boolean), body = model.getObjectByName('body'); if (!body) return null;
  const prints = []; model.traverse(o => { if (o.name === 'patrol-print') prints.push(o); });
  // 몸과 문을 하나로: 바퀴 정점은 몸의 맨 앞 그대로라 바퀴가 도는 방식(fleet-wheels.js)도 그대로다
  const parts = [body, ...doors.filter(Boolean)], hinge = doors.map(d => d && [d.position.x, d.position.z]), whole = joinMeshes(THREE, model, parts, Object.keys(body.geometry.attributes)), trim = [...prints, ...lamp], trimOf = prints.map(o => doors.indexOf(o.parent)), lit = { value: new THREE.Vector2() };
  if (paint) repaint(whole.geo, paint);
  const tint = (o, i) => { const L = lamp.indexOf(o); if (L < 0) return [1, 1, 1, 1]; const c = o.geometry.attributes.color, q = o.material.color; return [(c?.getX(i) ?? 1) * q.r, (c?.getY(i) ?? 1) * q.g, (c?.getZ(i) ?? 1) * q.b, o.name === 'patrol-red' ? RED : BLUE]; };
  const base = trim.length ? joinMeshes(THREE, model, trim, ['position', 'normal', 'uv', 'color'], tint) : null; let decor = null, rest2 = null, pane = null, paneOf = [];
  for (const o of [...trim, ...doors]) o?.removeFromParent(); body.geometry = whole.geo;
  const mat = decorMaterial(THREE, prints[0], lit);
  // 유리는 occupants.js가 몇 프레임에 나눠 찾는다. 찾으면 무늬와 등에 붙여 한 메시로 다시 만든다
  function dress() {
    const next = panes.mesh || null; if (decor && next === pane) return; pane = next; if (pane) pane.visible = false;
    decor?.removeFromParent(); decor?.geometry.dispose(); const list = []; if (base) { const m = new THREE.Mesh(base.geo); m.userData.pane = true; model.add(m); list.push(m); } if (pane) list.push(pane); if (!list.length) return;
    const c = base?.geo.attributes.color, gl = pane?.material.color, j = joinMeshes(THREE, model, list, ['position', 'normal', 'uv', 'color'], (o, i) => o === pane ? [gl.r, gl.g, gl.b, GLASS] : [c.getX(i), c.getY(i), c.getZ(i), c.getW(i)]);
    if (base) list[0].removeFromParent(); decor = new THREE.Mesh(j.geo, mat); decor.name = 'patrol-trim'; decor.userData.pane = true; decor.raycast = () => {}; model.add(decor);
    paneOf = pane ? doorGlass(pane.geometry.attributes.position, j.at.at(-1)[0]) : [];
    rest2 = { position: j.geo.attributes.position.array.slice(), normal: j.geo.attributes.normal.array.slice() }; open.forEach((k, i) => k && swingTrim(i, k));
  }
  // 문에 달린 유리도 문과 같이 돈다: 모아 만든 유리에서 문마다 자기 삼각형들의 정점 구간을 모두 찾는다.
  // 한 문의 유리 사이에 앞뒤 유리와 다른 문의 유리가 끼어 있어, 처음부터 끝까지를 한 구간으로 잡으면 남의 유리까지 돈다
  function doorGlass(P, from) {
    const R = rest.position, coat = whole.geo.attributes.aCoat, ix = whole.geo.index.array, own = new Map(), out = []; if (!coat) return out;
    // 세 꼭짓점을 함께 견준다: 앞문과 뒷문의 유리는 가운데 기둥에서 꼭짓점 하나가 겹치기도 한다
    const key = (get, a, b, c) => [a, b, c].map(q => get(q).map(v => Math.round(v * 2e3)).join()).join(';'), inBody = q => [R[q * 3], R[q * 3 + 1], R[q * 3 + 2]], inPane = q => [P.getX(q), P.getY(q), P.getZ(q)];
    const doorOf = q => doors.findIndex(d => { const n = d ? parts.indexOf(d) : 0; return n > 0 && q >= whole.at[n][0] && q < whole.at[n][1]; });
    for (let t = 0; t < ix.length; t += 3) if (coat.getX(ix[t]) === 2) { const i = doorOf(ix[t]); if (i >= 0) own.set(key(inBody, ix[t], ix[t + 1], ix[t + 2]), i); }
    for (let q = 0; q < P.count; q += 3) {
      const i = own.get(key(inPane, q, q + 1, q + 2)); if (i == null) continue;
      const runs = out[i] ||= [], end = runs.at(-1); if (end?.[1] === from + q) end[1] += 3; else runs.push([from + q, from + q + 3]);
    }
    return out;
  }
  const swingTrim = (i, k) => {
    if (!decor) return; const a = -side(i) * WIDE * ease(k);
    if (base) trimOf.forEach((d, n) => d === i && turnRange(decor.geometry, rest2, base.at[n], hinge[i], a));
    for (const run of paneOf[i] || []) turnRange(decor.geometry, rest2, run, hinge[i], a);
  };
  const spin = wheelRig(model), rest = { position: whole.geo.attributes.position.array, normal: whole.geo.attributes.normal.array }, skin = body.geometry === whole.geo ? (rest.position = rest.position.slice(), rest.normal = rest.normal.slice(), whole.geo) : body.geometry, panes = createPanes(THREE), riders = [], open = [0, 0, 0, 0], v = new THREE.Vector3();
  model.name = 'patrol-ride'; model.traverse(o => { if (o === body) o.castShadow = o.receiveShadow = true; });
  const m = ag.motion, now = () => ({ x: m[4], y: m[5], z: m[6], p: (m[10] || 0) + (ag.bp || 0), yaw: m[9], r: ag.br || 0 });
  let park = now(), glide = -1, last = null, t = 0, way = null, pace = 0, bend = 0;
  const place = o => { model.position.set(o.x, o.y, o.z); model.rotation.set(o.p, o.yaw, o.r, 'YXZ'); model.updateMatrixWorld(true); };
  place(park); scene.add(model); veil(ag, true);
  const side = i => i % 2 ? -1 : 1, seat = i => model.localToWorld(v.set(cabin.seats[i][0], cabin.seats[i][1] + LIFT - SIT, cabin.seats[i][2]));
  const car = {
    model, cabin, ag, lights: true,
    get yaw() { return model.rotation.y; },
    at(s, ahead) { const y = model.rotation.y; return [model.position.x + sin(y) * ahead + cos(y) * s, model.position.z + cos(y) * ahead - sin(y) * s]; },
    stand: i => [side(i) * 1.55, i > 1 ? -.98 : .28], handle: i => [side(i) * 1.42, i > 1 ? -1.72 : -.42],
    swing(i, k) { open[i] = k; const n = parts.indexOf(doors[i]); if (n > 0) { turnRange(skin, rest, whole.at[n], hinge[i], -side(i) * WIDE * ease(k)); swingTrim(i, k); } },
    door: i => open[i],
    board(n, i, { drives = false, seated = false } = {}) { const r = { n, i, drives, k: +seated, from: n.o.position.clone(), rot: n.o.quaternion.clone() }; riders.push(r); return r; },
    alight(i, height) {
      const r = riders.find(q => q.i === i); if (!r || !r.n.d) return null;
      const [x, z] = car.at(...car.stand(i)), { n } = r; if (n.atWheel) n.d.acts?.stop('drive'); n.atWheel = n.seat = null;
      r.from = new THREE.Vector3(x, height(x, z, m[5]), z); r.rot = new THREE.Quaternion().setFromAxisAngle(v.set(0, 1, 0), model.rotation.y); r.k = 1; r.out = true; return r;
    },
    sit(i, k, from) {
      seat(i); const e = ease((k - .1) / .9), down = ease((k - .25) / .6), yaw = from.yaw + turn(from.yaw, model.rotation.y) * ease(k / .8);
      return { x: mix(from.x, v.x, e), y: mix(from.y, v.y, down), z: mix(from.z, v.z, e), yaw, seated: k > .32 };
    },
    get rolling() { return !!way || glide >= 0 && glide < 1; },
    roll(path) { way = [car.at(0, 0), ...path]; pace = 0; bend = 0; },
    free() { way = null; if (glide < 0) { glide = 0; park = { x: model.position.x, y: model.position.y, z: model.position.z, p: model.rotation.x, yaw: model.rotation.y, r: model.rotation.z }; } },
    step(dt) {
      t += dt;
      if (way) { // 길을 따라 천천히 몬다: 4 m 앞을 보고 꺾고, 다 와서는 차로에 맞춰 들어간다. 맴돌면 그만둔다
        const p = model.position, to = now(), left = hypot(to.x - p.x, to.z - p.z); while (way.length > 1 && hypot(way[0][0] - p.x, way[0][1] - p.z) < 4) way.shift();
        const yaw = model.rotation.y, err = turn(yaw, atan2(way[0][0] - p.x, way[0][1] - p.z)), want = left < 9 ? 2.5 : Math.abs(err) > .7 ? 2.4 : 5; bend += dt;
        pace += max(-5 * dt, min(2.5 * dt, want - pace)); const y2 = yaw + max(-1, min(1, err * 2)) * pace / 5.5 * dt, y = to.y + (p.y - to.y) * max(0, 1 - dt * 2);
        place({ x: p.x + sin(y2) * pace * dt, y, z: p.z + cos(y2) * pace * dt, p: to.p, yaw: y2, r: 0 }); spin?.(pace * dt, max(-.5, min(.5, err)));
        if (left < 5.5 || bend > 12) car.free();
      }
      if (glide >= 0) { // 서 있던 자리에서 차로로 미끄러지지 않고 굴러 들어간다: 방향도 같이 맞춘다
        const to = now(); glide = min(1, glide + dt / GLIDE); const k = ease(glide);
        place(k >= 1 ? to : { x: mix(park.x, to.x, k), y: mix(park.y, to.y, k), z: mix(park.z, to.z, k), p: mix(park.p, to.p, k), yaw: park.yaw + turn(park.yaw, to.yaw) * k, r: mix(park.r, to.r, k) });
        const gone = last ? hypot(model.position.x - last[0], model.position.z - last[1]) : 0; spin?.(gone < 3 ? gone : 0, max(-.5, min(.5, ag.sa || 0)));
      }
      last = [model.position.x, model.position.z];
      const on = car.lights && t * 3 % 1 < .5; lit.value.set(+!!(car.lights && on), +!!(car.lights && !on));
      panes.show(model, id); dress();
      for (const r of [...riders]) {
        const { n } = r; if (!n.d || n.closed) continue;
        r.k = r.out ? max(0, r.k - dt / GET_IN) : min(1, r.k + dt / GET_IN); const o = n.o; if (r.out && !r.k) riders.splice(riders.indexOf(r), 1);
        if (r.k < 1) {
          const from = { x: r.from.x, y: r.from.y, z: r.from.z, yaw: atan2(2 * (r.rot.w * r.rot.y), 1 - 2 * r.rot.y * r.rot.y) }, p = car.sit(r.i, r.k, from);
          o.position.set(p.x, p.y, p.z); o.quaternion.setFromAxisAngle(v.set(0, 1, 0), p.yaw);
          n.d.step(dt, 0, undefined, p.seated && n.d.acts ? { sit: true, st: { seatHeight: SIT }, gesture: 'none', yaw: 0 } : { gesture: 'none', yaw: p.yaw });
        } else if (sitIn(THREE, n, model, cabin, r.i, r.drives, dt) === false) o.visible = false;
      }
    },
    dispose() {
      panes.hide(); model.removeFromParent(); body.geometry.dispose(); whole.geo.dispose(); base?.geo.dispose(); decor?.geometry.dispose(); mat.dispose();
      if (ag.veil) veil(ag, false);
    },
  };
  car.step(0);
  return car;
}
