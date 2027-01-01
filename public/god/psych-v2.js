// Stage-2 Ecological Play Psychometrics module (schema: "koop.psych.v2").
// Extends public/god/playlog.js, vignette.js, and me.js without touching the main render bundle:
//   - Stream A: 4-item non-motor MIMIC DIF anchors + weekly gaming hours
//   - Stream B: Within-subject balanced 12-block RC-Vignette crowd-norm schedule + RT logging
//   - Stream C: 1-minute DSEM intensive longitudinal bins (speed CV, crowd distance, crosswalk compliance,
//               rain-shelter latency, gentle FPS quality gate)
//   - Stream D: 90-second two-block neutral motor calibration tutorial (m1, m2 split-half) +
//               continuous Alter-Ego counterfactual delta sliders [-1, +1]
// Local-first privacy: stored only in localStorage, never transmitted automatically, zero PII or raw coordinates.

export const SCHEMA_V2 = 'koop.psych.v2';
export const STORAGE_KEY = 'seoulworld-rpg.psych.v2';
const MAX_BINS = 120;
const MAX_SJT = 400;

export const FORBIDDEN_PII_KEYS = Object.freeze([
  'name', 'display_name', 'email', 'phone', 'ip', 'ip_address', 'address',
  'lat', 'lon', 'latitude', 'longitude', 'exact_x', 'exact_z', 'pos',
  'user_id', 'player_id', 'device_id', 'cookie', 'raw_cells', 'uuid',
]);
const FORBIDDEN_SET = new Set(FORBIDDEN_PII_KEYS);

// Four non-motor everyday caution and deliberation items (gaming-invariant MIMIC DIF anchor A_i).
export const NON_MOTOR_ANCHORS = Object.freeze([
  { id: 0, dir: 1, ko: '일기예보에 비 소식이 있으면 번거로워도 우산을 챙겨 나간다', en: 'I bring an umbrella when rain is forecast even if inconvenient' },
  { id: 1, dir: 1, ko: '횡단보도 신호가 깜박이기 시작하면 뛰지 않고 다음 신호를 기다린다', en: 'I wait for the next signal when a crosswalk light starts blinking' },
  { id: 2, dir: -1, ko: '처음 가는 동네에서는 안내판이나 지도를 확인하지 않고 감으로 걷는다', en: 'In an unfamiliar area I walk by gut feeling without checking signs' },
  { id: 3, dir: 1, ko: '예정보다 큰 지출을 할 때는 하루 이상 생각해 본 뒤 결정한다', en: 'Before an unplanned expense I pause to think before deciding' },
]);

// Continuous Alter-Ego counterfactual delta dimensions [-1.0, +1.0]:
// -1.0 = much less in real life than in virtual city, 0.0 = same as virtual play, +1.0 = much more in real life.
export const AE_DIMENSIONS = Object.freeze([
  { key: 'rain_caution', ko: '비 올 때 실내 대피 성향', lo: '현실에선 덜 피함', hi: '현실에선 더 빨리 피함' },
  { key: 'social_approach', ko: '낯선 이웃에게 먼저 말 걸기', lo: '현실에선 더 조용함', hi: '현실에선 더 먼저 건넴' },
  { key: 'rule_compliance', ko: '신호 준수 및 질서 지키기', lo: '현실에선 덜 엄격함', hi: '현실에선 더 철저함' },
  { key: 'discretionary_spend', ko: '카페나 즉흥 소비 성향', lo: '현실에선 더 아낌', hi: '현실에선 더 자주 씀' },
]);

const D = typeof document !== 'undefined' ? document : null;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round3 = x => (Number.isFinite(x) ? +x.toFixed(3) : null);

