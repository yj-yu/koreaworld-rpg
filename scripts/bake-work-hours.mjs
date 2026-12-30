// 전국 인구 표본(public/population-v1)의 하루 부호 clock.bin에 주말에 일하는 사람과 저녁, 밤에 일하는 사람, 아침에 산책하는 어르신을 적고, 통근 시간을 일터까지의 거리에 맞춘다. bake-population.py 다음에 돌린다.
//   node scripts/bake-work-hours.mjs [--check]
// 근로환경조사 2023: 토요일에 일하는 날이 한 달에 하루라도 있는 취업자 26.9 %, 일요일 10.7 %. 어느 토요일 하루에 일하는 사람은 그보다 적다.
// 한 사람이 토요일마다 일하는 것으로 두므로 몫은 이름 있는 시민과 같은 약 18 %에 맞춘다 (추정).
// 직업마다 다른 확률(SHARE)도 추정이다: 직업별 주말 근무 비율의 공표값은 찾지 못했다.
import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { decodeTile, shortWalk, commuteSlots, sundayWorker, WEEKEND, LATE, NIGHT } from '../public/npc/population-clock.js';
import { SEEKING } from '../public/lib/kr-occupation.js';
import { occOf } from '../public/lib/kr-wage.js';

const BY_NAME = [[/영업원|모집인|설계사|텔레마케터|온라인 쇼핑/, .06], [/경비원|보안|경호|구조대원|소방관|경찰관|교도관/, .5], [/간호|간병|보호사|돌봄|구급/, .35], [/버스 운전원|택시|기관사|철도운송|승무원|배달|택배|주차/, .4],
  [/주방 보조|패스트푸드|매장 정리|제빵사|검표|안내원|캐디|미용|이용사/, .5], [/보육|상담|산후조리/, .08], [/의사$|약사|수의사/, .3], [/집배원/, .15]];
const BY_GROUP = { 관리자: .06, 전문가: .04, 사무: .03, 서비스: .55, 판매: .55, 농림어업: .5, 기능원: .15, 장치조작: .14, 단순노무: .16 };
// 농부(토요일에도 밭에 나간다)와 가게, 음식점 사람이 제 수만큼 늘어난 뒤에도(192 ~ 194회차) 토요일에 일하는 사람이 18 %로 남게 모두 같은 비로 줄인다
const WEEKEND_FIT = .74;
export const weekendShare = job => WEEKEND_FIT * (BY_NAME.find(([re]) => re.test(job))?.[1] ?? BY_GROUP[occOf(job)] ?? .1);
// 평일 밤 10시~아침 6시에 일하는 취업자 14.2 % (통계청 생활시간조사 2024, 한국노동연구원 2026년 6월 분석): 장치조작 29.0 %, 서비스 24 %, 운수창고 36.2 %, 도소매와 음식숙박 21.7 %.
// [이름, 밤 10시 뒤에도 일할 확률, 그 가운데 밤새는 몫]. 직업 대분류의 두 값과 전체만 조사이고 나머지와 밤새는 몫은 추정이다.
const SHIFT_NAME = [[/경비원|보안|소방관|구조대원|경찰관|교도관/, .38, .7], [/^(?!.*사무).*(?:간호|간병|구급)/, .4, .55], [/화물차|지게차|택시|택배|하역|물품 이동/, .37, .5], [/버스 운전원|기관사|철도운송/, .36, .3], [/영업원|모집인|설계사|텔레마케터/, .04, 0],
  [/미용|이용사|돌봄|도우미|보호사|보육|안내원|커피/, .1, .3], [/의사$/, .15, .6], [/^가사|집배원|건물 청소원|주차/, .06, .5], [/군인|부사관|장교|병사/, .2, .8], [/교사|교수|강사|유치원/, .02, 0]];
const SHIFT_GROUP = { 관리자: .06, 전문가: .08, 사무: .06, 서비스: .265, 판매: .24, 농림어업: .03, 기능원: .09, 장치조작: .235, 단순노무: .13 };
const ALL_NIGHT = { 장치조작: .5, 기능원: .5, 단순노무: .5, 전문가: .3, 서비스: .1, 판매: .1 };
export const shiftShare = job => { const m = SHIFT_NAME.find(([re]) => re.test(job)), g = occOf(job); return m ? [m[1], m[2]] : [SHIFT_GROUP[g] ?? .1, ALL_NIGHT[g] ?? .1]; };
// 아침 산책을 하는 사람: 일하지 않는 65세 이상 가운데 이 몫. 70세 이상의 주 1회 이상 생활체육 참여율 59.5 %(2025년 국민생활체육조사)를 빌렸다.
// 그 운동이 아침 걷기인 것은 아니므로 추정이다. 근무가 없는 역할 0에 저녁조 부호를 적어 나타낸다(population-clock.js)
export const WALKERS = .595, WALK_AGE = 65;
// 농부(population-clock.js farm이 정한 재배원과 사육자)는 역할 2에 저녁조 부호를 적어 철마다 다른 하루를 산다
export const FARMER = /재배원|사육자/;
const unit = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

