// Comprehensive verification suite for Round 13 Elevated Wave 2:
// 1. Deep Korean Persona Corpus (360 stratified citizens, 17 sido, 25 Seoul gu)
// 2. External Persona Importer & Offline Checker (PII, prototype-pollution, stratification)
// 3. Verified Korean Panel Benchmark Reference Cells (measured: true vs evaluationThresholds)
// 4. Dynamic Decision Studio (6 Korean RCT templates + custom, Wave 1 vs Wave K diffusion, CATE, why, liveMutated: false)
// 5. PPI / PPI++ Statistical Substitutability, Real-Data-Only Baseline Horse-Race, & Cross-Wave Temporal Drift
// 6. Live MindService HTTP endpoints + lazy deep-persona promotion + 413 body guard
// 7. Behavioral-History Wave 1 polish regressions & banned-punctuation/neg-zero hygiene
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  buildDeepPersonaCorpus,
  serializeDeepPersonaCorpus,
  DEFAULT_CORPUS_PATH,
} from '../scripts/build-kr-deep-personas.mjs';
import {
  detectPii,
  scrubPersonaText,
  validatePersonaCorpus,
  computeKosisStratificationReport,
  importPersonasFromJsonl,
  exportPersonasToNemotronJsonl,
  isBlockedPoliticianName,
  BLOCKED_POLITICIAN_NAMES,
} from '../scripts/import-kr-personas.mjs';
import {
  loadPersonaCorpus,
  lookupDeepPersona,
  filterDeepPersonas,
  getPersonaCorpusStats,
  loadPanelBenchmarkCells,
  resolveBenchmarkCell,
} from '../research/seoulsim/society/persona-corpus.mjs';
import {
  runDecisionStudio,
  listDecisionStudioTemplates,
  DECISION_STUDIO_SCHEMA,
} from '../research/seoulsim/society/decision-studio.mjs';
import {
  runPPICalibration,
  listBenchmarkCells,
  PPI_SCHEMA,
  MAX_ABS_PPI_VALUE,
} from '../research/seoulsim/society/ppi-calibration.mjs';
import { MindService, serve } from '../research/seoulsim/society/mind-service.mjs';
import {
  recordBehavioralEvent,
  evaluateBoundedRationalChoice,
  allocateDistributionFirst,
} from '../research/seoulsim/society/behavioral-history.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const BANNED_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const t0 = Date.now();

function assertNoNegZero(obj, label = 'root') {
  if (typeof obj === 'number') {
    assert.ok(!Object.is(obj, -0), `negative zero at ${label}`);
    assert.ok(Number.isFinite(obj), `non-finite number at ${label}`);
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) assertNoNegZero(obj[i], `${label}[${i}]`);
    return;
  }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) assertNoNegZero(v, `${label}.${k}`);
  }
}

function httpReq(port, method, reqPath, bodyObj = null, rawBody = null) {
  return new Promise((resolve, reject) => {
    const payload = rawBody !== null ? rawBody : (bodyObj !== null ? JSON.stringify(bodyObj) : null);
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: payload !== null ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) } : {},
      },
      res => {
        const chunks = [];
        res.on('data', d => chunks.push(d));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try { json = JSON.parse(text); } catch {}
          resolve({ status: res.statusCode, text, json });
        });
      },
    );
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

// =========================================================================
// Section 1: Deep Korean Persona Corpus (360 citizens, 17 sido, 25 Seoul gu)
// =========================================================================
{
  assert.ok(fs.existsSync(DEFAULT_CORPUS_PATH), 'kr-deep-personas.json must exist');
  const rawDisk = fs.readFileSync(DEFAULT_CORPUS_PATH, 'utf8');
  const diskBytes = Buffer.byteLength(rawDisk, 'utf8');
  assert.ok(diskBytes <= 450000, `kr-deep-personas.json must be <= 450 KB (got ${diskBytes} B)`);
  assert.ok(!BANNED_RE.test(rawDisk), 'kr-deep-personas.json must have zero banned punctuation');

  const rebuilt = serializeDeepPersonaCorpus(buildDeepPersonaCorpus({ seed: 2026, count: 360 }));
  assert.equal(rawDisk, rebuilt, 'deterministic rebuild must be bit-identical');

  const parsed = JSON.parse(rawDisk);
  assert.equal(parsed.schema, 'koop-kr-deep-personas/2');
  assert.equal(parsed.version, 2);
  assertNoNegZero(parsed, 'kr-deep-personas');
  const val = validatePersonaCorpus(parsed, { strictStratification: true, expectedCount: 360, diskBytes });
  assert.equal(val.ok, true, `corpus validation errors: ${val.errors.join('; ')}`);
  assert.equal(val.metrics.schemaVersion, 2);
  assert.equal(val.metrics.diskBytes, diskBytes);
  assert.equal(val.metrics.count, 360);
  assert.equal(val.metrics.sidoCovered, 17);
  assert.equal(val.metrics.seoulGuCovered, 25);
  assert.equal(val.metrics.uniqueProseCount, 360);
  assert.equal(val.metrics.pgmViolations, 0);
  assert.ok(val.metrics.kosisAgeBandTvd <= 0.01, `ageBand TVD too high: ${val.metrics.kosisAgeBandTvd}`);
  assert.ok(val.metrics.kosisSidoTvd <= 0.01, `sido TVD too high: ${val.metrics.kosisSidoTvd}`);
  assert.ok(val.metrics.lambdaSd >= 0.30, `lambda SD too narrow: ${val.metrics.lambdaSd}`);

  // Korean housingTenure alias filtering & new v2 PGM filters
  assert.equal(filterDeepPersonas({ housingTenure: '자가' }).length, filterDeepPersonas({ housingTenure: 'owner' }).length);
  assert.equal(filterDeepPersonas({ housingTenure: '전세' }).length, filterDeepPersonas({ housingTenure: 'jeonse' }).length);
  assert.equal(filterDeepPersonas({ housingTenure: '월세' }).length, filterDeepPersonas({ housingTenure: 'wolse' }).length);
  assert.equal(filterDeepPersonas({ housingTenure: '가족동거' }).length, filterDeepPersonas({ housingTenure: 'family' }).length);
  assert.ok(filterDeepPersonas({ housingType: '아파트' }).length > 50);
  assert.ok(filterDeepPersonas({ maritalStatus: '기혼' }).length > 50);
  assert.ok(filterDeepPersonas({ educationLevel: '대졸' }).length > 50);
}

