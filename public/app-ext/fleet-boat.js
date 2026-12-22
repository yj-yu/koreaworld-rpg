// 직접 모는 연안 어선(fleet.js 가 부른다): 항구에 매어 둔 배에 올라타 바다와 강을 다닌다.
// 물 위인지는 지형의 물 칸(coverAt 3)으로, 암초와 작은 바위섬은 public/data/sea-rocks.bin(지도 외곽선, scripts/bake-sea-rocks.py)으로 본다.
// 선체 둘레 자리마다 얕은 곳, 건물과 다리 기둥, 다른 배를 살피고 부딪힌 자리의 팔 길이로 배를 돌린다(평면 강체).
// 단순화: 수심 자료가 없어 물 칸은 모두 충분히 깊고 암초는 모두 얕다고 본다. 파도는 겉모습만 흔든다.
import { fishingBoat } from '../traffic-ext/boat-models.js';
import { boatGeo, boatMaterial, fineOn, litAt } from '../traffic-ext/boat-geometry.js';
import { SHAPES, solidsOf } from '../traffic-ext/moving-solids.js';

const { abs, min, max, hypot, sin, cos, exp, ceil, floor, PI } = Math;
export const BOAT_ID = 'fishing_boat';
// 연안 복합 어선 약 5톤급 어림(추정): 최고 약 21노트, 힘껏 27노트. 길이와 폭은 모형 치수
export const BOAT_SPEC = Object.freeze({ id: BOAT_ID, name: '연안 어선', length: 11.4, width: 3.56, height: 3.1, body: 3.56, seats: 6, mass: 7, kind: 'boat', maxSpeed: 11, boostSpeed: 14, accel: 1.6, brake: 2.2, steer: .34, icon: '🚤', desc: '항구에 매어 둔 연안 어선' });
// 경유 연료통 L, 순항할 때 시간당 L(추정). 시동만 켜 두면 idle
export const BOAT_FUEL = { tank: 600, Lh: 75, idle: .06 };
export const boatUse = (dt, k = 1) => BOAT_FUEL.Lh / 3600 * dt * k;
const REVERSE = -2.5, CELL = 500;
// 선체 둘레 [옆, 앞]
export const RIM = [[0, 5.5], [1.1, 4.1], [-1.1, 4.1], [1.6, 2.7], [-1.6, 2.7], [1.78, .8], [-1.78, .8], [1.75, -2.2], [-1.75, -2.2], [1.7, -5.6], [-1.7, -5.6], [0, -5.6]];

