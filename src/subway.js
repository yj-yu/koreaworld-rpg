// 서울 도시철도 1~9호선 + 신분당선 50개 주요역 네트워크 & S-Map 지하 승강장 Cutaway 투시
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_ORIGIN } from './districts.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, mkCv, mkEl, n3 } from './streamer.js';
import { matchKorean } from './search/index.js';
import './subway.css';

let META, metaP, LINE_ROUTES = {}, LINE_LINKS = {};
export let SEOUL_METRO_LINES = {};
export const loadSubwayMeta = () => (metaP ||= fetch('data/subway-meta.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => (META = d)));
if (!import.meta.env?.PROD) await loadSubwayMeta();

const { min: Mn, max: Mx, abs: Ma, hypot: Mh, floor: Mf, sin: Ms, cos: Mc, atan2: Mat, sqrt: Msq, PI } = Math, D = document;
const lineLbl = l => (l === '신분당' || l.length > 1 ? '신분당' : l + '호선');
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), _yA = new THREE.Vector3(0, 1, 0);
const mBoxes = (specs, ex = []) => {
  const ps = specs.map(([w, h, d, x, y, z, hex, rx, ry, rz]) => { const g = colGeo(new THREE.BoxGeometry(w, h, d), hex); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); }).concat(ex);
  const m = mergeGeometries(ps, false); ps.forEach(p => p.dispose()); m.computeBoundingSphere(); return m;
};
const pSh = (s, ps) => { for (const [k, v] of ps) s = s.replace(`#include <${k}>`, k === 'color_vertex' || k === 'map_fragment' ? v : `#include <${k}>\n${v}`); return s; };
const ptSeg = (px, pz, ax, az, bx, bz) => { const [, cx, cz, d2, L] = segProj(px, pz, ax, az, bx, bz), l = Msq(L) || 1; return { d: Msq(d2), cx, cz, dx: (bx - ax) / l, dz: (bz - az) / l }; };

const cTex = (cv, s) => Object.assign(new THREE.CanvasTexture(cv), s ? { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 } : { anisotropy: 4 });
function makeBadgeTex() {
  const [cv, c] = mkCv(256, 256), B = getSh().ui.subB;
  c.fillStyle = '#f00'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 114, 0, PI * 2); c.stroke();
  for (const [x, y, w, h, r, f] of B.r) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  c.beginPath(); for (const [x, y, r] of B.a) c.arc(x, y, r, 0, PI * 2); c.fill();
  c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (const [x0, y0, x1, y1] of B.l) c.moveTo(x0, y0), c.lineTo(x1, y1); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [f, tx, y] of B.t) c.font = f + META.banner.f, c.fillText(tx, 128, y);
  return cTex(cv);
}