export function weekendCodes(meta, codes, load) {
  const N = meta.count, out = new Uint8Array(3 * N), seen = new Uint8Array(N), n = { work: 0, sat: 0, sun: 0, late: 0, night: 0, walk: 0, farm: 0, by: {} }, crews = new Map();
  const near = new Uint8Array(N);
  for (const key of meta.tiles) {
    const t = decodeTile(load(key), meta);
    for (let i = 0; i < t.id.length; i++) {
      const j = t.index[i], job = meta.job[t.job[i]];
      const foot = +shortWalk(t, i, meta.job);
      if (seen[j]) {
        if (near[j] !== foot) throw Error('Walk differs between home and destination ' + j);
        continue;
      }
      near[j] = foot;
      seen[j] = 1;
      const family = codes[N + j] & 63, own = codes[j] & 63, employed = t.work[i] && !SEEKING.test(job);
      const farms = employed && FARMER.test(job), weekend = employed && !farms && unit(t.id[i]) < weekendShare(job), role = farms ? 2 : weekend ? WEEKEND : employed ? 1 : t.school[i] ? 2 : 0;
      let v = own;
      // 평일 부호와 가족의 쉬는 날 부호가 일요일 근무 여부를 똑같이 말하게 한다
      if (weekend) while (sundayWorker(v) !== sundayWorker(family)) v = (v + 1) & 63;
      // 가족의 쉬는 날 부호는 그대로 두고, 농부의 평일 부호가 같은 요일에 쉬게 한다. 농사짓는 부부는 함께 쉰다
      if (farms) while (v % 7 !== family % 7) v = (v + 1) & 63;
      const [share, all] = shiftShare(job), u = unit(t.id[i] ^ 0x51f15e), age = t.sexage[i] & 127, level = !employed && t.school[i] ? age < 13 ? 0 : age < 16 ? 1 : 2 : -1, shift = level > 0 ? NIGHT : farms ? LATE : !employed || u >= share ? 0 : u < share * all ? NIGHT : LATE;
      const walks = !role && (t.sexage[i] & 127) >= WALK_AGE && unit(t.id[i] ^ 0x3a1c77) < WALKERS;
      out[2 * N + j] = walks ? LATE : shift;
      n.walk += walks;
      out[j] = (level === 2 ? 0 : role) * 64 + v; // 고등학생은 역할 0에 야간조 부호 (population-clock.js pupil)
      // 금요일 밤에 나간 사람은 토요일 아침에 돌아온다: 쉬는 날 부호에도 일하는 사람임을 남긴다
      out[N + j] = (farms ? 2 : weekend ? WEEKEND : shift && level < 0 ? 1 : 0) * 64 + family;
      if (employed && !farms) {
        const crew = [role, shift, +sundayWorker(v)].join();
        (crews.get(crew) || crews.set(crew, []).get(crew)).push({ j, v, id: t.id[i], km: Math.hypot(t.x[i] - t.dx[i], t.z[i] - t.dz[i]) });
      }
      if (employed) { const g = n.by[occOf(job)] ??= [0, 0]; g[0]++; g[1] += !!shift && !farms; n.late += shift === LATE && !farms; n.farm += farms; n.night += shift === NIGHT; n.work++; n.sat += weekend || farms; n.sun += farms ? family % 7 > 2 : weekend && sundayWorker(family); }
    }
  }
  // 먼 일터에 다니는 사람이 오래 걸리는 부호를 갖도록 같은 근무끼리 부호를 맞바꾼다. 부호의 수는 그대로라 출근 시각과 통근 시간의 분포는 변하지 않는다
  for (const crew of crews.values()) {
    crew.sort((a, b) => a.km - b.km || a.id - b.id);
    const length = crew.map(p => commuteSlots(p.v)).sort((a, b) => a - b), spare = new Map(), movers = [];
    crew.forEach((p, i) => { if (commuteSlots(p.v) === length[i]) return; const k = commuteSlots(p.v); (spare.get(k) || spare.set(k, []).get(k)).push(p.v); movers.push([p, length[i]]); });
    for (const [p, k] of movers) out[p.j] = (out[p.j] & 192) + spare.get(k).pop();
  }
  const walks = [Array(768).fill(0), Array(768).fill(0)];
  for (let j = 0; j < N; j++) if (near[j]) {
    for (let k = 0; k < 2; k++) walks[k][out[k * N + j] + 256 * out[2 * N + j]]++;
  }
  return { codes: out, n, walks };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../public/population-v1/', import.meta.url), file = new URL('clock.bin', dir);
  const load = k => { const b = gunzipSync(fs.readFileSync(new URL(k + '.bin', dir))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const old = new Uint8Array(load('clock')), meta = JSON.parse(Buffer.from(load('index')));
  const { codes, n, walks } = weekendCodes(meta, old, load);
  console.log(`weekend work: ${n.work} employed, Saturday ${(100 * n.sat / n.work).toFixed(1)} %, Sunday ${(100 * n.sun / n.work).toFixed(1)} %`);
  console.log(`after 22:00: ${(100 * (n.late + n.night) / n.work).toFixed(1)} % (all night ${(100 * n.night / n.work).toFixed(1)} %)`, Object.entries(n.by).map(([g, [a, b]]) => `${g} ${(100 * b / a).toFixed(1)}`).join(', '));
  console.log(`morning walkers: ${n.walk}, farmers: ${n.farm}`);
  const same = Buffer.from(old).equals(Buffer.from(codes));
  const sameWalks = JSON.stringify(meta.walks) === JSON.stringify(walks);
  if (process.argv.includes('--check')) process.exitCode = same && sameWalks ? 0 : 1;
  else {
    if (!same) fs.writeFileSync(file, gzipSync(codes, { level: 9 }));
    if (!sameWalks) fs.writeFileSync(new URL('index.bin', dir), gzipSync(JSON.stringify({ ...meta, walks }), { level: 9 }));
  }
}
