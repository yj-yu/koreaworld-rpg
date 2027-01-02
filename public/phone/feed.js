// 폰 피드: 시뮬레이션 세계를 들여다보는 창 (phone.js가 피드 앱을 처음 열 때 불러온다, 번들 밖).
// 글은 지어낸 SNS가 아니라 지금 세계의 상태에서 나온다:
//   시민의 마음 상태(psyche.js 모형 추정)와 일과, 실제 장소 이름 / 오늘의 도시 소식(public/news) / 플레이어가 깃들어 남긴 흔적(window.__god).
// 할 수 있는 것: 따뜻한 댓글(외롭거나 고립된 시민은 오늘 외로움이 풀린다, psyche comfort), 그 사람에게 깃들기(오늘의 소원으로 이어짐).
// 10분 칸마다 새 글. 같은 시각이면 누구에게나 같은 글(해시). 타이머 없음, 앱을 그릴 때만 계산.
// 글: public/data/phone-feed.json
import { addDays, gameDay, gameNow } from '../lib/game-day.js';

const D = globalThis.document, U = p => new URL(p, D.baseURI).href;
const hs = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const L = s => globalThis.window?.__i18n?.tr?.(s) ?? s;
// 위치 꼬리표 '평창 대관령 스키장 붐빔': 장소와 상태를 따로 옮긴다 (17차 비평). 한글이 남으면 로마자 (한국어)
const tagEn = t => globalThis.window?.__i18n?.tag?.(t) ?? L(t);
const fill = (s, v) => String(L(s)).replace(/\{(\w+)\}/g, (_, k) => v[k] != null && v[k] !== '' ? L(String(v[k])) : ''); // 영어 모드: 이름, 장소도 로마자로
// 25차 비평: 영어 피드 15글 가운데 11글이 소문자로 시작했다 ('nothing's fun lately'). 영어 화면에서만 첫 글자를 대문자로 (한국어 원문은 그대로)
const capEn = s => globalThis.window?.__i18n?.on ? String(s).replace(/^([^A-Za-z]*)([a-z])/, (m, a, b) => a + b.toUpperCase()) : s;
// 받침에 맞춘 조사 (vignette.js와 같은 규칙): 한국어 화면에서 {f}가, {v}를 처럼 쓴 자리를 이름 끝 글자에 맞춘다
const JO = { '를': ['를', '을'], '을': ['를', '을'], '가': ['가', '이'], '이': ['가', '이'], '와': ['와', '과'], '과': ['와', '과'], '는': ['는', '은'], '은': ['는', '은'] };
const jo = (s, v) => globalThis.window?.__i18n?.on ? s : String(s).replace(/\{(\w+)\}(를|을|가|이|와|과|는|은)?/g, (m, k, j) => { if (!j || v[k] == null) return m; const x = String(v[k]), q = x.charCodeAt(x.length - 1) - 0xAC00; return '{' + k + '}' + JO[j][q >= 0 && q < 11172 && q % 28 ? 1 : 0]; });
const KEY = 'seoulworld-rpg.feed.v1', SLOT = 6e5;
const NEED = new Set(['lonely', 'st_work', 'st_money', 'st_family', 'st_health', 'st_study', 'busy', 'low']);
// 설, 추석 PARCEL_EVE[0]일 앞부터 PARCEL_EVE[1]일 앞까지(택배가 몰려 늦는 때, 국토교통부 명절 택배 특별관리기간 앞쪽; freight.js PARCEL_PEAK.from과 같은 18일)
export const PARCEL_EVE = [18, 2];
export const parcelEve = (HO, now) => { const L = HO?.LUNAR, k = new Date(now + 9 * 36e5), y = k.getUTCFullYear(), d0 = Date.UTC(y, k.getUTCMonth(), k.getUTCDate()); if (!L) return false; for (const yy of [y, y + 1]) for (const md of (L[yy] || []).slice(0, 2)) { const dd = (Date.UTC(yy, +md.slice(0, 2) - 1, +md.slice(2)) - d0) / 864e5; if (dd >= PARCEL_EVE[1] && dd <= PARCEL_EVE[0]) return true; } return false; };
export const escFeedHtml = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 전국 17개 시도 동네 피드 글 (모형 시뮬레이션 단상, 실존 정치인 이름 및 상용 브랜드 없음)
// 각 항목: [작성자 별칭, 장소 태그, 국문 글, 영문 글]
export const REGIONAL_FEED = {
  서울: [
    ['한강산책러', '한강공원', '퇴근길 강바람 맞으며 잠깐 걸으니 머리가 맑아지네요.', 'A short walk by the river breeze after work clears my head.'],
    ['골목커피', '종로', '오래된 골목 작은 카페에서 따뜻한 차 한 잔 마시고 갑니다.', 'Stopping by a small alley cafe for a warm cup of tea.'],
  ],
  부산: [
    ['해운대바다', '해운대', '바닷바람이 선선해서 해변 산책로 걷기 딱 좋은 시간이에요.', 'The sea breeze is cool, making it a great time for a coastal walk.'],
    ['자갈치이웃', '남포동', '아침 장 보러 나왔는데 싱싱한 해산물이 가득 들어왔네요.', 'Out for morning groceries and the market is full of fresh seafood.'],
  ],
  대구: [
    ['동성로산책', '동성로', '저녁 무렵 도심 골목에 불이 켜지니 활기가 돕니다.', 'The downtown alleys feel lively as the evening lights come on.'],
    ['수성못러닝', '수성못', '호수 둘레길 한 바퀴 천천히 뛰고 나니 하루가 개운해요.', 'A slow jog around the lake loop makes the whole day feel refreshed.'],
  ],
  인천: [
    ['송도바람', '송도', '공원 너머로 바다가 탁 트여 보여서 잠시 쉬어 갑니다.', 'Taking a short break with an open view of the sea beyond the park.'],
  ],
  광주: [
    ['무등산이웃', '충장로', '오늘따라 무등산 능선이 또렷하게 보여서 기분이 좋아요.', 'The ridge of Mudeungsan looks remarkably clear today.'],
  ],
  대전: [
    ['갑천러너', '갑천', '천변 자전거길에 바람이 잔잔해서 운동하기 좋네요.', 'Calm breeze along the Gapcheon riverside bike path for a workout.'],
  ],
  울산: [
    ['태화강산책', '태화강', '강변 대나무 숲길 그늘이 시원해서 점심 산책 왔어요.', 'Came for a lunchtime walk in the cool shade of the riverside bamboo grove.'],
  ],
  세종: [
    ['호수길산책', '세종호수공원', '넓은 보행로 따라 천천히 걸으니 마음이 편안해집니다.', 'Walking slowly along the wide lakeside path feels peaceful.'],
  ],
  경기: [
    ['수원화성길', '수원', '성곽길 따라 노을 보며 걷는 저녁이 참 좋네요.', 'A lovely evening walking along the fortress wall at sunset.'],
  ],
  강원: [
    ['동해아침', '강릉', '아침 바닷공기가 맑아서 창문 열어 두기만 해도 상쾌해요.', 'The morning coastal air is so crisp that just opening the window refreshes the room.'],
  ],
  충북: [
    ['청주시장길', '청주', '동네 장터에 제철 과일이 나와서 한 봉지 사 들고 갑니다.', 'Picked up a bag of seasonal fruit from the neighborhood market.'],
  ],
  충남: [
    ['서해노을', '천안', '해 질 녘 하늘빛이 곱게 물들어서 잠시 멈춰 바라봤어요.', 'Paused to watch the sky turn warm colors at sunset.'],
  ],
  전북: [
    ['전주골목', '전주', '기왓장 너머로 고소한 밥 냄새가 퍼지는 조용한 오후예요.', 'A quiet afternoon with the savory aroma of home cooking drifting over tiled roofs.'],
  ],
  전남: [
    ['여수바다길', '여수', '잔잔한 남해 물결 보며 해안 산책로를 걸었습니다.', 'Walked along the coastal path watching the calm waves of the southern sea.'],
  ],
  경북: [
    ['경주산책', '경주', '고즈넉한 돌담길 따라 천천히 걸으니 시간이 느리게 가네요.', 'Time seems to slow down while strolling along the quiet stone-walled lanes.'],
  ],
  경남: [
    ['통영항구', '통영', '포구 쪽 바람이 부드럽고 바다 빛깔이 유난히 맑습니다.', 'The harbor breeze is gentle and the sea looks unusually clear.'],
  ],
  제주: [
    ['제주돌담길', '제주', '바람이 잦아든 오후에 돌담길 걸으니 귤 향기가 은은해요.', 'Walking the stone-walled lane on a calm afternoon with a faint scent of tangerines.'],
  ],
};

