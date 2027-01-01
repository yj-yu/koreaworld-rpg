// KO-Personas-Full-51M 기반 경량 전국 시민 샘플러 (DOM 없음, node 시험 가능, 번들 밖 모듈).
// public/data/npc/ko-personas-tables.json (5,121만 명 전수 통계에서 추출한 < 25 KB 표)을 써서
// 17개 시도별 성별 x 직업(KSCO-7), 산업(KSIC-16), 경제활동참가율(LFP), 취미 32종, 경어체, 날씨 대피 탄력성을 결정적으로 뽑는다.

const PROV_NORM = {
  서울특별시: '서울', 서울: '서울',
  부산광역시: '부산', 부산: '부산',
  대구광역시: '대구', 대구: '대구',
  인천광역시: '인천', 인천: '인천',
  광주광역시: '광주', 광주: '광주',
  대전광역시: '대전', 대전: '대전',
  울산광역시: '울산', 울산: '울산',
  세종특별자치시: '세종', 세종: '세종',
  경기도: '경기', 경기: '경기',
  강원특별자치도: '강원', 강원도: '강원', 강원: '강원',
  충청북도: '충북', 충북: '충북',
  충청남도: '충남', 충남: '충남',
  전북특별자치도: '전북', 전라북도: '전북', 전북: '전북',
  전라남도: '전남', 전남: '전남',
  경상북도: '경북', 경북: '경북',
  경상남도: '경남', 경남: '경남',
  제주특별자치도: '제주', 제주도: '제주', 제주: '제주',
};

export function normProvince(sido) {
  if (!sido) return '서울';
  const s = String(sido).trim().split(/[\s-]/)[0];
  return PROV_NORM[s] || PROV_NORM[s.slice(0, 2)] || '서울';
}

