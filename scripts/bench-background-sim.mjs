#!/usr/bin/env node
// Reproducible Multi-Week Background Simulation Calibration & Policy Benchmark.
// Compares from an identical drifted initial state:
//   Arm A: Uncalibrated (macro calibration disabled, no citizen-mind calibration)
//   Arm B: Korean-Stats Kalman-Calibrated (macro Kalman assimilation + Simile/contact nudges)
//   Arm C: Balanced Regional Policy Counterfactual via twin-forking experiment-runner
//
// Zero external npm dependencies (pure Node 22 ESM).
// Measured Korean public statistics (measured: true) and simulated benchmark trajectories
// (estimated: true) are strictly separated in all outputs.
//
// Usage:
//   node scripts/bench-background-sim.mjs --weeks 24 --minds 120 --seed 2026 --json

import { pathToFileURL } from 'node:url';
import * as econ from '../public/economy/econ-core.js';
import { MacroEngine, loadDefaultMacroData } from '../research/seoulsim/macro-service.mjs';
import { loadKoreanAnchors } from '../research/seoulsim/korean-calibrator.mjs';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import { TOPIC_IDS, SON_2025_CONTACT_TARGETS } from '../research/seoulsim/society/social-loop.mjs';
import { stepCitizenCognitionSync } from '../research/seoulsim/society/cognitive-controller.mjs';

export const BENCHMARK_DISCLAIMER =
  'Benchmark outputs are synthetic simulation model estimates (estimated: true) measured on a reproducible drifted test scenario, not real-world censuses or economic forecasts.';

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function finiteNum(val, fallback) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function r2(v) {
  return cleanZero(Math.round(v * 100) / 100);
}

function r3(v) {
  return cleanZero(Math.round(v * 1000) / 1000);
}

function r4(v) {
  return cleanZero(Math.round(v * 10000) / 10000);
}

function pctReduction(baseVal, improvedVal) {
  if (!Number.isFinite(baseVal) || Math.abs(baseVal) < 1e-9) return 0;
  return r2(((baseVal - improvedVal) / baseVal) * 100);
}

function latencyStats(samples) {
  if (!Array.isArray(samples) || !samples.length) {
    return { p50: 0, p95: 0, max: 0, mean: 0 };
  }
  const sorted = samples.slice().sort((a, b) => a - b);
  const pick = q => sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))];
  const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  return {
    p50: r3(pick(0.5)),
    p95: r3(pick(0.95)),
    max: r3(sorted[sorted.length - 1]),
    mean: r3(mean),
  };
}

function injectIdenticalMacroDrift(engine) {
  for (const st of [engine.seoulEconState, engine.natEconState]) {
    st.pie = st.pie + 3.2;
    st.agg = Math.max(-0.14, st.agg - 0.055);
    for (let i = 0; i < st.p.length; i++) {
      st.p[i] = st.p[i] * 1.032;
    }
  }
}

function buildDriftedMindService(mindCount, seed) {
  const ms = new MindService({ hot: Math.max(mindCount + 16, 256) });
  const ids = [];
  for (let i = 0; i < mindCount; i++) {
    const id = `bench_${seed}_${i}`;
    ids.push(id);
    ms.mind(id);
  }
  // Inject identical synthetic variance compression + baseline bias + contact drift
  const minds = [...ms.hot.values()];
  for (const topic of TOPIC_IDS) {
    const vals = minds.map(m => Number(m.opinions?.[topic] ?? 0));
    const mean = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
    for (const m of minds) {
      const cur = Number(m.opinions?.[topic] ?? 0);
      m.opinions[topic] = r4(mean + 0.55 * (cur - mean));
    }
  }
  ms.calibration.lifeSatBias = -0.85;
  ms.calibration.lonelyBias = 0.14;
  ms.calibration.stressBias = 0.14;
  ms.calibration.contactScale = 1.38;
  ms.calibration.contactLayerScales = {
    household: 1.25,
    work: 0.72,
    school: 1.35,
    community: 0.78,
    transit: 1.40,
  };
  for (const m of minds) {
    if (m.psyche) ms._applyPsycheCalibration(m.psyche);
  }
  return { ms, ids };
}