function mulberry32(seed) {
  let a = (seed >>> 0) || 1337;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generate a counterbalanced 12-block within-subject RC-Vignette schedule (6 lo, 6 hi). */
export function generateRcSchedule(seed = 2026) {
  const arr = ['lo', 'lo', 'lo', 'lo', 'lo', 'lo', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi'];
  const rnd = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function emptyBin(t) {
  return {
    t,
    active_s: 0,
    dist_m: 0,
    speeds: [],
    new_cells: 0,
    social: 0,
    help: 0,
    aggro: 0,
    done: 0,
    shop: 0,
    rain_in: 0,
    rain_out: 0,
    heat_in: 0,
    heat_out: 0,
    rain_shelter_latency_s: null,
    crowd_dists: [],
    near_npc_samples: [],
    cw_ok: 0,
    cw_total: 0,
    fps_samples: [],
  };
}

function finalizeBin(b) {
  const sp = b.speeds || [];
  let speedMean = null, speedCv = null;
  if (sp.length >= 1) {
    const m = sp.reduce((a, v) => a + v, 0) / sp.length;
    speedMean = round3(m);
    if (sp.length >= 2 && m > 0.05) {
      const sd = Math.sqrt(sp.reduce((a, v) => a + (v - m) ** 2, 0) / sp.length);
      speedCv = round3(sd / m);
    } else {
      speedCv = 0;
    }
  }
  const cd = (b.crowd_dists || []).slice().sort((x, y) => x - y);
  const crowdMedian = cd.length ? round3(cd[Math.floor(cd.length / 2)]) : null;
  const nearMean = b.near_npc_samples?.length
    ? round3(b.near_npc_samples.reduce((a, v) => a + v, 0) / b.near_npc_samples.length)
    : null;
  const fpsMean = b.fps_samples?.length
    ? round3(b.fps_samples.reduce((a, v) => a + v, 0) / b.fps_samples.length)
    : null;
  return {
    t: b.t,
    active_s: Math.round(b.active_s || 0),
    dist_m: round3(b.dist_m || 0),
    speed_mean: speedMean,
    speed_cv: speedCv,
    new_cells: b.new_cells || 0,
    social: b.social || 0,
    help: b.help || 0,
    aggro: b.aggro || 0,
    done: b.done || 0,
    shop: b.shop || 0,
    rain_in: b.rain_in || 0,
    rain_out: b.rain_out || 0,
    heat_in: b.heat_in || 0,
    heat_out: b.heat_out || 0,
    rain_shelter_latency_s: b.rain_shelter_latency_s != null ? round3(b.rain_shelter_latency_s) : null,
    crowd_dist_m: crowdMedian,
    near_npc_25m: nearMean,
    crosswalk_comply: b.cw_total > 0 ? round3(b.cw_ok / b.cw_total) : null,
    crosswalk_obs: b.cw_total || 0,
    fps_mean: fpsMean,
  };
}

function emptyState(seed = Date.now() & 0xfffffff) {
  return {
    v: 2,
    seed,
    consent: false,
    gamerHoursPerWeek: null,
    anchors: {},
    anchorRtMs: {},
    aeDelta: { rain_caution: 0, social_approach: 0, rule_compliance: 0, discretionary_spend: 0 },
    rcSchedule: generateRcSchedule(seed),
    rcCursor: 0,
    sjtRt: [],
    motor: { b1: null, b2: null },
    bins: [],
    curBin: null,
    activeSecTotal: 0,
    fpsAll: [],
  };
}

let S = null;
let dirty = false;
let lastPos = null;
let rainOnsetSec = null;
let lastOnRoad = false;

function load() {
  if (S) return S;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) S = JSON.parse(raw);
    }
  } catch {}
  if (!S || S.v !== 2) S = emptyState();
  S.anchors ||= {};
  S.anchorRtMs ||= {};
  S.aeDelta ||= { rain_caution: 0, social_approach: 0, rule_compliance: 0, discretionary_spend: 0 };
  if (!Array.isArray(S.rcSchedule) || S.rcSchedule.length !== 12) S.rcSchedule = generateRcSchedule(S.seed || 2026);
  S.rcCursor ||= 0;
  S.sjtRt ||= [];
  S.motor ||= { b1: null, b2: null };
  S.bins ||= [];
  S.fpsAll ||= [];
  return S;
}

export function save() {
  if (!dirty || !S) return;
  dirty = false;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
  } catch {}
}

export function resetPsychV2(seed = Date.now() & 0xfffffff) {
  S = emptyState(seed);
  lastPos = null;
  rainOnsetSec = null;
  lastOnRoad = false;
  dirty = true;
  save();
  return S;
}

export function getState() {
  return load();
}

function ensureBin() {
  const st = load();
  const idx = Math.floor((st.activeSecTotal || 0) / 60);
  if (!st.curBin) {
    st.curBin = emptyBin(idx);
    return st.curBin;
  }
  if (st.curBin.t !== idx) {
    st.bins.push(finalizeBin(st.curBin));
    if (st.bins.length > MAX_BINS) st.bins.shift();
    st.curBin = emptyBin(idx);
  }
  return st.curBin;
}

/**
 * Ingest one 10-second telemetry tick (called by playlog.js or unit tests).
 * Only relative movement deltas and aggregated proximity statistics are stored; raw x/z never leave memory.
 */
