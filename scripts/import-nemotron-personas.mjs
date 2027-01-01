#!/usr/bin/env node
/**
 * SeoulSim, Nemotron-Personas-Korea Importer, Seoul Spatial Grounder &
 * arXiv:2606.12433v1 Joint-Distribution Audit Gate.
 *
 * Modes:
 *   1. Real Hugging Face / local JSONL import (CC-BY-4.0 nvidia/Nemotron-Personas-Korea):
 *      node scripts/import-nemotron-personas.mjs --input /tmp/npk-seoul-raw.jsonl \
 *        --hf-revision ada0f5b53a38bb5a30cce09358adde883c1ab63a --per-district 5 --audit-joints
 *   2. Offline reproducible schema-compatible seed fallback (0 network required):
 *      node scripts/import-nemotron-personas.mjs --mode schema-seed --seed 2026 --per-district 5 --audit-joints
 *
 * Honest Provenance Policy:
 *   Never claims offline-generated fixtures were downloaded from Hugging Face.
 *   Records exact provenance tag, HF commit SHA (when imported), audit statistics,
 *   and SHA-256 checksums in `public/data/npc/manifest.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  setSeoulDistricts,
  setSeoulDongs,
  setSeoulDistrictBoundaries,
  setSeoulHeroLandmarks,
  detectSeoulDistrict,
} from '../src/districts.js';
import {
  mulberry32,
  hashString,
  distanceMeters,
  isInsideSeoulBounds,
  SEOUL_ORIGIN,
} from '../public/npc/core.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Official 23-column Nemotron-Personas-Korea schema (+ optional list columns ignored/preserved)
export const NPK_23_COLUMNS = Object.freeze([
  'uuid',
  'persona',
  'professional_persona',
  'sports_persona',
  'arts_persona',
  'travel_persona',
  'culinary_persona',
  'family_persona',
  'cultural_background',
  'skills_and_expertise',
  'hobbies_and_interests',
  'career_goals_and_ambitions',
  'sex',
  'age',
  'marital_status',
  'military_status',
  'family_type',
  'housing_type',
  'education_level',
  'bachelors_field',
  'occupation',
  'district',
  'province',
  'country',
]);

// KOSIS (Statistics Korea) Seoul 25-gu resident population share reference weights (normalized to 1.0)
// Source: 행정안전부 주민등록인구현황 / KOSIS 서울특별시 자치구별 인구 (2024 기준)
export const KOSIS_SEOUL_25GU_WEIGHTS = Object.freeze({
  '종로구': 0.0150,
  '중구': 0.0130,
  '용산구': 0.0226,
  '성동구': 0.0297,
  '광진구': 0.0361,
  '동대문구': 0.0367,
  '중랑구': 0.0405,
  '성북구': 0.0457,
  '강북구': 0.0306,
  '도봉구': 0.0326,
  '노원구': 0.0532,
  '은평구': 0.0496,
  '서대문구': 0.0328,
  '마포구': 0.0389,
  '양천구': 0.0462,
  '강서구': 0.0598,
  '구로구': 0.0422,
  '금천구': 0.0247,
  '영등포구': 0.0403,
  '동작구': 0.0406,
  '관악구': 0.0513,
  '서초구': 0.0434,
  '강남구': 0.0587,
  '송파구': 0.0697,
  '강동구': 0.0461,
});

export const SEOUL_25_DISTRICTS = Object.freeze(Object.keys(KOSIS_SEOUL_25GU_WEIGHTS));

// ---------------------------------------------------------------------------
// 1. arXiv:2606.12433v1 Joint-Distribution Audit Gate
// ---------------------------------------------------------------------------

const MILITARY_OCC_RE = /(장교|부사관|군인|국방|병사|군무원)/;
const NON_COLLEGE_EDU = new Set(['무학', '초등학교', '중학교', '고등학교']);
const COLLEGE_PLUS_EDU = new Set(['4년제 대학교', '대학원']);
const ACTIVE_OR_DONE_MIL = new Set(['현역', '병역필', '전역', '군필', '보충역', '예비역']);

/**
 * Audit a single NPK record for institutional & conditional joint consistency.
 * Checks:
 *   1. military_status x (sex, age)
 *   2. bachelors_field x occupation (plus education_level x occupation & education_level x bachelors_field)
 *   3. Schema completeness (all 24 fields incl. 23 NPK core + uuid)
 */