// =========================================================================
// Section 2: External Persona Importer & PII / Security Enforcement
// =========================================================================
{
  assert.equal(detectPii('contact test@example.com for info'), 'email');
  assert.equal(detectPii('주민번호 900101-1234567'), 'korean_rrn');
  assert.equal(detectPii('연락처 010-1234-5678'), 'korean_mobile');
  assert.equal(detectPii('전화 02-555-1234'), 'korean_landline');
  assert.equal(detectPii('visit https://example.org/profile'), 'url');
  assert.equal(detectPii('강남구 역삼동 101동 203호'), 'street_address');
  assert.equal(detectPii('서울 마포구 거주 34세 소프트웨어 개발자'), null);

  const scrubbed = scrubPersonaText(`테스트\u2014문자\u2013점\u00b7\uD800끝`, 40);
  assert.ok(!BANNED_RE.test(scrubbed), 'scrubPersonaText must strip banned punctuation');

  const sampleJsonl = [
    // Valid Nemotron-Personas-Korea format
    JSON.stringify({
      uuid: 'npk-001',
      name: '김서준',
      age: 29,
      sex: '남자',
      province: '서울특별시',
      district: '서울-강남구',
      occupation: '소프트웨어 개발자',
      family_type: '1인 가구',
      housing_type: '월세 원룸',
      persona: '강남구에서 일하는 청년 개발자\u2014새로운 도구를 잘 활용한다.',
      hobbies_and_interests: '러닝, 카페탐방',
    }),
    // Valid consented Simile-style interview format
    JSON.stringify({
      id: 'sim-002',
      name: '박영숙',
      age: 68,
      sex: '여성',
      sido: '부산',
      householdType: 'single_senior',
      housingTenure: 'owner',
      transcript: [
        { q: 'life', a: '부산에서 오래 살았습니다.' },
        { q: 'wish', a: '동네 돌봄과 의료 접근성이 좋아지길 바랍니다.' },
      ],
    }),
    // PII row: email (must reject)
    JSON.stringify({ id: 'bad-email', age: 30, sex: '남성', sido: '서울', persona: 'user@example.com' }),
    // PII row: Korean mobile (must reject)
    JSON.stringify({ id: 'bad-phone', age: 30, sex: '남성', sido: '서울', persona: '010-9876-5432' }),
    // PII row: Korean RRN (must reject)
    JSON.stringify({ id: 'bad-rrn', age: 30, sex: '남성', sido: '서울', persona: '880202-2345678' }),
    // Prototype pollution row (must reject)
    '{"id":"bad-proto","__proto__":{"polluted":true},"age":30,"sex":"남성","sido":"서울"}',
    // Disallowed license row (must reject)
    JSON.stringify({ id: 'bad-lic', age: 35, sex: '여성', sido: '대구', license: 'PROPRIETARY' }),
    // Malformed JSON (must reject)
    '{broken json line',
  ].join('\n');

  const imp = importPersonasFromJsonl(sampleJsonl, { license: 'CC-BY-4.0', source: 'unit-test' });
  assert.equal(imp.ok, true);
  assert.equal(imp.importedCount, 2);
  assert.equal(imp.rejectedPii, 3);
  assert.equal(imp.rejectedForbiddenKeys, 1);
  assert.equal(imp.rejectedLicense, 1);
  assert.equal(imp.rejectedMalformed, 1);
  assert.equal(imp.corpus.personas[0].sido, '서울');
  assert.equal(imp.corpus.personas[0].gu, '강남구');
  assert.equal(imp.corpus.personas[0].housingType, '원룸고시원');
  assert.equal(imp.corpus.personas[0].housingTenure, 'wolse');
  assert.equal(imp.compactCorpus.schema, 'koop-kr-deep-personas/2');
  assert.ok(!BANNED_RE.test(JSON.stringify(imp.corpus)), 'imported corpus must have zero banned punct');

  // Nemotron 26-column rich row import + exportPersonasToNemotronJsonl round-trip
  const nemotron26Row = JSON.stringify({
    uuid: 'npk-rich-001',
    name: '김민수',
    age: 34,
    sex: '남성',
    province: '서울특별시',
    city: '송파구',
    marital_status: '기혼',
    education_level: '대졸',
    occupation: '데이터 분석가',
    family_type: '맞벌이 가구',
    housing_type: '아파트',
    housing_tenure: '전세',
    hobbies_and_interests: '러닝, 독서',
    skills_and_expertise: '데이터 분석, 문서 자동화',
    career_goals_and_ambitions: '팀장 승진과 주거 안정',
    persona: '서울 송파구 전세 아파트에 사는 34세 시민이다. 꼼꼼하게 계획을 세우며 주말이면 러닝을 즐긴다.',
    professional_persona: 'IT 분야 데이터 분석가로 문서 자동화 역량을 쌓아 팀장 승진을 준비한다.',
    daily_civic_persona: '생활비를 알뜰히 관리하며 이웃과 잘 지내고 생성형 AI로 소식을 챙긴다.',
  });
  const impRich = importPersonasFromJsonl(nemotron26Row, { license: 'CC-BY-4.0', source: 'nemotron-26col' });
  assert.equal(impRich.ok, true);
  assert.equal(impRich.importedCount, 1);
  assert.equal(impRich.corpus.personas[0].gu, '송파구');
  assert.equal(impRich.corpus.personas[0].housingType, '아파트');
  assert.equal(impRich.corpus.personas[0].housingTenure, 'jeonse');
  assert.equal(impRich.corpus.personas[0].maritalStatus, '기혼');
  assert.equal(impRich.corpus.personas[0].educationLevel, '대졸');
  assert.deepEqual(impRich.corpus.personas[0].skills, ['데이터 분석', '문서 자동화']);
  const exportedJsonl = exportPersonasToNemotronJsonl(impRich.compactCorpus);
  assert.ok(!BANNED_RE.test(exportedJsonl), 'exported Nemotron JSONL must have zero banned punct');
  const expRow = JSON.parse(exportedJsonl.trim());
  assert.equal(expRow.uuid, 'npk-rich-001');
  assert.equal(expRow.province, '서울');
  assert.equal(expRow.city, '송파구');
  assert.equal(expRow.housing_type, '아파트');
  assert.equal(expRow.housing_tenure, 'jeonse');
  assert.ok(expRow.persona && expRow.professional_persona && expRow.daily_civic_persona);
  const reImp = importPersonasFromJsonl(exportedJsonl, { license: 'CC-BY-4.0', source: 'nemotron-rt' });
  assert.equal(reImp.ok, true);
  assert.equal(reImp.importedCount, 1);

  // Reject disallowed top-level license
  const badLic = importPersonasFromJsonl(sampleJsonl, { license: 'PROPRIETARY' });
  assert.equal(badLic.ok, false);
  assert.equal(badLic.error, 'unsupported_license');

  // CLI --check, --import --out (compact v2), and --export-nemotron to temp dir
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-personas-test-'));
  try {
    const tmpIn = path.join(tmpDir, 'in.jsonl');
    const tmpOut = path.join(tmpDir, 'out.json');
    const tmpExport = path.join(tmpDir, 'exported.jsonl');
    fs.writeFileSync(tmpIn, sampleJsonl, 'utf8');
    const chkOut = JSON.parse(execFileSync('node', ['scripts/import-kr-personas.mjs', '--check'], { cwd: REPO_ROOT, encoding: 'utf8' }));
    assert.equal(chkOut.ok, true);
    assert.ok(chkOut.bytes <= 450000);
    assert.equal(chkOut.metrics.schemaVersion, 2);
    assert.equal(chkOut.metrics.uniqueProseCount, 360);
    assert.equal(chkOut.metrics.pgmViolations, 0);

    const impOut = JSON.parse(execFileSync('node', ['scripts/import-kr-personas.mjs', '--import', tmpIn, '--out', tmpOut], { cwd: REPO_ROOT, encoding: 'utf8' }));
    assert.equal(impOut.ok, true);
    assert.equal(impOut.schema, 'koop-kr-deep-personas/2');
    assert.equal(impOut.importedCount, 2);
    assert.ok(fs.existsSync(tmpOut));
    const diskV2 = JSON.parse(fs.readFileSync(tmpOut, 'utf8'));
    assert.equal(diskV2.schema, 'koop-kr-deep-personas/2');
    assert.equal(validatePersonaCorpus(diskV2, { strictStratification: false }).ok, true);

    const expOut = JSON.parse(execFileSync('node', ['scripts/import-kr-personas.mjs', '--export-nemotron', tmpExport], { cwd: REPO_ROOT, encoding: 'utf8' }));
    assert.equal(expOut.ok, true);
    assert.equal(expOut.count, 360);
    assert.ok(fs.existsSync(tmpExport));
    const expText = fs.readFileSync(tmpExport, 'utf8');
    assert.ok(!BANNED_RE.test(expText));
    assert.equal(expText.trim().split('\n').length, 360);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

// =========================================================================
// Section 3: Verified Korean Panel Benchmark Reference Cells
// =========================================================================
{
  const bench = loadPanelBenchmarkCells();
  assert.equal(bench.loaded, true);
  assert.equal(bench.measured, true);
  assert.equal(bench.evaluationThresholds.measured, false, 'thresholds must stay measured: false');

  const requiredIds = [
    'kostat_2024_life_satisfaction',
    'kostat_2024_loneliness_rate',
    'kdca_2024_stress_perception_rate',
    'son2025_daily_contacts_mean',
    'kmp_2024_2025_generative_ai_use',
    'kmp_2024_2025_short_form_video_use',
    'mois_2024_adult_age_band_shares',
    'kostat_2024_one_person_household_share',
    'kostat_2025_housing_tenure_shares',
    'kostat_2024_fertility_tfr',
    'kostat_2025_seoul_employment_rate',
    'kostat_2024_affect_by_income',
  ];
  for (const cid of requiredIds) {
    const c = resolveBenchmarkCell(cid);
    assert.ok(c, `missing benchmark cell ${cid}`);
    assert.equal(c.measured, true, `${cid} must be measured: true`);
    assert.ok(typeof c.agency === 'string' && c.agency.length > 0);
    assert.ok(typeof c.period === 'string' && c.period.length > 0);
    assert.ok(typeof c.reference === 'string' && c.reference.length > 0);
  }
  assert.equal(resolveBenchmarkCell('kmp_generative_ai_use')?.id, 'kmp_2024_2025_generative_ai_use');
  assert.equal(resolveBenchmarkCell('kmp_short_form_video_use')?.id, 'kmp_2024_2025_short_form_video_use');
  assert.equal(resolveBenchmarkCell('kostat_2024_life_satisfaction').value, 6.4);
  assert.equal(resolveBenchmarkCell('kostat_2024_loneliness_rate').value, 0.211);
  assert.equal(resolveBenchmarkCell('kdca_2024_stress_perception_rate').value, 0.259);
  assert.equal(resolveBenchmarkCell('son2025_daily_contacts_mean').value, 4.81);
  assert.equal(resolveBenchmarkCell('kmp_2024_2025_generative_ai_use').wave2024, 0.137);
  assert.equal(resolveBenchmarkCell('kmp_2024_2025_generative_ai_use').wave2025, 0.316);
  assert.equal(resolveBenchmarkCell('kmp_2024_2025_short_form_video_use').wave2024, 0.696);
  assert.equal(resolveBenchmarkCell('kmp_2024_2025_short_form_video_use').wave2025, 0.865);
}

// =========================================================================
// Section 4: Dynamic Decision Studio (6 Templates + Custom + Fuzzing)
// =========================================================================
{
  const templates = listDecisionStudioTemplates();
  assert.equal(templates.length, 6);
  const expectedTplIds = [
    'seoul_transit_climate_card',
    'retail_dining_price_promo',
    'youth_housing_jeonse_wolse',
    'digital_ai_subscription',
    'senior_smart_care',
    'regional_relocation_incentive',
  ];
  assert.deepEqual(templates.map(t => t.id), expectedTplIds);

  // Run every one of the 6 templates
  for (const tplId of expectedTplIds) {
    const out = runDecisionStudio({ templateId: tplId, waves: 5, seeds: [2026, 2027], maxCitizens: 80 });
    assert.equal(out.ok, true, `${tplId} failed: ${out.detail}`);
    assert.equal(out.schema, DECISION_STUDIO_SCHEMA);
    assert.equal(out.matchedRng, true);
    assert.equal(out.liveMutated, false);
    assert.equal(out.estimated, true);
    assert.ok(out.comparisons.length >= 1);
    assert.ok(out.comparisons[0].mechanisms.topPositiveDrivers.length >= 1);
    assert.ok(out.comparisons[0].subgroupCATE.ageBand);
    assert.ok(out.comparisons[0].subgroupCATE.incomeTier);
    assert.ok(out.comparisons[0].subgroupCATE.housingTenure);
    assert.ok(out.comparisons[0].subgroupCATE.regionGroup);
    assertNoNegZero(out, `ds:${tplId}`);
    assert.ok(!BANNED_RE.test(JSON.stringify(out)), `banned punct in ${tplId}`);
  }

  // Wave 1 static vs Wave 8 dynamic equilibrium shift on Seoul Climate Card
  const seoulRes = runDecisionStudio({
    templateId: 'seoul_transit_climate_card',
    cohort: { sido: '서울특별시', panel: 'kosis_adult' },
    waves: 8,
    seeds: [2026, 2027, 2028],
  });
  assert.equal(seoulRes.ok, true);
  assert.equal(seoulRes.cohort.matchedCount, 67);
  const comp = seoulRes.comparisons[0];
  assert.ok(comp.waveKDynamic.ate > comp.wave1Static.ate, 'Wave 8 dynamic diffusion should amplify transit pass adoption vs Wave 1 static');
  assert.ok(comp.socialAmplification.deltaPp > 0);
  assert.equal(comp.socialAmplification.direction, 'amplified');

  // Rich cohort filters: gu, ageBand 60+ alias, housingTenure, ksic, incomeTier
  const guRes = runDecisionStudio({ templateId: 'seoul_transit_climate_card', cohort: { gu: ['강남구', '송파'] }, waves: 3, seeds: [2026] });
  assert.equal(guRes.ok, true);
  assert.ok(guRes.cohort.matchedCount >= 4);

  const seniorRes = runDecisionStudio({ templateId: 'senior_smart_care', cohort: { ageBand: '60+' }, waves: 4, seeds: [2026] });
  assert.equal(seniorRes.ok, true);
  assert.equal(seniorRes.cohort.matchedCount, 63 + 54);

  const renterRes = runDecisionStudio({ templateId: 'youth_housing_jeonse_wolse', cohort: { housingTenure: ['wolse', 'jeonse'], ageBand: ['18-29', '30-39'] }, waves: 4, seeds: [2026] });
  assert.equal(renterRes.ok, true);
  assert.ok(renterRes.cohort.matchedCount > 10);

  // Explicit empty cohort handling
  const emptyRes = runDecisionStudio({ templateId: 'seoul_transit_climate_card', cohort: { sido: '제주', gu: '강남구' }, waves: 3, seeds: [2026] });
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.error, 'empty_cohort');
  assert.equal(emptyRes.cohort.matchedCount, 0);
  assert.equal(emptyRes.liveMutated, false);

  // Custom mode + matchedRng exact 0 ATE when control === treatment
  const identicalOpts = [
    { id: 'keep', labelKo: '유지', labelEn: 'Keep', isDefault: true, gain: 0.5, loss: 0.2 },
    { id: 'adopt', labelKo: '채택', labelEn: 'Adopt', isDefault: false, gain: 0.7, loss: 0.3 },
  ];
  const zeroAte = runDecisionStudio({
    templateId: 'custom',
    domain: 'spending',
    primaryNorm: 'shop_solidarity',
    targetOptionId: 'adopt',
    waves: 4,
    seeds: [2026, 2027],
    maxCitizens: 40,
    arms: [
      { id: 'ctrl', role: 'control', options: identicalOpts },
      { id: 'trt', role: 'treatment', options: identicalOpts },
    ],
  });
  assert.equal(zeroAte.ok, true);
  assert.equal(zeroAte.comparisons[0].wave1Static.ate, 0);
  assert.equal(zeroAte.comparisons[0].waveKDynamic.ate, 0);

  // liveMutated: false proof on both corpus and MindService.hot
  const corpusSnapBefore = JSON.stringify(loadPersonaCorpus().personas[0]);
  const msLive = new MindService();
  msLive.observe('kr-p-001', 10, '물가가 올라서 장보기가 부담된다', 'obs');
  msLive.observe('custom-live-1', 11, '이웃과 안부를 나누며 산책했다', 'obs');
  const hotSnapBefore = JSON.stringify([...msLive.hot.entries()].map(([id, m]) => [id, m.mood, m.behavioralHistory.events.length, m.cognitive.norms, m.opinions]));
  const hybridOut = msLive.runDecisionStudio({
    templateId: 'retail_dining_price_promo',
    cohort: { source: 'hybrid' },
    waves: 4,
    seeds: [2026],
    maxCitizens: 50,
  });
  assert.equal(hybridOut.ok, true);
  assert.equal(hybridOut.liveMutated, false);
  const liveOnlyOut = msLive.runDecisionStudio({
    templateId: 'senior_smart_care',
    cohort: { source: 'live_minds' },
    waves: 3,
    seeds: [2026],
  });
  assert.equal(liveOnlyOut.ok, true);
  assert.equal(liveOnlyOut.cohort.matchedCount, 2);
  assert.equal(JSON.stringify(loadPersonaCorpus().personas[0]), corpusSnapBefore, 'corpus must never mutate');
  const hotSnapAfter = JSON.stringify([...msLive.hot.entries()].map(([id, m]) => [id, m.mood, m.behavioralHistory.events.length, m.cognitive.norms, m.opinions]));
  assert.equal(hotSnapAfter, hotSnapBefore, 'MindService.hot must never mutate during Decision Studio');

  // Hostile payload fuzzing
  assert.equal(runDecisionStudio({ waves: 99 }).ok, false);
  assert.equal(runDecisionStudio({ waves: 0 }).ok, false);
  assert.equal(runDecisionStudio({ seeds: [1, 2, 3, 4, 5, 6] }).ok, false);
  assert.equal(runDecisionStudio({ templateId: 'nonexistent_template' }).ok, false);
  assert.equal(runDecisionStudio({ maxCitizens: 999 }).ok, false);
  assert.equal(runDecisionStudio(JSON.parse('{"__proto__":{"x":1}}')).ok, false);
  assert.equal(runDecisionStudio({ constructor: {} }).ok, false);
  assert.equal(runDecisionStudio({ waves: NaN }).ok, false);
  assert.equal(runDecisionStudio({ templateId: 'bad\uD800surrogate' }).ok, false);
  const sparseSeeds = [2026];
  sparseSeeds[2] = 2028;
  assert.equal(runDecisionStudio({ seeds: sparseSeeds }).ok, false);
  const throwingSpec = {};
  Object.defineProperty(throwingSpec, 'waves', { enumerable: true, get() { throw new Error('boom'); } });
  assert.equal(runDecisionStudio(throwingSpec).ok, false);
}

// =========================================================================
// Section 5: PPI / PPI++ Calibration, Horse-Race, Coverage & Temporal Drift
// =========================================================================
{
  // 5a. Strong correlation (r ~ 0.85) with biased twin (+0.12) -> PPI++ debiases & cuts variance significantly
  const n = 80;
  const N = 400;
  const yLab = [];
  const yHatLab = [];
  const yHatUnlab = [];
  const demo = [];
  const bands = ['18-29', '30-39', '40-49', '50-59', '60-69', '70+'];
  const lcg = (() => { let s = 1234567; return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return (s + 0.5) / 4294967296; }; })();
  const gauss = () => Math.sqrt(-2 * Math.log(lcg())) * Math.cos(2 * Math.PI * lcg());
  for (let i = 0; i < n; i++) {
    const z1 = gauss();
    const z2 = gauss();
    const y = 0.50 + 0.18 * z1;
    const yh = 0.62 + 0.18 * (0.85 * z1 + Math.sqrt(1 - 0.85 ** 2) * z2);
    yLab.push(y);
    yHatLab.push(yh);
    demo.push({ ageBand: bands[i % 6], sex: i % 2 ? '여성' : '남성' });
  }
  for (let j = 0; j < N; j++) {
    const z1 = gauss();
    const z2 = gauss();
    yHatUnlab.push(0.62 + 0.18 * (0.85 * z1 + Math.sqrt(1 - 0.85 ** 2) * z2));
  }

  const ppiStrong = runPPICalibration({
    yLab,
    yHatLab,
    yHatUnlab,
    demographics: demo,
    priorWaveMean: 0.42,
    scaleType: 'proportion',
    includeCoverageCheck: true,
    coverageTrials: 120,
    seed: 2026,
  });
  assert.equal(ppiStrong.ok, true);
  assert.equal(ppiStrong.schema, PPI_SCHEMA);
  assert.equal(ppiStrong.estimated, true);
  assertNoNegZero(ppiStrong, 'ppiStrong');
  assert.ok(!BANNED_RE.test(JSON.stringify(ppiStrong)));

  // Mathematical guarantees: V(PPI++) <= min(V(Classical), V(Classic PPI))
  assert.ok(ppiStrong.estimators.ppiPlusPlus.variance <= ppiStrong.estimators.classical.variance + 1e-12);
  assert.ok(ppiStrong.estimators.ppiPlusPlus.variance <= ppiStrong.estimators.classicPpi.variance + 1e-12);
  assert.ok(ppiStrong.estimators.ppiPlusPlus.lambdaHat > 0.5 && ppiStrong.estimators.ppiPlusPlus.lambdaHat <= 1.0);
  assert.ok(ppiStrong.substitutability.pairedCorrelationR > 0.70);
  assert.ok(ppiStrong.substitutability.varianceReductionPct > 40);
  assert.ok(ppiStrong.substitutability.humanMeasurementSavingsPct > 40);
  assert.equal(ppiStrong.horseRace.baselines.grandMean.available, true);
  assert.equal(ppiStrong.horseRace.baselines.ageSexRegression.available, true);
  assert.equal(ppiStrong.horseRace.baselines.priorWave.available, true);
  assert.equal(ppiStrong.horseRace.skillVerdict.twinsAddPositiveSkill, true);
  // Coverage check: biased naive collapses while PPI++ maintains ~95% coverage
  assert.ok(ppiStrong.coverageDiagnostics.empiricalCoverage.ppiPlusPlus >= 0.85);
  assert.ok(ppiStrong.coverageDiagnostics.empiricalCoverage.naiveSynthetic < 0.50);

  // 5b. Uncorrelated / anti-correlated twins (r <= 0) -> honest real_data_baseline_wins & lambdaHat = 0
  const yLabNeg = [0.2, 0.4, 0.6, 0.8, 0.3, 0.7, 0.5, 0.9, 0.1, 0.6];
  const yHatLabNeg = yLabNeg.map(v => 1.0 - v);
  const ppiNeg = runPPICalibration({ yLab: yLabNeg, yHatLab: yHatLabNeg, yHatUnlab: [0.5, 0.6, 0.4, 0.7] });
  assert.equal(ppiNeg.ok, true);
  assert.equal(ppiNeg.estimators.ppiPlusPlus.lambdaHat, 0);
  assert.equal(ppiNeg.estimators.ppiPlusPlus.estimate, ppiNeg.estimators.classical.estimate);
  assert.equal(ppiNeg.substitutability.varianceReductionPct, 0);
  assert.equal(ppiNeg.horseRace.skillVerdict.twinsAddPositiveSkill, false);
  assert.equal(ppiNeg.horseRace.skillVerdict.verdict, 'real_data_baseline_wins');

  // 5c. Korea Media Panel 2024->2025 Temporal Drift checks directly against kr-panel-benchmark-cells.json
  const driftGenAi = runPPICalibration({ benchmarkCellId: 'kmp_generative_ai_use', n: 60, N: 360, correlation: 0.70 });
  assert.equal(driftGenAi.ok, true);
  assert.equal(driftGenAi.benchmarkCell.id, 'kmp_2024_2025_generative_ai_use');
  assert.equal(driftGenAi.benchmarkCell.measured, true);
  assert.equal(driftGenAi.temporalDrift.shiftPp, 17.9);
  assert.equal(driftGenAi.temporalDrift.driftSeverity, 'high');
  assert.equal(driftGenAi.temporalDrift.temporalDriftWarning, true);

  const driftShortForm = runPPICalibration({ benchmarkCellId: 'kmp_short_form_video_use', n: 60, N: 360, correlation: 0.70 });
  assert.equal(driftShortForm.ok, true);
  assert.equal(driftShortForm.benchmarkCell.id, 'kmp_2024_2025_short_form_video_use');
  assert.equal(driftShortForm.temporalDrift.shiftPp, 16.9);
  assert.equal(driftShortForm.temporalDrift.driftSeverity, 'high');
  assert.equal(driftShortForm.temporalDrift.temporalDriftWarning, true);

  // 5d. Edge cases: constant yHat, constant y, hostile inputs
  const constYHat = runPPICalibration({ yLab: [0.2, 0.5, 0.8], yHatLab: [0.4, 0.4, 0.4], yHatUnlab: [0.4, 0.4] });
  assert.equal(constYHat.ok, true);
  assert.equal(constYHat.estimators.ppiPlusPlus.lambdaHat, 0);
  assertNoNegZero(constYHat, 'constYHat');

  const constY = runPPICalibration({ yLab: [0.5, 0.5, 0.5], yHatLab: [0.2, 0.5, 0.8], yHatUnlab: [0.3, 0.6] });
  assert.equal(constY.ok, true);
  assert.equal(constY.estimators.ppiPlusPlus.se, 0);
  assertNoNegZero(constY, 'constY');

  assert.equal(runPPICalibration({ yLab: [0.5], yHatLab: [0.5], yHatUnlab: [0.5] }).ok, false);
  assert.equal(runPPICalibration({ yLab: [0.5, 0.6], yHatLab: [0.5], yHatUnlab: [0.5] }).ok, false);
  assert.equal(runPPICalibration({ yLab: [0.5, 0.6], yHatLab: [0.5, 0.6], yHatUnlab: [] }).ok, false);
  assert.equal(runPPICalibration({ yLab: [0.5, NaN], yHatLab: [0.5, 0.6], yHatUnlab: [0.5] }).ok, false);
  assert.equal(runPPICalibration({ yLab: [0.5, Infinity], yHatLab: [0.5, 0.6], yHatUnlab: [0.5] }).ok, false);
  assert.equal(runPPICalibration({ alpha: 0.9, benchmarkCellId: 'kmp_generative_ai_use' }).ok, false);
  assert.equal(runPPICalibration(JSON.parse('{"__proto__":{"polluted":1}}')).ok, false);
  const sparseY = [0.2];
  sparseY[2] = 0.8;
  assert.equal(runPPICalibration({ yLab: sparseY, yHatLab: [0.2, 0.5, 0.8], yHatUnlab: [0.5] }).ok, false);
  assert.equal(listBenchmarkCells().length >= 12, true);
}

