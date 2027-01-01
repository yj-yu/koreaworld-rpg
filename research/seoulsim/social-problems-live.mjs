// Live 7-Domain Seoul Social-Problems Engine for MacroEngine.
// Anchors weekly policy- and shock-coupled model estimates to real measured and baked
// Seoul 25-gu evidence in public/data/social/seoul-social.json and reuses Valenzuela et al. (1997)
// cardiac arrest survival from public/social/social-model.js (read-only import).
//
// Zero external npm dependencies (pure Node 22 ESM).
// Measured Korean official statistics (measured: true) and live simulated indicators
// (estimated: true) are strictly separated in all outputs.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emsSurvival, ASSUME, FACTS } from '../../public/social/social-model.js';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

export const SOCIAL_PROBLEMS_SCHEMA = 'koop-social-problems-live-v1';
export const SOCIAL_PROBLEMS_DISCLAIMER =
  'Live 7-domain Seoul social-problem indicators are policy- and shock-coupled model estimates anchored to static measured Korean public data, not real-time administrative counts or predictions.';

export const MEASURED_ISOLATION_SURVEY_REF = Object.freeze({
  age60PlusRate: 0.407,
  allAdultsWeightedRate: 0.335,
  period: '2023',
  agency: 'Statistics Korea',
  source: 'Quality of Life in Korea 2024 Report (Social Survey 2023, no one to turn to for help)',
  measured: true,
});

export const SEOUL_GU_NAMES = Object.freeze([
  '종로구', '중구', '용산구', '성동구', '광진구',
  '동대문구', '중랑구', '성북구', '강북구', '도봉구',
  '노원구', '은평구', '서대문구', '마포구', '양천구',
  '강서구', '구로구', '금천구', '영등포구', '동작구',
  '관악구', '서초구', '강남구', '송파구', '강동구',
]);

// Compact built-in fallback baselines (exact match to public/data/social/seoul-social.json)
// used only if public/data/social/seoul-social.json is absent or unreadable.
const FALLBACK_GU_ROWS = Object.freeze([
  // [emsArr, emsSurv, emsCases, heatVuln, heatUnc, lonelyAlone, lonelyIso, kidsTotal, kidsUnc, careKids, careCap, carePub, careEnr, careShort, commMin, commLong, floodExpo, floodWeak]
  [4.76, 0.101, 105.0, 8719, 1759, 8719, 6168, 9140, 8001, 2177, 3583, 1779, 2087, 278, 32.4, 3666, 29224, 3390],
  [4.32, 0.108, 98.0, 6911, 297, 6911, 4682, 7109, 2353, 2521, 4334, 1780, 2944, 115, 30.3, 1536, 13345, 1862],
  [4.90, 0.099, 102.1, 8248, 1040, 8248, 5821, 14243, 8422, 4797, 3835, 2058, 2709, 1363, 29.9, 1957, 18661, 2212],
  [4.55, 0.103, 131.9, 11320, 372, 11320, 7604, 22021, 5871, 8226, 5797, 4155, 3970, 1374, 30.5, 5127, 16607, 2251],
  [5.50, 0.088, 130.7, 13029, 1239, 13029, 9264, 21748, 6193, 6021, 5702, 3200, 3764, 745, 32.4, 12757, 19383, 2135],
  [4.54, 0.104, 144.2, 14714, 124, 14714, 10651, 21179, 13822, 9303, 7676, 4854, 5705, 1452, 33.8, 10032, 32401, 4360],
  [5.00, 0.097, 159.7, 17835, 495, 17835, 12856, 24349, 8670, 8137, 8019, 3791, 5649, 1180, 37.4, 20212, 43933, 7109],
  [4.90, 0.097, 182.1, 17958, 669, 17958, 12682, 31433, 10800, 9605, 6616, 3845, 5089, 1604, 34.6, 15234, 29850, 4417],
  [4.60, 0.097, 134.4, 14317, 297, 14317, 10478, 15927, 7481, 4146, 4762, 2458, 3083, 260, 38.2, 21154, 19378, 2977],
  [4.75, 0.098, 132.7, 14961, 149, 14961, 10726, 16249, 12063, 4994, 5525, 3010, 3699, 432, 42.5, 37378, 41877, 6511],
  [5.11, 0.096, 208.3, 21798, 619, 21798, 16447, 33539, 15556, 10437, 8452, 3927, 5719, 2372, 41.6, 56674, 40516, 6248],
  [5.81, 0.084, 194.0, 20535, 817, 20535, 14243, 33861, 13277, 9342, 8735, 4766, 5842, 1562, 38.5, 31310, 10993, 2027],
  [5.08, 0.095, 138.0, 14292, 718, 14292, 9859, 21550, 6762, 6872, 5820, 3319, 4157, 558, 33.0, 7877, 41756, 5776],
  [4.62, 0.100, 155.7, 14391, 297, 14391, 10280, 24622, 7728, 8408, 6994, 4032, 4888, 1245, 31.9, 12162, 14529, 1971],
  [4.95, 0.095, 155.9, 16175, 322, 16175, 11246, 33390, 24399, 8159, 7193, 3809, 5073, 1464, 34.9, 23408, 173, 25],
  [5.22, 0.093, 219.8, 22615, 2105, 22615, 15655, 42803, 10280, 12661, 11710, 5455, 8163, 2103, 37.5, 48649, 38224, 5788],
  [4.95, 0.096, 162.4, 17290, 446, 17290, 12187, 30121, 11543, 9458, 9650, 4606, 6586, 1590, 35.5, 26752, 28750, 4195],
  [5.30, 0.090, 86.1, 8248, 669, 8248, 5672, 11840, 7778, 3933, 5064, 2606, 3045, 180, 37.1, 13079, 4508, 599],
  [4.78, 0.102, 183.3, 15630, 421, 15630, 10775, 26207, 9685, 10398, 10298, 4786, 7550, 2217, 31.9, 14094, 57989, 7646],
  [5.11, 0.096, 150.2, 15580, 99, 15580, 11171, 25736, 6391, 8491, 7328, 4652, 5108, 571, 31.9, 8521, 55662, 7735],
  [5.09, 0.094, 175.7, 17785, 372, 17785, 12236, 22095, 5301, 6538, 6761, 3972, 4254, 644, 34.3, 18380, 38296, 4242],
  [5.48, 0.091, 200.4, 16695, 2205, 16695, 11543, 43942, 9660, 11418, 9809, 5983, 6607, 1592, 30.8, 9759, 71437, 11343],
  [5.71, 0.088, 296.6, 23284, 1139, 23284, 16324, 55683, 12385, 12506, 9634, 5423, 6667, 3873, 30.4, 19321, 38256, 5672],
  [5.84, 0.086, 290.3, 29526, 3072, 29526, 20460, 61727, 8546, 16863, 13406, 6581, 10104, 5368, 34.5, 47435, 22971, 3606],
  [4.83, 0.099, 236.5, 25959, 1858, 25959, 18206, 46147, 21203, 14005, 11799, 6505, 8907, 2213, 38.6, 40896, 6807, 1073],
]);

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return cleanZero(lo);
  return cleanZero(v < lo ? lo : v > hi ? hi : v);
}

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function finiteOr(v, fallback) {
  if (typeof v === 'number') return Number.isFinite(v) ? cleanZero(v) : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? cleanZero(n) : fallback;
  }
  return fallback;
}

function r1(v) {
  return cleanZero(Math.round(v * 10) / 10);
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

function r6(v) {
  return cleanZero(Math.round(v * 1000000) / 1000000);
}

function readJsonOptional(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Graceful fallback when optional JSON file is absent or unreadable.
  }
  return null;
}

function shockMatchesGu(shock, guName) {
  if (!shock || typeof shock !== 'object') return false;
  const rawRegion = typeof shock.region === 'string' ? shock.region : 'all';
  let r = rawRegion.trim().toLowerCase();
  if (!r || r === 'all' || r === '전국' || r === '서울' || r === 'seoul') return true;
  if (r.startsWith('서울/')) r = r.slice(3).trim();
  const target = typeof guName === 'string' ? guName.trim().toLowerCase() : '';
  return Boolean(r) && r === target;
}

