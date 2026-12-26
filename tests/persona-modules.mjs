// Comprehensive unit and invariant tests for Round 14 Wave 1 modular persona engine:
// research/seoulsim/society/persona-modules/{pgm-korea,narrative-ko,codec-compact,index}.mjs
// Pure Node.js 22 ESM, zero external dependencies, zero temp-file leaks.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PERSONA_MODULE_NAMES,
  REFERENCE_YEAR,
  AGE_BANDS_6,
  KOSIS_AGE_BAND_WEIGHTS_6,
  SEOUL_25_GU,
  HOUSING_TYPES,
  HOUSING_TENURES,
  MARITAL_STATUSES,
  EDUCATION_LEVELS,
  COHORT_GIVEN_NAMES,
  BLOCKED_POLITICIAN_NAMES,
  isBlockedPublicFigureName,
  isBlockedPoliticianName,
  sampleGenerationalKoreanName,
  resolveSafeKoreanName,
  loadReferenceTables,
  planKosisStratifiedSlots,
  checkPgmRealismInvariants,
  josa,
  composeKoreanNarratives,
  synthesizeInterview,
  buildPersonaPrompt,
  SCHEMA_V1,
  SCHEMA_V2,
  COMPACT_MAX_BYTES,
  encodeCompactCorpus,
  serializeCompactCorpus,
  computeCorpusSha256,
  decodeCompactPersona,
  decodeCompactCorpus,
  hasForbiddenKeysInJsonText,
  composePersona,
} from '../research/seoulsim/society/persona-modules/index.mjs';
import { detectPii } from '../scripts/import-kr-personas.mjs';

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const RAW_ENUM_RE = /\b(single_youth|single_senior|dual_income|single_earner_family|multi_gen|student_jobseeker|mid_low|mid_high|seoul_gu|city_si|county_gun|metro_gu|special_city|wolse|jeonse|owner)\b/;

function assertNoNegZeroOrNonFinite(val, pathStr = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `${pathStr}: non-finite number ${val}`);
    assert.ok(!Object.is(val, -0), `${pathStr}: negative zero detected`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      assert.ok(Object.hasOwn(val, i), `${pathStr}[${i}]: sparse array hole`);
      assertNoNegZeroOrNonFinite(val[i], `${pathStr}[${i}]`);
    }
    return;
  }
  if (val && typeof val === 'object') {
    for (const k of Object.keys(val)) {
      assertNoNegZeroOrNonFinite(val[k], `${pathStr}.${k}`);
    }
  }
}

const t0 = Date.now();
const ref = loadReferenceTables();

// =========================================================================
// Section 1: PGM Joint Korean Life-Cycle Realism (pgm-korea.mjs)
// =========================================================================
const plan = planKosisStratifiedSlots({ seed: 2026, count: 360, ...ref });
assert.equal(plan.slots.length, 360, 'plan should produce 360 stratified slots');

const usedNames = new Set();
const personas = plan.slots.map(slot => composePersona(slot, {
  modules: ['pgm', 'psyche', 'bounded', 'history', 'narrative'],
  seed: 2026,
  usedNames,
  ...ref,
}));
assert.equal(personas.length, 360);

// Exact KOSIS strata counts & TVDs
const sidoCounts = Object.create(null);
const seoulGuCounts = Object.create(null);
const ageBandCounts = Object.create(null);
for (const b of AGE_BANDS_6) ageBandCounts[b] = 0;
for (const p of personas) {
  sidoCounts[p.sido] = (sidoCounts[p.sido] || 0) + 1;
  if (p.gu) seoulGuCounts[p.gu] = (seoulGuCounts[p.gu] || 0) + 1;
  ageBandCounts[p.ageBand] += 1;
}
assert.equal(Object.keys(sidoCounts).length, 17, 'all 17 sidos covered');
assert.equal(Object.keys(seoulGuCounts).length, 25, 'all 25 Seoul gus covered');
assert.equal(sidoCounts['서울'], 67, 'exact Seoul count 67 preserved');
assert.equal(ageBandCounts['60-69'], 63, 'exact 60-69 count 63 preserved');
assert.equal(ageBandCounts['70+'], 54, 'exact 70+ count 54 preserved');

let ageBandTvd = 0;
for (const b of AGE_BANDS_6) {
  ageBandTvd += Math.abs(ageBandCounts[b] / 360 - KOSIS_AGE_BAND_WEIGHTS_6[b]);
}
ageBandTvd *= 0.5;
let sidoTvd = 0;
for (let i = 0; i < ref.tables.provinces.length; i++) {
  const s = ref.tables.provinces[i];
  sidoTvd += Math.abs((sidoCounts[s] || 0) / 360 - ref.kosis.sidoShares[i]);
}
sidoTvd *= 0.5;
assert.ok(ageBandTvd < 0.01, `KOSIS ageBand TVD ${ageBandTvd} must be < 0.01`);
assert.ok(sidoTvd < 0.01, `KOSIS sido TVD ${sidoTvd} must be < 0.01`);

// Zero PGM realism invariant violations across all 360 personas
for (const p of personas) {
  const violations = checkPgmRealismInvariants(p);
  assert.deepEqual(violations, [], `PGM violations for ${p.id}: ${violations.join('; ')}`);
}

// Explicit checks on impossible hobbies, DSR bounds, life-cycle, housing, career
const youngOrLowGolf = personas.filter(p => (
  p.hobbies.includes('골프')
  && (p.age < 28 || p.incomeTier === 'low' || p.householdType === 'student_jobseeker' || (!p.employed && p.age < 50))
));
assert.equal(youngOrLowGolf.length, 0, 'zero impossible golf hobbies');

const badYouthDsr = personas.filter(p => (
  (p.householdType === 'student_jobseeker' || p.age <= 22 || (!p.employed && p.incomeTier === 'low'))
  && p.dsrRatio > 0.12
));
assert.equal(badYouthDsr.length, 0, 'zero high-DSR youth/student/low-unemployed records');

const midCareerHousing = personas.filter(p => (
  p.employed && p.age >= 30 && p.age <= 59 && (p.housingTenure === 'owner' || p.housingTenure === 'jeonse')
));
const youngStudent = personas.filter(p => p.age <= 24 && p.householdType === 'student_jobseeker');
const meanMidDsr = midCareerHousing.reduce((a, p) => a + p.dsrRatio, 0) / midCareerHousing.length;
const meanYouthDsr = youngStudent.reduce((a, p) => a + p.dsrRatio, 0) / Math.max(1, youngStudent.length);
assert.ok(meanMidDsr > meanYouthDsr + 0.20, `mid-career owner/jeonse DSR (${meanMidDsr.toFixed(3)}) must exceed young student DSR (${meanYouthDsr.toFixed(3)})`);

const ageUnder25 = personas.filter(p => p.age <= 24);
const singleUnder25Share = ageUnder25.filter(p => p.maritalStatus === '미혼').length / ageUnder25.length;
assert.ok(singleUnder25Share > 0.85, `age <= 24 single share ${singleUnder25Share} must exceed 85%`);
assert.equal(personas.filter(p => p.age < 40 && p.maritalStatus === '사별').length, 0, '0 widowed under 40');
assert.equal(personas.filter(p => p.age <= 21 && p.educationLevel === '대학원').length, 0, '0 grad degree <= 21');

