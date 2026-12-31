// Compact FMB1 binary runtime loader
import { restCanvas } from '../../public/lib/canvas-rest.js';
import * as T from '../three-ns.js';
import { bufferedDecoder, bufferedMeshopt, modelModule, modelTask } from '../model-module.js';
import { finishCar } from './exterior.js';
import { FleetSpecs as specs } from './specs.js';
import { packShape } from './packed-shape.js';
import { getSh, mkCv, makeGeo } from '../streamer.js';
const { PI } = Math, SRGB_LUT = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);

let printMat = null, fleetMeta = null;
export const getFleetMeta = () => fleetMeta;
function markings() {
  if (printMat) return printMat;
  const [cv, c] = mkCv(1024, 512), M = fleetMeta?.markings, FC = getSh().ui.fltC;
  if (M) {
    const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.closePath(); c.fill(); };
    c.save(); c.translate(128, 124);
    for (const [col, s] of M.shields) { c.save(); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(...M.shield[0]); for (let i = 1; i < M.shield.length; i++) c.bezierCurveTo(...M.shield[i]); c.fill(); c.restore(); }
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); for (const [col, pts] of M.symPolys) poly(col, pts); c.restore(); }
    poly(...M.crown);
    // [BLDG-A] V39 roundel 0 (scripts/patches/police-badge.mjs): generic badge, no Taegeuk roundel
    if (M.roundel !== 0) {
      for (const [col, r] of [[FC[0], 17], [FC[1], 12]]) { c.fillStyle = col; c.beginPath(); c.arc(0, -3, r, 0, PI * 2); c.fill(); }
      c.fillStyle = FC[2]; c.beginPath(); c.arc(0, -3, 12, 0, PI); c.bezierCurveTo(-8, -13, -1, -12, 1, -4); c.bezierCurveTo(4, 3, 9, 1, 12, -3); c.fill();
    }
    c.textAlign = 'center';
    for (const [col, font, txt, x, y, inSave] of M.texts) { if (!inSave && c.getTransform().e > 1) c.restore(); c.textAlign = 'center'; c.fillStyle = col; c.font = font; c.fillText(txt, x, y); } // restore()가 정렬도 되돌린다
  }
  const map = Object.assign(restCanvas(new T.CanvasTexture(cv)), { colorSpace: T.SRGBColorSpace, anisotropy: 4 });
  return (printMat = new T.MeshStandardMaterial({ map, roughness: .59, alphaTest: .16, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
}

const MAT_CACHE = new Array(8);
function getMat(id) {
  if (id === 4) return markings();
  if (MAT_CACHE[id]) return MAT_CACHE[id];
  const d = getSh().ui.fltM[id] || getSh().ui.fltM[0];
  const o = { ...(d.vc && { vertexColors: true }), ...(d.c != null && { color: d.c }), ...(d.mt != null && { metalness: d.mt, roughness: d.r }), ...(d.tr && { transparent: true, opacity: d.op, depthWrite: false }), ...(d.ds && { side: T.DoubleSide }) };
  return (MAT_CACHE[id] = new (d.s ? T.MeshStandardMaterial : T.MeshBasicMaterial)(o));
}

// keep = false: every call builds a new geometry from the packed bytes, and the caller owns it. The traffic paints wheel marks into its own
// copy, so a kept original would hold all vehicle shapes in memory twice (23 MB).
function parsePack(raw, keep = true) {
  const dv = new DataView(raw);
  if (dv.getUint32(0, true) !== 0x31424d46) throw Error('FMB1');
  const jl = dv.getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, jl))), body = 8 + jl, geos = new Array(meta.geos.length);
  let parts = null;
  const uF = (src, k, lut) => { const a = new Float32Array(src.length); for (let i = 0; i < a.length; i++) a[i] = lut ? lut[src[i]] : src[i] * k; return a; };
  function getGeo(idx) {
    if (idx.length) return join(...idx.map(getGeo)); // 차체와 덧붙인 부품(노란 통학버스)
    if (geos[idx]) return geos[idx];
    const [vc, ic, fl, off] = meta.geos[idx], ab = parts ? parts.get(idx) : raw; let o = parts ? 0 : body + off;
    const pos = uF(new Int16Array(ab, o, vc * 3), 5e-4); o += vc * 6;
    const uv = fl & 2 ? (o += vc * 4, uF(new Uint16Array(ab, o - vc * 4, vc * 2), 1 / 65535)) : null;
    const idxArr = new Uint16Array(ab, o, ic).slice(); o += ic * 2;
    const norm = uF(new Int8Array(ab, o, vc * 3), 1 / 127); o += vc * 3;
    const col = fl & 1 ? uF(new Uint8Array(ab, o, vc * 3), 0, SRGB_LUT) : null;
    const g = makeGeo({ pos, norm, col, uv, idx: idxArr });
    return keep ? (geos[idx] = g) : g;
  }
  // Give the unpacked file back (9 MB for the traffic) and keep the bytes of the named models only
  const trim = names => {
    if (parts) return;
    parts = new Map();
    for (const i of names.flatMap(k => meta.models[k])) {
      const [vc, ic, fl, off] = meta.geos[i];
      parts.set(i, raw.slice(body + off, body + off + vc * (9 + (fl & 2 ? 4 : 0) + (fl & 1 ? 3 : 0)) + ic * 2));
    }
    raw.transfer?.(0); // no other reader: the traffic file is parsed once
    raw = null;
  };
  return { models: meta.models, near: meta.near, getGeo, trim };
}