function buildMeasuredBaseline(raw) {
  const emsFacts = raw?.ems?.facts || {};
  const heatFacts = raw?.heat?.facts || {};
  const lonelyFacts = raw?.lonely?.facts || {};
  const lonelyValid = raw?.lonely?.valid || {};
  const careBase = raw?.care?.base || {};
  const commValid = raw?.commute?.valid?.survey || {};
  const floodBase = raw?.flood?.base || {};
  const floodCheck = raw?.flood?.check || {};
  const stations119 = Array.isArray(raw?.ems?.stations) ? raw.ems.stations.length : 120;
  const clinicsMapped = Math.round(finiteOr(raw?.kids?.base?.clinics, 173));
  const simAlone = Math.max(1, Math.round(finiteOr(raw?.lonely?.base?.alone, 407817)));
  const simIso = Math.round(finiteOr(raw?.lonely?.base?.isolated, 287235));
  const simNoTieRef = r4(simIso / simAlone);

  return Object.freeze({
    emsOhca2025: Object.freeze({
      survivalRate: finiteOr(emsFacts.survival, FACTS.ohcaSurvival.v),
      survivalPct: r2(finiteOr(emsFacts.survival, FACTS.ohcaSurvival.v) * 100),
      bystanderCprRate: finiteOr(emsFacts.bystanderCpr, FACTS.bystanderCpr.v),
      bystanderCprPct: r2(finiteOr(emsFacts.bystanderCpr, FACTS.bystanderCpr.v) * 100),
      annualCasesSeoul2022: Math.round(finiteOr(emsFacts.cases, FACTS.seoulOhca.v)),
      stations119,
      agency: 'KDCA, NFA, Seoul Safety Office, Seoul Open Data OA-21072',
      period: '2022-2025',
      source: 'KDCA/NFA 2025 Acute Cardiac Arrest Survey (9.5% survival, 33.8% bystander CPR) and Seoul OA-21072 (120 stations)',
      measured: true,
    }),
    heatShelters2025: Object.freeze({
      officialCoolingShelters: Math.round(finiteOr(heatFacts.shelters, FACTS.seoulShelters.v)),
      seniorHallsOa15052: 3024,
      agency: 'Seoul Metropolitan Government (MediaHub Seoul, OA-15052)',
      period: '2025-07',
      source: 'MediaHub Seoul (3,770 cooling shelters) and Seoul Open Data OA-15052 (3,024 senior halls)',
      measured: true,
    }),
    seniorIsolation: Object.freeze({
      registeredSoloSeniorsSeoul2025: Math.round(finiteOr(lonelyValid.official, 537710)),
      smartCheckInHouseholds: Math.round(finiteOr(lonelyFacts.checkIn, FACTS.seoulCheckIn.v)),
      surveySocialIsolation60PlusRate: MEASURED_ISOLATION_SURVEY_REF.age60PlusRate,
      surveySocialIsolationAdultRate: MEASURED_ISOLATION_SURVEY_REF.allAdultsWeightedRate,
      sim1WeekNoTieRateRef: simNoTieRef,
      sim1WeekNoTieMeasured: false,
      reconciliationNote:
        'AUDIT-2026-12 TODO #5 reconciliation: 1-week simulated no-tie elderly rate (70.43%) counts only >=2 repeated physical co-location meetings outside the household within 7 days, whereas Statistics Korea 2023 Social Survey (40.7%, age 60+) measures perceived lack of anyone to turn to for help. Live outputs report both definitions and bridge them via an explicit estimated reconciliation factor, noting the 60+ survey anchor vs 65+ solo-senior target population.',
      agency: 'Statistics Korea, Seoul Metropolitan Government (DT_201004_F030013)',
      period: '2023-2025',
      source: 'Statistics Korea Quality of Life 2024 Report (2023 Social Survey 60+ 40.7%), Seoul DT_201004_F030013 (537,710 registered 65+ solo seniors), Seoul AI Smart Check-in (45,000)',
      measured: true,
    }),
    pediatricClinics: Object.freeze({
      mappedOvertureClinics: clinicsMapped,
      incompleteOpenMapData: true,
      agency: 'Overture Maps open community POI extract',
      period: '2025-2026',
      source: 'Overture Maps pediatric clinic POI subset (173 mapped sites; undercounts official clinic registry)',
      measured: false,
    }),
    daycareOa20300: Object.freeze({
      children0to4Nov2026: Math.round(finiteOr(careBase.kids, 209416)),
      centres: Math.round(finiteOr(careBase.centres, 3902)),
      totalSeats: Math.round(finiteOr(careBase.cap, 188502)),
      publicSeats: Math.round(finiteOr(careBase.pub, 101352)),
      enrolled: Math.round(finiteOr(careBase.enr, 131369)),
      agency: 'MOIS Resident Registration, Seoul Open Data OA-20300',
      period: '2026-11 to 2026-12',
      source: 'MOIS 2026-11 age 0-4 registration (209,416) and Seoul OA-20300 daycare registry (3,902 centres, 101,352 public seats)',
      measured: true,
    }),
    commuteSurvey2025: Object.freeze({
      meanMin: finiteOr(commValid.mean, 32.66),
      under30Share: finiteOr(commValid.under30, 0.422),
      over60Share: finiteOr(commValid.over60, 0.138),
      agency: 'Seoul Metropolitan Government (Seoul Survey 2025, DT_201011_I050008)',
      period: '2025',
      source: 'Seoul Survey 2025 DT_201011_I050008 one-way commute/school time (mean 32.66 min, over 60 min 13.8%)',
      measured: true,
    }),
    semiBasementFlood: Object.freeze({
      semiBasementHouseholds2021: Math.round(finiteOr(floodBase.semi, FACTS.semiBasement.v)),
      flood100mmHouseholds: Math.round(finiteOr(FACTS.semiBasement.flood100, 15102)),
      repeatTop5: Object.freeze(
        Array.isArray(floodCheck.list) && floodCheck.list.length
          ? floodCheck.list.slice()
          : ['동작구', '양천구', '관악구', '강서구', '서초구'],
      ),
      agency: 'Seoul Institute',
      period: '2021-2023',
      source: 'Seoul Institute semi-basement flood vulnerability study (202,741 semi-basement households, 15,102 in 100mm/hr flood projection)',
      measured: true,
    }),
  });
}

let cachedData = null;

