// 미니맵 · 큰 지도 (Zero-Hitch 9-인자 지형 크롭 + 로컬 벡터 도로/라벨 + 25Hz 더티 스로틀 + 초성 검색 + 랜드마크 표시)
import { bounds, coverAt, getTerrainOverview } from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_HERO_LANDMARKS } from './districts.js';

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI } = Math;
const COV = ['#d9d4ca', '#8fae7c', '#a9cc8e', '#8bbbd8', '#d4b48e', '#c8d4b8', '#bdb8b0', '#cdd6bf'];
const ROAD = ['#f7c948', '#fde68a', '#ffffff', '#ffffff', '#ffffff', '#f4f1ea', '#e9e2d6', '#b4946a', '#6fa8cf'];
const ROAD_W = [22, 18, 14, 10, 7, 5, 4, 3.5, 4];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const toCho = s => s.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]);
const matchKorean = (t, q) => !(q = (q || '').toLowerCase().replace(/\s+/g, '')) || (t = (t || '').toLowerCase().replace(/\s+/g, '')).includes(q) || toCho(t).includes(q);
const $ = id => document.getElementById(id);

export function makeMap(manifest) {
  const B = bounds(), spanX = Mx(1, B.x1 - B.x0), spanZ = Mx(1, B.z1 - B.z0);
  const S = Mn(.4, 1600 / Mx(spanX, spanZ)), W = Mx(64, Mc(spanX * S)), H = Mx(64, Mc(spanZ * S)), pxScale = Mx(.45, W / 3600);
  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const ov = getTerrainOverview?.(), useOv = !!(ov?.cover && ov.nx > 0 && ov.nz > 0 && ov.cell > 0);
  const lcX0 = useOv ? ov.x0 : B.x0, lcZ0 = useOv ? ov.z0 : B.z0;
  const step = useOv ? ov.cell : Mx(20, Mr(Mx(spanX, spanZ) / 480));
  const cw = useOv ? ov.nx : Mx(1, Mc(spanX / step)), ch = useOv ? ov.nz : Mx(1, Mc(spanZ / step));
  const lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
  {
    const lg = lc.getContext('2d'), img = lg.createImageData(cw, ch), d = img.data;
    for (let j = 0, idx = 0; j < ch; j++) for (let i = 0; i < cw; i++, idx++) {
      const c = rgb[useOv ? ov.cover[idx] : coverAt(B.x0 + i * step, B.z0 + j * step)] || rgb[0], k = idx * 4;
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
  }
  const X = x => (x - B.x0) * S, Z = z => (z - B.z0) * S, inB = (x, z) => x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1;
  const roads = manifest.mapRoads || [], origin = manifest.origin || { lat: 37.5665, lon: 126.978, kx: 88255, kz: 110950 };
  const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, -(lat - origin.lat) * origin.kz];
  const merged = [], seenD = new Set();
  for (const p of manifest.places || []) { merged.push(p); if (p.kind === 'place') seenD.add(p.name); }
  for (const d of SEOUL_DONGS || []) if (!seenD.has(d.name)) {
    const [x, z] = toXZ(d.lat, d.lon);
    if (inB(x, z)) { seenD.add(d.name); merged.push({ name: d.name, kind: 'place', x, z, lat: d.lat, lon: d.lon }); }
  }
  const lmPins = (SEOUL_HERO_LANDMARKS || []).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { name: l.name, gu: l.gu || '', x, z, kind: 'landmark' }; });

  const RCELL = 1000, LCELL = 2000, rGrid = new Map(), roadRecs = [], lGrid = new Map(), labelRecs = [];
  const pushG = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
  for (const r of roads) {
    if (r.length < 6) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 2; i + 1 < r.length; i += 2) { x0 = Mn(x0, r[i]); x1 = Mx(x1, r[i]); z0 = Mn(z0, r[i + 1]); z1 = Mx(z1, r[i + 1]); }
    const id = roadRecs.length; roadRecs.push({ id, c: r[0], w: r[1], r, x0, z0, x1, z1 });
    for (let gx = Mf(x0 / RCELL), gx1 = Mf(x1 / RCELL); gx <= gx1; gx++)
      for (let gz = Mf(z0 / RCELL), gz1 = Mf(z1 / RCELL); gz <= gz1; gz++) pushG(rGrid, gx * 100003 + gz, id);
  }
  const roadSeen = new Int32Array(roadRecs.length), clsBuckets = Array.from({ length: 9 }, () => []);
  const addLbl = it => { const id = labelRecs.length; labelRecs.push(it); pushG(lGrid, Mf(it.x / LCELL) * 100003 + Mf(it.z / LCELL), id); };
  const pTxt = p => p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
  for (const l of lmPins) if (inB(l.x, l.z)) addLbl({ x: l.x, z: l.z, text: '★ ' + l.name, kind: 'landmark', pri: 0 });
  for (const p of merged) if (p.kind !== 'place' || /동$/.test(p.name))
    addLbl({ x: p.x, z: p.z, text: pTxt(p), kind: p.kind, pri: { station: 1, campus: 2, place: 3, peak: 4 }[p.kind] ?? 5 });
  const MAX_LBL = 6, _pL = Array(MAX_LBL).fill(null), _pS = new Float32Array(MAX_LBL);

  let bigBase = null;
  function ensureBigBase() {
    if (bigBase) return bigBase;
    bigBase = document.createElement('canvas'); bigBase.width = W; bigBase.height = H;
    const g = bigBase.getContext('2d', { alpha: false });
    g.imageSmoothingEnabled = true; g.fillStyle = '#d9d4ca'; g.fillRect(0, 0, W, H);
    g.drawImage(lc, 0, 0, cw, ch, X(lcX0), Z(lcZ0), cw * step * S, ch * step * S);
    g.lineCap = 'butt'; g.lineJoin = 'bevel';
    for (const c of [8, 4, 3, 2, 1, 0]) {
      const bk = new Map();
      for (const r of roads) if (r[0] === c && r.length >= 6) pushG(bk, Mx(.7, +(Mr(Mx(.7, r[1] * S) * 2) / 2).toFixed(1)), r);
      for (const [lw, list] of bk) {
        g.beginPath();
        for (const r of list) { g.moveTo(X(r[2]), Z(r[3])); for (let i = 4; i + 1 < r.length; i += 2) g.lineTo(X(r[i]), Z(r[i + 1])); }
        g.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2'; g.lineWidth = lw + 1.1; g.stroke();
        g.strokeStyle = ROAD[c]; g.lineWidth = lw; g.stroke();
      }
    }
    if (manifest.boundary?.length >= 4) {
      g.strokeStyle = 'rgba(200,30,60,.75)'; g.lineWidth = Mx(1.5, 3 * pxScale); g.setLineDash([8, 5]); g.beginPath();
      for (let i = 0; i < manifest.boundary.length; i += 2) i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
      g.closePath(); g.stroke(); g.setLineDash([]);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fP = Mx(10, Mr(24 * pxScale)), fS = Mx(9, Mr(15 * pxScale)), fL = Mx(10, Mr(19 * pxScale));
    for (const p of merged) if (p.kind !== 'place' || /동$/.test(p.name)) {
      const bf = p.kind === 'place' || p.kind === 'gu', t = pTxt(p);
      g.font = `${bf ? 800 : 700} ${bf ? fP : fS}px Pretendard,sans-serif`;
      g.lineWidth = Mx(2, 3.5 * pxScale); g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, X(p.x), Z(p.z));
      g.fillStyle = { station: '#1d4ed8', peak: '#2f5d2a', campus: '#475569' }[p.kind] || '#1e293b'; g.fillText(t, X(p.x), Z(p.z));
    }
    for (const l of lmPins) if (inB(l.x, l.z)) {
      g.font = `800 ${fL}px Pretendard,sans-serif`; g.lineWidth = Mx(2, 4 * pxScale);
      g.strokeStyle = 'rgba(15,23,42,.88)'; g.strokeText('★ ' + l.name, X(l.x), Z(l.z));
      g.fillStyle = '#fbbf24'; g.fillText('★ ' + l.name, X(l.x), Z(l.z));
    }
    return bigBase;
  }

  const mini = $('minic'), mg = mini.getContext('2d', { alpha: false }), big = $('bigc'), bg = big.getContext('2d'), wrap = $('bigmap');
  const pool = [];
  for (const p of merged) if (p.kind !== 'gu') {
    const c = { station: 's', campus: 'u', peak: 'p' }[p.kind] || 'a', n = c === 's' ? p.name.replace(/역?$/, '역') : p.name;
    pool.push({ label: (c === 's' ? '🚇 ' : c === 'p' ? '⛰ ' : '📍 ') + n, key: n, n, s: p.gu || '', c, x: p.x, z: p.z });
  }
  for (const l of lmPins) if (inB(l.x, l.z)) pool.push({ label: `★ ${l.name}`, key: `${l.name} ${l.gu}`, n: l.name, s: l.gu, c: 'l', x: l.x, z: l.z });
  for (const d of SEOUL_DISTRICTS || []) { const [x, z] = toXZ(d.lat, d.lon); if (inB(x, z)) pool.push({ label: `🏛 ${d.name}`, key: d.name, n: d.name, s: d.en || '', c: 'a', x, z }); }

  const inp = $('map-inp'), chips = $('map-chips'), nv = $('map-nv'), kk = $('map-kk');
  const ext = (la, lo, nm = 'SeoulWorld') => [
    `https://map.naver.com/p/?c=${(lo * 111319.4908).toFixed(2)},${(Math.log(Math.tan((90 + la) * PI / 360)) * 6378137).toFixed(2)},16,0,0,0,dh`,
    `https://map.kakao.com/link/map/${encodeURIComponent(nm)},${la.toFixed(6)},${lo.toFixed(6)}`,
  ];
  const syncExt = st => { if (nv && st) [nv.href, kk.href] = ext(origin.lat - st.pos.z / origin.kz, origin.lon + st.pos.x / origin.kx); };
  let searchUI = null;
  if (inp && chips) {
    $('map-sp').onclick = () => api.onSearch?.(inp.value.trim());
    const renderChips = () => {
      chips.replaceChildren();
      const ms = pool.filter(it => matchKorean(it.key, inp.value)).slice(0, 8);
      for (const m of ms) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = m.label;
        b.onclick = () => { api.toggleBig(); api.onPick?.(m.x, m.z); };
        chips.appendChild(b);
      }
      return ms;
    };
    inp.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape') api.toggleBig();
      else if (e.key === 'Enter') {
        const q = inp.value.trim(), m = renderChips()[0];
        if (m && !/https?:|naver|kakao|google|@|,/i.test(q)) { api.toggleBig(); api.onPick?.(m.x, m.z); } else if (q) api.onSearch?.(q);
      }
    };
    inp.onkeyup = e => e.stopPropagation(); inp.oninput = renderChips;
    searchUI = { inp, renderChips };
  }

  let lastPaint = 0, lastX = NaN, lastZ = NaN, lastYaw = NaN, lastCamYaw = NaN, lastMode = '', fanGrad = null, stamp = 0, bigX, bigZ, bigCX, bigCZ;
  const api = {
    bigOpen: false, onPick: null, onSearch: null, pool, ext, mk: matchKorean,
    drawMini(st, _cam = null, force = false) {
      if (api.bigOpen) api.drawBig(st, force);
      const now = performance.now();
      const moved = Ma(st.pos.x - lastX) > .35 || Ma(st.pos.z - lastZ) > .35 || Ma(st.yaw - lastYaw) > .012 || Ma(st.camYaw - lastCamYaw) > .012 || st.mode !== lastMode;
      if (!force && (!moved || now - lastPaint < 40) && now - lastPaint < 250) return;
      lastPaint = now; lastX = st.pos.x; lastZ = st.pos.z; lastYaw = st.yaw; lastCamYaw = st.camYaw; lastMode = st.mode;

      const R = mini.width, halfR = R * .5, radM = st.mode === 'fly' ? 680 : st.mode === 'drive' ? 320 : 185, ppm = halfR / radM, wx = st.pos.x, wz = st.pos.z;
      mg.fillStyle = '#d9d4ca'; mg.fillRect(0, 0, R, R);
      const lx0 = (wx - radM - lcX0) / step, lz0 = (wz - radM - lcZ0) / step;
      const cx0 = Mx(0, Mf(lx0)), cz0 = Mx(0, Mf(lz0)), cx1 = Mn(cw, Mc((wx + radM - lcX0) / step)), cz1 = Mn(ch, Mc((wz + radM - lcZ0) / step));
      if (cx1 > cx0 && cz1 > cz0) mg.drawImage(lc, cx0, cz0, cx1 - cx0, cz1 - cz0, (cx0 - lx0) * step * ppm, (cz0 - lz0) * step * ppm, (cx1 - cx0) * step * ppm, (cz1 - cz0) * step * ppm);

      const rx0 = wx - radM - 25, rx1 = wx + radM + 25, rz0 = wz - radM - 25, rz1 = wz + radM + 25;
      clsBuckets.forEach(a => { a.length = 0; }); stamp++;
      for (let gx = Mf(rx0 / RCELL), gx1 = Mf(rx1 / RCELL); gx <= gx1; gx++)
        for (let gz = Mf(rz0 / RCELL), gz1 = Mf(rz1 / RCELL); gz <= gz1; gz++)
          for (const id of rGrid.get(gx * 100003 + gz) || []) {
            if (roadSeen[id] === stamp) continue; roadSeen[id] = stamp;
            const rec = roadRecs[id];
            if (rec.x1 < rx0 || rec.x0 > rx1 || rec.z1 < rz0 || rec.z0 > rz1 || (st.mode === 'fly' && rec.c > 3 && rec.c !== 8)) continue;
            clsBuckets[rec.c < 9 ? rec.c : 4].push(rec.r);
          }
      mg.lineCap = mg.lineJoin = 'round';
      for (const c of [8, 4, 3, 2, 1, 0]) {
        const list = clsBuckets[c]; if (!list.length) continue;
        const lw = Mx(1.8, (ROAD_W[c] || 7) * ppm);
        mg.beginPath();
        for (const r of list) { mg.moveTo(halfR + (r[2] - wx) * ppm, halfR + (r[3] - wz) * ppm); for (let k = 4; k + 1 < r.length; k += 2) mg.lineTo(halfR + (r[k] - wx) * ppm, halfR + (r[k + 1] - wz) * ppm); }
        if (c !== 8) { mg.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2'; mg.lineWidth = lw + 2.2; mg.stroke(); }
        mg.strokeStyle = ROAD[c]; mg.lineWidth = lw; mg.stroke();
      }

      _pL.fill(null); _pS.fill(Infinity);
      const lgx = Mf(wx / LCELL), lgz = Mf(wz / LCELL), maxLD = radM * .92;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
        for (const id of lGrid.get((lgx + dx) * 100003 + (lgz + dz)) || []) {
          const rec = labelRecs[id]; if (st.mode !== 'fly' && rec.kind === 'gu') continue;
          const d = Mh(rec.x - wx, rec.z - wz); if (d > maxLD) continue;
          const sc = d + rec.pri * 45;
          if (sc < _pS[MAX_LBL - 1]) {
            let p = MAX_LBL - 1; while (p > 0 && sc < _pS[p - 1]) { _pS[p] = _pS[p - 1]; _pL[p] = _pL[p - 1]; p--; }
            _pS[p] = sc; _pL[p] = rec;
          }
        }
      mg.textAlign = 'center'; mg.textBaseline = 'middle';
      for (let i = 0; i < MAX_LBL && _pL[i]; i++) {
        const rec = _pL[i], sx = halfR + (rec.x - wx) * ppm, sz = halfR + (rec.z - wz) * ppm, lm = rec.kind === 'landmark';
        mg.font = `${lm ? 800 : 700} ${lm ? 20 : 18}px Pretendard,sans-serif`; mg.lineWidth = 3.5;
        mg.strokeStyle = lm ? 'rgba(15,23,42,.9)' : 'rgba(255,255,255,.92)'; mg.strokeText(rec.text, sx, sz);
        mg.fillStyle = lm ? '#fbbf24' : rec.kind === 'station' ? '#1d4ed8' : rec.kind === 'peak' ? '#2f5d2a' : '#1e293b'; mg.fillText(rec.text, sx, sz);
      }

      mg.save(); mg.translate(halfR, halfR); mg.rotate(PI - st.yaw);
      mg.fillStyle = st.mode === 'drive' ? '#e11d48' : st.mode === 'fly' ? '#16a34a' : '#2563eb'; mg.strokeStyle = '#fff'; mg.lineWidth = 3;
      mg.beginPath(); mg.moveTo(0, -16); mg.lineTo(11, 12); mg.lineTo(0, 6); mg.lineTo(-11, 12); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();

      if (!fanGrad) { fanGrad = mg.createRadialGradient(0, 0, 0, 0, 0, 120); fanGrad.addColorStop(0, 'rgba(37,99,235,.35)'); fanGrad.addColorStop(1, 'rgba(37,99,235,0)'); }
      mg.save(); mg.translate(halfR, halfR); mg.rotate(-st.camYaw);
      mg.fillStyle = fanGrad; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -PI / 2 - .5, -PI / 2 + .5); mg.closePath(); mg.fill(); mg.restore();

      mg.fillStyle = '#c81e3c'; mg.font = 'bold 24px Pretendard,sans-serif'; mg.fillText('N', halfR, 20);
    },
    toggleBig(st) {
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (api.bigOpen) {
        if (document.pointerLockElement) document.exitPointerLock();
        big.width = W; big.height = H; bigX = undefined;
        if (st) { syncExt(st); api.drawBig(st); }
        if (searchUI) { searchUI.inp.value = ''; searchUI.renderChips(); setTimeout(() => searchUI.inp.focus(), 20); }
      }
    },
    drawBig(st, force = false) {
      if (st) {
        const { x, z } = st.pos, { x: cx, z: cz } = st.car.pos;
        if (!force && x === bigX && z === bigZ && cx === bigCX && cz === bigCZ) return;
        bigX = x; bigZ = z; bigCX = cx; bigCZ = cz; syncExt(st);
      } else bigX = undefined;
      bg.drawImage(ensureBigBase(), 0, 0);
      if (!st) return;
      for (const [col, r, p] of [['#2563eb', 16, st.pos], ['#e11d48', 9, st.car.pos]]) {
        bg.fillStyle = col; bg.strokeStyle = '#fff'; bg.lineWidth = 5; bg.beginPath(); bg.arc(X(p.x), Z(p.z), r, 0, 7); bg.fill(); bg.stroke();
      }
    },
  };
  big.onclick = e => {
    const r = big.getBoundingClientRect();
    api.toggleBig(); api.onPick?.((e.clientX - r.left) / r.width * W / S + B.x0, (e.clientY - r.top) / r.height * H / S + B.z0);
  };
  return api;
}