const join = (a, b) => {
  const g = a.clone(), n = a.attributes.position.count, put = (x, y) => { const o = new x.constructor(x.length + y.length); o.set(x); o.set(y, x.length); return o; };
  for (const k in g.attributes) g.setAttribute(k, new T.BufferAttribute(put(a.attributes[k].array, b.attributes[k].array), 3));
  g.setIndex(new T.BufferAttribute(put(a.index.array, b.index.array.map(i => i + n)), 1)); g.computeBoundingSphere();
  return g;
};
let fleetPack = null, trafficPack = null;
const cache = new Map(), stand = new Map(); // stand: traffic shapes that stand in for a car still loading
const fmb = bufferedDecoder(modelModule('lib/fmb2.js'));
export async function readPack(url, keep) {
  const res = await fetch(url);
  if (!res.ok) throw Error(res.status);
  let ab = await res.arrayBuffer();
  if (new DataView(ab).getUint32(0, true) === 0x32424d46) {
    const [{ unpack }, { MeshoptDecoder }] = await Promise.all([fmb(), bufferedMeshopt()]);
    // A decoder may return the input itself. Only discard a separate compressed stream.
    const encoded = ab;
    ab = await unpack(encoded, MeshoptDecoder);
    if (ab !== encoded) encoded.transfer?.(0);
  }
  return parsePack(ab, keep);
}
// 시작할 때는 기본 차 1대만 든 fleet-core.fmb(빌드가 dist에 만듦, scripts/meshopt-lite-glbs.mjs)를 받고, 다른 차는 처음 필요할 때(차고, 차 탈취, 바꾸기)
//   전체 팩을 받는다. 코어가 없거나(개발 서버) 못 읽으면 전체 팩을 바로 받는다. 받는 동안 그 차는 교통 팩의 같은 차종 저폴리 형상으로 보인다
let fullU;
const full = modelTask(() => readPack(fullU));
const initial = modelTask(async u => {
  fullU = u;
  const [pack, meta] = await Promise.all([
    readPack(u.replace('fleet-pack', 'fleet-core')).catch(full),
    fetch('data/fleet-meta.json').then(r => r.ok ? r.json() : null).catch(() => null),
  ]);
  if (meta) fleetMeta = meta;
  return (fleetPack = pack);
});
export const loadFleetPack = u => fleetPack ? Promise.resolve(fleetPack) : initial(u);
export async function loadFleetFull() {
  if (!fullU) throw Error('fleet');
  await initial(fullU);
  return (fleetPack = await full());
}
export const hasFleetModel = id => !!fleetPack?.models[id];
// The built game starts with the shapes drawn from 25 m on (traffic-core.fmb, scripts/meshopt-lite-glbs.mjs). traffic-ext/near-cars.js fetches the rest
export const loadTrafficPack = modelTask(async u => (trafficPack = await (import.meta.env?.PROD ? readPack(u.replace('-pack', '-core'), false).catch(() => readPack(u, false)) : readPack(u, false))));
export const nearFiles = () => trafficPack?.near;

