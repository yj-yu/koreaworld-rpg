// 미니맵 · 큰 지도 (Zero-Hitch 9-인자 지형 크롭 + 로컬 벡터 도로/라벨 + 25Hz 더티 스로틀 + 초성 검색 + 랜드마크 표시)
import { bounds, coverAt, getTerrainOverview } from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_HERO_LANDMARKS } from './districts.js';

const COV = ['#d9d4ca', '#8fae7c', '#a9cc8e', '#8bbbd8', '#d4b48e', '#c8d4b8', '#bdb8b0', '#cdd6bf'];
const ROAD = ['#f7c948', '#fde68a', '#ffffff', '#ffffff', '#ffffff', '#f4f1ea', '#e9e2d6', '#b4946a', '#6fa8cf'];
const ROAD_DEFAULT_W = [22, 18, 14, 10, 7, 5, 4, 3.5, 4];
const CHOSEONG = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

function toChoseong(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i) - 0xac00;
    out += (code >= 0 && code < 11172) ? CHOSEONG[(code / 588) | 0] : str[i];
  }
  return out;
}

function matchKorean(target, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const t = target.toLowerCase();
  if (t.includes(q)) return true;
  return toChoseong(t).includes(q);
}

export function makeMap(manifest) {
  const B = bounds();
  const spanX = Math.max(1, B.x1 - B.x0), spanZ = Math.max(1, B.z1 - B.z0);
  const MAX_CANVAS_PX = 1600;
  const S = Math.min(0.4, MAX_CANVAS_PX / Math.max(spanX, spanZ));
  const W = Math.max(64, Math.ceil(spanX * S)), H = Math.max(64, Math.ceil(spanZ * S));
  const pxScale = Math.max(0.45, W / 3600);

  // 땅 종류 래스터화 (OV.cover 직접 복사 fast-path로 부팅 시 대량 coverAt() 제거, 미가용 시 폴백)
  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const ov = getTerrainOverview?.();
  let lcX0, lcZ0, step, cw, ch, lc;
  if (ov && ov.cover && ov.nx > 0 && ov.nz > 0 && ov.cell > 0) {
    lcX0 = ov.x0; lcZ0 = ov.z0; step = ov.cell; cw = ov.nx; ch = ov.nz;
    lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
    const lg = lc.getContext('2d'), img = lg.createImageData(cw, ch), data = img.data, cov = ov.cover;
    for (let idx = 0, len = cw * ch; idx < len; idx++) {
      const c = rgb[cov[idx]] || rgb[0], k = idx * 4;
      data[k] = c[0]; data[k + 1] = c[1]; data[k + 2] = c[2]; data[k + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
  } else {
    lcX0 = B.x0; lcZ0 = B.z0;
    step = Math.max(20, Math.round(Math.max(spanX, spanZ) / 480));
    cw = Math.max(1, Math.ceil(spanX / step)); ch = Math.max(1, Math.ceil(spanZ / step));
    lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
    const lg = lc.getContext('2d'), img = lg.createImageData(cw, ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
      const c = rgb[coverAt(B.x0 + i * step, B.z0 + j * step)] || rgb[0], k = (j * cw + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
  }
  const X = x => (x - B.x0) * S, Z = z => (z - B.z0) * S;
  const roads = manifest.mapRoads || [];

  // ── 25개 구 지명·동·역·랜드마크 통합 & 공간 격자 구축 (로컬 선명 렌더링 + 초성 검색) ──
  const origin = manifest.origin || { lat: 37.5665, lon: 126.9780, kx: 88255, kz: 110950 };
  const toWorldXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];

  const mergedPlaces = [];
  const seenDong = new Set();
  for (const p of manifest.places || []) {
    mergedPlaces.push(p);
    if (p.kind === 'place') seenDong.add(p.name);
  }
  for (const d of SEOUL_DONGS || []) {
    if (seenDong.has(d.name)) continue;
    const [dx, dz] = toWorldXZ(d.lat, d.lon);
    if (dx < B.x0 || dx > B.x1 || dz < B.z0 || dz > B.z1) continue;
    seenDong.add(d.name);
    mergedPlaces.push({ name: d.name, kind: 'place', x: dx, z: dz, lat: d.lat, lon: d.lon });
  }

  const landmarkPins = [];
  for (const lm of SEOUL_HERO_LANDMARKS || []) {
    const [lx, lz] = toWorldXZ(lm.lat, lm.lon);
    landmarkPins.push({ name: lm.name, gu: lm.gu || '', x: lx, z: lz, kind: 'landmark' });
  }

  // 1km 공간 격자: 미니맵 로컬 벡터 도로 인덱싱 (프레임당 GC 0)
  const RCELL = 1000;
  const rGrid = new Map();
  const roadRecs = [];
  for (let idx = 0; idx < roads.length; idx++) {
    const r = roads[idx];
    if (r.length < 6) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 2; i + 1 < r.length; i += 2) {
      const px = r[i], pz = r[i + 1];
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    }
    const id = roadRecs.length;
    roadRecs.push({ id, c: r[0], w: r[1], r, x0, z0, x1, z1 });
    const gx0 = Math.floor(x0 / RCELL), gx1 = Math.floor(x1 / RCELL);
    const gz0 = Math.floor(z0 / RCELL), gz1 = Math.floor(z1 / RCELL);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
      const k = gx * 100003 + gz;
      let bucket = rGrid.get(k);
      if (!bucket) rGrid.set(k, bucket = []);
      bucket.push(id);
    }
  }
  const roadSeen = new Int32Array(roadRecs.length);
  const clsBuckets = Array.from({ length: 9 }, () => []);

  // 2km 공간 격자: 미니맵 로컬 선명 지명·역·랜드마크 라벨
  const LCELL = 2000;
  const lGrid = new Map();
  const labelRecs = [];
  const addLabelRec = (item) => {
    const id = labelRecs.length;
    labelRecs.push(item);
    const k = Math.floor(item.x / LCELL) * 100003 + Math.floor(item.z / LCELL);
    let bucket = lGrid.get(k);
    if (!bucket) lGrid.set(k, bucket = []);
    bucket.push(id);
  };
  for (const lm of landmarkPins) {
    if (lm.x >= B.x0 && lm.x <= B.x1 && lm.z >= B.z0 && lm.z <= B.z1) {
      addLabelRec({ x: lm.x, z: lm.z, text: '★ ' + lm.name, kind: 'landmark', pri: 0 });
    }
  }
  for (const p of mergedPlaces) {
    if (p.kind === 'place' && !/동$/.test(p.name)) continue;
    const text = p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
    const pri = p.kind === 'station' ? 1 : p.kind === 'campus' ? 2 : p.kind === 'place' ? 3 : p.kind === 'peak' ? 4 : 5;
    addLabelRec({ x: p.x, z: p.z, text, kind: p.kind, pri });
  }
  const MAX_MINI_LABELS = 6;
  const _pickLabels = new Array(MAX_MINI_LABELS).fill(null);
  const _pickScores = new Float32Array(MAX_MINI_LABELS);

  // 큰 지도(M) 1:1 도로·경계·선명 라벨 레이어는 최초 열람 시 1회 지연 생성 (부팅 Skia 큐 정체·메모리 0)
  let bigBase = null;
  function ensureBigBase() {
    if (bigBase) return bigBase;
    bigBase = document.createElement('canvas');
    bigBase.width = W;
    bigBase.height = H;
    const bgCtx = bigBase.getContext('2d', { alpha: false });
    bgCtx.imageSmoothingEnabled = true;
    bgCtx.fillStyle = '#d9d4ca';
    bgCtx.fillRect(0, 0, W, H);
    bgCtx.drawImage(lc, 0, 0, cw, ch, X(lcX0), Z(lcZ0), cw * step * S, ch * step * S);
    bgCtx.lineCap = 'butt';
    bgCtx.lineJoin = 'bevel';
    for (const c of [8, 4, 3, 2, 1, 0]) {
      const buckets = new Map();
      for (const r of roads) {
        if (r[0] !== c || r.length < 6) continue;
        const lw = Math.max(0.7, +(Math.round(Math.max(0.7, r[1] * S) * 2) / 2).toFixed(1));
        let arr = buckets.get(lw);
        if (!arr) buckets.set(lw, arr = []);
        arr.push(r);
      }
      for (const [lw, list] of buckets) {
        bgCtx.beginPath();
        for (const r of list) {
          bgCtx.moveTo(X(r[2]), Z(r[3]));
          for (let i = 4; i + 1 < r.length; i += 2) bgCtx.lineTo(X(r[i]), Z(r[i + 1]));
        }
        bgCtx.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2';
        bgCtx.lineWidth = lw + 1.1;
        bgCtx.stroke();
        bgCtx.strokeStyle = ROAD[c];
        bgCtx.lineWidth = lw;
        bgCtx.stroke();
      }
    }
    if (manifest.boundary?.length >= 4) {
      bgCtx.strokeStyle = 'rgba(200,30,60,.75)'; bgCtx.lineWidth = Math.max(1.5, 3 * pxScale); bgCtx.setLineDash([8, 5]);
      bgCtx.beginPath();
      for (let i = 0; i < manifest.boundary.length; i += 2)
        i ? bgCtx.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : bgCtx.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
      bgCtx.closePath(); bgCtx.stroke(); bgCtx.setLineDash([]);
    }
    bgCtx.textAlign = 'center';
    bgCtx.textBaseline = 'middle';
    const fPlace = Math.max(10, Math.round(24 * pxScale));
    const fSub = Math.max(9, Math.round(15 * pxScale));
    const fLandmark = Math.max(10, Math.round(19 * pxScale));
    for (const p of mergedPlaces) {
      if (p.kind === 'place' && !/동$/.test(p.name)) continue;
      const bigFont = p.kind === 'place' || p.kind === 'gu';
      bgCtx.font = `${bigFont ? 800 : 700} ${bigFont ? fPlace : fSub}px Pretendard, sans-serif`;
      const t = p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
      bgCtx.lineWidth = Math.max(2, 3.5 * pxScale);
      bgCtx.strokeStyle = 'rgba(255,255,255,.9)';
      bgCtx.strokeText(t, X(p.x), Z(p.z));
      bgCtx.fillStyle = p.kind === 'station' ? '#1d4ed8' : p.kind === 'peak' ? '#2f5d2a' : p.kind === 'campus' ? '#475569' : '#1e293b';
      bgCtx.fillText(t, X(p.x), Z(p.z));
    }
    for (const lm of landmarkPins) {
      if (lm.x < B.x0 || lm.x > B.x1 || lm.z < B.z0 || lm.z > B.z1) continue;
      const px = X(lm.x), pz = Z(lm.z);
      bgCtx.font = `800 ${fLandmark}px Pretendard, sans-serif`;
      bgCtx.lineWidth = Math.max(2, 4 * pxScale);
      bgCtx.strokeStyle = 'rgba(15,23,42,.88)';
      bgCtx.strokeText('★ ' + lm.name, px, pz);
      bgCtx.fillStyle = '#fbbf24';
      bgCtx.fillText('★ ' + lm.name, px, pz);
    }
    return bigBase;
  }

  const mini = document.getElementById('minic'), mg = mini.getContext('2d', { alpha: false });
  const big = document.getElementById('bigc'), bg = big.getContext('2d'), wrap = document.getElementById('bigmap');

  // ── 큰 지도 내 초성·지명·동·역·랜드마크·자치구 즉시 검색 바 ──
  const searchPool = [];
  for (const p of mergedPlaces) {
    searchPool.push({
      label: (p.kind === 'station' ? '🚇 ' + p.name + '역' : p.kind === 'peak' ? '⛰ ' + p.name : '📍 ' + p.name),
      key: p.name + (p.kind === 'station' ? '역' : ''),
      x: p.x, z: p.z,
    });
  }
  for (const lm of landmarkPins) {
    if (lm.x >= B.x0 && lm.x <= B.x1 && lm.z >= B.z0 && lm.z <= B.z1) {
      searchPool.push({ label: `★ ${lm.name}`, key: `${lm.name} ${lm.gu}`, x: lm.x, z: lm.z });
    }
  }
  for (const d of SEOUL_DISTRICTS || []) {
    const [dx, dz] = toWorldXZ(d.lat, d.lon);
    if (dx >= B.x0 && dx <= B.x1 && dz >= B.z0 && dz <= B.z1) {
      searchPool.push({ label: `🏛 ${d.name}`, key: d.name, x: dx, z: dz });
    }
  }

  let searchInput = null;
  if (wrap && !document.getElementById('map-search-bar')) {
    const bar = document.createElement('div');
    bar.id = 'map-search-bar';
    bar.style.cssText = 'display:flex;gap:8px;align-items:center;width:min(680px,92vw);flex-wrap:wrap;justify-content:center;';
    const inp = document.createElement('input');
    inp.type = 'search';
    inp.placeholder = '장소·동·역·랜드마크 초성 검색 (예: ㅅㅇㄷ, 역삼동, 신림역) — Enter 즉시 이동';
    inp.style.cssText = 'flex:1;min-width:240px;padding:8px 14px;border-radius:99px;border:1px solid rgba(255,255,255,.24);background:rgba(15,23,42,.88);color:#fff;font:600 13.5px Pretendard,sans-serif;outline:none;';
    const chips = document.createElement('div');
    chips.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;justify-content:center;width:100%;min-height:28px;';

    const renderChips = () => {
      chips.replaceChildren();
      const q = inp.value;
      const matches = searchPool.filter(it => matchKorean(it.key, q)).slice(0, 8);
      for (const m of matches) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = m.label;
        b.style.cssText = 'all:unset;cursor:pointer;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;background:rgba(59,130,246,.28);border:1px solid rgba(147,197,253,.35);color:#e2e8f0;';
        b.onclick = () => { api.toggleBig(); api.onPick?.(m.x, m.z); };
        chips.appendChild(b);
      }
      return matches;
    };
    inp.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { api.toggleBig(); return; }
      if (e.key === 'Enter') {
        const m = renderChips()[0];
        if (m) { api.toggleBig(); api.onPick?.(m.x, m.z); }
      }
    });
    inp.addEventListener('keyup', e => e.stopPropagation());
    inp.addEventListener('input', renderChips);
    bar.append(inp, chips);
    wrap.insertBefore(bar, wrap.firstChild);
    searchInput = { inp, renderChips };
  }

  // ── Zero-Hitch 미니맵 상태 (25Hz 스로틀 + 9-인자 지형 크롭 + 로컬 벡터 도로·라벨) ──
  let lastPaint = 0, lastX = NaN, lastZ = NaN, lastYaw = NaN, lastCamYaw = NaN, lastMode = '';
  let fanGrad = null;
  let paintStamp = 0;
  let bigX, bigZ, bigCarX, bigCarZ;

  const api = {
    bigOpen: false, onPick: null,
    drawMini(st, _cam = null, force = false) {
      if (api.bigOpen) api.drawBig(st, force);
      const now = performance.now();
      const moved =
        Math.abs(st.pos.x - lastX) > 0.35 ||
        Math.abs(st.pos.z - lastZ) > 0.35 ||
        Math.abs(st.yaw - lastYaw) > 0.012 ||
        Math.abs(st.camYaw - lastCamYaw) > 0.012 ||
        st.mode !== lastMode;

      // 큰 지도가 열려도 미니맵은 최대 25Hz로 갱신한다.
      if (!force && (!moved || now - lastPaint < 40) && now - lastPaint < 250) return;
      lastPaint = now;
      lastX = st.pos.x; lastZ = st.pos.z; lastYaw = st.yaw; lastCamYaw = st.camYaw; lastMode = st.mode;

      const R = mini.width;
      const radiusM = st.mode === 'fly' ? 680 : st.mode === 'drive' ? 320 : 185;
      const pxPerM = (R * 0.5) / radiusM;
      const wx = st.pos.x, wz = st.pos.z;
      mg.fillStyle = '#d9d4ca';
      mg.fillRect(0, 0, R, R);

      // 1) 저비용 지형 피복 9-인자 부분 크롭 (라벨·거친 도로 픽셀 없음)
      const lx0 = (wx - radiusM - lcX0) / step;
      const lz0 = (wz - radiusM - lcZ0) / step;
      const lx1 = (wx + radiusM - lcX0) / step;
      const lz1 = (wz + radiusM - lcZ0) / step;
      const cx0 = Math.max(0, Math.floor(lx0)), cz0 = Math.max(0, Math.floor(lz0));
      const cx1 = Math.min(cw, Math.ceil(lx1)), cz1 = Math.min(ch, Math.ceil(lz1));
      const sw = cx1 - cx0, sh = cz1 - cz0;
      if (sw > 0 && sh > 0) {
        const dx = (cx0 - lx0) * step * pxPerM;
        const dz = (cz0 - lz0) * step * pxPerM;
        mg.drawImage(lc, cx0, cz0, sw, sh, dx, dz, sw * step * pxPerM, sh * step * pxPerM);
      }

      // 2) 주변 로컬 도로 벡터 선명 렌더링 (0.8m/px 해상도, 프레임당 GC 0)
      const rxMin = wx - radiusM - 25, rxMax = wx + radiusM + 25;
      const rzMin = wz - radiusM - 25, rzMax = wz + radiusM + 25;
      const gx0 = Math.floor(rxMin / RCELL), gx1 = Math.floor(rxMax / RCELL);
      const gz0 = Math.floor(rzMin / RCELL), gz1 = Math.floor(rzMax / RCELL);
      for (let c = 0; c < clsBuckets.length; c++) clsBuckets[c].length = 0;
      paintStamp++;
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
        const bucket = rGrid.get(gx * 100003 + gz);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const id = bucket[i];
          if (roadSeen[id] === paintStamp) continue;
          roadSeen[id] = paintStamp;
          const rec = roadRecs[id];
          if (rec.x1 < rxMin || rec.x0 > rxMax || rec.z1 < rzMin || rec.z0 > rzMax) continue;
          if (st.mode === 'fly' && rec.c > 3 && rec.c !== 8) continue;
          const slot = rec.c < clsBuckets.length ? rec.c : 4;
          clsBuckets[slot].push(rec.r);
        }
      }

      const halfR = R * 0.5;
      mg.lineCap = 'round';
      mg.lineJoin = 'round';
      for (const c of [8, 4, 3, 2, 1, 0]) {
        const list = clsBuckets[c];
        if (!list.length) continue;
        const lw = Math.max(1.8, (ROAD_DEFAULT_W[c] || 7) * pxPerM);
        mg.beginPath();
        for (let ri = 0; ri < list.length; ri++) {
          const r = list[ri];
          mg.moveTo(halfR + (r[2] - wx) * pxPerM, halfR + (r[3] - wz) * pxPerM);
          for (let k = 4; k + 1 < r.length; k += 2) {
            mg.lineTo(halfR + (r[k] - wx) * pxPerM, halfR + (r[k + 1] - wz) * pxPerM);
          }
        }
        if (c !== 8) {
          mg.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2';
          mg.lineWidth = lw + 2.2;
          mg.stroke();
        }
        mg.strokeStyle = ROAD[c];
        mg.lineWidth = lw;
        mg.stroke();
      }

      // 3) 고정 화면 크기 선명 라벨 (확대 흐림·거대 글자 0건, 최대 6개)
      for (let i = 0; i < MAX_MINI_LABELS; i++) {
        _pickLabels[i] = null;
        _pickScores[i] = Infinity;
      }
      const lgx = Math.floor(wx / LCELL), lgz = Math.floor(wz / LCELL);
      const maxLabelDist = radiusM * 0.92;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const bucket = lGrid.get((lgx + dx) * 100003 + (lgz + dz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const rec = labelRecs[bucket[i]];
          if (st.mode !== 'fly' && rec.kind === 'gu') continue;
          const d = Math.hypot(rec.x - wx, rec.z - wz);
          if (d > maxLabelDist) continue;
          const score = d + rec.pri * 45;
          if (score < _pickScores[MAX_MINI_LABELS - 1]) {
            let p = MAX_MINI_LABELS - 1;
            while (p > 0 && score < _pickScores[p - 1]) {
              _pickScores[p] = _pickScores[p - 1];
              _pickLabels[p] = _pickLabels[p - 1];
              p--;
            }
            _pickScores[p] = score;
            _pickLabels[p] = rec;
          }
        }
      }
      mg.textAlign = 'center';
      mg.textBaseline = 'middle';
      for (let i = 0; i < MAX_MINI_LABELS; i++) {
        const rec = _pickLabels[i];
        if (!rec) break;
        const sx = halfR + (rec.x - wx) * pxPerM;
        const sz = halfR + (rec.z - wz) * pxPerM;
        const isLm = rec.kind === 'landmark';
        mg.font = `${isLm ? 800 : 700} ${isLm ? 20 : 18}px Pretendard, sans-serif`;
        mg.lineWidth = 3.5;
        mg.strokeStyle = isLm ? 'rgba(15,23,42,.9)' : 'rgba(255,255,255,.92)';
        mg.strokeText(rec.text, sx, sz);
        mg.fillStyle = isLm ? '#fbbf24' : rec.kind === 'station' ? '#1d4ed8' : rec.kind === 'peak' ? '#2f5d2a' : '#1e293b';
        mg.fillText(rec.text, sx, sz);
      }

      // 플레이어 화살표
      mg.save(); mg.translate(halfR, halfR); mg.rotate(Math.PI - st.yaw);
      mg.fillStyle = st.mode === 'drive' ? '#e11d48' : st.mode === 'fly' ? '#16a34a' : '#2563eb';
      mg.strokeStyle = '#fff'; mg.lineWidth = 3;
      mg.beginPath(); mg.moveTo(0, -16); mg.lineTo(11, 12); mg.lineTo(0, 6); mg.lineTo(-11, 12); mg.closePath(); mg.stroke(); mg.fill();
      mg.restore();

      // 카메라 시야 부채꼴 (그라디언트 1회 캐싱 — 프레임당 GC 0)
      if (!fanGrad) {
        fanGrad = mg.createRadialGradient(0, 0, 0, 0, 0, 120);
        fanGrad.addColorStop(0, 'rgba(37,99,235,.35)');
        fanGrad.addColorStop(1, 'rgba(37,99,235,0)');
      }
      mg.save(); mg.translate(halfR, halfR); mg.rotate(-st.camYaw);
      mg.fillStyle = fanGrad;
      mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); mg.closePath(); mg.fill();
      mg.restore();

      mg.fillStyle = '#c81e3c'; mg.font = 'bold 24px Pretendard, sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
      mg.fillText('N', halfR, 20);
    },
    toggleBig(st) {
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (api.bigOpen) {
        if (document.pointerLockElement) document.exitPointerLock();
        big.width = W; big.height = H;
        bigX = undefined;
        if (st) api.drawBig(st);
        if (searchInput) { searchInput.inp.value = ''; searchInput.renderChips(); setTimeout(() => searchInput.inp.focus(), 20); }
      }
    },
    drawBig(st, force = false) {
      if (st) {
        const { x, z } = st.pos;
        const { x: carX, z: carZ } = st.car.pos;
        if (!force && x === bigX && z === bigZ && carX === bigCarX && carZ === bigCarZ) return;
        bigX = x; bigZ = z; bigCarX = carX; bigCarZ = carZ;
      } else {
        bigX = undefined;
      }
      bg.drawImage(ensureBigBase(), 0, 0);
      if (!st) return;
      bg.fillStyle = '#2563eb'; bg.strokeStyle = '#fff'; bg.lineWidth = 5;
      bg.beginPath(); bg.arc(X(st.pos.x), Z(st.pos.z), 16, 0, 7); bg.fill(); bg.stroke();
      bg.fillStyle = '#e11d48'; bg.beginPath(); bg.arc(X(st.car.pos.x), Z(st.car.pos.z), 9, 0, 7); bg.fill(); bg.stroke();
    },
  };
  big.addEventListener('click', e => {
    const r = big.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W / S + B.x0, z = (e.clientY - r.top) / r.height * H / S + B.z0;
    api.toggleBig(); api.onPick?.(x, z);
  });
  return api;
}