export function runBenchmark(opts = {}) {
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
  const weeks = Math.max(4, Math.min(104, Math.floor(finiteNum(Object.hasOwn(o, 'weeks') ? o.weeks : undefined, 24))));
  const mindCount = Math.max(16, Math.min(1000, Math.floor(finiteNum(Object.hasOwn(o, 'minds') ? o.minds : undefined, 120))));
  const seedRaw = finiteNum(Object.hasOwn(o, 'seed') ? o.seed : undefined, 2026);
  const seed = Number.isSafeInteger(seedRaw) ? cleanZero(seedRaw) : 2026;

  const tStart = performance.now();
  const sharedData = loadDefaultMacroData();
  const anchors = loadKoreanAnchors();

  const cpiTarget = 0.5 * anchors.economy.bokInflationTargetPct + 0.5 * anchors.economy.cpiYoYPct;
  const unempTarget = anchors.economy.unemploymentRatePct;

  // --- Arm A (Uncalibrated) vs Arm B (Korean-Stats Kalman-Calibrated) ---
  const macroUncal = new MacroEngine({
    seed,
    data: sharedData,
    anchors,
    calibration: { enabled: false, autoEveryWeeks: 0 },
  });
  const macroCal = new MacroEngine({
    seed,
    data: sharedData,
    anchors,
    calibration: { enabled: true, autoEveryWeeks: 4 },
  });
  injectIdenticalMacroDrift(macroUncal);
  injectIdenticalMacroDrift(macroCal);

  const { ms: mindUncal } = buildDriftedMindService(mindCount, seed);
  const { ms: mindCal } = buildDriftedMindService(mindCount, seed);

  const macroTickSamples = [];
  const socialTickSamples = [];

  let uncalCpiAbsSum = 0;
  let calCpiAbsSum = 0;
  let uncalUnempAbsSum = 0;
  let calUnempAbsSum = 0;
  const heatBriefWeek = Math.max(2, Math.floor(weeks / 2));

  for (let w = 1; w <= weeks; w++) {
    const tm0 = performance.now();
    macroUncal.stepWeek(1);
    const tm1 = performance.now();
    macroCal.stepWeek(1);
    const tm2 = performance.now();
    macroTickSamples.push(tm1 - tm0, tm2 - tm1);

    const uNat = econ.indicators(macroUncal.natEcon, macroUncal.natEconState);
    const cNat = econ.indicators(macroCal.natEcon, macroCal.natEconState);
    uncalCpiAbsSum += Math.abs(uNat.cpiYoY - cpiTarget);
    calCpiAbsSum += Math.abs(cNat.cpiYoY - cpiTarget);
    uncalUnempAbsSum += Math.abs(uNat.unemployment - unempTarget);
    calUnempAbsSum += Math.abs(cNat.unemployment - unempTarget);

    const briefU = { ...macroUncal.getDirectives().worldBrief };
    const briefC = { ...macroCal.getDirectives().worldBrief };
    if (w === heatBriefWeek) {
      briefU.weather = 'heatwave';
      briefU.heatwave = true;
      briefC.weather = 'heatwave';
      briefC.heatwave = true;
    }
    mindUncal.applyWorldBrief(briefU);
    mindCal.applyWorldBrief(briefC);

    const ts0 = performance.now();
    mindUncal.socialTick(w * 24, { maxPairs: Math.min(64, Math.floor(mindCount / 2)), seed: seed + w });
    const ts1 = performance.now();
    mindCal.socialTick(w * 24, { maxPairs: Math.min(64, Math.floor(mindCount / 2)), seed: seed + w });
    const ts2 = performance.now();
    socialTickSamples.push(ts1 - ts0, ts2 - ts1);

    // Synchronous PIANO cognitive controller step across promoted citizens (zero async overhead).
    for (const m of mindCal.hot.values()) {
      stepCitizenCognitionSync(m, mindCal.worldBrief, w * 24, {}, { reflectionEnabled: true });
    }

    if (w % 2 === 0) {
      mindCal.applyCalibration({
        gainK: 0.40,
        varianceFloor: 0.45,
        opinionTopicFloor: 0.18,
        targets: {
          meanLifeSat: anchors.psycheAndSocial.meanLifeSatisfaction10,
          lonelyRate: anchors.psycheAndSocial.lonelinessRate,
          stressRate: anchors.psycheAndSocial.stressPerceptionRate,
          dailyContactsMean: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
          contactsByLayer: SON_2025_CONTACT_TARGETS.layerTargets,
        },
      });
    }
  }

  const uNatFinal = econ.indicators(macroUncal.natEcon, macroUncal.natEconState);
  const cNatFinal = econ.indicators(macroCal.natEcon, macroCal.natEconState);
  const uncalCpiMae = r3(uncalCpiAbsSum / weeks);
  const calCpiMae = r3(calCpiAbsSum / weeks);
  const uncalUnempMae = r3(uncalUnempAbsSum / weeks);
  const calUnempMae = r3(calUnempAbsSum / weeks);
  const uncalFinalCpiErr = r3(Math.abs(uNatFinal.cpiYoY - cpiTarget));
  const calFinalCpiErr = r3(Math.abs(cNatFinal.cpiYoY - cpiTarget));
  const uncalFinalUnempErr = r3(Math.abs(uNatFinal.unemployment - unempTarget));
  const calFinalUnempErr = r3(Math.abs(cNatFinal.unemployment - unempTarget));

  const panelUncal = mindUncal.runPanelSurvey({ maxSample: mindCount, seed });
  const panelCal = mindCal.runPanelSurvey({ maxSample: mindCount, seed });
  const sentUncal = mindUncal.sentiment();
  const sentCal = mindCal.sentiment();
  const cogUncal = mindUncal.cognitionSummary();
  const cogCal = mindCal.cognitionSummary();

  const uLifeSatErr = r3(Math.abs(panelUncal.weighted.meanLifeSat - anchors.psycheAndSocial.meanLifeSatisfaction10));
  const cLifeSatErr = r3(Math.abs(panelCal.weighted.meanLifeSat - anchors.psycheAndSocial.meanLifeSatisfaction10));
  const uLonelyErr = r4(Math.abs(sentUncal.lonelyRate - anchors.psycheAndSocial.lonelinessRate));
  const cLonelyErr = r4(Math.abs(sentCal.lonelyRate - anchors.psycheAndSocial.lonelinessRate));
  const uStressErr = r4(Math.abs(sentUncal.stressRate - anchors.psycheAndSocial.stressPerceptionRate));
  const cStressErr = r4(Math.abs(sentCal.stressRate - anchors.psycheAndSocial.stressPerceptionRate));
  const uContactsErr = r3(Math.abs(sentUncal.contacts.totalPerDay - SON_2025_CONTACT_TARGETS.measuredTotalPerDay));
  const cContactsErr = r3(Math.abs(sentCal.contacts.totalPerDay - SON_2025_CONTACT_TARGETS.measuredTotalPerDay));

  // --- Arm C: Balanced Regional Policy Counterfactual + Wave 2 Social Problems & Pareto Policy Advisor ---
  const liveForCounterfactual = new MacroEngine({
    seed,
    data: sharedData,
    anchors,
    calibration: { enabled: false, autoEveryWeeks: 0 },
  });
  const exp = liveForCounterfactual.runExperiment({
    name: 'Balanced Regional Policy Counterfactual',
    weeks,
    seed,
    calibrationMode: 'off',
    includeTrajectory: false,
    includeSectors: false,
    control: {},
    treatment: {
      policy: {
        nation: {
          balance: 0.85,
          local: 0.06,
          share: {
            soc: 0.08,
            health: 0.08,
            welfare: 0.34,
            industry: 0.14,
          },
        },
        seoul: {
          housing: 1,
          wfh: 0.25,
        },
      },
    },
  });

  const advisorWeeks = Math.max(4, Math.min(12, weeks));
  const advisor = liveForCounterfactual.advisePolicies({
    objective: 'balanced',
    weeks: advisorWeeks,
    seed,
  });
  const socialBaseline = liveForCounterfactual.getSocialProblemsSnapshot().measuredBaseline;

  const mem = process.memoryUsage();
  const totalDurationMs = r2(performance.now() - tStart);

  return {
    ok: true,
    config: { weeks, minds: mindCount, seed },
    measuredReferences: {
      cpiYoYPct: {
        value: anchors.economy.cpiYoYPct,
        agency: 'Statistics Korea',
        period: '2026-11',
        source: 'research/seoulsim/data/kr-calibration-anchors.json',
        measured: true,
      },
      bokInflationTargetPct: {
        value: anchors.economy.bokInflationTargetPct,
        agency: 'Bank of Korea',
        period: 'medium-term',
        source: 'research/seoulsim/data/kr-calibration-anchors.json',
        measured: true,
      },
      unemploymentAnchorPct: {
        value: anchors.economy.unemploymentRatePct,
        agency: 'KO-OP economy baseline',
        period: '2026-baseline',
        source: 'research/seoulsim/data/economy-kr.json',
        measured: false,
      },
      meanLifeSatisfaction10: {
        value: anchors.psycheAndSocial.meanLifeSatisfaction10,
        agency: 'Statistics Korea',
        period: '2024',
        source: 'Quality of Life in Korea 2024 Report',
        measured: true,
      },
      lonelinessRate: {
        value: anchors.psycheAndSocial.lonelinessRate,
        agency: 'Statistics Korea',
        period: '2024',
        source: '2024 Korean Social Indicators',
        measured: true,
      },
      stressPerceptionRate: {
        value: anchors.psycheAndSocial.stressPerceptionRate,
        agency: 'Korea Disease Control and Prevention Agency',
        period: '2024',
        source: '2024 Korea National Health Statistics',
        measured: true,
      },
      dailyContactsMean: {
        value: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
        agency: 'Son et al. (2025) BMC Infectious Diseases 25',
        period: SON_2025_CONTACT_TARGETS.period,
        source: SON_2025_CONTACT_TARGETS.source,
        measured: true,
      },
      contactLayerBaseline: {
        byLayer: { ...SON_2025_CONTACT_TARGETS.layerTargets },
        agency: 'KO-OP SeoulSim calibrated baseline',
        period: '2026-baseline',
        source: SON_2025_CONTACT_TARGETS.layerTargetsSource,
        measured: false,
      },
      nationalTfr2024: liveForCounterfactual.demographyData.measuredBaseline.nationalTfr2024,
      seoulTfr2024: liveForCounterfactual.demographyData.measuredBaseline.seoulTfr2024,
      age65SharePct2024: liveForCounterfactual.demographyData.measuredBaseline.age65SharePct2024,
      sigunguExtinctionNov2026: liveForCounterfactual.demographyData.measuredBaseline.sigunguExtinctionNov2026,
      emsOhca2025: socialBaseline.emsOhca2025,
      seniorIsolation2023: socialBaseline.seniorIsolation,
      commuteSurvey2025: socialBaseline.commuteSurvey2025,
      semiBasementFlood2021: socialBaseline.semiBasementFlood,
    },
    macroComparison: {
      assimilationTargets: {
        cpiTargetPct: r2(cpiTarget),
        unemploymentTargetPct: r2(unempTarget),
      },
      uncalibrated: {
        meanCpiMae: uncalCpiMae,
        finalCpiYoY: r2(uNatFinal.cpiYoY),
        finalCpiAbsErr: uncalFinalCpiErr,
        meanUnempMae: uncalUnempMae,
        finalUnemployment: r2(uNatFinal.unemployment),
        finalUnempAbsErr: uncalFinalUnempErr,
        calibrationCycles: macroUncal.calibration.cycles,
      },
      calibrated: {
        meanCpiMae: calCpiMae,
        finalCpiYoY: r2(cNatFinal.cpiYoY),
        finalCpiAbsErr: calFinalCpiErr,
        meanUnempMae: calUnempMae,
        finalUnemployment: r2(cNatFinal.unemployment),
        finalUnempAbsErr: calFinalUnempErr,
        calibrationCycles: macroCal.calibration.cycles,
      },
      improvement: {
        cpiMaeReductionPct: pctReduction(uncalCpiMae, calCpiMae),
        unempMaeReductionPct: pctReduction(uncalUnempMae, calUnempMae),
        finalCpiErrReductionPct: pctReduction(uncalFinalCpiErr, calFinalCpiErr),
        finalUnempErrReductionPct: pctReduction(uncalFinalUnempErr, calFinalUnempErr),
      },
      estimated: true,
    },
    mindAndContactsComparison: {
      uncalibrated: {
        sdRatioVsRef: panelUncal.diversity.sdRatioVsRef,
        meanOpinionSd: panelUncal.diversity.meanOpinionSd,
        minOpinionSd: panelUncal.diversity.minOpinionSd,
        likertEntropyMean: panelUncal.diversity.likertEntropyMean,
        testRetestConsistency: panelUncal.diversity.testRetestConsistency,
        modeCollapseRisk: panelUncal.diversity.modeCollapseRisk,
        meanLifeSat: panelUncal.weighted.meanLifeSat,
        lifeSatAbsErr: uLifeSatErr,
        lonelyRate: sentUncal.lonelyRate,
        lonelyAbsErr: uLonelyErr,
        stressRate: sentUncal.stressRate,
        stressAbsErr: uStressErr,
        dailyContactsPerDay: sentUncal.contacts.totalPerDay,
        contactsAbsErr: uContactsErr,
        contactsByLayer: sentUncal.contacts.byLayer,
        tvdVsTargetShares: sentUncal.contacts.tvdVsTargetShares,
        calibrationCycles: mindUncal.calibration.cycles,
        cognition: {
          roleCounts: cogUncal.roles,
          roleShares: cogUncal.roleShares,
          replanCount: cogUncal.replanCountTotal,
          replanRate: cogUncal.replanRate,
          normSpreadCount: cogUncal.normSpreadCount,
          civicNorms: cogUncal.civicNorms,
        },
      },
      calibrated: {
        sdRatioVsRef: panelCal.diversity.sdRatioVsRef,
        meanOpinionSd: panelCal.diversity.meanOpinionSd,
        minOpinionSd: panelCal.diversity.minOpinionSd,
        likertEntropyMean: panelCal.diversity.likertEntropyMean,
        testRetestConsistency: panelCal.diversity.testRetestConsistency,
        modeCollapseRisk: panelCal.diversity.modeCollapseRisk,
        meanLifeSat: panelCal.weighted.meanLifeSat,
        lifeSatAbsErr: cLifeSatErr,
        lonelyRate: sentCal.lonelyRate,
        lonelyAbsErr: cLonelyErr,
        stressRate: sentCal.stressRate,
        stressAbsErr: cStressErr,
        dailyContactsPerDay: sentCal.contacts.totalPerDay,
        contactsAbsErr: cContactsErr,
        contactsByLayer: sentCal.contacts.byLayer,
        tvdVsTargetShares: sentCal.contacts.tvdVsTargetShares,
        calibrationCycles: mindCal.calibration.cycles,
        cognition: {
          roleCounts: cogCal.roles,
          roleShares: cogCal.roleShares,
          replanCount: cogCal.replanCountTotal,
          replanRate: cogCal.replanRate,
          normSpreadCount: cogCal.normSpreadCount,
          civicNorms: cogCal.civicNorms,
        },
      },
      improvement: {
        sdRatioGain: r4(panelCal.diversity.sdRatioVsRef - panelUncal.diversity.sdRatioVsRef),
        minOpinionSdGain: r4(panelCal.diversity.minOpinionSd - panelUncal.diversity.minOpinionSd),
        lifeSatErrReductionPct: pctReduction(uLifeSatErr, cLifeSatErr),
        lonelyErrReductionPct: pctReduction(uLonelyErr, cLonelyErr),
        stressErrReductionPct: pctReduction(uStressErr, cStressErr),
        contactsErrReductionPct: pctReduction(uContactsErr, cContactsErr),
        tvdReduction: r4(sentUncal.contacts.tvdVsTargetShares - sentCal.contacts.tvdVsTargetShares),
      },
      estimated: true,
    },
    cognitionSummary: {
      roleCounts: cogCal.roles,
      roleShares: cogCal.roleShares,
      replanCount: cogCal.replanCountTotal,
      replanRate: cogCal.replanRate,
      normSpreadCount: cogCal.normSpreadCount,
      civicNorms: cogCal.civicNorms,
      norms: cogCal.norms,
      estimated: true,
    },
    demographyCounterfactual: {
      experimentId: exp.experimentId,
      weeks: exp.weeks,
      control: exp.control.finalDemography,
      treatment: exp.treatment.finalDemography,
      ate: exp.ate.demography,
      governanceAte: {
        nationSatDelta: exp.ate.nation.sat,
        seoulSatDelta: exp.ate.seoul.sat,
        nonCapitalVsCapitalSatGap: exp.subgroups.regionTier.gapNonCapitalMinusCapital.satDelta,
      },
      estimated: true,
    },
    socialProblemsAndAdvisor: {
      socialProblemsCounterfactual: {
        experimentId: exp.experimentId,
        weeks: exp.weeks,
        control: exp.control.finalSocialProblems,
        treatment: exp.treatment.finalSocialProblems,
        ate: exp.ate.socialProblems,
        estimated: true,
      },
      policyAdvisor: {
        objective: advisor.objective,
        weeks: advisor.weeks,
        candidatesEvaluated: advisor.candidateCount,
        paretoFrontierCount: advisor.paretoCount,
        topPackageId: advisor.recommended?.id ?? null,
        topPackageNameKo: advisor.recommended?.nameKo ?? '',
        topPackageNameEn: advisor.recommended?.nameEn ?? '',
        paretoPackages: advisor.paretoFrontier.map(p => ({
          id: p.id,
          nameKo: p.nameKo,
          nameEn: p.nameEn,
          objectiveScore: p.objectiveScore,
          tradeOffs: p.tradeOffs,
        })),
        liveMutated: advisor.liveMutated,
        durationMs: advisor.durationMs,
        estimated: true,
      },
      estimated: true,
    },
    performance: {
      macroTickMs: latencyStats(macroTickSamples),
      socialTickMs: latencyStats(socialTickSamples),
      totalDurationMs,
      memory: {
        heapUsedMB: r2(mem.heapUsed / 1048576),
        heapTotalMB: r2(mem.heapTotal / 1048576),
        rssMB: r2(mem.rss / 1048576),
      },
    },
    estimated: true,
    disclaimer: BENCHMARK_DISCLAIMER,
  };
}

