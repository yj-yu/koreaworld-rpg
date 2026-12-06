// 미니맵 · 큰 지도 (Zero-Hitch 9-인자 부분 블릿 + 25Hz 더티 스로틀 + 초성 검색 + 랜드마크 표시)
import { bounds, coverAt } from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_HERO_LANDMARKS } from './districts.js';

const COV = ['#d9d4ca', '#8fae7c', '#a9cc8e', '#8bbbd8', '#d4b48e', '#c8d4b8', '#bdb8b0', '#cdd6bf'];
const ROAD = ['#f7c948', '#fde68a', '#ffffff', '#ffffff', '#ffffff', '#f4f1ea', '#e9e2d6', '#b4946a', '#6fa8cf'];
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
  // 서울 전역(35km)에서도 오프스크린 캔버스 크기를 1600px 이내로 제한해 GPU Skia 래스터 부하·메모리 폭증 방지
  const MAX_CANVAS_PX = 1600;
  const S = Math.min(0.4, MAX_CANVAS_PX / Math.max(spanX, spanZ));
  const W = Math.max(64, Math.ceil(spanX * S)), H = Math.max(64, Math.ceil(spanZ * S));
  const pxScale = Math.max(0.45, W / 3600);
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const g = base.getContext('2d', { alpha: false });

  // 땅 종류 래스터화 (지형 개요 해상도 기준 샘플링으로 GC·CPU 절감)
  const step = Math.max(20, Math.round(Math.max(spanX, spanZ) / 480));
  const cw = Math.max(1, Math.ceil(spanX / step)), ch = Math.max(1, Math.ceil(spanZ / step));
  const lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
  const lg = lc.getContext('2d'), img = lg.createImageData(cw, ch);
  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const c = rgb[coverAt(B.x0 + i * step, B.z0 + j * step)] || rgb[0], k = (j * cw + i) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  lg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, W, H);
  const X = x => (x - B.x0) * S, Z = z => (z - B.z0) * S;

  // 길 개요 배치 스트로크 (manifest.mapRoads: [cls, width, x0, z0, x1, z1, ...])
  const roads = manifest.mapRoads || [];
  g.lineCap = 'butt';
  g.lineJoin = 'bevel';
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
      g.beginPath();
      for (const r of list) {
        g.moveTo(X(r[2]), Z(r[3]));
        for (let i = 4; i + 1 < r.length; i += 2) g.lineTo(X(r[i]), Z(r[i + 1]));
      }
      g.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2';
      g.lineWidth = lw + 1.1;
      g.stroke();
      g.strokeStyle = ROAD[c];
      g.lineWidth = lw;
      g.stroke();
    }
  }

  // 경계
  if (manifest.boundary?.length >= 4) {
    g.strokeStyle = 'rgba(200,30,60,.75)'; g.lineWidth = Math.max(1.5, 3 * pxScale); g.setLineDash([8, 5]);
    g.beginPath();
    for (let i = 0; i < manifest.boundary.length; i += 2)
      i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
    g.closePath(); g.stroke(); g.setLineDash([]);
  }

  // 지명
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const fPlace = Math.max(11, Math.round(28 * pxScale));
  const fSub = Math.max(9, Math.round(16 * pxScale));
  const fLandmark = Math.max(10, Math.round(20 * pxScale));
  for (const p of manifest.places || []) {
    if (p.kind === 'place' && !/동$/.test(p.name)) continue;
    const big = p.kind === 'place';
    g.font = `${big ? 800 : 700} ${big ? fPlace : fSub}px Pretendard, sans-serif`;
    const t = p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
    g.lineWidth = Math.max(2, 4 * pxScale); g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, X(p.x), Z(p.z));
    g.fillStyle = p.kind === 'station' ? '#1d4ed8' : p.kind === 'peak' ? '#2f5d2a' : p.kind === 'campus' ? '#555' : '#222';
    g.fillText(t, X(p.x), Z(p.z));
  }

  // 서울 핵심 랜드마크 ★ 마커 (현재 지도 범위 안에 있는 항목 자동 표시)
  const origin = manifest.origin || { lat: 37.5665, lon: 126.9780, kx: 88255, kz: 110950 };
  const toWorldXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];
  const landmarkPins = [];
  for (const lm of SEOUL_HERO_LANDMARKS || []) {
    const [lx, lz] = toWorldXZ(lm.lat, lm.lon);
    landmarkPins.push({ name: lm.name, gu: lm.gu || '', x: lx, z: lz, kind: 'landmark' });
    if (lx < B.x0 || lx > B.x1 || lz < B.z0 || lz > B.z1) continue;
    const px = X(lx), pz = Z(lz);
    g.font = `800 ${fLandmark}px Pretendard, sans-serif`;
    g.lineWidth = Math.max(2, 4 * pxScale); g.strokeStyle = 'rgba(15,23,42,.88)';
    g.strokeText('★ ' + lm.name, px, pz);
    g.fillStyle = '#fbbf24';
    g.fillText('★ ' + lm.name, px, pz);
  }

  const mini = document.getElementById('minic'), mg = mini.getContext('2d', { alpha: false });
  const big = document.getElementById('bigc'), bg = big.getContext('2d'), wrap = document.getElementById('bigmap');

  // ── 큰 지도 내 초성·지명·역·자치구 즉시 검색 바 (동적 주입, 타 파일 무충돌) ──
  const searchPool = [];
  for (const p of manifest.places || []) {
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
    inp.placeholder = '장소·역·랜드마크 초성 검색 (예: ㅅㅇㄷ, 신림역, ㅅㅇ대학교) — Enter 즉시 이동';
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

  // ── Zero-Hitch 미니맵 상태 (25Hz 스로틀 + 9-인자 부분 크롭 블릿) ──
  let lastPaint = 0, lastX = NaN, lastZ = NaN, lastYaw = NaN, lastCamYaw = NaN, lastMode = '';
  let fanGrad = null;

  const api = {
    bigOpen: false, onPick: null,
    drawMini(st) {
      const now = performance.now();
      const moved =
        Math.abs(st.pos.x - lastX) > 0.35 ||
        Math.abs(st.pos.z - lastZ) > 0.35 ||
        Math.abs(st.yaw - lastYaw) > 0.012 ||
        Math.abs(st.camYaw - lastCamYaw) > 0.012 ||
        st.mode !== lastMode;

      // 40ms(25Hz) 이내이거나 정지 상태면 51MB급 전체 캔버스 블릿을 완전히 생략
      if (!api.bigOpen && (!moved || now - lastPaint < 40) && now - lastPaint < 250) return;
      lastPaint = now;
      lastX = st.pos.x; lastZ = st.pos.z; lastYaw = st.yaw; lastCamYaw = st.camYaw; lastMode = st.mode;

      const R = mini.width;
      const zoom = (st.mode === 'fly' ? 0.6 : st.mode === 'drive' ? 1.2 : 2.0) * (0.4 / S);
      mg.fillStyle = '#d9d4ca';
      mg.fillRect(0, 0, R, R);

      // 9-인자 부분 크롭 블릿: 거대 3600×3600 전체 대신 화면에 보이는 작은 사각형만 GPU/2D 합성
      const cx = X(st.pos.x), cz = Z(st.pos.z);
      const halfSrc = (R * 0.52) / zoom;
      const sx0 = Math.max(0, Math.floor(cx - halfSrc));
      const sz0 = Math.max(0, Math.floor(cz - halfSrc));
      const sx1 = Math.min(W, Math.ceil(cx + halfSrc));
      const sz1 = Math.min(H, Math.ceil(cz + halfSrc));
      const sw = sx1 - sx0, sh = sz1 - sz0;
      if (sw > 0 && sh > 0) {
        const dx = R * 0.5 + (sx0 - cx) * zoom;
        const dz = R * 0.5 + (sz0 - cz) * zoom;
        mg.drawImage(base, sx0, sz0, sw, sh, dx, dz, sw * zoom, sh * zoom);
      }

      // 플레이어 화살표
      mg.save(); mg.translate(R * 0.5, R * 0.5); mg.rotate(Math.PI - st.yaw);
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
      mg.save(); mg.translate(R * 0.5, R * 0.5); mg.rotate(-st.camYaw);
      mg.fillStyle = fanGrad;
      mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); mg.closePath(); mg.fill();
      mg.restore();

      mg.fillStyle = '#c81e3c'; mg.font = 'bold 26px Pretendard, sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
      mg.fillText('N', R * 0.5, 22);
      if (api.bigOpen) api.drawBig(st);
    },
    toggleBig(st) {
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (api.bigOpen) {
        if (document.pointerLockElement) document.exitPointerLock();
        big.width = W; big.height = H;
        if (st) api.drawBig(st);
        if (searchInput) { searchInput.inp.value = ''; searchInput.renderChips(); setTimeout(() => searchInput.inp.focus(), 20); }
      }
    },
    drawBig(st) {
      bg.drawImage(base, 0, 0);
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