function buildNode(n, pack, id = n.n) {
  const o = n.g !== undefined ? new T.Mesh(pack.getGeo(n.g), getMat(n.m || 0)) : new T.Group();
  if (n.n) o.name = n.n; if (n.v === 0) o.visible = false;
  if (o.isMesh) { o.material = finishCar(o.material, o.geometry, id, n); o.castShadow = !!n.cs; o.receiveShadow = true; o.userData.sharedGeo = true; }
  if (n.p) o.position.set(...n.p); if (n.r) o.rotation.set(...n.r); if (n.s) o.scale.set(...n.s);
  if (n.u) Object.assign(o.userData, n.u);
  if (n.c) for (const ch of n.c) o.add(buildNode(ch, pack, id));
  return o;
}

// 직접 모는 차의 가벼운 형상 [일반, 멀리]. public/app-ext/fleet-light.js가 필요할 때 부른다
export const loadLight = async id => {
  const p = await readPack(fullU.replace('fleet-pack', 'fleet-light/' + id));
  return [p.models.std, p.models.far].map(n => buildNode(n, p));
};

// Only the sanitation shift needs this body. Each truck gets its own wheel and door rig.
export const loadSanitation = modelTask(async () => {
  const p = await readPack(fullU.replace('fleet-pack', 'sanitation'));
  const root = buildNode(p.models.near, p);
  return {
    create: () => root.clone(true),
    light: async () => [p.models.std, p.models.far].map(n => buildNode(n, p))
  };
});

let phMat = null;
const standIn = id => Object.keys(trafficPack.models).find(q => q.startsWith(id + ':'));
export const create = id => {
  if (!specs[id]) throw RangeError(id);
  if (!fleetPack.models[id]) { // 아직 안 받은 차: 전체 팩을 받기 시작하고 저폴리 대신 모습(userData.ph)을 돌려준다
    loadFleetFull().catch(() => {});
    const g = new T.Group(), k = trafficPack && standIn(id);
    g.userData.ph = id;
    if (k) { const m = new T.Mesh(stand.get(k) || stand.set(k, trafficPack.getGeo(trafficPack.models[k])).get(k), phMat ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: .55 })); m.castShadow = m.receiveShadow = true; m.userData.sharedGeo = true; g.add(m); }
    return g;
  }
  const root = cache.get(id) || cache.set(id, buildNode(fleetPack.models[id], fleetPack)).get(id);
  return root.clone(true);
};
// A new geometry on every call: the caller may change it and needs no clone
export const parkedGeometry = (id, fin, optional = false) => {
  const k = id + ':' + (fin ?? 'default');
  if (optional && trafficPack?.models?.[k] == null) return null;
  return trafficPack.getGeo(trafficPack.models[k]);
};

export const packTraffic = g => packShape(g, SRGB_LUT);
// The street has all its vehicles: of the file keep only what create() may still show for a car that is loading
export const trimTraffic = () => trafficPack.trim(Object.keys(specs).map(standIn).filter(Boolean));

export { specs };
export default { specs, loadFleetPack, loadFleetFull, hasFleetModel, loadTrafficPack, create, parkedGeometry, loadLight };
