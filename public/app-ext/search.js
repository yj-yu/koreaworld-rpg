// 검색 창(/ 키, 🔎) 본체: 번들 밖 모듈 (번들 줄이기 2026-12-18). src/search/index.js(번들 안, 작음)가 의존성을 넘겨 make 를 부른다
import { airportRows, arrivalRows } from '../airports/search.js';
import { civicKinds, parkingKind, parkingTitle } from './search-civic-query.js';
import { categoryMatch, queryCategory, namesNorth, isNorthKorea, nearScore, createNear } from './search-near.js';
import { firstPlaces, searchRows } from './search-rows.js';
export default function make(__lib) {
const { getSh, fmt, ldJ, svJ, romanizeKo, matchTok, toChoseong, parseExternalMapInput, rankSearchMatch, inKorea, QUICK_JUMPS, KOREA_QUICK_JUMPS, NORTH_JUMPS, loadGuide, assetUrl } = __lib;
const _SR = getSh().ui.srch;
// Keep Korean syllables and initial-consonant queries intact. Fold Latin
// accents in both names and input, including pasted decomposed spellings.
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
const ltn = q => /[a-z]/i.test(q) && q.toLowerCase().replace(/[^a-z0-9]/g, '');
function createSearchManager({ manifest, st, teleport, onToast, bridges, map, streamer }) {
  const { lat, lon, kx, kz } = manifest.origin, pos = st.pos, doc = document, SR = _SR;
  const xz = (a, o) => [(o - lon) * kx, -(a - lat) * kz], ll = (x, z) => [lat - z / kz, lon + x / kx];
  const fx = (...v) => v.map(x => x.toFixed(4)) + '', fj = u => fetch(u).then(r => r.json()).catch(() => 0);
  const [rt, inp, ls, ce, nv, kk, t0] = SR.ids.split(',').map(s => doc.getElementById('sw-' + s)), wh = doc.getElementById('where'), ds = rt.dataset;
  let jp = null, ldI = 0, ex = 0, op = false, tab = 'a', tb = t0, ai = 0, vw = [], nt = 0, rid = 0, nom = [], ct = '';
  const distanceFrom = (i, origin) => Math.hypot(i[3] - origin.x, i[4] - origin.z) / 1e3;
  const dist = i => distanceFrom(i, pos), esc = s => (s || '').replace(/</g, '&lt;');
  const { db, pushDb } = searchRows();
  const add = (n, s, c, a, o) => pushDb([n, s, c, ...xz(a, o)]);
  function recentPlaces() {
    const rows = ldJ(ds.k, []);
    if (!Array.isArray(rows)) return [];
    return rows.filter(r => Array.isArray(r) && typeof r[0] === 'string' && r[0] &&
      (r[1] == null || typeof r[1] === 'string') && typeof r[2] === 'string' &&
      Number.isFinite(r[3]) && Number.isFinite(r[4])).slice(0, 6);
  }
  function remember(i, arrival) {
    const previous = recentPlaces().filter(r => r[0] !== i[0] || Math.hypot(r[3] - i[3], r[4] - i[4]) >= 5);
    svJ(ds.k, [[...i.slice(0, 5), '최근', ...(arrival ? [arrival] : [])], ...previous].slice(0, 6));
  }
  const rememberPoint = (x, z, label) => remember([label || fx(...ll(x, z)), '', 'p', x, z]);
  // map.js appends places. An atlas extension can notify us both through
  // onExtend and through the resolved enableKorea call.
  let indexedPool, indexedCount = 0;
  function syncPool() {
    map.syncCommunity?.();
    const pool = map.pool;
    if (pool !== indexedPool || pool.length < indexedCount) {
      indexedPool = pool;
      indexedCount = 0;
    }
    for (; indexedCount < pool.length; indexedCount++) {
      const p = pool[indexedCount];
      const row = [p.n, p.s, p.c, p.x, p.z];
      row.en = ltn(p.en?.normalize('NFD') || '') || undefined;
      pushDb(row);
    }
  }

  const init = () => {
    if (ex++) return; syncPool();
    map.onExtend = () => { syncPool(); op && draw(); };
    streamer?.enableKorea?.().then(kr => { map.extendKorea?.(kr); syncPool(); op && draw(); });
    airportRows().forEach(pushDb);
    manifest.zones.map(z => add(z.name, '', 'u', z.origin[1], z.origin[0]));
    (globalThis.__jumpSpots || []).map(([n, x, z]) => pushDb([n, '', 'p', x, z]));
    bridges.map(b => add(b[0], '', 'p', (b[1] + b[3]) / 2, (b[2] + b[4]) / 2));
    // 지방 여행 발견(도시 도장, 맛 지도, 사진 명소, KTX 역): 번들 밖 public/journey/search-index.js
    //   (without a base URI, as in the node test document, new URL throws: catch it so init goes on)
    try { jp = import(/* @vite-ignore */ new URL('journey/search-index.js', doc.baseURI).href).then(m => { m.journeyRows(xz).map(pushDb); op && draw(); }).catch(() => {}); } catch { jp = Promise.resolve(); }
    // Real power plants by name, fuel or county (public/energy/plants.js, Global Power Plant Database 2021): fetched here, never at boot
    try { import(/* @vite-ignore */ new URL('energy/plants.js', doc.baseURI).href).then(m => m.plantSearchRows(xz)).then(rows => { rows.map(pushDb); op && draw(); }).catch(() => {}); } catch { /* no base URI in the node test document */ }
    ds.f.split(',').filter(Boolean).map(u => fj(`data/${u}.json`).then(d => d && (
      (d.stations || d.circuits || d).map(x => x.c ? add(x.name, '', 'p', ...x.c) : x.grid ? pushDb([x.nameKo, '', 'l', x.grid.x, x.grid.z]) : add((x.name + '역').replace('역역', '역'), x.lines.join(', '), 's', x.lat, x.lon)),
      op && draw()
    )));
  };

  let pick = null, shops = null;
  // Explicit GPS travel and automated destination pickers have their own consent step.
  const hereNorth=()=>{
    const area=streamer?.korea?.north;
    return area?.has?.(pos.x,pos.z) ? area : null;
  };
  const choose = i => {
    // The map dismisses search before calling travel. Only this result keeps its shop request.
    const selected = shops, travel = () => go(i, undefined, undefined, selected);
    if (pick || !map.preview) return travel();
    const place={ label: i[0], detail: i[1], x: i[3], z: i[4] };
    if (i[2] === 'p' && (i[6]?.shore || i[6]?.island || i[6]?.gate)) place.arrival = i[6];
    if(guide?.viewNote)place.note=guide.viewNote(i,doc);
    else if(i[2]==='l' && hereNorth()?.sites?.some(p=>p.name===i[0] && Math.hypot(p.x-i[3],p.z-i[4])<2)){
      const slot=place.note=doc.createElement('div');
      loadGuide().then(({viewNote})=>{
        if(slot.isConnected)slot.append(viewNote(i,doc));
      }).catch(()=>{});
    }
    map.preview(place, () => set(0), travel);
  };
  const go = async (i, src, ns, selected) => {
    if (pick) {
      const select = pick;
      pick = null;
      set(0);
      select({ label: i[0], x: i[3], z: i[4] });
      return { ok: true, label: i[0], source: src };
    }
    set(0); const [a, o] = ll(i[3], i[4]);
    // 역 중심 대신 광장에서 정면을 보게 한다. 원래 검색 좌표와 최근 기록, 외부 지도 링크는 보존한다.
    let [, , , x, z] = i;
    // Island, shoreline and gate pins may carry a verified walking start. Keep the original
    // map pin, coordinates and selection for navigation and shared links.
    const key = i[6]?.gate ? 'gate' : i[6]?.shore ? 'shore' : 'island';
    const delta = i[2] === 'p' && i[6]?.[key];
    const walk = Array.isArray(delta) && delta.length === 2 && delta.every(Number.isSafeInteger) &&
      Math.hypot(...delta) <= (key === 'gate' ? 3 : key === 'shore' ? 50 : 120) && delta;
    if ((!src || src === 'offline') && i[2] !== 'e' && i[2] !== 'o' && st.mode !== 'fly') {
      // Optional arrival heading from a walking spot. A same-name place in a
      // different neighbourhood, shared URL or flight must keep its own view.
      const pin = globalThis.__jumpSpots?.find(p => p[0] === i[0] && Number.isFinite(p[3]) && Math.hypot(x - p[1], z - p[2]) < 1);
      const view = pin ? [x, z, pin[3]] : i[0] === '서울역' && Math.hypot(x + 584, z - 1178) < 2 ? [-502, 1289, 1.68]
        : /^왕십리역?$/.test(i[0]) && Math.hypot(x - 5300, z - 560) < 80 ? [5242, 560, -1.69] : null;
      if (walk && st.mode === 'walk') {
        x += walk[0];
        z += walk[1];
      } else if (view) {
        [x, z, st.camYaw] = view;
        st.camPitch = view[3] ?? -.04; st.yaw = st.camYaw - Math.PI;
      }
    }
    // Tag the successful move, so cancelled or slow searches cannot change trip credit.
    const travel = { search: true, approach: (!src || src === 'offline') && i[2] !== 'e' && i[2] !== 'o' };
    if (selected?.beforeRelease) travel.beforeRelease = selected.beforeRelease;
    if (selected?.beforeMove) travel.beforeMove = selected.beforeMove;
    const jump = (px, pz) => teleport(px, pz, i[0], a, o, travel);
    const ok = await (selected?.move ? selected.move(i, jump) : jump(x, z));
    if (ok === false) return { ok:false, cancelled:true };
    // A guide angle belongs to its walking spot, including in recents.
    // Apply it only after travel, so cancelling a crossing keeps the old view.
    const angle = i[2] === 'l' && Array.isArray(i[6]) && i[6].length === 2 && i[6].every(Number.isFinite) && i[6];
    if (angle && (!src || src === 'offline') && st.mode !== 'fly') {
      [st.camYaw, st.camPitch] = angle;
      st.yaw = st.camYaw - Math.PI;
    }
    if (!ns) remember(i, walk ? { [key]: walk } : angle);
    return { ok: true, lat: a, lon: o, label: i[0], source: src };
  };
  // 영어로 찾기 ("Gyeongbokgung", "Busan", "Haeundae"): 로마자 표기(즉시)와 en.json 번역(불러온 뒤)을 함께 비교한다
  const I = () => globalThis.window?.__i18n || void (doc?.head && doc.baseURI && (ldI ||= doc.head.appendChild(Object.assign(doc.createElement('script'), { src: new URL('i18n/i18n.js', doc.baseURI).href, onload: () => op && draw() }))));
  const enOf = i => {
    if (i.en) return i.en;
    const name = I()?.en?.(i[0]);
    if (name) i.en = ltn(fold(name)) || '';
    return i.en || '';
  };
  const rmAll = i => (i.rma ??= ltn(romanizeKo((i[0] || '') + ' ' + (i[1] || ''))) || '');
  // 자료마다 띄어쓰기만 다른 가까운 장소는 먼저 나온 결과를 남긴다.
  function appendUnique(results, place) {
    const name = nameKey(place);
    // Opposite platforms may share a name. Keep both directions selectable.
    if (!results.some(r => nameKey(r) === name &&
        Math.hypot(place[3] - r[3], place[4] - r[4]) < (place.stop || r.stop ? 5 : 400)))
      results.push(place);
  }
  // Search rows are append-only. Cache text on the row, never distance or a
  // missing translation: the player can move and the dictionary can load later.
  const compact = s => s.toLowerCase().replace(/\s+/g, '');
  const nameKey = row => row.nameKey ??= compact(row[0].normalize('NFC'));
  function prepareQuery(q, latin) {
    const whole = compact(q);
    const tokens = q.trim().toLowerCase().split(/\s+/);
    const parts = tokens.map(t => [t, !/[가-힣ㄱ-ㅎ]/.test(t) && ltn(t)]);
    const mixed = latin && /[가-힣ㄱ-ㅎ]/.test(q);
    const initials = /[ㄱ-ㅎ]/.test(q);
    return i => {
      const text = i.key ??= compact(fold(i[0] + ' ' + (i[1] || '')));
      const cho = initials ? (i.cho ??= toChoseong(text)) : '';
      if (matchTok(text, cho, whole)) return true;
      if (latin && !mixed && (rmAll(i).includes(latin) || enOf(i).includes(latin))) return true;
      return parts.length > 1 && parts.every(([word, en]) =>
        matchTok(text, cho, word) ||
        en && (rmAll(i).includes(en) || enOf(i).includes(en)));
    };
  }
  // Parts of a place (an airport's runways and terminals) rank after every other prefix match.
  const sub = (i, score) => i.sub && score >= 1e6 && score < 2e6 ? score + 9e5 : score;
  // 30차: 근처 가게, 병원, 공원(번들 밖 search-near.js). 글자를 넣었을 때만 받는다
  const near = createNear({ manifest, pos, assetUrl, fetchJson: fj, streamer });
  const nearReady = q => q && q.trim() ? near.ensure(q) : Promise.resolve([]);
  function nearbyInput(q, id) {
    if (!q) return near.cancel();
    const lookup = near.ensure(q);
    // The caller paints immediately. A warm lookup may already be in
    // that paint, including the platforms for an unchanged bus filter.
    const signs = near.rows, platforms = near.stops;
    lookup.then(rows => {
      if (rows === signs && near.stops === platforms) return;
      if (op && rid === id && !guide && rows === near.rows) draw();
    });
  }
  const northOf = i => (i.north ??= isNorthKorea(...ll(i[3], i[4])));
  let nature = [], pending, timer;
  // Facility tiles contain approximate points, not storefront names.
  // Keep these hits out of the persistent name index and limit them
  // to an explicit request in the current neighbourhood.
  function outsideCity() {
    const size = manifest.chunkSize || 500;
    return !manifest.chunks?.[Math.floor(pos.x / size) + ',' + Math.floor(pos.z / size)];
  }
  function facilityType(q) {
    // Listed summits are explicit destinations even for a player in Seoul.
    if (typeof q === 'string' && q.length <= 64 &&
        /^(?:명산|100대 명산|summit)\s+[가-힣a-z]/i.test(q.trim().normalize('NFC'))) return 'summit';
    if (!q || !outsideCity()) return '';
    if (parkingKind(q)) return 'parking';
    const kind = civicKinds(q)[0];
    if (!kind) return '';
    return kind === 'school' || kind === 'library' || kind.endsWith('학교') ? 'education' : 'civic';
  }
  const direct = type => type === 'summit' || type === 'parking' || type === 'education';
  async function facilityRows(type, q, signal) {
    const origin = { x: pos.x, z: pos.z };
    try {
      if (type === 'summit') {
        const { summitResults } = await import('../mountains/search.js');
        return signal?.aborted ? [] : summitResults(q, romanizeKo, dist).map(hit => hit.row);
      }
      const search = type === 'parking' ? (await import('./search-parking.js')).parkingSearch
        : (await import('./search-civic.js')).civicSearch;
      if (signal?.aborted) return [];
      const rows = await search(q, origin, manifest, signal, assetUrl);
      if (signal?.aborted) return [];
      if (!direct(type) || (origin.x === pos.x && origin.z === pos.z)) return rows;
      // A GPS request can finish after a teleport, or while driving.
      // Discard stale neighbourhoods and re-rank remaining local pins.
      const range = type === 'parking' ? 3 : 5;
      if (!outsideCity() || Math.hypot(pos.x - origin.x, pos.z - origin.z) > range * 1000) return [];
      return rows.filter(r => dist(r) <= range).sort((a, b) => dist(a) - dist(b));
    } catch { return []; }
  }
  async function civicFor(q, signal) {
    const rows = await facilityRows('civic', q, signal);
    return rows.map(row => ({ row, score: 1e6 + dist(row) }));
  }
  function natureFor(q, signal) {
    if (!/^(?:[가-힣0-9(]|[a-zÀ-ž]{4})/i.test(q.normalize('NFC')) || parseExternalMapInput(q)) return [];
    return import('./nature-search.js').then(m =>
      m.lookupNature(q, { assetUrl, romanizeKo, xz, distance: dist }, signal)
    ).catch(() => []);
  }
  const resetNature = () => {
    clearTimeout(timer);
    pending?.abort();
    pending = null;
    nature = [];
  };
  function cancelSearch() {
    ++rid;
    clearTimeout(nt);
    resetNature();
    near.cancel();
    nom = [];
  }
  const find = (q, c = tab, extra = nature) => {
    const type = facilityType(q);
    if (direct(type) && (c === 'a' || c === 'p')) return extra.map(hit => hit.row);
    if (type === 'parking' || type === 'summit') return [];
    q = fold(q);
    const trail = arrivalRows(q, c);
    if (trail) return trail;
    init();
    const latin = ltn(q), accepts = q && prepareQuery(q, latin);
    const opt = { cat: q && queryCategory(q), northQuery: namesNorth(q) };
    const scan = (list, add) => { for (const i of list) {
      if (c !== 'a' && i[2] !== c) continue;
      // Only rows eligible for a category match can survive a text miss.
      // Skip distance calculations for rejected rows, including non-signs.
      const matched = !q || accepts(i);
      if (!matched && (!opt.cat || !categoryMatch(opt.cat, i))) continue;
      const d = dist(i), base = matched ? sub(i, rankSearchMatch(i, q, d, latin ? enOf(i) : '')) : null;
      if (base == null && !opt.cat) continue;
      // Empty searches have no country penalty. Don't decorate the entire
      // nationwide index when the player merely opens the panel.
      if (q) opt.north = northOf(i);
      const score = q ? nearScore(i, base, d, opt) : base;
      if (score != null) add(i, score);
    } };
    const stop = near.platformQuery(q);
    const platforms = stop !== null && (c === 'a' || c === 's');
    const en = platforms && ltn(stop), test = platforms && stop && prepareQuery(stop, en);
    return firstPlaces(add => {
      scan(db, add);
      if (q) scan(near.rows, add);
      if (platforms) for (const i of near.stops) {
        const d = dist(i);
        if (d > 1.5 || (test && !test(i))) continue;
        // Match complete public codes and routes ahead of embedded digits.
        const code = stop && i[1].split(', ').slice(1).some(value => value.toLowerCase() === stop.toLowerCase());
        const score = test && !code ? rankSearchMatch(i, stop, d, en ? enOf(i) : '') : d;
        add(i, score);
      }
      if (q && (c === 'a' || c === 'p')) for (const hit of extra) add(hit.row, hit.score);
    }, appendUnique);
  };
  // Explicitly pinned regional stops live only in this search manager.
  let guide, keptTrip;
  // 17차: 영어 화면의 이름은 사전이나 로마자로, 로마자로만 읽은 이름은 '(한국어)'를 함께 (사용자 규칙). 이미 옮긴 글은 다시 옮기지 않게 translate=no
  const enN = (s, sub, detail) => {
    const x = I();
    if (!x?.on || !x.name || !/[가-힣]/.test(s || '')) return esc(s);
    // A distance is a translated message. Place transliteration loses the
    // template slot, and translate=no keeps the DOM observer from fixing it.
    const part = text => /^(?:도보 도착점 약 [0-9]+ m 이동|등록 주차면 [0-9]+면|공영주차장|무료 주차|유료 주차|혼합 요금|지도상 위치)$/.test(text) && x.tr
      ? x.tr(text) : x.name(text, 'place');
    const label = sub ? String(s).split(/\s*,\s*/).filter(Boolean).map(part).join(', ')
      : typeof detail === 'string' && detail.startsWith('공영주차장, ') ? parkingTitle(s, x.name) : x.name(s, 'place');
    return `<span translate="no">${esc(label)}</span>`;
  };
  const row = (i,k) => fmt(SR.row, { a: k === ai ? ' class=a' : '', c: i[2], i: k, n: enN(i[0], false, i[1]), s: enN(i[1], 1), t: i[5] || '', d: distanceFrom(i, guide?.pager?.current?.origin ?? pos).toFixed(1) });
  let pendingTrails, disposeTrails;
  const trailText = (ko, en) => doc.documentElement?.lang === 'en' ? en : ko;
  const trailLabel = () => trailText('걷기와 자전거 코스', 'Walking and cycling routes');
  const trailLoading = () => trailText('자료를 불러오는 중...', 'Loading data...');
  function trailEntry(q) {
    if (q || pick || (tab !== 'a' && tab !== 'p')) return '';
    const busy = pendingTrails ? ' disabled aria-busy="true"' : '';
    return `<button type="button" style="min-height:44px" data-trails="open" aria-haspopup="dialog"${busy}>${pendingTrails ? trailLoading() : trailLabel()}</button>`;
  }
  async function openTrails(button) {
    if (!op || pendingTrails || pick || guide || inp.value.trim() || (tab !== 'a' && tab !== 'p')) return;
    const request = pendingTrails = {};
    button.disabled = true;
    button.setAttribute?.('aria-busy', 'true');
    button.textContent = trailLoading();
    // Search can redraw as nearby data arrives. Restore the current button
    // instead of writing only to the detached one that received the click.
    const restore = () => {
      pendingTrails = null;
      const current = ls.querySelector?.('[data-trails]') || button;
      current.disabled = false;
      current.removeAttribute?.('aria-busy');
      current.textContent = trailLabel();
      return current;
    };
    try {
      const url = new URL('../trails/atlas.js', import.meta.url);
      const { mount } = await import(url.href);
      if (pendingTrails !== request) return;
      disposeTrails = mount({
        root: rt, map, st, xz, ll, onToast, go, romanizeKo, toChoseong,
        close: () => set(0), onDispose: () => { disposeTrails = null; },
      });
      restore();
    } catch {
      if (pendingTrails !== request) return;
      const retry = restore();
      retry.textContent = trailLabel() + ' (' + trailText('다시 시도', 'Retry') + ')';
      retry.focus?.({ preventScroll: true });
      onToast?.(trailText('자료를 불러오지 못했어요.', "Couldn't load the data."), true);
    }
  }
  function previewRow(row) {
    if (op) globalThis.window?.__game?.screens?.search(row, vw.indexOf(row));
  }
  const draw = (q = inp.value.trim(), localRows) => {
    if (guide) {
      vw = guide.rows;
      ls.innerHTML = guide.head + vw.map(row).join('');
      previewRow(vw[ai]);
      return;
    }
    const e = parseExternalMapInput(q);
    if (shops) localRows = shops.rows(near.rows);
    const recent = !q && tab === 'a' ? recentPlaces() : [];
    vw = e ? (e.ok ? [[e.label, fx(e.lat, e.lon), 'e', ...xz(e.lat, e.lon), e.source]] : [])
      : localRows ?? [...recent, ...find(q, tab).filter(i => !recent.some(r => r[0] === i[0] && Math.hypot(r[3] - i[3], r[4] - i[4]) < 5))];
    if (!e && q[1]) for (const place of nom) appendUnique(vw, place);
    if (ai >= vw.length) ai = 0;
    const nav = (a, k, h, cls = '', end = '') => `<nav${cls}><b>${h}</b>${a.map((j, i) => `<button data-${k}=${i}>${enN(j[0])}</button>`).join('')}${end}</nav>`; // 머리글은 글자로 (CSS content는 영어로 바뀌지 않음)
    ls.innerHTML = (q || tab !== 'a' ? '' : '<button data-g=1>내 위치로 가기</button>' + nav(QUICK_JUMPS, 'q', '서울 명소') + nav(KOREA_QUICK_JUMPS, 'k', '수도권, 전국', ' class=kr', '<button data-region=menu>지역 탐색</button>' + (keptTrip ? '<button data-region="access:tripresume">보관한 일정</button>' : '')) + nav(NORTH_JUMPS, 'n', '북한', ' class=kr', '<button data-tour=open>명소 더보기</button>' + (hereNorth() ? '<button data-tour=gallery>입체 전시</button>' : '')))
      + (e && !e.ok ? `<div><b>${ds.oob}</b></div>`
        : trailEntry(q) + (vw.map(row).join('') || (q ? '<p>검색 결과가 없어요. 네이버,카카오,구글 지도 URL이나 좌표를 붙여넣어 보세요</p>' : '')));
    previewRow(vw[ai]);
    return e;
  };
  let regionRequest, regionTimer, flushRegion, composing;
  function cancelTyping() {
    clearTimeout(regionTimer);
    regionTimer = flushRegion = undefined;
  }
  function leaveRegion() {
    cancelTyping();
    composing = false;
    regionRequest?.abort();
    regionRequest = null;
  }
  function region(action, typing = false, event) {
    // A typed query starts a fresh guide. Drop the old directory or
    // timetable immediately, even if the new request fails.
    const previous = typing ? undefined : guide?.retryBase ?? guide;
    leaveRegion();
    cancelSearch();
    pendingTrails = null;
    ai = 0;
    ls.scrollTop = 0;
    if (action === 'close') {
      guide = null;
      nearbyInput(inp.value.trim(), rid);
      draw();
      inp.focus();
      return;
    }
    const request = regionRequest = new AbortController();
    const query = inp.value.trim();
    const reuse = typing && guide?.loading;
    const pending = guide = reuse ? guide : { loading: true, rows: [], head: '<nav class=kr><button data-region=close>뒤로</button><b role=status>명소 목록을 불러오는 중입니다.</b></nav>' };
    if (!reuse) draw();
    // Hangul often generates several input events per syllable. Keep just
    // one cancellable timer and never fetch an unfinished composition.
    if (typing && event?.isComposing) {
      composing = true;
      return;
    }
    const run = () => {
      if (request.signal.aborted) return;
      cancelTyping();
      return loadRegion(action, typing, request, query, previous, pending);
    };
    if (!typing || !query || event?.inputType === 'insertFromPaste') return run();
    flushRegion = run;
    regionTimer = setTimeout(run, 240);
  }
  async function loadRegion(action, typing, request, query, previous, pending) {
    try {
      const mod = await import('./regional/guide.js');
      if (request.signal.aborted) return;
      const result = await mod.regionalGuide(action, {
        query, pos: { x: pos.x, z: pos.z }, romanize: romanizeKo, signal: request.signal, previous, enN, assetUrl, kept: keptTrip
      });
      if (guide !== pending || request.signal.aborted) return;
      // A superseded or closed guide must never replace the pinned list.
      if (Object.hasOwn(result, 'tripUpdate')) {
        keptTrip = result.tripUpdate;
        delete result.tripUpdate;
      }
      guide = result;
    } catch {
      if (guide !== pending || request.signal.aborted) return;
      guide = { rows: [], retry: action, retryBase: previous, head: '<nav class=kr><button data-region=close>뒤로</button><b role=alert>명소 목록을 불러오지 못했습니다.</b><button data-region=retry>다시 시도</button></nav>' };
    }
    draw();
    if (!typing) ls.querySelector?.('[data-region^="district:"],[data-region^="access:"],[data-region=menu],[data-region=mountain],[data-region=retry]')?.focus({ preventScroll: true });
  }
  async function tour(action) {
    cancelSearch();
    pendingTrails = null;
    ai=0;
    ls.scrollTop=0;
    if(action==='close') {
      guide=null;
      nearbyInput(inp.value.trim(), rid);
      draw();
      ls.querySelector?.('[data-tour=open]')?.focus();
      return;
    }
    if(action!=='open' && action!=='gallery'){
      guide=guide.select(+action);
      draw();
      ls.querySelector?.('[aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    const pending=guide={rows:[],head:'<nav class=kr><button data-tour=close>뒤로</button><b>명소 목록을 불러오는 중입니다.</b></nav>'};
    draw();
    try {
      const [mod,sites]=await Promise.all([loadGuide(),map.destinations()]);
      if(guide!==pending)return;
      guide=mod.guideFor(sites,dist,xz);
      if(action==='gallery')guide=guide.select(9);
    } catch {
      if(guide!==pending)return;
      guide={rows:[],head:'<nav class=kr><button data-tour=close>뒤로</button><b>명소 목록을 불러오지 못했습니다.</b><button data-tour=open>다시 시도</button></nav>'};
    }
    draw();
    ls.querySelector?.('[aria-pressed=true],[data-tour=open]')?.focus({preventScroll:true});
  }
  let inheritedTab = false;
  const upd = (event, typed = false) => {
    if (regionRequest) return region('names', true, event);
    guide=null;
    pendingTrails = null;
    ai = 0; nom = []; clearTimeout(nt);
    const q = inp.value.trim(), id = ++rid;
    resetNature();
    if (typed || tab !== 'a' || shops?.label !== q) shops = null;
    if (shops) {
      if (!shops.live) nearbyInput(q, id);
      return draw(q);
    }
    // A complete airport itinerary lives locally. Cancel any pending
    // previous lookup and avoid sending the itinerary to a geocoder.
    // An airport exit suggests a trip by name. A filter carried over from
    // a previous visit must not hide it. Keep tabs chosen during this visit.
    const restore = typed && inheritedTab && tab !== 'a' && tab !== 'l';
    const trail = arrivalRows(q, restore ? 'a' : tab);
    if (trail) {
      if (restore) selectTab(t0);
      near.cancel();
      return draw(q, trail);
    }
    const type = facilityType(q);
    if (direct(type)) near.cancel();
    else {
      map.destinations?.(q);
      nearbyInput(q, id);
    }
    if (q.length >= 2 && !parseExternalMapInput(q)) timer = setTimeout(async () => {
      pending = new AbortController();
      const hits = direct(type) ? (await facilityRows(type, q, pending.signal)).map(row => ({ row }))
        : await (type ? civicFor : natureFor)(q, pending.signal);
      if (op && id === rid && hits.length && !guide) {
        nature = hits;
        draw();
      }
    }, 150);
    !draw(q) && !type && q[1] && (q[0] < 'ㄱ' || q[0] > 'ㅎ') && (nt = setTimeout(() => fj(ds.nom + encodeURIComponent(q)).then(d => d && id === rid && (
      nom = d.filter(x => inKorea(+x.lat, +x.lon)).map(x => [x.display_name.split(',')[0], x.display_name.split(',')[1] || '', 'o', ...xz(+x.lat, +x.lon), 'OSM']),
      op && draw()
    )), 320));
  };
  let opener;
  const set = (on, q, select, activity) => {
    if (!on) cancelSearch();
    if (on && !op) {
      opener = doc.activeElement;
      inheritedTab = true;
    }
    pendingTrails = null;
    disposeTrails?.();
    disposeTrails = null;
    if (!on && op) opener?.focus?.({ preventScroll: true });
    pick?.(null);
    pick = select; shops = activity;
    if (!on && regionRequest) {
      vw = [];
      ls.innerHTML = '';
      // The translator keeps Korean originals for switching languages.
      // Flush pending mutations before releasing detached result nodes.
      const lang = globalThis.window?.__i18n;
      if (lang?.on && lang.releaseDetached) Promise.resolve().then(lang.releaseDetached);
    }
    leaveRegion();
    guide=null;
    op = !!on; rt.className = op ? (pick ? 'open picking' : 'open') : ''; if (!op) return;
    if (!shops && !direct(facilityType(q))) init();
    doc.exitPointerLock();
    const [a, o] = ll(pos.x, pos.z), w = wh.textContent;
    ce.innerHTML = `${esc(ct = `${w} (${fx(a, o)})`)}<button data-q=c>링크 복사</button>`;
    [nv.href, kk.href] = map.ext(a, o, w); if (q != null) inp.value = q; upd(); inp.focus();
  };
  const goFacility = async (type, txt) => {
    const [place] = await facilityRows(type, txt);
    return place ? go(place, 'offline') : { ok: false };
  };
  const teleportByInput = async txt => {
    if (!txt?.trim()) return { ok: false };
    const trail = arrivalRows(txt, 'a');
    if (trail) return go(trail[0], 'offline');
    const type = facilityType(txt);
    if (direct(type)) return goFacility(type, txt);
    if (streamer?.enableKorea && !streamer.korea) { map.extendKorea?.(await streamer.enableKorea()); syncPool(); }
    const points = type ? civicFor(txt) : null;
    init(); await Promise.all([jp, map.destinations?.(txt), nearReady(txt)]);
    const facilities = points && await points;
    const e = parseExternalMapInput(txt), i = e ? e.ok && [e.label, e.source, 'a', ...xz(e.lat, e.lon)] : facilities ? find(txt, 'a', facilities)[0]
      : find(txt, 'a', [])[0] ?? (await natureFor(txt.trim()))[0]?.row;
    return i ? go(i, e?.source || 'offline') : (e && onToast(ds.oob), e || { ok: false });
  };
  // 📍 내 위치로 가기: 기기 GPS 한 번 (정밀도 낮게, 10초). 좌표는 이 기기 안에서 순간이동에만 쓰고 보내거나 기록하거나 최근 목록에 남기지 않는다
  const gps = () => {
    const G = navigator.geolocation, T = onToast, M = ['내 위치를 찾는 중이에요', '내 위치가 한반도 권역 밖이라 갈 수 없어요', '위치 권한이 꺼져 있어요. 브라우저 설정에서 허용하면 내 위치로 갈 수 있어요', '내 위치를 찾지 못했어요. 잠시 뒤 다시 해 보세요', '내 위치를 찾는 데 시간이 너무 걸렸어요. 다시 해 보세요', '내 위치로 가기'];
    // 폰에서는 창이 열린 동안 알림이 뒤로 밀리므로 단추 글자로도 바로 알린다 (4초 뒤 되돌림)
    const say = (k, er) => { const b = ls.querySelector?.('[data-g]'); if (b) { b.textContent = M[k]; b.className = er ? 'er' : ''; if (er) setTimeout(() => b.isConnected && (b.textContent = M[5], b.className = ''), 4e3); } if (er) T(M[k], true); };
    if (!G) return say(3, 1);
    say(0);
    G.getCurrentPosition(async p => {
      const a = p.coords.latitude, o = p.coords.longitude;
      if (!inKorea(a, o)) return say(1, 1);
      if (streamer?.enableKorea && !streamer.korea) { map.extendKorea?.(await streamer.enableKorea()); syncPool(); }
      const [x, z] = xz(a, o), jump = () => go(['내 위치', '', 'e', x, z], 'gps', 1);
      if (pick || !map.preview) jump(); else map.preview({ label: '내 위치', x, z }, () => set(0), jump);
    }, e => say(e?.code === 1 ? 2 : e?.code === 3 ? 4 : 3, 1), { enableHighAccuracy: false, timeout: 1e4, maximumAge: 6e4 });
  };
  const selectTab = b => {
    shops = null;
    inheritedTab = false;
    pendingTrails = null;
    tab = b.dataset.t || 'a';
    tb.className = ''; tb.setAttribute?.('aria-pressed', 'false');
    tb = b; tb.className = 'on'; tb.setAttribute?.('aria-pressed', 'true');
  };
  ls.onmouseover = ls.onfocusin = e => {
    const b = e.target.closest('[data-i]');
    if (b && !b.contains(e.relatedTarget)) previewRow(vw[b.dataset.i]);
  };
  rt.onclick = e => {
    const b = e.target.closest('button'), d = b?.dataset, q = d?.n ? NORTH_JUMPS[d.n] : d?.k ? KOREA_QUICK_JUMPS[d.k] : d?.q && QUICK_JUMPS[d.q];
    if (d?.trails) return openTrails(b);
    if (d?.region) return region(d.region === 'retry' ? guide.retry : d.region);
    if (d?.tour) return tour(d.tour);
    if (d?.t) {
      leaveRegion(); guide = null; ai = 0; selectTab(b);
      draw(); ls.scrollTop = 0; inp.focus();
    }
    else if (d?.i) choose(vw[d.i]);
    else if (d?.g) gps();
    else if (q) choose([q[0], '', 'l', ...xz(q[1], q[2])]);
    else if (d?.q) {
      const t = `${ct} ${nv.href}`, v = inp.value, fb = () => { inp.value = t; inp.select(); doc.execCommand('copy'); inp.value = v; };
      navigator.clipboard?.writeText(t).catch(fb) || fb();
      onToast(SR.copy);
    } else if (e.target === rt || b) set(0);
  };
  inp.oninput = event => upd(event, true);
  inp.oncompositionend = () => {
    if (composing) region('names', true);
  };
  inp.onkeydown = e => {
    if (e.isComposing || e.keyCode === 229) return;
    const k = e.key, n = vw.length, d = (k === 'ArrowDown') - (k === 'ArrowUp');
    if (d || k === 'Enter') e.preventDefault();
    if (k === 'Enter' && flushRegion) return flushRegion();
    if (d && n) {
      // Moving the highlight does not change the query. Keep translated
      // result nodes and the district/category controls in place.
      const old = ls.querySelector?.('[data-i].a');
      ai = (ai + d + n) % n;
      let next = ls.querySelector?.('[data-i="' + ai + '"]');
      if (next?.classList && old?.classList) {
        if (old !== next) {
          old.classList.remove('a');
          next.classList.add('a');
        }
        previewRow(vw[ai]);
      } else {
        draw();
        next = ls.querySelector?.('[data-i].a');
      }
      next?.scrollIntoView({ block: 'nearest' });
    } else if (k === 'Enter' && (guide || inp.value.trim()) && vw[ai]) choose(vw[ai]);
  };
  const suggest = async q => {
    if (!q.trim()) return [];
    const trail = arrivalRows(q, 'a');
    if (trail) return trail;
    const type = facilityType(q);
    if (direct(type)) return facilityRows(type, q);
    init();
    const [facilities] = await Promise.all([type ? civicFor(q) : null, jp, nearReady(q)]);
    const e = parseExternalMapInput(q);
    if (e) return e.ok ? [[e.label, fx(e.lat, e.lon), 'e', ...xz(e.lat, e.lon)]] : [];
    if (facilities) return find(q, 'a', facilities);
    const base = find(q, 'a', []);
    return base.length ? base : (await natureFor(q.trim())).map(hit => hit.row);
  };
  return { suggest, visit: go, rememberPoint, get open() { return op; }, openModal: (q, select, activity) => {
    if (q != null) selectTab(t0);
    set(1, q, select, activity);
  }, close: () => set(0), teleportByInput };
}
return { createSearchManager };
}
