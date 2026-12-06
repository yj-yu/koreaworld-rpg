// Quaternius 모듈러 아바타 매니저 & 커스터마이징 UI (T21)
// 출처: yj-yu/univ-rpg-template (avatar-assets/ CC0-1.0, campus-avatar.js MIT)
// Zero-Hitch 최적화: 동적 지연 로드 · 얼굴 메쉬 단일 Draw Call 병합 · 무누수 Skeleton.dispose() · 프레임당 GC 0건
import * as THREE from '../three-ns.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const STORAGE_KEY = 'seoulworld.avatar.v1';
const SKIN_PREF_KEY = 'seoulworld.skin.v1';
const PARTS = ['head', 'top', 'legs', 'feet'];
const COLORS = ['hair', 'top', 'bottom', 'shoes', 'skin'];
const COLOR_OF_PART = { head: 'hair', top: 'top', legs: 'bottom', feet: 'shoes' };
const SLOT_LABEL = { head: '얼굴·모자', top: '상의', legs: '하의', feet: '신발' };
const COLOR_LABEL = { hair: '머리 색', top: '상의 색', bottom: '하의 색', shoes: '신발 색', skin: '피부 색' };

const SWATCH = {
  hair: ['#1d1b1a', '#3a2618', '#4a3b33', '#6b4426', '#6a2d3a', '#b18a53', '#d9c27a', '#8a8a8a', '#b2443a', '#5a6fb5'],
  top: ['#f2f2f2', '#2b2f36', '#1a5fb4', '#2f7d5b', '#c0392b', '#e9a23b', '#8e5ab5', '#d47fa6'],
  bottom: ['#1f2430', '#344b5e', '#5d5a52', '#7a6a55', '#d8d2c4', '#3c4a3a', '#6b2d2d', '#9aa7b8'],
  shoes: ['#f2f2f2', '#1d1d1d', '#6b4426', '#c0392b', '#1a5fb4', '#7a7a7a', '#e9a23b', '#2f7d5b'],
  skin: ['#f6d7bd', '#f1c9a5', '#e0b48d', '#cead87', '#b98d66', '#9c7150', '#7a5238', '#5b3a28'],
};

const LOCK_LEGS = new Set([
  'm-casualhoodie', 'm-beach', 'f-punk', 'f-adventurer',
  'f-scifi', 'f-medieval', 'f-witch', 'f-soldier',
]);

const HAIR_TARGETS = new Set([
  'm-casualhoodie-head', 'm-casual2-head', 'm-suit-head', 'm-beach-head',
  'm-adventurer-head', 'm-king-head', 'f-casual-head', 'f-suit-head',
  'f-adventurer-head', 'f-scifi-head', 'f-soldier-head', 'f-witch-head',
]);

const HAIR_STYLES = [
  ['m-casualhoodie-head', '짧은 곱슬'],
  ['m-casual2-head', '보송 곱슬'],
  ['m-suit-head', '옆 가르마'],
  ['m-beach-head', '삐죽 머리'],
  ['m-adventurer-head', '덥수룩 머리'],
  ['f-casual-head', '단발'],
  ['f-suit-head', '옆 단발'],
  ['f-adventurer-head', '묶은 머리'],
  ['f-soldier-head', '긴 생머리'],
  ['f-scifi-head', '넘긴 머리'],
];

const FACES = [
  '원래 눈', '또렷한 눈', '반짝 눈', '일자눈', '웃는 눈',
  '점 눈', '윙크', '졸린 눈', '고양이 눈', '강아지 눈',
  '속눈썹', '까만 눈동자', '파란 눈동자', '초록 눈동자', '놀란 눈',
];
const BROWS = ['원래 눈썹', '일자 눈썹', '둥근 눈썹', '짙은 눈썹', '처진 눈썹', '올라간 눈썹'];
const MOUTHS = ['입 없음', '미소', '고양이 입', '활짝 웃음', '오 입', '메롱', '뾰로통', '일자 입'];
const CHEEKS = ['맨 볼', '볼터치', '주근깨', '점'];

const EYE_CFG = {
  1: { w: 0.19, h: 0.225, iris: 0x6b4128, r: 0.145 },
  2: { w: 0.21, h: 0.26, iris: 0x6b4128, r: 0.175, blush: 1, shine: 1.2 },
  8: { w: 0.21, h: 0.17, iris: 0x6b4128, r: 0.135, tilt: 0.28, lash: 1 },
  9: { w: 0.20, h: 0.235, iris: 0x6b4128, r: 0.16, tilt: -0.22 },
  10: { w: 0.19, h: 0.225, iris: 0x6b4128, r: 0.145, lash: 1, lower: 1 },
  11: { w: 0.19, h: 0.225, iris: 0x2b2220, r: 0.155 },
  12: { w: 0.19, h: 0.225, iris: 0x3f7fc4, r: 0.145 },
  13: { w: 0.19, h: 0.225, iris: 0x3f8f62, r: 0.145 },
  14: { w: 0.22, h: 0.27, iris: 0x6b4128, r: 0.09, shine: 0.7 },
};

const PROP_RULES = [
  [/^Head$/, new THREE.Vector3(1.24, 1.24, 1.24)],
  [/^UpperLeg[LR]$/, new THREE.Vector3(1.08, 0.96, 1.08)],
  [/^UpperArm[LR]$/, new THREE.Vector3(1.10, 1.0, 1.10)],
];

const isSkinMat = n => /^skin/i.test(n || '');
const isEyeMat = n => /^(eye|eyes|brown)$/i.test(n || '');
const isFaceMat = n => /^(eye|eyes|eyebrows|brown)$/i.test(n || '');
const isHairMat = n => /hair|moustache/i.test(n || '');

// 얼굴 파츠 단일 Draw Call 병합용 템플릿 지오메트리 (CPU 전용)
const FACE_GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  disc: new THREE.CircleGeometry(1, 18),
  arc: new THREE.TorusGeometry(1, 0.22, 5, 12, Math.PI),
  lash: new THREE.TorusGeometry(1, 0.13, 5, 14, Math.PI),
  half: new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  semi: new THREE.CircleGeometry(1, 14, Math.PI, Math.PI),
  lip: new THREE.TorusGeometry(1, 0.34, 5, 14, Math.PI),
};

const faceSharedMat = new THREE.MeshLambertMaterial({
  vertexColors: true,
  polygonOffset: true,
  polygonOffsetFactor: -6,
  polygonOffsetUnits: -24,
  side: THREE.DoubleSide,
});

const hideMat = new THREE.MeshBasicMaterial({ visible: false });