const senior70 = personas.filter(p => p.age >= 70);
const thirties = personas.filter(p => p.age >= 30 && p.age <= 39);
const seniorLowEdu = senior70.filter(p => p.educationLevel === '중졸이하' || p.educationLevel === '고졸').length / senior70.length;
const thirtiesLowEdu = thirties.filter(p => p.educationLevel === '중졸이하' || p.educationLevel === '고졸').length / thirties.length;
assert.ok(seniorLowEdu > thirtiesLowEdu + 0.30, '70+ cohort must have higher 중졸이하/고졸 share than 30-39');

const studioOrOffi = personas.filter(p => p.housingType === '원룸고시원' || p.housingType === '오피스텔');
const studioYoungOrSolo = studioOrOffi.filter(p => p.fz === 1 || p.age < 40).length / Math.max(1, studioOrOffi.length);
assert.ok(studioYoungOrSolo >= 0.70, `원룸고시원/오피스텔 should skew toward 1-person/young renters (got ${studioYoungOrSolo.toFixed(2)})`);

// Calibrated psychological & bounded-rationality distribution gates
const lifeSatMean = personas.reduce((a, p) => a + p.psyche.lifeSat, 0) / personas.length;
const lonelyRate = personas.filter(p => p.psyche.lonely).length / personas.length;
const stressRate = personas.filter(p => p.psyche.stress).length / personas.length;
const lambdas = personas.map(p => p.boundedRationality.lossAversionLambda);
const lambdaMean = lambdas.reduce((a, b) => a + b, 0) / lambdas.length;
const lambdaSd = Math.sqrt(lambdas.reduce((a, b) => a + (b - lambdaMean) ** 2, 0) / lambdas.length);
assert.ok(lifeSatMean >= 5.6 && lifeSatMean <= 7.2, `lifeSatMean ${lifeSatMean} out of [5.6, 7.2]`);
assert.ok(lonelyRate >= 0.12 && lonelyRate <= 0.32, `lonelyRate ${lonelyRate} out of [0.12, 0.32]`);
assert.ok(stressRate >= 0.16 && stressRate <= 0.38, `stressRate ${stressRate} out of [0.16, 0.38]`);
assert.ok(lambdaSd >= 0.30, `lambdaSd ${lambdaSd} must be >= 0.30`);

// =========================================================================
// Section 2: Generational Korean Naming & Public-Figure Exclusion
// =========================================================================
const modernOnly2000s = new Set([...COHORT_GIVEN_NAMES['2000s']['남성'], ...COHORT_GIVEN_NAMES['2000s']['여성']]);
const elderOnly1940s = new Set([...COHORT_GIVEN_NAMES['1940s']['남성'], ...COHORT_GIVEN_NAMES['1940s']['여성']]);
// Verify disjointness of 1940s and 2000s given-name pools
for (const g of modernOnly2000s) {
  assert.ok(!elderOnly1940s.has(g), `given name ${g} must not appear in both 1940s and 2000s pools`);
}
for (const decadeYear of [1944, 1953]) {
  for (const sex of ['남성', '여성']) {
    for (let k = 0; k < 40; k++) {
      const nm = sampleGenerationalKoreanName(decadeYear, sex, `elder:${decadeYear}:${sex}:${k}`);
      const given = nm.slice(1);
      assert.ok(!modernOnly2000s.has(given), `elder (${decadeYear}) got 2000s name ${nm}`);
      assert.ok(!isBlockedPublicFigureName(nm), `elder name collided with blocklist: ${nm}`);
    }
  }
}
for (const sex of ['남성', '여성']) {
  for (let k = 0; k < 40; k++) {
    const nm = sampleGenerationalKoreanName(2004, sex, `youth:2004:${sex}:${k}`);
    const given = nm.slice(1);
    assert.ok(!elderOnly1940s.has(given), `2000s youth got 1940s elder name ${nm}`);
    assert.ok(!isBlockedPublicFigureName(nm), `youth name collided with blocklist: ${nm}`);
  }
}

// 1,080 personas across 3 seeds -> 0 blocked public-figure hits
assert.ok(BLOCKED_POLITICIAN_NAMES.size >= 210, 'unified blocklist must contain >= 210 names');
for (const seed of [2026, 2027, 2028]) {
  const sp = planKosisStratifiedSlots({ seed, count: 360, ...ref });
  for (const slot of sp.slots) {
    const p = composePersona(slot, { modules: ['pgm'], seed, ...ref });
    assert.equal(isBlockedPoliticianName(p.name), false, `seed ${seed} emitted blocked name ${p.name}`);
  }
}

// Forced-collision regression on known blocked names
for (const blocked of ['안철수', '한동훈', '강만수', '윤석열', '이재명', '김대중']) {
  assert.equal(isBlockedPoliticianName(blocked), true, `${blocked} must be blocked`);
  assert.equal(isBlockedPublicFigureName(blocked), true, `${blocked} must be blocked`);
  const rerolled = resolveSafeKoreanName(blocked, 1975, '남성', `force:${blocked}`);
  assert.notEqual(rerolled, blocked, `resolveSafeKoreanName must reroll ${blocked}`);
  assert.equal(isBlockedPoliticianName(rerolled), false, `rerolled name ${rerolled} must not be blocked`);
  const rerolled2 = sampleGenerationalKoreanName(1975, '남성', `force2:${blocked}`, { initialCandidate: blocked });
  assert.notEqual(rerolled2, blocked, `sampleGenerationalKoreanName must reject initialCandidate ${blocked}`);
  assert.equal(isBlockedPoliticianName(rerolled2), false);
  const badP = { ...personas[0], name: blocked };
  assert.ok(checkPgmRealismInvariants(badP).length > 0, `checkPgmRealismInvariants must flag ${blocked}`);
}

// =========================================================================
// Section 3: Selective Korean Prose Naturalness, Uniqueness & Materializers
// =========================================================================
assert.equal(josa('서울', '으로/로'), '서울로', 'ㄹ batchim takes 로');
assert.equal(josa('부산', '으로/로'), '부산으로', 'ㄴ batchim takes 으로');
assert.equal(josa('제주', '으로/로'), '제주로', 'no batchim takes 로');
assert.equal(josa('김채원', '은/는'), '김채원은');
assert.equal(josa('이아윤', '이/가'), '이아윤이');
assert.equal(josa('박지우', '이/가'), '박지우가');
assert.equal(josa('독서', '을/를'), '독서를');
assert.equal(josa('등산', '을/를'), '등산을');
assert.equal(josa('요가', '와/과'), '요가와');
assert.equal(josa('헬스', '와/과'), '헬스와');
assert.equal(josa('축구', '와/과'), '축구와');
assert.equal(josa('캠핑', '와/과'), '캠핑과');