function parseCliArgs(argv) {
  const out = { weeks: 24, minds: 120, seed: 2026, json: false };
  const hasVal = i => argv[i + 1] !== undefined && !String(argv[i + 1]).startsWith('--');
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--weeks' && hasVal(i)) out.weeks = argv[++i];
    else if (a === '--minds' && hasVal(i)) out.minds = argv[++i];
    else if (a === '--seed' && hasVal(i)) out.seed = argv[++i];
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const args = parseCliArgs(process.argv.slice(2));
  const res = runBenchmark(args);
  if (args.json) {
    process.stdout.write(JSON.stringify(res, null, 2) + '\n');
  } else {
    const m = res.macroComparison;
    const s = res.mindAndContactsComparison;
    const c = res.cognitionSummary;
    const d = res.demographyCounterfactual;
    const sp = res.socialProblemsAndAdvisor.socialProblemsCounterfactual;
    const pa = res.socialProblemsAndAdvisor.policyAdvisor;
    const p = res.performance;
    console.log(`KO-OP Background Simulation Benchmark [Model Estimate] (weeks=${res.config.weeks}, minds=${res.config.minds}, seed=${res.config.seed})`);
    console.log(`Macro CPI MAE: uncal=${m.uncalibrated.meanCpiMae}pp -> cal=${m.calibrated.meanCpiMae}pp (${m.improvement.cpiMaeReductionPct}% reduction)`);
    console.log(`Macro Unemp MAE: uncal=${m.uncalibrated.meanUnempMae}pp -> cal=${m.calibrated.meanUnempMae}pp (${m.improvement.unempMaeReductionPct}% reduction)`);
    console.log(`Panel sdRatioVsRef: uncal=${s.uncalibrated.sdRatioVsRef} (minSD=${s.uncalibrated.minOpinionSd}, ${s.uncalibrated.modeCollapseRisk}) -> cal=${s.calibrated.sdRatioVsRef} (minSD=${s.calibrated.minOpinionSd}, ${s.calibrated.modeCollapseRisk})`);
    console.log(`PIANO Cognition: replans=${c.replanCount} (rate=${c.replanRate}), normSpreads=${c.normSpreadCount}, civicEngagement=${c.civicNorms.civicEngagement}, roles=${JSON.stringify(c.roleCounts)}`);
    console.log(`Daily Contacts (ref 4.81/day): uncal=${s.uncalibrated.dailyContactsPerDay} (TVD ${s.uncalibrated.tvdVsTargetShares}) -> cal=${s.calibrated.dailyContactsPerDay} (TVD ${s.calibrated.tvdVsTargetShares})`);
    console.log(`Demography Counterfactual (Balanced Policy ATE): TFR ${d.ate.nationalTfr}, youthRetention ${d.ate.youthRetentionIndex}, riskUnits ${d.ate.extinctionRiskUnits}, highRiskUnits ${d.ate.highRiskUnits}, nonCapRiskIdx ${d.ate.nonCapitalMeanRiskIndex}`);
    console.log(`7-Domain Social Problems ATE: vulnerabilityIdx ${sp.ate.vulnerabilityIndex}, emsSurv ${sp.ate.emsSurvivalPct}pp, isoSurveyEq ${sp.ate.isoSurveyEqRate}, commute ${sp.ate.commuteMeanMin}min`);
    console.log(`Pareto Policy Advisor (objective=${pa.objective}, ${pa.weeks}w, liveMutated=${pa.liveMutated}): evaluated=${pa.candidatesEvaluated}, paretoFrontier=${pa.paretoFrontierCount}, top=${pa.topPackageId}`);
    console.log(`Latency: macro p50=${p.macroTickMs.p50}ms p95=${p.macroTickMs.p95}ms, social p50=${p.socialTickMs.p50}ms p95=${p.socialTickMs.p95}ms, heap=${p.memory.heapUsedMB}MB rss=${p.memory.rssMB}MB`);
  }
}
