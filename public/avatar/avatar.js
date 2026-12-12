// Quaternius 모듈러 아바타 매니저 & 커스터마이징 UI
// 번들 밖 모듈(src/lazy-entry.js가 extMod('avatar')로 부름). 쓰는 번들 함수와 three는 __koopLib로 받는다. CSS는 src/avatar/avatar.css(번들)
const { THREE, GLTFLoader, lruG, mkEl, ldJ, svJ, makeGeo, getSh } = globalThis.__koopLib;
import { buildHeadAcc, buildBackAcc, critique, improve, generate } from './avatar-style.js';

let AM, amP, SKEY, PKEY, ADIR, MPATH, PARTS, COLORS, COP, PRULES, FGEO, AVC, AVRE;
const { max: Mx, min: Mn, abs: Ma, hypot: Mh, floor: Mf, round: Mr, random: Mrnd, sin: Ms, cos: Mc, PI } = Math;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), Q4 = () => new THREE.Quaternion(), D = document;
const midOf = s => s.l.clone().add(s.r).multiplyScalar(.5), GMAP = { B: THREE.BoxGeometry, C: THREE.CircleGeometry, T: THREE.TorusGeometry, S: THREE.SphereGeometry };
const grps = g => g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }];
const onSk = (sc, fn) => sc.traverse(o => o.isSkinnedMesh && fn(o));
const dispFm = ins => { if (ins.fm) { ins.fm.removeFromParent(); ins.fm.geometry.dispose(); ins.fm = null; } };

let UI = { slotLabel: {}, colorLabel: {}, swatch: {}, lockLegs: new Set(), hairTargets: new Set(), hairStyles: [], faces: [], brows: [], mouths: [], cheeks: [], eyeCfg: {} };
export const setAvatarUi = u => { if (u) UI = { ...UI, ...u, lockLegs: new Set(u.lockLegs || []), hairTargets: new Set(u.hairTargets || []) }; };

// 피부색을 따로 고르지 않았을 때 쓰는 밝은 복숭아빛 기본 피부 (원본 Quaternius 황갈색보다 밝고, 툰 명암에서도 귤빛으로 뜨지 않게)
const DEF_SKIN = '#f7d3bd';
// 절차 모션 덧입히기(점프, 낙하 허우적, 착지 웅크림): 믹서 결과 위에 로컬 회전을 곱한다
const PB = ['UpperArmL', 'UpperArmR', 'LowerArmL', 'LowerArmR', 'UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'Torso', 'Head', 'FootL', 'FootR'];
const _m = new THREE.Matrix4(), _r = [new THREE.Matrix4(), new THREE.Matrix4()];
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const rotB = (b, x, y, z) => { if (b) b.quaternion.multiply(_q.setFromEuler(_e.set(x, y, z))); };
const _pq = new THREE.Quaternion(), _aq = new THREE.Quaternion();
const rotW = (b, axis, ang) => { if (!ang) return; b.parent.getWorldQuaternion(_pq); _aq.setFromAxisAngle(axis, ang); b.quaternion.premultiply(_pq.clone().invert().multiply(_aq).multiply(_pq)); };
export const POSE = { arm: [1, 0, 0], fore: [1, 0, 0], leg: 1 };
const reT = (i, n) => AVRE[i].test(n || '');
const isSkin = n => reT(0, n), isEye = n => reT(1, n), isFace = n => reT(2, n), isHair = n => reT(3, n);
export const loadAvatarMeta = () => (amP ||= fetch('data/avatar-meta.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => {
  AM = d; [SKEY, PKEY, ADIR, MPATH] = d.keys; ({ parts: PARTS, colors: COLORS, colorOfPart: COP } = d);
  const av = getSh().ui.av; AVC = av.c; AVRE = av.re.map(s => new RegExp(s, 'i'));
  PRULES = d.propRules.map(([re, x, y, z]) => [new RegExp(re), V3(x, y, z)]);
  FGEO = Object.fromEntries(Object.entries(d.faceGeo).map(([k, [c, ...a]]) => [k, new GMAP[c](...a)]));
  return d;
}));

const faceMat = new THREE.MeshToonMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24, side: THREE.DoubleSide });
const accMat = new THREE.MeshToonMaterial({ vertexColors: true });
const darkHex = h => '#' + new THREE.Color(h).multiplyScalar(.68).getHexString();
const LOOKS = 'seoulworld.avatar.looks.v1';
const hideMat = new THREE.MeshBasicMaterial({ visible: false }), sideMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ray = new THREE.Raycaster();
const headSpace = src => { const hi = src.skeleton.bones.findIndex(b => b.name === AVC[23]); return hi < 0 ? null : M4().multiplyMatrices(src.skeleton.boneInverses[hi], src.bindMatrix); };
const xfPos = (pos, m, v) => { const a = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } return a; };

// KHR_mesh_quantization GLB의 int16 정규화 위치, 법선이 interleaved로 들어오면 일부 iPhone GPU에서 정점이 뭉개져 피부와 옷이 얼룩덜룩하게 깨진다.
// 아바타 정점은 수천 개뿐이라 처음 한 번 Float32(관절 번호는 Uint16)로 풀어 둔다.
function floatGeo(g) {
  if (g.userData.f32) return; g.userData.f32 = true;
  for (const [k, a] of Object.entries(g.attributes)) {
    if (!a.isInterleavedBufferAttribute && !a.normalized && (a.array instanceof Float32Array || k === 'skinIndex')) continue;
    const n = a.count, s = a.itemSize, out = k === 'skinIndex' ? new Uint16Array(n * s) : new Float32Array(n * s), get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) out[i * s + c] = get[c].call(a, i);
    g.setAttribute(k, new THREE.BufferAttribute(out, s));
  }
}

// 귀여운 셀 셰이딩: 3단 명암 툰 재질. 표준 PBR보다 모바일에서 가볍고, 너무 어두운 옷색은 살짝 띄워 뭉개지지 않게 한다.
let GRAD = null;
const gradMap = () => GRAD ||= Object.assign(new THREE.DataTexture(new Uint8Array([178, 228, 255]), 3, 1, THREE.RedFormat), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, needsUpdate: true });
// 피부는 3단 명암이면 각진 면마다 얼룩이 져서 부드러운 단계(선형 보간)로 칠한다
let SGRAD = null;
const skinGrad = () => SGRAD ||= Object.assign(new THREE.DataTexture(new Uint8Array([196, 222, 242, 255]), 4, 1, THREE.RedFormat), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, needsUpdate: true });
const toonC = new Map();
const toonOf = m => {
  if (!m || m.isMeshToonMaterial || !m.color) return m;
  let t = toonC.get(m.uuid);
  if (!t) {
    t = new THREE.MeshToonMaterial({ name: m.name, color: m.color.clone(), map: m.map || null, gradientMap: /^skin/i.test(m.name || '') ? skinGrad() : gradMap(), side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest || 0 });
    t.color.multiplyScalar(.9).addScalar(.025);
    toonC.set(m.uuid, t);
  }
  return t;
};
const toonAll = m => Array.isArray(m) ? m.map(toonOf) : toonOf(m);

