// Unit and integration tests for Round 13 Wave 3:
// 1. twin-distortion-audit.mjs (5 Peng et al. Science Advances 2026 distortions + Lukauskas 2026 psychometrics + 4-tier progression + MindService GET /twin-audit + LOW-1 decision-studio control-char templateId regression)
// 2. paper-protocol.mjs (4 canonical City + National coupled counterfactuals E1..E4, CRN CI, 8-branch spillover matrix, liveMutated: false, MacroService HTTP endpoints + hostile 400s)
// 3. scripts/bench-social-world-model.mjs --json (EASE configHash repeatability, all 4 pillars, hostile CLI flags)
// 4. scripts/export-paper-artifacts.mjs (disposable os.tmpdir() export, CSV RFC-4180 validity, configHash determinism, provenance separation, path safety)

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  TWIN_AUDIT_SCHEMA,
  GROUNDING_TIERS,
  computeCronbachAlpha,
  runTwinDistortionAudit,
} from '../research/seoulsim/society/twin-distortion-audit.mjs';
import { runDecisionStudio } from '../research/seoulsim/society/decision-studio.mjs';
import { MindService, serve as serveMind } from '../research/seoulsim/society/mind-service.mjs';
import {
  PAPER_PROTOCOL_SCHEMA,
  PAPER_EXPERIMENT_IDS,
  computeEaseConfigHash,
  getPaperProtocolMetadata,
  validatePaperProtocolSpec,
  runPaperProtocol,
} from '../research/seoulsim/paper-protocol.mjs';
import { MacroEngine, serveMacro } from '../research/seoulsim/macro-service.mjs';
import { toCsv, exportPaperArtifacts } from '../scripts/export-paper-artifacts.mjs';
import { decodeCompactCorpus, SCHEMA_V1 } from '../research/seoulsim/society/persona-modules/codec-compact.mjs';

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');

function assertAllFiniteAndNoNegZero(val, loc = 'root') {
  if (typeof val === 'number') {
    assert.ok(Number.isFinite(val), `${loc} must be finite (got ${val})`);
    assert.ok(!Object.is(val, -0), `${loc} must not be -0`);
    return;
  }
  if (typeof val === 'string') {
    assert.ok(!BANNED_PUNCT_RE.test(val), `${loc} contains banned punctuation`);
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      assertAllFiniteAndNoNegZero(val[i], `${loc}[${i}]`);
    }
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      assert.ok(!BANNED_PUNCT_RE.test(k), `${loc} key '${k}' contains banned punctuation`);
      assertAllFiniteAndNoNegZero(v, `${loc}.${k}`);
    }
  }
}

function parseCsvStrict(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  assert.equal(inQuotes, false, 'CSV has unterminated quote');
  return rows;
}

