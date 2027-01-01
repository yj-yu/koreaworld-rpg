// Simile-style citizen interview grounding, behavioral economics panel tasks,
// KOSIS age-band post-stratification, anti-variance-compression diagnostics,
// and bounded Korean population calibration for the live background MindService.
//
// References:
// - Park, Zou, Shaw, Hill, Cai, Morris, Willer, Liang, Bernstein (2024/2025),
//   "Generative Agent Simulations of 1,000 People" (interview grounding, expert reflections,
//   normalized test-retest accuracy, behavioral economics games)
// - Bisbee et al. (2024) and Santurkar et al. (2023) (anti-variance-compression and
//   mode-collapse diagnostics for synthetic survey respondents)
// - Statistics Korea / MOIS 2025 resident adult population age-group shares (post-stratification)
//
// All generated interviews, reflections, game choices, and survey panels are synthetic model
// estimates (estimated: true). No real person's private data is collected or stored unless an
// explicit consented transcript is passed via options.transcripts[id].

import { hashStr } from '../../../public/npc/psyche.js';
import { SOCIAL_TOPICS, TOPIC_IDS, CONTACT_LAYERS, computeMindPsyche, initMindOpinions } from './social-loop.mjs';
import { normalizedAccuracy as surveyNormalizedAccuracy, testRetest, tvd } from './survey.mjs';
import {
  computeBoundedRationalityProfile,
  extractBehavioralHistoryFeatures,
  evaluateBoundedRationalChoice,
  allocateDistributionFirst,
} from './behavioral-history.mjs';

const AI_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);
function safeNum(v, fallback = NaN) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}
function safeStr(v, fallback = '') {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
}
const cleanText = s => safeStr(s, '').replace(AI_PUNCT_RE, ',').trim();
const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sig = x => 1 / (1 + Math.exp(-x));
const round = (v, digits = 4) => {
  if (!Number.isFinite(v)) return 0;
  const m = 10 ** digits;
  const r = Math.round(v * m) / m;
  return r === 0 || !Number.isFinite(r) ? 0 : r;
};
const u01 = key => (hashStr(String(key)) + 0.5) / 4294967296;
const zNorm = key => Math.sqrt(-2 * Math.log(u01(key + ':u1'))) * Math.cos(2 * Math.PI * u01(key + ':u2'));
const toLikert = x => Math.max(1, Math.min(5, Math.round(3 + 2 * cl(x, -1, 1))));
const lvl = (x, lo, mid, hi) => (x < 0.38 ? lo : x > 0.62 ? hi : mid);

// Measured reference: Statistics Korea / MOIS 2025 adult resident population shares by age band.
export const KOSIS_AGE_WEIGHTS = Object.freeze({
  '18-29': 0.165,
  '30-39': 0.155,
  '40-49': 0.185,
  '50-59': 0.200,
  '60+': 0.295,
});

export const AGE_BANDS = Object.freeze(['18-29', '30-39', '40-49', '50-59', '60+']);

export function ageBandOf(age) {
  const a = safeNum(age, 35);
  if (a < 30) return '18-29';
  if (a < 40) return '30-39';
  if (a < 50) return '40-49';
  if (a < 60) return '50-59';
  return '60+';
}

// 10-item Korean semi-structured life-story interview script.
export const INTERVIEW_QUESTIONS = Object.freeze([
  ['life', '지금까지 살아오신 이야기를 짧게 들려주실 수 있나요?'],
  ['housing', '지금 사시는 동네와 주거 환경, 월세나 주거비 부담은 어떤 편인가요?'],
  ['household', '함께 사는 가족이나 집안일, 돌봄 부담은 어떤 편인가요?'],
  ['commute', '평일 출퇴근길과 하루 일과는 주로 어떻게 흘러가나요?'],
  ['work', '일이나 공부, 그리고 소득 안정성에 대해서는 어떻게 느끼시나요?'],
  ['social', '자주 만나는 사람들과 요즘 느끼는 외로움 정도는 어떤가요?'],
  ['values', '살아가면서 가장 중요하게 여기는 가치는 무엇인가요?'],
  ['trust', '이웃이나 처음 만나는 사람들을 어느 정도 신뢰하는 편인가요?'],
  ['outlook', '앞으로 우리 경제와 물가, 생활 형편을 어떻게 전망하시나요?'],
  ['wish', '지금 사시는 동네에서 가장 먼저 바뀌었으면 하는 점은 무엇인가요?'],
]);

const PANEL_ITEMS = Object.freeze([
  { id: 'trust', label: '이웃과 타인에 대한 신뢰' },
  { id: 'lonely', label: '최근 외로움 체감' },
  { id: 'stress', label: '일상 스트레스 체감' },
  { id: 'life_sat', label: '전반적 삶의 만족도' },
  { id: 'op_tax', label: '세금과 복지 확대 찬성' },
  { id: 'op_local', label: '지역 균형 투자 찬성' },
  { id: 'op_jobs', label: '일자리 지원 확대 찬성' },
  { id: 'op_wfh', label: '유연근무와 재택 확대 찬성' },
]);

const PANEL_DISCLAIMER = '모형 추정치이며 실제 개인의 응답이나 미래 예측이 아닙니다 (synthetic model estimate, not real personal data or prediction).';

// Reference human dispersion benchmarks (Bisbee et al. 2024, Santurkar et al. 2023).
const REF_LIKERT_SD = 1.05;
const REF_OPINION_SD = 0.42;

function normalizeDemographics(id, profile = {}, psyche = null) {
  const key = cleanText(id) || 'unknown';
  const p = profile && typeof profile === 'object' ? profile : {};
  const age = cl(Math.round(safeNum(p.age, 35)), 18, 90);
  let sexLabel = '남성';
  if (p.sex != null) {
    sexLabel = /여|female|^f$/i.test(safeStr(p.sex).trim()) ? '여성' : '남성';
  } else if (p.sx !== undefined) {
    sexLabel = p.sx ? '여성' : '남성';
  } else {
    sexLabel = (hashStr(key + ':sx') & 1) ? '여성' : '남성';
  }
  const job = cleanText(p.job) || '주민';
  const regionRaw = safeStr(p.region) || safeStr(p.home) || safeStr(p.place) || '서울';
  const region = cleanText(regionRaw.replace(/^seoul:/i, '서울 ').replace(/^busan:/i, '부산 ')) || '서울';
  const emp = p.emp !== undefined
    ? Boolean(p.emp)
    : !(age < 20 || age >= 65 || /학생|어린이|은퇴|무직|구직|가사|주부/.test(job));
  const fzNum = safeNum(p.fz, NaN);
  const fz = Number.isFinite(fzNum) && fzNum > 0 ? cl(Math.round(fzNum), 1, 50) : (1 + (hashStr(key + ':fz') % 4));
  const whNum = safeNum(p.workH, NaN);
  const workH = Number.isFinite(whNum) ? cl(whNum, 0, 168) : (emp ? 38 + (hashStr(key + ':wh') % 18) : 0);
  const chNum = safeNum(p.commH, NaN);
  const commH = Number.isFinite(chNum) ? cl(chNum, 0, 24) : (emp ? round(0.4 + ((hashStr(key + ':ch') % 16) / 10), 1) : 0);
  const incMed = [300, 520, 620, 600, 330];
  const bandIdx = age < 30 ? 0 : age < 40 ? 1 : age < 50 ? 2 : age < 60 ? 3 : 4;
  const incNum = safeNum(p.inc, NaN);
  const inc = Number.isFinite(incNum) && incNum > 0 ? cl(Math.round(incNum), 0, 1e8) : Math.round(incMed[bandIdx] * (0.75 + u01(key + ':inc') * 0.55));
  const ps = psyche || computeMindPsyche(id, { ...p, age, fz, workH, commH, inc });
  const b5 = Array.isArray(ps.b5) && ps.b5.length === 5 ? ps.b5 : [0, 0, 0, 0, 0];
  const traits = {
    O: round(sig(b5[0]), 3),
    C: round(sig(b5[1]), 3),
    E: round(sig(b5[2]), 3),
    A: round(sig(b5[3]), 3),
    N: round(sig(b5[4]), 3),
  };
  return {
    id: key,
    name: cleanText(p.name) || '시민',
    age,
    sex: sexLabel,
    job,
    region,
    emp,
    fz,
    workH: round(workH, 1),
    commH: round(commH, 1),
    inc,
    psyche: ps,
    b5,
    traits,
  };
}

function computeBiasProfile(d) {
  const ps = d.psyche;
  const lowInc = d.inc < 350 ? 1 : d.inc > 650 ? -0.5 : 0;
  const lossAversion = round(cl(
    0.52 + 0.16 * (d.traits.N - 0.5) + 0.08 * lowInc + (ps.stress ? 0.09 : 0) + (d.fz >= 3 ? 0.06 : 0) + (d.age > 50 ? 0.05 : 0) + (u01(d.id + ':la') - 0.5) * 0.12,
    0.2,
    0.95,
  ), 3);
  const statusQuoBias = round(cl(
    0.50 - 0.24 * (d.traits.O - 0.5) + 0.14 * (d.traits.C - 0.5) + 0.16 * ((d.age - 42) / 40) + (u01(d.id + ':sq') - 0.5) * 0.12,
    0.15,
    0.95,
  ), 3);
  const trustPrior = round(cl(
    0.50 + 0.26 * (d.traits.A - 0.5) + 0.12 * (d.traits.E - 0.5) - 0.16 * (d.traits.N - 0.5) + ((ps.jeong ?? 50) - 50) / 300 - (ps.iso ? 0.12 : 0) + (u01(d.id + ':tp') - 0.5) * 0.10,
    0.1,
    0.95,
  ), 3);
  return { lossAversion, statusQuoBias, trustPrior };
}