function smoothNormals(g) {
  if (g.userData.smooth || !g.attributes.normal) return;
  g.userData.smooth = true;
  const pos = g.attributes.position, nor = g.attributes.normal;
  const sum = new Map(), keys = new Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = Math.round(pos.getX(i) * 2000) + ',' + Math.round(pos.getY(i) * 2000) + ',' + Math.round(pos.getZ(i) * 2000);
    keys[i] = k;
    let a = sum.get(k);
    if (!a) sum.set(k, a = [0, 0, 0]);
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = sum.get(keys[i]);
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

function mainMaterial(mesh) {
  const g = mesh.geometry;
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  let best = -1, size = -1;
  const groups = g.groups.length
    ? g.groups
    : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }];
  for (const gr of groups) {
    const m = mats[gr.materialIndex];
    if (!m || isSkinMat(m.name) || isFaceMat(m.name)) continue;
    if (gr.count > size) { size = gr.count; best = gr.materialIndex; }
  }
  return best;
}

const headSpace = src => {
  const hi = src.skeleton.bones.findIndex(b => b.name === 'Head');
  return hi < 0 ? null : new THREE.Matrix4().multiplyMatrices(src.skeleton.boneInverses[hi], src.bindMatrix);
};

// 얼굴 병합 빌더 (모든 눈·동공·반짝임·눈썹·입·볼 -> 1 Draw Call)
function buildFaceMesh(spot, faceIdx, fx) {
  if (!spot || !(faceIdx || fx.brow || fx.mouth || fx.cheek)) return null;
  const P = [], N = [], C = [];
  const { d } = spot;
  const q = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(spot.right.clone().negate(), spot.up, spot.fwd)
  ).normalize();
  const tmpM = new THREE.Matrix4(), tmpPos = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  const tmpS = new THREE.Vector3(), tmpZ = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  const v = new THREE.Vector3(), nrm = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();

  let ax = spot.right, af = spot.fwd, qe = q;
  const push = (srcGeo, hex, c, sx, sy, sz, ox = 0, oy = 0, oz = 0, rz = 0) => {
    col.setHex(hex);
    tmpPos.copy(c).addScaledVector(ax, ox * d).addScaledVector(spot.up, oy * d).addScaledVector(af, (oz + 0.072) * d);
    tmpQ.copy(qe);
    if (rz) tmpQ.multiply(tmpZ.setFromAxisAngle(zAxis, rz));
    tmpQ.normalize();
    tmpS.set(sx * d, sy * d, sz * d);
    tmpM.compose(tmpPos, tmpQ, tmpS);
    nm.getNormalMatrix(tmpM);

    const posA = srcGeo.attributes.position;
    const norA = srcGeo.attributes.normal;
    const idx = srcGeo.index;
    const cnt = idx ? idx.count : posA.count;
    for (let k = 0; k < cnt; k++) {
      const vi = idx ? idx.getX(k) : k;
      v.fromBufferAttribute(posA, vi).applyMatrix4(tmpM);
      P.push(v.x, v.y, v.z);
      if (norA) {
        nrm.fromBufferAttribute(norA, vi).applyMatrix3(nm).normalize();
        N.push(nrm.x, nrm.y, nrm.z);
      } else {
        N.push(af.x, af.y, af.z);
      }
      C.push(col.r, col.g, col.b);
    }
  };

  const turn = new THREE.Quaternion();
  const browHex = new THREE.Color(fx.hair || '#2b211c').multiplyScalar(0.8).getHex();

  for (const [side, c] of [[-1, spot.l], [1, spot.r]]) {
    turn.setFromAxisAngle(spot.up, side * 0.32);
    ax = spot.right.clone().applyQuaternion(turn);
    af = spot.fwd.clone().applyQuaternion(turn);
    qe = turn.clone().multiply(q).normalize();

    const ex = side * 0.5;
    const dz = (qx, qy, base) => {
      const f = faceDepth(spot, ex + qx, qy);
      return f == null ? base : Math.max(base, f - 0.07 + 0.025);
    };
    const bz = dz(side * 0.02, 0.37, 0.012);
    const cz = dz(side * 0.1, -0.44, 0.014);

    const wink = faceIdx === 6 && side > 0;
    const e = EYE_CFG[faceIdx] || (faceIdx === 6 && !wink ? EYE_CFG[1] : null);
    if (e) {
      const t = (e.tilt || 0) * -side, sh = e.shine || 1;
      push(FACE_GEO.disc, 0xfbfaf6, c, e.w, e.h, 1, 0, 0, 0, t);
      push(FACE_GEO.disc, e.iris, c, e.r, e.r * 1.12, 1, 0, -0.012, 0.006);
      push(FACE_GEO.disc, 0x141214, c, e.r * 0.48, e.r * 0.54, 1, 0, -0.012, 0.012);
      push(FACE_GEO.disc, 0xffffff, c, e.r * 0.36 * sh, e.r * 0.36 * sh, 1, e.r * 0.35, e.r * 0.38, 0.018);
      push(FACE_GEO.disc, 0xffffff, c, e.r * 0.17 * sh, e.r * 0.17 * sh, 1, -e.r * 0.35, -e.r * 0.42, 0.018);
      push(FACE_GEO.lash, 0x1f1a1a, c, e.w * 1.04, e.h * 1.02, 0.4, 0, 0, 0.014, t);
      if (e.lash) {
        push(FACE_GEO.box, 0x1f1a1a, c, 0.08, 0.022, 0.01, side * e.w * 0.98, e.h * 0.62, 0.016, side * 0.55);
        push(FACE_GEO.box, 0x1f1a1a, c, 0.06, 0.018, 0.01, side * e.w * 0.8, e.h * 0.88, 0.016, side * 0.9);
      }
      if (e.lower) push(FACE_GEO.box, 0x1f1a1a, c, e.w * 0.9, 0.012, 0.01, 0, -e.h * 0.98, 0.014);
      if (e.blush) push(FACE_GEO.disc, 0xf0808a, c, 0.14, 0.075, 1, side * 0.1, -0.44, cz + 0.004);
    } else if (faceIdx === 3) {
      push(FACE_GEO.box, 0x231d1c, c, 0.32, 0.045, 0.04);
    } else if (faceIdx === 4 || wink) {
      push(FACE_GEO.arc, 0x231d1c, c, 0.15, 0.15, 0.08, 0, -0.04, 0);
      if (faceIdx === 4) push(FACE_GEO.disc, 0xf0808a, c, 0.14, 0.075, 1, side * 0.1, -0.42, cz + 0.004);
    } else if (faceIdx === 5) {
      push(FACE_GEO.disc, 0x231d1c, c, 0.08, 0.095, 1);
      push(FACE_GEO.disc, 0xffffff, c, 0.028, 0.028, 1, 0.025, 0.03, 0.008);
    } else if (faceIdx === 7) {
      push(FACE_GEO.half, 0x231d1c, c, 0.19, 0.13, 0.06, 0, -0.02, 0, Math.PI);
      push(FACE_GEO.box, 0x231d1c, c, 0.42, 0.04, 0.04, 0, -0.02, 0.01);
    }

    if (fx.brow === 1) push(FACE_GEO.box, browHex, c, 0.32, 0.075, 0.03, side * 0.02, 0.37, bz);
    else if (fx.brow === 2) push(FACE_GEO.arc, browHex, c, 0.18, 0.12, 0.1, side * 0.01, 0.3, bz);
    else if (fx.brow === 3) push(FACE_GEO.box, browHex, c, 0.36, 0.12, 0.03, side * 0.02, 0.38, bz);
    else if (fx.brow === 4) push(FACE_GEO.box, browHex, c, 0.32, 0.075, 0.03, side * 0.02, 0.37, bz, -side * 0.32);
    else if (fx.brow === 5) push(FACE_GEO.box, browHex, c, 0.32, 0.08, 0.03, side * 0.02, 0.35, bz, side * 0.32);

    if (fx.cheek === 1 && !(e && e.blush) && faceIdx !== 4) {
      push(FACE_GEO.disc, 0xf0808a, c, 0.14, 0.075, 1, side * 0.1, -0.44, cz + 0.004);
    } else if (fx.cheek === 2) {
      for (const [fxo, fyo] of [[-0.07, -0.4], [0, -0.45], [0.07, -0.4], [0.03, -0.5]]) {
        push(FACE_GEO.disc, 0xa86e52, c, 0.026, 0.026, 1, side * (0.06 + fxo), fyo, cz + 0.004);
      }
    } else if (fx.cheek === 3 && side > 0) {
      push(FACE_GEO.disc, 0x231d1c, c, 0.022, 0.022, 1, side * 0.16, -0.52, cz + 0.004);
    }
  }

  if (fx.mouth) {
    ax = spot.right; af = spot.fwd; qe = q;
    const mid = spot.l.clone().add(spot.r).multiplyScalar(0.5);
    const y = -0.76, f = faceDepth(spot, 0, y), z = f == null ? -0.04 : f - 0.07 + 0.03, m = fx.mouth;
    if (m === 1) push(FACE_GEO.lip, 0x4a2424, mid, 0.17, 0.12, 0.06, 0, y, z, Math.PI);
    else if (m === 2) for (const sx of [-1, 1]) push(FACE_GEO.lip, 0x4a2424, mid, 0.085, 0.075, 0.06, sx * 0.085, y, z, Math.PI);
    else if (m === 3) {
      push(FACE_GEO.semi, 0x7a2b33, mid, 0.19, 0.16, 1, 0, y + 0.04, z);
      push(FACE_GEO.disc, 0xff8f9f, mid, 0.1, 0.05, 1, 0, y - 0.06, z + 0.004);
      push(FACE_GEO.box, 0xfbfaf6, mid, 0.32, 0.035, 0.01, 0, y + 0.025, z + 0.006);
    } else if (m === 4) push(FACE_GEO.disc, 0x7a2b33, mid, 0.065, 0.08, 1, 0, y - 0.01, z);
    else if (m === 5) {
      push(FACE_GEO.lip, 0x4a2424, mid, 0.15, 0.1, 0.06, 0, y, z, Math.PI);
      push(FACE_GEO.disc, 0xff8f9f, mid, 0.06, 0.075, 1, 0.045, y - 0.1, z + 0.004);
    } else if (m === 6) push(FACE_GEO.lip, 0x4a2424, mid, 0.09, 0.07, 0.06, 0, y - 0.04, z);
    else if (m === 7) push(FACE_GEO.box, 0x4a2424, mid, 0.18, 0.035, 0.02, 0, y, z);
  }

  if (!P.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, faceSharedMat);
  mesh.name = 'avatar-face';
  mesh.renderOrder = 2;
  mesh.castShadow = false;
  return mesh;
}

