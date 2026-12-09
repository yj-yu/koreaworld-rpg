// 서울 도시철도 1~9호선 + 신분당선 50개 주요역 네트워크 & S-Map 지하 승강장 Cutaway 투시 (T18 + T24)
// 극한 최적화: 지상 출구 캐노피,노선 폴대 전체 단 2 Draw Calls (InstancedMesh) + 지하 투시 승강장 3 Draw Calls (비활성 시 0)
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SEOUL_ORIGIN } from './districts.js';
import { pointInPoly as pipFlat, quadsOf } from './streamer.js';
import './subway.css';

let META, metaP;
export const loadSubwayMeta = () => (metaP ||= fetch('data/subway-meta.json').then(r => {
  if (!r.ok) throw new Error('subway-meta.json HTTP ' + r.status);
  return r.json();
}).then(d => (META = d)));
if (!import.meta.env?.PROD) await loadSubwayMeta();

const { min: Mmin, max: Mmax, abs: Mabs, hypot: Mhypot, floor: Mfloor, sin: Msin, cos: Mcos, atan2: Matan2, sqrt: Msqrt, PI } = Math;

// [JS-DIET-3] 노선 메타,다이어그램 연결 순서는 public/data/subway-stations.json {stations, lines, routes}로 이전 — createSubwaySystem()이 주입
export let SEOUL_METRO_LINES = {};
let LINE_ROUTES = {};

function matchKorean(target, q) {
  const s = q?.trim().toLowerCase();
  if (!s) return true;
  const t = target.toLowerCase();
  if (t.includes(s)) return true;
  let cho = '';
  for (let i = 0; i < t.length; i++) {
    const code = t.charCodeAt(i) - 0xac00;
    cho += (code >= 0 && code < 11172) ? META.choseong[(code / 588) | 0] : t[i];
  }
  return cho.includes(s);
}

const fmt = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const lineLabel = l => (l === '신분당' || l.length > 1 ? '신분당' : l + '호선');

// 모듈 스코프 재사용 변환 객체 (Zero per-frame GC)
const _m4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);
const _col = new THREE.Color();
const _yAxis = new THREE.Vector3(0, 1, 0);