export function tick10s(sample = {}) {
  const st = load();
  const dt = clamp(Number(sample.dtSec) || 10, 1, 60);
  const bin = ensureBin();
  bin.active_s += dt;
  st.activeSecTotal = (st.activeSecTotal || 0) + dt;

  // Relative displacement and speed (raw x/z kept transient in closure only, never persisted)
  let dist = Number(sample.distM);
  if (!Number.isFinite(dist) && Number.isFinite(sample.x) && Number.isFinite(sample.z)) {
    if (lastPos) {
      const d = Math.hypot(sample.x - lastPos.x, sample.z - lastPos.z);
      // Ignore teleports (> 250 m in 10s) so speed_cv stays clean
      dist = d <= 250 ? d : 0;
    } else {
      dist = 0;
    }
    lastPos = { x: sample.x, z: sample.z };
  }
  if (Number.isFinite(dist) && dist >= 0) {
    bin.dist_m += dist;
    bin.speeds.push(dist / dt);
  }

  if (sample.newCell) bin.new_cells += 1;

  // Weather shelter + rain-shelter latency
  const wx = sample.weather || '';
  const sheltered = !!sample.sheltered;
  if (wx === 'rain' || wx === 'snow') {
    if (sheltered) {
      bin.rain_in += 1;
      if (rainOnsetSec != null && bin.rain_shelter_latency_s == null) {
        bin.rain_shelter_latency_s = Math.max(0, st.activeSecTotal - rainOnsetSec);
        rainOnsetSec = null;
      }
    } else {
      bin.rain_out += 1;
      if (rainOnsetSec == null) rainOnsetSec = st.activeSecTotal;
    }
  } else {
    rainOnsetSec = null;
    if (wx === 'heat') {
      if (sheltered) bin.heat_in += 1;
      else bin.heat_out += 1;
    }
  }

  // Crowd proximity (median horizontal distance to nearby NPCs within 25m)
  if (Number.isFinite(sample.crowdDistM) && sample.crowdDistM >= 0) {
    bin.crowd_dists.push(sample.crowdDistM);
  }
  if (Number.isFinite(sample.nearNpc25m) && sample.nearNpc25m >= 0) {
    bin.near_npc_samples.push(sample.nearNpc25m);
  }

  // Road / crosswalk signal compliance transition
  if (typeof sample.onRoad === 'boolean') {
    if (sample.onRoad && !lastOnRoad && typeof sample.pedGreen === 'boolean') {
      bin.cw_total += 1;
      if (sample.pedGreen) bin.cw_ok += 1;
    }
    lastOnRoad = sample.onRoad;
  }

  if (Number.isFinite(sample.fps) && sample.fps > 0 && sample.fps < 240) {
    bin.fps_samples.push(sample.fps);
    st.fpsAll.push(sample.fps);
    if (st.fpsAll.length > 180) st.fpsAll.shift();
  }

  dirty = true;
  if ((st.activeSecTotal | 0) % 30 === 0) save();
  return bin;
}

/** Record an instantaneous gameplay event into the current 1-minute DSEM bin. */
export function recordEvent(kind) {
  const bin = ensureBin();
  if (kind === 'social' || kind === 'help' || kind === 'aggro' || kind === 'done' || kind === 'shop') {
    bin[kind] = (bin[kind] || 0) + 1;
    dirty = true;
    save();
  }
}