// =========================================================================
// Section 1: twin-distortion-audit.mjs + MindService GET /twin-audit + LOW-1
// =========================================================================
{
  // 1a. Cronbach's alpha edge cases & exact formula check
  const identical = computeCronbachAlpha([[1, 1, 1], [2, 2, 2], [3, 3, 3], [4, 4, 4]]);
  assert.equal(identical.alpha, 1);
  assert.equal(identical.k, 3);
  assert.equal(identical.n, 4);
  const zeroVar = computeCronbachAlpha([[3, 3, 3], [3, 3, 3], [3, 3, 3]]);
  assert.equal(zeroVar.alpha, 0);
  assertAllFiniteAndNoNegZero(zeroVar, 'zeroVar');

  // 1b. Deterministic 4-tier audit over 360 deep Korean personas
  const r1 = runTwinDistortionAudit(null, { source: 'deep_personas', seed: 2026 });
  const r2 = runTwinDistortionAudit(null, { source: 'deep_personas', seed: 2026 });
  assert.equal(r1.ok, true);
  assert.equal(r1.schema, TWIN_AUDIT_SCHEMA);
  assert.equal(r1.status, 'ok');
  assert.equal(r1.sampleCount, 360);
  assert.equal(r1.liveMutated, false);
  assert.equal(r1.estimated, true);
  assert.equal(r1.activeTier, GROUNDING_TIERS[3]);
  assert.equal(r1.tierProgression.length, 4);
  assert.equal(r1.monotonicLiftChecks.allPassed, true);

  // Determinism check (excluding wall-clock runtimeMs)
  assert.deepEqual({ ...r1, runtimeMs: 0 }, { ...r2, runtimeMs: 0 });
  assertAllFiniteAndNoNegZero(r1, 'twinAudit');

  // Verify all 5 Peng et al. (2026) distortions + Lukauskas (2026) psychometrics
  assert.ok(r1.individuation.sdRatio >= 0.75 && r1.individuation.sdRatio <= 1.20);
  assert.ok(r1.individuation.individuationRatio > 1.0);
  assert.equal(r1.antiStereotyping.beatsDemographicBaseline, true);
  assert.ok(r1.antiStereotyping.withinCellSdRatio > r1.antiStereotyping.withinCellSdRatioDemo);
  assert.ok(r1.representationEquity.pdpFlatnessScore <= 0.35);
  assert.ok(r1.representationEquity.maxSubgroupMaeSpread <= 0.35);
  assert.ok(r1.socialDesirabilitySkew.absDesirabilityGap <= 0.25);
  assert.equal(r1.boundedRationality.lossAversionVerified, true);
  assert.equal(r1.boundedRationality.defaultBiasVerified, true);
  assert.equal(r1.boundedRationality.decoyEffectVerified, true);
  assert.equal(r1.boundedRationality.verifiedEffectsCount, 3);
  assert.ok(r1.boundedRationality.decoyLiftPp > 3.0);
  assert.equal(r1.boundedRationality.hyperRationalDecoyLiftPp, 0);
  assert.ok(r1.psychometric.meanCronbachAlpha >= 0.70);
  assert.ok(r1.psychometric.cronbachAlpha >= 0.70);
  assert.ok(r1.psychometric.constructStructureMatchRate >= 0.75);

  // Strict measured: true vs measured: false provenance separation
  assert.ok(r1.measuredReferences.length >= 4);
  for (const ref of r1.measuredReferences) assert.equal(ref.measured, true);
  assert.equal(r1.evaluationThresholds.measured, false);

  // 1c. Hostile inputs & prototype pollution guards
  const badProto = JSON.parse('{"__proto__":{"polluted":true}}');
  const rProto = runTwinDistortionAudit(null, badProto);
  assert.equal(rProto.ok, false);
  assert.equal(({}).polluted, undefined);
  assert.equal(runTwinDistortionAudit(null, { source: 'invalid' }).ok, false);
  assert.equal(runTwinDistortionAudit(null, { maxSample: 5 }).ok, false);
  assert.equal(runTwinDistortionAudit(null, { maxSample: 999 }).ok, false);
  assert.equal(runTwinDistortionAudit(null, { seed: NaN }).ok, false);
  assert.equal(runTwinDistortionAudit(null, { seed: 1.5 }).ok, false);
  assert.equal(runTwinDistortionAudit(null, { unknownKey: 1 }).ok, false);
  const hostileProxy = new Proxy({}, {
    ownKeys() { throw new Error('boom'); },
  });
  assert.equal(runTwinDistortionAudit(null, hostileProxy).ok, false);

  // Live minds with NaN/Infinity/-0 traits safely sanitized without mutating input
  const dirtyMinds = new Map([
    ['dirty-1', { id: 'dirty-1', p: { age: NaN, inc: -0, commH: Infinity }, psyche: { b5: [NaN, -0, Infinity, 0, 0], ls: NaN } }],
  ]);
  const rDirty = runTwinDistortionAudit(dirtyMinds, { source: 'live_minds', maxSample: 24, seed: 2026 });
  assert.equal(rDirty.ok, true);
  assert.equal(rDirty.liveMutated, false);
  assertAllFiniteAndNoNegZero(rDirty, 'dirtyTwinAudit');

  // 1d. Carryover LOW-1 regression test: control-char-only templateId MUST return 400 even when arms is supplied
  const low1NoArms = runDecisionStudio({ templateId: '\x01\x02\x7f' });
  assert.equal(low1NoArms.ok, false);
  assert.equal(low1NoArms.error, 'bad_request');
  const low1WithArms = runDecisionStudio({
    templateId: '\x01\x02\x7f',
    arms: [{ id: 'a1', role: 'control', options: [{ id: 'o1', netValue: 1 }, { id: 'o2', netValue: 2 }] }],
  });
  assert.equal(low1WithArms.ok, false);
  assert.equal(low1WithArms.error, 'bad_request');

  // 1e. Live MindService HTTP GET /twin-audit
  const ms = new MindService({ brain: 'rule', hotMax: 32, coldMax: 64 });
  const srv = await serveMind(ms, 0);
  try {
    const port = srv.address().port;
    const okRes = await fetch(`http://127.0.0.1:${port}/twin-audit`);
    assert.equal(okRes.status, 200);
    const okText = await okRes.text();
    assert.ok(!BANNED_PUNCT_RE.test(okText));
    const okJson = JSON.parse(okText);
    assert.equal(okJson.ok, true);
    assert.equal(okJson.estimated, true);
    assert.equal(okJson.liveMutated, false);
    assert.equal(okJson.boundedRationality.verifiedEffectsCount, 3);
    assert.ok(okJson.psychometric.meanCronbachAlpha >= 0.70);
    assertAllFiniteAndNoNegZero(okJson, 'httpTwinAudit');

    // Hostile query params -> 400
    for (const qs of [
      '?source=bogus',
      '?maxSample=2',
      '?maxSample=999',
      '?seed=abc',
      '?source=deep_personas&source=hybrid',
      '?unknown=1',
      '?refresh=maybe',
    ]) {
      const badRes = await fetch(`http://127.0.0.1:${port}/twin-audit${qs}`);
      assert.equal(badRes.status, 400, `Expected 400 for /twin-audit${qs}`);
    }
  } finally {
    await new Promise(r => srv.close(r));
  }
}