export function loadSocialProblemsData(root = REPO_ROOT) {
  const resolvedRoot = path.resolve(String(root || REPO_ROOT));
  if (resolvedRoot === REPO_ROOT && cachedData) return cachedData;

  const raw = readJsonOptional(path.join(resolvedRoot, 'public/data/social/seoul-social.json'));
  const hasJson = Boolean(raw && Array.isArray(raw.gus) && raw.gus.length === 25);
  const guNames = hasJson ? raw.gus.map(g => String(g)) : SEOUL_GU_NAMES.slice();

  const emsBase = {
    arrMean: finiteOr(raw?.ems?.base?.arrMean, 5.1),
    within8: finiteOr(raw?.ems?.base?.within8, 0.972),
    surv: finiteOr(raw?.ems?.base?.surv, 0.095),
    bystanderCpr: finiteOr(raw?.ems?.facts?.bystanderCpr, 0.338),
    casesAnnual: Math.round(finiteOr(raw?.ems?.facts?.cases, 4174)),
    stations: Array.isArray(raw?.ems?.stations) ? raw.ems.stations.length : 120,
    erMapped: Array.isArray(raw?.ems?.er) ? raw.ems.er.length : 38,
    homeShare: finiteOr(raw?.ems?.caseHome, 0.753),
  };

  const heatBase = {
    vulnerable: Math.round(finiteOr(raw?.heat?.base?.vulnerable, 407817)),
    uncovered: Math.round(finiteOr(raw?.heat?.base?.uncovered, 21600)),
    uncoveredNight: Math.round(finiteOr(raw?.heat?.base?.uncoveredNight, 407817)),
    uncoveredNightOpen: Math.round(finiteOr(raw?.heat?.base?.uncoveredNightOpen, 218127)),
    nightOpenSites: Math.round(finiteOr(raw?.heat?.base?.nightOpenSites, 570)),
    sheltersModelled: Math.round(finiteOr(raw?.heat?.base?.shelters, 3643)),
    officialShelters: Math.round(finiteOr(raw?.heat?.facts?.shelters, 3770)),
  };

  const lonelyBase = {
    alone: Math.round(finiteOr(raw?.lonely?.base?.alone, 407817)),
    isolated: Math.round(finiteOr(raw?.lonely?.base?.isolated, 287235)),
    weak: Math.round(finiteOr(raw?.lonely?.base?.weak, 309851)),
    unreached: Math.round(finiteOr(raw?.lonely?.base?.unreached, 19618)),
    centres: Math.round(finiteOr(raw?.lonely?.base?.centres, 3023)),
    checkInCapacity: Math.round(finiteOr(raw?.lonely?.facts?.checkIn, 45000)),
    registeredOfficial: Math.round(finiteOr(raw?.lonely?.valid?.official, 537710)),
  };

  const kidsBase = {
    kids: Math.round(finiteOr(raw?.kids?.base?.kids, 696662)),
    uncovered: Math.round(finiteOr(raw?.kids?.base?.uncovered, 254167)),
    clinics: Math.round(finiteOr(raw?.kids?.base?.clinics, 173)),
  };

  const careBase = {
    kids: Math.round(finiteOr(raw?.care?.base?.kids, 209416)),
    centres: Math.round(finiteOr(raw?.care?.base?.centres, 3902)),
    cap: Math.round(finiteOr(raw?.care?.base?.cap, 188502)),
    pub: Math.round(finiteOr(raw?.care?.base?.pub, 101352)),
    enr: Math.round(finiteOr(raw?.care?.base?.enr, 131369)),
    short: Math.round(finiteOr(raw?.care?.base?.short, 36355)),
    target: finiteOr(raw?.care?.base?.target, 0.5),
  };

  const commuteBase = {
    workers: Math.round(finiteOr(raw?.commute?.base?.workers, 5396638)),
    mean: finiteOr(raw?.commute?.base?.mean, 34.6),
    long: Math.round(finiteOr(raw?.commute?.base?.long, 507368)),
    longShare: finiteOr(raw?.commute?.base?.longShare, 0.094),
    surveyMean: finiteOr(raw?.commute?.valid?.survey?.mean, 32.66),
    surveyOver60: finiteOr(raw?.commute?.valid?.survey?.over60, 0.138),
  };

  const floodBase = {
    exposed: Math.round(finiteOr(raw?.flood?.base?.exposed, 735528)),
    weak: Math.round(finiteOr(raw?.flood?.base?.weak, 105171)),
    weakFar: Math.round(finiteOr(raw?.flood?.base?.weakFar, 25043)),
    shelters: Math.round(finiteOr(raw?.flood?.base?.shelters, 1698)),
    semiBasement: Math.round(finiteOr(raw?.flood?.base?.semi, 202741)),
    semiLow: Math.round(finiteOr(raw?.flood?.base?.semiLow, 15051)),
    flood100mm: Math.round(finiteOr(FACTS.semiBasement.flood100, 15102)),
  };

  const rawFloodWeakSum = guNames.reduce((acc, _name, i) => {
    const fb = FALLBACK_GU_ROWS[i];
    const w = hasJson ? finiteOr(raw?.flood?.gu?.[i]?.weak, fb[17]) : fb[17];
    return acc + Math.max(0, w);
  }, 0);

  const gus = [];
  for (let i = 0; i < 25; i++) {
    const fb = FALLBACK_GU_ROWS[i];
    const emsG = hasJson ? (raw.ems?.gu?.[i] || {}) : {};
    const heatG = hasJson ? (raw.heat?.gu?.[i] || {}) : {};
    const lonelyG = hasJson ? (raw.lonely?.gu?.[i] || {}) : {};
    const kidsG = hasJson ? (raw.kids?.gu?.[i] || {}) : {};
    const careG = hasJson ? (raw.care?.gu?.[i] || {}) : {};
    const commG = hasJson ? (raw.commute?.gu?.[i] || {}) : {};
    const floodG = hasJson ? (raw.flood?.gu?.[i] || {}) : {};

    const emsArr = clamp(finiteOr(emsG.arr, fb[0]), 2.0, 15.0);
    const emsSurv = clamp(finiteOr(emsG.surv, fb[1]), 0.02, 0.30);
    const emsCases = Math.max(1, finiteOr(emsG.cases, fb[2]));
    const rawSurv = emsSurvival({
      tAmb: emsArr,
      tEr: emsArr + 14.5,
      cpr: emsBase.bystanderCpr,
      app: 0,
      awakeDensity: 0.0012,
      homeShare: emsBase.homeShare,
    }, ASSUME);
    const emsScale = rawSurv > 0 ? emsSurv / rawSurv : 1.0;

    const heatVuln = Math.max(1, Math.round(finiteOr(heatG.vuln, fb[3])));
    const heatUnc = clamp(Math.round(finiteOr(heatG.unc, fb[4])), 0, heatVuln);

    const lonelyAlone = Math.max(1, Math.round(finiteOr(lonelyG.alone, fb[5])));
    const lonelyIso = clamp(Math.round(finiteOr(lonelyG.iso, fb[6])), 0, lonelyAlone);
    const lonelySimRate = lonelyIso / lonelyAlone;

    const kidsTotal = Math.max(1, Math.round(finiteOr(kidsG.kids, fb[7])));
    const kidsUnc = clamp(Math.round(finiteOr(kidsG.unc, fb[8])), 0, kidsTotal);

    const careKids = Math.max(1, Math.round(finiteOr(careG.kids, fb[9])));
    const careCap = Math.max(0, Math.round(finiteOr(careG.cap, fb[10])));
    const carePub = Math.max(0, Math.round(finiteOr(careG.pub, fb[11])));
    const careEnr = Math.max(0, Math.round(finiteOr(careG.enr, fb[12])));
    const careShort = clamp(Math.round(finiteOr(careG.short, fb[13])), 0, careKids);

    const commMin = clamp(finiteOr(commG.min, fb[14]), 15.0, 75.0);
    const commLong = Math.max(0, Math.round(finiteOr(commG.long, fb[15])));

    const floodExpo = Math.max(0, Math.round(finiteOr(floodG.expo, fb[16])));
    const floodWeak = Math.max(1, Math.round(finiteOr(floodG.weak, fb[17])));
    const floodWeakFar = rawFloodWeakSum > 0
      ? clamp((floodBase.weakFar * floodWeak) / rawFloodWeakSum, 0, floodWeak)
      : 0;

    gus.push({
      index: i,
      name: guNames[i],
      emsArr,
      emsSurv,
      emsCases,
      emsScale,
      heatVuln,
      heatUnc,
      lonelyAlone,
      lonelyIso,
      lonelySimRate,
      kidsTotal,
      kidsUnc,
      careKids,
      careCap,
      carePub,
      careEnr,
      careShort,
      commMin,
      commLong,
      floodExpo,
      floodWeak,
      floodWeakFar,
    });
  }

  // Exact normalization anchors so week-0 citywide aggregates match seoul-social.json base exactly
  // even when rounded per-gu integers differ by 1-3 people.
  const sumEmsCases = gus.reduce((a, g) => a + g.emsCases, 0) || 1;
  const rawEmsArrMean = gus.reduce((a, g) => a + g.emsArr * g.emsCases, 0) / sumEmsCases;
  const rawEmsSurvMean = gus.reduce((a, g) => a + g.emsSurv * g.emsCases, 0) / sumEmsCases;
  const sumHeatUnc = gus.reduce((a, g) => a + g.heatUnc, 0) || 1;
  const sumLonelyAlone = gus.reduce((a, g) => a + g.lonelyAlone, 0) || 1;
  const sumLonelyIso = gus.reduce((a, g) => a + g.lonelyIso, 0) || 1;
  const baseSimNoTieRate = lonelyBase.isolated / Math.max(1, lonelyBase.alone);
  const rawSimNoTieRate = sumLonelyIso / sumLonelyAlone;
  const reconciliationFactor = MEASURED_ISOLATION_SURVEY_REF.age60PlusRate / Math.max(0.05, baseSimNoTieRate);
  const sumKidsUnc = gus.reduce((a, g) => a + g.kidsUnc, 0) || 1;
  const sumCareShort = gus.reduce((a, g) => a + g.careShort, 0) || 1;
  const rawCommMean = gus.reduce((a, g) => a + g.commMin, 0) / 25;
  const sumCommLong = gus.reduce((a, g) => a + g.commLong, 0) || 1;
  const sumFloodWeakFar = gus.reduce((a, g) => a + g.floodWeakFar, 0) || 1;

  // Equity weights: gus with slower EMS / larger gaps get stronger equity gains when seoul.equity > 0.
  const emsArrMin = Math.min(...gus.map(g => g.emsArr));
  const emsArrSpan = Math.max(0.1, Math.max(...gus.map(g => g.emsArr)) - emsArrMin);
  const frozenGus = gus.map(g => Object.freeze({
    ...g,
    equitySlowWeight: clamp((g.emsArr - emsArrMin) / emsArrSpan, 0.1, 1.0),
    baseSurveyEqRate: clamp(g.lonelySimRate * reconciliationFactor, 0.15, 0.75),
  }));

  const rawSurveyEqMean = frozenGus.reduce((a, g) => a + g.baseSurveyEqRate * g.lonelyAlone, 0) / sumLonelyAlone;

  const data = Object.freeze({
    source: hasJson ? 'public/data/social/seoul-social.json' : 'built-in-fallback',
    hasJson,
    guCount: 25,
    gus: Object.freeze(frozenGus),
    emsBase: Object.freeze(emsBase),
    heatBase: Object.freeze(heatBase),
    lonelyBase: Object.freeze(lonelyBase),
    kidsBase: Object.freeze(kidsBase),
    careBase: Object.freeze(careBase),
    commuteBase: Object.freeze(commuteBase),
    floodBase: Object.freeze(floodBase),
    reconciliationFactor: r5(reconciliationFactor),
    calibrationAnchors: Object.freeze({
      emsArrNorm: rawEmsArrMean > 0 ? emsBase.arrMean / rawEmsArrMean : 1,
      emsSurvNorm: rawEmsSurvMean > 0 ? emsBase.surv / rawEmsSurvMean : 1,
      heatUncNorm: sumHeatUnc > 0 ? heatBase.uncovered / sumHeatUnc : 1,
      lonelySimRateNorm: rawSimNoTieRate > 0 ? baseSimNoTieRate / rawSimNoTieRate : 1,
      lonelySurveyEqNorm: rawSurveyEqMean > 0 ? MEASURED_ISOLATION_SURVEY_REF.age60PlusRate / rawSurveyEqMean : 1,
      kidsUncNorm: sumKidsUnc > 0 ? kidsBase.uncovered / sumKidsUnc : 1,
      careShortNorm: sumCareShort > 0 ? careBase.short / sumCareShort : 1,
      commMeanNorm: rawCommMean > 0 ? commuteBase.mean / rawCommMean : 1,
      commLongNorm: sumCommLong > 0 ? commuteBase.long / sumCommLong : 1,
      floodWeakFarNorm: sumFloodWeakFar > 0 ? floodBase.weakFar / sumFloodWeakFar : 1,
    }),
    measuredBaseline: buildMeasuredBaseline(raw),
  });

  if (resolvedRoot === REPO_ROOT) cachedData = data;
  return data;
}

