#!/usr/bin/env node
/**
 * SeoulSim, Deterministic Headless Urban Multi-Agent Benchmark Runner
 *
 * Usage:
 *   node scripts/run-npc-sim.mjs --seed 42 --district 강남구 --hours 24 --step-min 30 \
 *     --intervention clear|rain|festival --out /tmp/seoulsim.jsonl
 *
 * Reproducible Experiments:
 *   - Exp-1 (Weather Evacuation): compare `--intervention clear` vs `--intervention rain`
 *   - Exp-2 (Spatial Info Diffusion): `--intervention festival` (seed agent -> proximity rumor spread)
 *   - Exp-3 (Raw vs Joint-Audited Cohort A/B): pass `--citizens <raw.json>` vs `public/data/npc/seoul-citizens.json`
 *   - Exp-4 (Honorific & Persona Grounding): exact L0..L3 HVR & register coverage across interactions
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  mulberry32,
  hashString,
  distanceMeters,
  stepTowardWgs84,
  MemoryStream,
  scheduleActivity,
  NemotronBridge,
  selectSpawnRoster,
  SocialEngine,
  getNpcTemplates,
} from '../public/npc/core.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_CITIZENS_PATH = path.join(ROOT, 'public/data/npc/seoul-citizens.json');

function weatherAtHour(intervention, todHour) {
  if (intervention === 'rain') {
    if (todHour >= 10 && todHour < 18) return 'heavy_rain';
    if ((todHour >= 9 && todHour < 10) || (todHour >= 18 && todHour < 19.5)) return 'rain';
    return 'cloudy';
  }
  return 'clear';
}

function buildFestivalEvent(agents, district) {
  if (!agents.length) return null;
  // Place festival at the representative leisure anchor (park / plaza / hub) of the district cohort
  const anchor = agents[0].npc.anchors?.leisure || agents[0].npc.anchors?.shelter || agents[0].npc.anchors?.home;
  const label = anchor?.label
    ? `${anchor.label} 거리 축제`
    : '서울 한강,도심 거리 축제';
  return {
    type: 'festival',
    name: label,
    lat: anchor?.lat ?? 37.5665,
    lon: anchor?.lon ?? 126.9780,
    startHour: 11,
    endHour: 21,
  };
}

/**
 * Run a deterministic multi-agent simulation in Node (or programmatic tests).
 */
