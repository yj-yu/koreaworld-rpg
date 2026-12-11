// Quaternius 모듈러 아바타 매니저 & 커스터마이징 UI
// 번들 밖 모듈(src/lazy-entry.js가 extMod('avatar')로 부름). 쓰는 번들 함수와 three는 __koopLib로 받는다. CSS는 src/avatar/avatar.css(번들)
const { THREE, GLTFLoader, lruG, mkEl, ldJ, svJ, makeGeo, getSh } = globalThis.__koopLib;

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
const toonC = new Map();
const toonOf = m => {
  if (!m || m.isMeshToonMaterial || !m.color) return m;
  let t = toonC.get(m.uuid);
  if (!t) {
    t = new THREE.MeshToonMaterial({ name: m.name, color: m.color.clone(), map: m.map || null, gradientMap: gradMap(), side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest || 0 });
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
  const bodies = new Map(), parts = new Map(), presets = new Map(), order = [];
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
    for (const k of COLORS) { const x = raw.colors?.[k] ?? (raw.preset && base.id === raw.preset ? base.colors?.[k] : null); if (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) out.colors[k] = x.toLowerCase(); }
    return out;
  }

  const sameP = (a, b) => a && b && a.body === b.body && PARTS.every(s => a[s] === b[s]) && (hairIdOf(a) || null) === (hairIdOf(b) || null);
  const dispInst = ins => {
    if (!ins) return;
    ins.mx.stopAllAction(); ins.mx.uncacheRoot(ins.m); ins.w.removeFromParent();
    dispFm(ins);
    for (const pc of ins.pc) pc.m.skeleton?.dispose();
  };
  const playClip = (ins, n, rate = 1) => {
    const nx = ins?.ac[n] || ins?.ac[AVC[25]]; if (!nx) return;
    const r = ins.ac[n] ? n : AVC[25]; nx.setEffectiveTimeScale(rate); if (ins.cl === r) return;
    const old = ins.ac[ins.cl]; nx.reset().setEffectiveWeight(1).play(); if (old && old !== nx) old.crossFadeTo(nx, .16, false); ins.cl = r;
  };

  async function buildInst(p) {
    const body = bodies.get(p.body), hId = hairIdOf(p);
    const [base, hGltf, ...pg] = await Promise.all([fGltf(body.url), hId ? fGltf(parts.get(hId).url) : null, ...PARTS.map(s => fGltf(parts.get(p[s]).url))]);
    const model = base.scene.clone(true), byN = new Map(), pc = []; let sp = null;
    model.traverse(o => { if (o.name) byN.set(o.name, o); });
    PARTS.forEach((sl, i) => onSk(pg[i].scene, src => {
      floatGeo(src.geometry); smoothNormals(src.geometry); src.material = toonAll(src.material);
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
    return { pb: PB.map(n => byN.get(n)), wy: w.position.y, p: { body: p.body, head: p.head, top: p.top, legs: p.legs, feet: p.feet, hair: hId }, hId: p.head, sp, hb, sh, w, m: model, mx, ac, pc, cl: null, fk: '', fm: null, lk: '' };
  }

  function paintInst(ins, p) {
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
    if (!panelEl) {
      panelEl = mkEl('div', { id: AVC[7], className: 'glass', innerHTML: AU.panelHtml }, D.body);
      const $ = s => panelEl.querySelector(s), ri = n => Mf(Mrnd() * n), pk = a => a[ri(a.length)]; bodyEl = $(AVC[17]);
      $(AVC[12]).onclick = $(AVC[13]).onclick = () => toggleWardrobe(false);
      $(AVC[14]).onclick = () => { waveT = 1.6; };
      $(AVC[15]).onclick = () => {
        const b = pk([...bodies.keys()]) || 'm', raw = { body: b, colors: {} };
        for (const s of PARTS) raw[s] = pk(listFor(b, s))?.id;
        raw.face = ri(UI.faces.length); raw.brow = Mrnd() < .5 ? 0 : ri(UI.brows.length); raw.mouth = ri(UI.mouths.length); raw.cheek = Mrnd() < .5 ? 0 : ri(UI.cheeks.length);
        for (const k of COLORS) if (Mrnd() < .65) raw.colors[k] = pk(UI.swatch[k]);
        raw.colors.hair = UI.swatch.hair[ri(4)];
        if (UI.hairTargets.has(raw.head) && Mrnd() < .7) raw.hair = pk(UI.hairStyles)[0];
        draft = normalize(raw); wear(draft); renderWardrobe();
      };
      $(AVC[16]).onclick = async () => { if (await apply(draft, true)) { waveT = 1.6; closeW(true); onToast?.(AU.saved); } };
    }
  }

  function renderWardrobe() {
    if (!bodyEl || !draft) return; bodyEl.replaceChildren();
    const AU = AM.ui, dc = draft.colors, mk = (t, c, tx, p = bodyEl) => mkEl(t, { ...(c && { className: c }), ...(tx != null && { textContent: tx }) }, p);
    const btn = (c, tx, p, on, fn) => { const b = mk('button', c, tx, p); b.type = 'button'; if (on != null) b.setAttribute(AVC[20], String(on)); b.onclick = fn; return b; };
    const setD = nx => { draft = nx; wear(draft); renderWardrobe(); };
    const step = (l, tx, fn, dis = false) => { const r = mk('div', AVC[0]); mk('b', '', l, r); const a = btn(AVC[3], '◀', r, null, () => fn(-1)); mk('span', AVC[4], tx, r); const b = btn(AVC[3], '▶', r, null, () => fn(1)); a.disabled = b.disabled = dis; };
    const fB = () => ({ face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek });
    const pC = mk('div', AVC[1]);
    for (const pr of presets.values()) btn(AVC[2], pr.label?.[0] || pr.id, pC, draft.preset === pr.id && PARTS.every(s => draft[s] === pr[s]), () => setD(normalize({ ...pr, preset: pr.id, ...fB(), colors: { ...(pr.colors || {}), hair: dc.hair || AVC[30] } })));
    const bR = mk('div', AVC[0]); mk('b', '', AU.body, bR); const bC = mk('div', AVC[1], null, bR);
    for (const [id, b] of bodies) btn(AVC[2], b.label?.[0] || id, bC, draft.body === id, () => draft.body !== id && setD(normalize({ body: id, ...fB(), colors: dc })));
    const lo = parts.get(draft.legs)?.outfit;
    for (const sl of PARTS) {
      const rawL = listFor(draft.body, sl), list = sl === AVC[34] && UI.lockLegs.has(draft.body + '-' + lo) ? rawL.filter(p => p.id === draft.feet) : rawL, i = Mx(0, list.findIndex(p => p.id === draft[sl]));
      step(UI.slotLabel[sl], `${list[i]?.label?.[0] || list[i]?.id || ''} ${i + 1}/${list.length}`, d => setD(normalize({ ...draft, preset: null, [sl]: list[(i + d + list.length) % list.length].id })), list.length < 2);
    }
    if (UI.hairTargets.has(draft.head)) {
      const opts = [null, ...UI.hairStyles.filter(h => parts.has(h[0]) && h[0] !== draft.head).map(h => h[0])], i = Mx(0, opts.indexOf(draft.hair || null)), h = UI.hairStyles.find(x => x[0] === opts[i]);
      step(AU.hair, `${h ? h[1] : AU.origHair} ${i + 1}/${opts.length}`, d => setD(normalize({ ...draft, hair: opts[(i + d + opts.length) % opts.length] })));
    }
    const fA = { face: UI.faces, brow: UI.brows, mouth: UI.mouths, cheek: UI.cheeks };
    for (const [k, l] of AU.faceRows) { const a = fA[k], i = draft[k] | 0; step(l, `${a[i]} ${i + 1}/${a.length}`, d => setD({ ...draft, [k]: (i + d + a.length) % a.length })); }
    for (const k of COLORS) {
      const r = mk('div', AVC[0]); mk('b', '', UI.colorLabel[k], r); const sw = mk('div', AVC[5], null, r);
      btn(AVC[6], '', sw, !dc[k], () => { const c = { ...dc }; delete c[k]; setD({ ...draft, colors: c }); }).title = AU.origColor;
      for (const hex of UI.swatch[k]) btn('', '', sw, dc[k] === hex, () => setD({ ...draft, colors: { ...dc, [k]: hex } })).style.background = hex;
      const pk = mkEl('input', { type: 'color', value: dc[k] || AVC[31], onchange: () => setD({ ...draft, colors: { ...dc, [k]: pk.value.toLowerCase() } }) }, sw);
    }
  }

  function closeW(kept) {
    wOpen = false; if (panelEl) panelEl.style.display = 'none';
    const j = D.getElementById(AVC[19]); if (j) j.style.display = '';
    if (!kept && before) { wear(before); if (prevSk === 'suit') setSkinMode?.('suit', true); }
    if (camR) { Object.assign(st, camR); camR = null; }
    before = null;
  }

  async function toggleWardrobe(force) {
    ensureUI(); const nx = force != null ? !!force : !wOpen; if (nx === wOpen) return wOpen;
    if (!nx) { closeW(false); return false; }
    D.pointerLockElement && D.exitPointerLock(); if (st.mode === 'drive') setMode?.(AVC[26]);
    prevSk = getPerson?.() === skins.suit ? 'suit' : 'avatar'; setSkinMode?.('avatar', true); wOpen = true;
    const j = D.getElementById(AVC[19]); if (j) j.style.display = 'none';
    panelEl.style.display = 'flex'; bodyEl.textContent = AM.ui.loading;
    camR = { camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist };
    const hit = coll?.push(V3(st.pos.x + Ms(st.yaw) * 3.35, st.pos.y + 1, st.pos.z + Mc(st.yaw) * 3.35), .4, st.pos.y + 1);
    st.camYaw = hit ? st.yaw + PI : st.yaw; st.camPitch = .14; st.camDist = 3.35; st.lastMouse = performance.now();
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