function r5(v) {
  return cleanZero(Math.round(v * 100000) / 100000);
}

export function initSocialProblemsState(dataInput) {
  const data = dataInput && Array.isArray(dataInput.gus) && dataInput.gus.length === 25
    ? dataInput
    : loadSocialProblemsData();

  return {
    schema: SOCIAL_PROBLEMS_SCHEMA,
    week: 0,
    data,
    bystanderCpr: data.emsBase.bystanderCpr,
    responderAppShare: 0,
    nightShelterOpenShare: 0,
    checkInCapacity: data.lonelyBase.checkInCapacity,
    carePublicSeats: data.careBase.pub,
    semiBasementExposed: data.floodBase.semiLow,
    flashFloodAlertActive: false,
    heatwaveAlertActive: false,
    transitDisruptionActive: false,
    tfrScale: 1.0,
    civicCareIndex: 0,
    gu: data.gus.map(g => ({
      emsArr: g.emsArr,
      emsSurv: g.emsSurv,
      heatUnc: g.heatUnc,
      isoSimRate: g.lonelySimRate,
      isoSurveyEqRate: g.baseSurveyEqRate,
      kidsUnc: g.kidsUnc,
      careShort: g.careShort,
      commuteMin: g.commMin,
      commuteLong: g.commLong,
      floodWeakFar: g.floodWeakFar,
    })),
  };
}

function extractPolicyDeltas(ctx) {
  const sp = ctx?.seoulPolicy && typeof ctx.seoulPolicy === 'object' ? ctx.seoulPolicy : {};
  const np = ctx?.nationPolicy && typeof ctx.nationPolicy === 'object' ? ctx.nationPolicy : {};
  const ep = ctx?.econPolicy && typeof ctx.econPolicy === 'object' ? ctx.econPolicy : {};
  const sShare = sp.share && typeof sp.share === 'object' ? sp.share : {};
  const nShare = np.share && typeof np.share === 'object' ? np.share : {};

  const sSafety = clamp(finiteOr(sShare.safety, 0.22), 0, 1);
  const sHealth = clamp(finiteOr(sShare.health, 0.20), 0, 1);
  const sEdu = clamp(finiteOr(sShare.edu, 0.18), 0, 1);
  const sTransit = clamp(finiteOr(sShare.transit, 0.26), 0, 1);
  const sAdmin = clamp(finiteOr(sShare.admin, 0.14), 0, 1);

  const nWelfare = clamp(finiteOr(nShare.welfare, 0.34), 0, 1);
  const nHealth = clamp(finiteOr(nShare.health, 0.04), 0, 1);
  const nEdu = clamp(finiteOr(nShare.edu, 0.14), 0, 1);
  const nSafety = clamp(finiteOr(nShare.safety, 0.04), 0, 1);
  const nSoc = clamp(finiteOr(nShare.soc, 0.04), 0, 1);

  const basicPension = clamp(finiteOr(ep.basicPension, 349700), 0, 5000000);
  const seoulWelfareDirect = clamp(finiteOr(sp.welfare, 0), -0.5, 1.0);
  const seoulTransitDirect = clamp(finiteOr(sp.transit, 0), -0.5, 1.0);

  const seoulFare = clamp(finiteOr(sp.fare, 0), -0.3, 0.3);
  const wfh = clamp(finiteOr(sp.wfh, 0), 0, 0.45);
  const equity = clamp(finiteOr(sp.equity, 0), 0, 1);
  const housingLift = sp.housing ? 1 : 0;
  const balanceDelta = clamp(clamp(finiteOr(np.balance, 0.30), 0, 1) - 0.30, -0.30, 0.70);

  const safetyDelta = (sSafety - 0.22) * 3.0 + (nSafety - 0.04) * 4.0;
  const healthDelta = (sHealth - 0.20) * 3.0 + (nHealth - 0.04) * 4.5;
  const welfareDelta =
    (nWelfare - 0.34) * 3.5 +
    (sAdmin - 0.14) * 1.5 +
    clamp((basicPension - 349700) / 350000, -0.5, 1.5) * 0.25 +
    seoulWelfareDirect;
  const eduCareDelta = (sEdu - 0.18) * 3.2 + (nWelfare - 0.34) * 1.5 + (nEdu - 0.14) * 1.5;
  const transitDelta = (sTransit - 0.26) * 3.0 + (nSoc - 0.04) * 3.5 - seoulFare * 0.25 + seoulTransitDirect;

  return {
    safetyDelta,
    healthDelta,
    welfareDelta,
    eduCareDelta,
    transitDelta,
    housingLift,
    wfh,
    equity,
    balanceDelta,
  };
}

function extractMicroSignals(ctx) {
  const micro = ctx?.micro && typeof ctx.micro === 'object' ? ctx.micro : {};
  const cong = clamp(finiteOr(micro.avgCongestion, 0), 0, 1);

  const sent = micro.sentiment && typeof micro.sentiment === 'object' ? micro.sentiment : {};
  const mindSample = Math.max(0, Math.floor(finiteOr(sent.sampleCount, 0)));
  const mindLonelyDelta = mindSample > 0
    ? clamp(clamp(finiteOr(sent.lonelyRate, 0.211), 0, 1) - 0.211, -0.20, 0.35)
    : 0;

  const rawCog = (micro.cognition && typeof micro.cognition === 'object' && finiteOr(micro.cognition.sampleCount, 0) > 0)
    ? micro.cognition
    : (sent.cognition && typeof sent.cognition === 'object' && finiteOr(sent.cognition.sampleCount, 0) > 0)
      ? sent.cognition
      : null;

  const cogSample = rawCog ? Math.max(0, Math.floor(finiteOr(rawCog.sampleCount, 0))) : 0;
  const roleShares = rawCog?.roleShares && typeof rawCog.roleShares === 'object' ? rawCog.roleShares : {};
  const civicNorms = rawCog?.civicNorms && typeof rawCog.civicNorms === 'object' ? rawCog.civicNorms : {};
  const rawNorms = rawCog?.norms && typeof rawCog.norms === 'object' ? rawCog.norms : {};

  const helperShare = cogSample > 0 ? clamp(finiteOr(roleShares.neighbor_helper, 0), 0, 1) : 0;
  const careAllyShare = cogSample > 0 ? clamp(finiteOr(roleShares.senior_care_ally, 0), 0, 1) : 0;
  const mutualAidRaw = clamp(
    civicNorms.mutualAid !== undefined
      ? finiteOr(civicNorms.mutualAid, 0.5)
      : finiteOr(rawNorms.mutual_aid, 0.5),
    0,
    1,
  );
  const seniorCareRaw = clamp(
    civicNorms.seniorCare !== undefined
      ? finiteOr(civicNorms.seniorCare, 0.5)
      : finiteOr(rawNorms.senior_check_in, 0.5),
    0,
    1,
  );
  const mutualAidNorm = cogSample > 0 ? clamp(mutualAidRaw - 0.5, -0.5, 0.5) : 0;
  const seniorCareNorm = cogSample > 0 ? clamp(seniorCareRaw - 0.5, -0.5, 0.5) : 0;
  const civicCareIndex = cogSample > 0
    ? clamp(helperShare * 0.6 + careAllyShare * 0.9 + mutualAidNorm * 0.35 + seniorCareNorm * 0.45, -0.25, 0.65)
    : 0;

  return {
    cong,
    mindSample,
    mindLonelyDelta,
    cogSample,
    helperShare,
    careAllyShare,
    mutualAidNorm,
    seniorCareNorm,
    civicCareIndex,
  };
}