function syntheticAnswer(qId, d, bias) {
  const t = d.traits;
  const ps = d.psyche;
  const rentBurden = d.inc < 360 || (d.age < 35 && d.fz === 1);
  const careBurden = d.fz >= 3 && d.age >= 30 && d.age < 55;
  switch (qId) {
    case 'life':
      return `${d.age}세 ${d.job}로 ${d.region} 생활권에서 지내고 있습니다. ${lvl(t.O, '익숙한 일상을 지키는 편이고', '필요할 때 새로운 시도도 해 보고', '새로운 변화와 배움을 즐기는 편이고')} ${lvl(t.C, '그때그때 상황에 맞춰 지냅니다.', '맡은 일은 꾸준히 챙기는 편입니다.', '미리 계획을 세워 차근차근 움직입니다.')}`;
    case 'housing':
      return `${d.region}은 ${lvl(t.N, '생활 편의가 괜찮아 마음이 놓이는 편이에요.', '장단점이 있지만 지낼 만해요.', '소음이나 혼잡 때문에 가끔 피곤할 때가 있어요.')} ${rentBurden ? '월세와 관리비, 주거비 부담이 늘 신경 쓰입니다.' : '주거비는 빠듯하지만 감당할 만한 수준을 유지하려고 합니다.'}`;
    case 'household':
      if (d.fz === 1) return '혼자 살고 있어서 집안일은 스스로 챙기지만, 아플 때나 급할 때 의지할 사람이 가까이 없는 점이 가끔 아쉽습니다.';
      return `${d.fz}인 가구로 함께 지냅니다. ${careBurden ? '가족 돌봄과 집안일을 나눠 챙기느라 평일 저녁에도 여유가 많지 않습니다.' : '서로 생활 리듬을 맞추며 집안일을 나누는 편입니다.'}`;
    case 'commute':
      if (!d.emp) {
        return /학생/.test(d.job)
          ? '아침에 수업 준비를 해서 학교에 다녀오고, 저녁에는 과제나 아르바이트를 챙깁니다.'
          : '아침에 동네를 걷고 장을 보거나 병원, 복지관, 모임을 오가며 하루를 보냅니다.';
      }
      return d.commH >= 1.4
        ? `왕복 출퇴근에 하루 ${d.commH}시간쯤 걸려서 이동만으로도 체력이 꽤 빠집니다. 평일에는 일과 이동으로 하루가 금방 지나갑니다.`
        : `출퇴근은 하루 ${d.commH}시간 안팎이라 무난한 편이고, 퇴근 뒤에는 동네에서 저녁을 해결하며 쉽니다.`;
    case 'work':
      if (!d.emp) {
        return /학생/.test(d.job)
          ? '공부와 진로 준비를 병행하고 있는데, 졸업 뒤 일자리와 생활비 마련이 늘 고민입니다.'
          : '지금은 정기 근로는 하지 않고 연금과 모아 둔 자금으로 생활비를 맞춰 쓰고 있습니다.';
      }
      return `${d.job} 일을 주 ${Math.round(d.workH)}시간 정도 합니다. ${d.workH >= 50 ? '근무 시간이 길어 피로가 쌓이지만,' : '업무 강도는 버틸 만하지만,'} ${d.inc < 380 ? '소득 안정성과 저축 여력이 늘 걱정입니다.' : '지금의 일과 소득을 안정적으로 지키는 것이 중요합니다.'}`;
    case 'social':
      if (ps.lonely) {
        return '평소에 마음을 터놓고 자주 만나는 사람이 많지 않아서, 퇴근 뒤나 주말에 문득 외롭다고 느낄 때가 있습니다.';
      }
      return lvl(t.E, '가까운 가족이나 소수의 지인과 조용히 연락하며 지냅니다.', '가족과 직장 동료, 동네 지인을 적절히 만나며 균형을 맞춥니다.', '친구와 이웃을 자주 만나 이야기 나누면서 기운을 얻는 편입니다.');
    case 'values':
      return ps.jeong >= 60
        ? '주변 사람들과 정을 나누고 서로 기대며 사는 것을 가장 소중하게 여깁니다.'
        : lvl(t.A, '누구에게도 폐 끼치지 않고 스스로 자립해 사는 것이 가장 중요합니다.', '가족의 건강과 일상의 안정이 무엇보다 중요합니다.', '주변 사람과 원만하게 배려하며 지내는 삶을 중요하게 여깁니다.');
    case 'trust':
      if (bias.trustPrior >= 0.6) return '동네 이웃이나 처음 만나는 사람도 기본적인 선의는 있다고 보고 대체로 신뢰하는 편입니다.';
      if (bias.trustPrior <= 0.4) return '요즘 세상이 각박해서 처음 보는 사람은 조심하게 되고, 시간을 두고 겪어 본 뒤에야 믿는 편입니다.';
      return '상황과 상대 태도를 보면서 판단하는 편이고, 눈치를 살피며 적당한 거리를 유지합니다.';
    case 'outlook':
      return (ps.stress && ps.src === 'money') || bias.lossAversion >= 0.65
        ? '물가와 생활비 부담이 쉽게 내려오지 않을 것 같아, 지출을 줄이고 보수적으로 대비하려 합니다.'
        : ps.ls >= 7
          ? '당장 큰 호황은 아니더라도 차츰 생활 여건이 안정될 것이라 기대하고 있습니다.'
          : '경기 변동이 커서 낙관하기는 어렵지만, 무리하지 않고 지금 수준을 지켜 내는 것이 목표입니다.';
    case 'wish':
      if (d.commH >= 1.4) return '출퇴근 시간대 대중교통 배차와 환승 환경이 가장 먼저 나아졌으면 합니다.';
      if (rentBurden) return '청년과 서민이 부담을 덜 수 있는 안정적인 주거 대책과 월세 지원이 늘었으면 합니다.';
      if (d.age >= 60) return '가까운 곳에서 이용할 수 있는 의료, 돌봄 공간과 걷기 편한 보행로가 더 많아졌으면 합니다.';
      if (careBurden) return '아이와 가족을 믿고 맡길 수 있는 돌봄 시설과 동네 공원이 더 확충되면 좋겠습니다.';
      return '동네 상권이 활기를 되찾고 저녁에도 편하게 쉴 수 있는 생활 공간이 늘었으면 합니다.';
    default:
      return '';
  }
}

function normalizeProvidedTranscript(raw) {
  if (typeof raw === 'string') {
    const a = cleanText(raw).slice(0, 1200);
    return a ? [{ q: 'provided', text: '제공된 인터뷰 기록', a }] : [];
  }
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 20).map((item, idx) => {
    if (typeof item === 'string') {
      const defQ = INTERVIEW_QUESTIONS[idx];
      return { q: defQ ? defQ[0] : `q${idx + 1}`, text: defQ ? defQ[1] : `질문 ${idx + 1}`, a: cleanText(item).slice(0, 400) };
    }
    if (!item || typeof item !== 'object') return { q: '', text: '', a: '' };
    const q = cleanText(item.q) || INTERVIEW_QUESTIONS[idx]?.[0] || `q${idx + 1}`;
    const text = cleanText(item.text) || INTERVIEW_QUESTIONS[idx]?.[1] || `질문 ${idx + 1}`;
    const a = (cleanText(item.a) || cleanText(item.answer)).slice(0, 400);
    return { q, text, a };
  }).filter(x => x.a.length > 0);
}

function synthesizeExpertReflections(d, transcript, bias) {
  const ps = d.psyche;
  const t = d.traits;
  const commFatigue = d.commH >= 1.4 ? '장시간 통근 피로가 뚜렷하며, ' : '';
  const lossDesc = bias.lossAversion >= 0.62 ? '손실 회피 성향이 강해 위험을 피하려 하고' : '손실에 대한 경계는 보통 수준이며';
  const sqDesc = bias.statusQuoBias >= 0.62 ? '현상 유지 편향이 높은 편이다.' : '변화에 비교적 유연하게 반응한다.';
  const stressDesc = ps.stress ? `스트레스(주원인 ${ps.src || '일상'})가 감지되며` : '일상 스트레스는 관리 가능한 수준이며';
  const lonelyDesc = ps.lonely ? '외로움 신호가 높다.' : '정서적 고립감은 낮은 편이다.';

  const psychologist = cleanText(
    `성격(외향 ${t.E.toFixed(2)}, 성실 ${t.C.toFixed(2)}, 신경 ${t.N.toFixed(2)}), 삶의 만족 ${ps.ls}. ${commFatigue}${stressDesc} ${lonelyDesc} ${lossDesc} ${sqDesc}`,
  );

  const incDesc = d.inc < 360 ? '소득 여력이 빠듯해 주거비와 물가 변동에 민감하다.' : d.inc > 620 ? '상대적으로 소득 완충 여력이 있어 계획 소비가 가능하다.' : '중간 소득대로 고정 지출 관리에 신경 쓴다.';
  const workDesc = d.emp ? `${d.job}으로 주 ${Math.round(d.workH)}시간 일하며` : `${d.job} 상태로 정기 근로 소득은 제한적이며`;
  const economist = cleanText(
    `${workDesc} ${d.fz}인 가구(추정 월소득 ${d.inc}만원)를 꾸린다. ${incDesc} 손실 회피 지표 ${bias.lossAversion.toFixed(2)}로 급격한 지출 증가를 꺼린다.`,
  );

  const jeongDesc = (ps.jeong ?? 50) >= 60 ? '정 지향이 높아 가까운 관계의 상호 부조를 중시하고' : '개인 경계를 지키며 관계 깊이를 조절하고';
  const nunchiDesc = (ps.nunchi ?? 50) >= 60 ? '눈치 민감도가 높아 주변 규범과 평판을 세심히 살핀다.' : '주변 시선보다 자기 기준을 우선하는 편이다.';
  const trustAns = transcript.find(x => x.q === 'trust')?.a || '';
  const sociologist = cleanText(
    `${d.region} 생활권, ${d.fz}인 가구. ${jeongDesc} ${nunchiDesc} 기본 신뢰 ${bias.trustPrior.toFixed(2)}${trustAns ? `, 신뢰 응답: ${trustAns.slice(0, 60)}` : ''}.`,
  );

  return { psychologist, economist, sociologist };
}

