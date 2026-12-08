// [JS-DIET-4] Compact FMB1 binary runtime loader for gwanak-rpg fleet vehicles (15 ground + 4 traffic)
// Procedural builders preserved in scripts/lib/fleet-bake/ and baked via scripts/bake-fleet-models.mjs.
import * as THREE from '../three-ns.js';
import { FleetSpecs as specs } from './specs.js';
const T = THREE;
const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const SRGB_LUT = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);

let printMat = null;
function markings() {
  if (printMat) return printMat;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const c = cv.getContext('2d');
  const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.closePath(); c.fill(); };
  c.save(); c.translate(128, 124);
  const shield = (col, s) => {
    c.save(); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(0, -111);
    c.bezierCurveTo(44, -110, 81, -99, 107, -88); c.bezierCurveTo(100, 15, 77, 78, 0, 116);
    c.bezierCurveTo(-77, 78, -100, 15, -107, -88); c.bezierCurveTo(-81, -99, -44, -110, 0, -111); c.fill(); c.restore();
  };
  shield('#edbc42', 1); shield('#17337b', .968);
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1);
    poly('#e7a632', [[0, -21], [19, -38], [53, -44], [92, -70], [80, -31], [57, -10], [28, -3], [17, 17]]);
    for (let i = 0; i < 6; i++) poly(i % 2 ? '#fdd76c' : '#f6bc43', [[16 + i * 5, -27 + i * 2], [39 + i * 7, -46 + i * 3], [92 - i * 3, -76 + i * 10], [78 - i * 4, -44 + i * 8], [37, -7 + i * 2], [22, 8]]);
    poly('#f0b943', [[0, 1], [15, -3], [24, 24], [10, 37], [0, 43]]);
    c.restore();
  }
  poly('#f7d467', [[-12, -23], [-10, -42], [0, -51], [12, -44], [22, -43], [24, -37], [9, -36], [11, -17]]);
  c.fillStyle = '#edc047'; c.beginPath(); c.arc(0, -3, 17, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#cd3d49'; c.beginPath(); c.arc(0, -3, 12, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#295c99'; c.beginPath(); c.arc(0, -3, 12, 0, Math.PI); c.bezierCurveTo(-8, -13, -1, -12, 1, -4); c.bezierCurveTo(4, 3, 9, 1, 12, -3); c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 19px Arial'; c.fillText('POLICE', 0, 67); c.restore();
  c.fillStyle = '#16347e'; c.textAlign = 'center'; c.font = '900 77px Arial, sans-serif'; c.fillText('POLICE', 610, 99);
  c.font = '900 96px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'; c.fillText('경찰', 610, 226);
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  return (printMat = new T.MeshStandardMaterial({ map, roughness: .59, alphaTest: .16, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
}

const MAT_CACHE = new Array(8);
function getMat(id) {
  if (id === 4) return markings();
  if (MAT_CACHE[id]) return MAT_CACHE[id];
  const m =
    id === 1 ? new T.MeshPhongMaterial({ vertexColors: true, specular: 0x7896a7, shininess: 76, transparent: true, opacity: .73, depthWrite: false, side: T.DoubleSide }) :
    id === 2 ? new T.MeshBasicMaterial({ color: 0x2d8cff, side: T.DoubleSide }) :
    id === 3 ? new T.MeshBasicMaterial({ color: 0xff403e, side: T.DoubleSide }) :
    id === 5 ? new T.MeshPhysicalMaterial({ color: 0x51768b, metalness: .09, roughness: .21, transparent: true, opacity: .73, depthWrite: false, side: T.DoubleSide }) :
    id === 6 ? new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .6, depthWrite: false }) :
    id === 7 ? new T.MeshPhysicalMaterial({ color: 0x96bcc7, metalness: .10, roughness: .12, transparent: true, opacity: .30, depthWrite: false, side: T.DoubleSide }) :
    new T.MeshStandardMaterial({ vertexColors: true, metalness: .17, roughness: .43, side: T.DoubleSide });
  return (MAT_CACHE[id] = m);
}

function parsePack(ab) {
  const dv = new DataView(ab);
  if (dv.getUint32(0, true) !== 0x31424d46) throw new Error('Invalid FMB1 pack');
  const jsonLen = dv.getUint32(4, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 8, jsonLen)));
  const body = 8 + jsonLen;
  const geos = new Array(meta.geos.length);
  function getGeo(idx) {
    if (geos[idx]) return geos[idx];
    const [vc, ic, flags, offset] = meta.geos[idx];
    let o = body + offset;
    const p16 = new Int16Array(ab, o, vc * 3); o += vc * 6;
    const pos = new Float32Array(vc * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = p16[i] * 0.0005;
    let uv = null;
    if (flags & 2) {
      const u16 = new Uint16Array(ab, o, vc * 2); o += vc * 4;
      uv = new Float32Array(vc * 2);
      for (let i = 0; i < uv.length; i++) uv[i] = u16[i] / 65535;
    }
    const idxArr = new Uint16Array(ab, o, ic).slice(); o += ic * 2;
    const n8 = new Int8Array(ab, o, vc * 3); o += vc * 3;
    const norm = new Float32Array(vc * 3);
    for (let i = 0; i < norm.length; i++) norm[i] = n8[i] / 127;
    let col = null;
    if (flags & 1) {
      const c8 = new Uint8Array(ab, o, vc * 3);
      col = new Float32Array(vc * 3);
      for (let i = 0; i < col.length; i++) col[i] = SRGB_LUT[c8[i]];
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(norm, 3));
    if (col) g.setAttribute('color', new T.BufferAttribute(col, 3));
    if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(new T.BufferAttribute(idxArr, 1));
    g.computeBoundingSphere();
    return (geos[idx] = g);
  }
  return { models: meta.models, getGeo };
}

