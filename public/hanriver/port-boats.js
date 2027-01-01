// 지역 항구에 매어 둔 어선과 여객선 (Vite 번들 밖 모듈, public/hanriver/han-water.js가 불러 같이 갱신한다)
// 데이터: public/data/port-boats.bin (scripts/bake-port-boats.mjs). 항구 자리와 물가 위치는 추정(estimated), 배 모양은 일반형 추정.
//   'PBOT' u32, u16 판, u8 플래그(1 추정), u8, u32 개수, 배마다 i32 x*10, i32 z*10, u8 방향(1/256 바퀴), u8 종류(0 어선, 1 여객선)
// 런타임 지형이 받아져 있고(streamer.hasTerrainAt) 선체 9점이 모두 바다 칸(coverAt 3)일 때만 그린다: 해안선 자료가 굽기 때와 달라도
//   땅 위에 배가 서지 않는다. 플레이어 둘레 어선 900 m 안 가까운 160척, 여객선 2.2 km 안 가까운 12척.
// 배 모양은 ../traffic-ext/boat-models.js. 가까운 배(어선 180 m 안 24척, 여객선 500 m 안 4척)는 일반형, 나머지는 난간과 비품을 뺀 같은 배.
//   화질이 중간 이상이면 더 가까운 배(어선 120 m 안 8척, 여객선 220 m 안 2척)를 디테일형(../traffic-ext/boat-details.js, 필요할 때 받음)으로 그린다.
// 45 m 안의 가장 가까운 어선 한 척은 조타실 안과 열린 문까지 있는 배(../traffic-ext/boat-cabins.js)로 바꿔 그려 걸어 들어갈 수 있다.
// 가장 가까운 여객선 한 척(75 m 안)도 안에 들어가 걸어 다닐 수 있다(../traffic-ext/coastal-ferry-cabin.js).
// Draw call: 어선 3, 여객선 3 (디테일형, 일반형, 원거리형 인스턴스, 보일 때만), 걸어 들어가는 어선 2 (배와 유리), 여객선은 유리 1 추가. 지오메트리는 처음 보일 때 만든다
// THREE here is src/three-ns.js (picked exports, no InstancedBufferAttribute): a BufferAttribute flagged as instanced is the same thing to the renderer
const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
import { berthed } from '../exhibits/taken.js';
import { cullToView } from '../props-ext/view-cull.js';
import { fishingBoat, coastalFerry } from '../traffic-ext/boat-models.js';
import { boatGeo, boatMaterial, fineOn, litAt } from '../traffic-ext/boat-geometry.js';
import { openBoat, glassMaterial } from '../traffic-ext/boat-cabins.js';
import { SHAPES, solidsOf } from '../traffic-ext/moving-solids.js';
import { wear } from '../traffic-ext/vehicle-wear.js';
import { shoreRound } from '../grounds/shore/real.js';
const { hypot, sin, cos, PI, floor } = Math;