const personaTexts = new Set();
const profTexts = new Set();
const dailyTexts = new Set();
let totalProseChars = 0;

for (const p of personas) {
  assert.deepEqual(Object.keys(p.narratives).sort(), ['dailyCivic', 'persona', 'professional']);
  const { persona: tp, professional: tpr, dailyCivic: td } = p.narratives;

  personaTexts.add(tp);
  profTexts.add(tpr);
  dailyTexts.add(td);
  const combinedLen = tp.length + tpr.length + td.length;
  totalProseChars += combinedLen;
  assert.ok(combinedLen <= 305, `${p.id}: combined prose ${combinedLen} exceeds 305 chars`);

  // Sentence count & length bounds
  const pSentences = tp.split(/[.!?]\s*/).filter(Boolean);
  assert.ok(pSentences.length >= 2, `${p.id}: persona prose must have >= 2 sentences`);
  assert.ok(tp.length >= 45 && tp.length <= 130, `${p.id}: persona length ${tp.length} out of bounds`);
  const prSentences = tpr.split(/[.!?]\s*/).filter(Boolean);
  assert.ok(prSentences.length >= 1 && prSentences.length <= 2, `${p.id}: professional must have 1-2 sentences`);
  assert.ok(tpr.length >= 25 && tpr.length <= 100, `${p.id}: professional length ${tpr.length} out of bounds`);
  const dSentences = td.split(/[.!?]\s*/).filter(Boolean);
  assert.ok(dSentences.length >= 1 && dSentences.length <= 2, `${p.id}: dailyCivic must have 1-2 sentences`);
  assert.ok(td.length >= 25 && td.length <= 100, `${p.id}: dailyCivic length ${td.length} out of bounds`);

  // Zero raw English enums, zero robotic comma-lists, local grounding, zero banned punct
  for (const s of [tp, tpr, td]) {
    assert.equal(RAW_ENUM_RE.test(s), false, `${p.id}: raw English enum leaked in prose: ${s}`);
    assert.equal(BANNED_PUNCT_RE.test(s), false, `${p.id}: banned punct in prose`);
    assert.equal(LONE_SURROGATE_RE.test(s), false, `${p.id}: lone surrogate in prose`);
    assert.equal(detectPii(s), null, `${p.id}: unexpected PII hit in prose`);
    for (const sent of s.split(/[.!?]\s*/).filter(Boolean)) {
      assert.ok(sent.split(',').length <= 5, `${p.id}: robotic comma list in sentence: ${sent}`);
    }
  }
  const placeAnchor = p.gu || p.sido;
  assert.ok(tp.includes(placeAnchor), `${p.id}: persona prose must mention local anchor ${placeAnchor}`);
}

assert.equal(personaTexts.size, 360, '100% unique persona prose across 360 citizens');
assert.ok(profTexts.size >= 340, `professional prose uniqueness ${profTexts.size}/360 must be >= 340`);
assert.ok(dailyTexts.size >= 340, `dailyCivic prose uniqueness ${dailyTexts.size}/360 must be >= 340`);
const avgProseChars = totalProseChars / personas.length;
assert.ok(avgProseChars <= 285, `combined avg prose chars ${avgProseChars.toFixed(1)} must be <= 285`);

// On-demand prompt & interview materializers
const sampleP = personas[0];
const pCompact1 = buildPersonaPrompt(sampleP, { style: 'compact' });
const pCompact2 = buildPersonaPrompt(sampleP, { style: 'compact' });
const pNemotron = buildPersonaPrompt(sampleP, { style: 'nemotron' });
const pSimile = buildPersonaPrompt(sampleP, { style: 'simile' });
assert.equal(pCompact1, pCompact2, 'compact prompt must be deterministic');
assert.notEqual(pCompact1, pNemotron, 'compact and nemotron prompts must differ');
assert.notEqual(pCompact1, pSimile, 'compact and simile prompts must differ');
assert.notEqual(pNemotron, pSimile, 'nemotron and simile prompts must differ');
assert.ok(pNemotron.includes('[페르소나]') && pNemotron.includes('[직업 배경]') && pNemotron.includes('[성격 지표]'));
assert.ok(pSimile.includes('[심리학자 소견]') && pSimile.includes('[경제학자 소견]') && pSimile.includes('[사회학자 소견]'));
for (const pr of [pCompact1, pNemotron, pSimile]) {
  assert.equal(BANNED_PUNCT_RE.test(pr), false);
  assert.equal(LONE_SURROGATE_RE.test(pr), false);
  assert.equal(detectPii(pr), null);
}
assert.throws(() => buildPersonaPrompt(sampleP, { style: 'invalid_style' }), TypeError);

const iv1 = synthesizeInterview(sampleP);
const iv2 = synthesizeInterview(sampleP);
assert.deepEqual(iv1, iv2, 'synthesizeInterview must be deterministic');
assert.equal(iv1.questions.length, 10, 'interview must have 10 questions');
assert.deepEqual(
  iv1.questions.map(q => q.q),
  ['life', 'housing', 'household', 'commute', 'work', 'social', 'values', 'trust', 'outlook', 'wish'],
);
for (const q of iv1.questions) {
  assert.ok(typeof q.text === 'string' && q.text.length > 0);
  assert.ok(typeof q.a === 'string' && q.a.length > 5);
  assert.equal(BANNED_PUNCT_RE.test(q.a), false);
  assert.equal(detectPii(q.a), null);
}
assert.deepEqual(Object.keys(iv1.reflections).sort(), ['economist', 'psychologist', 'sociologist']);
for (const v of Object.values(iv1.reflections)) {
  assert.ok(typeof v === 'string' && v.length > 10);
  assert.equal(BANNED_PUNCT_RE.test(v), false);
  assert.equal(detectPii(v), null);
}

// =========================================================================
// Section 4: Compact v2 Codec Lossless Round-Trip, Size Reduction & v1 Compat
// =========================================================================
const hydratedCorpus = {
  schema: SCHEMA_V2,
  version: 2,
  generatedBy: 'tests/persona-modules.mjs',
  seed: 2026,
  count: personas.length,
  synthetic: true,
  estimated: true,
  piiFree: true,
  license: 'CC-BY-4.0',
  provenance: {
    tables: 'public/data/npc/ko-personas-tables.json (CC-BY-4.0)',
    demography: 'research/seoulsim/data/korea-targets.json (KOSIS DT_1B04005N Dec 2024, measured: true)',
    psyche: 'public/data/npc/psyche.json (Statistics Korea 2024 and KDCA 2024 calibrated model)',
    tenure: 'public/lib/tenure.js (2025 Population and Housing Census Table 44)',
  },
  stratificationSummary: {
    sidoCounts,
    seoulGuCounts,
    ageBandCounts,
    kosisAgeBandTvd: Math.round(ageBandTvd * 1e5) / 1e5,
    kosisSidoTvd: Math.round(sidoTvd * 1e5) / 1e5,
  },
  disclaimer: 'Synthetic Korean citizen persona corpus (estimated: true, piiFree: true).',
  personas,
};

