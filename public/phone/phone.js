// 인게임 스마트폰 (I 키): 화면 아래에서 꺼내는 폰과 도시 앱. 지연 로드 청크라 부팅 JS에 들어가지 않는다.
// 정류장, 대여소, 역 위치는 실제 데이터(Overture Maps, 서울 지하철 좌표). 지하철 도착은 실제 시간표, 버스 노선과 배차는 서울 BIS 실제 자료
// (public/data/seoul-*-real.json, 없으면 OSM 노선 번호와 배차 간격 예상치). 버스 도착 시간과 자전거 수는 예상치다.
// Vite 번들 밖 모듈(public/llm, public/interact와 같은 방식): 처음 폰을 꺼낼 때 한 번 받는다. 따릉이는 main.js가 넘긴 Group과 __game.THREE로 그린다.
// 화면 문구와 요금표는 public/data/phone.json.

// Keep the optional analysis connector dormant, independent of citizen chat.
const analysisEnabled = false;
const unavailable = id => id === 'ai' && !analysisEnabled;
const D = document, mkEl = (t, p, par) => { const e = D.createElement(t); if (p) Object.assign(e, p); par?.appendChild(e); return e; };
const ldJ = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } }, svJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ''), U = p => new URL(p, D.baseURI).href;
const { hypot: H, round: R, floor: F, max: X, min: N, sin, cos, atan2, ceil, sqrt, PI } = Math;
// 미세먼지 등급(lib/air-grade.js, 환경부 예보 기준): 받기 전에는 등급 없이 수치만
let pollenLevel = null, aqGrade = null, uvGrade = null, rainSoon = null, daySwing = null, snowCode = null, uvClear = null, dayPm = null; import(/* @vite-ignore */ U('lib/air-grade.js')).then(m => { aqGrade = m.aqGrade; pollenLevel = m.pollenLevel; uvGrade = m.uvGrade; uvClear = m.uvClear; rainSoon = m.rainSoon; daySwing = m.daySwing; snowCode = m.snowCode; dayPm = m.dayPm; }, () => {});
// 일출, 일몰(lib/sun-times.js, 그 자리 그 날 실제 해, NOAA 근사): 받기 전에는 없음
let sunT = null, sunTerm = null; import(/* @vite-ignore */ U('lib/sun-times.js')).then(m => { sunT = m.sunTimes; sunTerm = m.solarTerm; }, () => {});
// K-패스 이달 기록과 지금까지로 셈한 환급(lib/kpass.js, 개찰과 승차 때 city-interact가 seoulworld-rpg.kpass.v1에 적음)
let KP = null; import(/* @vite-ignore */ U('lib/kpass.js')).then(m => { KP = m; }, () => {});
let EVC = null; import(/* @vite-ignore */ U('lib/ev-charge.js')).then(m => { EVC = m; m.restSites?.(); }, () => {}); // 전기차 충전 자리(지도 앱)
let airfields = []; import(/* @vite-ignore */ U('airports/layout.js')).then(m => { airfields = m.airports; }, () => {}); // 기체 급유할 공항(지도 앱)
// 최근 결제 내역(lib/spend-log.js): 지갑 앱에 보이고, 폰 앱 결제도 적음
let SL = null; import(/* @vite-ignore */ U('lib/spend-log.js')).then(m => { SL = m; }, () => {});
let GD = null; import(/* @vite-ignore */ U('lib/game-day.js')).then(m => { GD = m; }, () => {}); // 31차 비평: 홈 화면 날짜는 게임 날짜 (시계를 밤에서 아침으로 넘기면 다음 날)
// 안전안내문자(lib/safety-alerts.js): 실황이 폭염, 한파, 대설, 초미세먼지 기준을 넘으면 그 시도 이름으로 하루 한 번씩
let SA = null; import(/* @vite-ignore */ U('lib/safety-alerts.js')).then(m => { SA = m; }, () => {});
// 깃든 몸의 다음 월급날(lib/kr-holidays.js daysToPay)과 이번 달 실수령(god/body.js monthOf, 모형 추정)
let HD = null, BD = null, lastPay = null; import(/* @vite-ignore */ U('lib/kr-holidays.js')).then(m => { HD = m; }, () => {}); import(/* @vite-ignore */ U('god/body.js')).then(m => { BD = m; }, () => {});
const hm = h => String(F(h)).padStart(2, '0') + ':' + String(F((h % 1) * 60)).padStart(2, '0');
const KEY = 'seoulworld-rpg.phone.v1', $ = id => D.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const mix = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ h >>> 16) >>> 0; }, mh = s => mix(hash(s));
const nextArr = (seed, h) => h - (Date.now() / 1e3 + hash(seed) % h) % h;
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const norm = s => s.toLowerCase().replace(/\s+/g, '');

// Compare projected code units in place, including untouched punctuation,
// Latin text and lone jamo. Overlapping prefixes may start at any position.
function initials(name, q) {
  if (q.length > name.length) return false;
  // Bound repeated prefix scans on unusually long pasted queries.
  if (q.length > 32) return name.replace(/[가-힣]/g, c => CHO[F((c.charCodeAt(0) - 44032) / 588)]).includes(q);
  scan: for (let i = 0; i <= name.length - q.length; i++) {
    for (let j = 0; j < q.length; j++) {
      const c = name.charCodeAt(i + j);
      const initial = c >= 44032 && c <= 55203 ? CHO.charCodeAt(Math.floor((c - 44032) / 588)) : c;
      if (initial !== q.charCodeAt(j)) continue scan;
    }
    return true;
  }
  return false;
}
export function match(t, q) {
  if (!q) return true;
  const name = norm(t);
  return name.includes(q) || (/[ㄱ-ㅎ]/.test(q) && initials(name, q));
}
// Nearby lists show only a few rows. Reject distant points before computing
// exact distances or checking shop hours. Equal distances keep source order.
export function nearestRows(points, pos, count, radius = Infinity, accept) {
  const out = [];
  if (count <= 0) return out;
  let limit = radius;
  for (const p of points) {
    const dx = p.x - pos.x, dz = p.z - pos.z;
    if (Math.abs(dx) >= limit || Math.abs(dz) >= limit) continue;
    const d = H(dx, dz);
    if (!(d < limit) || (accept && !accept(p))) continue;
    let lo = 0, hi = out.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (out[mid][0] <= d) lo = mid + 1;
      else hi = mid;
    }
    const row = out.length === count ? out.pop() : [];
    row[0] = d; row[1] = p;
    out.splice(lo, 0, row);
    if (out.length === count) limit = out[count - 1][0];
  }
  return out;
}

// 폰 시계는 게임 시계(__game.clockH: 깃든 시민의 일과 시계, 미니맵 시계)와 같다. 없을 때만 실제 한국 시각. 날짜(달력, 공휴일)는 실제 날짜
const kst = () => { const h = window.__game?.clockH?.(); if (!(h >= 0)) return new Date().toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }); const m = Math.floor(h * 60) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

// src/transit-points.js parseTransitPoints 복제 (STPT v1, Overture Maps 정류장, 대여소 점). 번들 밖이라 직접 읽는다.
// STPT v2 (빌드가 dist에서 바꿈, scripts/pack-chunks-v2.mjs): x, z, 이름 번호를 앞 점과의 차이(int16 감김, zigzag)로, 아래 바이트 줄과 위 바이트 줄로 나눠 둔다. v1 배치로 되돌린다
const stpt1 = (ab, o0 = 0, len = ab.byteLength) => {
  const s = new Uint8Array(ab, o0, len), t = s.slice(), n = new DataView(t.buffer).getUint32(8, true), oN = 16 + n * 5 + (n & 1);
  t[4] = 1; t[5] = 0;
  for (const o of [16, 16 + n * 2, oN]) for (let i = 0, p = 0; i < n; i++) { const z = s[o + i] | s[o + n + i] << 8; p = (p + (z & 1 ? -(z + 1) / 2 : z / 2)) & 65535; t[o + i * 2] = p & 255; t[o + i * 2 + 1] = p >> 8; }
  return t.buffer;
};
const parseSTPT = ab => {
  if (ab.byteLength > 16 && new Uint8Array(ab)[4] === 2) ab = stpt1(ab);
  const dv = new DataView(ab); if (ab.byteLength < 16 || dv.getUint32(0, true) !== 0x54505453 || dv.getUint16(4, true) !== 1) return null;
  const step = dv.getUint16(6, true) / 1000, count = dv.getUint32(8, true), nb = dv.getUint32(12, true);
  const oZ = 16 + count * 2, oK = oZ + count * 2, oN = oK + count + (count & 1), oS = oN + count * 2;
  if (!count || ab.byteLength < oS + nb) return null;
  const names = new TextDecoder().decode(new Uint8Array(ab, oS, nb)).split('\n'), pts = [];
  for (let i = 0; i < count; i++) pts.push({ k: dv.getUint8(oK + i), x: dv.getInt16(16 + i * 2, true) * step, z: dv.getInt16(oZ + i * 2, true) * step, name: names[dv.getUint16(oN + i * 2, true)] || '' });
  return pts;
};

