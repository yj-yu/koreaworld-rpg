// Simile + Dalpha-style Dynamic Decision Studio for KO-OP
// Cohort x Multi-Arm RCT x Multi-Wave Social Diffusion Engine over 360 Stratified Korean Deep Personas.
// Strictly read-only on live minds and corpus (liveMutated: false) with deterministic matched CRN (matchedRng: true).
import crypto from 'node:crypto';
import { hashStr } from '../../../public/npc/psyche.js';
import {
  DEFAULT_PERSONA_CORPUS_PATH,
  KOSIS_AGE_BAND_WEIGHTS_6,
  loadPersonaCorpus,
  cloneDeepPersonaForMind,
} from './persona-corpus.mjs';
import {
  BEHAVIORAL_DOMAINS,
  createBehavioralHistory,
  extractBehavioralHistoryFeatures,
  computeBoundedRationalityProfile,
  evaluateBoundedRationalChoice,
  recordBehavioralEvent,
} from './behavioral-history.mjs';
import {
  CONTACT_LAYERS,
  TOPIC_IDS,
  computeMindPsyche,
  initMindOpinions,
  classifyContactLayer,
  normalizeWorldBrief,
} from './social-loop.mjs';
import {
  CIVIC_ROLES,
  CIVIC_NORMS,
  createCognitiveState,
  evaluateRoleAndNorms,
  arbitrateGoals,
  diffuseCivicNorms,
} from './cognitive-controller.mjs';
import { REFLECTION_THEMES, classifyTheme } from './reflection-tree.mjs';

export const DECISION_STUDIO_SCHEMA = 'koop-decision-studio/1';
export const DEFAULT_WAVES = 6;
export const MIN_WAVES = 1;
export const MAX_WAVES = 12;
export const DEFAULT_SEEDS = Object.freeze([2026, 2027, 2028]);
export const MIN_SEEDS = 1;
export const MAX_SEEDS = 5;
export const MAX_ARMS = 4;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
export const MAX_COHORT_SIZE = 360;
export const MAX_FILTER_VALUES = 32;
export const MAX_TEXT_LEN = 160;
export const MAX_ID_LEN = 48;

export const DECISION_STUDIO_DISCLAIMER =
  'Model estimate from bounded-rational multi-wave social simulation over synthetic Korean citizen personas, not measured market data or a real-world forecast.';

const FORBIDDEN_OBJECT_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
]);

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f\ufeff]/g;
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;

const LAYER_WOM_WEIGHTS = Object.freeze({
  household: 0.34,
  community: 0.26,
  work: 0.22,
  school: 0.18,
  transit: 0.08,
});

const SIDO_ALIAS = Object.freeze({
  '서울특별시': '서울', '서울시': '서울', 'seoul': '서울',
  '부산광역시': '부산', '부산시': '부산', 'busan': '부산',
  '대구광역시': '대구', '대구시': '대구', 'daegu': '대구',
  '인천광역시': '인천', '인천시': '인천', 'incheon': '인천',
  '광주광역시': '광주', '광주시': '광주', 'gwangju': '광주',
  '대전광역시': '대전', '대전시': '대전', 'daejeon': '대전',
  '울산광역시': '울산', '울산시': '울산', 'ulsan': '울산',
  '세종특별자치시': '세종', '세종시': '세종', 'sejong': '세종',
  '경기도': '경기', 'gyeonggi': '경기',
  '강원특별자치도': '강원', '강원도': '강원', 'gangwon': '강원',
  '충청북도': '충북', 'chungbuk': '충북',
  '충청남도': '충남', 'chungnam': '충남',
  '전북특별자치도': '전북', '전라북도': '전북', 'jeonbuk': '전북',
  '전라남도': '전남', 'jeonnam': '전남',
  '경상북도': '경북', 'gyeongbuk': '경북',
  '경상남도': '경남', 'gyeongnam': '경남',
  '제주특별자치도': '제주', '제주도': '제주', 'jeju': '제주',
});

const CAPITAL_SIDOS = new Set(['서울', '경기', '인천']);

function cleanZero(v) {
  return Object.is(v, -0) || v === 0 ? 0 : v;
}

