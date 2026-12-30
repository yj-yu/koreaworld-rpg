// 미니맵, 다중 스케일 큰 지도 ([서울, 수도권, 전국] + Zero-Hitch 지형 크롭 + 실시간 스트리밍 도로/라벨 + 초성 검색)
import { makeMiniBase } from './map-base.js';
import { placePin, drawNames, reserveTurns } from './map-pins.js';
import { assetUrl, bounds, coverAt, getTerrainOverview, KOREA_WORLD_BOUNDS, mkCv, mkEl, n3 } from './streamer.js';
import { modelModule } from './model-module.js';
import { SEOUL_DISTRICTS, SEOUL_DONGS, SEOUL_HERO_LANDMARKS } from './districts.js';

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI } = Math;
const loadLarge = modelModule('app-ext/large-map.js'), loadRegional = modelModule('app-ext/regional-atlas.js');
const newWorker = () => new Worker(new URL('./regional-worker.js', import.meta.url), { type: 'module' });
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
  const { cov: COV, cho: CHO, c: C, ext: EU, mb: METRO_B, font: FONT, pri: PRI, kc: KC, ico: ICO, kIco: KICO, kKind: KKIND, s: S } = cfg;
  const mk = (t, q) => !(q = (q || '').toLowerCase().replace(/\s+/g, '')) ||
    (t = (t || '').toLowerCase().replace(/\s+/g, '')).includes(q) ||
    /[ㄱ-ㅎ]/.test(q) && t.replace(/[가-힣]/g, c => CHO[(c.charCodeAt(0) - 44032) / 588 | 0]).includes(q);

  const B = bounds(), SCOPES = { [S[21]]: B, [S[22]]: METRO_B, [S[23]]: KOREA_WORLD_BOUNDS };
  let scope = S[21], curSt = null, kovLc = null, krAttached = false, krRoads = [], krPlaces = [], krRegions = [];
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
  const lmPins = (SEOUL_HERO_LANDMARKS || []).filter(l => !l.annex).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { name: l.name, gu: l.gu || '', x, z, kind: S[18] }; });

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
  // Setting a font on a canvas that is part of the page makes the browser work out the styles of the whole page first,
  // about 3 ms for each small map. Its words are therefore drawn once on small canvases of their own.
  const words = new Map(), widths = new Map();
  const clearLabels = () => { words.clear(); widths.clear(); };
  D.fonts?.addEventListener?.('loadingdone', clearLabels);
  const paper = () => globalThis.OffscreenCanvas ? new OffscreenCanvas(1, 1) : D.createElement('canvas');
  let ruler;
  // Route captions need a width for placement even when the bitmap is cached.
  // Keep a short history since the displayed distance changes during travel.
  const textW = (t, f) => {
    const key = f + '\n' + t;
    const hit = widths.get(key);
    if (hit !== undefined) return hit;
    ruler ||= paper().getContext('2d');
    ruler.font = f;
    const width = ruler.measureText(t).width;
    if (widths.size >= 64) widths.delete(widths.keys().next().value);
    widths.set(key, width);
    return width;
  };
  const put = (g, t, x, y, f, lw, sc, fc) => {
    const id = f + lw + sc + fc + t;
    let cv = words.get(id);
    if (!cv) {
      // A distance changes all the time. The oldest word makes room for it.
      if (words.size > 160) words.delete(words.keys().next().value);
      cv = paper();
      const c = cv.getContext('2d'), px = +/(\d+)px/.exec(f)[1];
      cv.width = Mc(textW(t, f) + lw * 2 + 4); cv.height = Mc(px * 1.5 + lw * 2);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      txt(c, t, cv.width / 2, cv.height / 2, f, lw, sc, fc);
      words.set(id, cv);
    }
    g.drawImage(cv, Mr(x - cv.width / 2), Mr(y - cv.height / 2));
  };
  const txt = (g, t, x, y, f, lw, sc, fc) => { g.font = f; g.lineWidth = lw; g.strokeStyle = sc; g.strokeText(t, x, y); g.fillStyle = fc; g.fillText(t, x, y); };
  function syncCommunity() {
    for (const p of streamer?.getCommunity?.()?.places || []) {
      const [x, z] = toXZ(p.lat, p.lon), s = `${p.reg}, 🤝@${p.by}`;
      if (!poolSeen.has(p.n)) addLbl(x, z, '🤝 ' + p.n, S[18], 1);
      addPool(`🤝 ${p.n}`, `${p.n} ${p.reg} ${p.by}`, p.n, s, p.cat || 'l', x, z);
    }
  }

  let overview, pins, reading, catalogue, disposed, atlasRoads;
  function refresh() {
    large?.stale(S[22], S[23]);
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

  // The large map itself lives outside the bundle. It comes when the dialog first opens or a search shows its picture.
  let large;
  const world = {
    manifest, streamer, cfg, SCOPES, big, bg, seoulLc, merged, lmPins, toXZ, inBox, scopeAt, pushG, placeText, txt, dot,
    get api() { return api; }, goals: () => goals(), emit: (...row) => emit(...row), setScope, link: (la, lo) => { if (nv) [nv.href, kk.href] = ext(la, lo); },
    get scope() { return scope; }, get st() { return curSt; }, set st(v) { curSt = v; },
    get country() { return kovLc; }, get krRoads() { return krRoads; }, krPlaces, krRegions,
    get roads() { return roads; }, get atlasRoads() { return atlasRoads; }, get outline() { return pins; }, get catalogue() { return catalogue; },
  };
  const openLarge = () => loadLarge().then(m => {
    if (!disposed) return large ||= m.default({ mkCv, mkEl, assetUrl, loadRegional, newWorker }, world);
  });
  const scBtns = [...D.querySelectorAll(S[3])];
  function setScope(next, st = curSt, locate = false) {
    if (!SCOPES[next]) return;
    scope = next;
    if (scope === S[23]) destinations();
    for (const b of scBtns) b.setAttribute('aria-pressed', b.dataset.sc === scope);
    if (scope !== S[21]) loadKorea();
    if (!api.bigOpen) return;
    if (renderChips && !inp.value.trim() && chipScope !== scope) renderChips();
    // Put the complete dialog on screen before the first canvas draw.
    if (!wrap.open) wrap.showModal();
    if (large) large.show(st, locate);
    else openLarge().then(map => { if (map && api.bigOpen && scope === next) map.show(st, locate); }).catch(e => console.warn('Large map', e));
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
      // 30차: 'Seoul', 'Metro' 범위를 고르면 그 안의 결과만 (전국은 그대로)
      const box = scope === S[23] ? null : SCOPES[scope], rows = (await api.suggest(q)).filter(r => !box || inBox(box, r[3], r[4]));
      if (revision === id && api.bigOpen) for (const row of rows.slice(0, 8)) show(row[0], row[3], row[4], row);
    };
    inp.oninput = () => { destinations(inp.value.trim()); renderChips(); };
    inp.onfocus = loadKorea;
  }

  // 목적지 선택 공용 모드(자동 비행, 자동 주행): pickDest(제목) 동안 큰 지도 클릭, 검색 칩, Enter가 목적지를 돌려주고 지도를 닫는다. 그 밖에는 누른 곳이 목적지로 찍힌다(public/ui/map-place.js).
  let pickRes = null;
  const emit = (x, z, label = '', row) => {
    if (!api.bigOpen || !Number.isFinite(x + z)) return;
    if (!pickRes) return api.onPick?.(x, z, label, row);
    const resolve = pickRes;
    pickRes = null; api.toggleBig();
    resolve(api.dest = { x, z, label });
  };
  const goals = () => [[api.mission?.(),'#f59e0b'],[api.phoneGoal,'#2563eb'],[api.dest===api.phoneGoal?null:api.dest,'#e73545']]
    .filter(([g])=>g && Number.isFinite(g.x+g.z));
  let net, linkSets = [], lastP = 0, lastX = NaN, lastZ = NaN, lastY = NaN, lastCY = NaN, lastM = '', fanG = null, lastUp;
  const api = {
    // Same projection as a click on the large map, in both directions. Nothing until that map has arrived, then `ready` is called.
    atlas(x,z,ready) { if (large) return large.atlas(x,z); openLarge().then(map => map && ready?.()).catch(e => console.warn('Large map', e)); },
    get regional(){return large?.regional;},
    zoomRegion(step){large?.zoomRegion(step);},
    centerRegion(x,z){large?.centerRegion(x,z);},
    locate(st = curSt, focus = true) {
      const p = st?.mode === 'drive' ? st.car.pos : st?.pos;
      setScope(p && !inBox(SCOPES[scope], p.x, p.z) ? scopeAt(p.x, p.z) : scope, st, focus);
    },
    mapPoint(x,z) { return large?.mapPoint(x,z) || [.5,.5]; },
    nameNear: (x,z,most) => large?.nameNear(x,z,most) || '',
    phoneGoal: null,
    // The way over the streets to the phone's destination (public/nav/street-route.js), and the roads it is looked up in.
    street() {}, streetChanged() { if (api.bigOpen) api.drawBig(curSt, true); lastP = 0; },
    network() {
      if (net?.roads !== roads || net.kr !== krRoads) net = { roads, kr: krRoads, key: {}, atlas: catalogue, url: assetUrl,
        sets: [{ roads: manifest.mapRoads || [], ow: manifest.mapOW }, ...linkSets, { roads: krRoads, reach: 600 }] };
      return net;
    },
    aim: null, dest: null, clearDest() { api.dest = null; },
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
      large?.stale(S[21]);
    },
    addRoadLinks(links, streets = [], ow = '') {
      if ((!links.length && !streets.length) || roads !== manifest.mapRoads) return;
      // Traffic loads after the minimap. Share its tunnel and ramp geometry
      // without appending it a second time to the original manifest.
      roads = roads.concat(links);
      linkSets = [{ roads: links.concat(streets), ow }];
      atlasRoads = roads.concat(streets);
      base.index(links,2);
      large?.stale(S[21],S[22]);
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
        const end = st.mode === 'walk' && g.walkTo || g;
        const [x,y] = pt(end.x,end.z);
        return {x,y,pin:reserve(x,y),g,end,color};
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
      // Draw the actual walking route or the way over the streets as a solid line. A dashed line is
      // just a bearing. Keep both under names, exit numbers and symbols.
      for (let i=pins.length-1; i>=0; i--) {
        const {x,y,pin,color} = pins[i];
        mg.save();
        if (!following || !i) {
          const way = following && route?.pts?.length ? route : api.street(pins[i].g), walking = !!way;
          if (!walking) mg.setLineDash([11,12]);
          mg.beginPath(); mg.moveTo(hR,hR+oy);
          if (walking) {
            // A long way leaves the small map soon: later points are not worth a line.
            const upTo = way.pts.slice(0,way.i+260);
            protect(upTo, way.i);
            for (let j=way.i;j<upTo.length;j++) mg.lineTo(...pt(...upTo[j]));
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
      for (const f of window.__miniLayers || []) try { f(mg,pt,hR,st,{reserve,fit,compact,following,protect,textW,put}); } catch {}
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
      drawNames(mg, labels, { hR, oy, compact, fit, placeText, family: FONT, textW, txt: put });
      const goal = pins[0];
      if (goal && (pins.length === 1 || following)) {
        const d = Mh(goal.end.x-wx,goal.end.z-wz);
        const text = d < 1000 ? Mr(d)+'m' : (d/1000).toFixed(1)+'km';
        const size = compact ? 41 : 31;
        const font = '800 '+size+FONT;
        const w = textW(text,font)/2+6, h = size/2+5;
        const x=hR+goal.pin.x, y=hR+goal.pin.y;
        for (const [dx,dy] of [[w+33,0],[-w-33,0],[0,h+33],[0,-h-33]]) {
          if (!fit(x+dx,y+dy,w,h)) continue;
          put(mg,text,x+dx,y+dy,font,compact?11:8,'#102039','#fff');
          break;
        }
      }
      if (st.mode === 'walk') api.drawExits?.(mg,pt,hR,boxes,compact);
      mg.save(); mg.translate(hR, hR + oy); mg.rotate(PI - yaw + ang);
      mg.fillStyle = C[st.mode === 'drive' ? 21 : st.mode === 'fly' ? 22 : 20]; mg.strokeStyle = '#fff'; mg.lineWidth = 6;
      mg.beginPath(); mg.moveTo(0, -32); mg.lineTo(22, 24); mg.lineTo(0, 12); mg.lineTo(-22, 24); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
      put(mg,'N',hR+nx,hR+ny,'bold '+(compact?37:28)+FONT,7,'#142539','#ff8b8b');
    },
    toggleBig(st = curSt) {
      if (st) curSt = st;
      const open = api.bigOpen = !api.bigOpen;
      D.body.classList.toggle('map-open', open);
      $('mini').setAttribute('aria-expanded', open);
      wrap.style.display = open ? 'flex' : 'none';
      if (!open) {
        large?.close();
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
      syncCommunity();
      if (inp) inp.value = '';
      api.locate(st,!!st?.pos && !inB(st.pos.x,st.pos.z));
      scBtns.find(b => b.dataset.sc === scope)?.focus?.({ preventScroll: true });
    },
    drawBig(st = curSt, force = false) { large?.draw(st, force); },
    get bigPainted() { return !!(api.bigOpen && large?.painted); },
    dispose() {
      if (api.bigOpen) api.toggleBig();
      large?.dispose();
      disposed = true;
      D.fonts?.removeEventListener?.('loadingdone', clearLabels);
      clearLabels();
      base.dispose(); lGrid.clear(); fanG = null;
    },
  };
  wrap.oncancel = wrap.querySelector('.map-x').onclick = () => api.bigOpen && api.toggleBig();
  function dot(g, x, y, r, color) {
    g.fillStyle = color; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .35, 0, 7); g.fill();
  }
  return api;
}