function extractClimateHeat(ctx) {
  const rawCe = ctx && typeof ctx === 'object' ? ctx.climateEnergy : null;
  if (!rawCe || typeof rawCe !== 'object' || Array.isArray(rawCe)) return null;
  const rawSeoul = rawCe.seoul;
  const seoulObj = rawSeoul && typeof rawSeoul === 'object' && !Array.isArray(rawSeoul) ? rawSeoul : null;
  const seoulHeatStress = seoulObj ? clamp(finiteOr(seoulObj.heatStressIndex, 0), 0, 100) : 0;
  const seoulHeatwaveAlert = seoulObj ? Boolean(seoulObj.heatwaveAlertActive) : false;

  const guHeatStress = new Array(25).fill(0);
  const guUhiC = new Array(25).fill(0);
  const rawDistricts = rawCe.districts;
  if (Array.isArray(rawDistricts) && rawDistricts.length === 25) {
    for (let i = 0; i < 25; i++) {
      if (!Object.hasOwn(rawDistricts, i)) continue;
      const d = rawDistricts[i];
      if (!d || typeof d !== 'object') continue;
      guHeatStress[i] = clamp(finiteOr(d.heatStressIndex, 0), 0, 100);
      guUhiC[i] = clamp(finiteOr(d.uhiAnomalyC, 0), -2.0, 9.0);
    }
  }
  return { seoulHeatStress, seoulHeatwaveAlert, guHeatStress, guUhiC };
}

export function stepSocialProblemsWeek(state, ctx = {}) {
  if (!state || !state.data || !Array.isArray(state.gu) || state.gu.length !== 25) {
    throw new Error('Invalid social problems state');
  }

  const data = state.data;
  const pol = extractPolicyDeltas(ctx);
  const sig = extractMicroSignals(ctx);
  const ceHeat = extractClimateHeat(ctx);
  // Single-read dense TOCTOU-safe capture of ctx.activeShocks (cap 256, Object.hasOwn)
  const rawShocks = ctx && typeof ctx === 'object' ? ctx.activeShocks : null;
  const shocks = [];
  if (Array.isArray(rawShocks)) {
    const maxLen = Math.min(rawShocks.length, 256);
    for (let i = 0; i < maxLen; i++) {
      if (!Object.hasOwn(rawShocks, i)) continue;
      const item = rawShocks[i];
      if (!item || typeof item !== 'object') continue;
      const rawKind = item.kind;
      const kind = typeof rawKind === 'string' ? rawKind.trim() : '';
      const rawRegion = item.region;
      const region = typeof rawRegion === 'string' ? rawRegion : 'all';
      const severity = clamp(finiteOr(item.severity, 0.5), 0, 1);
      shocks.push({ kind, region, severity });
    }
  }

  const demoTfr = clamp(finiteOr(ctx?.demography?.seoulTfr, 0.58), 0.1, 10);
  const tfrScaleTarget = clamp(demoTfr / 0.58, 0.85, 1.25);

  const alphaShock = 0.25;
  const alphaStruct = 0.15;

  // Citywide shock severity peaks (restricted to shocks matching at least one Seoul gu)
  let maxHeatSev = 0;
  let maxRainSev = 0;
  let maxStrikeSev = 0;
  for (let i = 0; i < shocks.length; i++) {
    const s = shocks[i];
    if (!data.gus.some(g => shockMatchesGu(s, g.name))) continue;
    const sev = s.severity;
    if (s.kind === 'heatwave' && sev > maxHeatSev) maxHeatSev = sev;
    if (s.kind === 'weather' && sev > maxRainSev) maxRainSev = sev;
    if (s.kind === 'transit_strike' && sev > maxStrikeSev) maxStrikeSev = sev;
  }

  // Citywide structural levers (coupled cleanly with climateEnergy Seoul heat stress when present)
  const ceNightBoost = ceHeat
    ? clamp((Math.max(0, ceHeat.seoulHeatStress - 35) / 65) * 0.15, 0, 0.15)
    : 0;
  const cprTarget = clamp(
    data.emsBase.bystanderCpr + pol.safetyDelta * 0.08 + pol.healthDelta * 0.05 + sig.helperShare * 0.12 + sig.mutualAidNorm * 0.06,
    0.20,
    0.68,
  );
  const appTarget = clamp(
    Math.max(0, pol.safetyDelta * 0.02 + sig.helperShare * 0.04 + sig.mutualAidNorm * 0.02),
    0,
    0.05,
  );
  const nightOpenTarget = clamp(
    Math.max(0, pol.welfareDelta * 0.55 + pol.safetyDelta * 0.25 + maxHeatSev * 0.35 + ceNightBoost + pol.equity * 0.20),
    0,
    1,
  );
  const checkInTarget = Math.round(
    data.lonelyBase.checkInCapacity * clamp(1 + pol.welfareDelta * 0.85 + pol.equity * 0.30 + sig.careAllyShare * 0.40, 0.6, 3.0),
  );
  const carePubTarget = Math.round(
    data.careBase.pub * clamp(1 + pol.eduCareDelta * 0.35 + pol.welfareDelta * 0.15 + pol.housingLift * 0.06, 0.7, 1.8),
  );
  const semiLowTarget = Math.round(
    data.floodBase.semiLow * clamp(1 - pol.housingLift * 0.20 - pol.welfareDelta * 0.10 - pol.equity * 0.08, 0.40, 1.15),
  );

  state.bystanderCpr = r6(state.bystanderCpr + alphaStruct * (cprTarget - state.bystanderCpr));
  state.responderAppShare = r6(state.responderAppShare + alphaStruct * (appTarget - state.responderAppShare));
  state.nightShelterOpenShare = r6(state.nightShelterOpenShare + alphaShock * (nightOpenTarget - state.nightShelterOpenShare));
  state.checkInCapacity = r6(state.checkInCapacity + alphaStruct * (checkInTarget - state.checkInCapacity));
  state.carePublicSeats = r6(state.carePublicSeats + alphaStruct * (carePubTarget - state.carePublicSeats));
  state.semiBasementExposed = r6(state.semiBasementExposed + alphaStruct * (semiLowTarget - state.semiBasementExposed));
  state.tfrScale = r6(state.tfrScale + alphaStruct * (tfrScaleTarget - state.tfrScale));
  state.civicCareIndex = r6(sig.civicCareIndex);
  state.flashFloodAlertActive = maxRainSev >= 0.35;
  state.heatwaveAlertActive = maxHeatSev >= 0.35 || Boolean(ceHeat && ceHeat.seoulHeatwaveAlert);
  state.transitDisruptionActive = maxStrikeSev >= 0.25;

  const recon = data.reconciliationFactor;

  for (let i = 0; i < 25; i++) {
    const base = data.gus[i];
    const cur = state.gu[i];

    let heatSev = 0;
    let rainSev = 0;
    let strikeSev = 0;
    for (let j = 0; j < shocks.length; j++) {
      const s = shocks[j];
      if (!shockMatchesGu(s, base.name)) continue;
      const sev = s.severity;
      if (s.kind === 'heatwave' && sev > heatSev) heatSev = sev;
      if (s.kind === 'weather' && sev > rainSev) rainSev = sev;
      if (s.kind === 'transit_strike' && sev > strikeSev) strikeSev = sev;
    }

    // 1. EMS (119 cardiac arrest): Valenzuela et al. (1997) via read-only social-model.js
    const arrTarget = clamp(
      base.emsArr * (
        1 +
        sig.cong * 0.14 +
        strikeSev * 0.16 +
        rainSev * 0.10 +
        heatSev * 0.06 -
        pol.safetyDelta * 0.18 -
        pol.healthDelta * 0.08 -
        pol.equity * base.equitySlowWeight * 0.12
      ),
      2.5,
      14.0,
    );
    cur.emsArr = r6(clamp(cur.emsArr + alphaShock * (arrTarget - cur.emsArr), 2.5, 14.0));
    const rawSurv = emsSurvival({
      tAmb: cur.emsArr,
      tEr: cur.emsArr + 14.5,
      cpr: state.bystanderCpr,
      app: state.responderAppShare,
      awakeDensity: 0.0012,
      homeShare: data.emsBase.homeShare,
    }, ASSUME);
    cur.emsSurv = r6(clamp(rawSurv * base.emsScale, 0.02, 0.30));

    // 2. Heatwave shelter gap (65+ solo seniors), coupled with district UHI + heat stress when elevated
    let ceGuHeatLoad = 0;
    if (ceHeat) {
      const heatExcess = Math.max(0, ceHeat.guHeatStress[i] - 25) / 75;
      if (heatExcess > 0) {
        const uhiAmp = (Math.max(0, ceHeat.guUhiC[i] - 1.2) / 4.5) * 0.12;
        ceGuHeatLoad = clamp(heatExcess * 0.24 + uhiAmp, 0, 0.35);
      }
    }
    const heatGapMult = clamp(
      1 +
      heatSev * 0.38 +
      ceGuHeatLoad -
      pol.welfareDelta * 0.28 -
      pol.healthDelta * 0.15 -
      pol.equity * (0.14 + 0.08 * base.equitySlowWeight) -
      sig.careAllyShare * 0.25 -
      sig.seniorCareNorm * 0.15,
      0.30,
      2.05,
    );
    const heatUncTarget = clamp(base.heatUnc * heatGapMult, 0, base.heatVuln);
    cur.heatUnc = r4(clamp(cur.heatUnc + alphaShock * (heatUncTarget - cur.heatUnc), 0, base.heatVuln));

    // 3. Lonely (65+ solo senior isolation, reconciled per AUDIT-2026-12 TODO #5)
    const simRateTarget = clamp(
      base.lonelySimRate +
      heatSev * 0.04 +
      rainSev * 0.03 +
      strikeSev * 0.02 +
      sig.mindLonelyDelta * 0.35 -
      pol.welfareDelta * 0.14 -
      pol.equity * 0.05 -
      sig.careAllyShare * 0.18 -
      sig.helperShare * 0.08 -
      sig.seniorCareNorm * 0.10,
      0.25,
      0.90,
    );
    cur.isoSimRate = r6(clamp(cur.isoSimRate + alphaStruct * (simRateTarget - cur.isoSimRate), 0.25, 0.90));
    const surveyEqTarget = clamp(
      cur.isoSimRate * recon + sig.mindLonelyDelta * 0.25 - sig.careAllyShare * 0.06,
      0.15,
      0.75,
    );
    cur.isoSurveyEqRate = r6(clamp(cur.isoSurveyEqRate + alphaStruct * (surveyEqTarget - cur.isoSurveyEqRate), 0.15, 0.75));

    // 4. Kids (pediatric clinic access, <10 yrs, Overture incomplete open map data)
    const kidsMult = clamp(
      1 +
      heatSev * 0.08 +
      rainSev * 0.05 -
      pol.healthDelta * 0.32 -
      pol.welfareDelta * 0.10 -
      pol.equity * 0.22 -
      pol.balanceDelta * 0.05,
      0.35,
      1.45,
    ) * state.tfrScale;
    const kidsCap = base.kidsTotal * state.tfrScale;
    const kidsUncTarget = clamp(base.kidsUnc * kidsMult, 0, kidsCap);
    cur.kidsUnc = Math.min(r4(clamp(cur.kidsUnc + alphaStruct * (kidsUncTarget - cur.kidsUnc), 0, kidsCap)), kidsCap);

    // 5. Care (public daycare 2SFCA gap)
    const careMult = clamp(
      1 -
      pol.eduCareDelta * 0.38 -
      pol.welfareDelta * 0.22 -
      pol.housingLift * 0.08 -
      pol.equity * 0.24 -
      pol.wfh * 0.12 +
      strikeSev * 0.06,
      0.25,
      1.50,
    ) * state.tfrScale;
    const careCap = base.careKids * state.tfrScale;
    const careShortTarget = clamp(base.careShort * careMult, 0, careCap);
    cur.careShort = Math.min(r4(clamp(cur.careShort + alphaStruct * (careShortTarget - cur.careShort), 0, careCap)), careCap);

    // 6. Commute (>60min burden)
    const commTarget = clamp(
      base.commMin * (
        1 -
        pol.wfh * 0.42 -
        pol.housingLift * 0.06 -
        pol.transitDelta * 0.14 -
        pol.balanceDelta * 0.04 +
        sig.cong * 0.14 +
        strikeSev * 0.30 +
        rainSev * 0.10 +
        heatSev * 0.04
      ),
      16.0,
      75.0,
    );
    cur.commuteMin = r6(clamp(cur.commuteMin + alphaShock * (commTarget - cur.commuteMin), 16.0, 75.0));
    const commRatio = cur.commuteMin / Math.max(1, base.commMin);
    const commLongTarget = clamp(base.commLong * Math.pow(commRatio, 2.1), 0, base.commLong * 4.5 + 5000);
    cur.commuteLong = r4(clamp(cur.commuteLong + alphaShock * (commLongTarget - cur.commuteLong), 0, base.commLong * 4.5 + 5000));

    // 7. Flood (semi-basement night flash-flood evacuation)
    const floodMult = clamp(
      1 +
      rainSev * 0.55 -
      pol.housingLift * 0.22 -
      pol.safetyDelta * 0.28 -
      pol.welfareDelta * 0.16 -
      pol.equity * 0.18 -
      sig.helperShare * 0.16 -
      sig.mutualAidNorm * 0.10,
      0.25,
      2.00,
    );
    const floodTarget = clamp(base.floodWeakFar * floodMult, 0, base.floodWeak);
    cur.floodWeakFar = r4(clamp(cur.floodWeakFar + alphaShock * (floodTarget - cur.floodWeakFar), 0, base.floodWeak));
  }

  state.week += 1;
  return state;
}