function roundN(v, digits = 4) {
  if (!Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

function cl(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function sliceUtf16Safe(str, maxLen) {
  if (str.length <= maxLen) return str;
  let end = maxLen;
  if (end > 0) {
    const code = str.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  }
  return str.slice(0, Math.max(0, end));
}

function scrubText(raw, maxLen = MAX_TEXT_LEN) {
  let out = String(raw ?? '');
  if (typeof out.toWellFormed === 'function') out = out.toWellFormed();
  out = out.replace(BANNED_PUNCT_RE, ',').replace(CONTROL_CHAR_RE, ' ').replace(/\s+/g, ' ').trim();
  return sliceUtf16Safe(out, maxLen).trim();
}

function isPlainObj(v) {
  if (!v || typeof v !== 'object') return false;
  try {
    if (Array.isArray(v)) return false;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
  } catch {
    return false;
  }
}

function cloneAndValidateUntrusted(val, pathStr, depth = 0, counter = { n: 0 }) {
  if (depth > 10) return { ok: false, error: `${pathStr} exceeds maximum nesting depth` };
  counter.n += 1;
  if (counter.n > 20000) return { ok: false, error: `${pathStr} exceeds maximum node budget` };
  if (val === null || val === undefined || typeof val === 'boolean') {
    return { ok: true, value: val };
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { ok: false, error: `${pathStr} must be a finite number` };
    return { ok: true, value: cleanZero(val) };
  }
  if (typeof val === 'string') {
    if (LONE_SURROGATE_RE.test(val)) return { ok: false, error: `${pathStr} contains invalid surrogate characters` };
    return { ok: true, value: val };
  }
  let isArr;
  try {
    isArr = Array.isArray(val);
  } catch {
    return { ok: false, error: `${pathStr} threw while inspecting array status` };
  }
  if (isArr) {
    let len;
    try {
      len = val.length;
    } catch {
      return { ok: false, error: `${pathStr}.length threw while reading` };
    }
    if (typeof len !== 'number' || !Number.isInteger(len) || len < 0 || len > 20000 || counter.n + len > 20000) {
      return { ok: false, error: `${pathStr} exceeds maximum node budget` };
    }
    const out = new Array(len);
    for (let i = 0; i < len; i++) {
      let hasIdx;
      try {
        hasIdx = Object.hasOwn(val, i);
      } catch {
        return { ok: false, error: `${pathStr}[${i}] threw while checking index` };
      }
      if (!hasIdx) return { ok: false, error: `${pathStr}[${i}] is a sparse array hole` };
      let elem;
      try {
        elem = val[i];
      } catch {
        return { ok: false, error: `${pathStr}[${i}] threw while reading` };
      }
      const res = cloneAndValidateUntrusted(elem, `${pathStr}[${i}]`, depth + 1, counter);
      if (!res.ok) return res;
      out[i] = res.value;
    }
    return { ok: true, value: out };
  }
  if (typeof val === 'object') {
    if (!isPlainObj(val)) return { ok: false, error: `${pathStr} must be a plain object` };
    let keys;
    try {
      keys = Object.keys(val);
    } catch {
      return { ok: false, error: `${pathStr} threw while enumerating keys` };
    }
    if (counter.n + keys.length > 20000) {
      return { ok: false, error: `${pathStr} exceeds maximum node budget` };
    }
    const out = {};
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_OBJECT_KEYS.has(k)) return { ok: false, error: `forbidden key in payload: ${pathStr}.${k}` };
      if (LONE_SURROGATE_RE.test(k)) return { ok: false, error: `${pathStr} key contains invalid surrogate characters` };
      let propVal;
      try {
        propVal = val[k];
      } catch {
        return { ok: false, error: `${pathStr}.${k} threw while reading` };
      }
      const res = cloneAndValidateUntrusted(propVal, `${pathStr}.${k}`, depth + 1, counter);
      if (!res.ok) return res;
      out[k] = res.value;
    }
    return { ok: true, value: out };
  }
  return { ok: false, error: `${pathStr} has unsupported value type` };
}

function badRequest(detail) {
  return {
    ok: false,
    error: 'bad_request',
    detail: scrubText(detail, 200),
    liveMutated: false,
    estimated: true,
    disclaimer: DECISION_STUDIO_DISCLAIMER,
  };
}

function u01(key) {
  return ((hashStr(String(key)) >>> 0) + 0.5) / 4294967296;
}

// ---------------------------------------------------------------------------
// 6 Built-In Korean Decision Studio RCT Templates
// ---------------------------------------------------------------------------
export const DECISION_STUDIO_TEMPLATES = Object.freeze({
  seoul_transit_climate_card: Object.freeze({
    id: 'seoul_transit_climate_card',
    nameKo: '서울 기후동행카드 대중교통 정기권 RCT',
    nameEn: 'Seoul Climate Card Unlimited Transit Pass RCT',
    domain: 'commute',
    primaryNorm: 'transit_etiquette',
    topic: 'bike',
    targetOptionId: 'adopt_climate_card',
    arms: [
      {
        id: 'status_quo_fare',
        role: 'control',
        labelKo: '현행 구간별 교통요금 (대조군)',
        labelEn: 'Status quo pay-per-ride transit fare (Control)',
        options: [
          {
            id: 'keep_pay_per_ride',
            labelKo: '기존 교통카드 구간별 결제 유지',
            labelEn: 'Keep pay-per-ride transit card',
            isDefault: true,
            gain: 0.40,
            loss: 0.28,
            quality: 0.60,
            cost: 0.50,
            action: 'subway_bus',
            normAlignment: 0.35,
            socialSalience: 0.20,
          },
          {
            id: 'adopt_climate_card',
            labelKo: '일반 정기권 전환 (보조 없음)',
            labelEn: 'Switch to unsubsidized transit pass',
            isDefault: false,
            gain: 0.45,
            loss: 0.46,
            quality: 0.64,
            cost: 0.62,
            action: 'staggered_transit',
            normAlignment: 0.50,
            socialSalience: 0.55,
          },
          {
            id: 'car_or_taxi',
            labelKo: '승용차 또는 택시 비중 확대',
            labelEn: 'Increase car or taxi commuting',
            isDefault: false,
            gain: 0.48,
            loss: 0.60,
            quality: 0.72,
            cost: 0.85,
            action: 'car_taxi',
            normAlignment: -0.20,
            socialSalience: 0.15,
          },
        ],
      },
      {
        id: 'climate_card_pass',
        role: 'treatment',
        labelKo: '기후동행카드 월 6.2만원(청년 5.5만원) 무제한 패스',
        labelEn: 'Climate Card 62k KRW (55k youth) unlimited pass',
        options: [
          {
            id: 'keep_pay_per_ride',
            labelKo: '기존 교통카드 구간별 결제 유지',
            labelEn: 'Keep pay-per-ride transit card',
            isDefault: true,
            gain: 0.36,
            loss: 0.32,
            quality: 0.58,
            cost: 0.56,
            action: 'subway_bus',
            normAlignment: 0.30,
            socialSalience: 0.20,
          },
          {
            id: 'adopt_climate_card',
            labelKo: '기후동행카드 무제한 정기권 가입',
            labelEn: 'Adopt Climate Card unlimited pass',
            isDefault: false,
            gain: 0.86,
            loss: 0.22,
            quality: 0.84,
            cost: 0.34,
            action: 'staggered_transit',
            normAlignment: 0.80,
            socialSalience: 0.85,
            youthBonus: 0.28,
            commuterBonus: 0.36,
            seoulBonus: 0.32,
          },
          {
            id: 'car_or_taxi',
            labelKo: '승용차 또는 택시 비중 확대',
            labelEn: 'Increase car or taxi commuting',
            isDefault: false,
            gain: 0.44,
            loss: 0.64,
            quality: 0.70,
            cost: 0.88,
            action: 'car_taxi',
            normAlignment: -0.25,
            socialSalience: 0.12,
          },
        ],
      },
    ],
  }),

  retail_dining_price_promo: Object.freeze({
    id: 'retail_dining_price_promo',
    nameKo: '외식 및 소매 가격 인상과 런치 번들 프로모션 탄력성 RCT',
    nameEn: 'Retail and Dining Price Hike vs Loyalty Bundle Decoy RCT',
    domain: 'spending',
    primaryNorm: 'shop_solidarity',
    topic: 'tax',
    targetOptionId: 'value_bundle',
    arms: [
      {
        id: 'base_menu_price',
        role: 'control',
        labelKo: '기준 메뉴 가격 유지 (대조군)',
        labelEn: 'Baseline menu pricing (Control)',
        options: [
          {
            id: 'regular_visit',
            labelKo: '기존 단품 식사 유지',
            labelEn: 'Keep regular single-menu visit',
            isDefault: true,
            gain: 0.58,
            loss: 0.26,
            quality: 0.66,
            cost: 0.45,
            austerity: -0.2,
            action: 'maintain_budget',
            normAlignment: 0.45,
            socialSalience: 0.35,
          },
          {
            id: 'value_bundle',
            labelKo: '기본 세트 메뉴 선택',
            labelEn: 'Choose standard value bundle',
            isDefault: false,
            gain: 0.54,
            loss: 0.34,
            quality: 0.68,
            cost: 0.56,
            austerity: -0.1,
            action: 'maintain_spending',
            normAlignment: 0.45,
            socialSalience: 0.45,
          },
          {
            id: 'cut_dining_home',
            labelKo: '외식 축소 및 집밥 전환',
            labelEn: 'Cut dining out and cook at home',
            isDefault: false,
            gain: 0.42,
            loss: 0.24,
            quality: 0.50,
            cost: 0.26,
            austerity: 0.75,
            action: 'cut_discretionary',
            normAlignment: 0.15,
            socialSalience: 0.25,
          },
        ],
      },
      {
        id: 'price_hike_10pct',
        role: 'treatment',
        labelKo: '단순 가격 10% 인상안',
        labelEn: 'Plain 10% menu price increase',
        options: [
          {
            id: 'regular_visit',
            labelKo: '인상된 단품 식사 유지',
            labelEn: 'Keep paying hiked single menu',
            isDefault: true,
            gain: 0.42,
            loss: 0.64,
            quality: 0.64,
            cost: 0.72,
            austerity: -0.3,
            action: 'maintain_spending',
            normAlignment: 0.35,
            socialSalience: 0.30,
          },
          {
            id: 'value_bundle',
            labelKo: '기본 세트 메뉴 선택',
            labelEn: 'Choose standard value bundle',
            isDefault: false,
            gain: 0.44,
            loss: 0.60,
            quality: 0.66,
            cost: 0.74,
            austerity: -0.25,
            action: 'maintain_spending',
            normAlignment: 0.35,
            socialSalience: 0.35,
          },
          {
            id: 'cut_dining_home',
            labelKo: '외식 축소 및 집밥 전환',
            labelEn: 'Cut dining out and cook at home',
            isDefault: false,
            gain: 0.62,
            loss: 0.18,
            quality: 0.54,
            cost: 0.24,
            austerity: 0.85,
            action: 'cut_discretionary',
            normAlignment: 0.20,
            socialSalience: 0.55,
          },
        ],
      },
      {
        id: 'price_hike_with_bundle_decoy',
        role: 'treatment',
        labelKo: '가격 인상 + 단골 런치 번들 및 대형 디코이 구성',
        labelEn: 'Price hike with loyalty lunch bundle and decoy set',
        options: [
          {
            id: 'regular_visit',
            labelKo: '인상된 단품 식사',
            labelEn: 'Hiked single menu item',
            isDefault: true,
            gain: 0.40,
            loss: 0.60,
            quality: 0.60,
            cost: 0.68,
            austerity: -0.25,
            action: 'maintain_budget',
            normAlignment: 0.35,
            socialSalience: 0.25,
          },
          {
            id: 'value_bundle',
            labelKo: '단골 런치 실속 번들 (스탬프 할인)',
            labelEn: 'Loyalty lunch value bundle',
            isDefault: false,
            gain: 0.84,
            loss: 0.26,
            quality: 0.84,
            cost: 0.46,
            attrs: [0.86, 0.80],
            austerity: 0.15,
            action: 'maintain_budget',
            normAlignment: 0.78,
            socialSalience: 0.82,
          },
          {
            id: 'premium_decoy_set',
            labelKo: '대형 프리미엄 세트 (고가 비교안)',
            labelEn: 'Large premium decoy set',
            isDefault: false,
            gain: 0.52,
            loss: 0.72,
            quality: 0.78,
            cost: 0.92,
            attrs: [0.76, 0.35],
            austerity: -0.60,
            action: 'impulse_spend',
            normAlignment: 0.20,
            socialSalience: 0.15,
          },
          {
            id: 'cut_dining_home',
            labelKo: '외식 축소 및 집밥 전환',
            labelEn: 'Cut dining out and cook at home',
            isDefault: false,
            gain: 0.52,
            loss: 0.24,
            quality: 0.52,
            cost: 0.26,
            attrs: [0.46, 0.74],
            austerity: 0.80,
            action: 'cut_discretionary',
            normAlignment: 0.20,
            socialSalience: 0.30,
          },
        ],
      },
    ],
  }),

  youth_housing_jeonse_wolse: Object.freeze({
    id: 'youth_housing_jeonse_wolse',
    nameKo: '청년 월세 지원 및 전세보증 안전망 정책 RCT',
    nameEn: 'Youth Wolse Rent Subsidy and Jeonse Shield RCT',
    domain: 'housing',
    primaryNorm: 'mutual_aid',
    topic: 'redevelop',
    targetOptionId: 'apply_housing_support',
    arms: [
      {
        id: 'market_rent_baseline',
        role: 'control',
        labelKo: '현행 시장 임차 조건 (대조군)',
        labelEn: 'Baseline market rent conditions (Control)',
        options: [
          {
            id: 'renew_current_lease',
            labelKo: '현재 계약 그대로 연장',
            labelEn: 'Renew current lease as-is',
            isDefault: true,
            gain: 0.45,
            loss: 0.34,
            quality: 0.58,
            cost: 0.55,
            action: 'renew_current',
            normAlignment: 0.30,
            socialSalience: 0.20,
          },
          {
            id: 'apply_housing_support',
            labelKo: '기존 제한적 주거지원 신청',
            labelEn: 'Apply for narrow baseline support',
            isDefault: false,
            gain: 0.42,
            loss: 0.44,
            quality: 0.55,
            cost: 0.52,
            action: 'seek_jeonse',
            normAlignment: 0.45,
            socialSalience: 0.40,
          },
          {
            id: 'downsize_or_relocate',
            labelKo: '외곽 이주 또는 면적 축소',
            labelEn: 'Downsize or move farther out',
            isDefault: false,
            gain: 0.38,
            loss: 0.54,
            quality: 0.44,
            cost: 0.35,
            action: 'downsize_move',
            normAlignment: 0.15,
            socialSalience: 0.25,
          },
        ],
      },
      {
        id: 'youth_wolse_jeonse_shield',
        role: 'treatment',
        labelKo: '월 20만원 월세 지원 + 저리 전세보증 안전망',
        labelEn: '200k KRW/mo Wolse grant plus low-rate Jeonse shield',
        options: [
          {
            id: 'renew_current_lease',
            labelKo: '별도 지원 없이 현재 계약 유지',
            labelEn: 'Renew without support package',
            isDefault: true,
            gain: 0.40,
            loss: 0.38,
            quality: 0.56,
            cost: 0.58,
            action: 'renew_current',
            normAlignment: 0.25,
            socialSalience: 0.20,
          },
          {
            id: 'apply_housing_support',
            labelKo: '청년 월세 지원 및 전세보증 패키지 신청',
            labelEn: 'Enroll in Wolse subsidy and Jeonse shield',
            isDefault: false,
            gain: 0.90,
            loss: 0.18,
            quality: 0.86,
            cost: 0.28,
            action: 'seek_jeonse',
            normAlignment: 0.78,
            socialSalience: 0.86,
            renterBonus: 0.42,
            youthBonus: 0.32,
            highDsrBonus: 0.30,
          },
          {
            id: 'downsize_or_relocate',
            labelKo: '외곽 이주 또는 면적 축소',
            labelEn: 'Downsize or move farther out',
            isDefault: false,
            gain: 0.36,
            loss: 0.56,
            quality: 0.44,
            cost: 0.36,
            action: 'downsize_move',
            normAlignment: 0.15,
            socialSalience: 0.20,
          },
        ],
      },
    ],
  }),

  digital_ai_subscription: Object.freeze({
    id: 'digital_ai_subscription',
    nameKo: '디지털 AI 구독 요금제 티어링 및 디코이 RCT',
    nameEn: 'Digital AI Subscription Tiering and Decoy Pricing RCT',
    domain: 'micro_econ',
    primaryNorm: 'shop_solidarity',
    topic: 'remote',
    targetOptionId: 'subscribe_ai_plus',
    arms: [
      {
        id: 'free_vs_pro',
        role: 'control',
        labelKo: '무료 vs 월 2.9만원 프로 단일 유료안 (대조군)',
        labelEn: 'Free tier vs 29k KRW Pro only (Control)',
        options: [
          {
            id: 'stay_free_tier',
            labelKo: '무료 기본 티어 유지',
            labelEn: 'Stay on free tier',
            isDefault: true,
            gain: 0.56,
            loss: 0.16,
            quality: 0.52,
            cost: 0.10,
            action: 'stick_default',
            normAlignment: 0.30,
            socialSalience: 0.25,
          },
          {
            id: 'subscribe_ai_plus',
            labelKo: '프로 단일 요금제 (월 2.9만원)',
            labelEn: 'Single Pro plan (29k KRW/mo)',
            isDefault: false,
            gain: 0.62,
            loss: 0.58,
            quality: 0.78,
            cost: 0.80,
            payoffs: [-0.45, 0.32, 0.35, 0.38],
            action: 'switch_provider',
            normAlignment: 0.42,
            socialSalience: 0.48,
            digitalBonus: 0.30,
          },
          {
            id: 'switch_open_alt',
            labelKo: '무료 공개 대안 도구 탐색',
            labelEn: 'Use open free alternatives',
            isDefault: false,
            gain: 0.48,
            loss: 0.30,
            quality: 0.56,
            cost: 0.25,
            action: 'cautious_hold',
            normAlignment: 0.35,
            socialSalience: 0.30,
          },
        ],
      },
      {
        id: 'tiered_ai_plus_bundle',
        role: 'treatment',
        labelKo: '월 1.49만원 AI 플러스 중급 티어 + 엔터프라이즈 디코이',
        labelEn: '14.9k KRW AI Plus mid-tier plus Enterprise decoy',
        options: [
          {
            id: 'stay_free_tier',
            labelKo: '무료 기본 티어 유지',
            labelEn: 'Stay on free tier',
            isDefault: true,
            gain: 0.50,
            loss: 0.20,
            quality: 0.48,
            cost: 0.12,
            attrs: [0.46, 0.90],
            action: 'stick_default',
            normAlignment: 0.25,
            socialSalience: 0.22,
          },
          {
            id: 'subscribe_ai_plus',
            labelKo: 'AI 플러스 실속 티어 (월 1.49만원)',
            labelEn: 'Subscribe AI Plus balanced tier (14.9k KRW/mo)',
            isDefault: false,
            gain: 0.84,
            loss: 0.24,
            quality: 0.84,
            cost: 0.44,
            attrs: [0.84, 0.68],
            payoffs: [-0.18, 0.44, 0.48, 0.50],
            action: 'switch_provider',
            normAlignment: 0.66,
            socialSalience: 0.82,
            digitalBonus: 0.38,
            youthBonus: 0.22,
          },
          {
            id: 'pro_tier',
            labelKo: '프로 고급 티어 (월 2.9만원)',
            labelEn: 'Pro advanced tier (29k KRW/mo)',
            isDefault: false,
            gain: 0.68,
            loss: 0.52,
            quality: 0.90,
            cost: 0.80,
            attrs: [0.90, 0.38],
            action: 'accept_fair_offer',
            normAlignment: 0.40,
            socialSalience: 0.35,
          },
          {
            id: 'enterprise_decoy',
            labelKo: '엔터프라이즈 비교안 (월 4.5만원)',
            labelEn: 'Enterprise decoy plan (45k KRW/mo)',
            isDefault: false,
            gain: 0.56,
            loss: 0.78,
            quality: 0.80,
            cost: 0.96,
            attrs: [0.78, 0.18],
            action: 'reject_unfair_offer',
            normAlignment: 0.15,
            socialSalience: 0.10,
          },
        ],
      },
    ],
  }),

  senior_smart_care: Object.freeze({
    id: 'senior_smart_care',
    nameKo: '어르신 스마트 안부 돌봄 및 무더위 쉼터 연계 RCT',
    nameEn: 'Senior Smart Care Check-in and Neighbor Visit RCT',
    domain: 'civic',
    primaryNorm: 'senior_check_in',
    topic: 'local',
    targetOptionId: 'enroll_smart_care',
    arms: [
      {
        id: 'passive_welfare_desk',
        role: 'control',
        labelKo: '주민센터 방문 신청 방식 (대조군)',
        labelEn: 'Passive welfare desk sign-up (Control)',
        options: [
          {
            id: 'stay_independent',
            labelKo: '별도 등록 없이 기존 생활 유지',
            labelEn: 'Stay independent without enrolling',
            isDefault: true,
            gain: 0.52,
            loss: 0.20,
            quality: 0.58,
            cost: 0.20,
            prosocial: 0.0,
            action: 'observe_quietly',
            normAlignment: 0.25,
            socialSalience: 0.20,
          },
          {
            id: 'enroll_smart_care',
            labelKo: '스마트 안부 돌봄 직접 방문 신청',
            labelEn: 'Self-register at welfare desk',
            isDefault: false,
            gain: 0.50,
            loss: 0.38,
            quality: 0.62,
            cost: 0.46,
            prosocial: 0.65,
            action: 'join_local_care',
            normAlignment: 0.68,
            socialSalience: 0.48,
            seniorBonus: 0.24,
          },
          {
            id: 'family_care_only',
            labelKo: '가족 연락에만 의존',
            labelEn: 'Rely on family check-ins only',
            isDefault: false,
            gain: 0.46,
            loss: 0.30,
            quality: 0.54,
            cost: 0.28,
            prosocial: 0.20,
            action: 'follow_advisory',
            normAlignment: 0.30,
            socialSalience: 0.22,
          },
        ],
      },
      {
        id: 'smart_care_community_visit',
        role: 'treatment',
        labelKo: 'AI 일일 안부 + 이웃 돌봄 방문 + 무더위 쉼터 연계',
        labelEn: 'AI daily check-in plus neighbor visitor and shelter link',
        options: [
          {
            id: 'stay_independent',
            labelKo: '별도 등록 없이 기존 생활 유지',
            labelEn: 'Stay independent without enrolling',
            isDefault: true,
            gain: 0.46,
            loss: 0.26,
            quality: 0.54,
            cost: 0.24,
            prosocial: 0.0,
            action: 'observe_quietly',
            normAlignment: 0.20,
            socialSalience: 0.18,
          },
          {
            id: 'enroll_smart_care',
            labelKo: '스마트 안부 돌봄 및 이웃 방문 참여',
            labelEn: 'Enroll in Smart Care community visit',
            isDefault: false,
            gain: 0.88,
            loss: 0.16,
            quality: 0.88,
            cost: 0.20,
            prosocial: 0.90,
            action: 'join_local_care',
            normAlignment: 0.92,
            socialSalience: 0.90,
            seniorBonus: 0.38,
            lonelyBonus: 0.28,
          },
          {
            id: 'family_care_only',
            labelKo: '가족 연락에만 의존',
            labelEn: 'Rely on family check-ins only',
            isDefault: false,
            gain: 0.44,
            loss: 0.32,
            quality: 0.52,
            cost: 0.30,
            prosocial: 0.20,
            action: 'follow_advisory',
            normAlignment: 0.28,
            socialSalience: 0.20,
          },
        ],
      },
    ],
  }),

  regional_relocation_incentive: Object.freeze({
    id: 'regional_relocation_incentive',
    nameKo: '비수도권 정착 지원금 및 원격근무 허브 이주 인센티브 RCT',
    nameEn: 'Regional Relocation Grant and Remote-Work Hub RCT',
    domain: 'housing',
    primaryNorm: 'mutual_aid',
    topic: 'local',
    targetOptionId: 'consider_relocation',
    arms: [
      {
        id: 'no_relocation_support',
        role: 'control',
        labelKo: '이주 인센티브 없음 (대조군)',
        labelEn: 'No relocation support package (Control)',
        options: [
          {
            id: 'stay_current_region',
            labelKo: '현재 거주 지역 유지',
            labelEn: 'Stay in current region',
            isDefault: true,
            gain: 0.64,
            loss: 0.18,
            quality: 0.68,
            cost: 0.30,
            action: 'renew_current',
            normAlignment: 0.35,
            socialSalience: 0.25,
          },
          {
            id: 'consider_relocation',
            labelKo: '비수도권 이주 적극 검토',
            labelEn: 'Actively consider regional relocation',
            isDefault: false,
            gain: 0.38,
            loss: 0.58,
            quality: 0.52,
            cost: 0.65,
            action: 'downsize_move',
            normAlignment: 0.40,
            socialSalience: 0.40,
          },
          {
            id: 'hybrid_remote_stay',
            labelKo: '현 지역 거주하며 원격근무 확대',
            labelEn: 'Stay put with hybrid remote work',
            isDefault: false,
            gain: 0.54,
            loss: 0.28,
            quality: 0.66,
            cost: 0.40,
            remote: 0.70,
            action: 'stay_owner_wait',
            normAlignment: 0.42,
            socialSalience: 0.35,
          },
        ],
      },
      {
        id: 'regional_settlement_package',
        role: 'treatment',
        labelKo: '주거 정착금 + 지방세 감면 + 지역 원격근무 허브 패키지',
        labelEn: 'Housing settlement grant plus local tax break and remote hub',
        options: [
          {
            id: 'stay_current_region',
            labelKo: '현재 거주 지역 유지',
            labelEn: 'Stay in current region',
            isDefault: true,
            gain: 0.58,
            loss: 0.24,
            quality: 0.64,
            cost: 0.36,
            action: 'renew_current',
            normAlignment: 0.30,
            socialSalience: 0.22,
          },
          {
            id: 'consider_relocation',
            labelKo: '정착 패키지 활용 비수도권 이주 검토',
            labelEn: 'Consider relocation with settlement package',
            isDefault: false,
            gain: 0.86,
            loss: 0.32,
            quality: 0.82,
            cost: 0.34,
            remote: 0.65,
            action: 'downsize_move',
            normAlignment: 0.76,
            socialSalience: 0.82,
            renterBonus: 0.36,
            capitalRenterBonus: 0.26,
            digitalBonus: 0.22,
          },
          {
            id: 'hybrid_remote_stay',
            labelKo: '현 지역 거주하며 원격근무 확대',
            labelEn: 'Stay put with hybrid remote work',
            isDefault: false,
            gain: 0.56,
            loss: 0.28,
            quality: 0.66,
            cost: 0.40,
            remote: 0.60,
            action: 'stay_owner_wait',
            normAlignment: 0.42,
            socialSalience: 0.35,
          },
        ],
      },
    ],
  }),
});

export function listDecisionStudioTemplates() {
  return Object.values(DECISION_STUDIO_TEMPLATES).map(tpl => ({
    id: tpl.id,
    nameKo: tpl.nameKo,
    nameEn: tpl.nameEn,
    domain: tpl.domain,
    primaryNorm: tpl.primaryNorm,
    topic: tpl.topic,
    targetOptionId: tpl.targetOptionId,
    arms: tpl.arms.map(a => ({
      id: a.id,
      role: a.role,
      labelKo: a.labelKo,
      labelEn: a.labelEn,
      optionIds: a.options.map(o => o.id),
    })),
  }));
}

// ---------------------------------------------------------------------------
// Virtual Mind Cloning & Cohort Filtering (Strictly Read-Only: liveMutated: false)
// ---------------------------------------------------------------------------
function ageBandOf(age) {
  const a = Number(age) || 35;
  if (a < 30) return '18-29';
  if (a < 40) return '30-39';
  if (a < 50) return '40-49';
  if (a < 60) return '50-59';
  if (a < 70) return '60-69';
  return '70+';
}

function normalizeSidoVal(raw) {
  const s = scrubText(raw || '', 32);
  if (!s) return '서울';
  const low = s.toLowerCase();
  if (Object.hasOwn(SIDO_ALIAS, s)) return SIDO_ALIAS[s];
  if (Object.hasOwn(SIDO_ALIAS, low)) return SIDO_ALIAS[low];
  for (const sido of ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']) {
    if (s.startsWith(sido)) return sido;
  }
  return s;
}

function normalizeSexVal(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'f' || s === 'female' || s === '여' || s === '여성') return '여성';
  return '남성';
}