// =========================================================================
// Section 2: paper-protocol.mjs + MacroService /paper-protocol & /paper-experiments
// =========================================================================
{
  const meta = getPaperProtocolMetadata();
  assert.equal(meta.ok, true);
  assert.equal(meta.schema, PAPER_PROTOCOL_SCHEMA);
  assert.deepEqual(meta.experiments.map(e => e.id), [...PAPER_EXPERIMENT_IDS]);
  assert.match(meta.defaultConfigHash, /^[0-9a-f]{16}$/);
  assertAllFiniteAndNoNegZero(meta, 'paperProtocolMeta');

  // Verify EASE config hash determinism
  const hA = computeEaseConfigHash({ b: 2, a: [1, -0] });
  const hB = computeEaseConfigHash({ a: [1, 0], b: 2 });
  assert.equal(hA, hB);
  assert.match(hA, /^[0-9a-f]{16}$/);

  // Validation hostile cases
  assert.equal(validatePaperProtocolSpec([]).ok, false);
  assert.equal(validatePaperProtocolSpec({ weeks: 1 }).ok, false);
  assert.equal(validatePaperProtocolSpec({ weeks: 99 }).ok, false);
  assert.equal(validatePaperProtocolSpec({ weeks: true }).ok, false);
  assert.equal(validatePaperProtocolSpec({ seeds: [1, 2, 3, 4, 5, 6] }).ok, false);
  assert.equal(validatePaperProtocolSpec({ seeds: [NaN] }).ok, false);
  assert.equal(validatePaperProtocolSpec({ seeds: [true] }).ok, false);
  assert.equal(validatePaperProtocolSpec({ experiments: ['E99_fake'] }).ok, false);
  assert.equal(validatePaperProtocolSpec({ experiments: ['E1_seoul_mobility_climate', 'E1_seoul_mobility_climate'] }).ok, false);
  assert.equal(validatePaperProtocolSpec(JSON.parse('{"__proto__":{"p":1}}')).ok, false);
  assert.equal(validatePaperProtocolSpec({ extraField: 1 }).ok, false);

  // Run multi-seed CRN protocol (2 seeds, 6 weeks for fast unit test) and verify liveMutated: false
  const engine = new MacroEngine({ seed: 2026 });
  engine.stepWeek(2);
  const ckptBefore = JSON.stringify({ ...engine.exportCheckpoint(), savedUtcMs: 0 });
  const p1 = runPaperProtocol(engine, { seeds: [2026, 2027], weeks: 6 });
  const p2 = runPaperProtocol(engine, { seeds: [2026, 2027], weeks: 6 });
  const ckptAfter = JSON.stringify({ ...engine.exportCheckpoint(), savedUtcMs: 0 });

  assert.equal(p1.ok, true);
  assert.equal(p1.liveMutated, false);
  assert.equal(p1.matchedRng, true);
  assert.equal(p1.estimated, true);
  assert.equal(ckptBefore, ckptAfter, 'MacroEngine checkpoint must be byte-identical after runPaperProtocol');
  assert.equal(p1.configHash, p2.configHash);
  assert.deepEqual({ ...p1, durationMs: 0 }, { ...p2, durationMs: 0 });
  assert.equal(p1.allDirectionalChecksPassed, true);
  const e3 = p1.experiments.E3_national_regional_balance;
  assert.equal(e3.packageGapCheck.mean, e3.metrics.nonCapitalMinusCapitalSatGap.mean);
  assert.equal(e3.packageGapCheck.passed, e3.packageGapCheck.mean > 0);
  assert.ok(e3.directional.checks.some(c => c.metric === 'transportSatGap' && c.passed));
  // Recompute the additional contrast independently of the paper runner.
  const gaps = [2026, 2027].map(seed => {
    const policy = share => ({ policy: {
      nation: { balance: 0.95, share }, seoul: { housing: 1, wfh: 0.15 },
    } });
    const result = engine.runExperiment({
      weeks: 6, seed, control: policy({ health: 0.06 }), treatment: policy({ health: 0.06, soc: 0.16 }),
    });
    return result.subgroups.regionTier.gapNonCapitalMinusCapital.satDelta;
  });
  assert.equal(e3.metrics.transportSatGap.mean, Number(((gaps[0] + gaps[1]) / 2).toFixed(3)));

  assert.equal(Object.keys(p1.experiments).length, 4);
  assert.equal(p1.spilloverMatrix.length, 32); // 8 branches x 4 experiments
  for (const row of p1.spilloverMatrix) {
    assert.ok(row.ci95Low <= row.mean + 1e-9 && row.mean <= row.ci95High + 1e-9);
  }
  assertAllFiniteAndNoNegZero(p1, 'paperProtocolRun');

  // Live MacroService HTTP /paper-protocol and /paper-experiments
  const handle = await serveMacro(engine, { port: 0, host: '127.0.0.1' });
  try {
    const base = `http://127.0.0.1:${handle.port}`;
    const ckBeforeHttp = JSON.stringify({ ...engine.exportCheckpoint(), savedUtcMs: 0 });

    const rGet1 = await fetch(`${base}/paper-protocol`);
    assert.equal(rGet1.status, 200);
    const jGet1 = await rGet1.json();
    assert.equal(jGet1.ok, true);
    assert.equal(jGet1.experiments.length, 4);
    assert.equal(jGet1.lastRunSummary, null);

    // Hostile POST -> 400
    const rBad = await fetch(`${base}/paper-experiments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ weeks: 999 }),
    });
    assert.equal(rBad.status, 400);

    // Valid POST -> 200
    const rPost = await fetch(`${base}/paper-experiments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ experiments: ['E1_seoul_mobility_climate'], seeds: [2026], weeks: 4 }),
    });
    assert.equal(rPost.status, 200);
    const jPost = await rPost.json();
    assert.equal(jPost.ok, true);
    assert.equal(jPost.liveMutated, false);
    assert.equal(jPost.spilloverMatrix.length, 8);
    assertAllFiniteAndNoNegZero(jPost, 'httpPaperPost');

    // GET /paper-protocol now reflects closure-cached lastRunSummary without mutating engine checkpoint!
    const rGet2 = await fetch(`${base}/paper-protocol`);
    assert.equal(rGet2.status, 200);
    const jGet2 = await rGet2.json();
    assert.ok(jGet2.lastRunSummary && jGet2.lastRunSummary.configHash === jPost.configHash);
    const ckAfterHttp = JSON.stringify({ ...engine.exportCheckpoint(), savedUtcMs: 0 });
    assert.equal(ckBeforeHttp, ckAfterHttp);
  } finally {
    await handle.close();
  }
}