const encoded1 = encodeCompactCorpus(hydratedCorpus);
const encoded2 = encodeCompactCorpus(hydratedCorpus);
assert.equal(encoded1.schema, SCHEMA_V2);
assert.equal(encoded1.version, 2);
assert.equal(encoded1.synthetic, true);
assert.equal(encoded1.estimated, true);
assert.equal(encoded1.piiFree, true);
assert.ok(encoded1.dict && typeof encoded1.dict === 'object');
assert.equal(encoded1.personas.length, 360);

for (const row of encoded1.personas) {
  assert.equal(Object.hasOwn(row, 'synthetic'), false, 'hoisted synthetic must not repeat per persona');
  assert.equal(Object.hasOwn(row, 'estimated'), false, 'hoisted estimated must not repeat per persona');
  assert.equal(Object.hasOwn(row, 'piiFree'), false, 'hoisted piiFree must not repeat per persona');
  assert.equal(Object.hasOwn(row, 'interview'), false, 'interview must not be stored on disk');
  assert.equal(row.bh.length, 6);
  for (const tuple of row.bh) assert.equal(tuple.length, 5, 'default-context bh tuple must be length 5');
  assert.equal(row.pr.length, 3, 'prose tuple must have 3 elements');
}

const rawV2a = serializeCompactCorpus(encoded1);
const rawV2b = serializeCompactCorpus(encoded2);
assert.equal(rawV2a, rawV2b, 'compact v2 serialization must be byte-identical');
assert.equal(computeCorpusSha256(rawV2a), computeCorpusSha256(rawV2b));
assert.equal(BANNED_PUNCT_RE.test(rawV2a), false, 'serialized compact v2 must have 0 banned punctuation');

const compactBytes = Buffer.byteLength(rawV2a, 'utf8');
const v1BaselineBytes = 1208196;
const reductionVsV1 = 1 - compactBytes / v1BaselineBytes;
const expandedV2WithInterviews = JSON.stringify({
  ...hydratedCorpus,
  personas: personas.map(p => ({ ...p, interview: synthesizeInterview(p) })),
});
const expandedBytes = Buffer.byteLength(expandedV2WithInterviews, 'utf8');
const reductionVsExpanded = 1 - compactBytes / expandedBytes;

assert.ok(compactBytes <= COMPACT_MAX_BYTES, `compact v2 bytes ${compactBytes} exceeds ${COMPACT_MAX_BYTES}`);
assert.ok(reductionVsV1 > 0.62, `reduction vs v1 (${(reductionVsV1 * 100).toFixed(2)}%) must exceed 62%`);
assert.ok(reductionVsExpanded > 0.60, `reduction vs expanded v2 (${(reductionVsExpanded * 100).toFixed(2)}%) must exceed 60%`);

const parsedV2 = JSON.parse(rawV2a);
assertNoNegZeroOrNonFinite(parsedV2, 'compactV2');
const decodedCorpus = decodeCompactCorpus(parsedV2);
assert.equal(decodedCorpus.schema, SCHEMA_V2);
assert.equal(decodedCorpus.formatVersion, 2);
assert.equal(decodedCorpus.personas.length, 360);
assertNoNegZeroOrNonFinite(decodedCorpus, 'decodedV2');

for (let i = 0; i < personas.length; i++) {
  assert.deepEqual(decodedCorpus.personas[i], personas[i], `lossless round-trip mismatch at persona[${i}] (${personas[i].id})`);
  const singleDecoded = decodeCompactPersona(parsedV2.personas[i], parsedV2.dict, parsedV2);
  assert.deepEqual(singleDecoded, personas[i], `decodeCompactPersona mismatch at persona[${i}]`);
}

// Custom 6-tuple behavioralHistory context round-trip
const customCtxPersona = structuredClone(personas[0]);
customCtxPersona.behavioralHistory[0].context = 'custom_imported_policy_event';
const customEnc = encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [customCtxPersona] });
assert.equal(customEnc.personas[0].bh[0].length, 6, 'non-default context should encode as 6-tuple');
const customDec = decodeCompactCorpus(JSON.parse(serializeCompactCorpus(customEnc)));
assert.deepEqual(customDec.personas[0], customCtxPersona, '6-tuple non-default context must round-trip losslessly');

// v1 backward compatibility (read real v1 disk file if present, plus synthetic v1 object)
const v1Sample = {
  schema: SCHEMA_V1,
  version: 1,
  seed: 2026,
  count: 1,
  synthetic: true,
  estimated: true,
  piiFree: true,
  personas: [{
    ...personas[0],
    interview: synthesizeInterview(personas[0]),
  }],
};
const decodedV1 = decodeCompactCorpus(v1Sample);
assert.equal(decodedV1.schema, SCHEMA_V1);
assert.equal(decodedV1.formatVersion, 1);
assert.deepEqual(decodedV1.personas[0], v1Sample.personas[0], 'v1 corpus must decode losslessly');

if (fs.existsSync('research/seoulsim/data/kr-deep-personas.json')) {
  const diskRaw = JSON.parse(fs.readFileSync('research/seoulsim/data/kr-deep-personas.json', 'utf8'));
  const diskDec = decodeCompactCorpus(diskRaw);
  assert.equal(diskDec.personas.length, diskRaw.personas.length);
  assert.ok(diskDec.personas[0].id && typeof diskDec.personas[0].age === 'number');
}

// =========================================================================
// Section 5: Selective Modular Composition (persona-modules/index.mjs)
// =========================================================================
assert.deepEqual(
  PERSONA_MODULE_NAMES,
  ['pgm', 'psyche', 'bounded', 'history', 'narrative', 'interview', 'prompt'],
);

const onlyPgm = composePersona({ id: 'mod-1', sido: '서울', gu: '마포구', age: 31, sex: '여성' }, { modules: ['pgm'] });
assert.equal(onlyPgm.id, 'mod-1');
assert.equal(onlyPgm.sido, '서울');
assert.equal(onlyPgm.gu, '마포구');
assert.equal(onlyPgm.age, 31);
assert.equal(onlyPgm.birthYear, REFERENCE_YEAR - 31);
assert.equal(Object.hasOwn(onlyPgm, 'psyche'), false);
assert.equal(Object.hasOwn(onlyPgm, 'boundedRationality'), false);
assert.equal(Object.hasOwn(onlyPgm, 'behavioralHistory'), false);
assert.equal(Object.hasOwn(onlyPgm, 'narratives'), false);
assert.equal(Object.hasOwn(onlyPgm, 'interview'), false);
assert.equal(Object.hasOwn(onlyPgm, 'systemPrompt'), false);

const pgmPsyBr = composePersona('mod-2', { modules: ['pgm', 'psyche', 'bounded'] });
assert.ok(pgmPsyBr.psyche && pgmPsyBr.boundedRationality);
assert.equal(Object.hasOwn(pgmPsyBr, 'behavioralHistory'), false);
assert.equal(Object.hasOwn(pgmPsyBr, 'narratives'), false);
assert.equal(Object.hasOwn(pgmPsyBr, 'interview'), false);
assert.equal(Object.hasOwn(pgmPsyBr, 'systemPrompt'), false);