function within8FromArr(arrMin, baseArrMean, baseWithin8) {
  // Smooth logistic curve calibrated so arrMin === baseArrMean yields baseWithin8 (0.972 at 5.1 min).
  const scale = 0.85;
  const logit0 = Math.log((1 - baseWithin8) / Math.max(1e-6, baseWithin8));
  const x0 = baseArrMean - logit0 * scale;
  return clamp(1 / (1 + Math.exp((arrMin - x0) / scale)), 0.05, 0.999);
}

export function summarizeSocialProblems(state) {
  const st = state && state.data ? state : initSocialProblemsState();
  const data = st.data;
  const anc = data.calibrationAnchors;

  let sumEmsCases = 0;
  let sumEmsArrW = 0;
  let sumEmsSurvW = 0;
  let sumHeatUnc = 0;
  let sumLonelyAlone = 0;
  let sumLonelySimW = 0;
  let sumLonelySurveyW = 0;
  let sumKidsUnc = 0;
  let sumCareShort = 0;
  let sumCommMin = 0;
  let sumCommLong = 0;
  let sumFloodWeakFar = 0;

  const districts = [];

  for (let i = 0; i < 25; i++) {
    const b = data.gus[i];
    const g = st.gu[i];

    sumEmsCases += b.emsCases;
    sumEmsArrW += g.emsArr * b.emsCases;
    sumEmsSurvW += g.emsSurv * b.emsCases;
    sumHeatUnc += g.heatUnc;
    sumLonelyAlone += b.lonelyAlone;
    sumLonelySimW += g.isoSimRate * b.lonelyAlone;
    sumLonelySurveyW += g.isoSurveyEqRate * b.lonelyAlone;
    sumKidsUnc += g.kidsUnc;
    sumCareShort += g.careShort;
    sumCommMin += g.commuteMin;
    sumCommLong += g.commuteLong;
    sumFloodWeakFar += g.floodWeakFar;

    const guEmsStress = clamp((1 - g.emsSurv / 0.15) * 100, 0, 100);
    const guHeatStress = clamp((g.heatUnc / Math.max(1, b.heatVuln)) * 600 + 30 * (1 - st.nightShelterOpenShare * 0.46), 0, 100);
    const guIsoStress = clamp(g.isoSurveyEqRate * 100, 0, 100);
    const guKidsStress = clamp((g.kidsUnc / Math.max(1, b.kidsTotal)) * 100, 0, 100);
    const guCareStress = clamp((g.careShort / Math.max(1, b.careKids)) * 200, 0, 100);
    const guCommStress = clamp((g.commuteLong / Math.max(1, b.commLong / Math.max(0.01, data.commuteBase.longShare))) * 400 + Math.max(0, g.commuteMin - 25) * 1.2, 0, 100);
    const guFloodStress = clamp((g.floodWeakFar / Math.max(1, b.floodWeak)) * 200, 0, 100);
    const guVuln = r2(clamp(
      0.18 * guEmsStress +
      0.14 * guHeatStress +
      0.18 * guIsoStress +
      0.12 * guKidsStress +
      0.13 * guCareStress +
      0.12 * guCommStress +
      0.13 * guFloodStress,
      0,
      100,
    ));

    districts.push({
      index: i,
      name: b.name,
      emsArrivalMin: r2(g.emsArr),
      emsSurvivalRate: r4(g.emsSurv),
      emsSurvivalPct: r2(g.emsSurv * 100),
      heatUncovered: cleanZero(Math.round(g.heatUnc)),
      lonelySimNoTieRate: r4(g.isoSimRate),
      lonelySurveyEqRate: r4(g.isoSurveyEqRate),
      kidsUncovered: cleanZero(clamp(Math.round(g.kidsUnc), 0, Math.round(b.kidsTotal * st.tfrScale))),
      careShortChildren: cleanZero(clamp(Math.round(g.careShort), 0, Math.round(b.careKids * st.tfrScale))),
      commuteMeanMin: r2(g.commuteMin),
      commuteOver60Count: cleanZero(Math.round(g.commuteLong)),
      floodWeakFar: cleanZero(Math.round(g.floodWeakFar)),
      vulnerabilityIndex: guVuln,
    });
  }

  const emsArrMean = r2((sumEmsArrW / Math.max(1, sumEmsCases)) * anc.emsArrNorm);
  const emsSurvRate = r4(clamp((sumEmsSurvW / Math.max(1, sumEmsCases)) * anc.emsSurvNorm, 0.01, 0.35));
  const emsSurvPct = r2(emsSurvRate * 100);
  const emsWithin8 = r3(within8FromArr(emsArrMean, data.emsBase.arrMean, data.emsBase.within8));
  const emsAnnualLivesSaved = r2((emsSurvRate - data.emsBase.surv) * data.emsBase.casesAnnual);

  const heatVuln = data.heatBase.vulnerable;
  const heatUncovered = clamp(Math.round(sumHeatUnc * anc.heatUncNorm), 0, heatVuln);
  const nightGap = data.heatBase.uncoveredNight - data.heatBase.uncoveredNightOpen;
  const careAllyNightFactor = clamp(1 - Math.max(0, st.civicCareIndex) * 0.18, 0.82, 1.0);
  const heatUncoveredNight = clamp(
    Math.round((data.heatBase.uncoveredNight - nightGap * clamp(st.nightShelterOpenShare, 0, 1)) * careAllyNightFactor),
    0,
    heatVuln,
  );

  const lonelyAlone = data.lonelyBase.alone;
  const simNoTieRate1WeekRaw = clamp((sumLonelySimW / Math.max(1, sumLonelyAlone)) * anc.lonelySimRateNorm, 0.10, 0.95);
  const simNoTieRate1Week = r4(simNoTieRate1WeekRaw);
  const isolatedSim1Week = clamp(Math.round(lonelyAlone * simNoTieRate1WeekRaw), 0, lonelyAlone);
  const surveyEqRateRaw = clamp((sumLonelySurveyW / Math.max(1, sumLonelyAlone)) * anc.lonelySurveyEqNorm, 0.10, 0.85);
  const surveyEqRate = r4(surveyEqRateRaw);
  const surveyEqSeniors = clamp(Math.round(lonelyAlone * surveyEqRateRaw), 0, lonelyAlone);
  const registeredScaleSurveyIsolated = clamp(
    Math.round(data.lonelyBase.registeredOfficial * surveyEqRateRaw),
    0,
    data.lonelyBase.registeredOfficial,
  );
  const effectiveCheckInCap = Math.max(0, Math.round(st.checkInCapacity));
  const checkInCoverageShare = r4(clamp(effectiveCheckInCap / Math.max(1, surveyEqSeniors), 0, 1));

  const kidsTotal = Math.max(1, Math.round(data.kidsBase.kids * st.tfrScale));
  const kidsUncovered = clamp(Math.round(sumKidsUnc * anc.kidsUncNorm), 0, kidsTotal);
  const kidsUncoveredShare = r4(kidsUncovered / kidsTotal);

  const careKids0to4 = Math.max(1, Math.round(data.careBase.kids * st.tfrScale));
  const careShortChildren = clamp(Math.round(sumCareShort * anc.careShortNorm), 0, careKids0to4);
  const carePublicSeats = Math.max(0, Math.round(st.carePublicSeats));
  const careShortShare = r4(careShortChildren / careKids0to4);

  const commuteMeanMin = r2((sumCommMin / 25) * anc.commMeanNorm);
  const commuteOver60Count = clamp(Math.round(sumCommLong * anc.commLongNorm), 0, data.commuteBase.workers);
  const commuteOver60Share = r4(commuteOver60Count / Math.max(1, data.commuteBase.workers));

  const floodExposed = data.floodBase.exposed;
  const floodWeak = data.floodBase.weak;
  const floodWeakFar = clamp(Math.round(sumFloodWeakFar * anc.floodWeakFarNorm), 0, floodWeak);
  const floodWeakFarShare = r4(floodWeakFar / Math.max(1, floodWeak));

  // Composite Social Vulnerability Index (0..100, lower is better)
  const domainStress = {
    ems: r2(clamp((1 - emsSurvRate / 0.15) * 100, 0, 100)),
    heat: r2(clamp((heatUncovered / Math.max(1, heatVuln)) * 600 + (heatUncoveredNight / Math.max(1, heatVuln)) * 30, 0, 100)),
    lonely: r2(clamp(surveyEqRate * 100, 0, 100)),
    kids: r2(clamp((kidsUncovered / Math.max(1, kidsTotal)) * 100, 0, 100)),
    care: r2(clamp((careShortChildren / Math.max(1, careKids0to4)) * 200, 0, 100)),
    commute: r2(clamp(commuteOver60Share * 400 + Math.max(0, commuteMeanMin - 25) * 1.2, 0, 100)),
    flood: r2(clamp((floodWeakFar / Math.max(1, floodWeak)) * 200, 0, 100)),
  };

  const vulnerabilityIndex = r2(clamp(
    0.18 * domainStress.ems +
    0.14 * domainStress.heat +
    0.18 * domainStress.lonely +
    0.12 * domainStress.kids +
    0.13 * domainStress.care +
    0.12 * domainStress.commute +
    0.13 * domainStress.flood,
    0,
    100,
  ));

  const topVulnerableGu = districts
    .slice()
    .sort((a, b) => b.vulnerabilityIndex - a.vulnerabilityIndex || a.index - b.index)
    .slice(0, 5)
    .map(d => ({ index: d.index, name: d.name, vulnerabilityIndex: d.vulnerabilityIndex }));

  return {
    ok: true,
    schema: SOCIAL_PROBLEMS_SCHEMA,
    week: st.week,
    guCount: 25,
    vulnerabilityIndex,
    domainStress,
    topVulnerableGu,
    civicCareIndex: r4(st.civicCareIndex),
    domains: {
      ems: {
        arrivalMeanMin: emsArrMean,
        within8Share: emsWithin8,
        survivalRate: emsSurvRate,
        survivalPct: emsSurvPct,
        bystanderCprRate: r4(st.bystanderCpr),
        responderAppShare: r4(st.responderAppShare),
        estimatedAnnualLivesSavedVsBase: emsAnnualLivesSaved,
        stations119Official: data.emsBase.stations,
        erMappedOverture: data.emsBase.erMapped,
        estimated: true,
      },
      heat: {
        vulnerable: heatVuln,
        uncovered: heatUncovered,
        uncoveredShare: r4(heatUncovered / Math.max(1, heatVuln)),
        uncoveredNight: heatUncoveredNight,
        uncoveredNightShare: r4(heatUncoveredNight / Math.max(1, heatVuln)),
        nightShelterOpenShare: r4(st.nightShelterOpenShare),
        nightOpenSites: data.heatBase.nightOpenSites,
        officialCoolingShelters: data.heatBase.officialShelters,
        heatwaveAlertActive: Boolean(st.heatwaveAlertActive),
        estimated: true,
      },
      lonely: {
        alone: lonelyAlone,
        isolatedSim1Week,
        simNoTieRate1Week,
        surveyEquivalentIsolationRate: surveyEqRate,
        surveyEquivalentIsolatedSeniors: surveyEqSeniors,
        registeredSoloSeniorsOfficial: data.lonelyBase.registeredOfficial,
        registeredScaleSurveyIsolated,
        measuredSurveyIsolation60Plus: MEASURED_ISOLATION_SURVEY_REF.age60PlusRate,
        measuredSurveyIsolation60PlusMeasured: true,
        reconciliationFactor: data.reconciliationFactor,
        reconciliationEstimated: true,
        reconciliationNote: data.measuredBaseline.seniorIsolation.reconciliationNote,
        checkInCapacity: effectiveCheckInCap,
        checkInCoverageShare,
        estimated: true,
      },
      kids: {
        kids: kidsTotal,
        uncovered: kidsUncovered,
        uncoveredShare: kidsUncoveredShare,
        clinics: data.kidsBase.clinics,
        incompleteOpenMapData: true,
        measuredClinics: false,
        estimated: true,
      },
      care: {
        kids0to4: careKids0to4,
        centresOfficial: data.careBase.centres,
        totalSeatsOfficial: data.careBase.cap,
        publicSeats: carePublicSeats,
        shortChildren: careShortChildren,
        shortShare: careShortShare,
        publicSeatTarget: data.careBase.target,
        estimated: true,
      },
      commute: {
        workers: data.commuteBase.workers,
        meanMin: commuteMeanMin,
        over60Count: commuteOver60Count,
        over60Share: commuteOver60Share,
        measuredSurveyMeanMin: data.commuteBase.surveyMean,
        measuredSurveyOver60Share: data.commuteBase.surveyOver60,
        transitDisruptionActive: Boolean(st.transitDisruptionActive),
        estimated: true,
      },
      flood: {
        exposed: floodExposed,
        weak: floodWeak,
        weakFar: floodWeakFar,
        weakFarShare: floodWeakFarShare,
        sheltersAboveFlood: data.floodBase.shelters,
        semiBasementHouseholdsOfficial: data.floodBase.semiBasement,
        semiBasementFlood100mmOfficial: data.floodBase.flood100mm,
        semiBasementExposed: cleanZero(Math.round(st.semiBasementExposed)),
        flashFloodAlertActive: Boolean(st.flashFloodAlertActive),
        estimated: true,
      },
    },
    districts,
    measuredBaseline: data.measuredBaseline,
    estimated: true,
    disclaimer: SOCIAL_PROBLEMS_DISCLAIMER,
  };
}

