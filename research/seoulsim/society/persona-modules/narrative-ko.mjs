// Selective Korean prose composer and on-demand prompt/interview materializer.
// Implements Nemotron-Personas-Korea style natural Korean prose (3 essential facets only:
// persona, professional, dailyCivic) plus zero-disk-cost synthesizeInterview() and
// buildPersonaPrompt() materializers.
//
// Pure Node.js 22 ESM, zero external dependencies, zero banned punctuation (U+2013/U+2014/U+00B7),
// UTF-16 surrogate safe, hostile-Proxy safe.

import { hashStr } from '../../../../public/npc/psyche.js';

export const PROMPT_STYLES = Object.freeze(['compact', 'nemotron', 'simile']);

export const INTERVIEW_QUESTIONS = Object.freeze([
  Object.freeze(['life', '삶의 이야기']),
  Object.freeze(['housing', '주거와 주거비']),
  Object.freeze(['household', '가구와 돌봄']),
  Object.freeze(['commute', '출퇴근과 일과']),
  Object.freeze(['work', '일과 소득']),
  Object.freeze(['social', '관계와 외로움']),
  Object.freeze(['values', '핵심 가치']),
  Object.freeze(['trust', '이웃 신뢰']),
  Object.freeze(['outlook', '물가와 전망']),
  Object.freeze(['wish', '동네 바람']),
]);

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f\ufeff]/g;

const TENURE_KO = Object.freeze(Object.assign(Object.create(null), {
  owner: '자가',
  jeonse: '전세',
  wolse: '월세',
  family: '가족 거주',
}));

const INCOME_TIER_KO = Object.freeze(Object.assign(Object.create(null), {
  low: '저소득',
  mid_low: '중하위 소득',
  mid: '중위 소득',
  mid_high: '중상위 소득',
  high: '고소득',
}));

const HOUSEHOLD_KO = Object.freeze(Object.assign(Object.create(null), {
  single_youth: '1인 청년 가구',
  dual_income: '맞벌이 가구',
  single_earner_family: '외벌이 가구',
  single_senior: '1인 어르신 가구',
  multi_gen: '다세대 가구',
  student_jobseeker: '학업 구직 가구',
}));

const DIGIT_BATCHIM = Object.freeze(Object.assign(Object.create(null), {
  '0': 1, // 영
  '1': 8, // 일 (ㄹ)
  '2': 0, // 이
  '3': 1, // 삼
  '4': 0, // 사
  '5': 0, // 오
  '6': 1, // 육
  '7': 8, // 칠 (ㄹ)
  '8': 8, // 팔 (ㄹ)
  '9': 0, // 구
}));

export function sliceUtf16Safe(str, maxLen) {
  let s;
  try {
    s = String(str ?? '');
  } catch {
    throw new TypeError('hostile string coercion in sliceUtf16Safe');
  }
  if (!Number.isFinite(maxLen) || maxLen <= 0) return '';
  if (s.length <= maxLen) return s;
  let end = Math.floor(maxLen);
  if (end > 0) {
    const code = s.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  }
  return s.slice(0, Math.max(0, end));
}

export function scrubNarrativeText(raw, maxLen = 260) {
  let out;
  try {
    out = String(raw ?? '');
  } catch {
    throw new TypeError('hostile string coercion in scrubNarrativeText');
  }
  if (typeof out.toWellFormed === 'function') out = out.toWellFormed();
  out = out.replace(BANNED_PUNCT_RE, ',').replace(CONTROL_CHAR_RE, ' ').replace(/\s+/g, ' ').trim();
  if (out.length <= maxLen) return out;
  return sliceUtf16Safe(out, maxLen).trim();
}

function fitSentenceCap(raw, maxLen) {
  const cleaned = scrubNarrativeText(raw, maxLen + 64);
  if (cleaned.length <= maxLen) return cleaned;
  // Trim at word boundary leaving room for trailing period
  const budget = Math.max(1, maxLen - 1);
  let cut = sliceUtf16Safe(cleaned, budget);
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace > budget * 0.65) {
    cut = cut.slice(0, lastSpace);
  }
  cut = cut.replace(/[,.\s]+$/, '');
  return `${cut}.`;
}

function lastJongseong(word) {
  let s;
  try {
    s = String(word ?? '').trim().replace(/[)'"\]}.,!?]+$/, '');
  } catch {
    throw new TypeError('hostile string coercion in lastJongseong');
  }
  if (!s) return 0;
  const ch = s[s.length - 1];
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28;
  }
  if (Object.hasOwn(DIGIT_BATCHIM, ch)) {
    return DIGIT_BATCHIM[ch];
  }
  return 0;
}

export function josaOnly(word, pair = '은/는') {
  const jong = lastJongseong(word);
  const hasBatchim = jong !== 0;
  switch (pair) {
    case '은/는': return hasBatchim ? '은' : '는';
    case '이/가': return hasBatchim ? '이' : '가';
    case '을/를': return hasBatchim ? '을' : '를';
    case '와/과': return hasBatchim ? '과' : '와';
    case '과/와': return hasBatchim ? '과' : '와';
    case '으로/로': return (jong === 0 || jong === 8) ? '로' : '으로';
    case '로/으로': return (jong === 0 || jong === 8) ? '로' : '으로';
    case '으로서/로서':
    case '로서/으로서': return (jong === 0 || jong === 8) ? '로서' : '으로서';
    case '이나/나': return hasBatchim ? '이나' : '나';
    case '이랑/랑': return hasBatchim ? '이랑' : '랑';
    default: {
      const parts = String(pair).split('/');
      if (parts.length === 2) return hasBatchim ? parts[0] : parts[1];
      return '';
    }
  }
}