function liveMindToRecord(id, m) {
  const p = m?.p || {};
  const age = Number.isFinite(p.age) ? p.age : 35;
  const ageBand = typeof p.ageBand === 'string' && p.ageBand ? p.ageBand : ageBandOf(age);
  const sido = normalizeSidoVal(p.sido || p.region || '서울');
  const gu = typeof p.gu === 'string' && p.gu
    ? p.gu
    : (typeof p.region === 'string' && p.region.includes('구') ? p.region.replace(/^서울\s*/, '') : null);
  const incManKrw = Number.isFinite(p.inc) ? p.inc : 420;
  const incomeTier = typeof p.incomeTier === 'string' && p.incomeTier
    ? p.incomeTier
    : (incManKrw < 210 ? 'low' : incManKrw < 360 ? 'mid_low' : incManKrw < 560 ? 'mid' : incManKrw < 800 ? 'mid_high' : 'high');
  const housingTenure = typeof p.housingTenure === 'string' && p.housingTenure ? p.housingTenure : (age >= 55 ? 'owner' : 'wolse');
  const householdType = typeof p.householdType === 'string' && p.householdType ? p.householdType : (p.fz === 1 ? (age >= 60 ? 'single_senior' : 'single_youth') : 'dual_income');
  const dsrRatio = Number.isFinite(p.dsrRatio) ? cl(p.dsrRatio, 0, 0.8) : 0.25;

  const bhEvents = Array.isArray(m?.behavioralHistory?.events)
    ? m.behavioralHistory.events.map(ev => ({
        t: ev.t,
        domain: ev.domain,
        action: ev.action,
        outcome: ev.outcome,
        magnitude: ev.magnitude,
        context: ev.context,
      }))
    : [];
  const reflections = m?.grounding?.expertReflections ? { ...m.grounding.expertReflections } : null;
  const reflectionNodes = Array.isArray(m?.reflectionTree?.nodes)
    ? m.reflectionTree.nodes.map(n => ({ level: n.level, theme: n.theme, text: n.text }))
    : [];

  return {
    id: String(id),
    name: scrubText(p.name || id, 32),
    age,
    ageBand,
    sex: normalizeSexVal(p.sex),
    sido,
    gu,
    sigunguType: p.sigunguType || (sido === '서울' ? 'seoul_gu' : 'city_si'),
    employed: p.emp !== undefined ? Boolean(p.emp) : true,
    employmentStatus: p.emp === false ? (age >= 65 ? 'retired' : 'jobseeker') : 'employed',
    job: scrubText(p.job || '직장인', 32),
    ksco: p.ksco || null,
    ksic: p.ksic || null,
    ksicCode: p.ksicCode || null,
    incomeTier,
    incManKrw,
    householdType,
    fz: Number.isInteger(p.fz) ? p.fz : 2,
    housingTenure,
    dsrRatio,
    workH: Number.isFinite(p.workH) ? p.workH : 40,
    commH: Number.isFinite(p.commH) ? p.commH : 0.7,
    speechRegister: p.speechRegister || '해요체',
    hobbies: Array.isArray(p.hobbies) ? p.hobbies.slice() : [],
    digitalAdoption: m?.deepPersona?.digitalAdoption ? { ...m.deepPersona.digitalAdoption } : { genAi2024: false, genAi2025: age < 45, shortForm2024: true, shortForm2025: true },
    psyche: m?.psyche
      ? {
          b5: Array.isArray(m.psyche.b5)
            ? { O: m.psyche.b5[0], C: m.psyche.b5[1], E: m.psyche.b5[2], A: m.psyche.b5[3], N: m.psyche.b5[4] }
            : (m.psyche.b5 || { O: 0, C: 0, E: 0, A: 0, N: 0 }),
          jeong: Number.isFinite(m.psyche.jeong) ? m.psyche.jeong : 55,
          nunchi: Number.isFinite(m.psyche.nunchi) ? m.psyche.nunchi : 55,
          lifeSat: Number.isFinite(m.psyche.ls) ? m.psyche.ls : 6.4,
          lonely: Boolean(m.psyche.lonely),
          stress: Boolean(m.psyche.stress),
          iso: Boolean(m.psyche.iso),
          trust: Boolean(m.psyche.trust),
        }
      : null,
    boundedRationality: m?.deepPersona?.boundedRationality ? { ...m.deepPersona.boundedRationality } : null,
    interview: { questions: [], reflections },
    reflectionNodes,
    behavioralHistory: bhEvents,
    opinions: m?.opinions ? { ...m.opinions } : null,
    cognitiveRole: m?.cognitive?.role || null,
    cognitiveNorms: m?.cognitive?.norms ? { ...m.cognitive.norms } : null,
    sourceKind: 'live_mind',
  };
}