// =========================================================================
// Section 6: Live MindService HTTP + Lazy Deep-Persona Promotion + 413 Guard
// =========================================================================
{
  const ms = new MindService();
  // Unpromoted IDs occupy 0 slots
  assert.equal(ms.hot.size, 0);
  assert.equal(ms.cold.size, 0);

  // Promoting deep persona kr-p-001 hydrates 10-Q grounding + 6 pre-sim behavioralHistory events without mutating frozen corpus
  const rawFrozenBefore = JSON.stringify(lookupDeepPersona('kr-p-001'));
  const m1 = ms.mind('kr-p-001');
  assert.equal(m1.grounding.source, 'deep_corpus');
  assert.equal(m1.grounding.transcript.length, 10);
  assert.equal(m1.behavioralHistory.events.length, 6);
  assert.ok(m1.deepPersona && m1.deepPersona.id === 'kr-p-001');
  // Mutating live mind must NEVER mutate frozen corpus
  m1.p.hobbies.push('테스트변형');
  recordBehavioralEvent(m1, { t: 99, domain: 'spending', action: 'cut_discretionary', outcome: -0.2, magnitude: 0.5, context: 'live_mut' });
  assert.equal(JSON.stringify(lookupDeepPersona('kr-p-001')), rawFrozenBefore, 'frozen corpus must remain immutable');

  const srv = await serve(ms, 0);
  const port = srv.address().port;
  try {
    const ps = await httpReq(port, 'GET', '/personas/stats');
    assert.equal(ps.status, 200);
    assert.equal(ps.json.count, 360);
    assert.equal(ps.json.sidoCount, 17);
    assert.equal(ps.json.seoulGuCount, 25);
    assert.equal(ps.json.promotedHotCount, 1);
    assert.equal(ps.json.schema, 'koop-kr-deep-personas/2');
    assert.equal(ps.json.schemaVersion, 2);
    assert.ok(ps.json.diskBytes > 0 && ps.json.diskBytes <= 450000);
    assert.ok(ps.json.bytesPerPersona > 0 && ps.json.bytesPerPersona <= 1250);
    assert.equal(ps.json.hasProseNarratives, true);
    assert.deepEqual(ps.json.modules, ['pgm', 'psyche', 'bounded', 'history', 'narrative', 'interview', 'prompt']);
    assert.ok(ps.json.housingTypeCounts && ps.json.maritalStatusCounts && ps.json.educationLevelCounts);

    // GET /personas/sample: read-only, omitted id -> kr-p-001, prose|nemotron|full, 404 unknown, 400 hostile
    const hotBeforeSample = ms.hot.size;
    const sampleDefault = await httpReq(port, 'GET', '/personas/sample');
    assert.equal(sampleDefault.status, 200);
    assert.equal(sampleDefault.json.ok, true);
    assert.equal(sampleDefault.json.id, 'kr-p-001');
    assert.equal(sampleDefault.json.format, 'prose');
    assert.equal(sampleDefault.json.schemaVersion, 2);
    assert.equal(sampleDefault.json.liveMutated, false);
    assert.ok(sampleDefault.json.persona.narratives.persona.length > 20);
    assert.ok(sampleDefault.json.persona.systemPrompt.length > 30);
    assert.ok(!BANNED_RE.test(sampleDefault.text));

    const sampleNem = await httpReq(port, 'GET', '/personas/sample?id=kr-p-002&format=nemotron');
    assert.equal(sampleNem.status, 200);
    assert.equal(sampleNem.json.ok, true);
    assert.equal(sampleNem.json.id, 'kr-p-002');
    assert.equal(sampleNem.json.format, 'nemotron');
    assert.equal(sampleNem.json.liveMutated, false);
    assert.equal(sampleNem.json.persona.uuid, 'kr-p-002');
    assert.ok(sampleNem.json.persona.professional_persona.length > 15);
    assert.ok(!BANNED_RE.test(sampleNem.text));

    const sampleFull = await httpReq(port, 'GET', '/personas/sample?id=kr-p-003&format=full');
    assert.equal(sampleFull.status, 200);
    assert.equal(sampleFull.json.ok, true);
    assert.equal(sampleFull.json.id, 'kr-p-003');
    assert.equal(sampleFull.json.format, 'full');
    assert.equal(sampleFull.json.liveMutated, false);
    assert.equal(sampleFull.json.persona.interview.questions.length, 10);
    assert.equal(sampleFull.json.persona.behavioralHistory.length, 6);
    assert.ok(!BANNED_RE.test(sampleFull.text));

    const sample404 = await httpReq(port, 'GET', '/personas/sample?id=kr-p-999');
    assert.equal(sample404.status, 404);
    assert.equal(sample404.json.ok, false);
    assert.equal(sample404.json.error, 'not_found');

    for (const badPath of [
      '/personas/sample?format=xml',
      '/personas/sample?format=',
      '/personas/sample?id=',
      '/personas/sample?id=__proto__',
      '/personas/sample?id=../etc',
      '/personas/sample?id=kr-p-001&extra=1',
      '/personas/sample?id=kr-p-001&id=kr-p-002',
      '/personas/sample?format=prose&format=full',
      '/personas/sample?id=bad%E2%80%94id',
    ]) {
      const badRes = await httpReq(port, 'GET', badPath);
      assert.equal(badRes.status, 400, `expected 400 for ${badPath}, got ${badRes.status}`);
      assert.equal(badRes.json.error, 'bad_request');
    }
    assert.equal(ms.hot.size, hotBeforeSample, 'GET /personas/sample must never promote minds into ms.hot');

    const tpls = await httpReq(port, 'GET', '/decision-studio/templates');
    assert.equal(tpls.status, 200);
    assert.equal(tpls.json.templates.length, 6);

    const bms = await httpReq(port, 'GET', '/ppi-calibrate/benchmarks');
    assert.equal(bms.status, 200);
    assert.ok(bms.json.cells.length >= 12);

    const hotBefore = ms.hot.size;
    const dsOk = await httpReq(port, 'POST', '/decision-studio', { templateId: 'seoul_transit_climate_card', cohort: { sido: '서울' }, waves: 4, seeds: [2026], maxCitizens: 30 });
    assert.equal(dsOk.status, 200);
    assert.equal(dsOk.json.ok, true);
    assert.equal(dsOk.json.liveMutated, false);
    assert.equal(ms.hot.size, hotBefore, 'POST /decision-studio must not mutate hot map');

    const dsEmpty = await httpReq(port, 'POST', '/decision-studio', { templateId: 'seoul_transit_climate_card', cohort: { sido: '제주', gu: '강남구' } });
    assert.equal(dsEmpty.status, 400);
    assert.equal(dsEmpty.json.error, 'empty_cohort');

    const dsBad = await httpReq(port, 'POST', '/decision-studio', { waves: 99 });
    assert.equal(dsBad.status, 400);

    const ppiOk = await httpReq(port, 'POST', '/ppi-calibrate', { benchmarkCellId: 'kmp_generative_ai_use', n: 40, N: 200 });
    assert.equal(ppiOk.status, 200);
    assert.equal(ppiOk.json.temporalDrift.shiftPp, 17.9);

    const ppiBad = await httpReq(port, 'POST', '/ppi-calibrate', { yLab: [0.5], yHatLab: [0.5], yHatUnlab: [0.5] });
    assert.equal(ppiBad.status, 400);

    // 413 guard (> 1 MiB) and spoof-proof {"__tooLarge": true}
    const spoofRes = await httpReq(port, 'POST', '/ppi-calibrate', { __tooLarge: true, benchmarkCellId: 'kmp_generative_ai_use' });
    assert.equal(spoofRes.status, 200, 'JSON {"__tooLarge": true} must not spoof 413');
    const bigBody = '{"pad":"' + 'a'.repeat(1100000) + '"}';
    const overRes = await httpReq(port, 'POST', '/decision-studio', null, bigBody);
    assert.equal(overRes.status, 413);
    assert.equal(overRes.json.error, 'payload_too_large');
  } finally {
    srv.close();
  }
}