export function createPortBoats({ THREE, scene, assetUrl }) {
  const api = { count: 0, shown: [0, 0], update() {}, dispose() {} };
  let disposed = false, D = null;
  fetch(assetUrl('data/port-boats.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => {
    if (disposed || !b || b.byteLength < 12) return; const v = new DataView(b); if (v.getUint32(0, true) !== 0x544f4250) return;
    const n = v.getUint32(8, true), x = new Float32Array(n), z = new Float32Array(n), yaw = new Float32Array(n), kind = new Uint8Array(n), grid = new Map();
    for (let i = 0; i < n; i++) {
      const o = 12 + i * 10; x[i] = v.getInt32(o, true) / 10; z[i] = v.getInt32(o + 4, true) / 10; yaw[i] = v.getUint8(o + 8) * PI / 128; kind[i] = v.getUint8(o + 9);
      if (!kind[i] && berthed(x[i], z[i])) continue; // a museum ship lies there
      const k = floor(x[i] / 1000) + ',' + floor(z[i] / 1000); (grid.get(k) || grid.set(k, []).get(k)).push(i);
    }
    D = { n, x, z, yaw, kind, grid }; api.count = n;
    if (globalThis.document) import('../harbours/runtime.js').then(m => { if (!disposed) api.harbours = harbours = m.createHarbours({ THREE, scene, boats: api }); }).catch(e => console.warn('[harbours]', e));
  }).catch(e => console.warn('[port-boats]', e));

  const CAP = [160, 12], RAD = [900, 2200], SIZE = [[5.75, 1.8], [23, 5.5]];
  const NEAR = [24, 4], NEAR_R = [180, 500], FINE = [8, 2], FINE_R = [120, 220], BUILD = [fishingBoat, coastalFerry], NAME = ['port-fishing-boats', 'port-ferries'];
  // 매어 둔 어선은 불을 끄고, 여객선은 밤에 창 불을 반쯤 켠다(추정)
  const mats = [boatMaterial(THREE), boatMaterial(THREE)], GLOW = [0, 0.5];
  let details = null, asked = false; // the detailed models, fetched when the first boat needs them
  // The full list remains available to other cameras. Each update
  // rewrites its entire active prefix, even after a skipped render.
  function publish(a, n) {
    if (!n) return;
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * a.itemSize);
    a.needsUpdate = true;
  }
  const views = [];
  const mk = (k, lod, cap) => {
    const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), mats[k], cap);
    m.name = NAME[k] + ['', '-far', '-fine'][lod]; m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = iba(THREE, new Float32Array(cap * 3).fill(1), 3);
    m.userData.build = () => {
      m.userData.build = null; m.geometry.dispose();
      m.geometry = boatGeo(THREE, lod === 2 ? details[['fishingBoat', 'coastalFerry'][k]]() : BUILD[k](lod));
      views.push(cullToView(scene, m, { moving: true }));
    };
    scene.add(m); return m;
  };
  const meshes = [0, 1].map(k => mk(k, 0, NEAR[k])), far = [0, 1].map(k => mk(k, 1, CAP[k])), fine = [0, 1].map(k => mk(k, 2, FINE[k]));
  // 걸어 들어갈 수 있는 한 척: 배와 유리
  const ROOM_R = 45, room = [mats[0], glassMaterial(THREE)].map((mat, k) => { const m = new THREE.InstancedMesh(new THREE.BufferGeometry(), mat, 1); m.name = ['port-boat-open', 'port-boat-glass'][k]; m.count = 0; m.frustumCulled = false; if (!k) m.instanceColor = iba(THREE, new Float32Array(3).fill(1), 3); scene.add(m); return m; });
  room[1].instanceMatrix = room[0].instanceMatrix;
  let roomD = Infinity;
  // 어선 선체 색 변화(흰색, 옅은 하늘색, 옅은 민트, 옅은 노랑)
  const TINT = [[1, 1, 1], [0.84, 0.92, 1], [0.86, 1, 0.92], [1, 0.97, 0.84]];
  // 선체 9점(가운데, 앞뒤 끝, 네 모서리, 양옆 가운데)이 받아진 지형의 바다 칸인가: 1 바다, -1 아님, 0 지형 안 받음
  const seaCheck = i => {
    const G = globalThis.__game, S = G?.streamer; if (!S?.hasTerrainAt || !G.coverAt) return 0;
    const [hl, hw] = SIZE[D.kind[i]], fx = sin(D.yaw[i]), fz = cos(D.yaw[i]);
    const piers = shoreRound(D.x[i], D.z[i], hl); // a mapped pier or breakwater there is real, the place of the boat is estimated
    for (const a of [0, hl, -hl]) for (const s of [0, hw, -hw]) {
      const px = D.x[i] + fx * a + fz * s, pz = D.z[i] + fz * a - fx * s;
      if (!S.hasTerrainAt(px, pz)) return 0;
      if (G.coverAt(px, pz) !== 3 || piers.any && piers.covers(px, pz)) return -1;
    }
    return 1;
  };
  // 가장 가까운 여객선 한 척은 문이 열리고 안에 들어갈 수 있는 모형(../traffic-ext/coastal-ferry-cabin.js)으로 바꾼다.
  // OPEN_LOAD m 안에서 만들기 시작해(작업 스레드) OPEN_R m 안에서 바꾸고, 충돌체도 벽과 바닥, 계단이 있는 것으로 바꾼다. Draw call: 그 배 1, 유리 1
  const OPEN_LOAD = 170, OPEN_R = 75, CABIN_GRACE = 30;
  const routes = new Map();
  api.route = (i, id) => { if (i >= 0) routes.set(i, id); };
  let releaseAt = 0, fitted;
  let cabin = null, cabinFor = null, retryAt = 0, openMesh = null, openGlass = null, openI = -1;
  const removeCabin = () => {
    for (const o of [openMesh, openGlass]) if (o) {
      scene.remove(o);
      o.dispose();
      o.geometry.dispose();
    }
    openMesh = openGlass = cabin = null;
    fitted = undefined;
    openI = -1;
  };
  const leaveFerries = () => {
    cabinFor?.controller?.abort();
    cabinFor = null;
    removeCabin();
    glassMat?.dispose();
    glassMat = null;
  };
  const openShip = (distance, hi, route) => {
    // Stop background work at once. Keep an existing cabin across short tile gaps.
    if (distance > RAD[1]) {
      if (cabinFor?.controller) {
        cabinFor.controller.abort();
        cabinFor = fitted ?? null;
      }
      if (cabin) {
        releaseAt ||= t0 + CABIN_GRACE;
        if (t0 >= releaseAt) leaveFerries();
      }
      return;
    }
    releaseAt = 0;
    if (distance < OPEN_LOAD && !disposed && t0 >= retryAt && (!cabinFor || cabinFor.route !== route || hi && !cabinFor.hi)) {
      cabinFor?.controller?.abort();
      const job = cabinFor = { hi, route, controller: new AbortController() };
      import('../traffic-ext/coastal-ferry-cabin.js').then(async m => {
        if (disposed || job !== cabinFor) return;
        const D = await m.loadCabin(hi, job.controller.signal, route);
        if (disposed || job !== cabinFor) return;
        job.controller = null;
        removeCabin();
        // 같은 인스턴스 재질을 써서 셰이더를 새로 만들지 않는다
        openMesh = new THREE.InstancedMesh(m.cabinGeo(THREE, D), mats[1], 1); openMesh.name = 'port-ferry-open';
        openMesh.instanceColor = iba(THREE, new Float32Array(3).fill(1), 3);
        glassMat ||= new THREE.MeshBasicMaterial({ color: 0x2b3a42, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
        openGlass = new THREE.InstancedMesh(m.glassGeo(THREE, D.glass), glassMat, 1); openGlass.name = 'port-ferry-glass'; openGlass.renderOrder = 2;
        openGlass.instanceMatrix = openMesh.instanceMatrix;
        for (const o of [openMesh, openGlass]) { o.frustumCulled = false; o.count = 0; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); }
        cabin = D.parts;
        fitted = job;
      }).catch(e => {
        if (disposed || job !== cabinFor) return;
        // Keep a working standard cabin if only the detail upgrade failed.
        cabinFor = fitted ?? null;
        retryAt = t0 + 30;
        console.warn('[port-ferry]', e);
      });
    }
  };
  let glassMat = null;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), Y = new THREE.Vector3(0, 1, 0), QR = new THREE.Quaternion(), E = new THREE.Euler();
  const sel = [[], []], nNear = [0, 0], nFine = [0, 0];
  let t0 = 0, lx = NaN, lz = NaN, tSel = 0, lastFine = -1;
  // 가까이 그린 배(NEAR)만 부딪히고 올라설 수 있다. 배 번호마다 선체 하나, 멀어지면 뺀다
  const bodies = new Map(), gone = new Set(), steered = new Map(); let harbours = null;
  api.update = (dt, P, tod) => {
    if (disposed || !D || !P) return;
    harbours?.update(dt, P, tod); // moves the ferries in service, and at sea the player with them
    t0 += dt; tSel -= dt;
    const select = tSel <= 0 || hypot(P.x - lx, P.z - lz) > 40;
    if (select) {
      tSel = 0.7; lx = P.x; lz = P.z;
      const cand = [[], []], gx = floor(P.x / 1000), gz = floor(P.z / 1000);
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
        const L = D.grid.get((gx + a) + ',' + (gz + b)); if (!L) continue;
        for (const i of L) {
          const k = D.kind[i], d = hypot(D.x[i] - P.x, D.z[i] - P.z); if (d > RAD[k]) continue;
          // 고를 때마다 다시 본다(빠른 이동 중 만든 거친 지형 타일이 나중에 상세 타일로 바뀐다), 반경 안 수백 척 x 9점이라 가볍다
          if (!gone.has(i) && (steered.has(i) || seaCheck(i) === 1)) cand[k].push([d, i]);
        }
      }
      for (let k = 0; k < 2; k++) { cand[k].sort((p, q) => p[0] - q[0]); if (!k) roomD = cand[0][0]?.[0] ?? Infinity; sel[k] = cand[k].slice(0, CAP[k]).map(c => c[1]); nNear[k] = cand[k].slice(0, NEAR[k]).filter(c => c[0] < NEAR_R[k]).length; nFine[k] = cand[k].slice(0, FINE[k]).filter(c => c[0] < FINE_R[k]).length; }
      api.shown = [sel[0].length, sel[1].length];
    }
    const hi = nFine[0] + nFine[1] > 0 && fineOn(scene);
    if (hi && !asked) { asked = true; import('../traffic-ext/boat-details.js').then(m => { details = m; }).catch(e => console.warn('[port-boats]', e)); }
    for (let k = 0; k < 2; k++) {
      const S = sel[k], near = nNear[k], solids = solidsOf(), top = hi && details ? nFine[k] : 0;
      // Only selection and switching the detailed models can reorder fishing boat colours.
      const repaint = !k && (select || top !== lastFine);
      if (!k) lastFine = top;
      const G = !k && roomD < ROOM_R + 20 ? openBoat(THREE, top ? details.fishingBoat : null, true) : null, o = G && roomD < ROOM_R ? 1 : 0; mats[k].userData.lit.value = litAt(tod) * GLOW[k];
      const d0 = k && S.length ? hypot(D.x[S[0]] - P.x, D.z[S[0]] - P.z) : 1e9;
      if (k) {
        const route = routes.get(S[0]);
        openShip(d0, hi, route);
        openI = cabin && fitted.route === route && d0 < OPEN_R ? S[0] : -1;
        for (const w of [openMesh, openGlass]) if (w) w.count = openI >= 0 ? 1 : 0;
      }
      for (let j = 0; j < S.length; j++) {
        const i = S[j], open = k === 1 && i === openI, a = Math.max(top, o), [m, q] = open ? [openMesh, 0] : j < o ? [room[0], 0] : j < a ? [fine[k], j - o] : j < near ? [meshes[k], j - a] : [far[k], j - near];
        // 잔물결에 살짝 흔들림(어선만 눈에 띄게)
        const ph = t0 * (k ? 0.5 : 1.1) + i * 1.7, roll = sin(ph) * (k ? 0.006 : 0.03), pitch = sin(ph * 0.7 + 1) * (k ? 0.004 : 0.015);
        Q.setFromAxisAngle(Y, D.yaw[i]).multiply(QR.setFromEuler(E.set(pitch, 0, roll)));
        V.set(D.x[i], sin(ph * 0.8) * (k ? 0.03 : 0.07) - wear().sunk('port-' + i), D.z[i]); M.compose(V, Q, Sc); m.setMatrixAt(q, M);
        if (open) { openMesh.instanceMatrix.needsUpdate = true; (j < top ? fine[1] : meshes[1]).setMatrixAt(j < top ? j : j - top, HIDE); }
        if (j < near && solids) {
          let b = bodies.get(i); const parts = open ? cabin : SHAPES[k ? 'coastalFerry' : 'fishingBoat'];
          if (b?.parts !== parts) { if (b) solids.remove(b); bodies.set(i, b = solids.add(parts, k ? 'coastalFerry' : 'fishingBoat', 'port-' + i)); }
          solids.move(b, V.x, V.y, V.z, sin(D.yaw[i]), cos(D.yaw[i]), -sin(pitch), sin(roll)); b.seen = t0;
        }
        if (repaint) { const T = TINT[i & 3]; m.instanceColor.setXYZ(q, T[0], T[1], T[2]); }
      }
      if (!k) {
        room[0].count = room[1].count = o;
        if (o) {
          room[0].geometry = G.boat; room[1].geometry = G.glass;
          room[0].instanceMatrix.needsUpdate = true;
          if (repaint) room[0].instanceColor.needsUpdate = true;
        }
      }
      const a = Math.max(top, o);
      for (const [m, n] of [[fine[k], a - o], [meshes[k], near - a], [far[k], S.length - near]]) {
        if (n) m.userData.build?.();
        m.count = n;
        publish(m.instanceMatrix, n);
        if (repaint) publish(m.instanceColor, n);
      }
    }
    for (const [i, b] of bodies) if (b.seen !== t0) { solidsOf()?.remove(b); bodies.delete(i); }
  };
  // 직접 모는 어선(app-ext/fleet-boat.js): 가까운 어선을 찾고, 타고 나가면 그 자리를 비운다
  api.near = (x, z, r) => {
    let best = null;
    for (let j = 0; j < nNear[0]; j++) { const i = sel[0][j], d = hypot(D.x[i] - x, D.z[i] - z); if (d < r && d < (best?.d ?? 1e9) && !gone.has(i) && wear().pace('port-' + i)) best = { i, d, x: D.x[i], z: D.z[i], yaw: D.yaw[i], tint: TINT[i & 3] }; }
    return best;
  };
  /** 가까운 순서의 어선 자리(그려지지 않은 먼 곳도): [{ i, d, x, z, yaw }] */
  // The fishing job asks for one usable berth every two seconds, or a
  // short list for landing. Keep only those indices, with file order as tie-break.
  api.nearest = (x, z, n = 1, accept = null) => {
    const out = [];
    if (!D || !(n >= 1)) return out;
    n = Math.floor(n);
    // 승선할 수 없는 난파선만 이번 검색에서 뺀다. 대체선이 오면 다음 검색부터 다시 보인다.
    let blocked = gone;
    for (const r of wear().recs.values()) {
      if (!r.wrecked || !r.boat || typeof r.id !== 'string' || !r.id.startsWith('port-')) continue;
      if (blocked === gone) blocked = new Set(gone);
      blocked.add(Number(r.id.slice(5)));
    }
    let cutoff = Infinity;
    for (let i = 0; i < D.n; i++) {
      if (D.kind[i]) continue;
      const u = D.x[i], v = D.z[i], dx = u - x, dz = v - z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= cutoff || blocked.has(i) || (accept && !accept(u, v))) continue;
      if (n > 32) {
        out.push({ i, d: d2 });
        continue;
      }
      let at = out.length;
      if (at < n) out.push({}); // reuse the last record when the list is full
      else at--;
      const entry = out[at];
      while (at && out[at - 1].d > d2) {
        out[at] = out[at - 1];
        at--;
      }
      entry.i = i;
      entry.d = d2;
      out[at] = entry;
      if (out.length === n) cutoff = out[n - 1].d;
    }
    if (n > 32) {
      out.sort((a, b) => a.d - b.d);
      if (out.length > n) out.length = n;
    }
    for (const b of out) {
      b.x = D.x[b.i];
      b.z = D.z[b.i];
      b.yaw = D.yaw[b.i];
      b.d = hypot(b.x - x, b.z - z);
    }
    return out;
  };
  api.moored = (x, z, r) => { const R = r * r; for (const k of sel) for (const i of k) if ((D.x[i] - x) ** 2 + (D.z[i] - z) ** 2 < R) return true; return false; };
  api.take = i => { gone.add(i); tSel = 0; const b = bodies.get(i); if (b) { solidsOf()?.remove(b); bodies.delete(i); } };
  api.free = i => { gone.delete(i); tSel = 0; };
  // 여객 항구(../harbours/runtime.js): 정기선 자리의 배를 움직이고(null이면 제자리로), 부두와 뱃길을 막는 배를 치운다. 그리기와 충돌은 여기 그대로다
  api.find = (x, z) => { for (let i = 0; i < D.n; i++) if (D.kind[i] && hypot(D.x[i] - x, D.z[i] - z) < 1) return i; return -1; };
  api.steer = (i, p) => {
    const h = steered.get(i); if (!p) { if (h) { [D.x[i], D.z[i], D.yaw[i]] = h; steered.delete(i); tSel = 0; } return; }
    if (!h) { steered.set(i, [D.x[i], D.z[i], D.yaw[i]]); tSel = 0; } D.x[i] = p.x; D.z[i] = p.z; D.yaw[i] = p.yaw;
  };
  api.sailing = () => [...steered.keys()].map(i => ({ id: 'port-' + i, x: D.x[i], y: 0, z: D.z[i] })); // 정기선(소리: app-ext/scene-movers.js)
  // The kilometre grid stores moorings. Moving ferries can be elsewhere,
  // so check them separately and never take a boat twice.
  api.clear = (hit, keep = [], bounds) => {
    const out = [];
    function check(i) {
      if (gone.has(i) || keep.includes(i)) return;
      const x = D.x[i], z = D.z[i];
      if (bounds && (x < bounds.x0 || x > bounds.x1 || z < bounds.z0 || z > bounds.z1)) return;
      if (hit(x, z)) { api.take(i); out.push(i); }
    }
    if (!bounds) {
      for (let i = 0; i < D.n; i++) check(i);
      return out;
    }
    for (let gx = floor(bounds.x0 / 1000); gx <= floor(bounds.x1 / 1000); gx++) {
      for (let gz = floor(bounds.z0 / 1000); gz <= floor(bounds.z1 / 1000); gz++) {
        const ids = D.grid.get(gx + ',' + gz);
        if (ids) for (const i of ids) if (!steered.has(i)) check(i);
      }
    }
    for (const i of steered.keys()) check(i);
    return out.sort((a, b) => a - b);
  };
  api.meshes = [...meshes, ...far, ...fine, ...room];
  api.open = () => ({ i: openI, meshes: [openMesh, openGlass], body: bodies.get(openI) });
  api.dispose = () => {
    if (disposed) return;
    disposed = true;
    harbours?.dispose();
    leaveFerries();
    for (const b of bodies.values()) solidsOf()?.remove(b);
    bodies.clear();
    for (const view of views) view.dispose();
    for (const m of api.meshes) { scene.remove(m); m.dispose(); m.geometry.dispose(); }
    mats.forEach(m => m.dispose());
    room[1].material.dispose();
    if (globalThis.__game?.portBoats === api) delete globalThis.__game.portBoats;
  };
  if (globalThis.__game) globalThis.__game.portBoats = api;
  return api;
}