export function josa(word, pair = '은/는') {
  let w;
  try {
    w = String(word ?? '').trim();
  } catch {
    throw new TypeError('hostile string coercion in josa');
  }
  if (!w) return '';
  return w + josaOnly(w, pair);
}

function safeReadPersona(raw) {
  if (raw === null || typeof raw !== 'object') {
    throw new TypeError('persona must be a non-null object');
  }
  const readField = (obj, key, fallback) => {
    try {
      if (!obj || typeof obj !== 'object') return fallback;
      const v = obj[key];
      return v === undefined ? fallback : v;
    } catch {
      throw new TypeError(`hostile persona property access at ${key}`);
    }
  };
  const safeNum = (v, fallback) => {
    let n;
    try {
      n = Number(v);
    } catch {
      throw new TypeError('hostile numeric coercion on persona');
    }
    return Number.isFinite(n) ? n : fallback;
  };

  const id = scrubNarrativeText(readField(raw, 'id', 'kr-p-000'), 80) || 'kr-p-000';
  const name = scrubNarrativeText(readField(raw, 'name', '시민'), 40) || '시민';
  const rawAge = safeNum(readField(raw, 'age', 35), 35);
  const age = Math.max(18, Math.min(110, Math.round(rawAge)));
  const rawBy = safeNum(readField(raw, 'birthYear', 2026 - age), 2026 - age);
  const birthYear = Math.round(rawBy);
  const rawSex = readField(raw, 'sex', '남성');
  const sex = (rawSex === '여성' || rawSex === '여' || rawSex === 'F' || rawSex === 'female') ? '여성' : '남성';
  const sido = scrubNarrativeText(readField(raw, 'sido', '서울'), 20) || '서울';
  const rawGu = readField(raw, 'gu', null);
  const gu = typeof rawGu === 'string' && rawGu.trim() ? scrubNarrativeText(rawGu, 24) : null;
  const sigunguType = scrubNarrativeText(readField(raw, 'sigunguType', 'city_si'), 24) || 'city_si';
  const maritalStatus = scrubNarrativeText(readField(raw, 'maritalStatus', '미혼'), 12) || '미혼';
  const educationLevel = scrubNarrativeText(readField(raw, 'educationLevel', '대졸'), 16) || '대졸';
  const employed = Boolean(readField(raw, 'employed', true));
  const employmentStatus = scrubNarrativeText(readField(raw, 'employmentStatus', employed ? 'employed' : 'jobseeker'), 24);
  const job = scrubNarrativeText(readField(raw, 'job', employed ? '직장인' : '구직자'), 32) || '직장인';
  const rawKsco = readField(raw, 'ksco', null);
  const ksco = typeof rawKsco === 'string' && rawKsco.trim() ? scrubNarrativeText(rawKsco, 24) : null;
  const rawKsic = readField(raw, 'ksic', null);
  const ksic = typeof rawKsic === 'string' && rawKsic.trim() ? scrubNarrativeText(rawKsic, 24) : null;
  const rawKsicCode = readField(raw, 'ksicCode', null);
  const ksicCode = typeof rawKsicCode === 'string' && rawKsicCode.trim() ? scrubNarrativeText(rawKsicCode, 16) : null;
  const incomeTier = scrubNarrativeText(readField(raw, 'incomeTier', 'mid'), 16) || 'mid';
  const rawInc = safeNum(readField(raw, 'incManKrw', 400), 400);
  const incManKrw = Math.max(0, Math.round(rawInc));
  const householdType = scrubNarrativeText(readField(raw, 'householdType', 'single_youth'), 28) || 'single_youth';
  const rawFz = safeNum(readField(raw, 'fz', 1), 1);
  const fz = Math.max(1, Math.min(10, Math.round(rawFz)));
  const housingType = scrubNarrativeText(readField(raw, 'housingType', '아파트'), 20) || '아파트';
  const housingTenure = scrubNarrativeText(readField(raw, 'housingTenure', 'wolse'), 16) || 'wolse';
  const rawDsr = safeNum(readField(raw, 'dsrRatio', 0.15), 0.15);
  const dsrRatio = Math.max(0, Math.min(1, rawDsr));
  const rawWorkH = safeNum(readField(raw, 'workH', employed ? 40 : 0), 0);
  const workH = Math.max(0, Math.min(80, Math.round(rawWorkH)));
  const rawCommH = safeNum(readField(raw, 'commH', employed ? 0.8 : 0), 0);
  const commH = Math.max(0, Math.min(5, Math.round(rawCommH * 100) / 100));
  const speechRegister = scrubNarrativeText(readField(raw, 'speechRegister', '해요체'), 16) || '해요체';

  const readStringArray = (arrVal, fallbackArr) => {
    try {
      if (!Array.isArray(arrVal)) return fallbackArr.slice();
      const len = arrVal.length;
      const out = [];
      for (let i = 0; i < len && out.length < 6; i++) {
        if (!Object.hasOwn(arrVal, i)) continue;
        const item = scrubNarrativeText(arrVal[i], 32);
        if (item) out.push(item);
      }
      return out.length > 0 ? out : fallbackArr.slice();
    } catch {
      throw new TypeError('hostile array access on persona');
    }
  };

  const hobbies = readStringArray(readField(raw, 'hobbies', null), ['독서', '산책']);
  const skills = readStringArray(readField(raw, 'skills', null), ['생활 계획 관리', '이웃 소통']);
  const careerGoal = scrubNarrativeText(readField(raw, 'careerGoal', '안정된 일상 유지'), 48) || '안정된 일상 유지';

  const rawPsy = readField(raw, 'psyche', null);
  let psyche = {
    b5: { O: 0, C: 0, E: 0, A: 0, N: 0 },
    jeong: 52,
    nunchi: 50,
    lifeSat: 6.4,
    lonely: false,
    stress: false,
    iso: false,
    trust: true,
    stressSource: 'none',
  };
  if (rawPsy && typeof rawPsy === 'object') {
    const rawB5 = readField(rawPsy, 'b5', null);
    psyche = {
      b5: {
        O: safeNum(readField(rawB5, 'O', 0), 0),
        C: safeNum(readField(rawB5, 'C', 0), 0),
        E: safeNum(readField(rawB5, 'E', 0), 0),
        A: safeNum(readField(rawB5, 'A', 0), 0),
        N: safeNum(readField(rawB5, 'N', 0), 0),
      },
      jeong: Math.round(safeNum(readField(rawPsy, 'jeong', 52), 52)),
      nunchi: Math.round(safeNum(readField(rawPsy, 'nunchi', 50), 50)),
      lifeSat: safeNum(readField(rawPsy, 'lifeSat', 6.4), 6.4),
      lonely: Boolean(readField(rawPsy, 'lonely', false)),
      stress: Boolean(readField(rawPsy, 'stress', false)),
      iso: Boolean(readField(rawPsy, 'iso', false)),
      trust: Boolean(readField(rawPsy, 'trust', true)),
      stressSource: scrubNarrativeText(readField(rawPsy, 'stressSource', 'none'), 24) || 'none',
    };
  }

  const rawBr = readField(raw, 'boundedRationality', null);
  const boundedRationality = rawBr && typeof rawBr === 'object'
    ? {
        lossAversionLambda: safeNum(readField(rawBr, 'lossAversionLambda', 2.15), 2.15),
        statusQuoBias: safeNum(readField(rawBr, 'statusQuoBias', 0.48), 0.48),
        decoySensitivity: safeNum(readField(rawBr, 'decoySensitivity', 0.44), 0.44),
        presentBiasBeta: safeNum(readField(rawBr, 'presentBiasBeta', 0.80), 0.80),
        longRunDiscountDelta: safeNum(readField(rawBr, 'longRunDiscountDelta', 0.94), 0.94),
        priceElasticity: safeNum(readField(rawBr, 'priceElasticity', -1.05), -1.05),
        socialDesirabilityBias: safeNum(readField(rawBr, 'socialDesirabilityBias', 0.34), 0.34),
      }
    : {
        lossAversionLambda: 2.15,
        statusQuoBias: 0.48,
        decoySensitivity: 0.44,
        presentBiasBeta: 0.80,
        longRunDiscountDelta: 0.94,
        priceElasticity: -1.05,
        socialDesirabilityBias: 0.34,
      };

  const rawDig = readField(raw, 'digitalAdoption', null);
  const digitalAdoption = rawDig && typeof rawDig === 'object'
    ? {
        genAi2024: Boolean(readField(rawDig, 'genAi2024', false)),
        genAi2025: Boolean(readField(rawDig, 'genAi2025', false)),
        shortForm2024: Boolean(readField(rawDig, 'shortForm2024', true)),
        shortForm2025: Boolean(readField(rawDig, 'shortForm2025', true)),
      }
    : { genAi2024: false, genAi2025: false, shortForm2024: true, shortForm2025: true };

  const rawBh = readField(raw, 'behavioralHistory', null);
  const behavioralHistory = [];
  let bhIsArray = false;
  try {
    bhIsArray = Array.isArray(rawBh);
  } catch {
    throw new TypeError('hostile behavioralHistory access on persona');
  }
  if (bhIsArray) {
    let bhLen;
    try {
      bhLen = rawBh.length;
    } catch {
      throw new TypeError('hostile behavioralHistory length on persona');
    }
    for (let i = 0; i < bhLen && i < 12; i++) {
      let hasIdx;
      let ev;
      try {
        hasIdx = Object.hasOwn(rawBh, i);
        if (hasIdx) ev = rawBh[i];
      } catch {
        throw new TypeError(`hostile behavioralHistory[${i}] access on persona`);
      }
      if (!hasIdx || !ev || typeof ev !== 'object') continue;
      behavioralHistory.push({
        t: safeNum(readField(ev, 't', 0), 0),
        domain: scrubNarrativeText(readField(ev, 'domain', 'spending'), 20),
        action: scrubNarrativeText(readField(ev, 'action', 'maintain_budget'), 32),
        outcome: safeNum(readField(ev, 'outcome', 0), 0),
        magnitude: safeNum(readField(ev, 'magnitude', 0.5), 0.5),
      });
    }
  }

  return {
    id, name, age, birthYear, sex, sido, gu, sigunguType,
    maritalStatus, educationLevel, employed, employmentStatus, job, ksco, ksic, ksicCode,
    incomeTier, incManKrw, householdType, fz, housingType, housingTenure, dsrRatio,
    workH, commH, speechRegister, hobbies, skills, careerGoal,
    psyche, boundedRationality, digitalAdoption, behavioralHistory,
  };
}