const pgmNarrPrompt = composePersona(2026, { modules: ['pgm', 'narrative', 'prompt'], promptStyle: 'nemotron' });
assert.ok(pgmNarrPrompt.narratives && typeof pgmNarrPrompt.systemPrompt === 'string');
assert.ok(pgmNarrPrompt.systemPrompt.includes('[페르소나]'));
assert.equal(Object.hasOwn(pgmNarrPrompt, 'psyche'), false);
assert.equal(Object.hasOwn(pgmNarrPrompt, 'boundedRationality'), false);
assert.equal(Object.hasOwn(pgmNarrPrompt, 'behavioralHistory'), false);
assert.equal(Object.hasOwn(pgmNarrPrompt, 'interview'), false);

const full7 = composePersona('mod-full', { modules: [...PERSONA_MODULE_NAMES], promptStyle: 'simile' });
assert.ok(full7.psyche && full7.boundedRationality);
assert.equal(full7.behavioralHistory.length, 6);
assert.deepEqual(Object.keys(full7.narratives).sort(), ['dailyCivic', 'persona', 'professional']);
assert.equal(full7.interview.questions.length, 10);
assert.ok(full7.systemPrompt.includes('[심리학자 소견]'));

// Reject invalid modules / non-array / sparse / unknown module names
assert.throws(() => composePersona('bad-1', { modules: ['pgm', 'unknown_mod'] }), TypeError);
assert.throws(() => composePersona('bad-2', { modules: [] }), TypeError);
assert.throws(() => composePersona('bad-3', { modules: 'pgm' }), TypeError);
const sparseMods = [];
sparseMods[1] = 'pgm';
assert.throws(() => composePersona('bad-4', { modules: sparseMods }), TypeError);
assert.throws(() => composePersona('bad-5', { modules: ['pgm', 'prompt'], promptStyle: 'xml' }), TypeError);

// =========================================================================
// Section 6: Hostile Input, Prototype-Pollution, Proxy & Hygiene Guards
// =========================================================================
const protoPayload = JSON.parse('{"__proto__":{"polluted":true}}');
assert.throws(() => composePersona(protoPayload, { modules: ['pgm'] }), TypeError);
assert.throws(() => composePersona({ constructor: {} }, { modules: ['pgm'] }), TypeError);
assert.throws(() => composePersona({ id: '__proto__' }, { modules: ['pgm'] }), TypeError);
assert.throws(() => composePersona('__proto__', { modules: ['pgm'] }), TypeError);
assert.throws(() => encodeCompactCorpus(protoPayload), TypeError);
assert.throws(() => decodeCompactCorpus(protoPayload), TypeError);
assert.equal(({}).polluted, undefined, 'Object.prototype must never be polluted');

// Hostile Proxies throwing on get, ownKeys, getPrototypeOf
const hostileGetProxy = new Proxy({ id: 'x', modules: ['pgm'], personas: [], schema: SCHEMA_V2 }, {
  get() { throw new Error('boom-get'); },
});
const hostileKeysProxy = new Proxy({}, {
  ownKeys() { throw new Error('boom-keys'); },
});
const hostileProtoProxy = new Proxy({}, {
  getPrototypeOf() { throw new Error('boom-proto'); },
});
for (const hp of [hostileGetProxy, hostileKeysProxy, hostileProtoProxy]) {
  assert.throws(() => composePersona(hp, { modules: ['pgm'] }), TypeError);
  assert.throws(() => composePersona('ok-id', hp), TypeError);
  assert.throws(() => encodeCompactCorpus(hp), TypeError);
  assert.throws(() => decodeCompactCorpus(hp), TypeError);
}
assert.throws(() => buildPersonaPrompt(hostileGetProxy), TypeError);
assert.throws(() => synthesizeInterview(hostileGetProxy), TypeError);

// Sparse arrays must be rejected without reading Array.prototype
const sparsePersonas = [];
sparsePersonas[1] = personas[0];
assert.throws(() => encodeCompactCorpus({ ...hydratedCorpus, personas: sparsePersonas }), TypeError);

// Non-finite numbers and -0 handling
const negZeroPersona = structuredClone(personas[0]);
negZeroPersona.dsrRatio = -0;
negZeroPersona.psyche.b5.O = -0;
const nzEnc = encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [negZeroPersona] });
assertNoNegZeroOrNonFinite(nzEnc, 'nzEnc');
const nzRaw = serializeCompactCorpus(nzEnc);
assert.equal(/(?<!\d)-0(?![.\d])/.test(nzRaw), false, 'serialized JSON must not contain bare -0 token');
assertNoNegZeroOrNonFinite(decodeCompactCorpus(JSON.parse(nzRaw)));

const nanPersona = structuredClone(personas[0]);
nanPersona.dsrRatio = Number.NaN;
assert.throws(() => encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [nanPersona] }), TypeError);
const infPersona = structuredClone(personas[0]);
infPersona.incManKrw = Number.POSITIVE_INFINITY;
assert.throws(() => encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [infPersona] }), TypeError);

// Out-of-range dict indices rejected cleanly
const badIdxCorpus = structuredClone(parsedV2);
badIdxCorpus.personas[0].d[3] = 9999;
assert.throws(() => decodeCompactCorpus(badIdxCorpus), RangeError);

const negIdxCorpus = structuredClone(parsedV2);
negIdxCorpus.personas[0].d[3] = -1; // sido is non-nullable
assert.throws(() => decodeCompactCorpus(negIdxCorpus), RangeError);

const strIdxCorpus = structuredClone(parsedV2);
strIdxCorpus.personas[0].d[3] = 'toString';
assert.throws(() => decodeCompactCorpus(strIdxCorpus), RangeError);

const floatIdxCorpus = structuredClone(parsedV2);
floatIdxCorpus.personas[0].d[3] = 1.5;
assert.throws(() => decodeCompactCorpus(floatIdxCorpus), RangeError);

// Lone UTF-16 surrogates, control chars, and banned punctuation scrubbed safely
const dirtyTextPersona = structuredClone(personas[0]);
const bannedPunctSample = String.fromCharCode(0x2014, 0x2013, 0x00b7);
dirtyTextPersona.name = `김${bannedPunctSample}민\uD800\x01수`;
dirtyTextPersona.careerGoal = `목표${bannedPunctSample}\uD800달성\x07`;
const dirtyNarr = composeKoreanNarratives(dirtyTextPersona);
const dirtyPrompt = buildPersonaPrompt(dirtyTextPersona, { style: 'compact' });
const dirtyIv = synthesizeInterview(dirtyTextPersona);
for (const s of [dirtyNarr.persona, dirtyNarr.professional, dirtyNarr.dailyCivic, dirtyPrompt, ...dirtyIv.questions.map(q => q.a)]) {
  assert.equal(BANNED_PUNCT_RE.test(s), false, 'banned punct must be scrubbed');
  assert.equal(LONE_SURROGATE_RE.test(s), false, 'lone surrogate must be scrubbed');
  assert.equal(/[\x00-\x1f\x7f-\x9f\ufeff]/.test(s), false, 'control chars must be scrubbed');
}