/** sea-rocks.bin 을 읽어 { list, at(x, z) } 로: at 은 그 자리를 덮은 암초 또는 null */
export function readRocks(buf) {
  const v = new DataView(buf); if (v.byteLength < 12 || v.getUint32(0, true) !== 0x4b434f52) return null;
  const list = [], grid = new Map(), key = (i, j) => i * 65536 + j;
  for (let n = v.getUint32(8, true), o = 12; n--;) {
    const r = { x: v.getInt32(o, true) / 10, z: v.getInt32(o + 4, true) / 10, kind: v.getUint8(o + 8), pts: [], r: 0 }, m = v.getUint8(o + 9);
    o += 10;
    for (let k = 0; k < m; k++, o += 4) { const p = [v.getInt16(o, true) / 4, v.getInt16(o + 2, true) / 4]; r.pts.push(p); r.r = max(r.r, hypot(...p)); }
    list.push(r);
    for (let i = floor((r.x - r.r) / CELL); i <= floor((r.x + r.r) / CELL); i++) for (let j = floor((r.z - r.r) / CELL); j <= floor((r.z + r.r) / CELL); j++) { const k = key(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(r); }
  }
  const inside = (r, x, z) => {
    x -= r.x; z -= r.z; if (hypot(x, z) > r.r) return false;
    let c = false; const P = r.pts;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
    return c;
  };
  return { list, inside, at: (x, z) => grid.get(key(floor(x / CELL), floor(z / CELL)))?.find(r => inside(r, x, z)) || null };
}

export function createBoats({ THREE, scene, coll, st, heightAt, tell }) {
  let rocks = null, asked = false, body = null, mesh = null, drawnX = NaN, drawnZ = NaN, out = {}, fine = null, wantFine = false;
  const G = () => globalThis.__game, cover = (x, z) => G()?.coverAt?.(x, z);
  function load() {
    if (asked) return; asked = true;
    const base = globalThis.document?.baseURI, url = base ? new URL('data/sea-rocks.bin', base).href : 'data/sea-rocks.bin';
    fetch(url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status)))).then(b => { rocks = readRocks(b); }).catch(e => { asked = false; console.warn('[sea-rocks]', e); });
  }
  /** 배가 떠 있을 수 없는 곳인가: 'land' | 'rock' | null. 물 칸이어도 물가 비탈이 수면(level)보다 솟았으면 뭍이다 */
  let level = Infinity;
  const shallow = (x, z) => (cover(x, z) !== 3 || heightAt(x, z) > level + .45 ? 'land' : rocks?.at(x, z) ? 'rock' : null);
  // 배 둘레에서 가장 낮은 물 높이
  function waterAt(c) { let w = heightAt(c.pos.x, c.pos.z); for (const p of RIM) { const [ax, az] = rim(c, p), x = c.pos.x + ax, z = c.pos.z + az; if (cover(x, z) === 3) w = min(w, heightAt(x, z)); } return level = w; }
  // 얕은 곳에서 물 쪽으로 가는 방향
  function away(x, z) {
    let nx = 0, nz = 0;
    for (const r of [4, 9, 18]) { for (let k = 0; k < 16; k++) { const a = k * PI / 8, s = sin(a), c = cos(a); if (!shallow(x + s * r, z + c * r)) { nx += s; nz += c; } } if (hypot(nx, nz) > .5) break; }
    const l = hypot(nx, nz); return l > .01 ? [nx / l, nz / l] : null;
  }
  const rim = (c, p, yaw = c.yaw) => { const fx = -sin(yaw), fz = -cos(yaw); return [p[1] * fx - p[0] * fz, p[1] * fz + p[0] * fx]; };

  function model() {
    const root = new THREE.Group(), mat = boatMaterial(THREE), hull = new THREE.Mesh(boatGeo(THREE, fishingBoat(0)), mat);
    hull.name = 'boat-hull'; hull.castShadow = hull.receiveShadow = true; root.add(hull); root.name = BOAT_ID; root.userData.fleetId = BOAT_ID;
    root.userData.level = (hi, tod) => {
      mat.userData.lit.value = litAt(tod) * .7;
      if (hi && !fine && !wantFine) { wantFine = true; import('../traffic-ext/boat-details.js').then(m => { fine = m.fishingBoat; }).catch(e => console.warn('[boat]', e)); }
      if (hi && fine && !root.userData.fine) { root.userData.fine = true; hull.geometry.dispose(); hull.geometry = boatGeo(THREE, fine()); }
    };
    return root;
  }

  /** dt 초 동안 몬다. axes 는 [앞뒤, 옆, 부스트]. c.pos, yaw, speed, kickX, kickZ, spin 을 고친다 */
  function step(c, dt, [fb, side, boost], brake) {
    load(); waterAt(c);
    const dry = c.fuel <= 0, pw = dry || c.wrecked ? 0 : (c.hp ?? 100) < 30 ? .62 : 1, go = pw ? fb : 0;
    const top = (boost ? BOAT_SPEC.boostSpeed : BOAT_SPEC.maxSpeed) * pw;
    if (go > 0) c.speed += (c.speed < top ? BOAT_SPEC.accel * (boost ? 1.5 : 1) * (1 - .7 * max(0, c.speed) / top) : -1) * go * dt;
    else if (go < 0) c.speed = max(REVERSE, c.speed - (c.speed > 0 ? BOAT_SPEC.brake : .8) * -go * dt);
    if (go <= 0) c.speed *= exp(-(brake ? .5 : .22) * dt); // 물의 저항: 배는 바로 서지 않는다
    if (!go && abs(c.speed) < .05) c.speed = 0;
    // 키는 물살을 받아야 듣는다. 앞으로 밀 때는 프로펠러 물살로 느려도 조금 돈다
    const bite = min(1, abs(c.speed) / 4 + (go > 0 ? .3 : 0)) * (c.speed < -.1 ? -1 : 1);
    c.steer = (c.steer || 0) + (-side * BOAT_SPEC.steer - (c.steer || 0)) * min(1, dt * 2.2);
    const turn = c.steer * bite;
    // 돌 때 배는 원래 가던 쪽으로 미끄러진다
    let fx = -sin(c.yaw), fz = -cos(c.yaw), vx = fx * c.speed + (c.kickX || 0), vz = fz * c.speed + (c.kickZ || 0), spin = c.spin || 0, best = null;
    const n = min(24, max(1, ceil((hypot(vx, vz) + abs(spin) * 6) * dt / .4))), h = dt / n, k2 = 11;
    const own = body?.on; if (own) body.on = false;
    // 부딪힌 자리(배 가운데에서 ax, az)의 속도를 바깥 방향(nx, nz)으로 막고 팔 길이만큼 돌린다
    function hitAt(ax, az, nx, nz, what) {
      const arm = az * nx - ax * nz, closing = -(vx * nx + vz * nz + (spin + turn) * arm); if (closing <= 0) return;
      const push = (closing > 1 ? 1.15 : 1) * closing / (1 + arm * arm / k2);
      vx += nx * push; vz += nz * push; spin = max(-1.5, min(1.5, spin + push * arm / k2));
      if (!best || closing > best.closing) best = { closing, nx, nz, what };
    }
    for (let i = 0; i < n; i++) {
      const ox = c.pos.x, oz = c.pos.z, oy = c.yaw;
      c.pos.x += vx * h; c.pos.z += vz * h; c.yaw += (turn + spin) * h;
      // 새로 얕은 곳에 닿은 자리와, 처음부터 얹혀 있던 자리(물 쪽으로 밀어 준다)
      const touch = [];
      for (const p of RIM) {
        const [ax, az] = rim(c, p), bad = shallow(c.pos.x + ax, c.pos.z + az); if (!bad) continue;
        const [bx, bz] = rim(c, p, oy);
        if (!shallow(ox + bx, oz + bz)) { touch.push([p, bad]); continue; }
        const w = away(c.pos.x + ax, c.pos.z + az); if (w) { c.pos.x += w[0] * 2 * h; c.pos.z += w[1] * 2 * h; }
      }
      if (touch.length) {
        const ny = c.yaw; c.pos.x = ox; c.pos.z = oz; c.yaw = oy;
        for (const [p, bad] of touch) {
          const [ax, az] = rim(c, p), px = vx + (spin + turn) * az, pz = vz - (spin + turn) * ax, l = hypot(px, pz) || 1;
          let w = away(ox + ax + px * h, oz + az + pz * h);
          if (!w || w[0] * px + w[1] * pz > -.05 * l) w = [-px / l, -pz / l]; // 좁은 틈에서는 오던 쪽으로 되민다
          hitAt(ax, az, w[0], w[1], bad);
        }
        // 미끄러지기: 고친 속도로 옮겨 보고, 안 되면 옮기지 않고 돌기만, 그것도 안 되면 그대로 둔다
        const fits = (x, z, y) => RIM.every(p => { const [ax, az] = rim(c, p, y), [bx, bz] = rim(c, p, oy); return !shallow(x + ax, z + az) || shallow(ox + bx, oz + bz); });
        if (fits(ox + vx * h, oz + vz * h, oy)) { c.pos.x = ox + vx * h; c.pos.z = oz + vz * h; } else if (fits(ox, oz, ny)) c.yaw = ny;
      }
      for (const p of RIM) {
        const [ax, az] = rim(c, p), x = c.pos.x + ax, z = c.pos.z + az, q = { x, z }, hit = coll?.push?.(q, .3, c.pos.y + .7); if (!hit) continue;
        const dx = q.x - x, dz = q.z - z; if (hypot(dx, dz) > 4) { c.pos.x = ox; c.pos.z = oz; c.yaw = oy; } else { c.pos.x += dx; c.pos.z += dz; }
        hitAt(ax, az, hit.nx, hit.nz, 'wall');
      }
    }
    if (own) body.on = true;
    fx = -sin(c.yaw); fz = -cos(c.yaw);
    c.speed = vx * fx + vz * fz; const keep = exp(-1.3 * dt);
    c.kickX = (vx - fx * c.speed) * keep; c.kickZ = (vz - fz * c.speed) * keep; c.spin = abs(spin) < .005 ? 0 : spin * exp(-1.8 * dt);
    c.boosting = !!(boost && go > 0); c.burn = dry ? 0 : go ? BOAT_FUEL.idle + (boost ? 1.7 : 1) * abs(go) * (.35 + .65 * min(1, abs(c.speed) / BOAT_SPEC.maxSpeed)) : BOAT_FUEL.idle;
    // 배는 나무나 쇠보다 물에 약하지 않지만 7톤이 단단한 바위에 서면 크게 다친다: 세기는 추정
    // 한 번 부딪혀 여러 자리가 잇달아 닿는 동안(0.8초)은 가장 센 한 번만 친다
    c.hitFor = max(0, (c.hitFor || 0) - dt); if (!c.hitFor) c.hitMax = 0;
    const hurt = best && best.closing > 1.2 ? (best.closing - 1) * (best.what === 'wall' ? 4 : 6) : 0;
    if (hurt > (c.hitMax || 0)) { const first = !c.hitMax; c.onHit?.(first ? best.closing : 0, -best.nx, -best.nz, hurt - (c.hitMax || 0)); c.hitMax = hurt; c.hitFor = .8; if (first && best.closing > 2) tell?.(best.what); }
    return best;
  }

  /** 물 위의 높이와 흔들림을 넣는다. 부서진 배는 가라앉는다 */
  function float(c, root, t, dt) {
    const w = waterAt(c);
    c.sunk = c.wrecked ? min(9, (c.sunk || 0) + dt * .45) : 0;
    c.pos.y = w - c.sunk;
    const v = max(0, c.speed) / BOAT_SPEC.maxSpeed, bob = .06 + v * .05;
    root.position.set(c.pos.x, c.pos.y + sin(t * .9) * bob, c.pos.z);
    root.rotation.set(0, 0, 0); root.rotateY(c.yaw);
    root.rotateX(sin(t * .75 + 1) * .015 + min(.07, v * .055) + min(.5, c.sunk * .12)); root.rotateZ(sin(t * 1.1) * .03 - (c.steer || 0) * v * .35 + min(.35, c.sunk * .08));
  }

  /** 세워 둔 배의 갑판에 설 수 있게 한다. 몰 때는 끈다 */
  function solid(c, on) {
    const S = solidsOf(coll); if (!S) return;
    if (!on || c.wrecked) { if (body) { S.remove(body); body = null; } return; }
    body ||= S.add(SHAPES.fishingBoat); S.move(body, c.pos.x, c.pos.y, c.pos.z, -sin(c.yaw), -cos(c.yaw));
  }
  /** 내릴 자리: 선체에서 가까운 뭍이나 부두, 없으면 갑판. 가라앉는 배에서는 옆 물로 */
  function stepOff(c, pos, surfaceAt) {
    waterAt(c);
    if (!c.wrecked) for (const off of [1.2, 2.4, 3.6]) for (const p of [[1.78, 0], [-1.78, 0], [1.78, -4], [-1.78, -4], [0, 5.6], [0, -5.7]]) {
      const l = hypot(...p), side = p[0] ? [p[0] + Math.sign(p[0]) * off, p[1]] : [0, p[1] + Math.sign(p[1]) * off], [ax, az] = rim(c, side), x = c.pos.x + ax, z = c.pos.z + az;
      if (l && shallow(x, z) !== 'land') continue;
      const y = surfaceAt(x, z, c.pos.y + 3); if (y - c.pos.y > 3) continue;
      pos.set(x, y, z); coll?.push?.(pos, .4, y + .5); return 'land';
    }
    const [ax, az] = rim(c, c.wrecked ? [3.4, 0] : [0, 2.6]);
    pos.set(c.pos.x + ax, c.pos.y + (c.wrecked ? c.sunk || 0 : SHAPES.fishingBoat[0].top), c.pos.z + az); return c.wrecked ? 'water' : 'deck';
  }

  // 암초 그리기: 가까운 외곽선마다 물 위로 조금 드러난 바위를 놓는다. 바위 모양과 드러난 높이는 추정
  const CAP = 260, SEE = 1400;
  function show(P, on) {
    if (!on || !rocks) { if (mesh) mesh.visible = false; return; }
    if (mesh && hypot(P.x - drawnX, P.z - drawnZ) < 150) { mesh.visible = mesh.count > 0; return; }
    if (!mesh) {
      mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ color: 0x4b4a45, roughness: .95, flatShading: true }), CAP);
      Object.assign(mesh, { name: 'sea-rocks', frustumCulled: false }); scene.add(mesh);
    }
    drawnX = P.x; drawnZ = P.z; let n = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const near = rocks.list.map(r => [hypot(r.x - P.x, r.z - P.z) - r.r, r]).filter(e => e[0] < SEE).sort((a, b) => a[0] - b[0]);
    for (const [, r] of near) {
      let seed = (abs(r.x * 7 + r.z * 13) % 9973) + 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, want = min(24, 2 + ceil(r.r / 6));
      for (let k = 0, got = 0; k < want * 5 && got < want && n < CAP; k++) {
        const x = r.x + (rnd() * 2 - 1) * r.r, z = r.z + (rnd() * 2 - 1) * r.r;
        if (!rocks.inside(r, x, z) || cover(x, z) !== 3) continue;
        const s = min(5, .9 + r.r * .12) * (.6 + rnd() * .8), hgt = s * (r.kind === 2 ? .75 : .32);
        mesh.setMatrixAt(n++, M.compose(V.set(x, heightAt(x, z) - hgt * .25, z), Q.setFromAxisAngle(Y, rnd() * 6.28), S.set(s, hgt, s * (.6 + rnd() * .5)))); got++;
      }
      if (n >= CAP) break;
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.visible = n > 0;
  }
  return {
    model, step, float, solid, stepOff, show, shallow, load,
    level: root => root?.userData.level?.(fineOn(scene), G()?.env?.tod),
    get rocks() { return rocks; }, set rocks(r) { rocks = r; asked = true; },
    dispose() { solid({}, false); if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } },
  };
}