function dominantTemperamentClause(psyche, variant) {
  const { O, C, E, A, N } = psyche.b5;
  const traits = [
    ['O', O],
    ['C', C],
    ['E', E],
    ['A', A],
    ['N', N],
  ];
  traits.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const [topKey, topVal] = traits[0];
  const high = topVal >= 0;

  if (topKey === 'O') {
    return high
      ? (variant % 2 === 0 ? '새 변화에 호기심이 많고' : '낯선 경험도 열린 마음으로 받아들이며')
      : (variant % 2 === 0 ? '익숙한 생활 질서를 중시하고' : '검증된 방식을 차분히 지키는 편이며');
  }
  if (topKey === 'C') {
    return high
      ? (variant % 2 === 0 ? '일정을 꼼꼼히 챙기는 성격이며' : '계획을 세워 차근차근 실행하고')
      : (variant % 2 === 0 ? '격식에 매이지 않고 유연하게 움직이며' : '상황에 맞춰 자유롭게 하루를 보내며');
  }
  if (topKey === 'E') {
    return high
      ? (variant % 2 === 0 ? '사람들과 어울리며 활력을 얻고' : '먼저 말을 건네는 밝은 기질이며')
      : (variant % 2 === 0 ? '조용한 혼자만의 시간을 아끼고' : '과묵하지만 속정이 깊은 편이며');
  }
  if (topKey === 'A') {
    return high
      ? (variant % 2 === 0 ? '주변 사정을 세심히 배려하고' : '상대 입장을 먼저 헤아리는 편이며')
      : (variant % 2 === 0 ? '자기 기준이 분명하고 솔직하며' : '핵심만 또렷하게 판단하는 편이며');
  }
  return high
    ? (variant % 2 === 0 ? '작은 변화에도 민감해 미리 대비하고' : '걱정이 앞설 때도 신중히 점검하며')
    : (variant % 2 === 0 ? '큰일에도 쉽게 흔들리지 않고' : '무던하고 차분한 태도를 유지하며');
}