function buildMarkdownDoc(d, source, transcript, reflections, bias) {
  const sourceLabel = source === 'provided' ? '제공 인터뷰 기반, 모형 추정' : '합성 인물, 모형 추정';
  const lines = [
    `# ${d.name} (${d.id}, ${sourceLabel})`,
    '',
    `- 기본 정보: ${d.age}세, ${d.sex}, ${d.job}, ${d.region}, ${d.fz}인 가구, 주 근로 ${d.workH}시간, 일 통근 ${d.commH}시간`,
    `- 심리 지표(추정): 삶의 만족 ${d.psyche.ls}, 정 ${d.psyche.jeong}, 눈치 ${d.psyche.nunchi}, 손실 회피 ${bias.lossAversion}, 현상 유지 ${bias.statusQuoBias}, 신뢰 사전값 ${bias.trustPrior}`,
    '',
    '## 인터뷰',
    ...transcript.map(x => `- ${x.text} ${x.a}`),
    '',
    '## 전문가 성찰',
    `- 심리학자: ${reflections.psychologist}`,
    `- 경제학자: ${reflections.economist}`,
    `- 사회학자: ${reflections.sociologist}`,
  ];
  return cleanText(lines.join('\n'));
}

function buildAnchorMemories(d, transcript, bias) {
  const wishA = transcript.find(x => x.q === 'wish')?.a || `${d.region} 생활 여건이 더 나아지길 바란다.`;
  const m1 = cleanText(
    `${d.region}에서 ${d.fz === 1 ? '혼자' : `${d.fz}인 가구로`} 살며 ${d.age}세 ${d.job}로 지낸다.`,
  );
  const m2 = cleanText(
    d.emp
      ? `평일에는 ${d.job} 일을 주 ${Math.round(d.workH)}시간, 출퇴근 하루 ${d.commH}시간 하며 생활비와 주거비를 챙긴다.`
      : `${d.job} 생활을 하며 동네에서 일과를 보내고 생활비와 건강을 꾸준히 챙긴다.`,
  );
  const m3 = cleanText(
    `주변과의 관계에서 ${bias.trustPrior >= 0.55 ? '신뢰와 정을 중시하며' : '신중하게 거리를 두며'} 지내고, ${wishA.slice(0, 70)}`,
  );
  return [
    { text: m1, kind: 'bio', who: [], importance: 7 },
    { text: m2, kind: 'bio', who: [], importance: 6 },
    { text: m3, kind: 'bio', who: [], importance: 6 },
  ];
}

export function buildCitizenGrounding(id, profile = {}, psyche = null, options = {}) {
  const d = normalizeDemographics(id, profile, psyche);
  const biasProfile = computeBiasProfile(d);
  const providedRaw = options?.transcripts?.[d.id];
  const provided = providedRaw ? normalizeProvidedTranscript(providedRaw) : [];
  const source = provided.length > 0 ? 'provided' : 'synthetic';
  const transcript = source === 'provided'
    ? provided
    : INTERVIEW_QUESTIONS.map(([q, text]) => ({
      q,
      text,
      a: cleanText(syntheticAnswer(q, d, biasProfile)),
    }));
  const expertReflections = synthesizeExpertReflections(d, transcript, biasProfile);
  const doc = buildMarkdownDoc(d, source, transcript, expertReflections, biasProfile);
  const anchorMemories = buildAnchorMemories(d, transcript, biasProfile);
  return {
    id: d.id,
    source,
    transcript,
    expertReflections,
    doc,
    anchorMemories,
    biasProfile,
    estimated: true,
  };
}

export async function groundCitizenWithBrain(id, profile = {}, psyche = null, brain = null, options = {}) {
  const base = buildCitizenGrounding(id, profile, psyche, options);
  if (!brain || typeof brain.ask !== 'function') return base;
  const d = normalizeDemographics(id, profile, psyche);
  let transcript = base.transcript;
  let source = base.source;

  if (source !== 'provided' && options.interviewWithBrain !== false) {
    const nextTranscript = [];
    for (let i = 0; i < INTERVIEW_QUESTIONS.length; i++) {
      const [q, text] = INTERVIEW_QUESTIONS[i];
      const fallbackA = base.transcript[i]?.a || syntheticAnswer(q, d, base.biasProfile);
      const out = await brain.ask('interview', `sim:${d.id}:${q}`, [
        { role: 'system', content: 'You role play a Korean resident in a life story interview. Answer in natural Korean in 1 to 2 sentences, using commas and never dashes. JSON {"answer":""}' },
        { role: 'user', content: `프로필: ${d.age}세 ${d.sex} ${d.job}, ${d.region}, ${d.fz}인 가구.\n질문: ${text}` },
      ], () => ({ answer: fallbackA }), j => typeof j.answer === 'string' && j.answer.length > 0);
      nextTranscript.push({ q, text, a: cleanText(out.answer).slice(0, 400) });
    }
    transcript = nextTranscript;
    source = brain.name || 'llm';
  }

  const reflOut = await brain.ask('reflect_expert', `sim:${d.id}`, [
    { role: 'system', content: 'Summarize this Korean resident interview from three expert perspectives (psychologist, economist, sociologist) in natural Korean. Use commas, never dashes. JSON {"psychologist":"","economist":"","sociologist":""}' },
    { role: 'user', content: transcript.map(x => `Q: ${x.text}\nA: ${x.a}`).join('\n') },
  ], () => base.expertReflections, j => ['psychologist', 'economist', 'sociologist'].every(k => typeof j[k] === 'string' && j[k].length > 0));

  const expertReflections = {
    psychologist: cleanText(reflOut.psychologist).slice(0, 320),
    economist: cleanText(reflOut.economist).slice(0, 320),
    sociologist: cleanText(reflOut.sociologist).slice(0, 320),
  };
  const doc = buildMarkdownDoc(d, source, transcript, expertReflections, base.biasProfile);
  const anchorMemories = buildAnchorMemories(d, transcript, base.biasProfile);
  return {
    id: d.id,
    source,
    transcript,
    expertReflections,
    doc,
    anchorMemories,
    biasProfile: base.biasProfile,
    estimated: true,
  };
}

function recentSocialMemoryBoost(mind) {
  const items = mind?.mem?.items;
  if (!Array.isArray(items) || !items.length) return { social: 0, civic: 0 };
  let social = 0;
  let civic = 0;
  for (const x of items) {
    if (x.kind === 'chat' || x.kind === 'meet') social++;
    if (x.kind === 'media' || x.kind === 'news') civic++;
  }
  return {
    social: cl(social * 0.025, 0, 0.14),
    civic: cl(civic * 0.02, 0, 0.12),
  };
}

function extractGameSignals(mind) {
  const id = safeStr(mind?.id, 'unknown');
  const p = mind?.p || {};
  const ps = mind?.psyche || computeMindPsyche(id, p);
  const b5 = Array.isArray(ps.b5) && ps.b5.length === 5 ? ps.b5 : [0, 0, 0, 0, 0];
  const A = sig(b5[3]);
  const C = sig(b5[1]);
  const N = sig(b5[4]);
  const jeong = cl((ps.jeong ?? 50) / 100, 0, 1);
  const nunchi = cl((ps.nunchi ?? 50) / 100, 0, 1);
  const trustPrior = mind?.grounding?.biasProfile?.trustPrior ?? cl(0.5 + 0.25 * (A - 0.5) - 0.15 * (N - 0.5) - (ps.iso ? 0.12 : 0), 0.1, 0.95);
  const lossAversion = mind?.grounding?.biasProfile?.lossAversion ?? cl(0.52 + 0.15 * (N - 0.5) + (ps.stress ? 0.08 : 0), 0.2, 0.95);
  const incVal = safeNum(p.inc, 0);
  const incStress = (ps.stress && ps.src === 'money') ? 1 : ((incVal > 0 && incVal < 320) ? 0.6 : 0);
  const memBoost = recentSocialMemoryBoost(mind);
  const opLocal = safeNum(mind?.opinions?.local, 0);
  const hasHistory = Boolean(mind?.behavioralHistory?.events?.length);
  const bhFeat = hasHistory ? extractBehavioralHistoryFeatures(mind) : null;
  const br = hasHistory ? computeBoundedRationalityProfile(mind) : null;
  return { id, A, C, N, jeong, nunchi, trustPrior, lossAversion, incStress, stress: Boolean(ps.stress), memBoost, opLocal, hasHistory, bhFeat, br };
}