// =========================================================================
// Section 3: scripts/bench-social-world-model.mjs --json
// =========================================================================
{
  const outA = execFileSync(
    process.execPath,
    ['scripts/bench-social-world-model.mjs', '--seeds', '2026,2027', '--sample', '48', '--waves', '4', '--json'],
    { encoding: 'utf8', timeout: 30000 },
  );
  const outB = execFileSync(
    process.execPath,
    ['scripts/bench-social-world-model.mjs', '--seeds', '2026,2027', '--sample', '48', '--waves', '4', '--json'],
    { encoding: 'utf8', timeout: 30000 },
  );
  assert.ok(!BANNED_PUNCT_RE.test(outA));
  const jA = JSON.parse(outA);
  const jB = JSON.parse(outB);
  assert.equal(jA.ok, true);
  assert.equal(jA.estimated, true);
  assert.equal(jA.allGatesPassed, true);
  assert.match(jA.manifest.configHash, /^[0-9a-f]{16}$/);
  assert.equal(jA.manifest.configHash, jB.manifest.configHash);
  assert.equal(jA.pillars.pillarA_personaGrounding4Tier.tiers.length, 4);
  assert.equal(jA.pillars.pillarB_distributionFirst.gatePassed, true);
  assert.equal(jA.pillars.pillarC_ppiAndTemporalDrift.validationFractions.length, 3);
  assert.equal(jA.pillars.pillarC_ppiAndTemporalDrift.temporalDrift2024to2025.length, 2);
  assert.equal(jA.pillars.pillarD_decisionStudioDynamicRct.gatePassed, true);
  assertAllFiniteAndNoNegZero(jA, 'benchSwmJson');

  // Hostile CLI flag must fail cleanly (never swallow --json)
  let badCliFailed = false;
  try {
    execFileSync(process.execPath, ['scripts/bench-social-world-model.mjs', '--waves', '--json'], { stdio: 'pipe' });
  } catch {
    badCliFailed = true;
  }
  assert.equal(badCliFailed, true, 'Hostile CLI --waves --json must fail cleanly');
}