function placePhrase(p) {
  if (p.gu) return `서울 ${p.gu}`;
  if (p.sigunguType === 'county_gun') return `${p.sido} 군 지역`;
  if (p.sigunguType === 'special_city') return '세종 도심';
  return p.sido;
}

function housingPhrase(p) {
  const ten = Object.hasOwn(TENURE_KO, p.housingTenure) ? TENURE_KO[p.housingTenure] : '월세';
  if (p.housingTenure === 'family') {
    return p.age <= 32 ? `부모님 댁 ${p.housingType}` : `가족 명의 ${p.housingType}`;
  }
  return `${ten} ${p.housingType}`;
}

function livingPhrase(p) {
  if (p.fz === 1) {
    return p.age >= 60 ? '혼자 지내는' : '혼자 사는';
  }
  if (p.householdType === 'student_jobseeker') return `${p.fz}인 가족과 함께 사는`;
  if (p.householdType === 'dual_income') return `${p.fz}인 맞벌이 가구를 꾸린`;
  if (p.householdType === 'multi_gen') return `${p.fz}인 다세대 가족과 사는`;
  return `${p.fz}인 가구를 꾸린`;
}

function shortEducationPhrase(edu) {
  if (edu === '중졸이하') return '중등 학력';
  if (edu === '고졸') return '고졸';
  if (edu === '전문대졸') return '전문대 출신';
  if (edu === '대학원') return '대학원 출신';
  return '대졸';
}

const INFO_HOBBIES = new Set(['부동산관심', '주식투자', '자격증', '어학공부', '육아커뮤니티']);
const ACTIVE_HOBBIES = new Set(['등산', '러닝', '헬스', '골프', '축구', '요가', '자전거', '수영', '캠핑', '낚시']);