export function serializeSocialProblemsState(state) {
  const st = state && state.data ? state : initSocialProblemsState();
  return {
    schema: SOCIAL_PROBLEMS_SCHEMA,
    week: st.week,
    bystanderCpr: cleanZero(st.bystanderCpr),
    responderAppShare: cleanZero(st.responderAppShare),
    nightShelterOpenShare: cleanZero(st.nightShelterOpenShare),
    checkInCapacity: cleanZero(st.checkInCapacity),
    carePublicSeats: cleanZero(st.carePublicSeats),
    semiBasementExposed: cleanZero(st.semiBasementExposed),
    tfrScale: cleanZero(st.tfrScale),
    civicCareIndex: cleanZero(st.civicCareIndex),
    flashFloodAlertActive: Boolean(st.flashFloodAlertActive),
    heatwaveAlertActive: Boolean(st.heatwaveAlertActive),
    transitDisruptionActive: Boolean(st.transitDisruptionActive),
    gu: st.gu.map(g => [
      cleanZero(g.emsArr),
      cleanZero(g.emsSurv),
      cleanZero(g.heatUnc),
      cleanZero(g.isoSimRate),
      cleanZero(g.isoSurveyEqRate),
      cleanZero(g.kidsUnc),
      cleanZero(g.careShort),
      cleanZero(g.commuteMin),
      cleanZero(g.commuteLong),
      cleanZero(g.floodWeakFar),
    ]),
  };
}

