// 미니맵, 다중 스케일 큰 지도 ([서울, 수도권, 전국] + Zero-Hitch 지형 크롭 + 실시간 스트리밍 도로/라벨 + 초성 검색)
import { bounds, coverAt, getTerrainOverview, KOREA_WORLD_BOUNDS } from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_HERO_LANDMARKS } from './districts.js';

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI } = Math;
const COV = ['#d9d4ca', '#8fae7c', '#a9cc8e', '#78add0', '#d4b48e', '#c8d4b8', '#bdb8b0', '#cdd6bf'];
const ROAD = ['#f7c948', '#fde68a', '#ffffff', '#ffffff', '#ffffff', '#f4f1ea', '#e9e2d6', '#b4946a', '#6fa8cf'];
const ROAD_W = [22, 18, 14, 10, 7, 5, 4, 3.5, 4];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const toCho = s => s.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]);
const matchKorean = (t, q) => !(q = (q || '').toLowerCase().replace(/\s+/g, '')) || (t = (t || '').toLowerCase().replace(/\s+/g, '')).includes(q) || toCho(t).includes(q);
const $ = id => document.getElementById(id);

export function makeMap(manifest, streamer = null) {
  const B = bounds(), spanX = Mx(1, B.x1 - B.x0), spanZ = Mx(1, B.z1 - B.z0);
  const METRO_B = { x0: -62000, x1: 62000, z0: -54000, z1: 66000 };
  const SCOPES = { seoul: B, metro: METRO_B, korea: KOREA_WORLD_BOUNDS };
  const SCOPE_ORDER = ['seoul', 'metro', 'korea'];
  let scope = 'seoul', curSt = null;

  const dimsOf = b => {
    const sx = Mx(1, b.x1 - b.x0), sz = Mx(1, b.z1 - b.z0), s = Mn(.4, 1520 / Mx(sx, sz));
    const w = Mx(64, Mc(sx * s)), h = Mx(64, Mc(sz * s));
    return { b, s, w, h, pxScale: Mx(.45, w / 3600) };
  };

  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const mkCovCanvas = (ov, fbB) => {
    const use = !!(ov?.cover && ov.nx > 0 && ov.nz > 0 && ov.cell > 0);
    const x0 = use ? ov.x0 : fbB.x0, z0 = use ? ov.z0 : fbB.z0;
    const step = use ? ov.cell : Mx(20, Mr(Mx(fbB.x1 - fbB.x0, fbB.z1 - fbB.z0) / 480));
    const cw = use ? ov.nx : Mx(1, Mc((fbB.x1 - fbB.x0) / step)), ch = use ? ov.nz : Mx(1, Mc((fbB.z1 - fbB.z0) / step));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const lg = c.getContext('2d'), img = lg.createImageData(cw, ch), d = img.data;
    for (let j = 0, idx = 0; j < ch; j++) for (let i = 0; i < cw; i++, idx++) {
      const col = rgb[use ? ov.cover[idx] : coverAt(x0 + i * step, z0 + j * step)] || rgb[0], k = idx * 4;
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
    return { c, x0, z0, step, cw, ch };
  };

  const seoulLc = mkCovCanvas(getTerrainOverview?.(), B);
  let kovLc = null, krAttached = false, krRoads = [], krPlaces = [], krRegions = [];
  const bigBases = new Map();

  const inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
  const inB = (x, z) => inBox(B, x, z);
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
  const indexRoad = (r, maxCell = RCELL) => {
    if (r.length < 6) return;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 2; i + 1 < r.length; i += 2) { x0 = Mn(x0, r[i]); x1 = Mx(x1, r[i]); z0 = Mn(z0, r[i + 1]); z1 = Mx(z1, r[i + 1]); }
    if ((x1 - x0) > maxCell * 28 || (z1 - z0) > maxCell * 28) return;
    const id = roadRecs.length; roadRecs.push({ id, c: r[0], w: r[1], r, x0, z0, x1, z1 });
    for (let gx = Mf(x0 / RCELL), gx1 = Mf(x1 / RCELL); gx <= gx1; gx++)
      for (let gz = Mf(z0 / RCELL), gz1 = Mf(z1 / RCELL); gz <= gz1; gz++) pushG(rGrid, gx * 100003 + gz, id);
  };
  for (const r of roads) indexRoad(r);
  let roadSeen = new Int32Array(Mx(64, roadRecs.length));
  const clsBuckets = Array.from({ length: 9 }, () => []);
  const addLbl = it => { const id = labelRecs.length; labelRecs.push(it); pushG(lGrid, Mf(it.x / LCELL) * 100003 + Mf(it.z / LCELL), id); };
  const pTxt = p => p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
  for (const l of lmPins) if (inB(l.x, l.z)) addLbl({ x: l.x, z: l.z, text: '★ ' + l.name, kind: 'landmark', pri: 0 });
  for (const p of merged) if (p.kind !== 'place' || /동$/.test(p.name))
    addLbl({ x: p.x, z: p.z, text: pTxt(p), kind: p.kind, pri: { station: 1, campus: 2, place: 3, peak: 4 }[p.kind] ?? 5 });
  const MAX_LBL = 6, _pL = Array(MAX_LBL).fill(null), _pS = new Float32Array(MAX_LBL);

  const mini = $('minic'), mg = mini.getContext('2d', { alpha: false }), big = $('bigc'), bg = big.getContext('2d'), wrap = $('bigmap');
  const pool = [], poolSeen = new Set();
  const addPool = it => { if (!poolSeen.has(it.n)) { poolSeen.add(it.n); pool.push(it); } };
  for (const p of merged) if (p.kind !== 'gu') {
    const c = { station: 's', campus: 'u', peak: 'p' }[p.kind] || 'a', n = c === 's' ? p.name.replace(/역?$/, '역') : p.name;
    addPool({ label: (c === 's' ? '🚇 ' : c === 'p' ? '⛰ ' : '📍 ') + n, key: n, n, s: p.gu || '서울', c, x: p.x, z: p.z });
  }
  for (const l of lmPins) if (inB(l.x, l.z)) addPool({ label: `★ ${l.name}`, key: `${l.name} ${l.gu}`, n: l.name, s: l.gu, c: 'l', x: l.x, z: l.z });
  for (const d of SEOUL_DISTRICTS || []) { const [x, z] = toXZ(d.lat, d.lon); if (inB(x, z)) addPool({ label: `🏛 ${d.name}`, key: d.name, n: d.name, s: d.en || '서울', c: 'a', x, z }); }

  function syncCommunity() {
    for (const p of streamer?.getCommunity?.()?.places || []) {
      const [x, z] = toXZ(p.lat, p.lon), s = `${p.reg}, 🤝@${p.by}`;
      if (!poolSeen.has(p.n)) addLbl({ x, z, text: '🤝 ' + p.n, kind: 'landmark', pri: 1 });
      addPool({ label: `🤝 ${p.n}`, key: `${p.n} ${p.reg} ${p.by}`, n: p.n, s, c: p.cat || 'l', x, z });
    }
  }

  function extendKorea(kr) {
    syncCommunity();
    if (!kr || krAttached) return false;
    if (kr.kov) kovLc = mkCovCanvas(kr.kov, KOREA_WORLD_BOUNDS);
    if (kr.atlas) {
      krAttached = true;
      krRoads = kr.atlas.roads || [];
      krPlaces = kr.places || [];
      krRegions = kr.regions || [];
      for (const r of krRoads) indexRoad(r, 8000);
      roadSeen = new Int32Array(Mx(64, roadRecs.length));
      for (const p of krPlaces) {
        const ico = p.kind === 'l' ? '★ ' : p.kind === 's' ? '🚄 ' : p.kind === 'p' ? '⛰ ' : '📍 ';
        addPool({ label: ico + p.name, key: `${p.name} ${p.sub}`, n: p.name, s: p.sub, c: p.kind, x: p.x, z: p.z });
        addLbl({ x: p.x, z: p.z, text: (p.kind === 'p' ? '▲ ' : p.kind === 'l' ? '★ ' : '') + p.name.split(',')[0].trim(), kind: p.kind === 'l' ? 'landmark' : p.kind === 's' ? 'station' : p.kind === 'p' ? 'peak' : 'place', pri: p.kind === 'l' ? 1 : 2 });
      }
      for (const r of krRegions) {
        const full = `${r.sido} ${r.sigungu}`;
        addPool({ label: `🏙 ${full}`, key: full, n: full, s: r.sido, c: 'a', x: r.x, z: r.z });
        addLbl({ x: r.x, z: r.z, text: r.sigungu, kind: 'place', pri: 3 });
      }
      bigBases.delete('metro');
      bigBases.delete('korea');
      api.onExtend?.();
      if (api.bigOpen) { bigX = undefined; api.drawBig(curSt, true); searchUI?.renderChips(); }
    }
    return krAttached;
  }

  function ensureBigBase(sc = scope) {
    const hit = bigBases.get(sc);
    if (hit) return hit;
    const dm = dimsOf(SCOPES[sc] || B), { b: MB, s: S, w: W, h: H, pxScale } = dm;
    const X = x => (x - MB.x0) * S, Z = z => (z - MB.z0) * S;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { alpha: false });
    g.imageSmoothingEnabled = true;
    g.fillStyle = sc === 'seoul' ? '#d9d4ca' : '#78add0';
    g.fillRect(0, 0, W, H);
    const drawCov = lc => g.drawImage(lc.c, 0, 0, lc.cw, lc.ch, X(lc.x0), Z(lc.z0), lc.cw * lc.step * S, lc.ch * lc.step * S);
    const strokeRuns = (list, c1, w1, c2, w2) => {
      g.beginPath();
      for (const r of list) if (r.length >= 6) { g.moveTo(X(r[2]), Z(r[3])); for (let i = 4; i + 1 < r.length; i += 2) g.lineTo(X(r[i]), Z(r[i + 1])); }
      g.strokeStyle = c1; g.lineWidth = w1; g.stroke();
      g.strokeStyle = c2; g.lineWidth = w2; g.stroke();
    };
    if (kovLc && sc !== 'seoul') drawCov(kovLc);
    drawCov(seoulLc);

    g.lineCap = 'butt'; g.lineJoin = 'bevel';
    if (sc !== 'seoul' && krRoads.length) {
      for (const c of [2, 1, 0]) if (sc !== 'korea' || c <= 1) {
        const lw = c === 0 ? (sc === 'korea' ? 1.8 : 2.6) : c === 1 ? (sc === 'korea' ? 1.15 : 1.8) : 1.2;
        strokeRuns(krRoads.filter(r => r[0] === c), c === 0 ? '#b45309' : '#94a3b8', lw + .9, c === 0 ? '#fbbf24' : '#f8fafc', lw);
      }
    }
    if (sc !== 'korea') {
      for (const c of (sc === 'seoul' ? [8, 4, 3, 2, 1, 0] : [2, 1, 0])) {
        const bk = new Map();
        for (const r of roads) if (r[0] === c && r.length >= 6) pushG(bk, Mx(.65, +(Mr(Mx(.65, r[1] * S) * 2) / 2).toFixed(1)), r);
        for (const [lw, list] of bk) strokeRuns(list, c <= 1 ? '#c99a2e' : '#b8b0a2', lw + 1, ROAD[c], lw);
      }
    }
    if (manifest.boundary?.length >= 4) {
      g.strokeStyle = 'rgba(220,38,38,.85)'; g.lineWidth = Mx(1.5, (sc === 'korea' ? 2.2 : 3) * pxScale);
      g.setLineDash(sc === 'korea' ? [] : [8, 5]); g.beginPath();
      for (let i = 0; i < manifest.boundary.length; i += 2) i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
      g.closePath(); g.stroke(); g.setLineDash([]);
    }

    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (sc === 'seoul') {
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
    } else {
      const placed = [], minGap = sc === 'metro' ? 42 : 36;
      const tryLabel = (tx, tz, text, col, bgCol, sz, bold = 800) => {
        if (tx < 18 || tx > W - 18 || tz < 14 || tz > H - 14) return;
        if (placed.some(q => Ma(q[0] - tx) < minGap && Ma(q[1] - tz) < 17)) return;
        placed.push([tx, tz]);
        g.font = `${bold} ${sz}px Pretendard,sans-serif`; g.lineWidth = 3.2;
        g.strokeStyle = bgCol; g.strokeText(text, tx, tz);
        g.fillStyle = col; g.fillText(text, tx, tz);
      };
      tryLabel(X(0), Z(0), '★ 서울', '#fef08a', 'rgba(15,23,42,.92)', sc === 'korea' ? 14 : 16, 900);
      for (const p of krPlaces) if (inBox(MB, p.x, p.z)) {
        const short = p.name.split(',')[0].trim();
        const col = p.kind === 'l' ? '#fde047' : p.kind === 's' ? '#bfdbfe' : p.kind === 'p' ? '#bbf7d0' : '#f8fafc';
        tryLabel(X(p.x), Z(p.z), (p.kind === 'l' ? '★ ' : p.kind === 'p' ? '▲ ' : '') + short, col, 'rgba(15,23,42,.88)', sc === 'korea' ? 11 : 12, 800);
      }
      for (const r of krRegions) if (inBox(MB, r.x, r.z)) {
        const lbl = sc === 'korea' ? (r.sigungu.split(' ')[0]) : r.sigungu;
        tryLabel(X(r.x), Z(r.z), lbl, '#0f172a', 'rgba(255,255,255,.88)', sc === 'korea' ? 10.5 : 11.5, 700);
      }
    }
    const entry = { cv, ...dm };
    bigBases.set(sc, entry);
    return entry;
  }

  const scopeBtns = [...document.querySelectorAll('#map-scopes [data-sc]')];
  function setScope(next, st = curSt) {
    if (!SCOPES[next]) return;
    scope = next;
    for (const b of scopeBtns) b.style.background = b.dataset.sc === scope ? 'rgba(37,99,235,.88)' : 'rgba(15,23,42,.78)';
    if (scope !== 'seoul' && !krAttached && streamer?.enableKorea) {
      streamer.enableKorea().then(kr => extendKorea(kr));
    }
    if (api.bigOpen) {
      const dm = dimsOf(SCOPES[scope]);
      big.width = dm.w; big.height = dm.h; bigX = undefined;
      api.drawBig(st, true);
    }
  }
  for (const b of scopeBtns) b.onclick = e => { e.stopPropagation(); setScope(b.dataset.sc); };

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
        if (m && !/https?:|naver|kakao|google|@|\d\s*,/i.test(q)) { api.toggleBig(); api.onPick?.(m.x, m.z); } else if (q) api.onSearch?.(q);
      }
    };
    inp.onkeyup = e => e.stopPropagation(); inp.oninput = renderChips;
    inp.onfocus = () => { if (!krAttached && streamer?.enableKorea) streamer.enableKorea().then(extendKorea); };
    searchUI = { inp, renderChips };
  }

  let lastPaint = 0, lastX = NaN, lastZ = NaN, lastYaw = NaN, lastCamYaw = NaN, lastMode = '', fanGrad = null, stamp = 0, bigX, bigZ, bigCX, bigCZ;
  const api = {
    bigOpen: false, onPick: null, onSearch: null, onExtend: null, pool, ext, mk: matchKorean, extendKorea, setScope,
    get scope() { return scope; },
    drawMini(st, _cam = null, force = false) {
      curSt = st;
      if (!krAttached && streamer?.korea) extendKorea(streamer.korea);
      if (api.bigOpen) api.drawBig(st, force);
      const now = performance.now();
      const moved = Ma(st.pos.x - lastX) > .35 || Ma(st.pos.z - lastZ) > .35 || Ma(st.yaw - lastYaw) > .012 || Ma(st.camYaw - lastCamYaw) > .012 || st.mode !== lastMode;
      if (!force && (!moved || now - lastPaint < 40) && now - lastPaint < 250) return;
      lastPaint = now; lastX = st.pos.x; lastZ = st.pos.z; lastYaw = st.yaw; lastCamYaw = st.camYaw; lastMode = st.mode;

      const R = mini.width, halfR = R * .5, radM = st.mode === 'fly' ? 680 : st.mode === 'drive' ? 320 : 185, ppm = halfR / radM, wx = st.pos.x, wz = st.pos.z;
      mg.fillStyle = '#d9d4ca'; mg.fillRect(0, 0, R, R);
      const cropCov = lcObj => {
        const lx0 = (wx - radM - lcObj.x0) / lcObj.step, lz0 = (wz - radM - lcObj.z0) / lcObj.step;
        const cx0 = Mx(0, Mf(lx0)), cz0 = Mx(0, Mf(lz0)), cx1 = Mn(lcObj.cw, Mc((wx + radM - lcObj.x0) / lcObj.step)), cz1 = Mn(lcObj.ch, Mc((wz + radM - lcObj.z0) / lcObj.step));
        if (cx1 > cx0 && cz1 > cz0) mg.drawImage(lcObj.c, cx0, cz0, cx1 - cx0, cz1 - cz0, (cx0 - lx0) * lcObj.step * ppm, (cz0 - lz0) * lcObj.step * ppm, (cx1 - cx0) * lcObj.step * ppm, (cz1 - cz0) * lcObj.step * ppm);
      };
      if (kovLc && (!inB(wx - radM, wz - radM) || !inB(wx + radM, wz + radM))) cropCov(kovLc);
      cropCov(seoulLc);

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
      if (!inB(wx, wz) && streamer?.roadWaysAround) {
        for (const w of streamer.roadWaysAround(wx, wz, radM + 35)) {
          if (w.c > 5 || (st.mode === 'fly' && w.c > 3) || !(w.pts?.length > 1)) continue;
          const flat = [w.c, w.w];
          for (const [px, pz] of w.pts) flat.push(px, pz);
          clsBuckets[w.c].push(flat);
        }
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
    syncCommunity,
    toggleBig(st = curSt) {
      if (st) curSt = st;
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (api.bigOpen) {
        syncCommunity();
        if (document.pointerLockElement) document.exitPointerLock();
        if (curSt && !inB(curSt.pos.x, curSt.pos.z) && scope === 'seoul') {
          setScope(inBox(METRO_B, curSt.pos.x, curSt.pos.z) ? 'metro' : 'korea', curSt);
        } else {
          const dm = dimsOf(SCOPES[scope]);
          big.width = dm.w; big.height = dm.h; bigX = undefined;
          if (curSt) { syncExt(curSt); api.drawBig(curSt, true); }
        }
        if (searchUI) { searchUI.inp.value = ''; searchUI.renderChips(); }
      }
    },
    drawBig(st = curSt, force = false) {
      if (st) {
        curSt = st;
        const { x, z } = st.pos, { x: cx, z: cz } = st.car.pos;
        if (!force && x === bigX && z === bigZ && cx === bigCX && cz === bigCZ) return;
        bigX = x; bigZ = z; bigCX = cx; bigCZ = cz; syncExt(st);
      } else bigX = undefined;
      const base = ensureBigBase(scope);
      if (big.width !== base.w || big.height !== base.h) { big.width = base.w; big.height = base.h; }
      bg.drawImage(base.cv, 0, 0);
      if (!st) return;
      const X = x => (x - base.b.x0) * base.s, Z = z => (z - base.b.z0) * base.s;
      for (const [col, r, p] of [['#2563eb', scope === 'korea' ? 10 : 15, st.pos], ['#e11d48', scope === 'korea' ? 6 : 9, st.car.pos]]) {
        bg.fillStyle = col; bg.strokeStyle = '#fff'; bg.lineWidth = 4; bg.beginPath(); bg.arc(X(p.x), Z(p.z), r, 0, 7); bg.fill(); bg.stroke();
      }
    },
  };
  big.onclick = e => {
    const r = big.getBoundingClientRect(), dm = dimsOf(SCOPES[scope]);
    api.toggleBig(); api.onPick?.((e.clientX - r.left) / r.width * dm.w / dm.s + dm.b.x0, (e.clientY - r.top) / r.height * dm.h / dm.s + dm.b.z0);
  };
  big.addEventListener('wheel', e => {
    if (!api.bigOpen) return;
    e.preventDefault();
    const idx = SCOPE_ORDER.indexOf(scope);
    const next = SCOPE_ORDER[Mn(2, Mx(0, idx + (e.deltaY > 0 ? 1 : -1)))];
    if (next !== scope) setScope(next);
  }, { passive: false });
  return api;
}