function hobbyClause(h0, h1, variant) {
  const idx = variant >>> 0;
  if (INFO_HOBBIES.has(h0)) {
    if (INFO_HOBBIES.has(h1)) {
      const opts = [
        `평소 ${josa(h0, '와/과')} ${h1} 흐름을 꾸준히 살핀다.`,
        `틈날 때마다 ${josa(h0, '와/과')} ${h1} 정보를 챙기며 계획을 세운다.`,
      ];
      return opts[idx % opts.length];
    }
    const opts = [
      `틈날 때마다 ${h0} 소식을 챙기며 일상을 설계한다.`,
      `평소 ${h0} 흐름을 살피고 ${josa(h1, '으로/로')} 숨을 돌린다.`,
      `여가에는 ${h0} 정보를 읽고 ${josa(h1, '을/를')} 가까이한다.`,
    ];
    return opts[idx % opts.length];
  }
  if (ACTIVE_HOBBIES.has(h0)) {
    const opts = INFO_HOBBIES.has(h1)
      ? [
          `주말이면 ${josa(h0, '으로/로')} 몸을 풀며 체력을 챙긴다.`,
          `쉬는 날에는 ${josa(h0, '을/를')} 즐기고 ${h1} 정보도 챙긴다.`,
          `틈날 때마다 ${josa(h0, '을/를')} 꾸준히 하며 일상의 리듬을 지킨다.`,
        ]
      : [
          `주말이면 ${josa(h0, '으로/로')} 몸을 풀며 체력을 챙긴다.`,
          `쉬는 날에는 ${josa(h0, '와/과')} ${josa(h1, '을/를')} 즐기며 활력을 얻는다.`,
          `틈날 때마다 ${josa(h0, '을/를')} 꾸준히 하며 일상의 리듬을 지킨다.`,
        ];
    return opts[idx % opts.length];
  }
  const opts = INFO_HOBBIES.has(h1)
    ? [
        `주말이면 ${josa(h0, '으로/로')} 일상의 숨을 고른다.`,
        `쉬는 날에는 ${josa(h0, '을/를')} 즐기고 ${h1} 소식도 살핀다.`,
        `평소 ${josa(h0, '을/를')} 가까이하며 소소한 활력을 찾는다.`,
        `한가한 저녁이면 ${josa(h0, '으로/로')} 하루를 차분히 정리한다.`,
      ]
    : [
        `주말이면 ${josa(h0, '으로/로')} 일상의 숨을 고른다.`,
        `쉬는 날에는 ${josa(h0, '와/과')} ${josa(h1, '을/를')} 즐긴다.`,
        `평소 ${josa(h0, '을/를')} 가까이하며 소소한 활력을 찾는다.`,
        `한가한 저녁이면 ${josa(h0, '으로/로')} 하루를 차분히 정리한다.`,
      ];
  return opts[idx % opts.length];
}

