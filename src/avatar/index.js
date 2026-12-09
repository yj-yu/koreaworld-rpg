// Quaternius 모듈러 아바타 매니저 & 커스터마이징 UI (T21)
// 출처: yj-yu/univ-rpg-template (avatar-assets/ CC0-1.0, campus-avatar.js MIT)
// Zero-Hitch 최적화: 동적 지연 로드 · 얼굴 메쉬 단일 Draw Call 병합 · 무누수 Skeleton.dispose() · 프레임당 GC 0건
import * as THREE from '../three-ns.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './avatar.css';

let AM, amP, STORAGE_KEY, SKIN_PREF_KEY, ASSET_DIR, MANIFEST_PATH, PARTS, COLORS, COLOR_OF_PART, PROP_RULES, FACE_GEO;
const { max: Mmax, min: Mmin, abs: Mabs, hypot: Mhypot, floor: Mfloor, round: Mround, random: Mrand, sin: Msin, cos: Mcos, PI } = Math;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), midOf = s => s.l.clone().add(s.r).multiplyScalar(0.5);

let UI = { slotLabel: {}, colorLabel: {}, swatch: {}, lockLegs: new Set(), hairTargets: new Set(), hairStyles: [], faces: [], brows: [], mouths: [], cheeks: [], eyeCfg: {} };
export const setAvatarUi = u => { if (u) UI = { ...UI, ...u, lockLegs: new Set(u.lockLegs || []), hairTargets: new Set(u.hairTargets || []) }; };

const isSkinMat = n => /^skin/i.test(n || '');
const isEyeMat = n => /^(eye|eyes|brown)$/i.test(n || '');
const isFaceMat = n => /^(eye|eyes|eyebrows|brown)$/i.test(n || '');
const isHairMat = n => /hair|moustache/i.test(n || '');
const GEO_C = { B: THREE.BoxGeometry, C: THREE.CircleGeometry, T: THREE.TorusGeometry, S: THREE.SphereGeometry };
export const loadAvatarMeta = () => (amP ||= fetch('data/avatar-meta.json').then(r => {
  if (!r.ok) throw new Error('avatar-meta.json HTTP ' + r.status);
  return r.json();
}).then(d => {
  AM = d;
  [STORAGE_KEY, SKIN_PREF_KEY, ASSET_DIR, MANIFEST_PATH] = AM.keys;
  ({ parts: PARTS, colors: COLORS, colorOfPart: COLOR_OF_PART } = AM);
  PROP_RULES = AM.propRules.map(([re, x, y, z]) => [new RegExp(re), V3(x, y, z)]);
  FACE_GEO = Object.fromEntries(Object.entries(AM.faceGeo).map(([k, [c, ...a]]) => [k, new GEO_C[c](...a)]));
  return d;
}));

const faceSharedMat = new THREE.MeshLambertMaterial({
  vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24, side: THREE.DoubleSide,
});
const hideMat = new THREE.MeshBasicMaterial({ visible: false });
const faceRay = new THREE.Raycaster();
const faceSideMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

function smoothNormals(g) {
  if (g.userData.smooth || !g.attributes.normal) return;
  g.userData.smooth = true;
  const pos = g.attributes.position, nor = g.attributes.normal, sum = new Map(), keys = new Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = Mround(pos.getX(i) * 2000) + ',' + Mround(pos.getY(i) * 2000) + ',' + Mround(pos.getZ(i) * 2000);
    keys[i] = k;
    let a = sum.get(k);
    if (!a) sum.set(k, a = [0, 0, 0]);
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = sum.get(keys[i]), l = Mhypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

function mainMaterial(mesh) {
  const g = mesh.geometry, mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  let best = -1, size = -1;
  const groups = g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }];
  for (const gr of groups) {
    const m = mats[gr.materialIndex];
    if (!m || isSkinMat(m.name) || isFaceMat(m.name)) continue;
    if (gr.count > size) { size = gr.count; best = gr.materialIndex; }
  }
  return best;
}

const headSpace = src => {
  const hi = src.skeleton.bones.findIndex(b => b.name === 'Head');
  return hi < 0 ? null : M4().multiplyMatrices(src.skeleton.boneInverses[hi], src.bindMatrix);
};