const faceRay = new THREE.Raycaster();
const faceSideMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

function attachFaceSurface(spot, headScene) {
  if (spot.surf) return;
  const list = [], v = new THREE.Vector3();
  headScene.traverse(o => {
    if (!o.isSkinnedMesh || !isSkinMat(o.material?.name)) return;
    const m = headSpace(o); if (!m) return;
    const pos = o.geometry.attributes.position, a = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    if (o.geometry.index) g.setIndex(Array.from(o.geometry.index.array));
    list.push(new THREE.Mesh(g, faceSideMat));
  });
  spot.surf = list;
  spot.depths = new Map();
}

function faceDepth(spot, x, y) {
  if (!spot.surf?.length) return null;
  const k = x.toFixed(2) + ',' + y.toFixed(2);
  if (spot.depths.has(k)) return spot.depths.get(k);
  const mid = spot.l.clone().add(spot.r).multiplyScalar(0.5);
  const o = mid.addScaledVector(spot.right, x * spot.d).addScaledVector(spot.up, y * spot.d).addScaledVector(spot.fwd, 3 * spot.d);
  faceRay.set(o, spot.fwd.clone().negate());
  const hit = faceRay.intersectObjects(spot.surf, false)[0];
  const z = hit ? 3 - hit.distance / spot.d : null;
  spot.depths.set(k, z);
  return z;
}