// =========================================================================
// Section 7: Behavioral-History Wave 1 Polish Regression Tests
// =========================================================================
{
  // 7a. Sub-threshold sparse array + Array.prototype[0] trap must not leak
  const savedProto0 = Object.getOwnPropertyDescriptor(Array.prototype, 0);
  try {
    Object.defineProperty(Array.prototype, 0, {
      value: { t: 1, domain: 'spending', action: 'impulse_spend', outcome: 1, magnitude: 1, context: 'proto_leak' },
      configurable: true,
      writable: true,
    });
    const sparseEvents = new Array(25);
    for (let i = 1; i < 25; i++) {
      sparseEvents[i] = { seq: i, t: i, domain: 'spending', action: 'cut_discretionary', outcome: -0.2, magnitude: 0.5, context: 'ok' };
    }
    const sparseDedup = new Array(50);
    sparseDedup[1] = 'k1';
    const testMind = {
      id: 'polish-sparse-1',
      p: { age: 35, inc: 400 },
      psyche: { b5: [0, 0, 0, 0, 0], jeong: 50, nunchi: 50 },
      behavioralHistory: {
        schema: 'koop-bh/1',
        maxEvents: 24,
        nextSeq: 25,
        totalRecorded: 24,
        events: sparseEvents,
        recentDedupKeys: sparseDedup,
        domainCounts: {},
        domainMeanOutcome: {},
        lastRecordedT: 24,
      },
    };
    const rec = recordBehavioralEvent(testMind, { t: 26, domain: 'spending', action: 'precautionary_save', outcome: 0.3, magnitude: 0.6, context: 'fresh' }, { dedupKey: 'fresh_k' });
    assert.equal(rec.recorded, true);
    assert.ok(testMind.behavioralHistory.events.every(e => e.context !== 'proto_leak'), 'Array.prototype[0] must never leak into trimmed events');
  } finally {
    if (savedProto0) Object.defineProperty(Array.prototype, 0, savedProto0);
    else delete Array.prototype[0];
  }

  // 7b. Single-read element TOCTOU in evaluateBoundedRationalChoice: events[0] read strictly ONCE across K options
  let readCount = 0;
  const evArr = [];
  Object.defineProperty(evArr, 0, {
    enumerable: true,
    configurable: true,
    get() {
      readCount += 1;
      return { t: 10, domain: 'spending', action: 'cut_discretionary', outcome: -0.3, magnitude: 0.7, context: 'toctou_once' };
    },
  });
  const toctouMind = {
    id: 'polish-toctou-1',
    p: { age: 38, inc: 380 },
    psyche: { b5: [0, 0.2, 0, 0, 0.3], jeong: 55, nunchi: 55 },
    behavioralHistory: { schema: 'koop-bh/1', maxEvents: 24, nextSeq: 2, totalRecorded: 1, events: evArr, recentDedupKeys: [] },
  };
  const chOut = evaluateBoundedRationalChoice(toctouMind, {
    domain: 'spending',
    options: [
      { id: 'a', isDefault: true, gain: 0.5, loss: 0.2, action: 'cut_discretionary' },
      { id: 'b', gain: 0.6, loss: 0.3, action: 'maintain_budget' },
      { id: 'c', gain: 0.7, loss: 0.4, action: 'maintain_spending' },
      { id: 'd', gain: 0.4, loss: 0.1, action: 'precautionary_save' },
    ],
  });
  assert.equal(chOut.ok, true);
  assert.equal(readCount, 1, `events[0] must be read strictly once, got ${readCount}`);

  // 7c. Fractional-span scale invariance in allocateDistributionFirst (K=5 [0..0.05] & K=2 [0..1e-5])
  const minds = Array.from({ length: 40 }, (_, i) => ({
    id: `scale-${i}`,
    p: { age: 22 + (i % 55), inc: 250 + (i % 7) * 90 },
    psyche: { b5: [0, 0, 0, 0, 0], jeong: 50, nunchi: 50 },
  }));
  const k5Large = allocateDistributionFirst(minds, {
    domain: 'spending',
    options: [0, 1.25, 2.5, 3.75, 5].map((v, i) => ({ id: `o${i}`, value: v })),
  });
  const k5Frac = allocateDistributionFirst(minds, {
    domain: 'spending',
    options: [0, 0.0125, 0.025, 0.0375, 0.05].map((v, i) => ({ id: `o${i}`, value: v })),
  });
  assert.equal(k5Large.ok, true);
  assert.equal(k5Frac.ok, true);
  assert.ok(Math.abs(k5Large.calibratedSdRatio - k5Frac.calibratedSdRatio) < 0.05, `K=5 fractional span must be scale-invariant: ${k5Large.calibratedSdRatio} vs ${k5Frac.calibratedSdRatio}`);
  assert.ok(Math.abs(k5Large.empiricalSdRatio - k5Frac.empiricalSdRatio) < 0.05, `K=5 empiricalSdRatio must be scale-invariant: ${k5Large.empiricalSdRatio} vs ${k5Frac.empiricalSdRatio}`);

  const k2Large = allocateDistributionFirst(minds, {
    domain: 'spending',
    options: [{ id: 'no', value: 0 }, { id: 'yes', value: 1 }],
  });
  const k2Tiny = allocateDistributionFirst(minds, {
    domain: 'spending',
    options: [{ id: 'no', value: 0 }, { id: 'yes', value: 1e-5 }],
  });
  assert.equal(k2Large.ok, true);
  assert.equal(k2Tiny.ok, true);
  assert.ok(Math.abs(k2Large.calibratedSdRatio - k2Tiny.calibratedSdRatio) < 0.05, `K=2 tiny span must be scale-invariant: ${k2Large.calibratedSdRatio} vs ${k2Tiny.calibratedSdRatio}`);
  assert.ok(Math.abs(k2Large.empiricalSdRatio - k2Tiny.empiricalSdRatio) < 0.05, `K=2 empiricalSdRatio must be scale-invariant: ${k2Large.empiricalSdRatio} vs ${k2Tiny.empiricalSdRatio}`);
}