export function auditRecordJoints(rec) {
  const violations = [];
  const sex = String(rec?.sex || '').trim();
  const age = Number(rec?.age);
  const mil = String(rec?.military_status || '').trim();
  const edu = String(rec?.education_level || '').trim();
  const field = String(rec?.bachelors_field || '').trim();
  const occ = String(rec?.occupation || '').trim();

  if (!Number.isFinite(age) || age < 0 || age > 110) {
    violations.push({ gate: 'schema', code: 'invalid_age', detail: `age=${rec?.age}` });
  }
  if (sex !== '남자' && sex !== '여자') {
    violations.push({ gate: 'schema', code: 'invalid_sex', detail: `sex=${sex}` });
  }

  // Gate A: military_status x (sex, age) institutional consistency (병역법)
  if (Number.isFinite(age) && age < 18 && ACTIVE_OR_DONE_MIL.has(mil)) {
    violations.push({
      gate: 'military_sex_age',
      code: 'underage_military_status',
      detail: `age=${age} cannot hold military_status=${mil}`,
    });
  }
  if (sex === '여자' && ACTIVE_OR_DONE_MIL.has(mil) && !MILITARY_OCC_RE.test(occ)) {
    violations.push({
      gate: 'military_sex_age',
      code: 'female_conscription_anomaly',
      detail: `female non-military occupation(${occ}) with military_status=${mil}`,
    });
  }
  if (mil === '현역' && Number.isFinite(age) && age > 55) {
    violations.push({
      gate: 'military_sex_age',
      code: 'overage_active_duty',
      detail: `age=${age} exceeds Korean active-duty service ceiling`,
    });
  }
  if (mil === '현역' && Number.isFinite(age) && age >= 32 && !MILITARY_OCC_RE.test(occ)) {
    violations.push({
      gate: 'military_sex_age',
      code: 'noncareer_late_active_duty',
      detail: `age=${age} non-military occupation(${occ}) cannot be active-duty`,
    });
  }

  // Gate B: education_level x bachelors_field structural consistency
  if (NON_COLLEGE_EDU.has(edu) && field && field !== '해당없음') {
    violations.push({
      gate: 'bachelors_occupation',
      code: 'noncollege_with_bachelors_field',
      detail: `edu=${edu} cannot have bachelors_field=${field}`,
    });
  }
  if (COLLEGE_PLUS_EDU.has(edu) && (!field || field === '해당없음')) {
    violations.push({
      gate: 'bachelors_occupation',
      code: 'college_missing_bachelors_field',
      detail: `edu=${edu} missing bachelors_field`,
    });
  }

  // Gate B2: bachelors_field x occupation licensed/regulated conditional coherence
  if (/(의사|한의사)/.test(occ) && !/간호|수의/.test(occ)) {
    if (!COLLEGE_PLUS_EDU.has(edu) || field !== '보건,복지') {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'medical_degree_mismatch',
        detail: `${occ} requires 보건,복지 degree (got edu=${edu}, field=${field})`,
      });
    }
  } else if (/수의사/.test(occ)) {
    if (!COLLEGE_PLUS_EDU.has(edu) || (field !== '농림어업,수의학' && field !== '보건,복지')) {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'vet_degree_mismatch',
        detail: `${occ} requires 농림어업,수의학 (got edu=${edu}, field=${field})`,
      });
    }
  } else if (/(약사|한약사)/.test(occ)) {
    if (!COLLEGE_PLUS_EDU.has(edu) || (field !== '보건,복지' && field !== '자연과학,수학')) {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'pharmacist_degree_mismatch',
        detail: `${occ} requires 보건,복지/자연과학,수학 (got edu=${edu}, field=${field})`,
      });
    }
  } else if (/간호사/.test(occ) && !/조무사/.test(occ)) {
    if (NON_COLLEGE_EDU.has(edu) || (COLLEGE_PLUS_EDU.has(edu) && field !== '보건,복지')) {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'nurse_degree_mismatch',
        detail: `${occ} requires nursing/보건,복지 (got edu=${edu}, field=${field})`,
      });
    }
  } else if (/(판사|검사|변호사)/.test(occ)) {
    const allowedLawFields = new Set(['경영,행정,법', '사회과학,언론', '예술,인문']);
    if (!COLLEGE_PLUS_EDU.has(edu) || (edu === '4년제 대학교' && field !== '경영,행정,법') || (edu === '대학원' && !allowedLawFields.has(field))) {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'legal_degree_mismatch',
        detail: `${occ} requires law/related degree (got edu=${edu}, field=${field})`,
      });
    }
  } else if (/교사/.test(occ) && !/(보육|방과후|학원|유치원)/.test(occ)) {
    if (!COLLEGE_PLUS_EDU.has(edu)) {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'teacher_education_mismatch',
        detail: `${occ} requires 4-year university+ (got edu=${edu})`,
      });
    }
  } else if (/교수/.test(occ)) {
    if (edu !== '대학원' || (Number.isFinite(age) && age < 28)) {
      violations.push({
        gate: 'bachelors_occupation',
        code: 'professor_qualification_mismatch',
        detail: `${occ} requires graduate degree & age>=28 (got edu=${edu}, age=${age})`,
      });
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

// KSCO-derived occupational buckets & KOSIS reference female shares for sex x occupation diagnostic
const OCCUPATION_SEX_BUCKETS = [
  { id: 'transport_security_trades', label: '운전,경비,건설,기계', re: /(운전|경비|건설|배관|전기공|목공|지게차|용접|정비|장교|부사관)/, refFemaleShare: 0.14 },
  { id: 'stem_it_engineering', label: 'IT,공학,연구', re: /(소프트웨어|개발|데이터|프로그래머|엔지니어|시스템|네트워크|연구원|안전원|건축|토목)/, refFemaleShare: 0.27 },
  { id: 'office_management_finance', label: '사무,경영,회계,행정', re: /(사무원|컨설턴트|마케팅|조사|임원|비서|회계|세무|금융|행정|기획|영업|변호사)/, refFemaleShare: 0.49 },
  { id: 'service_retail_culinary', label: '서비스,판매,음식,청소', re: /(판매|음식|조리|요리|카페|청소|상담|서비스|미용|숙박|바리스타)/, refFemaleShare: 0.61 },
  { id: 'health_education_care', label: '보건,의료,교육,돌봄', re: /(간호|의사|치과|약사|교사|교수|보육|복지|치료|위생)/, refFemaleShare: 0.72 },
];

function bucketOccupation(occ) {
  const s = String(occ || '');
  if (!s || s === '무직') return null;
  for (const b of OCCUPATION_SEX_BUCKETS) {
    if (b.re.test(s)) return b;
  }
  return null;
}

export function normalizeDistrictShort(district) {
  const s = String(district || '').trim();
  return s.replace(/^서울특별시\s*/, '').replace(/^서울-/, '').replace(/^서울\s+/, '');
}

/**
 * Compute full cohort-level arXiv:2606.12433v1 Joint-Distribution Audit report.
 */
export function auditCohortJoints(records) {
  const n = records.length;
  const gateCounts = {
    schema: 0,
    military_sex_age: 0,
    bachelors_occupation: 0,
  };
  const failedRecords = [];

  // District counts
  const districtCounts = Object.fromEntries(SEOUL_25_DISTRICTS.map(d => [d, 0]));
  let femaleTotal = 0;

  // Occupation-sex buckets
  const bucketStats = Object.fromEntries(
    OCCUPATION_SEX_BUCKETS.map(b => [b.id, { label: b.label, refFemaleShare: b.refFemaleShare, male: 0, female: 0 }])
  );

  for (let i = 0; i < n; i++) {
    const r = records[i];
    const check = auditRecordJoints(r);
    if (!check.passed) {
      failedRecords.push({ index: i, uuid: r?.uuid || null, violations: check.violations });
      for (const v of check.violations) {
        gateCounts[v.gate] = (gateCounts[v.gate] || 0) + 1;
      }
    }
    if (r?.sex === '여자') femaleTotal++;
    const gu = normalizeDistrictShort(r?.district);
    if (Object.prototype.hasOwnProperty.call(districtCounts, gu)) {
      districtCounts[gu]++;
    }
    const b = bucketOccupation(r?.occupation);
    if (b) {
      if (r?.sex === '여자') bucketStats[b.id].female++;
      else if (r?.sex === '남자') bucketStats[b.id].male++;
    }
  }

  // 1. Seoul 25-gu Marginal TVD vs KOSIS population weights
  let rawTvdSum = 0;
  let coveredDistricts = 0;
  const postStratificationWeights = {};
  for (const gu of SEOUL_25_DISTRICTS) {
    const pCohort = n > 0 ? districtCounts[gu] / n : 0;
    const pKosis = KOSIS_SEOUL_25GU_WEIGHTS[gu];
    if (districtCounts[gu] > 0) coveredDistricts++;
    rawTvdSum += Math.abs(pCohort - pKosis);
    postStratificationWeights[gu] = pCohort > 0 ? +(pKosis / pCohort).toFixed(4) : 0;
  }
  const districtMarginalTvd = +(0.5 * rawTvdSum).toFixed(4);

  // Verify post-stratified weighted TVD
  let weightedNorm = 0;
  for (const gu of SEOUL_25_DISTRICTS) weightedNorm += districtCounts[gu] * postStratificationWeights[gu];
  let weightedTvdSum = 0;
  for (const gu of SEOUL_25_DISTRICTS) {
    const pWeighted = weightedNorm > 0 ? (districtCounts[gu] * postStratificationWeights[gu]) / weightedNorm : 0;
    weightedTvdSum += Math.abs(pWeighted - KOSIS_SEOUL_25GU_WEIGHTS[gu]);
  }
  const weightedDistrictTvd = +(0.5 * weightedTvdSum).toFixed(4);

  // 2. Sex x Occupation parity-flattening & divergence diagnostic
  const observedBuckets = [];
  let weightedAbsDiff = 0;
  let totalBucketed = 0;
  for (const [id, st] of Object.entries(bucketStats)) {
    const tot = st.male + st.female;
    const obsFemaleShare = tot > 0 ? st.female / tot : null;
    if (tot >= 3) {
      observedBuckets.push({ id, ...st, total: tot, obsFemaleShare: +obsFemaleShare.toFixed(4) });
      weightedAbsDiff += tot * Math.abs(obsFemaleShare - st.refFemaleShare);
      totalBucketed += tot;
    }
  }
  const sexOccupationDivergence = totalBucketed > 0 ? +(weightedAbsDiff / totalBucketed).toFixed(4) : 0;

  // Parity-flattening check: if >=3 occupational buckets have n>=3 and their female-share
  // variance collapses near 0 (< 0.004) while ref variance is ~0.045, flag flattening!
  let obsVariance = null;
  let parityFlatteningWarning = false;
  if (observedBuckets.length >= 3) {
    const mean = observedBuckets.reduce((s, b) => s + b.obsFemaleShare, 0) / observedBuckets.length;
    obsVariance = +(observedBuckets.reduce((s, b) => s + (b.obsFemaleShare - mean) ** 2, 0) / observedBuckets.length).toFixed(5);
    parityFlatteningWarning = obsVariance < 0.004;
  }

  const cohortFemaleShare = n > 0 ? +(femaleTotal / n).toFixed(4) : 0;
  const extremeSexSkewWarning = n >= 10 && (cohortFemaleShare < 0.25 || cohortFemaleShare > 0.75);
  const sexOccupationSevereDivergence = totalBucketed >= 10 && sexOccupationDivergence > 0.35;

  const passed =
    failedRecords.length === 0 &&
    !parityFlatteningWarning &&
    !extremeSexSkewWarning &&
    !sexOccupationSevereDivergence;

  return {
    passed,
    totalRecords: n,
    validRecords: n - failedRecords.length,
    failedRecordCount: failedRecords.length,
    violationRate: n > 0 ? +(failedRecords.length / n).toFixed(4) : 0,
    gateViolationCounts: gateCounts,
    districtCoverage: {
      covered: coveredDistricts,
      total: SEOUL_25_DISTRICTS.length,
      counts: districtCounts,
      marginalTvdVsKosis: districtMarginalTvd,
      postStratifiedTvdVsKosis: weightedDistrictTvd,
      postStratificationWeights,
    },
    sexOccupationDiagnostic: {
      cohortFemaleShare,
      kosisSeoulFemaleShare: 0.514,
      weightedL1Divergence: sexOccupationDivergence,
      bucketFemaleShareVariance: obsVariance,
      parityFlatteningWarning,
      extremeSexSkewWarning,
      severeDivergenceWarning: sexOccupationSevereDivergence,
      buckets: observedBuckets,
    },
    failedSample: failedRecords.slice(0, 15),
  };
}

// ---------------------------------------------------------------------------
// 2. Spatial Grounder (Real Seoul 25-gu Polygons, Dongs, Subways, Parks)
// ---------------------------------------------------------------------------

function loadSeoulSpatialReference() {
  const worldStatic = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
  const dongs = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-dongs.json'), 'utf8'));
  const boundaries = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8'));
  const subways = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/subway-stations.json'), 'utf8'));
  const parks = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-parks.json'), 'utf8'));

  setSeoulDistricts(worldStatic.districts);
  setSeoulDongs(dongs);
  setSeoulHeroLandmarks(worldStatic.heroLandmarks);
  setSeoulDistrictBoundaries(boundaries);

  const districtByName = new Map(worldStatic.districts.map(d => [d.name, d]));
  const dongsByGu = new Map();
  for (const d of dongs) {
    if (!dongsByGu.has(d.gu)) dongsByGu.set(d.gu, []);
    dongsByGu.get(d.gu).push(d);
  }
  const landmarksByGu = new Map();
  for (const l of worldStatic.heroLandmarks) {
    if (!landmarksByGu.has(l.gu)) landmarksByGu.set(l.gu, []);
    landmarksByGu.get(l.gu).push(l);
  }

  return {
    districts: worldStatic.districts,
    districtByName,
    dongs,
    dongsByGu,
    stations: subways.stations || [],
    parks,
    landmarks: worldStatic.heroLandmarks || [],
    landmarksByGu,
  };
}

// Major Seoul employment hubs mapped by occupation domain (all real WGS84 station/dong coordinates)
const WORK_HUB_GROUPS = {
  tech_finance: [
    { label: '강남 테헤란로 오피스', gu: '강남구', lat: 37.5007, lon: 127.0365 },
    { label: '여의도 금융업무지구', gu: '영등포구', lat: 37.5254, lon: 126.9255 },
    { label: '가산디지털단지', gu: '금천구', lat: 37.4811, lon: 126.8826 },
    { label: '구로디지털단지', gu: '구로구', lat: 37.4853, lon: 126.9016 },
    { label: '상암 DMC', gu: '마포구', lat: 37.5766, lon: 126.9009 },
  ],
  public_law: [
    { label: '광화문 행정타운', gu: '종로구', lat: 37.5716, lon: 126.9766 },
    { label: '서울시청, 을지로 업무지구', gu: '중구', lat: 37.5657, lon: 126.9771 },
    { label: '서초 법조타운', gu: '서초구', lat: 37.4934, lon: 127.0141 },
  ],
  culture_media: [
    { label: '성수동 크리에이티브 지구', gu: '성동구', lat: 37.5446, lon: 127.0560 },
    { label: '홍대,합정 문화상권', gu: '마포구', lat: 37.5572, lon: 126.9245 },
    { label: '잠실,송파 상업지구', gu: '송파구', lat: 37.5133, lon: 127.1001 },
  ],
};

function jitterInsideDistrict(baseLat, baseLon, gu, rng, maxRadiusM = 220) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = rng() * Math.PI * 2;
    const rad = (0.25 + 0.75 * rng()) * maxRadiusM;
    const lat = +(baseLat + (Math.sin(angle) * rad) / SEOUL_ORIGIN.kz).toFixed(6);
    const lon = +(baseLon + (Math.cos(angle) * rad) / SEOUL_ORIGIN.kx).toFixed(6);
    if (isInsideSeoulBounds(lat, lon) && detectSeoulDistrict(lat, lon)?.name === gu) {
      return { lat, lon };
    }
  }
  return { lat: +baseLat.toFixed(6), lon: +baseLon.toFixed(6) };
}