export function createAvatarManager({ st, camera, coll, skins, getPerson, setSkinMode, setMode, assetUrl, onToast }) {
  const loader = new GLTFLoader();
  const gltfCache = new Map();
  const paintCache = new Map();
  const eyeSpots = new Map();
  const measured = new Map();
  const tucked = new WeakSet();
  const hairCache = new Map(); // LRU cap 10

  const bodies = new Map();
  const parts = new Map();
  const presets = new Map();
  const order = [];
  let clipNames = { idle: 'Idle', walk: 'Walk', run: 'Run', interact: 'Interact', death: 'Death', wave: 'Wave' };

  let activeInst = null;
  let profile = null;
  let status = 'idle'; // idle | loading | ready | error
  let readyPromise = null;
  let loadGen = 0;
  let waveTimer = 0;
  let wardrobeOpen = false;
  let draft = null, before = null, camRestore = null, prevSkinMode = 'suit';

  const resolveAsset = p => (assetUrl ? assetUrl(p) : p);
  const fetchGltf = url => {
    if (!gltfCache.has(url)) {
      gltfCache.set(url, loader.loadAsync(url).catch(e => { gltfCache.delete(url); throw e; }));
    }
    return gltfCache.get(url);
  };

  function paintFor(src, hex, dark) {
    const key = src.uuid + '|' + (hex || '') + (dark ? 'd' : '');
    let m = paintCache.get(key);
    if (!m) {
      m = src.clone();
      if (hex && m.color) {
        m.color.set(hex);
        if (dark) m.color.multiplyScalar(0.72);
      }
      paintCache.set(key, m);
    }
    return m;
  }

  function findEyes(partId, src) {
    if (eyeSpots.has(partId)) return eyeSpots.get(partId);
    let out = null;
    try {
      const g = src.geometry, pos = g.attributes.position;
      const mats = Array.isArray(src.material) ? src.material : [src.material];
      const hi = src.skeleton.bones.findIndex(b => b.name === 'Head');
      const whole = { start: 0, count: g.index ? g.index.count : pos.count, materialIndex: 0 };
      const grp = (g.groups.length ? g.groups : [whole])
        .filter(gr => isEyeMat(mats[gr.materialIndex]?.name))
        .sort((a, b) => a.count - b.count)[0];
      if (hi >= 0 && grp && grp.count <= 600) {
        const m = new THREE.Matrix4().multiplyMatrices(src.skeleton.boneInverses[hi], src.bindMatrix);
        const v = new THREE.Vector3(), L = [], R = [];
        for (let k = grp.start; k < grp.start + grp.count; k++) {
          const i = g.index ? g.index.getX(k) : k;
          v.fromBufferAttribute(pos, i).applyMatrix4(m);
          (v.x >= 0 ? L : R).push(v.clone());
        }
        const mean = arr => arr.reduce((s, x) => s.add(x), new THREE.Vector3()).multiplyScalar(1 / arr.length);
        if (L.length && R.length) {
          const l = mean(L), r = mean(R), right = r.clone().sub(l), d = right.length();
          right.normalize();
          const fwd = new THREE.Vector3(0, 0, 1).transformDirection(m);
          fwd.addScaledVector(right, -fwd.dot(right)).normalize();
          const up = new THREE.Vector3().crossVectors(fwd, right).normalize();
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
    const inv = m.clone().invert(), pos = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
    const { d, right, up, fwd } = spot;
    let changed = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      for (const e of [spot.l, spot.r]) {
        q.copy(v).sub(e);
        const x = q.dot(right), y = q.dot(up), z = q.dot(fwd);
        if (Math.abs(x) < 0.34 * d && y > -0.3 * d && y < 0.4 * d && z > -0.25 * d) {
          v.addScaledVector(fwd, -0.35 * d - z).applyMatrix4(inv);
          pos.setXYZ(i, v.x, v.y, v.z);
          changed++;
          break;
        }
      }
    }
    if (changed) pos.needsUpdate = true;
  }

  function getHairGeos(srcId, hairScene, dstId, dst) {
    const key = srcId + '>' + dstId;
    if (hairCache.has(key)) {
      const hit = hairCache.get(key);
      hairCache.delete(key);
      hairCache.set(key, hit);
      return hit;
    }
    let ss = null;
    const list = [];
    hairScene.traverse(o => {
      if (!o.isSkinnedMesh) return;
      if (!ss) ss = findEyes(srcId, o);
      if (isHairMat(o.material?.name)) list.push(o);
    });
    const out = [];
    if (ss) {
      const basis = s => new THREE.Matrix4()
        .makeBasis(s.right, s.up, s.fwd)
        .scale(new THREE.Vector3(s.d, s.d, s.d))
        .setPosition(s.l.clone().add(s.r).multiplyScalar(0.5));
      const M = basis(dst).multiply(basis(ss).invert());
      const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
      for (const o of list) {
        const g = o.geometry, m = new THREE.Matrix4().multiplyMatrices(M, headSpace(o));
        const pos = g.attributes.position, nor = g.attributes.normal;
        nm.getNormalMatrix(m);
        const P = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3), keep = new Uint8Array(pos.count);
        const midEye = dst.l.clone().add(dst.r).multiplyScalar(0.5);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m);
          P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
          if (nor) {
            n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
            N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z;
          }
          const rel = v.clone().sub(midEye);
          keep[i] = rel.dot(dst.up) < -0.45 * dst.d && rel.dot(dst.fwd) > -0.1 * dst.d && Math.abs(rel.dot(dst.right)) < 0.95 * dst.d ? 0 : 1;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
        if (nor) geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        const ix = [];
        const src = g.index ? g.index.array : null, cnt = src ? src.length : pos.count;
        for (let t = 0; t < cnt; t += 3) {
          const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2;
          if (keep[a] && keep[b] && keep[c]) ix.push(a, b, c);
        }
        if (!ix.length) continue;
        geo.setIndex(ix);
        if (!nor) geo.computeVertexNormals();
        smoothNormals(geo);
        tuckBangs({ geometry: geo }, dst, new THREE.Matrix4());
        out.push({ geo, mat: o.material });
      }
    }
    hairCache.set(key, out);
    while (hairCache.size > 10) {
      let oldestKey = null;
      for (const k of hairCache.keys()) {
        const list = hairCache.get(k);
        const inUse = activeInst && list.some(it => activeInst.pieces.some(pc => pc.mesh.geometry === it.geo));
        if (!inUse) { oldestKey = k; break; }
      }
      if (!oldestKey) break;
      const oldList = hairCache.get(oldestKey) || [];
      for (const item of oldList) item.geo.dispose();
      hairCache.delete(oldestKey);
    }
    return out;
  }

  const listFor = (body, slot) => order.map(id => parts.get(id)).filter(p => p.body === body && p.slot === slot);
  const firstPreset = body => [...presets.values()].find(p => !body || p.body === body);
  const hairSwapId = p => (
    p && p.hair && p.hair !== p.head && HAIR_TARGETS.has(p.head) &&
    HAIR_STYLES.some(h => h[0] === p.hair) && parts.has(p.hair)
  ) ? p.hair : null;

  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    let base = presets.get(raw.outfit) || presets.get(raw.preset) || null;
    const body = bodies.has(raw.body) ? raw.body : base?.body || firstPreset()?.body || [...bodies.keys()][0] || 'm';
    if (!base || base.body !== body) base = firstPreset(body) || {};
    const out = { version: 2, body, preset: presets.has(raw.preset) ? raw.preset : base.id || null, colors: {} };
    for (const s of PARTS) {
      const want = parts.get(raw[s]), fallback = parts.get(base[s]);
      out[s] = want?.body === body && want.slot === s ? want.id
        : (fallback?.body === body && fallback.slot === s ? fallback.id : listFor(body, s)[0]?.id);
    }
    const lo = parts.get(out.legs)?.outfit;
    if (LOCK_LEGS.has(out.body + '-' + lo) && parts.get(out.feet)?.outfit !== lo) {
      const matchFeet = listFor(body, 'feet').find(p => p.outfit === lo);
      if (matchFeet) out.feet = matchFeet.id;
    }
    out.hair = typeof raw.hair === 'string' && HAIR_STYLES.some(h => h[0] === raw.hair) && HAIR_TARGETS.has(out.head) ? raw.hair : null;
    out.face = Number.isInteger(raw.face) && raw.face >= 0 && raw.face < FACES.length ? raw.face : 1;
    out.brow = Number.isInteger(raw.brow) && raw.brow >= 0 && raw.brow < BROWS.length ? raw.brow : 0;
    out.mouth = Number.isInteger(raw.mouth) && raw.mouth >= 0 && raw.mouth < MOUTHS.length ? raw.mouth : 1;
    out.cheek = Number.isInteger(raw.cheek) && raw.cheek >= 0 && raw.cheek < CHEEKS.length ? raw.cheek : 0;
    for (const k of COLORS) {
      const x = raw.colors?.[k];
      if (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) out.colors[k] = x.toLowerCase();
    }
    return out;
  }

  function wardrobeParts(cur, slot) {
    const list = listFor(cur.body, slot);
    const lo = parts.get(cur.legs)?.outfit;
    return slot === 'feet' && LOCK_LEGS.has(cur.body + '-' + lo)
      ? list.filter(p => p.id === cur.feet)
      : list;
  }

  const sameParts = (a, b) => a && b && a.body === b.body && PARTS.every(s => a[s] === b[s]) && (hairSwapId(a) || null) === (hairSwapId(b) || null);

  function disposeInstance(inst) {
    if (!inst) return;
    inst.mixer.stopAllAction();
    inst.mixer.uncacheRoot(inst.model);
    inst.wrapper.removeFromParent();
    if (inst.faceMesh) {
      inst.faceMesh.removeFromParent();
      inst.faceMesh.geometry.dispose();
      inst.faceMesh = null;
    }
    for (const pc of inst.pieces) {
      pc.mesh.skeleton?.dispose();
    }
  }

  function reshape(inst) {
    for (let i = 0; i < inst.shape.length; i++) {
      inst.shape[i][0].scale.copy(inst.shape[i][1]);
    }
  }

  function playClip(inst, name, rate = 1) {
    if (!inst) return;
    if (!inst.actions[name]) name = 'idle';
    const next = inst.actions[name];
    if (!next) return;
    next.setEffectiveTimeScale(rate);
    if (inst.clip === name) return;
    const old = inst.actions[inst.clip];
    next.reset().setEffectiveWeight(1).play();
    if (old && old !== next) old.crossFadeTo(next, 0.16, false);
    inst.clip = name;
  }

  async function buildInstance(p) {
    const body = bodies.get(p.body);
    const hairId = hairSwapId(p);
    const [base, hairGltf, ...pg] = await Promise.all([
      fetchGltf(body.url),
      hairId ? fetchGltf(parts.get(hairId).url) : null,
      ...PARTS.map(s => fetchGltf(parts.get(p[s]).url)),
    ]);

    const model = base.scene.clone(true);
    const byName = new Map();
    model.traverse(o => { if (o.name) byName.set(o.name, o); });

    const pieces = [];
    let spot = null;
    PARTS.forEach((slot, i) => {
      pg[i].scene.traverse(src => {
        if (!src.isSkinnedMesh) return;
        smoothNormals(src.geometry);
        const mesh = new THREE.SkinnedMesh(src.geometry, src.material);
        mesh.name = src.name;
        mesh.position.copy(src.position);
        mesh.quaternion.copy(src.quaternion);
        mesh.scale.copy(src.scale);
        (byName.get(src.parent?.name) || model).add(mesh);
        const bones = src.skeleton.bones.map(b => byName.get(b.name));
        if (bones.some(b => !b)) throw new Error('bone mismatch in ' + p[slot]);
        mesh.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix);
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        mesh.frustumCulled = false;
        const srcMats = Array.isArray(src.material) ? src.material : [src.material];
        pieces.push({ mesh, src: srcMats, slot, main: mainMaterial(src) });
        if (slot === 'head') spot = spot || findEyes(p.head, src);
      });
    });

    if (spot) {
      pg[0].scene.traverse(src => {
        if (src.isSkinnedMesh && !isSkinMat(src.material?.name) && !isFaceMat(src.material?.name)) {
          tuckBangs(src, spot);
        }
      });
      attachFaceSurface(spot, pg[0].scene);
    }

    const headBone = byName.get('Head');
    if (hairId && spot && headBone) {
      const hg = getHairGeos(hairId, hairGltf.scene, p.head, spot);
      if (hg.length) {
        for (const pc of pieces) {
          if (pc.slot === 'head' && pc.src.some(m => isHairMat(m.name))) pc.mesh.visible = false;
        }
        for (const { geo, mat } of hg) {
          const mesh = new THREE.Mesh(geo, mat);
          mesh.name = 'avatar-hair';
          mesh.castShadow = true;
          headBone.add(mesh);
          pieces.push({ mesh, src: [mat], slot: 'head', main: 0, swap: true });
        }
      }
    }

    const shape = [];
    model.traverse(o => {
      if (o.isMesh) return;
      for (const [re, vec] of PROP_RULES) {
        if (re.test(o.name)) { shape.push([o, vec]); break; }
      }
    });
    for (const [b, vec] of shape) b.scale.copy(vec);

    if (!measured.has(p.body)) {
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model, true);
      measured.set(p.body, { height: box.max.y - box.min.y, minY: box.min.y });
    }
    const { height, minY } = measured.get(p.body);
    const scale = 1.76 / Math.max(0.8, height);

    const wrapper = new THREE.Group();
    wrapper.name = 'seoul-quaternius-avatar';
    wrapper.scale.setScalar(scale);
    wrapper.position.set(0, -minY * scale, 0);
    wrapper.add(model);

    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const [k, n] of Object.entries(clipNames)) {
      const clip = base.animations.find(x => x.name === n);
      if (!clip) continue;
      const act = mixer.clipAction(clip);
      if (k === 'death') { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; }
      if (/^wave$|^interact$/.test(k)) act.setLoop(THREE.LoopOnce, 1);
      actions[k] = act;
    }

    return {
      parts: { body: p.body, head: p.head, top: p.top, legs: p.legs, feet: p.feet, hair: hairId },
      headId: p.head,
      spot,
      headBone,
      shape,
      wrapper,
      model,
      mixer,
      actions,
      pieces,
      clip: null,
      faceKey: '',
      faceMesh: null,
      lookKey: '',
    };
  }

  function hairHexOf(inst, p) {
    if (p.colors?.hair) return p.colors.hair;
    let best = null, bestCnt = -1;
    for (const pc of inst.pieces) {
      if (pc.slot !== 'head' || !pc.mesh.visible) continue;
      const m = pc.src.find(s => isHairMat(s.name) && s.color);
      const cnt = pc.mesh.geometry.attributes.position.count;
      if (m && cnt > bestCnt) { bestCnt = cnt; best = m; }
    }
    return best ? '#' + best.color.getHexString() : '#2b211c';
  }

  function paintInstance(inst, p) {
    const hairHex = p.brow ? hairHexOf(inst, p) : '';
    const fk = `${p.face}|${inst.headId}|${p.brow}|${p.mouth}|${p.cheek}|${hairHex}`;
    if (inst.faceKey !== fk) {
      inst.faceKey = fk;
      if (inst.faceMesh) {
        inst.faceMesh.removeFromParent();
        inst.faceMesh.geometry.dispose();
        inst.faceMesh = null;
      }
      if (inst.spot && inst.headBone) {
        inst.faceMesh = buildFaceMesh(inst.spot, p.face, { brow: p.brow, mouth: p.mouth, cheek: p.cheek, hair: hairHex });
        if (inst.faceMesh) inst.headBone.add(inst.faceMesh);
      }
      inst.lookKey = '';
    }

    const lk = JSON.stringify(p.colors) + '|' + p.face + '|' + p.brow;
    if (inst.lookKey === lk) return;
    inst.lookKey = lk;

    const hasHair = inst.pieces.some(pc => pc.slot === 'head' && pc.src.some(s => isHairMat(s.name)));
    for (const pc of inst.pieces) {
      const hex = p.colors[COLOR_OF_PART[pc.slot]];
      const skinHex = p.colors.skin;
      const isTint = (s, i) => (pc.slot === 'head' ? hasHair && isHairMat(s.name) : i === pc.main);
      const mats = pc.src.map((s, i) => (
        isSkinMat(s.name)
          ? paintFor(s, skinHex, /darker/i.test(s.name))
          : isTint(s, i)
            ? paintFor(s, hex, false)
            : (pc.slot === 'head' && p.face && inst.spot && isEyeMat(s.name) && i !== pc.main)
              ? hideMat
              : (pc.slot === 'head' && p.brow && inst.spot && /eyebrow/i.test(s.name))
                ? hideMat
                : s
      ));
      pc.mesh.material = mats.length > 1 ? mats : mats[0];
    }
  }

  function attachToCasual(inst) {
    const host = skins.casual;
    if (!host) return;
    for (const c of host.children) {
      if (c.name !== 'parachute' && c !== inst.wrapper) c.visible = false;
    }
    if (inst.wrapper.parent !== host) host.add(inst.wrapper);
    inst.wrapper.visible = true;
  }

  async function wear(p) {
    const gen = ++loadGen;
    status = 'loading';
    try {
      const reuse = activeInst && sameParts(activeInst.parts, p);
      const inst = reuse ? activeInst : await buildInstance(p);
      if (gen !== loadGen) {
        if (!reuse) disposeInstance(inst);
        return false;
      }
      paintInstance(inst, p);
      if (!reuse) {
        playClip(inst, 'idle', 1);
        inst.mixer.update(0);
        reshape(inst);
        const old = activeInst;
        activeInst = inst;
        attachToCasual(inst);
        if (old) disposeInstance(old);
      }
      profile = p;
      status = 'ready';
      return true;
    } catch (e) {
      if (gen === loadGen) {
        status = activeInst ? 'ready' : 'error';
        console.warn('Avatar load error:', e);
      }
      return false;
    }
  }

  async function ensureReady() {
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      const res = await fetch(resolveAsset('avatar-assets/manifest.json'));
      if (!res.ok) throw new Error('avatar manifest HTTP ' + res.status);
      const m = await res.json();
      clipNames = { ...clipNames, ...m.clips };
      for (const [id, b] of Object.entries(m.bodies || {})) {
        bodies.set(id, { id, ...b, url: resolveAsset('avatar-assets/' + b.anims) });
      }
      for (const p of m.parts || []) {
        if (!p.id || !p.file || !PARTS.includes(p.slot)) continue;
        if (!parts.has(p.id)) order.push(p.id);
        parts.set(p.id, { ...p, url: resolveAsset('avatar-assets/' + p.file) });
      }
      for (const p of m.presets || []) {
        if (p.id) presets.set(p.id, p);
      }
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
      const initProfile = normalize(saved || { preset: 'hoodie', face: 1, mouth: 1 });
      await wear(initProfile);
      return true;
    })().catch(e => {
      readyPromise = null;
      status = 'error';
      console.warn('Avatar init failed:', e);
      return false;
    });
    return readyPromise;
  }

  async function apply(raw, persistSave = true) {
    await ensureReady();
    const norm = normalize(raw);
    const ok = await wear(norm);
    if (ok && wardrobeOpen) {
      draft = normalize(profile);
      renderWardrobe();
    }
    if (ok && persistSave) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        localStorage.setItem(SKIN_PREF_KEY, 'avatar');
      } catch {}
    }
    return ok;
  }

  // ── univ-rpg 호환 Look 코드 인코딩 (a + 성별 + 부품 4개 + 상의/머리 색) ──
  const c3 = h => (h ? h.slice(1).match(/../g).map(x => (parseInt(x, 16) >> 4).toString(16)).join('') : 'zzz');
  const idx36 = id => Math.max(0, order.indexOf(id)).toString(36).padStart(2, '0');
  function encode(p = profile) {
    if (!p || !order.length) return [];
    const c = p.colors || {};
    return [
      'a' + p.body + PARTS.map(s => idx36(p[s])).join('') + c3(c.top) + c3(c.hair),
      'aw' + (p.face | 0).toString(36) + c3(c.bottom) + c3(c.skin) + c3(c.shoes),
    ];
  }

  // ── 동적 UI (index.html 무충돌 · 우측 라이브 프리뷰 도킹 패널) ─────────
  let panelEl = null, bodyEl = null, topBtn = null;

  function ensureUI() {
    if (!document.getElementById('avatar-css')) {
      const style = document.createElement('style');
      style.id = 'avatar-css';
      style.textContent = `
        #topbar button{white-space:nowrap}
        #avatar-wardrobe{position:fixed;top:58px;right:14px;bottom:14px;width:min(365px,calc(100vw - 28px));display:none;flex-direction:column;gap:8px;padding:14px;z-index:9;color:#f1f5f9;font-size:13px}
        #avatar-wardrobe .aw-hdr{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:15px}
        #avatar-wardrobe .aw-hdr button{all:unset;cursor:pointer;padding:4px 9px;border-radius:7px;background:rgba(255,255,255,.12);font-size:12px}
        #avatar-wardrobe .aw-hint{font-size:11.5px;color:#93c5fd;margin:0}
        #avatar-wardrobe .aw-scroll{flex:1;overflow:auto;display:flex;flex-direction:column;gap:7px;padding-right:4px}
        #avatar-wardrobe .aw-chips{display:flex;flex-wrap:wrap;gap:5px}
        #avatar-wardrobe .aw-chip{all:unset;cursor:pointer;padding:5px 9px;border-radius:99px;font-size:12px;font-weight:700;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}
        #avatar-wardrobe .aw-chip[aria-pressed="true"]{background:#2563eb;border-color:#60a5fa;color:#fff}
        #avatar-wardrobe .aw-row{display:flex;align-items:center;gap:6px}
        #avatar-wardrobe .aw-row>b{flex:0 0 66px;font-size:12px;color:#cbd5e1}
        #avatar-wardrobe .aw-step{all:unset;cursor:pointer;width:30px;height:30px;text-align:center;line-height:30px;border-radius:7px;background:rgba(255,255,255,.12);font-weight:700}
        #avatar-wardrobe .aw-step:disabled{opacity:.35;cursor:default}
        #avatar-wardrobe .aw-name{flex:1;text-align:center;padding:5px 6px;border-radius:7px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        #avatar-wardrobe .aw-sw{display:flex;flex-wrap:wrap;gap:4px;align-items:center;flex:1}
        #avatar-wardrobe .aw-sw button{all:unset;cursor:pointer;width:19px;height:19px;border-radius:50%;border:2px solid rgba(255,255,255,.65)}
        #avatar-wardrobe .aw-sw button[aria-pressed="true"]{box-shadow:0 0 0 2px #60a5fa}
        #avatar-wardrobe .aw-sw input{width:22px;height:22px;padding:0;border:0;background:none;cursor:pointer}
        #avatar-wardrobe .aw-bar{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;padding-top:6px;border-top:1px solid rgba(255,255,255,.12)}
        #avatar-wardrobe .aw-bar button{all:unset;cursor:pointer;padding:7px 12px;border-radius:8px;background:rgba(255,255,255,.12);font-size:12.5px;font-weight:700}
        #avatar-wardrobe .aw-bar .aw-ok{background:#2563eb;color:#fff}
      `;
      document.head.appendChild(style);
    }

    const topbar = document.getElementById('topbar');
    if (topbar && !document.getElementById('avatar-btn')) {
      topBtn = document.createElement('button');
      topBtn.id = 'avatar-btn';
      topBtn.textContent = '👕 아바타';
      topBtn.title = '모듈러 아바타 꾸미기 (Shift+K)';
      topBtn.onclick = () => { toggleWardrobe(); topBtn.blur(); };
      topbar.insertBefore(topBtn, topbar.children[1] || null);
    }

    if (!panelEl) {
      panelEl = document.createElement('div');
      panelEl.id = 'avatar-wardrobe';
      panelEl.className = 'glass';
      panelEl.innerHTML = `
        <div class="aw-hdr"><span>👕 모듈러 아바타 커스터마이저 (T21)</span><button type="button" id="aw-x">닫기</button></div>
        <p class="aw-hint">왼쪽 3D 화면을 드래그해 아바타를 360° 돌려보며 꾸밀 수 있어요.</p>
        <div class="aw-scroll"></div>
        <div class="aw-bar">
          <button type="button" id="aw-wave">👋 손흔들기</button>
          <button type="button" id="aw-rand">🎲 무작위</button>
          <button type="button" id="aw-cancel">취소</button>
          <button type="button" id="aw-ok" class="aw-ok">✅ 적용·저장</button>
        </div>
      `;
      document.body.appendChild(panelEl);
      bodyEl = panelEl.querySelector('.aw-scroll');
      panelEl.querySelector('#aw-x').onclick = () => toggleWardrobe(false);
      panelEl.querySelector('#aw-cancel').onclick = () => toggleWardrobe(false);
      panelEl.querySelector('#aw-wave').onclick = () => { waveTimer = 1.6; };
      panelEl.querySelector('#aw-rand').onclick = () => {
        randomizeDraft();
        wear(draft);
        renderWardrobe();
      };
      panelEl.querySelector('#aw-ok').onclick = async () => {
        const ok = await apply(draft, true);
        if (ok) {
          waveTimer = 1.6;
          closeWardrobe(true);
          onToast?.('👕 모듈러 아바타를 적용하고 저장했어요!');
        }
      };
    }
  }

  function randomizeDraft() {
    const bl = [...bodies.keys()];
    const body = bl[Math.floor(Math.random() * bl.length)] || 'm';
    const raw = { body, colors: {} };
    for (const s of PARTS) {
      const l = listFor(body, s);
      raw[s] = l[Math.floor(Math.random() * l.length)]?.id;
    }
    raw.face = Math.floor(Math.random() * FACES.length);
    raw.brow = Math.random() < 0.5 ? 0 : Math.floor(Math.random() * BROWS.length);
    raw.mouth = Math.floor(Math.random() * MOUTHS.length);
    raw.cheek = Math.random() < 0.5 ? 0 : Math.floor(Math.random() * CHEEKS.length);
    for (const k of COLORS) {
      if (Math.random() < 0.65) raw.colors[k] = SWATCH[k][Math.floor(Math.random() * SWATCH[k].length)];
    }
    raw.colors.hair = SWATCH.hair[Math.floor(Math.random() * 4)];
    if (HAIR_TARGETS.has(raw.head) && Math.random() < 0.7) {
      raw.hair = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)][0];
    }
    draft = normalize(raw);
  }

  function renderWardrobe() {
    if (!bodyEl || !draft) return;
    bodyEl.replaceChildren();
    const mk = (tag, cls, txt, parent) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (txt != null) el.textContent = txt;
      parent?.appendChild(el);
      return el;
    };

    // 프리셋
    const pChips = mk('div', 'aw-chips', null, bodyEl);
    for (const pr of presets.values()) {
      const b = mk('button', 'aw-chip', pr.label?.[0] || pr.id, pChips);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(draft.preset === pr.id && PARTS.every(s => draft[s] === pr[s])));
      b.onclick = () => {
        draft = normalize({ ...pr, preset: pr.id, face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek, colors: { ...(pr.colors || {}), hair: draft.colors.hair || '#1d1b1a' } });
        wear(draft);
        renderWardrobe();
      };
    }

    // 체형
    const bRow = mk('div', 'aw-row', null, bodyEl);
    mk('b', '', '체형', bRow);
    const bChips = mk('div', 'aw-chips', null, bRow);
    for (const [id, b] of bodies) {
      const btn = mk('button', 'aw-chip', b.label?.[0] || id, bChips);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(draft.body === id));
      btn.onclick = () => {
        if (draft.body === id) return;
        draft = normalize({ body: id, face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek, colors: draft.colors });
        wear(draft);
        renderWardrobe();
      };
    }

    // 부품 4종
    for (const slot of PARTS) {
      const row = mk('div', 'aw-row', null, bodyEl);
      mk('b', '', SLOT_LABEL[slot], row);
      const list = wardrobeParts(draft, slot);
      const idx = Math.max(0, list.findIndex(p => p.id === draft[slot]));
      const step = d => {
        draft = normalize({ ...draft, preset: null, [slot]: list[(idx + d + list.length) % list.length].id });
        wear(draft);
        renderWardrobe();
      };
      const prev = mk('button', 'aw-step', '◀', row); prev.type = 'button'; prev.onclick = () => step(-1);
      mk('span', 'aw-name', `${list[idx]?.label?.[0] || list[idx]?.id || ''} ${idx + 1}/${list.length}`, row);
      const next = mk('button', 'aw-step', '▶', row); next.type = 'button'; next.onclick = () => step(1);
      prev.disabled = next.disabled = list.length < 2;
    }

    // 헤어스타일 교차 조합
    if (HAIR_TARGETS.has(draft.head)) {
      const opts = [null, ...HAIR_STYLES.filter(h => parts.has(h[0]) && h[0] !== draft.head).map(h => h[0])];
      const idx = Math.max(0, opts.indexOf(draft.hair || null));
      const row = mk('div', 'aw-row', null, bodyEl);
      mk('b', '', '헤어스타일', row);
      const step = d => {
        draft = normalize({ ...draft, hair: opts[(idx + d + opts.length) % opts.length] });
        wear(draft);
        renderWardrobe();
      };
      const prev = mk('button', 'aw-step', '◀', row); prev.type = 'button'; prev.onclick = () => step(-1);
      const h = HAIR_STYLES.find(x => x[0] === opts[idx]);
      mk('span', 'aw-name', `${h ? h[1] : '원래 머리'} ${idx + 1}/${opts.length}`, row);
      const next = mk('button', 'aw-step', '▶', row); next.type = 'button'; next.onclick = () => step(1);
    }

    // 표정 4종 (눈 · 눈썹 · 입 · 볼)
    const cycleFace = (key, arr, label) => {
      const row = mk('div', 'aw-row', null, bodyEl);
      mk('b', '', label, row);
      const i = draft[key] | 0;
      const step = d => {
        draft = { ...draft, [key]: (i + d + arr.length) % arr.length };
        wear(draft);
        renderWardrobe();
      };
      const prev = mk('button', 'aw-step', '◀', row); prev.type = 'button'; prev.onclick = () => step(-1);
      mk('span', 'aw-name', `${arr[i]} ${i + 1}/${arr.length}`, row);
      const next = mk('button', 'aw-step', '▶', row); next.type = 'button'; next.onclick = () => step(1);
    };
    cycleFace('face', FACES, '눈');
    cycleFace('brow', BROWS, '눈썹');
    cycleFace('mouth', MOUTHS, '입');
    cycleFace('cheek', CHEEKS, '볼');

    // 부위별 색 팔레트
    for (const k of COLORS) {
      const row = mk('div', 'aw-row', null, bodyEl);
      mk('b', '', COLOR_LABEL[k], row);
      const sw = mk('div', 'aw-sw', null, row);
      const orig = mk('button', '', '', sw);
      orig.type = 'button';
      orig.title = '원래 색';
      orig.style.background = 'conic-gradient(#e33,#ec3,#3c6,#38e,#a3e,#e33)';
      orig.setAttribute('aria-pressed', String(!draft.colors[k]));
      orig.onclick = () => {
        const c = { ...draft.colors }; delete c[k];
        draft = { ...draft, colors: c };
        wear(draft); renderWardrobe();
      };
      for (const hex of SWATCH[k]) {
        const b = mk('button', '', '', sw);
        b.type = 'button'; b.style.background = hex;
        b.setAttribute('aria-pressed', String(draft.colors[k] === hex));
        b.onclick = () => {
          draft = { ...draft, colors: { ...draft.colors, [k]: hex } };
          wear(draft); renderWardrobe();
        };
      }
      const pick = mk('input', '', null, sw);
      pick.type = 'color'; pick.value = draft.colors[k] || '#888888';
      pick.onchange = () => {
        draft = { ...draft, colors: { ...draft.colors, [k]: pick.value.toLowerCase() } };
        wear(draft); renderWardrobe();
      };
    }
  }

  function focusCameraOnAvatar() {
    camRestore = { yaw: st.camYaw, pitch: st.camPitch, dist: st.camDist };
    const dist = 3.35;
    const probe = new THREE.Vector3(st.pos.x + Math.sin(st.yaw) * dist, st.pos.y + 1.0, st.pos.z + Math.cos(st.yaw) * dist);
    const hit = coll?.push(probe.clone(), 0.4, st.pos.y + 1.0);
    st.camYaw = hit ? st.yaw + Math.PI : st.yaw;
    st.camPitch = 0.14;
    st.camDist = dist;
    st.lastMouse = performance.now();
  }

  function closeWardrobe(kept) {
    wardrobeOpen = false;
    if (panelEl) panelEl.style.display = 'none';
    const j = document.getElementById('jump');
    if (j) j.style.display = '';
    if (!kept && before) {
      wear(before);
      if (prevSkinMode === 'suit') setSkinMode?.('suit', true);
    }
    if (camRestore) {
      st.camYaw = camRestore.yaw;
      st.camPitch = camRestore.pitch;
      st.camDist = camRestore.dist;
      camRestore = null;
    }
    before = null;
  }

  async function toggleWardrobe(force) {
    ensureUI();
    const next = force != null ? !!force : !wardrobeOpen;
    if (next === wardrobeOpen) return wardrobeOpen;
    if (!next) {
      closeWardrobe(false);
      return false;
    }
    if (document.pointerLockElement) document.exitPointerLock();
    if (st.mode === 'drive') setMode?.('walk');
    prevSkinMode = getPerson?.() === skins.suit ? 'suit' : 'avatar';
    setSkinMode?.('avatar', true);
    wardrobeOpen = true;
    const j = document.getElementById('jump');
    if (j) j.style.display = 'none';
    panelEl.style.display = 'flex';
    bodyEl.textContent = '아바타 에셋 불러오는 중…';
    focusCameraOnAvatar();
    await ensureReady();
    if (!wardrobeOpen) return false;
    before = profile ? structuredClone(profile) : null;
    draft = normalize(before || {});
    renderWardrobe();
    return true;
  }

  function update(dt, state, fleet, velVec) {
    if (!activeInst || getPerson?.() !== skins.casual) return;
    if (!skins.casual.visible) return;
    const spd = velVec ? Math.hypot(velVec.x, velVec.z) : 0;
    let clip = 'idle', rate = 1;
    if (waveTimer > 0) {
      waveTimer = Math.max(0, waveTimer - dt);
      clip = 'wave';
    } else if (state.mode === 'fly' || fleet?.paraOpen || (!state.onGround && state.vy > 1.2)) {
      clip = 'run';
      rate = 0.72;
    } else if (spd > 5.8) {
      clip = 'run';
      rate = Math.min(1.45, Math.max(0.85, spd / 9));
    } else if (spd > 0.35) {
      clip = 'walk';
      rate = Math.min(1.45, Math.max(0.75, spd / 4.2));
    }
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
    ensureReady,
    apply,
    toggleWardrobe,
    wave: () => { waveTimer = 1.6; },
    encode,
    update,
    dispose() {
      closeWardrobe(true);
      disposeInstance(activeInst);
      activeInst = null;
      for (const list of hairCache.values()) {
        for (const it of list) it.geo.dispose();
      }
      hairCache.clear();
      for (const m of paintCache.values()) m.dispose();
      paintCache.clear();
      panelEl?.remove();
      topBtn?.remove();
    },
  };
}