export async function runSimulation(options = {}) {
  const seed = Number.isFinite(options.seed) ? options.seed : 42;
  const district = options.district || '강남구';
  const hours = Number.isFinite(options.hours) ? options.hours : 24;
  const stepMin = Number.isFinite(options.stepMin) ? options.stepMin : 30;
  const intervention = options.intervention || 'clear';
  const tier = options.tier || 'tier0';
  const citizensPath = options.citizensPath || DEFAULT_CITIZENS_PATH;
  const outPath = options.outPath || null;

  const data = options.citizensData || JSON.parse(fs.readFileSync(citizensPath, 'utf8'));
  const allCitizens = Array.isArray(data.citizens) ? data.citizens : data;
  const matched = district === 'all'
    ? allCitizens
    : allCitizens.filter(c => c.districtShort === district || c.district === `서울-${district}` || c.district === district);

  if (matched.length === 0) {
    throw new Error(`No citizens matched district="${district}" in ${citizensPath}`);
  }

  const rng = mulberry32(seed);
  if (options.mode === 'social') {
    return runSocialMode({
      seed, district, hours, stepMin, intervention, tier, outPath, matched, rng,
      topic: options.topic || getNpcTemplates()?.soc?.tp?.[0] || '반포대교 무지개분수 야간쇼',
    });
  }

  const bridge = options.bridge || new NemotronBridge({
    tier,
    endpoint: options.endpoint,
    model: options.model,
    apiKey: options.apiKey,
  });

  // Initialize deterministic agent states
  const agents = matched.map((npc, idx) => {
    const start = npc.anchors?.home || { lat: 37.5665, lon: 126.9780, label: npc.districtShort };
    const memory = new MemoryStream({ maxMemories: 120 });
    memory.add({
      id: `init_${idx}`,
      text: `${npc.districtShort}에서 ${npc.occupation}으로 생활하며 ${npc.hobbies_and_interests || '산책'}을 즐긴다.`,
      timestamp: 0,
      importance: 0.75,
      lat: start.lat,
      lon: start.lon,
      tags: ['persona', npc.districtShort],
      source: 'background',
    });
    return {
      idx,
      npc,
      lat: start.lat,
      lon: start.lon,
      activity: 'home_rest',
      placeLabel: start.label,
      memory,
      lastChatStep: -10,
      awareStep: null,
    };
  });

  const baseFestival = intervention === 'festival' ? buildFestivalEvent(agents, district) : null;
  const seedCount = baseFestival ? Math.max(1, Math.min(agents.length - 1, Math.ceil(agents.length * 0.2))) : 0;
  if (baseFestival) {
    // Seed initial rumor at step 0 (08:00 announcement) into seed agents
    for (let i = 0; i < seedCount; i++) {
      agents[i].memory.add({
        text: `오늘 ${baseFestival.name}가 11시부터 열린다는 소식을 들었다.`,
        timestamp: 8 * 3600_000,
        importance: 0.95,
        lat: baseFestival.lat,
        lon: baseFestival.lon,
        tags: ['festival', 'rumor', 'seed'],
        source: 'announcement',
      });
      agents[i].awareStep = 0;
    }
  }

  const traceLines = [];
  const totalSteps = Math.floor((hours * 60) / stepMin);
  const stepSec = stepMin * 60;

  let totalDistanceM = 0;
  let daytimeAgentSteps = 0;
  let shelterAgentSteps = 0;
  let dialogueCount = 0;
  let violationCount = 0;
  let diffusionEvents = 0;
  const registerDistribution = { L0: 0, L1: 0, L2: 0, L3: 0 };
  const activityDistribution = {};
  const uniqueMemoryTexts = new Set();

  // Base virtual epoch: 2026-05-01T00:00:00+09:00 (deterministic, independent of wall clock)
  const simEpochMs = 0;

  for (let step = 0; step < totalSteps; step++) {
    const simMin = step * stepMin;
    const todHour = (simMin / 60) % 24;
    const nowMs = simEpochMs + simMin * 60_000;
    const weather = weatherAtHour(intervention, todHour);
    const isDaytimeWindow = todHour >= 8 && todHour < 20;

    // 1. Schedule & spatially move each agent
    for (const ag of agents) {
      const awareOfFestival = Boolean(baseFestival && ag.memory.hasTag('festival'));
      const agentEvent = baseFestival ? { ...baseFestival, aware: awareOfFestival } : null;
      const sched = scheduleActivity(ag.npc, todHour, weather, agentEvent);

      const prevAct = ag.activity;
      ag.activity = sched.activity;
      ag.placeLabel = sched.target?.label || ag.npc.districtShort;
      activityDistribution[ag.activity] = (activityDistribution[ag.activity] || 0) + 1;

      if (isDaytimeWindow) {
        daytimeAgentSteps++;
        if (ag.activity === 'rain_shelter') shelterAgentSteps++;
      }

      const distToTarget = distanceMeters(ag.lat, ag.lon, sched.target.lat, sched.target.lon);
      // Use Seoul Metro transit speed when commuting across districts (>1.5 km), else walking speed
      const effSpeedMps = distToTarget > 1500 && (ag.activity === 'commute_transit' || ag.activity === 'work_focus' || ag.activity === 'home_rest' || ag.activity === 'social_chat')
        ? 8.5
        : sched.speedMps;

      const mv = stepTowardWgs84(ag.lat, ag.lon, sched.target.lat, sched.target.lon, effSpeedMps * stepSec);
      ag.lat = mv.lat;
      ag.lon = mv.lon;
      totalDistanceM += mv.movedMeters;

      if (ag.activity !== prevAct) {
        const obsText = ag.activity === 'rain_shelter'
          ? `비가 내려 ${ag.placeLabel} 실내로 대피했다.`
          : `${String(Math.floor(todHour)).padStart(2, '0')}시에 ${ag.placeLabel}에서 ${ag.activity} 일정을 시작했다.`;
        ag.memory.add({
          text: obsText,
          timestamp: nowMs,
          importance: ag.activity === 'rain_shelter' ? 0.85 : 0.45,
          lat: ag.lat,
          lon: ag.lon,
          tags: [ag.activity, weather],
          source: 'transition',
        });
      }

      traceLines.push(JSON.stringify({
        type: 'tick',
        step,
        simMin,
        todHour: +todHour.toFixed(2),
        weather,
        uuid: ag.npc.uuid,
        district: ag.npc.districtShort,
        activity: ag.activity,
        lat: ag.lat,
        lon: ag.lon,
        placeLabel: ag.placeLabel,
        shelterSeeking: sched.shelterSeeking,
        festivalAware: awareOfFestival,
      }));
    }

    // 2. Proximity NPC-to-NPC encounters, Korean honorific dialogue & rumor diffusion
    if (todHour >= 8 && todHour <= 21.5 && agents.length >= 2) {
      // Encounter radius: 350m tight plaza/station OR 2400m neighborhood/corridor encounter during 30-min step
      const encounterRadiusM = district === 'all' ? 900 : 2600;
      const active = agents.filter(a => a.activity !== 'home_rest');
      for (let i = 0; i < active.length; i++) {
        for (let j = i + 1; j < active.length; j++) {
          const a = active[i];
          const b = active[j];
          if (step - a.lastChatStep < 2 || step - b.lastChatStep < 2) continue;
          const d = distanceMeters(a.lat, a.lon, b.lat, b.lon);
          if (d > encounterRadiusM) continue;

          // Prioritize diffusion encounters when one knows festival rumor and the other doesn't
          const aKnows = Boolean(baseFestival && a.memory.hasTag('festival'));
          const bKnows = Boolean(baseFestival && b.memory.hasTag('festival'));
          const isDiffusionCandidate = aKnows !== bKnows;
          const meetProb = isDiffusionCandidate ? 0.72 : (d < 500 ? 0.45 : 0.22);
          if (rng() > meetProb) continue;

          // Choose speaker (prefer informed speaker during diffusion)
          const speaker = (isDiffusionCandidate && bKnows && !aKnows) ? b : a;
          const listener = speaker === a ? b : a;
          speaker.lastChatStep = step;
          listener.lastChatStep = step;

          // Deterministic familiarity & social relation
          const pairHash = hashString(`${speaker.npc.uuid}:${listener.npc.uuid}`);
          const familiarity = +(((pairHash % 90) / 100)).toFixed(2);
          const relation = familiarity > 0.78 && Math.abs(speaker.npc.age - listener.npc.age) <= 4
            ? 'friend'
            : (speaker.activity === 'work_focus' && listener.activity === 'work_focus' ? 'colleague' : 'stranger');
          const setting = speaker.activity === 'work_focus' ? 'work' : (weather === 'heavy_rain' ? 'transit' : 'street');

          const retrieved = speaker.memory.retrieve({
            query: baseFestival ? `축제 ${speaker.npc.districtShort}` : `${weather} ${speaker.placeLabel}`,
            now: nowMs,
            lat: speaker.lat,
            lon: speaker.lon,
            topK: 3,
          });

          const dlg = await bridge.generateDialogue({
            npc: speaker.npc,
            interlocutor: {
              age: listener.npc.age,
              occupation: listener.npc.occupation,
              familiarity,
              relation,
            },
            worldCtx: {
              todHour,
              weather,
              activity: speaker.activity,
              placeLabel: speaker.placeLabel,
              nearbyLandmark: speaker.npc.anchors?.shelter?.label || speaker.placeLabel,
              lat: speaker.lat,
              lon: speaker.lon,
              setting,
              event: baseFestival && speaker.memory.hasTag('festival') ? baseFestival : null,
            },
            memories: retrieved,
            userUtterance: '안녕하세요, 오늘 근처 분위기 어떤가요?',
            rng,
          });

          dialogueCount++;
          registerDistribution[dlg.honorific.level] = (registerDistribution[dlg.honorific.level] || 0) + 1;
          if (!dlg.compliance.compliant) violationCount++;

          traceLines.push(JSON.stringify({
            type: 'dialogue',
            step,
            todHour: +todHour.toFixed(2),
            speakerUuid: speaker.npc.uuid,
            listenerUuid: listener.npc.uuid,
            distanceM: Math.round(d),
            expectedRegister: dlg.honorific.level,
            detectedRegister: dlg.compliance.detectedLevel,
            compliant: dlg.compliance.compliant,
            violation: dlg.compliance.violation,
            tierUsed: dlg.tierUsed,
            reply: dlg.reply,
          }));

          // Spatial information diffusion: festival rumor spreads from informed speaker to listener
          if (baseFestival && speaker.memory.hasTag('festival') && !listener.memory.hasTag('festival')) {
            listener.memory.add({
              text: `${speaker.npc.displayName}님께 ${baseFestival.name} 소식을 전해 들었다.`,
              timestamp: nowMs,
              importance: 0.9,
              lat: listener.lat,
              lon: listener.lon,
              tags: ['festival', 'rumor', 'diffused'],
              source: 'social_diffusion',
              actorId: speaker.npc.uuid,
            });
            listener.awareStep = step;
            diffusionEvents++;
            traceLines.push(JSON.stringify({
              type: 'diffusion',
              step,
              todHour: +todHour.toFixed(2),
              fromUuid: speaker.npc.uuid,
              toUuid: listener.npc.uuid,
              distanceM: Math.round(d),
              event: baseFestival.name,
            }));
          }
        }
      }
    }
  }

  let totalMemories = 0;
  let diffusionReachedCount = 0;
  for (const ag of agents) {
    totalMemories += ag.memory.size();
    for (const e of ag.memory.entries) uniqueMemoryTexts.add(e.text);
    if (baseFestival && ag.memory.hasTag('festival')) diffusionReachedCount++;
  }

  const summary = {
    type: 'summary',
    schemaVersion: 'seoulsim.trace.v1',
    seed,
    district,
    intervention,
    tier,
    hours,
    stepMin,
    agentCount: agents.length,
    tickCount: totalSteps,
    dialogueCount,
    hvr: dialogueCount > 0 ? +(violationCount / dialogueCount).toFixed(4) : 0,
    registerDistribution,
    activityDistribution,
    shelterStepCount: shelterAgentSteps,
    daytimeAgentSteps,
    shelterShiftRate: daytimeAgentSteps > 0 ? +(shelterAgentSteps / daytimeAgentSteps).toFixed(4) : 0,
    diffusionSeedCount: seedCount,
    diffusionReachedCount,
    diffusionReach: agents.length > 0 ? +(diffusionReachedCount / agents.length).toFixed(4) : 0,
    diffusionEvents,
    uniqueMemories: uniqueMemoryTexts.size,
    totalMemories,
    totalDistanceKm: +(totalDistanceM / 1000).toFixed(3),
  };

  // Compute deterministic SHA-256 over the entire JSONL trace (excluding any wall-clock timestamp)
  const bodyTrace = traceLines.join('\n') + '\n';
  const summaryLine = JSON.stringify(summary) + '\n';
  const fullTrace = bodyTrace + summaryLine;
  const determinismHash = crypto.createHash('sha256').update(fullTrace, 'utf8').digest('hex');
  summary.determinismHash = determinismHash;

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(path.resolve(outPath), fullTrace, 'utf8');
  }

  return { summary, traceLineCount: traceLines.length + 1 };
}