// 3 classic behavioral economics tasks from Park et al. 2024 (Simile / 1,000 People).
export const BEHAVIORAL_GAMES = Object.freeze({
  dictator_share: Object.freeze({
    id: 'dictator_share',
    nameKo: '독재자 게임 나눔 비율',
    endowmentKrw: 100000,
    range: [0, 1],
    evaluate(mind, noise = 0) {
      const s = extractGameSignals(mind);
      const bhShift = s.hasHistory
        ? (0.14 * s.bhFeat.civicProsocialIndex - 0.08 * Math.max(0, s.bhFeat.austerityIndex) - 0.03 * (s.br.lossAversionLambda - 2.2))
        : 0;
      const raw = 0.27
        + 0.28 * (s.A - 0.5)
        + 0.22 * (s.jeong - 0.5)
        - 0.11 * s.incStress
        + s.memBoost.social
        + bhShift
        + noise;
      return round(cl(raw, 0, 1), 4);
    },
  }),
  public_goods_contrib: Object.freeze({
    id: 'public_goods_contrib',
    nameKo: '동네 공공재 기여 비율',
    endowmentKrw: 100000,
    range: [0, 1],
    evaluate(mind, noise = 0) {
      const s = extractGameSignals(mind);
      const bhShift = s.hasHistory
        ? (0.16 * s.bhFeat.civicProsocialIndex + 0.06 * s.bhFeat.microCoopIndex - 0.04 * Math.max(0, s.bhFeat.austerityIndex))
        : 0;
      const raw = 0.44
        + 0.30 * (s.trustPrior - 0.5)
        + 0.18 * (s.nunchi - 0.5)
        + 0.16 * (s.C - 0.5)
        + 0.08 * s.opLocal
        + s.memBoost.civic
        - 0.07 * s.incStress
        + bhShift
        + noise;
      return round(cl(raw, 0, 1), 4);
    },
  }),
  ultimatum_min_accept: Object.freeze({
    id: 'ultimatum_min_accept',
    nameKo: '최후통첩 게임 최소 수락선',
    endowmentKrw: 100000,
    range: [0, 0.5],
    evaluate(mind, noise = 0) {
      const s = extractGameSignals(mind);
      const bhShift = s.hasHistory
        ? (0.05 * (s.br.lossAversionLambda - 2.2) - 0.04 * s.bhFeat.microCoopIndex)
        : 0;
      const raw = 0.31
        + 0.14 * (s.C - 0.5)
        + 0.12 * (s.N - 0.5)
        + 0.10 * (s.nunchi - 0.5)
        + 0.08 * (s.lossAversion - 0.5)
        - 0.09 * s.incStress
        + bhShift
        + noise * 0.5;
      return round(cl(raw, 0, 0.5), 4);
    },
  }),
});

function toMindArray(mindsMap) {
  if (!mindsMap) return [];
  if (mindsMap instanceof Map) return [...mindsMap.values()];
  if (Array.isArray(mindsMap)) return mindsMap;
  if (typeof mindsMap === 'object') return Object.values(mindsMap);
  return [];
}

function stratifiedSample(minds, maxSample, seed) {
  if (minds.length <= maxSample) return minds.slice();
  const byBand = Object.fromEntries(AGE_BANDS.map(b => [b, []]));
  for (const m of minds) {
    const band = ageBandOf(m?.p?.age);
    byBand[band].push(m);
  }
  for (const b of AGE_BANDS) {
    byBand[b].sort((a, c) => (hashStr(`${seed}:samp:${a.id}`) - hashStr(`${seed}:samp:${c.id}`)) || String(a.id).localeCompare(String(c.id)));
  }
  const picked = [];
  const cursor = Object.fromEntries(AGE_BANDS.map(b => [b, 0]));
  for (const b of AGE_BANDS) {
    const quota = Math.floor(maxSample * KOSIS_AGE_WEIGHTS[b]);
    const take = Math.min(quota, byBand[b].length);
    for (let i = 0; i < take; i++) picked.push(byBand[b][i]);
    cursor[b] = take;
  }
  while (picked.length < maxSample) {
    let added = false;
    for (const b of AGE_BANDS) {
      if (picked.length >= maxSample) break;
      if (cursor[b] < byBand[b].length) {
        picked.push(byBand[b][cursor[b]++]);
        added = true;
      }
    }
    if (!added) break;
  }
  return picked;
}

function computePostStratWeights(sample) {
  const counts = Object.fromEntries(AGE_BANDS.map(b => [b, 0]));
  const bands = sample.map(m => {
    const b = ageBandOf(m?.p?.age);
    counts[b]++;
    return b;
  });
  let presentMass = 0;
  for (const b of AGE_BANDS) {
    if (counts[b] > 0) presentMass += KOSIS_AGE_WEIGHTS[b];
  }
  const effectiveShares = {};
  for (const b of AGE_BANDS) {
    effectiveShares[b] = counts[b] > 0 && presentMass > 0 ? round(KOSIS_AGE_WEIGHTS[b] / presentMass, 4) : 0;
  }
  const weights = bands.map(b => (counts[b] > 0 && presentMass > 0 ? (KOSIS_AGE_WEIGHTS[b] / presentMass) / counts[b] : 0));
  return { weights, counts, effectiveShares };
}

function respondentWave(m, waveTag, seed, noiseScale, calibration) {
  const id = String(m.id);
  const ps = m.psyche || computeMindPsyche(id, m.p || {});
  const b5 = Array.isArray(ps.b5) && ps.b5.length === 5 ? ps.b5 : [0, 0, 0, 0, 0];
  const E = sig(b5[2]);
  const A = sig(b5[3]);
  const N = sig(b5[4]);
  const trustPrior = m.grounding?.biasProfile?.trustPrior ?? cl(0.5 + 0.25 * (A - 0.5) - 0.15 * (N - 0.5), 0.1, 0.95);
  const chatBoost = cl(((m.mem?.items || []).filter(x => x.kind === 'chat').length) * 0.03, 0, 0.25);
  const n = itemId => zNorm(`${seed}:${waveTag}:${id}:${itemId}`) * noiseScale;

  const lsCal = cl(safeNum(ps.ls, 6.4), 0, 10);
  const lonelyBias = safeNum(calibration?.lonelyBias, 0);
  const stressBias = safeNum(calibration?.stressBias, 0);
  const hasHistory = Boolean(m?.behavioralHistory?.events?.length);
  const bhFeat = hasHistory ? extractBehavioralHistoryFeatures(m) : null;

  const latent = {
    trust: (trustPrior * 2 - 1) + chatBoost + (hasHistory ? 0.22 * bhFeat.civicProsocialIndex : 0) + n('trust'),
    lonely: (ps.lonely ? 0.55 : -0.45) + 0.45 * (0.5 - E) - chatBoost + lonelyBias * 2 + n('lonely'),
    stress: (ps.stress ? 0.55 : -0.45) + 0.45 * (N - 0.5) + stressBias * 2 + (hasHistory ? 0.18 * Math.max(0, bhFeat.austerityIndex) : 0) + n('stress'),
    life_sat: ((lsCal - 5) / 3.2) + n('life_sat'),
    op_tax: safeNum(m.opinions?.tax, 0) + (hasHistory ? 0.15 * bhFeat.austerityIndex : 0) + n('op_tax'),
    op_local: safeNum(m.opinions?.local, 0) + n('op_local'),
    op_jobs: safeNum(m.opinions?.jobs, 0) + n('op_jobs'),
    op_wfh: safeNum(m.opinions?.wfh, 0) + (hasHistory ? 0.25 * (bhFeat.remoteCommutePropensity - 0.3) : 0) + n('op_wfh'),
  };
  const out = {};
  for (const it of PANEL_ITEMS) out[it.id] = toLikert(latent[it.id]);
  return out;
}

function weightedMean(values, weights) {
  let num = 0;
  let den = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    const w = weights[i];
    if (Number.isFinite(v) && Number.isFinite(w) && w > 0) {
      num += v * w;
      den += w;
    }
  }
  return den > 0 ? num / den : 0;
}

function weightedSd(values, weights, mean) {
  let num = 0;
  let den = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    const w = weights[i];
    if (Number.isFinite(v) && Number.isFinite(w) && w > 0) {
      num += w * (v - mean) ** 2;
      den += w;
    }
  }
  return den > 0 ? Math.sqrt(num / den) : 0;
}

function summarizePanelSlice(sample, w1, games, weights, calibration) {
  const lsVals = sample.map(m => cl(safeNum(m.psyche?.ls, 6.4), 0, 10));
  const lonelyVals = sample.map(m => (Boolean(m.psyche?.lonely) && m.psyche?.sit !== 'relief') ? 1 : 0);
  const stressVals = sample.map(m => Boolean(m.psyche?.stress) ? 1 : 0);
  const trustVals = w1.map(r => r.trust);

  const calLonely = safeNum(calibration?.lonelyBias, 0);
  const calStress = safeNum(calibration?.stressBias, 0);

  const topicSupport = {};
  for (const k of TOPIC_IDS) {
    const xs = sample.map(m => safeNum(m.opinions?.[k], 0));
    const mean = weightedMean(xs, weights);
    const sd = weightedSd(xs, weights, mean);
    const supportShare = weightedMean(xs.map(v => (v > 0 ? 1 : 0)), weights);
    topicSupport[k] = {
      mean: round(mean, 4),
      sd: round(sd, 4),
      supportShare: round(supportShare, 4),
    };
  }

  const surveyMeans = {};
  for (const it of PANEL_ITEMS) {
    surveyMeans[it.id] = round(weightedMean(w1.map(r => r[it.id]), weights), 4);
  }

  const behavioralGames = {
    dictatorShareMean: round(weightedMean(games.map(g => g.dictator_share), weights), 4),
    publicGoodsContribMean: round(weightedMean(games.map(g => g.public_goods_contrib), weights), 4),
    ultimatumMinAcceptMean: round(weightedMean(games.map(g => g.ultimatum_min_accept), weights), 4),
  };

  return {
    meanLifeSat: round(weightedMean(lsVals, weights), 3),
    lonelyRate: round(cl(weightedMean(lonelyVals, weights) + calLonely, 0, 1), 4),
    stressRate: round(cl(weightedMean(stressVals, weights) + calStress, 0, 1), 4),
    trustMean: round(weightedMean(trustVals, weights), 4),
    topicSupport,
    behavioralGames,
    surveyMeans,
  };
}

function shannonEntropy5(answers) {
  const n = answers.length;
  if (!n) return 0;
  const c = [0, 0, 0, 0, 0];
  for (const v of answers) {
    const idx = cl(Math.round(v) - 1, 0, 4);
    c[idx]++;
  }
  let h = 0;
  for (let i = 0; i < 5; i++) {
    if (c[i] > 0) {
      const p = c[i] / n;
      h -= p * Math.log2(p);
    }
  }
  return h;
}

function sampleSd(xs) {
  const n = xs.length;
  if (!n) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / n;
  const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / n;
  return Math.sqrt(v);
}