export function composeKoreanNarratives(rawPersona, opts = {}) {
  const p = safeReadPersona(rawPersona);
  const seedKey = `${p.id}:${p.name}:${p.birthYear}:${p.age}`;
  const v1 = hashStr(seedKey + ':n1');
  const v2 = hashStr(seedKey + ':n2');
  const v3 = hashStr(seedKey + ':n3');
  const v4 = hashStr(seedKey + ':n4');
  const hVariant = ((v4 ^ (v4 >>> 16)) >>> 0);

  const place = placePhrase(p);
  const house = housingPhrase(p);
  const living = livingPhrase(p);
  const edu = shortEducationPhrase(p.educationLevel);
  const h0 = p.hobbies[0] || '독서';
  const h1 = p.hobbies[1] || p.hobbies[0] || '산책';
  const sk0 = p.skills[0] || '일정 관리';
  const sk1 = p.skills[1] || '소통';
  const dsrPct = Math.round(p.dsrRatio * 100);
  const tempClause = dominantTemperamentClause(p.psyche, v2);
  const warmth = p.psyche.jeong >= 60
    ? '정이 많아 주변을 잘 챙기며'
    : (p.psyche.nunchi >= 60 ? '분위기를 빠르게 읽으며' : '담백하게 거리를 지키며');

  // 1. persona (2 natural Korean sentences, target 95-118 chars, cap 125 chars)
  const s1Templates = [
    `${p.birthYear}년생 ${p.name}${josaOnly(p.name, '은/는')} ${place} ${house}에서 ${living} ${edu} ${p.maritalStatus} 시민이다.`,
    `${place} ${house}에 자리 잡은 ${p.birthYear}년생 ${p.name}${josaOnly(p.name, '은/는')} ${living} ${edu} ${p.job}이다.`,
    `${p.birthYear}년생 ${edu} ${p.name}${josaOnly(p.name, '은/는')} ${place} ${house}에서 ${living} ${p.maritalStatus} 이웃이다.`,
    `${place} ${house}에 거주하는 ${p.birthYear}년생 ${p.name}${josaOnly(p.name, '은/는')} ${living} ${edu} 시민이다.`,
    `${p.birthYear}년 태어난 ${p.name}${josaOnly(p.name, '은/는')} ${place} ${house}에서 ${living} ${edu} 주민이다.`,
    `${place} ${house}에 터를 둔 ${p.birthYear}년생 ${p.name}${josaOnly(p.name, '은/는')} ${edu} ${p.maritalStatus} ${p.job}이다.`,
  ];
  const s2Lead = (v2 % 3 === 0) ? warmth : tempClause;
  const personaS1 = s1Templates[v1 % s1Templates.length];
  const personaS2 = `${s2Lead} ${hobbyClause(h0, h1, hVariant)}`;
  const persona = fitSentenceCap(`${personaS1} ${personaS2}`, 125);

  // 2. professional (1-2 natural Korean sentences, target 70-90 chars, cap 95 chars)
  let profRaw;
  if (p.employed) {
    const sector = p.ksic || '지역';
    const proTemplates = [
      `${sector} 분야 ${josa(p.job, '으로/로')} 주 ${p.workH}시간 일하며 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 쌓아 ${josa(p.careerGoal, '을/를')} 바라본다.`,
      `하루 ${p.commH}시간 오가며 ${sector} ${josa(p.job, '으로/로')} 일하고 ${josa(sk0, '을/를')} 살려 ${josa(p.careerGoal, '을/를')} 꾀한다.`,
      `${place} 생활권의 ${sector} ${josa(p.job, '으로서/로서')} ${josa(sk0, '와/과')} ${sk1} 역량을 다지며 ${josa(p.careerGoal, '을/를')} 목표로 삼는다.`,
      `주 ${p.workH}시간, 통근 ${p.commH}시간 리듬의 ${sector} ${p.job}이며 ${josa(sk0, '으로/로')} ${josa(p.careerGoal, '을/를')} 목표로 한다.`,
      `${sector} ${p.job} 업무에 주 ${p.workH}시간 힘쓰며 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 발휘해 ${josa(p.careerGoal, '을/를')} 노린다.`,
    ];
    profRaw = proTemplates[v2 % proTemplates.length];
  } else if (p.employmentStatus === 'student') {
    const stuTitle = p.job || '대학생';
    const stuTemplates = [
      `${place}에서 공부하는 ${p.age}세 ${josa(stuTitle, '으로/로')} ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 익혀 ${josa(p.careerGoal, '을/를')} 준비한다.`,
      `학업에 집중하는 ${p.age}세 ${stuTitle}이며 ${josa(sk0, '을/를')} 갈고닦아 ${josa(p.careerGoal, '을/를')} 꿈꾼다.`,
      `${place} 캠퍼스 일과 속에 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 챙기며 ${josa(p.careerGoal, '을/를')} 다진다.`,
    ];
    profRaw = stuTemplates[v2 % stuTemplates.length];
  } else if (p.employmentStatus === 'retired') {
    const retTemplates = [
      `${place}에서 은퇴 뒤 ${p.age}세 일상을 꾸리며 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 이어가 ${josa(p.careerGoal, '을/를')} 챙긴다.`,
      `현업에서 물러난 ${p.age}세 이웃으로 ${josa(sk0, '으로/로')} 하루를 채우며 ${josa(p.careerGoal, '을/를')} 지향한다.`,
      `${place} 노후 일과 속에 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 실천하며 ${josa(p.careerGoal, '을/를')} 가꾼다.`,
    ];
    profRaw = retTemplates[v2 % retTemplates.length];
  } else if (p.employmentStatus === 'homemaker') {
    const hmTemplates = [
      `${place} ${p.fz}인 가구 살림과 돌봄을 맡아 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 꾸리며 ${josa(p.careerGoal, '을/를')} 살핀다.`,
      `${p.age}세 가사 전담으로 가족 일정을 조율하고 ${josa(sk0, '을/를')} 다지며 ${josa(p.careerGoal, '을/를')} 챙긴다.`,
      `${place}에서 가족 생활을 뒷받침하며 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 익혀 ${josa(p.careerGoal, '을/를')} 준비한다.`,
    ];
    profRaw = hmTemplates[v2 % hmTemplates.length];
  } else {
    const jsTemplates = [
      `${place}에서 취업을 준비하는 ${p.age}세 구직자로 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 다져 ${josa(p.careerGoal, '을/를')} 노린다.`,
      `${p.age}세 구직 활동에 집중해 ${josa(sk0, '을/를')} 보완하며 ${josa(p.careerGoal, '을/를')} 향해 나아간다.`,
      `${place}에서 면접과 공부를 병행하며 ${josa(sk0, '와/과')} ${josa(sk1, '을/를')} 키워 ${josa(p.careerGoal, '을/를')} 목표로 삼는다.`,
    ];
    profRaw = jsTemplates[v2 % jsTemplates.length];
  }
  const professional = fitSentenceCap(profRaw, 95);

  // 3. dailyCivic (1-2 natural Korean sentences, target 65-88 chars, cap 95 chars)
  let spendNote;
  if (dsrPct >= 28) {
    spendNote = `월 ${p.incManKrw}만원 소득에 상환 ${dsrPct}%라 지출을 아끼고`;
  } else if (dsrPct >= 10) {
    spendNote = `월 ${p.incManKrw}만원에 상환 ${dsrPct}%를 감안해 소비를 조절하고`;
  } else if (p.boundedRationality.lossAversionLambda >= 2.4) {
    spendNote = `물가에 민감해 월 ${p.incManKrw}만원 안에서 꼼꼼히 아끼고`;
  } else {
    spendNote = `월 ${p.incManKrw}만원 선에서 알뜰히 생활비를 맞추고`;
  }

  const civicNote = p.psyche.trust
    ? (p.psyche.lonely ? '이웃을 믿지만 만남이 적어 아쉬워하며' : '이웃과 스스럼없이 어울리며')
    : (p.psyche.lonely ? '혼자 보내는 시간이 많아 신중히 지내며' : '낯선 일엔 조심스레 다가서며');
  const mediaNote = p.digitalAdoption.genAi2025
    ? '생성형 AI와 숏폼으로 소식을 챙긴다.'
    : p.digitalAdoption.shortForm2025
      ? '짧은 영상과 동네 소식으로 정보를 얻는다.'
      : '차분히 뉴스와 주변 이야기로 소식을 듣는다.';

  const h1Label = INFO_HOBBIES.has(h1) ? `${h1} 소식을 살피며` : `여가는 ${josa(h1, '으로/로')} 보내며`;
  const civTemplates = [
    `${spendNote} ${civicNote} ${mediaNote}`,
    `${spendNote} ${h1Label} ${mediaNote}`,
    `${civicNote} ${spendNote} 틈틈이 ${mediaNote}`,
    `${place}에서 ${spendNote} ${civicNote} ${mediaNote}`,
  ];
  const dailyCivic = fitSentenceCap(civTemplates[v3 % civTemplates.length], 95);

  return {
    persona,
    professional,
    dailyCivic,
  };
}

