// The country map lives outside the bundle. A failed download is asked for again under another address, because browsers remember it.
let regionalModule, regionalTries = 0;
const loadRegional = () => regionalModule ||= import(/* @vite-ignore */ new URL('app-ext/regional-atlas.js' + (regionalTries++ ? '?again=' + regionalTries : ''), document.baseURI).href)
  .catch(e => { regionalModule = null; throw e; });
import { paintSeoul } from './seoul-atlas.js';
// 미니맵, 다중 스케일 큰 지도 ([서울, 수도권, 전국] + Zero-Hitch 지형 크롭 + 실시간 스트리밍 도로/라벨 + 초성 검색)
import { makeMiniBase } from './map-base.js';
import { placePin, drawNames, reserveTurns } from './map-pins.js';
import { assetUrl, bounds, coverAt, getTerrainOverview, KOREA_WORLD_BOUNDS, mkCv, mkEl, n3 } from './streamer.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_HERO_LANDMARKS } from './districts.js';

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI } = Math;
const $ = id => document.getElementById(id), D = document;
const DEG = PI / 180;
/** 위도별 경도 축척 비율 (서울 기준 37.5665N 대비 제주 33.3N 약 1.054, 강원 38.5N 약 0.987) */
export const latLonScale = (originLat, lat) => {
  const o = Number.isFinite(originLat) ? originLat : 37.5665, a = Number.isFinite(lat) ? Mn(85, Mx(-85, lat)) : o;
  return Math.cos(a * DEG) / Mx(0.05, Math.cos(o * DEG));
};
export const safeMercator = (la, lo) => {
  const cLa = Number.isFinite(la) ? Mn(85, Mx(-85, la)) : 37.5665, cLo = Number.isFinite(lo) ? Mn(180, Mx(-180, lo)) : 126.978;
  return [cLo * 111319.4908, Math.log(Math.tan((90 + cLa) * PI / 360)) * 6378137, cLa, cLo];
};

