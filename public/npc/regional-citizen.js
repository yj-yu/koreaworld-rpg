// 지방 시민 (DOM 없음, node 테스트 가능): 지방 도시에서는 시민 묶음(seoul-citizens.json, 서울 시민 125명)을 그 지역 사람으로 바꿔 씀.
// 서울 시민을 그대로 쓰면 부산,광주에서 말을 건 사람이 '강동구 서준혁' 이고 대답과 길 안내 단추가 잠실역,올림픽공원이었음(shots-1212-w 3절).
// 바꾸는 것: uuid(지역마다 따로), 이름(흔한 성 + 이름, 실제 인물 아님), 사는 구(지역 sigungu), 집,일터,단골,들르는 곳(앵커: 지역 중심 둘레와
// 지역 자료의 장소 이름: korea-atlas places, 시외버스 터미널(traffic-ext/terminals.js), 오일장(journey/market-data.js) = regional-crowd 와 같은 자료),
// 서울 이야기가 든 글(페르소나 등)은 빼고 취미는 서울 이름 없는 것만(없으면 흔한 동네 취미). 나이, 성별, 학력, 집 형태, 가족, 하루 일정 시각은 그대로(직업은 지역 농업 몫만큼 농부로, farmShare)
import { TERMINALS } from '../traffic-ext/terminals.js';
import { OLD_SIDO, KID_SIDO } from './region-ages.js';
import { AGRI_SIDO, AGRI_ALL, OLD_JOBS, OLD_JOB_AGE } from './ko-personas.js';
import { earns } from '../lib/kr-occupation.js';
import { varyDay, restWorks, FARM_J, startOf } from './work-day.js';
import { shortCommute, commuteK, commuteMode, modeCommute } from './commute-time.js';
export const SUR = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍', '전', '고', '문', '양', '배'];
// 이름은 사람 이름이라 영어 화면에서 i18n.js 가 로마자로 읽음(서울 시민 이름처럼 사전에 넣지 않음): 그래서 사전 뽑기(i18n-extract)가 건너뛰는 객체 키로 둠
const NAMES = {
  f: { 민지: 1, 서연: 1, 지은: 1, 수빈: 1, 예은: 1, 하은: 1, 유진: 1, 지현: 1, 은영: 1, 미경: 1, 정희: 1, 순자: 1, 혜진: 1, 소영: 1, 다은: 1, 영숙: 1, 미정: 1, 보람: 1 },
  m: { 민준: 1, 서준: 1, 도윤: 1, 현우: 1, 지훈: 1, 성민: 1, 영호: 1, 정수: 1, 동현: 1, 상철: 1, 재민: 1, 건우: 1, 태호: 1, 준영: 1, 병철: 1, 승현: 1, 진우: 1, 광수: 1 },
};
export const GIVEN = { f: Object.keys(NAMES.f), m: Object.keys(NAMES.m) };
// 외국인 주민: 지방 시민 묶음은 서울 시민(모두 한국인)을 바꿔 써서 외국인이 한 명도 없었다. 2025 인구주택총조사(등록센서스) 표 16 시도별 외국인 수를
//   표 5 시도 인구로 나눈 비율(%, 전국 4.1)만큼, 20~59세 시민 가운데 FOREIGN_K배(외국인은 일할 나이가 많음: 30대가 가장 큼, 배율은 추정) 몫을 외국인으로 둔다.
//   국적은 표 15 2025 상위 아홉(한국계 중국 535, 베트남 318, 중국 221, 태국 159, 우즈베키스탄 91, 네팔 84, 캄보디아 68, 인도네시아 63, 필리핀 60 천명)의
//   비로 고르고 나머지 국적(미얀마 57 등)도 이 아홉에 나눔(단순화, 추정).
//   한국계 중국인은 한국식 이름 그대로. 이름은 흔한 이름을 한글로 적은 것(실제 인물 아님)
export const FOREIGN_SIDO = { 서울: 4.0, 부산: 2.1, 대구: 2.0, 인천: 4.2, 광주: 2.6, 대전: 2.2, 울산: 3.3, 세종: 2.0, 경기: 4.9, 강원: 2.6, 충북: 5.0, 충남: 6.5, 전북: 3.5, 전남: 4.4, 경북: 4.3, 경남: 4.2, 제주: 4.5 };
export const FOREIGN_AGE = [20, 59], FOREIGN_K = 1.45;
export const FOREIGN_NAT = [['중국(한국계)', 535], ['베트남', 318], ['중국', 221], ['태국', 159], ['우즈베키스탄', 91], ['네팔', 84], ['캄보디아', 68], ['인도네시아', 63], ['필리핀', 60]];
const FN_SUR = { 베트남: { 응우옌: 1, 호앙: 1, 부이: 1 }, 중국: { 왕: 1, 장: 1, 류: 1, 천: 1 }, 태국: { 분미: 1, 시리: 1, 통디: 1, 차이윳: 1 }, 우즈베키스탄: { 카리모프: 1, 유수포프: 1, 라히모프: 1 }, 네팔: { 구룽: 1, 타파: 1, 라이: 1 }, 캄보디아: { 속: 1, 찬: 1, 킴: 1 }, 인도네시아: { 산토소: 1, 위자야: 1, 사푸트라: 1 }, 필리핀: { 산토스: 1, 레예스: 1, 크루스: 1 } }; /* 이름 조각은 객체 키(i18n 사전 추출에서 빠짐) */
// 외국인 이름은 성과 이름을 짝지은 전체를 en.json에 로마자로 넣어 둠(응우옌 마이 Nguyen Mai: 한글 소리대로 읽으면 Eunguyen이 되고, 조각만 넣으면 쉼표로 나뉨)
const FN_GIVEN = { 베트남: { f: { 마이: 1, 흐엉: 1, 투이: 1, 프엉: 1, 타오: 1 }, m: { 뚜언: 1, 즈엉: 1, 하이: 1, 꽝민: 1, 반남: 1 } }, 중국: { f: { 메이: 1, 팅팅: 1, 징: 1 }, m: { 웨이: 1, 하오: 1, 밍: 1 } }, 태국: { f: { 니라: 1, 쑤다: 1, 아라야: 1 }, m: { 솜차이: 1, 아논: 1, 쏨삭: 1 } }, 우즈베키스탄: { f: { 딜노자: 1, 말리카: 1, 니고라: 1 }, m: { 아지즈: 1, 자수르: 1, 루스탐: 1 } }, 네팔: { f: { 시타: 1, 수니타: 1, 아니타: 1 }, m: { 람: 1, 수닐: 1, 비샬: 1 } }, 캄보디아: { f: { 스레이몸: 1, 소피아: 1, 차냐: 1 }, m: { 다라: 1, 비사: 1, 소피악: 1 } }, 인도네시아: { f: { 시티: 1, 데위: 1, 푸트리: 1 }, m: { 아궁: 1, 부디: 1, 리즈키: 1 } }, 필리핀: { f: { 마리아: 1, 조이: 1, 크리스틴: 1 }, m: { 마크: 1, 존: 1, 호세: 1 } } };
export const FN = Object.fromEntries(Object.keys(FN_SUR).map(k => [k, { sur: Object.keys(FN_SUR[k]), f: Object.keys(FN_GIVEN[k].f), m: Object.keys(FN_GIVEN[k].m) }]));
export function foreignOf(sido, age, u, v) {
  const r = FOREIGN_SIDO[sido]; if (!r || !(age >= FOREIGN_AGE[0] && age <= FOREIGN_AGE[1]) || u >= r * FOREIGN_K / 100) return null;
  const tot = FOREIGN_NAT.reduce((a, q) => a + q[1], 0); let w = v * tot;
  for (const [k, c] of FOREIGN_NAT) { if (w < c) return k; w -= c; }
  return FOREIGN_NAT[0][0];
}
// 일하는 외국인 주민의 일: 상주 외국인 취업자 산업(한국고용정보원 고용동향브리프 2026-2, 2025년 5월): 광업, 제조업 44.9, 도소매, 숙박, 음식점업 20.4,
//   사업, 개인, 공공서비스업 13.4 %. 나머지(농림어업, 건설 등 21.3)는 원래 일 그대로(농사는 위 farmShare가 고름). 직업 이름은 그 산업의 흔한 일(추정)
export const FOREIGN_JOBS = [['공장 생산 단순 종사원', 44.9], ['음식 서비스 종사원', 20.4], ['건물 청소원', 13.4]];
export function foreignJob(u) { let w = u * 100; for (const [k, p] of FOREIGN_JOBS) { if (w < p) return k; w -= p; } return null; }
// 베트남, 캄보디아는 성 이름(띄어 씀), 중국은 성이름 붙여, 그 밖은 이름 성. 우즈베키스탄 여자 성은 -오프 대신 -오바(카리모프 > 카리모바)
export const FN_ORDER = { 베트남: 'sg', 캄보디아: 'sg', 중국: 'cn' };
export function foreignName(nat, sx, h) {
  const F = FN[nat], g = F[sx][(h >>> 5) % F[sx].length]; let s = F.sur[h % F.sur.length];
  if (nat === '우즈베키스탄' && sx === 'f') s = s.replace(/프$/, '바');
  const o = FN_ORDER[nat]; return o === 'cn' ? s + g : o === 'sg' ? s + ' ' + g : g + ' ' + s;
}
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
// Synthetic points only. The 100 distances and the original bearing come
// from the same seed as before. The offline bake can rotate a water point
// to dry ground on that exact circle, without loading map tiles here.
export function around(c, h, r0, r1, bearing = h % 360) {
  const a = bearing * Math.PI / 180, r = r0 + ((h >>> 9) % 100) / 100 * (r1 - r0);
  return { lat: +(c.lat + Math.cos(a) * r / 111).toFixed(6), lon: +(c.lon + Math.sin(a) * r / (111 * Math.cos(c.lat * Math.PI / 180))).toFixed(6) };
}