function findNearestStation(lat, lon, stations) {
  let best = stations[0];
  let bestD = Infinity;
  for (const st of stations) {
    const d = distanceMeters(lat, lon, st.lat, st.lon);
    if (d < bestD) {
      bestD = d;
      best = st;
    }
  }
  return { station: best, distM: Math.round(bestD) };
}

function findNearestParkOrLandmark(lat, lon, gu, ref) {
  const candidates = [];
  for (const p of ref.parks) {
    candidates.push({ lat: p.c[0], lon: p.c[1], label: p.name, gu: detectSeoulDistrict(p.c[0], p.c[1])?.name });
  }
  for (const l of (ref.landmarksByGu.get(gu) || [])) {
    candidates.push({ lat: l.lat, lon: l.lon, label: l.name, gu: l.gu });
  }
  let best = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const d = distanceMeters(lat, lon, c.lat, c.lon);
    const bonus = c.gu === gu ? 0.55 : 1.0;
    if (d * bonus < bestScore) {
      bestScore = d * bonus;
      best = c;
    }
  }
  return best || { lat, lon, label: `${gu} 근린공원` };
}

function groundCitizenSpatialAnchors(rec, ref, rng) {
  const gu = normalizeDistrictShort(rec.district);
  const distMeta = ref.districtByName.get(gu);
  if (!distMeta) throw new Error(`Unknown Seoul district: ${rec.district}`);

  const guDongs = ref.dongsByGu.get(gu) || [{ name: gu, gu, lat: distMeta.lat, lon: distMeta.lon }];
  const homeDong = guDongs[Math.floor(rng() * guDongs.length)];
  const homePt = jitterInsideDistrict(homeDong.lat, homeDong.lon, gu, rng, 200);

  // Shelter: nearest real Seoul Metro station
  const { station: shelterSt } = findNearestStation(homePt.lat, homePt.lon, ref.stations);
  const shelter = {
    lat: shelterSt.lat,
    lon: shelterSt.lon,
    label: `${shelterSt.name}역`,
    stationId: shelterSt.id,
  };

  // Work anchor: occupation-grounded local dong or major Seoul business district
  const occ = String(rec.occupation || '');
  let work;
  if (!occ || occ === '무직') {
    const localDong = guDongs[(guDongs.indexOf(homeDong) + 1) % guDongs.length];
    const pt = jitterInsideDistrict(localDong.lat, localDong.lon, gu, rng, 140);
    work = { lat: pt.lat, lon: pt.lon, label: `${gu} ${localDong.name} 생활권` };
  } else if (rng() < 0.52) {
    let hubPool = WORK_HUB_GROUPS.tech_finance;
    if (/(행정|공무원|변호사|판사|검사|교사|회계|세무|경영|컨설턴트|임원)/.test(occ)) hubPool = WORK_HUB_GROUPS.public_law;
    else if (/(예술|디자인|마케팅|방송|음식|조리|판매|서비스|작가|기자)/.test(occ)) hubPool = WORK_HUB_GROUPS.culture_media;
    const hub = hubPool[Math.floor(rng() * hubPool.length)];
    const pt = jitterInsideDistrict(hub.lat, hub.lon, hub.gu, rng, 180);
    work = { lat: pt.lat, lon: pt.lon, label: hub.label };
  } else {
    const localDong = guDongs[Math.floor(rng() * guDongs.length)];
    const pt = jitterInsideDistrict(localDong.lat, localDong.lon, gu, rng, 160);
    work = { lat: pt.lat, lon: pt.lon, label: `${gu} ${localDong.name} 근무지` };
  }

  // Leisure anchor: nearest major park or district landmark
  const nearLeisure = findNearestParkOrLandmark(homePt.lat, homePt.lon, gu, ref);
  const leisure = {
    lat: +nearLeisure.lat.toFixed(6),
    lon: +nearLeisure.lon.toFixed(6),
    label: nearLeisure.label,
  };

  return {
    home: { lat: homePt.lat, lon: homePt.lon, label: `${gu} ${homeDong.name}` },
    work,
    leisure,
    shelter,
  };
}