// =========================================================================
// Section 7: Iteration 2 Regression Suite (Prose, Josa, PGM & Codec Hardening)
// =========================================================================
const CHAR_EN_DASH = String.fromCharCode(0x2013);
const CHAR_EM_DASH = String.fromCharCode(0x2014);
const CHAR_MID_DOT = String.fromCharCode(0x00b7);

// 7a. Korean josa 으로서/로서 and 으로/로 rules
assert.equal(josa('서울', '으로서/로서'), '서울로서', 'ㄹ batchim takes 로서');
assert.equal(josa('직원', '으로서/로서'), '직원으로서', 'ㄴ batchim takes 으로서');
assert.equal(josa('기사', '으로서/로서'), '기사로서', 'vowel takes 로서');
assert.equal(josa('기사', '으로/로'), '기사로', 'vowel takes 로');
assert.equal(josa('경영인', '으로서/로서'), '경영인으로서', 'ㄴ batchim takes 으로서');

const INFO_HOBBY_LIST = ['부동산관심', '주식투자', '자격증', '어학공부', '육아커뮤니티'];
function lastHangulJong(word) {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28;
  return 0;
}

const WHITE_COLLAR = new Set(['관리자', '전문가', '사무']);
const KSIC_MACHINE = new Set(['UTIL', 'MFG', 'CON', 'TRANS', 'BIZ']);
const KSIC_CRAFT = new Set(['UTIL', 'MFG', 'CON', 'TRADE', 'FOOD', 'PERS']);
const KSIC_BAD_SALES = new Set(['CON', 'PRO', 'PUB', 'EDU', 'HEALTH']);

for (const p of personas) {
  const { persona: tp, professional: tpr, dailyCivic: td } = p.narratives;

  // Complete sentence termination across all 3 facets (zero mid-sentence truncation)
  assert.match(tp, /(다|요|까)\.$/, `${p.id}: persona prose truncated: ${tp}`);
  assert.match(tpr, /(다|요|까)\.$/, `${p.id}: professional prose truncated: ${tpr}`);
  assert.match(td, /(다|요|까)\.$/, `${p.id}: dailyCivic prose truncated: ${td}`);

  // Template fluency invariants
  assert.equal(/에서 \d+인 맞벌이 가구의/.test(tp), false, `${p.id}: verbless dual_income phrase: ${tp}`);
  assert.equal(/학력의 배경의/.test(tp), false, `${p.id}: double-genitive edu phrase: ${tp}`);
  assert.equal(/사는.*사는/.test(tp), false, `${p.id}: duplicate 사는: ${tp}`);
  assert.equal(/지내는.*지내는/.test(tp), false, `${p.id}: duplicate 지내는: ${tp}`);
  assert.equal(/기를 이룬다/.test(tpr), false, `${p.id}: awkward 기를 이룬다: ${tpr}`);
  for (const ih of INFO_HOBBY_LIST) {
    assert.equal(
      new RegExp(`${ih}[을를] 즐긴다|${ih}[을를] 즐기며`).test(tp),
      false,
      `${p.id}: info hobby paired with 즐긴다: ${tp}`,
    );
  }

  // Zero invalid 으로서/로서 in professional prose
  for (const m of tpr.matchAll(/([가-힣]+)(으?로서)\b/g)) {
    const j = lastHangulJong(m[1]);
    const exp = (j === 0 || j === 8) ? '로서' : '으로서';
    assert.equal(m[2], exp, `${p.id}: bad 으로서/로서 in ${m[0]}: ${tpr}`);
  }

  // Interview household & work josa coherence
  const iv = synthesizeInterview(p);
  const qMap = Object.fromEntries(iv.questions.map(q => [q.q, q.a]));
  if (p.fz === 1) {
    assert.equal(qMap.household.includes('가족과'), false, `${p.id}: solo household interview mentions 가족과`);
    assert.equal(qMap.household.includes('(1인)'), false, `${p.id}: solo household interview duplicates (1인)`);
  }
  if (p.age >= 35) {
    assert.equal(qMap.household.includes('1인 청년 가구'), false, `${p.id}: age ${p.age} labeled 1인 청년 가구`);
  }
  if (p.employed) {
    const j = lastHangulJong(p.job);
    const expP = (j === 0 || j === 8) ? '로' : '으로';
    assert.ok(qMap.work.includes(p.job + expP), `${p.id}: bad work josa for ${p.job}: ${qMap.work}`);
  }

  // PGM semantic invariants across all 360 personas
  if (p.ksco === '농림어업') assert.equal(p.ksicCode, 'UTIL', `${p.id}: 농림어업 must be UTIL`);
  if (p.ksco === '장치조작') assert.ok(KSIC_MACHINE.has(p.ksicCode), `${p.id}: 장치조작 bad ksic ${p.ksicCode}`);
  if (p.ksco === '기능원') assert.ok(KSIC_CRAFT.has(p.ksicCode), `${p.id}: 기능원 bad ksic ${p.ksicCode}`);
  if (p.ksco === '판매') assert.equal(KSIC_BAD_SALES.has(p.ksicCode), false, `${p.id}: 판매 bad ksic ${p.ksicCode}`);
  if (p.employmentStatus === 'homemaker') {
    assert.equal(p.maritalStatus, '기혼', `${p.id}: homemaker must be married`);
    assert.ok(p.fz >= 2, `${p.id}: homemaker cannot be solo`);
  }
  if (p.employmentStatus === 'student') {
    assert.notEqual(p.educationLevel, '중졸이하', `${p.id}: 중졸이하 cannot be student`);
    assert.notEqual(p.educationLevel, '대학원', `${p.id}: 대학원 cannot be student`);
    if (p.educationLevel === '대졸') assert.notEqual(p.job, '대학생', `${p.id}: 대졸 cannot be 대학생`);
  }
  if (p.housingType === '원룸고시원') {
    assert.notEqual(p.housingTenure, 'family', `${p.id}: 원룸고시원 cannot be family tenure`);
    assert.notEqual(p.housingTenure, 'owner', `${p.id}: 원룸고시원 cannot be owner tenure`);
  }
  if (p.age >= 75 && p.incomeTier === 'low') {
    assert.equal(p.hobbies.includes('주식투자'), false, `${p.id}: low-income 75+ cannot have 주식투자`);
  }
  if (p.housingTenure === 'owner') {
    assert.equal(/전세 자금|내 집/.test(p.careerGoal), false, `${p.id}: owner cannot have rent/home-buy goal`);
  }
  if (p.fz === 1 || p.maritalStatus === '미혼') {
    assert.equal(/자녀/.test(p.careerGoal), false, `${p.id}: solo/unmarried cannot have child goal`);
  }
  const wfhEv = p.behavioralHistory.find(ev => ev.domain === 'commute' && ev.action === 'remote_wfh');
  if (wfhEv) {
    assert.ok(p.employed && WHITE_COLLAR.has(p.ksco), `${p.id}: remote_wfh requires white-collar ksco`);
  }
}