function hash32(x) {
  let h = (x | 0) + 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

const u01 = (seed, salt) => (hash32(seed ^ Math.imul(salt + 1, 0x27d4eb2f)) & 0xffffff) / 0x1000000;

export function pickWeighted(weights, u) {
  let total = 0;
  for (let i = 0; i < weights.length; i++) total += weights[i];
  if (!(total > 0)) return 0;
  let r = Math.min(0.9999999, Math.max(0, u)) * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

// 시도별 농림어업 일자리 몫: 원본 표(kscoSido)의 농림어업 직업 몫은 시도마다 거의 같아(서울 5.7 %, 전남 5.8 %) 실제와 다르다.
//   2025 상반기 지역별고용조사(국가데이터처, 취업자의 산업 및 직업별 특성) 산업중분류 농업 구성비로 맞춘다: 강원 10.8, 충북 11.9, 충남 11.4,
//   전북 14.4, 전남 17.0, 경북 18.4, 경남 9.5, 제주 10.1 %. 표에 없는 아홉 시도는 전국 농업 1,357천 명에서 여덟 곳 합 1,159천 명을 뺀 198천 명을
//   그 시도 취업자 20,052천 명에 고르게 나눈 1.0 %(추정). 임업, 어업을 더한 대분류(전국 4.9 %)는 농업(4.7 %) 비로 늘림(추정)
export const AGRI_SIDO = { 서울: 1, 부산: 1, 대구: 1, 인천: 1, 광주: 1, 대전: 1, 울산: 1, 세종: 1, 경기: 1, 강원: 10.8, 충북: 11.9, 충남: 11.4, 전북: 14.4, 전남: 17, 경북: 18.4, 경남: 9.5, 제주: 10.1 };
export const AGRI_IDX = 5, AGRI_ALL = 4.9 / 4.7, AGRI_TAB = .051; /* 원본 표 전국 농림어업 직업 몫(남녀 평균) */
// 성별 몫 비(원본 표 남 .058, 여 .044)는 그대로 두고 시도 몫 t로 농림어업 무게를 바꾼다: 다른 직업 무게 합이 1 - w일 때 w' = t (1 - w) / (1 - t)
//   nat: 그 행 농림어업 몫이 전국 평균일 때의 값(원본 표 AGRI_TAB, 65세 이상 행은 전 연령 전국 4.9 %여서 시도 비만 곱함)
export function agriWeights(row, prov, nat = AGRI_TAB) {
  const w = row?.[AGRI_IDX], a = AGRI_SIDO[prov]; if (!(w > 0) || !a) return row;
  const tot = row.reduce((x, y) => x + y, 0), t = Math.min(.6, a / 100 * AGRI_ALL * (w / tot) / nat), out = row.slice();
  out[AGRI_IDX] = t * (tot - w) / (1 - t); return out;
}

// 65세 이상 취업자 직업: 원본 표는 나이와 상관없이 같은 직업 몫이라 은퇴 뒤 일하는 노인이 사무직, 전문가로도 많이 나왔다.
//   2023 노인실태조사(보건복지부 2024-10-16) 일하는 노인 직종: 단순 노무 33.0, 농림어업 숙련 20.3, 서비스 14.4, 판매 12.5 %.
//   나머지 19.8 %는 원본 표(시도, 성별) 비율대로 나눈다(추정). 그 위에 시도 농업 비(agriWeights, 전국 4.9 % 기준, 0.6 상한)를 곱한다
export const OLD_JOB_AGE = 65, OLD_JOBS = { 단순노무: 33, 농림어업: 20.3, 서비스: 14.4, 판매: 12.5 };
export function oldWeights(row, names) {
  const fx = names.map(k => OLD_JOBS[k]), rest = 100 - fx.reduce((x, v) => x + (v || 0), 0), oth = row.reduce((x, w, i) => x + (fx[i] == null ? w : 0), 0);
  return row.map((w, i) => (fx[i] != null ? fx[i] : oth > 0 ? rest * w / oth : 0) / 100);
}

function ageBandIdx(age, bands) {
  for (let i = 0; i < bands.length; i++) {
    if (age >= bands[i][0] && age <= bands[i][1]) return i;
  }
  return bands.length - 1;
}

/**
 * 결정적 KO-Personas 표본 추출.
 * @param {object} tables - public/data/npc/ko-personas-tables.json
 * @param {{ sido?: string, sex?: string|number, age?: number, seed?: number, employed?: boolean }} opt
 */
export function sampleKoPersona(tables, opt = {}) {
  if (!tables || !tables.provinces) return null;
  const prov = normProvince(opt.sido);
  const pIdx = Math.max(0, tables.provinces.indexOf(prov));
  const sx = opt.sex === '여자' || opt.sex === 'f' || opt.sex === 1 ? 1 : 0;
  const age = Number.isFinite(opt.age) ? opt.age : 35;
  const seed = (opt.seed ?? 0) >>> 0;
  const ag = age < 35 ? 0 : age < 55 ? 1 : 2;
  const band = ageBandIdx(Math.max(19, age), tables.ageBands || [[19, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 120]]);

  const lfpRate = tables.lfp?.[sx]?.[band] ?? 0.65;
  const employed = opt.employed != null ? !!opt.employed : (age >= 19 && u01(seed, 1) < lfpRate);

  let ksco = '비취업';
  let ksic = '';
  let ksicCode = '';
  let occupation = age < 19 ? '학생' : age >= 65 ? '은퇴' : '가사';
  if (employed) {
    const old = age >= OLD_JOB_AGE, row = tables.kscoSido[pIdx][sx];
    const k7 = pickWeighted(old ? agriWeights(oldWeights(row, tables.ksco), prov, AGRI_ALL * .047) : agriWeights(row, prov), u01(seed, 2));
    // 농림어업 직업은 농림어업이 든 업종(기반산업)으로 (원본 표는 업종과 직업을 따로 뽑아 '교육 농림어업' 같은 짝이 나왔다)
    const ks = tables.ksco[k7] === '농림어업' && tables.ksic.includes('기반산업') ? tables.ksic.indexOf('기반산업') : pickWeighted(tables.ksicSido[pIdx], u01(seed, 3));
    ksco = tables.ksco[k7] || '사무';
    ksic = tables.ksic[ks] || '서비스';
    ksicCode = tables.ksicCode?.[ks] || '';
    occupation = `${ksic} ${ksco}`;
  }

  const hWeights = tables.hobbyAge?.[ag] || [];
  const h1 = pickWeighted(hWeights, u01(seed, 4));
  let h2 = pickWeighted(hWeights, u01(seed, 5));
  if (h2 === h1 && hWeights.length > 1) h2 = (h1 + 1 + (hash32(seed + 7) % (hWeights.length - 1))) % hWeights.length;
  const hobbies = tables.hobbies ? [tables.hobbies[h1], tables.hobbies[h2]].filter(Boolean) : [];

  const regIdx = pickWeighted(tables.registerAge?.[ag] || [0.1, 0.7, 0.15, 0.05], u01(seed, 6));
  const register = tables.registers?.[regIdx] || '해요체';

  const wBase = tables.weatherElastAge?.[ag] ?? 0.55;
  const mBase = tables.mpcAge?.[ag] ?? 0.65;
  const wJitter = (u01(seed, 7) - 0.5) * 0.24;
  const mJitter = (u01(seed, 8) - 0.5) * 0.18;

  return {
    sido: prov,
    sex: sx,
    employed,
    ksco,
    ksic,
    ksicCode,
    occupation,
    hobbies,
    register,
    weatherElast: +Math.min(0.95, Math.max(0.15, wBase + wJitter)).toFixed(3),
    mpc: +Math.min(0.95, Math.max(0.25, mBase + mJitter)).toFixed(3),
  };
}