function computeDiversity(sample, w1, w2) {
  const opinionSds = TOPIC_IDS.map(k => sampleSd(sample.map(m => safeNum(m.opinions?.[k], 0))));
  const meanOpinionSd = opinionSds.length ? opinionSds.reduce((a, b) => a + b, 0) / opinionSds.length : 0;
  const minOpinionSd = opinionSds.length ? Math.min(...opinionSds) : 0;

  const entropies = PANEL_ITEMS.map(it => shannonEntropy5(w1.map(r => r[it.id])));
  const likertEntropyMean = entropies.length ? entropies.reduce((a, b) => a + b, 0) / entropies.length : 0;

  const likertSds = PANEL_ITEMS.map(it => sampleSd(w1.map(r => r[it.id])));
  const likertSdMean = likertSds.length ? likertSds.reduce((a, b) => a + b, 0) / likertSds.length : 0;

  const opinionSdRatio = meanOpinionSd / REF_OPINION_SD;
  const likertSdRatio = likertSdMean / REF_LIKERT_SD;
  const sdRatioVsRef = Math.min(opinionSdRatio, likertSdRatio);

  let modeCollapseRisk = 'low';
  if (minOpinionSd < 0.18 || meanOpinionSd < 0.24 || sdRatioVsRef < 0.55 || likertEntropyMean < 1.1) {
    modeCollapseRisk = 'high';
  } else if (minOpinionSd < 0.28 || meanOpinionSd < 0.32 || sdRatioVsRef < 0.75 || likertEntropyMean < 1.5) {
    modeCollapseRisk = 'medium';
  }

  const testRetestConsistency = testRetest(w1, w2);

  return {
    meanOpinionSd: round(meanOpinionSd, 4),
    minOpinionSd: round(minOpinionSd, 4),
    likertSdMean: round(likertSdMean, 4),
    likertEntropyMean: round(likertEntropyMean, 4),
    sdRatioVsRef: round(sdRatioVsRef, 4),
    opinionSdRatio: round(opinionSdRatio, 4),
    likertSdRatio: round(likertSdRatio, 4),
    modeCollapseRisk,
    testRetestConsistency,
  };
}

function evaluateNormalizedAccuracy(sample, w1, truth, retest) {
  if (!truth || !retest) return null;

  // Case 1: Array of individual ground-truth and retest response objects aligned with sample.
  if (Array.isArray(truth) && Array.isArray(retest)) {
    const n = Math.min(w1.length, truth.length, retest.length);
    if (!n) return null;
    let accSum = 0;
    let selfSum = 0;
    let normSum = 0;
    let normCount = 0;
    let validCount = 0;
    for (let i = 0; i < n; i++) {
      if (!truth[i] || typeof truth[i] !== 'object' || Array.isArray(truth[i])) continue;
      if (!retest[i] || typeof retest[i] !== 'object' || Array.isArray(retest[i])) continue;
      const r = surveyNormalizedAccuracy(w1[i], truth[i], retest[i]);
      accSum += r.accuracy;
      selfSum += r.selfConsistency;
      validCount++;
      if (r.normalized != null) {
        normSum += r.normalized;
        normCount++;
      }
    }
    if (!validCount) return null;
    return {
      n: validCount,
      accuracy: round(accSum / validCount, 4),
      selfConsistency: round(selfSum / validCount, 4),
      normalized: normCount ? round(normSum / normCount, 4) : null,
    };
  }

  if (typeof truth !== 'object' || Array.isArray(truth) || typeof retest !== 'object' || Array.isArray(retest)) return null;

  // Case 2: Map keyed by citizen id ({ [id]: { trust: 4, ... } }).
  const byId = new Map(sample.map((m, i) => [String(m.id), w1[i]]));
  const matchedIds = Object.keys(truth).filter(
    k => byId.has(k) && truth[k] && typeof truth[k] === 'object' && !Array.isArray(truth[k]) && retest[k] && typeof retest[k] === 'object' && !Array.isArray(retest[k]),
  );
  if (matchedIds.length > 0) {
    let accSum = 0;
    let selfSum = 0;
    let normSum = 0;
    let normCount = 0;
    for (const id of matchedIds) {
      const r = surveyNormalizedAccuracy(byId.get(id), truth[id], retest[id]);
      accSum += r.accuracy;
      selfSum += r.selfConsistency;
      if (r.normalized != null) {
        normSum += r.normalized;
        normCount++;
      }
    }
    return {
      n: matchedIds.length,
      accuracy: round(accSum / matchedIds.length, 4),
      selfConsistency: round(selfSum / matchedIds.length, 4),
      normalized: normCount ? round(normSum / normCount, 4) : null,
    };
  }

  // Case 3: Single aggregate or respondent answer object ({ trust: 3, op_tax: 4, ... }).
  const aggSim = {};
  for (const it of PANEL_ITEMS) {
    const mean = w1.reduce((a, r) => a + r[it.id], 0) / (w1.length || 1);
    aggSim[it.id] = cl(Math.round(mean), 1, 5);
  }
  return surveyNormalizedAccuracy(aggSim, truth, retest);
}

export function runCitizenPanel(mindsMap, options = {}) {
  const o = options && typeof options === 'object' ? options : {};
  const allMinds = toMindArray(mindsMap);
  const rawMaxSample = safeNum(o.maxSample, safeNum(o.sampleSize, 200));
  const maxSample = Math.max(1, Math.min(2000, Math.round(rawMaxSample)));
  const rawSeed = o.seed;
  const seed = typeof rawSeed === 'string' && rawSeed.trim()
    ? cleanText(rawSeed).slice(0, 64)
    : Math.floor(safeNum(rawSeed, 1));
  const noiseScale = cl(safeNum(o.noise, 0.16), 0, 1);
  const rawCalibration = o.calibration;
  const calibration = rawCalibration && typeof rawCalibration === 'object' ? rawCalibration : null;
  const rawAllocationMode = o.allocationMode;
  const rawTruth = o.truth;
  const rawRetest = o.retest;
  const rawMarginalTruth = o.marginalTruth;
  const timestampUtcMs = Date.now();

  if (!allMinds.length) {
    const emptyTopics = {};
    for (const k of TOPIC_IDS) emptyTopics[k] = { mean: 0, sd: 0, supportShare: 0 };
    const emptySlice = {
      meanLifeSat: 0,
      lonelyRate: 0,
      stressRate: 0,
      trustMean: 0,
      topicSupport: emptyTopics,
      behavioralGames: { dictatorShareMean: 0, publicGoodsContribMean: 0, ultimatumMinAcceptMean: 0 },
      surveyMeans: Object.fromEntries(PANEL_ITEMS.map(it => [it.id, 0])),
    };
    return {
      ok: true,
      timestampUtcMs,
      sampleCount: 0,
      weighting: 'kosis_age_poststrat',
      ageBandCounts: Object.fromEntries(AGE_BANDS.map(b => [b, 0])),
      ageBandWeights: Object.fromEntries(AGE_BANDS.map(b => [b, 0])),
      raw: emptySlice,
      weighted: emptySlice,
      kosisWeighted: emptySlice,
      behavioralGames: { ...emptySlice.behavioralGames, raw: emptySlice.behavioralGames, weighted: emptySlice.behavioralGames },
      diversity: {
        meanOpinionSd: 0,
        minOpinionSd: 0,
        likertSdMean: 0,
        likertEntropyMean: 0,
        sdRatioVsRef: 0,
        opinionSdRatio: 0,
        likertSdRatio: 0,
        modeCollapseRisk: 'high',
        testRetestConsistency: 0,
      },
      normalizedAccuracy: null,
      estimated: true,
      disclaimer: PANEL_DISCLAIMER,
    };
  }

  const sample = stratifiedSample(allMinds, maxSample, seed);
  const n = sample.length;
  const uniformWeights = new Array(n).fill(1 / n);
  const { weights: kosisWeights, counts: ageBandCounts, effectiveShares: ageBandWeights } = computePostStratWeights(sample);

  const w1 = sample.map(m => respondentWave(m, 'w1', seed, noiseScale, calibration));
  const w2 = sample.map(m => respondentWave(m, 'w2', seed, noiseScale, calibration));

  let distributionFirst = null;
  if (rawAllocationMode === 'distribution_first') {
    const rawTargetDistributions = o.targetDistributions;
    const rawWorldBrief = o.worldBrief;
    const rawSdRatioBounds = o.sdRatioBounds;
    const rawTargets = rawTargetDistributions && typeof rawTargetDistributions === 'object' && !Array.isArray(rawTargetDistributions)
      ? rawTargetDistributions
      : null;
    const dfItems = {};
    let sdSum = 0;
    let tvdSum = 0;
    for (const it of PANEL_ITEMS) {
      const itemDomain = it.id === 'op_wfh' ? 'commute' : (it.id === 'trust' ? 'civic' : 'micro_econ');
      const itemTarget = rawTargets && !DANGEROUS_KEYS.has(it.id) && Object.hasOwn(rawTargets, it.id)
        ? rawTargets[it.id]
        : null;
      const dfRes = allocateDistributionFirst(
        sample,
        {
          domain: itemDomain,
          options: [1, 2, 3, 4, 5],
          refSd: REF_LIKERT_SD,
          ...(itemTarget ? { targetDistribution: itemTarget } : {}),
          ...(rawWorldBrief ? { worldBrief: rawWorldBrief } : {}),
        },
        {
          seed: `${seed}:df:${it.id}`,
          sdRatioBounds: rawSdRatioBounds,
          scoreFn: (m, idx) => w1[idx]?.[it.id] ?? 3,
        },
      );
      const dfResW2 = allocateDistributionFirst(
        sample,
        {
          domain: itemDomain,
          options: [1, 2, 3, 4, 5],
          refSd: REF_LIKERT_SD,
          targetDistribution: dfRes.calibratedShares,
        },
        {
          seed: `${seed}:df:w2:${it.id}`,
          sdRatioBounds: dfRes.sdRatioBounds,
          scoreFn: (m, idx) => w2[idx]?.[it.id] ?? 3,
        },
      );
      for (let i = 0; i < n; i++) {
        if (dfRes.assignments[i]) {
          w1[i][it.id] = cl(Math.round(dfRes.assignments[i].value), 1, 5);
        }
        if (dfResW2.assignments[i]) {
          w2[i][it.id] = cl(Math.round(dfResW2.assignments[i].value), 1, 5);
        }
      }
      dfItems[it.id] = {
        rawSdRatio: dfRes.rawSdRatio,
        calibratedSdRatio: dfRes.calibratedSdRatio,
        empiricalSdRatio: dfRes.empiricalSdRatio,
        tvdVsCalibrated: dfRes.tvdVsCalibrated,
        dampingApplied: dfRes.dampingApplied,
      };
      sdSum += dfRes.empiricalSdRatio;
      tvdSum += dfRes.tvdVsCalibrated;
    }
    distributionFirst = {
      enabled: true,
      o1CostModel: true,
      sdRatioMean: round(sdSum / PANEL_ITEMS.length, 4),
      tvdMean: round(tvdSum / PANEL_ITEMS.length, 4),
      items: dfItems,
      estimated: true,
    };
  }

  const games = sample.map(m => {
    const gn = tag => zNorm(`${seed}:game:${m.id}:${tag}`) * 0.04;
    return {
      dictator_share: BEHAVIORAL_GAMES.dictator_share.evaluate(m, gn('dict')),
      public_goods_contrib: BEHAVIORAL_GAMES.public_goods_contrib.evaluate(m, gn('pg')),
      ultimatum_min_accept: BEHAVIORAL_GAMES.ultimatum_min_accept.evaluate(m, gn('ult')),
    };
  });

  const raw = summarizePanelSlice(sample, w1, games, uniformWeights, calibration);
  const weighted = summarizePanelSlice(sample, w1, games, kosisWeights, calibration);
  const diversity = computeDiversity(sample, w1, w2);
  const normAcc = evaluateNormalizedAccuracy(sample, w1, rawTruth, rawRetest);

  let marginalTvd = null;
  if (rawMarginalTruth && typeof rawMarginalTruth === 'object' && !Array.isArray(rawMarginalTruth)) {
    const panelItemIds = new Set(PANEL_ITEMS.map(it => it.id));
    marginalTvd = {};
    for (const [itemId, targetDist] of Object.entries(rawMarginalTruth)) {
      if (DANGEROUS_KEYS.has(itemId) || !panelItemIds.has(itemId)) continue;
      if (!Array.isArray(targetDist) || targetDist.length !== 5) continue;
      const cleanDist = targetDist.map(v => safeNum(v, NaN));
      if (!cleanDist.every(Number.isFinite)) continue;
      const c = [0, 0, 0, 0, 0];
      for (let i = 0; i < n; i++) {
        const ans = w1[i][itemId];
        if (ans >= 1 && ans <= 5) c[ans - 1] += kosisWeights[i];
      }
      marginalTvd[itemId] = tvd(c, cleanDist);
    }
    if (!Object.keys(marginalTvd).length) marginalTvd = null;
  }

  return {
    ok: true,
    timestampUtcMs,
    sampleCount: n,
    weighting: 'kosis_age_poststrat',
    ageBandCounts,
    ageBandWeights,
    raw,
    weighted,
    kosisWeighted: weighted,
    behavioralGames: {
      dictatorShareMean: weighted.behavioralGames.dictatorShareMean,
      publicGoodsContribMean: weighted.behavioralGames.publicGoodsContribMean,
      ultimatumMinAcceptMean: weighted.behavioralGames.ultimatumMinAcceptMean,
      raw: raw.behavioralGames,
      weighted: weighted.behavioralGames,
    },
    diversity,
    normalizedAccuracy: normAcc,
    ...(marginalTvd ? { marginalTvd } : {}),
    ...(distributionFirst ? { distributionFirst } : {}),
    estimated: true,
    disclaimer: PANEL_DISCLAIMER,
  };
}