// 7b. Obfuscated public-figure blocklist & spec input scrubbing
for (const obf of [
  `윤\x00석열`,
  `윤${CHAR_EM_DASH}석열`,
  `이${CHAR_MID_DOT}재${CHAR_MID_DOT}명`,
  `이\u200b재명`,
  '이\uFE0F재\uFE0F명',
  '이\u0301재명',
]) {
  assert.equal(isBlockedPublicFigureName(obf), true, `obfuscated name must be blocked: ${JSON.stringify(obf)}`);
  const rerolled = resolveSafeKoreanName(obf, 1970, '남성', `obf:${obf}`);
  assert.equal(isBlockedPublicFigureName(rerolled), false);
  assert.equal(BANNED_PUNCT_RE.test(rerolled), false);
  const comp = composePersona({ id: 'obf-test', name: obf }, { modules: ['pgm'] });
  assert.equal(isBlockedPublicFigureName(comp.name), false);
  assert.equal(BANNED_PUNCT_RE.test(comp.name), false);
}

const dirtySpecRes = composePersona(
  {
    id: `dirty${CHAR_EM_DASH}${CHAR_MID_DOT}\uD800\x07id`,
    name: `김${CHAR_EN_DASH}${CHAR_EM_DASH}\uD800민`,
    sido: '서울',
    sigunguType: `bad${CHAR_EM_DASH}type`,
  },
  { modules: ['pgm'] },
);
assert.equal(BANNED_PUNCT_RE.test(dirtySpecRes.id), false, 'spec id must be scrubbed');
assert.equal(LONE_SURROGATE_RE.test(dirtySpecRes.id), false, 'spec id lone surrogate must be scrubbed');
assert.equal(/[\x00-\x1f\x7f-\x9f]/.test(dirtySpecRes.id), false, 'spec id control chars must be scrubbed');
assert.equal(BANNED_PUNCT_RE.test(dirtySpecRes.name), false, 'spec name must be scrubbed');
assert.equal(LONE_SURROGATE_RE.test(dirtySpecRes.name), false, 'spec name lone surrogate must be scrubbed');
assert.equal(dirtySpecRes.sigunguType, 'seoul_gu', 'Seoul must always enforce seoul_gu');

const nonSeoulBadSg = composePersona({ id: 'non-seoul-sg', sido: '부산', sigunguType: 'seoul_gu' }, { modules: ['pgm'] });
assert.notEqual(nonSeoulBadSg.sigunguType, 'seoul_gu', 'non-Seoul cannot use seoul_gu');
assert.throws(() => composePersona('seed-err', { modules: ['pgm'], seed: 1.5 }), TypeError);
assert.throws(() => composePersona('seed-err2', { modules: ['pgm'], seed: 'bad' }), TypeError);
const hostileSetProxy = new Proxy(new Set(), { get() { throw new Error('evil-set-boom'); } });
assert.throws(() => composePersona('set-proxy', { modules: ['pgm'], usedNames: hostileSetProxy }), TypeError);
assert.throws(() => resolveSafeKoreanName('김민수', 1990, '남성', 'k', { usedNames: hostileSetProxy }), TypeError);

// 7c. Null-prototype value safety ('toString'/'constructor'/'valueOf') in narrative & codec
const protoValPersona = {
  ...structuredClone(personas[0]),
  housingTenure: 'toString',
  householdType: 'constructor',
  incomeTier: 'valueOf',
};
const protoValNarr = composeKoreanNarratives(protoValPersona);
const protoValIv = synthesizeInterview(protoValPersona);
const protoValPrompt = buildPersonaPrompt(protoValPersona, { style: 'nemotron' });
for (const s of [
  protoValNarr.persona,
  protoValNarr.professional,
  protoValNarr.dailyCivic,
  protoValPrompt,
  ...protoValIv.questions.map(q => q.a),
  ...Object.values(protoValIv.reflections),
]) {
  assert.equal(s.includes('[native code]'), false, `Object.prototype leaked into narrative: ${s}`);
}

const protoDomainP = structuredClone(personas[0]);
protoDomainP.behavioralHistory = [{ t: -30, domain: 'toString', action: 'act', outcome: 0.1, magnitude: 0.5 }];
const protoDomainEnc = encodeCompactCorpus({ ...hydratedCorpus, count: 1, personas: [protoDomainP] });
assert.equal(protoDomainEnc.dict.eventContexts, undefined, 'toString domain must not intern native function');
const protoDomainDec = decodeCompactCorpus(protoDomainEnc);
assert.equal(typeof protoDomainDec.personas[0].behavioralHistory[0].context, 'string');
assert.equal(protoDomainDec.personas[0].behavioralHistory[0].context, 'general_event');

// 7d. Single-read TOCTOU & hostile valueOf/toString/bh Proxy in narrative-ko.mjs
let sexReads = 0;
let narrPersonaReads = 0;
const toctouBase = structuredClone(personas[0]);
const toctouTarget = { ...toctouBase };
Object.defineProperty(toctouTarget, 'sex', {
  enumerable: true,
  get() {
    sexReads += 1;
    return '여성';
  },
});
toctouTarget.narratives = {
  get persona() {
    narrPersonaReads += 1;
    return narrPersonaReads === 1 ? '정상적인 한국어 페르소나 문장입니다.' : '';
  },
  professional: toctouBase.narratives.professional,
  dailyCivic: toctouBase.narratives.dailyCivic,
};
const toctouPrompt = buildPersonaPrompt(toctouTarget, { style: 'nemotron' });
assert.equal(sexReads, 1, `sex must be read at most once (got ${sexReads})`);
assert.equal(narrPersonaReads, 1, `narratives.persona must be read at most once (got ${narrPersonaReads})`);
assert.ok(toctouPrompt.includes('정상적인 한국어 페르소나 문장입니다.'), 'TOCTOU single-read value must be used');

const badValueOfP = { ...structuredClone(personas[0]), age: { valueOf() { throw new Error('raw-val-boom'); } } };
assert.throws(() => composeKoreanNarratives(badValueOfP), TypeError);
const badToStringP = { ...structuredClone(personas[0]), name: { toString() { throw new Error('raw-str-boom'); } } };
assert.throws(() => composeKoreanNarratives(badToStringP), TypeError);
const badBhProxyP = {
  ...structuredClone(personas[0]),
  behavioralHistory: new Proxy([], { get() { throw new Error('raw-bh-boom'); } }),
};
assert.throws(() => composeKoreanNarratives(badBhProxyP), TypeError);

