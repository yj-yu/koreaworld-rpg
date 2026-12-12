// 지방 시민 (DOM 없음, node 테스트 가능): 지방 도시에서는 시민 묶음(seoul-citizens.json, 서울 시민 125명)을 그 지역 사람으로 바꿔 씀.
// 서울 시민을 그대로 쓰면 부산,광주에서 말을 건 사람이 '강동구 서준혁' 이고 대답과 길 안내 단추가 잠실역,올림픽공원이었음(shots-1212-w 3절).
// 바꾸는 것: uuid(지역마다 따로), 이름(흔한 성 + 이름, 실제 인물 아님), 사는 구(지역 sigungu), 집,일터,단골,들르는 곳(앵커: 지역 중심 둘레와
// 지역 자료의 장소 이름: korea-atlas places, 시외버스 터미널(traffic-ext/terminals.js), 오일장(journey/market-data.js) = regional-crowd 와 같은 자료),
// 서울 이야기가 든 글(페르소나 등)은 빼고 취미는 서울 이름 없는 것만(없으면 흔한 동네 취미). 나이, 성별, 직업, 학력, 집 형태, 가족, 하루 일정 시각은 그대로
import { TERMINALS } from '../traffic-ext/terminals.js';
export const SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍', '전', '고', '문', '양', '배'];
// 이름은 사람 이름이라 영어 화면에서 i18n.js 가 로마자로 읽음(서울 시민 이름처럼 사전에 넣지 않음): 그래서 사전 뽑기(i18n-extract)가 건너뛰는 객체 키로 둠
const NAMES = {
  f: { 민지: 1, 서연: 1, 지은: 1, 수빈: 1, 예은: 1, 하은: 1, 유진: 1, 지현: 1, 은영: 1, 미경: 1, 정희: 1, 순자: 1, 혜진: 1, 소영: 1, 다은: 1, 영숙: 1, 미정: 1, 보람: 1 },
  m: { 민준: 1, 서준: 1, 도윤: 1, 현우: 1, 지훈: 1, 성민: 1, 영호: 1, 정수: 1, 동현: 1, 상철: 1, 재민: 1, 건우: 1, 태호: 1, 준영: 1, 병철: 1, 승현: 1, 진우: 1, 광수: 1 },
};
export const GIVEN = { f: Object.keys(NAMES.f), m: Object.keys(NAMES.m) };
// 서울 이야기(이름이 든 글): 지방 시민에게서 빼는 칸. 취미 칸(templates.json pf)은 따로 다시 씀
export const SEOUL_TEXT = ['persona', 'professional_persona', 'family_persona', 'cultural_background', 'skills_and_expertise', 'career_goals_and_ambitions', 'sports_persona', 'arts_persona', 'culinary_persona', 'travel_persona', 'hobbies_and_interests'];
export const SEOUL_RE = /서울|한강|고궁|종로|강남|잠실|올림픽|북한산|남산|홍대|성수|을지로|강동|송파/;
// 이름 틀({0} = 구): 영어 화면은 틀째로 번역(en.json), 구 이름은 로마자
const HOME = ['{0} 주택가', '{0} 아파트 단지', '{0} 골목 동네'], WORK = ['{0} 시내 근무지', '{0} 상가 거리 근무지', '{0} 사무실 거리 근무지'];
const fill = (t, g) => t.replace('{0}', g);
export const STOP_KINDS = new Set(['s']), SIGHT_KINDS = new Set(['l', 'p']), STOP_KM = 3;

// 장소 이름: 쉼표 앞 첫 이름, 도시 이름째로('부산 광안리': 영어 사전에 그 모양으로 있음)
export const placeName = name => String(name).split(',')[0].trim();
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180));
// h: 정수 해시. 지역 중심에서 r0~r1 km 떨어진 점
const around = (c, h, r0, r1) => { const a = (h % 360) * Math.PI / 180, r = r0 + ((h >>> 9) % 100) / 100 * (r1 - r0); return { lat: +(c.lat + Math.cos(a) * r / 111).toFixed(6), lon: +(c.lon + Math.sin(a) * r / (111 * Math.cos(c.lat * Math.PI / 180))).toFixed(6) }; };

// npk: templates.json npk [[정규식, 이름]]. 서울 이름 없는 취미 이름마다 그 정규식의 첫 낱말(그 낱말이 바로 그 이름으로 맞춰짐)
export function safeHobbies(npk) {
  const out = [];
  for (const [re, label] of npk || []) {
    if (SEOUL_RE.test(label)) continue;
    const w = String(re).split('|')[0];
    // 앞선 이름에 먼저 걸리면 안 씀(npkTrait 는 앞에서부터 둘)
    if (npk.find(([r]) => new RegExp(r).test(w))?.[1] === label) out.push([w, label]);
  }
  return out;
}