export function createSubwaySystem({ scene, origin = SEOUL_ORIGIN, heightAt, sampleTerrainPair, mapRoads = null, streamer = null, onTeleport, onToast, stationsRaw = [] }) {
  let O = origin || SEOUL_ORIGIN;
  const SUB = getSh().ui.sub, SI = SUB.id, M = META, { geo: MG, sh: SH, banner: MB } = M, hAt = (x, z, fb = 0) => (heightAt ? heightAt(x, z) : fb);
  const root = Object.assign(new THREE.Group(), { name: SI[13] }); scene.add(root);
  if (!Array.isArray(stationsRaw)) { SEOUL_METRO_LINES = stationsRaw.lines || {}; LINE_ROUTES = stationsRaw.routes || {}; LINE_LINKS = stationsRaw.links || {}; stationsRaw = stationsRaw.stations || []; }
  const stations = stationsRaw.map((s, i) => ({ ...s, _i: i, x: 0, y: 0, z: 0, exitX: 0, exitZ: 0, exitYaw: 0, totemX: 0, totemY: 0, totemZ: 0, spawnX: 0, spawnZ: 0, _cs: 0, _ns: [], primaryColor: SEOUL_METRO_LINES[s.lines[0]]?.color || SI[16] }));

  const uN = { value: 0 }, lCol = (l, fb = SI[17]) => SEOUL_METRO_LINES[l]?.color || fb;
  const wM = (m, v, f, k, ex) => { m.onBeforeCompile = s => { s.uniforms.uNight = uN; ex && Object.assign(s.uniforms, ex); s.vertexShader = pSh(s.vertexShader, v); s.fragmentShader = pSh(s.fragmentShader, f); }; m.customProgramCacheKey = () => k; return m; };
  // 실제 출구 자리(data exits, scripts/build-station-exits.mjs): 첫째는 주 출구, 나머지는 캐노피만 추가 인스턴스로
  const XE = stations.flatMap(s => (s.exits || []).slice(1).map(e => ({ s, e, x: 0, y: 0, z: 0 }))), NS = stations.length, NI = NS + XE.length;
  for (const x of XE) (x.s._xe ||= []).push(x);
  const aIx = n => Object.assign(new THREE.BufferAttribute(new Float32Array(n).fill(63), 1), { isInstancedBufferAttribute: true, meshPerAttribute: 1 });
  const mkI = (g, m, rs, n = NS) => Object.assign(new THREE.InstancedMesh(g, m, n), { frustumCulled: false, receiveShadow: !!rs });
  const sm = o => new THREE.MeshStandardMaterial(o), bm = o => new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, ...o });
  // 역명판 아틀라스: 256x40 칸 8x8 (2048x320). 가까운 역(syncS 2 km)만 칸을 빌려 그리고(오래 안 쓴 칸부터 돌려씀), 마지막 칸 63은 이름 없는 판.
  // 전 역 300여 곳을 한 장에 그리면 2048x1560(밉맵 포함 약 17 MB 영상 메모리)이라 칸 캐시로 바꿨다. 하늘에서는 글자가 안 보이므로 칸 없는 역은 빈 판
  const FC = 8, FS = .5, FR = 8, BL = 63, [fCv, fc] = mkCv(2048, FR * 80 * FS), ff = 'px ' + MB.f, cell = new Map(), lru = [];
  const fTx = (s, x, y, sz, cl, a = 'center', w) => (fc.fillStyle = cl, fc.font = '900 ' + sz + ff, fc.textAlign = a, fc.fillText(s, x, y, w));
  fc.textBaseline = 'middle'; fc.lineWidth = 2.4;
  const plate = (s, i, c) => {
    fc.setTransform(FS, 0, 0, FS, (c % FC) * 512 * FS, Math.floor(c / FC) * 80 * FS);
    if (!s) { fc.fillStyle = '#112'; fc.fillRect(0, 0, 512, 80); return; }
    const x = 0, y = 0, ls = s.lines, n = ls.length, r = n > 1 ? 17 : 20, sp = n > 2 ? 36 : 39;
    fc.fillStyle = '#112'; fc.fillRect(x, y, 512, 80);
    ls.forEach((l, k) => {
      fc.fillStyle = lCol(l); fc.fillRect(x + k * 512 / n, y, 512 / n + 1, 11);
      const bx = x + 32 + k * sp;
      fc.beginPath(); fc.arc(bx, y + 46, r, 0, PI * 2); fc.fill(); fc.strokeStyle = '#fff'; fc.stroke();
      fTx(l, bx, y + 47, l.length > 1 ? 10 : 20, '#fff');
    });
    const t0 = x + 46 + (n - 1) * sp + r, mw = x + 404 - t0, nm = s.name.endsWith('역') ? s.name : s.name + '역';
    fTx(nm, t0, y + 36, nm.length > 6 ? 22 : 28, '#fff', 'left', mw);
    fTx(s.id.replace(/-/g, ' ').toUpperCase(), t0, y + 62, 13, '#cde', 'left', mw);
    fc.fillStyle = '#013'; fc.beginPath(); fc.roundRect(x + 412, y + 17, 88, 56, 7); fc.fill(); fc.strokeStyle = '#fd0'; fc.stroke();
    fTx('출구', x + 478, y + 36, 15, '#fff'); fTx('EXIT', x + 478, y + 56, 10, '#fd0');
    fc.setTransform(1, 0, 0, 1, 0, 0);
  };
  plate(null, 0, BL);
  // 출구 번호 아틀라스(OSM ref, 8x8 칸 64 px): 캐노피 판의 번호 칸만 이 칸으로 바꿔 그린다. 63은 번호 없음(판 그대로)
  const RF = [...new Set(stations.flatMap(s => (s.exits || []).map(e => e[3]).filter(Boolean)))].slice(0, 63), [nCv, nc] = mkCv(512, 512);
  RF.forEach((r, k) => { const x = (k % 8) * 64, y = Mf(k / 8) * 64; nc.fillStyle = '#013'; nc.fillRect(x, y, 64, 64); nc.fillStyle = '#fd0'; nc.font = '900 ' + (r.length > 2 ? 30 : 46) + ff; nc.textAlign = 'center'; nc.textBaseline = 'middle'; nc.fillText(r, x + 32, y + 34, 60); });
  const noT = cTex(nCv, 1), noOf = e => { const k = RF.indexOf(e?.[3]); return k < 0 ? BL : k; };
  // 역 s의 칸 번호 (없으면 빌려 그림). keep: 지금 필요한 역들(돌려쓰기에서 뺌)
  const cellFor = (s, keep) => {
    let c = cell.get(s); if (c != null) return c;
    if (cell.size < BL) c = cell.size; else { const k = lru.findIndex(o => !keep.has(o)); if (k < 0) return BL; const o = lru.splice(k, 1)[0]; c = cell.get(o); cell.delete(o); }
    cell.set(s, c); lru.push(s); plate(s, s._i, c); fascT.needsUpdate = true; return c;
  };
  const fascT = cTex(fCv, 1), L = 0xff00ff, E = 0x00ff00, K = 0x161b23;
  const sV = [['common', 'attribute float aIdx,aNo;varying float vIdx,vNo;'], ['begin_vertex', 'vIdx=aIdx;vNo=aNo;'], ...SH.subV];
  const sF = [
    ['common', 'varying float vIdx,vNo;uniform sampler2D uNo;'], ['map_fragment', ''],
    ['color_fragment', 'float qB=step(.8,vColor.g*vColor.b-vColor.r);if(qB>.5)diffuseColor.rgb=texture2D(map,(vec2(mod(vIdx,' + FC + '.),' + (FR - 1) + '.-floor(vIdx/' + FC + '.))+clamp(vMapUv,.01,.99))/vec2(' + FC + '.,' + FR + '.)).rgb;vec2 l=vMapUv;if(qB>.5&&vNo<62.5&&l.x>.805&&l.x<.91&&l.y>.09&&l.y<.79)diffuseColor.rgb=texture2D(uNo,(vec2(mod(vNo,8.),7.-floor(vNo/8.))+vec2((l.x-.805)/.105,(l.y-.09)/.7))/8.).rgb;'],
    ['metalnessmap_fragment', 'metalnessFactor*=1.-qB;'],
    ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*(qB*(.08+uNight)+vec3(.6,.45,.25)*sbIn*uNight);'],
    ...SH.subF,
  ];
  const mkM = (r, m, u) => wM(sm({ vertexColors: true, map: fascT, roughness: r, metalness: m }), sV, sF, SUB.k[0] + '2' + FC + FR, { uWell: { value: u }, uNo: { value: noT } });
  const bnPl = (w, h, y, z, d) => [0, 1].map(k => colGeo(new THREE.PlaneGeometry(w, h), 0x00ffff).rotateY(k * PI).translate(0, y, z + (k ? -d : d)));
  const canG = mBoxes([
    ...MG.canopy, ...[[.62, .22, 2.95, K], [.04, .24, 3.27, 0xd0d8e0], [.06, .24, 2.63, L]].map(([h, d, y, c]) => [4, h, d, 0, y, -2.93, c]), [3, .42, .06, 0, .34, 2.44, E],
    ...[-1, 1].flatMap(s => [[.04, .07, 5.88, 1.85 * s, 2.66, -.02, L, .055], [.09, .03, 4.95, 1.08 * s, 2.57, .02, E, .055], [.03, .05, 4.8, 1.56 * s, .86, .05, E], ...[-1.7, 0, 1.7].map(z => [.05, 1.58, .05, 1.72 * s, 1.78, z, K])]),
  ], bnPl(3.92, .56, 2.95, -2.93, .12)), canM = mkM(.45, .3, 1), canI = mkI(canG, canM, 1, NI);
  const glG = mBoxes(MG.glass), glM = wM(sm({ color: 0x627788, roughness: .16, metalness: .36, transparent: true, opacity: .44, depthWrite: false, side: THREE.DoubleSide }), SH.glV, SH.glF, SUB.k[1]), glI = mkI(glG, glM, 0, NI);
  const totG = mBoxes(MG.totem, [
    ...[[.35, .11, K], [.37, .055, L]].map(([r, l, cl]) => colGeo(new THREE.CylinderGeometry(r, r, l, 20), cl).rotateX(PI * .5).translate(0, 3.66, 0)),
    ...bnPl(.8, .14, 3.12, 0, .055),
  ]), totM = mkM(.34, .45, 0), totI = mkI(totG, totM);
  const bdgG = mBoxes([], [0, 1].map(k => new THREE.CircleGeometry(.305, 20).rotateY(k * PI).translate(0, 3.66, k ? -.059 : .059)));
  const bdgT = makeBadgeTex(), bdgM = wM(sm({ map: bdgT, roughness: .3, metalness: .08 }), SH.bdV, SH.bdF, SUB.k[2]), bdgI = mkI(bdgG, bdgM);
  const aI = aIx(NI), aT = aIx(NS), aN = aIx(NI); canG.setAttribute('aIdx', aI); totG.setAttribute('aIdx', aT); canG.setAttribute('aNo', aN); totG.setAttribute('aNo', aIx(NS));
  // 원거리(고도 60 m 위) 캐노피: 가장 큰 상자 8개만(약 100 삼각형, 원본 976). 비행 화면에서 전 역 320개가 31만 삼각형이었다. 토템,배지는 숨김
  const canFar = mBoxes(MG.canopy.slice().sort((a, b) => b[0] * b[1] * b[2] - a[0] * a[1] * a[2]).slice(0, 8)); canFar.setAttribute('aIdx', aI); canFar.setAttribute('aNo', aN);
  let farS = false;
  const setFar = (f, pos) => { if (f === farS) return; farS = f; canI.geometry = f ? canFar : canG; totI.visible = bdgI.visible = !f; syncS(pos); };
  const insts = [canI, glI, totI, bdgI]; root.add(...insts);

  let sxV = 1;
  const setEx = (st, bx, bz, by) => { sxV++; const dx = Ms(by), dz = Mc(by); st.exitX = bx; st.exitZ = bz; st.exitYaw = by; st.totemX = bx - dx * 3.8; st.totemZ = bz - dz * 3.8; st.spawnX = bx - dx * 3.2; st.spawnZ = bz - dz * 3.2; };
  const exXZ = e => [(e[1] - O.lon) * O.kx, -(e[0] - O.lat) * O.kz, e[2] * PI / 180];
  // 캐노피 입구(모델 -z, 역명판 쪽)가 역 중심 반대쪽을 보게 (scripts/build-station-exits.mjs 와 같은 규칙)
  const fcC = (st, x, z, y) => [x, z, Ms(y) * (x - st.x) + Mc(y) * (z - st.z) > 0 ? y + PI : y];
  function snapSt(st, useC) {
    sxV++;
    if (st.exits?.length) return setEx(st, ...exXZ(st.exits[0]));
    const segs = st._ns.slice(); if (useC && streamer?.roadSegsAround) segs.push(...streamer.roadSegsAround(st.x, st.z, 85, 5));
    if (!segs.length) { st.exitX = st.x + 5; st.exitZ = st.z + 3; st.exitYaw = 0; st.totemX = st.x + 2.4; st.totemZ = st.z - .4; st.spawnX = st.exitX; st.spawnZ = st.exitZ - 3.2; return; }
    const near = []; for (const sg of segs) { const q = ptSeg(st.x, st.z, sg.ax, sg.az, sg.bx, sg.bz); if (q.d < 75) near.push({ ...q, w: sg.w, c: sg.c }); }
    near.sort((a, b) => a.d - b.d);
    const bld = [];
    if (useC && streamer?.collider?.byChunk) {
      const sx = Mf(st.x / 500), sz = Mf(st.z / 500);
      n3((dx, dz) => {
        for (const b of streamer.collider.byChunk.get(`${sx + dx},${sz + dz}`) || [])
          if (b.x1 >= st.x - 80 && b.x0 <= st.x + 80 && b.z1 >= st.z - 80 && b.z0 <= st.z + 80) bld.push(...quadsOf(b));
      });
    }
    const cands = [];
    for (let i = 0; i < Mn(8, near.length); i++) {
      const sg = near[i], nx = -sg.dz, nz = sg.dx, y = Mat(sg.dx, sg.dz);
      for (const sd of [1, -1]) for (const ex of M.extra) for (const al of M.along)
        cands.push(fcC(st, sg.cx + nx * sd * (sg.w * .5 + ex) + sg.dx * al, sg.cz + nz * sd * (sg.w * .5 + ex) + sg.dz * al, y));
    }
    const bY = near[0] ? Mat(near[0].dx, near[0].dz) : 0;
    for (let r = 8; r <= 48; r += 4) for (let a = 0; a < 16; a++) cands.push(fcC(st, st.x + Mc(a * PI / 8) * r, st.z + Ms(a * PI / 8) * r, bY));
    cands.sort((a, b) => Mh(a[0] - st.x, a[1] - st.z) - Mh(b[0] - st.x, b[1] - st.z));
    const clr = ([cx, cz, yaw]) => {
      const dx = Ms(yaw), dz = Mc(yaw), rx = dz, rz = -dx, tx = cx - dx * 3.8, tz = cz - dz * 3.8;
      const rP = M.rPts.map(([a, b, p]) => [cx + dx * a + rx * b, cz + dz * a + rz * b, p]);
      for (const s of segs) for (const [px, pz, pad] of rP) if (Msq(segProj(px, pz, s.ax, s.az, s.bx, s.bz)[3]) < s.w * .5 + pad) return false;
      const bP = M.bPts.map(([a, b]) => [cx + dx * a + rx * b, cz + dz * a + rz * b]);
      for (const b of bld) {
        if (cx < b.x0 - 4 || cx > b.x1 + 4 || cz < b.z0 - 4 || cz > b.z1 + 4) continue;
        for (const [px, pz] of bP) if (pip(px, pz, b.pts)) return false;
        for (let k = 0; k < b.pts.length; k += 2) if (Mh(cx - b.pts[k], cz - b.pts[k + 1]) < 1.9 || Mh(tx - b.pts[k], tz - b.pts[k + 1]) < 1.2) return false;
      }
      return true;
    };
    setEx(st, ...(cands.find(clr) || cands[0] || [st.x + 5, st.z + 3, 0]));
  }
  // 추가 출구는 플레이어 900 m 안의 것만 인스턴스 앞쪽 칸에 모아 그린다(전 역 약 1천 개, 멀리 있는 것은 그리지 않음)
  let xN = [], xP = null, SL = stations, XB = NS;
  const upX = (x, k) => { x.k = k; _q.setFromAxisAngle(_yA, x.yw); _m4.compose(_p.set(x.x, x.y, x.z), _q, _s); canI.setMatrixAt(XB + k, _m4); glI.setMatrixAt(XB + k, _m4); _c.setStyle(x.s.primaryColor, THREE.SRGBColorSpace); canI.setColorAt(XB + k, _c); aI.array[XB + k] = x.s._c ?? BL; aN.array[XB + k] = noOf(x.e); };
  const syncX = pos => {
    if (pos) xP = { x: pos.x, z: pos.z }; if (!xP) return false;
    const nn = []; for (const x of XE) if (Mh(x.x - xP.x, x.z - xP.z) < 900) nn.push(x);
    if (nn.length === xN.length && nn.every((x, k) => x === xN[k])) return false;
    xN = nn; nn.forEach((x, k) => { x.y = hAt(x.x, x.z); upX(x, k); }); canI.count = glI.count = XB + nn.length; aI.needsUpdate = aN.needsUpdate = true; return true;
  };

  const upInst = st => {
    const j = st._slot ?? st._i; if (j < 0) return;
    _q.setFromAxisAngle(_yA, st.exitYaw); _m4.compose(_p.set(st.exitX, st.y, st.exitZ), _q, _s);
    canI.setMatrixAt(j, _m4); glI.setMatrixAt(j, _m4);
    _c.setStyle(st.primaryColor, THREE.SRGBColorSpace); canI.setColorAt(j, _c);
    _m4.compose(_p.set(st.totemX, st.totemY, st.totemZ), _q, _s);
    totI.setMatrixAt(j, _m4); bdgI.setMatrixAt(j, _m4); totI.setColorAt(j, _c); bdgI.setColorAt(j, _c);
    aI.array[j] = aT.array[j] = st._c ?? BL; aN.array[j] = noOf(st.exits?.[0]);
  };
  // 지상에서는 2 km 안 역의 출입구만 인스턴스 앞 칸에 모아 그린다(전 역 300여 곳 캐노피가 약 40만 삼각형). 하늘(원거리 형상)에서는 전부
  const syncS = pos => {
    const R2 = farS || !pos ? Infinity : 4e6, L = R2 === Infinity ? stations : stations.filter(s => (s.exitX - pos.x) ** 2 + (s.exitZ - pos.z) ** 2 < R2);
    if (L.length === SL.length && L.every((s, k) => s === SL[k])) return false;
    SL = L; XB = L.length; for (const s of stations) s._slot = -1;
    const keep = new Set(R2 === Infinity ? [] : L.slice().sort((a, b) => (a.exitX - pos.x) ** 2 + (a.exitZ - pos.z) ** 2 - (b.exitX - pos.x) ** 2 - (b.exitZ - pos.z) ** 2).slice(0, BL)); for (const s of stations) s._c = keep.has(s) ? cellFor(s, keep) : cell.get(s) ?? BL;
    L.forEach((s, j) => { s._slot = j; upInst(s); });
    totI.count = bdgI.count = XB; xN = []; canI.count = glI.count = XB; syncX(pos);
    aI.needsUpdate = aT.needsUpdate = aN.needsUpdate = true; for (const m of insts) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    return true;
  };

  function projectAll(no = O) {
    O = no || SEOUL_ORIGIN; sxV++;
    for (const s of stations) { s.x = (s.lon - O.lon) * O.kx; s.z = -(s.lat - O.lat) * O.kz; s._cs = 0; s._ns.length = 0; }
    for (const r of mapRoads || []) {
      const c = r[0], w = r[1]; if (c > 4 || c === 8 || r.length < 6) continue;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let i = 2; i + 1 < r.length; i += 2) { x0 = Mn(x0, r[i]); x1 = Mx(x1, r[i]); z0 = Mn(z0, r[i + 1]); z1 = Mx(z1, r[i + 1]); }
      for (const s of stations) if (s.x >= x0 - 105 && s.x <= x1 + 105 && s.z >= z0 - 105 && s.z <= z1 + 105)
        for (let i = 2; i + 3 < r.length; i += 2) {
          const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3];
          if (Mn(ax, bx) <= s.x + 95 && Mx(ax, bx) >= s.x - 95 && Mn(az, bz) <= s.z + 95 && Mx(az, bz) >= s.z - 95) s._ns.push({ c, w, ax, az, bx, bz });
        }
    }
    for (const s of stations) { snapSt(s, 0); s.y = hAt(s.exitX, s.exitZ); s.totemY = hAt(s.totemX, s.totemZ, s.y); upInst(s); }
    for (const x of XE) [x.x, x.z, x.yw] = exXZ(x.e); xN = []; canI.count = glI.count = XB; syncX();
    for (const m of insts) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  const sH = new Float64Array(4);
  function refreshHeights(pos) {
    let ch = syncS(pos) | syncX(pos);
    for (const s of stations) {
      let rs = false;
      if (!s._cs && streamer?.isChunkLoaded?.(Mf(s.x / 500), Mf(s.z / 500))) { snapSt(s, 1); s._cs = rs = true; }
      if (sampleTerrainPair) { sH.set([s.exitX, s.exitZ, s.totemX, s.totemZ]); sampleTerrainPair(sH); }
      else { sH[0] = hAt(s.exitX, s.exitZ, s.y); sH[1] = hAt(s.totemX, s.totemZ, s.totemY); }
      if (rs || Ma(sH[0] - s.y) > .04 || Ma(sH[1] - s.totemY) > .04) { s.y = sH[0]; s.totemY = sH[1]; upInst(s); ch = true; }
    }
    for (const x of xN) { const y = hAt(x.x, x.z, x.y); if (Ma(y - x.y) > .04) { x.y = y; upX(x, x.k); ch = true; } }
    if (ch) insts.forEach(m => { m.instanceMatrix.needsUpdate = true; }); return ch;
  }
  projectAll(O);

  const pGrp = Object.assign(new THREE.Group(), { name: SI[14], visible: false }), mkMsh = (g, m, r) => Object.assign(new THREE.Mesh(g, m), { renderOrder: r });
  const pG = mBoxes(MG.platform), pM = bm({ vertexColors: true, transparent: true, opacity: .92 });
  const tG = mBoxes(MG.train), tM = bm({ vertexColors: true, color: new THREE.Color(0xffffff) }), tMesh = mkMsh(tG, tM, 7); tMesh.position.set(-5.05, .15, -24);
  const [bCv, bCtx] = mkCv(512, 128), bTex = cTex(bCv, 1), bG = new THREE.PlaneGeometry(11.5, 2.85), bM = bm({ map: bTex, transparent: true, side: THREE.DoubleSide });
  bM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(getSh().misc.gl[15], M.bannerFrag); }; bM.customProgramCacheKey = () => SUB.k[3];
  const bMesh = mkMsh(bG, bM, 8); bMesh.position.set(0, 5.2, 0);
  pGrp.add(mkMsh(pG, pM, 6), tMesh, bMesh); root.add(pGrp);

  let cutOn = false, actSt = stations.find(s => s.name === SI[15]) || stations[0], nearSt = null, nearD = Infinity, trT = 0, hT = 0, mOpen = false, selL = 'ALL', sQ = '', pSt = null, pShw = false;
  const paintB = st => {
    const c = bCtx, col = st.primaryColor;
    c.clearRect(0, 0, 512, 128); c.fillStyle = MB.bg; c.beginPath(); c.roundRect(4, 4, 504, 120, 22); c.fill();
    c.lineWidth = 6; c.strokeStyle = col; c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(58, 64, 34, 0, PI * 2); c.fill(); c.textBaseline = 'middle';
    const tx = [lineLbl(st.lines[0]), st.name.replace(/역$/, '') + '역', st.gu + fmt(M.bannerSub, { d: st.depth }), M.bannerLive];
    MB.rows.forEach(([cl, f, a, x, y], i) => { c.fillStyle = cl; c.font = f + ' ' + MB.f; c.textAlign = a; c.fillText(tx[i], x, y); });
    bTex.needsUpdate = true;
  };
  function toggleCutawayPlatform(f = null) {
    if (f?.name) { actSt = f; cutOn = true; }
    else { cutOn = typeof f === 'boolean' ? f : !cutOn; if (cutOn && nearSt && nearD < 120) actSt = nearSt; }
    pGrp.visible = cutOn;
    if (cutOn && actSt) {
      actSt.y = hAt(actSt.x, actSt.z, actSt.y); pGrp.position.set(actSt.x, actSt.y - 9.2, actSt.z);
      tM.color.setStyle(actSt.primaryColor).lerp(_c.setHex(0xffffff), .62); trT = 0; tMesh.position.z = -32; paintB(actSt);
      onToast?.(fmt(M.toastOn, { n: actSt.name, d: actSt.depth }));
    } else if (!cutOn) onToast?.(M.toastOff);
    return cutOn;
  }
  // 매 프레임 불리므로 제곱 거리로 비교하고 sqrt는 마지막에 한 번(Math.hypot 대신)
  // 역 좌표는 Float64Array에 모아 둔다: 역 객체마다 모양이 달라 필드를 읽을 때마다 숫자 상자가 새로 생겼다
  let nsD = Infinity, sxK = 0, SX = new Float64Array(0);
  const nearestSt = (x, z, md) => {
    const n = stations.length;
    if (sxK !== sxV || SX.length !== n * 4) { sxK = sxV; if (SX.length !== n * 4) SX = new Float64Array(n * 4); for (let i = 0; i < n; i++) { const s = stations[i]; SX[i * 4] = s.x; SX[i * 4 + 1] = s.z; SX[i * 4 + 2] = s.exitX ?? NaN; SX[i * 4 + 3] = s.exitZ ?? NaN; } }
    let b = -1, bd = md * md;
    for (let i = 0, o = 0; i < n; i++, o += 4) { const ax = SX[o] - x, az = SX[o + 1] - z, ex = SX[o + 2] - x, ez = SX[o + 3] - z, d = Mn(ax * ax + az * az, ex * ex + ez * ez); if (d < bd) { bd = d; b = i; } }
    nsD = Msq(bd); return b < 0 ? null : stations[b];
  };
  const getNearestStation = (x, z, md = Infinity) => { const b = nearestSt(x, z, md); return b ? { station: b, dist: nsD } : null; };

  const prEl = mkEl('div', { id: SI[0], onclick: () => (cutOn ? toggleCutawayPlatform(false) : nearSt && toggleCutawayPlatform(nearSt)) }, D.body); prEl.style.display = 'none';
  const mEl = mkEl('div', { id: SI[1], innerHTML: M.modalHtml }, D.body);
  const $ = s => mEl.querySelector(s), lBar = $(SI[2]), svgE = $(SI[3]), lstE = $(SI[4]);
  $(SI[5]).onclick = () => toggleModal(false); $(SI[6]).onclick = () => { toggleModal(false); toggleCutawayPlatform(actSt); };
  mEl.onclick = e => { if (e.target === mEl) toggleModal(false); };
  const sInp = mkEl('input', { className: SI[7], placeholder: M.searchPh, oninput: () => { sQ = sInp.value; renderM(); } });
  const stByN = n => stations.find(s => s.name === n || s.id === n);
  function rideTo(tg, cut = false) {
    const st = typeof tg === 'string' ? stByN(tg) : tg; if (!st) return null; actSt = st; st.y = hAt(st.exitX, st.exitZ, st.y);
    onTeleport?.(st.spawnX, st.spawnZ, st);
    if (cut) toggleCutawayPlatform(st); else if (cutOn) { pGrp.position.set(st.x, st.y - 9.2, st.z); paintB(st); }
    onToast?.(fmt(M.toastRide, { l: SEOUL_METRO_LINES[st.lines[0]]?.name || '지하철', n: st.name, gu: st.gu }));
    if (mOpen) toggleModal(false); return st;
  }
  const pills = () => {
    lBar.innerHTML = '';
    for (const ln of [{ id: 'ALL', name: M.allLines, color: SI[18] }, ...Object.values(SEOUL_METRO_LINES)])
      mkEl('button', { className: SI[8] + (selL === ln.id ? ' on' : ''), textContent: ln.name, onclick: () => { selL = ln.id; pills(); renderM(); } }, lBar).style.background = ln.color;
    lBar.appendChild(sInp);
  };
  function renderM() {
    const mp = M.map, sx = lo => mp[0] + (lo - mp[1]) / mp[2] * mp[3], sy = la => mp[4] - (la - mp[5]) / mp[6] * mp[7];
    let svg = fmt(M.svgRiver, { y0: sy(mp[8]), y1: sy(mp[9]), y2: sy(mp[10]), y3: sy(mp[11]) });
    // 인접역 연결(links, Wikidata)이 있는 노선은 역 사이 선분, 없는 노선만 큐레이션 routes 폴리라인
    const segs = Object.entries(LINE_LINKS).flatMap(([l, a]) => a.map(p => [l, p]));
    for (const [lid, ns] of [...Object.entries(LINE_ROUTES).filter(([l]) => !LINE_LINKS[l]?.length), ...segs]) if (selL === 'ALL' || selL === lid) {
      const pts = ns.map(stByN).filter(Boolean).map(s => `${sx(s.lon).toFixed(1)},${sy(s.lat).toFixed(1)}`);
      if (pts.length >= 2) svg += fmt(M.svgLine, { pts: pts.join(' '), c: lCol(lid, '#fff'), w: selL === lid ? 4.2 : 2.6 });
    }
    const flt = stations.filter(s => (selL === 'ALL' || s.lines.includes(selL)) && matchKorean(`${s.name}역 ${s.gu} ${s.lines.join(' ')}`, sQ)), fSet = new Set(flt.map(s => s.id));
    for (const s of stations) {
      const a = fSet.has(s.id), cx = sx(s.lon).toFixed(1), cy = sy(s.lat).toFixed(1);
      if (nearSt?.id === s.id) svg += fmt(M.svgRing, { cx, cy });
      svg += fmt(M.svgNode, { id: s.id, cx, cy, r: s.lines.length > 1 ? 5.2 : 3.8, fill: a ? SI[19] : SI[18], st: s.primaryColor, op: a ? 1 : .25, n: s.name, gu: s.gu });
    }
    svgE.innerHTML = svg; svgE.querySelectorAll(SI[10]).forEach(e => { e.onclick = () => rideTo(e.getAttribute(SI[20])); });
    lstE.innerHTML = '';
    for (const s of flt) {
      const r = mkEl('div', { className: SI[9], innerHTML: fmt(M.rowTpl, { n: s.name.replace(/역$/, ''), gu: s.gu, b: s.lines.map(l => fmt(M.badgeTpl, { c: lCol(l), l: lineLbl(l) })).join(''), dl: M.depthLabel, d: s.depth, id: s.id, cb: M.cutBtn, rb: M.rideBtn }) }, lstE);
      r.querySelector(SI[11]).onclick = () => rideTo(s, true); r.querySelector(SI[12]).onclick = () => rideTo(s, false);
    }
  }
  const toggleModal = (f = null) => { mOpen = typeof f === 'boolean' ? f : !mOpen; mEl.style.display = mOpen ? 'flex' : 'none'; if (mOpen) { D.exitPointerLock?.(); pills(); renderM(); } return mOpen; };

  function update(dt, pos, todId) {
    if (pos) setFar(pos.y - hAt(pos.x, pos.z, pos.y) > 60, pos);
    if ((hT += dt) >= .45 && !streamer?.isFastFlight?.()) { hT = 0; refreshHeights(pos); }
    if (todId) uN.value = SUB.tod[todId] || 0;
    if (pos) {
      nearSt = nearestSt(pos.x, pos.z, Infinity); nearD = nearSt ? nsD : Infinity;
      if (nearSt && nearD < 45 && !mOpen) {
        if (pSt !== nearSt) { pSt = nearSt; prEl.textContent = fmt(META[document.body.classList.contains('mb-touch') ? 'promptT' : 'prompt'], { n: nearSt.name, ls: nearSt.lines.map(lineLbl).join(',') }); }
        if (!pShw) { pShw = true; prEl.style.display = 'block'; }
      } else if (pShw) { pShw = false; prEl.style.display = 'none'; }
    }
    if (cutOn && actSt) {
      trT = (trT + dt) % 11;
      tMesh.position.z = trT < 3.8 ? -32 + (1 - (1 - trT / 3.8) ** 2) * 32 : trT < 6.8 ? 0 : ((trT - 6.8) / 4.2) ** 2 * 34;
    }
  }

  return {
    root, lines: SEOUL_METRO_LINES, stations,
    get modalOpen() { return mOpen; }, get cutawayOpen() { return cutOn; }, get activeStation() { return actSt; }, get nearestStation() { return nearSt; }, get nearestDist() { return nearD; },
    setOrigin: projectAll, refreshHeights, getNearestStation,
    interactAtEntrance: pos => { const n = getNearestStation(pos.x, pos.z, 45); return n ? (toggleCutawayPlatform(cutOn ? false : n.station), true) : false; },
    toggleCutawayPlatform, toggleModal, rideTo, update,
    dispose: () => { scene.remove(root); [...insts, canG, canFar, canM, glG, glM, totG, totM, bdgG, bdgT, bdgM, fascT, pG, pM, tG, tM, bG, bTex, bM].forEach(o => o.dispose()); prEl.remove(); mEl.remove(); },
  };
}