// =========================================================================
// Section 8: Wave 2 Iteration 2 Remediation Regression Tests
// =========================================================================
{
  // 8a. Real Korean politician name blocklist in corpus & importer
  const corpus = loadPersonaCorpus();
  assert.equal(corpus.personas.length, 360);
  const blockedHits = corpus.personas.filter(p => isBlockedPoliticianName(p.name));
  assert.equal(blockedHits.length, 0, `expected 0 blocked politician names in corpus, got ${blockedHits.map(x => `${x.id}:${x.name}`).join(', ')}`);
  assert.ok(BLOCKED_POLITICIAN_NAMES.size >= 100);
  for (const blockedName of ['안철수', '강만수', '한동훈', '한덕수', '조정훈', '전혜숙']) {
    assert.equal(isBlockedPoliticianName(blockedName), true, `expected ${blockedName} in blocklist`);
  }
  // NFC + Unicode format-character bypass hardening (Hangul NFD, soft-hyphen, word-joiner, LRM, CGJ)
  for (const obfuscated of [
    '안철수'.normalize('NFD'),
    '안\u00AD철\u2060수',
    '한\u200E동\u034F훈',
    '이'.normalize('NFD') + '\u00AD' + '재명'.normalize('NFD'),
  ]) {
    assert.equal(isBlockedPoliticianName(obfuscated), true, `obfuscated blocked name must be caught`);
  }
  const polJsonl = [
    JSON.stringify({ id: 'pol-1', name: '안철수', age: 52, sex: '남성', sido: '서울', gu: '강남구' }),
    JSON.stringify({ id: 'pol-2', name: '강만수', age: 68, sex: '남성', sido: '서울', gu: '서초구' }),
    JSON.stringify({ id: 'pol-3', name: '한동훈', age: 51, sex: '남성', sido: '서울', gu: '강남구' }),
    JSON.stringify({ id: 'pol-4', name: '안\u00AD철\u2060수'.normalize('NFD'), age: 52, sex: '남성', sido: '서울', gu: '강남구' }),
    JSON.stringify({ id: 'clean-1', name: '김도윤', age: 31, sex: '남성', sido: '서울', gu: '마포구' }),
  ].join('\n');
  const polImp = importPersonasFromJsonl(polJsonl, { license: 'CC-BY-4.0', source: 'pol-check' });
  assert.equal(polImp.ok, true);
  assert.equal(polImp.importedCount, 1);
  assert.equal(polImp.rejectedPolitician, 4);
  assert.equal(polImp.corpus.personas[0].id, 'clean-1');

  // validatePersonaCorpus rejects a corpus containing a blocked politician name
  const badPolCorpus = JSON.parse(JSON.stringify(polImp.corpus));
  badPolCorpus.personas[0].name = '안철수';
  const badPolVal = validatePersonaCorpus(badPolCorpus, { strictStratification: false });
  assert.equal(badPolVal.ok, false);
  assert.ok(badPolVal.errors.some(e => e.includes('blocked real politician')));

  // 8b. Prototype templateId, boolean cohort filters, and FORBIDDEN_OBJECT_KEYS as string values
  for (const protoTpl of ['constructor', 'toString', 'valueOf', '__proto__', 'hasOwnProperty']) {
    const r = runDecisionStudio({ templateId: protoTpl, waves: 1, seeds: [2026], maxCitizens: 5 });
    assert.equal(r.ok, false, `templateId=${protoTpl} must return bad_request, not throw`);
    assert.equal(r.error, 'bad_request');
  }
  for (const badCohort of [
    { gu: true },
    { ksic: [false] },
    { role: false },
    { sido: true },
    { ageBand: [true] },
    { speechRegister: false },
  ]) {
    const r = runDecisionStudio({ templateId: 'seoul_transit_climate_card', cohort: badCohort, waves: 1, seeds: [2026], maxCitizens: 5 });
    assert.equal(r.ok, false, `boolean cohort filter ${JSON.stringify(badCohort)} must return bad_request`);
    assert.equal(r.error, 'bad_request');
  }
  assert.equal(
    runDecisionStudio({
      arms: [{ id: '__proto__', options: [{ id: 'a', gain: 0.5 }, { id: 'b', gain: 0.6 }] }],
      waves: 1,
      seeds: [2026],
      maxCitizens: 5,
    }).ok,
    false,
    'arm.id=__proto__ must be rejected',
  );
  assert.equal(
    runDecisionStudio({
      arms: [{ id: 'ctrl', options: [{ id: '__proto__', gain: 0.5 }, { id: 'b', gain: 0.6 }] }],
      waves: 1,
      seeds: [2026],
      maxCitizens: 5,
    }).ok,
    false,
    'option.id=__proto__ must be rejected',
  );
  assert.equal(
    runDecisionStudio({
      templateId: 'seoul_transit_climate_card',
      targetOptionId: 'toString',
      waves: 1,
      seeds: [2026],
      maxCitizens: 5,
    }).ok,
    false,
    'targetOptionId=toString must be rejected',
  );

  // Distinct custom payoffs must yield distinct configHash
  const chA = runDecisionStudio({
    arms: [
      { id: 'c', role: 'control', options: [{ id: 'o1', isDefault: true, gain: 0.4, loss: 0.2 }, { id: 'o2', gain: 0.5, loss: 0.3 }] },
      { id: 't', role: 'treatment', options: [{ id: 'o1', isDefault: true, gain: 0.4, loss: 0.2 }, { id: 'o2', gain: 0.9, loss: 0.1 }] },
    ],
    waves: 1,
    seeds: [2026],
    maxCitizens: 10,
  });
  const chB = runDecisionStudio({
    arms: [
      { id: 'c', role: 'control', options: [{ id: 'o1', isDefault: true, gain: 0.4, loss: 0.2 }, { id: 'o2', gain: 0.5, loss: 0.3 }] },
      { id: 't', role: 'treatment', options: [{ id: 'o1', isDefault: true, gain: 0.4, loss: 0.2 }, { id: 'o2', gain: 0.1, loss: 0.9 }] },
    ],
    waves: 1,
    seeds: [2026],
    maxCitizens: 10,
  });
  assert.equal(chA.ok, true);
  assert.equal(chB.ok, true);
  assert.notEqual(chA.configHash, chB.configHash, 'distinct custom payoffs must yield distinct configHash');

  // 8c. Strict single-read TOCTOU getters in decision-studio.mjs & ppi-calibration.mjs
  {
    const counts = { templateId: 0, waves: 0, seeds: 0, cohort: 0, sido: 0, arms: 0, arm0: 0, opt0: 0, gain: 0 };
    const optObj = { id: 'a', isDefault: true };
    Object.defineProperty(optObj, 'gain', {
      enumerable: true,
      get() { counts.gain += 1; return 0.5; },
    });
    const optsArr = [undefined, { id: 'b', gain: 0.7 }];
    Object.defineProperty(optsArr, 0, {
      enumerable: true,
      get() { counts.opt0 += 1; return optObj; },
    });
    const armObj = { id: 'ctrl', role: 'control', options: optsArr };
    const armsArr = [];
    Object.defineProperty(armsArr, 0, {
      enumerable: true,
      get() { counts.arm0 += 1; return armObj; },
    });
    const cohortObj = {};
    Object.defineProperty(cohortObj, 'sido', {
      enumerable: true,
      get() { counts.sido += 1; return '서울'; },
    });
    const specObj = { maxCitizens: 5 };
    Object.defineProperty(specObj, 'templateId', { enumerable: true, get() { counts.templateId += 1; return 'custom'; } });
    Object.defineProperty(specObj, 'waves', { enumerable: true, get() { counts.waves += 1; return 1; } });
    Object.defineProperty(specObj, 'seeds', { enumerable: true, get() { counts.seeds += 1; return [2026]; } });
    Object.defineProperty(specObj, 'cohort', { enumerable: true, get() { counts.cohort += 1; return cohortObj; } });
    Object.defineProperty(specObj, 'arms', { enumerable: true, get() { counts.arms += 1; return armsArr; } });
    const dsSingle = runDecisionStudio(specObj);
    assert.equal(dsSingle.ok, true);
    for (const [k, c] of Object.entries(counts)) {
      assert.equal(c, 1, `decision-studio getter '${k}' must be read strictly once, got ${c}`);
    }

    // Throwing getter on read 1 returns clean bad_request; read-2 throw is never reached
    const throwSpec = {};
    Object.defineProperty(throwSpec, 'waves', { enumerable: true, get() { throw new Error('BOOM_READ_1'); } });
    const dsThrow = runDecisionStudio(throwSpec);
    assert.equal(dsThrow.ok, false);
    assert.equal(dsThrow.error, 'bad_request');

    // PPI++ strict single-read getter count === 1
    const pCounts = { yLab: 0, yHatLab: 0, yHatUnlab: 0, alpha: 0, elem0: 0 };
    const yLabArr = [undefined, 0.5, 0.8];
    Object.defineProperty(yLabArr, 0, { enumerable: true, get() { pCounts.elem0 += 1; return 0.2; } });
    const ppiSpec = {};
    Object.defineProperty(ppiSpec, 'yLab', { enumerable: true, get() { pCounts.yLab += 1; return yLabArr; } });
    Object.defineProperty(ppiSpec, 'yHatLab', { enumerable: true, get() { pCounts.yHatLab += 1; return [0.22, 0.48, 0.79]; } });
    Object.defineProperty(ppiSpec, 'yHatUnlab', { enumerable: true, get() { pCounts.yHatUnlab += 1; return [0.3, 0.6, 0.7]; } });
    Object.defineProperty(ppiSpec, 'alpha', { enumerable: true, get() { pCounts.alpha += 1; return 0.05; } });
    const ppiSingle = runPPICalibration(ppiSpec);
    assert.equal(ppiSingle.ok, true);
    for (const [k, c] of Object.entries(pCounts)) {
      assert.equal(c, 1, `ppi-calibration getter '${k}' must be read strictly once, got ${c}`);
    }
    const ppiThrowObj = {};
    Object.defineProperty(ppiThrowObj, 'yLab', { enumerable: true, get() { throw new Error('BOOM_PPI'); } });
    const ppiThrow = runPPICalibration(ppiThrowObj);
    assert.equal(ppiThrow.ok, false);
    assert.equal(ppiThrow.error, 'bad_request');
  }

  // 8d. PPI++ extreme numeric cap (1e13 -> 400) & small-scale variance dominance (V(lambda*) <= min(V_classical, V_PPI))
  assert.equal(MAX_ABS_PPI_VALUE, 1e12);
  const ppiOver = runPPICalibration({
    yLab: [0.1, 1e13],
    yHatLab: [0.1, 0.2],
    yHatUnlab: [0.1, 0.2],
  });
  assert.equal(ppiOver.ok, false);
  assert.equal(ppiOver.error, 'bad_request');

  const ppiSmall = runPPICalibration({
    yLab: [0, 1, 0, 1],
    yHatLab: [0, 1e-6, 0, 1e-6],
    yHatUnlab: [0, 1e-6, 0, 1e-6, 0, 1e-6, 0, 1e-6],
  });
  assert.equal(ppiSmall.ok, true);
  assert.ok(
    ppiSmall.estimators.ppiPlusPlus.variance <= Math.min(ppiSmall.estimators.classical.variance, ppiSmall.estimators.classicPpi.variance) + 1e-12,
    `small-scale V(lambda*)=${ppiSmall.estimators.ppiPlusPlus.variance} must be <= min(V_cls=${ppiSmall.estimators.classical.variance}, V_ppi=${ppiSmall.estimators.classicPpi.variance})`,
  );
  assert.ok(ppiSmall.estimators.ppiPlusPlus.lambdaHat > 0, 'small-scale positively correlated twins should tune lambdaHat > 0');

  // 8e. Frozen Map immutability in persona-corpus.mjs
  assert.throws(() => loadPersonaCorpus().byId.set('__injected__', { id: '__injected__' }), TypeError);
  assert.throws(() => loadPersonaCorpus().byId.delete('kr-p-001'), TypeError);
  assert.throws(() => loadPersonaCorpus().byId.clear(), TypeError);
  assert.equal(lookupDeepPersona('__injected__'), null);

  assert.throws(() => loadPanelBenchmarkCells().aliasMap.set('__poison_cell__', 'kostat_2024_life_satisfaction'), TypeError);
  assert.throws(() => loadPanelBenchmarkCells().aliasMap.delete('life_satisfaction'), TypeError);
  assert.throws(() => loadPanelBenchmarkCells().aliasMap.clear(), TypeError);
  assert.equal(resolveBenchmarkCell('__poison_cell__'), null);

  const statsFlags = getPersonaCorpusStats();
  assert.equal(statsFlags.synthetic, true);
  assert.equal(statsFlags.estimated, true);
  assert.equal(statsFlags.piiFree, true);

  // 8f. All 12 sneaky Korean PII formats + forbidden row.id + depth > 12 + per-row duplicate ID handling
  const sneakyPiiPayloads = [
    '연락처 010 - 1234 - 5678 입니다',
    '전화 010  1234  5678',
    '번호 0 1 0 - 1 2 3 4 - 5 6 7 8',
    '국제 +82-10-1234-5678',
    '국제 +82 10 1234 5678',
    '유선 (02) 123-4567',
    '유선 02 - 123 - 4567',
    '유선 0212345678',
    '주민 9001011234567',
    '외국인등록 900101-5234567',
    '주소 서울 강남구 테헤란로 152',
    '주소 서울 강남구 강남대로 396-1',
  ];
  for (const sample of sneakyPiiPayloads) {
    assert.ok(detectPii(sample), `detectPii must catch sneaky PII format: ${sample}`);
    const imp = importPersonasFromJsonl(
      JSON.stringify({ id: 'pii-s', name: '김도윤', age: 30, sex: '남성', sido: '서울', persona: sample }),
      { license: 'CC-BY-4.0', source: 'sneaky-pii' },
    );
    assert.equal(imp.importedCount, 0, `importer must reject sneaky PII: ${sample}`);
    assert.equal(imp.rejectedPii, 1);
  }
  // Forbidden row.id, nesting depth > 12, and per-row duplicate ID rejection without aborting batch
  let deepObj = { leaf: '010-9999-8888' };
  for (let d = 0; d < 14; d++) deepObj = { nest: deepObj };
  const hardBatch = [
    JSON.stringify({ id: '__proto__', name: '김도윤', age: 30, sex: '남성', sido: '서울' }),
    JSON.stringify({ id: 'constructor', name: '김도윤', age: 30, sex: '남성', sido: '서울' }),
    JSON.stringify({ id: 'deep-row', name: '김도윤', age: 30, sex: '남성', sido: '서울', extra: deepObj }),
    JSON.stringify({ id: 'dup-row', name: '김도윤', age: 30, sex: '남성', sido: '서울' }),
    JSON.stringify({ id: 'dup-row', name: '박서연', age: 29, sex: '여성', sido: '부산' }),
  ].join('\n');
  const hardImp = importPersonasFromJsonl(hardBatch, { license: 'CC-BY-4.0', source: 'hard-batch' });
  assert.equal(hardImp.ok, true);
  assert.equal(hardImp.importedCount, 1);
  assert.equal(hardImp.rejectedForbiddenKeys, 2);
  assert.equal(hardImp.rejectedMalformed, 1);
  assert.equal(hardImp.rejectedDuplicate, 1);

  // 8g. Negative zero (-0) on seed / seeds normalized to +0 in both Decision Studio & PPI++
  const dsNeg0 = runDecisionStudio({ templateId: 'seoul_transit_climate_card', waves: 1, seed: -0, maxCitizens: 5 });
  assert.equal(dsNeg0.ok, true);
  assert.equal(Object.is(dsNeg0.seeds[0], -0), false);
  assert.equal(Object.is(dsNeg0.seeds[0], 0), true);
  assertNoNegZero(dsNeg0, 'dsNeg0');

  const dsNeg0Arr = runDecisionStudio({ templateId: 'seoul_transit_climate_card', waves: 1, seeds: [-0], maxCitizens: 5 });
  assert.equal(dsNeg0Arr.ok, true);
  assert.equal(Object.is(dsNeg0Arr.seeds[0], -0), false);
  assertNoNegZero(dsNeg0Arr, 'dsNeg0Arr');

  const ppiNeg0 = runPPICalibration({
    benchmarkCellId: 'kmp_generative_ai_use',
    n: 20,
    N: 60,
    seed: -0,
    includeCoverageCheck: true,
    coverageTrials: 50,
  });
  assert.equal(ppiNeg0.ok, true);
  assert.equal(Object.is(ppiNeg0.benchmarkGenerator.seed, -0), false);
  assert.equal(Object.is(ppiNeg0.coverageDiagnostics.seed, -0), false);
  assertNoNegZero(ppiNeg0, 'ppiNeg0');
}