function defaultContactLayerScales() {
  return { household: 1, work: 1, school: 1, community: 1, transit: 1 };
}

export function defaultCalibrationState() {
  return {
    moodBias: 0,
    stressBias: 0,
    lonelyBias: 0,
    lifeSatBias: 0,
    varianceFloor: 0.30,
    opinionTopicFloor: 0.18,
    contactScale: 1.0,
    contactLayerScales: defaultContactLayerScales(),
    lastAntiCollapse: null,
    cycles: 0,
    lastUtcMs: null,
    history: [],
  };
}

const CALIBRATION_BOUNDS = Object.freeze({
  moodBias: [-0.25, 0.25],
  stressBias: [-0.20, 0.20],
  lonelyBias: [-0.20, 0.20],
  lifeSatBias: [-1.0, 1.0],
  varianceFloor: [0.25, 0.50],
  opinionTopicFloor: [0.12, 0.35],
  contactScale: [0.5, 1.5],
  contactLayerScale: [0.6, 1.5],
});

function resolveRawDelta(prevVal, payload, field, shortDeltaKey, targetKeys, obsKeys) {
  const deltaKey = `${field}Delta`;
  const deltaNum = safeNum(Object.hasOwn(payload, deltaKey) ? payload[deltaKey] : undefined, NaN);
  if (Number.isFinite(deltaNum)) {
    return { val: deltaNum, preScaled: false };
  }
  if (shortDeltaKey) {
    const shortNum = safeNum(Object.hasOwn(payload, shortDeltaKey) ? payload[shortDeltaKey] : undefined, NaN);
    if (Number.isFinite(shortNum)) {
      return { val: shortNum, preScaled: true };
    }
  }
  const targets = payload.targets && typeof payload.targets === 'object' && !Array.isArray(payload.targets) ? payload.targets : {};
  const observed = payload.observed && typeof payload.observed === 'object' && !Array.isArray(payload.observed) ? payload.observed : {};
  for (let i = 0; i < targetKeys.length; i++) {
    const tk = targetKeys[i];
    const ok = obsKeys[i];
    const tvRaw = Object.hasOwn(targets, tk) ? targets[tk] : (Object.hasOwn(payload, tk) ? payload[tk] : undefined);
    const ovRaw = Object.hasOwn(observed, ok) ? observed[ok] : (Object.hasOwn(payload, ok) ? payload[ok] : undefined);
    const tv = safeNum(tvRaw, NaN);
    const ov = safeNum(ovRaw, NaN);
    if (Number.isFinite(tv) && Number.isFinite(ov)) {
      return { val: tv - ov, preScaled: false };
    }
  }
  const fieldNum = safeNum(Object.hasOwn(payload, field) ? payload[field] : undefined, NaN);
  if (Number.isFinite(fieldNum)) {
    return { val: fieldNum - prevVal, preScaled: false };
  }
  return { val: 0, preScaled: false };
}