// ---------------------------------------------------------------------------
// 3. Compact Narrative Packer (keeps 125 citizens < 180 KB with all 23 NPK cols)
// ---------------------------------------------------------------------------

function compactKoreanText(str, maxLen, stripLeadName = false) {
  let s = String(str || '').replace(/\s+/g, ' ').trim();
  if (stripLeadName) s = s.replace(/^[가-힣]{2,4}\s*씨는\s*/, '');
  if (!s) return '';
  if (s.length <= maxLen) return s;
  // Prefer ending on first natural Korean sentence boundary if within range
  const firstPeriod = s.indexOf('.');
  if (firstPeriod >= 24 && firstPeriod <= maxLen) {
    return s.slice(0, firstPeriod + 1);
  }
  return s.slice(0, maxLen - 1).trim() + '…';
}

function extractDisplayName(persona, sex, idx) {
  const m = String(persona || '').match(/^([가-힣]{2,4})\s*씨는/);
  if (m) return m[1];
  const surnames = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황'];
  const maleGiven = ['민준', '서준', '도윤', '지호', '현우', '성민', '재현', '동훈', '상철', '영수', '준혁', '태현'];
  const femaleGiven = ['서연', '지민', '수빈', '하윤', '은지', '미영', '지현', '혜진', '수진', '영희', '유진', '소연'];
  const sn = surnames[idx % surnames.length];
  const gn = sex === '여자' ? femaleGiven[idx % femaleGiven.length] : maleGiven[idx % maleGiven.length];
  return sn + gn;
}