function recordToVirtualMind(entry, worldBrief) {
  const cloned = entry.sourceKind === 'live_mind'
    ? entry
    : {
        ...entry,
        ...cloneDeepPersonaForMind(entry),
      };
  const p = cloned.profile || {
    name: cloned.name,
    age: cloned.age,
    ageBand: cloned.ageBand,
    sex: cloned.sex === '여성' ? '여' : '남',
    sido: cloned.sido,
    gu: cloned.gu,
    region: cloned.gu ? `서울 ${cloned.gu}` : cloned.sido,
    job: cloned.job,
    ksco: cloned.ksco,
    ksic: cloned.ksic,
    ksicCode: cloned.ksicCode,
    incomeTier: cloned.incomeTier,
    inc: cloned.incManKrw,
    householdType: cloned.householdType,
    fz: cloned.fz,
    housingTenure: cloned.housingTenure,
    dsrRatio: cloned.dsrRatio,
    workH: cloned.workH,
    commH: cloned.commH,
    emp: cloned.employed,
    speechRegister: cloned.speechRegister,
    hobbies: Array.isArray(cloned.hobbies) ? cloned.hobbies.slice() : [],
  };

  let psyche;
  if (cloned.psyche && cloned.psyche.b5) {
    const b5 = cloned.psyche.b5;
    const b5Arr = Array.isArray(b5) ? b5.slice(0, 5) : [b5.O ?? 0, b5.C ?? 0, b5.E ?? 0, b5.A ?? 0, b5.N ?? 0];
    psyche = {
      b5: b5Arr,
      traits: { O: b5Arr[0], C: b5Arr[1], E: b5Arr[2], A: b5Arr[3], N: b5Arr[4] },
      jeong: cloned.psyche.jeong ?? 55,
      nunchi: cloned.psyche.nunchi ?? 55,
      ls: cloned.psyche.lifeSat ?? 6.4,
      lonely: Boolean(cloned.psyche.lonely),
      stress: Boolean(cloned.psyche.stress),
      iso: Boolean(cloned.psyche.iso),
      trust: Boolean(cloned.psyche.trust),
      src: cloned.psyche.stressSource || 'none',
    };
  } else {
    psyche = computeMindPsyche(cloned.id, p, worldBrief || {});
  }

  const br = cloned.boundedRationality || null;
  const biasProfile = {
    lossAversion: br ? cl((br.lossAversionLambda - 1.4) / 1.8, 0.2, 0.95) : 0.55,
    statusQuoBias: br ? cl(br.statusQuoBias, 0.15, 0.95) : 0.50,
    trustPrior: psyche.trust ? 0.68 : 0.42,
  };

  const opinions = cloned.opinions
    ? { ...cloned.opinions }
    : initMindOpinions(cloned.id, p.age, psyche.traits || {});

  const vm = {
    id: String(cloned.id),
    p,
    meta: {
      ageBand: cloned.ageBand || ageBandOf(p.age),
      sex: cloned.sex || normalizeSexVal(p.sex),
      sido: cloned.sido || '서울',
      gu: cloned.gu ?? null,
      incomeTier: cloned.incomeTier || 'mid',
      housingTenure: cloned.housingTenure || 'wolse',
      householdType: cloned.householdType || 'dual_income',
      ksic: cloned.ksic || null,
      ksicCode: cloned.ksicCode || null,
      ksco: cloned.ksco || null,
      dsrRatio: Number.isFinite(cloned.dsrRatio) ? cloned.dsrRatio : 0.25,
      employed: Boolean(cloned.employed ?? p.emp ?? true),
      speechRegister: cloned.speechRegister || '해요체',
      digitalAdoption: cloned.digitalAdoption ? { ...cloned.digitalAdoption } : { genAi2024: false, genAi2025: false, shortForm2024: true, shortForm2025: true },
      boundedRationality: br ? { ...br } : null,
      reflections: cloned.reflections || cloned.interview?.reflections ? { ...(cloned.reflections || cloned.interview.reflections) } : null,
    },
    psyche,
    opinions,
    ties: {},
    grounding: {
      id: String(cloned.id),
      source: cloned.sourceKind === 'live_mind' ? 'live_clone' : 'deep_corpus',
      biasProfile,
      expertReflections: cloned.reflections || cloned.interview?.reflections ? { ...(cloned.reflections || cloned.interview.reflections) } : {},
    },
    reflectionNodes: Array.isArray(cloned.reflectionNodes) ? cloned.reflectionNodes.map(n => ({ ...n })) : [],
    reflectionShift: 0,
    peerExposure: Object.create(null),
    peerValence: Object.create(null),
    womContacts: 0,
    lastChoiceId: null,
    lastNetUtility: 0,
  };

  const bhSeed = Array.isArray(cloned.behavioralHistory) && cloned.behavioralHistory.length > 0
    ? { v: 1, n: cloned.behavioralHistory.length, q: cloned.behavioralHistory.length, e: cloned.behavioralHistory }
    : null;
  vm.behavioralHistory = createBehavioralHistory(vm, bhSeed, worldBrief || null);
  const cogSeed = cloned.cognitiveRole || cloned.cognitiveNorms
    ? { role: cloned.cognitiveRole || undefined, norms: cloned.cognitiveNorms || undefined }
    : null;
  vm.cognitive = createCognitiveState(vm, cogSeed, worldBrief || null);
  return vm;
}

function parseFilterList(raw, name) {
  if (raw === undefined || raw === null) return { ok: true, list: null };
  const arr = Array.isArray(raw) ? raw : [raw];
  if (arr.length > MAX_FILTER_VALUES) return { ok: false, error: `cohort.${name} exceeds ${MAX_FILTER_VALUES} items` };
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    if (!Object.hasOwn(arr, i)) return { ok: false, error: `cohort.${name}[${i}] is a sparse array hole` };
    const v = arr[i];
    if (typeof v === 'string') {
      const s = scrubText(v, 48);
      if (s) out.push(s);
    } else {
      return { ok: false, error: `cohort.${name}[${i}] must be a string` };
    }
  }
  return { ok: true, list: out.length > 0 ? out : null };
}

function filterCohortRecords(records, cohortSpec) {
  const f = cohortSpec || {};
  const sidos = f.sido ? f.sido.map(normalizeSidoVal) : null;
  const gus = f.gu ? f.gu.map(g => (g.endsWith('구') ? g : `${g}구`)) : null;
  let ageBands = null;
  if (f.ageBand) {
    ageBands = [];
    for (const ab of f.ageBand) {
      if (ab === '60+') ageBands.push('60-69', '70+');
      else ageBands.push(ab);
    }
  }
  const sexes = f.sex ? f.sex.map(normalizeSexVal) : null;
  const incomeTiers = f.incomeTier || null;
  const housingTenures = f.housingTenure || null;
  const householdTypes = f.householdType || null;
  const ksics = f.ksic ? f.ksic.map(x => x.toUpperCase()) : null;
  const kscos = f.ksco || null;
  const registers = f.speechRegister || null;
  const roles = f.role ? f.role.map(x => x.toLowerCase()) : null;
  const empFilter = typeof f.employed === 'boolean' ? f.employed : null;

  const out = [];
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (sidos && !sidos.includes(r.sido)) continue;
    if (gus && (!r.gu || !gus.includes(r.gu))) continue;
    if (ageBands && !ageBands.includes(r.ageBand)) continue;
    if (sexes && !sexes.includes(r.sex)) continue;
    if (incomeTiers && !incomeTiers.includes(r.incomeTier)) continue;
    if (housingTenures && !housingTenures.includes(r.housingTenure)) continue;
    if (householdTypes && !householdTypes.includes(r.householdType)) continue;
    if (ksics) {
      const code = (r.ksicCode || '').toUpperCase();
      const label = (r.ksic || '').toUpperCase();
      if (!ksics.includes(code) && !ksics.includes(label)) continue;
    }
    if (kscos && (!r.ksco || !kscos.includes(r.ksco))) continue;
    if (registers && !registers.includes(r.speechRegister)) continue;
    if (empFilter !== null && Boolean(r.employed) !== empFilter) continue;
    if (roles) {
      const cogRole = r.cognitiveRole || '';
      const hay = `${cogRole} ${r.job || ''} ${r.employmentStatus || ''} ${r.ksco || ''}`.toLowerCase();
      if (!roles.some(q => hay.includes(q))) continue;
    }
    out.push(r);
  }
  return out;
}

function computeCitizenWeights(records, weighting) {
  const n = records.length;
  if (n === 0) return { weights: [], demographicWeights: {} };
  const bandCounts = {};
  for (const r of records) {
    bandCounts[r.ageBand] = (bandCounts[r.ageBand] || 0) + 1;
  }
  if (weighting === 'unweighted') {
    const w = 1 / n;
    const demographicWeights = {};
    for (const [b, c] of Object.entries(bandCounts)) demographicWeights[b] = roundN(c / n, 5);
    return { weights: new Array(n).fill(w), demographicWeights };
  }

  let presentMass = 0;
  for (const b of Object.keys(bandCounts)) {
    presentMass += KOSIS_AGE_BAND_WEIGHTS_6[b] || (1 / 6);
  }
  const effectiveBandWeights = {};
  for (const b of Object.keys(bandCounts)) {
    effectiveBandWeights[b] = (KOSIS_AGE_BAND_WEIGHTS_6[b] || (1 / 6)) / (presentMass || 1);
  }
  const weights = records.map(r => effectiveBandWeights[r.ageBand] / bandCounts[r.ageBand]);
  const wSum = weights.reduce((a, b) => a + b, 0) || 1;
  const normWeights = weights.map(w => w / wSum);
  const demographicWeights = {};
  for (const [b, w] of Object.entries(effectiveBandWeights)) demographicWeights[b] = roundN(w, 5);
  return { weights: normWeights, demographicWeights };
}

// ---------------------------------------------------------------------------
// Arm / Option Validation (Template or Custom Mode)
// ---------------------------------------------------------------------------
function sanitizeOption(rawOpt, idx, domain) {
  if (!isPlainObj(rawOpt)) return { ok: false, error: `option[${idx}] must be a plain object` };
  const rawId = Object.hasOwn(rawOpt, 'id') ? rawOpt.id : undefined;
  let id = `opt_${idx + 1}`;
  if (typeof rawId === 'string' && rawId.trim()) {
    const trimmed = rawId.trim();
    const cleaned = scrubText(trimmed, MAX_ID_LEN).replace(/\s+/g, '_');
    if (FORBIDDEN_OBJECT_KEYS.has(trimmed) || FORBIDDEN_OBJECT_KEYS.has(cleaned)) {
      return { ok: false, error: `option[${idx}].id '${cleaned}' is forbidden` };
    }
    if (cleaned) id = cleaned;
  }
  const rawLabelKo = Object.hasOwn(rawOpt, 'labelKo') ? rawOpt.labelKo : undefined;
  const rawLabelEn = Object.hasOwn(rawOpt, 'labelEn') ? rawOpt.labelEn : undefined;
  const rawAct = Object.hasOwn(rawOpt, 'action') ? rawOpt.action : undefined;
  const rawNormA = Object.hasOwn(rawOpt, 'normAlignment') ? rawOpt.normAlignment : undefined;
  const rawSal = Object.hasOwn(rawOpt, 'socialSalience') ? rawOpt.socialSalience : undefined;

  const out = {
    id,
    labelKo: (typeof rawLabelKo === 'string' && rawLabelKo.trim() ? scrubText(rawLabelKo, 80) : '') || id,
    labelEn: (typeof rawLabelEn === 'string' && rawLabelEn.trim() ? scrubText(rawLabelEn, 80) : '') || id,
    isDefault: Boolean(Object.hasOwn(rawOpt, 'isDefault') ? rawOpt.isDefault : false),
    domain,
    action: typeof rawAct === 'string' && rawAct.trim() ? scrubText(rawAct, 32).toLowerCase() : '',
    normAlignment: typeof rawNormA === 'number' && Number.isFinite(rawNormA) ? cl(rawNormA, -1, 1) : 0.35,
    socialSalience: typeof rawSal === 'number' && Number.isFinite(rawSal) ? cl(rawSal, 0, 1) : 0.45,
  };
  if (Object.hasOwn(rawOpt, 'gain') && typeof rawOpt.gain === 'number' && Number.isFinite(rawOpt.gain)) out.gain = cl(rawOpt.gain, -10, 10);
  if (Object.hasOwn(rawOpt, 'loss') && typeof rawOpt.loss === 'number' && Number.isFinite(rawOpt.loss)) out.loss = cl(rawOpt.loss, 0, 10);
  if (Object.hasOwn(rawOpt, 'netValue') && typeof rawOpt.netValue === 'number' && Number.isFinite(rawOpt.netValue)) out.netValue = cl(rawOpt.netValue, -10, 10);
  if (Object.hasOwn(rawOpt, 'quality') && typeof rawOpt.quality === 'number' && Number.isFinite(rawOpt.quality)) out.quality = cl(rawOpt.quality, 0, 10);
  if (Object.hasOwn(rawOpt, 'cost') && typeof rawOpt.cost === 'number' && Number.isFinite(rawOpt.cost)) out.cost = cl(rawOpt.cost, 0, 10);
  if (Object.hasOwn(rawOpt, 'austerity') && typeof rawOpt.austerity === 'number' && Number.isFinite(rawOpt.austerity)) out.austerity = cl(rawOpt.austerity, -1, 1);
  if (Object.hasOwn(rawOpt, 'remote') && typeof rawOpt.remote === 'number' && Number.isFinite(rawOpt.remote)) out.remote = cl(rawOpt.remote, -1, 1);
  if (Object.hasOwn(rawOpt, 'prosocial') && typeof rawOpt.prosocial === 'number' && Number.isFinite(rawOpt.prosocial)) out.prosocial = cl(rawOpt.prosocial, -1, 1);
  if (Object.hasOwn(rawOpt, 'riskLevel') && typeof rawOpt.riskLevel === 'number' && Number.isFinite(rawOpt.riskLevel)) out.riskLevel = cl(rawOpt.riskLevel, -1, 1);
  if (Object.hasOwn(rawOpt, 'attrs') && Array.isArray(rawOpt.attrs) && rawOpt.attrs.length >= 2) {
    out.attrs = rawOpt.attrs.slice(0, 6).map(v => (typeof v === 'number' && Number.isFinite(v) ? cl(v, -10, 10) : 0));
  }
  if (Object.hasOwn(rawOpt, 'payoffs') && Array.isArray(rawOpt.payoffs) && rawOpt.payoffs.length >= 2) {
    out.payoffs = rawOpt.payoffs.slice(0, 12).map(v => (typeof v === 'number' && Number.isFinite(v) ? cl(v, -10, 10) : 0));
  }
  for (const bonusKey of ['youthBonus', 'commuterBonus', 'seoulBonus', 'renterBonus', 'highDsrBonus', 'digitalBonus', 'seniorBonus', 'lonelyBonus', 'capitalRenterBonus']) {
    if (Object.hasOwn(rawOpt, bonusKey) && typeof rawOpt[bonusKey] === 'number' && Number.isFinite(rawOpt[bonusKey])) {
      out[bonusKey] = cl(rawOpt[bonusKey], -2, 2);
    }
  }
  return { ok: true, option: out };
}