export function applyCalibrationNudge(calibrationState, payload = {}) {
  const baseDef = defaultCalibrationState();
  const prevRaw = calibrationState && typeof calibrationState === 'object' ? calibrationState : {};
  const prevLayerRaw = prevRaw.contactLayerScales && typeof prevRaw.contactLayerScales === 'object' && !Array.isArray(prevRaw.contactLayerScales)
    ? prevRaw.contactLayerScales
    : {};
  const prevLayerScales = {};
  for (const l of CONTACT_LAYERS) {
    prevLayerScales[l] = round(
      cl(safeNum(Object.hasOwn(prevLayerRaw, l) ? prevLayerRaw[l] : 1.0, 1.0), ...CALIBRATION_BOUNDS.contactLayerScale),
      4,
    );
  }
  const prev = {
    ...baseDef,
    moodBias: safeNum(prevRaw.moodBias, baseDef.moodBias),
    stressBias: safeNum(prevRaw.stressBias, baseDef.stressBias),
    lonelyBias: safeNum(prevRaw.lonelyBias, baseDef.lonelyBias),
    lifeSatBias: safeNum(prevRaw.lifeSatBias, baseDef.lifeSatBias),
    varianceFloor: round(cl(safeNum(prevRaw.varianceFloor, baseDef.varianceFloor), ...CALIBRATION_BOUNDS.varianceFloor), 4),
    opinionTopicFloor: round(
      cl(safeNum(prevRaw.opinionTopicFloor, baseDef.opinionTopicFloor), ...CALIBRATION_BOUNDS.opinionTopicFloor),
      4,
    ),
    contactScale: round(cl(safeNum(prevRaw.contactScale, baseDef.contactScale), ...CALIBRATION_BOUNDS.contactScale), 4),
    contactLayerScales: prevLayerScales,
    lastAntiCollapse: prevRaw.lastAntiCollapse ?? null,
    cycles: Math.max(0, Math.floor(safeNum(prevRaw.cycles, 0))),
    lastUtcMs: prevRaw.lastUtcMs ?? null,
    history: Array.isArray(prevRaw.history) ? prevRaw.history.slice(-19) : [],
  };
  const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  const rawGain = safeNum(p.gain, safeNum(p.gainK, safeNum(p.k, 0.25)));
  const baseGain = cl(rawGain, 0.05, 1.0);
  const shockDampened = Boolean(p.shockDampened);
  const effectiveGain = round(shockDampened ? baseGain * 0.4 : baseGain, 4);
  const applyVarianceFloor = p.applyVarianceFloor !== false;
  const calibrateContacts = p.calibrateContacts !== false;

  const rawMood = resolveRawDelta(prev.moodBias, p, 'moodBias', 'moodDelta', ['meanMood', 'targetMood'], ['meanMood', 'observedMood']);
  const rawStress = resolveRawDelta(prev.stressBias, p, 'stressBias', 'stressDelta', ['stressRate', 'targetStressRate'], ['stressRate', 'observedStressRate']);
  const rawLonely = resolveRawDelta(prev.lonelyBias, p, 'lonelyBias', 'lonelyDelta', ['lonelyRate', 'targetLonelyRate'], ['lonelyRate', 'observedLonelyRate']);
  const rawLifeSat = resolveRawDelta(prev.lifeSatBias, p, 'lifeSatBias', 'lifeSatDelta', ['meanLifeSat', 'targetLifeSat'], ['meanLifeSat', 'observedLifeSat']);

  const stepOf = r => (r.preScaled ? r.val : effectiveGain * r.val);
  const nextMood = round(cl(prev.moodBias + stepOf(rawMood), ...CALIBRATION_BOUNDS.moodBias), 4);
  const nextStress = round(cl(prev.stressBias + stepOf(rawStress), ...CALIBRATION_BOUNDS.stressBias), 4);
  const nextLonely = round(cl(prev.lonelyBias + stepOf(rawLonely), ...CALIBRATION_BOUNDS.lonelyBias), 4);
  const nextLifeSat = round(cl(prev.lifeSatBias + stepOf(rawLifeSat), ...CALIBRATION_BOUNDS.lifeSatBias), 4);

  let nextFloor = prev.varianceFloor;
  let nextTopicFloor = prev.opinionTopicFloor;
  if (applyVarianceFloor) {
    const vfNum = safeNum(Object.hasOwn(p, 'varianceFloor') ? p.varianceFloor : undefined, NaN);
    const vfDeltaNum = safeNum(Object.hasOwn(p, 'varianceFloorDelta') ? p.varianceFloorDelta : undefined, NaN);
    if (Number.isFinite(vfNum)) {
      nextFloor = round(cl(vfNum, ...CALIBRATION_BOUNDS.varianceFloor), 4);
    } else if (Number.isFinite(vfDeltaNum)) {
      nextFloor = round(cl(prev.varianceFloor + effectiveGain * vfDeltaNum, ...CALIBRATION_BOUNDS.varianceFloor), 4);
    }

    const otfNum = safeNum(Object.hasOwn(p, 'opinionTopicFloor') ? p.opinionTopicFloor : undefined, NaN);
    const otfDeltaNum = safeNum(Object.hasOwn(p, 'opinionTopicFloorDelta') ? p.opinionTopicFloorDelta : undefined, NaN);
    if (Number.isFinite(otfNum)) {
      nextTopicFloor = round(cl(otfNum, ...CALIBRATION_BOUNDS.opinionTopicFloor), 4);
    } else if (Number.isFinite(otfDeltaNum)) {
      nextTopicFloor = round(cl(prev.opinionTopicFloor + effectiveGain * otfDeltaNum, ...CALIBRATION_BOUNDS.opinionTopicFloor), 4);
    }
  }

  // Contact scale calibration: supports contactScaleDelta, target/observed dailyContactsMean, or contactScale target.
  const targetsObj = p.targets && typeof p.targets === 'object' && !Array.isArray(p.targets) ? p.targets : {};
  const observedObj = p.observed && typeof p.observed === 'object' && !Array.isArray(p.observed) ? p.observed : {};
  let nextContactScale = prev.contactScale;
  const nextLayerScales = { ...prev.contactLayerScales };
  const appliedLayerScales = {};

  if (calibrateContacts) {
    const csDelta = safeNum(Object.hasOwn(p, 'contactScaleDelta') ? p.contactScaleDelta : undefined, NaN);
    const csDirect = safeNum(Object.hasOwn(p, 'contactScale') ? p.contactScale : undefined, NaN);
    const targetContacts = safeNum(
      Object.hasOwn(targetsObj, 'dailyContactsMean')
        ? targetsObj.dailyContactsMean
        : (Object.hasOwn(p, 'targetDailyContacts') ? p.targetDailyContacts : undefined),
      NaN,
    );
    const obsContacts = safeNum(
      Object.hasOwn(observedObj, 'dailyContactsMean')
        ? observedObj.dailyContactsMean
        : (Object.hasOwn(p, 'observedDailyContacts') ? p.observedDailyContacts : undefined),
      NaN,
    );
    if (Number.isFinite(csDelta)) {
      nextContactScale = round(cl(prev.contactScale + effectiveGain * csDelta, ...CALIBRATION_BOUNDS.contactScale), 4);
    } else if (Number.isFinite(targetContacts) && Number.isFinite(obsContacts) && obsContacts > 0.05) {
      const desiredScale = cl(prev.contactScale * (targetContacts / obsContacts), ...CALIBRATION_BOUNDS.contactScale);
      nextContactScale = round(cl(prev.contactScale + effectiveGain * (desiredScale - prev.contactScale), ...CALIBRATION_BOUNDS.contactScale), 4);
    } else if (Number.isFinite(csDirect)) {
      nextContactScale = round(cl(prev.contactScale + effectiveGain * (csDirect - prev.contactScale), ...CALIBRATION_BOUNDS.contactScale), 4);
    }

    // Per-layer contact scale calibration: supports contactLayerScales, contactLayerScaleDeltas, or targets/observed contactsByLayer.
    const rawLayerPatch = p.contactLayerScales && typeof p.contactLayerScales === 'object' && !Array.isArray(p.contactLayerScales)
      ? p.contactLayerScales
      : null;
    const rawLayerDeltaPatch = p.contactLayerScaleDeltas && typeof p.contactLayerScaleDeltas === 'object' && !Array.isArray(p.contactLayerScaleDeltas)
      ? p.contactLayerScaleDeltas
      : null;
    const targetByLayer = targetsObj.contactsByLayer && typeof targetsObj.contactsByLayer === 'object' && !Array.isArray(targetsObj.contactsByLayer)
      ? targetsObj.contactsByLayer
      : null;
    const obsByLayer = observedObj.contactsByLayer && typeof observedObj.contactsByLayer === 'object' && !Array.isArray(observedObj.contactsByLayer)
      ? observedObj.contactsByLayer
      : null;

    for (const l of CONTACT_LAYERS) {
      const prevL = prev.contactLayerScales[l];
      let nextL = prevL;
      const dL = rawLayerDeltaPatch && Object.hasOwn(rawLayerDeltaPatch, l) ? safeNum(rawLayerDeltaPatch[l], NaN) : NaN;
      const dirL = rawLayerPatch && Object.hasOwn(rawLayerPatch, l) ? safeNum(rawLayerPatch[l], NaN) : NaN;
      const tL = targetByLayer && Object.hasOwn(targetByLayer, l) ? safeNum(targetByLayer[l], NaN) : NaN;
      const oL = obsByLayer && Object.hasOwn(obsByLayer, l) ? safeNum(obsByLayer[l], NaN) : NaN;
      if (Number.isFinite(dL)) {
        nextL = round(cl(prevL + effectiveGain * dL, ...CALIBRATION_BOUNDS.contactLayerScale), 4);
      } else if (Number.isFinite(tL) && Number.isFinite(oL) && oL > 0.01) {
        const desiredL = cl(prevL * (tL / oL), ...CALIBRATION_BOUNDS.contactLayerScale);
        nextL = round(cl(prevL + effectiveGain * (desiredL - prevL), ...CALIBRATION_BOUNDS.contactLayerScale), 4);
      } else if (Number.isFinite(dirL)) {
        nextL = round(cl(prevL + effectiveGain * (dirL - prevL), ...CALIBRATION_BOUNDS.contactLayerScale), 4);
      }
      nextLayerScales[l] = nextL;
      appliedLayerScales[l] = round(nextL - prevL, 4);
    }
  } else {
    for (const l of CONTACT_LAYERS) {
      appliedLayerScales[l] = 0;
    }
  }

  const applied = {
    moodBias: round(nextMood - prev.moodBias, 4),
    stressBias: round(nextStress - prev.stressBias, 4),
    lonelyBias: round(nextLonely - prev.lonelyBias, 4),
    lifeSatBias: round(nextLifeSat - prev.lifeSatBias, 4),
    varianceFloor: round(nextFloor - prev.varianceFloor, 4),
    opinionTopicFloor: round(nextTopicFloor - prev.opinionTopicFloor, 4),
    contactScale: round(nextContactScale - prev.contactScale, 4),
    contactLayerScales: appliedLayerScales,
  };

  const utcMs = Date.now();
  const cycles = (prev.cycles || 0) + 1;
  const history = [
    ...prev.history,
    { cycle: cycles, utcMs, gain: effectiveGain, shockDampened, applied },
  ].slice(-20);

  const nextState = {
    moodBias: nextMood,
    stressBias: nextStress,
    lonelyBias: nextLonely,
    lifeSatBias: nextLifeSat,
    varianceFloor: nextFloor,
    opinionTopicFloor: nextTopicFloor,
    contactScale: nextContactScale,
    contactLayerScales: nextLayerScales,
    lastAntiCollapse: prev.lastAntiCollapse,
    cycles,
    lastUtcMs: utcMs,
    history,
  };

  return {
    calibration: nextState,
    applied,
    effectiveGain,
    shockDampened,
    applyVarianceFloor,
    calibrateContacts,
    estimated: true,
  };
}