// Each record in templates.json is four base-36 digits of sorted source
// key and two of replacement bearing. No per-region unpacked cache.
export const bearingKey = (kind, h) => (kind * 100 + (h >>> 9) % 100) * 360 + h % 360;
function bearing(row, kind, h) {
  if (!row) return;
  const key = bearingKey(kind, h);
  let lo = 0, hi = row.length / 6;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1, p = mid * 6;
    const source = parseInt(row.slice(p, p + 4), 36);
    if (key === source) return parseInt(row.slice(p + 4, p + 6), 36);
    if (key < source) hi = mid;
    else lo = mid + 1;
  }
}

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
// Seoul's mountain anchor is unavailable here. Keep the activity and timing,
// but point the walker at the same local fallback as the nationwide picker.
export function localDay(p) {
  const mountain = r => r[3] === 'hike' || r[3] === 'hikeR';
  return p?.some(mountain) ? p.map(r => mountain(r) ? [r[0], r[1], r[2], 'leisure', ...r.slice(4)] : r) : p;
}

export function regionalize(n, reg, places, T, hash, trait, usedNames = new Set(), directoryJob, local) {
  const { gu, district, region, homes, jobs, stops, sights, safe, row, park, bus, farm } = local || neighbourhood(reg, places, T);
  const h = hash(`${reg.sido}|${reg.sigungu}|${n.uuid}`) >>> 0, sx = n.sex === '여자' ? 'f' : 'm';
  // 이름: 지역 안에서 겹치지 않게
  let name = '';
  const hf = hash(`fr|${reg.sido}|${n.uuid}`) >>> 0, nat = foreignOf(reg.sido, +n.age, (hf % 997) / 997, ((hf >>> 10) % 991) / 991); /* 외국인 주민(시도 몫, 추정) */
  for (let k = 0; k < 40 && (!name || usedNames.has(name)); k++) name = nat && FN[nat] ? foreignName(nat, sx, h + k * 7) : SUR[(h + k * 7) % SUR.length] + GIVEN[sx][((h >>> 5) + k * 3) % GIVEN[sx].length];
  usedNames.add(name);
  const home = { ...around(reg, h, 0.4, 1.8), label: homes[h % homes.length] };
  const work = { ...around(reg, h >>> 3, 0.2, 1.2, bearing(row, 1, h >>> 3)), label: jobs[(h >>> 4) % jobs.length] };
  const lp = sights.length ? sights[(h >>> 6) % sights.length] : null;
  const leisure = lp ? { lat: lp.lat, lon: lp.lon, label: placeName(lp.name) } : { ...around(reg, h >>> 7, 0.5, 1.5, bearing(row, 3, h >>> 7)), label: park };
  // 비 피할 곳,들르는 곳: 집에서 가장 가까운 역,터미널(STOP_KM 안), 멀면 동네 버스 정류장
  const sp0 = stops.length ? stops.reduce((b, p) => (km(p, home) < km(b, home) ? p : b)) : null, sp = sp0 && km(sp0, home) <= STOP_KM ? sp0 : null;
  const shelter = sp ? { lat: sp.lat, lon: sp.lon, label: placeName(sp.name) } : { ...around(reg, h >>> 8, 0.2, 0.8, bearing(row, 4, h >>> 8)), label: bus };
  // Keep the original real station or terminal, including its distance limit.
  const turn = bearing(row, 0, h);
  if (turn !== undefined) {
    const next = around(reg, h, 0.4, 1.8, turn);
    if (!sp || km(sp, next) <= STOP_KM) Object.assign(home, next);
  }
  const out = { ...n };
  for (const key of ['planW','planR','planS']) if (n[key]) out[key] = localDay(n[key]);
  if (n.plan) out.plan = n.plan === n.planW ? out.planW : n.plan === n.planR ? out.planR : localDay(n.plan);
  let farmW = null;
  if (n.family_type) out.family_type = regionAlone(n.family_type, reg.sido, n.age, h / 2 ** 32); /* 1인 가구 비율(시도) */
  regionMarital(n, out, reg.sido, ((hash(`ms|${reg.sido}|${n.uuid}`) >>> 0) % 997) / 997); /* 혼인 상태(시도 미혼율) */
  if (n.housing_type) out.housing_type = regionHouse(n.housing_type, reg.sido, ((h >>> 3) % 997) / 997, ((h >>> 17) % 991) / 991);
  // 농부가 된 시민은 평일 일과도 농부 출근 시각(work-day farm 6~7시)으로 다시 옮긴다(이미 옮긴 일과를 새 시작 시각으로 밀기). 쉬는 날 일과는 그대로.
  //   밤, 저녁 근무 일과(첫 행부터 일하거나 14시 넘어 시작)인 시민은 농부로 바꾸지 않는다
  const wk = Array.isArray(n.planW) ? n.planW.findIndex(r => r[2] === 'work_focus') : -1;
  // 명부는 아직 일과가 없어서 원래 직업의 야간 근무 여부를 먼저 본다.
  const dayJob = Array.isArray(n.planW) ? wk > 0 && n.planW[wk][0] < 14 : startOf(n) >= 0;
  // 전국 명부는 이미 시도별 직업을 뽑았다. 일하는 외국인 주민은 거리와 같은 직업을 쓴다.
  if (directoryJob && !(nat && earns(n))) out.occupation = directoryJob;
  else if (earns(n) && dayJob && ((h >>> 11) % 1000) / 1000 < farmShare(reg.sido, n.age)) out.occupation = FARM_OCC;
  else if (nat && earns(n)) out.occupation = foreignJob(((hf >>> 20) % 997) / 997) || n.occupation;
  if (FARM_J.test(out.occupation)) {
    if (Array.isArray(n.planW)) { out.planW = varyDay(out.planW, { ...n, occupation: FARM_OCC }); if (n.plan === n.planW || n.plan === n.planR && restWorks(out)) out.plan = out.planW; delete out.planS; } /* 농번기 쉬는 날도 일함 */
    // 일터는 시내가 아니라 지역 중심에서 FARM_KM km 떨어진 논밭(방향, 거리는 해시, 추정: 시군 중심 둘레 들녘)
    farmW = { ...around(reg, h >>> 13, FARM_KM[0], FARM_KM[1], bearing(row, 2, h >>> 13)), label: farm };
  }
  // 출퇴근길은 시도 평균 통근 시간 비로 줄인다(commute-time.js, 2025 센서스 표 28). 지금 일과(plan)가 가리키던 것을 그대로 가리키게
  //   출퇴근 수단(시도 몫, 해시): 걷는 사람은 곧장, 차로 다니는 사람은 정류장에 서지 않음(commute-time.js modeCommute)
  { const ck = commuteK(reg.sido), md = out.commute = reg.sido === '서울' ? 'transit' : commuteMode(reg.sido, ((h >>> 19) % 997) / 997); /* 서울 시민은 원래 일과 그대로 */
    for (const k of ['planW', 'planR', 'planS']) if (Array.isArray(out[k])) { const p = modeCommute(shortCommute(out[k], ck), md); if (out.plan === out[k]) out.plan = p; out[k] = p; } }
  for (const k of SEOUL_TEXT) delete out[k];
  // 취미: 원래 취미 가운데 서울 이름 없는 것, 없으면 흔한 동네 취미 하나(해시)
  const keep = (trait || []).map(l => safe.find(s => s[1] === l)).filter(Boolean);
  const hob = keep.length ? keep : safe.length ? [safe[(h >>> 10) % safe.length]] : [];
  out.hobbies_and_interests = hob.map(s => s[0]).join(' ');
  Object.assign(out, {
    uuid: `kr:${reg.sido}:${reg.sigungu}:${n.uuid}`, base: n.uuid, displayName: name, district, districtShort: gu, province: reg.sido, region,
    anchors: { home, work: farmW || work, leisure, shelter }, rel: [], ties: [], met: {}, sim: false,
    persona: nat ? `${name} 씨는 ${nat}에서 와 ${reg.sido} ${gu}에 사는 주민입니다.` : `${name} 씨는 ${reg.sido} ${gu}에 사는 동네 주민입니다.`, ...(nat ? { nationality: nat } : {}),
  });
  return out;
}
// 농사짓는 지방 시민: 서울 시민 묶음 직업을 그대로 쓰면 전남, 경북에도 농부가 하나도 없었다. 일하는 시민(earns)은 지역 농업 몫(ko-personas AGRI_SIDO:
//   2025 상반기 지역별고용조사 농업 구성비, 임업, 어업 비 AGRI_ALL)만큼, 65세 이상은 일하는 노인 농림어업 몫(OLD_JOBS, 2023 노인실태조사 20.3 %) x 시도 비
//   (상한 .6)만큼 FARM_OCC로 바꾼다(해시로 고름, 추정). 이름은 KSCO 대분류 6(농림어업 숙련 종사자)
export const FARM_OCC = '농림어업 숙련 종사자';
export const FARM_KM = [1.5, 4], FARM_WORK = '{0} 들녘 논밭';
export function farmShare(sido, age) {
  const a = AGRI_SIDO[sido]; if (!a) return 0;
  const all = a / 100 * AGRI_ALL; return +age >= OLD_JOB_AGE ? Math.min(.6, all / (AGRI_ALL * .047) * OLD_JOBS.농림어업 / 100) : all;
}
// 지방 시민 집 형태: 서울 시민 묶음 집 형태(아파트, 다세대가 많음)를 시도 구성으로 옮긴다. 2025 인구주택총조사(등록센서스) 표 28
//   시도 및 거처종류별 가구 구성비(%): 단독, 아파트, 연립, 다세대, 비주거용 건물 내 주택, 주택 이외의 거처. 원래 형태 k를 쉬운 쪽으로만 바꾼다:
//   p_sido(k) / p_서울(k) 몫은 그대로 두고, 나머지는 서울보다 많은 형태(p_sido - p_서울 > 0)에 그 차이 비례로 나눈다(해시, 추정:
//   원래 묶음이 서울 구성을 따른다고 보면 결과가 시도 구성이 됨). 나이, 가족과 집 형태의 짝은 따지지 않음(단순화)
export const HOUSE_KINDS = ['단독주택', '아파트', '연립주택', '다세대주택', '비주거용 건물 내 주택', '주택 이외의 거처'];
export const HOUSE_SIDO = {
  서울: [23.0, 44.8, 2.4, 18.6, 1.9, 9.3], 부산: [19.3, 60.3, 1.7, 9.7, 1.2, 7.8], 대구: [28.9, 61.6, 0.7, 4.4, 1.1, 3.2], 인천: [12.8, 59.5, 2.1, 15.0, 0.9, 9.6],
  광주: [23.8, 68.8, 1.6, 0.9, 1.0, 4.0], 대전: [31.8, 58.5, 1.4, 4.4, 1.1, 2.8], 울산: [27.0, 61.9, 1.5, 4.3, 1.8, 3.6], 세종: [16.5, 79.4, 0.6, 0.7, 0.5, 2.3],
  경기: [18.5, 61.1, 2.1, 10.4, 0.9, 6.9], 강원: [41.6, 49.7, 2.3, 1.4, 2.0, 3.1], 충북: [39.0, 52.7, 1.7, 2.1, 1.5, 3.0], 충남: [38.5, 51.0, 1.8, 3.1, 1.3, 4.3],
  전북: [41.5, 51.2, 1.7, 1.3, 1.3, 3.0], 전남: [47.5, 43.8, 1.8, 1.0, 1.7, 4.2], 경북: [45.1, 44.7, 2.1, 3.1, 1.7, 3.3], 경남: [36.1, 55.2, 1.5, 2.2, 1.4, 3.7],
  제주: [43.1, 25.8, 10.0, 11.0, 2.7, 7.4],
};
/** 서울 시민의 집 형태 ht를 시도 sido 구성으로 옮긴 형태. u, v: 0~1 해시 둘 */
// 혼자 사는 지방 시민: 서울 시민 묶음 가족 형태(혼자 거주가 많음)를 그대로 쓰면 1인 가구가 적은 경기, 울산에도 서울만큼 혼자 살았다.
//   2025 인구주택총조사(등록센서스) 표 51 시도별 1인 가구 비율(%)로 65세 아래 1인 가구 몫(youngAloneK)의 서울 비만큼 혼자를 남기고, 나머지는 35세 아래면 부모와,
//   그 위는 배우자와 사는 것으로 바꾼다(가구 비율을 사람 몫 비로 쓴 어림, 바꿀 형태도 추정). 서울보다 높은 시도는 없음(대전 40.3도 그대로)
export const ALONE_SIDO = { 서울: 40.5, 부산: 37.8, 대구: 36.1, 인천: 33.1, 광주: 37.7, 대전: 40.3, 울산: 32.3, 세종: 33.3, 경기: 32.2, 강원: 40.1, 충북: 39.7, 충남: 38.7, 전북: 38.9, 전남: 38.3, 경북: 39.6, 경남: 36.2, 제주: 34.3 };
// 혼자 사는 어르신(65세 이상)은 따로: 등록센서스 표 56 시도별 고령자 1인가구 비율(전체 가구 중 %)을 65세 이상 인구 비(region-ages.js OLD_SIDO,
//   주민등록 2026-11)로 사람 몫으로 바꾸면 65세 이상 가운데 혼자 사는 몫 T(서울 .20, 전남 .27, 세종 .18).
//   서울 시민 묶음 65세 이상 41명 가운데 혼자 4명(OLD_ALONE0), 배우자와 16명(OLD_SP0)이라 T에 모자란 만큼 배우자와 사는 어르신을 혼자로 돌린다
export const OLD_ALONE_SIDO = { 서울: 9.1, 부산: 13.5, 대구: 12.0, 인천: 9.5, 광주: 10.3, 대전: 9.5, 울산: 9.4, 세종: 5.6, 경기: 8.6, 강원: 14.7, 충북: 12.2, 충남: 12.3, 전북: 14.8, 전남: 16.7, 경북: 15.0, 경남: 13.4, 제주: 9.6 };
//   가구 비율을 사람 몫으로 바꿀 때는 시도 일반가구 수(표 56, 천)와 18세 이상 인구(표 13, 천), 그 가운데 65세 이상 몫(oldF, 혼인 상태와 같은 어림)을 쓴다
//   (예전엔 전국 가구당 인원 2.2로 나눴음: 서울 .19 -> .20, 전남 .26 -> .27)
export const HH_SIDO = { 서울: 4194, 부산: 1472, 대구: 1052, 인천: 1296, 광주: 631, 대전: 666, 울산: 466, 세종: 161, 경기: 5666, 강원: 707, 충북: 736, 충남: 974, 전북: 792, 전남: 802, 경북: 1176, 경남: 1425, 제주: 281 };
export const ADULT_SIDO = { 서울: 7980, 부산: 2794, 대구: 2018, 인천: 2563, 광주: 1197, 대전: 1246, 울산: 913, 세종: 303, 경기: 11381, 강원: 1302, 충북: 1369, 충남: 1817, 전북: 1478, 전남: 1483, 경북: 2160, 경남: 2692, 제주: 540 };
export const OLD_ALONE0 = 4 / 41, OLD_SP0 = 16 / 41;
export const oldF = sido => (OLD_SIDO[sido] && KID_SIDO[sido] && ADULT_SIDO[sido] && HH_SIDO[sido] ? OLD_SIDO[sido] / (100 - KID_SIDO[sido] * 1.2) : null); /* 18세 이상 가운데 65세 이상 몫(추정) */
export const oldAloneT = sido => { const f = oldF(sido); return OLD_ALONE_SIDO[sido] && f ? OLD_ALONE_SIDO[sido] / 100 * HH_SIDO[sido] / (f * ADULT_SIDO[sido]) : null; };
// 65세 아래만의 1인 가구 몫: 표 51 1인 가구 비율에서 표 56 고령자 1인가구를 뺀 가구 수를 18~64세 인구로 나눈 값의 서울 비.
//   전체 비율 그대로 쓰면 1인 가구 대부분이 어르신인 전남, 경북에도 젊은 1인 가구가 서울만큼 남았다(전남 .95 -> .77)
export const youngAlone = sido => { const f = oldF(sido); return ALONE_SIDO[sido] && OLD_ALONE_SIDO[sido] != null && f != null ? (ALONE_SIDO[sido] - OLD_ALONE_SIDO[sido]) / 100 * HH_SIDO[sido] / ((1 - f) * ADULT_SIDO[sido]) : null; };
export const youngAloneK = sido => { const y = youngAlone(sido); return y == null ? null : Math.min(1, y / youngAlone('서울')); };
export function regionAlone(ft, sido, age, u) {
  if (+age >= 65) { const T = oldAloneT(sido); if (T == null || sido === '서울') return ft;
    if (/^혼자/.test(ft)) return u < T / OLD_ALONE0 ? ft : '배우자와 거주';
    return ft === '배우자와 거주' && u < (T - OLD_ALONE0) / OLD_SP0 ? '혼자 거주' : ft; }
  const k = youngAloneK(sido); if (k == null || sido === '서울' || !/^혼자/.test(ft) || u < k) return ft;
  return +age < 35 ? '부모와 동거' : '배우자와 거주';
}
// 혼인 상태: 서울 시민 묶음 그대로면 30~64세 미혼이 서울만큼(혼자 사는 사람, 부모와 사는 사람) 많았다. 2025 인구주택총조사(등록센서스)
//   표 13 시도별 18세 이상 미혼율(%)에서 65세 이상 몫(region-ages.js OLD_SIDO / 18세 이상 몫, 18세 이상 = 100 - 0~14세 x 1.2, 추정)과
//   그 나이 미혼율 MARRY_OLD 2.6(표 12 70대 2.7, 80세 이상 2.4)을 빼 18~64세 미혼율을 구하고(UNWED_YOUNG), 서울 값과의 비만큼 30~64세 미혼을 남긴다.
//   나머지는 배우자가 있는 것으로(45세 아래 배우자, 자녀와 / 그 위 배우자와, 추정). 18~29세는 어디나 96 %가 미혼이라 그대로(표 12).
//   혼인 상태도 바뀐 가족 형태와 맞춘다: 혼자 살다 배우자와 살게 된 시민은 배우자있음, 배우자와 살다 혼자가 된 어르신은 사별(추정)
export const UNWED_SIDO = { 서울: 37.1, 부산: 29.3, 대구: 28.3, 인천: 29.9, 광주: 31.1, 대전: 32.3, 울산: 26.1, 세종: 27.0, 경기: 29.6, 강원: 25.2, 충북: 27.4, 충남: 26.7, 전북: 25.9, 전남: 22.2, 경북: 24.0, 경남: 24.2, 제주: 26.8 };
export const MARRY_OLD = 2.6, MARRY_AGE = [30, 64];
export function unwedYoung(sido) {
  const r = UNWED_SIDO[sido], f = oldF(sido); if (r == null || f == null) return null;
  return (r - MARRY_OLD * f) / (1 - f);
}
export function regionMarital(n, out, sido, u) {
  const ms = n.marital_status; if (!ms) return out;
  if (out.family_type !== n.family_type) {
    // 1인 가구 비율을 맞추려고 사별, 이혼한 사람에게 새 배우자를 만들지 않는다.
    if (/^배우자/.test(out.family_type) && /^(사별|이혼)$/.test(ms)) out.family_type = n.family_type;
    else if (/^배우자/.test(out.family_type) && ms !== '배우자있음') out.marital_status = '배우자있음';
    else if (/^혼자/.test(out.family_type) && /^배우자/.test(n.family_type)) out.marital_status = '사별';
    return out;
  }
  const a = +n.age, y = unwedYoung(sido), y0 = unwedYoung('서울');
  if (ms !== '미혼' || sido === '서울' || y == null || !(a >= MARRY_AGE[0] && a <= MARRY_AGE[1]) || u < y / y0) return out;
  out.marital_status = '배우자있음'; out.family_type = a < 45 ? '배우자,자녀와 거주' : '배우자와 거주';
  return out;
}
export function regionHouse(ht, sido, u, v) {
  const S = HOUSE_SIDO.서울, R = HOUSE_SIDO[sido], k = HOUSE_KINDS.indexOf(ht);
  if (!R || sido === '서울' || k < 0 || u < Math.min(1, R[k] / S[k])) return ht;
  const ex = R.map((r, i) => Math.max(0, r - S[i])), t = ex.reduce((a, b) => a + b, 0); if (!(t > 0)) return ht;
  let x = v * t; for (let i = 0; i < ex.length; i++) if ((x -= ex[i]) < 0) return HOUSE_KINDS[i];
  return HOUSE_KINDS[ex.findLastIndex(e => e > 0)];
}
// 지역 하나의 시민 묶음(이름 겹침 없음)
// The same local destinations, labels and hobby filters apply to every
// resident. Resolve once per pool, with no cache beyond this call.
function neighbourhood(reg, places, T) {
  const gu = reg.sigungu.split(' ')[0], near = places.filter(p => km(p, reg) <= 12);
  return {
    gu, district: `${reg.sido} ${gu}`, region: `${reg.sido} ${reg.sigungu}`,
    homes: HOME.map(t => fill(t, gu)), jobs: WORK.map(t => fill(t, gu)),
    park: `${gu} 동네 공원`, bus: `${gu} 버스 정류장`, farm: fill(FARM_WORK, gu),
    stops: near.filter(p => STOP_KINDS.has(p.kind)), sights: near.filter(p => SIGHT_KINDS.has(p.kind)),
    safe: safeHobbies(T.npk), row: T.dryBearings?.[reg.lat + ',' + reg.lon],
  };
}