function smoothNormals(g) {
  // 양자화 GLB는 위치,법선이 interleaved(stride)일 수 있어 .array 직접 인덱싱 금지, getX/Y/Z로 읽는다
  if (g.userData.smooth || !g.attributes.normal) return; g.userData.smooth = true;
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, sum = new Map(), ks = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = `${Mr(pos.getX(i) * 2e3)},${Mr(pos.getY(i) * 2e3)},${Mr(pos.getZ(i) * 2e3)}`;
    ks[i] = k; const a = sum.get(k) || sum.set(k, [0, 0, 0]).get(k);
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(n * 3);
  for (let i = 0, j = 0; i < n; i++, j += 3) { const a = sum.get(ks[i]), l = Mh(a[0], a[1], a[2]) || 1; out[j] = a[0] / l; out[j + 1] = a[1] / l; out[j + 2] = a[2] / l; }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

// 머리 피부 매끈하게: 같은 자리 정점을 묶고, 삼각형을 4개로 나눈 뒤 Taubin 평활(부피가 줄지 않음)을 한다.
// 목 경계(열린 가장자리)는 그대로 둬서 몸과 틈이 생기지 않는다. 부품마다 처음 한 번만, 피부 하나만 쓰는 메시에만.
function beautify(g) {
  if (g.userData.bty || !g.index || g.groups.length > 1) return; g.userData.bty = true;
  const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!si || !sw) return;
  const key = new Map(), rep = [], idOf = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Mr(pos.getX(i) * 2e4)},${Mr(pos.getY(i) * 2e4)},${Mr(pos.getZ(i) * 2e4)}`;
    let id = key.get(k); if (id == null) { id = rep.length; key.set(k, id); rep.push(i); } idOf[i] = id;
  }
  const P = [], W = [];
  for (const i of rep) {
    P.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
    const m = new Map(); for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > 0) m.set(si.getComponent(i, c), w); } W.push(m);
  }
  const ix = g.index, T = [];
  for (let t = 0; t < ix.count; t += 3) { const a = idOf[ix.getX(t)], b = idOf[ix.getX(t + 1)], c = idOf[ix.getX(t + 2)]; if (a !== b && b !== c && a !== c) T.push(a, b, c); }
  const ec = new Map(), ek = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a;
  for (let t = 0; t < T.length; t += 3) for (const [a, b] of [[T[t], T[t + 1]], [T[t + 1], T[t + 2]], [T[t + 2], T[t]]]) ec.set(ek(a, b), (ec.get(ek(a, b)) || 0) + 1);
  const mid = new Map(), mix = (a, b) => { const m = new Map(); for (const [j, w] of W[a]) m.set(j, w / 2); for (const [j, w] of W[b]) m.set(j, (m.get(j) || 0) + w / 2); return m; };
  const fixed = new Set();
  const mp = (a, b) => {
    const k = ek(a, b); let id = mid.get(k);
    if (id == null) { id = P.length; P.push(P[a].map((v, c) => (v + P[b][c]) / 2)); W.push(mix(a, b)); mid.set(k, id); if (ec.get(k) === 1) fixed.add(id); }
    return id;
  };
  for (const [k, n] of ec) if (n === 1) { fixed.add(Mf(k / 1e6)); fixed.add(k % 1e6); }
  const T2 = [];
  for (let t = 0; t < T.length; t += 3) {
    const [a, b, c] = [T[t], T[t + 1], T[t + 2]], ab = mp(a, b), bc = mp(b, c), ca = mp(c, a);
    T2.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const nb = P.map(() => new Set());
  for (let t = 0; t < T2.length; t += 3) for (const [a, b] of [[T2[t], T2[t + 1]], [T2[t + 1], T2[t + 2]], [T2[t + 2], T2[t]]]) { nb[a].add(b); nb[b].add(a); }
  for (let it = 0; it < 6; it++) {
    const lam = it % 2 ? -.53 : .5, Q = P.map(p => p.slice());
    for (let i = 0; i < P.length; i++) {
      if (fixed.has(i) || !nb[i].size) continue;
      const av = [0, 0, 0]; for (const j of nb[i]) for (let c = 0; c < 3; c++) av[c] += Q[j][c] / nb[i].size;
      for (let c = 0; c < 3; c++) P[i][c] += lam * (av[c] - Q[i][c]);
    }
  }
  const n = P.length, pa = new Float32Array(n * 3), sa = new Uint16Array(n * 4), wa = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    pa.set(P[i], i * 3);
    const top = [...W[i]].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((s, x) => s + x[1], 0) || 1;
    top.forEach(([j, w], c) => { sa[i * 4 + c] = j; wa[i * 4 + c] = w / tot; });
  }
  for (const k of Object.keys(g.attributes)) g.deleteAttribute(k);
  g.setAttribute('position', new THREE.BufferAttribute(pa, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(sa, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wa, 4));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(T2) : new Uint16Array(T2), 1)); g.clearGroups();
  g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.smooth = true;
  const bnd = new Uint8Array(n); for (const i of fixed) bnd[i] = 1; g.userData.bnd = bnd;
  void nor;
}

function mainMat(mesh) {
  const mats = [].concat(mesh.material); let best = -1, sz = -1;
  for (const gr of grps(mesh.geometry)) {
    const m = mats[gr.materialIndex];
    if (m && !isSkin(m.name) && !isFace(m.name) && gr.count > sz) { sz = gr.count; best = gr.materialIndex; }
  }
  return best;
}

function faceDepth(s, x, y) {
  if (!s.sf?.length) return null;
  const k = x.toFixed(2) + ',' + y.toFixed(2);
  if (s.dp.has(k)) return s.dp.get(k);
  ray.set(midOf(s).addScaledVector(s.rt, x * s.d).addScaledVector(s.u, y * s.d).addScaledVector(s.f, 3 * s.d), s.f.clone().negate());
  const hit = ray.intersectObjects(s.sf, false)[0], z = hit ? 3 - hit.distance / s.d : null;
  s.dp.set(k, z); return z;
}

function buildFaceMesh(s, fIdx, fx) {
  if (!s || !(fIdx || fx.brow || fx.mouth || fx.cheek)) return null;
  const P = [], N = [], C = [], { d, rt, u, f, l, r } = s, H = AM.hex;
  const q = Q4().setFromRotationMatrix(M4().makeBasis(rt.clone().negate(), u, f)).normalize();
  const tM = M4(), tP = V3(), tQ = Q4(), tS = V3(), tZ = Q4(), zA = V3(0, 0, 1), v = V3(), nr = V3(), nm = new THREE.Matrix3(), col = new THREE.Color(), tn = Q4();
  let ax = rt, af = f, qe = q;
  const push = (sg, hex, c, sx, sy, sz, ox = 0, oy = 0, oz = 0, rz = 0) => {
    col.setHex(hex);
    tP.copy(c).addScaledVector(ax, ox * d).addScaledVector(u, oy * d).addScaledVector(af, (oz + .072) * d);
    tQ.copy(qe); if (rz) tQ.multiply(tZ.setFromAxisAngle(zA, rz)); tQ.normalize();
    tM.compose(tP, tQ, tS.set(sx * d, sy * d, sz * d)); nm.getNormalMatrix(tM);
    const pA = sg.attributes.position, nA = sg.attributes.normal, ix = sg.index, cnt = ix ? ix.count : pA.count;
    for (let k = 0; k < cnt; k++) {
      const vi = ix ? ix.getX(k) : k;
      v.fromBufferAttribute(pA, vi).applyMatrix4(tM); P.push(v.x, v.y, v.z);
      if (nA) { nr.fromBufferAttribute(nA, vi).applyMatrix3(nm).normalize(); N.push(nr.x, nr.y, nr.z); } else N.push(af.x, af.y, af.z);
      C.push(col.r, col.g, col.b);
    }
  };
  const bHex = new THREE.Color(fx.hair || AVC[29]).multiplyScalar(.8).getHex();
  for (const [sd, c] of [[-1, l], [1, r]]) {
    tn.setFromAxisAngle(u, sd * .32); ax = rt.clone().applyQuaternion(tn); af = f.clone().applyQuaternion(tn); qe = tn.clone().multiply(q).normalize();
    const dz = (qx, qy, bs) => { const fv = faceDepth(s, sd * .5 + qx, qy); return fv == null ? bs : Mx(bs, fv - .045); };
    const bz = dz(sd * .02, .37, .012), cz = dz(sd * .1, -.44, .014), wink = fIdx === 6 && sd > 0, e = UI.eyeCfg[fIdx] || (fIdx === 6 && !wink ? UI.eyeCfg[1] : null);
    const disc = (h, sx, sy, ox, oy) => push(FGEO.disc, h, c, sx, sy, 1, ox, oy, cz + .004);
    if (e) {
      const M = [1, e.w, e.h, e.r, e.r * (e.shine || 1), sd * e.w, sd, (e.tilt || 0) * -sd];
      for (const [g, ck, xm, xk, ym, yk, sz, oxm, oxk, oym, oyk, oz, rzm, rzk, cond] of AM.stdEye)
        if (!(cond === 1 && !e.lash) && !(cond === 2 && !e.lower)) push(FGEO[g], ck ? H[ck] : e.iris, c, M[xm] * xk, M[ym] * yk, sz, M[oxm] * oxk, M[oym] * oyk, oz, M[rzm] * rzk);
      if (e.blush) disc(H.blush, .14, .075, sd * .1, -.44);
    } else {
      for (const a of AM.eyes[wink ? 4 : fIdx] || []) push(FGEO[a[0]], a[1], c, ...a.slice(2));
      if (fIdx === 4) disc(H.blush, .14, .075, sd * .1, -.42);
    }
    const br = AM.brows[fx.brow]; if (br) push(FGEO[br[0]], bHex, c, br[1], br[2], br[3], sd * br[4], br[5], bz, sd * br[6]);
    if (fx.cheek === 1 && !e?.blush && fIdx !== 4) disc(H.blush, .14, .075, sd * .1, -.44);
    else if (fx.cheek === 2) for (const [xo, yo] of AM.freckles) disc(H.freckle, .026, .026, sd * (.06 + xo), yo);
    else if (fx.cheek === 3 && sd > 0) disc(H.mole, .022, .022, sd * .16, -.52);
    else if (fx.cheek === 4) { disc(H.blush, .2, .11, sd * .11, -.45); disc(H.white, .03, .03, sd * .17, -.4); }
  }
  const mp = AM.mouths[fx.mouth];
  if (mp) {
    ax = rt; af = f; qe = q;
    const mid = midOf(s), y = -.76, fv = faceDepth(s, 0, y), z = fv == null ? -.04 : fv - .04;
    for (const [g, hex, sx, sy, sz, ox, oy, oz, rz] of mp) push(FGEO[g], hex, mid, sx, sy, sz, ox, y + oy, z + oz, rz);
  }
  faceMat.gradientMap ||= gradMap();
  return P.length ? Object.assign(new THREE.Mesh(makeGeo({ pos: new Float32Array(P), norm: new Float32Array(N), col: new Float32Array(C) }), faceMat), { name: AVC[9], renderOrder: 2 }) : null;
}

export function createAvatarManager({ st, camera, coll, skins, getPerson, setSkinMode, setMode, assetUrl, onToast }) {
  const loader = new GLTFLoader(), gltfC = new Map(), paintC = new Map(), eyeS = new Map(), meas = new Map(), tuck = new WeakSet(), hairC = new Map();
  const bodies = new Map(), parts = new Map(), presets = new Map(), order = [], origC = new Map(), origH = new Map();
  let tab = 'look', genOpt = { vibe: '', theme: '' }, genMsg = null, critMsg = null;
  let clipN = { ...AM.clips }, act = null, prof = null, status = AVC[25], readyP = null, lGen = 0, waveT = 0;
  let shCast = true;
  let wOpen = false, draft = null, before = null, camR = null, prevSk = 'suit', panelEl = null, bodyEl = null, topBtn = null;

  const resA = p => (assetUrl ? assetUrl(p) : p);
  const fGltf = u => gltfC.get(u) || gltfC.set(u, loader.loadAsync(u).catch(e => { gltfC.delete(u); throw e; })).get(u);
  const paintFor = (src, hex, dk) => {
    const k = `${src.uuid}|${hex || ''}${dk ? 'd' : ''}`;
    let m = paintC.get(k);
    if (!m) { m = src.clone(); if (hex && m.color) { m.color.set(hex); if (dk) m.color.multiplyScalar(.72); } paintC.set(k, m); }
    return m;
  };

  function findEyes(pid, src) {
    if (eyeS.has(pid)) return eyeS.get(pid);
    let out = null;
    try {
      const g = src.geometry, pos = g.attributes.position, ms = [].concat(src.material), m = headSpace(src);
      const gr = grps(g).filter(x => isEye(ms[x.materialIndex]?.name)).sort((a, b) => a.count - b.count)[0];
      if (m && gr && gr.count <= 600) {
        const v = V3(), L = [], R = [];
        for (let k = gr.start; k < gr.start + gr.count; k++) { v.fromBufferAttribute(pos, g.index ? g.index.getX(k) : k).applyMatrix4(m); (v.x >= 0 ? L : R).push(v.clone()); }
        const mn = a => a.reduce((s, x) => s.add(x), V3()).multiplyScalar(1 / a.length);
        if (L.length && R.length) {
          const l = mn(L), r = mn(R), rt = r.clone().sub(l), d = rt.length(); rt.normalize();
          const f = V3(0, 0, 1).transformDirection(m); f.addScaledVector(rt, -f.dot(rt)).normalize();
          const u = V3().crossVectors(f, rt).normalize(); if (u.y < 0) u.negate();
          if (d > 1e-4) out = { l, r, rt, f, u, d };
        }
      }
    } catch {}
    if (out) eyeS.set(pid, out); return out;
  }

  function tuckBangs(src, s, mm) {
    const g = src.geometry; if (tuck.has(g)) return; tuck.add(g);
    const m = mm || headSpace(src); if (!m) return;
    const inv = m.clone().invert(), pos = g.attributes.position, v = V3(), q = V3(), { d, rt, u, f } = s; let ch = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      for (const e of [s.l, s.r]) {
        q.copy(v).sub(e); const x = q.dot(rt), y = q.dot(u), z = q.dot(f);
        if (Ma(x) < .34 * d && y > -.3 * d && y < .4 * d && z > -.25 * d) { v.addScaledVector(f, -.35 * d - z).applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); ch++; break; }
      }
    }
    if (ch) pos.needsUpdate = true;
  }

  function getHairGeos(sid, hSc, did, dst) {
    const k = sid + '>' + did, hit = lruG(hairC, k); if (hit) return hit;
    let ss = null; const list = [], out = [];
    onSk(hSc, o => { ss ||= findEyes(sid, o); if (isHair(o.material?.name)) list.push(o); });
    if (ss) {
      const bas = s => M4().makeBasis(s.rt, s.u, s.f).scale(V3(s.d, s.d, s.d)).setPosition(midOf(s));
      const M = bas(dst).multiply(bas(ss).invert()), v = V3(), n = V3(), nm = new THREE.Matrix3(), mid = midOf(dst);
      for (const o of list) {
        const g = o.geometry, m = M4().multiplyMatrices(M, headSpace(o)), pos = g.attributes.position, nor = g.attributes.normal; nm.getNormalMatrix(m);
        const P = xfPos(pos, m, v), N = nor ? new Float32Array(pos.count * 3) : null, kp = new Uint8Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          if (nor) { n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z; }
          v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(mid);
          kp[i] = v.dot(dst.u) < -.45 * dst.d && v.dot(dst.f) > -.1 * dst.d && Ma(v.dot(dst.rt)) < .95 * dst.d ? 0 : 1;
        }
        const ix = [], src = g.index?.array, cnt = src ? src.length : pos.count;
        for (let t = 0; t < cnt; t += 3) { const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2; if (kp[a] && kp[b] && kp[c]) ix.push(a, b, c); }
        if (!ix.length) continue;
        const geo = makeGeo({ pos: P, norm: N, idx: new Uint32Array(ix) }); if (!nor) geo.computeVertexNormals();
        smoothNormals(geo); tuckBangs({ geometry: geo }, dst, M4()); out.push({ geo, mat: toonOf(o.material) });
      }
    }
    hairC.set(k, out);
    while (hairC.size > 10) {
      const ok = [...hairC.keys()].find(x => !(act && hairC.get(x).some(it => act.pc.some(p => p.m.geometry === it.geo))));
      if (!ok) break;
      for (const it of hairC.get(ok) || []) it.geo.dispose();
      hairC.delete(ok);
    }
    return out;
  }

  const listFor = (b, s) => order.map(id => parts.get(id)).filter(p => p.body === b && p.slot === s);
  const firstPre = b => [...presets.values()].find(p => !b || p.body === b);
  const hairIdOf = p => p?.hair && p.hair !== p.head && UI.hairTargets.has(p.head) && UI.hairStyles.some(h => h[0] === p.hair) && parts.has(p.hair) ? p.hair : null;

  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    let base = presets.get(raw.outfit) || presets.get(raw.preset) || null;
    const body = bodies.has(raw.body) ? raw.body : base?.body || firstPre()?.body || [...bodies.keys()][0] || 'm';
    if (!base || base.body !== body) base = firstPre(body) || {};
    const out = { version: 2, body, preset: presets.has(raw.preset) ? raw.preset : base.id || null, colors: {} };
    for (const s of PARTS) {
      const w = parts.get(raw[s]), fb = parts.get(base[s]);
      out[s] = w?.body === body && w.slot === s ? w.id : fb?.body === body && fb.slot === s ? fb.id : listFor(body, s)[0]?.id;
    }
    const lo = parts.get(out.legs)?.outfit;
    if (UI.lockLegs.has(body + '-' + lo) && parts.get(out.feet)?.outfit !== lo) { const mf = listFor(body, AVC[34]).find(p => p.outfit === lo); if (mf) out.feet = mf.id; }
    out.hair = typeof raw.hair === 'string' && UI.hairStyles.some(h => h[0] === raw.hair) && UI.hairTargets.has(out.head) ? raw.hair : null;
    const cl = (v, a, d) => Number.isInteger(v) && v >= 0 && v < a.length ? v : d;
    out.face = cl(raw.face, UI.faces, 1); out.brow = cl(raw.brow, UI.brows, 0); out.mouth = cl(raw.mouth, UI.mouths, 1); out.cheek = cl(raw.cheek, UI.cheeks, 1);
    const SA = AM.style.acc, hx = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
    out.acc = {};
    for (const [k, v] of Object.entries(raw.acc || {})) if (SA[k] && Array.isArray(v) && SA[k].items.some(it => it[0] === v[0])) out.acc[k] = [v[0], hx(v[1]) ? v[1].toLowerCase() : SA[k].items.find(it => it[0] === v[0])[2]];
    const ci = v => Number.isInteger(v) && v >= -2 && v <= 2 ? v : 0; out.ht = ci(raw.ht); out.hs = ci(raw.hs);
    out.fs = Number.isInteger(raw.fs) && raw.fs >= 0 && raw.fs < AM.style.faceShape.length ? raw.fs : 1; out.ns = Number.isInteger(raw.ns) && raw.ns >= 0 && raw.ns < AM.style.noseShape.length ? raw.ns : 1;
    for (const k of COLORS) { const x = raw.colors?.[k] ?? (raw.preset && base.id === raw.preset ? base.colors?.[k] : null); if (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) out.colors[k] = x.toLowerCase(); }
    return out;
  }

  const sameP = (a, b) => a && b && a.body === b.body && PARTS.every(s => a[s] === b[s]) && (hairIdOf(a) || null) === (hairIdOf(b) || null);
  const dispInst = ins => {
    if (!ins) return;
    ins.mx.stopAllAction(); ins.mx.uncacheRoot(ins.m); ins.w.removeFromParent();
    dispFm(ins); dispAcc(ins);
    for (const pc of ins.pc) pc.m.skeleton?.dispose();
  };
  const playClip = (ins, n, rate = 1) => {
    const nx = ins?.ac[n] || ins?.ac[AVC[25]]; if (!nx) return;
    const r = ins.ac[n] ? n : AVC[25]; nx.setEffectiveTimeScale(rate); if (ins.cl === r) return;
    const old = ins.ac[ins.cl]; nx.reset().setEffectiveWeight(1).play(); if (old && old !== nx) old.crossFadeTo(nx, .16, false); ins.cl = r;
  };

  // 머리 소품 자리: 머리 뼈 공간에서 눈 사이 중점 기준, 눈 간격 단위로 잰 윗머리(머리카락 포함)와 피부 범위
  function headExt(pc, s) {
    const mid = midOf(s), v = V3(), pts = [], e = { x0: 9, x1: -9, y0: 9, y1: -9, z0: 9, z1: -9, sx0: 9, sx1: -9, sz0: 9, sz1: -9 };
    for (const x of pc) {
      if (x.sl !== AVC[32] || !x.m.visible) continue;
      const g = x.m.geometry, pos = g.attributes.position, ix = g.index, M = x.m.isSkinnedMesh ? headSpace(x.m) : null;
      for (const gr of grps(g)) {
        const sk = isSkin(x.src[gr.materialIndex]?.name || x.src[0]?.name);
        for (let k = gr.start, n = Mn(gr.start + gr.count, ix ? ix.count : pos.count); k < n; k += 2) {
          v.fromBufferAttribute(pos, ix ? ix.getX(k) : k); if (M) v.applyMatrix4(M); v.sub(mid);
          const X = v.dot(s.rt) / s.d, Y = v.dot(s.u) / s.d, Z = v.dot(s.f) / s.d;
          if (sk) { e.sx0 = Mn(e.sx0, X); e.sx1 = Mx(e.sx1, X); e.sz0 = Mn(e.sz0, Z); e.sz1 = Mx(e.sz1, Z); }
          if (Y > .3 && pts.length < 4500) pts.push(X, Y, Z);
          if (Y > -.3) { e.x0 = Mn(e.x0, X); e.x1 = Mx(e.x1, X); e.y1 = Mx(e.y1, Y); e.z0 = Mn(e.z0, Z); e.z1 = Mx(e.z1, Z); }
        }
      }
    }
    if (e.sx1 < e.sx0) return null;
    e.pts = pts;
    const fz = Mx(faceDepth(s, .5, 0) ?? -9, faceDepth(s, -.5, 0) ?? -9); e.fz = fz > -9 ? fz : e.sz1 * .85;
    return e;
  }
  // 가방 자리: 윗옷 중 몸통 뼈(배,몸통,가슴)에 붙은 정점을 가슴 뼈 공간으로 옮겨 잰 범위
  function chestFrame(pc, chb) {
    const x = pc.filter(c => c.sl === 'top' && c.m.isSkinnedMesh && !c.src.every(m => isSkin(m.name))).sort((a, b) => b.m.geometry.attributes.position.count - a.m.geometry.attributes.position.count)[0];
    if (!x) return null;
    const sk = x.m.skeleton, ci = sk.bones.indexOf(chb); if (ci < 0) return null;
    // 팔,손,목,머리에 주로 붙은 정점은 빼고 남는 몸통 정점만 잰다
    const keep = new Set(sk.bones.map((b, i) => /Arm|Wrist|Index|Middle|Ring|Pinky|Thumb|Shoulder|Neck|Head|Leg|Foot|^PT/.test(b.name) ? -1 : i).filter(i => i >= 0));
    const M = M4().multiplyMatrices(sk.boneInverses[ci], x.m.bindMatrix), g = x.m.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const f = V3(0, 0, 1).transformDirection(M), u = V3(0, 1, 0).transformDirection(M), rt = V3().crossVectors(u, f).normalize(), v = V3();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
    for (let i = 0; i < pos.count; i++) {
      let bi = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > bw) { bw = w; bi = si.getComponent(i, c); } }
      if (!keep.has(bi)) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(M); const X = v.dot(rt), Y = v.dot(u), Z = v.dot(f); n++;
      x0 = Mn(x0, X); x1 = Mx(x1, X); y0 = Mn(y0, Y); y1 = Mx(y1, Y); z0 = Mn(z0, Z); z1 = Mx(z1, Z);
    }
    if (n < 20) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    return { rt, u, f, o: V3().addScaledVector(rt, cx).addScaledVector(u, cy).addScaledVector(f, cz), w: (x1 - x0) / 2, h: y1 - y0, dz: z1 - cz, back: cz - z0 };
  }
  // 얼굴형과 코: 피부 정점만 머리 공간(눈 사이 중점, 눈 간격 단위)에서 옮긴 복제본. 드로콜, 텍스처 추가 없음
  const shapeC = new Map(), sstep = (a, b, x) => { const t = Mn(1, Mx(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function shapedGeo(m, g0, s, fs, ns) {
    const k = g0.uuid + '|' + fs + '|' + ns; let g = shapeC.get(k); if (g) return g;
    const F = AM.style.faceShape[fs] || [0, 0, 0, 0], N = AM.style.noseShape[ns] || 0, M = headSpace(m), Mi = M.clone().invert(), mid = midOf(s), v = V3();
    g = g0.clone(); const pos = g.attributes.position, n = pos.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    let chin = 0, base = 0, bn = 0, zf = -9;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(M).sub(mid); X[i] = v.dot(s.rt) / s.d; Y[i] = v.dot(s.u) / s.d; Z[i] = v.dot(s.f) / s.d;
      zf = Mx(zf, Z[i]);
    }
    const bnd = g0.userData.bnd; let bY = -9;
    if (bnd) for (let i = 0; i < n; i++) if (bnd[i] && Y[i] < -.4) bY = Mx(bY, Y[i]); // 목 쪽 열린 가장자리(위쪽 가장자리는 머리카락 속)
    for (let i = 0; i < n; i++) {
      if (Z[i] > zf - 1.2 && Y[i] > bY + .3) chin = Mn(chin, Y[i]);
      if (Ma(X[i]) > .38 && Ma(X[i]) < .55 && Y[i] < -.15 && Y[i] > -.7 && Z[i] > zf - .8) { base += Z[i]; bn++; }
    }
    base = bn ? base / bn : zf - .2;
    const [slim, round, short, egg] = F;
    for (let i = 0; i < n; i++) {
      let x = X[i], y = Y[i], z = Z[i];
      // 앞쪽(얼굴) 정점만, 눈 아래부터 턱까지 점점 세게. 목 아래와 뒤통수는 그대로
      const front = sstep(zf - 2, zf - .9, z), jw = sstep(-.2, chin, y) * front * (bY > -9 ? sstep(bY, bY + .3, y) : 1);
      if (jw > 0) {
        const cheek = 4 * jw * (1 - jw);
        x *= 1 - slim * jw * jw - egg * jw + round * cheek;
        y += short * jw * jw - slim * .08 * jw;
        z -= short * .25 * jw * jw;
      }
      if (N) { const nw = (1 - sstep(.12, .38, Ma(x))) * sstep(-.05, -.25, y) * (1 - sstep(-.6, -.85, y)); if (nw > 0 && z > base) z = base + (z - base) * (1 + N * nw); }
      if (x === X[i] && y === Y[i] && z === Z[i]) continue;
      v.copy(mid).addScaledVector(s.rt, x * s.d).addScaledVector(s.u, y * s.d).addScaledVector(s.f, z * s.d).applyMatrix4(Mi);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); g.computeBoundingSphere();
    shapeC.set(k, g);
    while (shapeC.size > 12) { const old = [...shapeC.keys()].find(q => !(act && act.pc.some(x => x.m.geometry === shapeC.get(q)))); if (!old) break; shapeC.get(old).dispose(); shapeC.delete(old); }
    return g;
  }
  const dispAcc = ins => { for (const m of ins.am) { m.removeFromParent(); m.geometry.dispose(); } ins.am = []; ins.ak = ''; };
  function dressInst(ins, p) {
    const k = 1 + .04 * (p.ht | 0), hk = 1 + .07 * (p.hs | 0);
    ins.w.scale.setScalar(ins.sc0 * k); ins.w.position.y = ins.wy = -ins.minY * ins.sc0 * k;
    ins.sh.forEach((e, i) => { e[1] = ins.sh0[i][1].clone(); if (e[0].name === AVC[23]) e[1].multiplyScalar(hk); e[0].scale.copy(e[1]); });
    const fk = (p.fs ?? 1) + '|' + (p.ns ?? 1);
    if (ins.fsk !== fk && ins.sp) {
      ins.fsk = fk;
      for (const x of ins.pc) if (x.sl === AVC[32] && x.m.isSkinnedMesh && x.src.length === 1 && isSkin(x.src[0].name) && x.m.geometry.userData.bty !== undefined || x.g0) {
        x.g0 ||= x.m.geometry; x.m.geometry = (p.fs ?? 1) || (p.ns ?? 1) ? shapedGeo(x.m, x.g0, ins.sp, p.fs ?? 1, p.ns ?? 1) : x.g0;
      }
    }
    const ak = JSON.stringify(p.acc || {}); if (ins.ak === ak) return;
    dispAcc(ins); ins.ak = ak;
    const add = (g, par) => { if (!g || !par) return; const m = Object.assign(new THREE.Mesh(g, accMat), { name: 'avatar-acc', castShadow: shCast, frustumCulled: false }); par.add(m); ins.am.push(m); };
    accMat.gradientMap ||= gradMap();
    if (ins.hx) add(buildHeadAcc(ins.sp, ins.hx, p.acc || {}, darkHex), ins.hb);
    if (ins.cb) add(buildBackAcc(ins.cb, p.acc || {}, darkHex), ins.chb);
  }

  async function buildInst(p) {
    const body = bodies.get(p.body), hId = hairIdOf(p);
    const [base, hGltf, ...pg] = await Promise.all([fGltf(body.url), hId ? fGltf(parts.get(hId).url) : null, ...PARTS.map(s => fGltf(parts.get(p[s]).url))]);
    const model = base.scene.clone(true), byN = new Map(), pc = []; let sp = null;
    model.traverse(o => { if (o.name) byN.set(o.name, o); });
    PARTS.forEach((sl, i) => onSk(pg[i].scene, src => {
      floatGeo(src.geometry); if (sl === AVC[32] && !Array.isArray(src.material) && isSkin(src.material?.name)) beautify(src.geometry); smoothNormals(src.geometry); src.material = toonAll(src.material);
      const m = new THREE.SkinnedMesh(src.geometry, src.material); m.name = src.name; m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale);
      (byN.get(src.parent?.name) || model).add(m);
      const bones = src.skeleton.bones.map(b => byN.get(b.name)); if (bones.some(b => !b)) throw Error(p[sl]);
      m.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix); m.castShadow = shCast; m.receiveShadow = m.frustumCulled = false;
      pc.push({ m, src: [].concat(src.material), sl, mn: mainMat(src) });
      if (sl === AVC[32]) sp ||= findEyes(p.head, src);
    }));
    if (sp) {
      onSk(pg[0].scene, src => { if (!isSkin(src.material?.name) && !isFace(src.material?.name)) tuckBangs(src, sp); });
      if (!sp.sf) {
        const list = [], v = V3();
        onSk(pg[0].scene, o => {
          if (!isSkin(o.material?.name)) return;
          const m = headSpace(o); if (!m) return;
          list.push(new THREE.Mesh(makeGeo({ pos: xfPos(o.geometry.attributes.position, m, v), idx: o.geometry.index?.array.slice() }), sideMat));
        });
        sp.sf = list; sp.dp = new Map();
      }
    }
    const hb = byN.get(AVC[23]);
    if (hId && sp && hb) {
      const hg = getHairGeos(hId, hGltf.scene, p.head, sp);
      if (hg.length) {
        for (const x of pc) if (x.sl === AVC[32] && x.src.some(m => isHair(m.name))) x.m.visible = false;
        for (const { geo, mat } of hg) { const m = Object.assign(new THREE.Mesh(geo, mat), { name: AVC[10], castShadow: shCast }); hb.add(m); pc.push({ m, src: [mat], sl: AVC[32], mn: 0 }); }
      }
    }
    // 원래 옷,머리 색(평가용)
    for (const x of pc) {
      const m0 = x.src[x.mn];
      if (x.sl !== AVC[32] && m0?.color) origC.set(p[x.sl], '#' + m0.color.getHexString());
      if (x.sl === AVC[32] && x.m.visible) { const hm = x.src.find(s => isHair(s.name) && s.color); if (hm) origH.set(hId || p.head, '#' + hm.color.getHexString()); }
    }
    const hx = sp && hb ? headExt(pc, sp) : null, chb = byN.get('Chest'), cb = chb ? chestFrame(pc, chb) : null;
    const sh = []; model.traverse(o => { if (!o.isMesh) for (const [re, v] of PRULES) if (re.test(o.name)) { sh.push([o, v]); break; } });
    for (const [b, v] of sh) b.scale.copy(v);
    if (!meas.has(p.body)) { model.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(model, true); meas.set(p.body, [b.max.y - b.min.y, b.min.y]); }
    const [ht, minY] = meas.get(p.body), sc = 1.76 / Mx(.8, ht), w = Object.assign(new THREE.Group(), { name: AVC[8] });
    w.scale.setScalar(sc); w.position.set(0, -minY * sc, 0); w.add(model);
    const mx = new THREE.AnimationMixer(model), ac = {};
    for (const [k, n] of Object.entries(clipN)) {
      const cl = base.animations.find(x => x.name === n); if (!cl) continue;
      const a = mx.clipAction(cl); if (k === AVC[24]) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else if (reT(6, k)) a.setLoop(THREE.LoopOnce, 1);
      ac[k] = a;
    }
    return { sc0: sc, minY, hx, chb, cb, sh0: sh.map(([b, v]) => [b, v.clone()]), ak: '', am: [], pb: PB.map(n => byN.get(n)), wy: w.position.y, p: { body: p.body, head: p.head, top: p.top, legs: p.legs, feet: p.feet, hair: hId }, hId: p.head, sp, hb, sh, w, m: model, mx, ac, pc, cl: null, fk: '', fm: null, lk: '' };
  }

  function paintInst(ins, p) {
    dressInst(ins, p);
    let hh = p.brow ? p.colors?.hair || '' : '';
    if (p.brow && !hh) {
      let b = null, bc = -1;
      for (const x of ins.pc) if (x.sl === AVC[32] && x.m.visible) { const m = x.src.find(s => isHair(s.name) && s.color), cnt = x.m.geometry.attributes.position.count; if (m && cnt > bc) { bc = cnt; b = m; } }
      hh = b ? '#' + b.color.getHexString() : AVC[29];
    }
    const fk = `${p.face}|${ins.hId}|${p.brow}|${p.mouth}|${p.cheek}|${hh}`;
    if (ins.fk !== fk) {
      ins.fk = fk; dispFm(ins);
      if (ins.sp && ins.hb && (ins.fm = buildFaceMesh(ins.sp, p.face, { brow: p.brow, mouth: p.mouth, cheek: p.cheek, hair: hh }))) ins.hb.add(ins.fm);
      ins.lk = '';
    }
    const lk = `${JSON.stringify(p.colors)}|${p.face}|${p.brow}`; if (ins.lk === lk) return; ins.lk = lk;
    const hasH = ins.pc.some(x => x.sl === AVC[32] && x.src.some(s => isHair(s.name)));
    for (const x of ins.pc) {
      const hex = p.colors[COP[x.sl]], sk = p.colors.skin || DEF_SKIN;
      const ms = x.src.map((s, i) => isSkin(s.name) ? paintFor(s, sk, reT(4, s.name))
        : (x.sl === AVC[32] ? hasH && isHair(s.name) : i === x.mn) ? paintFor(s, hex, 0)
          : (x.sl === AVC[32] && ins.sp && ((p.face && isEye(s.name) && i !== x.mn) || (p.brow && reT(5, s.name)))) ? hideMat : s);
      x.m.material = ms.length > 1 ? ms : ms[0];
    }
  }

  async function wear(p) {
    const gen = ++lGen; status = 'loading';
    try {
      const reuse = act && sameP(act.p, p), ins = reuse ? act : await buildInst(p);
      if (gen !== lGen) { if (!reuse) dispInst(ins); return false; }
      paintInst(ins, p);
      if (!reuse) {
        playClip(ins, AVC[25], 1); ins.mx.update(0); for (const [b, v] of ins.sh) b.scale.copy(v);
        const old = act; act = ins; const host = skins.casual;
        if (host) { for (const c of host.children) if (c.name !== AVC[22] && c !== ins.w) c.visible = false; if (ins.w.parent !== host) host.add(ins.w); ins.w.visible = true; }
        if (old) dispInst(old);
      }
      prof = p; status = 'ready'; return true;
    } catch (e) { if (gen === lGen) { status = act ? 'ready' : 'error'; console.warn(e); } return false; }
  }

  const ensureReady = () => (readyP ||= (async () => {
    const res = await fetch(resA(MPATH)); if (!res.ok) throw Error(res.status);
    const m = await res.json(); clipN = { ...clipN, ...m.clips };
    for (const [id, b] of Object.entries(m.bodies || {})) bodies.set(id, { id, ...b, url: resA(ADIR + b.anims) });
    for (const p of m.parts || []) if (p.id && p.file && PARTS.includes(p.slot)) { if (!parts.has(p.id)) order.push(p.id); parts.set(p.id, { ...p, url: resA(ADIR + p.file) }); }
    for (const p of m.presets || []) if (p.id) presets.set(p.id, p);
    await wear(normalize(ldJ(SKEY) || { preset: AVC[21], face: 1, mouth: 1 })); return true;
  })().catch(e => { readyP = null; status = 'error'; console.warn(e); return false; }));

  async function apply(raw, persist = true) {
    await ensureReady(); const ok = await wear(normalize(raw));
    if (ok && wOpen) { draft = normalize(prof); renderWardrobe(); }
    if (ok && persist) { svJ(SKEY, prof); svJ(PKEY, 'avatar'); }
    return ok;
  }

  const c3 = h => h ? h.slice(1).match(/../g).map(x => (parseInt(x, 16) >> 4).toString(16)).join('') : 'zzz';
  const encode = (p = prof) => !p || !order.length ? [] : ['a' + p.body + PARTS.map(s => Mx(0, order.indexOf(p[s])).toString(36).padStart(2, '0')).join('') + c3(p.colors?.top) + c3(p.colors?.hair), 'aw' + (p.face | 0).toString(36) + c3(p.colors?.bottom) + c3(p.colors?.skin) + c3(p.colors?.shoes)];

  function ensureUI() {
    const tb = D.getElementById(AVC[18]), AU = AM.ui;
    if (tb && !D.getElementById(AVC[11])) {
      topBtn = mkEl('button', { id: AVC[11], textContent: AU.btn, title: AU.title, onclick: () => { toggleWardrobe(); topBtn.blur(); } });
      tb.insertBefore(topBtn, tb.children[1] || null);
    }
    if (!D.getElementById('avatar-style-css')) mkEl('link', { id: 'avatar-style-css', rel: 'stylesheet', href: new URL('avatar-style.css', import.meta.url).href }, D.head);
    if (!panelEl) {
      panelEl = mkEl('div', { id: AVC[7], className: 'glass', innerHTML: AU.panelHtml }, D.body);
      const $ = s => panelEl.querySelector(s); bodyEl = $(AVC[17]);
      $(AVC[12]).onclick = $(AVC[13]).onclick = () => toggleWardrobe(false);
      $(AVC[14]).onclick = () => { waveT = 1.6; };
      $(AVC[15]).onclick = () => runGen();
      $(AVC[16]).onclick = async () => { if (await apply(draft, true)) { waveT = 1.6; closeW(true); onToast?.(AU.saved); } };
    }
  }

  const sCtx = () => ({
    S: AM.style, part: id => parts.get(id), list: listFor, hairTargets: UI.hairTargets, hairStyles: UI.hairStyles.filter(h => parts.has(h[0])),
    orig: id => origC.get(id) || null, origHair: p => origH.get(hairIdOf(p) || p.head) || null, defSkin: DEF_SKIN, swatch: UI.swatch,
    nFace: UI.faces.length, nBrow: UI.brows.length, nMouth: UI.mouths.length, nCheek: UI.cheeks.length,
  });
  const fill = (t, ...a) => a.reduce((s, v, i) => s.replace('{' + i + '}', v), t);
  function runGen() {
    const r = generate(sCtx(), normalize, { vibe: genOpt.vibe, theme: genOpt.theme }), T = AM.style.txt;
    genMsg = { line: fill(T.genRes, r.n, r.avg, r.best, r.final), fixed: r.fixed }; critMsg = null;
    draft = r.p; tab = 'look'; wear(draft); renderWardrobe();
  }

  function renderWardrobe() {
    if (!bodyEl || !draft) return; bodyEl.replaceChildren();
    const AU = AM.ui, S = AM.style, T = S.txt, dc = draft.colors, mk = (t, c, tx, p = bodyEl) => mkEl(t, { ...(c && { className: c }), ...(tx != null && { textContent: tx }) }, p);
    const btn = (c, tx, p, on, fn) => { const b = mk('button', c, tx, p); b.type = 'button'; if (on != null) b.setAttribute(AVC[20], String(on)); b.onclick = fn; return b; };
    const setD = nx => { draft = normalize(nx); critMsg = null; wear(draft); renderWardrobe(); };
    const sec = (l, p = bodyEl) => { const r = mk('div', 'aw-sec', null, p); mk('b', '', l, r); return mk('div', AVC[1], null, r); };
    const chips = (l, opts, cur, fn) => { const c = sec(l); for (const [v, tx] of opts) btn(AVC[2], tx, c, cur === v, () => fn(v)); return c; };
    const swRow = (l, cur, list, fn, orig) => {
      const r = mk('div', AVC[0]); mk('b', '', l, r); const sw = mk('div', AVC[5], null, r);
      if (orig) btn(AVC[6], '', sw, !cur, () => fn(null)).title = AU.origColor;
      for (const hex of list) btn('', '', sw, cur === hex, () => fn(hex)).style.background = hex;
      const pc = mkEl('input', { type: 'color', value: cur || AVC[31], onchange: () => fn(pc.value.toLowerCase()) }, sw);
    };
    const setC = (k, v) => { const c = { ...dc }; if (v) c[k] = v; else delete c[k]; setD({ ...draft, colors: c }); };
    // 평가 상자
    const cr = critique(draft, sCtx()), cb = mk('div', 'aw-crit');
    const ch = mk('div', 'aw-crit-h', null, cb); mk('b', '', T.critic, ch); mk('span', 'aw-score', fill(T.score, cr.score), ch); mk('span', 'aw-grade', cr.grade, ch);
    for (const g of cr.good) mk('div', 'aw-good', g, cb);
    for (const n of cr.notes.slice(0, 3)) mk('div', 'aw-bad', n.msg, cb);
    if (critMsg) for (const m of critMsg) mk('div', 'aw-done', m, cb);
    if (cr.notes.length) btn('aw-fix', T.fix, cb, null, () => { const r = improve(draft, sCtx(), normalize); critMsg = r.fixed.length ? r.fixed : [T.noIssue]; draft = r.p; wear(draft); renderWardrobe(); });
    mk('div', 'aw-fine', T.fiction, cb);
    // 탭
    const tb = mk('div', 'aw-tabs');
    for (const [id, l] of S.tabs) btn('aw-tab', l, tb, tab === id, () => { tab = id; renderWardrobe(); });
    const fB = () => ({ face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek, acc: draft.acc, ht: draft.ht, hs: draft.hs, fs: draft.fs, ns: draft.ns });
    const partChips = (sl, l) => {
      const lo = parts.get(draft.legs)?.outfit, rawL = listFor(draft.body, sl), list = sl === AVC[34] && UI.lockLegs.has(draft.body + '-' + lo) ? rawL.filter(p => p.id === draft.feet) : rawL;
      chips(l, list.map(p => [p.id, p.label?.[0] || p.id]), draft[sl], v => setD({ ...draft, preset: null, [sl]: v }));
    };
    if (tab === 'look') {
      const g = mk('div', 'aw-gen');
      chips(T.genMood, S.vibeLabel, genOpt.vibe, v => { genOpt.vibe = v; renderWardrobe(); });
      chips(T.genTheme, S.themeLabel, genOpt.theme, v => { genOpt.theme = v; renderWardrobe(); });
      btn('aw-genb', T.gen, g, null, runGen); bodyEl.appendChild(g);
      if (genMsg) { mk('div', 'aw-genr', genMsg.line, g); for (const m of genMsg.fixed) mk('div', 'aw-done', m, g); }
      const pC = sec(T.presets);
      for (const pr of presets.values()) btn(AVC[2], pr.label?.[0] || pr.id, pC, draft.preset === pr.id && PARTS.every(s => draft[s] === pr[s]), () => setD({ ...pr, preset: pr.id, ...fB(), colors: { ...(pr.colors || {}), hair: dc.hair || AVC[30], ...(dc.skin && { skin: dc.skin }) } }));
      const L = ldJ(LOOKS, []), lc = sec(T.looks);
      for (let i = 0; i < 4; i++) {
        const r = mk('div', 'aw-look', null, lc), has = L[i] && typeof L[i] === 'object';
        const lb = btn(AVC[2], has ? fill(T.lookN, i + 1) : T.empty, r, null, () => has && setD(L[i])); lb.disabled = !has;
        btn('aw-save', T.save, r, null, () => { L[i] = structuredClone(draft); svJ(LOOKS, L); onToast?.(fill(T.savedLook, i + 1)); renderWardrobe(); });
      }
    } else if (tab === 'face') {
      const fA = { face: UI.faces, brow: UI.brows, mouth: UI.mouths, cheek: UI.cheeks };
      chips(S.faceLabel, S.faceShapeLabel.map((n, i) => [i, n]), draft.fs ?? 1, v => setD({ ...draft, fs: v }));
      chips(S.noseLabel, S.noseShapeLabel.map((n, i) => [i, n]), draft.ns ?? 1, v => setD({ ...draft, ns: v }));
      for (const [k, l] of AU.faceRows) chips(l, fA[k].map((n, i) => [i, n]), draft[k] | 0, v => setD({ ...draft, [k]: v }));
      swRow(UI.colorLabel.skin, dc.skin, UI.swatch.skin, v => setC('skin', v), true);
    } else if (tab === 'hair') {
      partChips(AVC[32], UI.slotLabel.head);
      if (UI.hairTargets.has(draft.head)) {
        const opts = [[null, AU.origHair], ...UI.hairStyles.filter(h => parts.has(h[0]) && h[0] !== draft.head)];
        chips(AU.hair, opts, draft.hair || null, v => setD({ ...draft, hair: v }));
      }
      swRow(UI.colorLabel.hair, dc.hair, UI.swatch.hair, v => setC('hair', v), true);
    } else if (tab === 'outfit') {
      for (const sl of ['top', 'legs', 'feet']) partChips(sl, UI.slotLabel[sl]);
      for (const k of ['top', 'bottom', 'shoes']) swRow(UI.colorLabel[k], dc[k], UI.swatch[k], v => setC(k, v), true);
    } else if (tab === 'acc') {
      for (const [k, a] of Object.entries(S.acc)) {
        const cur = draft.acc?.[k];
        chips(a.label, [[null, T.none], ...a.items.map(it => [it[0], it[1]])], cur?.[0] || null, v => setD({ ...draft, acc: { ...draft.acc, [k]: v ? [v, cur?.[1] && cur[0] ? cur[1] : a.items.find(it => it[0] === v)[2]] : null } }));
        if (cur?.[0]) swRow(a.cl, cur[1], S.accSwatch, v => setD({ ...draft, acc: { ...draft.acc, [k]: [cur[0], v || a.items.find(it => it[0] === cur[0])[2]] } }));
      }
    } else if (tab === 'body') {
      chips(AU.body, [...bodies].map(([id, b]) => [id, b.label?.[0] || id]), draft.body, v => v !== draft.body && setD({ body: v, ...fB(), colors: dc }));
      for (const [k, l] of S.shapeLabel) chips(l, S.shapeOpt.map((n, i) => [i - 2, n]), draft[k] | 0, v => setD({ ...draft, [k]: v }));
    }
  }

  function closeW(kept) {
    wOpen = false; if (panelEl) panelEl.style.display = 'none';
    for (const id of [AVC[19], 'mini']) { const j = D.getElementById(id); if (j) j.style.display = ''; }
    if (!kept && before) { wear(before); if (prevSk === 'suit') setSkinMode?.('suit', true); }
    if (camR) { Object.assign(st, camR); camR = null; }
    before = null;
  }

  async function toggleWardrobe(force) {
    ensureUI(); const nx = force != null ? !!force : !wOpen; if (nx === wOpen) return wOpen;
    if (!nx) { closeW(false); return false; }
    D.pointerLockElement && D.exitPointerLock(); if (st.mode === 'drive') setMode?.(AVC[26]);
    prevSk = getPerson?.() === skins.suit ? 'suit' : 'avatar'; setSkinMode?.('avatar', true); wOpen = true;
    for (const id of [AVC[19], 'mini']) { const j = D.getElementById(id); if (j) j.style.display = 'none'; }
    panelEl.style.display = 'flex'; bodyEl.textContent = AM.ui.loading;
    camR = { camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist };
    const hit = coll?.push(V3(st.pos.x + Ms(st.yaw) * 2.8, st.pos.y + 1, st.pos.z + Mc(st.yaw) * 2.8), .4, st.pos.y + 1);
    st.camYaw = hit ? st.yaw + PI : st.yaw; st.camPitch = .1; st.camDist = 2.8; genMsg = critMsg = null; st.lastMouse = performance.now();
    await ensureReady(); if (!wOpen) return false;
    before = prof ? structuredClone(prof) : null; draft = normalize(before || {}); renderWardrobe(); return true;
  }

  // 공중,착지 상태: air 공중 시간, fallW,jumpW 0~1 가중치(부드럽게), landT 착지 웅크림, hitT 세게 떨어졌을 때 비틀
  const mo = { air: 0, vy: 0, fallW: 0, jumpW: 0, landT: 0, hitT: 0, t: 0, force: null, sitT: 0, sitW: 0 };
  const ease = (a, b, k) => a + (b - a) * Mn(1, k);
  function overlay(ins) {
    const [aL, aR, fL, fR, uL, uR, lL, lR, to, hd, ftL, ftR] = ins.pb, { fallW: fw, jumpW: jw, sitW: sw, t } = mo, lw = mo.landT > 0 ? Ms(PI * Mn(1, mo.landT / .32)) : 0;
    // 착지 웅크림 .2, 앉기 .45: 무릎을 접으면 엉덩이가 내려가야 발이 바닥,엉덩이가 의자에 닿는다
    ins.w.position.y = ins.wy - .2 * lw - .45 * sw; for (const f of [ftL, ftR]) if (f) f.matrixAutoUpdate = true;
    if (fw < .01 && jw < .01 && lw < .01 && sw < .01) return;
    // 발 뼈는 Root에 붙은 IK식이라 무릎을 굽혀도 안 따라온다: 덧입히기 전 정강이 기준 상대 행렬을 재 두었다가 다시 붙인다
    const feet = [[lL, ftL], [lR, ftR]].filter(([l, f]) => l && f);
    ins.m.updateMatrixWorld(true);
    feet.forEach(([l, f], i) => _r[i].copy(l.matrixWorld).invert().multiply(f.matrixWorld));
    const [ax, ay, az] = POSE.arm, [fx, fy, fz] = POSE.fore, F = [0, 0], K = [0, 0];
    const arm = (k, s) => { rotB(aL, ax * k, ay * k, az * k); rotB(aR, -ax * (s ?? k), -ay * (s ?? k), -az * (s ?? k)); };
    if (fw > .01) {
      const sL = Ms(t * 13) * .45, sR = Ms(t * 13 + 2.1) * .45, pL = Ms(t * 9) * .55;
      // 팔: 옆으로 번쩍 들고 허우적, 아래팔도 흔들림. 다리: 자전거 페달처럼 번갈아
      arm((1.25 + sL) * fw, (1.25 + sR) * fw);
      rotB(fL, fx * (.5 + sR) * fw, fy * (.5 + sR) * fw, fz * (.5 + sR) * fw); rotB(fR, -fx * (.5 + sL) * fw, -fy * (.5 + sL) * fw, -fz * (.5 + sL) * fw);
      F[0] += (.35 - pL) * fw; F[1] += (.35 + pL) * fw; K[0] += (.7 - pL * .6) * fw; K[1] += (.7 + pL * .6) * fw;
      rotB(to, -.18 * fw, 0, 0); rotB(hd, -.25 * fw, Ms(t * 5) * .2 * fw, 0);
    }
    // 앉기: 허벅지 앞으로 90도, 정강이 아래로(벤치,의자, city-interact가 매 프레임 sit()을 부름)
    if (sw > .01) { F[0] += 1.5 * sw; F[1] += 1.5 * sw; K[0] += 1.5 * sw; K[1] += 1.5 * sw; arm(.12 * sw); }
    if (jw > .01) { arm(.55 * jw); F[0] += .75 * jw; F[1] += .25 * jw; K[0] += 1.1 * jw; K[1] += .55 * jw; }
    if (lw > .01) { arm(.35 * lw); F[0] += .7 * lw; F[1] += .7 * lw; K[0] += 1.25 * lw; K[1] += 1.25 * lw; rotB(to, .3 * lw, 0, 0); }
    // 다리는 체형마다 로컬 축이 달라 몸 기준 좌우축(월드)으로 돌린다: 허벅지는 앞으로, 정강이는 뒤로 접기
    const A = V3(0, 1, 0).cross(ins.w.getWorldDirection(V3())).normalize();
    [[uL, lL], [uR, lR]].forEach(([u, l], i) => { if (!u || !l) return; rotW(u, A, -F[i]); u.updateMatrixWorld(true); rotW(l, A, K[i]); });
    // 오른발 뼈는 거울 행렬이라 decompose하면 뒤집힌다: 행렬을 그대로 넣는다
    feet.forEach(([l, f], i) => { l.updateWorldMatrix(true, false); f.matrix.copy(_m.copy(f.parent.matrixWorld).invert().multiply(l.matrixWorld).multiply(_r[i])); f.matrixAutoUpdate = false; f.matrixWorldNeedsUpdate = true; });
  }

  function update(dt, state, fleet, velVec) {
    if (!act || getPerson?.() !== skins.casual || !skins.casual.visible) return;
    const spd = velVec ? Mh(velVec.x, velVec.z) : 0; let cl = AVC[25], rt = 1;
    const walkAir = state.mode === 'walk' && !state.onGround && !fleet?.paraOpen, f = mo.force;
    mo.t += dt;
    if (walkAir) { mo.air += dt; mo.vy = state.vy ?? 0; }
    else if (mo.air > 0) { if (mo.air > .3 && mo.vy < -5) mo.landT = .32; if (mo.vy < -17) mo.hitT = .7; mo.air = 0; }
    mo.landT = f === 'land' ? .16 : Mx(0, mo.landT - dt); mo.hitT = f === 'hit' ? .3 : Mx(0, mo.hitT - dt);
    const falling = f === 'fall' || (walkAir && mo.air > .3 && mo.vy < -3), jumping = f === 'jump' || (walkAir && !falling && mo.vy > 0);
    mo.sitT = f === 'sit' ? .2 : Mx(0, mo.sitT - dt); mo.sitW = ease(mo.sitW, mo.sitT > 0 ? 1 : 0, dt * 9);
    mo.fallW = ease(mo.fallW, falling ? 1 : 0, dt * 8); mo.jumpW = ease(mo.jumpW, jumping ? 1 : 0, dt * 10);
    if (waveT > 0) { waveT = Mx(0, waveT - dt); cl = AVC[28]; }
    else if (mo.hitT > 0) cl = 'hit';
    else if (state.mode === 'fly' || fleet?.paraOpen) { cl = AVC[27]; rt = .72; }
    else if (walkAir || falling || jumping || mo.landT > 0 || mo.sitT > 0) cl = AVC[25];
    else if (spd > 5.8) { cl = AVC[27]; rt = Mn(1.45, Mx(.85, spd / 9)); }
    else if (spd > .35) { cl = AVC[26]; rt = Mn(1.45, Mx(.75, spd / 4.2)); }
    // 덧입힌 회전이 쌓이지 않게: 클립이 안 쓰는 뼈는 지난 프레임의 깨끗한 값으로 되돌린 뒤 믹서를 돌린다
    const pq = act.pq ||= act.pb.map(b => b?.quaternion.clone());
    act.pb.forEach((b, i) => b && b.quaternion.copy(pq[i]));
    playClip(act, cl, rt); act.mx.update(dt); for (const [b, v] of act.sh) b.scale.copy(v);
    act.pb.forEach((b, i) => b && pq[i].copy(b.quaternion)); overlay(act);
  }
  ensureUI();
  return {
    get status() { return status; }, get ready() { return status === 'ready'; }, get wardrobeOpen() { return wOpen; },
    get profile() { return prof ? structuredClone(prof) : null; },
    get presets() { return [...presets.values()].map(p => ({ id: p.id, body: p.body, label: p.label?.[0] || p.id })); },
    get parts() { return order.map(id => { const p = parts.get(id); return { id, body: p.body, slot: p.slot, label: p.label?.[0] || p.id }; }); },
    get clip() { return act?.cl || null; },
    setShadowCast(v) { shCast = !!v; for (const x of act?.pc || []) x.m.castShadow = shCast; },
    ensureReady, apply, toggleWardrobe, wave: () => { waveT = 1.6; }, encode, update, set motion(v) { mo.force = v || null; }, sit() { mo.sitT = .2; }, pose: POSE,
    dispose() {
      closeW(true); dispInst(act); act = null;
      for (const l of hairC.values()) for (const it of l) it.geo.dispose(); hairC.clear();
      for (const m of paintC.values()) m.dispose(); paintC.clear();
      panelEl?.remove(); topBtn?.remove();
    },
  };
}