export function restoreSocialProblemsState(raw, fallbackData) {
  const data = fallbackData && Array.isArray(fallbackData.gus) && fallbackData.gus.length === 25
    ? fallbackData
    : loadSocialProblemsData();
  const fresh = initSocialProblemsState(data);

  if (!raw || typeof raw !== 'object') {
    return fresh;
  }
  const rawSchema = raw.schema;
  if (rawSchema !== SOCIAL_PROBLEMS_SCHEMA) {
    return fresh;
  }
  const rawWeek = raw.week;
  if (!Number.isInteger(rawWeek) || rawWeek < 0) return fresh;
  const rawGu = raw.gu;
  if (!Array.isArray(rawGu) || rawGu.length !== 25) return fresh;

  const isFiniteNum = v => typeof v === 'number' && Number.isFinite(v);
  const rawBystanderCpr = raw.bystanderCpr;
  const rawResponderAppShare = raw.responderAppShare;
  const rawNightShelterOpenShare = raw.nightShelterOpenShare;
  const rawCheckInCapacity = raw.checkInCapacity;
  const rawTfrScale = raw.tfrScale;
  if (
    !isFiniteNum(rawBystanderCpr) ||
    !isFiniteNum(rawResponderAppShare) ||
    !isFiniteNum(rawNightShelterOpenShare) ||
    !isFiniteNum(rawCheckInCapacity) ||
    !isFiniteNum(rawTfrScale)
  ) {
    return fresh;
  }

  const rawCarePublicSeats = raw.carePublicSeats;
  const rawSemiBasementExposed = raw.semiBasementExposed;
  const rawCivicCareIndex = raw.civicCareIndex;
  if (
    (rawCarePublicSeats !== undefined && !isFiniteNum(rawCarePublicSeats)) ||
    (rawSemiBasementExposed !== undefined && !isFiniteNum(rawSemiBasementExposed)) ||
    (rawCivicCareIndex !== undefined && !isFiniteNum(rawCivicCareIndex))
  ) {
    return fresh;
  }

  const tfrScale = clamp(cleanZero(rawTfrScale), 0.7, 1.5);
  const guOut = [];
  for (let i = 0; i < 25; i++) {
    if (!Object.hasOwn(rawGu, i)) return fresh;
    const row = rawGu[i];
    if (!Array.isArray(row) || row.length < 10) return fresh;
    const nums = new Array(10);
    for (let c = 0; c < 10; c++) {
      if (!Object.hasOwn(row, c)) return fresh;
      const cell = row[c];
      if (!isFiniteNum(cell)) return fresh;
      nums[c] = cleanZero(cell);
    }
    const b = data.gus[i];
    guOut.push({
      emsArr: clamp(nums[0], 2.0, 15.0),
      emsSurv: clamp(nums[1], 0.01, 0.35),
      heatUnc: clamp(nums[2], 0, b.heatVuln),
      isoSimRate: clamp(nums[3], 0.10, 0.95),
      isoSurveyEqRate: clamp(nums[4], 0.10, 0.85),
      kidsUnc: clamp(nums[5], 0, b.kidsTotal * tfrScale),
      careShort: clamp(nums[6], 0, b.careKids * tfrScale),
      commuteMin: clamp(nums[7], 15.0, 80.0),
      commuteLong: clamp(nums[8], 0, b.commLong * 5 + 10000),
      floodWeakFar: clamp(nums[9], 0, b.floodWeak),
    });
  }

  const flashFloodAlertActive = Boolean(raw.flashFloodAlertActive);
  const heatwaveAlertActive = Boolean(raw.heatwaveAlertActive);
  const transitDisruptionActive = Boolean(raw.transitDisruptionActive);

  return {
    schema: SOCIAL_PROBLEMS_SCHEMA,
    week: cleanZero(rawWeek),
    data,
    bystanderCpr: clamp(cleanZero(rawBystanderCpr), 0.15, 0.80),
    responderAppShare: clamp(cleanZero(rawResponderAppShare), 0, 0.25),
    nightShelterOpenShare: clamp(cleanZero(rawNightShelterOpenShare), 0, 1),
    checkInCapacity: clamp(cleanZero(rawCheckInCapacity), 0, 500000),
    carePublicSeats: rawCarePublicSeats !== undefined ? clamp(cleanZero(rawCarePublicSeats), 0, 500000) : fresh.carePublicSeats,
    semiBasementExposed: rawSemiBasementExposed !== undefined ? clamp(cleanZero(rawSemiBasementExposed), 0, 250000) : fresh.semiBasementExposed,
    tfrScale,
    civicCareIndex: rawCivicCareIndex !== undefined ? clamp(cleanZero(rawCivicCareIndex), -0.5, 1.0) : 0,
    flashFloodAlertActive,
    heatwaveAlertActive,
    transitDisruptionActive,
    gu: guOut,
  };
}