function sanitizeCustomArms(rawArms, domain) {
  if (!Array.isArray(rawArms) || rawArms.length < 1 || rawArms.length > MAX_ARMS) {
    return { ok: false, error: `arms must be an array of 1 to ${MAX_ARMS} arm objects` };
  }
  const arms = [];
  const seenArmIds = new Set();
  for (let i = 0; i < rawArms.length; i++) {
    if (!Object.hasOwn(rawArms, i)) return { ok: false, error: `arms[${i}] is a sparse array hole` };
    const ra = rawArms[i];
    if (!isPlainObj(ra)) return { ok: false, error: `arms[${i}] must be a plain object` };
    const rawId = Object.hasOwn(ra, 'id') ? ra.id : undefined;
    let id = i === 0 ? 'control' : `treatment_${i}`;
    if (typeof rawId === 'string' && rawId.trim()) {
      const trimmed = rawId.trim();
      const cleaned = scrubText(trimmed, MAX_ID_LEN).replace(/\s+/g, '_');
      if (FORBIDDEN_OBJECT_KEYS.has(trimmed) || FORBIDDEN_OBJECT_KEYS.has(cleaned)) {
        return { ok: false, error: `arms[${i}].id '${cleaned}' is forbidden` };
      }
      if (cleaned) id = cleaned;
    }
    if (seenArmIds.has(id)) return { ok: false, error: `duplicate arm id: ${id}` };
    seenArmIds.add(id);

    const rawRole = Object.hasOwn(ra, 'role') ? ra.role : undefined;
    const role = rawRole === 'control' || rawRole === 'treatment'
      ? rawRole
      : (i === 0 ? 'control' : 'treatment');
    const rawOpts = Object.hasOwn(ra, 'options') ? ra.options : undefined;
    if (!Array.isArray(rawOpts) || rawOpts.length < MIN_OPTIONS || rawOpts.length > MAX_OPTIONS) {
      return { ok: false, error: `arms[${i}].options must contain ${MIN_OPTIONS} to ${MAX_OPTIONS} options` };
    }
    const options = [];
    const seenOptIds = new Set();
    for (let j = 0; j < rawOpts.length; j++) {
      if (!Object.hasOwn(rawOpts, j)) return { ok: false, error: `arms[${i}].options[${j}] is a sparse array hole` };
      const so = sanitizeOption(rawOpts[j], j, domain);
      if (!so.ok) return so;
      if (seenOptIds.has(so.option.id)) return { ok: false, error: `duplicate option id '${so.option.id}' in arm '${id}'` };
      seenOptIds.add(so.option.id);
      options.push(so.option);
    }
    const rawLKo = Object.hasOwn(ra, 'labelKo') ? ra.labelKo : undefined;
    const rawLEn = Object.hasOwn(ra, 'labelEn') ? ra.labelEn : undefined;
    arms.push({
      id,
      role,
      labelKo: (typeof rawLKo === 'string' && rawLKo.trim() ? scrubText(rawLKo, 80) : '') || id,
      labelEn: (typeof rawLEn === 'string' && rawLEn.trim() ? scrubText(rawLEn, 80) : '') || id,
      options,
    });
  }
  return { ok: true, arms };
}

// ---------------------------------------------------------------------------
// Citizen Choice & Multi-Wave Social Diffusion Engine
// ---------------------------------------------------------------------------
function customizeOptionsForCitizen(armOptions, vm, domain) {
  const m = vm.meta;
  const br = m.boundedRationality;
  const elastScale = br ? cl(Math.abs(br.priceElasticity) / 1.05, 0.4, 2.0) : 1.0;
  const isYouth = m.ageBand === '18-29' || m.ageBand === '30-39';
  const isSenior = m.ageBand === '60-69' || m.ageBand === '70+';
  const isRenter = m.housingTenure === 'wolse' || m.housingTenure === 'jeonse';
  const isCapital = CAPITAL_SIDOS.has(m.sido);

  return armOptions.map(opt => {
    let gain = opt.gain ?? 0.5;
    let loss = opt.loss ?? 0.3;

    // Context-sensitive heterogeneous payoff adjustment
    if (opt.youthBonus && isYouth) gain += opt.youthBonus;
    if (opt.commuterBonus && (vm.p.commH || 0) >= 0.65) gain += opt.commuterBonus * cl(vm.p.commH / 1.0, 0.5, 1.4);
    if (opt.seoulBonus && m.sido === '서울') gain += opt.seoulBonus;
    if (opt.renterBonus && isRenter) gain += opt.renterBonus;
    if (opt.highDsrBonus && m.dsrRatio >= 0.30) gain += opt.highDsrBonus * cl(m.dsrRatio / 0.35, 0.7, 1.5);
    if (opt.digitalBonus && (m.digitalAdoption?.genAi2025 || m.ksicCode === 'ICT' || m.ksicCode === 'PRO')) gain += opt.digitalBonus;
    if (opt.seniorBonus && isSenior) gain += opt.seniorBonus;
    if (opt.lonelyBonus && vm.psyche?.lonely) gain += opt.lonelyBonus;
    if (opt.capitalRenterBonus && isCapital && isRenter) gain += opt.capitalRenterBonus;

    // Price elasticity scales perceived loss on higher-cost options
    if ((opt.cost ?? 0) > 0.45) {
      loss = cl(loss * (0.75 + 0.25 * elastScale), 0, 4);
    }

    return {
      ...opt,
      domain,
      gain: roundN(gain, 4),
      loss: roundN(loss, 4),
    };
  });
}

function buildMatchedContactSchedule(cohortSize, vmList, seed, waves) {
  const schedule = [];
  const maxPairs = Math.min(Math.floor(cohortSize / 2), 180);
  for (let w = 2; w <= waves; w++) {
    const order = Array.from({ length: cohortSize }, (_, i) => i);
    // Deterministic hash sort grouped gently by sido/gu for realistic spatial clustering
    order.sort((a, b) => {
      const ka = `${seed}:w${w}:ord:${vmList[a].meta.sido}:${vmList[a].id}`;
      const kb = `${seed}:w${w}:ord:${vmList[b].meta.sido}:${vmList[b].id}`;
      return hashStr(ka) - hashStr(kb);
    });
    const pairs = [];
    for (let k = 0; k + 1 < order.length && pairs.length < maxPairs; k += 2) {
      const i = order[k];
      const j = order[k + 1];
      const layer = classifyContactLayer(vmList[i], vmList[j], seed, w);
      pairs.push([i, j, layer]);
    }
    schedule.push(pairs);
  }
  return schedule;
}

function softmaxProbs(utils, temperature = 0.55) {
  const t = Math.max(0.15, temperature);
  let maxU = -Infinity;
  for (let i = 0; i < utils.length; i++) {
    if (utils[i] > maxU) maxU = utils[i];
  }
  const exps = new Array(utils.length);
  let sum = 0;
  for (let i = 0; i < utils.length; i++) {
    const e = Math.exp(cl((utils[i] - maxU) / t, -30, 30));
    exps[i] = e;
    sum += e;
  }
  return exps.map(e => (sum > 0 ? e / sum : 1 / utils.length));
}

function evaluateCitizenWaveChoice(vm, arm, domain, primaryNorm, wave, seed, isStaticWave) {
  const customOpts = customizeOptionsForCitizen(arm.options, vm, domain);
  // Dynamic reflection cue softens status-quo friction when positive social proof accumulates
  const sqScale = isStaticWave ? 1.0 : cl(1.0 - 0.35 * Math.max(0, vm.reflectionShift), 0.55, 1.15);
  const brRes = evaluateBoundedRationalChoice(
    vm,
    { domain, options: customOpts },
    { historyEnabled: true, sqScale, temperature: 0.60 },
  );

  const normLevel = vm.cognitive?.norms?.[primaryNorm] ?? 0.5;
  const nunchiFactor = cl((vm.psyche?.nunchi ?? 55) / 100, 0.2, 0.95);
  const sdbFactor = vm.meta.boundedRationality?.socialDesirabilityBias ?? 0.35;

  const finalUtils = [];
  const components = [];
  for (let i = 0; i < customOpts.length; i++) {
    const opt = customOpts[i];
    const dec = brRes.decomposition[i];
    const brU = dec ? dec.boundedRationalUtility : 0;

    // PIANO civic norm alignment term
    const normComp = (opt.normAlignment ?? 0.3) * (normLevel - 0.35) * 0.55;
    // Clone-local reflection salience term
    const reflComp = opt.isDefault ? -0.25 * vm.reflectionShift : 0.32 * vm.reflectionShift * (opt.socialSalience ?? 0.5);
    // Multi-wave social-world WoM term (strictly 0 on Wave 1 static!)
    let womComp = 0;
    if (!isStaticWave) {
      const peerExp = vm.peerExposure[opt.id] || 0;
      const peerVal = vm.peerValence[opt.id] || 0;
      womComp = (0.55 * nunchiFactor + 0.35 * sdbFactor) * (opt.socialSalience ?? 0.5) * (0.72 * peerExp + 0.45 * peerVal);
    }

    const totalU = brU + normComp + reflComp + womComp;
    finalUtils.push(totalU);
    components.push({
      id: opt.id,
      brU,
      prospect: dec?.prospectComponent ?? 0,
      hyperbolic: dec?.hyperbolicComponent ?? 0,
      statusQuo: dec?.statusQuoComponent ?? 0,
      decoy: dec?.decoyComponent ?? 0,
      history: dec?.historyComponent ?? 0,
      demographic: dec?.demographicComponent ?? 0,
      norm: normComp,
      reflection: reflComp,
      wom: womComp,
      totalU,
      hyperRationalUtility: dec?.hyperRationalUtility ?? 0,
    });
  }

  const probs = softmaxProbs(finalUtils, 0.58);
  // Deterministic matched CRN draw keyed ONLY on (seed, wave, citizenId)
  const drawU = u01(`${seed}:ds:w${wave}:c:${vm.id}`);
  let chosenIdx = probs.length - 1;
  let acc = 0;
  for (let i = 0; i < probs.length; i++) {
    acc += probs[i];
    if (drawU < acc) {
      chosenIdx = i;
      break;
    }
  }
  const chosenOpt = customOpts[chosenIdx];
  const chosenComp = components[chosenIdx];

  // Hyper-rational benchmark choice (for divergence tracking)
  let hrBestIdx = 0;
  for (let i = 1; i < components.length; i++) {
    if (components[i].hyperRationalUtility > components[hrBestIdx].hyperRationalUtility) hrBestIdx = i;
  }

  vm.lastChoiceId = chosenOpt.id;
  vm.lastNetUtility = cl(chosenComp.totalU, -2, 2);

  return {
    chosenId: chosenOpt.id,
    chosenIdx,
    chosenOpt,
    probs,
    components,
    hyperRationalDiverged: chosenIdx !== hrBestIdx,
    profile: brRes.profile,
  };
}