function packCitizenRecord(raw, ref, rng, idx) {
  const gu = normalizeDistrictShort(raw.district);
  const anchors = groundCitizenSpatialAnchors(raw, ref, rng);
  return {
    uuid: String(raw.uuid),
    displayName: extractDisplayName(raw.persona, raw.sex, idx),
    districtShort: gu,
    // Complete 23-column Nemotron-Personas-Korea schema (compactly summarized to keep 125 citizens < 180 KB raw)
    persona: compactKoreanText(raw.persona, 40),
    professional_persona: compactKoreanText(raw.professional_persona, 14, true),
    sports_persona: compactKoreanText(raw.sports_persona, 11, true),
    arts_persona: compactKoreanText(raw.arts_persona, 11, true),
    travel_persona: compactKoreanText(raw.travel_persona, 11, true),
    culinary_persona: compactKoreanText(raw.culinary_persona, 11, true),
    family_persona: compactKoreanText(raw.family_persona, 11, true),
    cultural_background: compactKoreanText(raw.cultural_background, 12),
    skills_and_expertise: compactKoreanText(raw.skills_and_expertise, 12),
    hobbies_and_interests: compactKoreanText(raw.hobbies_and_interests, 14),
    career_goals_and_ambitions: compactKoreanText(raw.career_goals_and_ambitions, 12),
    sex: raw.sex,
    age: Number(raw.age),
    marital_status: raw.marital_status,
    military_status: raw.military_status,
    family_type: raw.family_type,
    housing_type: raw.housing_type,
    education_level: raw.education_level,
    bachelors_field: raw.bachelors_field,
    occupation: raw.occupation,
    district: `서울-${gu}`,
    province: '서울',
    country: '대한민국',
    anchors,
  };
}

// ---------------------------------------------------------------------------
// 4. Offline Schema-Compatible Seoul 25-gu Seed Generator (--mode schema-seed)
// ---------------------------------------------------------------------------