export function regionPool(citizens, reg, places, T, hash, traitOf) {
  const used = new Set(), local = neighbourhood(reg, places, T);
  return citizens.map(n => regionalize(n, reg, places, T, hash, traitOf?.(n), used, undefined, local));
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
  // 날짜가 바뀌면 기존 시민의 일과만 고친다. 새 지역도 그 지역의 식별자와 집을 정한 뒤 같은 규칙을 쓴다.
  let applyDay;
  function updatePlans(update) {
    applyDay = update;
    for (const { pool } of pools.values()) pool.forEach(applyDay);
  }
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
    // Decide the day only after the resident has a local ID, workplace
    // and commute. Reuse the selection until the day or region changes.
    if (applyDay) e.pool.forEach(applyDay);
    api.onPool?.(e.pool);
    pools.set(key, e);
    while (pools.size > MAX) pools.delete(pools.keys().next().value);
    return e;
  }
  const find = u => { if (!String(u).startsWith('kr:')) return null; for (const e of pools.values()) { const n = e.pool.find(c => c.uuid === u); if (n) return n; } return null; };
  // Rebuild the original cast in its original order. Name collisions are
  // resolved in order, so recreating a single member can change their name.
  function restore(id, citizens, regions, places) {
    if (!id?.startsWith('kr:')) return;
    const reg = regions?.find(r => id.startsWith('kr:' + r.sido + ':' + r.sigungu + ':'));
    return reg && poolAt(reg, citizens, regions, places)?.pool.find(n => n.uuid === id);
  }
  // onPool(pool): set by the caller, called once for each pool made, for work that needs the network (npc/civic-work.js: real public workplaces)
  const api = { poolAt, find, restore, updatePlans, onPool: null, get size() { return pools.size; } };
  return api;
}