// =========================================================================
// Section 9: Wave 2 Iteration 3 Remediation Regression Tests
// =========================================================================
{
  // 9a. ReDoS linear-time PII detection (< 50 ms total on 20 KB hostile payloads) + compact (02)123-4567
  const sneakyExtras = [
    '유선 (02)123-4567',
    '유선 (031)1234-5678',
    '유선 (02)1234567',
    '유선 (02) 123 4567',
    '국제 +82 (0)10-1234-5678',
    '국제 +82.10.1234.5678',
    '국제 +821012345678',
    '번호 0 1 0  1 2 3 4  5 6 7 8',
    '번호 010.1234.5678',
    '주소 역삼동 123번지',
  ];
  for (const s of sneakyExtras) {
    assert.ok(detectPii(s), `detectPii must catch sneaky PII: ${s}`);
  }
  assert.equal(detectPii('유선 (02)123-4567'), 'korean_landline');

  const hostileReDoS = [
    '010' + ' '.repeat(10000) + '1234' + ' '.repeat(10000) + 'x',
    '02' + ' '.repeat(10000) + '1234' + ' '.repeat(10000) + 'x',
    '+82 10' + ' '.repeat(10000) + '1234' + ' '.repeat(10000) + 'x',
    '0 1 0' + ' '.repeat(10000) + '1 2 3 4' + ' '.repeat(10000) + 'x',
    '가'.repeat(20000) + '로',
    '가'.repeat(20000) + '대로 100',
    'a'.repeat(20000) + '@x',
    'a@' + 'a.'.repeat(10000) + '!',
  ];
  const reT0 = Date.now();
  for (const payload of hostileReDoS) {
    detectPii(payload);
  }
  const reElapsed = Date.now() - reT0;
  assert.ok(reElapsed < 50, `PII_RULES ReDoS suite must finish in < 50 ms, took ${reElapsed} ms`);

  // 9b. All 9 option bonus fields must differentiate configHash
  const bonusKeys = [
    'youthBonus',
    'commuterBonus',
    'seoulBonus',
    'renterBonus',
    'highDsrBonus',
    'digitalBonus',
    'seniorBonus',
    'lonelyBonus',
    'capitalRenterBonus',
  ];
  const makeBonusSpec = (extra = {}) => ({
    arms: [
      { id: 'ctrl', role: 'control', options: [{ id: 'keep', isDefault: true, gain: 0.5, loss: 0.2 }, { id: 'adopt', gain: 0.5, loss: 0.2 }] },
      { id: 'trt', role: 'treatment', options: [{ id: 'keep', isDefault: true, gain: 0.5, loss: 0.2 }, { id: 'adopt', gain: 0.5, loss: 0.2, ...extra }] },
    ],
    waves: 2,
    seeds: [2026],
    maxCitizens: 15,
  });
  const baseBonusRes = runDecisionStudio(makeBonusSpec());
  assert.equal(baseBonusRes.ok, true);
  const seenBonusHashes = new Set([baseBonusRes.configHash]);
  for (const bk of bonusKeys) {
    const modRes = runDecisionStudio(makeBonusSpec({ [bk]: 1.25 }));
    assert.equal(modRes.ok, true, `bonus field ${bk} must succeed`);
    assert.notEqual(modRes.configHash, baseBonusRes.configHash, `configHash must differ when ${bk} is set`);
    assert.equal(seenBonusHashes.has(modRes.configHash), false, `configHash for ${bk} collided with another bonus field`);
    seenBonusHashes.add(modRes.configHash);
  }

  // 9c. Control-char-only arm.id & option.id never emit empty-string "" keys
  const ctrlIdRes = runDecisionStudio({
    arms: [
      {
        id: '\x01',
        role: 'control',
        labelKo: '\x01',
        labelEn: '\x02',
        options: [
          { id: '\x01', isDefault: true, gain: 0.5, loss: 0.2 },
          { id: '\x02', gain: 0.7, loss: 0.3 },
        ],
      },
      {
        id: '\x03',
        role: 'treatment',
        options: [
          { id: '\x04', isDefault: true, gain: 0.5, loss: 0.2 },
          { id: '\x05', gain: 0.9, loss: 0.1 },
        ],
      },
    ],
    waves: 2,
    seeds: [2026],
    maxCitizens: 10,
  });
  assert.equal(ctrlIdRes.ok, true);
  assert.equal(Object.hasOwn(ctrlIdRes.arms, ''), false, 'empty-string arm id must never be emitted');
  assert.equal(Object.hasOwn(ctrlIdRes.arms, 'control'), true);
  assert.equal(Object.hasOwn(ctrlIdRes.arms, 'treatment_1'), true);
  assert.equal(Object.hasOwn(ctrlIdRes.arms.control.wave1.optionShares, ''), false, 'empty-string option id must never be emitted');
  assert.equal(Object.hasOwn(ctrlIdRes.arms.control.wave1.optionShares, 'opt_1'), true);
  assert.equal(Object.hasOwn(ctrlIdRes.arms.control.wave1.optionShares, 'opt_2'), true);

  // Duplicate collision when control-char-only ID falls back to 'control' and another arm is also 'control'
  const ctrlDupRes = runDecisionStudio({
    arms: [
      { id: '\x01', options: [{ id: 'a', gain: 0.5 }, { id: 'b', gain: 0.6 }] },
      { id: 'control', options: [{ id: 'a', gain: 0.5 }, { id: 'b', gain: 0.6 }] },
    ],
    waves: 1,
    seeds: [2026],
    maxCitizens: 5,
  });
  assert.equal(ctrlDupRes.ok, false);
  assert.equal(ctrlDupRes.error, 'bad_request');

  // 9d. Hostile JS Proxies (throwing getPrototypeOf, ownKeys, length, revoked) return clean bad_request
  const proxyProtoThrow = new Proxy({}, { getPrototypeOf() { throw new Error('PROXY_PROTO_BOOM'); } });
  const proxyKeysThrow = new Proxy({}, { ownKeys() { throw new Error('PROXY_KEYS_BOOM'); } });
  const proxyDescThrow = new Proxy({ a: 1 }, { getOwnPropertyDescriptor() { throw new Error('PROXY_DESC_BOOM'); } });
  const proxyArrLenThrow = new Proxy([], { get(t, p) { if (p === 'length') throw new Error('PROXY_LEN_BOOM'); return t[p]; } });
  const proxyArrHugeLen = new Proxy([], { get(t, p) { if (p === 'length') return 1e9; return t[p]; } });
  const revocable = Proxy.revocable({}, {});
  revocable.revoke();

  const hostileProxies = [
    proxyProtoThrow,
    proxyKeysThrow,
    proxyDescThrow,
    revocable.proxy,
    { cohort: proxyProtoThrow },
    { cohort: proxyKeysThrow },
    { cohort: proxyDescThrow },
    { cohort: revocable.proxy },
    { seeds: proxyArrLenThrow },
    { seeds: proxyArrHugeLen },
  ];
  for (const hp of hostileProxies) {
    const dsR = runDecisionStudio(hp);
    assert.equal(dsR.ok, false);
    assert.equal(dsR.error, 'bad_request');
    const ppiR = runPPICalibration(hp);
    assert.equal(ppiR.ok, false);
    assert.equal(ppiR.error, 'bad_request');
  }
}