function runSocialDiffusionStep(vmList, pairs, domain, primaryNorm, topic, wave, seed, worldBrief) {
  const layerEncounters = Object.fromEntries(CONTACT_LAYERS.map(l => [l, 0]));
  for (let k = 0; k < pairs.length; k++) {
    const [i, j, layer] = pairs[k];
    const a = vmList[i];
    const b = vmList[j];
    layerEncounters[layer] = (layerEncounters[layer] || 0) + 1;

    const baseW = LAYER_WOM_WEIGHTS[layer] || 0.15;
    const opA = a.opinions?.[topic] ?? 0;
    const opB = b.opinions?.[topic] ?? 0;
    const withinConfidence = Math.abs(opA - opB) < 0.85;

    // 1. PIANO civic norm diffusion across 5-layer Korean contact network
    diffuseCivicNorms(a, b, layer, wave * 24, seed, { worldBrief, normsEnabled: true });

    // 2. Bidirectional Word-of-Mouth (WoM) propagation of choice experience
    const transfer = (src, dst) => {
      if (!src.lastChoiceId || !withinConfidence) return;
      const nunchi = cl((dst.psyche?.nunchi ?? 55) / 100, 0.25, 0.95);
      const jeong = cl((dst.psyche?.jeong ?? 55) / 100, 0.25, 0.95);
      const alpha = cl(baseW * (0.55 + 0.30 * nunchi + 0.15 * jeong), 0.04, 0.45);
      const cid = src.lastChoiceId;
      const prevExp = dst.peerExposure[cid] || 0;
      const prevVal = dst.peerValence[cid] || 0;
      dst.peerExposure[cid] = cl(prevExp * (1 - alpha) + alpha, 0, 1);
      const srcValence = cl(src.lastNetUtility * 0.45, -1, 1);
      dst.peerValence[cid] = cl(prevVal * (1 - alpha) + alpha * srcValence, -1, 1);
      dst.womContacts += 1;

      // Gentle reflection cue & norm lift when trusted peer shares positive adoption experience
      const reflDelta = alpha * srcValence * 0.35;
      dst.reflectionShift = cl(dst.reflectionShift * 0.85 + reflDelta, -0.35, 0.35);
      if (dst.cognitive?.norms && Object.hasOwn(dst.cognitive.norms, primaryNorm)) {
        dst.cognitive.norms[primaryNorm] = cl(dst.cognitive.norms[primaryNorm] + 0.06 * alpha * srcValence, 0.05, 0.98);
      }
    };
    transfer(a, b);
    transfer(b, a);
  }

  // 3. Update clone-local PIANO goals/norms and compact behavioral history after social round
  for (let i = 0; i < vmList.length; i++) {
    const vm = vmList[i];
    if (vm.womContacts >= 2 && vm.lastChoiceId) {
      const action = vm.lastChoiceAction || 'maintain_budget';
      recordBehavioralEvent(
        vm,
        {
          t: wave * 24,
          domain,
          action,
          outcome: roundN(cl(vm.lastNetUtility * 0.4, -1, 1), 3),
          magnitude: 0.42,
          context: `ds_wave_${wave}`,
        },
        { dedupKey: `ds:${wave}:${vm.id}` },
      );
      if (vm.reflectionNodes.length < 12) {
        const theme = classifyTheme(domain) || REFLECTION_THEMES[0];
        vm.reflectionNodes.push({
          level: 1,
          theme,
          text: `wave_${wave}_${vm.lastChoiceId}`,
        });
      }
    }
    evaluateRoleAndNorms(vm, worldBrief || {});
    arbitrateGoals(vm, worldBrief || {});
  }

  return layerEncounters;
}

function summarizeArmSeedMetric(perSeedVals, perSeedWithinVars, loBound, hiBound) {
  const S = perSeedVals.length;
  const mean = perSeedVals.reduce((a, b) => a + b, 0) / S;
  const withinVar = perSeedWithinVars.reduce((a, b) => a + b, 0) / S;
  let seedVar = 0;
  let sd = 0;
  if (S >= 2) {
    let sq = 0;
    for (let i = 0; i < S; i++) sq += (perSeedVals[i] - mean) ** 2;
    sd = Math.sqrt(sq / (S - 1));
    seedVar = sq / (S * (S - 1));
  }
  const se = Math.sqrt(Math.max(0, seedVar + withinVar));
  const lo = cl(mean - 1.96 * se, loBound, hiBound);
  const hi = cl(mean + 1.96 * se, loBound, hiBound);
  return {
    mean: roundN(mean, 4),
    sd: roundN(sd, 4),
    se: roundN(se, 4),
    ci95: [roundN(lo, 4), roundN(hi, 4)],
  };
}

function computeWhyAndMechanisms(ctrlLastRun, treatLastRun, targetOptionId, records) {
  const factorDefs = [
    ['prospect', '전망이론 손실회피 및 순편익', 'Prospect theory loss aversion and net payoff'],
    ['statusQuo', '현상유지 기본값 편향', 'Status-quo default inertia'],
    ['history', '장기 행동 이력 관성', 'Longitudinal behavioral history affinity'],
    ['wom', '5계층 네트워크 입소문 확산', '5-layer contact word-of-mouth diffusion'],
    ['norm', 'PIANO 시민 규범 동조', 'PIANO civic norm alignment'],
    ['decoy', '비대칭 우위 및 타협 효과', 'Asymmetric dominance and compromise effect'],
    ['hyperbolic', '현재 편향 할인', 'Hyperbolic present-bias discounting'],
    ['reflection', '성찰 기억 및 경험 재평가', 'Reflection memory cue update'],
    ['demographic', '인구통계 기반 성향', 'Demographic baseline propensity'],
  ];

  const sums = Object.fromEntries(factorDefs.map(([k]) => [k, 0]));
  let totalAbs = 0;
  let histAbs = 0;
  let lamSum = 0;
  let sqSum = 0;
  let pbSum = 0;
  let decSum = 0;
  let divCount = 0;

  const adopters = [];
  const resisters = [];

  for (let i = 0; i < treatLastRun.choices.length; i++) {
    const tr = treatLastRun.choices[i];
    const ct = ctrlLastRun.choices[i];
    const rec = records[i];
    const tComp = tr.components.find(c => c.id === targetOptionId) || tr.components[0];
    const cComp = ct.components.find(c => c.id === targetOptionId) || ct.components[0];
    if (tComp) {
      for (const [k] of factorDefs) {
        const diff = (tComp[k] || 0) - (cComp?.[k] || 0);
        const val = k === 'wom' || k === 'norm' || k === 'history' || k === 'statusQuo' ? (tComp[k] || 0) : diff;
        sums[k] += val;
        totalAbs += Math.abs(val);
        if (k === 'history') histAbs += Math.abs(val);
      }
    }
    lamSum += tr.profile?.lossAversionLambda ?? 2.1;
    sqSum += tr.profile?.statusQuoBias ?? 0.5;
    pbSum += tr.profile?.presentBiasBeta ?? 0.8;
    decSum += tr.profile?.decoySensitivity ?? 0.4;
    if (tr.hyperRationalDiverged) divCount += 1;

    const bhFeat = extractBehavioralHistoryFeatures(treatLastRun.vms[i]);
    const domAction = bhFeat?.domains?.[treatLastRun.domain]?.dominantAction || 'maintain_budget';
    const isTarget = tr.chosenId === targetOptionId;
    const refEco = rec.interview?.reflections?.economist || '';

    if (isTarget && adopters.length < 3) {
      adopters.push({
        citizenId: rec.id,
        ageBand: rec.ageBand,
        sido: rec.sido,
        incomeTier: rec.incomeTier,
        housingTenure: rec.housingTenure,
        role: treatLastRun.vms[i].cognitive?.role || 'quiet_observer',
        dominantHistoryAction: domAction,
        rationaleKo: scrubText(
          `${rec.sido} ${rec.ageBand} ${rec.housingTenure} 시민은 과거 ${domAction} 이력과 5계층 입소문(WoM) 및 규범 확산의 영향으로 ${targetOptionId}을 선택했습니다. ${refEco}`,
          180,
        ),
        rationaleEn: scrubText(
          `${rec.sido} ${rec.ageBand} ${rec.housingTenure} citizen adopted ${targetOptionId}, reinforced by past ${domAction} history and multi-wave social proof.`,
          160,
        ),
      });
    } else if (!isTarget && resisters.length < 3) {
      resisters.push({
        citizenId: rec.id,
        ageBand: rec.ageBand,
        sido: rec.sido,
        incomeTier: rec.incomeTier,
        housingTenure: rec.housingTenure,
        role: treatLastRun.vms[i].cognitive?.role || 'quiet_observer',
        dominantHistoryAction: domAction,
        rationaleKo: scrubText(
          `${rec.sido} ${rec.ageBand} ${rec.housingTenure} 시민은 손실회피(${roundN(tr.profile?.lossAversionLambda ?? 2.1, 2)})와 현상유지 편향(${roundN(tr.profile?.statusQuoBias ?? 0.5, 2)}), 과거 ${domAction} 이력 때문에 ${tr.chosenId}을 유지했습니다.`,
          180,
        ),
        rationaleEn: scrubText(
          `${rec.sido} ${rec.ageBand} ${rec.housingTenure} citizen stayed with ${tr.chosenId} due to loss aversion (${roundN(tr.profile?.lossAversionLambda ?? 2.1, 2)}), status-quo bias, and prior ${domAction} habit.`,
          160,
        ),
      });
    }
  }

  const n = Math.max(1, treatLastRun.choices.length);
  const scored = factorDefs.map(([factor, labelKo, labelEn]) => {
    const meanContribution = roundN(sums[factor] / n, 4);
    const sharePct = totalAbs > 1e-9 ? roundN((Math.abs(sums[factor]) / totalAbs) * 100, 2) : 0;
    return { factor, labelKo, labelEn, meanContribution, sharePct };
  });
  const topPositiveDrivers = scored.filter(x => x.meanContribution >= 0).sort((a, b) => b.meanContribution - a.meanContribution).slice(0, 4);
  const topResistanceBarriers = scored.filter(x => x.meanContribution < 0).sort((a, b) => a.meanContribution - b.meanContribution).slice(0, 4);

  return {
    topPositiveDrivers,
    topResistanceBarriers,
    behavioralHistorySharePct: totalAbs > 1e-9 ? roundN((histAbs / totalAbs) * 100, 2) : 0,
    boundedRationalitySummary: {
      meanLambda: roundN(lamSum / n, 3),
      meanStatusQuo: roundN(sqSum / n, 3),
      meanPresentBiasBeta: roundN(pbSum / n, 3),
      meanDecoySensitivity: roundN(decSum / n, 3),
      hyperRationalDivergenceRate: roundN(divCount / n, 4),
    },
    whyExamples: { adopters, resisters },
  };
}