const WEATHER_TAG = {
  rain: ['비 오는 날 우산 챙겨 조심히 다니세요.', 'Take an umbrella and walk carefully in the rain.'],
  snow: ['눈이 쌓여 길이 미끄러우니 발밑 조심하세요.', 'Watch your step as snow makes the pavement slippery.'],
};

/** 전국 시도별 결정적 동네 피드 글 생성 (시뮬레이션 추정) */
export function regionalFeedPosts({ sido = '전국', weather = 'clear', now = Date.now(), limit = 4 } = {}) {
  const ts = Number.isFinite(now) ? now : Date.now();
  const b = Math.floor(ts / SLOT);
  const sds = sido && REGIONAL_FEED[sido] ? [sido] : Object.keys(REGIONAL_FEED);
  const out = [];
  const cap = Math.max(1, Math.min(17, Number.isFinite(limit) ? limit : 4));
  for (let i = 0; i < cap; i++) {
    const sd = sds[hs('rfs:' + b + ':' + i) % sds.length];
    const pool = REGIONAL_FEED[sd];
    const row = pool[hs('rfp:' + b + ':' + i + sd) % pool.length];
    const wx = WEATHER_TAG[weather];
    const textKo = wx && i === 0 ? `${row[2]} ${wx[0]}` : row[2];
    const textEn = wx && i === 0 ? `${row[3]} ${wx[1]}` : row[3];
    out.push({
      id: `reg:${sd}:${b}:${i}`,
      sd,
      author: row[0],
      tag: row[1],
      t: textKo,
      tEn: textEn,
      at: ts - (i + 1) * 18e4,
      sim: 1,
      estimated: true,
    });
  }
  return out;
}