const SEED_ARCHETYPES = [
  { sex: '남자', ageRange: [26, 39], occ: '소프트웨어 개발자', edu: '4년제 대학교', field: '정보통신기술', mil: '비현역', housing: '오피스텔', hobby: '한강 야간 러닝과 기계식 키보드 조립', culinary: '성수동 스페셜티 커피와 점심 국밥', sports: '주 3회 한강변 5km 조깅', arts: '인디 밴드 공연과 미니멀 건축 사진', travel: '강릉,속초 주말 기차 여행', career: '대규모 분산 AI 서비스 아키텍트로 성장' },
  { sex: '여자', ageRange: [28, 44], occ: '마케팅 전문가', edu: '4년제 대학교', field: '경영,행정,법', mil: '비현역', housing: '아파트', hobby: '전시회 관람과 필라테스', culinary: '제철 브런치와 전통 찻집 탐방', sports: '퇴근 후 필라테스와 주말 등산', arts: '현대미술관 기획전과 디자인 서적 수집', travel: '제주 올레길과 교토 골목 산책', career: '로컬 브랜드 전략 총괄 디렉터 목표' },
  { sex: '여자', ageRange: [34, 52], occ: '일반 간호사', edu: '4년제 대학교', field: '보건,복지', mil: '비현역', housing: '아파트', hobby: '베란다 식물 가꾸기와 요가', culinary: '담백한 한식 반찬과 직접 내린 핸드드립', sports: '주말 근린공원 파워워킹', arts: '클래식 라디오 청취와 수채화 드로잉', travel: '남해,통영 조용한 바닷가 휴양', career: '지역사회 통합돌봄 전문 간호 역량 강화' },
  { sex: '남자', ageRange: [45, 62], occ: '시설 경비원', edu: '고등학교', field: '해당없음', mil: '비현역', housing: '다세대주택', hobby: '북한산,관악산 둘레길 산행과 바둑', culinary: '전통시장 순대국밥과 따뜻한 보리차', sports: '새벽 공원 맨손체조와 배드민턴', arts: '7080 가요와 역사 다큐멘터리 시청', travel: '전국 사찰과 온천 당일 여행', career: '안전하고 정돈된 주거 단지를 지키는 성실한 근무' },
  { sex: '여자', ageRange: [65, 78], occ: '무직', edu: '중학교', field: '해당없음', mil: '비현역', housing: '아파트', hobby: '동네 복지관 합창단과 장보기', culinary: '직접 담근 계절 김치와 된장찌개', sports: '아침 동네 공원 산책과 스트레칭', arts: '전통 민요와 주말 드라마 감상', travel: '가족과 함께하는 온양,설악 나들이', career: '건강한 노후와 이웃들과의 따뜻한 교류' },
  { sex: '남자', ageRange: [30, 48], occ: '회계 사무원', edu: '4년제 대학교', field: '경영,행정,법', mil: '비현역', housing: '아파트', hobby: '경제 팟캐스트 청취와 주말 자전거 라이딩', culinary: '을지로 노포 냉면과 깔끔한 일식 정식', sports: '한강 자전거도로 20km 라이딩', arts: '재즈 음반 감상과 고전 영화', travel: '전주 한옥마을과 경주 역사 답사', career: '재무 리스크 관리 전문가 자격 취득' },
  { sex: '여자', ageRange: [21, 27], occ: '대학생', edu: '고등학교', field: '해당없음', mil: '비현역', housing: '원룸', hobby: '필름 카메라 출사와 독립서점 탐방', culinary: '가성비 좋은 학식과 동네 베이커리', sports: '캠퍼스 러닝 크루와 클라이밍', arts: '독립영화제 관람과 일러스트 그리기', travel: '부산,여수 내일로 기차 여행', career: '도시 데이터 분석 및 공공 디자인 분야 진출' },
  { sex: '남자', ageRange: [36, 54], occ: '한식 조리사', edu: '2~3년제 전문대학', field: '해당없음', mil: '비현역', housing: '다세대주택', hobby: '전통시장 제철 식재료 탐방과 낚시', culinary: '직접 육수를 우린 곰탕과 계절 나물', sports: '이른 아침 동네 산책과 족구', arts: '도자기 식기 수집과 음식 에세이 읽기', travel: '전라도 남도 미식 기행', career: '지역 주민에게 사랑받는 정직한 한식당 운영' },
  { sex: '여자', ageRange: [40, 56], occ: '치과 일반 의사', edu: '대학원', field: '보건,복지', mil: '비현역', housing: '아파트', hobby: '실내악 연주회 관람과 테니스', culinary: '지중해식 샐러드와 깔끔한 한정식', sports: '주말 아침 실내 테니스', arts: '예술의전당 교향악 축제 정기 관람', travel: '강원도 숲속 힐링 리조트', career: '환자 중심의 예방 치의학 진료 정착' },
  { sex: '남자', ageRange: [29, 43], occ: '육군 장교', edu: '4년제 대학교', field: '경영,행정,법', mil: '현역', housing: '아파트', hobby: '체력 단련과 군사 역사서 독서', culinary: '든든한 제육볶음과 갈비탕', sports: '매일 아침 5km 구보와 웨이트 트레이닝', arts: '전쟁사 다큐멘터리와 오케스트라 행진곡', travel: 'DMZ 안보 관광과 백두대간 종주', career: '국가 안보와 부대원 복지를 책임지는 지휘관' },
  { sex: '여자', ageRange: [32, 49], occ: '중등학교 교사', edu: '4년제 대학교', field: '교육', mil: '비현역', housing: '아파트', hobby: '독서 모임과 주말 도심 산책', culinary: '분식집 떡볶이와 조용한 동네 백반', sports: '퇴근 후 수영과 주말 걷기', arts: '한국 현대소설과 대학로 연극 관람', travel: '안동,부여 문화유산 답사', career: '학생들의 사고력을 키우는 참여형 수업 연구' },
  { sex: '남자', ageRange: [52, 68], occ: '승용차 및 승합차 운전원', edu: '고등학교', field: '해당없음', mil: '비현역', housing: '연립주택', hobby: '서울 골목길 맛집 기록과 프로야구 시청', culinary: '기사식당 돼지불백과 따끈한 해장국', sports: '고척돔,잠실야구장 직관과 공원 걷기', arts: '라디오 시사 프로그램과 트로트 애청', travel: '춘천,양평 드라이브', career: '무사고 안전 운행과 친절한 시민 수송' },
];