// Pure, deterministic, 2-tier bounded mean-preserving per-topic dispersion restoration.
// Tier 1 keeps multiplicative scaling capped at maxScale (default 1.15) to preserve rank order.
// Tier 2 triggers when an individual topic's SD falls below opinionTopicFloor (default 0.18),
// blending a deterministic zero-mean demographic-prior vector with covariance-adjusted quadratic
// weight beta (capped at maxPriorBlend) followed by iterative water-filling mean-preserving
// projection onto [-1, 1].
export function restoreTopicDispersion(mindsMap, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const varianceFloor = round(cl(safeNum(o.varianceFloor, 0.30), ...CALIBRATION_BOUNDS.varianceFloor), 4);
  const opinionTopicFloor = round(cl(safeNum(o.opinionTopicFloor, 0.18), ...CALIBRATION_BOUNDS.opinionTopicFloor), 4);
  const maxScale = cl(safeNum(o.maxScale, 1.15), 1.0, 1.5);
  const maxPriorBlend = cl(safeNum(o.maxPriorBlend, 0.25), 0.02, 0.5);
  const headroom = cl(safeNum(o.headroom, 0.03), 0, 0.10);
  const enabled = o.enabled !== false;
  const initOpinionFn = typeof o.initOpinionFn === 'function' ? o.initOpinionFn : initMindOpinions;

  if (!enabled) {
    return {
      triggered: false,
      disabled: true,
      varianceFloor,
      opinionTopicFloor,
      floorTopicsCount: 0,
      topics: [],
    };
  }

  const rawMinds = mindsMap instanceof Map
    ? [...mindsMap.values()]
    : (Array.isArray(mindsMap) ? mindsMap : Object.values(mindsMap || {}));
  const minds = rawMinds.filter(m => m && typeof m === 'object' && !Array.isArray(m));

  const out = {
    triggered: false,
    disabled: false,
    varianceFloor,
    opinionTopicFloor,
    floorTopicsCount: 0,
    topics: [],
  };

  if (minds.length < 2) return out;
  const n = minds.length;

  for (const k of TOPIC_IDS) {
    const xs = minds.map(m => cl(safeNum(m?.opinions?.[k], 0), -1, 1));
    const mean = xs.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / n);

    const maxFeasibleSd = Math.sqrt(Math.max(0, 1 - mean * mean));
    const feasibleCap = maxFeasibleSd * 0.95;
    const effectiveFloor = Math.min(feasibleCap, Math.max(varianceFloor, opinionTopicFloor));
    const effectiveTopicTarget = Math.min(
      feasibleCap,
      Math.max(opinionTopicFloor, Math.min(varianceFloor, opinionTopicFloor + headroom)),
    );
    const minTopicFloor = Math.min(opinionTopicFloor, feasibleCap);

    if (sd >= effectiveFloor && sd >= minTopicFloor) continue;

    out.triggered = true;
    const floorTriggered = sd < opinionTopicFloor;
    if (floorTriggered) out.floorTopicsCount += 1;

    // Tier 1: bounded rank-preserving multiplicative scaling (scale <= 1.15)
    let scale = 1;
    let sd1 = sd;
    const u = new Array(n);
    if (sd > 1e-6) {
      scale = Math.min(maxScale, effectiveFloor / sd);
      for (let i = 0; i < n; i++) u[i] = scale * (xs[i] - mean);
      sd1 = scale * sd;
    } else {
      scale = maxScale;
      for (let i = 0; i < n; i++) u[i] = 0;
      sd1 = 0;
    }

    // Tier 2: per-topic floor restoration via deterministic zero-mean demographic prior blend
    let priorBlend = 0;
    let dVec = null;
    let zRaw = new Array(n);
    let targetSd = effectiveTopicTarget;
    if (floorTriggered && sd1 < effectiveTopicTarget) {
      const seeds = minds.map(m => safeNum(initOpinionFn(m.id, m.p?.age, m.psyche?.traits)?.[k], 0));
      const sMean = seeds.reduce((a, b) => a + b, 0) / n;
      const sSd = Math.sqrt(seeds.reduce((a, b) => a + (b - sMean) ** 2, 0) / n);
      const d = new Array(n);
      for (let i = 0; i < n; i++) {
        d[i] = sSd > 1e-6 ? (seeds[i] - sMean) / sSd : (i % 2 === 0 ? 1 : -1);
      }
      // Ensure d has exact mean 0 and unit SD in case of odd n alternating fallback
      const dMean = d.reduce((a, b) => a + b, 0) / n;
      for (let i = 0; i < n; i++) d[i] -= dMean;
      const dSd = Math.sqrt(d.reduce((a, b) => a + b * b, 0) / n);
      if (dSd > 1e-6) {
        for (let i = 0; i < n; i++) d[i] /= dSd;
      }

      let cov = u.reduce((acc, ui, i) => acc + ui * d[i], 0) / n;
      if (cov < 0) {
        for (let i = 0; i < n; i++) d[i] = -d[i];
        cov = -cov;
      }
      dVec = d;
      targetSd = sd <= 1e-6
        ? Math.min(effectiveTopicTarget, Math.max(0.08, opinionTopicFloor))
        : effectiveTopicTarget;
      const disc = Math.max(0, cov * cov + (targetSd * targetSd - sd1 * sd1));
      const betaRaw = Math.max(0, -cov + Math.sqrt(disc));
      priorBlend = cl(betaRaw, 0, maxPriorBlend);

      for (let i = 0; i < n; i++) {
        zRaw[i] = mean + u[i] + priorBlend * d[i];
      }
    } else {
      for (let i = 0; i < n; i++) {
        zRaw[i] = mean + u[i];
      }
    }

    // Step C: Iterative water-filling mean-preserving projection onto [-1, 1]
    const projectMeanPreserving = raw => {
      const projected = new Array(n);
      for (let i = 0; i < n; i++) projected[i] = cl(raw[i], -1, 1);
      for (let iter = 0; iter < 6; iter++) {
        const curMean = projected.reduce((a, b) => a + b, 0) / n;
        const err = mean - curMean;
        if (Math.abs(err) < 1e-5) break;
        const movable = [];
        for (let i = 0; i < n; i++) {
          if (err > 0 ? projected[i] < 1 - 1e-6 : projected[i] > -1 + 1e-6) movable.push(i);
        }
        if (!movable.length) break;
        const delta = err * (n / movable.length);
        for (const idx of movable) {
          projected[idx] = cl(projected[idx] + delta, -1, 1);
        }
      }
      return projected;
    };
    const sdOf = arr => {
      const mVal = arr.reduce((a, b) => a + b, 0) / n;
      return Math.sqrt(arr.reduce((a, b) => a + (b - mVal) ** 2, 0) / n);
    };

    let z = projectMeanPreserving(zRaw);

    // If boundary clamping truncated dispersion below targetSd while blend budget remains,
    // use bounded bisection within [priorBlend, maxPriorBlend] to recover post-clamp SD.
    if (floorTriggered && dVec && priorBlend < maxPriorBlend - 1e-6) {
      const curSd = sdOf(z);
      if (curSd < targetSd - 1e-4) {
        const evalBeta = beta => {
          const candRaw = new Array(n);
          for (let i = 0; i < n; i++) candRaw[i] = mean + u[i] + beta * dVec[i];
          const candZ = projectMeanPreserving(candRaw);
          return { candZ, candSd: sdOf(candZ) };
        };
        const hiEval = evalBeta(maxPriorBlend);
        if (hiEval.candSd > curSd + 1e-5) {
          if (hiEval.candSd <= targetSd) {
            priorBlend = maxPriorBlend;
            z = hiEval.candZ;
          } else {
            let lo = priorBlend;
            let hi = maxPriorBlend;
            let bestBeta = maxPriorBlend;
            let bestZ = hiEval.candZ;
            for (let it = 0; it < 6; it++) {
              const mid = 0.5 * (lo + hi);
              const midEval = evalBeta(mid);
              if (midEval.candSd >= targetSd) {
                bestBeta = mid;
                bestZ = midEval.candZ;
                hi = mid;
              } else {
                lo = mid;
              }
            }
            priorBlend = bestBeta;
            z = bestZ;
          }
        }
      }
    }

    // Post-clamp non-regression fallback: if Tier-2 prior blend interacts adversely with
    // [-1, 1] boundary clamping and yields lower SD than Tier-1 alone, fall back to Tier 1.
    if (priorBlend > 0) {
      const zTier1 = projectMeanPreserving(u.map(ui => mean + ui));
      const sdTier1 = sdOf(zTier1);
      if (sdOf(z) < sdTier1 - 1e-9) {
        z = zTier1;
        priorBlend = 0;
      }
    }

    // Final non-regression guard: never commit a dispersion vector whose pre- or post-rounding
    // SD regresses below original sd; restore original xs with honest telemetry if so.
    if (sdOf(z) < sd - 1e-9) {
      z = xs.slice();
      scale = 1;
      priorBlend = 0;
    }

    let zOut = z.map(v => round(cl(v, -1, 1), 4));
    let meanAfter = zOut.reduce((a, b) => a + b, 0) / n;
    let sdAfter = Math.sqrt(zOut.reduce((a, b) => a + (b - meanAfter) ** 2, 0) / n);
    if (sdAfter < sd - 1e-9 || round(sdAfter, 4) < round(sd, 4)) {
      z = xs.slice();
      scale = 1;
      priorBlend = 0;
      zOut = xs.map(v => {
        const c = cl(v, -1, 1);
        return c === 0 ? 0 : c;
      });
    }

    let clampedCount = 0;
    for (let i = 0; i < n; i++) {
      const val = zOut[i];
      if (val <= -1 + 1e-6 || val >= 1 - 1e-6) clampedCount++;
      if (!minds[i].opinions || typeof minds[i].opinions !== 'object') minds[i].opinions = {};
      minds[i].opinions[k] = val;
    }

    const xsAfter = minds.map(m => safeNum(m.opinions?.[k], 0));
    meanAfter = xsAfter.reduce((a, b) => a + b, 0) / n;
    sdAfter = Math.sqrt(xsAfter.reduce((a, b) => a + (b - meanAfter) ** 2, 0) / n);

    out.topics.push({
      topic: k,
      sdBefore: round(sd, 4),
      sdAfter: round(sdAfter, 4),
      meanBefore: round(mean, 4),
      meanAfter: round(meanAfter, 4),
      scale: round(scale, 4),
      priorBlend: round(priorBlend, 4),
      floorTriggered,
      topicFloor: round(opinionTopicFloor, 4),
      clampedCount,
    });
  }

  return out;
}

export {
  SOCIAL_TOPICS,
  TOPIC_IDS,
  testRetest,
  tvd,
  allocateDistributionFirst,
  computeBoundedRationalityProfile,
  evaluateBoundedRationalChoice,
};