let fleetPack = null, fleetPromise = null;
let trafficPack = null, trafficPromise = null;
const cache = new Map(), parkedCache = new Map(), thrustRigs = new WeakMap();

export function loadFleetPack(url) {
  if (fleetPack) return Promise.resolve(fleetPack);
  return (fleetPromise ??= fetch(url).then(r => {
    if (!r.ok) throw new Error('fleet-pack HTTP ' + r.status);
    return r.arrayBuffer();
  }).then(ab => (fleetPack = parsePack(ab))));
}

export function loadTrafficPack(url) {
  if (trafficPack) return Promise.resolve(trafficPack);
  return (trafficPromise ??= fetch(url).then(r => {
    if (!r.ok) throw new Error('traffic-pack HTTP ' + r.status);
    return r.arrayBuffer();
  }).then(ab => (trafficPack = parsePack(ab))));
}

function buildNode(node, pack) {
  const obj = node.g !== undefined
    ? new T.Mesh(pack.getGeo(node.g), getMat(node.m || 0))
    : new T.Group();
  if (node.n) obj.name = node.n;
  if (node.v === 0) obj.visible = false;
  if (obj.isMesh) { obj.castShadow = !!node.cs; obj.receiveShadow = true; obj.userData.sharedGeo = true; }
  if (node.p) obj.position.set(node.p[0], node.p[1], node.p[2]);
  if (node.r) obj.rotation.set(node.r[0], node.r[1], node.r[2]);
  if (node.s) obj.scale.set(node.s[0], node.s[1], node.s[2]);
  if (node.u) Object.assign(obj.userData, node.u);
  if (node.c) for (const child of node.c) obj.add(buildNode(child, pack));
  return obj;
}

function template(id) {
  if (!specs[id]) throw new RangeError('Unknown vehicle ' + id);
  let root = cache.get(id);
  if (root) return root;
  const spec = fleetPack?.models?.[id];
  if (!spec) throw new Error('Fleet pack not loaded for ' + id);
  root = buildNode(spec, fleetPack);
  cache.set(id, root);
  return root;
}

export function create(id) {
  return template(id).clone(true);
}

export function parkedGeometry(id, finish) {
  const key = id + ':' + (finish ?? 'default');
  if (parkedCache.has(key)) return parkedCache.get(key);
  const gIdx = trafficPack?.models?.[key];
  if (gIdx === undefined) throw new Error('Traffic pack not loaded for ' + key);
  const g = trafficPack.getGeo(gIdx);
  parkedCache.set(key, g);
  return g;
}

export function thrust(root, liftPower, boost = false, dt) {
  if (!root) return;
  let r = thrustRigs.get(root);
  if (!r) {
    const assembly = root.getObjectByName('thrusters');
    if (!assembly) return;
    const wing = root.getObjectByName('rocket-wing');
    r = {
      assembly, boosters: root.getObjectByName('boost-nozzles'),
      wing, links: root.getObjectByName('rocket-wing-links'),
      rotors: root.getObjectByName('rocket-ground-fans'),
      seal: root.getObjectByName('rocket-ground-seal'),
      wy: wing?.position.y || 0, wz: wing?.position.z || 0,
      ft: 0, ang: 0, dep: 0, last: performance.now(),
    };
    thrustRigs.set(root, r);
  }
  const now = performance.now(), el = dt ?? Math.min(.10, (now - r.last) / 1000);
  r.last = now;
  const target = liftPower > 0 ? 1 : 0;
  if (r.wing && (target || r.ft)) {
    const ch = Math.max(0, Math.min(el, .10));
    r.ft += Math.sign(target - r.ft) * Math.min(Math.abs(target - r.ft), ch * 2.75);
    const f = r.ft * r.ft * (3 - 2 * r.ft);
    r.wing.position.y = r.wy + .27 * f; r.wing.position.z = r.wz - .034 * f; r.wing.rotation.x = -.085 * f;
    if (r.links) { r.links.visible = f > .012; r.links.scale.y = Math.max(.015, f); }
    if (r.seal) { r.seal.visible = f > .012; r.seal.scale.y = f; }
    r.ang = (r.ang + ch * 36 * f) % (Math.PI * 2);
    r.rotors?.children.forEach((it, i) => { it.rotation.z = (i % 2 ? 1 : -1) * r.ang; });
  }
  r.dep = clamp(r.dep + Math.sign(target - r.dep) * Math.min(Math.abs(target - r.dep), el * 3.4));
  r.assembly.visible = r.dep > 0;
  for (const bell of r.assembly.children) {
    bell.rotation.z = bell.userData.side * (-1.47 + 1.82 * r.dep);
    const jet = bell.children[0];
    jet.visible = liftPower > 0 && r.dep > .15;
    jet.scale.y = (.30 + .85 * liftPower) * r.dep;
  }
  if (r.boosters) for (const bell of r.boosters.children) {
    const jet = bell.children[0]; jet.visible = boost; jet.scale.y = 1.75;
  }
}

export { specs };
export default { specs, loadFleetPack, loadTrafficPack, create, parkedGeometry, thrust };