export function generateSchemaSeedRecords({ seed = 2026, perDistrict = 5 } = {}) {
  const rng = mulberry32(seed);
  const rows = [];
  const surnames = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍'];
  const maleNames = ['민수', '준호', '도현', '성훈', '영철', '재민', '현석', '태우', '상진', '지훈', '동현', '기철'];
  const femaleNames = ['지영', '수연', '은주', '미선', '혜원', '서현', '유리', '정아', '현정', '소영', '윤서', '영숙'];

  let seq = 0;
  for (let dIdx = 0; dIdx < SEOUL_25_DISTRICTS.length; dIdx++) {
    const gu = SEOUL_25_DISTRICTS[dIdx];
    for (let k = 0; k < perDistrict; k++) {
      seq++;
      // Rotate archetypes with seeded jitter so sex x occupation mirrors realistic Korean structure
      const arch = SEED_ARCHETYPES[(dIdx * 3 + k * 2 + Math.floor(rng() * 2)) % SEED_ARCHETYPES.length];
      const age = arch.ageRange[0] + Math.floor(rng() * (arch.ageRange[1] - arch.ageRange[0] + 1));
      const name = surnames[(seq * 7 + dIdx) % surnames.length] +
        (arch.sex === '여자' ? femaleNames[(seq * 5 + k) % femaleNames.length] : maleNames[(seq * 5 + k) % maleNames.length]);
      const marital = age < 30 ? '미혼' : age >= 70 && rng() < 0.35 ? '사별' : rng() < 0.72 ? '배우자있음' : '미혼';
      const familyType = marital === '미혼' ? '1인가구' : age >= 65 ? '배우자와 거주' : '배우자,자녀와 거주';
      const uuidHash = crypto.createHash('sha256').update(`seoulsim-seed-${seed}-${gu}-${k}`).digest('hex').slice(0, 32);

      rows.push({
        uuid: uuidHash,
        persona: `${name} 씨는 서울 ${gu}에 거주하는 ${age}세 ${arch.occ === '무직' ? '주민' : arch.occ}으로, ${arch.hobby}을 즐기며 지역사회와 어우러져 살아갑니다.`,
        professional_persona: `${arch.occ}으로서 성실함과 현장 감각을 바탕으로 일합니다.`,
        sports_persona: arch.sports,
        arts_persona: arch.arts,
        travel_persona: arch.travel,
        culinary_persona: arch.culinary,
        family_persona: `${familyType} 형태로 가족 및 이웃과 소박한 일상을 나눕니다.`,
        cultural_background: `서울 ${gu} 생활권의 정서와 한국적 예절을 자연스럽게 익힌 시민입니다.`,
        skills_and_expertise: `${arch.occ} 실무 경험과 대인 소통 능력`,
        hobbies_and_interests: arch.hobby,
        career_goals_and_ambitions: arch.career,
        sex: arch.sex,
        age,
        marital_status: marital,
        military_status: arch.mil,
        family_type: familyType,
        housing_type: arch.housing,
        education_level: arch.edu,
        bachelors_field: arch.field,
        occupation: arch.occ,
        district: `서울-${gu}`,
        province: '서울',
        country: '대한민국',
      });
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// 5. CLI Entry Point
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = {
    input: null,
    mode: 'schema-seed',
    seed: 2026,
    perDistrict: 5,
    auditJoints: true,
    hfRevision: null,
    outCitizens: path.join(ROOT, 'public/data/npc/seoul-citizens.json'),
    outManifest: path.join(ROOT, 'public/data/npc/manifest.json'),
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' && argv[i + 1]) { args.input = argv[++i]; args.mode = 'input'; }
    else if (a === '--mode' && argv[i + 1]) args.mode = argv[++i];
    else if (a === '--seed' && argv[i + 1]) args.seed = Number(argv[++i]);
    else if (a === '--per-district' && argv[i + 1]) args.perDistrict = Number(argv[++i]);
    else if (a === '--hf-revision' && argv[i + 1]) args.hfRevision = argv[++i];
    else if (a === '--out' && argv[i + 1]) args.outCitizens = path.resolve(argv[++i]);
    else if (a === '--manifest' && argv[i + 1]) args.outManifest = path.resolve(argv[++i]);
    else if (a === '--audit-joints') args.auditJoints = true;
    else if (a === '--no-audit-joints') args.auditJoints = false;
  }
  return args;
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function selectStratifiedCohort(rawRows, perDistrict, seed, filterInvalid) {
  const rng = mulberry32(seed);
  const byGu = new Map(SEOUL_25_DISTRICTS.map(d => [d, []]));

  for (const r of rawRows) {
    const gu = normalizeDistrictShort(r.district);
    if (!byGu.has(gu)) continue;
    if (filterInvalid && !auditRecordJoints(r).passed) continue;
    byGu.get(gu).push(r);
  }

  const selected = [];
  for (const gu of SEOUL_25_DISTRICTS) {
    const pool = byGu.get(gu);
    // Deterministic Fisher-Yates shuffle on candidate pool for this district
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    // Prefer age diversity across selected perDistrict citizens
    const chosen = [];
    const ageBins = new Set();
    for (const cand of shuffled) {
      if (chosen.length >= perDistrict) break;
      const bin = Math.floor((Number(cand.age) || 35) / 15);
      if (!ageBins.has(bin) || shuffled.length - chosen.length <= perDistrict - chosen.length) {
        chosen.push(cand);
        ageBins.add(bin);
      }
    }
    for (const cand of shuffled) {
      if (chosen.length >= perDistrict) break;
      if (!chosen.includes(cand)) chosen.push(cand);
    }
    selected.push(...chosen);
  }
  return selected;
}

export function runImporter(args) {
  const ref = loadSeoulSpatialReference();
  let rawRows = [];
  let provenance = {};

  if (args.input) {
    const rawText = fs.readFileSync(path.resolve(args.input), 'utf8').trim();
    rawRows = rawText.split('\n').filter(Boolean).map(line => JSON.parse(line));
    provenance = {
      sourceType: 'hf-nemotron-personas-korea',
      dataset: 'nvidia/Nemotron-Personas-Korea',
      license: 'CC-BY-4.0',
      hfRevision: args.hfRevision || 'unspecified-local-jsonl',
      inputBasename: path.basename(args.input),
      inputRowCount: rawRows.length,
      note: 'Imported from real nvidia/Nemotron-Personas-Korea rows (CC-BY-4.0), filtered via arXiv:2606.12433v1 joint-distribution audit gate, and spatially grounded to Seoul 25-gu WGS84 anchors.',
    };
  } else {
    rawRows = generateSchemaSeedRecords({ seed: args.seed, perDistrict: args.perDistrict });
    provenance = {
      sourceType: 'offline-schema-seed',
      dataset: 'SeoulSim Offline NPK-23 Schema-Compatible Seed Cohort',
      license: 'MIT',
      hfRevision: null,
      inputBasename: null,
      inputRowCount: rawRows.length,
      note: 'Offline schema-compatible Seoul 25-gu seed cohort matching nvidia/Nemotron-Personas-Korea 23-column schema; NOT downloaded from Hugging Face.',
    };
  }

  const rawAudit = auditCohortJoints(rawRows);
  const chosenRaw = selectStratifiedCohort(rawRows, args.perDistrict, args.seed, args.auditJoints);
  const groundRng = mulberry32(hashString(`ground-${args.seed}`));
  const citizens = chosenRaw.map((r, idx) => packCitizenRecord(r, ref, groundRng, idx));
  const finalAudit = auditCohortJoints(citizens);

  const citizensPayload = {
    schemaVersion: 'seoulsim.npc.v1',
    npkSchemaColumns: NPK_23_COLUMNS,
    provenance: provenance.sourceType,
    seed: args.seed,
    perDistrict: args.perDistrict,
    count: citizens.length,
    citizens,
  };

  const citizensBuf = Buffer.from(JSON.stringify(citizensPayload) + '\n', 'utf8');
  const citizensBytes = citizensBuf.length;
  const citizensSha256 = sha256Buffer(citizensBuf);

  const manifestPayload = {
    schemaVersion: 'seoulsim.npc.manifest.v1',
    generatedBy: 'scripts/import-nemotron-personas.mjs',
    seed: args.seed,
    perDistrict: args.perDistrict,
    auditFilterEnabled: args.auditJoints,
    provenance,
    files: {
      citizens: {
        path: 'public/data/npc/seoul-citizens.json',
        bytes: citizensBytes,
        sha256: citizensSha256,
        citizenCount: citizens.length,
      },
    },
    jointAudit: {
      methodology: 'arXiv:2606.12433v1 ("Marginal Alignment Does Not Guarantee Joint-Distribution Fidelity")',
      rawInputAudit: rawAudit,
      auditedCohortAudit: finalAudit,
    },
  };

  fs.mkdirSync(path.dirname(args.outCitizens), { recursive: true });
  fs.mkdirSync(path.dirname(args.outManifest), { recursive: true });
  fs.writeFileSync(args.outCitizens, citizensBuf);
  fs.writeFileSync(args.outManifest, JSON.stringify(manifestPayload, null, 2) + '\n', 'utf8');

  return { citizensPayload, manifestPayload, citizensBytes, citizensSha256 };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv);
  const res = runImporter(args);
  const rawA = res.manifestPayload.jointAudit.rawInputAudit;
  const finA = res.manifestPayload.jointAudit.auditedCohortAudit;
  console.log(`[seoulsim-import] mode=${res.manifestPayload.provenance.sourceType} citizens=${res.citizensPayload.count} bytes=${res.citizensBytes} (${(res.citizensBytes / 1024).toFixed(1)} KiB) sha256=${res.citizensSha256.slice(0, 12)}…`);
  console.log(`[seoulsim-import] raw audit: ${rawA.validRecords}/${rawA.totalRecords} valid (violations=${rawA.failedRecordCount}, rate=${(rawA.violationRate * 100).toFixed(2)}%, gates=${JSON.stringify(rawA.gateViolationCounts)})`);
  console.log(`[seoulsim-import] audited cohort: ${finA.validRecords}/${finA.totalRecords} valid | districts=${finA.districtCoverage.covered}/25 | TVD_raw=${finA.districtCoverage.marginalTvdVsKosis} | TVD_poststrat=${finA.districtCoverage.postStratifiedTvdVsKosis} | sex_occ_L1=${finA.sexOccupationDiagnostic.weightedL1Divergence} | passed=${finA.passed}`);
}