function colorGeo(raw, hex) {
  const g = raw.index ? raw.toNonIndexed() : raw;
  if (g !== raw) raw.dispose();
  const cnt = g.attributes.position.count, arr = new Float32Array(cnt * 3);
  _col.setHex(hex, THREE.SRGBColorSpace);
  for (let i = 0; i < cnt; i++) { arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function mergeBoxes(specs, extra = []) {
  const parts = specs.map(([w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0]) => {
    const g = colorGeo(new THREE.BoxGeometry(w, h, d), hex);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return g;
  }).concat(extra);
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

function patchSh(src, pairs) {
  for (const [k, v] of pairs) {
    const tag = `#include <${k}>`;
    src = src.replace(tag, (k === 'color_vertex' || k === 'map_fragment') ? v : `${tag}\n${v}`);
  }
  return src;
}

function makeBadgeTex() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#f00';
  c.fillRect(0, 0, 256, 256);
  c.strokeStyle = c.fillStyle = '#fff';
  c.lineWidth = 10;
  c.beginPath(); c.arc(128, 128, 114, 0, PI * 2); c.stroke();
  c.beginPath(); c.roundRect(96, 48, 64, 58, 14); c.fill();
  c.fillStyle = '#f00';
  c.beginPath(); c.roundRect(105, 58, 46, 24, 5); c.fill();
  c.beginPath(); c.arc(111, 95, 5.5, 0, PI * 2); c.arc(145, 95, 5.5, 0, PI * 2); c.fill();
  c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(106, 111); c.lineTo(95, 124); c.moveTo(150, 111); c.lineTo(161, 124); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 48px ' + META.banner.f; c.fillText('지하철', 128, 162);
  c.font = '800 20px ' + META.banner.f; c.fillText('METRO', 128, 204);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

function ptSegInfo(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Mmax(0, Mmin(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  const cx = ax + t * dx, cz = az + t * dz, len = Msqrt(L) || 1;
  return { d: Mhypot(px - cx, pz - cz), cx, cz, dx: dx / len, dz: dz / len };
}

export function createSubwaySystem({
  scene, origin = SEOUL_ORIGIN, heightAt, sampleTerrainPair,
  mapRoads = null, streamer = null, onTeleport, onToast, stationsRaw = [],
}) {
  let curOrigin = origin || SEOUL_ORIGIN;
  const root = new THREE.Group();
  root.name = 'seoul-metro-network';
  scene.add(root);

  if (!Array.isArray(stationsRaw)) {
    SEOUL_METRO_LINES = stationsRaw.lines || {};
    LINE_ROUTES = stationsRaw.routes || {};
    stationsRaw = stationsRaw.stations || [];
  }
  const stations = stationsRaw.map((s, index) => ({
    ...s, index, x: 0, y: 0, z: 0, exitX: 0, exitZ: 0, exitYaw: 0,
    totemX: 0, totemY: 0, totemZ: 0, spawnX: 0, spawnZ: 0,
    chunkSnapped: false, nearMapSegs: [],
    primaryColor: SEOUL_METRO_LINES[s.lines[0]]?.color || '#00A84D',
  }));

  // 1) 지상 출구 건축 PBR 캐노피,유리,노선 폴대,원형 배지 InstancedMesh (50개 역 합산 단 4 Draw Calls)
  const uNight = { value: 0 }, SH = META.sh;
  const wireMat = (mat, vP, fP, key, extraU) => {
    mat.onBeforeCompile = s => {
      s.uniforms.uNight = uNight;
      if (extraU) Object.assign(s.uniforms, extraU);
      s.vertexShader = patchSh(s.vertexShader, vP);
      s.fragmentShader = patchSh(s.fragmentShader, fP);
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  };
  const mkInst = (geo, mat, recv = false) => {
    const m = new THREE.InstancedMesh(geo, mat, stations.length);
    m.frustumCulled = m.castShadow = false;
    m.receiveShadow = recv;
    return m;
  };

  const canopyGeo = mergeBoxes(META.geo.canopy);
  const canopyMat = wireMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 }), SH.subV, SH.subF, 'subway-pbr-v1', { uWell: { value: 1 } });
  const canopyMesh = mkInst(canopyGeo, canopyMat, true);

  const glassGeo = mergeBoxes(META.geo.glass);
  const glassMat = wireMat(new THREE.MeshStandardMaterial({ color: 0x627788, roughness: 0.16, metalness: 0.36, transparent: true, opacity: 0.44, depthWrite: false, side: THREE.DoubleSide }), SH.glV, SH.glF, 'subway-glass-v1');
  const glassMesh = mkInst(glassGeo, glassMat);

  const bezel = colorGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.11, 20), 0x1b212a);
  bezel.rotateX(PI * 0.5); bezel.translate(0, 3.66, 0);
  const totemGeo = mergeBoxes(META.geo.totem, [bezel]);
  const totemMat = wireMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.45 }), SH.subV, SH.subF, 'subway-pbr-v1', { uWell: { value: 0 } });
  const totemMesh = mkInst(totemGeo, totemMat);

  const fDisc = new THREE.CircleGeometry(0.305, 20), bDisc = new THREE.CircleGeometry(0.305, 20);
  fDisc.translate(0, 3.66, 0.059); bDisc.rotateY(PI); bDisc.translate(0, 3.66, -0.059);
  const badgeGeo = mergeGeometries([fDisc, bDisc], false);
  fDisc.dispose(); bDisc.dispose(); badgeGeo.computeBoundingSphere();
  const badgeTex = makeBadgeTex();
  const badgeMat = wireMat(new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.3, metalness: 0.08 }), SH.bdV, SH.bdF, 'subway-badge-v1');
  const badgeMesh = mkInst(badgeGeo, badgeMat);

  root.add(canopyMesh, glassMesh, totemMesh, badgeMesh);

  function indexMapRoadsForStations() {
    for (const s of stations) s.nearMapSegs.length = 0;
    if (!mapRoads?.length) return;
    for (const r of mapRoads) {
      const c = r[0], w = r[1];
      if (c > 4 || c === 8 || r.length < 6) continue;
      let rx0 = Infinity, rz0 = Infinity, rx1 = -Infinity, rz1 = -Infinity;
      for (let i = 2; i + 1 < r.length; i += 2) {
        const px = r[i], pz = r[i + 1];
        if (px < rx0) rx0 = px; if (px > rx1) rx1 = px;
        if (pz < rz0) rz0 = pz; if (pz > rz1) rz1 = pz;
      }
      for (const st of stations) {
        if (st.x < rx0 - 105 || st.x > rx1 + 105 || st.z < rz0 - 105 || st.z > rz1 + 105) continue;
        for (let i = 2; i + 3 < r.length; i += 2) {
          const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3];
          if (Mmin(ax, bx) > st.x + 95 || Mmax(ax, bx) < st.x - 95 || Mmin(az, bz) > st.z + 95 || Mmax(az, bz) < st.z - 95) continue;
          st.nearMapSegs.push({ c, w, ax, az, bx, bz });
        }
      }
    }
  }

  function snapStationToSidewalk(st, useChunks = false) {
    const segs = st.nearMapSegs.slice();
    if (useChunks && streamer?.roadSegsAround) segs.push(...streamer.roadSegsAround(st.x, st.z, 85, 5));
    if (!segs.length) {
      st.exitX = st.x + 5; st.exitZ = st.z + 3; st.exitYaw = 0;
      st.totemX = st.x + 2.4; st.totemZ = st.z - 0.4;
      st.spawnX = st.exitX; st.spawnZ = st.exitZ - 3.2;
      return;
    }
    const nearSegs = [];
    for (const seg of segs) {
      const q = ptSegInfo(st.x, st.z, seg.ax, seg.az, seg.bx, seg.bz);
      if (q.d < 75) nearSegs.push({ ...q, w: seg.w, c: seg.c });
    }
    nearSegs.sort((a, b) => a.d - b.d);

    const bldgs = [];
    if (useChunks && streamer?.collider?.byChunk) {
      const stx = Mfloor(st.x / 500), stz = Mfloor(st.z / 500);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const list = streamer.collider.byChunk.get((stx + dx) + ',' + (stz + dz));
        if (!list) continue;
        for (const b of list) {
          if (b.x1 < st.x - 80 || b.x0 > st.x + 80 || b.z1 < st.z - 80 || b.z0 > st.z + 80) continue;
          bldgs.push(...quadsOf(b));
        }
      }
    }

    const cands = [];
    for (let i = 0; i < Mmin(8, nearSegs.length); i++) {
      const seg = nearSegs[i], nx = -seg.dz, nz = seg.dx, yaw = Matan2(seg.dx, seg.dz);
      for (const side of [1, -1]) for (const extra of META.extra) {
        const off = seg.w * 0.5 + extra;
        for (const along of META.along)
          cands.push({ x: seg.cx + nx * side * off + seg.dx * along, z: seg.cz + nz * side * off + seg.dz * along, yaw });
      }
    }
    const baseYaw = nearSegs[0] ? Matan2(nearSegs[0].dx, nearSegs[0].dz) : 0;
    for (let r = 8; r <= 48; r += 4) for (let a = 0; a < 16; a++) {
      const th = (a * PI) / 8;
      cands.push({ x: st.x + Mcos(th) * r, z: st.z + Msin(th) * r, yaw: baseYaw });
    }
    cands.sort((a, b) => Mhypot(a.x - st.x, a.z - st.z) - Mhypot(b.x - st.x, b.z - st.z));

    const isClear = (cx, cz, yaw) => {
      const dx = Msin(yaw), dz = Mcos(yaw), rx = dz, rz = -dx, tx = cx - dx * 3.8, tz = cz - dz * 3.8;
      const rPts = META.rPts.map(([a, b, p]) => [cx + dx * a + rx * b, cz + dz * a + rz * b, p]);
      for (const s of segs) {
        const hw = s.w * 0.5;
        for (const [px, pz, pad] of rPts) if (ptSegInfo(px, pz, s.ax, s.az, s.bx, s.bz).d < hw + pad) return false;
      }
      const bPts = META.bPts.map(([a, b]) => [cx + dx * a + rx * b, cz + dz * a + rz * b]);
      for (const b of bldgs) {
        if (cx < b.x0 - 4 || cx > b.x1 + 4 || cz < b.z0 - 4 || cz > b.z1 + 4) continue;
        const P = b.pts;
        for (const [px, pz] of bPts) if (pipFlat(px, pz, P)) return false;
        for (let k = 0; k < P.length; k += 2)
          if (Mhypot(cx - P[k], cz - P[k + 1]) < 1.9 || Mhypot(tx - P[k], tz - P[k + 1]) < 1.2) return false;
      }
      return true;
    };

    const best = cands.find(c => isClear(c.x, c.z, c.yaw)) || cands[0] || { x: st.x + 5, z: st.z + 3, yaw: 0 };
    const dx = Msin(best.yaw), dz = Mcos(best.yaw);
    st.exitX = best.x; st.exitZ = best.z; st.exitYaw = best.yaw;
    st.totemX = best.x - dx * 3.8; st.totemZ = best.z - dz * 3.8;
    st.spawnX = best.x - dx * 3.2; st.spawnZ = best.z - dz * 3.2;
  }

  function updateStationInstance(st) {
    _quat.setFromAxisAngle(_yAxis, st.exitYaw);
    _scale.set(1, 1, 1);
    _pos.set(st.exitX, st.y, st.exitZ);
    _m4.compose(_pos, _quat, _scale);
    canopyMesh.setMatrixAt(st.index, _m4);
    glassMesh.setMatrixAt(st.index, _m4);
    _col.setStyle(st.primaryColor, THREE.SRGBColorSpace);
    canopyMesh.setColorAt(st.index, _col);
    _pos.set(st.totemX, st.totemY, st.totemZ);
    _m4.compose(_pos, _quat, _scale);
    totemMesh.setMatrixAt(st.index, _m4);
    badgeMesh.setMatrixAt(st.index, _m4);
    totemMesh.setColorAt(st.index, _col);
    badgeMesh.setColorAt(st.index, _col);
  }

  function projectAllStations(newOrigin = curOrigin) {
    curOrigin = newOrigin || SEOUL_ORIGIN;
    for (const st of stations) {
      st.x = (st.lon - curOrigin.lon) * curOrigin.kx;
      st.z = -(st.lat - curOrigin.lat) * curOrigin.kz;
      st.chunkSnapped = false;
    }
    indexMapRoadsForStations();
    for (const st of stations) {
      snapStationToSidewalk(st, false);
      st.y = heightAt ? heightAt(st.exitX, st.exitZ) : 0;
      st.totemY = heightAt ? heightAt(st.totemX, st.totemZ) : st.y;
      updateStationInstance(st);
    }
    for (const m of [canopyMesh, glassMesh, totemMesh, badgeMesh]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  const stationHeights = new Float64Array(4);
  function refreshHeights() {
    let changed = false;
    for (const st of stations) {
      let resnapped = false;
      if (!st.chunkSnapped && streamer?.isChunkLoaded?.(Mfloor(st.x / 500), Mfloor(st.z / 500))) {
        snapStationToSidewalk(st, true);
        st.chunkSnapped = resnapped = true;
      }
      if (sampleTerrainPair) {
        stationHeights[0] = st.exitX; stationHeights[1] = st.exitZ;
        stationHeights[2] = st.totemX; stationHeights[3] = st.totemZ;
        sampleTerrainPair(stationHeights);
      } else {
        stationHeights[0] = heightAt ? heightAt(st.exitX, st.exitZ) : st.y;
        stationHeights[1] = heightAt ? heightAt(st.totemX, st.totemZ) : st.totemY;
      }
      const ny = stationHeights[0], nty = stationHeights[1];
      if (resnapped || Mabs(ny - st.y) > 0.04 || Mabs(nty - st.totemY) > 0.04) {
        st.y = ny; st.totemY = nty; updateStationInstance(st); changed = true;
      }
    }
    if (changed) for (const m of [canopyMesh, glassMesh, totemMesh, badgeMesh]) m.instanceMatrix.needsUpdate = true;
    return changed;
  }

  projectAllStations(curOrigin);

  // 2) S-Map 지하 승강장 Cutaway 투시 디오라마 (활성 시 단 3 Draw Calls, 비활성 시 0)
  const platformGroup = new THREE.Group();
  platformGroup.name = 'subway-cutaway-platform';
  platformGroup.visible = false;

  const platformGeo = mergeBoxes(META.geo.platform);
  const platformMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false });
  const platformShell = new THREE.Mesh(platformGeo, platformMat);
  platformShell.renderOrder = 6;

  const trainGeo = mergeBoxes(META.geo.train);
  const trainMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(0xffffff), depthTest: false, depthWrite: false });
  const trainMesh = new THREE.Mesh(trainGeo, trainMat);
  trainMesh.renderOrder = 7;
  trainMesh.position.set(-5.05, 0.15, -24);

  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 512; bannerCanvas.height = 128;
  const bannerCtx = bannerCanvas.getContext('2d');
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  const bannerGeo = new THREE.PlaneGeometry(11.5, 2.85);
  const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  bannerMat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', META.bannerFrag);
  };
  bannerMat.customProgramCacheKey = () => 'subway-banner-unmirror';
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  bannerMesh.position.set(0, 5.2, 0);
  bannerMesh.renderOrder = 8;

  platformGroup.add(platformShell, trainMesh, bannerMesh);
  root.add(platformGroup);

  let cutawayOpen = false, activeStation = stations.find(s => s.name === '서울대입구') || stations[0];
  let nearestStation = null, nearestDist = Infinity, trainTimer = 0, heightTimer = 0;
  let modalOpen = false, selectedLine = 'ALL', searchQuery = '';

  function paintBanner(st) {
    const col = st.primaryColor, ctx = bannerCtx, B = META.banner;
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = B.bg;
    ctx.beginPath(); ctx.roundRect(4, 4, 504, 120, 22); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(58, 64, 34, 0, PI * 2); ctx.fill();
    ctx.textBaseline = 'middle';
    const texts = [lineLabel(st.lines[0]), st.name + '역', st.gu + fmt(META.bannerSub, { d: st.depth }), META.bannerLive];
    B.rows.forEach(([c, f, a, x, y], i) => { ctx.fillStyle = c; ctx.font = f + ' ' + B.f; ctx.textAlign = a; ctx.fillText(texts[i], x, y); });
    bannerTex.needsUpdate = true;
  }

  function toggleCutawayPlatform(forceOrStation = null) {
    if (forceOrStation?.name) { activeStation = forceOrStation; cutawayOpen = true; }
    else if (typeof forceOrStation === 'boolean') {
      cutawayOpen = forceOrStation;
      if (cutawayOpen && nearestStation && nearestDist < 120) activeStation = nearestStation;
    } else {
      if (!cutawayOpen && nearestStation && nearestDist < 120) activeStation = nearestStation;
      cutawayOpen = !cutawayOpen;
    }
    platformGroup.visible = cutawayOpen;
    if (cutawayOpen && activeStation) {
      activeStation.y = heightAt ? heightAt(activeStation.x, activeStation.z) : activeStation.y;
      platformGroup.position.set(activeStation.x, activeStation.y - 9.2, activeStation.z);
      trainMat.color.setStyle(activeStation.primaryColor).lerp(_col.setHex(0xffffff), 0.62);
      trainTimer = 0; trainMesh.position.z = -32;
      paintBanner(activeStation);
      onToast?.(fmt(META.toastOn, { n: activeStation.name, d: activeStation.depth }));
    } else if (!cutawayOpen) onToast?.(META.toastOff);
    return cutawayOpen;
  }

  function getNearestStation(x, z, maxDist = Infinity) {
    let best = null, bd = maxDist;
    for (const s of stations) {
      const d = Mmin(Mhypot(s.x - x, s.z - z), Mhypot(s.exitX - x, s.exitZ - z));
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { station: best, dist: bd } : null;
  }

  // ── 동적 UI (인접 프롬프트 배지 + 인터랙티브 서울 지하철 노선도 모달) ──
  const mk = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; p?.appendChild(e); return e; };
  const lineCol = (l, fb = '#64748b') => SEOUL_METRO_LINES[l]?.color || fb;
  const promptEl = mk('div', '', document.body);
  promptEl.id = 'seoul-metro-prompt'; promptEl.onclick = () => toggleModal(true); promptEl.style.display = 'none';
  let promptStation = null, promptShown = false;

  const modalEl = mk('div', '', document.body);
  modalEl.id = 'seoul-metro-modal'; modalEl.innerHTML = META.modalHtml;
  const $ = s => modalEl.querySelector(s);
  const linesBar = $('#sm-lines'), svgEl = $('#sm-svg'), listEl = $('#sm-list');
  $('#sm-close-btn').onclick = () => toggleModal(false);
  $('#sm-cutaway-btn').onclick = () => { toggleModal(false); toggleCutawayPlatform(activeStation); };
  modalEl.addEventListener('click', e => { if (e.target === modalEl) toggleModal(false); });

  const searchInput = mk('input', 'sm-search');
  searchInput.placeholder = META.searchPh;
  searchInput.oninput = () => { searchQuery = searchInput.value; renderModalContent(); };

  function buildLinePills() {
    linesBar.innerHTML = '';
    for (const ln of [{ id: 'ALL', name: META.allLines, color: '#334155' }, ...Object.values(SEOUL_METRO_LINES)]) {
      const b = mk('button', 'sm-pill' + (selectedLine === ln.id ? ' on' : ''), linesBar);
      b.style.background = ln.color; b.textContent = ln.name;
      b.onclick = () => { selectedLine = ln.id; buildLinePills(); renderModalContent(); };
    }
    linesBar.appendChild(searchInput);
  }

  const stationByName = name => stations.find(s => s.name === name || s.id === name);

  function rideTo(target, showCutaway = false) {
    const st = typeof target === 'string' ? stationByName(target) : target;
    if (!st) return null;
    activeStation = st;
    st.y = heightAt ? heightAt(st.exitX, st.exitZ) : st.y;
    onTeleport?.(st.spawnX, st.spawnZ, st);
    if (showCutaway) toggleCutawayPlatform(st);
    else if (cutawayOpen) { platformGroup.position.set(st.x, st.y - 9.2, st.z); paintBanner(st); }
    onToast?.(fmt(META.toastRide, { l: SEOUL_METRO_LINES[st.lines[0]]?.name || '지하철', n: st.name, gu: st.gu }));
    if (modalOpen) toggleModal(false);
    return st;
  }

  function renderModalContent() {
    const M = META.map, sx = lon => M[0] + ((lon - M[1]) / M[2]) * M[3], sy = lat => M[4] - ((lat - M[5]) / M[6]) * M[7];
    let svgHtml = fmt(META.svgRiver, { y0: sy(M[8]), y1: sy(M[9]), y2: sy(M[10]), y3: sy(M[11]) });
    for (const [lid, names] of Object.entries(LINE_ROUTES)) {
      if (selectedLine !== 'ALL' && selectedLine !== lid) continue;
      const pts = names.map(stationByName).filter(Boolean).map(s => `${sx(s.lon).toFixed(1)},${sy(s.lat).toFixed(1)}`);
      if (pts.length >= 2) svgHtml += fmt(META.svgLine, { pts: pts.join(' '), c: lineCol(lid, '#fff'), w: selectedLine === lid ? 4.2 : 2.6 });
    }
    const filtered = stations.filter(s => (selectedLine === 'ALL' || s.lines.includes(selectedLine)) && matchKorean(`${s.name}역 ${s.gu} ${s.lines.join(' ')}`, searchQuery));
    const filteredSet = new Set(filtered.map(s => s.id));
    for (const s of stations) {
      const active = filteredSet.has(s.id), cx = sx(s.lon).toFixed(1), cy = sy(s.lat).toFixed(1);
      if (nearestStation?.id === s.id) svgHtml += fmt(META.svgRing, { cx, cy });
      svgHtml += fmt(META.svgNode, { id: s.id, cx, cy, r: s.lines.length > 1 ? 5.2 : 3.8, fill: active ? '#ffffff' : '#334155', st: s.primaryColor, op: active ? 1 : 0.25, n: s.name, gu: s.gu });
    }
    svgEl.innerHTML = svgHtml;
    svgEl.querySelectorAll('circle[data-stn]').forEach(el => { el.onclick = () => rideTo(el.getAttribute('data-stn')); });

    listEl.innerHTML = '';
    for (const s of filtered) {
      const row = mk('div', 'sm-row', listEl);
      const b = s.lines.map(l => fmt(META.badgeTpl, { c: lineCol(l), l: lineLabel(l) })).join('');
      row.innerHTML = fmt(META.rowTpl, { n: s.name, gu: s.gu, b, dl: META.depthLabel, d: s.depth, id: s.id, cb: META.cutBtn, rb: META.rideBtn });
      row.querySelector('[data-cut]').onclick = () => rideTo(s, true);
      row.querySelector('[data-ride]').onclick = () => rideTo(s, false);
    }
  }

  function toggleModal(force = null) {
    modalOpen = typeof force === 'boolean' ? force : !modalOpen;
    modalEl.style.display = modalOpen ? 'flex' : 'none';
    if (modalOpen) { document.exitPointerLock?.(); buildLinePills(); renderModalContent(); }
    return modalOpen;
  }

  function interactAtEntrance(playerPos) {
    const near = getNearestStation(playerPos.x, playerPos.z, 45);
    if (!near) return false;
    toggleCutawayPlatform(near.station);
    return true;
  }

  function update(dt, playerPos, todId) {
    if ((heightTimer += dt) >= 0.45 && !streamer?.isFastFlight?.()) {
      heightTimer = 0;
      refreshHeights();
    }
    if (todId) uNight.value = todId === 'night' ? 1 : todId === 'sunset' ? 0.42 : todId === 'morning' ? 0.08 : 0;
    if (playerPos) {
      let best = null, bestD2 = Infinity;
      for (const s of stations) {
        const d2 = Mmin((s.x - playerPos.x) ** 2 + (s.z - playerPos.z) ** 2, (s.exitX - playerPos.x) ** 2 + (s.exitZ - playerPos.z) ** 2);
        if (d2 < bestD2) { bestD2 = d2; best = s; }
      }
      nearestStation = best;
      nearestDist = Msqrt(bestD2);
      if (best && bestD2 < 2025 && !modalOpen) {
        if (promptStation !== best) {
          promptStation = best;
          promptEl.textContent = fmt(META.prompt, { n: best.name, ls: best.lines.map(lineLabel).join(', ') });
        }
        if (!promptShown) { promptShown = true; promptEl.style.display = 'block'; }
      } else if (promptShown) {
        promptShown = false; promptEl.style.display = 'none';
      }
    }
    if (cutawayOpen && activeStation) {
      trainTimer = (trainTimer + dt) % 11;
      const tz = trainTimer < 3.8 ? -32 + (1 - (1 - trainTimer / 3.8) ** 2) * 32 : trainTimer < 6.8 ? 0 : ((trainTimer - 6.8) / 4.2) ** 2 * 34;
      trainMesh.position.z = tz;
    }
  }

  function dispose() {
    scene.remove(root);
    for (const o of [canopyMesh, canopyGeo, canopyMat, glassMesh, glassGeo, glassMat, totemMesh, totemGeo, totemMat, badgeMesh, badgeGeo, badgeTex, badgeMat, platformGeo, platformMat, trainGeo, trainMat, bannerGeo, bannerTex, bannerMat]) o.dispose();
    promptEl.remove();
    modalEl.remove();
  }

  return {
    root, lines: SEOUL_METRO_LINES, stations,
    get modalOpen() { return modalOpen; },
    get cutawayOpen() { return cutawayOpen; },
    get activeStation() { return activeStation; },
    get nearestStation() { return nearestStation; },
    get nearestDist() { return nearestDist; },
    setOrigin: projectAllStations, refreshHeights, getNearestStation,
    interactAtEntrance, toggleCutawayPlatform, toggleModal, rideTo, update, dispose,
  };
}
