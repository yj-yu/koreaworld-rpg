// 가까운 시민은 플레이어와 같은 아바타를 쓴다. 한 번에 한 몸만 만들고, 도착 전에는 인스턴스가 계속 보인다.
// 실내에서는 손님과 직원 모두 같은 골격을 쓴다. 가까운 얼굴만 고해상도 텍스처로 바꾼다.
import { citizenAvatar } from './citizen-avatar.js';
import { batchOutfit } from '../avatar/outfit-batch.js';
import { longSleeve, masked, beanieOf, scarfOf, PAD, PUFF } from './walk-style.js';
import { plainView } from '../lib/plain-view.js';
import { TIGHTS } from '../avatar/look.js';

export function createNearAvatars({ scene, low, THREE, slots, camera }) {
  const cache = new Map(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const view = camera && new THREE.Frustum(), vp = camera && new THREE.Matrix4();
  const bounds = camera && new THREE.Sphere(new THREE.Vector3(), 1.4);
  const inView = a => {
    bounds.center.set(a.x, a._gy + .9, a.z);
    return view.intersectsSphere(bounds);
  };
  // Hold two recently seen faces for quick turns, not a private MSAA buffer per guest.
  const faces = new Set();
  let faceCap;
  const reuse = () => faces.size >= faceCap ? retireFace() : null;
  function retireFace() {
    const e = faces.values().next().value;
    faces.delete(e);
    return e.d.releaseFace();
  }
  // The largest shop seats 40, with additional staff and arriving parties.
  const scores = new Float64Array(64), chosen = new Array(scores.length).fill(null);
  function indexOfUid(uid) {
    for (let i = 0; i < chosen.length && chosen[i]; i++) if (chosen[i].npc.uuid === uid) return i;
    return -1;
  }
  let building = false, off = false, t = 0, retry = 0;
  const ok = a => a.npc?.uuid && !a.ab && (!a.sit || a.st?.seatHeight > 0) && !(a.kdT > 0)
    && !(a.st && !(a.wt > 0)) && Number.isFinite(a._gy);
  function release(e) {
    if (e.a) { e.a._av = 0; e.a = null; }
    if (!e.d) return;
    const o = e.d.obj;
    o.visible = false;
    // Invisible children still get a full bone traversal during scene.updateMatrixWorld.
    // Keep the rig in the cache, outside both scenes, until it is drawn again.
    o.removeFromParent();
    if (e.layer != null) { o.traverse(n => n.layers.disable(e.layer)); e.layer = null; }
  }
  function drop(uid) {
    const e = cache.get(uid);
    if (!e) return;
    release(e);
    faces.delete(e);
    e.d?.dispose();
    cache.delete(uid);
  }
  // 디테일 버전은 저화질이 아닐 때 8 m 안쪽의 가장 가까운 몇 명에게만 쓴다. 두 버전의 겉면은 많아야 몇 밀리미터 달라서
  //   그 밖에서는 한 픽셀이 안 된다. 멀어진 사람은 다시 만들지 않고 그대로 둔다. 그보다 먼 시민은 거리 군중 모델(멀리 버전)이다
  const DETAIL = 8;
  async function build(a, lite) {
    building = true;
    const uid = a.npc.uuid, e = { d: null, lite, at: t, a: null, profile: a.avatar, carry: a.carry };
    cache.set(uid, e);
    const stillNeeded = () => !off && cache.get(uid) === e && indexOfUid(uid) >= 0;
    try {
      const g = globalThis.__game, mgr = g?.avatar?.makeDouble ? g.avatar : await g?.ensureAvatar?.();
      // The player may have left while the avatar module was loading.
      if (!stillNeeded()) return;
      if (!mgr?.makeDouble) throw new Error('no avatar');
      // 겨울에는 반팔 윗옷 위에 긴소매 (군중과 같은 해시, walk-style.js longSleeve)
      const av = a.avatar ?? citizenAvatar(a.npc, a.arch, a.hs0, a.hM);
      const opts = e.opts = { sleeve: longSleeve(a.lk), pad: av.trim === 'puffer' ? PUFF : PAD, tights: PAD.value >= .022 ? TIGHTS : null, mask: masked(a.lk) ? '#eef0f1' : null, hat: beanieOf(a.lk), scarf: low ? null : scarfOf(a.lk), stillNeeded, carry: a.carry, batchOutfit, deferFace: !!camera, lite };
      const d = await mgr.makeDouble(av, opts);
      if (!d) return;
      if (!stillNeeded()) { d.dispose(); return; }
      // dressInst가 이미 키, 체형 너비와 발바닥 높이를 맞췄다. 등방 배율로 다시 덮지 않는다.
      e.d = d;
      e.foot = d.obj.position.y;
      d.obj.visible = false;
      d.obj.name = 'npc-avatar';
      scene.add(d.obj);
    } catch {
      // A late failure at the previous location must not stall this one.
      if (stillNeeded()) retry = t + 2;
      if (cache.get(uid) === e) drop(uid);
    } finally {
      if (!e.d && cache.get(uid) === e) cache.delete(uid);
      building = false;
    }
  }

  // 가까워진 사람: 일반 버전을 보여 주는 동안 디테일 버전을 만들어 한 번에 바꾼다. 걸음은 시민의 위상을 따라 이어진다
  async function refine(a, e) {
    building = true; e.lite = false;
    const uid = a.npc.uuid, stillNeeded = () => !off && cache.get(uid) === e && !!e.a;
    try {
      const d = await globalThis.__game.avatar.makeDouble(e.d.profile, { ...e.opts, stillNeeded, lite: false });
      if (!d || !stillNeeded()) { d?.dispose(); e.lite = true; return; }
      const old = e.d; faces.delete(e);
      d.obj.visible = false; d.obj.name = 'npc-avatar';
      old.obj.removeFromParent(); old.dispose();
      e.d = d; e.foot = d.obj.position.y; e.layer = null;
    } catch { retry = t + 2; /* 못 받으면 일반 버전을 계속 쓴다 */ } finally { building = false; }
  }

  function step(dt, all, px, pz, selected, lowNow = low, speaker, streetLimit = false) {
    if (off) return;
    t += dt;
    const plain = lowNow || plainView();
    const indoor = !streetLimit && !!all[0]?.guestScene, full = lowNow ? 1 : 6, range = lowNow ? 10 : 20;
    const limit = indoor ? scores.length : camera ? (lowNow ? 5 : 16) : full;
    if (camera) view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    faceCap = full + 2;
    // Stable, nearest first. A second appearance of the same UUID can
    // improve its score but must never occupy another detailed slot.
    chosen.fill(null);
    let count = 0;
    for (const a of all) {
      if (!ok(a)) continue;
      const dx = a.x - px, dz = a.z - pz, r = range + (a._av ? 6 : 0);
      const d2 = dx*dx + dz*dz;
      if (!indoor && !(d2 < r*r)) continue;
      let score = a.npc.uuid === selected ? -10 : Math.sqrt(d2) - (a._av ? 1.5 : 0);
      if (camera && !indoor && !inView(a)) score += range + 20;
      if (count === limit && score >= scores[limit - 1]) continue;
      let i = indexOfUid(a.npc.uuid);
      if (i < 0) {
        if (count < limit) count++;
        i = count - 1;
      } else if (score >= scores[i]) continue;
      while (i > 0 && score < scores[i - 1]) {
        chosen[i] = chosen[i - 1];
        scores[i] = scores[i - 1];
        i--;
      }
      chosen[i] = a;
      scores[i] = score;
    }
    for (const e of cache.values()) if (e.a && !chosen.includes(e.a)) release(e);
    let close = 0, baked = false;
    for (let i = 0; i < count; i++) {
      const a = chosen[i], uid = a.npc.uuid;
      const e = cache.get(uid);
      // 날씨나 시간대 갱신으로 시민 객체만 교체된 경우, 같은 외모를 다시 조립하지 않는다.
      if (e && e.carry !== a.carry) { drop(uid); continue; }
      if (e && e.profile !== a.avatar) {
        if (JSON.stringify(e.profile) !== JSON.stringify(a.avatar)) { drop(uid); continue; }
        e.profile = a.avatar;
      }
      const fine = !plain && i < full && (a.x - px) ** 2 + (a.z - pz) ** 2 < DETAIL * DETAIL;
      if (!e) { if (!building && t >= retry) void build(a, !fine); continue; }
      if (!e.d) continue;
      if (e.a !== a) { if (e.a) release(e); e.a = a; }
      if (fine && e.lite && e.opts && !building && t >= retry) void refine(a, e);
      e.at = t;
      const o = e.d.obj;
      // Keep the outfit when looking away, but skip bone and utensil work.
      if (camera) {
        if (!inView(a)) {
          if (a._idx >= 0) slots.get(a.arch).m.setMatrixAt(a._idx, hidden);
          o.visible = false;
          o.removeFromParent();
          a._av = 1;
          continue;
        }
        // One new portrait per frame even after a quick turn in a crowded room.
        if (close < full) {
          const active = faces.delete(e);
          if (active || !baked && e.d.detailFace?.(reuse)) {
            faces.add(e); close++;
            if (!active) baked = true;
          }
        }
      }
      o.position.set(a.x, a._gy + e.foot, a.z);
      o.rotation.set(0, a.yaw, 0);
      o.userData.hM = a.hM;
      e.d.step(dt, a.gaitSpeed || 0, a.wv > 0 ? 'wave' : undefined, a, a === speaker ? a._bt : '');
      // 이번 프레임에 실제로 그리는 대상만 접는다. 교대 시 한 프레임 겹치거나 사라지지 않는다.
      if (a._idx >= 0) slots.get(a.arch).m.setMatrixAt(a._idx, hidden); // 손님은 근접 선택 뒤에만 인스턴스를 쓴다
      const target = a.guestScene || scene;
      if (o.parent !== target) target.add(o);
      if (a.guestScene) {
        // A phone may be attached to the rig after the first frame.
        if (a.guestLayer != null && (e.layer !== a.guestLayer || e.children !== o.children.length)) {
          e.layer = a.guestLayer; e.children = o.children.length;
          o.traverse(n => n.layers.enable(e.layer));
        }
      }
      o.visible = true;
      a._av = 1;
    }
    while (faces.size > faceCap) retireFace().dispose();
    if (cache.size > (indoor ? count : limit) + 6) {
      let old;
      for (const [uid, e] of cache) if (!e.a && e.d && (!old || e.at < cache.get(old).at)) old = uid;
      if (old) drop(old);
    }
  }
  function hideAll() {
    chosen.fill(null);
    for (const e of cache.values()) release(e);
    while (faces.size) retireFace().dispose();
  }
  function dispose() { off = true; chosen.fill(null); for (const uid of cache.keys()) drop(uid); }
  return { step, hideAll, dispose, get busy() { return building; },
    get count() { let n = 0; for (const e of cache.values()) n += !!e.a; return n; }, get built() { return cache.size; } };
}