export function makeMap(manifest, streamer = null, cfg) {
  const { cov: COV, cho: CHO, c: C, ext: EU, mb: METRO_B, ord: ORDER, font: FONT, pri: PRI, kc: KC, ico: ICO, kIco: KICO, kKind: KKIND, s: S } = cfg;
  const mk = (t, q) => !(q = (q || '').toLowerCase().replace(/\s+/g, '')) ||
    (t = (t || '').toLowerCase().replace(/\s+/g, '')).includes(q) ||
    /[ㄱ-ㅎ]/.test(q) && t.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]).includes(q);

  const B = bounds(), SCOPES = { [S[21]]: B, [S[22]]: METRO_B, [S[23]]: KOREA_WORLD_BOUNDS };
  let scope = S[21], curSt = null, kovLc = null, krAttached = false, krRoads = [], krPlaces = [], krRegions = [];
  const bigBases = new Map();

  const dimsOf = (b, pixels = 1520) => {
    const sx = Mx(1, b.x1 - b.x0), sz = Mx(1, b.z1 - b.z0), s = Mn(.4, pixels / Mx(sx, sz)), w = Mx(64, Mc(sx * s)), h = Mx(64, Mc(sz * s));
    return { b, s, w, h, px: Mx(.45, w / 3600) };
  };
  // Only the full map needs a lighter fallback while its terrain loads.
  const light = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const dark = light.map(([r,g,b]) => {
    return b > g ? [35,84,123] : g > r ? [31,63,60] : [28,43,62];
  });
  const mkCov = (ov, fb, rgb = dark) => {
    const use = !!(ov?.cover && (ov.n > 0 || ov.nx > 0 && ov.nz > 0) && ov.cell > 0);
    const x0 = use ? ov.x0 : fb.x0, z0 = use ? ov.z0 : fb.z0, step = use ? ov.cell : Mx(20, Mr(Mx(fb.x1 - fb.x0, fb.z1 - fb.z0) / 480));
    const cw = use ? ov.n || ov.nx : Mx(1, Mc((fb.x1 - fb.x0) / step)), ch = use ? ov.n || ov.nz : Mx(1, Mc((fb.z1 - fb.z0) / step));
    const [c, lg] = mkCv(cw, ch), img = lg.createImageData(cw, ch), d = img.data;
    for (let j = 0, q = 0; j < ch; j++) for (let i = 0; i < cw; i++, q++) {
      const col = rgb[use ? ov.cover[q] : coverAt(x0 + i * step, z0 + j * step)] || rgb[0], k = q * 4;
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
    // coverAt rounds to a sample. The texel centre, not its top left,
    // belongs on the corresponding point of the world grid.
    return { c, x0:x0-step/2, z0:z0-step/2, step, cw, ch };
  };

  function overviewCover(ov, fb) {
    let day;
    return { ...mkCov(ov, fb), get day() { return day ??= mkCov(ov, fb, light).c; } };
  }
  const seoulLc = overviewCover(getTerrainOverview?.(), B);
  const inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1, inB = (x, z) => inBox(B, x, z);
  const scopeAt = (x, z) => inB(x, z) ? S[21] : inBox(METRO_B, x, z) ? S[22] : S[23];
  let roads = manifest.mapRoads || [];
  const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const merged = [], seenD = new Set();
  const places = (manifest.places || []).map(p => p.center ? { ...p, ...p.center } : p);
  for (const p of places) { merged.push(p); if (p.kind === 'place') seenD.add(p.name); }
  for (const d of SEOUL_DONGS || []) if (!seenD.has(d.name)) {
    const [x, z] = toXZ(d.lat, d.lon);
    if (inB(x, z)) { seenD.add(d.name); merged.push({ name: d.name, kind: 'place', x, z, lat: d.lat, lon: d.lon }); }
  }
  const lmPins = (SEOUL_HERO_LANDMARKS || []).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { name: l.name, gu: l.gu || '', x, z, kind: S[18] }; });

  const LC = 2e3, lGrid = new Map(), labelRecs = [], pool = [], poolSeen = new Set();
  const pushG = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
  const base = makeMiniBase(streamer,cfg,mkCov,inB,()=>{lastP=0;});
  base.index(roads,0);
  const addLbl = (x, z, text, kind, pri) => { const id = labelRecs.length; labelRecs.push({ x, z, text, kind, pri }); pushG(lGrid, Mf(x / LC) * 100003 + Mf(z / LC), id); };
  const addPool = (label, key, n, s, c, x, z, en) => { if (!poolSeen.has(n)) { poolSeen.add(n); pool.push({ label, key, n, s, c, x, z, en }); } };
  const pTxt = p => p.kind === S[19] ? p.name + '역' : p.kind === 'peak' ? S[16] + p.name : p.name;
  for (const l of lmPins) if (inB(l.x, l.z)) {
    addLbl(l.x, l.z, S[17] + l.name, S[18], 0);
    addPool(S[17] + l.name, `${l.name} ${l.gu}`, l.name, l.gu, 'l', l.x, l.z);
  }
  function addPlace(p) {
    if (p.kind !== 'place' || /동$/.test(p.name)) addLbl(p.x, p.z, pTxt(p), p.kind, PRI[p.kind] ?? 5);
    if (p.kind !== 'gu') {
      const c = KC[p.kind] || 'a', n = c === 's' ? p.name.replace(/역?$/, '역') : p.name;
      addPool((ICO[c] || S[13]) + n, n, n, p.gu || '서울', c, p.x, p.z);
    }
  }
  merged.forEach(addPlace);
  for (const d of SEOUL_DISTRICTS || []) { const [x, z] = toXZ(d.lat, d.lon); if (inB(x, z)) addPool(S[14] + d.name, d.name, d.name, d.en || '서울', 'a', x, z); }

  const MAX_L = 6, _pL = Array(MAX_L).fill(null), _pS = new Float32Array(MAX_L);
  // 14차: 미니맵 캔버스를 불투명(alpha:false)으로 두면 Chrome 합성기가 원 안 정사각형을 '가림' 영역으로 보고, 일부 GPU 경로(ANGLE)에서 y가 뒤집혀 화면 오른쪽 위 3D 화면을 검게 지웠다
  const mini = $(S[0]), mg = mini.getContext('2d'), big = $(S[1]), bg = big.getContext('2d'), wrap = $(S[2]);
  const enC = new Map();
  const placeText = t => {
    const I = globalThis.window?.__i18n;
    if (!I?.on || !/[가-힣]/.test(t)) return t;
    if (!enC.has(t)) enC.set(t, I.place(t));
    return enC.get(t);
  };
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

  let overview, pins, reading, regional, regionalBase, catalogue;
  function redrawRegion() {
    if(regionalBase) regionalBase.cv.width=0;
    regionalBase=null;
    if(api.bigOpen && regional?.active) api.drawBig(curSt,true);
  }
  function refresh() {
    regionalBase=null;
    bigBases.delete(S[22]); bigBases.delete(S[23]);
    api.onExtend?.();
    if (api.bigOpen) { api.drawBig(curSt, true); if (inp?.value) renderChips(); }
  }
  function indexNames(places, regions) {
    for (const p of places) {
      addPool((KICO[p.kind] || S[13]) + p.name, `${p.name} ${p.sub} ${p.en || ''}`, p.name, p.sub, p.kind, p.x, p.z, p.en);
      addLbl(p.x, p.z, (p.kind === 'p' ? S[16] : p.kind === 'l' ? S[17] : '') + p.name.split(',')[0].trim(), KKIND[p.kind] || 'place', p.kind === 'l' ? 1 : 2);
    }
    for (const r of regions) {
      const full = r.countryCode === 'KP' ? r.sigungu : `${r.sido} ${r.sigungu}`;
      addPool(S[15] + full, full + (r.en ? ' '+r.en : ''), full, r.sido, 'a', r.x, r.z, r.en);
      addLbl(r.x, r.z, r.sigungu, 'place', 3);
    }
    krPlaces.push(...places);
    krRegions.push(...regions);
  }
  // The country view and text searches can offer jumps without activating
  // the other world. This small directory only contains names and an outline.
  function destinations(q) {
    if (pins || !streamer) return reading;
    if (q != null && (q.length < 2 || /[0-9]{3}|https?:/i.test(q) || poolSeen.has(q))) return;
    return reading ||= fetch('data/peninsula.json').then(r => r.json()).then(d => {
      function at(a,o) { const [x,z]=toXZ(a,o); return {x,z,countryCode:'KP'}; }
      pins = d.outline;
      const places=d.places.map(([name,en,a,o,kind,city]) => ({ ...at(a,o), name, en, kind, sub: city ? '북한 '+city : '북한' }));
      indexNames(places,d.cities.map(([sigungu,en,a,o]) => ({ ...at(a,o), sigungu, en, sido:'북한' })));
      refresh();
      return places;
    }).catch(() => { reading = null; });
  }
  function extendKorea(kr) {
    syncCommunity();
    if (!kr || (krAttached && overview === kr.kov)) return false;
    if (kr.kov) kovLc = overviewCover(overview = kr.kov, KOREA_WORLD_BOUNDS);
    if (kr.atlas && !krAttached) {
      catalogue=kr.atlas;
      krAttached = true;
      krRoads = kr.atlas.roads || [];
      base.index(krRoads,1);
      indexNames(kr.places || [], kr.regions || []);
    }
    if (kr.north) destinations();
    refresh();
    return krAttached;
  }

  // Night atlas shared by the full map and search.
  const atlas = ['#1b2a3e','#245579','#172337','#172337','#ffc961','#61819b','#122035','#17273a','#6e8ca7','#091728','#0b182b','#b7dfff','#bfe3c6','#92acc2','#cedff1','#ffe195','#ffda83','#bfdbfe','#bbf7d0','#c3d6e8'];
  const streets = ['#698ba6','#567790','#475f78','#39516b','#30445b','#30445b','#30445b','#30445b','#4982ac'];
  // Keep clicks tied to the visible image even while newly streamed stations
  // invalidate the cached base for the next draw.
  let displayed;
  const markers = [];
  // The large Seoul map is painted once, straight onto the visible canvas. Everything that moves goes on
  // a second canvas that covers only the part on screen, so no copy of the whole map is kept (54 MB on a phone).
  let pen = bg, top, seen;
  function cover(base) {
    const view = big.parentElement, k = base.w / (big.clientWidth || base.w);
    if (!top) {
      top = mkEl('canvas', {});
      top.style.cssText = 'position:absolute;pointer-events:none;margin:0;max-width:none;max-height:none';
      big.after(top);
      view.addEventListener('scroll', () => {
        if (!seen || !curSt?.pos) return;
        const [l,t,r,b] = part(displayed,0);
        if (l < seen[0] || t < seen[1] || r > seen[2] || b > seen[3]) drawMarks(displayed,curSt);
      }, { passive: true });
    }
    seen = part(base,.25);
    const [l,t,r,b] = seen, w = Mx(1,r-l), h = Mx(1,b-t);
    top.width = w; top.height = h;
    top.style.display = 'block';
    top.style.left = big.offsetLeft + l/k + 'px'; top.style.top = big.offsetTop + t/k + 'px';
    top.style.width = w/k + 'px'; top.style.height = h/k + 'px';
    pen = top.getContext('2d');
    pen.translate(-l,-t);
  }
  // The visible part of the map in its own pixels, with a margin in screens.
  function part({w,h}, margin) {
    const view = big.parentElement, k = w / (big.clientWidth || w);
    const cut = (from,size,all) => [Mx(0,Math.floor((from-size*margin)*k)),Mn(all,Math.ceil((from+size*(1+margin))*k))];
    const [l,r] = cut(view.scrollLeft-big.offsetLeft,view.clientWidth,w), [t,b] = cut(view.scrollTop-big.offsetTop,view.clientHeight,h);
    return [l,t,r,b];
  }
  function uncover() {
    seen = null; pen = bg;
    if (top) { top.width = top.height = 1; top.style.display = 'none'; }
  }
  function marker(x, y, r, color, here) {
    markers.push({ x, y, r, here });
    if (!here) return dot(pen,x,y,r,color);
    pen.save();
    pen.translate(x,y);
    pen.rotate(PI - (curSt.yaw || 0));
    pen.lineJoin = 'round';
    pen.beginPath();
    pen.moveTo(0,-1.8*r);
    pen.lineTo(1.32*r,1.4*r);
    pen.lineTo(0,.73*r);
    pen.lineTo(-1.32*r,1.4*r);
    pen.closePath();
    pen.fillStyle = '#fff';
    pen.strokeStyle = '#172840';
    pen.lineWidth = .42*r;
    pen.shadowColor = '#17284070';
    pen.shadowBlur = r*.75;
    pen.stroke();
    pen.fill();
    pen.restore();
  }
  function drawMarks(base, st, list = goals()) {
    markers.length = 0;
    if (base.cv !== big) uncover();
    if (!st) return base.cv === big && uncover();
    if (base.cv === big) cover(base);
    const X = x => (x - base.b.x0) * base.s, Z = z => (z - base.b.z0) * base.s;
    for (const f of window.__mapLayers || []) try { f(pen, X, Z, scope); } catch {} // 번들 밖 층 (public/god/ripple.js 마음의 빛)
    for (const [col, r, p] of [[C[21], 6, st.car?.pos], ['#519dff', 8, st.pos]]) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      marker(X(p.x), Z(p.z), r * base.scale, col, p === st.pos);
    }
    // Concentric markers keep both colours when two goals share a street.
    const dots = [], size = scope === S[23] ? 8 : 13;
    for (const [g,color] of list) {
      const x = X(g.x), y = Z(g.z);
      const close = dots.find(p=>Mh(x-p.x,y-p.y)<size*1.65);
      if (close) close.colors.push(color);
      else dots.push({ x,y,colors:[color] });
    }
    for (const {x,y,colors} of dots) {
      for (let i=colors.length-1;i>=0;i--) marker(x,y,size*(1+i*.72),colors[i]);
    }
  }
  let terrain, transit, seoulStops, annotations, loading, disposed, atlasRoads;
  function loadAtlas() {
    if (loading || disposed || typeof Image === 'undefined' || (terrain && transit && annotations)) return;
    const img = new Image();
    img.src = 'data/seoul-atlas.webp';
    loading = Promise.allSettled([
      img.decode().then(() => { terrain = img; }),
      fetch('data/seoul-labels.json').then(r => r.json()).then(data => {
        if (Array.isArray(data)) annotations = data;
      }),
      fetch('data/subway-stations.json').then(r => r.json()).then(data => {
        if (data.stations && data.lines) {
          transit = data;
          seoulStops = data.stations.map(p => [p.name.replace(/역?$/,'역'),...toXZ(p.lat,p.lon),data.lines[p.lines[0]]?.color]);
        }
      })
    ]).then(() => {
      loading = null;
      if (disposed) return;
      bigBases.delete(S[21]);
      if (api.bigOpen && scope === S[21]) api.drawBig(curSt,true);
      else redrawRegion();
    });
  }
  function ensureBigBase(sc) {
    const C = atlas, ROAD = streets;
    const hit = bigBases.get(sc), en = !!globalThis.window?.__i18n?.on;
    const pixels = sc === S[21] ? Mn(4096, Mx(1520, Mr(big.clientWidth * Mn(1.5, window.devicePixelRatio || 1)))) : 1520;
    const dm = hit || dimsOf(SCOPES[sc], pixels), { b: MB, s: scS, w: W, h: H } = dm;
    if (hit?.en === en) return hit;
    if (hit) hit.cv.width = 0;
    const X = x => (x - MB.x0) * scS, Z = z => (z - MB.z0) * scS, isKr = sc === S[23], isSe = sc === S[21];
    const own = isSe && W > 1520 && api.bigOpen && scope === sc;
    const [cv, g] = own ? [big, bg] : mkCv(W, H, { alpha: false });
    if (own) { big.width = W; big.height = H; }
    g.fillStyle = C[isSe ? 0 : 1]; g.fillRect(0, 0, W, H);
    const drawLc = lc => g.drawImage(lc.c, 0, 0, lc.cw, lc.ch, X(lc.x0), Z(lc.z0), lc.cw * lc.step * scS, lc.ch * lc.step * scS);
    if (isSe) {
      const scale = W / (big.clientWidth || W);
      const { cell, x0, z0 } = manifest.grid || {};
      g.fillStyle = '#f8f7f3';
      g.fillRect(0,0,W,H);
      if (terrain && cell) {
        g.drawImage(terrain,X(x0-cell/2),Z(z0-cell/2),terrain.width*cell*scS,terrain.height*cell*scS);
      } else {
        const lc = seoulLc;
        g.drawImage(lc.day,X(lc.x0),Z(lc.z0),lc.cw*lc.step*scS,lc.ch*lc.step*scS);
      }
      const placed = paintSeoul(g, { X,Z,scale,s:scS,roads:atlasRoads || roads,places:merged,landmarks:lmPins,
        buildings:manifest.namedBuildings || [],font:FONT,translate:placeText,transit,toXZ,annotations,player:curSt?.pos });
      const entry = { ...dm, cv, en, placed, scale, viewW:big.clientWidth, viewH:big.clientHeight };
      bigBases.set(sc,entry);
      return entry;
    }
    if (kovLc) drawLc(kovLc);
    const routes = streamer?.korea?.north?.routes;
    if (isKr && !routes && pins && typeof Path2D === 'function') {
      g.save();
      const [x,z] = toXZ(43.25,124);
      g.translate(X(x),Z(z)); g.scale(scS*O.kx/80.9017,scS*O.kz/100);
      g.fillStyle = "#1f3f3c"; g.fill(new Path2D(pins));
      g.restore();
    }
    const network = routes ? krRoads.concat(routes) : krRoads;
    drawLc(seoulLc);
    g.lineCap = 'butt'; g.lineJoin = 'bevel';
    if (network.length)
      for (const c of isKr ? [1, 0] : [2, 1, 0]) {
        const lw = c === 0 ? (isKr ? 1.8 : 2.6) : c === 1 ? (isKr ? 1.15 : 1.8) : 1.2;
        strokeR(g, network.filter(r => r[0] === c && r.length >= 6), X, Z, C[c ? 3 : 2], lw + .9, C[c ? 5 : 4], lw);
      }
    if (!isKr) {
      // Bucket each road just once. The half-pixel width is already exact.
      const widths = [];
      for (const r of roads) if (r.length >= 6 && r[0] <= 2)
        pushG(widths[r[0]] ??= new Map(), Mx(.65, Mr(r[1] * scS * 2) / 2), r);
      for (const c of [2, 1, 0])
        for (const [lw, list] of widths[c] || []) strokeR(g, list, X, Z, C[c <= 1 ? 6 : 7], lw + 1, ROAD[c], lw);
    }
    if (manifest.boundary?.length >= 4) {
      g.strokeStyle = C[8]; g.lineWidth = Mx(1.5, (isKr ? 2.2 : 3) * dm.px); g.setLineDash(isKr ? [] : [8, 5]); g.beginPath();
      for (let i = 0; i < manifest.boundary.length; i += 2) i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
      g.closePath(); g.stroke(); g.setLineDash([]);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // 실제 표시 크기로 글자 폭과 여백을 계산한다. 바탕 지도에 한 번만 그린다.
    const placed = [], scale = Mx(1, W / (big.clientWidth || W), H / (big.clientHeight || H));
    const tryL = (tx, tz, t, col, bgC, sz, b = 800) => {
      const size = Mr(sz * scale), font = `${b} ${size}${FONT}`;
      t = placeText(t);
      g.font = font;
      const w = g.measureText(t).width / 2 + 5 * scale, h = size / 2 + 4 * scale;
      if (tx < w || tx > W - w || tz < h || tz > H - h ||
          placed.some(q => Ma(q.x - tx) < q.w + w && Ma(q.y - tz) < q.h + h)) return;
      placed.push({ x: tx, y: tz, w, h, label: t });
      txt(g, t, tx, tz, font, 3 * scale, bgC, col);
    };
    {
      tryL(X(0), Z(0), S[12], C[15], C[10], isKr ? 14 : 16, 900);
      const py = krRegions.find(r => r.countryCode === 'KP');
      if (py && inBox(MB, py.x, py.z)) tryL(X(py.x), Z(py.z), py.sigungu, C[15], C[10], 13, 900);
      for (const p of krPlaces) if (inBox(MB, p.x, p.z))
        tryL(X(p.x), Z(p.z), (p.kind === 'l' ? S[17] : p.kind === 'p' ? S[16] : '') + p.name.split(',')[0].trim(), C[{ l: 16, s: 17, p: 18 }[p.kind] || 5], C[10], isKr ? 11 : 12);
      for (const r of krRegions) if (inBox(MB, r.x, r.z))
        tryL(X(r.x), Z(r.z), isKr ? r.sigungu.split(' ')[0] : r.sigungu, C[19], C[9], isKr ? 10.5 : 11.5, 700);
    }
    const entry = { ...dm, cv, en, placed, scale, viewW: big.clientWidth, viewH: big.clientHeight }; bigBases.set(sc, entry); return entry;
  }

  function regionalMap() {
    const en=!!window.__i18n?.on;
    if(regionalBase?.en===en) return regionalBase;
    const dm=regional.view(), {w,h,b,s}=dm, [cv,g]=mkCv(w,h,{alpha:false});
    const X=x=>(x-b.x0)*s,Z=z=>(z-b.z0)*s;
    g.fillStyle='#a8d2f4';g.fillRect(0,0,w,h);
    if(kovLc && (!regional.hasGround || streamer?.korea?.north?.routes)) {
      const lc=kovLc;
      g.save();
      if(regional.hasGround) {
        g.beginPath();g.rect(0,0,w,Math.max(0,Z(-119000)));g.clip();
      }
      g.drawImage(lc.day,X(lc.x0),Z(lc.z0),lc.cw*lc.step*s,lc.ch*lc.step*s);
      g.restore();
    }
    if(pins && b.z0<0 && !streamer?.korea?.north?.routes) {
      const [x,z]=toXZ(43.25,124);
      g.save();
      g.translate(X(x),Z(z));g.scale(s*O.kx/80.9017,s*O.kz/100);
      g.fillStyle='#daebc8';g.fill(new Path2D(pins));g.restore();
    }
    if(s/dm.scale>.009 && b.x1>=B.x0 && b.x0<=B.x1 && b.z1>=B.z0 && b.z0<=B.z1 &&
       !terrain && !regional.requestedSeoul) {
      regional.requestedSeoul=true;
      loadAtlas();
    }
    const north=streamer?.korea?.north?.routes;
    const placed=regional.paint(g,dm,{
      atlas:catalogue,regions:krRegions,places:krPlaces,heroes:lmPins,seoulStops,districts:merged,
      network:north?krRoads.concat(north):krRoads,translate:placeText,font:FONT,player:curSt?.pos,
      seoul(ctx,x,z,ppm) {
        if(b.x1<B.x0 || b.x0>B.x1 || b.z1<B.z0 || b.z0>B.z1) return;
        if(!terrain) return;
        const {cell,x0,z0}=manifest.grid;
        ctx.drawImage(terrain,x(x0-cell/2),z(z0-cell/2),terrain.width*cell*ppm,terrain.height*cell*ppm);
      }
    });
    return regionalBase={...dm,cv,en,placed,viewW:big.clientWidth,viewH:big.clientHeight};
  }
  const scBtns = [...D.querySelectorAll(S[3])];
  function setScope(next, st = curSt, locate = false) {
    if (!SCOPES[next]) return;
    scope = next;
    if (scope === S[23]) destinations();
    for (const b of scBtns) b.setAttribute('aria-pressed', b.dataset.sc === scope);
    if (scope !== S[21]) loadKorea();
    if (api.bigOpen) {
      if (scope === S[21]) loadAtlas();
      if (renderChips && !inp.value.trim() && chipScope !== scope) renderChips();
      // Put the complete dialog on screen before the first canvas draw.
      if (!wrap.open) wrap.showModal();
      const wide=scope!==S[21];
      big.parentElement.classList.toggle('regional',wide);
      regionalBase=null;
      if(wide) {
        if(!regional) {
          loadRegional().then(m=>{
            if(disposed) return;
            regional ||= m.regionalAtlas(big,assetUrl,redrawRegion,
              ()=>new Worker(new URL('./regional-worker.js',import.meta.url),{type:'module'}));
            if(api.bigOpen && scope===next) setScope(next,st,locate);
          }).catch(e=>console.warn('Country map',e));
          return;
        }
        big.style.width='100%';
        big.style.height='100%';
        big.style.touchAction='none';
        big.parentElement.scrollTop=big.parentElement.scrollLeft=0;
        regional.reset(SCOPES[scope],scope===S[23],st?.mode==='drive'?st.car.pos:st?.pos,locate);
        api.drawBig(st,true);
        return;
      }
      regional?.stop();
      big.style.height='';
      big.style.touchAction='';
      const dm = dimsOf(SCOPES[scope]);
      if (bigBases.get(scope)?.cv !== big && (big.width !== dm.w || big.height !== dm.h)) { big.width = dm.w; big.height = dm.h; }
      window.__game?.screens?.centerMap();
      api.drawBig(st, true);
    }
  }
  function loadKorea() {
    if (!krAttached && streamer?.enableKorea) streamer.enableKorea().then(extendKorea);
  }
  for (const b of scBtns) b.onclick = () => setScope(b.dataset.sc);

  const inp = $(S[4]), chips = $(S[5]), nv = $(S[6]), kk = $(S[7]);
  const ext = (la, lo, nm = S[9]) => {
    const [mx, my, cLa, cLo] = safeMercator(la, lo);
    return [`${EU[0]}${mx.toFixed(2)},${my.toFixed(2)}${EU[1]}`, `${EU[2]}${encodeURIComponent(nm)},${cLa.toFixed(6)},${cLo.toFixed(6)}`];
  };
  let renderChips, chipScope;
  if (inp && chips) {
    inp.form.onsubmit = e => { e.preventDefault(); api.searchPlaces(inp.value.trim()); };
    let revision = 0;
    renderChips = async () => {
      const q = inp.value.trim(), id = ++revision;
      chips.replaceChildren();
      const show = (label, x, z, row) => mkEl('button', { type: 'button', textContent: label, onclick: () => emit(x, z, label, row) }, chips);
      chipScope = q ? null : scope;
      if (!q) {
        if (scope === S[21]) return pool.slice(0, 8).forEach(m => show(m.n, m.x, m.z));
        // Use the same places and coordinates as search, without loading it.
        for (const [name, x, z] of api.regionSpots)
          if (inBox(METRO_B, x, z) === (scope === S[22])) show(name, x, z);
        return;
      }
      const rows = await api.suggest(q);
      if (revision === id && api.bigOpen) for (const row of rows.slice(0, 8)) show(row[0], row[3], row[4], row);
    };
    inp.oninput = () => { destinations(inp.value.trim()); renderChips(); };
    inp.onfocus = loadKorea;
  }

  // 목적지 선택 공용 모드(자동 비행, 자동 주행): pickDest(제목) 동안 큰 지도 클릭, 검색 칩, Enter가 순간이동 대신 목적지를 돌려준다.
  let pickRes = null;
  const emit = (x, z, label = '', row) => {
    if (!api.bigOpen || !Number.isFinite(x + z)) return;
    if (!pickRes) return api.onPick?.(x, z, label, row);
    const resolve = pickRes;
    pickRes = null; api.toggleBig();
    resolve(api.dest = { x, z, label });
  };
  let bigGoals, bigYaw;
  const goals = () => [[api.mission?.(),'#f59e0b'],[api.phoneGoal,'#2563eb'],[api.dest===api.phoneGoal?null:api.dest,'#e73545']]
    .filter(([g])=>g && Number.isFinite(g.x+g.z));
  let lastP = 0, lastX = NaN, lastZ = NaN, lastY = NaN, lastCY = NaN, lastM = '', fanG = null, lastUp, bigX, bigZ, bigCX, bigCZ;
  const api = {
    // Same projection as big.onclick, in both directions.
    atlas(x,z) { return ensureBigBase(scopeAt(x,z)); },
    get regional(){return regional?.active;},
    zoomRegion(step){regional?.zoom(step);},
    centerRegion(x,z){if(regional?.active) regional.center(x,z);},
    locate(st = curSt, focus = true) {
      const p = st?.mode === 'drive' ? st.car.pos : st?.pos;
      setScope(p && !inBox(SCOPES[scope], p.x, p.z) ? scopeAt(p.x, p.z) : scope, st, focus);
    },
    mapPoint(x,z) {
      const {b,s,w,h} = regional?.active ? regional.view() : dimsOf(SCOPES[scope]);
      return [(x-b.x0)*s/w,(z-b.z0)*s/h];
    },
    phoneGoal: null,
    dest: null, clearDest() { api.dest = null; },
    searchPlaces(q) {
      // 지도를 닫기 전에 목적지 선택을 검색창으로 넘긴다.
      const resolve = pickRes;
      pickRes = null;
      if (api.bigOpen) api.toggleBig();
      api.onSearch?.(q, resolve ? dest => {
        if (dest) api.dest = dest;
        resolve(dest);
      } : null);
    },
    pickDest(title) {
      if (api.bigOpen) api.toggleBig();
      $('map-purpose').textContent = title;
      return new Promise(r => { pickRes = r; api.toggleBig(); });
    },
    bigOpen: false, onPick: null, onSearch: null, onExtend: null, pool, ext, mk, extendKorea, destinations, syncCommunity, setScope,
    places, regionSpots: [],
    addStation(p) {
      if(!inB(p.x,p.z))return;
      merged.push(p); addPlace(p);
      bigBases.delete(S[21]);
    },
    addRoadLinks(links, streets = []) {
      if ((!links.length && !streets.length) || roads !== manifest.mapRoads) return;
      // Traffic loads after the minimap. Share its tunnel and ramp geometry
      // without appending it a second time to the original manifest.
      roads = roads.concat(links);
      atlasRoads = roads.concat(streets);
      base.index(links,2);
      bigBases.delete(S[21]); bigBases.delete(S[22]);
      if (api.bigOpen) api.drawBig(curSt, true);
    },
    get scope() { return scope; },
    drawMini(st, _cam = null, force = false) {
      if (!st?.pos || !Number.isFinite(st.pos.x) || !Number.isFinite(st.pos.z)) return false;
      curSt = st;
      if (streamer?.korea && (!krAttached || overview !== streamer.korea.kov)) extendKorea(streamer.korea);
      if (api.bigOpen) return api.drawBig(st, force);
      const R = mini?.width || 0;
      if (R <= 0 || !mg) return false;
      const yaw = Number.isFinite(st.yaw) ? st.yaw : 0, camYaw = Number.isFinite(st.camYaw) ? st.camYaw : 0;
      const now = performance.now(), moved = Ma(st.pos.x - lastX) > .35 || Ma(st.pos.z - lastZ) > .35 || Ma(yaw - lastY) > .012 || Ma(camYaw - lastCY) > .012 || st.mode !== lastM || st.miniUp !== lastUp;
      if (!force && (!moved || now - lastP < 40) && now - lastP < 250) return false;
      lastP = now; lastX = st.pos.x; lastZ = st.pos.z; lastY = yaw; lastCY = camYaw; lastM = st.mode; lastUp = st.miniUp;
      // Floor plan of the room or station. False keeps the outdoor pin overlays away.
      if (window.__indoorMap?.(mg, R, st)) return false;

      const hR = R * .5, radM = st.mode === 'fly' || st.metro ? 680 : st.mode === 'drive' ? 320 : 185, ppm = hR / radM, wx = st.pos.x, wz = st.pos.z;
      // 지도 앱처럼 진행(시선) 방향이 위로 오게 돌리고, 차에서는 앞을 더 보이게 내 위치를 아래로 내린다 (st.miniUp = 북쪽 고정)
      const ang = st.miniUp ? 0 : camYaw, oy = !st.miniUp && st.mode === 'drive' ? hR * .32 : 0, rq = radM * (1 + oy / hR), ca = Math.cos(ang), sa = Math.sin(ang);
      const pt = (x, z) => { const dx = (x - wx) * ppm, dz = (z - wz) * ppm; return [hR + dx * ca - dz * sa, hR + oy + dx * sa + dz * ca]; };
      mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#253746'; mg.fillRect(0, 0, R, R);
      mg.translate(hR,hR+oy); mg.rotate(ang);
      base.paint(mg,wx,wz,ppm,rq,st.mode==='fly',kovLc,seoulLc);
      _pL.fill(null); _pS.fill(1e9);
      mg.setTransform(1, 0, 0, 1, 0, 0);
      const lgx = Mf(wx / LC), lgz = Mf(wz / LC), maxLD = rq * .92;
      n3((dx, dz) => {
        for (const id of lGrid.get((lgx + dx) * 100003 + lgz + dz) || []) {
          const rec = labelRecs[id]; if (st.mode !== 'fly' && rec.kind === 'gu') continue;
          const d2 = (rec.x - wx) ** 2 + (rec.z - wz) ** 2;
          if (d2 > maxLD * maxLD) continue;
          // Only the driving view has its circle offset from the player.
          if (oy) {
            const [qx, qy] = pt(rec.x, rec.z);
            if ((qx - hR) ** 2 + (qy - hR) ** 2 > (hR * .92) ** 2) continue;
          }
          const sc = Math.sqrt(d2) + (rec.kind === S[19] && st.mode === 'walk' ? -1 : rec.pri) * 45;
          if (sc < _pS[MAX_L - 1]) { let p = MAX_L - 1; while (p > 0 && sc < _pS[p - 1]) { _pS[p] = _pS[p - 1]; _pL[p] = _pL[p - 1]; p--; } _pS[p] = sc; _pL[p] = rec; }
        }
      });
      mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.lineJoin = 'round';
      const compact = D.body.classList.contains('mb-touch');
      const nx = (hR - 24) * sa, ny = -(hR - 24) * ca;
      const boxes = [[hR, hR + oy, 34, 36], [hR + nx, hR + ny, 20, 22]];
      const fit = (x,y,w,h) => {
        if ((Ma(x-hR)+w)**2 + (Ma(y-hR)+h)**2 > (hR-4)**2) return false;
        for (const b of boxes) {
          if (Ma(x-b[0])<w+b[2] && Ma(y-b[1])<h+b[3]) return false;
        }
        boxes.push([x,y,w,h]);
        return true;
      };
      // Reserve the compass, the player and every kind of destination on
      // the same circle. Only symbols move. Paths keep their true bearings.
      const used = [[nx,ny]];
      const reserve = (x,y) => {
        const p = placePin(x-hR,y-hR,oy,hR-30,used);
        boxes.push([p.x+hR,p.y+hR,27,27]);
        return p;
      };
      const protect = (points,start) => reserveTurns(boxes,pt,hR,hR+oy,points,start);
      const route = api.walkRoute?.(), list = goals();
      const active = list.findIndex(([g]) => api.moving?.(g)), following = active >= 0;
      if (active > 0) list.unshift(...list.splice(active,1));
      const pins = list.map(([g,color]) => {
        const [x,y] = pt(g.x,g.z);
        return {x,y,pin:reserve(x,y),g,color};
      });
      // Anchor station and landmark dots exactly, even when there is no
      // room for text. A station wins over a landmark at the same junction.
      const labels=[];
      for (const r of _pL) {
        if (!r) break;
        const [x,y]=pt(r.x,r.z), lm=r.kind===S[18], station=r.kind===S[19];
        if (lm || station) {
          if (labels.some(a => (a.lm || a.station) && Mh(x-a.x,y-a.y)<19)) continue;
          dot(mg,x,y,compact?10:8,lm?'#faab49':C[11]);
          boxes.push([x,y,10,10]);
        }
        labels.push({r,x,y,lm,station});
      }
      if (!fanG) { fanG = mg.createRadialGradient(0, 0, 0, 0, 0, 120); fanG.addColorStop(0, S[10]); fanG.addColorStop(1, S[11]); }
      mg.save(); mg.translate(hR, hR + oy); mg.rotate(ang - camYaw);
      mg.fillStyle = fanG; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -PI / 2 - .5, -PI / 2 + .5); mg.closePath(); mg.fill(); mg.restore();
      // Draw the actual walking route as a solid line. A dashed line is
      // just a bearing. Keep both under names, exit numbers and symbols.
      for (let i=pins.length-1; i>=0; i--) {
        const {x,y,pin,color} = pins[i];
        mg.save();
        if (!following || !i) {
          const walking = following && route?.pts?.length;
          if (!walking) mg.setLineDash([11,12]);
          mg.beginPath(); mg.moveTo(hR,hR+oy);
          if (walking) {
            protect(route.pts, route.i);
            for (let j=route.i;j<route.pts.length;j++) mg.lineTo(...pt(...route.pts[j]));
          } else if (pin.off) mg.lineTo(hR+pin.tipX,hR+pin.tipY);
          else mg.lineTo(x,y);
          mg.strokeStyle = walking ? '#f1f6ff' : '#132238';
          mg.lineWidth = walking ? 14 : 10; mg.stroke();
          mg.strokeStyle = color;
          mg.lineWidth = walking ? 8 : 6; mg.stroke();
        }
        if (!pin.off && Mh(x-hR-pin.x,y-hR-pin.y)>24) {
          mg.setLineDash([]); mg.strokeStyle=color; mg.lineWidth = 4;
          mg.beginPath(); mg.moveTo(x,y); mg.lineTo(hR+pin.x,hR+pin.y); mg.stroke();
          dot(mg,x,y,6,color);
        }
        mg.restore();
      }
      for (const f of window.__miniLayers || []) try { f(mg,pt,hR,st,{reserve,fit,compact,following,protect}); } catch {}
      const tracking = used.length > 1;
      if (mini.parentElement?.classList.contains('tracking') !== tracking)
        mini.parentElement?.classList.toggle('tracking',tracking);
      for (const {pin:p,color} of pins) {
        mg.save(); mg.translate(hR+p.x,hR+p.y); mg.rotate(p.off ? p.angle : PI/4);
        mg.beginPath();
        if (p.off) { mg.moveTo(24,0); mg.lineTo(-16,-20); mg.lineTo(-9,0); mg.lineTo(-16,20); mg.closePath(); }
        else mg.rect(-15,-15,30,30);
        mg.strokeStyle = '#132238'; mg.lineWidth = 10; mg.stroke();
        mg.strokeStyle = '#fff'; mg.lineWidth = 5; mg.stroke(); mg.fillStyle = color; mg.fill();
        mg.restore();
      }
      drawNames(mg, labels, { hR, oy, compact, fit, placeText, family: FONT, txt });
      const goal = pins[0];
      if (goal && (pins.length === 1 || following)) {
        const d = Mh(goal.g.x-wx,goal.g.z-wz);
        const text = d < 1000 ? Mr(d)+'m' : (d/1000).toFixed(1)+'km';
        const size = compact ? 41 : 31;
        mg.font = '800 '+size+FONT;
        const w = mg.measureText(text).width/2+6, h = size/2+5;
        const x=hR+goal.pin.x, y=hR+goal.pin.y;
        for (const [dx,dy] of [[w+33,0],[-w-33,0],[0,h+33],[0,-h-33]]) {
          if (!fit(x+dx,y+dy,w,h)) continue;
          txt(mg,text,x+dx,y+dy,mg.font,compact?11:8,'#102039','#fff');
          break;
        }
      }
      if (st.mode === 'walk') api.drawExits?.(mg,pt,hR,boxes,compact);
      mg.save(); mg.translate(hR, hR + oy); mg.rotate(PI - yaw + ang);
      mg.fillStyle = C[st.mode === 'drive' ? 21 : st.mode === 'fly' ? 22 : 20]; mg.strokeStyle = '#fff'; mg.lineWidth = 6;
      mg.beginPath(); mg.moveTo(0, -32); mg.lineTo(22, 24); mg.lineTo(0, 12); mg.lineTo(-22, 24); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
      txt(mg,'N',hR+nx,hR+ny,'bold '+(compact?37:28)+FONT,7,'#142539','#ff8b8b');
    },
    toggleBig(st = curSt) {
      if (st) curSt = st;
      const open = api.bigOpen = !api.bigOpen;
      D.body.classList.toggle('map-open', open);
      $('mini').setAttribute('aria-expanded', open);
      wrap.style.display = open ? 'flex' : 'none';
      if (!open) {
        regional?.stop(); regionalBase=null;
        displayed = null;
        // Discard the two large zoom buffers while playing in 3D.
        big.width = 1;
        uncover();
        if (bigBases.get(S[21])?.w > 1520) {
          bigBases.get(S[21]).cv.width = 1;
          bigBases.delete(S[21]);
        }
        wrap.close();
        lastP = 0;
        const cancel = pickRes;
        pickRes = null;
        cancel?.(null);
        return;
      }
      api.onOpen?.();
      window.__game?.screens?.mapScreen();
      if (D.pointerLockElement) D.exitPointerLock();
      wrap.classList.toggle('picking', !!pickRes);
      $('map-fast').checked = true;
      syncCommunity();
      if (inp) inp.value = '';
      api.locate(st,!!st?.pos && !inB(st.pos.x,st.pos.z));
      scBtns.find(b => b.dataset.sc === scope)?.focus?.({ preventScroll: true });
    },
    drawBig(st = curSt, force = false) {
      const list = goals();
      let pins = '';
      for (const [g, c] of list) pins += c + Mr(g.x) + ',' + Mr(g.z);
      if (st) {
        if (!st.pos || !Number.isFinite(st.pos.x) || !Number.isFinite(st.pos.z)) return;
        curSt = st; const { x, z } = st.pos, { x: cx, z: cz } = st.car?.pos || st.pos;
        if (!force && (regional?.active ? regionalBase : bigBases.has(scope)) && pins === bigGoals && (scope !== S[21] || st.yaw === bigYaw) && x === bigX && z === bigZ && cx === bigCX && cz === bigCZ) return;
        bigYaw = st.yaw; bigGoals = pins; bigX = x; bigZ = z; bigCX = cx; bigCZ = cz;
        if (nv) [nv.href, kk.href] = ext(O.lat - z / O.kz, O.lon + x / O.kx);
      } else bigX = undefined;
      if (scope !== S[21] && api.bigOpen && !regional?.active) return; // the country map is on its way
      const base = displayed = regional?.active ? regionalMap() : ensureBigBase(scope);
      if (base.cv !== big) {
        if (bigBases.get(S[21])?.cv === big) bigBases.delete(S[21]);
        if (big.width !== base.w || big.height !== base.h) {
          big.width = base.w;
          big.height = base.h;
        }
        bg.drawImage(base.cv, 0, 0);
      }
      drawMarks(base, st, list);
    },
    dispose() {
      if (api.bigOpen) api.toggleBig();
      regional?.dispose();
      disposed = true;
      resize?.disconnect();
      big.removeEventListener('wheel', onWheel);
      for (const e of bigBases.values()) { e.cv.width = 0; e.cv.height = 0; }
      bigBases.clear(); base.dispose(); lGrid.clear(); fanG = null;
    },
  };
  // 기기 회전이나 검색 결과로 지도의 표시 크기가 달라지면 현재 축척만 다시 계산한다.
  const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const b = displayed;
    if (!api.bigOpen || !b || b.viewW === big.clientWidth && b.viewH === big.clientHeight) return;
    regionalBase=null; bigBases.delete(scope); api.drawBig(curSt, true);
  }) : null;
  resize?.observe(big);
  wrap.oncancel = wrap.querySelector('.map-x').onclick = () => api.bigOpen && api.toggleBig();
  let down;
  big.onpointerdown = e => { down = e; };
  big.onclick = e => {
    if (e.defaultPrevented) return;
    if (e.detail && down && Mh(e.clientX - down.clientX, e.clientY - down.clientY) > 8) return;
    const r = big.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return;
    const dm = displayed;
    if (!dm) return;
    const u = (e.clientX - r.left) / r.width * dm.w, v = (e.clientY - r.top) / r.height * dm.h;
    const x = u / dm.s + dm.b.x0, z = v / dm.s + dm.b.z0;
    if(regional?.active && !inBox(SCOPES[scope],x,z)) return;
    for (const f of window.__mapHits || []) { const h = f(x, z, dm.w / dm.s / r.width); if (h) return emit(h.x, h.z, h.label); } // 번들 밖 층의 점 누르기 (public/god/heart.js)
    // A name can span many kilometres. Only snap to labels actually painted at this scale.
    const hit = markers.findLast(p => Mh(u - p.x, v - p.y) <= p.r) ||
      dm.placed.find(p => p.stop ? Mh(u-p.x,v-p.y) <= p.w : Ma(u - p.x) < p.w - 4 * dm.scale && Ma(v - p.y) < p.h - 3 * dm.scale);
    // The player marker covers nearby streets. Keep the exact aim under it.
    if (hit && !hit.here) emit((hit.tx ?? hit.x) / dm.s + dm.b.x0, (hit.ty ?? hit.y) / dm.s + dm.b.z0, hit.label);
    else emit(x, z);
  };
  function dot(g, x, y, r, color) {
    g.fillStyle = color; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .35, 0, 7); g.fill();
  }
  const onWheel = e => {
    if (!api.bigOpen) return;
    e.preventDefault();
    if(regional?.active) {
      const rect=big.getBoundingClientRect();
      regional.zoom(e.deltaY>0?-1:1,(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height);
      return;
    }
    const next = ORDER[Mn(2, Mx(0, ORDER.indexOf(scope) + (e.deltaY > 0 ? 1 : -1)))];
    if (next !== scope) setScope(next);
  };
  big.addEventListener('wheel', onWheel, { passive: false });
  return api;
}