function buildFaceMesh(spot, faceIdx, fx) {
  if (!spot || !(faceIdx || fx.brow || fx.mouth || fx.cheek)) return null;
  const P = [], N = [], C = [], { d } = spot, H = AM.hex;
  const q = new THREE.Quaternion().setFromRotationMatrix(M4().makeBasis(spot.right.clone().negate(), spot.up, spot.fwd)).normalize();
  const tmpM = M4(), tmpPos = V3(), tmpQ = new THREE.Quaternion(), tmpS = V3(), tmpZ = new THREE.Quaternion(), zAxis = V3(0, 0, 1);
  const v = V3(), nrm = V3(), nm = new THREE.Matrix3(), col = new THREE.Color(), turn = new THREE.Quaternion();
  let ax = spot.right, af = spot.fwd, qe = q;
  const push = (srcGeo, hex, c, sx, sy, sz, ox = 0, oy = 0, oz = 0, rz = 0) => {
    col.setHex(hex);
    tmpPos.copy(c).addScaledVector(ax, ox * d).addScaledVector(spot.up, oy * d).addScaledVector(af, (oz + 0.072) * d);
    tmpQ.copy(qe);
    if (rz) tmpQ.multiply(tmpZ.setFromAxisAngle(zAxis, rz));
    tmpQ.normalize();
    tmpM.compose(tmpPos, tmpQ, tmpS.set(sx * d, sy * d, sz * d));
    nm.getNormalMatrix(tmpM);
    const posA = srcGeo.attributes.position, norA = srcGeo.attributes.normal, idx = srcGeo.index, cnt = idx ? idx.count : posA.count;
    for (let k = 0; k < cnt; k++) {
      const vi = idx ? idx.getX(k) : k;
      v.fromBufferAttribute(posA, vi).applyMatrix4(tmpM);
      P.push(v.x, v.y, v.z);
      if (norA) { nrm.fromBufferAttribute(norA, vi).applyMatrix3(nm).normalize(); N.push(nrm.x, nrm.y, nrm.z); }
      else N.push(af.x, af.y, af.z);
      C.push(col.r, col.g, col.b);
    }
  };

  const browHex = new THREE.Color(fx.hair || '#2b211c').multiplyScalar(0.8).getHex();
  for (const [side, c] of [[-1, spot.l], [1, spot.r]]) {
    turn.setFromAxisAngle(spot.up, side * 0.32);
    ax = spot.right.clone().applyQuaternion(turn);
    af = spot.fwd.clone().applyQuaternion(turn);
    qe = turn.clone().multiply(q).normalize();

    const ex = side * 0.5;
    const dz = (qx, qy, base) => { const f = faceDepth(spot, ex + qx, qy); return f == null ? base : Mmax(base, f - 0.045); };
    const bz = dz(side * 0.02, 0.37, 0.012), cz = dz(side * 0.1, -0.44, 0.014);
    const wink = faceIdx === 6 && side > 0;
    const e = UI.eyeCfg[faceIdx] || (faceIdx === 6 && !wink ? UI.eyeCfg[1] : null);
    const blush = oy => push(FACE_GEO.disc, H.blush, c, 0.14, 0.075, 1, side * 0.1, oy, cz + 0.004);

    if (e) {
      const M = [1, e.w, e.h, e.r, e.r * (e.shine || 1), side * e.w, side, (e.tilt || 0) * -side];
      for (const [g, ck, xm, xk, ym, yk, sz, oxm, oxk, oym, oyk, oz, rzm, rzk, cond] of AM.stdEye) {
        if ((cond === 1 && !e.lash) || (cond === 2 && !e.lower)) continue;
        push(FACE_GEO[g], ck ? H[ck] : e.iris, c, M[xm] * xk, M[ym] * yk, sz, M[oxm] * oxk, M[oym] * oyk, oz, M[rzm] * rzk);
      }
      if (e.blush) blush(-0.44);
    } else {
      const sp = AM.eyes[wink ? 4 : faceIdx];
      if (sp) for (const [g, hex, sx, sy, sz, ox, oy, oz, rz] of sp) push(FACE_GEO[g], hex, c, sx, sy, sz, ox, oy, oz, rz);
      if (faceIdx === 4) blush(-0.42);
    }

    const br = AM.brows[fx.brow];
    if (br) push(FACE_GEO[br[0]], browHex, c, br[1], br[2], br[3], side * br[4], br[5], bz, side * br[6]);
    if (fx.cheek === 1 && !e?.blush && faceIdx !== 4) blush(-0.44);
    else if (fx.cheek === 2) for (const [fxo, fyo] of AM.freckles) push(FACE_GEO.disc, H.freckle, c, 0.026, 0.026, 1, side * (0.06 + fxo), fyo, cz + 0.004);
    else if (fx.cheek === 3 && side > 0) push(FACE_GEO.disc, H.mole, c, 0.022, 0.022, 1, side * 0.16, -0.52, cz + 0.004);
  }

  const mp = AM.mouths[fx.mouth];
  if (mp) {
    ax = spot.right; af = spot.fwd; qe = q;
    const mid = midOf(spot), y = -0.76, f = faceDepth(spot, 0, y), z = f == null ? -0.04 : f - 0.04;
    for (const [g, hex, sx, sy, sz, ox, oy, oz, rz] of mp) push(FACE_GEO[g], hex, mid, sx, sy, sz, ox, y + oy, z + oz, rz);
  }

  if (!P.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, faceSharedMat);
  mesh.name = 'avatar-face'; mesh.renderOrder = 2; mesh.castShadow = false;
  return mesh;
}

function attachFaceSurface(spot, headScene) {
  if (spot.surf) return;
  const list = [], v = V3();
  headScene.traverse(o => {
    if (!o.isSkinnedMesh || !isSkinMat(o.material?.name)) return;
    const m = headSpace(o); if (!m) return;
    const pos = o.geometry.attributes.position, a = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    if (o.geometry.index) g.setIndex(Array.from(o.geometry.index.array));
    list.push(new THREE.Mesh(g, faceSideMat));
  });
  spot.surf = list; spot.depths = new Map();
}