// A wish normally writes both a trace and a bond. Yesterday's trace
// stays in the diary but must not hide today's follow-up.
export function neighborUpdates(state, today = gameDay()) {
  const recent = table => Object.entries(table || {}).filter(([, v]) => v?.[0] === today);
  const yesterday = addDays(today, -1);
  return {
    later: Object.entries(state.b || {}).filter(([u, v]) =>
      v?.[1] && v[1] < today && state.t?.[u]?.[0] !== today)
      .sort((a, b) => (b[1][1] > a[1][1]) - (b[1][1] < a[1][1])).slice(0, 3),
    ripples: recent(state.rp).slice(-3),
    sightings: recent(state.sg).slice(-2),
    notes: Object.entries(state.vt || {}).filter(([, v]) => v?.[1] === 'note' &&
      (v[0] === today || v[0] === yesterday)).slice(-2),
  };
}

export async function create(G) {
  const [J, PY, HO, ST, TS, AG] = await Promise.all([fetch(U('data/phone-feed.json')).then(r => r.json()), import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null), import(U('lib/kr-holidays.js')).catch(() => null), import(U('lib/sun-times.js')).catch(() => null), import(U('lib/tree-season.js')).catch(() => null), import(U('lib/air-grade.js')).catch(() => null)]);
  let sv = {}; try { sv = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
  sv.c ||= {}; sv.l ||= {};
  const save = () => { for (const k of ['c', 'l']) { const ks = Object.keys(sv[k]); if (ks.length > 300) for (const x of ks.slice(0, ks.length - 300)) delete sv[k][x]; } try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
  let tab = 'all', cache = null, cT = 0, cachedDay, lastVisit, lastWish, replying = null;
  const yo = new Set(); // 글을 누르면 그 사람이 왜 힘든지(마음 모형)를 펼친다. 피드 자체는 사람 글만 보이게
  const god = () => globalThis.window?.__god?.s || {};
  const vars = c => { const a = c.anchors || {}; return { n: c.displayName, o: c.occupation || '', g: c.districtShort || c.district || '', h: a.home?.label || '', w: a.work?.label || a.home?.label || '', l: a.leisure?.label || a.home?.label || '' }; };
  const sitOf = c => { if (!PY) return 'ok'; const s = PY.state(c); return s.r.relief && s.p.lonely ? 'relief' : s.t.sit; };

  function build(today) {
    const npc = G.npc, cs = (npc?.citizens || []).filter(c => c && +c.age >= 19 && c.anchors), out = [], now = Date.now(), b = Math.floor(now / SLOT);
    if (!cs.length) return out;
    // 같은 글이 한 화면에 두 번 나오지 않게: 이미 쓴 글이면 다음 것을 고른다
    const used = new Set(), pick = (a, k) => { if (!Array.isArray(a) || !a.length) return ''; const o = hs(k); for (let i = 0; i < a.length; i++) { const x = a[(o + i) % a.length]; if (!used.has(x)) { used.add(x); return x; } } return a[o % a.length]; };
    // 1) 시민의 오늘: 마음 상태와 일과, 장소
    for (let i = 0; i < 10; i++) {
      const k = b - i, c = cs[hs('fd' + k) % cs.length], sit = sitOf(c), pool = J.s[sit] || J.s.ok;
      if (!pool?.length) continue;
      out.push({ id: 's' + k, c, sit, at: Math.min(now - 3e4, k * SLOT + hs('t' + k) % SLOT), t: fill(pick(pool, 'p' + k), vars(c)), tag: hs('g' + k) % 2 ? c.anchors.leisure?.label : '' });
    }
    // 1-1) 날씨와 철: 지금 기온(실황 체감온도 feelsC, 없으면 기온 또는 평년 추정), 비, 눈, 이번 달에 맞는 시민 글 두 개 (public/data/phone-feed.json sz)
    { const W = G.weather, t = W?.feelsC ?? W?.liveData?.tempC, md = W?.mode, mo = new Date(now + 9 * 36e5).getUTCMonth() + 1, dd = new Date(now + 9 * 36e5).toISOString().slice(5, 10).replace('-', ''), Z = J.sz || {};
      const hn = HO?.holidayOf?.(now)?.name || '';
      const ks = [/설날/.test(hn) && 'seol', /추석/.test(hn) && 'chu', HO?.lunarEve?.(now, null) && 'lunEve', HO?.isSuneung?.(now) && 'suneung', HO?.isPayDay?.(now) && mo === 2 && 'payYe', HO?.isPayDay?.(now) && mo === 4 && 'payHi', HO?.isPayDay?.(now) && 'payday', HO?.summerPeak?.(now) && 'summerPk', HO?.bokOf?.(now) && 'bok', HO?.sonEomneun?.(now) && 'son', HO?.monsoonOf?.(now, G.manifest?.origin && G.st?.pos ? G.manifest.origin.lat - G.st.pos.z / G.manifest.origin.kz : NaN) && 'monsoon', G.manifest?.origin && G.st?.pos && W?.kimjang?.(now, G.manifest.origin.lat - G.st.pos.z / G.manifest.origin.kz, G.manifest.origin.lon + G.st.pos.x / G.manifest.origin.kx)?.on && 'kimjang', HO?.isDaeboreum?.(now) && 'boreum', G.manifest?.origin && G.st?.pos && HO?.tideWest?.(G.manifest.origin.lat - G.st.pos.z / G.manifest.origin.kz, G.manifest.origin.lon + G.st.pos.x / G.manifest.origin.kx) && (m => typeof m === 'number' && m >= 6 && m <= 8)(HO.mulTtae?.(now, true)) && 'sari', HO?.schoolCeremony?.(now), ({ 입춘: 'ipchun', 하지: 'haji', 동지: 'dongji' })[ST?.solarTerm?.(now)], (pk => pk === 'bloom' ? 'blossom' : pk === 'foliage' ? 'maple' : null)(TS?.treePeak?.(now, G.manifest?.origin && G.st?.pos ? G.manifest.origin.lat - G.st.pos.z / G.manifest.origin.kz : NaN)), (dd === '1224' || dd === '1225') && 'xmas', dd === '0505' && 'kids', (dd === '1231' || dd === '0101') && 'ny', (mo === 12 || mo === 1) && [3, 5].includes(new Date(now + 9 * 36e5).getUTCDay()) && (now + 9 * 36e5) % 864e5 >= 17 * 36e5 && 'drinkChk' /* 연말연시 음주단속 밤(traffic-ext/roadworks.js checkpointOn과 같은 요일) */, parcelEve(HO, now) && 'parcelPk' /* 명절 택배 특별관리기간 앞쪽(traffic-ext/freight.js parcelPeak의 명절 앞 날들) */, md === 'snow' && 'snow', W?.rainbow && 'rainbow', W?.icy && 'icy', W?.liveData?.live && W.liveData.rhLive != null && W.liveData.rhLive <= 30 && 'dry', W?.foggy && 'fog', (W?.dustY || ((W?.liveOn || W?.climOn) && W?.liveData?.pm25 >= 36)) && 'dust', (W?.liveOn || W?.climOn) && AG?.pollenLevel?.(mo, W.liveData?.tempC, W.liveData?.windSpeedMs, /^(rain|snow)$/.test(md))?.g >= 2 && (mo <= 6 ? 'pollen' : 'pollenW'), (W?.liveOn || W?.climOn) && W.anomC >= 5 && 'anomUp', (W?.liveOn || W?.climOn) && W.anomC <= -5 && 'anomDn', md === 'rain' && 'rain', t < 0 && 'freeze', t < 5 && 'cold', t > 30 && 'hot', 'm' + mo, mo === 8 && 'm7', mo === 11 && 'm10'].filter(k => k && Z[k]?.length);
      for (let i = 0; i < Math.min(2, ks.length); i++) { const k = ks[i], j = b - i * 7, c = cs[hs('z' + j + k) % cs.length]; out.push({ id: 'z' + k + j, c, sit: sitOf(c), at: Math.min(now - 2e4, j * SLOT + hs('zt' + j) % SLOT), t: fill(pick(Z[k], 'z' + k + j), vars(c)), tag: '' }); } }
    // 2) 오늘의 도시 소식에 대한 시민 글
    for (const e of (G.news?.active || []).filter(e => e?.n && !e.minor && !e.ro).slice(0, 3)) { /* 우천 취소(ro) 소식엔 '보러 간다' 글 없음 */
      const c = cs[hs('n' + e.id) % cs.length], pool = J.n[e.fk] || J.n[e.k] || J.n.def;
      if (!pool?.length) continue;
      out.push({ id: 'n' + e.id, c, sit: sitOf(c), at: Math.min(now - 6e4, e.s || now - 6e5), t: fill(pick(pool, e.id), { ...vars(c), e: e.n }), tag: e.n });
    }
    // 3) 당신이 깃들어 남긴 것: 오늘 깃들었던 사람이 그날을 돌아본다
    const tr = god().t || {};
    for (const [u, v] of Object.entries(tr)) if (v?.[0] === today) {
      const c = npc.who?.(u); if (!c) continue;
      const fp = god().fp?.[u];
      out.push({ id: 'a' + u, c, sit: sitOf(c), at: now - 9e4 - hs(u) % 9e5, t: fp?.[0] === today ? fp[1] : fill(pick(J.a, u + today), vars(c)), was: 1, tag: c.districtShort });
    }
    // 4) 그 뒤 이야기: 전에 소원을 들어준 사람(인연, s.b)이 며칠 뒤 근황을 올린다. 다시 힘들어졌으면 그렇게 쓴다 (다시 도울 이유)
    const { later, ripples, sightings, notes } = neighborUpdates(god(), today);
    for (const [u, v] of later) {
      const c = npc.who?.(u); if (!c) continue;
      const sit = sitOf(c), pool = NEED.has(sit) ? J.b.again : J.b[Math.min(v[0], 3)];
      if (!pool?.length) continue;
      out.push({ id: 'b' + u + today, c, sit, at: now - 3e5 - hs(u + today) % 72e5, t: fill(pick(pool, u + today), vars(c)), was: 2 });
    }
    // 5) 마음의 파문(public/god/ripple.js): 오늘 소원을 들어준 사람 곁으로 기분이 번진 사람이 올리는 글 (모형 추정, 최대 3개)
    for (const [u, v] of ripples) {
      // 식구와 추정 옆집 사람은 거리 시민 목록에 없을 때가 많아 저장한 이름, 나이, 성별로 글쓴이를 세운다 (깃들기 단추 없음)
      const real = npc.who?.(u), c = real?.anchors ? real : v[6] && v[8] ? { uuid: u, displayName: v[6], age: v[8], sex: v[9], anchors: { home: { lat: v[4], lon: v[5] } } } : null; if (!c) continue;
      const from = npc.who?.(v[1])?.displayName || '', pool = J.rp?.[v[3] === 2 ? 'd2' : v[2]];
      if (!pool?.length || !from) continue;
      const en = globalThis.window?.__i18n?.on, nm = x => (en || v[2] === 'nd' || String(x).length !== 3 ? x : String(x).slice(1)), tpl = pick(pool, 'rp' + u + today);
      out.push({ id: 'r' + u + today, c, ps: c !== real, sit: c === real ? sitOf(c) : 'good', at: now - 6e4 - hs(u) % 36e5, t: fill(jo(tpl, { f: nm(from), v: nm(v[7] || from) }), { ...vars(c), f: nm(from), v: nm(v[7] || from) }), was: 3 });
    }
    // 6) 목격담(public/god/sighting.js): 오늘 당신이 낮게 나는 것을 올려다본 시민의 글 (최대 2개)
    for (const [u, v] of sightings) {
      const c = npc.who?.(u), pool = J.sg?.[v[3] ? 'ph' : 'n']; if (!c?.anchors || !pool?.length) continue;
      out.push({ id: 'g' + u + today, c, sit: sitOf(c), at: now - 3e4 - hs('g' + u) % 18e5, t: fill(pick(pool, 'sg' + u + today), { ...vars(c), p: v[1] || v[2] || '' }), tag: v[1] || '' });
    }
    // 7) 문 앞 쪽지(public/god/visit.js): 오늘이나 어제 쪽지와 귤을 두고 간 사람이 그걸 보고 올리는 글 (누가 두고 갔는지는 모른다)
    for (const [u, v] of notes) {
      const c = npc.who?.(u), pool = J.nt?.[/아파트/.test(c?.housing_type || '') ? 'apt' : 'door']; if (!c?.anchors || !pool?.length) continue;
      // Older visits only recorded the date. New posts never predate the gift.
      const age = Number.isFinite(v[3]) ? Math.max(0, gameNow(now) - v[3]) : (v[0] === today ? 2e5 : 5e6) + hs('n' + u) % 9e5;
      out.push({ id: 'n' + u + v[0], c, sit: sitOf(c), at: now - age, t: fill(pick(pool, 'nt' + u), vars(c)) });
    }
    const seen = new Set();
    return out.filter(p => !seen.has(p.id) && seen.add(p.id)).sort((a, b) => b.at - a.at);
  }

  function warm(p, ui, text) {
    if (sv.c[p.id] || !text) return;
    replying = null;
    sv.c[p.id] = text;
    save();
    const eased = PY && NEED.has(p.sit) ? PY.comfort(p.c) : 0;
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk', u: p.c.uuid, n: p.c.displayName } })); // 나의 생활 사회 욕구, 오늘의 소원(누구하고라도 이야기)
    if (eased) ui.toast?.(fill(J.ui.toastE, { n: p.c.displayName }));
    ui.refresh(true);
  }
  function possess(p, ui) { ui.close(); if (p.c.uuid !== G.npc?.life?.n?.uuid) G.npc?.liveAs?.(p.c); } // 19차 비평: 이미 깃든 사람의 '깃들기'가 말없이 나로 돌아갔다. 그 글에는 '나로 돌아가기'를 보인다
  // 찾아가기: 거리에 이미 있으면 그 사람을 따라가는 길 안내, 아니면 거리 명단이 그 사람을 세울 자리(npc.whereNow)로. 집에 있으면 알려만 준다
  function seek(p, ui) {
    const n = G.npc, c = p.c, ag = n?.active?.find(a => a.npc?.uuid === c.uuid), O = G.manifest?.origin;
    if (ag) { ui.setNav({ live: 1, name: c.displayName, get x() { return ag.x; }, get z() { return ag.z; }, present: () => n.active.includes(ag), near: () => n.canMeet?.(ag) ?? true }); ui.close(); return; }
    const w = n?.whereNow?.(c);
    if (!w || w.home || !O) {
      const h = +G.clockH?.() || 0, rows = (c.plan || []).filter(r => r[3] !== 'home'), r = rows.find(r => r[0] > h) || rows[0], t = r ? `${String(Math.floor(r[0] % 24)).padStart(2, '0')}:${String(Math.round((r[0] % 1) * 60) % 60).padStart(2, '0')}` : '';
      // 집에 있으면 집 앞까지 안내하고, 도착하면 초인종 카드 (public/god/visit.js). 집 자리를 모르면 나오는 시각만 알려 준다
      const hm = c.anchors?.home;
      if (hm && O && J.ui.gohome) {
        ui.setNav({ name: c.displayName, x: (hm.lon - O.lon) * O.kx, z: -(hm.lat - O.lat) * O.kz }); ui.close();
        import(new URL('god/visit.js', document.baseURI).href).then(V => V.arm(c)).catch(() => {});
        return ui.toast?.(fill(J.ui.gohome, { n: c.displayName, t }));
      }
      return ui.toast?.(fill(J.ui.athome, { n: c.displayName, t }));
    }
    ui.setNav({ name: c.displayName, x: (w.lon - O.lon) * O.kx, z: -(w.lat - O.lat) * O.kz }); ui.close();
    ui.toast?.(fill(J.ui.sought, { n: c.displayName }));
    // 다가가서 그 사람이 거리에 나타나면(거리 명단은 250 m 안쪽에서만 세운다) 그때부터 그 사람을 따라가는 안내로 바꾼다
    clearInterval(skT); const t0 = Date.now();
    skT = setInterval(async () => {
      const ph = await G.phone?.().catch(() => null), nv = ph?.nav;
      if (!nv || nv.name !== c.displayName || nv.live || Date.now() - t0 > 36e5) return clearInterval(skT);
      const a = n.active?.find(a => a.npc?.uuid === c.uuid); if (!a) return;
      clearInterval(skT); ph.setNav({ live: 1, name: c.displayName, get x() { return a.x; }, get z() { return a.z; }, present: () => n.active.includes(a), near: () => n.canMeet?.(a) ?? true }, c.uuid);
      ui.toast?.(fill(J.ui.spot, { n: c.displayName }));
    }, 1000);
  }
  let skT = 0;

  return {
    render(ui, X) {
      const today = gameDay(), s = god();
      if (!cache || cachedDay !== today || lastVisit !== s.vt || lastWish !== s.wn || Date.now() - cT > 3e4) {
        cache = build(today); cT = Date.now(); cachedDay = today; lastVisit = s.vt; lastWish = s.wn;
      }
      const { A, esc, note } = ui, bonds = Object.values(s.b || {}).filter(v => v?.[0] >= 3).length;
      // A doorstep gift records a visit without creating a friendship.
      const mine = u => s.t?.[u] || s.b?.[u] || s.vs?.[u];
      const list = cache.filter(p => tab === 'all' || (tab === 'need' ? NEED.has(p.sit) : mine(p.c.uuid)));
      const tb = (k, l) => `<button class="fd-t${tab === k ? ' on' : ''}" data-k=${A(() => { tab = k; ui.refresh(); })}>${esc(L(l))}</button>`;
      const hp = god().wd?.[today] || 0;
      let h = `<div class=fd-tabs>${tb('all', J.ui.all)}${tb('need', J.ui.need)}${tb('mine', J.ui.mine)}</div>`
        + `<div class=fd-hp>🙏 ${esc(fill(J.ui.helped, { c: hp }))}${god().ws?.n && god().ws.d >= addDays(today, -2) ? `<br>🔥 ${esc(fill(J.ui.streak, { s: god().ws.n }))}` : ''}${bonds ? `<br>🤝 ${esc(L(J.ui.bond.replace('{b}', bonds)))}` : ''}${hp ? "" : `<small>${esc(L(J.ui.hint))}</small>`}</div>`;
      if (!list.length) return h + note(L(J.ui.empty));
      if (yo.size > 200) yo.clear();
      h += list.map(p => {
        const c = p.c, m = Math.max(0, Math.round((Date.now() - (Number.isFinite(p.at) ? p.at : Date.now())) / 6e4)), lk = !!sv.l[p.id], cm = !!sv.c[p.id], need = NEED.has(p.sit), r = hs('lk' + p.id) % 100;
        // 좋아요는 대부분 적게, 가끔 많이 (실제 동네 계정처럼)
        const likes = (r < 45 ? 0 : r < 75 ? 1 + r % 3 : r < 93 ? 3 + r % 9 : 12 + r % 40) + (lk ? 1 : 0);
        const tm = m < 1 ? L(J.ui.now) : m < 60 ? fill(J.ui.ago, { m }) : fill(J.ui.hr, { h: Math.floor(m / 60) });
        const tag = p.tag && !p.t.includes(p.tag) && !p.t.includes(tagEn(p.tag)) ? p.tag : '';
        const myC = J.c[p.sit] || J.c.x || [''], rep = J.r[need ? 'need' : 'x'] || [''];
        const suggestion = L(myC[hs('c' + p.id) % myC.length]);
        const comment = typeof sv.c[p.id] === 'string' ? sv.c[p.id] : suggestion;
        return `<div class=fd><div class=fd-h><button class=fd-au data-k=${A(() => X.profile(c.uuid))}><i>${X.face(c)}</i><b translate="no">${esc(L(c.displayName))}</b></button>`
          + `<small>${esc(tm)}</small></div>`
          + (p.was ? `<div class=fd-was>${esc(L(p.was === 3 ? J.ui.rip : p.was === 2 ? J.ui.since : J.ui.was))}</div>` : tag ? `<div class=fd-tag translate="no">📍 ${esc(tagEn(tag))}</div>` : '')
          + `<p translate="no"${need ? ` class=fd-tap data-k=${A(() => { yo.has(p.id) ? yo.delete(p.id) : yo.add(p.id); ui.refresh(); })}` : ''}>${esc(capEn(p.t))}</p>`
          + (need && yo.has(p.id) && PY?.why ? ((y) => y.length ? `<div class=fd-why><span>${esc(L(J.ui.why))}</span> <span translate="no">${esc(y.map(L).join(', '))}</span></div>` : '')(PY.why(c)) : '')
          + `<div class=fd-a><button data-k=${A(() => { lk ? delete sv.l[p.id] : (sv.l[p.id] = 1); save(); ui.refresh(); })}>${lk ? '❤️' : '🤍'}${likes ? ' ' + likes : ''}</button>`
          + `<button${cm ? ' disabled' : ''} data-k=${A(() => {
            replying = replying === p.id ? null : p.id;
            ui.refresh();
            document.querySelector('#ph-reply')?.select();
          })}>💬 ${esc(L(J.ui.warm))}${cm ? ' 1' : ''}</button>`
          + (p.ps || !need || !J.ui.seek ? '' : `<button class=fd-p data-k=${A(() => seek(p, ui))}>📍 ${esc(L(J.ui.seek))}</button>`)
          + (p.ps ? '' : c.uuid === G.npc?.life?.n?.uuid ? `<button class=fd-p data-k=${A(() => { ui.close(); G.npc?.liveAs?.(void 0); })}>↩ ${esc(L(J.ui.back || '나로 돌아가기'))}</button>` : `<button class=fd-p data-k=${A(() => possess(p, ui))}>👤 ${esc(L(J.ui.possess))}</button>`) + '</div>'
          + (replying === p.id && !cm ? `<div class=cin><input id=ph-reply maxlength=120 aria-label="${esc(L(J.ui.warm))}" value="${esc(suggestion)}">
            <button data-k=${A(() => warm(p, ui, document.getElementById('ph-reply')?.value.trim()))}>${esc(L(J.ui.warm))}</button></div>` : '')
          + (cm ? `<div class=fd-r><b>${esc(L(J.ui.me))}</b> <span translate="no">${esc(comment)}</span><br><b translate="no">${esc(L(c.displayName))}</b> <span translate="no">${esc(L(rep[hs('r' + p.id) % rep.length]))}</span></div>` : '') + '</div>';
      }).join('');
      return h + note(L(J.ui.fic));
    },
  };
}