export function synthesizeInterview(rawPersona) {
  const p = safeReadPersona(rawPersona);
  const place = p.gu ? `서울 ${p.gu}` : p.sido;
  const tenureKo = Object.hasOwn(TENURE_KO, p.housingTenure) ? TENURE_KO[p.housingTenure] : '월세';
  let hhKo = Object.hasOwn(HOUSEHOLD_KO, p.householdType) ? HOUSEHOLD_KO[p.householdType] : '일반 가구';
  if (p.householdType === 'single_youth' && p.age >= 35) {
    hhKo = '1인 가구';
  }
  const hhDesc = p.fz === 1 ? hhKo : `${hhKo}(${p.fz}인)`;
  const incTierKo = Object.hasOwn(INCOME_TIER_KO, p.incomeTier) ? INCOME_TIER_KO[p.incomeTier] : '중위 소득';
  const endPolite = (p.speechRegister === '하십시오체' || p.speechRegister === '서비스경어')
    ? '합니다'
    : p.speechRegister === '해체'
      ? '해'
      : '해요';
  const dsrPct = Math.round(p.dsrRatio * 100);
  const hobbyStr = p.hobbies.join(', ');
  const skillStr = p.skills.join(', ');

  const answers = {
    life: `${place} ${p.age}세(${p.birthYear}년생) ${p.job}, 여가는 ${hobbyStr} 위주로 지내려 ${endPolite}.`,
    housing: `${place} ${tenureKo} ${p.housingType} 거주, DSR 약 ${dsrPct}%라 주거비 변화에 맞춰 살림을 조절합니다.`,
    household: p.fz === 1
      ? `${p.maritalStatus} ${josa(hhKo, '으로/로')} 혼자 살림과 생활비 균형을 챙깁니다.`
      : `${p.maritalStatus} ${hhKo}(${p.fz}인)으로 가족과 생활비 균형을 챙깁니다.`,
    commute: p.employed
      ? `하루 ${p.commH}시간 이동, 주 ${p.workH}시간 근무하며 교통비와 시간을 살핍니다.`
      : `고정 출근 없이 낮에 공부나 동네 일과와 건강을 챙깁니다.`,
    work: p.employed
      ? `${p.ksic || '지역'} 분야 ${josa(p.job, '으로/로')} ${skillStr} 역량을 쓰며 월 ${p.incManKrw}만원 수준에서 일합니다.`
      : `${p.job} 상태로 ${skillStr}에 힘쓰며 월 ${p.incManKrw}만원 범위에서 지출을 조절합니다.`,
    social: p.psyche.lonely
      ? `만남이 적어 가끔 외롭지만 동네와 지인 연락을 이어가려 합니다.`
      : `주변 지인과 자주 교류해 외로움은 적은 편입니다.`,
    values: p.boundedRationality.statusQuoBias >= 0.55
      ? `검증된 일상과 안정을 우선하며 급한 변화는 피하고 ${josa(p.careerGoal, '을/를')} 지킵니다.`
      : `생활 효율과 새로운 기회를 비교하며 ${josa(p.careerGoal, '을/를')} 향해 선택합니다.`,
    trust: p.psyche.trust
      ? `이웃과 지역 공동체를 대체로 신뢰하는 편입니다.`
      : `처음 보는 사람에겐 신중하지만 기준이 맞으면 협력합니다.`,
    outlook: p.boundedRationality.lossAversionLambda >= 2.3
      ? `물가와 금리 부담이 커 외식과 비필수 지출을 줄입니다.`
      : `${p.digitalAdoption.genAi2025 ? '생성형 AI와 디지털 도구를 쓰며' : '실속 대안을 비교하며'} 물가에 대응합니다.`,
    wish: p.sido === '서울'
      ? `${place}의 교통비 완화와 주거 안정 대책을 바랍니다.`
      : `${place}의 일자리, 의료, 대중교통 여건이 좋아지길 바랍니다.`,
  };

  const questions = INTERVIEW_QUESTIONS.map(([q, text]) => ({
    q,
    text: scrubNarrativeText(text, 80),
    a: scrubNarrativeText(answers[q], 130),
  }));

  const reflections = {
    psychologist: scrubNarrativeText(
      `만족도 ${p.psyche.lifeSat}/10, 정 ${p.psyche.jeong}, 눈치 ${p.psyche.nunchi}, ${p.psyche.stress ? '스트레스 인지' : '정서 안정'}, ${p.psyche.lonely ? '외로움 취약' : '관계 유지'}.`,
      140,
    ),
    economist: scrubNarrativeText(
      `${incTierKo}(월 ${p.incManKrw}만원), ${tenureKo} ${p.housingType}, DSR ${dsrPct}%, 손실회피 ${p.boundedRationality.lossAversionLambda}, 가격탄력성 ${p.boundedRationality.priceElasticity}.`,
      150,
    ),
    sociologist: scrubNarrativeText(
      `${place} ${p.maritalStatus} ${hhDesc}, ${p.educationLevel}, ${p.speechRegister}, 사회적 바람직성 ${p.boundedRationality.socialDesirabilityBias}, 신뢰 ${p.psyche.trust ? '높음' : '신중'}.`,
      150,
    ),
  };

  return { questions, reflections };
}