function faceDepth(spot, x, y) {
  if (!spot.surf?.length) return null;
  const k = x.toFixed(2) + ',' + y.toFixed(2);
  if (spot.depths.has(k)) return spot.depths.get(k);
  const o = midOf(spot).addScaledVector(spot.right, x * spot.d).addScaledVector(spot.up, y * spot.d).addScaledVector(spot.fwd, 3 * spot.d);
  faceRay.set(o, spot.fwd.clone().negate());
  const hit = faceRay.intersectObjects(spot.surf, false)[0];
  const z = hit ? 3 - hit.distance / spot.d : null;
  spot.depths.set(k, z);
  return z;
}

export function createAvatarManager({ st, camera, coll, skins, getPerson, setSkinMode, setMode, assetUrl, onToast }) {
  const loader = new GLTFLoader();
  const gltfCache = new Map(), paintCache = new Map(), eyeSpots = new Map(), measured = new Map(), tucked = new WeakSet(), hairCache = new Map();
  const bodies = new Map(), parts = new Map(), presets = new Map(), order = [];
  let clipNames = { ...AM.clips };
  let activeInst = null, profile = null, status = 'idle', readyPromise = null, loadGen = 0, waveTimer = 0;
  let wardrobeOpen = false, draft = null, before = null, camRestore = null, prevSkinMode = 'suit';

  const resolveAsset = p => (assetUrl ? assetUrl(p) : p);
  const fetchGltf = url => gltfCache.get(url) || gltfCache.set(url, loader.loadAsync(url).catch(e => { gltfCache.delete(url); throw e; })).get(url);

  function paintFor(src, hex, dark) {
    const key = src.uuid + '|' + (hex || '') + (dark ? 'd' : '');
    let m = paintCache.get(key);
    if (!m) {
      m = src.clone();
      if (hex && m.color) { m.color.set(hex); if (dark) m.color.multiplyScalar(0.72); }
      paintCache.set(key, m);
    }
    return m;
  }

  function findEyes(partId, src) {
    if (eyeSpots.has(partId)) return eyeSpots.get(partId);
    let out = null;
    try {
      const g = src.geometry, pos = g.attributes.position, mats = Array.isArray(src.material) ? src.material : [src.material];
      const m = headSpace(src);
      const whole = { start: 0, count: g.index ? g.index.count : pos.count, materialIndex: 0 };
      const grp = (g.groups.length ? g.groups : [whole]).filter(gr => isEyeMat(mats[gr.materialIndex]?.name)).sort((a, b) => a.count - b.count)[0];
      if (m && grp && grp.count <= 600) {
        const v = V3(), L = [], R = [];
        for (let k = grp.start; k < grp.start + grp.count; k++) {
          v.fromBufferAttribute(pos, g.index ? g.index.getX(k) : k).applyMatrix4(m);
          (v.x >= 0 ? L : R).push(v.clone());
        }
        const mean = arr => arr.reduce((s, x) => s.add(x), V3()).multiplyScalar(1 / arr.length);
        if (L.length && R.length) {
          const l = mean(L), r = mean(R), right = r.clone().sub(l), d = right.length();
          right.normalize();
          const fwd = V3(0, 0, 1).transformDirection(m);
          fwd.addScaledVector(right, -fwd.dot(right)).normalize();
          const up = V3().crossVectors(fwd, right).normalize();
          if (up.y < 0) up.negate();
          if (d > 1e-4) out = { l, r, right, fwd, up, d };
        }
      }
    } catch { out = null; }
    if (out) eyeSpots.set(partId, out);
    return out;
  }

  function tuckBangs(src, spot, mm) {
    const g = src.geometry;
    if (tucked.has(g)) return;
    tucked.add(g);
    const m = mm || headSpace(src); if (!m) return;
    const inv = m.clone().invert(), pos = g.attributes.position, v = V3(), q = V3(), { d, right, up, fwd } = spot;
    let changed = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      for (const e of [spot.l, spot.r]) {
        q.copy(v).sub(e);
        const x = q.dot(right), y = q.dot(up), z = q.dot(fwd);
        if (Mabs(x) < 0.34 * d && y > -0.3 * d && y < 0.4 * d && z > -0.25 * d) {
          v.addScaledVector(fwd, -0.35 * d - z).applyMatrix4(inv);
          pos.setXYZ(i, v.x, v.y, v.z); changed++; break;
        }
      }
    }
    if (changed) pos.needsUpdate = true;
  }

  function getHairGeos(srcId, hairScene, dstId, dst) {
    const key = srcId + '>' + dstId;
    if (hairCache.has(key)) { const hit = hairCache.get(key); hairCache.delete(key); hairCache.set(key, hit); return hit; }
    let ss = null; const list = [];
    hairScene.traverse(o => { if (!o.isSkinnedMesh) return; if (!ss) ss = findEyes(srcId, o); if (isHairMat(o.material?.name)) list.push(o); });
    const out = [];
    if (ss) {
      const basis = s => M4().makeBasis(s.right, s.up, s.fwd).scale(V3(s.d, s.d, s.d)).setPosition(midOf(s));
      const M = basis(dst).multiply(basis(ss).invert()), v = V3(), n = V3(), nm = new THREE.Matrix3();
      const midEye = midOf(dst);
      for (const o of list) {
        const g = o.geometry, m = M4().multiplyMatrices(M, headSpace(o)), pos = g.attributes.position, nor = g.attributes.normal;
        nm.getNormalMatrix(m);
        const P = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3), keep = new Uint8Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m);
          P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
          if (nor) { n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z; }
          const rel = v.clone().sub(midEye);
          keep[i] = rel.dot(dst.up) < -0.45 * dst.d && rel.dot(dst.fwd) > -0.1 * dst.d && Mabs(rel.dot(dst.right)) < 0.95 * dst.d ? 0 : 1;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
        if (nor) geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        const ix = [], src = g.index ? g.index.array : null, cnt = src ? src.length : pos.count;
        for (let t = 0; t < cnt; t += 3) {
          const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2;
          if (keep[a] && keep[b] && keep[c]) ix.push(a, b, c);
        }
        if (!ix.length) continue;
        geo.setIndex(ix); if (!nor) geo.computeVertexNormals(); smoothNormals(geo);
        tuckBangs({ geometry: geo }, dst, M4());
        out.push({ geo, mat: o.material });
      }
    }
    hairCache.set(key, out);
    while (hairCache.size > 10) {
      const oldestKey = [...hairCache.keys()].find(k => !(activeInst && hairCache.get(k).some(it => activeInst.pieces.some(pc => pc.mesh.geometry === it.geo))));
      if (!oldestKey) break;
      for (const item of hairCache.get(oldestKey) || []) item.geo.dispose();
      hairCache.delete(oldestKey);
    }
    return out;
  }

  const listFor = (body, slot) => order.map(id => parts.get(id)).filter(p => p.body === body && p.slot === slot);
  const firstPreset = body => [...presets.values()].find(p => !body || p.body === body);
  const hairSwapId = p => (p?.hair && p.hair !== p.head && UI.hairTargets.has(p.head) && UI.hairStyles.some(h => h[0] === p.hair) && parts.has(p.hair)) ? p.hair : null;

  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    let base = presets.get(raw.outfit) || presets.get(raw.preset) || null;
    const body = bodies.has(raw.body) ? raw.body : base?.body || firstPreset()?.body || [...bodies.keys()][0] || 'm';
    if (!base || base.body !== body) base = firstPreset(body) || {};
    const out = { version: 2, body, preset: presets.has(raw.preset) ? raw.preset : base.id || null, colors: {} };
    for (const s of PARTS) {
      const want = parts.get(raw[s]), fb = parts.get(base[s]);
      out[s] = want?.body === body && want.slot === s ? want.id : (fb?.body === body && fb.slot === s ? fb.id : listFor(body, s)[0]?.id);
    }
    const lo = parts.get(out.legs)?.outfit;
    if (UI.lockLegs.has(out.body + '-' + lo) && parts.get(out.feet)?.outfit !== lo) {
      const mf = listFor(body, 'feet').find(p => p.outfit === lo);
      if (mf) out.feet = mf.id;
    }
    out.hair = typeof raw.hair === 'string' && UI.hairStyles.some(h => h[0] === raw.hair) && UI.hairTargets.has(out.head) ? raw.hair : null;
    const cl = (v, arr, def) => (Number.isInteger(v) && v >= 0 && v < arr.length ? v : def);
    out.face = cl(raw.face, UI.faces, 1); out.brow = cl(raw.brow, UI.brows, 0); out.mouth = cl(raw.mouth, UI.mouths, 1); out.cheek = cl(raw.cheek, UI.cheeks, 0);
    for (const k of COLORS) { const x = raw.colors?.[k]; if (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) out.colors[k] = x.toLowerCase(); }
    return out;
  }

  const wardrobeParts = (cur, slot) => {
    const list = listFor(cur.body, slot), lo = parts.get(cur.legs)?.outfit;
    return slot === 'feet' && UI.lockLegs.has(cur.body + '-' + lo) ? list.filter(p => p.id === cur.feet) : list;
  };
  const sameParts = (a, b) => a && b && a.body === b.body && PARTS.every(s => a[s] === b[s]) && (hairSwapId(a) || null) === (hairSwapId(b) || null);

  function disposeInstance(inst) {
    if (!inst) return;
    inst.mixer.stopAllAction(); inst.mixer.uncacheRoot(inst.model); inst.wrapper.removeFromParent();
    if (inst.faceMesh) { inst.faceMesh.removeFromParent(); inst.faceMesh.geometry.dispose(); inst.faceMesh = null; }
    for (const pc of inst.pieces) pc.mesh.skeleton?.dispose();
  }
  const reshape = inst => { for (const [b, v] of inst.shape) b.scale.copy(v); };

  function playClip(inst, name, rate = 1) {
    if (!inst) return;
    const next = inst.actions[name] || inst.actions.idle;
    if (!next) return;
    const resolved = inst.actions[name] ? name : 'idle';
    next.setEffectiveTimeScale(rate);
    if (inst.clip === resolved) return;
    const old = inst.actions[inst.clip];
    next.reset().setEffectiveWeight(1).play();
    if (old && old !== next) old.crossFadeTo(next, 0.16, false);
    inst.clip = resolved;
  }

  async function buildInstance(p) {
    const body = bodies.get(p.body), hairId = hairSwapId(p);
    const [base, hairGltf, ...pg] = await Promise.all([fetchGltf(body.url), hairId ? fetchGltf(parts.get(hairId).url) : null, ...PARTS.map(s => fetchGltf(parts.get(p[s]).url))]);
    const model = base.scene.clone(true), byName = new Map();
    model.traverse(o => { if (o.name) byName.set(o.name, o); });
    const pieces = []; let spot = null;
    PARTS.forEach((slot, i) => {
      pg[i].scene.traverse(src => {
        if (!src.isSkinnedMesh) return;
        smoothNormals(src.geometry);
        const mesh = new THREE.SkinnedMesh(src.geometry, src.material);
        mesh.name = src.name; mesh.position.copy(src.position); mesh.quaternion.copy(src.quaternion); mesh.scale.copy(src.scale);
        (byName.get(src.parent?.name) || model).add(mesh);
        const bones = src.skeleton.bones.map(b => byName.get(b.name));
        if (bones.some(b => !b)) throw new Error('bone mismatch in ' + p[slot]);
        mesh.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix);
        mesh.castShadow = true; mesh.receiveShadow = mesh.frustumCulled = false;
        pieces.push({ mesh, src: Array.isArray(src.material) ? src.material : [src.material], slot, main: mainMaterial(src) });
        if (slot === 'head') spot ||= findEyes(p.head, src);
      });
    });
    if (spot) {
      pg[0].scene.traverse(src => { if (src.isSkinnedMesh && !isSkinMat(src.material?.name) && !isFaceMat(src.material?.name)) tuckBangs(src, spot); });
      attachFaceSurface(spot, pg[0].scene);
    }
    const headBone = byName.get('Head');
    if (hairId && spot && headBone) {
      const hg = getHairGeos(hairId, hairGltf.scene, p.head, spot);
      if (hg.length) {
        for (const pc of pieces) if (pc.slot === 'head' && pc.src.some(m => isHairMat(m.name))) pc.mesh.visible = false;
        for (const { geo, mat } of hg) {
          const mesh = new THREE.Mesh(geo, mat);
          mesh.name = 'avatar-hair'; mesh.castShadow = true; headBone.add(mesh);
          pieces.push({ mesh, src: [mat], slot: 'head', main: 0, swap: true });
        }
      }
    }
    const shape = [];
    model.traverse(o => { if (!o.isMesh) for (const [re, vec] of PROP_RULES) if (re.test(o.name)) { shape.push([o, vec]); break; } });
    for (const [b, vec] of shape) b.scale.copy(vec);
    if (!measured.has(p.body)) {
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model, true);
      measured.set(p.body, { height: box.max.y - box.min.y, minY: box.min.y });
    }
    const { height, minY } = measured.get(p.body), scale = 1.76 / Mmax(0.8, height);
    const wrapper = new THREE.Group();
    wrapper.name = 'seoul-quaternius-avatar'; wrapper.scale.setScalar(scale); wrapper.position.set(0, -minY * scale, 0); wrapper.add(model);
    const mixer = new THREE.AnimationMixer(model), actions = {};
    for (const [k, n] of Object.entries(clipNames)) {
      const clip = base.animations.find(x => x.name === n);
      if (!clip) continue;
      const act = mixer.clipAction(clip);
      if (k === 'death') { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; }
      if (/^wave$|^interact$/.test(k)) act.setLoop(THREE.LoopOnce, 1);
      actions[k] = act;
    }
    return { parts: { body: p.body, head: p.head, top: p.top, legs: p.legs, feet: p.feet, hair: hairId }, headId: p.head, spot, headBone, shape, wrapper, model, mixer, actions, pieces, clip: null, faceKey: '', faceMesh: null, lookKey: '' };
  }

  function hairHexOf(inst, p) {
    if (p.colors?.hair) return p.colors.hair;
    let best = null, bestCnt = -1;
    for (const pc of inst.pieces) {
      if (pc.slot !== 'head' || !pc.mesh.visible) continue;
      const m = pc.src.find(s => isHairMat(s.name) && s.color), cnt = pc.mesh.geometry.attributes.position.count;
      if (m && cnt > bestCnt) { bestCnt = cnt; best = m; }
    }
    return best ? '#' + best.color.getHexString() : '#2b211c';
  }

  function paintInstance(inst, p) {
    const hairHex = p.brow ? hairHexOf(inst, p) : '';
    const fk = `${p.face}|${inst.headId}|${p.brow}|${p.mouth}|${p.cheek}|${hairHex}`;
    if (inst.faceKey !== fk) {
      inst.faceKey = fk;
      if (inst.faceMesh) { inst.faceMesh.removeFromParent(); inst.faceMesh.geometry.dispose(); inst.faceMesh = null; }
      if (inst.spot && inst.headBone && (inst.faceMesh = buildFaceMesh(inst.spot, p.face, { brow: p.brow, mouth: p.mouth, cheek: p.cheek, hair: hairHex }))) inst.headBone.add(inst.faceMesh);
      inst.lookKey = '';
    }
    const lk = JSON.stringify(p.colors) + '|' + p.face + '|' + p.brow;
    if (inst.lookKey === lk) return;
    inst.lookKey = lk;
    const hasHair = inst.pieces.some(pc => pc.slot === 'head' && pc.src.some(s => isHairMat(s.name)));
    for (const pc of inst.pieces) {
      const hex = p.colors[COLOR_OF_PART[pc.slot]], skinHex = p.colors.skin;
      const mats = pc.src.map((s, i) => isSkinMat(s.name) ? paintFor(s, skinHex, /darker/i.test(s.name))
        : (pc.slot === 'head' ? hasHair && isHairMat(s.name) : i === pc.main) ? paintFor(s, hex, false)
        : (pc.slot === 'head' && p.face && inst.spot && isEyeMat(s.name) && i !== pc.main) || (pc.slot === 'head' && p.brow && inst.spot && /eyebrow/i.test(s.name)) ? hideMat : s);
      pc.mesh.material = mats.length > 1 ? mats : mats[0];
    }
  }

  function attachToCasual(inst) {
    const host = skins.casual;
    if (!host) return;
    for (const c of host.children) if (c.name !== 'parachute' && c !== inst.wrapper) c.visible = false;
    if (inst.wrapper.parent !== host) host.add(inst.wrapper);
    inst.wrapper.visible = true;
  }

  async function wear(p) {
    const gen = ++loadGen; status = 'loading';
    try {
      const reuse = activeInst && sameParts(activeInst.parts, p);
      const inst = reuse ? activeInst : await buildInstance(p);
      if (gen !== loadGen) { if (!reuse) disposeInstance(inst); return false; }
      paintInstance(inst, p);
      if (!reuse) {
        playClip(inst, 'idle', 1); inst.mixer.update(0); reshape(inst);
        const old = activeInst; activeInst = inst; attachToCasual(inst);
        if (old) disposeInstance(old);
      }
      profile = p; status = 'ready'; return true;
    } catch (e) {
      if (gen === loadGen) { status = activeInst ? 'ready' : 'error'; console.warn('Avatar load error:', e); }
      return false;
    }
  }

  async function ensureReady() {
    return (readyPromise ||= (async () => {
      const res = await fetch(resolveAsset(MANIFEST_PATH));
      if (!res.ok) throw new Error('avatar manifest HTTP ' + res.status);
      const m = await res.json();
      clipNames = { ...clipNames, ...m.clips };
      for (const [id, b] of Object.entries(m.bodies || {})) bodies.set(id, { id, ...b, url: resolveAsset(ASSET_DIR + b.anims) });
      for (const p of m.parts || []) if (p.id && p.file && PARTS.includes(p.slot)) { if (!parts.has(p.id)) order.push(p.id); parts.set(p.id, { ...p, url: resolveAsset(ASSET_DIR + p.file) }); }
      for (const p of m.presets || []) if (p.id) presets.set(p.id, p);
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
      await wear(normalize(saved || { preset: 'hoodie', face: 1, mouth: 1 }));
      return true;
    })().catch(e => { readyPromise = null; status = 'error'; console.warn('Avatar init failed:', e); return false; }));
  }

  async function apply(raw, persistSave = true) {
    await ensureReady();
    const ok = await wear(normalize(raw));
    if (ok && wardrobeOpen) { draft = normalize(profile); renderWardrobe(); }
    if (ok && persistSave) try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); localStorage.setItem(SKIN_PREF_KEY, 'avatar'); } catch {}
    return ok;
  }

  const c3 = h => (h ? h.slice(1).match(/../g).map(x => (parseInt(x, 16) >> 4).toString(16)).join('') : 'zzz');
  const idx36 = id => Mmax(0, order.indexOf(id)).toString(36).padStart(2, '0');
  function encode(p = profile) {
    if (!p || !order.length) return [];
    const c = p.colors || {};
    return ['a' + p.body + PARTS.map(s => idx36(p[s])).join('') + c3(c.top) + c3(c.hair), 'aw' + (p.face | 0).toString(36) + c3(c.bottom) + c3(c.skin) + c3(c.shoes)];
  }

  let panelEl = null, bodyEl = null, topBtn = null;
  function ensureUI() {
    const topbar = document.getElementById('topbar');
    if (topbar && !document.getElementById('avatar-btn')) {
      topBtn = document.createElement('button');
      topBtn.id = 'avatar-btn'; topBtn.textContent = AM.ui.btn; topBtn.title = AM.ui.title;
      topBtn.onclick = () => { toggleWardrobe(); topBtn.blur(); };
      topbar.insertBefore(topBtn, topbar.children[1] || null);
    }
    if (!panelEl) {
      panelEl = document.createElement('div');
      panelEl.id = 'avatar-wardrobe'; panelEl.className = 'glass'; panelEl.innerHTML = AM.ui.panelHtml;
      document.body.appendChild(panelEl);
      const $ = s => panelEl.querySelector(s);
      bodyEl = $('.aw-scroll');
      $('#aw-x').onclick = $('#aw-cancel').onclick = () => toggleWardrobe(false);
      $('#aw-wave').onclick = () => { waveTimer = 1.6; };
      $('#aw-rand').onclick = () => { randomizeDraft(); wear(draft); renderWardrobe(); };
      $('#aw-ok').onclick = async () => { if (await apply(draft, true)) { waveTimer = 1.6; closeWardrobe(true); onToast?.(AM.ui.saved); } };
    }
  }

  const pick = a => a[Mfloor(Mrand() * a.length)];
  function randomizeDraft() {
    const body = pick([...bodies.keys()]) || 'm', raw = { body, colors: {} };
    for (const s of PARTS) raw[s] = pick(listFor(body, s))?.id;
    raw.face = Mfloor(Mrand() * UI.faces.length); raw.brow = Mrand() < 0.5 ? 0 : Mfloor(Mrand() * UI.brows.length);
    raw.mouth = Mfloor(Mrand() * UI.mouths.length); raw.cheek = Mrand() < 0.5 ? 0 : Mfloor(Mrand() * UI.cheeks.length);
    for (const k of COLORS) if (Mrand() < 0.65) raw.colors[k] = pick(UI.swatch[k]);
    raw.colors.hair = UI.swatch.hair[Mfloor(Mrand() * 4)];
    if (UI.hairTargets.has(raw.head) && Mrand() < 0.7) raw.hair = pick(UI.hairStyles)[0];
    draft = normalize(raw);
  }

  function renderWardrobe() {
    if (!bodyEl || !draft) return;
    bodyEl.replaceChildren();
    const mk = (tag, cls, txt, p) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt != null) el.textContent = txt; p?.appendChild(el); return el; };
    const btn = (cls, txt, p, on, fn) => { const b = mk('button', cls, txt, p); b.type = 'button'; if (on != null) b.setAttribute('aria-pressed', String(on)); b.onclick = fn; return b; };
    const applyDraft = next => { draft = next; wear(draft); renderWardrobe(); };
    const addStep = (label, text, onStep, disabled = false) => {
      const row = mk('div', 'aw-row', null, bodyEl);
      mk('b', '', label, row);
      const prev = btn('aw-step', '◀', row, null, () => onStep(-1));
      mk('span', 'aw-name', text, row);
      const next = btn('aw-step', '▶', row, null, () => onStep(1));
      prev.disabled = next.disabled = disabled;
    };
    const fBase = () => ({ face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek });

    const pChips = mk('div', 'aw-chips', null, bodyEl);
    for (const pr of presets.values()) {
      btn('aw-chip', pr.label?.[0] || pr.id, pChips, draft.preset === pr.id && PARTS.every(s => draft[s] === pr[s]),
        () => applyDraft(normalize({ ...pr, preset: pr.id, ...fBase(), colors: { ...(pr.colors || {}), hair: draft.colors.hair || '#1d1b1a' } })));
    }

    const bRow = mk('div', 'aw-row', null, bodyEl);
    mk('b', '', AM.ui.body, bRow);
    const bChips = mk('div', 'aw-chips', null, bRow);
    for (const [id, b] of bodies) {
      btn('aw-chip', b.label?.[0] || id, bChips, draft.body === id,
        () => { if (draft.body !== id) applyDraft(normalize({ body: id, ...fBase(), colors: draft.colors })); });
    }

    for (const slot of PARTS) {
      const list = wardrobeParts(draft, slot), idx = Mmax(0, list.findIndex(p => p.id === draft[slot]));
      addStep(UI.slotLabel[slot], `${list[idx]?.label?.[0] || list[idx]?.id || ''} ${idx + 1}/${list.length}`,
        d => applyDraft(normalize({ ...draft, preset: null, [slot]: list[(idx + d + list.length) % list.length].id })), list.length < 2);
    }

    if (UI.hairTargets.has(draft.head)) {
      const opts = [null, ...UI.hairStyles.filter(h => parts.has(h[0]) && h[0] !== draft.head).map(h => h[0])], idx = Mmax(0, opts.indexOf(draft.hair || null));
      const h = UI.hairStyles.find(x => x[0] === opts[idx]);
      addStep(AM.ui.hair, `${h ? h[1] : AM.ui.origHair} ${idx + 1}/${opts.length}`, d => applyDraft(normalize({ ...draft, hair: opts[(idx + d + opts.length) % opts.length] })));
    }

    const fArrs = { face: UI.faces, brow: UI.brows, mouth: UI.mouths, cheek: UI.cheeks };
    for (const [k, lbl] of AM.ui.faceRows) {
      const arr = fArrs[k], i = draft[k] | 0;
      addStep(lbl, `${arr[i]} ${i + 1}/${arr.length}`, d => applyDraft({ ...draft, [k]: (i + d + arr.length) % arr.length }));
    }

    for (const k of COLORS) {
      const row = mk('div', 'aw-row', null, bodyEl);
      mk('b', '', UI.colorLabel[k], row);
      const sw = mk('div', 'aw-sw', null, row);
      btn('aw-orig', '', sw, !draft.colors[k], () => { const c = { ...draft.colors }; delete c[k]; applyDraft({ ...draft, colors: c }); }).title = AM.ui.origColor;
      for (const hex of UI.swatch[k]) btn('', '', sw, draft.colors[k] === hex, () => applyDraft({ ...draft, colors: { ...draft.colors, [k]: hex } })).style.background = hex;
      const pk = mk('input', '', null, sw); pk.type = 'color'; pk.value = draft.colors[k] || '#888888';
      pk.onchange = () => applyDraft({ ...draft, colors: { ...draft.colors, [k]: pk.value.toLowerCase() } });
    }
  }

  function focusCameraOnAvatar() {
    camRestore = { yaw: st.camYaw, pitch: st.camPitch, dist: st.camDist };
    const dist = 3.35, hit = coll?.push(V3(st.pos.x + Msin(st.yaw) * dist, st.pos.y + 1, st.pos.z + Mcos(st.yaw) * dist), 0.4, st.pos.y + 1);
    st.camYaw = hit ? st.yaw + PI : st.yaw; st.camPitch = 0.14; st.camDist = dist; st.lastMouse = performance.now();
  }

  function closeWardrobe(kept) {
    wardrobeOpen = false;
    if (panelEl) panelEl.style.display = 'none';
    const j = document.getElementById('jump'); if (j) j.style.display = '';
    if (!kept && before) { wear(before); if (prevSkinMode === 'suit') setSkinMode?.('suit', true); }
    if (camRestore) { st.camYaw = camRestore.yaw; st.camPitch = camRestore.pitch; st.camDist = camRestore.dist; camRestore = null; }
    before = null;
  }

  async function toggleWardrobe(force) {
    ensureUI();
    const next = force != null ? !!force : !wardrobeOpen;
    if (next === wardrobeOpen) return wardrobeOpen;
    if (!next) { closeWardrobe(false); return false; }
    if (document.pointerLockElement) document.exitPointerLock();
    if (st.mode === 'drive') setMode?.('walk');
    prevSkinMode = getPerson?.() === skins.suit ? 'suit' : 'avatar';
    setSkinMode?.('avatar', true);
    wardrobeOpen = true;
    const j = document.getElementById('jump'); if (j) j.style.display = 'none';
    panelEl.style.display = 'flex'; bodyEl.textContent = AM.ui.loading;
    focusCameraOnAvatar();
    await ensureReady();
    if (!wardrobeOpen) return false;
    before = profile ? structuredClone(profile) : null;
    draft = normalize(before || {});
    renderWardrobe();
    return true;
  }

  function update(dt, state, fleet, velVec) {
    if (!activeInst || getPerson?.() !== skins.casual || !skins.casual.visible) return;
    const spd = velVec ? Mhypot(velVec.x, velVec.z) : 0;
    let clip = 'idle', rate = 1;
    if (waveTimer > 0) { waveTimer = Mmax(0, waveTimer - dt); clip = 'wave'; }
    else if (state.mode === 'fly' || fleet?.paraOpen || (!state.onGround && state.vy > 1.2)) { clip = 'run'; rate = 0.72; }
    else if (spd > 5.8) { clip = 'run'; rate = Mmin(1.45, Mmax(0.85, spd / 9)); }
    else if (spd > 0.35) { clip = 'walk'; rate = Mmin(1.45, Mmax(0.75, spd / 4.2)); }
    playClip(activeInst, clip, rate);
    activeInst.mixer.update(dt);
    reshape(activeInst);
  }

  ensureUI();
  return {
    get status() { return status; },
    get ready() { return status === 'ready'; },
    get wardrobeOpen() { return wardrobeOpen; },
    get profile() { return profile ? structuredClone(profile) : null; },
    get presets() { return [...presets.values()].map(p => ({ id: p.id, body: p.body, label: p.label?.[0] || p.id })); },
    get parts() { return order.map(id => { const p = parts.get(id); return { id, body: p.body, slot: p.slot, label: p.label?.[0] || p.id }; }); },
    get clip() { return activeInst?.clip || null; },
    ensureReady, apply, toggleWardrobe, wave: () => { waveTimer = 1.6; }, encode, update,
    dispose() {
      closeWardrobe(true); disposeInstance(activeInst); activeInst = null;
      for (const list of hairCache.values()) for (const it of list) it.geo.dispose();
      hairCache.clear();
      for (const m of paintCache.values()) m.dispose();
      paintCache.clear();
      panelEl?.remove(); topBtn?.remove();
    },
  };
}