// reg: { sido, sigungu, lat, lon }(지역 중심), places: [{ name, kind, lat, lon }], T: templates.json(npk, pf), hash: 문자열 → 정수, trait(n): 원래 시민의 취미 이름들
export function regionalize(n, reg, places, T, hash, trait, usedNames = new Set()) {
  const h = hash(`${reg.sido}|${reg.sigungu}|${n.uuid}`) >>> 0, gu = reg.sigungu.split(' ')[0], sx = n.sex === '여자' ? 'f' : 'm';
  // 이름: 지역 안에서 겹치지 않게
  let name = '';
  for (let k = 0; k < 40 && (!name || usedNames.has(name)); k++) name = SUR[(h + k * 7) % SUR.length] + GIVEN[sx][((h >>> 5) + k * 3) % GIVEN[sx].length];
  usedNames.add(name);
  const near = places.filter(p => km(p, reg) <= 12), stops = near.filter(p => STOP_KINDS.has(p.kind)), sights = near.filter(p => SIGHT_KINDS.has(p.kind));
  const home = { ...around(reg, h, 0.4, 1.8), label: fill(HOME[h % HOME.length], gu) };
  const work = { ...around(reg, h >>> 3, 0.2, 1.2), label: fill(WORK[(h >>> 4) % WORK.length], gu) };
  const lp = sights.length ? sights[(h >>> 6) % sights.length] : null;
  const leisure = lp ? { lat: lp.lat, lon: lp.lon, label: placeName(lp.name) } : { ...around(reg, h >>> 7, 0.5, 1.5), label: `${gu} 동네 공원` };
  // 비 피할 곳,들르는 곳: 집에서 가장 가까운 역,터미널(STOP_KM 안), 멀면 동네 버스 정류장
  const sp0 = stops.length ? stops.reduce((b, p) => (km(p, home) < km(b, home) ? p : b)) : null, sp = sp0 && km(sp0, home) <= STOP_KM ? sp0 : null;
  const shelter = sp ? { lat: sp.lat, lon: sp.lon, label: placeName(sp.name) } : { ...around(reg, h >>> 8, 0.2, 0.8), label: `${gu} 버스 정류장` };
  const out = { ...n };
  for (const k of SEOUL_TEXT) delete out[k];
  // 취미: 원래 취미 가운데 서울 이름 없는 것, 없으면 흔한 동네 취미 하나(해시)
  const safe = safeHobbies(T.npk), keep = (trait || []).map(l => safe.find(s => s[1] === l)).filter(Boolean);
  const hob = keep.length ? keep : safe.length ? [safe[(h >>> 10) % safe.length]] : [];
  out.hobbies_and_interests = hob.map(s => s[0]).join(' ');
  Object.assign(out, {
    uuid: `kr:${reg.sido}:${reg.sigungu}:${n.uuid}`, base: n.uuid, displayName: name, district: `${reg.sido} ${gu}`, districtShort: gu, province: reg.sido, region: `${reg.sido} ${reg.sigungu}`,
    anchors: { home, work, leisure, shelter }, rel: [], ties: [], met: {}, sim: false,
    persona: `${name} 씨는 ${reg.sido} ${gu}에 사는 동네 주민입니다.`,
  });
  return out;
}
// 지역 하나의 시민 묶음(이름 겹침 없음)
export function regionPool(citizens, reg, places, T, hash, traitOf) {
  const used = new Set();
  return citizens.map(n => regionalize(n, reg, places, T, hash, traitOf?.(n), used));
}

// 지역 장소: korea-atlas places(streamer.korea.places: { name, kind, lat, lon }) + 시외,고속버스 터미널(regional-crowd 가 쓰는 TERMINALS, 들르는 곳)
export const regionPlaces = atlasPlaces => [
  ...(atlasPlaces || []).map(p => ({ name: p.name, kind: p.kind, lat: p.lat, lon: p.lon })),
  ...TERMINALS.map(t => ({ name: t.n, kind: 's', lat: t.lat, lon: t.lon })),
];
// 대답 글: 지방 시민 입에서 나오는 '서울' 은 그 도시 이름으로(예: 정상에서 보는 서울 풍경 > 부산 풍경)
export const regionText = (n, s) => (n?.region && n.province && typeof s === 'string' ? s.replaceAll('서울', n.province) : s);

// 지역별 시민 묶음 모음(최근 MAX 곳). krR: korea.detectRegion 결과 { sido, sigungu }, regions: streamer.korea.regions({ sido, sigungu, lat, lon })
export function createRegionalCitizens({ hash, trait, T, MAX = 6 }) {
  const pools = new Map();
  // T: templates.json 또는 그것을 돌려주는 함수(npc.js 는 템플릿을 나중에 받음)
  function poolAt(krR, citizens, regions, atlasPlaces) {
    const TT = typeof T === 'function' ? T() : T;
    if (!krR || !citizens?.length || !TT) return null;
    const key = krR.sido + '|' + krR.sigungu;
    let e = pools.get(key);
    if (e) { pools.delete(key); pools.set(key, e); return e; }
    const r = (regions || []).find(q => q.sido === krR.sido && q.sigungu === krR.sigungu) || krR;
    if (!Number.isFinite(r.lat) || !Number.isFinite(r.lon)) return null;
    const reg = { sido: krR.sido, sigungu: krR.sigungu, lat: r.lat, lon: r.lon };
    e = { key, gu: krR.sigungu, pool: regionPool(citizens, reg, regionPlaces(atlasPlaces), TT, hash, trait) };
    pools.set(key, e);
    while (pools.size > MAX) pools.delete(pools.keys().next().value);
    return e;
  }
  const find = u => { if (!String(u).startsWith('kr:')) return null; for (const e of pools.values()) { const n = e.pool.find(c => c.uuid === u); if (n) return n; } return null; };
  return { poolAt, find, get size() { return pools.size; } };
}