// 7e. Codec v2 serialization validation, provenance scrubbing, COMPACT_MAX_BYTES, hostile rawDict, v1-in-v2, rec.n/rec.pr/age, v1 includePrompt, ksicCode=null, JSON key scanner
assert.throws(
  () => serializeCompactCorpus({ schema: SCHEMA_V2, dict: {}, personas: [null] }),
  TypeError,
  'serializeCompactCorpus must reject personas:[null]',
);
const tamperedV2 = structuredClone(parsedV2);
tamperedV2.personas[0].d = [1, 2];
assert.throws(() => serializeCompactCorpus(tamperedV2), RangeError, 'serializeCompactCorpus must reject truncated d tuple');
const bannedV2 = structuredClone(parsedV2);
bannedV2.personas[0].pr[0] = `서울 ${CHAR_EM_DASH} 테스트`;
assert.throws(() => serializeCompactCorpus(bannedV2), TypeError, 'serializeCompactCorpus must reject banned punct in pre-tagged v2');

const dirtyMetaCorpus = {
  ...hydratedCorpus,
  count: 1,
  provenance: { note: `source${CHAR_EM_DASH}\uD800\x01` },
  stratificationSummary: { label: `summary${CHAR_MID_DOT}test` },
  personas: [personas[0]],
};
const cleanMetaSerialized = serializeCompactCorpus(encodeCompactCorpus(dirtyMetaCorpus));
assert.equal(BANNED_PUNCT_RE.test(cleanMetaSerialized), false, 'provenance/stratificationSummary banned punct must be scrubbed');

// COMPACT_MAX_BYTES enforcement + opt-out
assert.throws(() => serializeCompactCorpus(encoded1, { maxBytes: 1000 }), RangeError, 'exceeding maxBytes must throw RangeError');
assert.equal(typeof serializeCompactCorpus(encoded1, { maxBytes: null }), 'string', 'maxBytes: null must allow opting out');

// Direct decodeCompactPersona hostile rawDict / __proto__ / v1-in-v2 / rec.n / rec.pr / age
const sampleRec = parsedV2.personas[0];
const hostileDictGet = new Proxy(parsedV2.dict, { get() { throw new Error('dict-get-boom'); } });
const hostileDictGopd = new Proxy(parsedV2.dict, { getOwnPropertyDescriptor() { throw new Error('dict-gopd-boom'); } });
const hostileDictKeys = new Proxy(parsedV2.dict, { ownKeys() { throw new Error('dict-keys-boom'); } });
const hostileDictProto = new Proxy(parsedV2.dict, { getPrototypeOf() { throw new Error('dict-proto-boom'); } });
for (const hd of [hostileDictGet, hostileDictGopd, hostileDictKeys, hostileDictProto]) {
  assert.throws(() => decodeCompactPersona(sampleRec, hd, parsedV2), TypeError);
}
const protoDict = JSON.parse('{"__proto__":{"pwn":1},"sido":["서울"]}');
assert.throws(() => decodeCompactPersona(sampleRec, protoDict, parsedV2), TypeError);
const protoMeta = JSON.parse('{"__proto__":{"pwn":1},"synthetic":true}');
assert.throws(() => decodeCompactPersona(sampleRec, parsedV2.dict, protoMeta), TypeError);

const smuggledV1InV2 = structuredClone(parsedV2);
smuggledV1InV2.personas.push({ id: 'smuggled-v1', age: 30 });
assert.throws(() => decodeCompactCorpus(smuggledV1InV2), TypeError, 'v1 row smuggled inside v2 corpus must be rejected');

for (const badN of ['', null, undefined, 123, {}]) {
  const badRec = structuredClone(sampleRec);
  badRec.n = badN;
  assert.throws(() => decodeCompactPersona(badRec, parsedV2.dict, parsedV2), TypeError);
}
const badPrRec = structuredClone(sampleRec);
badPrRec.pr = [12345, 'a', 'b'];
assert.throws(() => decodeCompactPersona(badPrRec, parsedV2.dict, parsedV2), TypeError);

for (const badAge of [-5, 125]) {
  const badAgeRec = structuredClone(sampleRec);
  badAgeRec.d[0] = badAge;
  assert.throws(() => decodeCompactPersona(badAgeRec, parsedV2.dict, parsedV2), RangeError);
}

// v1 includePrompt parity (missing narratives and non-object narratives)
const v1NoNarr = structuredClone(v1Sample);
delete v1NoNarr.personas[0].narratives;
const v1PromptDec = decodeCompactCorpus(v1NoNarr, { includePrompt: true });
assert.ok(
  v1PromptDec.personas[0].narratives && typeof v1PromptDec.personas[0].narratives.systemPrompt === 'string' && v1PromptDec.personas[0].narratives.systemPrompt.length > 20,
  'v1 includePrompt: true must materialize narratives.systemPrompt',
);
const v1StrNarr = structuredClone(v1Sample);
v1StrNarr.personas[0].narratives = 'not-an-object';
const v1StrNarrDec = decodeCompactCorpus(v1StrNarr, { includePrompt: true });
assert.equal(Object.hasOwn(v1StrNarrDec.personas[0].narratives, '0'), false, 'v1 non-object narratives must not be spread');
assert.ok(typeof v1StrNarrDec.personas[0].narratives.systemPrompt === 'string');

// ksicCode === null round-trip & 'F'/'female' sex encoding
const nullCodeP = structuredClone(personas[0]);
nullCodeP.employed = true;
nullCodeP.sex = 'female';
nullCodeP.ksco = '사무';
nullCodeP.ksic = '제조';
nullCodeP.ksicCode = null;
const nullCodeDec = decodeCompactCorpus(JSON.parse(serializeCompactCorpus(encodeCompactCorpus({
  ...hydratedCorpus,
  count: 1,
  personas: [nullCodeP],
}))));
assert.equal(nullCodeDec.personas[0].ksic, '제조');
assert.equal(nullCodeDec.personas[0].ksicCode, null, 'ksicCode === null must round-trip as null');
assert.equal(nullCodeDec.personas[0].sex, '여성', 'sex female must encode as 여성');

// hasForbiddenKeysInJsonText escaped quote non-FP & Unicode escape detection
assert.equal(hasForbiddenKeysInJsonText('{"note\\"toString": 1}'), null, 'escaped quote must not false-positive');
assert.equal(hasForbiddenKeysInJsonText('{"normal": "__proto__"}'), null, 'value string must not false-positive');
assert.equal(hasForbiddenKeysInJsonText('{"\\u005f\\u005fproto\\u005f\\u005f": {"polluted": 1}}'), '__proto__', 'Unicode-escaped __proto__ key must be caught');

const elapsedMs = Date.now() - t0;
console.log(
  `persona-modules ok: 360 personas, ${compactBytes} B (${(reductionVsV1 * 100).toFixed(2)}% < v1), `
  + `avgProse=${avgProseChars.toFixed(1)}c, unique=${personaTexts.size}/${profTexts.size}/${dailyTexts.size}, `
  + `ls=${lifeSatMean.toFixed(2)}, lonely=${(lonelyRate * 100).toFixed(1)}%, stress=${(stressRate * 100).toFixed(1)}%, `
  + `lambdaSd=${lambdaSd.toFixed(3)}, tvd=${ageBandTvd.toFixed(4)}/${sidoTvd.toFixed(4)} (${elapsedMs} ms)`,
);