export async function createPhone({ G, THREE, assetUrl = U, toast, safeTeleport, toggleCar, ws = {} }) {
  const jobOf = n => { const o = n?.occupation || '', N = typeof G.npc === 'function' ? G.npc() : G.npc; return N?.occ?.(n) ?? (o === '무직' ? '동네 주민' : o); }; // 31차 비평: 직업 글을 사람 창, 프로필, 폰 목록이 같게 ('Local resident'와 'Unemployed'가 엇갈렸다)
  const style = new Promise((onload, onerror) => mkEl('link', { rel: 'stylesheet', href: U('phone/phone.css'), onload, onerror }, D.head));
  const [J, { colors, art, extra }, { streetMap, portraits }, { phoneDestination }, { visitor }, { watchBody, walletHolder }] = await Promise.all([
    fetch(new URL('data/phone.json', D.baseURI)).then(r => r.json()),
    import('./icons.js'), import('./views.js'), import('../nav/landmark-entrance.js'), import('../lib/visitor.js'), import('../god/body-selection.js'), style,
  ]);
  const T = J.t, FA = J.fare, f = (k, v) => fmt(T[k], v);
  // 31차 비평: 터치 화면에는 키보드가 없으니 '내 차 부르기 (F)'의 키 글자를 뺀다
  if (D.body.classList.contains('mb-touch')) for (const k in T) if (typeof T[k] === 'string') T[k] = T[k].replace(/ \([A-Z]\)$/, '');
  J.apps = J.apps.filter(([id]) => !unavailable(id));
  J.dock = J.dock.filter(id => !unavailable(id));
  const WG = 'seoulworld-rpg.wage.v1', wageOf = () => { try { return JSON.parse(localStorage.getItem(WG)) || {}; } catch { return {}; } }, wageSet = o => { try { localStorage.setItem(WG, JSON.stringify(o)); } catch {} };
  const won = n => n.toLocaleString() + T.won, dist = m => (m < 1e3 ? R(m) + 'm' : (m / 1e3).toFixed(1) + 'km');
  const mmss = s => (s < 60 ? `<em>${s < 45 ? T.soon : F(s) + T.sec}</em>` : `<em>${F(s / 60)}${T.min}</em> ${F(s % 60)}${T.sec}`);
  const st = G.st, P = st.pos, O = G.manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  let ECO = null;
  import(U('lib/kr-life-economy.js')).then(m => { ECO = m; refresh(); }, () => {});
  // 나이별 지하철 요금: 개찰구와 같은 표(city-interact.json fare.age)와 계산(lib/age-fare.js). 깃든 시민 나이로
  let AF = null, AGE = null, CIJ = null, SH = null;
  import(U('lib/age-fare.js')).then(m => { AF = m; }, () => {});
  import(U('lib/shop-hours.js')).then(m => { SH = m; }, () => {});
  import(/* @vite-ignore */ U('lib/city-rules.js')).then(m => m.cityRules()).then(j => { CIJ = j; AGE = j.fare?.age || null; }, () => {});
  // 배달 앱: 지금 문 연 가게만 (가게에 들어갈 때와 같은 분류와 영업시간, lib/shop-hours.js isOpenAt). 표를 아직 못 읽었으면 모두
  const openNow = x => { if (!SH || !CIJ) return true; const k = CIJ.shop.find(([, re]) => re && new RegExp(re, 'i').test(x.name))?.[0] || 'food'; return SH.isOpenAt(k, gameHour() ?? 12, CIJ, Date.now(), x.name + '@' + Math.round(x.x) + ',' + Math.round(x.z)); };
  const curReg = () => {
    if (!ECO) return null;
    const profile = ECO.regionForArea?.(G.areaAt?.(P.x, P.z));
    if (profile) return profile;
    const r = ECO.detectRegion($('where')?.textContent || '');
    if (r.id !== 'national') return r;
    const [la, lo] = llNow();
    return ECO.detectRegion({ lat: +la, lon: +lo });
  };
  const gameHour = () => { const h = G.clockH?.(); return Number.isFinite(h) ? h : null; };
  // 30차 비평: 해 진 뒤(20:34)에도 하늘 말이 '☀️ 맑음'. 해가 진 동안(게임 시각, 그 자리 일몰 기준)에는 달로
  const skyNow = () => { const s = G.weather?.skyLabel || G.weather?.label || ''; if (!s.startsWith('☀️') || !sunT) return s; const [la, lo] = llNow().map(Number), t = sunT(la, lo), h = gameHour() ?? ((Date.now() / 36e5 + 9) % 24); return h < t.rise || h >= t.set ? '🌙' + s.slice(2) : s; };
  watchBody();
  const sv = ldJ(KEY, {}), write = data => !!walletHolder() && svJ(KEY, data), save = () => write(sv);
  sv.msgs ||= []; sv.shots ||= [];
  // 연락처, 메시지, 집, 전화번호는 지금 깃든 몸의 것이다 (public/god/body.js). 사진, 소리, 배경 같은 설정은 신(플레이어)의 것으로 남는다
  addEventListener('koop:body-save', event => { if (save() === false) event.preventDefault(); });
  addEventListener('koop:own-home', e => { sv.home = e.detail; save(); refresh(); }); // 첫 원룸과 이사 (public/life/own.js)
  let homeKind = null, homeSure = '';
  let owner = 0, chatU = null, typing = null;
  const payDate = (at = Date.now()) => new Date(at + 9 * 36e5).toISOString().slice(0, 10);
  addEventListener('koop:body', event => {
    ++owner;
    // The travel journal belongs to the player, but a ride in progress
    // cannot move the newly selected citizen or retain the old traffic graph.
    dropTransit();
    // A request can still be waiting for traffic, with no dispatch job to cancel yet.
    const old = trip; trip = null;
    old?.move?.abort(); old?.job?.cancel(); old?.live?.(true);
    if (old?.fading) fl.style.opacity = 0;
    // 다음 확인 전에 몸을 다시 바꿔도 정산이 끝난 시각 이후의 자정만 센다.
    const { id, at } = event.detail || {};
    lastPay = id && id !== 'me' ? { u: id, day: payDate(at) } : null;
    chatU = typing = subTarget = destination = pick = null;
    mealIndex = 0;
    const o = ldJ(KEY, {});
    if (event.detail?.rejoin) {
      // The other tab may have changed shared settings and photos too.
      for (const k of Object.keys(sv)) delete sv[k];
      Object.assign(sv, o);
      sv.shots ||= []; sv.ach ||= []; sv.cnt ??= {}; sv.voice ??= 1;
      sv.nextC ??= Date.now() + 6e5;
      sv.nextF ??= Date.now() + 15e4;
    } else for (const k of ['ct','msgs','unread','home','num','fam']) {
      if (o[k] === undefined) delete sv[k]; else sv[k] = o[k];
    }
    sv.ct ||= []; sv.msgs ||= []; delete sv.lastTap; save();
    if (appointment || nav?.present) setNav(null);
    if (pfU) pfClose();
    const hadCall = !!call;
    if (hadCall) endCall();
    // Even a closed phone keeps its DOM. Replace the previous person's
    // messages and draft even when the text field still has focus.
    journeyApp?.reset();
    if (cur === 'msg' || cur === 'regional' || hadCall) render();
    else refresh();
  });
  const dd = p => H(p.x - P.x, p.z - P.z), dir = p => J.dir[(R(atan2(p.x - P.x, P.z - p.z) / (PI / 4)) + 8) % 8]; // 18차 비평: +12로 방향이 거꾸로였다 (강남역에서 잠실이 '서'). 북이 -z, atan2 0이 북
  const near = (arr, n, r, accept) => nearestRows(arr, P, n, r, accept);
  // 19차 비평: 깃든 동안 받은 문자에 실제 시각(12. 19. 19:45)이 찍혀 게임 시계(15:10)와 달랐다. 깃든 동안은 게임 시각 (gh)
  const stampOf = x => x.gh != null ? `${String(Math.floor(x.gh) % 24).padStart(2, '0')}:${String(Math.floor(x.gh % 1 * 60)).padStart(2, '0')}` : new Date(x.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const msg = (from, t, u) => { const me = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life, gh = me ? gameHour() : null; sv.msgs.unshift({ from, t, u, at: Date.now(), ...(gh != null ? { gh: +gh.toFixed(3) } : {}) }); sv.msgs.length = N(sv.msgs.length, 30); sv.unread = (sv.unread || 0) + 1; save(); };

  // 업적: 폰에서 한 일을 세고(sv.cnt), 목표에 닿으면 보상을 지갑에 넣는다. 목록과 보상은 phone.json ach.
  sv.cnt ||= {}; sv.ach ||= [];
  // Family IDs survive an older slot without a contact relationship.
  // Incoming household news is never an introduction to a new citizen.
  const household = c => String(c.u).includes(':fam:');
  const achVal = k => k === 'chat' ? sv.ct.filter(c => !c.r && !household(c)).length : k === 'home' ? +!!(sv.home && !sv.home.own) : /* 업적은 신의 것: 깃든 몸이 원래 가진 지인과 집은 세지 않는다 */ k === 'gu' ? data.q?.stats?.().visitedDistricts || 0 : sv.cnt[k] || 0;
  const cnt = (k, n = 1, mx) => { sv.cnt[k] = mx ? X(sv.cnt[k] || 0, n) : (sv.cnt[k] || 0) + n; save(); achCheck(); };
  function achCheck() {
    for (const [id, e, n, , k, g, w] of J.ach) if (!sv.ach.includes(id) && achVal(k) >= g) {
      sv.ach.push(id); save(); toast(f('achT', { e, n }));
      if (w && data.q) { data.q.addWon(w); msg('🏆 ' + T.ach, f('achMsg', { n, p: won(w) })); }
    }
  }
  // 길안내 음성: 브라우저 음성 합성(ko-KR). 설정은 지도 앱에서 켜고 끈다.
  sv.voice ??= 1;
  const speak = (t, enabled = sv.voice) => { try { if (!enabled || !window.speechSynthesis) return; const en = window.__i18n?.on; const u = new SpeechSynthesisUtterance(en ? window.__i18n.tr(t) : t); u.lang = en ? 'en-US' : 'ko-KR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} };
  const relDir = a => Math.abs(a) > 2.4 ? T.vBack : a > .5 ? T.vRight : a < -.5 ? T.vLeft : T.vFwd;

  // 데이터: 장소 색인, 지하철(노선 순서 포함), 정류장/대여소 점. 필요할 때 한 번만 받는다.
  const data = {}, need = (k, fn) => { if (!(k in data)) { data[k] = undefined; fn().then(v => { data[k] = v; refresh(); }, () => { data[k] = null; }); } return data[k]; };
  let places = null;
  const allPlaces = () => places ||= [
    ...(G.manifest.places || []).map(p => { const [e, k] = J.kind[p.kind] || J.kind.place; return { name: p.name, x: p.x, z: p.z, e, k }; }),
    ...(ws.heroLandmarks || []).map(l => { const [x, z] = toXZ(l.lat, l.lon); return { name: l.name, x, z, e: '⭐', k: T.landmark + (l.gu || '') }; }),
    ...(G.manifest.namedBuildings || []).map(b => ({ name: b[3], x: b[0], z: b[1], approach: b[4] == null ? null : [b[4],b[5]], e: '🏢', k: T.bldg.trim(), h: R(b[2]) })), // 목록에는 높이를 쓰지 않는다 (거리와 헷갈림), 부동산 시세에만
  ];
  const find = (q, n = 30, r = 3e3) => {
    q = norm(q);
    if (!q) return near(allPlaces(), n, r);
    const out = []; for (const p of allPlaces()) if (match(p.name, q)) out.push([dd(p), p]);
    return out.sort((a, b) => a[0] - b[0]).slice(0, n);
  };
  const subway = () => need('sub', async () => {
    const s = await G.ensureSubway();
    const list = s.stations.map(t => ({ s: t, name: t.name, x: t.exitX ?? t.x, z: t.exitZ ?? t.z }));
    return { list, lines:s.lines, routes:s.routes, links:s.links, raw:s.stations, departures:s.departures };
  });
  const tp = () => need('tp', async () => {
    const t = parseSTPT(await fetch(assetUrl('data/seoul-transit-points.bin')).then(r => r.arrayBuffer())); if (!t) return null;
    const bus = [], bike = [];
    for (const p of t) if (p.k < 2) (p.k ? bike : bus).push(p);
    return { bus, bike };
  });
  // 서울 실제 대중교통(journey/seoul-transit-core.js, scripts/build-seoul-transit-real.mjs): 버스 노선, 배차, 첫차, 막차, 정류소 승하차와 지하철 시간표,
  // 역 승하차. 파일이 없으면 null 이라 아래 앱은 OSM 노선 번호(버스)나 배차 간격 예상치(지하철)로 돌아간다. TC 는 코어 모듈(시각, 시간표 함수)
  let TC = null;
  const core = async () => (TC ||= await import(U('journey/seoul-transit-core.js')));
  const rBus = () => need('rbus', async () => (await core()).loadBusReal(assetUrl('data/seoul-bus-real.json')));
  const rSub = () => need('rsub', async () => { await core(); return (await import(U('journey/rail-timetable.js'))).loadRail(assetUrl('data/seoul-rail-times.bin')); });
  // 실제 버스 자료가 없을 때: 정류장 쉘터 글자와 같은 OSM 정류장(public/busb 4 km 타일, route_ref 실제 노선 번호). 플레이어 둘레 3x3 타일
  const osmStops = () => {
    const gx = F(P.x / 4000), gz = F(P.z / 4000), k = 'osmb' + gx + ',' + gz;
    return need(k, async () => {
      const ix = (await fetch(U('data/bus-boards.json')).then(r => r.json())).s || [], ks = [];
      for (let i = 0; i < ix.length; i += 2) if (Math.abs(ix[i] - gx) <= 1 && Math.abs(ix[i + 1] - gz) <= 1) ks.push(ix[i] + '_' + ix[i + 1]);
      const out = [];
      for (const o of await Promise.all(ks.map(t => fetch(U(`busb/b_${t}.json`)).then(r => r.json(), () => ({})))))
        for (const c in o) for (const [x, z, name, ref, rs] of o[c]) out.push({ x, z, name, ref, rs: rs ? rs.split(';') : [] });
      return out;
    });
  };
  // OSM 노선 번호의 차체 색 무리(서울 시내버스 번호 체계): 3자리 간선, 9xxx와 M 광역, 4자리와 마을버스 지선, 2자리 순환
  const osmColor = no => /^\d{3}$/.test(no) ? 'blue' : /^(9\d{3}|M\d+)$/.test(no) ? 'red' : /^\d{2}[A-Z]?$/.test(no) ? 'yellow' : 'green';
  const inSvc = (r, now) => { const t = now < 180 ? now + 1440 : now; return !(r.first >= 0) || !(r.last >= 0) || (t >= r.first && t <= r.last); };
  const ymTxt = ym => (ym ? f('ymFmt', { y: String(ym).slice(0, 4), m: +String(ym).slice(4, 6) }) : T.noYm);
  const crowdTxt = (v, q, key) => (v >= 0 && q ? f(key, { n: R(v).toLocaleString(), c: T.crowd[TC.crowdLevel(v, q)] }) : '');
  const quests = () => need('q', () => G.ensureQuests());
  const pay = (w, what) => {
    const q = data.q; if (!q) { toast(T.noWallet); quests(); return false; }
    if (!q.addWon(-w)) { toast(f('poor', { w: what, f: won(w), b: won(q.state.won) })); return false; }
    SL?.logSpend('📱', what, w); return true;
  };
  // 개찰구에서 쓴 K-패스의 지난달 환급을 확인한다.
  const kpRec = w => {
    if (!KP) return; const s0 = ldJ('seoulworld-rpg.kpass.v1', null); if (!(w > 0) && !(s0?.trips?.length && s0.m !== KP.monthKey())) return; /* 0이면 달이 바뀌었을 때 정산만 */
    const { s, done } = KP.kpassAdd(s0, w, gameHour() ?? 12, (curReg()?.label || '서울').split(' ')[0]); svJ('seoulworld-rpg.kpass.v1', s);
    if (!done) return;
    const npc = typeof G.npc === 'function' ? G.npc() : G.npc, home = KP.kpassHome(npc?.life?.n), r = KP.kpassRefund(done, KP.kpassCat(+npc?.life?.n?.age, done, home), home);
    if (r.won > 0 && data.q?.addWon?.(r.won) !== false) msg(T.kpT, f('kpBack', { k: r.n, n: won(r.won) }));
  };

  // 가게(공공데이터 상가정보, 청크별 s_*.json: [x, z, 각도, 업종, 이름]). 업종 0 음식, 4 생활서비스(공인중개사 포함).
  const shopC = new Map(), shops = () => {
    const tx = F(P.x / 500), tz = F(P.z / 500), k = 'sh' + tx + ',' + tz;
    return need(k, async () => {
      const out = [];
      await Promise.all([-1, 0, 1].flatMap(a => [-1, 0, 1].map(async b => {
        const key = `${tx + a},${tz + b}`, f = G.manifest.chunks?.[key]?.sFile; if (!f) return;
        if (!shopC.has(key)) shopC.set(key, fetch(assetUrl('chunks/' + f)).then(r => (r.ok ? r.json() : []), () => []));
        const rows = await shopC.get(key), points = G.manifest.stationShopPoints?.[f];
        for (const r of points ? rows.concat(points) : rows) if (r[4] && r[4] !== '업소명없음') out.push({ x: r[0], z: r[1], c: r[3], name: r[4] });
      })));
      return out;
    });
  };
  const menuOf = n => J.menu.find(m => !m[0] || new RegExp(m[0], 'i').test(n));

  // 곡을 고른 뒤에만 음원을 받는다. 차량에서 켠 곡도 같은 재생기에 나타난다.
  let ac = null, mus = null, vol = sv.vol ?? .5, music = null, musicP = null, musicError = false;
  const warmMusic = () => {
    musicError = false;
    if (!musicP) musicP = import(U('phone/music.js')).then(mod => {
      music = mod.musicApp({ view, T, visible: () => open && cur === 'music' && !call, volume(v) { sv.vol = vol = v; save(); }, changed(now) {
        const prev = mus;
        mus = now;
        if (open && !cur && !call && prev?.i !== now?.i) refresh();
      } });
      if (cur === 'music') refresh();
    }).catch(() => {
      musicP = null; musicError = true;
      if (cur === 'music') refresh();
    });
    return wait;
  };

  // 배달: 주문 후 거리만큼 기다리면 도착
  let pick = null, order = null;
  // 길안내: 화면 위쪽 나침반 칩, 카메라 기준 방향 화살표.
  // A route, a message or a preview cannot create or fulfil a promise.
  // Only the accepted call can, for one visit and one body.
  let nav = null, appointment = null;
  const expired = () => {
    const h = gameHour();
    return !appointment.here() || h != null && (h < appointment.start || h >= appointment.end);
  };
  addEventListener('koop:face-talk', e => {
    if (appointment && appointment.u === e.detail && appointment.near() && !expired()) {
      appointment.met();
      setNav(null); cnt('meet'); toast(T.met);
    }
  });
  const navEl = mkEl('div', { id: 'ph-nav', innerHTML: '<i>⬆</i><span></span><small></small><time></time>' }, D.body);
  const travel = G.map?.travel && mkEl('button', { type:'button', textContent:'자동 이동' }, navEl);
  if (travel) travel.onclick = () => { G.map.travel(nav); travel.blur(); };
  const navPoint = () => st.mode === 'walk' && nav.walkTo || nav;
  const setNav = (p,follow) => {
    // Looking up the same person again must not cancel their accepted call.
    if (appointment && appointment.u === follow) p = appointment;
    else { appointment?.release(); appointment = null; }
    const next = phoneDestination(p,nav,G.landmarks);
    if (nav && nav !== next && G.map?.dest === nav) G.map.clearDest();
    nav = next;
    if (G.map) {
      G.map.phoneGoal = nav;
      if (p?.route) G.map.dest = nav;
    }
    import(/* @vite-ignore */ U('nav/street-route.js')).then(m => m.follow(G)).catch(() => {}); // the way over the streets for the maps
    navEl.style.display = nav ? 'grid' : 'none';
    if (!nav) return;
    navEl.children[1].textContent = nav.name;
    const d = dd(navPoint());
    navEl.children[2].textContent = dist(d);
    navEl.children[3].textContent = p.near && p.end != null ? '~' + hm(p.end) : '';
    nav.th = J.vTh.findIndex(t => t < d);
    if (!p.near && !p.quiet) toast(f('navGo', { n: nav.name }));
    speak(f('vStart', { n: nav.name, d: dist(d).replace('km', T.vKm).replace('m', T.vM) }));
  };

  // Every Seoul dock is at least 2 km inside this range. The bake
  // excludes regional docks within 2 km of it, so a search needs one source.
  const limits = J.seoulBikeBounds;
  const regionalBike = () => limits && (P.x < limits[0] || P.z < limits[1] || P.x > limits[2] || P.z > limits[3]);
  const bikeTitle = () => window.__i18n?.on ? 'Bike share' : '공공자전거';
  let dockLoad, dockPins;
  function releaseDocks() {
    dockLoad?.controller.abort();
    dockLoad = dockPins = null;
  }
  async function bikeTrips() {
    const task = dockLoad;
    if (!task?.lookup || task.opening) return;
    task.opening = true;
    refresh();
    try {
      await task.lookup.openTrips({
        position: P, goal: nav && navPoint(), signal: task.controller.signal,
        mark: p => { if (task === dockLoad && cur === 'bike' && open) setNav(p); },
      });
    } catch {
      if (task === dockLoad) toast(T.noData);
    } finally {
      task.opening = false;
      if (task === dockLoad) refresh();
    }
  }
  function regionalStations() {
    if (dockLoad) return dockLoad.lookup;
    const controller = new AbortController();
    const task = dockLoad = { controller };
    Promise.all([
      import(/* @vite-ignore */ U('phone/regional-docks.js')),
      fetch(assetUrl('data/regional-docks.json'), { signal:controller.signal }),
    ]).then(async ([mod,response]) => {
      if (task === dockLoad) task.lookup = await mod.readDocks(response);
    }).catch(() => {
      controller.abort();
      task.lookup = null;
    }).finally(() => {
      if (task === dockLoad && open && cur === 'bike') refresh();
    });
  }

  // 따릉이: 걷기 속도를 자전거 속도로 바꾸고(walking.js st.bike) 발 아래에 자전거를 붙인다(st.onWalk).
  // 모양은 길가 따릉이와 같은 원본(traffic-ext/bicycle.js share)이고, 바퀴와 크랭크는 지나온 거리만큼 돈다. 타는 사람은 내 아바타다.
  let bikeM = null, fallenBike = null, bikeKit = null, ridePose = null, rolled = 0; const turn = { value: [0, 0] };
  const mkBike = () => {
    const g = new THREE.Group(), lib = G.THREE; G.scene.add(g);
    Promise.all([import(/* @vite-ignore */ U('traffic-ext/bicycle.js')), import(/* @vite-ignore */ U('traffic-ext/cycle-rider.js'))]).then(async ([b, r]) => {
      const level = b.detailed(G.scene) ? 'detail' : 'plain';
      await b.bikesShaped('share', level);
      bikeKit = { F: b.FIT.share, fit: r.fitCyclist };
      const o = new lib.Mesh(b.bikeGeometry(lib, 'share', level), b.bikeMaterial(lib, 'share', turn)); o.castShadow = true; g.add(o);
    }).catch(() => {});
    return g;
  };
  const leaveSaddle = () => { ridePose?.pose.release(); ridePose = null; };
  // 아바타 동작이 끝난 뒤(carjack.js) 불려, 내 아바타를 안장과 손잡이, 도는 페달에 맞춘다
  st.bikePose = person => {
    if (st.bike && bikeM && !fallenBike && st.mode === 'walk') bikeM.visible = !st.seat && !st.swimP?.on; // 헤엄치는 동안에는 자전거를 거둔다: 아바타가 물가의 안장에 남아 있었다
    const w = st.bike && st.mode === 'walk' && bikeKit && bikeM?.visible && !fallenBike && person?.children.find(o => o.visible && o.getObjectByProperty('isSkinnedMesh', true));
    if (!w) { if (ridePose) leaveSaddle(); return; }
    if (ridePose && (ridePose.w !== w || !ridePose.scale.equals(w.scale))) leaveSaddle();
    if (!ridePose) { const pose = bikeKit.fit(G.THREE, w, bikeKit.F); if (!pose) return; ridePose = { w, pose, scale: w.scale.clone() }; }
    ridePose.pose(turn.value[1]);
    w.userData.settle?.();
    person.position.copy(bikeM.position); person.position.y -= w.position.y;
  };
  // Keep the rental running during a fall. The rider and bicycle land separately.
  st.dropBike = (vx,vz,vy) => {
    if (!st.bike || !bikeM || fallenBike) return;
    fallenBike = { vx, vz, vy, floor: bikeM.position.y, time: 0 };
    st.bike = false;
  };
  const onWalk = (person, mv) => {
    // The vehicle interaction can still call this delegate after parking
    // or returning the bike. A fall keeps the pass bound until recovery.
    if (!currentPark || st.parkBike !== currentPark) return;
    if (fallenBike) {
      const b = fallenBike, dt = st.bikeDt || 1/60, p = bikeM.position;
      b.time += dt;
      p.x += b.vx*dt; p.z += b.vz*dt; b.vy -= 9.81*dt;
      b.floor = G.surfaceAt?.(p.x,p.z,b.floor,1.5) ?? b.floor;
      p.y = Math.max(b.floor+.21,p.y+b.vy*dt);
      if (p.y <= b.floor+.21) {
        const k = Math.exp(-5*dt);
        b.vx *= k; b.vz *= k; b.vy = 0;
      }
      bikeM.rotation.z = Math.min(Math.PI/2,b.time*5);
      if (b.time < 3) return;
      bikeM.rotation.z = 0; fallenBike = null; st.bike = true;
    }
    const far = Math.hypot(person.position.x - bikeM.position.x, person.position.z - bikeM.position.z);
    bikeM.position.copy(person.position); bikeM.rotation.y = st.yaw; bikeM.visible = true;
    if (bikeKit && far < 3) { rolled = (rolled + far / bikeKit.F.R) % (2 * PI * bikeKit.F.ratio); turn.value[0] = rolled; turn.value[1] = rolled / bikeKit.F.ratio; }
    const u = person.userData, s = sin(st.walkPhase * .5) * (mv ? .42 : 0);
    person.position.y += .12; u.la.rotation.x = u.ra.rotation.x = -1.05; u.ll.rotation.x = -.95 + s; u.rl.rotation.x = -.95 - s;
  };
  // The rental belongs to the player. Only bind a rider while pedalling.
  // A parked pass stores one timestamp, so reloading needs no ticking clock.
  let currentPark;
  const bikeOn = on => {
    fallenBike = null;
    if (bikeM) bikeM.rotation.z = 0;
    if (on) {
      // A pending entrance may own a previous rental. Even resuming the
      // same pass starts a new ride, so old park actions must expire.
      const park = () => st.parkBike === park && parkBike();
      currentPark = park;
      st.bike = true; st.onWalk = onWalk; st.parkBike = park;
      (bikeM ||= mkBike()).visible = true;
    } else {
      if (st.onWalk === onWalk) st.onWalk = null;
      if (currentPark && st.parkBike === currentPark) { st.bike = false; st.parkBike = null; }
      currentPark = null;
      leaveSaddle();
      if (bikeM) bikeM.visible = false;
    }
  };
  const bikeTime = () => X(0, (sv.bikeParked || Date.now()) - sv.bike) / 6e4;
  const bikeExtra = minutes => X(0, ceil((minutes - 60) / 5)) * 200;
  function setPass(start, paused, fee, what) {
    const rental = { ...sv, bike: start };
    if (paused) rental.bikeParked = paused;
    else delete rental.bikeParked;
    // Check that the new pass can be saved before charging the wallet.
    if (!write(rental)) { toast('자전거 이용 상태를 저장할 수 없어요'); return false; }
    if (fee && !pay(fee, what)) { save(); return false; }
    sv.bike = start;
    if (paused) sv.bikeParked = paused;
    else delete sv.bikeParked;
    bikeOn(!!start && !paused);
    return true;
  }
  function parkBike() {
    if (!sv.bike || sv.bikeParked) return true;
    if (!setPass(sv.bike, X(sv.bike, Date.now()))) return false;
    toast('🚲 이용 시간을 멈췄어요. 휴대폰 교통에서 다시 타세요.');
    return true;
  }
  const canPedal = () => st.mode === 'walk' && st.onGround !== false && !st.seat && !st.airRide &&
    !st.metro && !st.home?.active && !G.interact?.inside && !G.traffic?.riding && !trip && !regional?.riding && !st.swimP;
  if (!Number.isSafeInteger(sv.bikeParked) || !sv.bike || sv.bikeParked < sv.bike) delete sv.bikeParked;
  if (sv.bike && !sv.bikeParked) bikeOn(true);

  // 택시: 부르면 가장 가까운 길가로 실제로 달려온다. 걸어가 뒷문을 열고 타고(traffic-ext/called-taxi.js), 요금은 내릴 때 온 만큼 낸다.
  // 택시가 올 수 없는 곳(길 자료가 없는 섬 등)에서만 예전처럼 바로 옮겨 준다. 지역별 요금표와 심야할증(추정) 반영.
  let trip = null;
  // 시계외 할증(lib/taxi-out.js, city-interact.json fare.outCity): 탄 시도 밖 몫만 20 %. 시군구 자료는 처음 택시 요금을 볼 때 받음
  let TO = null, GU = null, guL = false;
  const outOf = (p, fare) => {
    if (!guL) { guL = true; import(/* @vite-ignore */ U('lib/taxi-out.js')).then(m => { TO = m; }, () => {}); fetch(new URL('data/gov/korea-gov.json', D.baseURI)).then(r => r.json()).then(j => { GU = j.units; }, () => {}); }
    const OC = CIJ?.fare?.outCity; if (!TO || !GU || !OC) return fare;
    const sh = TO.outShare(GU, llNow().map(Number), [O.lat - p.z / O.kz, O.lon + p.x / O.kx], OC.exempt);
    return sh > 0 ? TO.outFare(fare, 1, sh, OC) : fare;
  };
  const taxiInfo = p => {
    const r = curReg();
    if (ECO && r) { const i = ECO.calcTaxiFare({ distM: dd(p), region: r, hour: gameHour(), isNight: G.env.tod === 'night' }); return i && Number.isFinite(i.fare) ? { ...i, fare: outOf(p, i.fare) } : i; }
    const fare = outOf(p, R((FA.taxi + X(0, ceil((dd(p) * 1.3 - 1600) / 131)) * 100) * (G.env.tod === 'night' ? 1.2 : 1) / 100) * 100);
    return { fare, base: FA.taxi, baseM: 1600, stepM: 131, nightRate: G.env.tod === 'night' ? 1.2 : 1, platePrefix: '서울' };
  };
  // 18차 비평: 목록에 보인 값(17,200원)과 낸 값(16,200원)이 달랐다 (보인 뒤 시계, 할증 자료, 자리가 바뀜). 3분 안에 50 m 안에서 부르면 보인 값을 그대로 받는다
  const quoted = new Map();
  const taxiFare = p => { const f0 = taxiInfo(p).fare; quoted.set(p.name + '|' + R(p.x) + '|' + R(p.z), [f0, P.x, P.z, performance.now()]); return f0; };
  // 깃든 시민의 자리: [아이콘, 이름표, {name, x, z}]. 지금 할 일(npc-ui life.goal), 집, 직장 순. 50 m 안에 겹치면 앞 줄에 이름표만 더한다
  let pinK = '';
  const lifePin = () => { const p = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.pin; return p && Number.isFinite(p.x) ? p : null; };
  const taxiPins = () => {
    const L = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life, an = L?.n?.anchors; if (!an) return [];
    const out = [], add = (e, lb, a) => {
      if (!a) return; const [x, z] = a.x != null ? [a.x, a.z] : Number.isFinite(a.lat) ? toXZ(a.lat, a.lon) : []; if (!Number.isFinite(x)) return;
      const o = out.find(r => H(r[2].x - x, r[2].z - z) < 50); if (o) return void (o[1] += ', ' + lb);
      out.push([e, lb, { name: String(a.name ?? a.label ?? lb).replace(/\s*\d+층.*$/, '') || lb, x, z, talk: !!a.talk }]);
    };
    add('🎯', T.pinGoal, L.goal); add('🏠', T.pinHome, an.home); add('💼', T.pinWork, an.work);
    return out;
  };
  const callTaxi = (p, given) => { // given: 길에서 잡은 택시(city-interact.js)가 이미 보여 준 요금과 걸리는 분
    if (trip) return toast(T.taxiBusy);
    if (dd(p) < 300) return void (destination = null, close(), setNav(p)); // 300m 안은 택시 대신 걸어서 길안내: 폰을 닫아 길이 보이게, 답은 화면 알림으로
    if (given?.q) data.q ||= given.q;
    if (!data.q) { toast(T.noWallet); quests(); return; }
    const info = taxiInfo(p), qv = quoted.get(p.name + '|' + R(p.x) + '|' + R(p.z)), fare = given?.fare ?? (qv && performance.now() - qv[3] < 18e4 && H(qv[1] - P.x, qv[2] - P.z) < 50 ? qv[0] : info.fare);
    if (data.q.state.won < fare) return void toast(f('poor', { w: T.taxi, f: won(fare), b: won(data.q.state.won) }), true);
    const plate = f('plate', { r: info.platePrefix, a: 10 + hash(p.name) % 80, b: 1000 + hash(p.name + 'n') % 9000 });
    // 걸리는 분: 잡는 데 4분 + 도로 거리(직선 x 1.3) / 그 시각 도로 속도(city-interact.json taxiSpeed, 서울시 2024 통행속도). 개찰구 쪽 택시와 같은 셈
    const S = CIJ?.taxiSpeed, h = gameHour() ?? 12, kmh = !S ? 22 : SH?.roadKmh ? SH.roadKmh(S, h, Date.now(), !!SH.inCore && (SH.inCore(S, O.lat - p.z / O.kz, O.lon + p.x / O.kx) || SH.inCore(S, ...llNow().map(Number)))) : S.peak.find(([a, b]) => a <= h && h < b)?.[2] ?? S.wd;
    destination = null;
    trip = { p, fare, here: visitor({ G: () => G }), base: N(fare, info.base || FA.taxi), plate, tariff: { base: info.base || FA.taxi, baseM: info.baseM || 1600, stepM: info.stepM || 131, nightRate: info.nightRate || 1 }, min: given?.min ?? Math.round(4 + dd(p) * 1.3 / 1e3 / kmh * 60) }; close(); toast(f('taxiOk', { p: plate })); // 폰을 닫고 배차 답은 화면 알림으로
    ride(trip); return true;
  };
  // 내릴 때 낸다. 도중에 내리면 온 만큼(기본요금부터), 그사이 돈을 써서 모자라면 있는 만큼만
  const payTaxi = (tp, share = 1) => {
    const q = data.q, w = N(q?.state.won ?? 0, tp.due ?? X(tp.base, R(tp.fare * share / 100) * 100)); if (w > 0 && q.addWon(-w)) SL?.logSpend('🚕', T.taxi, w); return w;
  };
  const fl = mkEl('div', { id: 'ph-fl' }, D.body);
  // The screen is black meanwhile: a file that never answers must not keep it so
  // Cancelling only the wait lets a late terrain tile move the next citizen.
  const arrive = async (tp, onMove) => {
    const { p } = tp, move = tp.move = new AbortController();
    const beforeMove = () => trip === tp && tp.here() && !st.seat && st.parkBike?.() !== false;
    const cancelled = new Promise(r => move.signal.addEventListener('abort', () => r(false), { once: true }));
    const timer = setTimeout(() => move.abort(), 20000);
    try {
      return await Promise.race([safeTeleport(p.x, p.z, p.name, undefined, undefined, { signal: move.signal, beforeMove, onMove }), cancelled]);
    } finally { clearTimeout(timer); tp.move = null; }
  };
  const finishTaxi = async (tp, result, share) => {
    if (trip !== tp) return;
    const { p, plate, min } = tp, left = dd(p);
    // 여럿이 함께 하는 세계에서 실제로 달린 택시: 미터(phone/taxi-meter.js)로 달린 만큼. 길이 끊겨 건너뛰는 나머지는 예상 요금과 같은 셈(직선거리 x 1.3),
    //   시계외 할증 몫 k는 보여 준 예상 요금과 미터로 다시 셈한 예상의 비(단순화). 보여 준 예상 요금보다 더 받지 않는다
    const mt = tp.live && tp.meter && TM ? tp.meter : null;
    if (mt) {
      mt.hopM = result === 'arrived' && left > 150 ? left * 1.3 : 0;
      const e0 = TM.meterFare({ m: (tp.d0 || 0) * 1.3 }, tp.tariff);
      tp.due = TM.meterFare(mt, { ...tp.tariff, k: N(1.6, X(1, tp.fare / e0)), cap: tp.fare });
    }
    tp.live = tp.job = null;
    const hop = result === 'hop';
    if (hop) { tp.fading = true; fl.style.background = '#000'; fl.style.opacity = 1; close(); }
    try {
      if (hop) await new Promise(r => setTimeout(r, 450));
      if (trip !== tp || hop && !tp.here()) return;
      // The rider can already be at the destination while its buildings are loading.
      // Ending that wait must neither undo the trip nor bill the next citizen.
      let paid;
      const settleFare = () => {
        if (trip !== tp || paid !== undefined) return;
        paid = payTaxi(tp, share);
        cnt('taxi');
        if (hop && min && G.online?.hour == null) (typeof G.npc === 'function' ? G.npc() : G.npc)?.advClock?.(min);
      };
      if (hop || (result === 'arrived' && left > 150)) {
        const ok = await arrive(tp, settleFare);
        if (ok === false && paid === undefined) {
          if (trip === tp && tp.here()) {
            if (tp.retryBike && tp.retryBike === sv.bikeParked) setPass(sv.bike, 0);
            toast(T.taxiCancelled);
          }
          return;
        }
      }
      if (trip !== tp) return;
      settleFare();
      if (result !== 'exit' && nav && H(nav.x - p.x, nav.z - p.z) < 60) setNav(null);
      const km = mt && T.taxiOffM ? dist(mt.m + mt.hopM) : null; // 미터로 낸 탑승: 달린 거리도 알린다
      msg('🚕 ' + T.taxi, result === 'exit' ? f(km ? 'taxiOffM' : 'taxiOff', { p: plate, n: p.name, d: dist(left), f: won(paid), m: km }) : f(km ? 'taxiDoneM' : 'taxiDone', { p: plate, n: p.name, f: won(paid), m: km }));
      if (result !== 'exit') toast(f('taxiPaid', { n: p.name, f: won(paid) }));
      if (result === 'walk' && left > 40 && !nav) setNav(p); // 내린 길가에서 문 앞까지는 걷는다
    } finally {
      if (trip === tp) { if (hop) fl.style.opacity = 0; trip = null; }
    }
  };
  // The rider may choose another destination before dispatch or car
  // loading finishes. Never use this check after our own teleport moves.
  const waiting = tp => {
    if (trip !== tp) return false;
    if (tp.here()) return true;
    trip = null; refresh();
    return false;
  };
  const ride = async tp => {
    const T0 = await G.ensureTraffic?.().catch(() => null); let left = 100; while (waiting(tp) && T0 && !T0.dispatch?.taxi && left--) await new Promise(r => setTimeout(r, 100)); // 출동 모듈을 받는 동안
    if (!waiting(tp)) return;
    tp.job = T0?.dispatch?.taxi?.call({ here: tp.here, to: p2(tp.p), plate: tp.plate, onEnd: (why, share) => {
      if (trip !== tp) return;
      if (why === 'none') return void oldRide(tp);
      if (why === 'left') { trip = null; refresh(); return; } // 타지 않았다: 요금이 없다
      finishTaxi(tp, why === 'skip' ? 'hop' : why === 'arrived' ? 'walk' : 'exit', why === 'exit' ? share : 1);
    } });
    if (!tp.job) await oldRide(tp); else refresh();
  };
  const p2 = p => ({ x: p.x, z: p.z });
  let TM = null; // phone/taxi-meter.js: 여럿이 함께 하는 세계의 실제 주행에서만 받는다
  const carPos = () => st.mode === 'drive' && st.car?.pos || P;
  const oldRide = async tp => {
    if (!waiting(tp)) return;
    tp.job = null;
    if (st.seat) { trip = null; toast(T.taxiCancelled); refresh(); return; }
    close();
    if (G.online?.hour != null) {
      const taxi = await import(/* @vite-ignore */ U('phone/taxi.js')).catch(() => null);
      TM ||= await import(/* @vite-ignore */ U('phone/taxi-meter.js')).catch(() => null);
      if (!waiting(tp)) return;
      // An unavailable driver can still fall back to a jump. Undo only
      // this automatic pause if neither way of leaving succeeds.
      const boarded = await taxi?.boardPhoneTaxi(G, tp.p, toggleCar, () => trip === tp && tp.here(),
        () => { tp.retryBike = sv.bikeParked; });
      if (boarded === false) { if (trip === tp) trip = null; return; } // refused, not a reason to teleport
      tp.live = boarded;
      if (boarded && TM) { const c = carPos(); tp.d0 = dd(tp.p); tp.meter = TM.newMeter(c.x, c.z, performance.now() / 1e3); }
      if (trip !== tp) { tp.live?.(true); return; }
    }
    if (!tp.live && waiting(tp)) await finishTaxi(tp, 'hop');
  };

  // 카메라: 지금 화면을 찍어 폰 앨범(최대 12장)에 저장한다.
  const fulls = new Map();
  const snap = () => {
    const r = G.renderer, c = r.domElement; r.render(G.scene, G.camera);
    const fc = mkEl('canvas', { width: c.width, height: c.height }), x = fc.getContext('2d'), fx = J.camF[sv.fx || 0];
    x.filter = fx[2]; x.drawImage(c, 0, 0); x.filter = 'none';
    if (fx[3]) { const g = x.createRadialGradient(c.width / 2, c.height / 2, N(c.width, c.height) * .35, c.width / 2, c.height / 2, H(c.width, c.height) * .55); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${fx[3]})`); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    if (sv.stamp) { const z = R(c.height / 22); x.font = `700 ${z}px ui-monospace, monospace`; x.textAlign = 'right'; x.fillStyle = '#ffb347'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.fillText(new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }), c.width - z, c.height - z); }
    const full = fc.toDataURL('image/jpeg', .9), s = N(c.width, c.height), t = mkEl('canvas', { width: 240, height: 240 });
    t.getContext('2d').drawImage(fc, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, 240, 240);
    const id = Date.now();
    sv.shots.unshift({ id, where: $('where')?.textContent || '', img: t.toDataURL('image/jpeg', .72) }); sv.shots.length = N(sv.shots.length, 12); fulls.set(id, full); save();
    fl.style.background = '#fff'; fl.style.opacity = .85; setTimeout(() => (fl.style.opacity = 0), 90);
    globalThis.__koopSfx?.cue?.('shutter', .6); // 국내 휴대폰은 촬영음이 늘 난다(public/sfx, 효과음을 켰을 때만)
    if (data.q?.activeMission?.kind === 'photo') data.q.capturePhoto();
    toast(T.snapT); cnt('shot'); refresh();
  };

  // 화면 틀
  const root = $('ph') || mkEl('div', { id: 'ph', inert: true }, D.body);
  root.innerHTML = '<div class=ph-b><div class=ph-s><div class=ph-st><span></span><span><svg width="18" height="13" viewBox="0 0 18 13" fill="currentColor"><path d="M0 13V9h3v4zm4 0V6h3v7zm4 0V3h3v10zm4 0V0h3v13z"/></svg> 5G <svg width="23" height="12" fill="currentColor"><rect x=".5" y=".5" width="19" height="11" rx="3" fill="none" stroke="currentColor"/><rect x="2" y="2" width="15" height="8" rx="2"/><path d="M21 4h2v4h-2z"/></svg></span></div><div class=ph-pl aria-live=off></div><div class=ph-nt role=status></div><div class=ph-v></div><div class=ph-hb></div></div></div>';
  const scr = root.querySelector('.ph-s'), view = root.querySelector('.ph-v'), tm = root.querySelector('.ph-st span');
  // 22차 비평: 폰에서 폰 화면이 장소 카드(#where)를 덮어 지금 자리가 안 보였다. 폰(터치)에서는 상태 표시줄 아래 한 줄로 늘 보인다
  const plEl = root.querySelector('.ph-pl'), placeLine = () => { if (!plEl) return; const t = (D.getElementById('where')?.textContent || '').replace(/\s+/g, ' ').trim(); if (plEl.textContent !== t) plEl.textContent = t; };
  let open = false, cur = null, acts = [], q = '';
  const A = fn => (acts.push(fn), acts.length - 1);
  const btn = (l, fn, c = '', dis) => `<button class="btn ${c}" data-k=${A(fn)}${dis ? ' disabled' : ''}>${l}</button>`;
  const row = (e, t, s, r, fn, pl) => `<button class=row data-k=${A(fn)}><span class=e>${e}</span><span class=t><b${pl ? ' ' + (pl === true || pl === 1 ? 'data-pl' : pl) : ''}>${esc(t)}</b>${s ? `<small>${s}</small>` : ''}</span><span class=r>${r || ''}</span></button>`;
  const card = (h, b, cls = '') => `<div class="card ${cls}"><h4>${h}</h4>${b}</div>`, m = s => `<span class=m>${s}</span>`, note = s => `<div class=note>${s}</div>`;
  const arr = (a, b) => `<div class=arr><span>${a}</span><span>${b}</span></div>`, h4 = s => `<h4 style="margin:12px 2px 6px">${s}</h4>`;
  const wait = card('', m(T.loading)), stnNav = n => ({ ...n, name: n.name + T.stnSfx });
  const lnB = (id, L) => `<span class=ln style="background:${L[id]?.color || '#64748b'}">${esc(String(id).replace('신분당', '신'))}</span>`;
  // 영어 화면: 장소 이름은 사전이나 로마자로 (번역기는 이름처럼 보이지 않는 이름을 한국어로 둠, 4차 비평: 택시 목적지 19곳 중 7곳 한국어)
  // 10차 비평: 외래어 이름은 로마자 대신 사전 조각이나 종류('Building')로, 띄어쓰기만 다른 이름은 한 줄, 영어로 같아진 줄은 번호를 붙여 구분
  const nm = (t, e) => { const I = window.__i18n; return I?.on && /[가-힣]/.test(t) ? (I.place ? I.place(t, e === '🏢' ? 'Building' : '') : I.en(t)) : t; };
  const once = l => { const s = new Set(); return l.filter(([, p]) => { const k = p.name.replace(/\s+/g, ''); return !/^(?:\d+(?:동|호)?|명소.*)$/.test(k) && !s.has(k) && s.add(k); }); }; // 18차: 동 번호('101')와 이름 없는 명소 자리('명소 서울 종로구')는 목적지 줄에서 뺀다 // 이름이 같은 곳은 가까운 하나만 (5차 비평), 띄어쓰기만 다른 것도
  // 16차 비평: 택시 줄 'SK Leaders View Building' 아래 다시 'Building'. 이름이 이미 그 종류 말로 끝나면 종류를 빼고 방향만
  const kindSub = (t, k) => { const e = window.__i18n?.on ? window.__i18n.tr(k) : k; return k && (t.endsWith(k) || e && t.toLowerCase().endsWith(String(e).toLowerCase())) ? '' : `${esc(k)}<span>, </span>`; };
  const placeRows = (fn, extra, pick = l => l, pre = '') => { const n = new Map(); return pre + pick(once(find(q))).map(([d, p]) => { let t = nm(p.name, p.e); const k = t.replace(/\s+/g, '').toLowerCase(), c = (n.get(k) || 0) + 1; n.set(k, c); if (c > 1) t += ' ' + c; return row(p.e, t, `${kindSub(t, p.k)}<span>${dir(p)}${T.dirSfx}</span>`, dist(d) + (extra ? '<br>' + extra(p) : ''), () => fn(p), 1); }).join('') || (pre ? '' : note(T.none)); };
  const search = ph => `<input id=ph-q placeholder="${ph}" value="${esc(q)}" autocomplete=off><div id=ph-l></div>`;
  const shut = fn => () => { close(); fn(); };

  // 메시지 앱: 시민과 주고받는 대화(npc 모듈의 대본 대화, 또는 사용자가 켠 브라우저 LLM)와 프로필 옆 창.
  // 시민은 Nemotron-Personas-Korea 합성 페르소나라 실존 인물이 아니다.
  const npcR = () => need('npc', () => G.ensureNpc().then(n => n.readyPromise.then(() => n)));
  const people = new Map();
  // 25차 비평: 얼굴 칸의 성 한 글자가 영어 화면에서 낱말로 옮겨져 '구'가 'District', '김'이 'Gim (김)'이었다. 영어면 이름의 로마자 첫 글자 (Kim > K)
  const initial = s => { const I = globalThis.__i18n, t = String(s || ''); return (I?.on && I.person ? String(I.person(t) || '').trim()[0] : '') || t[0] || ''; };
  const face = n => {
    if (!n?.uuid) return glyph('citizens');
    people.set(n.uuid, n);
    return `<span class=portrait translate="no" style="--h:${hash(n.uuid) % 360}">${esc(initial(n.displayName))}<canvas data-face="${esc(n.uuid)}"></canvas></span>`;
  };
  const ago = t => { const s = (Date.now() - t) / 1e3; return s < 60 ? T.now : s < 3600 ? F(s / 60) + T.minAgo : s < 86400 ? F(s / 3600) + T.hrAgo : F(s / 86400) + T.dayAgo; };
  sv.ct ||= [];
  const lastOf = u => sv.ct.find(c => c.u === u)?.l;
  const remember = (u, l) => { const n = G.npc?.who(u); if (!n) return; const r = sv.ct.find(c => c.u === u)?.r; sv.ct = [{ u, n: n.displayName, l: String(l).slice(0, 40), at: Date.now(), ...(r ? { r } : {}) }, ...sv.ct.filter(c => c.u !== u)].slice(0, 20); /* 관계(r)는 대화해도 남는다 */ save(); achCheck(); };
  const drawChat = () => {
    const box = view.querySelector('#ph-chat'); if (!box) return;
    const ms = G.npc?.chatLog?.(chatU) || [];
    box.innerHTML = ms.map(x => `<div class="cb${x.r ? ' me' : ''}${x.o ? ' old' : ''}">${esc(x.t)}</div>`).join('') + (typing ? '<div class="cb dots"><i></i><i></i><i></i></div>' : '');
    box.scrollTop = box.scrollHeight;
  };
  async function exchange(u, text) {
    const who = owner, turn = typing = {};
    try {
      const npc = G.npc || await G.ensureNpc();
      await npc.readyPromise;
      if (who !== owner || !text && turn !== typing) return;
      if (!walletHolder()) throw new Error('Inactive conversation');
      const reply = npc.chat(u,text);
      if (turn === typing) drawChat();
      await reply;
      if (who !== owner) return;
      if (!walletHolder()) throw new Error('Inactive conversation');
      const last = npc.chatLog(u).at(-1);
      if (last) remember(u,last.t);
    } catch {
      if (who !== owner || turn !== typing || chatU !== u) return;
      const input = view.querySelector('#ph-say');
      if (text && input && !input.value) input.value = text;
      toast('메시지를 주고받지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (turn === typing) {
        typing = null;
        if (chatU === u) {
          drawChat();
          if (!G.wishTalk?.(u)) view.querySelector('[data-check-in]')?.remove();
        }
      }
    }
  }
  const say = t => {
    t = String(t || '').trim(); if (!t || typing || !chatU) return;
    const inp = view.querySelector('#ph-say'); if (inp) inp.value = '';
    return exchange(chatU,t);
  };
  const openChat = (u, preview = false) => {
    if (cur !== 'msg') go('msg');
    chatU = u; render();
    // The first look at a friendship isn't a sent message or an opt-in to calls.
    if (!preview) return exchange(u);
  };
  function writeTo(u) {
    if (open || call || typing || G.npc?.open || !G.wishTalk?.(u)) return false;
    go('msg');
    openChat(u,true);
    return true;
  }
  // 브라우저 AI(선택): 켜면 시민 서랍과 같은 설정을 쓰고, 모델을 받는 동안은 미리 써둔 대사로 답한다.
  let lmOn = false; G.ensureNpc?.().then(n => n.lm?.()).then(v => { lmOn = !!v; }, () => {});
  const lmT = async () => { const n = G.npc; if (!n?.lm) return; lmOn = !!(await n.lm(!lmOn)); lmOn && toast(T.aiHint); render(); };
  const chatView = () => {
    const u = chatU, npc = G.npc, n = npc?.who(u); if (!n) return wait;
    // Friends on a nearby break can be asked directly in the existing
    // message strip. Opening the thread alone sends nothing.
    const sp = !nav && !appointment && !trip && !npc.open && npc.friendIds?.().includes(u) && npc.meetingSpot?.(u);
    const wish = G.wishTalk?.(u);
    const check = wish ? `<button class="on" data-check-in data-k=${A(() => {
      // Opening the thread and sending this line are distinct actions.
      // A half-written draft stays in the input.
      if (!typing && u === chatU && G.wishTalk?.(u) === wish) return exchange(u,wish.ask);
    })}>${esc(wish.ask)}</button>` : '';
    const question = sp && f(sp.again ? 'meetAgain' : 'meetAsk',{p:sp.name});
    const ask = sp ? `<button class="on" data-k=${A(() => {
      if (chatU !== u || call || typing || !G.npc?.friendIds?.().includes(u)) return;
      agreeToMeet(u,n,sp,question);
    })}>${esc(question)}</button>` : '';
    setTimeout(drawChat);
    return `<button class=chd data-k=${A(() => profile(chatU))}><i>${face(n)}</i><span><b>${esc(n.displayName)}</b><small>${esc(jobOf(n))}, ${esc(n.districtShort || '')}</small></span><em>${T.pfOpen}</em></button>`
      + `<button class="lmb${lmOn ? ' on' : ''}" data-k=${A(lmT)}>${lmOn ? T.aiOn : T.aiOff}</button>`
      + '<div id=ph-chat></div><div class=chips>' + check + ask + `<button class="ph-dial" data-k=${A(() => startCall(chatU, 'out'))}>${receiver}${T.dial}</button>` + (String(u).includes(':fam:') && J.qrF || J.qr).map(x => `<button data-k=${A(() => say(x))}>${esc(x)}</button>`).join('') + '</div>' /* 31차: 가족에게는 가족다운 답 */
      + `<div class=cin><input id=ph-say placeholder="${T.sayPh}" autocomplete=off maxlength=120><button data-k=${A(() => say(view.querySelector('#ph-say')?.value))}>${T.send}</button></div>`;
  };

  // 프로필 옆 창 (E 키 가게 정보 창과 같은 자리, 같은 모양)
  const pf = mkEl('div', { id: 'ph-pf' }, D.body); let pfU = null, pacts = [];
  const PA = fn => (pacts.push(fn), pacts.length - 1), pb = (l, fn, c = '') => `<button class="pb ${c}" data-p=${PA(fn)}>${l}</button>`;
  const pfClose = () => { pfU = null; pf.classList.remove('on'); };
  function profile(u) {
    const npc = G.npc, n = npc?.who(u); if (!n) return;
    pfU = u; pacts = [];
    const friend = npc.friendIds?.().includes(u);
    const a = npc.aff(u), ag = npc.active.find(x => x.npc.uuid === u), an = n.anchors || {}, li = (k, v) => v ? `<div class=li><span>${k}</span><b>${esc(v)}</b></div>` : '';
    const ll = an.leisure, meet = ag ? () => setNav({
      live:1, name:n.displayName, get x() { return ag.x; }, get z() { return ag.z; },
      present:() => ag.npc?.uuid === u && npc.active.includes(ag),
      near:() => npc.canMeet?.(ag),
    },u)
      : ll && (() => { const [x, z] = toXZ(ll.lat, ll.lon); setNav({ name: ll.label, x, z }); });
    const rel = (n.rel || []).map(([v, k]) => { const o = npc.who(v); return o ? `<button data-p=${PA(() => profile(v))}>${esc(J.rk[k] || '')} ${esc(o.displayName)}</button>` : ''; }).join('');
    pf.innerHTML = `<div class=hd><b>${T.pfT}</b><button data-p=${PA(pfClose)}>✕</button></div><div class=bd>`
      + `<div class=top><i>${face(n)}</i><div><b>${esc(n.displayName)}</b><small>${f('pfSub', { a: n.age, s: esc(n.sex), d: esc(n.districtShort) })}</small><small>${esc(jobOf(n))}</small></div></div>`
      + `<div class=aff><span>${friend ? J.rk.f : T.relL[a >= .5 ? 2 : a > .08 ? 1 : 0]}</span><div><i style="width:${X(4, R(a * 100))}%"></i></div></div>`
      + '<div class=btns>' + pb(T.pfChat, () => { pfClose(); openChat(u,friend); }, 'b') + (meet ? pb(ag ? T.pfMeet : T.pfLeisure, shut(meet)) : '') + pb(T.pfMore, () => { pfClose(); close(); G.openNpc(u); }) + '</div>'
      + li(T.pfHome, an.home?.label) + li(T.pfWork, an.work?.label) + li(T.pfLeis, ll?.label) + li(T.pfMar, n.marital_status) + li(T.pfFam, n.family_type) + li(T.pfHouse, n.housing_type) + li(T.pfEdu, n.education_level)
      + (rel ? `<h5>${T.pfRel}</h5><div class=rl>${rel}</div>` : '')
      + [['pfAbout', n.persona], ['pfHob', n.hobbies_and_interests], ['pfJob', n.professional_persona], ['pfFood', n.culinary_persona]].map(([k, v]) => v ? `<h5>${T[k]}</h5><p>${esc(v)}</p>` : '').join('')
      + `<div class=nt>${T.pfNote}</div></div>`;
    pf.classList.add('on'); portraits(G, pf, people); pf.querySelector('.bd').scrollTop = 0;
  }
  pf.onclick = e => { const b = e.target.closest('[data-p]'); if (b) pacts[+b.dataset.p]?.(); };


  // 지하철 노선도: 실제 역 좌표(subway-stations.json)에 인접역 연결(links, Wikidata)을 그린다. 연결이 없는 노선은 routes 순서로 잇는다.
  let mv = null, mSel = null, subTarget = null;
  const subFare = km => {
    const r = curReg();
    if (ECO && r) return ECO.calcTransitFare({ mode: 'sub', km, region: r, hour: gameHour(), prevTap: sv.lastTap, nowMs: Date.now() });
    const fare = FA.sub + X(0, ceil((N(km, 50) - 10) / 5)) * 100 + X(0, ceil((km - 50) / 8)) * 100;
    return { fare, base: FA.sub, distFare: fare - FA.sub, transfer: false, early: false, saved: 0, nextTap: null };
  };
  // 깃든 시민 나이로 지하철 요금(lib/age-fare.js, 개찰구와 같은 표): 어린이, 청소년은 거리 추가운임도 50, 80 % (서울 표), 무임이면 0. 환승 할인은 뺌(단순화)
  const subFareAge = km => {
    const me = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.n, af = AF && AGE && me ? AF.ageFareOf(AGE, 'subway', me.age, (curReg()?.label || '서울').split(' ')[0]) : null, r0 = subFare(km);
    return af ? { ...r0, fare: af.n === 0 ? 0 : af.n + Math.round((r0.distFare || 0) * (af.cat === 'child' ? .5 : .8) / 10) * 10, transfer: false, early: false, nextTap: null } : r0;
  };
  // 영어 화면: 역 이름 하나만 있는 글자(낙성대, 이수)는 이름으로 알아보지 못해 한국어로 남으므로 '역'을 붙여 로마자로 바꾼 뒤 떼어 낸다
  const stnL = n => { const i = window.__i18n; if (!i?.on || !/[가-힣]$/.test(n)) return n; const r = i.tr(/역$/.test(n) ? n : n + '역'); return /[가-힣]/.test(r) ? n : r.replace(/\s*(Stn\.?|Station)$/i, ''); };
  const drawMap = () => {
    const svg = view.querySelector('#ph-sm'), S = data.sub; if (!svg || !S) return;
    const w = svg.clientWidth || 270, h = svg.clientHeight || 330, k = mv.s, by = new Map(S.raw.map(t => [t.id, t])), nm = new Map(S.raw.map(t => [t.name, t]));
    const x0 = mv.x - w * k / 2, z0 = mv.z - h * k / 2, inV = t => t.x > x0 - 50 * k && t.x < x0 + w * k + 50 * k && t.z > z0 - 20 * k && t.z < z0 + h * k + 20 * k, p = t => `${R(t.x)} ${R(t.z)}`;
    svg.setAttribute('viewBox', `${x0} ${z0} ${w * k} ${h * k}`);
    let o = '';
    for (const [l, L] of Object.entries(S.lines)) {
      const ed = S.links[l]; let d = '';
      if (ed?.length) for (const [a, b] of ed) { const A1 = by.get(a), B1 = by.get(b); if (A1 && B1) d += `M${p(A1)}L${p(B1)}`; }
      else { const pts = (S.routes[l] || []).map(n => nm.get(n)).filter(Boolean); if (pts.length > 1) d = 'M' + pts.map(p).join('L'); }
      if (d) o += `<path d="${d}" stroke="${L.color}" stroke-width="${3.2 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`;
    }
    for (const t of S.raw) if (inV(t)) {
      const tr = t.lines?.length > 1, sel = t.id === mSel;
      o += `<circle cx="${R(t.x)}" cy="${R(t.z)}" r="${(sel ? 6 : tr ? 3.6 : 2.6) * k}" fill="${sel ? '#facc15' : '#fff'}" stroke="#111827" stroke-width="${(tr ? 1.4 : 1) * k}"/>`;
      if (k < 14 || sel || (tr && k < 40)) o += `<text x="${R(t.x + 5 * k)}" y="${R(t.z + 3 * k)}" font-size="${(sel ? 11 : 9) * k}" fill="#e2e8f0" stroke="#0f1420" stroke-width="${2.4 * k}" paint-order="stroke" font-weight="700">${esc(stnL(t.name))}</text>`;
    }
    if (nav) o += `<circle cx="${R(nav.x)}" cy="${R(nav.z)}" r="${5 * k}" fill="#2563eb" stroke="#fff" stroke-width="${1.5 * k}"/>`;
    o += `<circle cx="${R(P.x)}" cy="${R(P.z)}" r="${12 * k}" fill="#ef4444" opacity=".2"/><circle cx="${R(P.x)}" cy="${R(P.z)}" r="${4.5 * k}" fill="#ef4444" stroke="#fff" stroke-width="${1.6 * k}"/>`;
    svg.innerHTML = o;
    if (svg.dataset.on) return; svg.dataset.on = 1;
    let dn = null;
    svg.onpointerdown = e => { if (dn) { dn.mv = 1; return; } dn = { id: e.pointerId, x: e.clientX, y: e.clientY, mx: mv.x, mz: mv.z, mv: 0 }; svg.setPointerCapture(e.pointerId); };
    svg.onpointermove = e => { if (dn?.id !== e.pointerId) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; if (H(dx, dy) > 4) dn.mv = 1; mv.x = dn.mx - dx * mv.s; mv.z = dn.mz - dy * mv.s; const W = svg.clientWidth, Hh = svg.clientHeight; svg.setAttribute('viewBox', `${mv.x - W * mv.s / 2} ${mv.z - Hh * mv.s / 2} ${W * mv.s} ${Hh * mv.s}`); };
    svg.onpointercancel = e => { if (dn?.id === e.pointerId) dn = null; };
    svg.onpointerup = e => {
      if (dn?.id !== e.pointerId) return; const d0 = dn; dn = null; if (d0.mv) return drawMap();
      const r = svg.getBoundingClientRect(), wx = mv.x + (e.clientX - r.left - r.width / 2) * mv.s, wz = mv.z + (e.clientY - r.top - r.height / 2) * mv.s;
      let best = null, bd = 14 * mv.s; for (const t of data.sub.raw) { const q = H(t.x - wx, t.z - wz); if (q < bd) { bd = q; best = t; } }
      mSel = best?.id || null; refresh();
      if (mSel) view.querySelector('.card')?.scrollIntoView({ block:'nearest' });
    };
    svg.onwheel = e => { e.preventDefault(); e.stopPropagation(); zoom(e.deltaY > 0 ? 1.25 : .8); };
  };
  const zoom = f0 => { mv.s = X(2, N(160, mv.s * f0)); drawMap(); };

  // 날씨 예보: Open-Meteo(CC BY 4.0) 시간별, 주간 예보와 대기질. 지금 내 위치 좌표로 받는다. 못 받으면 예보 칸을 숨긴다.
  const llNow = () => [O.lat - P.z / O.kz, O.lon + P.x / O.kx].map(v => v.toFixed(3));
  const fc = () => need('fc', async () => {
    const [la, lo] = llNow(), q = `latitude=${la}&longitude=${lo}&timezone=Asia%2FSeoul`;
    const [a, b] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${q}&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max&forecast_days=7&forecast_hours=24`).then(r => r.ok ? r.json() : null),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=pm10,pm2_5,ozone&hourly=pm10,pm2_5&forecast_days=2`).then(r => r.ok ? r.json() : null).catch(() => null),
    ]);
    return a?.hourly ? { ...a, air: b?.current, airH: b?.hourly } : null;
  });
  const wIc = (c, day = 1) => { const r = J.wc.filter(x => x[0] <= c).at(-1) || J.wc[0]; return day || c > 2 ? r[1] : '🌙'; };
  const pmG = (v, cut) => { const i = cut.findIndex(c => v <= c), g = i < 0 ? 3 : i; return `<b style="color:${J.pmC[g]}">${J.pmL[g]}</b> ${R(v)}㎍/㎥`; };

  // 오늘 최고 자외선 지수와 기상청 단계(lib/air-grade.js uvGrade). 값이 없으면 줄을 뺀다
  const uvRow = v => !Number.isFinite(v) || !uvGrade ? '' : (g => arr('🧴 ' + T.uv, `<b style="color:${J.uvC[g]}">${esc(J.uvG[g])}</b> ${R(v)}`))(uvGrade(v));
  // 오존: 환경부 1시간 등급(좋음 ~0.030, 보통 ~0.090, 나쁨 ~0.150 ppm)을 25도 기준 ㎍/㎥(1 ppm = 1,963)로 나눠 고르고 ppm으로 보인다
  // 꽃가루(lib/air-grade.js pollenLevel, 기상청 꽃가루농도위험지수 철과 조건, 단계는 추정): 지금 게임 날씨의 기온, 바람, 비로. 철이 아니면 줄 없음
  const pollenRow = () => { const W = G.weather, L = W?.liveData, m = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, p = pollenLevel?.(m, L?.tempC, L?.windSpeedMs, /^(rain|snow)$/.test(W?.mode)); return !p ? '' : arr('🌼 ' + T.pollen, `<b style="color:${J.pmC[p.g]}">${esc(J.polL[p.g])}</b> <small>${esc(p.tree ? T.pollenTree : T.pollenWeed)}</small>`); };
  // 내일 미세먼지 예보: 대기질 시간별 예보(Open-Meteo, CAMS)의 내일 24시간 평균을 환경부 등급으로(lib/air-grade.js dayPm). 자료가 모자라면 줄 없음
  const planRow = () => { const pd = G.weather?.liveData?.planDay, k = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10); return !pd ? '' : pd === k(Date.now()) ? arr('😷 ' + T.planNow, esc(T.planNowV)) : pd === k(Date.now() + 864e5) ? arr('😷 ' + T.planTmr, esc(T.planNowV)) : ''; }; /* 미세먼지 비상저감조치(weather liveData.planDay, 소식 dplan과 같은 날) */
  const pmTmrRow = H => { const d = new Date(Date.now() + 33 * 36e5).toISOString().slice(0, 10), p = dayPm?.(H, d); return !p ? '' : arr('📅 ' + T.pmTmr, `<b style="color:${J.pmC[p.g]}">${J.pmL[p.g]}</b> <small>${esc(f('pmTmrV', { a: R(p.pm25), b: R(p.pm10) }))}</small>`); };
  const o3Row = v => !Number.isFinite(v) ? '' : (i => (g => arr(T.o3, `<b style="color:${J.pmC[g]}">${J.pmL[g]}</b> ${(v / 1963).toFixed(3)} ppm`))(i < 0 ? 3 : i))([59, 177, 295].findIndex(c => v <= c));
  // 예보를 못 받으면 그 자리 평년 주간(weather.normalDays: 평년 최저, 최고, 그 달 강수일수로 비 올 확률)과 해 시각, 맑은 날 자외선(추정)
  /* 평년 날씨가 하늘을 맡는 동안: 그 모형이 낼 이번 주(weather.climWeek, 추정) */
  const simView = W => { const nd = W.climWeek(Date.now(), 7); if (!nd?.length) return ''; const wd = T.wd, lo = Math.min(...nd.map(d => d.lo)), hi = Math.max(...nd.map(d => d.hi));
    return card(T.fcSim, nd.map((d, i) => { const a1 = (d.lo - lo) / (hi - lo || 1) * 100, b1 = (d.hi - lo) / (hi - lo || 1) * 100; return `<div class=dr><span class=dn>${i ? wd[new Date(d.t + 9 * 36e5).getUTCDay()] : T.today}</span><span>${d.ty >= .3 ? '🌀' : d.wet ? (d.snow ? '🌨️' : d.mm >= 6 ? '⛈️' : '🌧️') : d.fl ? '🌨️' : d.c >= 70 ? '☁️' : d.c >= 35 ? '⛅' : '☀️'}</span><small class=pp>${d.wet ? d.mm + ' mm/h' : ''}</small><small>${R(d.lo)}°</small><div class=tb><i style="left:${a1}%;width:${X(4, b1 - a1)}%"></i></div><b>${R(d.hi)}°</b></div>`; }).join('')) + (nd[0].wet && T.fcSimRain ? note(f(nd[0].snow ? 'fcSimSnow' : 'fcSimRain', { s: nd[0].from, e: nd[0].to % 24 })) : nd[0].fl && T.fcSimFlurry ? note(f('fcSimFlurry', { s: nd[0].fl[0], e: nd[0].fl[1] })) : '') + (nd[0].fg && T.fcSimFog ? note(f('fcSimFog', { e: nd[0].fg[1] })) : '') + (nd[0].ty >= .3 && T.fcSimTy ? note(T.fcSimTy) : nd.some(d => d.ty >= .3) && T.fcSimTyWk ? note(T.fcSimTyWk) : '') + (T.airSim && W.liveData?.pm25 != null ? card(T.airSim, arr(T.pm10, pmG(W.liveData.pm10, [30, 80, 150])) + arr(T.pm25, pmG(W.liveData.pm25, [15, 35, 75])) + pollenRow() + planRow()) : '') + note(T.fcSimSrc); }; /* 평년 미세먼지(weather.js climPm) */ /* 태풍(climWeek ty, 평년 모형) */
  const normView = () => { const W = G.weather, nd = W?.normalDays?.(Date.now(), 7); if (!nd?.length) return ''; if (W.climOn && W.climWeek && T.fcSim) return simView(W); const [la] = llNow().map(Number), wd = T.wd, lo = Math.min(...nd.map(d => d.lo)), hi = Math.max(...nd.map(d => d.hi)), st = sunT?.(la, Number(llNow()[1])), hm = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.round(h % 1 * 60) % 60).padStart(2, '0');
    const ds = nd.map((d, i) => { const a1 = (d.lo - lo) / (hi - lo || 1) * 100, b1 = (d.hi - lo) / (hi - lo || 1) * 100; return `<div class=dr><span class=dn>${i ? wd[new Date(d.t + 9 * 36e5).getUTCDay()] : T.today}</span><span>${d.p >= 40 ? ((d.lo + d.hi) / 2 <= 1 ? '🌨️' : '🌦️') : d.c >= 70 ? '☁️' : d.c >= 35 ? '⛅' : '☀️'}</span><small class=pp>${d.p}%</small><small>${R(d.lo)}°</small><div class=tb><i style="left:${a1}%;width:${X(4, b1 - a1)}%"></i></div><b>${R(d.hi)}°</b></div>`; }).join('');
    return card(T.fcNorm, ds) + (st ? card(T.sun, arr('🌅 ' + T.sunrise, hm(st.rise)) + arr('🌇 ' + T.sunset, hm(st.set)) + (uvClear ? uvRow(uvClear(la)).replace('</b>', '</b> <small>' + esc(T.uvClear) + '</small>') : '')) : '') + note(T.fcNormSrc); };
  const fcView = () => {
    const F0 = fc(); if (F0 === undefined) return card(T.fcT, m(T.loading)); if (!F0) return note(T.fcNo) + normView();
    const hr = F0.hourly, dl = F0.daily, a = F0.air, wd = T.wd;
    const hs = hr.time.map((t, i) => `<div><small>${i ? +t.slice(11, 13) + T.hr : T.now}</small><span>${wIc(hr.weather_code[i], hr.is_day[i])}</span><b>${R(hr.temperature_2m[i])}°</b><small class=pp>${hr.precipitation_probability[i] ? hr.precipitation_probability[i] + '%' : ''}</small></div>`).join('');
    const lo = Math.min(...dl.temperature_2m_min), hi = Math.max(...dl.temperature_2m_max);
    const ds = dl.time.map((t, i) => { const a1 = (dl.temperature_2m_min[i] - lo) / (hi - lo || 1) * 100, b1 = (dl.temperature_2m_max[i] - lo) / (hi - lo || 1) * 100;
      return `<div class=dr><span class=dn>${i ? wd[new Date(t + 'T12:00:00+09:00').getUTCDay()] : T.today}</span><span>${wIc(dl.weather_code[i])}</span><small class=pp>${dl.precipitation_probability_max[i] ? dl.precipitation_probability_max[i] + '%' : ''}</small><small>${R(dl.temperature_2m_min[i])}°</small><div class=tb><i style="left:${a1}%;width:${X(4, b1 - a1)}%"></i></div><b>${R(dl.temperature_2m_max[i])}°</b></div>`; }).join('');
    const rs = rainSoon?.(hr.precipitation_probability); /* 12시간 안 강수확률 60 % 이상이면 우산 알림 (lib/air-grade.js rainSoon) */
    const sw = daySwing?.(dl.temperature_2m_min[0], dl.temperature_2m_max[0]); /* 오늘 일교차 10도 이상이면 겉옷 알림 */
    return (sw ? note(f('fcSwing', { d: sw })) : '') + (rs ? note(snowCode?.(hr.weather_code[rs.i]) ? (rs.i ? f('fcSnow', { h: +hr.time[rs.i].slice(11, 13), p: rs.p }) : f('fcSnowNow', { p: rs.p })) : rs.i ? f('fcUmb', { h: +hr.time[rs.i].slice(11, 13), p: rs.p }) : f('fcUmbNow', { p: rs.p })) : '') + card(T.fcH, `<div class=hrs>${hs}</div>`) + card(T.fcD, ds)
      + (a ? card(T.air, arr(T.pm10, pmG(a.pm10, [30, 80, 150])) + arr(T.pm25, pmG(a.pm2_5, [15, 35, 75])) + o3Row(a.ozone) + pollenRow() + pmTmrRow(F0.airH) + planRow()) : '')
      + card(T.sun, arr('🌅 ' + T.sunrise, dl.sunrise[0].slice(11)) + arr('🌇 ' + T.sunset, dl.sunset[0].slice(11)) + uvRow(dl.uv_index_max?.[0])) + note(T.fcSrc);
  };

  let psyche, loadingPsy, failedPsy;
  let foodKind = '', mealIndex = 0, destination = null;
  const previewTaxi = p => {
    if (dd(p) < 300) return callTaxi(p);
    destination = p;
    render();
  };
  const roadView = () => '<canvas class=ph-roads width=720 height=480></canvas>';
  // 아직 지형을 확인할 수 없는 먼 곳은 지도상의 추정 위치로만 안내한다.
  const pinEstimate = () => window.__i18n?.tr?.('지도상 추정 위치') ?? '지도상 추정 위치';
  const evCard = () => {
    const c = st.car; if (!c?.ev || !EVC) return '';
    const b = EVC.evDirection ? EVC.evDirection(G, P.x, P.z) : EVC.evNearest(G, P.x, P.z, 3000);
    const pct = Math.round(Math.max(0, c.batt ?? 0) / (c.cap || 80) * 100);
    const info = b?.estimated ? pinEstimate() : b?.bays >= 3 ? '100 kW' : '50 kW';
    const label = b?.rest ? T.evRest : T.evSpot;
    return card('🔋 ' + f('evBatt', { p: pct }), b ? row('🔌', label, `<span>${dir(b)}${T.dirSfx}</span> ${info}`, dist(b.d),
      () => G.map.preview({ label, x: b.x, z: b.z, detail: b.estimated ? info : T.evBattShort }, close)) : note(T.evNone));
  };
  // 휘발유, 경유, LPG 차량은 같은 게임 주유소를 쓰고 결제할 때 차종별 가격을 적용한다.
  const fuelCard = () => {
    const c = st.car; if (st.mode !== 'drive' || G.fleet?.phoneTaxi || !c || c.ev || !(c.tank > 0) || !Number.isFinite(c.fuel)) return '';
    if (G.fleet?.isBoat) return card('⛽ ' + f('fuelLeft', { p: Math.round(Math.max(0, c.fuel) / c.tank * 100) }), note(T.fuelPort));
    if (G.fleet?.isAircraft) { // 비행기, 헬기: 가장 가까운 공항
      const far = q => H(q.terminals[0].x - P.x, q.terminals[0].z - P.z), a = airfields.reduce((m, q) => m && far(m) <= far(q) ? m : q, null), t = a?.terminals[0];
      return card('⛽ ' + f('fuelLeft', { p: Math.round(Math.max(0, c.fuel) / c.tank * 100) }), a ? row('🛬', esc(a.name), `<span>${dir(t)}${T.dirSfx}</span>`, dist(far(a)), () => G.map.preview({ label: a.name, x: t.x, z: t.z, detail: T.fuelAirport }, close)) + note(T.fuelAir) : note(T.fuelAir));
    }
    let b = null;
    for (const sites of [G.fuelStations, G.fuelStationsOsm]) {
      if (sites?.direction) {
        const hit = sites.direction(P.x, P.z);
        if (hit && (!b || hit.d < b.d || (hit.d === b.d && b.estimated && !hit.estimated))) b = hit;
      } else {
        for (const q of sites?.drawn?.() || []) {
          const d = dd(q);
          if (d < 3000 && (!b || d < b.d)) b = { x: q.x, z: q.z, d };
        }
      }
    }
    // 받아 둔 청크의 간판(streamer signInfo [x, z, y, 이름, ...])에서 이름에 주유소가 든 곳: 서울과 지방 시내 모두
    for (const grp of G.streamer?.root?.children || []) for (const o of grp.children || []) for (const q of o.userData?.signInfo || []) if (/주유소/.test(q[3] || '')) { const d = H(q[0] - P.x, q[1] - P.z); if (d < 3000 && (!b || d < b.d)) b = { x: q[0], z: q[1], d, name: q[3] }; }
    const r = EVC?.restEv?.(G.scene?.userData?.restLots, P.x, P.z, 3000); if (r && (!b || r.d < b.d)) b = { x: r.x, z: r.z, d: r.d, rest: 1 };
    const pct = Math.round(Math.max(0, c.fuel) / c.tank * 100), nm = b?.rest ? T.restFuelPh : b?.name ? esc(b.name) : T.fuelSpot;
    const info = b?.estimated ? pinEstimate() : '';
    return card('⛽ ' + f('fuelLeft', { p: pct }), b ? row('⛽', nm, `<span>${dir(b)}${T.dirSfx}</span> ${info}`, dist(b.d),
      () => G.map.preview({ label: nm, x: b.x, z: b.z, detail: info || T.fuelSpot }, close)) : note(T.fuelNone));
  };
  // 운전 중: 30 km 안 가장 가까운 고속도로 휴게소(전국, lib/ev-charge.js restSites). 누르면 지도에서 보기
  const restCard = () => {
    if (st.mode !== 'drive' || !st.car || !EVC?.restSites) return '';
    const b = EVC.restNearest(EVC.restSites(), P.x, P.z, 30000); if (!b) return '';
    // 쉬지 않고 30분 넘게 몰았으면 운전 시간도(app-ext/fleet.js driveRest, 2시간마다 쉬기 권고)
    const dS = G.driveRest, dm = dS && Date.now() - dS.last < 900e3 ? Math.floor(dS.t / 60) : 0;
    return card('🛣️ ' + T.restNear, row('🅿️', T.restArea, `<span>${dir(b)}${T.dirSfx}</span>`, dist(dd(b)), () => G.map.preview({ label: T.restArea, x: b.x, z: b.z, detail: T.restDetail }, close)) + (dm >= 30 ? note((dm >= 120 ? '😴 ' : '') + f('driveFor', { h: Math.floor(dm / 60), m: dm % 60 })) : ''));
  };
  // Keep route tables and the journal out of the phone preload.
  let journeyApp, detachRegional;
  async function openRegional(panel) {
    const current = () => open && cur === 'regional' && !call && view.contains(panel);
    try {
      const module = await import('../journey/regional/app.js');
      if (!current()) return;
      journeyApp ||= module.createRegional({ G, toast, safeTeleport, setNav, close });
      detachRegional = journeyApp.open(panel);
    } catch {
      if (!current()) return;
      const retry = mkEl('button', { textContent: '다시 시도', onclick: render });
      panel.replaceChildren(retry);
    }
  }
  // Do not fetch route packs, workers or the planner when the phone opens.
  let regional = null, regionalOpen = false, transitLoad = null;
  function dropTransit() {
    transitLoad = null;
    regional?.dispose();
    regional = null;
    regionalOpen = false;
  }
  function drawTransit() {
    if (!open || cur !== 'bus' || call) return;
    refresh(true);
    const area = view.querySelector('.ph-c');
    if (area) area.scrollTop = 0;
  }
  function leaveTransit() {
    if (transitLoad) dropTransit();
    else regional?.suspend();
  }
  async function transitData(path, signal) {
    const response = await fetch(U(path), { signal });
    if (!response.ok) throw Error('Transit data unavailable');
    return response.json();
  }
  async function openTransit() {
    if (transitLoad) return;
    regionalOpen = true;
    if (regional) return drawTransit();
    const token = transitLoad = {};
    drawTransit();
    try {
      const { createRegional } = await import('./transit/controller.js');
      if (token !== transitLoad) return;
      regional = createRegional({
        G, P, toXZ, safeTeleport, toast, sv, save, btn, row, note, card, m, arr, esc, nm, match, dist, dir, close,
        busy: () => !!trip || !!(sv.bike && !sv.bikeParked) || !!st.metro || !!st.airRide, redraw: drawTransit,
        guide: s => { setNav(s); close(); }, taxi: () => go('taxi'),
        classic: () => { dropTransit(); drawTransit(); },
        release: dropTransit, json: transitData
      });
      await regional.reload();
    } catch {
      if (token !== transitLoad) return;
      dropTransit();
      toast(T.noData);
      drawTransit();
    } finally {
      if (token === transitLoad) transitLoad = null;
    }
  }
  const APPS = {
    regional: [() => note(T.loading)],
    // 휴대폰을 열면 바로 보인다. 플레이 기록 타이머와 게임 시작 순서에 의존하지 않는다.
    psy: [() => {
      if (psyche) return psyche.phoneRender(ui);
      if (failedPsy) return btn('↻ ' + J.apps.find(a => a[0] === 'psy')[2], () => { failedPsy = false; refresh(); });
      loadingPsy ||= import(U('god/me.js')).then(m => { psyche = m; }, () => { failedPsy = true; })
        .finally(() => { loadingPsy = null; if (cur === 'psy') refresh(); });
      return note(T.loading);
    }],
    map: [() => roadView() + evCard() + fuelCard() + restCard() + (lifePin() ? (lp => card(T.pinGoal, row('📍', lp.label, `<span>${dir(lp)}${T.dirSfx}</span>`, dist(dd(lp)), () => G.map.preview({ label: lp.label, x: lp.x, z: lp.z, detail: T.pinGoal }, close), lp.shop ? 'data-ps' : lp.talk ? 'data-pn' : 'data-pl')))(lifePin()) : '') + '<div class=ph-map-actions>' + btn(T.bigMap, shut(() => G.map.toggleBig(st)), 'k') + btn(sv.voice ? T.voiceOn : T.voiceOff, () => { sv.voice = +!sv.voice; save(); speak(T.voiceTest); refresh(); }, 'k') + '</div>' + (nav ? card('🧭 ' + esc(nav.name), m(f('navLeft', { d: dist(dd(navPoint())), r: dir(navPoint()) })) + btn(T.navEnd, () => { setNav(null); refresh(); }, 'k')) : '')
      + search(T.mapPh),
    () => placeRows(p => G.map.preview({ label: p.name, x: p.x, z: p.z, detail: p.k }, close))],
    sub: [() => {
      const S = subway(), [[d, n] = []] = S ? near(S.list, 1) : []; if (!n) return wait;
      if (subTarget) {
        const s = subTarget;
        const km = H(s.x - n.x, s.z - n.z) * 1.2 / 1e3, res = subFareAge(km);
        return card(app('sub')[2], arr(n.s.lines.map(l => lnB(l, S.lines)).join(''), esc(n.name) + T.stnSfx)
          + arr(s.s.lines.map(l => lnB(l, S.lines)).join(''), esc(s.name) + T.stnSfx))
          + card('', arr(T.subway, won(res.fare)) + arr(T.bal, data.q ? won(data.q.state.won) : '-')
          + btn(T.navTo, () => setNav(stnNav(s)), 'k'))
          + btn(app('smap')[2], () => go('smap'), 'k');
      }
      const RS = rSub(); if (RS === undefined) return wait;
      const now = TC ? TC.seoulMin() + new Date().getUTCSeconds() / 60 : 0, day = TC?.seoulDayTag();
      // 실제 시간표: 오늘 요일 종류(토요일과 휴일이 같은 노선은 토요일 줄 하나) 방향마다 다음 열차
      const ttRows = l => {
        const tt = RS?.get(l, n.name)?.tt; if (!tt?.length) return '';
        const ofDay = d0 => tt.filter(t => t.day === d0), use = ofDay(day).length ? ofDay(day) : day === 3 && ofDay(2).length ? ofDay(2) : ofDay(1);
        return use.map(t => { const nx = TC.nextDeparture(t.times, now);
          return arr(lnB(l, S.lines) + ' ' + esc((t.dest || (t.dir === 1 ? T.up : T.down)) + T.way), nx ? mmss(nx.wait * 60) + ' ' + m(f('trainAt', { t: TC.hhmm(nx.at) })) : `<em>${T.lastGone}</em>`); }).join('');
      };
      const rows = n.s.lines.map(l => {
        if (S.departures) return S.departures(n.s,l).map(({next,end,seconds})=>
          arr(lnB(l,S.lines)+' '+esc(stnL(next.name)+(end && end!==next?' → '+stnL(end.name):'')),
            seconds ? mmss(seconds) : (window.__i18n?.tr?.('승차 가능') ?? '승차 가능'))).join('');
        const real = ttRows(l); if (real) return real;
        const r = S.routes[l] || [], i = r.indexOf(n.name), ring = r[0] === r.at(-1);
        const ds = i < 0 ? [T.up, T.down] : (ring ? [r[i + 1] || r[1], r[i - 1] || r.at(-2)] : [i > 0 && r[0], i < r.length - 1 && r.at(-1)]).filter(Boolean).map((x, k) => x + T.way + (ring ? (k ? T.outer : T.inner) : ''));
        return ds.map((x, k) => arr(lnB(l, S.lines) + ' ' + esc(x), mmss(nextArr(n.name + l + k, J.lineHw[l] || 300)))).join('');
      }).join('');
      const cw = RS ? crowdTxt(RS.hourAt(n.s.lines, n.name, F(now / 60) % 24), RS.q, 'stnCrowd') : '';
      const subBase = curReg()?.transit?.sub ?? FA.sub;
      return card(`🚇 ${esc(n.name)}${T.stnSfx} ${m(dist(d))}`, rows + (cw ? m(cw) : '') + (d < 80 ? note(f('inStn', { f: won(subBase) })) : btn(T.navTo, () => setNav(stnNav(n)))))
        + btn(app('smap')[2], () => go('smap'), 'k') + search(T.stnPh) + note(S.departures ? T.subLive : RS ? f('subNoteReal', { ym: ymTxt(RS.ym) }) : T.subNote);
    }, () => {
      const S = data.sub; if (!S) return '';
      const qq = norm(q), [[d0, n0]] = near(S.list, 1);
      return S.list.filter(s => match(s.name, qq)).map(s => [dd(s), s]).sort((a, b) => a[0] - b[0]).map(([d, s]) => {
        const km = H(s.x - n0.x, s.z - n0.z) * 1.2 / 1e3, res = subFareAge(km);
        return row(s.s.lines.map(l => lnB(l, S.lines)).join(''), s.name + T.stnSfx, s.s.gu, d0 < 80 ? won(res.fare) : dist(d), () => {
          if (d0 >= 80) { toast(f('subFar', { n: n0.name })); return setNav(stnNav(n0)); }
          if (s === n0) return toast(T.subHere);
          subTarget = s; render();
        });
      }).join('');
    }],
    bus: [() => {
      if (regionalOpen) return regional?.render() ?? wait;
      const link = btn('지역 버스와 환승', openTransit);
      const lat = O.lat - P.z / O.kz, lon = O.lon + P.x / O.kx;
      const seoul = lat > 37.4 && lat < 37.73 && lon > 126.73 && lon < 127.22;
      const RB = seoul ? rBus() : null; if (RB === undefined) return link + wait;
      const OB = !seoul || RB ? null : osmStops(); if (OB === undefined) return link + wait;
      if (seoul && !RB && !OB) return link + card('🚌', m(T.noData));
      const lv = G.traffic.nearestBus?.(P, 700), now = TC ? TC.seoulMin() : 0, h = F(now / 60), seen = new Set();
      const live = lv ? card(`<img class=job-car alt="" src="${U('ui/vehicles/shuttle.webp')}">` + (String(lv.showNo ?? lv.lineNo ?? '').trim() ? f('liveBus', { n: esc(lv.showNo ?? lv.lineNo) }) : f('liveBusAny')) /* 25차 비평: 번호 없는 버스가 'Bus (운행 중인 번 버스)' */, m(`${esc(lv.showName ?? lv.lineName)}, ${dist(lv.dist)}`) +
        (lv.wave ? btn(T.busWave, shut(lv.wave)) : btn(T.busRide, shut(() => G.traffic.toggleBusRide()), '', lv.dist >= 16)) +
        (lv.dist >= 16 ? note(lv.wave ? T.busWaveHint : T.busNear) : ''), 'live-bus') : '';
      const badge = (no, c) => `<span class=ln style="background:${J.busC[c] || '#64748b'}">${esc(no)}</span>`;
      const numSort = (a, b) => (parseInt(a.replace(/\D/g, '')) || 1e9) - (parseInt(b.replace(/\D/g, '')) || 1e9) || a.localeCompare(b);
      const stopCard = (d, s, body) => card(`🚏 <span data-pl data-ko>${esc(s.name)}</span>${s.ars ? ' ' + m(esc(s.ars)) : ''} ${m(`${dist(d)}, <span>${dir(s)}${T.dirSfx}</span>`)}`, body + btn(T.navTo, () => setNav(s), 'k'));
      let body;
      if (RB) {
        // 서울 BIS 실제 정류소와 그곳을 지나는 실제 노선(최대 8개), 배차 간격, 운행 시간. 도착은 배차 간격으로 계산한 예상
        const stops = RB.near(P.x, P.z, 900).filter(([, s]) => s.routes.length && !seen.has(s.name + s.ars) && seen.add(s.name + s.ars)).slice(0, 4);
        body = stops.map(([d, s]) => {
          const rs = s.routes.slice().sort((a, b) => numSort(a.no, b.no)).slice(0, 8);
          const rows = rs.map(r => arr(`${badge(r.no, r.color)} ${esc(r.kind)} ${m(esc(r.ed || r.st))}`, !inSvc(r, now) ? `<em>${T.busOff}</em>` : r.term ? mmss(nextArr(s.name + r.no, r.term * 60)) + ' ' + m(f('every', { n: r.term })) : m(T.noTerm))).join('');
          const cw = s.on + s.off ? crowdTxt(RB.stopHour(s, h), RB.q, 'stopCrowd') : '';
          return stopCard(d, s, rows + (s.routes.length > rs.length ? m(f('moreLines', { n: s.routes.length - rs.length })) : '') + (cw ? m(cw) : ''));
        }).join('');
      } else if (OB) {
        // OSM 정류장 route_ref(실제 노선 번호). 배차 자료가 없으므로 도착 시간은 보이지 않는다
        const stops = near(OB, 40, 900).filter(([, s]) => !seen.has(s.name) && seen.add(s.name)).slice(0, 4);
        body = stops.map(([d, s]) => stopCard(d, s, s.rs.length ? `<div class=arr><span>${s.rs.slice().sort(numSort).slice(0, 12).map(no => badge(no, osmColor(no))).join(' ')}</span></div>` : m(T.noLines))).join('');
      }
      const busBase = curReg()?.transit?.bus ?? FA.bus;
      if (!seoul) return live + card('운행 지역 선택',
        note('출발 지역을 고르세요. 연결된 지역까지 환승 경로를 찾을 수 있습니다.') + link)
        + note('시간표가 없는 노선은 운행 시간과 배차를 추정합니다.');
      return link + live + (body || card(T.noStop, '')) + note(RB ? f('busNoteReal', { f: won(busBase), ym: ymTxt(RB.ym) }) : f('busNoteOsm', { f: won(busBase) }));
    }],
    bike: [() => {
      const local = regionalBike(), en = window.__i18n?.on;
      if (!local && dockLoad) releaseDocks();
      const source = local ? regionalStations() : tp();
      const title = local ? bikeTitle() : T.bike;
      // The pass is local even if the dock list has not loaded.
      const passCard = (dock, at) => {
        if (!sv.bike) return '';
        const start = sv.bike, paused = sv.bikeParked, minutes = bikeTime(), extra = bikeExtra(minutes);
        const current = () => sv.bike === start && sv.bikeParked === paused;
        return card(paused ? '🚲 자전거 이용 일시정지' : T.bikeUse,
          arr(T.useTime, `<em>${F(minutes)}${T.min}</em>`) + (extra ? arr(T.over, won(extra)) : '')
          + btn(paused ? '다시 타기' : '잠시 내리기', () => {
            if (!current()) return refresh();
            if (paused) {
              if (!canPedal()) return toast('밖에서 걷고 있을 때 다시 탈 수 있어요');
              // Keep elapsed riding time even when the device clock changed while parked.
              if (setPass(Date.now() - (paused - start), 0)) toast('🚲 자전거를 다시 탔어요');
            } else parkBike();
            refresh();
          }, paused ? 'g' : 'k')
          + (dock === undefined ? '' : btn(at ? f('giveBack', { n: esc(dock.name) }) : T.giveFar, () => {
            const total = bikeTime();
            if (!current() || !dock || dd(dock) >= 30 || extra !== bikeExtra(total)) return refresh();
            if (!setPass(0, 0, extra, T.over)) return;
            cnt('bike'); msg(title, f('bikeBack', { n: dock.name, m: F(total), o: extra ? ', ' + T.over + ' ' + won(extra) : '' }));
            toast(T.bikeBackT); refresh();
          }, paused ? 'k' : 'g', !at)));
      };
      if (source === undefined) return passCard() + wait;
      if (!source) return passCard() + card(title, m(T.noData) + (local ? btn(en ? 'Retry' : '다시 시도', () => {
        releaseDocks();
        refresh();
      }) : ''));
      const ns = local ? source(P) : near(source.bike, 5, 2000);
      dockPins = local ? ns.filter(([d]) => d < 600) : null;
      const [d0, s0] = ns[0] || [Infinity], at = d0 < 30;
      const pass = local ? (en ? '🚲 Bike share (1 hour) ' : '🚲 공공자전거 1시간권 ') + won(FA.bike)
        : f('bikePass', { f: won(FA.bike) });
      const info = local ? (en
        ? 'Stations from the Korean public bike register. Prices and availability are simulated.'
        : '전국자전거대여소표준데이터 기준 위치예요. 요금과 남은 자전거 수는 게임 설정이에요.') : T.bikeNote;
      let top = sv.bike ? passCard(s0 ?? null, at) : card(pass, at ? m(f('atDock', { n: esc(s0.name) })) + btn(en ? 'Rent bike' : '자전거 대여', () => {
        if (sv.bike || dd(s0) >= 30) return refresh();
        if (!canPedal()) return toast(T.walkOnly);
        if (!setPass(Date.now(), 0, FA.bike, title)) return;
        toast(local ? (en ? '🚲 Bike rented' : '🚲 자전거를 빌렸어요') : T.bikeGo); refresh();
      }, 'g') : m(T.rentFar));
      if (local && !ns.length) top += note(en ? 'No registered docks within 2 km.' : '2km 안에 등록된 대여소가 없어요.');
      if (local) top += btn(dockLoad.opening ? (en ? 'Loading' : '불러오는 중') :
        (en ? 'Bike trips and bus stops' : '자전거 나들이와 버스 정류장'), bikeTrips, '', dockLoad.opening);
      return roadView() + top + ns.slice(0, 5).map(([d, s]) => row('🚲', s.name, f('bikes', { r: dir(s), n: 3 + hash(s.name + new Date().getHours()) % 12 }), dist(d), () => setNav(s), 'data-pl data-ko')).join('') + note(info);
    }],
    suit: [() => ''], // no page of its own: go() puts the suit on
    taxi: [() => {
      if (trip) {
        const J = trip.job, s = J?.state, on = !J || /board|rid|leav/.test(s);
        return roadView() + card('🚕 ' + trip.plate, m(f('taxiTrip', { n: esc(trip.p.name), f: won(trip.fare) })) + arr(T.eta, `<em>${on ? T.riding : s === 'waiting' ? T.taxiHere : s === 'coming' ? dist(J.left) : T.taxiSeek}</em>`)
          + (!on ? note(T.taxiDoor) + btn(T.taxiCancel, () => { J.cancel(); toast(T.taxiCancelled); }, 'k') : s === 'riding' ? btn(T.taxiStop, () => { J.stop(); close(); }, 'k') : ''));
      }
      if (destination) {
        const p = destination, price = taxiFare(p);
        return roadView() + card(esc(nm(p.name, p.e)), m(dist(dd(p))) +
          `<img class=ph-cab alt="" src="${U('ui/vehicles/cab_2s.webp')}">` +
          arr(T.taxi, won(price)) + arr(T.bal, data.q ? won(data.q.state.won) : '-') +
          btn(T.callTaxi, () => callTaxi(p), 'y') + btn('목적지 바꾸기', back, 'k'));
      }
      const r = curReg(), tr = r?.transit;
      return roadView() + (nav ? card(T.toNav, m(f('est', { n: esc(nav.name), f: won(taxiFare(nav)) })) + btn(T.callTaxi, () => callTaxi(nav), 'y')) : '')
        + '<div class=ph-map-actions>' + btn(T.myCar, shut(() => toggleCar(true)), 'k') + btn(T.garage, shut(() => G.fleet.toggleGarage(true)), 'k') + '</div>' + search(T.taxiPh)
        + note(f('taxiNote', { r: r?.label || '서울', f: won(tr?.taxiBase ?? FA.taxi), bm: ((tr?.taxiBaseM ?? 1600) / 1000).toFixed(1), sm: tr?.taxiStepM ?? 131, np: R(((tr?.nightPeak ?? 1.4) - 1) * 100) }));
    }, () => {
      if (trip) return '';
      const pin = q ? [] : taxiPins(), taxiEx = p => dd(p) < 300 ? f('walkMin', { n: X(1, R(dd(p) / 75)) }) : won(taxiFare(p));
      // 맨 위 고정 줄: 깃든 시민의 지금 할 일, 집, 직장 (11차 비평: 실제 택시 앱처럼 집과 회사가 먼저)
      const pre = pin.map(([e, lb, p]) => row(e, (p.talk && window.__i18n?.on ? window.__i18n.tr(p.name) : nm(p.name, '')) || lb, /* 18차: 사람 목표는 사람 이름 규칙 ('Choeminhyeok' 대신 'Choi Minhyeok') */ `${lb.split(', ').map(x => `<span>${esc(x)}</span>`).join('<span>, </span>')}<span>, </span><span>${dir(p)}${T.dirSfx}</span>` /* 30차: 겹친 이름표('🎯 지금 할 일, 🏠 집')를 조각마다 옮기게 ('Now Hal Il') */, dist(dd(p)) + '<br>' + taxiEx(p), () => previewTaxi(p), 1)).join('');
      // 걸어갈 곳(300 m 안)은 1줄까지, 고정 줄과 같은 곳은 빼고, 5줄이 안 되면 8 km까지 넓혀 찾는다
      const pk = l => { let w = 0; return l.filter(([d, p]) => (d >= 300 || w++ < 1) && !pin.some(([, , a]) => H(a.x - p.x, a.z - p.z) < 50)); };
      // 역 앞처럼 300 m 안에 이름 있는 건물이 30곳 넘게 모인 곳은 가까운 30곳이 모두 걸어갈 곳이라 더 넓게 뽑아 거른다 (11차 비평: 강남역 2줄)
      return placeRows(previewTaxi, taxiEx, l => { if (q) return pk(l); const a = pk(once(find(q, 400))).slice(0, 25); return a.length + pin.length >= 5 ? a : pk(once(find(q, 400, 8e3))).slice(0, 25); }, pre);
    }], // 첫 택시 요금이 바로 보이게
    food: [() => {
      if (order) { const s = (order.t - performance.now()) / 1e3; return card(f('ordering', { s: esc(order.s) }), m(`${esc(order.m)}, ${won(order.p)}`) + arr(T.foodEta, `<em>${s > 0 ? (s >= 60 ? F(s / 60) + T.min + ' ' : '') + F(s % 60) + T.sec : T.soon}</em>`)); }
      const S = shops(); if (S === undefined) return wait;
      const r = curReg(), sp = pr => (ECO && r ? ECO.scaleMealPrice(pr, r) : pr);
      if (pick) {
        const [, e, kind, items] = menuOf(pick.name), d = dd(pick), wm = G.weather?.mode, dw = ECO?.DELIV_WX?.[wm], tip = ECO && r ? ECO.calcDeliveryTip(d, r, wm) : 3000;

        const [nm, rawPrice] = items[mealIndex], price = sp(rawPrice);
        const choices = items.map(([name, cost], i) =>
          `<button class="row meal" aria-pressed="${i === mealIndex}" data-k=${A(() => { mealIndex = i; refresh(); })}>
            <img class=dish alt="" src="${U('phone/dish' + (i % 3) + '.svg')}">
            <span class=t>${esc(name)}</span><b>${won(sp(cost))}</b></button>`).join('');
        const confirm = () => {
          if (order) return toast(T.busyOrder);
          if (!pay(price + tip, T.food)) return;
          order = { s: pick.name, m: nm, p: price + tip, t: performance.now() + N(180, 35 + d / 9) * (dw?.slow || 1) * 1e3 };
          pick = null; mealIndex = 0; refresh();
        };
        return card(`${e} ${esc(pick.name)} ${m(`${kind}, ${dist(d)}`)}`, choices)
          + card('', arr(esc(nm), won(price)) + arr('배달팁', won(tip))
            + btn(`${won(price + tip)} <span>주문하기</span>`, confirm))
          + note(f('foodNote', { f: won(tip) })) + (dw ? note(f('foodWx', { f: won(dw.tip) })) : '')
          + btn(T.back, back, 'k');

      }
      const fs = near(S, 12, 1500, x => x.c === 0 && openNow(x)), tip0 = ECO && r ? ECO.calcDeliveryTip(800, r, G.weather?.mode) : 3000;
      const categories = [...new Set(fs.map(([, x]) => menuOf(x.name)[2]))];
      if (!categories.includes(foodKind)) foodKind = '';
      const tabs = ['', ...categories].map(k => `<button class="${k === foodKind ? 'on' : ''}" data-k=${A(() => { foodKind = k; refresh(); })}>${esc(k || '전체')}</button>`).join('');
      return `<div class=chips>${tabs}</div><div class=ph-delivery>${glyph('pin')}${esc($('where')?.textContent)}<strong>가까운 가게</strong></div>` + (fs.filter(([, x]) => !foodKind || foodKind === menuOf(x.name)[2]).map(([d, x]) => { const [, e, kind] = menuOf(x.name); return row(`<img class=dish alt="${e}" src="${U('phone/dish' + hash(x.name)%3 + '.svg')}">`, x.name, `<span>${esc(kind)}</span>, <span>${dir(x)}${T.dirSfx}</span>`, dist(d), () => { pick = x; refresh(); view.querySelector(".ph-c").scrollTop = 0; }, 'data-ps data-ko'); }).join('') || card(T.noShop, '')) + note(f('foodNote', { f: won(tip0) }));
    }],
    home: [() => {
      const h = sv.home, S = shops(), hd = h ? dd(h) : 0;
      const top = h ? card(`${T.myHome} ${m(`<span>${esc(h.name)}</span>, ${dist(hd)}`)}`, btn(T.goHome, async () => { close(); fl.style.background = '#000'; fl.style.opacity = 1; await new Promise(r => setTimeout(r, 400)); try { await arrive(h); } finally { fl.style.opacity = 0; } }, 'g')
        + btn(hd < 40 ? T.rest : T.restFar, () => { const ps = ws.todPresets || [], i = (ps.findIndex(t => t.id === G.env.tod) + 1) % ps.length; G.env.applyTod(i); toast(f('rested', { t: ps.find(t => t.id === G.env.tod)?.label || '' })); refresh(); }, 'k', hd >= 40)
        + btn(T.goIn, () => { close(); G.enterHome?.(); }, 'g') + btn(T.homeNav, () => setNav(h), 'k')) : card(T.myHome, m(T.noHome));
      if (S === undefined) return top + wait;
      const ag = near(S, 1, 1500, x => x.c === 4 && /공인중개|부동산/.test(x.name))[0]?.[1];
      const ls = near(allPlaces(), 6, 1200, p => p.e === '🏢'), rg = curReg();
      const OW = globalThis.__koopOwn?.homes; quests(); if (!OW || !ECO) return top + wait;
      const kinds = Object.keys(OW.types), i = homeKind ?? N(3, kinds.indexOf(OW.own?.home?.type) + 1), k = kinds[i], v = OW.offer(k, rg?.rentIdx), own = OW.own, now = OW.day(), hc = OW.cost(own?.home?.type), vc = OW.cost(k, rg?.id);
      const lease = own ? card(T.lease, arr(T.dep, won(own.home.dep)) + (own.home.loan ? arr(T.depLoan, won(own.home.loan)) : '') + arr(T.rent, own.home.rent ? won(own.home.rent) : T.rentNone) + arr(T.upkeep, won(hc.fee)) + (hc.util ? arr(T.utility, won(hc.util)) : '') + arr(T.perDay, won(now.rent + now.home)) + (own.home.free > 0 ? m(f('rentFree', { d: own.home.free })) : '') + (own.due > 0 ? m(f('due', { w: won(own.due) })) : '')) : '';
      const tabs = kinds.map((x, j) => `<button class="${j === i ? 'on' : ''}" data-k=${A(() => { homeKind = j; refresh(); })}>${esc(OW.TYPE[x])}</button>`).join('');
      const why = OW.why(v), deal = card(f('room', { a: OW.types[k].m2 }), arr(T.dep, won(v.dep)) + (v.loan ? arr(T.depLoan, won(v.loan)) : '') + arr(T.fee, won(v.fee)) + (v.back ? arr(T.back1, '-' + won(v.back)) : '') + arr(v.pay < 0 ? T.payBack : T.payNow, won(Math.abs(v.pay))) + arr(v.interest ? T.rentLoan : T.rent, won(v.rent + v.interest)) + arr(vc.util ? T.upkeepAll : T.upkeep, won(vc.fee + vc.util)) + m(why || T.pickHome));
      return top + lease + `<div class=chips>${tabs}</div>` + deal + card(ag ? f('agent', { n: `<span data-ps data-ko>${esc(ag.name)}</span>` }) : T.agentNone, ls.map(([d, p]) =>
        row('🏢', p.name, `<span>${esc(homeSure === p.name + k ? T.sure : f('listing', { d: won(v.dep), m: won(v.rent) }))}</span>`, dist(d), async () => {
          if (h?.name === p.name && h.type === k) return; if (why) return toast(why);
          if (homeSure !== p.name + k) { homeSure = p.name + k; return refresh(); }
          homeSure = ''; if (!await OW.move(v, { name: p.name, x: p.x, z: p.z })) return;
          homeKind = null; msg(T.estate, f('homeMsg', { n: p.name, p: won(v.dep), m: won(v.rent) })); toast(f('contract', { n: p.name })); refresh();
        }, 'data-pl data-ko')).join('')) + note(T.homeNote);
    }],
    music: [() => {
      const toggleTrivia = () => {
        sv.triv = sv.triv === 0 ? 1 : 0; save(); refresh();
        view.querySelector('[role=switch]')?.focus({ preventScroll: true });
      };
      const settings = `<button class="row sw${sv.triv !== 0 ? ' on' : ''}" role=switch aria-checked=${sv.triv !== 0} data-k=${A(toggleTrivia)}><span class=t><b>${esc(T.triv)}</b><small>${esc(T.trivNote)}</small></span><i></i></button>`
        + note(T.musicNote);
      return music ? music.html(settings) : (musicError ? btn(T.musicLoad, () => { warmMusic(); refresh(); }) : warmMusic()) + settings;
    }],
    job: [() => {
      const Q = quests(); if (!Q) return wait;
      const a = Q.activeMission, dn = Q.state.jobsDone || {}, back = !a && Q.returnOffer;
      return (a ? card(f('doing', { n: esc(a.title || '') }), m(`${esc(a.targetName || '')}, ${dist(dd(a))}`) + btn(T.navTo, () => setNav({ name: a.targetName, x: a.x, z: a.z }))) : '')
        + T.jobs.map(j => [j, Q.jobLook?.(j[0]) || { open: true }]).sort((x, y) => !x[1].open - !y[1].open || (x[1].wait ? 1 : 0) - (y[1].wait ? 1 : 0) || (x[1].left || 0) - (y[1].left || 0)).map(([[k, t, d, b, c], s]) => {
          if (!s.open) return card(t, m(d) + '<br>' + m(s.wait || !s.ready ? `경력 ${s.have}/${s.n}` : '자격 시험 가능') + btn(s.ready ? '자격 시험 보기' : '여는 조건 보기', shut(() => s.ready ? Q.startExam(k) : Q.startJob(k)), s.ready ? 'y' : 'k'));
          const offer = k === 'delivery' && back;
          const message = offer ? f('returnRequest', { shop: esc(offer.name) }) : d;
          const follow = offer ? btn(T.returnDelivery, shut(() => Q.startJob(k, true)), c) : '';
          const model = { taxi: 'cab_2s', delivery: 'scooter_125', bus: 'shuttle', police: 'police_ev', amb: 'ambulance', fire: 'firetruck', pilot: 'airliner', air: 'heli', tow: 'truck_1t' }[k];
          const picture = k === 'sanitation' || k === 'snow' ? 'ui/job-' + k + '.webp' : model && 'ui/vehicles/' + model + '.webp';
          return card((picture ? `<img class=job-car alt="" src="${U(picture)}">` : '') + t, m(message) + m(f('done', { n: dn[k] || 0 })) + follow
            + btn(b, shut(() => Q.startJob(k)), offer ? 'k' : c));
        }).join('');
    }],
    cam: [() => {
      quests(); const a = data.q?.activeMission;
      return (a?.kind === 'photo' ? card(T.photoM, m(`${esc(a.targetName)}, ${dist(dd(a))}`)) : '')
        + `<div class="chips camera-tools"><button class="${sv.stamp ? 'on' : ''}" data-k=${A(() => { sv.stamp = !sv.stamp; save(); refresh(); })}>${T.stamp}</button><button data-k=${A(() => { const e = $('hud').style; e.display = e.display === 'none' ? '' : 'none'; refresh(); })}>${T.hud}</button></div>
          <canvas class=viewfinder width=640 height=800 style="filter:${J.camF[sv.fx || 0][2]}"></canvas>
          <div class="chips filters">` + J.camF.map((x, i) => `<button class="${(sv.fx || 0) === i ? 'on' : ''}" data-k=${A(() => { sv.fx = i; save(); refresh(); })}>${esc(x[1])}</button>`).join('') + '</div>'
        + `<button class=shutter aria-label="${T.snap}" title="${T.snap}" data-k=${A(snap)}></button>`
        + h4(f('album', { n: sv.shots.length })) + '<div class=shots>'
        + sv.shots.map(s => `<img src="${s.img}" title="${esc(s.where)}" data-k=${A(() => mkEl('a', { href: fulls.get(s.id) || s.img, download: `koreaworld-${s.id}.jpg` }).click())}>`).join('') + '</div>' + note(T.albumNote);
    }],
    msg: [() => {
      const npc = npcR(); if (chatU) return npc ? chatView() : wait;
      const friends = (npc?.friendIds?.() || []).filter(u => u !== npc.life?.n?.uuid)
        .map(u => npc.who(u)).filter(n => n?.age >= 19);
      const seen = new Set(friends.map(n => n.uuid));
      const act = (G.npc?.active || []).filter(a => a.npc && !seen.has(a.npc.uuid)).slice(0, 8);
      for (const a of act) seen.add(a.npc.uuid);
      const ct = sv.ct.filter(c => !seen.has(c.u));
      const known = friends.map(n => {
        const a = npc.active.find(a => a.npc?.uuid === n.uuid);
        return row(face(n),n.displayName,esc(lastOf(n.uuid) || jobOf(n)),
          a ? dist(H(a.x-P.x,a.z-P.z)) : esc(n.districtShort),() => npc.who(n.uuid) ? openChat(n.uuid,true) : refresh());
      }).join('');
      // 30분 안에 온 메시지(친구 답장, 결제 알림)는 맨 위에: 주변 시민 목록 아래에 묻혀 못 보던 것 (10차 비평)
      const now = Date.now(), top = sv.msgs.filter(x => now - x.at < 18e5).slice(0, 3);
      // Only the three previews move above the contacts. A fourth recent
      // reply must stay in the inbox so filtering can still find it.
      const rest = sv.msgs.filter(x => !top.includes(x));
      const bubble = x => `<div class=bub${x.u ? ` data-k=${A(() => openChat(x.u, String(x.u).includes(':fam:')))}` : ''}><b>${esc(x.from)}</b><br>${esc(x.t)}${note(stampOf(x))}</div>`;
      return filterField('대화 또는 이름 검색') + '<div data-no-match role=status class=note hidden>검색 결과가 없어요</div>'
        + (top.length ? h4(rest.length ? T.noYm : T.inbox) + top.map(bubble).join('') : '')
        + (known ? h4(J.rk.f) + known : '') + h4(T.near) + (act.map(({ npc: n, x, z }) => row(face(n), n.displayName, esc(lastOf(n.uuid) || jobOf(n) || n.districtShort || ''), dist(H(x - P.x, z - P.z)), () => openChat(n.uuid))).join('') || m(npc === undefined ? T.loading : T.noNpc))
        + (ct.length ? h4(T.contacts) + ct.map(c => row('💬', c.n, esc(c.l), ago(c.at), () => openChat(c.u))).join('') : '')
        + (npc ? btn(T.npcList, shut(() => G.openNpc()), 'k') : '')
        + (rest.length ? h4(T.inbox) + rest.map(bubble).join('') : top.length ? '' : h4(T.inbox) + note(T.noMsg));
    }],
    wx: [() => {
      const w = need('wx', () => G.ensureWeather()); if (!w) return wait;
      const L0 = w.liveData || {}, F1 = fc(), L = !L0.updatedAt && F1 ? { ...L0, tempC: F1.hourly.temperature_2m[0], updatedAt: 1 } : L0, E = G.env, chip = (on, l, fn) => `<button class="${on ? 'on' : ''}" data-k=${A(() => { fn(); setTimeout(refresh, 60); })}>${esc(l)}</button>`;
      return `<div class=card style="text-align:center"><strong>${esc($('where')?.textContent)}</strong><div class=ph-temp>${L.tempC != null ? R(L.tempC) + '°' : '-'}</div><b>${esc(skyNow())}</b>${(w.liveOn || !L.live) && w.feelsC != null && L.tempC != null && Math.abs(w.feelsC - L.tempC) >= 1 ? m('<br>' + f(w.liveOn ? 'feels' : 'feelsEst', { t: R(w.feelsC) })) : ''}${m('<br>' + f('wind', { s: L.windSpeedMs?.toFixed?.(1) ?? '-', d: J.dir[R(((L.windDirDeg || 0) % 360) / 45) % 8] }))}${w.rh != null && T.rh ? m('<br>' + f(L.live && L.rhLive != null ? 'rh' : 'rhEst', { v: R(w.rh) })) : ''}${sunT ? ((la, lo, s = sunT(la, lo), k = new Date(Date.now() + 9 * 36e5), md = k.toISOString().slice(5, 10)) => note(f('sunRS', { r: hm(s.rise), s: hm(s.set) })) + (md === '12-31' || md === '01-01' ? note(f('sunNy', { r: hm(sunT(la, lo, Date.UTC(k.getUTCFullYear() + (md === '12-31'), 0, 1, 3)).rise) })) + ((cw => cw && T.sunNyC ? note(T[cw.wet && cw.from < 9 || cw.c >= 70 ? 'sunNyC' : 'sunNyS']) : '')(G.weather?.climOn && G.weather.climWeek ? G.weather.climWeek(Date.UTC(k.getUTCFullYear() + (md === '12-31'), 0, 1, 3), 1, la, lo)[0] : null)) /* 평년 날씨 모형이면 해돋이 하늘(추정) */ : '') + ((n => n && T.terms?.[n] ? note(T.terms[n]) : '')(sunTerm?.(Date.now()))) + ((l => l?.m && T.lunar ? note(f(l.leap ? 'lunarLeap' : 'lunar', { m: l.m, d: l.d }) + (HD.sonEomneun?.() && T.lunarSon ? `<span>${esc(T.lunarSon)}</span>` : '')) : '')(HD?.lunarDate?.())) + ((v => v == null || !T.tideN ? '' : note(v === 'J' ? T.tideJ : v === 'M' ? T.tideM : f('tideN', { n: v })))(HD?.mulTtae?.(Date.now(), HD.tideWest?.(la, lo)))) + ((s => !s || !T.starsM ? '' : note(s.k < .2 ? T.starsCloud : f('starsM', { m: s.nelm.toFixed(1) }) + (s.planets?.length ? '<br>' + esc(T.starsP) + ' ' + s.planets.map(n => `<span>${esc(n)}</span>`).join(', ') : '')))(globalThis.__game?.env?.stars)))(O.lat - P.z / O.kz, O.lon + P.x / O.kx) : ''}${note(L.updatedAt && L.live ? T.live : w.climOn && T.clim ? T.clim : T.dflt)}${L.pm25 != null ? note(`${aqGrade ? esc(J.aqG[aqGrade(L.pm25, L.pm10)]) + ': ' : ''}PM2.5 ${R(L.pm25)}, PM10 ${R(L.pm10 ?? 0)} ㎍/㎥`) : ''}${w.dustY ? note(T.yDust) : ''}${w.liveOn && L.visM > 0 && L.visM < 1e4 ? note(f('visKm', { v: L.visM < 1e3 ? (L.visM / 1e3).toFixed(1) : R(L.visM / 1e3) })) : ''}${w.liveOn && typeof w.anomC === 'number' && Math.abs(w.anomC) >= 2 && T.anomUp ? note(f(w.anomC > 0 ? 'anomUp' : 'anomDn', { d: Math.abs(w.anomC).toFixed(1) })) : ''}${w.icy ? note(T.icyNow) : ((r) => r && r.dryH != null && r.dryH >= 0 && r.dryH < 3 && r.tempLive > 0 && r.tempLive <= 2 && T.bridgeIceNow ? note(T.bridgeIceNow) : '')(w.climRoad || (w.liveOn ? L : null))}${((y) => y > 0 && y < 2000 && T.snowLine ? note(f('snowLine', { m: (Math.round(y / 50) * 50).toLocaleString('en-US') })) : '')(w.snowLine?.())}${((k, t = Date.now()) => k && T.kimjang && t >= k.start - 21 * 864e5 && t < k.start + 14 * 864e5 ? note(f(k.on ? 'kimjangOn' : 'kimjang', { m: k.m, d: k.d })) : '')(w.kimjang?.())}${w.lakeIce >= .3 && T.lakeIce ? note(T.lakeIce) : ''}${w.liveOn && typeof L.sst === 'number' && T.sst ? note(f(typeof L.waveM === 'number' ? 'sstWave' : 'sst', { t: L.sst.toFixed(1), h: typeof L.waveM === 'number' ? L.waveM.toFixed(1) : '' })) : ''}</div>`
        + fcView()
        + h4(T.wxSet) + '<div class=chips>' + (w.modes || []).map(x => chip(x === w.mode, (w.labels || {})[x] || x, () => w.setWeather(x))).join('') + '</div>'
        + h4(T.todSet) + '<div class=chips>' + (ws.todPresets || []).map((t, i) => chip(t.id === E.tod, t.label, () => E.pinnedTod ? E.pinTod(t.id) : E.applyTod(i))).join('') + '</div>';
    }],
    pay: [() => {
      const Q = quests(); if (!Q) return wait;
      const s = Q.stats(), tr = curReg()?.transit;
      const gift = sv.msgs.find(x => x.from === T.telco && x.t === T.giftMsg);
      const me = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.n, mo = me && BD && HD ? BD.monthOf(me, Date.now()) : null; /* 일하는 몸만(gross 있음) */
      return `<div class="card balance"><b>KO-OP　/　${app("pay")[2]}</b>${glyph("pay")}${m(T.bal)}<div style="font-size:30px;font-weight:800;letter-spacing:-.03em">${won(Q.state.won)}</div>${m(f('lv', { l: 1 + F(sqrt(s.xp / 80)), x: s.xp.toLocaleString() }))}${mo?.gross ? m(f('payNext', { d: HD.daysToPay(), v: won(R(Math.max(0, mo.net - (wageOf().adv || 0)) / 1e4) * 1e4) }) + (wageOf().adv > 0 ? ' ' + f('payNextAdv', { v: won(wageOf().adv) }) : '')) : ''}</div>`
        + (gift ? card('개통 지원금', arr(T.telco, '+' + won(FA.gift))) : '')
        + card(T.rec, arr(T.gu, s.visitedDistricts + ' / 25') + arr(T.photos, s.photosTaken) + arr(T.jobN, Object.values(s.jobsDone).reduce((a, b) => a + b, 0) + T.times))
        + (() => { const k = KP && ldJ('seoulworld-rpg.kpass.v1', null), npc = typeof G.npc === 'function' ? G.npc() : G.npc; if (!k || k.m !== KP.monthKey()) return ''; const home = KP.kpassHome(npc?.life?.n), c = KP.kpassCat(+npc?.life?.n?.age, k, home), r = KP.kpassRefund(k, c, home); return card(T.kpT, arr(T.kpN, k.trips.length + T.times) + arr(T.kpW, won(k.won)) + arr(T.kpR, c ? won(r.won) : T.kpNo) + m(T.kpNote)); })()
        + (() => { const M = SL?.monthSpend?.(); const E = M ? Object.entries(M.by).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]) : []; const P = M?.prev; if (!E.length && !P) return ''; /* 이번 달 쓴 돈: 아이콘별 합계, 많은 차례로 6개, 지난달 합계 */ return card(f('spendM', { m: +M.m.slice(5, 7) }), arr(T.spendSum, won(E.reduce((a, e) => a + e[1], 0)) + ' ' + m(f('spendN', { n: M.n }))) + E.slice(0, 6).map(([i, w]) => arr(esc(i), won(w))).join('') + (P ? arr(f('spendPrev', { m: +P.m.slice(5, 7) }), won(P.won) + ' ' + m(f('spendN', { n: P.n }))) : '')); })()
        + (() => { const L = SL?.recentSpend(8) || []; return L.length ? card(T.spendT, L.map(([t, i, n, w]) => arr(esc(i + ' ' + (globalThis.__i18n?.tr?.(n) ?? n)), '-' + won(w) + ' ' + m(((d, k) => d.slice(0, 10) === k ? d.slice(11, 16) : +d.slice(5, 7) + '/' + +d.slice(8, 10))(new Date(t + 9 * 36e5).toISOString(), new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)))) /* 오늘이면 시각, 아니면 월/일(한국 시각) */).join('')) : ''; })()
        + btn(T.questOpen, shut(() => G.quests.toggle(true)), 'k') + note(f('fares', { s: won(tr?.sub ?? FA.sub), b: won(tr?.bus ?? FA.bus), k: won(FA.bike), t: won(tr?.taxiBase ?? FA.taxi) }));
    }],
    smap: [() => {
      const S = subway(); if (!S) return wait;
      mv ||= { x: P.x, z: P.z, s: 12 }; setTimeout(drawMap);
      const t = mSel && S.raw.find(x => x.id === mSel);
      return `<div class=smw><svg id=ph-sm></svg><div class=smz><button data-k=${A(() => zoom(.6))}>+</button><button data-k=${A(() => zoom(1 / .6))}>−</button><button data-k=${A(() => { mv.x = P.x; mv.z = P.z; drawMap(); })}>◎</button></div></div>`
        + (t ? card(`${t.lines.map(l => lnB(l, S.lines)).join('')} ${esc(t.name)}${T.stnSfx} ${m(esc(t.gu || '') + ', ' + dist(dd(t)))}`, '<div class=two>' + btn(T.navTo, () => { setNav(stnNav(t)); refresh(); }, 'k') + '</div>') : note(T.smNote))
        + '<div class=chips>' + Object.entries(S.lines).map(([l, L]) => `<span class=ln style="background:${L.color}">${esc(L.name || l)}</span>`).join('') + '</div>';
    }],
    set: [() => {
      const tg = (on, l, fn) => `<button class="row sw${on ? ' on' : ''}" role=switch aria-checked=${on} data-k=${A(() => { fn(); save(); refresh(); })}><span class=t><b>${esc(l)}</b></span><i></i></button>`;
      return h4(T.wall) + '<div class=wall>' + [...J.wall, wallpaper].map((w, i) => `<button aria-label="${T.wall} ${i+1}" class="${(sv.wall ?? J.wall.length) === i ? 'on' : ''}" style="background:${esc(w)}" data-k=${A(() => { sv.wall = i; save(); refresh(); })}></button>`).join('') + '</div>'
        + card(T.setSound, tg(!sv.dnd, T.dnd, () => { sv.dnd = !sv.dnd; }) + tg(!!sv.voice, T.voiceSet, () => { sv.voice = +!sv.voice; }) + `${m(T.vol)}<input type=range min=0 max=1 step=.05 value=${vol} id=ph-vol style="padding:0;height:24px;margin:4px 0 0">`)
        + card(T.about, arr(T.myNum, sv.num ||= '010-' + (1e3 + mh('n' + Date.now()) % 9e3) + '-' + (1e3 + mh('m' + Date.now()) % 9e3)) + arr(T.myPh, sv.shots.length) + arr(T.contacts, sv.ct.length) + arr(T.achN, `${sv.ach.length} / ${J.ach.length}`))
        + note(T.setNote);
    }],
    ach: [() => {
      quests(); const dn = J.ach.filter(a => sv.ach.includes(a[0])).length;
      return `<div class=card><h4>${T.achT2}</h4>${m(f('achSum', { a: dn, b: J.ach.length }))}<div class=bar><i style="width:${R(dn / J.ach.length * 100)}%"></i></div></div>`
        + J.ach.map(([id, e, n, d, k, g, w]) => { const ok = sv.ach.includes(id), v = N(achVal(k), g); return `<div class="ach${ok ? ' ok' : ''}"><i>${ok ? e : '🔒'}</i><span><b>${esc(n)}</b><small>${esc(d)}</small><div class=bar><i style="width:${R(v / g * 100)}%"></i></div></span><em>${ok ? '✓' : `${v}/${g}`}${w ? `<br><small>${won(w)}</small>` : ''}</em></div>`; }).join('');
    }],
    citizens: [() => {
      const npc = npcR(), nearPeople = (npc?.active || []).filter(a => a.npc).slice(0, 6);
      return `<div class=ph-people>${nearPeople.slice(0,3).map(a => face(a.npc)).join('')}<h4>오늘은 누구로 살아볼까요?</h4>` + btn('<span>전국</span> <span>깃들기</span>', async () => {
      try {
        const { pickCitizen } = await import('../npc/citizen-picker.js');
        if (!open || cur !== 'citizens') return;
        await pickCitizen(async (person, point) => {
          const npc = await G.ensureNpc();
          await npc.readyPromise;
          const n = await npc.resolveCitizen(person.uuid);
          if (!n || n.uuid !== person.uuid) throw Error('Missing citizen');
          await npc.liveAs(n, 1, point.h);
          if (npc.life?.n !== n) throw Error('Citizen switch rejected');
          close(); // 몸은 liveAs가 그 시각 일과 자리 둘레 보도로 옮긴다 (12차)
        }, G.npc?.life?.n?.uuid);
      } catch { toast('선택한 시민의 일과를 불러오지 못했어요.'); }
    }, 'b') + '</div>' + h4(T.near) + nearPeople.map(({npc:n,x,z}) =>
        row(face(n),n.displayName,esc(jobOf(n) || n.districtShort),dist(H(x-P.x,z-P.z)),() => profile(n.uuid))).join('')
        + btn(T.npcList, shut(() => G.openNpc()), 'k') + btn(app('msg')[2], () => go('msg'), 'k');
    }],
    // 피드: 시뮬레이션 세계를 들여다보는 창(public/phone/feed.js, 처음 열 때 받음)
    // 할 수 있는 일: 도움말과 같은 목록(public/ui/things-to-do.js, 처음 열 때 받음). 누르면 그곳으로 바로 이동
    play: [() => {
      if (!TD) { tdLoad(); return card(T.loading, ''); }
      const leave = () => close(), jump = (what, t) => () => TD.goThing(G, what, t, { toast, leave });
      const how = D.body.classList.contains('mb-touch') ? '도착하면 동작과 요금을 확인하고 오른쪽 손 모양이나 가게 버튼을 누르세요.' : '도착하면 동작과 요금을 확인하고 F 키를 누르세요.';
      return note(how) + TD.THINGS.map(([title, rows]) => { const list = rows.filter(r => r[2]?.length); return list.length ? card(esc(title), list.map(([what, where, to]) => to.length === 1
        ? row('📍', what, esc(where), '›', jump(what, to[0]))
        : `<div class=ph-do><b>${esc(what)}</b><small>${esc(where)}</small><div>${to.map(t => btn(esc(t[0]), jump(what, t), 'k')).join('')}</div></div>`).join('')) : ''; }).join('');
    }],
    feed: [() => FD ? FD.render(ui, { profile, face }) : (fdLoad(), card(T.loading, ''))],
    // AI 신의 시선: Claude, GPT, Gemini, 모두의 AI 호환, 5080 서버 백본, 오프라인 분석(public/phone/ai.js, 처음 열 때 받음)
    ai: [() => AI ? AI.render(ui) : (aiLoad(), card(T.loading, ''))],
    // 도시 시뮬레이션 앱(시정, 경제, 인구, 사회실험, 만약에, 트윈)은 홈 화면에 흩지 않고 이 폴더 하나에 모은다
    sims: [() => `<div class=ph-seoul></div><div class="ph-g fold">${SIMS.map(app).filter(Boolean).map(icon).join('')}</div>` + note(T.simsNote)],
  };
  let FD = null, fdP = null, AI = null, aiP = null;
  let TD = null, tdP = null; const tdLoad = () => tdP ||= import(new URL('ui/things-to-do.js', D.baseURI).href).then(m => { TD = m; refresh(1); }, e => { tdP = null; console.warn('[play]', e); });
  const fdLoad = () => fdP ||= import(new URL('phone/feed.js', D.baseURI).href).then(m => m.create(G)).then(x => { FD = x; refresh(); }, e => { fdP = null; console.warn('[feed]', e); });
  const aiLoad = () => aiP ||= import(new URL('phone/ai.js', D.baseURI).href).then(m => m.create(G, { toast, closePhone: () => close(), openPhoneAi: () => go('ai') })).then(x => { AI = x; refresh(1); }, e => { aiP = null; console.warn('[ai]', e); });
  const SIMS = ['gov', 'econ', 'pop', 'social', 'whatif', 'twin'];

  // 다른 번들 밖 모듈이 앱을 붙인다: { id, e, l, c, render(ui) -> html, live?, badge?() } (G.phoneApps에 넣거나 addApp)
  const ext = {}, ui = { A, btn, row, card, m, note, h4, esc, dist, dd, dir, setNav: p => { setNav(p); refresh(); }, refresh: force => refresh(force), go: id => go(id), close: () => close(), toast };
  const addApp = d => { if (!d?.id || unavailable(d.id) || ext[d.id] || APPS[d.id]) return; ext[d.id] = d; APPS[d.id] = [() => d.render(ui)]; if (!J.apps.some(a => a[0] === d.id)) J.apps.push([d.id, d.e, d.l, d.c]); if (open && !cur) render(); };
  for (const d of G.phoneApps || []) addApp(d);
  let intercity, openingIntercity, intercityFailed;
  const inIntercity = () => open && cur === 'intercity' && !call;
  addApp({ id: 'intercity', e: '🚍', l: window.__i18n?.on ? 'Intercity' : '시외 환승', c: '#087e83', render() {
    if (intercity) return intercity.render();
    if (intercityFailed) return btn(window.__i18n?.on ? 'Retry' : '다시 시도', () => {
      intercityFailed = false;
      refresh(true);
    });
    openingIntercity ||= import(U('phone/intermodal/app.js')).then(mod => {
      intercity = mod.create({ ...ui, view, active: inIntercity, P, nm, norm, match, gameHour,
        assetUrl, destinations: () => [G.map?.dest, nav],
        date: () => GD?.gameNow?.() ?? Date.now() });
    }).catch(() => { intercityFailed = true; }).finally(() => {
      openingIntercity = null;
      if (inIntercity()) refresh(true);
    });
    return note('…');
  } });

  let previewAt = 0;
  const camFx = () => {
    G.phonePreview = null;
    G.renderer.domElement.style.filter = open && cur === 'cam' && !call ? J.camF[sv.fx || 0][2].replace('none', '') : '';
  };
  function decorate() {
    const roads = view.querySelector('.ph-roads');
    if (roads) {
      const bikes = cur === 'bike';
      const points = bikes ? (dockPins || near(data.tp?.bike || [], 16, 600)).map(([,p]) => [3 + hash(p.name + new Date().getHours()) % 12, p])
        : once(find('', 40, 500)).map(([,p]) => [nm(p.name, p.e), p]);
      streetMap(roads, G, points, bikes);
    }
    // Copy the current frame before WebGL discards it. Don't render the world twice.
    const preview = view.querySelector('.viewfinder');
    if (preview && open) {
      const ctx = preview.getContext('2d');
      G.phonePreview = source => {
        const now = performance.now();
        if (now < previewAt || !source.width || !source.height) return;
        previewAt = now + 80;
        const w = N(source.width, source.height * .8), h = w * 1.25;
        ctx.drawImage(source, (source.width-w)/2, (source.height-h)/2, w, h, 0, 0, 640, 800);
      };
      const filters = view.querySelector('.filters');
      filters.scrollLeft = filters.querySelector('.on').offsetLeft - filters.clientWidth/2;
    }
    if (cur === 'msg' && !chatU) filterRows('.row,.bub');
    if (cur === 'gov') {
      const map = mkEl('div', { className: 'ph-seoul' });
      const district = G.guAt?.(P.x, P.z);
      if (district) map.style.backgroundImage = 'url("' + U('ui/seoul.svg#' + encodeURIComponent(district)) + '")';
      view.querySelector('.card')?.after(map);
    }
    if (cur === 'psy') view.querySelector('.card:has(button)')?.classList.add('quiz');
    if (cur === 'twin') {
      const here = view.querySelector('.card');
      if (here) {
        const canvas = mkEl('canvas', { width: 640, height: 360, className: 'ph-scene' });
        here.prepend(canvas);
        G.phonePreview = source => {
          const w = N(source.width, source.height * 16 / 9), h = w * 9 / 16;
          canvas.getContext('2d').drawImage(source, (source.width-w)/2, (source.height-h)/2, w, h, 0, 0, 640, 360);
          G.phonePreview = null;
        };
      }
    }
    portraits(G, view, people);
  }

  const paths = {
    intercity: 'M5 4h14v12H5zM5 11h14M8 16v2m8-2v2M2 21h20m-4-3 4 3-4 3',
    ...extra,
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    pin: 'M12 22Q4 13 4 9a8 8 0 1 1 16 0q0 4-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    star: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
    cam: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    msg: 'M3 5h18v13H9l-6 3zM7 10h10m-10 4h7',
    pay: 'M3 8l14-5v5M3 8h18v12H3zM21 12h-6v4h6',
    sub: 'M5 16V6q0-3 7-3t7 3v10q0 2-2 2H7q-2 0-2-2M5 11h14M8 15h.3m7.4 0h.3M8 18l-3 3m11-3 3 3',
    bus: 'M5 18V6q0-3 3-3h8q3 0 3 3v12zM5 12h14M7 18v3m10-3v3M8 15h.2m7.6 0h.2M3 8v3m18-3v3',
    smap: 'M4 18l6-12h9M5 7l8 11h7M12 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    bike: 'M9 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0m13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M6 16l4-8 3 8 4-8H9m10 8-3-11h-3M7 5h3',
    taxi: 'M3 12l3-6h12l3 6v6H3zM3 12h18M6 18v2m12-2v2M7 15h1m8 0h1M10 3h4',
    psy: 'M12 21C-7 9 6-1 12 7c6-8 19 2 0 14M7 12h3l2-2 2 4 2-2h1',
    citizens: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20q1-6 7-6t7 6M16 5q6 3 0 6m1 3q4 1 5 6',
    food: 'M3 12h18a9 9 0 0 1-18 0M9 21h6M7 8V5m5 3V3m5 5V5',
    home: 'M2 11L12 3l10 8M5 9v12h5v-7h4v7h5V9',
    job: 'M3 7h18v13H3zM9 7V4h6v3M3 12q9 4 18 0m-9 1v3',
    feed: 'M3 4h18v16H3zM4 17l5-6 4 4 3-3 4 5M15 8h1',
    music: 'M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0m11-2a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
    wx: 'M7 19a5 5 0 0 1 0-10 6 6 0 0 1 12 3 3.5 3.5 0 0 1-1 7z',
    sims: 'M3 21V9h6v12M9 21V3h7v18M16 12h5v9H2M12 7h1m-1 5h1',
    ach: 'M6 3h12q0 12-6 12T6 3M6 6H2q0 6 6 6m10-6h4q0 6-6 6M12 15v5m-5 1h10',
    set: 'M4 7h8m5 0h3M4 17h3m5 0h8M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m-5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    news: 'M4 4h13v16H4zM17 9h4v9q0 2-4 2M8 8h5m-5 4h5m-5 4h3',
    life: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 14q4 6 8 0M9 9v1m6-1v1',
    play: 'M3 17q3-3 6 0t6 0 6 0M5 13L15 5l4 4-9 6M14 6l3 3',
    suit: 'M14.3 4.6a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0M9.5 9h5l7.5 4.5-6.5 1 1.5 7-5-4.5-5 4.5 1.5-7-6.5-1Z',
    space: 'M3 21l3-6m3 3-2 3m-3-9 3-5 4 1M12 20l5-3-1-4M7 13Q13 3 21 3q0 8-10 14zM15 9h.3',
    world: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
  };
  const glyph = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id === 'pop' ? 'citizens' : id] || paths.world}"/></svg>`;
  const folders = [
    ['교통', 'sub', ['sub', 'smap', 'bus', 'bike', 'taxi', 'suit']],
    ['생활', 'home', ['home', 'play', 'food', 'job', 'music', 'wx', 'life', 'psy', 'regional', 'set']],
    ['소셜', 'citizens', ['citizens', 'feed']],
    ['세계', 'world', []],
  ];
  let folder = -1;
  const group = id => {
    if (id === 'intercity') return 0;
    const n = folders.findIndex(a => a[2].includes(id));
    return n < 0 ? folders.length - 1 : n;
  };
  const app = id => J.apps.find(a => a[0] === id);
  const badge = id => id === 'msg' ? sv.unread : id === 'citizens' ? G.npc?.unread
    : id === 'music' && mus ? '♪' : id === 'food' && order ? '1' : ext[id]?.badge?.();
  const tile = ([id, , , c]) => `<i style="--c:${colors[id] || c}">${art[id] ? `<svg class=art viewBox="0 0 56 56" aria-hidden=true>${art[id]}</svg>` : glyph(id)}</i>`;
  const icon = ([id, , l]) => {
    const b = badge(id);
    if (id === 'bike' && regionalBike()) l = bikeTitle();
    return `<button class=ph-a data-app="${esc(id)}" data-k=${A(() => go(id))}>${tile(app(id))}${b ? `<b class=bd>${esc(String(b))}</b>` : ''}<span>${esc(l)}</span></button>`;
  };
  const pickFolder = index => { folder = index; view.scrollTop = 0; render(); view.querySelector('.ph-g')?.scrollTo(0, 0); };
  const back = () => {
    if (cur === 'intercity' && intercity?.back()) return;
    if (cur === 'msg' && chatU) { chatU = null; render(); }
    else if (cur === 'bus' && regionalOpen) {
      if (transitLoad) { dropTransit(); drawTransit(); }
      else regional.back();
    }
    else if (cur === 'food' && pick) { pick = null; mealIndex = 0; render(); }
    else if (cur === 'taxi' && destination) { destination = null; render(); }
    else if (cur === 'sub' && subTarget) { subTarget = null; render(); }
    else if (cur) go(null);
    else if (folder >= 0) pickFolder(-1);
    else close();
  };
  const wallpaper = 'url("' + U('phone/seoul.svg') + '") center / cover';
  const header = (name, prev) => `<div class=ph-h><button aria-label="${T.msgBack}" data-k=${A(prev)}>${glyph('left')}</button><b>${esc(name)}</b><button aria-label="${T.home}" data-k=${A(() => { folder = -1; go(null); })}>${glyph('home')}</button></div>`;
  const filterField = label => `<label class=ph-filter>${glyph('search')}<input type=search placeholder="${label}" aria-label="${label}" autocomplete=off></label>`;
  function filterRows(selector) {
    const field = view.querySelector('.ph-filter input');
    if (!field) return;
    field.oninput = () => {
      const query = norm(field.value);
      let found = false;
      for (const el of view.querySelectorAll(selector)) {
        el.hidden = !match(el.textContent, query);
        if (!el.hidden) found = true;
      }
      const miss = view.querySelector('[data-no-match]');
      if (miss) {
        // Keep a matching thread next to the search field on short phones.
        for (const el of miss.parentElement.children) {
          if (el.matches('h4,.m,.note,.btn')) el.hidden = !!query;
        }
        miss.hidden = !query || found;
      }
    };
  }
  function launcher() {
    const apps = J.apps.filter(([id]) => !J.dock.includes(id) && !SIMS.includes(id) && (id !== 'sims' || J.apps.some(a => SIMS.includes(a[0]))));
    const folderApps = n => apps.filter(([id]) => group(id) === n)
      .sort(([a], [b]) => Object.keys(colors).indexOf(a) - Object.keys(colors).indexOf(b));
    const dock = '<div class=ph-dk>' + J.dock.map(id => icon(app(id))).join('') + '</div>';
    if (folder === folders.length) return header('앱 검색', back) + filterField('앱 검색') + '<div class="ph-g library">' + J.apps.map(icon).join('') + '</div>';
    if (folder >= 0) return `<b class=ph-title>${folders[folder][0]}</b><div class="ph-g opened">${folderApps(folder).map(icon).join('')}</div><button class=ph-pill data-k=${A(back)}>${T.home}</button>` + dock;
    const recent = (sv.recent || []).filter(id => app(id) && !J.dock.includes(id));
    const quick = [...new Set(['play', ...recent, 'sub', 'music', 'life', 'taxi', 'job'])].map(app).filter(Boolean).slice(0, 4);
    return '<div class="ph-g ph-launch">' + folders.map(([title], n) => {
      const list = folderApps(n), alert = list.some(([id]) => badge(id));
      return `<button class="ph-a ph-folder" data-folder=${n} data-k=${A(() => pickFolder(n))}><i class=tiles>${list.slice(0,4).map(tile).join('')}</i><span>${title}</span>${alert ? '<b class=bd>!</b>' : ''}</button>`;
    }).join('') + `<b class=ph-label>${recent.length ? '최근 사용' : '추천 앱'}</b>` + quick.map(icon).join('') + `</div><button class=ph-pill data-k=${A(() => pickFolder(folders.length))}>${glyph('search')}<span>앱 검색</span></button>` + dock;
  }
  function agenda(Q) {
    const a = Q?.activeMission, g = G.ui?.daily?.();
    if (nav) return [nav.name, dist(dd(navPoint())), () => go('map')];
    if (a) return [a.title, a.targetName || '', () => go('job')];
    // 16차 비평: 홈 '오늘의 일정'(성수, 서울숲 같은 오늘의 목적지)이 HUD 일과 목표와 다른 곳을 가리켰다. 깃든 시민의 할 일이 있으면 그것을 보인다
    //   (오늘의 목적지는 Esc 메뉴 홈에 그대로 있다)
    const lp = lifePin();
    if (lp) return [lp.label, dist(dd(lp)), () => go('map'), lp.shop ? 'data-ps' : lp.talk ? 'data-pn' : 'data-pl', T.pinGoal];
    if (g && !g.hidden && !g.done) return [g.label, g.distance, () => G.map.preview({ ...g, daily: true, detail: '오늘의 목적지' }, close), 'data-pl'];
    return ['다음 퀘스트', '', () => { close(); G.quests.toggle(true); }];
  }
  function render() {
    detachRegional?.();
    detachRegional = null;
    view.classList.remove('in'); // 'in'이 남아 있으면 다시 그릴 때마다 등장 애니메이션(투명에서 시작)이 반복돼 깜빡인다. 앱을 열 때만 go()가 다시 붙인다
    people.clear();
    acts = [];
    const page = call ? 'call' : cur || (folder === folders.length ? 'library' : folder >= 0 ? 'folder' : 'launcher');
    scr.dataset.page = page;
    scr.classList.toggle('light', ['map','sub','bus','taxi','bike','home','food','job','pay','psy','set'].includes(page));
    scr.classList.toggle('app', !!cur || !!call);
    camFx();
    scr.style.background = cur || call ? '' : J.wall[sv.wall] || wallpaper;
    if (call) {
      view.innerHTML = callView(); portraits(G, view, people);
      const box = view.querySelector('.dialog'), form = view.querySelector('form');
      if (box) {
        const reveal = () => {
          const last = box.lastElementChild;
          if (last) box.scrollTop = Math.min(box.scrollHeight - box.clientHeight, last.offsetTop - 8);
        };
        reveal();
        dialogSize?.disconnect();
        if (globalThis.ResizeObserver) {
          dialogSize = new ResizeObserver(reveal);
          dialogSize.observe(box);
        }
      }
      if (form) form.onsubmit = e => { e.preventDefault(); reply(call, form.querySelector('input').value); };
      return;
    }
    if (!cur) {
      if (!musicP && !musicError && document.body.classList.contains('music-active')) warmMusic();
      (G.phoneApps || []).forEach(addApp);
      const w = G.weather?.liveData, Q = data.q;
      const [task, info, run, at, head] = agenda(Q);
      const date = new Date(GD?.gameNow?.() ?? Date.now()).toLocaleDateString(globalThis.__i18n?.on ? 'en-US' : 'ko-KR', { timeZone:'Asia/Seoul', month:'long', day:'numeric', weekday:'long' });
      const weather = w?.tempC != null ? `${R(w.tempC)}°` : '';
      const sky = skyNow();
      view.innerHTML = (folder >= 0 ? '' : `<div class=ph-w>
        <div class=ph-local><div><strong>${kst()}</strong><small>${date}</small></div>
        <button data-k=${A(() => go('wx'))}><b><span>${esc(sky)}</span> ${weather}</b><small><span>${esc($('where')?.textContent || '')}</span>${w && !w.live ? ' <span>(' + T.wxNorm + ')</span>' : ''}</small></button></div>
        <div class=ph-agenda><button data-k=${A(run)}>${glyph('star')}<span><small><span>${nav ? '길 안내' : head || '오늘의 일정'}</span>　${esc(info)}</small><b${at ? ' ' + at : ''}>${esc(task || '')}</b></span></button>
        ${Q ? `<button data-k=${A(() => go('pay'))}><small>내 지갑</small><b>${won(Q.state.won)}</b></button>` : ''}</div>
        ${mus ? `<button class=ph-now data-k=${A(() => go('music'))}><i class=mu-art style="background-position:${mus.i*20}% center"></i><span lang=en>${esc(mus.name)}</span></button>` : ''}</div>`) + launcher();
      if (folder === folders.length) filterRows('.ph-a');
      return;
    }
    const [fn, list] = APPS[cur];
    const cv = (cur === 'msg' && chatU) || cur === 'ai';
    view.innerHTML = header(cur === 'bike' && regionalBike() ? bikeTitle() : app(cur)[2], back) + `<div class="ph-c${cv ? ' cv' : ''}">${fn()}</div>`;
    decorate();
    if (cur === 'regional' && open) openRegional(view.querySelector('.ph-c'));
    const line = view.querySelector('#ph-reply');
    if (line) line.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); line.nextElementSibling.click(); }
    };
    const si = view.querySelector('#ph-say'); if (si) si.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); say(si.value); } };
    const inp = view.querySelector('#ph-q'), L = view.querySelector('#ph-l');
    if (L) {
      let revision = 0;
      const up = async () => {
        const id = ++revision;
        if (cur !== 'map' || !q.trim()) { L.innerHTML = list(); return; }
        L.innerHTML = note(T.loading);
        const rows = await G.map.suggest(q);
        if (id !== revision || !L.isConnected || cur !== 'map') return;
        // Local transit stops and shops can supplement the nationwide index.
        L.innerHTML = rows.map(([label, detail, type, x, z]) =>
          row('📍', label, esc(detail), dist(dd({ x, z })), () =>
            G.map.preview({ label, detail, x, z }, close, () => G.ensureSearch().then(s => s.visit([label, detail, type, x, z]))))
        ).join('') || list();
      };
      up(); inp.oninput = () => { q = inp.value; up(); };
    }
    if (cur === 'bus' && regionalOpen) regional?.bind(view);
    if (cur === 'music') music?.bind();
    else {
      const vr = view.querySelector('#ph-vol');
      if (vr) vr.oninput = () => {
        vol = sv.vol = +vr.value; save();
        // The car may already be playing before the music app is opened.
        globalThis.dispatchEvent?.(new CustomEvent('koop:music-volume', { detail: vol }));
      };
    }
    if (cur === 'msg' && sv.unread) { sv.unread = 0; save(); }
  }
  function refresh(force) {
    if (cur === 'regional' && !call && !force && detachRegional) return;
    if (call || !open || (!force && view.contains(D.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName))) return;
    const area = cur ? '.ph-c' : '.ph-g';
    const y = view.querySelector(area)?.scrollTop || 0;
    render();
    const c = view.querySelector(area); if (c) c.scrollTop = y;
  }
  const go = id => {
    if (unavailable(id) || (id && !APPS[id])) return;
    if (cur === 'intercity' && id !== cur) intercity?.cancel();
    if (!open) toggle(true);
    if (id && !J.dock.includes(id)) {
      sv.recent = [id, ...(sv.recent || []).filter(k => k !== id)].slice(0, 4); save();
    }
    if (id === 'suit') {
      close();
      const no = st.metro || st.airRide || D.body.matches('.ci-inside,.hm-in') || !['walk', 'fly'].includes(st.mode);
      return no ? toast('지금은 슈트를 입을 수 없어요', true) : dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', key: 'g', bubbles: true }));
    }
    if (id !== cur) {
      if (cur === 'bus') leaveTransit();
      if (cur === 'bike') releaseDocks();
      chatU = subTarget = destination = pick = null;
      mealIndex = 0;
    }
    cur = id; q = ''; view.scrollTop = 0; render(); view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
    clearTimeout(go.t); go.t = setTimeout(() => view.classList.remove('in'), 260);
  };
  // Allow native Space activation before the game consumes the jump key.
  view.onkeydown = e => { if (e.code === 'Space' && e.target.closest('button, .ph-now')) e.stopPropagation(); };
  view.onclick = e => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) acts[+b.dataset.k]?.(); };
  // 아래 홈 막대: 앱 안이면 홈으로, 홈이면 폰을 내린다. 폰 밖 세상을 짧게 누르면(끌어 시점 돌리기 말고) 내린다
  const hb = root.querySelector('.ph-hb'); hb.setAttribute('role', 'button'); hb.setAttribute('aria-label', T.hbar);
  hb.onclick = () => {
    if (!call && (cur || folder >= 0)) { folder = -1; go(null); }
    else close();
  };
  hb.tabIndex = 0;
  hb.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); hb.click(); } };
  let tap = null;
  addEventListener('pointerdown', e => { tap = open && (e.target.id === 'c' || e.target.id === 'mb-look-zone') ? [e.clientX, e.clientY, e.timeStamp] : null; }, true);
  addEventListener('pointerup', e => { if (tap && open && !$('ui-place')?.open && e.timeStamp - tap[2] < 400 && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 12) close(); tap = null; }, true);

  let stowId = 0;
  function toggle(on = !open) {
    if (!on) intercity?.cancel();
    const id = ++stowId;
    if (on) root.classList.remove('stowing');
    open = on; if (on) placeLine(); root.inert = !open; root.classList.toggle('on', open); D.body.classList.toggle('ui-modal', open);
    if (open) {
      D.exitPointerLock?.(); if (G.interact?.open) G.interact.close(); // 택시, 가게 창이 열린 채 폰이 위에 겹쳐 떠서 창이 둘이 되던 것
      // 통신사 가입 선물은 플레이어(신)에게 한 번만: 표시는 신 저장소(__god.s.gift)에. 몸마다 폰 저장소가 바뀌어 몸을 옮길 때마다 받던 것 (7차 비평)
      const gd = window.__god, got = () => sv.gift || gd?.s?.gift;
      if (!got()) G.ensureQuests().then(Q => { if (!got() && Q.addWon(FA.gift)) { sv.gift = 1; if (gd?.s) { gd.s.gift = 1; gd.sv?.(); } msg(T.telco, T.giftMsg); } data.q = Q; refresh(); });
      else quests();
      // The directory is static. Keep its translated rows and scroll
      // position on return, but rebuild a loading card or a call.
      if (cur !== 'play' || call || scr.dataset.page !== 'play' || !view.querySelector('.ph-do')) render();
    } else {
      // 입력은 바로 돌려주되 폰이 내려가는 동안에는 뒤쪽 HUD를 가린다.
      detachRegional?.();
      detachRegional = null;
      const transitions = root.getAnimations().filter(a => a.transitionProperty);
      root.classList.toggle('stowing', !!transitions.length);
      if (transitions.length) Promise.allSettled(transitions.map(a => a.finished)).then(() => {
        if (id === stowId) root.classList.remove('stowing');
      });
      if (cur === 'bus') leaveTransit();
      if (cur === 'bike') releaseDocks();
      if (call) hang(call.s === 'ring');
      if (view.contains(D.activeElement)) D.activeElement.blur();
      camFx();
    }
    return open;
  }
  function close() { toggle(false); pfClose(); AI?.closeWide?.(); }

  // 시민 전화와 문자: 대화한 적 있는(친밀도 있는) 시민이 가끔 먼저 연락한다. 전화는 만날 장소를 정하고, 가면 대화가 이어진다.
  let call = null, ringI = 0, rg = null, dialogSize;
  // Answering ends the ringtone, but the caller still has audio focus.
  function callFocus(active) {
    D.body.classList.toggle('phone-call', active);
    globalThis.dispatchEvent?.(new CustomEvent('koop:music-focus', { detail: { reason: 'call', active } }));
  }
  const ring = on => {
    clearInterval(ringI); root.classList.toggle('ring', !!on);
    if (!on) { if (rg) rg.gain.value = 0; return; }
    try {
      ac ||= globalThis.__koopAC ||= new AudioContext(); ac.resume(); rg ||= ac.createGain(); rg.gain.value = .1 * (vol + .3); rg.connect(ac.destination);
      const beep = () => { const t = ac.currentTime; for (const [fq, dt] of [[988, 0], [1319, .12], [988, .5], [1319, .62]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = fq; e.gain.setValueAtTime(0, t + dt); e.gain.linearRampToValueAtTime(1, t + dt + .01); e.gain.exponentialRampToValueAtTime(.001, t + dt + .11); o.connect(e).connect(rg); o.start(t + dt); o.stop(t + dt + .13); } };
      const rec = () => globalThis.__koopSfx?.cue?.('phone_ring', .35 * (vol + .3), undefined, undefined, { own: true }); // 녹음(public/sfx), 없으면 위 삐삐
      (rec() || beep()); ringI = setInterval(() => rec() || beep(), 2000);
    } catch {}
  };
  const spot = n => { const an = n.anchors || {}, c = (an.leisure?.lat || an.work?.lat ? [an.leisure, an.work] : [an.home]).filter(a => a?.lat).map(a => { const [x, z] = toXZ(a.lat, a.lon); return { name: a.label, x, z }; }); return c.sort((a, b) => dd(a) - dd(b))[0]; };
  function startCall(u, kind = 'meeting', automatic = false) {
    if (call || appointment || trip || pfU || G.npc?.open || typing || (nav && kind !== 'out')) {
      if (kind === 'out') toast(T.busyCall);
      return false;
    }
    const n = G.npc?.who?.(u), sp = kind === 'meeting' && n && G.npc.meetingSpot?.(u);
    if (!n || (kind === 'meeting' && !sp)) return false;
    const at = Date.now();
    const outgoing = kind === 'out';
    const hour = gameHour() ?? (new Date().getUTCHours() + 9) % 24;
    const topics = J.talk.map((_, i) => i).filter(i => i !== sv.lastTopic && hour >= J.callHours[i][0] && hour < J.callHours[i][1]);
    const topic = sp ? -1 : topics[F(Math.random() * topics.length)];
    const lines = sp ? [fmt(sp.again ? T.meetAgain : J.calls[F(Math.random() * J.calls.length)], {p:sp.name})] : outgoing ? J.dialTalk[F(Math.random() * J.dialTalk.length)] : J.talk[topic];
    // Only unsolicited calls use up the automatic caller's cooldown.
    if (automatic) {
      sv.lastTopic = topic;
      sv.lastRing = at;
      sv.rings = [{ u, at }, ...(sv.rings || []).filter(r => r.u !== u && at - r.at < 90 * 60000)];
      save();
    }
    const c = call = {u,n,s:outgoing ? 'dial' : 'ring',sp,lines,at,log:[],restore:open,
      draft:view.querySelector('#ph-say')?.value, speaker:sv.speaker ?? false};
    callFocus(true);
    if (!open) toggle(true); else render();
    if (outgoing) c.dial = setTimeout(() => { if (call === c) answer(c); }, 1350);
    else ring(1);
    return true;
  }
  function answer(c) {
    c.s = 'on'; c.at = Date.now(); ring(0); cnt('call');
    c.log.push([false, c.lines[0]]); speak(c.lines[0], c.speaker); render();
  }
  function endCall() {
    clearTimeout(call?.dial); dialogSize?.disconnect(); dialogSize = null; ring(0);
    if (call?.speaker) window.speechSynthesis?.cancel();
    call = null; callFocus(false);
  }
  function hang(miss) {
    if (!call) return; const c = call; endCall();
    if (miss) msg('📞 ' + c.n.displayName, T.missed, c.u);
    else if (c.log.length > 1) remember(c.u, c.log.at(-1)[1]);
    if (open && !c.restore) toggle(false);
    if (open) {
      render();
      const input = view.querySelector('#ph-say');
      if (input && c.draft) input.value = c.draft;
    } else view.textContent = '';
  }
  const acceptMeeting = c => {
    if (call !== c || c.s !== 'on') return;
    hang();
    agreeToMeet(c.u,c.n,c.sp);
  };
  function agreeToMeet(u,n,sp,question) {
    const p = G.npc?.meetingSpot?.(u,sp.end);
    if (!p || nav || appointment || trip || G.npc.open || p.x !== sp.x || p.z !== sp.z || p.name !== sp.name || p.start !== sp.start)
      return toast('일정이 바뀌었어요. 다음에 만나요.');
    const reply = f(question && p.again ? 'meetBack' : 'promise',{p:p.name,t:hm(p.end)});
    const visit = p.wait(question,reply);
    close(); setNav(visit); appointment = {...visit,u};
    if (question) remember(u,reply);
    else msg('📞 ' + n.displayName, reply, u);
  }
  async function reply(c, text, scripted) {
    text = text?.trim();
    if (!text || c.busy || c !== call) return;
    c.log.push([true, text]); c.busy = true; render();
    let response = scripted;
    if (scripted) await new Promise(resolve => setTimeout(resolve, 650));
    else {
      const npc = G.npc, prev = npc?.chatLog(c.u).at(-1);
      try {
        await npc.chat(c.u, text);
        const last = npc.chatLog(c.u).at(-1);
        if (last && last !== prev && !last.r) response = last.t;
      } catch {}
    }
    if (c !== call) return;
    response ||= '잘 못 들었어요. 한 번 더 말해 줄래요?';
    c.log.push([false, response]); c.busy = false; render(); speak(response, c.speaker);
  }
  const duration = c => {
    const sec = F((Date.now() - c.at) / 1e3);
    return T.onCall + ' ' + F(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  };
  const receiver = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="currentColor"><path d="M6.2 2H4a2 2 0 0 0-2 2c0 9.8 8.2 18 18 18a2 2 0 0 0 2-2v-2.3a2 2 0 0 0-1.5-2l-3.6-.9a2 2 0 0 0-2 .6l-1.5 1.7a14.8 14.8 0 0 1-6.5-6.5l1.7-1.5a2 2 0 0 0 .6-2l-.9-3.6A2.1 2.1 0 0 0 6.2 2Z"/></svg>';
  const callView = () => {
    const c = call, n = c.n;
    const name = n.displayName || '';
    const status = c.s === 'ring' ? T.calling : c.s === 'dial' ? T.dialing : duration(c);
    const head = `<div class="call ${c.s}" style="--who:${mh(c.u) % 360}"><i aria-hidden="true">${esc(name.slice(-2))}</i><b>${esc(name)}</b><small>${status}</small>`;
    if (c.s === 'ring') return head + `<div class=cbt><button class=no data-k=${A(() => hang(1))}>${receiver}<span>${T.decline}</span></button><button class=yes data-k=${A(() => answer(c))}>${receiver}<span>${T.accept}</span></button></div></div>`;
    const end = btn(receiver + '통화 종료', () => hang(), 'end');
    if (c.s === 'dial') return head + end + '</div>';
    const preset = i => btn(esc(c.lines[i]), () => reply(c, c.lines[i], c.lines[i + 1]), 'k');
    const choices = c.sp
      ? btn(f('meetGo', { p: esc(c.sp.name), d: dist(dd(c.sp)) }) + ' (~' + hm(c.sp.end) + ')', () => acceptMeeting(c), 'g')
        + btn(T.later, () => hang(), 'k')
      : c.log.length > 1 ? '' : preset(1) + preset(3);
    const toggleSpeaker = () => {
      sv.speaker = c.speaker = !c.speaker; save();
      view.querySelector('.speaker').setAttribute('aria-pressed', String(c.speaker));
      if (c.speaker) speak(c.log.findLast(row => !row[0])[1], true);
      else window.speechSynthesis.cancel();
    };
    const speaker = window.speechSynthesis ? `<button class=speaker aria-pressed="${c.speaker}" data-k=${A(toggleSpeaker)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5Z" fill="currentColor"/><path d="M15 9q3 3 0 6m3-10q7 7 0 14"/></svg>${T.speaker}</button>` : '';
    return head + '<div class=dialog role=log aria-live=polite>' + c.log.map(([me, t]) => `<div class="cb${me ? ' me' : ''}">${esc(t)}</div>`).join('')
      + (c.busy ? '<div class="cb dots"><i></i><i></i><i></i></div>' : '') + '</div><div class=answers>' + choices + '</div>'
      + `<form class=cin><input maxlength=120 aria-label="${T.talkHint}" autocomplete=off placeholder="${T.talkHint}" ${c.busy ? 'disabled' : ''}><button ${c.busy ? 'disabled' : ''}>${T.send}</button></form>`
      + '<div class=controls>' + speaker + end + '</div></div>';
  };
  const contact = () => {
    const npc = G.npc; if (sv.dnd || !npc?.who || call || appointment || trip) return;
    const cs = sv.ct.filter(c => npc.aff(c.u) > .02 && npc.who(c.u));
    const now = Date.now(), hour = gameHour() ?? (new Date().getUTCHours() + 9) % 24;
    const friends = new Set(npc.friendIds?.() || []);
    const ids = [...new Set([...friends,...cs.map(c=>c.u)])];
    if (ids.length && hour >= 9 && hour < 22 && !G.map?.moving?.() && !open && !nav && !npc.open
      && !D.hidden && !D.body.classList.contains('ui-modal') && (G.st.mode || 'walk') === 'walk'
      && !G.map?.bigOpen && now - (sv.lastRing || 0) >= 15 * 60000) {
      const u = ids[F(Math.random() * ids.length)], ct = sv.ct.find(c => c.u === u);
      const closeFriend = friends.has(u) || npc.aff(u) >= .6 || ct?.r === 'f';
      if (now - (sv.rings?.find(r => r.u === u)?.at || 0) >= (closeFriend ? 25 : 90) * 60000 && Math.random() < (closeFriend ? .45 : .1)) {
        if (sv.lastTopic !== -1 && Math.random() < .2 && startCall(u, 'meeting', true)) return;
        if (startCall(u, 'talk', true)) return;
      }
    }
    // Family messages follow the household's own hours below.
    const peers = cs.filter(c => !household(c));
    if (peers.length && Math.random() < .55) {
      const c = peers[F(Math.random() * peers.length)], n = npc.who(c.u);
      const L = (c.r && J.relT?.[c.r]) || J.texts, t = fmt(L[F(Math.random() * L.length)], { p: spot(n)?.name || n.districtShort, d: n.districtShort }); /* 원래 알던 사이(친구, 동료, 이웃)는 그 사이다운 문자 */ msg('💬 ' + n.displayName, t, c.u); remember(c.u, t); toast(f('newText', { n: n.displayName })); refresh(); }
  };
  sv.nextC = X(sv.nextC || 0, Date.now() + 6e5); save();
  // 함께 사는 가족의 문자 (body.js familyOf: 가구 유형에서 추정한 호칭). 그 시각(게임 시계)에 어울리는 말만, 12 ~ 25분에 한 번
  const famText = () => {
    if (sv.dnd || call) return;
    const npc = typeof G.npc === 'function' ? G.npc() : G.npc, me = npc?.life?.n, h = npc?.simH ?? (+G.hour >= 0 ? +G.hour : (Date.now() / 36e5 + 9) % 24);
    // 저장 당시와 가구 구성이 다를 수 있으므로 지금 함께 사는 가족에게서만 받는다.
    const fm = me && BD?.familyOf?.(me);
    if (!fm?.length) return;
    const ka = BD.childAgeOf?.(me, fm) ?? -1; /* 학교에 가기 전 아이는 문자를 보내지 않고, 다 큰 자녀는 학원 이야기를 하지 않는다 */
    const ok = fm.flatMap(m => (m.k === 'ch' && ka >= 0 && ka < 7 ? [] : J.famT?.[m.k] || []).filter(([a, b, t]) => h >= a && h < b && (m.k !== 'ch' || ka >= 0 || !/학원/.test(t))).map(x => [m, x[2]])); if (!ok.length) return;
    const [m, t0] = ok[F(Math.random() * ok.length)], old = +me?.age >= 60, fem = /여/.test(me?.sex || '');
    const tr = x => window.__i18n?.tr?.(x) ?? x; // 영어 모드: 틀을 먼저 옮기고 채운다
    const t = fmt(tr(t0), { me: tr(m.k === 'gc' ? (fem ? '할머니' : '할아버지') : old ? (fem ? '어머니' : '아버지') : (fem ? '엄마' : '아빠')) });
    const fc = me && npc?.citizens?.find(c => c.fam?.of === me.uuid && c.fam.k === m.k), nm = fc ? (window.__i18n?.on ? `${tr(fc.displayName)} (${m.l === '첫째' ? 'eldest child' : String(tr(m.l)).toLowerCase()})` : `${m.l} ${fc.displayName}`) : tr(m.l); /* 18차: 영어는 'Kwon Yunseo (eldest)' ('first Kwon Yunseo'였다) */ /* 가족 시민(family.js)의 이름 */
    msg(f('famFrom', { n: nm }), t, fc?.uuid); remember(fc?.uuid, t); if (fc) npc?.incoming?.(fc.uuid, t); toast(f('newText', { n: nm })); refresh(); // 31차 비평: 가족 문자도 눌러 그 사람 대화방(답장, 전화)으로
  };
  sv.nextF = X(sv.nextF || 0, Date.now() + 15e4);
  G.ensureUi?.().then(u => { u.addBusy?.(() => open || !!pfU || !!AI?.isWideOpen?.()); u.addHelp?.('📱 스마트폰', T.help); }, () => {});
  addEventListener('keydown', e => {
    if (D.getElementById('citizen-picker')) return;
    if ($('ui-place')?.open) return;
    if (e.code === 'Escape' && AI?.isWideOpen?.()) { AI.closeWide(); return; }
    if (e.code === 'Escape' && pfU) { pfClose(); return; }
    if (!open) return;
    if (e.code === 'Escape') call ? close() : back();
    else if (e.code === 'Backspace' && (cur || folder >= 0) && (D.activeElement?.type === 'range' || !/^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || ''))) { back(); e.preventDefault(); }
  });

  // 0.1초마다 길안내 화살표, 1초마다 시계와 실시간 앱(도착 시간) 갱신.
  let tk = 0;
  setInterval(() => {
    // 21차 비평: 폰이 닫혀 있고 길안내, 약속, 주문, 따릉이 대여가 없으면 0.1초 일은 건너뛰고 1초 일만 한다
    if (!open && !nav && !appointment && !trip && !order) { if (++tk % 10) return; if (bikeM && st.mode !== 'walk') bikeM.visible = false; return sec(); }
    if (appointment && !(tk % 10) && expired()) {
      setNav(null); toast('일정이 바뀌었어요. 다음에 만나요.'); refresh();
    }
    if (appointment && !nav && dd(appointment) >= 25) setNav(null);
    if (nav?.present && !nav.present()) {
      setNav(null); toast('지금은 근처에 없어요.'); refresh();
    }
    if (nav) {
      const target = navPoint();
      const dx = target.x - P.x, dz = target.z - P.z, d = H(dx, dz), y = st.camYaw;
      const near = appointment?.near || nav.near;
      if (travel) {
        const label = G.map.moving(nav) ? '이동 중지' : '자동 이동';
        const key = D.pointerLockElement && G.map.travelTarget?.() === nav ? 'Z' : '';
        if (travel.dataset.hotkey !== key) travel.dataset.hotkey = key;
        if (travel.dataset.label !== label) { travel.dataset.label = label; travel.textContent = label; }
      }
      if (near ? d < 6 && near() && !G.map?.flyingTo?.(nav) : d < (target === nav ? 25 : 6) && !G.map?.moving?.(nav)) {
        const line = appointment ? '약속 장소예요. 만나서 직접 말을 걸어 보세요.' :
          near ? '가까이에 있어요. 직접 말을 걸어 보세요.' : f('arrived', { n: nav.name });
        if (!nav.quiet) toast(line);
        speak(near ? line : f('vArr', { n: nav.name }));
        if (G.map?.dest === nav) G.map.clearDest();
        nav = null; if (G.map) G.map.phoneGoal = null; navEl.style.display = 'none'; refresh();
      }
      else {
        navEl.firstChild.style.transform = `rotate(${atan2(dx * cos(y) - dz * sin(y), -dx * sin(y) - dz * cos(y))}rad)`;
        navEl.children[2].textContent = dist(d);
        const th = J.vTh[nav.th]; if (th && d < th) { nav.th++; speak(f('vDist', { d: th >= 1e3 ? th / 1e3 + T.vKm : th + T.vM, r: relDir(atan2(dx * cos(y) - dz * sin(y), -dx * sin(y) - dz * cos(y))) })); }
      }
    }
    if (bikeM && st.mode !== 'walk') bikeM.visible = false;
    if (trip?.live) {
      if (trip.meter && st.mode === 'drive') { const c = carPos(); TM.meterTick(trip.meter, c.x, c.z, performance.now() / 1e3, trip.tariff.stepM); } // 내린 뒤 걸은 길은 미터에 넣지 않는다
      const result = trip.live();
      if (result !== 'riding') finishTaxi(trip, result, result === 'exit' ? 1 - Math.min(1, dd(trip.p) / X(1, trip.d0 ||= dd(trip.p))) : 1);
    }
    if (open && (G.map?.bigOpen || D.querySelector('#ui-menu.open, #sw-srch.open'))) close(); // 메뉴, 큰 지도, 검색이 열리면 폰은 닫는다 (창 둘이 겹치지 않게)
    if (order && performance.now() > order.t) { toast(f('foodDone', { s: order.s, m: order.m })); msg(T.food, f('foodMsg', { s: order.s, m: order.m, p: won(order.p) })); cnt('food'); order = null; refresh(); }
    if (++tk % 10) return;
    sec();
  }, 100);
  function sec() {
    // A tracked walk continues after the phone closes. The independent
    // regional transit controller has no sample clock.
    journeyApp?.tick();
    tm.textContent = kst(); if (open) placeLine();
    const clock = open && !cur && view.querySelector('.ph-local strong');
    if (clock) clock.textContent = tm.textContent;
    if (open && !(cur === 'bus' && regionalOpen) && (/sub|bus|bike|taxi|food/.test(cur) || ext[cur]?.live)) refresh();
    // 17차 비평: 홈의 '지금 목표' 카드가 열 때의 목표(카페)에 머물러 HUD(말 걸 사람)와 달랐다. 목표가 바뀌면 다시 그린다
    { const lp = lifePin(), pk = lp ? lp.label + (lp.talk ? '@t' : '') : ''; if (pk !== pinK) { pinK = pk; if (open && !cur && !call) refresh(); } }
    if (call) { if (call.s === 'ring' && Date.now() - call.at > 2e4) hang(1); else if (open && call.s === 'on') view.querySelector('.call > small').textContent = duration(call); }
    if (Date.now() > sv.nextC) { sv.nextC = Date.now() + (6e5 + Math.random() * 6e5); save(); contact(); }
    if (Date.now() > sv.nextF) { sv.nextF = Date.now() + (72e4 + Math.random() * 78e4); save(); famText(); }
    if (tk % 100 === 0) achCheck();
    if (tk % 300 === 50) kpRec(0); /* 지난달 K-패스 환급: 다음 달에 타지 않아도 들어온다 */
    if (tk % 300 === 50 && BD && HD && data.q) { /* 깃든 채로 월급날(lib/kr-holidays.js isPayDay)을 맞으면 그날 한 번 월급(실수령에서 저축 몫 뺀 것, 2월은 연말정산 포함)이 지갑에. 떠나 있던 사이는 body.js settleWallet이 맡음 */
      const me = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.n, day = payDate();
      const crossed = !!lastPay && !!me?.uuid && lastPay.u === me.uuid && lastPay.day !== day; lastPay = me?.uuid ? { u: me.uuid, day } : null; /* 깃든 채로 자정을 넘긴 그 순간만 (새로 깃든 몸, 돌아온 몸은 walletOf, settleWallet이 이미 셈) */
      /* 19차 비평: 주거비는 실제 달력 1일이 아니라 게임 자정마다 하루 몫으로 낸다 (npc-ui.js dayEnd) */
      if (crossed && ((BD.pays20 ?? BD.onLivelihood)?.(me) && HD.isBenefitDay ? HD.isBenefitDay() : HD.isPayDay()) && (sv.paid ||= {})[me.uuid] !== day) { /* 생계, 주거급여와 공무원 보수는 20일(kr-holidays benefitDay), 그 밖은 월급날 */ const mo = BD.monthOf(me, Date.now()); sv.paid[me.uuid] = day; save(); { const v = R((mo.net - mo.save + (mo.ye || 0) + (mo.hi || 0) + (mo.hb || 0) + (mo.ei || 0) + (mo.cc || 0) + (mo.pt || 0) + (mo.rt || 0) + (mo.ct || 0) + (mo.ca || 0) + (mo.pen || 0)) / 100) * 100, pen = !(mo.gross > 0) && (+me.age >= 65 || !!mo.np); /* 일하지 않는 65세 이상은 연금(국민연금, 기초연금도 25일), 그 밖은 가족이 주는 생활비, 용돈 */ const wg = wageOf(), ad = Math.min(Math.max(0, v), wg.adv || 0); /* 13차: 깃들어 일하며 먼저 받은 임금(public/npc/life-pay.js)은 이 월급에서 뺀다 */ if (v > 0 && (v - ad <= 0 || data.q.addWon(v - ad) !== false)) { if (ad) { wg.adv -= ad; wageSet(wg); } const civ = mo.gross > 0 && !!BD.CIVIL?.test(me.occupation || ''), own = mo.gross > 0 && !civ && !!BD.SELF?.test(me.occupation || '') && !!T.ownIn; const farm = own && !!BD.FARM?.test(me.occupation || '') && !!T.farmIn; /* 농사짓는 시민은 농사 수입 */ const kid = !(mo.gross > 0) && !pen && +me.age < 25 && !!T.kidIn; /* 25세 아래 일 없는 몸은 부모님이 주는 용돈(body.js KID_ALLOW, STUDENT_ALLOW) */ /* 공무원은 보수(공무원보수규정) 말로, 가게 사장은 가게 수입 */ msg(civ && T.civFrom ? T.civFrom : farm ? T.farmFrom : own ? T.ownFrom : mo.gross > 0 ? T.payFrom : pen ? ((+me.age >= 65 && T.oldFrom?.[BD.oldSrc?.(me)]) || T.penFrom) : /* 65세 이상은 생활비 원천(body.js OLD_SRC)마다 보낸 이 */ BD.onLivelihood?.(me) ? T.livFrom : kid ? T.kidFrom : T.allowFrom, f(mo.save < 0 && T.dipIn ? 'dipIn' : civ && T.civIn ? 'civIn' : farm ? 'farmIn' : own ? 'ownIn' : mo.gross > 0 ? 'payIn' : kid ? 'kidIn' : 'allowIn', { v: won(v - ad), n: won(R(mo.net / 100) * 100), s: won(R(Math.abs(mo.save) / 100) * 100) })); if (ad) msg(T.payFrom, f('payAdv', { v: won(ad) })); for (const [k, t] of [['ye', 'payYe'], ['hi', 'payHi'], ['hb', (civ && T.payHbCivSeol ? 'payHbCiv' : 'payHb') + (mo.hbKind === '설날' ? 'Seol' : 'Chu')], ['ei', 'payEi'], ['cc', 'payCc'], ['pt', 'payPt'], ['rt', 'payRt'], ['ct', 'payCt'], ['ca', 'payCa'], ['pen', 'payPen']]) if (mo[k]) msg(k === 'pen' ? T.penFrom : T.payFrom, f(mo[k] > 0 || k === 'pt' || k === 'rt' || k === 'ct' ? t : k === 'hi' ? 'payHiOut' : 'payYeOut', { v: won(Math.abs(R(mo[k] / 100) * 100)) })); /* 월급 밖 몫은 따로 한 줄씩(번역이 문장 단위) */ if (mo.jt) msg(T.payFrom, f('payJt', { v: won(-mo.jt) })); if (mo.tf) msg(T.payFrom, f('payTf', { v: won(-mo.tf), a: won(mo.tfAid) })); if (mo.ic) msg(T.payFrom, f(mo.icBack ? 'payIcBack' : 'payIc', { v: won(mo.icFee), a: won(mo.icBack) })); if (mo.it) msg(T.payFrom, f(mo.itPre ? 'payItPre' : 'payIt', { v: won(-mo.it) })); if (mo.li) msg(T.payFrom, f('payLi', { v: won(-mo.li) })); /* 저축에서 내므로 지갑 셈에는 없음 */ toast(farm ? T.farmT : own ? T.ownT : mo.gross > 0 ? T.payT : kid ? T.kidT : T.allowT); } } }
    }
    if (tk % 300 === 50) { /* 12월인데 올해 국가건강검진(city-interact J.checkup, 병원 메뉴)을 안 받은 대상자면 안내 문자 한 번 (연말 검진 몰림) */
      const me = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.n, d = new Date(Date.now() + 9 * 36e5), y = d.getUTCFullYear(), a = +me?.age, ck = ldJ('seoulworld-rpg.checkup.v1', {}) || {};
      if (d.getUTCMonth() === 11 && a >= 20 && (y - a) % 2 === y % 2 && ck[me.uuid] !== y && (sv.ckN ||= {})[me.uuid] !== y) { sv.ckN[me.uuid] = y; msg(T.ckFrom, T.ckRemind); save(); }
    }
    if (tk % 300 === 50 && SA) { /* 30초마다 (처음은 폰을 켠 뒤 5초) */
      const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), al = sv.al?.d === day ? sv.al : (sv.al = { d: day, k: [] }), h = gameHour() ?? (Date.now() / 36e5 + 9) % 24;
      const ks = SA.pickAlerts(G.weather, h, al.k), sd = (curReg()?.label || '').split(' ')[0];
      for (const k of ks) { al.k.push(k); msg(sd ? f('alFrom', { s: sd }) : T.alFromN, T['al_' + k]); toast(T.alT); }
      if (ks.length) { save(); refresh(); }
    }
  }
  tm.textContent = kst();

  // inbox(from, 글, uuid): 다른 모듈이 깃든 몸의 메시지함에 한 통 넣는다 (소원을 들어준 뒤 친구의 답장, god/wish.js)
  return { toggle, close, go, writeTo, setNav, addApp, call: startCall, contact, inbox: (from, t, u) => msg(from, t, u), get open() { return open; }, get nav() { return nav; }, get trip() { return trip; }, taxiFare, callTaxi };
}