export function buildPersonaPrompt(rawPersona, opts = {}) {
  if (opts !== undefined && opts !== null && typeof opts !== 'object') {
    throw new TypeError('buildPersonaPrompt opts must be an object');
  }
  let style = 'compact';
  if (opts && typeof opts === 'object') {
    let rawStyle;
    try {
      rawStyle = opts.style;
    } catch {
      throw new TypeError('hostile opts access in buildPersonaPrompt');
    }
    if (rawStyle !== undefined) {
      if (typeof rawStyle !== 'string' || !PROMPT_STYLES.includes(rawStyle)) {
        throw new TypeError(`invalid prompt style: must be one of ${PROMPT_STYLES.join(', ')}`);
      }
      style = rawStyle;
    }
  }

  const p = safeReadPersona(rawPersona);
  let narratives = null;
  try {
    const rawNarr = rawPersona.narratives;
    if (rawNarr && typeof rawNarr === 'object' && !Array.isArray(rawNarr)) {
      const pText = rawNarr.persona;
      const prText = rawNarr.professional;
      const dcText = rawNarr.dailyCivic;
      if (typeof pText === 'string' && pText.trim()
        && typeof prText === 'string' && prText.trim()
        && typeof dcText === 'string' && dcText.trim()) {
        narratives = {
          persona: scrubNarrativeText(pText, 160),
          professional: scrubNarrativeText(prText, 130),
          dailyCivic: scrubNarrativeText(dcText, 130),
        };
      }
    }
  } catch {
    throw new TypeError('hostile narratives access in buildPersonaPrompt');
  }
  if (!narratives) {
    narratives = composeKoreanNarratives(p);
  }

  const place = p.gu ? `서울 ${p.gu}` : p.sido;
  const tenureKo = Object.hasOwn(TENURE_KO, p.housingTenure) ? TENURE_KO[p.housingTenure] : '월세';

  if (style === 'compact') {
    return scrubNarrativeText(
      `당신은 ${place}에 사는 ${p.age}세(${p.birthYear}년생) ${p.sex} 시민 ${p.name}입니다. `
      + `${narratives.persona} ${narratives.professional} ${narratives.dailyCivic} `
      + `평소 ${josa(p.speechRegister, '으로/로')} 자연스럽게 답하고, 모형 추정 페르소나로서 과장 없이 생활 감각에 맞게 말합니다.`,
      640,
    );
  }

  if (style === 'nemotron') {
    const b5 = p.psyche.b5;
    const text = [
      `[페르소나] ${narratives.persona}`,
      `[직업 배경] ${narratives.professional}`,
      `[일상과 소비] ${narratives.dailyCivic}`,
      `[생활 조건] ${place}, ${p.age}세(${p.birthYear}년생), ${p.maritalStatus}, ${p.educationLevel}, ${tenureKo} ${p.housingType}, ${p.fz}인 가구.`,
      `[핵심 역량] ${p.skills.join(', ')}`,
      `[목표] ${p.careerGoal}`,
      `[성격 지표] 개방성 ${b5.O}, 성실성 ${b5.C}, 외향성 ${b5.E}, 우호성 ${b5.A}, 신경성 ${b5.N}, 정 ${p.psyche.jeong}, 눈치 ${p.psyche.nunchi}, 말투 ${p.speechRegister}.`,
    ].join('\n');
    let out = typeof text.toWellFormed === 'function' ? text.toWellFormed() : text;
    return out.replace(BANNED_PUNCT_RE, ',').replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\ufeff]/g, ' ').trim();
  }

  // style === 'simile'
  const interview = synthesizeInterview(p);
  const bhSummary = p.behavioralHistory.length > 0
    ? p.behavioralHistory.slice(0, 6).map(e => `${e.domain}:${e.action}`).join(', ')
    : 'spending:maintain_budget';
  const text = [
    `[인물 개요] ${narratives.persona} ${narratives.professional}`,
    `[심리학자 소견] ${interview.reflections.psychologist}`,
    `[경제학자 소견] ${interview.reflections.economist}`,
    `[사회학자 소견] ${interview.reflections.sociologist}`,
    `[최근 행동 이력] ${bhSummary}.`,
    `[응답 지침] ${josa(p.speechRegister, '으로/로')} 일관되게 답하며 실제 생활 제약과 과거 행동을 반영합니다.`,
  ].join('\n');
  let out = typeof text.toWellFormed === 'function' ? text.toWellFormed() : text;
  return out.replace(BANNED_PUNCT_RE, ',').replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f\ufeff]/g, ' ').trim();
}
