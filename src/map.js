// 미니맵, 다중 스케일 큰 지도 ([서울, 수도권, 전국] + Zero-Hitch 지형 크롭 + 실시간 스트리밍 도로/라벨 + 초성 검색)
import { bounds, coverAt, getTerrainOverview, KOREA_WORLD_BOUNDS, mkCv, mkEl, n3 } from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_HERO_LANDMARKS } from './districts.js';

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI } = Math;
const $ = id => document.getElementById(id), D = document;

export function makeMap(manifest, streamer = null, cfg) {
  const { cov: COV, road: ROAD, rw: ROAD_W, cho: CHO, c: C, ext: EU, mb: METRO_B, ord: ORDER, font: FONT, pri: PRI, kc: KC, ico: ICO, kIco: KICO, kKind: KKIND, s: S } = cfg;
  const mk = (t, q) => !(q = (q || '').toLowerCase().replace(/\s+/g, '')) || (t = (t || '').toLowerCase().replace(/\s+/g, '')).includes(q) || t.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]).includes(q);

  const B = bounds(), SCOPES = { [S[21]]: B, [S[22]]: METRO_B, [S[23]]: KOREA_WORLD_BOUNDS };
  let scope = S[21], curSt = null, kovLc = null, krAttached = false, krRoads = [], krPlaces = [], krRegions = [];
  const bigBases = new Map();

  const dimsOf = b => {
    const sx = Mx(1, b.x1 - b.x0), sz = Mx(1, b.z1 - b.z0), s = Mn(.4, 1520 / Mx(sx, sz)), w = Mx(64, Mc(sx * s)), h = Mx(64, Mc(sz * s));
    return { b, s, w, h, px: Mx(.45, w / 3600) };
  };
  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const mkCov = (ov, fb) => {
    const use = !!(ov?.cover && ov.nx > 0 && ov.nz > 0 && ov.cell > 0);
    const x0 = use ? ov.x0 : fb.x0, z0 = use ? ov.z0 : fb.z0, step = use ? ov.cell : Mx(20, Mr(Mx(fb.x1 - fb.x0, fb.z1 - fb.z0) / 480));
    const cw = use ? ov.nx : Mx(1, Mc((fb.x1 - fb.x0) / step)), ch = use ? ov.nz : Mx(1, Mc((fb.z1 - fb.z0) / step));
    const [c, lg] = mkCv(cw, ch), img = lg.createImageData(cw, ch), d = img.data;
    for (let j = 0, q = 0; j < ch; j++) for (let i = 0; i < cw; i++, q++) {
      const col = rgb[use ? ov.cover[q] : coverAt(x0 + i * step, z0 + j * step)] || rgb[0], k = q * 4;
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
    return { c, x0, z0, step, cw, ch };
  };

  const seoulLc = mkCov(getTerrainOverview?.(), B);
  const inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1, inB = (x, z) => inBox(B, x, z);
  const roads = manifest.mapRoads || [], O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const merged = [], seenD = new Set();
  for (const p of manifest.places || []) { merged.push(p); if (p.kind === 'place') seenD.add(p.name); }
  for (const d of SEOUL_DONGS || []) if (!seenD.has(d.name)) {
    const [x, z] = toXZ(d.lat, d.lon);
    if (inB(x, z)) { seenD.add(d.name); merged.push({ name: d.name, kind: 'place', x, z, lat: d.lat, lon: d.lon }); }
  }
  const lmPins = (SEOUL_HERO_LANDMARKS || []).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { name: l.name, gu: l.gu || '', x, z, kind: S[18] }; });

  const RC = 1e3, LC = 2e3, rGrid = new Map(), roadRecs = [], lGrid = new Map(), labelRecs = [], pool = [], poolSeen = new Set();
  const pushG = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
  const idxRoad = (r, maxC = RC) => {
    if (r.length < 6) return;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = 2; i + 1 < r.length; i += 2) { x0 = Mn(x0, r[i]); x1 = Mx(x1, r[i]); z0 = Mn(z0, r[i + 1]); z1 = Mx(z1, r[i + 1]); }
    if (x1 - x0 > maxC * 28 || z1 - z0 > maxC * 28) return;
    const id = roadRecs.length; roadRecs.push({ id, c: r[0], w: r[1], r, x0, z0, x1, z1 });
    for (let gx = Mf(x0 / RC), gx1 = Mf(x1 / RC); gx <= gx1; gx++)
      for (let gz = Mf(z0 / RC), gz1 = Mf(z1 / RC); gz <= gz1; gz++) pushG(rGrid, gx * 100003 + gz, id);
  };
  for (const r of roads) idxRoad(r);
  let roadSeen = new Int32Array(Mx(64, roadRecs.length));
  const clsB = Array.from({ length: 9 }, () => []);
  const addLbl = (x, z, text, kind, pri) => { const id = labelRecs.length; labelRecs.push({ x, z, text, kind, pri }); pushG(lGrid, Mf(x / LC) * 100003 + Mf(z / LC), id); };
  const addPool = (label, key, n, s, c, x, z) => { if (!poolSeen.has(n)) { poolSeen.add(n); pool.push({ label, key, n, s, c, x, z }); } };
  const pTxt = p => p.kind === S[19] ? p.name + '역' : p.kind === 'peak' ? S[16] + p.name : p.name;
  for (const l of lmPins) if (inB(l.x, l.z)) {
    addLbl(l.x, l.z, S[17] + l.name, S[18], 0);
    addPool(S[17] + l.name, `${l.name} ${l.gu}`, l.name, l.gu, 'l', l.x, l.z);
  }
  for (const p of merged) {
    if (p.kind !== 'place' || /동$/.test(p.name)) addLbl(p.x, p.z, pTxt(p), p.kind, PRI[p.kind] ?? 5);
    if (p.kind !== 'gu') {
      const c = KC[p.kind] || 'a', n = c === 's' ? p.name.replace(/역?$/, '역') : p.name;
      addPool((ICO[c] || S[13]) + n, n, n, p.gu || '서울', c, p.x, p.z);
    }
  }
  for (const d of SEOUL_DISTRICTS || []) { const [x, z] = toXZ(d.lat, d.lon); if (inB(x, z)) addPool(S[14] + d.name, d.name, d.name, d.en || '서울', 'a', x, z); }

  const MAX_L = 6, _pL = Array(MAX_L).fill(null), _pS = new Float32Array(MAX_L);
  const mini = $(S[0]), mg = mini.getContext('2d', { alpha: false }), big = $(S[1]), bg = big.getContext('2d'), wrap = $(S[2]);
  const txt = (g, t, x, y, f, lw, sc, fc) => { g.font = f; g.lineWidth = lw; g.strokeStyle = sc; g.strokeText(t, x, y); g.fillStyle = fc; g.fillText(t, x, y); };
  const strokeR = (g, list, X, Z, sc, sw, fc, fw) => {
    g.beginPath();
    for (const r of list) { g.moveTo(X(r[2]), Z(r[3])); for (let i = 4; i + 1 < r.length; i += 2) g.lineTo(X(r[i]), Z(r[i + 1])); }
    if (sc) { g.strokeStyle = sc; g.lineWidth = sw; g.stroke(); }
    g.strokeStyle = fc; g.lineWidth = fw; g.stroke();
  };

  function syncCommunity() {
    for (const p of streamer?.getCommunity?.()?.places || []) {
      const [x, z] = toXZ(p.lat, p.lon), s = `${p.reg}, 🤝@${p.by}`;
      if (!poolSeen.has(p.n)) addLbl(x, z, '🤝 ' + p.n, S[18], 1);
      addPool(`🤝 ${p.n}`, `${p.n} ${p.reg} ${p.by}`, p.n, s, p.cat || 'l', x, z);
    }
  }

  function extendKorea(kr) {
    syncCommunity();
    if (!kr || krAttached) return false;
    if (kr.kov) kovLc = mkCov(kr.kov, KOREA_WORLD_BOUNDS);
    if (kr.atlas) {
      krAttached = true; krRoads = kr.atlas.roads || []; krPlaces = kr.places || []; krRegions = kr.regions || [];
      for (const r of krRoads) idxRoad(r, 8e3);
      roadSeen = new Int32Array(Mx(64, roadRecs.length));
      for (const p of krPlaces) {
        addPool((KICO[p.kind] || S[13]) + p.name, `${p.name} ${p.sub}`, p.name, p.sub, p.kind, p.x, p.z);
        addLbl(p.x, p.z, (p.kind === 'p' ? S[16] : p.kind === 'l' ? S[17] : '') + p.name.split(',')[0].trim(), KKIND[p.kind] || 'place', p.kind === 'l' ? 1 : 2);
      }
      for (const r of krRegions) {
        const full = `${r.sido} ${r.sigungu}`;
        addPool(S[15] + full, full, full, r.sido, 'a', r.x, r.z);
        addLbl(r.x, r.z, r.sigungu, 'place', 3);
      }
      bigBases.delete(S[22]); bigBases.delete(S[23]);
      api.onExtend?.();
      if (api.bigOpen) { bigX = undefined; api.drawBig(curSt, true); searchUI?.renderChips(); }
    }
    return krAttached;
  }

  function ensureBigBase(sc = scope) {
    const hit = bigBases.get(sc); if (hit) return hit;
    const dm = dimsOf(SCOPES[sc] || B), { b: MB, s: scS, w: W, h: H, px } = dm, X = x => (x - MB.x0) * scS, Z = z => (z - MB.z0) * scS, isKr = sc === S[23], isSe = sc === S[21];
    const [cv, g] = mkCv(W, H, { alpha: false });
    g.fillStyle = C[isSe ? 0 : 1]; g.fillRect(0, 0, W, H);
    const drawLc = lc => g.drawImage(lc.c, 0, 0, lc.cw, lc.ch, X(lc.x0), Z(lc.z0), lc.cw * lc.step * scS, lc.ch * lc.step * scS);
    if (kovLc && !isSe) drawLc(kovLc);
    drawLc(seoulLc);
    g.lineCap = 'butt'; g.lineJoin = 'bevel';
    if (!isSe && krRoads.length)
      for (const c of isKr ? [1, 0] : [2, 1, 0]) {
        const lw = c === 0 ? (isKr ? 1.8 : 2.6) : c === 1 ? (isKr ? 1.15 : 1.8) : 1.2;
        strokeR(g, krRoads.filter(r => r[0] === c && r.length >= 6), X, Z, C[c ? 3 : 2], lw + .9, C[c ? 5 : 4], lw);
      }
    if (!isKr)
      for (const c of isSe ? [8, 4, 3, 2, 1, 0] : [2, 1, 0]) {
        const bk = new Map();
        for (const r of roads) if (r[0] === c && r.length >= 6) pushG(bk, Mx(.65, +(Mr(Mx(.65, r[1] * scS) * 2) / 2).toFixed(1)), r);
        for (const [lw, list] of bk) strokeR(g, list, X, Z, C[c <= 1 ? 6 : 7], lw + 1, ROAD[c], lw);
      }
    if (manifest.boundary?.length >= 4) {
      g.strokeStyle = C[8]; g.lineWidth = Mx(1.5, (isKr ? 2.2 : 3) * px); g.setLineDash(isKr ? [] : [8, 5]); g.beginPath();
      for (let i = 0; i < manifest.boundary.length; i += 2) i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
      g.closePath(); g.stroke(); g.setLineDash([]);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (isSe) {
      const fP = Mx(10, Mr(24 * px)), fS = Mx(9, Mr(15 * px)), fL = Mx(10, Mr(19 * px));
      for (const p of merged) if (p.kind !== 'place' || /동$/.test(p.name)) {
        const bf = p.kind === 'place' || p.kind === 'gu';
        txt(g, pTxt(p), X(p.x), Z(p.z), `${bf ? 800 : 700} ${bf ? fP : fS}${FONT}`, Mx(2, 3.5 * px), C[9], C[{ [S[19]]: 11, peak: 12, [S[20]]: 13 }[p.kind] || 14]);
      }
      for (const l of lmPins) if (inB(l.x, l.z)) txt(g, S[17] + l.name, X(l.x), Z(l.z), `800 ${fL}${FONT}`, Mx(2, 4 * px), C[10], C[4]);
    } else {
      const placed = [], gap = isKr ? 36 : 42;
      const tryL = (tx, tz, t, col, bgC, sz, b = 800) => {
        if (tx < 18 || tx > W - 18 || tz < 14 || tz > H - 14 || placed.some(q => Ma(q[0] - tx) < gap && Ma(q[1] - tz) < 17)) return;
        placed.push([tx, tz]); txt(g, t, tx, tz, `${b} ${sz}${FONT}`, 3.2, bgC, col);
      };
      tryL(X(0), Z(0), S[12], C[15], C[10], isKr ? 14 : 16, 900);
      for (const p of krPlaces) if (inBox(MB, p.x, p.z))
        tryL(X(p.x), Z(p.z), (p.kind === 'l' ? S[17] : p.kind === 'p' ? S[16] : '') + p.name.split(',')[0].trim(), C[{ l: 16, s: 17, p: 18 }[p.kind] || 5], C[10], isKr ? 11 : 12);
      for (const r of krRegions) if (inBox(MB, r.x, r.z))
        tryL(X(r.x), Z(r.z), isKr ? r.sigungu.split(' ')[0] : r.sigungu, C[19], C[9], isKr ? 10.5 : 11.5, 700);
    }
    const entry = { cv, ...dm }; bigBases.set(sc, entry); return entry;
  }

  const scBtns = [...D.querySelectorAll(S[3])];
  function setScope(next, st = curSt) {
    if (!SCOPES[next]) return;
    scope = next;
    for (const b of scBtns) b.style.background = C[b.dataset.sc === scope ? 24 : 25];
    if (scope !== S[21] && !krAttached && streamer?.enableKorea) streamer.enableKorea().then(extendKorea);
    if (api.bigOpen) { const dm = dimsOf(SCOPES[scope]); big.width = dm.w; big.height = dm.h; bigX = undefined; api.drawBig(st, true); }
  }
  for (const b of scBtns) b.onclick = e => { e.stopPropagation(); setScope(b.dataset.sc); };

  const inp = $(S[4]), chips = $(S[5]), nv = $(S[6]), kk = $(S[7]);
  const ext = (la, lo, nm = S[9]) => [
    `${EU[0]}${(lo * 111319.4908).toFixed(2)},${(Math.log(Math.tan((90 + la) * PI / 360)) * 6378137).toFixed(2)}${EU[1]}`,
    `${EU[2]}${encodeURIComponent(nm)},${la.toFixed(6)},${lo.toFixed(6)}`,
  ];
  const syncExt = st => { if (nv && st) [nv.href, kk.href] = ext(O.lat - st.pos.z / O.kz, O.lon + st.pos.x / O.kx); };
  let searchUI = null;
  if (inp && chips) {
    $(S[8]).onclick = () => api.onSearch?.(inp.value.trim());
    const renderChips = () => {
      chips.replaceChildren();
      const ms = pool.filter(it => mk(it.key, inp.value)).slice(0, 8);
      for (const m of ms) mkEl('button', { type: 'button', textContent: m.label, onclick: () => emit(m.x, m.z, m.label) }, chips);
      return ms;
    };
    inp.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape') api.toggleBig();
      else if (e.key === 'Enter') {
        const q = inp.value.trim(), m = renderChips()[0];
        if (m && !/https?:|naver|kakao|google|@|\d\s*,/i.test(q)) emit(m.x, m.z, m.label); else if (q) api.onSearch?.(q);
      }
    };
    inp.onkeyup = e => e.stopPropagation(); inp.oninput = renderChips;
    inp.onfocus = () => { if (!krAttached && streamer?.enableKorea) streamer.enableKorea().then(extendKorea); };
    searchUI = { inp, renderChips };
  }

  // 목적지 선택 공용 모드(자동 비행, 자동 주행): pickDest(제목) 동안 큰 지도 클릭, 검색 칩, Enter가 순간이동 대신 목적지를 돌려준다.
  let pickRes = null; const hintEl = wrap.querySelector('.hint'), hint0 = hintEl?.innerHTML;
  const emit = (x, z, label = '') => { const r = pickRes; pickRes = null; api.toggleBig(); if (r) r(api.dest = { x, z, label }); else api.onPick?.(x, z); };
  let lastP = 0, lastX = NaN, lastZ = NaN, lastY = NaN, lastCY = NaN, lastM = '', fanG = null, stamp = 0, bigX, bigZ, bigCX, bigCZ;
  const api = {
    dest: null, clearDest() { api.dest = null; },
    pickDest(title) {
      if (api.bigOpen) api.toggleBig();
      return new Promise(r => { pickRes = r; api.toggleBig(); if (hintEl) hintEl.textContent = '🎯 ' + title + ': 지도를 누르거나 장소를 검색하세요 (Esc 취소)'; });
    },
    bigOpen: false, onPick: null, onSearch: null, onExtend: null, pool, ext, mk, extendKorea, syncCommunity, setScope,
    get scope() { return scope; },
    drawMini(st, _cam = null, force = false) {
      curSt = st;
      if (!krAttached && streamer?.korea) extendKorea(streamer.korea);
      if (api.bigOpen) api.drawBig(st, force);
      const now = performance.now(), moved = Ma(st.pos.x - lastX) > .35 || Ma(st.pos.z - lastZ) > .35 || Ma(st.yaw - lastY) > .012 || Ma(st.camYaw - lastCY) > .012 || st.mode !== lastM;
      if (!force && (!moved || now - lastP < 40) && now - lastP < 250) return;
      lastP = now; lastX = st.pos.x; lastZ = st.pos.z; lastY = st.yaw; lastCY = st.camYaw; lastM = st.mode;

      const R = mini.width, hR = R * .5, radM = st.mode === 'fly' ? 680 : st.mode === 'drive' ? 320 : 185, ppm = hR / radM, wx = st.pos.x, wz = st.pos.z;
      // 지도 앱처럼 진행(시선) 방향이 위로 오게 돌리고, 차에서는 앞을 더 보이게 내 위치를 아래로 내린다 (st.miniUp = 북쪽 고정)
      const ang = st.miniUp ? 0 : st.camYaw, oy = !st.miniUp && st.mode === 'drive' ? hR * .32 : 0, rq = radM * (1 + oy / hR), ca = Math.cos(ang), sa = Math.sin(ang);
      const pt = (x, z) => { const dx = (x - wx) * ppm, dz = (z - wz) * ppm; return [hR + dx * ca - dz * sa, hR + oy + dx * sa + dz * ca]; };
      mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = C[0]; mg.fillRect(0, 0, R, R);
      mg.translate(hR, hR + oy); mg.rotate(ang); mg.translate(-hR, -hR);
      const crop = lc => {
        const lx0 = (wx - rq - lc.x0) / lc.step, lz0 = (wz - rq - lc.z0) / lc.step;
        const cx0 = Mx(0, Mf(lx0)), cz0 = Mx(0, Mf(lz0)), cx1 = Mn(lc.cw, Mc((wx + rq - lc.x0) / lc.step)), cz1 = Mn(lc.ch, Mc((wz + rq - lc.z0) / lc.step));
        if (cx1 > cx0 && cz1 > cz0) mg.drawImage(lc.c, cx0, cz0, cx1 - cx0, cz1 - cz0, (cx0 - lx0) * lc.step * ppm, (cz0 - lz0) * lc.step * ppm, (cx1 - cx0) * lc.step * ppm, (cz1 - cz0) * lc.step * ppm);
      };
      if (kovLc && (!inB(wx - rq, wz - rq) || !inB(wx + rq, wz + rq))) crop(kovLc);
      crop(seoulLc);

      const rx0 = wx - rq - 25, rx1 = wx + rq + 25, rz0 = wz - rq - 25, rz1 = wz + rq + 25;
      clsB.forEach(a => { a.length = 0; }); stamp++;
      for (let gx = Mf(rx0 / RC), x1 = Mf(rx1 / RC); gx <= x1; gx++)
        for (let gz = Mf(rz0 / RC), z1 = Mf(rz1 / RC); gz <= z1; gz++)
          for (const id of rGrid.get(gx * 100003 + gz) || []) {
            if (roadSeen[id] === stamp) continue; roadSeen[id] = stamp;
            const rec = roadRecs[id];
            if (rec.x1 < rx0 || rec.x0 > rx1 || rec.z1 < rz0 || rec.z0 > rz1 || (st.mode === 'fly' && rec.c > 3 && rec.c !== 8)) continue;
            clsB[rec.c < 9 ? rec.c : 4].push(rec.r);
          }
      if (!inB(wx, wz) && streamer?.roadWaysAround) {
        for (const w of streamer.roadWaysAround(wx, wz, rq + 35)) {
          if (w.c > 5 || (st.mode === 'fly' && w.c > 3) || !(w.pts?.length > 1)) continue;
          const flat = [w.c, w.w]; for (const [px, pz] of w.pts) flat.push(px, pz); clsB[w.c].push(flat);
        }
      }
      mg.lineCap = mg.lineJoin = 'round';
      const mX = x => hR + (x - wx) * ppm, mZ = z => hR + (z - wz) * ppm;
      for (const c of [8, 4, 3, 2, 1, 0]) {
        const list = clsB[c]; if (!list.length) continue;
        const lw = Mx(1.8, (ROAD_W[c] || 7) * ppm);
        strokeR(mg, list, mX, mZ, c !== 8 ? C[c <= 1 ? 6 : 7] : 0, lw + 2.2, ROAD[c], lw);
      }
      _pL.fill(null); _pS.fill(1e9);
      mg.setTransform(1, 0, 0, 1, 0, 0);
      const lgx = Mf(wx / LC), lgz = Mf(wz / LC), maxLD = rq * .92;
      n3((dx, dz) => {
        for (const id of lGrid.get((lgx + dx) * 100003 + lgz + dz) || []) {
          const rec = labelRecs[id]; if (st.mode !== 'fly' && rec.kind === 'gu') continue;
          const d = Mh(rec.x - wx, rec.z - wz); if (d > maxLD) continue;
          const [qx, qy] = pt(rec.x, rec.z); if (Mh(qx - hR, qy - hR) > hR * .92) continue;
          const sc = d + rec.pri * 45;
          if (sc < _pS[MAX_L - 1]) { let p = MAX_L - 1; while (p > 0 && sc < _pS[p - 1]) { _pS[p] = _pS[p - 1]; _pL[p] = _pL[p - 1]; p--; } _pS[p] = sc; _pL[p] = rec; }
        }
      });
      mg.textAlign = 'center'; mg.textBaseline = 'middle';
      for (let i = 0; i < MAX_L && _pL[i]; i++) {
        const r = _pL[i], lm = r.kind === S[18], [qx, qy] = pt(r.x, r.z);
        txt(mg, r.text, qx, qy, `${lm ? 800 : 700} ${lm ? 20 : 18}${FONT}`, 3.5, C[lm ? 10 : 9], C[lm ? 4 : r.kind === S[19] ? 11 : r.kind === 'peak' ? 12 : 14]);
      }
      mg.save(); mg.translate(hR, hR + oy); mg.rotate(PI - st.yaw + ang);
      mg.fillStyle = C[st.mode === 'drive' ? 21 : st.mode === 'fly' ? 22 : 20]; mg.strokeStyle = '#fff'; mg.lineWidth = 3;
      mg.beginPath(); mg.moveTo(0, -16); mg.lineTo(11, 12); mg.lineTo(0, 6); mg.lineTo(-11, 12); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
      if (!fanG) { fanG = mg.createRadialGradient(0, 0, 0, 0, 0, 120); fanG.addColorStop(0, S[10]); fanG.addColorStop(1, S[11]); }
      mg.save(); mg.translate(hR, hR + oy); mg.rotate(ang - st.camYaw);
      mg.fillStyle = fanG; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -PI / 2 - .5, -PI / 2 + .5); mg.closePath(); mg.fill(); mg.restore();
      const ds = api.dest; if (ds) { let [dx, dz] = pt(ds.x, ds.z); dx -= hR; dz -= hR; const dl = Mh(dx, dz), lim = hR - 14; if (dl > lim) { dx *= lim / dl; dz *= lim / dl; } dot(mg, hR + dx, hR + dz, 9); }
      mg.fillStyle = C[23]; mg.font = 'bold 24' + FONT; mg.fillText('N', hR + (hR - 20) * sa, hR - (hR - 20) * ca);
    },
    toggleBig(st = curSt) {
      if (st) curSt = st;
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (!api.bigOpen) { if (hintEl) hintEl.innerHTML = hint0; if (pickRes) { const r = pickRes; pickRes = null; r(null); } }
      if (api.bigOpen) {
        syncCommunity();
        D.pointerLockElement && D.exitPointerLock();
        if (curSt && !inB(curSt.pos.x, curSt.pos.z) && scope === S[21]) setScope(inBox(METRO_B, curSt.pos.x, curSt.pos.z) ? S[22] : S[23], curSt);
        else { const dm = dimsOf(SCOPES[scope]); big.width = dm.w; big.height = dm.h; bigX = undefined; if (curSt) { syncExt(curSt); api.drawBig(curSt, true); } }
        if (searchUI) { searchUI.inp.value = ''; searchUI.renderChips(); }
      }
    },
    drawBig(st = curSt, force = false) {
      if (st) {
        curSt = st; const { x, z } = st.pos, { x: cx, z: cz } = st.car.pos;
        if (!force && x === bigX && z === bigZ && cx === bigCX && cz === bigCZ) return;
        bigX = x; bigZ = z; bigCX = cx; bigCZ = cz; syncExt(st);
      } else bigX = undefined;
      const base = ensureBigBase(scope);
      if (big.width !== base.w || big.height !== base.h) { big.width = base.w; big.height = base.h; }
      bg.drawImage(base.cv, 0, 0);
      if (!st) return;
      const X = x => (x - base.b.x0) * base.s, Z = z => (z - base.b.z0) * base.s;
      for (const [col, r, p] of [[C[20], scope === S[23] ? 10 : 15, st.pos], [C[21], scope === S[23] ? 6 : 9, st.car.pos]]) {
        bg.fillStyle = col; bg.strokeStyle = '#fff'; bg.lineWidth = 4; bg.beginPath(); bg.arc(X(p.x), Z(p.z), r, 0, 7); bg.fill(); bg.stroke();
      }
      if (api.dest) dot(bg, X(api.dest.x), Z(api.dest.z), scope === S[23] ? 8 : 13);
    },
  };
  wrap.querySelector('.map-x').onclick = () => api.bigOpen && api.toggleBig();
  big.onclick = e => {
    const r = big.getBoundingClientRect(), dm = dimsOf(SCOPES[scope]);
    emit((e.clientX - r.left) / r.width * dm.w / dm.s + dm.b.x0, (e.clientY - r.top) / r.height * dm.h / dm.s + dm.b.z0);
  };
  function dot(g, x, y, r) { g.fillStyle = '#ef4444'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .35, 0, 7); g.fill(); }
  big.addEventListener('wheel', e => {
    if (!api.bigOpen) return;
    e.preventDefault();
    const next = ORDER[Mn(2, Mx(0, ORDER.indexOf(scope) + (e.deltaY > 0 ? 1 : -1)))];
    if (next !== scope) setScope(next);
  }, { passive: false });
  return api;
}