function runSocialMode({ seed, district, hours, stepMin, intervention, tier, outPath, matched, rng, topic }) {
  const T = getNpcTemplates();
  const social = new SocialEngine({ seed });
  const totalSteps = Math.floor((hours * 60) / stepMin);
  const stepSec = stepMin * 60;
  const traceLines = [];
  const memByUuid = new Map();

  const agents = matched.map((npc, idx) => {
    const start = npc.anchors?.home || { lat: 37.5665, lon: 126.978, label: npc.districtShort };
    const memory = new MemoryStream({ maxMemories: 120 });
    memory.add({
      id: `init_${idx}`,
      text: `${npc.districtShort}에서 ${npc.occupation}으로 생활하며 ${npc.hobbies_and_interests || '산책'}을 즐긴다.`,
      timestamp: 0,
      importance: 0.75,
      lat: start.lat,
      lon: start.lon,
      tags: ['persona', npc.districtShort],
    });
    memByUuid.set(npc.uuid, memory);
    return {
      idx, npc, lat: start.lat, lon: start.lon,
      activity: 'home_rest', placeLabel: start.label, target: start, memory,
    };
  });

  const uuids = agents.map(a => a.npc.uuid);
  const seedCount = Math.max(1, Math.min(agents.length - 1, Math.ceil(agents.length * 0.2)));
  for (let i = 0; i < seedCount; i++) {
    const ag = agents[i];
    const injEv = social.injectTopic(ag.npc, topic, {
      now: 0, memory: ag.memory, lat: ag.lat, lon: ag.lon, place: ag.placeLabel,
    });
    if (injEv) traceLines.push(JSON.stringify({ step: 0, todHour: 0, ...injEv }));
  }

  const spawnByZone = { subway: 0, commercial: 0, campus: 0, park: 0, residential: 0 };
  const regimeCounts = {};
  const registerDistribution = { L0: 0, L1: 0, L2: 0, L3: 0 };
  const diffusionCurve = [];
  let prevRegime = '';
  let prevReached = -1;
  let totalDistanceM = 0;

  for (let step = 0; step < totalSteps; step++) {
    const simMin = step * stepMin;
    const todHour = (simMin / 60) % 24;
    const nowSec = simMin * 60;
    const weather = weatherAtHour(intervention, todHour);

    const rosterRes = selectSpawnRoster(matched, {
      todHour, weather, zoneType: 'auto', activeEvent: social.activeTopic,
      district: district === 'all' ? undefined : district,
      limit: matched.length, seed: seed + step,
    });
    regimeCounts[rosterRes.regime] = (regimeCounts[rosterRes.regime] || 0) + 1;
    for (const [z, c] of Object.entries(rosterRes.stats.byZone || {})) {
      spawnByZone[z] = (spawnByZone[z] || 0) + c;
    }
    if (rosterRes.regime !== prevRegime) {
      traceLines.push(JSON.stringify({
        type: 'spawn_shift', schemaVersion: 'seoulsim.social.v1',
        step, todHour: +todHour.toFixed(2), fromRegime: prevRegime || 'init',
        toRegime: rosterRes.regime, modeLabel: rosterRes.modeLabel, weather,
        activeCount: rosterRes.roster.length, ...rosterRes.stats,
      }));
      prevRegime = rosterRes.regime;
    }

    const byId = new Map(rosterRes.roster.map(r => [r.npc.uuid, r]));
    for (const ag of agents) {
      const r = byId.get(ag.npc.uuid);
      if (!r) continue;
      ag.activity = T.sp.ra[r.regime] || 'social_chat';
      ag.target = r.target;
      ag.placeLabel = r.target.label;
      const distToTarget = distanceMeters(ag.lat, ag.lon, r.target.lat, r.target.lon);
      const effSpeed = distToTarget > 1500 ? 8.5 : (T.sp.rs[r.regime] || 1.18);
      const mv = stepTowardWgs84(ag.lat, ag.lon, r.target.lat, r.target.lon, effSpeed * stepSec);
      ag.lat = mv.lat;
      ag.lon = mv.lon;
      totalDistanceM += mv.movedMeters;
    }

    if (todHour >= 7.5 && todHour <= 22.0 && agents.length >= 2) {
      const { events } = social.stepSocialTick({
        agents, now: nowSec, rng,
        maxDistM: district === 'all' ? 1200 : 2800,
        cooldownSec: stepSec * 2.5,
        maxPairs: Math.max(3, Math.ceil(agents.length / 2)),
        todHour, weather,
        getMemory: npc => memByUuid.get(npc.uuid),
      });
      for (const ev of events) {
        if (ev.type === 'social_encounter') {
          registerDistribution[ev.expectedRegister] = (registerDistribution[ev.expectedRegister] || 0) + 1;
        }
        traceLines.push(JSON.stringify({ step, todHour: +todHour.toFixed(2), ...ev }));
      }
    }

    const reach = social.diffusionReach(social.activeTopic, uuids);
    if (reach.reached !== prevReached || step === totalSteps - 1 || step % 4 === 0) {
      diffusionCurve.push({
        step, todHour: +todHour.toFixed(2),
        reached: reach.reached, total: reach.total, rate: reach.rate,
      });
      prevReached = reach.reached;
    }
  }

  const graphSnap = social.snapshotGraph(uuids);
  traceLines.push(JSON.stringify(graphSnap));

  let totalMemories = 0;
  const uniqueMemoryTexts = new Set();
  for (const ag of agents) {
    totalMemories += ag.memory.size();
    for (const e of ag.memory.entries) uniqueMemoryTexts.add(e.text);
  }
  const zoneTotal = Object.values(spawnByZone).reduce((a, b) => a + b, 0) || 1;
  const spawnZoneShares = Object.fromEntries(
    Object.entries(spawnByZone).map(([z, c]) => [z, +(c / zoneTotal).toFixed(4)]),
  );

  const summary = {
    type: 'summary',
    schemaVersion: 'seoulsim.social.v1',
    mode: 'social',
    seed, district, intervention, topic: social.activeTopic, tier, hours, stepMin,
    agentCount: agents.length,
    tickCount: totalSteps,
    edges: graphSnap.edges.length,
    meanAffinity: graphSnap.meanAffinity,
    clusteringProxy: graphSnap.clusteringProxy,
    encounters: graphSnap.encounters,
    diffusionSeedCount: seedCount,
    diffusionHops: graphSnap.diffusionHops,
    diffusionReachedCount: graphSnap.diffusionReached,
    diffusionReach: graphSnap.diffusionRate,
    diffusionCurve,
    spawnByZone,
    spawnZoneShares,
    regimeCounts,
    npcToNpcHvr: graphSnap.npcToNpcHvr,
    hvr: graphSnap.npcToNpcHvr,
    registerDistribution,
    uniqueMemories: uniqueMemoryTexts.size,
    totalMemories,
    totalDistanceKm: +(totalDistanceM / 1000).toFixed(3),
  };

  const bodyTrace = traceLines.join('\n') + '\n';
  const fullTrace = bodyTrace + JSON.stringify(summary) + '\n';
  summary.determinismHash = crypto.createHash('sha256').update(fullTrace, 'utf8').digest('hex');

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(path.resolve(outPath), fullTrace, 'utf8');
  }

  return { summary, traceLineCount: traceLines.length + 1 };
}