// =========================================================================
// Section 4: scripts/export-paper-artifacts.mjs (Temp Dir Export & Determinism)
// =========================================================================
{
  // CSV formula neutralization & RFC-4180 quoting check
  const csvSample = toCsv(['id', 'note', 'val'], [{ id: 'x1', note: '=SUM(A1:A2), "hi"', val: -0 }]);
  assert.ok(csvSample.includes("'=SUM(A1:A2)"));
  assert.ok(!csvSample.includes('-0'));
  assert.ok(!BANNED_PUNCT_RE.test(csvSample));

  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-paper-artifacts-test-'));
  const dirA = path.join(tmpBase, 'runA');
  const dirB = path.join(tmpBase, 'runB');
  try {
    const stdA = execFileSync(
      process.execPath,
      [
        'scripts/export-paper-artifacts.mjs',
        '--out', dirA,
        '--seeds', '2026',
        '--weeks', '4',
        '--ablation-minds', '24',
        '--ablation-weeks', '6',
        '--json',
      ],
      { encoding: 'utf8', timeout: 60000 },
    );
    const stdB = execFileSync(
      process.execPath,
      [
        'scripts/export-paper-artifacts.mjs',
        '--out', dirB,
        '--seeds', '2026',
        '--weeks', '4',
        '--ablation-minds', '24',
        '--ablation-weeks', '6',
        '--json',
      ],
      { encoding: 'utf8', timeout: 60000 },
    );
    const sA = JSON.parse(stdA);
    const sB = JSON.parse(stdB);
    assert.equal(sA.ok, true);
    assert.equal(sA.estimated, true);
    assert.equal(sA.liveMutated, false);
    assert.equal(sA.clientImpact.bootJsDeltaBytes, 0);
    assert.equal(sA.clientImpact.totalJsDeltaBytes, 0);
    assert.match(sA.configHash, /^[0-9a-f]{16}$/);
    assert.equal(sA.configHash, sB.configHash);
    assertAllFiniteAndNoNegZero(sA, 'exportPaperSummary');

    const expectedFiles = [
      'summary.json',
      'provenance-manifest.json',
      'table1_persona_grounding_4tier.csv',
      'table2_ppi_horserace_drift.csv',
      'table3_ease_ablations.csv',
      'table4_city_national_spillovers.csv',
    ];
    for (const fname of expectedFiles) {
      const fA = path.join(dirA, fname);
      const fB = path.join(dirB, fname);
      assert.ok(fs.existsSync(fA), `Missing exported file ${fname}`);
      const txtA = fs.readFileSync(fA, 'utf8');
      const txtB = fs.readFileSync(fB, 'utf8');
      assert.ok(!BANNED_PUNCT_RE.test(txtA), `${fname} contains banned punctuation`);
      if (fname.endsWith('.csv')) {
        assert.equal(txtA, txtB, `${fname} must be byte-deterministic across repeated runs`);
        const rows = parseCsvStrict(txtA);
        assert.ok(rows.length >= 2, `${fname} must have header and >= 1 data row`);
        const cols = rows[0].length;
        for (let r = 0; r < rows.length; r++) {
          assert.equal(rows[r].length, cols, `${fname} row ${r} column count mismatch`);
          for (const cell of rows[r]) {
            assert.ok(cell !== 'NaN' && cell !== 'Infinity' && cell !== '-Infinity' && cell !== 'undefined' && cell !== '-0', `${fname} has invalid cell '${cell}'`);
          }
        }
      }
    }

    const prov = JSON.parse(fs.readFileSync(path.join(dirA, 'provenance-manifest.json'), 'utf8'));
    assert.equal(prov.measured, true);
    assert.ok(prov.measuredDatasets.length >= 6);
    for (const ds of prov.measuredDatasets) assert.equal(ds.measured, true);
    for (const syn of prov.syntheticAndEstimatedArtifacts) {
      assert.equal(syn.measured, false);
      assert.equal(syn.estimated, true);
    }

    // Unsafe --out path must fail cleanly
    let badOutFailed = false;
    try {
      execFileSync(process.execPath, ['scripts/export-paper-artifacts.mjs', '--out', '/', '--json'], { stdio: 'pipe' });
    } catch {
      badOutFailed = true;
    }
    assert.equal(badOutFailed, true, '--out / must be rejected cleanly');
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
}

// =========================================================================
// Section 5: Wave 3 Iteration 2 Regression Hardening (Items 1-7)
// =========================================================================
{
  // 5a. Item 1: Counterfactual sensitivity on Distortion #4 (socialDesirabilityBias) & Distortion #1/#2 (flat clones)
  const tmpPert = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-ta-pert-'));
  try {
    const rawDisk = JSON.parse(fs.readFileSync('research/seoulsim/data/kr-deep-personas.json', 'utf8'));
    const rawCorpus = {
      ...decodeCompactCorpus(rawDisk, { includeInterview: false }),
      schema: SCHEMA_V1,
      version: 1,
    };
    const baseAudit = runTwinDistortionAudit(null, { seed: 2026 });
    assert.equal(baseAudit.ok, true);
    assert.equal(baseAudit.status, 'ok');

    // Perturb socialDesirabilityBias = 0.85 across all 360 personas -> must substantially raise Tier 4 absDesirabilityGap
    const sdbCorpus = structuredClone(rawCorpus);
    for (const p of sdbCorpus.personas) {
      p.boundedRationality.socialDesirabilityBias = 0.85;
    }
    const sdbPath = path.join(tmpPert, 'sdb.json');
    fs.writeFileSync(sdbPath, JSON.stringify(sdbCorpus));
    const sdbAudit = runTwinDistortionAudit(null, { seed: 2026, personaCorpusPath: sdbPath });
    assert.equal(sdbAudit.ok, true);
    assert.ok(
      sdbAudit.socialDesirabilitySkew.absDesirabilityGap - baseAudit.socialDesirabilitySkew.absDesirabilityGap >= 0.15,
      `Expected Tier 4 absDesirabilityGap to rise >= +0.15 (got ${baseAudit.socialDesirabilitySkew.absDesirabilityGap} -> ${sdbAudit.socialDesirabilitySkew.absDesirabilityGap})`,
    );
    assert.notEqual(sdbAudit.status, 'ok');

    // Collapse all 360 personas to identical clones -> sdRatio < 0.75, withinCellSdRatio < 0.65, status === 'alert'
    const flatCorpus = structuredClone(rawCorpus);
    for (const p of flatCorpus.personas) {
      p.age = 40;
      p.ageBand = '40-49';
      p.sex = '남성';
      p.sido = '서울';
      p.gu = '강남구';
      p.incomeTier = 'mid';
      p.incManKrw = 400;
      p.housingTenure = 'wolse';
      p.dsrRatio = 0.25;
      p.workH = 8;
      p.commH = 0.7;
      p.employed = true;
      p.psyche = {
        b5: { O: 0, C: 0, E: 0, A: 0, N: 0 },
        jeong: 55,
        nunchi: 55,
        lifeSat: 6.4,
        lonely: false,
        stress: false,
        iso: false,
        trust: true,
        stressSource: 'none',
      };
      p.digitalAdoption = { genAi2024: false, genAi2025: false, shortForm2024: true, shortForm2025: true };
      p.boundedRationality = {
        lossAversionLambda: 1.5,
        statusQuoBias: 0.25,
        decoySensitivity: 0.15,
        presentBiasBeta: 0.90,
        socialDesirabilityBias: 0.35,
      };
      p.behavioralHistory = [];
    }
    const flatPath = path.join(tmpPert, 'flat.json');
    fs.writeFileSync(flatPath, JSON.stringify(flatCorpus));
    const flatAudit = runTwinDistortionAudit(null, { seed: 2026, personaCorpusPath: flatPath });
    assert.equal(flatAudit.ok, true);
    assert.ok(flatAudit.individuation.sdRatio < 0.75, `Expected flat sdRatio < 0.75, got ${flatAudit.individuation.sdRatio}`);
    assert.ok(flatAudit.antiStereotyping.withinCellSdRatio < 0.65, `Expected flat withinCellSdRatio < 0.65, got ${flatAudit.antiStereotyping.withinCellSdRatio}`);
    assert.equal(flatAudit.status, 'alert');
  } finally {
    fs.rmSync(tmpPert, { recursive: true, force: true });
  }

  // 5b. Item 3: computeCronbachAlpha ragged row skip, hostile Proxy liveMinds, non-string path opts
  const rag = computeCronbachAlpha([[1, 2, 3], [2, 3], [3, 4, 5], [4, 5, 6]]);
  assert.equal(rag.k, 3);
  assert.equal(rag.n, 3);
  assert.equal(rag.alpha, 1);

  const hostileContainer = new Proxy({}, { ownKeys() { throw new Error('mind-ownKeys'); } });
  const hostileEntry = new Proxy({}, { get() { throw new Error('mind-boom-id'); } });
  const rProxy1 = runTwinDistortionAudit(hostileContainer, { source: 'live_minds', maxSample: 24 });
  assert.equal(rProxy1.ok, true);
  const rProxy2 = runTwinDistortionAudit([hostileEntry], { source: 'live_minds', maxSample: 24 });
  assert.equal(rProxy2.ok, true);

  assert.equal(runTwinDistortionAudit(null, { personaCorpusPath: 12345 }).ok, false);
  assert.equal(runTwinDistortionAudit(null, { benchmarkCellsPath: 999 }).ok, false);

  // 5c. Item 4: MindService.prototype.runTwinAudit Proxy & TOCTOU single-read safety
  const msProxy = new MindService({ brain: 'rule' });
  const rMsOwn = msProxy.runTwinAudit(new Proxy({}, { ownKeys() { throw new Error('ms-ownKeys-boom'); } }));
  assert.equal(rMsOwn.ok, false);
  assert.equal(rMsOwn.error, 'bad_request');
  const rMsGet = msProxy.runTwinAudit(new Proxy({ seed: 2026 }, { get() { throw new Error('boom-get-seed'); } }));
  assert.equal(rMsGet.ok, false);
  assert.equal(rMsGet.error, 'bad_request');
  let getterCalls = 0;
  const toctouOpts = {};
  Object.defineProperty(toctouOpts, 'source', {
    enumerable: true,
    get() {
      getterCalls += 1;
      if (getterCalls > 1) throw new Error('toctou-second-read-boom');
      return 'deep_personas';
    },
  });
  const rMsToctou = msProxy.runTwinAudit(toctouOpts);
  assert.equal(rMsToctou.ok, true);
  assert.equal(getterCalls, 1);

  // 5d. Item 5: paper-protocol.mjs surrogate-safe scrubText, Proxy-safe metadata, duplicate seeds rejection
  const lonSurrKey = 'a'.repeat(180) + '\uD83D\uDE00'.repeat(10);
  const engSurr = new MacroEngine({ seed: 2026 });
  const rSurr = runPaperProtocol(engSurr, { [lonSurrKey]: 1 });
  assert.equal(rSurr.ok, false);
  assert.equal(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(rSurr.detail), false);

  const metaProxy = getPaperProtocolMetadata(new Proxy({}, { get() { throw new Error('boom-lastSummary'); } }));
  assert.equal(metaProxy.ok, true);
  assert.equal(metaProxy.lastRunSummary, null);

  assert.equal(validatePaperProtocolSpec({ seeds: [2026, 2026] }).ok, false);

  // 5e. Item 6: macro-service.mjs clean HTTP 413 on oversized POST /paper-experiments (no ECONNRESET)
  const h413 = await serveMacro(engSurr, { port: 0, host: '127.0.0.1' });
  try {
    const bigBody = JSON.stringify({ pad: 'x'.repeat(1024 * 1024 + 4096) });
    const r413 = await fetch(`http://127.0.0.1:${h413.port}/paper-experiments`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: bigBody,
    });
    assert.equal(r413.status, 413);
    const j413 = await r413.json();
    assert.equal(j413.ok, false);
  } finally {
    await h413.close();
  }

  // 5f. Item 7: export-paper-artifacts repeated banned-punct outDir rejection, C1/BOM rejection, CSV leading-space formula guard
  const badOutDirs = [
    path.join(os.tmpdir(), 'long_prefix_bad\u2014dir'),
    path.join(os.tmpdir(), 'a\u2014b'),
    path.join(os.tmpdir(), 'c1\u0085dir'),
    path.join(os.tmpdir(), 'bom\ufeffdir'),
  ];
  for (const badDir of badOutDirs) {
    let rejected = false;
    try {
      await exportPaperArtifacts({ outDir: badDir, seeds: [2026], weeks: 4, ablationMinds: 16, ablationWeeks: 6 });
    } catch {
      rejected = true;
    }
    assert.equal(rejected, true, `Expected exportPaperArtifacts to reject ${JSON.stringify(badDir)}`);
  }
  const csvFormulaLead = toCsv(['f', 'n'], [{ f: ' =1+1', n: ' -42.5' }]);
  assert.ok(csvFormulaLead.includes("' =1+1"), `Expected leading-space formula neutralization, got ${csvFormulaLead}`);
  assert.ok(!csvFormulaLead.includes("' -42.5"), `Plain negative number should not be quote-prefixed: ${csvFormulaLead}`);
}

console.log('twin-audit-swm ok: 5-distortion + psychometric audit, paper protocol E1..E4, bench:swm, and paper:artifacts verified');
