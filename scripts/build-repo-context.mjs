#!/usr/bin/env node
// Generates public/data/repo-context.json: a compact, strictly sourced digest of
// KO-OP's repository architecture, measured public data, and model estimates for
// the in-game phone AI app and external AI agents (Claude, GPT, Gemini, local LLM).
// Never includes secrets, personal data, real politician names, or commercial brands.
import fs from 'node:fs';
import { BOOT_JS_GUARD_KB, TOTAL_JS_GUARD_KB } from './lib/js-budget.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const clean = s => String(s ?? '').replace(/[\u2013\u2014\u00B7]/g, ',').replace(/\s+/g, ' ').trim();
const pct = (a, b, d = 1) => (b > 0 ? Number(((a / b) * 100).toFixed(d)) : 0);

export function buildRepoContext() {
  const pkg = readJson('package.json');
  const kSoc = readJson('public/data/social/korea-social.json');
  const sSoc = readJson('public/data/social/seoul-social.json');
  const kDemo = readJson('public/data/korea-demography.json');
  const kGov = readJson('public/data/gov/korea-gov.json');
  const sGov = readJson('public/data/gov/seoul-gov.json');
  const econNat = readJson('public/data/economy/national.json');
  const val = readJson('public/data/twin/validation.json');
  const srcs = readJson('public/data/twin/sources.json');
  const lm = readJson('public/data/landmarks-meta.json');

  // 1) National social & extinction risk (measured resident registry + Overture hospitals + estimated 2045 ratio)
  const colIdx = Object.fromEntries((kSoc.cols || []).map((c, i) => [c, i]));
  const units = (kSoc.units || []).map(u => ({
    name: u[colIdx.name],
    sido: u[colIdx.sido],
    pop: u[colIdx.pop],
    age0_4: u[colIdx.age0_4],
    age65p: u[colIdx.age65p],
    share65: pct(u[colIdx.age65p], u[colIdx.pop], 1),
    riskIndex: u[colIdx.riskIndex],
    riskClass: u[colIdx.riskClass],
    popRatio2045: u[colIdx.popRatio2045],
    hospitals: u[colIdx.hospitals],
    hospitalMin: u[colIdx.hospitalMin],
  }));

  const highestRiskUnits = [...units]
    .filter(u => Number.isFinite(u.riskIndex))
    .sort((a, b) => a.riskIndex - b.riskIndex)
    .slice(0, 8)
    .map(u => ({
      name: `${u.sido} ${u.name}`,
      pop: u.pop,
      share65Pct: u.share65,
      riskIndex: u.riskIndex,
      hospitals: u.hospitals,
      hospitalMin: u.hospitalMin,
    }));

  const longestHospitalUnits = [...units]
    .filter(u => Number.isFinite(u.hospitalMin))
    .sort((a, b) => b.hospitalMin - a.hospitalMin)
    .slice(0, 6)
    .map(u => ({
      name: `${u.sido} ${u.name}`,
      pop: u.pop,
      hospitals: u.hospitals,
      hospitalMin: u.hospitalMin,
    }));

  // 2) National demography scenarios (model estimates fitted to 2024 stats)
  const scNames = Object.keys(kDemo.scenarios || {});
  const demoScenarios = {};
  for (const k of scNames) {
    const sc = kDemo.scenarios[k];
    const ys = sc.years || [];
    const last = ys.length - 1;
    const i2045 = ys.indexOf(2045);
    demoScenarios[k] = {
      label: clean(sc.label || k),
      yearStart: ys[0],
      yearEnd: ys[last],
      popStart: sc.pop?.[0] ?? null,
      pop2045: i2045 >= 0 ? sc.pop?.[i2045] : null,
      popEnd: sc.pop?.[last] ?? null,
      tfrStart: sc.tfr?.[0] ?? null,
      share65StartPct: sc.share65?.[0] != null ? Number((sc.share65[0] * 100).toFixed(1)) : null,
      share65EndPct: sc.share65?.[last] != null ? Number((sc.share65[last] * 100).toFixed(1)) : null,
      medianAgeEnd: sc.medianAge?.[last] ?? null,
    };
  }

  // 3) National 17-province economy & commute disparity
  const provEcon = (econNat.guNames || []).map((name, i) => {
    const g = econNat.gu?.[i] || {};
    return {
      sido: name,
      residents: g.residents,
      jobs: g.jobs,
      meanWageMonth: g.meanWageMonth,
      pcGrdp: g.pcGrdp,
      rentRatio: g.rentRatio,
      commuteIn: g.commuteIn,
      commuteOut: g.commuteOut,
      netCommute: (g.commuteIn || 0) - (g.commuteOut || 0),
    };
  });
  const topWageProvs = [...provEcon].sort((a, b) => (b.meanWageMonth || 0) - (a.meanWageMonth || 0)).slice(0, 5);
  const lowWageProvs = [...provEcon].sort((a, b) => (a.meanWageMonth || 0) - (b.meanWageMonth || 0)).slice(0, 5);
  const seoulEcon = provEcon.find(p => p.sido === '서울') || provEcon[0] || null;

  // 4) Seoul 25-gu day/night living population & public service gap
  const seoulGus = (sGov.gus || []).map(g => {
    const night = g.pop?.night || 0;
    const day = g.pop?.day || 0;
    return {
      name: g.name,
      nightPop: night,
      dayPop: day,
      dayNightRatio: night > 0 ? Number((day / night).toFixed(2)) : null,
      hospitals: g.fac?.hospital ?? 0,
      schools: g.fac?.school ?? 0,
      stations: g.fac?.station ?? 0,
      libraries: g.fac?.library ?? 0,
    };
  });
  const topDayInflowGus = [...seoulGus].sort((a, b) => (b.dayNightRatio || 0) - (a.dayNightRatio || 0)).slice(0, 5);
  const bedroomGus = [...seoulGus].sort((a, b) => (a.dayNightRatio || 99) - (b.dayNightRatio || 99)).slice(0, 5);

  // 5) Seoul public facts (cardiac arrest, cooling shelters, smart check-in, semi-basement flood)
  const sf = sSoc.facts || {};
  const seoulFacts = {
    cardiacArrestTransported2022: sf.seoulOhca?.v ?? null,
    cardiacArrestHomeSharePct: sf.ohcaHomeShare?.v != null ? Number((sf.ohcaHomeShare.v * 100).toFixed(1)) : null,
    cardiacSurvivalKorea2025Pct: sf.ohcaSurvival?.v != null ? Number((sf.ohcaSurvival.v * 100).toFixed(1)) : null,
    bystanderCprKorea2025Pct: sf.bystanderCpr?.v != null ? Number((sf.bystanderCpr.v * 100).toFixed(1)) : null,
    coolingSheltersSeoul2025: sf.seoulShelters?.v ?? null,
    smartCheckInHouseholdsSeoul: sf.seoulCheckIn?.v ?? null,
    semiBasementHouseholdsSeoul: sf.semiBasement?.v ?? null,
    semiBasementFlood100mm: sf.semiBasement?.flood100 ?? null,
    semiBasementRepeatTopGus: sf.semiBasement?.repeatTop ?? [],
  };

  // 6) Digital twin coverage, validation groups & known repo limits
  const cov = val.coverage || {};
  const landmarkCount = Array.isArray(lm?.meta) ? lm.meta.length : (Array.isArray(lm) ? lm.length : Object.keys(lm || {}).length);
  const repoLimits = (val.limits || []).map(pair => ({
    ko: clean(Array.isArray(pair) ? pair[0] : pair),
    en: clean(Array.isArray(pair) ? pair[1] : ''),
  }));

  return {
    schema: 'koop.repo-context.v1',
    generatedBy: 'scripts/build-repo-context.mjs',
    repo: {
      name: pkg.name || 'koreaworld-rpg',
      repository: 'https://github.com/yj-yu/koreaworld-rpg',
      licenseCode: pkg.license || 'AGPL-3.0-or-later',
      licenseOwn3dAssets: 'CC-BY-SA-4.0',
      missionKo: '공공데이터로 다시 지은 실제 한국 시뮬레이터에서 나를 이해하고 세상을 이해한다. 실제와 다르면 사람과 AI가 함께 찾아 고친다.',
      missionEn: 'A realistic simulator of South Korea built from public data to help players understand themselves and the world. When the game differs from reality, people and AI fix it together.',
      godLensKo: '플레이어는 시뮬레이션 속 한국에 깃든 신의 시선으로 시민의 삶을 체험하고, 도시와 국가의 구조적 문제를 살펴보고, 정책과 시설의 변화를 시험한다.',
      inGameLabs: [
        { id: 'whatif', name: '만약에 타임머신', shortcut: 'Shift+Y', role: '동네에 시설을 더했을 때 몇 년 뒤 변화를 모형 추정으로 비교' },
        { id: 'gov', name: '시정 국정', shortcut: 'Shift+I', role: '서울 25개구와 전국 228개 시군구 공공서비스 만족도와 예산 배분 실험' },
        { id: 'social', name: '사회문제 실험실', shortcut: 'Shift+U', role: '응급, 폭염, 고립, 돌봄, 통근, 침수, 지역소멸 등 취약지 분석' },
        { id: 'twin', name: '디지털 트윈', shortcut: 'Shift+T', role: '실제 날씨, 대기질, 데이터 출처 18종과 공식 통계 검증 결과 확인' },
        { id: 'fix', name: '세상 고치기', shortcut: 'O', role: '건물, 간판, 도로 등 실제와 다른 점을 오픈소스 저장소에 제보' },
      ],
      architecture: {
        clientBundle: `src/ (Vite bundle, strict bootJS < ${BOOT_JS_GUARD_KB} KB, totalJS < ${TOTAL_JS_GUARD_KB} KB)`,
        lazyModules: 'public/ (phone, gov, economy, population, social, whatif, twin, god, npc, traffic-ext, nationsim)',
        gpuServerBackbone: 'research/nationsim/backbone.py (single RTX 5080 16 GB VRAM, HTTP+WS /healthz, /api/stats, /api/world, /api/chat, /api/context, /api/oracle)',
        aiConnector: 'public/phone/ai.js + window.__koopAgent (Claude, GPT, Gemini, OpenAI-compatible, RTX 5080 backbone, offline fallback)',
      },
    },
    digitalTwin: {
      measured: {
        buildings: cov.buildings ?? null,
        roads: cov.roads ?? null,
        heightSurveyedSharePct: cov.heightSurveyedShare != null ? Number((cov.heightSurveyedShare * 100).toFixed(2)) : null,
        heightEstimatedCount: cov.heightEstimated ?? null,
        landmarksRegistered: landmarkCount,
        publicDataSourcesCount: (srcs.sources || []).length,
        validationGroups: (val.groups || []).map(g => clean(g.title || g.name || g.id)),
      },
      knownLimits: repoLimits,
    },
    koreaIssues: {
      honestyNotice: '인구, 시설 위치, 재정 기준 등은 공개 통계 실측치이며, 2045~2052년 인구 전망, 서비스 만족도, 정책 효과는 KO-OP 시뮬레이션 모형 추정치입니다.',
      extinctionAndAging: {
        measured: {
          sigunguCount: kSoc.base?.units ?? units.length,
          totalPop: kSoc.base?.pop ?? null,
          age65Plus: kSoc.base?.o65 ?? null,
          age65SharePct: pct(kSoc.base?.o65 || 0, kSoc.base?.pop || 0, 2),
          age0to4: kSoc.base?.a04 ?? null,
          age0to4SharePct: pct(kSoc.base?.a04 || 0, kSoc.base?.pop || 0, 2),
          extinctionRiskUnits: kSoc.base?.risk ?? null,
          highRiskUnits: kSoc.base?.high ?? null,
          zeroOvertureHospitalUnits: kSoc.base?.noHosp ?? null,
          meanHospitalMin65Plus: kSoc.base?.meanMin65 ?? null,
          islandUnits: kSoc.base?.island ?? [],
          highestRiskSamples: highestRiskUnits,
          longestHospitalAccessSamples: longestHospitalUnits,
        },
        estimatedModel: {
          note: '2024년 통계에 맞춘 에이전트 기반 모형 추정이며 공식 인구추계가 아닙니다.',
          scenarios: demoScenarios,
        },
      },
      regionalEconomyAndCommute: {
        measuredAndModeled: {
          provincesCount: provEcon.length,
          cpiYoYBasePct: econNat.cpiYoY0 ?? null,
          oneRoomBaseWon: econNat.oneRoom0 ?? null,
          shopRentBaseWon: econNat.shopRent0 ?? null,
          seoulSummary: seoulEcon,
          topWageProvinces: topWageProvs.map(p => ({ sido: p.sido, meanWageMonth: p.meanWageMonth, rentRatio: p.rentRatio, netCommute: p.netCommute })),
          lowWageProvinces: lowWageProvs.map(p => ({ sido: p.sido, meanWageMonth: p.meanWageMonth, rentRatio: p.rentRatio, netCommute: p.netCommute })),
        },
      },
      nationalGovernance: {
        measuredAndModeled: {
          budgetBase: kGov.nation?.budget0 ?? null,
          budgetSource: clean(kGov.nation?.budgetSrc || ''),
          localShareBase: kGov.nation?.localShare0 ?? null,
          services: (kGov.services || []).map(s => s[1]),
          sectors: (kGov.sectors || []).map(s => s[1]),
        },
      },
      seoulCityStructure: {
        measured: {
          districtsCount: seoulGus.length,
          topDaytimeInflowGus: topDayInflowGus,
          bedroomGus: bedroomGus,
          publicSafetyAndCareFacts: seoulFacts,
        },
      },
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outPath = path.join(ROOT, 'public/data/repo-context.json');
  const ctx = buildRepoContext();
  const json = JSON.stringify(ctx, null, 2) + '\n';
  if (/[\u2013\u2014\u00B7]/.test(json)) {
    throw new Error('Forbidden punctuation (U+2013/U+2014/U+00B7) found in generated repo-context.json');
  }
  fs.writeFileSync(outPath, json, 'utf8');
  console.log(`[build-repo-context] wrote ${path.relative(ROOT, outPath)} (${(Buffer.byteLength(json) / 1024).toFixed(1)} KB)`);
}