function parseArgs(argv) {
  const args = {
    mode: 'standard',
    topic: null,
    seed: 42,
    district: '강남구',
    hours: 24,
    stepMin: 30,
    intervention: 'clear',
    tier: 'tier0',
    citizensPath: DEFAULT_CITIZENS_PATH,
    outPath: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode' && argv[i + 1]) args.mode = argv[++i];
    else if (a === '--topic' && argv[i + 1]) args.topic = argv[++i];
    else if (a === '--seed' && argv[i + 1]) args.seed = Number(argv[++i]);
    else if (a === '--district' && argv[i + 1]) args.district = argv[++i];
    else if (a === '--hours' && argv[i + 1]) args.hours = Number(argv[++i]);
    else if (a === '--step-min' && argv[i + 1]) args.stepMin = Number(argv[++i]);
    else if (a === '--intervention' && argv[i + 1]) args.intervention = argv[++i];
    else if (a === '--tier' && argv[i + 1]) args.tier = argv[++i];
    else if (a === '--endpoint' && argv[i + 1]) args.endpoint = argv[++i];
    else if (a === '--model' && argv[i + 1]) args.model = argv[++i];
    else if (a === '--citizens' && argv[i + 1]) args.citizensPath = path.resolve(argv[++i]);
    else if (a === '--out' && argv[i + 1]) args.outPath = argv[++i];
  }
  return args;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(process.argv);
  const { summary } = await runSimulation(args);
  console.log(JSON.stringify(summary, null, 2));
}