/** Gentle 10-frame rAF burst to measure client FPS without adding a permanent frame loop. */
export function sampleFpsOnce() {
  if (typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    let n = 0;
    const t0 = performance.now();
    function step() {
      n += 1;
      if (n >= 10) {
        const dt = performance.now() - t0;
        const fps = dt > 1 ? clamp((n * 1000) / dt, 1, 144) : 60;
        const st = load();
        const bin = ensureBin();
        bin.fps_samples.push(fps);
        st.fpsAll.push(fps);
        if (st.fpsAll.length > 180) st.fpsAll.shift();
        dirty = true;
        resolve(round3(fps));
        return;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

/** Peek the next counterbalanced RC-Vignette crowd-norm condition ('lo' or 'hi'). */
export function peekRcCondition() {
  const st = load();
  return st.rcSchedule[st.rcCursor % st.rcSchedule.length];
}

/** Record one contextual vignette / SJT response with latency and RC crowd-norm tag. */
export function recordVignetteResponse({ sid, choice, rtMs = null, thetaCond = null, choiceScore = null }) {
  const st = load();
  const cond = thetaCond === 'lo' || thetaCond === 'hi' ? thetaCond : peekRcCondition();
  if (thetaCond === 'lo' || thetaCond === 'hi' || st.consent) {
    st.rcCursor = (st.rcCursor || 0) + 1;
  }
  const tMin = Math.floor((st.activeSecTotal || 0) / 60);
  st.sjtRt.push({
    sid: String(sid || ''),
    choice: Number.isInteger(choice) ? choice : -1,
    rt_ms: Number.isFinite(rtMs) ? Math.max(0, Math.round(rtMs)) : null,
    theta_cond: cond,
    score: Number.isFinite(choiceScore) ? round3(choiceScore) : null,
    t_min: tMin,
  });
  if (st.sjtRt.length > MAX_SJT) st.sjtRt.shift();
  dirty = true;
  save();
  return st.sjtRt[st.sjtRt.length - 1];
}

/** Compute within-subject RC-Vignette conformity summary across lo vs hi crowd-norm blocks. */
export function computeConformitySummary(sjtRt = null) {
  const list = sjtRt || load().sjtRt || [];
  const lo = list.filter(r => r.theta_cond === 'lo');
  const hi = list.filter(r => r.theta_cond === 'hi');
  const rts = list.map(r => r.rt_ms).filter(v => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  const medianRt = rts.length ? rts[Math.floor(rts.length / 2)] : null;
  const loScores = lo.map(r => r.score).filter(Number.isFinite);
  const hiScores = hi.map(r => r.score).filter(Number.isFinite);
  let meanLo = null, meanHi = null, etaRaw = null;
  if (loScores.length && hiScores.length) {
    meanLo = loScores.reduce((a, v) => a + v, 0) / loScores.length;
    meanHi = hiScores.reduce((a, v) => a + v, 0) / hiScores.length;
    // Standardized contrast across symmetric theta_lo = -0.85, theta_hi = +0.85 (span = 1.70)
    etaRaw = clamp((meanHi - meanLo) / 1.70, -0.5, 1.0);
  }
  return {
    n_total: list.length,
    n_lo: lo.length,
    n_hi: hi.length,
    median_rt_ms: medianRt,
    mean_lo: round3(meanLo),
    mean_hi: round3(meanHi),
    eta_raw: round3(etaRaw),
  };
}

/** Set one non-motor MIMIC anchor response (1..5 Likert) and optional RT. */
export function setAnchorResponse(id, val, rtMs = null) {
  const st = load();
  if (!NON_MOTOR_ANCHORS.some(a => a.id === id) || !(val >= 1 && val <= 5)) return false;
  st.anchors[id] = Math.round(val);
  if (Number.isFinite(rtMs)) st.anchorRtMs[id] = Math.max(0, Math.round(rtMs));
  dirty = true;
  save();
  return true;
}

/** Compute standardized non-motor MIMIC anchor composite score A_i in [-2, +2]. */
export function computeAnchorScore(anchors = null) {
  const map = anchors || load().anchors || {};
  const vals = [];
  for (const item of NON_MOTOR_ANCHORS) {
    const raw = map[item.id];
    if (raw >= 1 && raw <= 5) {
      const keyed = item.dir > 0 ? raw : 6 - raw;
      vals.push((keyed - 3.0) / 1.0);
    }
  }
  return {
    answered: vals.length,
    total: NON_MOTOR_ANCHORS.length,
    score_z: vals.length ? round3(vals.reduce((a, v) => a + v, 0) / vals.length) : null,
  };
}

/** Set continuous Alter-Ego counterfactual delta slider in [-1.0, +1.0]. */
export function setAlterEgoDelta(key, val) {
  const st = load();
  if (!AE_DIMENSIONS.some(d => d.key === key)) return false;
  const num = clamp(Number(val) || 0, -1, 1);
  st.aeDelta[key] = +num.toFixed(2);
  dirty = true;
  save();
  return true;
}

export function setGamerHoursPerWeek(hours) {
  const st = load();
  if (hours === '' || hours == null) st.gamerHoursPerWeek = null;
  else {
    const h = Number(hours);
    st.gamerHoursPerWeek = Number.isFinite(h) && h >= 0 ? +Math.min(100, h).toFixed(1) : null;
  }
  dirty = true;
  save();
}

export function setConsent(on) {
  const st = load();
  st.consent = !!on;
  dirty = true;
  save();
}

/** Score a single 45-second neutral park motor calibration block (pure function). */
export function scoreMotorBlock({ elapsedSec, waypointsHit, totalWaypoints = 4, pathLenM, optLenM }) {
  const cap = 45.0;
  const sec = clamp(Number(elapsedSec) || cap, 1.0, cap);
  const hit = clamp(Math.round(waypointsHit || 0), 0, totalWaypoints);
  const opt = Math.max(1.0, Number(optLenM) || 40.0);
  const path = Math.max(opt, Number(pathLenM) || opt);
  const pathEff = clamp(opt / path, 0.05, 1.0);
  const completion = hit / Math.max(1, totalWaypoints);
  // Standardized proficiency proxy: faster completion + tighter path -> higher motor proficiency g_i
  const speedNorm = clamp((cap - sec) / cap, 0, 1);
  const score = round3((0.55 * speedNorm + 0.30 * pathEff + 0.15 * completion - 0.5) * 3.0);
  return {
    elapsed_sec: round3(sec),
    waypoints_hit: hit,
    total_waypoints: totalWaypoints,
    path_eff: round3(pathEff),
    motor_score: score,
  };
}

/** Record one completed motor tutorial block (blockIdx 1 or 2). */
export function recordMotorBlock(blockIdx, metrics) {
  const st = load();
  const scored = scoreMotorBlock(metrics);
  if (blockIdx === 1) st.motor.b1 = scored;
  else if (blockIdx === 2) st.motor.b2 = scored;
  dirty = true;
  save();
  return scored;
}

/** Summarize split-half motor tutorial blocks (m1, m2) for MIMIC DIF disattenuation. */
export function computeMotorSummary(motor = null) {
  const m = motor || load().motor || {};
  const b1 = m.b1 || null, b2 = m.b2 || null;
  const complete = !!(b1 && b2);
  const mBar = complete ? round3(0.5 * (b1.motor_score + b2.motor_score)) : null;
  const diffAbs = complete ? round3(Math.abs(b1.motor_score - b2.motor_score)) : null;
  return {
    completed_blocks: (b1 ? 1 : 0) + (b2 ? 1 : 0),
    complete,
    tutorial_m1_sec: b1?.elapsed_sec ?? null,
    tutorial_m2_sec: b2?.elapsed_sec ?? null,
    path_eff_1: b1?.path_eff ?? null,
    path_eff_2: b2?.path_eff ?? null,
    m1_score: b1?.motor_score ?? null,
    m2_score: b2?.motor_score ?? null,
    m_bar: mBar,
    split_half_diff_abs: diffAbs,
  };
}

/** Compute AR(1) DSEM state-trait summary over finalized + active 1-minute bins (pure function). */
export function computeDsemSummary(bins = null) {
  const list = bins || getAllBins();
  const activeMins = list.filter(b => (b.active_s || 0) >= 20);
  // Composite per-minute behavioral activity index (log-scaled distance + social/help/explore events)
  const series = activeMins.map(b =>
    Math.log1p(Math.max(0, b.dist_m || 0)) * 0.45
    + (b.new_cells || 0) * 0.60
    + ((b.social || 0) + (b.help || 0) + (b.done || 0)) * 0.50
    - (b.aggro || 0) * 0.40
  );
  const T = series.length;
  let traitMu = null, withinSd = null, ar1Phi = null;
  if (T >= 1) {
    const mu = series.reduce((a, v) => a + v, 0) / T;
    traitMu = round3(mu);
    const centered = series.map(v => v - mu);
    const var0 = centered.reduce((a, v) => a + v * v, 0) / Math.max(1, T);
    withinSd = round3(Math.sqrt(var0));
    if (T >= 4 && var0 > 1e-8) {
      let cov1 = 0;
      for (let i = 1; i < T; i++) cov1 += centered[i] * centered[i - 1];
      cov1 /= (T - 1);
      ar1Phi = round3(clamp(cov1 / var0, -0.95, 0.95));
    }
  }
  const lat = list.map(b => b.rain_shelter_latency_s).filter(Number.isFinite);
  const crowd = list.map(b => b.crowd_dist_m).filter(Number.isFinite).sort((a, b) => a - b);
  const cwOk = list.reduce((a, b) => a + (b.crosswalk_obs > 0 && b.crosswalk_comply != null ? b.crosswalk_comply * b.crosswalk_obs : 0), 0);
  const cwTot = list.reduce((a, b) => a + (b.crosswalk_obs || 0), 0);
  const fpsVals = list.map(b => b.fps_mean).filter(Number.isFinite);
  const fpsMean = fpsVals.length ? round3(fpsVals.reduce((a, v) => a + v, 0) / fpsVals.length) : null;
  return {
    n_bins_1m: list.length,
    active_minutes: T,
    trait_mu_est: traitMu,
    within_state_sd: withinSd,
    ar1_phi_est: ar1Phi,
    mean_rain_shelter_latency_s: lat.length ? round3(lat.reduce((a, v) => a + v, 0) / lat.length) : null,
    median_crowd_dist_m: crowd.length ? round3(crowd[Math.floor(crowd.length / 2)]) : null,
    crosswalk_comply_rate: cwTot > 0 ? round3(cwOk / cwTot) : null,
    crosswalk_obs: cwTot,
    fps_mean: fpsMean,
  };
}

export function getAllBins() {
  const st = load();
  const out = st.bins.slice();
  if (st.curBin && (st.curBin.active_s || 0) > 0) out.push(finalizeBin(st.curBin));
  return out;
}

/** Recursively scan any JS object for forbidden PII or fine-coordinate keys. */
export function scanForbiddenPII(obj, prefix = '', depth = 0) {
  if (depth > 32) return [`excessive nesting depth at ${prefix || '<root>'}`];
  const bad = [];
  if (obj && typeof obj === 'object') {
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) bad.push(...scanForbiddenPII(obj[i], `${prefix}[${i}]`, depth + 1));
    } else {
      for (const [k, v] of Object.entries(obj)) {
        const kl = String(k).toLowerCase();
        const full = prefix ? `${prefix}.${k}` : String(k);
        if (FORBIDDEN_SET.has(kl)) bad.push(`forbidden PII key: ${full}`);
        bad.push(...scanForbiddenPII(v, full, depth + 1));
      }
    }
  }
  return bad;
}

/** Build the complete Stage-2 anonymized JSON export (schema: "koop.psych.v2"). */
export function buildPsychV2Payload({ est = null, demo = {}, corr = {}, eco = null, optIn = false } = {}) {
  const st = load();
  const bins = getAllBins();
  const dsem = computeDsemSummary(bins);
  const motor = computeMotorSummary(st.motor);
  const anchors = computeAnchorScore(st.anchors);
  const rc = computeConformitySummary(st.sjtRt);
  const band = Number.isInteger(demo.band) && demo.band >= 0 && demo.band <= 4 ? demo.band : 1;
  const sx = demo.sx === 0 || demo.sx === 1 ? demo.sx : null;
  const fpsAll = st.fpsAll?.length
    ? round3(st.fpsAll.reduce((a, v) => a + v, 0) / st.fpsAll.length)
    : dsem.fps_mean;
  const cleanCorr = {};
  if (corr.rain && corr.rain !== 'auto') cleanCorr.rain = corr.rain;
  if (corr.social && corr.social !== 'auto') cleanCorr.social = corr.social;
  if (corr.spend && corr.spend !== 'auto') cleanCorr.spend = corr.spend;

  const payload = {
    schema: SCHEMA_V2,
    optIn: !!(optIn || st.consent),
    privacy: {
      pii: false,
      spatialBinMeters: 500,
      localOnlyDefault: true,
      irbConsentChecked: !!(optIn || st.consent),
    },
    stratum: {
      band,
      sx,
      alone: !!demo.alone,
      gamer_hours_per_week: st.gamerHoursPerWeek,
      is_non_gamer_quota: st.gamerHoursPerWeek != null ? st.gamerHoursPerWeek < 1.0 : null,
    },
    big5: est?.mu ? { mu: est.mu.map(v => +v.toFixed(3)), rel: est.rel.map(v => +v.toFixed(3)) } : null,
    behavior_summary: eco ? {
      hours: eco.hours,
      exploreCells500m: eco.exploreCells500m,
      exploreRate: eco.exploreRate,
      socialRate: eco.socialRate,
      helpRate: eco.helpRate,
      shopRate: eco.shopRate,
      rainShelterRate: eco.rainShelterRate,
      heatShelterRate: eco.heatShelterRate,
    } : null,
    anchors: {
      responses: { ...st.anchors },
      rt_ms: { ...st.anchorRtMs },
      summary: anchors,
    },
    rc_vignettes: {
      summary: rc,
      trials: st.sjtRt.slice(-120),
    },
    motor_tutorial: motor,
    dsem_summary: dsem,
    bins_1m: bins,
    alter_ego: {
      continuous_delta: { ...st.aeDelta },
      categorical_corrections: cleanCorr,
    },
    quality_gates: {
      active_minutes: dsem.active_minutes,
      fps_mean: fpsAll,
      passes_15m_gate: dsem.active_minutes >= 15,
      passes_10fps_gate: fpsAll == null ? null : fpsAll >= 10,
      tutorial_complete: motor.complete,
      anchors_complete: anchors.answered === NON_MOTOR_ANCHORS.length,
    },
  };

  const piiErrors = scanForbiddenPII(payload);
  if (piiErrors.length) throw new Error(`koop.psych.v2 privacy violation: ${piiErrors.join(', ')}`);
  return payload;
}

/** Validate a koop.psych.v2 payload (client pre-flight and Node/CI verification). */
export function validatePsychV2Payload(rec) {
  const errors = [];
  if (!rec || typeof rec !== 'object') return { ok: false, errors: ['record must be an object'] };
  if (rec.schema !== SCHEMA_V2) errors.push(`expected schema=${SCHEMA_V2}, got ${rec.schema}`);
  errors.push(...scanForbiddenPII(rec));
  if (!rec.privacy || rec.privacy.pii !== false || !(rec.privacy.spatialBinMeters >= 500)) {
    errors.push('privacy contract violated (pii must be false and spatialBinMeters >= 500)');
  }
  if (!Array.isArray(rec.bins_1m)) errors.push('bins_1m must be an array');
  if (!rec.motor_tutorial || typeof rec.motor_tutorial !== 'object') errors.push('missing motor_tutorial block');
  if (!rec.alter_ego?.continuous_delta) errors.push('missing alter_ego.continuous_delta block');
  else {
    for (const dim of AE_DIMENSIONS) {
      const v = rec.alter_ego.continuous_delta[dim.key];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < -1 || v > 1) {
        errors.push(`alter_ego.continuous_delta.${dim.key} out of [-1, 1]`);
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

// =============================================================================
// Interactive 90-Second Two-Block Neutral Park Motor Calibration Tutorial
// =============================================================================
let activeTut = null;

const TUT_CSS = `#koop-mot-hud{position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:65;
min-width:min(360px,92vw);max-width:440px;padding:12px 15px;border-radius:14px;
background:linear-gradient(160deg,#1b2442f2,#0d1324f5);border:1px solid #6366f188;
box-shadow:0 14px 36px #0009;color:#eef2ff;font:500 12.5px/1.45 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}
#koop-mot-hud .hd{display:flex;justify-content:space-between;align-items:center;gap:8px}
#koop-mot-hud b{font-size:13.5px;color:#fff}#koop-mot-hud .tm{font-weight:800;color:#a5b4fc;font-variant-numeric:tabular-nums}
#koop-mot-hud .sub{font-size:11.5px;color:#cbd5e1;margin-top:4px}
#koop-mot-hud .bar{height:6px;border-radius:999px;background:#ffffff1a;margin-top:8px;overflow:hidden}
#koop-mot-hud .bar i{display:block;height:100%;background:linear-gradient(90deg,#4f46e5,#38bdf8);width:0%;transition:width .18s}
#koop-mot-hud .ft{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11px;color:#94a3b8}
#koop-mot-hud button{all:unset;cursor:pointer;padding:4px 10px;border-radius:8px;background:#ffffff18;color:#fff;font-weight:700;font-size:11.5px}
#koop-mot-hud button:hover{background:#ffffff2c}`;

/**
 * Start the 90-second two-block neutral motor waypoint tutorial (45s x 2 blocks).
 * Places 4 ground-fitted glowing waypoints around the player without modifying world tiles or leaking GPU resources.
 */
export function startMotorTutorial({ onComplete = null, onCancel = null } = {}) {
  if (!D) return null;
  const g = window.__game;
  if (!g?.st?.pos) return null;
  if (activeTut) activeTut.stop(true);

  if (!D.getElementById('koop-mot-css')) {
    const css = D.createElement('style');
    css.id = 'koop-mot-css';
    css.textContent = TUT_CSS;
    D.head.appendChild(css);
  }

  const THREE = g.THREE;
  const originX = g.st.pos.x, originZ = g.st.pos.z;
  const R = 11.5;
  // Two symmetric 4-waypoint blocks: Block 1 cardinal diamond, Block 2 diagonal square (counter-clockwise)
  const blocks = [
    [[0, -R], [R, 0], [0, R], [-R, 0]],
    [[R * 0.72, -R * 0.72], [-R * 0.72, -R * 0.72], [-R * 0.72, R * 0.72], [R * 0.72, R * 0.72]],
  ];

  const hud = D.createElement('div');
  hud.id = 'koop-mot-hud';
  hud.setAttribute('role', 'status');
  hud.innerHTML = `<div class="hd"><b id="km-title">이동 연습 (1/2)</b><span class="tm" id="km-tm">45.0s</span></div>`
    + `<div class="sub" id="km-sub">빛나는 파란색 기둥 4곳을 순서대로 통과하세요 (게임 조작 숙련도 DIF 보정용, 최대 45초)</div>`
    + `<div class="bar"><i id="km-bar"></i></div>`
    + `<div class="ft"><span id="km-info">목표까지 거리 계산 중</span><button type="button" id="km-stop"><span>중단</span><kbd>Esc</kbd></button></div>`;
  D.body.appendChild(hud);

  const $title = hud.querySelector('#km-title');
  const $tm = hud.querySelector('#km-tm');
  const $sub = hud.querySelector('#km-sub');
  const $bar = hud.querySelector('#km-bar');
  const $info = hud.querySelector('#km-info');

  let beacon = null;
  const disposeBeacon = () => {
    if (!beacon) return;
    beacon.removeFromParent();
    beacon.traverse(o => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) m.dispose?.();
    });
    beacon = null;
  };
  const placeBeacon = (x, z) => {
    disposeBeacon();
    if (!THREE || !g.scene) return;
    const grp = new THREE.Group();
    grp.name = 'koop-psych-waypoint';
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.14, 12, 32),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.25;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.35, 7.0, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    pillar.position.y = 3.5;
    grp.add(ring, pillar);
    const y = g.heightAt?.(x, z) ?? g.st.pos.y ?? 0;
    grp.position.set(x, y, z);
    g.scene.add(grp);
    beacon = grp;
  };

  let blockIdx = 0;
  let wpIdx = 0;
  let blockStart = performance.now();
  let pathLen = 0;
  let optLen = 0;
  let prevX = g.st.pos.x, prevZ = g.st.pos.z;
  let timer = 0;
  let closed = false;

  const targetOf = (bi, wi) => [originX + blocks[bi][wi][0], originZ + blocks[bi][wi][1]];

  const beginBlock = bi => {
    blockIdx = bi;
    wpIdx = 0;
    blockStart = performance.now();
    pathLen = 0;
    prevX = g.st.pos.x;
    prevZ = g.st.pos.z;
    // Optimal polyline length across all 4 waypoints in this block
    optLen = 0;
    let cx = prevX, cz = prevZ;
    for (let i = 0; i < blocks[bi].length; i++) {
      const [tx, tz] = targetOf(bi, i);
      optLen += Math.hypot(tx - cx, tz - cz);
      cx = tx; cz = tz;
    }
    const [tx, tz] = targetOf(bi, 0);
    placeBeacon(tx, tz);
    $title.textContent = `이동 연습 (${bi + 1}/2)`;
    $sub.textContent = bi === 0
      ? '1차 구간: 빛나는 파란색 기둥 4곳을 순서대로 통과하세요 (최대 45초)'
      : '2차 구간: 반대 방향 기둥 4곳을 통과하면 2-블록 보정이 완료됩니다';
    $bar.style.width = '0%';
  };

  const finishBlock = () => {
    const elapsedSec = (performance.now() - blockStart) / 1000;
    recordMotorBlock(blockIdx + 1, {
      elapsedSec,
      waypointsHit: wpIdx,
      totalWaypoints: blocks[blockIdx].length,
      pathLenM: pathLen,
      optLenM: optLen,
    });
    if (blockIdx === 0) {
      beginBlock(1);
      return;
    }
    stop(false);
    const sum = computeMotorSummary();
    onComplete?.(sum);
  };

  const stop = cancelled => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    removeEventListener('keydown', onKey, true);
    disposeBeacon();
    hud.remove();
    if (activeTut?.hud === hud) activeTut = null;
    if (cancelled) onCancel?.();
  };

  const onKey = e => {
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stop(true);
    }
  };
  addEventListener('keydown', onKey, true);
  hud.querySelector('#km-stop').onclick = () => stop(true);

  beginBlock(0);

  timer = setInterval(() => {
    if (closed || !g?.st?.pos) return stop(true);
    const px = g.st.pos.x, pz = g.st.pos.z;
    const step = Math.hypot(px - prevX, pz - prevZ);
    if (step < 40) pathLen += step;
    prevX = px; prevZ = pz;

    const elapsed = (performance.now() - blockStart) / 1000;
    const left = Math.max(0, 45 - elapsed);
    $tm.textContent = `${left.toFixed(1)}s`;

    const [tx, tz] = targetOf(blockIdx, wpIdx);
    const dist = Math.hypot(tx - px, tz - pz);
    $info.textContent = `지점 ${wpIdx + 1}/4, 남은 거리 ${dist.toFixed(1)}m`;

    if (dist <= 2.6) {
      wpIdx += 1;
      $bar.style.width = `${Math.round((wpIdx / blocks[blockIdx].length) * 100)}%`;
      if (wpIdx >= blocks[blockIdx].length) {
        finishBlock();
        return;
      }
      const [nx, nz] = targetOf(blockIdx, wpIdx);
      placeBeacon(nx, nz);
    } else if (elapsed >= 45) {
      finishBlock();
    }
  }, 120);

  activeTut = { hud, stop };
  return activeTut;
}