// =========================================================================
// Section 10: Round 14 Wave 2 Iteration 2 Remediation Regression Tests
// =========================================================================
{
  // 10a. 20+ row realistic Nemotron-Personas-Korea 26-column JSONL batch + edge cases
  const sidos20 = [
    '서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시',
    '대전광역시', '울산광역시', '세종특별자치시', '경기도', '강원특별자치도',
    '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도',
    '경상남도', '제주특별자치도', '서울특별시', '경기도', '부산광역시',
  ];
  const occs20 = [
    '일반 사무직', '소프트웨어 개발자', '간호사', '중등 교사', '제조 공정 기사',
    '전기 설비 기사', '유통 매장 직원', '시설 원예 농부', '카페 운영자', '물류 센터 직원',
    '무직', '무직자', '대학생', '전업주부', '은퇴자',
    '일반 사무직', '회계 담당자', '시내버스 운전기사', '미용 서비스 종사자', '구직자',
  ];
  const batchRows = [];
  for (let i = 0; i < 20; i++) {
    const isUnemp = ['무직', '무직자', '대학생', '전업주부', '은퇴자', '구직자'].includes(occs20[i]);
    const age = occs20[i] === '대학생' ? 21 : (occs20[i] === '은퇴자' ? 71 : 25 + (i * 3) % 42);
    batchRows.push(JSON.stringify({
      uuid: `npk-batch-${String(i + 1).padStart(2, '0')}`,
      name: `테스트${String.fromCharCode(0xac00 + i * 28)}민`,
      age,
      sex: i % 2 === 0 ? '남성' : '여성',
      province: sidos20[i],
      city: sidos20[i] === '서울특별시' ? (i === 0 ? '강남구' : '마포구') : '중앙동',
      marital_status: age <= 22 ? '미혼' : (occs20[i] === '전업주부' ? '기혼' : (i % 3 === 0 ? '기혼' : '미혼')),
      education_level: age < 22 ? '고졸' : (i % 4 === 0 ? '전문대졸' : '대졸'),
      occupation: occs20[i],
      family_type: occs20[i] === '전업주부' ? '맞벌이 가구' : (i % 3 === 0 ? '1인 가구' : '부부 가구'),
      housing_type: i % 3 === 0 ? '오피스텔' : '아파트',
      housing_tenure: i % 4 === 0 ? '자가' : (i % 2 === 0 ? '전세' : '월세'),
      hobbies_and_interests: '독서, 산책, 영화감상',
      skills_and_expertise: isUnemp ? '생활 계획, 일정 관리' : '문서 작성, 협업 소통',
      career_goals_and_ambitions: isUnemp ? '안정된 일상 준비' : '직무 전문성 강화',
      persona: `배치 시민 ${i + 1}번으로 ${sidos20[i]}에서 성실하게 하루를 보낸다.`,
      professional_persona: `${occs20[i]} 역할을 수행하며 실무 감각을 기른다.`,
      daily_civic_persona: '이웃과 안부를 나누고 지역 소식을 꾸준히 살핀다.',
    }));
  }
  // Edge-case rows that previously broke PGM invariants or prose uniqueness
  batchRows.push(
    // 19yo teen with impossible hobbies, child goal, high DSR, and remote_wfh
    JSON.stringify({
      uuid: 'npk-edge-teen',
      name: '김도윤',
      age: 19,
      sex: '남성',
      province: '서울특별시',
      city: '도봉구',
      marital_status: '미혼',
      education_level: '고졸',
      occupation: '구직자',
      family_type: '부모 동거',
      housing_type: '아파트',
      housing_tenure: '가족동거',
      dsrRatio: 0.45,
      hobbies_and_interests: '골프, 육아커뮤니티, 부동산관심, 주식투자',
      career_goals_and_ambitions: '자녀 교육 준비',
      behavioralHistory: [{ t: -120, domain: 'commute', action: 'remote_wfh', outcome: 0.2, magnitude: 0.5, context: 'bad_wfh' }],
      persona: '중복 줄글 테스트 문장입니다. 같은 설명이 반복됩니다.',
    }),
    // Owner with home-buy/jeonse goal + incompatible ksco/ksic (장치조작 + EDU) + non-white-collar remote_wfh
    JSON.stringify({
      uuid: 'npk-edge-owner',
      name: '박서연',
      age: 38,
      sex: '여성',
      province: '경기도',
      city: '성남시',
      marital_status: '기혼',
      education_level: '대졸',
      occupation: '제조 공정 기사',
      ksco: '장치조작',
      ksicCode: 'EDU',
      housing_type: '아파트',
      housing_tenure: '자가',
      career_goals_and_ambitions: '내 집 마련과 전세 자금 확보',
      behavioralHistory: [{ t: -120, domain: 'commute', action: 'remote_wfh', outcome: 0.2, magnitude: 0.5, context: 'bad_wfh' }],
      persona: '중복 줄글 테스트 문장입니다. 같은 설명이 반복됩니다.',
    }),
    // 대졸 + 대학생 (age 24 -> 대학원생)
    JSON.stringify({
      uuid: 'npk-edge-stu24',
      name: '이하준',
      age: 24,
      sex: '남성',
      province: '대전광역시',
      city: '유성구',
      marital_status: '미혼',
      education_level: '대졸',
      occupation: '대학생',
      employment_status: 'student',
      persona: '중복 줄글 테스트 문장입니다. 같은 설명이 반복됩니다.',
    }),
    // 대졸 + 대학생 (age 28 -> jobseeker)
    JSON.stringify({
      uuid: 'npk-edge-stu28',
      name: '최지우',
      age: 28,
      sex: '여성',
      province: '부산광역시',
      city: '해운대구',
      marital_status: '미혼',
      education_level: '대졸',
      occupation: '대학생',
      employment_status: 'student',
    }),
    // 대학원 + student -> jobseeker
    JSON.stringify({
      uuid: 'npk-edge-grad-stu',
      name: '정시우',
      age: 26,
      sex: '남성',
      province: '인천광역시',
      city: '연수구',
      marital_status: '미혼',
      education_level: '대학원',
      occupation: '대학원생',
      employment_status: 'student',
    }),
    // 기능원 + FIN, 판매 + HEALTH, 농림어업 + ICT (all repaired to PGM-compatible KSIC)
    JSON.stringify({ uuid: 'npk-edge-craft', name: '한서준', age: 41, sex: '남성', province: '울산광역시', occupation: '전기 설비 기사', ksco: '기능원', ksicCode: 'FIN' }),
    JSON.stringify({ uuid: 'npk-edge-sales', name: '윤하린', age: 33, sex: '여성', province: '대구광역시', occupation: '유통 매장 직원', ksco: '판매', ksicCode: 'HEALTH' }),
    JSON.stringify({ uuid: 'npk-edge-agri', name: '강현우', age: 52, sex: '남성', province: '전라남도', occupation: '시설 원예 농부', ksco: '농림어업', ksicCode: 'ICT' }),
  );

  const impBatch = importPersonasFromJsonl(batchRows.join('\n'), { license: 'CC-BY-4.0', source: 'npk-batch-28' });
  assert.equal(impBatch.ok, true, `expected 28-row Nemotron batch ok, got errors: ${JSON.stringify(impBatch.validation?.errors)}`);
  assert.equal(impBatch.importedCount, 28);
  const compactBatchVal = validatePersonaCorpus(impBatch.compactCorpus, { strictStratification: false, maxBytes: null });
  assert.equal(compactBatchVal.ok, true, `compact validation failed: ${JSON.stringify(compactBatchVal.errors)}`);
  assert.equal(compactBatchVal.metrics.pgmViolations, 0);
  assert.equal(compactBatchVal.metrics.uniqueProseCount, 28);

  const byIdBatch = new Map(impBatch.corpus.personas.map(p => [p.id, p]));
  // Verify '일반 사무직' stays employed without explicit employed boolean!
  assert.equal(byIdBatch.get('npk-batch-01').employed, true, '일반 사무직 must remain employed');
  assert.equal(byIdBatch.get('npk-batch-16').employed, true, '일반 사무직 must remain employed');
  assert.equal(byIdBatch.get('npk-batch-11').employed, false, '무직 must be unemployed');
  assert.equal(byIdBatch.get('npk-batch-12').employed, false, '무직자 must be unemployed');
  // Verify edge-case repairs
  const teen = byIdBatch.get('npk-edge-teen');
  assert.equal(teen.dsrRatio, 0);
  assert.ok(!teen.hobbies.includes('골프') && !teen.hobbies.includes('육아커뮤니티') && !teen.hobbies.includes('부동산관심') && !teen.hobbies.includes('주식투자'));
  assert.ok(!/자녀/.test(teen.careerGoal));
  assert.ok(teen.behavioralHistory.every(ev => ev.action !== 'remote_wfh'));
  const ownerRow = byIdBatch.get('npk-edge-owner');
  assert.ok(!/전세 자금|내 집/.test(ownerRow.careerGoal));
  assert.ok(['UTIL', 'MFG', 'CON', 'TRANS', 'BIZ'].includes(ownerRow.ksicCode));
  assert.ok(ownerRow.behavioralHistory.every(ev => ev.action !== 'remote_wfh'));
  assert.equal(byIdBatch.get('npk-edge-stu24').job, '대학원생');
  assert.equal(byIdBatch.get('npk-edge-stu24').employmentStatus, 'student');
  assert.equal(byIdBatch.get('npk-edge-stu28').employmentStatus, 'jobseeker');
  assert.equal(byIdBatch.get('npk-edge-grad-stu').employmentStatus, 'jobseeker');
  assert.ok(['UTIL', 'MFG', 'CON', 'TRADE', 'FOOD', 'PERS'].includes(byIdBatch.get('npk-edge-craft').ksicCode));
  assert.ok(!['CON', 'PRO', 'PUB', 'EDU', 'HEALTH'].includes(byIdBatch.get('npk-edge-sales').ksicCode));
  assert.equal(byIdBatch.get('npk-edge-agri').ksicCode, 'UTIL');

  // 10b. Full 360-persona CLI round-trip: --export-nemotron -> --import --out -> --check --file
  const rtDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-rt360-'));
  try {
    const rtJsonl = path.join(rtDir, 'all360.jsonl');
    const rtCompact = path.join(rtDir, 'all360-compact.json');
    const expCli = JSON.parse(execFileSync('node', ['scripts/import-kr-personas.mjs', '--export-nemotron', rtJsonl], { cwd: REPO_ROOT, encoding: 'utf8' }));
    assert.equal(expCli.ok, true);
    assert.equal(expCli.count, 360);
    const impCli = JSON.parse(execFileSync('node', ['scripts/import-kr-personas.mjs', '--import', rtJsonl, '--out', rtCompact, '--license', 'CC-BY-4.0'], { cwd: REPO_ROOT, encoding: 'utf8' }));
    assert.equal(impCli.ok, true);
    assert.equal(impCli.importedCount, 360);
    const chkCli = JSON.parse(execFileSync('node', ['scripts/import-kr-personas.mjs', '--check', '--file', rtCompact], { cwd: REPO_ROOT, encoding: 'utf8' }));
    assert.equal(chkCli.ok, true);
    assert.equal(chkCli.metrics.pgmViolations, 0);
    assert.equal(chkCli.metrics.uniqueProseCount, 360);

    const origCorpus = loadPersonaCorpus();
    const rtCorpus = loadPersonaCorpus(rtCompact);
    let empFlips = 0;
    let officeSeen = 0;
    for (const origP of origCorpus.personas) {
      const rtP = rtCorpus.byId.get(origP.id);
      assert.ok(rtP, `round-trip missing ${origP.id}`);
      if (origP.job === '일반 사무직') {
        officeSeen += 1;
        assert.equal(rtP.employed, true, `일반 사무직 ${origP.id} flipped to unemployed`);
      }
      if (Boolean(origP.employed) !== Boolean(rtP.employed)) empFlips += 1;
    }
    assert.ok(officeSeen > 0, 'expected 일반 사무직 personas in corpus');
    assert.equal(empFlips, 0, `expected 0 employment flips across 360 round-trip, got ${empFlips}`);
  } finally {
    fs.rmSync(rtDir, { recursive: true, force: true });
  }

  // 10c. exportPersonasToNemotronJsonl on hydrated v2 corpora (loadPersonaCorpus & buildDeepPersonaCorpus hydrated)
  const expFromLoaded = exportPersonasToNemotronJsonl(loadPersonaCorpus());
  const loadedLines = expFromLoaded.trim().split('\n');
  assert.equal(loadedLines.length, 360);
  assert.equal(JSON.parse(loadedLines[0]).uuid, 'kr-p-001');
  assert.ok(!BANNED_RE.test(expFromLoaded));

  const hydratedBuilt = buildDeepPersonaCorpus({ seed: 2026, count: 360, format: 'hydrated' });
  const expFromHydrated = exportPersonasToNemotronJsonl(hydratedBuilt);
  const hydratedLines = expFromHydrated.trim().split('\n');
  assert.equal(hydratedLines.length, 360);
  assert.equal(JSON.parse(hydratedLines[0]).uuid, 'kr-p-001');
  assert.ok(!BANNED_RE.test(expFromHydrated));

  // 10d. Non-string parsed.name mixed batch does NOT poison valid rows
  const nonStrBatch = [
    JSON.stringify({ uuid: 'pol-arr-1', name: ['이재명'], age: 40, sex: '남성', province: '경기도' }),
    JSON.stringify({ uuid: 'bad-num-1', name: 12345, age: 32, sex: '여성', province: '서울특별시' }),
    JSON.stringify({ uuid: 'good-row-1', name: '김서윤', age: 29, sex: '여성', province: '부산광역시', occupation: '일반 사무직' }),
  ].join('\n');
  const nonStrImp = importPersonasFromJsonl(nonStrBatch, { license: 'CC-BY-4.0', source: 'non-str-name' });
  assert.equal(nonStrImp.ok, true);
  assert.equal(nonStrImp.importedCount, 1);
  assert.equal(nonStrImp.rejectedPolitician, 1);
  assert.equal(nonStrImp.rejectedMalformed, 1);
  assert.equal(nonStrImp.corpus.personas[0].id, 'good-row-1');

  // 10e. persona-corpus.mjs sparse-array DoS, inherited prototype filter, throwing Proxy, prototype-key stats
  const sparseSido = [];
  sparseSido[50_000_000] = '서울';
  const spT0 = Date.now();
  const spMatched = filterDeepPersonas({ sido: sparseSido });
  const spElapsed = Date.now() - spT0;
  assert.equal(spMatched.length, 67);
  assert.ok(spElapsed < 50, `sparse-array filter must finish in < 50 ms, took ${spElapsed} ms`);

  const inheritedFilter = Object.create({ sido: '서울' });
  assert.equal(filterDeepPersonas(inheritedFilter).length, 360, 'inherited prototype properties must be ignored');

  const throwingProxyDesc = new Proxy({}, { getOwnPropertyDescriptor() { throw new Error('RAW_PROXY_ERR'); } });
  const throwingProxyGet = new Proxy({ sido: '서울' }, { get() { throw new Error('RAW_PROXY_GET'); } });
  const throwingProxyArr = new Proxy([], { ownKeys() { throw new Error('RAW_PROXY_KEYS'); } });
  const revFilter = Proxy.revocable({}, {});
  revFilter.revoke();
  for (const badFilter of [throwingProxyDesc, throwingProxyGet, { sido: throwingProxyArr }, revFilter.proxy]) {
    assert.throws(
      () => filterDeepPersonas(badFilter),
      err => err instanceof TypeError && err.message === 'invalid persona filter',
      'hostile proxy filter must throw clean TypeError(invalid persona filter)',
    );
  }

  const protoStrat = computeKosisStratificationReport([
    { sido: 'toString', gu: 'constructor', incomeTier: '__proto__', housingTenure: 'valueOf', ageBand: '30-39', sex: '남성' },
    { sido: '서울', gu: '강남구', incomeTier: 'mid', housingTenure: 'jeonse', ageBand: '30-39', sex: '남성' },
  ]);
  assert.equal(Object.hasOwn(protoStrat.sidoCounts, 'toString'), false);
  assert.equal(Object.hasOwn(protoStrat.seoulGuCounts, 'constructor'), false);
  assert.equal(Object.hasOwn(protoStrat.incomeTierCounts, '__proto__'), false);
  assert.equal(protoStrat.sidoCounts['서울'], 1);

  const statsTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-proto-stats-'));
  try {
    const statsTmpFile = path.join(statsTmpDir, 'proto.json');
    fs.writeFileSync(statsTmpFile, JSON.stringify({
      schema: 'custom/1',
      personas: [
        { id: 'p-proto-1', sido: 'toString', gu: 'constructor', incomeTier: 'valueOf' },
        { id: 'p-proto-2', sido: '부산', gu: null, incomeTier: 'mid' },
      ],
    }), 'utf8');
    const pStats = getPersonaCorpusStats(statsTmpFile);
    assert.equal(Object.hasOwn(pStats.sidoCounts, 'toString'), false);
    assert.equal(Object.hasOwn(pStats.seoulGuCounts, 'constructor'), false);
    assert.equal(pStats.sidoCounts['부산'], 1);
    for (const v of Object.values(pStats.sidoCounts)) {
      assert.equal(typeof v, 'number');
    }
  } finally {
    fs.rmSync(statsTmpDir, { recursive: true, force: true });
  }

  // 10f. Malformed / non-UTF-8 percent-encoding HTTP 400 on mind-service.mjs GET /personas/sample
  const msEnc = new MindService();
  const srvEnc = await serve(msEnc, 0);
  const encPort = srvEnc.address().port;
  try {
    for (const badPath of [
      '/personas/sample?id=%FF',
      '/personas/sample?id=%C0%AF',
      '/personas/sample?id=%E2%80',
      '/personas/sample?id=%ED%A0%80',
      '/personas/sample?id=%ZZ',
      '/personas/sample?id=kr-p-001%2',
      '/personas/sample?id=kr-p-001%',
      '/personas/sample?%ZZ=1',
      '/personas/sample?%FF=1',
    ]) {
      const rBad = await httpReq(encPort, 'GET', badPath);
      assert.equal(rBad.status, 400, `expected 400 for ${badPath}, got ${rBad.status}`);
      assert.equal(rBad.json.error, 'bad_request');
      assert.equal(rBad.json.detail, 'malformed query encoding');
    }
    // Valid percent-encodings must NOT fail with malformed query encoding
    const rValidHangul = await httpReq(encPort, 'GET', '/personas/sample?id=%ED%95%9C%EA%B8%80');
    assert.equal(rValidHangul.status, 404);
    const rValidEmoji = await httpReq(encPort, 'GET', '/personas/sample?id=%F0%9F%98%80');
    assert.equal(rValidEmoji.status, 404);
    const rValidEscPct = await httpReq(encPort, 'GET', '/personas/sample?id=%25FF');
    assert.equal(rValidEscPct.status, 404);
    const rValidPlus = await httpReq(encPort, 'GET', '/personas/sample?id=kr-p-001+&format=prose&&');
    assert.equal(rValidPlus.status, 200);
    assert.equal(rValidPlus.json.id, 'kr-p-001');

    // Fragment (#) before '?' must be ignored per RFC 3986 (empty query -> 200)
    for (const fragPath of [
      '/personas/sample#?id=%FF',
      '/personas/sample#section?foo=%ZZ',
      '/personas/sample?id=kr-p-002#?foo=%ZZ',
    ]) {
      const rFrag = await httpReq(encPort, 'GET', fragPath);
      assert.equal(rFrag.status, 200, `expected 200 for fragment path ${fragPath}, got ${rFrag.status}`);
      assert.equal(rFrag.json.ok, true);
    }
    const rBadBeforeFrag = await httpReq(encPort, 'GET', '/personas/sample?id=%FF#ok');
    assert.equal(rBadBeforeFrag.status, 400);
    assert.equal(rBadBeforeFrag.json.detail, 'malformed query encoding');
  } finally {
    srvEnc.close();
  }

  // 10g. Wave 2 Iteration 3 regressions: blank/control-only names, control-char PII smuggling, 무직(휴식중)
  const blankNameBatch = [
    JSON.stringify({ uuid: 'blank-sp', name: '   ', age: 29, sex: '여성', province: '서울특별시', city: '마포구', occupation: '일반 사무직' }),
    JSON.stringify({ uuid: 'blank-ws', name: '\t\n', age: 34, sex: '남성', province: '부산광역시', occupation: '업무직' }),
    JSON.stringify({ uuid: 'blank-ctl', name: '\x00\x01\x02', age: 41, sex: '여성', province: '경기도', occupation: '노무직' }),
    JSON.stringify({ uuid: 'clean-chong', name: '박지훈', age: 36, sex: '남성', province: '대전광역시', occupation: '총무직' }),
    JSON.stringify({ uuid: 'unemp-paren', name: '김민서', age: 27, sex: '여성', province: '인천광역시', occupation: '무직(휴식중)' }),
  ].join('\n');
  const blankImp = importPersonasFromJsonl(blankNameBatch, { license: 'CC-BY-4.0', source: 'w2-it3-blank-names' });
  assert.equal(blankImp.ok, true, `blank/control name batch must succeed: ${JSON.stringify(blankImp.validation?.errors)}`);
  assert.equal(blankImp.importedCount, 5);
  assert.ok(blankImp.compactCorpus && blankImp.compactCorpus.schema === 'koop-kr-deep-personas/2');
  const blankById = new Map(blankImp.corpus.personas.map(p => [p.id, p]));
  assert.equal(blankById.get('blank-sp').name, '시민1');
  assert.equal(blankById.get('blank-ws').name, '시민2');
  assert.equal(blankById.get('blank-ctl').name, '시민3');
  assert.equal(blankById.get('blank-sp').employed, true, '일반 사무직 must remain employed');
  assert.equal(blankById.get('blank-ws').employed, true, '업무직 must remain employed');
  assert.equal(blankById.get('blank-ctl').employed, true, '노무직 must remain employed');
  assert.equal(blankById.get('clean-chong').employed, true, '총무직 must remain employed');
  assert.equal(blankById.get('unemp-paren').employed, false, '무직(휴식중) must classify as unemployed');

  // Control-char PII smuggling & control-char politician obfuscation in mixed batch
  const ctrlSmuggleBatch = [
    JSON.stringify({ uuid: 'pii-ctl-mob', name: '김도윤', age: 31, sex: '남성', province: '서울특별시', persona: '연락처 010\x001234\x005678 입니다' }),
    JSON.stringify({ uuid: 'pii-ctl-rrn', name: '이서연', age: 33, sex: '여성', province: '서울특별시', persona: '주민번호 900101\x00-\x001234567 보관' }),
    JSON.stringify({ uuid: 'pol-ctl-name', name: '이\x00재\x00명', age: 45, sex: '남성', province: '경기도' }),
    JSON.stringify({ uuid: 'clean-survivor', name: '최수진', age: 30, sex: '여성', province: '광주광역시', occupation: '일반 사무직' }),
  ].join('\n');
  const smuggleImp = importPersonasFromJsonl(ctrlSmuggleBatch, { license: 'CC-BY-4.0', source: 'w2-it3-ctrl-smuggle' });
  assert.equal(smuggleImp.ok, true, `mixed smuggle batch must keep valid row clean: ${JSON.stringify(smuggleImp.validation?.errors)}`);
  assert.equal(smuggleImp.importedCount, 1);
  assert.equal(smuggleImp.rejectedPii, 2);
  assert.equal(smuggleImp.rejectedPolitician, 1);
  assert.equal(smuggleImp.corpus.personas[0].id, 'clean-survivor');

  // 10h. Wave 2 Iteration 4 regressions: invisible format-char PII, multi-control whitespace, punct/invisible-only names, variation/combining politician obfuscation, 무직-휴식중
  assert.equal(detectPii('010\u200B-1234-5678'), 'korean_mobile');
  assert.equal(detectPii('900101\u200B-1234567'), 'korean_rrn');
  assert.equal(detectPii('user\u200B@example.com'), 'email');
  assert.equal(detectPii('010\u2060-1234-5678'), 'korean_mobile');
  assert.equal(detectPii('010\uFE0F-1234-5678'), 'korean_mobile');
  assert.equal(detectPii('1\x00010\x00\x00\x00\x00\x001234\x00\x00\x00\x00\x005678'), 'korean_mobile');
  assert.equal(detectPii('서울 강남대로\u200B 123'), 'street_address');
  assert.equal(detectPii('101\u200B동 202\u200B호'), 'street_address');
  assert.equal(scrubPersonaText('안\u200B녕\u2060\u00AD\u034F\uFE0F하세요'), '안녕하세요');

  const bannedPunctOnly = String.fromCharCode(0x2014, 0x2013, 0x00b7);
  const w2It4FallbackBatch = [
    JSON.stringify({ uuid: 'name-banned-punct', name: bannedPunctOnly, age: 30, sex: '여성', province: '서울특별시', city: '마포구', occupation: '일반 사무직' }),
    JSON.stringify({ uuid: 'name-zw', name: '\u200B\u200C\u200D', age: 32, sex: '남성', province: '부산광역시', occupation: '업무직' }),
    JSON.stringify({ uuid: 'name-wj-shy', name: '\u2060\u00AD', age: 35, sex: '여성', province: '경기도', occupation: '노무직' }),
    JSON.stringify({ uuid: 'unemp-hyphen', name: '한서윤', age: 28, sex: '여성', province: '인천광역시', occupation: '무직-휴식중' }),
    JSON.stringify({ uuid: 'emp-chongmu', name: '오민수', age: 37, sex: '남성', province: '대전광역시', occupation: '총무직' }),
  ].join('\n');
  const fbImp = importPersonasFromJsonl(w2It4FallbackBatch, { license: 'CC-BY-4.0', source: 'w2-it4-fallback' });
  assert.equal(fbImp.ok, true, `fallback/hyphen batch must succeed: ${JSON.stringify(fbImp.validation?.errors)}`);
  assert.equal(fbImp.importedCount, 5);
  const fbById = new Map(fbImp.corpus.personas.map(p => [p.id, p]));
  assert.equal(fbById.get('name-banned-punct').name, '시민1');
  assert.equal(fbById.get('name-zw').name, '시민2');
  assert.equal(fbById.get('name-wj-shy').name, '시민3');
  assert.equal(fbById.get('unemp-hyphen').employed, false, '무직-휴식중 must classify as unemployed');
  assert.equal(fbById.get('name-banned-punct').employed, true);
  assert.equal(fbById.get('name-zw').employed, true);
  assert.equal(fbById.get('name-wj-shy').employed, true);
  assert.equal(fbById.get('emp-chongmu').employed, true);

  const w2It4SmuggleBatch = [
    JSON.stringify({ uuid: 'pii-zw-mob', name: '김도윤', age: 31, sex: '남성', province: '서울특별시', persona: '연락처 010\u200B-1234-5678 입니다' }),
    JSON.stringify({ uuid: 'pii-zw-rrn', name: '이서연', age: 33, sex: '여성', province: '서울특별시', persona: '번호 900101\u200B-1234567 기록' }),
    JSON.stringify({ uuid: 'pii-zw-mail', name: '박지훈', age: 29, sex: '남성', province: '경기도', persona: '메일 user\u200B@example.com 확인' }),
    JSON.stringify({ uuid: 'pii-wj-mob', name: '정하은', age: 27, sex: '여성', province: '부산광역시', persona: '전화 010\u2060-1234-5678 메모' }),
    JSON.stringify({ uuid: 'pii-vs-mob', name: '최민준', age: 35, sex: '남성', province: '대구광역시', persona: '전화 010\uFE0F-1234-5678 메모' }),
    JSON.stringify({ uuid: 'pii-multi-ctl', name: '윤서진', age: 34, sex: '여성', province: '인천광역시', persona: '코드 1\x00010\x00\x00\x00\x00\x001234\x00\x00\x00\x00\x005678 입력' }),
    JSON.stringify({ uuid: 'pol-vs', name: '이\uFE0F재\uFE0F명', age: 45, sex: '남성', province: '경기도' }),
    JSON.stringify({ uuid: 'pol-comb', name: '이\u0301재명', age: 46, sex: '남성', province: '경기도' }),
    JSON.stringify({ uuid: 'clean-it4-survivor', name: '강유진', age: 31, sex: '여성', province: '광주광역시', occupation: '일반 사무직' }),
  ].join('\n');
  const it4Imp = importPersonasFromJsonl(w2It4SmuggleBatch, { license: 'CC-BY-4.0', source: 'w2-it4-smuggle' });
  assert.equal(it4Imp.ok, true, `mixed invisible/obfuscation batch must keep valid row clean: ${JSON.stringify(it4Imp.validation?.errors)}`);
  assert.equal(it4Imp.importedCount, 1);
  assert.equal(it4Imp.rejectedPii, 6);
  assert.equal(it4Imp.rejectedPolitician, 2);
  assert.equal(it4Imp.corpus.personas[0].id, 'clean-it4-survivor');
}

console.log(`decision-studio-ppi ok (10/10 sections, ${Date.now() - t0} ms)`);
