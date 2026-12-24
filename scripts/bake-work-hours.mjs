// 전국 인구 표본(public/population-v1)의 하루 부호 clock.bin에 주말에 일하는 사람과 저녁, 밤에 일하는 사람을 적는다. bake-population.py 다음에 돌린다.
//   node scripts/bake-work-hours.mjs [--check]
// 근로환경조사 2023: 토요일에 일하는 날이 한 달에 하루라도 있는 취업자 26.9 %, 일요일 10.7 %. 어느 토요일 하루에 일하는 사람은 그보다 적다.
// 한 사람이 토요일마다 일하는 것으로 두므로 몫은 이름 있는 시민과 같은 약 18 %에 맞춘다 (추정).
// 직업마다 다른 확률(SHARE)도 추정이다: 직업별 주말 근무 비율의 공표값은 찾지 못했다.
import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { decodeTile, earlyWorker, sundayWorker, WEEKEND, LATE, NIGHT } from '../public/npc/population-clock.js';
import { SEEKING } from '../public/lib/kr-occupation.js';
import { occOf } from '../public/lib/kr-wage.js';

const BY_NAME = [[/영업원|모집인|설계사|텔레마케터|온라인 쇼핑/, .06], [/경비원|보안|경호|구조대원|소방관|경찰관|교도관/, .5], [/간호|간병|보호사|돌봄|구급/, .35], [/버스 운전원|택시|기관사|철도운송|승무원|배달|택배|주차/, .4],
  [/주방 보조|패스트푸드|매장 정리|제빵사|검표|안내원|캐디|미용|이용사/, .5], [/보육|상담|산후조리/, .08], [/의사$|약사|수의사/, .3], [/집배원/, .15]];
const BY_GROUP = { 관리자: .06, 전문가: .04, 사무: .03, 서비스: .55, 판매: .55, 농림어업: .5, 기능원: .15, 장치조작: .14, 단순노무: .16 };
export const weekendShare = job => BY_NAME.find(([re]) => re.test(job))?.[1] ?? BY_GROUP[occOf(job)] ?? .1;
// 평일 밤 10시~아침 6시에 일하는 취업자 14.2 % (통계청 생활시간조사 2024, 한국노동연구원 2026년 6월 분석): 장치조작 29.0 %, 서비스 24 %, 운수창고 36.2 %, 도소매와 음식숙박 21.7 %.
// [이름, 밤 10시 뒤에도 일할 확률, 그 가운데 밤새는 몫]. 직업 대분류의 두 값과 전체만 조사이고 나머지와 밤새는 몫은 추정이다.
const SHIFT_NAME = [[/경비원|보안|소방관|구조대원|경찰관|교도관/, .38, .7], [/^(?!.*사무).*(?:간호|간병|구급)/, .4, .55], [/화물차|지게차|택시|택배|하역|물품 이동/, .37, .5], [/버스 운전원|기관사|철도운송/, .36, .3], [/영업원|모집인|설계사|텔레마케터/, .04, 0],
  [/미용|이용사|돌봄|도우미|보호사|보육|안내원|커피/, .1, .3], [/의사$/, .15, .6], [/^가사|집배원|건물 청소원|주차/, .06, .5], [/군인|부사관|장교|병사/, .2, .8], [/교사|교수|강사|유치원/, .02, 0]];
const SHIFT_GROUP = { 관리자: .06, 전문가: .08, 사무: .06, 서비스: .265, 판매: .24, 농림어업: .03, 기능원: .09, 장치조작: .235, 단순노무: .13 };
const ALL_NIGHT = { 장치조작: .5, 기능원: .5, 단순노무: .5, 전문가: .3, 서비스: .1, 판매: .1 };
export const shiftShare = job => { const m = SHIFT_NAME.find(([re]) => re.test(job)), g = occOf(job); return m ? [m[1], m[2]] : [SHIFT_GROUP[g] ?? .1, ALL_NIGHT[g] ?? .1]; };
const unit = n => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

export function weekendCodes(meta, codes, load) {
  const N = meta.count, out = new Uint8Array(3 * N), seen = new Uint8Array(N), n = { work: 0, sat: 0, sun: 0, late: 0, night: 0, by: {} };
  for (const key of meta.tiles) {
    const t = decodeTile(load(key));
    for (let i = 0; i < t.id.length; i++) {
      const j = t.index[i], job = meta.job[t.job[i]];
      if (seen[j]) continue;
      seen[j] = 1;
      const family = codes[N + j] & 63, own = codes[j] & 63, employed = t.work[i] && !SEEKING.test(job);
      const weekend = employed && unit(t.id[i]) < weekendShare(job), role = weekend ? WEEKEND : employed ? 1 : t.school[i] ? 2 : 0;
      let v = own;
      // 평일 부호와 가족의 쉬는 날 부호가 일요일 근무 여부를 똑같이 말하게 하고, 이른 출근 여부는 지킨다
      if (weekend) while (sundayWorker(v) !== sundayWorker(family) || earlyWorker(v) !== earlyWorker(own)) v = (v + 1) & 63;
      const [share, all] = shiftShare(job), u = unit(t.id[i] ^ 0x51f15e), shift = !employed || u >= share ? 0 : u < share * all ? NIGHT : LATE;
      out[2 * N + j] = shift;
      out[j] = role * 64 + v;
      // 금요일 밤에 나간 사람은 토요일 아침에 돌아온다: 쉬는 날 부호에도 일하는 사람임을 남긴다
      out[N + j] = (weekend ? WEEKEND : shift ? 1 : 0) * 64 + family;
      if (employed) { const g = n.by[occOf(job)] ??= [0, 0]; g[0]++; g[1] += !!shift; n.late += shift === LATE; n.night += shift === NIGHT; n.work++; n.sat += weekend; n.sun += weekend && sundayWorker(family); }
    }
  }
  return { codes: out, n };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../public/population-v1/', import.meta.url), file = new URL('clock.bin', dir);
  const load = k => { const b = gunzipSync(fs.readFileSync(new URL(k + '.bin', dir))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const old = new Uint8Array(load('clock')), { codes, n } = weekendCodes(JSON.parse(Buffer.from(load('index'))), old, load);
  console.log(`weekend work: ${n.work} employed, Saturday ${(100 * n.sat / n.work).toFixed(1)} %, Sunday ${(100 * n.sun / n.work).toFixed(1)} %`);
  console.log(`after 22:00: ${(100 * (n.late + n.night) / n.work).toFixed(1)} % (all night ${(100 * n.night / n.work).toFixed(1)} %)`, Object.entries(n.by).map(([g, [a, b]]) => `${g} ${(100 * b / a).toFixed(1)}`).join(', '));
  if (process.argv.includes('--check')) process.exitCode = Buffer.compare(Buffer.from(old), Buffer.from(codes)) ? 1 : 0;
  else fs.writeFileSync(file, gzipSync(codes, { level: 9 }));
}