// ---------------------------------------------------------------------------
// Main Public Entrypoint: runDecisionStudio(spec, opts)
// ---------------------------------------------------------------------------
export function runDecisionStudio(spec = {}, opts = {}) {
  const t0 = Date.now();
  if (!isPlainObj(spec)) return badRequest('Decision Studio payload must be a JSON object');
  // Strict single-pass validation & snapshot cloning (reads every untrusted property/element strictly once)
  const snapRes = cloneAndValidateUntrusted(spec, 'decision_studio', 0);
  if (!snapRes.ok) return badRequest(snapRes.error);
  const snap = snapRes.value;

  const hasKey = (obj, k) => Boolean(obj && Object.hasOwn(obj, k));
  const rawTpl = hasKey(snap, 'templateId') ? snap.templateId : (hasKey(snap, 'template') ? snap.template : undefined);
  const rawCohort = hasKey(snap, 'cohort') ? snap.cohort : undefined;
  const rawWaves = hasKey(snap, 'waves') ? snap.waves : undefined;
  const rawSeeds = hasKey(snap, 'seeds') ? snap.seeds : undefined;
  const rawSeed = hasKey(snap, 'seed') ? snap.seed : undefined;
  const rawArms = hasKey(snap, 'arms') ? snap.arms : undefined;
  const rawDomain = hasKey(snap, 'domain') ? snap.domain : undefined;
  const rawNorm = hasKey(snap, 'primaryNorm') ? snap.primaryNorm : undefined;
  const rawTarget = hasKey(snap, 'targetOptionId') ? snap.targetOptionId : undefined;
  const rawTopMaxCit = hasKey(snap, 'maxCitizens') ? snap.maxCitizens : undefined;

  let waves = DEFAULT_WAVES;
  if (rawWaves !== undefined && rawWaves !== null) {
    if (typeof rawWaves !== 'number' || !Number.isInteger(rawWaves) || rawWaves < MIN_WAVES || rawWaves > MAX_WAVES) {
      return badRequest(`waves must be an integer in [${MIN_WAVES}, ${MAX_WAVES}]`);
    }
    waves = cleanZero(rawWaves);
  }

  let seeds = DEFAULT_SEEDS.slice();
  if (rawSeeds !== undefined && rawSeeds !== null) {
    if (!Array.isArray(rawSeeds) || rawSeeds.length < MIN_SEEDS || rawSeeds.length > MAX_SEEDS) {
      return badRequest(`seeds must be an array of ${MIN_SEEDS} to ${MAX_SEEDS} integers`);
    }
    seeds = [];
    for (let i = 0; i < rawSeeds.length; i++) {
      const sv = rawSeeds[i];
      if (typeof sv !== 'number' || !Number.isInteger(sv) || Math.abs(sv) > Number.MAX_SAFE_INTEGER) {
        return badRequest(`seeds[${i}] must be a safe integer`);
      }
      seeds.push(cleanZero(sv));
    }
  } else if (rawSeed !== undefined && rawSeed !== null) {
    if (typeof rawSeed !== 'number' || !Number.isInteger(rawSeed) || Math.abs(rawSeed) > Number.MAX_SAFE_INTEGER) {
      return badRequest('seed must be a safe integer');
    }
    seeds = [cleanZero(rawSeed)];
  }

  // Resolve template vs custom mode
  let templateId = 'seoul_transit_climate_card';
  if (rawTpl !== undefined && rawTpl !== null) {
    if (typeof rawTpl !== 'string' || !rawTpl.trim() || rawTpl.length > 64) {
      return badRequest('templateId must be a non-empty string up to 64 characters');
    }
    const trimmedTpl = rawTpl.trim();
    templateId = scrubText(trimmedTpl, 64);
    if (!templateId) {
      return badRequest('templateId must be a non-empty string up to 64 characters');
    }
    if (FORBIDDEN_OBJECT_KEYS.has(trimmedTpl) || FORBIDDEN_OBJECT_KEYS.has(templateId)) {
      return badRequest(`templateId '${templateId}' is forbidden`);
    }
  } else if (rawArms !== undefined && rawArms !== null) {
    templateId = 'custom';
  }

  // Validate targetOptionId upfront when supplied
  let requestedTargetOptionId = null;
  if (rawTarget !== undefined && rawTarget !== null) {
    if (typeof rawTarget !== 'string') {
      return badRequest('targetOptionId must be a string');
    }
    if (rawTarget.trim()) {
      const trimmedTid = rawTarget.trim();
      const cleanTid = scrubText(trimmedTid, MAX_ID_LEN);
      if (FORBIDDEN_OBJECT_KEYS.has(trimmedTid) || FORBIDDEN_OBJECT_KEYS.has(cleanTid)) {
        return badRequest(`targetOptionId '${cleanTid}' is forbidden`);
      }
      requestedTargetOptionId = cleanTid;
    }
  }

  let nameKo;
  let nameEn;
  let domain;
  let primaryNorm;
  let topic;
  let arms;
  let targetOptionId;

  if (templateId === 'custom' || (rawArms !== undefined && rawArms !== null)) {
    templateId = 'custom';
    domain = 'spending';
    if (rawDomain !== undefined && rawDomain !== null) {
      if (typeof rawDomain !== 'string' || !BEHAVIORAL_DOMAINS.includes(rawDomain)) {
        return badRequest(`domain must be one of: ${BEHAVIORAL_DOMAINS.join(', ')}`);
      }
      domain = rawDomain;
    }
    primaryNorm = 'mutual_aid';
    if (rawNorm !== undefined && rawNorm !== null) {
      if (typeof rawNorm !== 'string' || !CIVIC_NORMS.includes(rawNorm)) {
        return badRequest(`primaryNorm must be one of: ${CIVIC_NORMS.join(', ')}`);
      }
      primaryNorm = rawNorm;
    }
    topic = TOPIC_IDS[0];
    const san = sanitizeCustomArms(rawArms, domain);
    if (!san.ok) return badRequest(san.error);
    arms = san.arms;
    nameKo = '사용자 정의 코호트 의사결정 RCT';
    nameEn = 'Custom Cohort Decision Studio RCT';
    targetOptionId = requestedTargetOptionId || (arms[arms.length - 1].options.find(o => !o.isDefault)?.id || arms[0].options[0].id);
  } else {
    if (!Object.hasOwn(DECISION_STUDIO_TEMPLATES, templateId)) {
      return badRequest(`unknown templateId '${templateId}'. Supported: ${Object.keys(DECISION_STUDIO_TEMPLATES).join(', ')}, custom`);
    }
    const tpl = DECISION_STUDIO_TEMPLATES[templateId];
    nameKo = tpl.nameKo;
    nameEn = tpl.nameEn;
    domain = typeof rawDomain === 'string' && BEHAVIORAL_DOMAINS.includes(rawDomain) ? rawDomain : tpl.domain;
    primaryNorm = typeof rawNorm === 'string' && CIVIC_NORMS.includes(rawNorm) ? rawNorm : tpl.primaryNorm;
    topic = tpl.topic;
    arms = tpl.arms.map(a => ({ ...a, options: a.options.map(o => ({ ...o, domain })) }));
    targetOptionId = requestedTargetOptionId || tpl.targetOptionId;
  }

  // Parse cohort filter spec
  let cohortRaw = {};
  if (rawCohort !== undefined && rawCohort !== null) {
    if (!isPlainObj(rawCohort)) return badRequest('cohort must be a plain object');
    cohortRaw = rawCohort;
  }
  const cleanFilters = {};
  for (const fk of ['sido', 'gu', 'ageBand', 'sex', 'incomeTier', 'housingTenure', 'householdType', 'ksic', 'ksco', 'role', 'speechRegister']) {
    if (hasKey(cohortRaw, fk) && cohortRaw[fk] !== undefined && cohortRaw[fk] !== null) {
      const pf = parseFilterList(cohortRaw[fk], fk);
      if (!pf.ok) return badRequest(pf.error);
      if (pf.list) cleanFilters[fk] = pf.list;
    }
  }
  if (hasKey(cohortRaw, 'employed') && cohortRaw.employed !== undefined && cohortRaw.employed !== null) {
    if (typeof cohortRaw.employed !== 'boolean') return badRequest('cohort.employed must be a boolean');
    cleanFilters.employed = cohortRaw.employed;
  }

  const rawPanel = hasKey(cohortRaw, 'panel') ? cohortRaw.panel : undefined;
  const rawWeighting = hasKey(cohortRaw, 'weighting') ? cohortRaw.weighting : undefined;
  const rawSource = hasKey(cohortRaw, 'source') ? cohortRaw.source : undefined;
  const rawCohortMax = hasKey(cohortRaw, 'maxCitizens') ? cohortRaw.maxCitizens : undefined;

  const weightingRaw = rawPanel ?? rawWeighting ?? 'kosis_adult';
  if (weightingRaw !== 'kosis_adult' && weightingRaw !== 'unweighted') {
    return badRequest("cohort.panel must be 'kosis_adult' or 'unweighted'");
  }
  const sourceRaw = rawSource ?? 'deep_personas';
  if (sourceRaw !== 'deep_personas' && sourceRaw !== 'live_minds' && sourceRaw !== 'hybrid') {
    return badRequest("cohort.source must be 'deep_personas', 'live_minds', or 'hybrid'");
  }

  let maxCitizens = MAX_COHORT_SIZE;
  const rawMax = rawTopMaxCit !== undefined && rawTopMaxCit !== null ? rawTopMaxCit : rawCohortMax;
  if (rawMax !== undefined && rawMax !== null) {
    if (typeof rawMax !== 'number' || !Number.isInteger(rawMax) || rawMax < 1 || rawMax > MAX_COHORT_SIZE) {
      return badRequest(`maxCitizens must be an integer in [1, ${MAX_COHORT_SIZE}]`);
    }
    maxCitizens = cleanZero(rawMax);
  }

  // Assemble candidate pool (read-only clones, never mutates corpus or liveMinds)
  const corpusPath = opts.personaCorpusPath || DEFAULT_PERSONA_CORPUS_PATH;
  const corpus = Array.isArray(opts.personas) ? { personas: opts.personas } : loadPersonaCorpus(corpusPath);
  const liveMap = opts.liveMinds instanceof Map ? opts.liveMinds : null;

  let pool = [];
  if (sourceRaw === 'deep_personas') {
    pool = corpus.personas.slice();
  } else if (sourceRaw === 'live_minds') {
    if (liveMap) {
      for (const [id, m] of liveMap.entries()) pool.push(liveMindToRecord(id, m));
    }
  } else {
    // hybrid: start from 360 deep corpus and overlay matching live minds (or append)
    const byId = new Map();
    for (const p of corpus.personas) byId.set(p.id, p);
    if (liveMap) {
      for (const [id, m] of liveMap.entries()) byId.set(String(id), liveMindToRecord(id, m));
    }
    pool = [...byId.values()];
  }

  const totalAvailable = pool.length;
  let matched = filterCohortRecords(pool, cleanFilters);
  if (matched.length === 0) {
    return {
      ok: false,
      error: 'empty_cohort',
      detail: 'No citizens matched the requested cohort filter criteria',
      cohort: {
        matchedCount: 0,
        totalAvailable,
        source: sourceRaw,
        weighting: weightingRaw,
        filters: cleanFilters,
        demographicWeights: {},
      },
      liveMutated: false,
      estimated: true,
      disclaimer: DECISION_STUDIO_DISCLAIMER,
    };
  }

  // Deterministic stratified downsampling if matched.length > maxCitizens
  if (matched.length > maxCitizens) {
    const stride = matched.length / maxCitizens;
    const sampled = [];
    for (let i = 0; i < maxCitizens; i++) sampled.push(matched[Math.floor(i * stride)]);
    matched = sampled;
  }

  const { weights, demographicWeights } = computeCitizenWeights(matched, weightingRaw);
  const worldBrief = normalizeWorldBrief(opts.worldBrief || {});

  const configHash = crypto
    .createHash('sha256')
    .update(JSON.stringify({
      templateId,
      domain,
      primaryNorm,
      targetOptionId,
      waves,
      seeds,
      weighting: weightingRaw,
      source: sourceRaw,
      filters: cleanFilters,
      armIds: arms.map(a => a.id),
      armsSpec: arms.map(a => ({
        id: a.id,
        role: a.role,
        options: a.options.map(o => ({
          id: o.id,
          isDefault: Boolean(o.isDefault),
          gain: o.gain ?? null,
          loss: o.loss ?? null,
          netValue: o.netValue ?? null,
          quality: o.quality ?? null,
          cost: o.cost ?? null,
          attrs: o.attrs ?? null,
          payoffs: o.payoffs ?? null,
          austerity: o.austerity ?? null,
          remote: o.remote ?? null,
          prosocial: o.prosocial ?? null,
          riskLevel: o.riskLevel ?? null,
          action: o.action || '',
          normAlignment: o.normAlignment ?? null,
          socialSalience: o.socialSalience ?? null,
          youthBonus: o.youthBonus ?? null,
          commuterBonus: o.commuterBonus ?? null,
          seoulBonus: o.seoulBonus ?? null,
          renterBonus: o.renterBonus ?? null,
          highDsrBonus: o.highDsrBonus ?? null,
          digitalBonus: o.digitalBonus ?? null,
          seniorBonus: o.seniorBonus ?? null,
          lonelyBonus: o.lonelyBonus ?? null,
          capitalRenterBonus: o.capitalRenterBonus ?? null,
        })),
      })),
      citizenIds: matched.map(m => m.id),
    }))
    .digest('hex')
    .slice(0, 16);

  // Build cohort breakdown stats
  const ageBandCounts = {};
  const sidoCounts = {};
  const incomeTierCounts = {};
  const housingTenureCounts = {};
  for (const r of matched) {
    ageBandCounts[r.ageBand] = (ageBandCounts[r.ageBand] || 0) + 1;
    sidoCounts[r.sido] = (sidoCounts[r.sido] || 0) + 1;
    incomeTierCounts[r.incomeTier] = (incomeTierCounts[r.incomeTier] || 0) + 1;
    housingTenureCounts[r.housingTenure] = (housingTenureCounts[r.housingTenure] || 0) + 1;
  }

  // Run multi-seed multi-arm multi-wave simulation with strictly matched CRN
  // armSeedRuns[armId][seedIdx] = { waveTraj, wave1Chosen, waveKChosen, lastChoices, vms }
  const armSeedRuns = Object.create(null);
  for (const a of arms) armSeedRuns[a.id] = [];

  for (let sIdx = 0; sIdx < seeds.length; sIdx++) {
    const seed = seeds[sIdx];
    // Pre-build base virtual mind list once per seed solely to compute matched contact schedule
    const scheduleBasis = matched.map(r => recordToVirtualMind(r, worldBrief));
    const contactSchedule = buildMatchedContactSchedule(matched.length, scheduleBasis, seed, waves);

    for (let aIdx = 0; aIdx < arms.length; aIdx++) {
      const arm = arms[aIdx];
      const vms = matched.map(r => recordToVirtualMind(r, worldBrief));
      const optIds = arm.options.map(o => o.id);
      const waveTraj = [];
      let wave1Chosen = null;
      let waveKChosen = null;
      let lastChoices = null;

      for (let w = 1; w <= waves; w++) {
        let layerEncounters = Object.fromEntries(CONTACT_LAYERS.map(l => [l, 0]));
        if (w >= 2) {
          layerEncounters = runSocialDiffusionStep(
            vms,
            contactSchedule[w - 2],
            domain,
            primaryNorm,
            topic,
            w,
            seed,
            worldBrief,
          );
        }

        const chosenArr = new Array(vms.length);
        const stepChoices = new Array(vms.length);
        const weightedShares = Object.create(null);
        const unweightedShares = Object.create(null);
        for (const oid of optIds) {
          weightedShares[oid] = 0;
          unweightedShares[oid] = 0;
        }
        let normSum = 0;
        let peerExpSum = 0;

        for (let i = 0; i < vms.length; i++) {
          const res = evaluateCitizenWaveChoice(vms[i], arm, domain, primaryNorm, w, seed, w === 1);
          vms[i].lastChoiceAction = res.chosenOpt.action || 'maintain_budget';
          chosenArr[i] = res.chosenId;
          stepChoices[i] = res;
          weightedShares[res.chosenId] = (Object.hasOwn(weightedShares, res.chosenId) ? weightedShares[res.chosenId] : 0) + weights[i];
          unweightedShares[res.chosenId] = (Object.hasOwn(unweightedShares, res.chosenId) ? unweightedShares[res.chosenId] : 0) + (1 / vms.length);
          normSum += vms[i].cognitive?.norms?.[primaryNorm] ?? 0.5;
          peerExpSum += Object.hasOwn(vms[i].peerExposure, targetOptionId) ? vms[i].peerExposure[targetOptionId] : 0;
        }

        const targetMean = Object.hasOwn(weightedShares, targetOptionId) ? weightedShares[targetOptionId] : 0;
        // Within-seed Bernoulli sampling variance sum w_i^2 * p_i(1-p_i)
        const optWithinVar = Object.create(null);
        for (const oid of optIds) optWithinVar[oid] = 0;
        for (let i = 0; i < vms.length; i++) {
          const wi2 = weights[i] * weights[i];
          for (let oi = 0; oi < optIds.length; oi++) {
            const p = stepChoices[i].probs[oi];
            optWithinVar[optIds[oi]] += wi2 * p * (1 - p);
          }
        }

        waveTraj.push({
          wave: w,
          weightedShares,
          unweightedShares,
          optWithinVar,
          targetMean,
          targetWithinVar: Object.hasOwn(optWithinVar, targetOptionId) ? optWithinVar[targetOptionId] : 0,
          meanPrimaryNorm: normSum / vms.length,
          meanPeerExposure: peerExpSum / vms.length,
          layerEncounters,
        });

        if (w === 1) wave1Chosen = chosenArr;
        if (w === waves) {
          waveKChosen = chosenArr;
          lastChoices = stepChoices;
        }
      }

      armSeedRuns[arm.id].push({
        seed,
        waveTraj,
        wave1Chosen,
        waveKChosen,
        choices: lastChoices,
        vms,
        domain,
      });
    }
  }

  // Aggregate per-arm metrics
  const armsOut = {};
  for (const arm of arms) {
    const runs = armSeedRuns[arm.id];
    const optIds = arm.options.map(o => o.id);

    const aggWave = wIdx => {
      const optionShares = {};
      for (const oid of optIds) {
        const vals = runs.map(r => r.waveTraj[wIdx].weightedShares[oid] || 0);
        const wVars = runs.map(r => r.waveTraj[wIdx].optWithinVar[oid] || 0);
        const unws = runs.map(r => r.waveTraj[wIdx].unweightedShares[oid] || 0);
        const st = summarizeArmSeedMetric(vals, wVars, 0, 1);
        optionShares[oid] = {
          mean: st.mean,
          sd: st.sd,
          ci95: st.ci95,
          unweightedMean: roundN(unws.reduce((a, b) => a + b, 0) / unws.length, 4),
        };
      }
      const targetVals = runs.map(r => r.waveTraj[wIdx].targetMean);
      const targetVars = runs.map(r => r.waveTraj[wIdx].targetWithinVar);
      const tSt = summarizeArmSeedMetric(targetVals, targetVars, 0, 1);
      return {
        optionShares,
        targetRate: { mean: tSt.mean, sd: tSt.sd, ci95: tSt.ci95 },
        meanPrimaryNorm: roundN(runs.reduce((a, r) => a + r.waveTraj[wIdx].meanPrimaryNorm, 0) / runs.length, 4),
        meanPeerExposure: roundN(runs.reduce((a, r) => a + r.waveTraj[wIdx].meanPeerExposure, 0) / runs.length, 4),
      };
    };

    const w1 = aggWave(0);
    const wK = aggWave(waves - 1);
    const optionShareDeltas = {};
    for (const oid of optIds) {
      optionShareDeltas[oid] = roundN((wK.optionShares[oid]?.mean || 0) - (w1.optionShares[oid]?.mean || 0), 4);
    }

    const trajectory = [];
    for (let wIdx = 0; wIdx < waves; wIdx++) {
      const wAgg = aggWave(wIdx);
      const avgLayers = Object.fromEntries(CONTACT_LAYERS.map(l => [
        l,
        roundN(runs.reduce((a, r) => a + (r.waveTraj[wIdx].layerEncounters[l] || 0), 0) / runs.length, 2),
      ]));
      const shareMap = {};
      for (const oid of optIds) shareMap[oid] = wAgg.optionShares[oid].mean;
      trajectory.push({
        wave: wIdx + 1,
        targetRateMean: wAgg.targetRate.mean,
        targetRateCi95: wAgg.targetRate.ci95,
        optionShares: shareMap,
        meanPrimaryNorm: wAgg.meanPrimaryNorm,
        peerExposureRate: wAgg.meanPeerExposure,
        layerEncounters: avgLayers,
      });
    }

    armsOut[arm.id] = {
      id: arm.id,
      role: arm.role,
      labelKo: arm.labelKo,
      labelEn: arm.labelEn,
      wave1: {
        optionShares: w1.optionShares,
        targetRate: w1.targetRate,
      },
      waveK: {
        wave: waves,
        optionShares: wK.optionShares,
        targetRate: wK.targetRate,
        meanPrimaryNorm: wK.meanPrimaryNorm,
        meanPeerExposure: wK.meanPeerExposure,
      },
      socialShift: {
        targetRateDelta: roundN(wK.targetRate.mean - w1.targetRate.mean, 4),
        optionShareDeltas,
      },
      trajectory,
    };
  }

  // Build Control vs Treatment comparisons (ATE, CIs, Social Amplification, Subgroup CATE, Mechanisms/Why)
  const controlArm = arms.find(a => a.role === 'control') || arms[0];
  const treatmentArms = arms.filter(a => a.id !== controlArm.id);
  const comparisons = [];

  for (const treatArm of treatmentArms) {
    const ctrlRuns = armSeedRuns[controlArm.id];
    const treatRuns = armSeedRuns[treatArm.id];

    const computeWaveAte = wIdx => {
      const ates = [];
      const withinVars = [];
      let ctrlSum = 0;
      let treatSum = 0;
      for (let sIdx = 0; sIdx < seeds.length; sIdx++) {
        const cChosen = wIdx === 0 ? ctrlRuns[sIdx].wave1Chosen : ctrlRuns[sIdx].waveKChosen;
        const tChosen = wIdx === 0 ? treatRuns[sIdx].wave1Chosen : treatRuns[sIdx].waveKChosen;
        let ate = 0;
        let cMean = 0;
        let tMean = 0;
        const diffs = new Array(matched.length);
        for (let i = 0; i < matched.length; i++) {
          const ci = cChosen[i] === targetOptionId ? 1 : 0;
          const ti = tChosen[i] === targetOptionId ? 1 : 0;
          const d = ti - ci;
          diffs[i] = d;
          cMean += weights[i] * ci;
          tMean += weights[i] * ti;
          ate += weights[i] * d;
        }
        let wVar = 0;
        for (let i = 0; i < matched.length; i++) {
          wVar += weights[i] * weights[i] * (diffs[i] - ate) * (diffs[i] - ate);
        }
        ates.push(ate);
        withinVars.push(wVar);
        ctrlSum += cMean;
        treatSum += tMean;
      }
      const st = summarizeArmSeedMetric(ates, withinVars, -1, 1);
      return {
        ate: st.mean,
        sd: st.sd,
        ci95: st.ci95,
        controlMean: roundN(ctrlSum / seeds.length, 4),
        treatmentMean: roundN(treatSum / seeds.length, 4),
      };
    };

    const w1Ate = computeWaveAte(0);
    const wKAte = computeWaveAte(waves - 1);
    const delta = roundN(wKAte.ate - w1Ate.ate, 4);
    const deltaPp = roundN(delta * 100, 2);
    const multiplier = Math.abs(w1Ate.ate) >= 0.005 ? roundN(wKAte.ate / w1Ate.ate, 3) : null;
    let direction = 'unchanged';
    if (Math.abs(delta) >= 0.003) {
      if (w1Ate.ate * wKAte.ate < 0) direction = 'reversed';
      else if (Math.abs(wKAte.ate) > Math.abs(w1Ate.ate)) direction = 'amplified';
      else direction = 'dampened';
    }

    // Subgroup CATE across ageBand, incomeTier, housingTenure, regionGroup
    const buildSubgroupCate = keyFn => {
      const groups = new Map();
      for (let i = 0; i < matched.length; i++) {
        const g = keyFn(matched[i]);
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(i);
      }
      const out = {};
      for (const [g, idxs] of groups.entries()) {
        let c1 = 0; let t1 = 0; let cK = 0; let tK = 0;
        let wSum = 0;
        for (const i of idxs) wSum += weights[i];
        const denom = wSum > 0 ? wSum : 1;
        for (let sIdx = 0; sIdx < seeds.length; sIdx++) {
          for (const i of idxs) {
            const wi = weights[i] / denom;
            c1 += wi * (ctrlRuns[sIdx].wave1Chosen[i] === targetOptionId ? 1 : 0);
            t1 += wi * (treatRuns[sIdx].wave1Chosen[i] === targetOptionId ? 1 : 0);
            cK += wi * (ctrlRuns[sIdx].waveKChosen[i] === targetOptionId ? 1 : 0);
            tK += wi * (treatRuns[sIdx].waveKChosen[i] === targetOptionId ? 1 : 0);
          }
        }
        const S = seeds.length;
        const ateW1 = (t1 - c1) / S;
        const ateWK = (tK - cK) / S;
        out[g] = {
          count: idxs.length,
          ateWave1: roundN(ateW1, 4),
          ateWaveK: roundN(ateWK, 4),
          socialDelta: roundN(ateWK - ateW1, 4),
          controlWaveK: roundN(cK / S, 4),
          treatmentWaveK: roundN(tK / S, 4),
        };
      }
      return out;
    };

    const subgroupCATE = {
      ageBand: buildSubgroupCate(r => r.ageBand),
      incomeTier: buildSubgroupCate(r => r.incomeTier),
      housingTenure: buildSubgroupCate(r => r.housingTenure),
      regionGroup: buildSubgroupCate(r => (CAPITAL_SIDOS.has(r.sido) ? 'capital' : 'non_capital')),
    };

    const mechanisms = computeWhyAndMechanisms(
      ctrlRuns[0],
      treatRuns[0],
      targetOptionId,
      matched,
    );

    comparisons.push({
      treatmentArmId: treatArm.id,
      controlArmId: controlArm.id,
      targetOptionId,
      wave1Static: w1Ate,
      waveKDynamic: { wave: waves, ...wKAte },
      socialAmplification: {
        deltaPp,
        delta,
        multiplier,
        direction,
      },
      subgroupCATE,
      mechanisms,
    });
  }

  return {
    ok: true,
    schema: DECISION_STUDIO_SCHEMA,
    configHash,
    templateId,
    nameKo,
    nameEn,
    domain,
    primaryNorm,
    targetOptionId,
    waves,
    seeds,
    matchedRng: true,
    liveMutated: false,
    cohort: {
      source: sourceRaw,
      weighting: weightingRaw,
      matchedCount: matched.length,
      totalAvailable,
      filters: cleanFilters,
      ageBandCounts,
      demographicWeights,
      sidoCounts,
      incomeTierCounts,
      housingTenureCounts,
    },
    arms: armsOut,
    comparisons,
    runtimeMs: Date.now() - t0,
    estimated: true,
    disclaimer: DECISION_STUDIO_DISCLAIMER,
  };
}
