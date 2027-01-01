#!/usr/bin/env node
// Offline validator and optional online Korean public-statistics anchor refresher.
// Security rule: never log request URLs, API keys, tokens, response bodies, or raw network errors.
//
// Usage:
//   node scripts/refresh-kr-stats-anchors.mjs --check [--file <path>]
//   node scripts/refresh-kr-stats-anchors.mjs --fetch [--file <path>] [--dry-run]
//     [--reload-url http://127.0.0.1:8765/api/calibration/reload] [--token SECRET]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  ANCHOR_BOUNDS,
  DEFAULT_ANCHORS_PATH,
  validateKoreanAnchors,
} from '../research/seoulsim/korean-calibrator.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const ALLOWED_FETCH_HOSTS = new Set(['openapi.seoul.go.kr', 'apis.data.go.kr']);
const BANNED_PUNCTUATION_RE = /[\u2013\u2014\u00B7]/;
const DEFAULT_TIMEOUT_MS = 15000;

function envWithLocalFile(repoRoot = DEFAULT_REPO_ROOT) {
  const env = { ...process.env };
  const dotEnvPath = path.join(repoRoot, '.env');
  if (fs.existsSync(dotEnvPath)) {
    for (const line of fs.readFileSync(dotEnvPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
  return env;
}

function safeServiceKey(key) {
  const raw = String(key || '').trim();
  try {
    return encodeURIComponent(decodeURIComponent(raw));
  } catch {
    return encodeURIComponent(raw);
  }
}

function formatIsoDateUtc(dt) {
  const d = dt instanceof Date && Number.isFinite(dt.getTime()) ? dt : new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function recentYmds(baseDate, startOffsetDays = 2, count = 7) {
  const out = [];
  const baseMs = baseDate instanceof Date && Number.isFinite(baseDate.getTime()) ? baseDate.getTime() : Date.now();
  for (let i = startOffsetDays; i < startOffsetDays + count; i++) {
    const d = new Date(baseMs - i * 86400 * 1000);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    out.push(`${y}${m}${day}`);
  }
  return out;
}

function recentYms(baseDate, count = 6) {
  const out = [];
  const d = baseDate instanceof Date && Number.isFinite(baseDate.getTime()) ? baseDate : new Date();
  for (let k = 1; k <= count; k++) {
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 1));
    const y = t.getUTCFullYear();
    const m = String(t.getUTCMonth() + 1).padStart(2, '0');
    out.push(`${y}${m}`);
  }
  return out;
}

function parseStrictNumeric(v) {
  if (typeof v === 'number') {
    return Number.isFinite(v) ? v : null;
  }
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function inRange(val, [lo, hi]) {
  return typeof val === 'number' && Number.isFinite(val) && val >= lo && val <= hi;
}

async function safePublicJsonFetch(url, { request = fetch, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { ok: false, status: null, data: null, reason: 'invalid request target' };
  }
  if (parsedUrl.protocol !== 'https:' || !ALLOWED_FETCH_HOSTS.has(parsedUrl.hostname)) {
    return { ok: false, status: null, data: null, reason: 'disallowed host or protocol' };
  }
  let status = null;
  try {
    const res = await request(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = Number.isInteger(res?.status) ? res.status : null;
    if (!res?.ok) {
      return { ok: false, status, data: null, reason: status !== null ? `HTTP ${status}` : 'request failed' };
    }
    const data = await res.json();
    if (!data || typeof data !== 'object') {
      return { ok: false, status, data: null, reason: 'invalid json' };
    }
    return { ok: true, status, data, reason: '' };
  } catch {
    // Providers may echo credentials in thrown errors or non-JSON HTTP 200 bodies.
    const reason = Number.isInteger(status) ? `HTTP ${status}` : 'request failed';
    return { ok: false, status, data: null, reason };
  }
}

export function validateAnchorsFile(filePath = DEFAULT_ANCHORS_PATH, opts = {}) {
  const resolved = path.resolve(String(filePath || DEFAULT_ANCHORS_PATH));
  const repoRoot = opts.repoRoot ? path.resolve(String(opts.repoRoot)) : DEFAULT_REPO_ROOT;
  if (!fs.existsSync(resolved)) {
    return { ok: false, filePath: resolved, errors: ['anchors file not found'], warnings: [], anchors: null };
  }
  let rawText;
  try {
    rawText = fs.readFileSync(resolved, 'utf8');
  } catch {
    return { ok: false, filePath: resolved, errors: ['failed to read anchors file'], warnings: [], anchors: null };
  }
  if (BANNED_PUNCTUATION_RE.test(rawText)) {
    return {
      ok: false,
      filePath: resolved,
      errors: ['anchors file contains banned punctuation (U+2013, U+2014, U+00B7)'],
      warnings: [],
      anchors: null,
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, filePath: resolved, errors: ['anchors file contains invalid JSON'], warnings: [], anchors: null };
  }
  const checked = validateKoreanAnchors(parsed, {
    checkRefFiles: opts.checkRefFiles !== undefined ? Boolean(opts.checkRefFiles) : true,
    repoRoot,
    prevAnchors: opts.prevAnchors || null,
    maxRelativeJump: opts.maxRelativeJump,
    allowLargeJump: opts.allowLargeJump,
  });
  return {
    ok: checked.ok,
    filePath: resolved,
    errors: checked.errors,
    warnings: checked.warnings,
    anchors: checked.normalized,
  };
}

export function writeAnchorsAtomic(filePath, anchorsObj, opts = {}) {
  const resolved = path.resolve(String(filePath || DEFAULT_ANCHORS_PATH));
  const checked = validateKoreanAnchors(anchorsObj, {
    prevAnchors: opts.prevAnchors || null,
    maxRelativeJump: opts.maxRelativeJump,
    allowLargeJump: opts.allowLargeJump,
    checkRefFiles: Boolean(opts.checkRefFiles),
    repoRoot: opts.repoRoot || DEFAULT_REPO_ROOT,
  });
  if (!checked.ok) {
    throw new Error(`Refusing to write invalid anchors: ${checked.errors.join('; ')}`);
  }
  const payload = `${JSON.stringify(checked.normalized, null, 2)}\n`;
  if (BANNED_PUNCTUATION_RE.test(payload)) {
    throw new Error('Refusing to write anchors containing banned punctuation');
  }
  JSON.parse(payload);

  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${resolved}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
  try {
    fs.writeFileSync(tmpPath, payload, 'utf8');
    const verifyText = fs.readFileSync(tmpPath, 'utf8');
    if (BANNED_PUNCTUATION_RE.test(verifyText)) {
      throw new Error('Temporary anchors file failed punctuation check');
    }
    JSON.parse(verifyText);
    fs.renameSync(tmpPath, resolved);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
  return { ok: true, filePath: resolved, bytes: Buffer.byteLength(payload, 'utf8') };
}

function upsertSourceEntry(sources, entry) {
  const list = Array.isArray(sources) ? sources.map(s => ({ ...s })) : [];
  const idx = list.findIndex(s => s && s.metric === entry.metric);
  if (idx >= 0) {
    list[idx] = { ...entry };
  } else {
    list.push({ ...entry });
  }
  return list;
}

async function fetchSeoulLivingPopulation(apiKey, { request, nowDate }) {
  const keyEnc = encodeURIComponent(String(apiKey).trim());
  const candidates = recentYmds(nowDate, 2, 6);
  let lastReason = 'no recent data';
  for (const ymd of candidates) {
    const url = `https://openapi.seoul.go.kr/${keyEnc}/json/SPOP_LOCAL_RESD_JACHI/1/25/${ymd}/`;
    const res = await safePublicJsonFetch(url, { request });
    if (!res.ok) {
      lastReason = res.reason;
      if (res.status === 401 || res.status === 403) break;
      continue;
    }
    const body = res.data?.SPOP_LOCAL_RESD_JACHI;
    const code = body?.RESULT?.CODE || res.data?.RESULT?.CODE || '';
    if (code === 'INFO-200') {
      lastReason = 'no data for probed date';
      continue;
    }
    if (code !== 'INFO-000' || !Array.isArray(body?.row) || body.row.length === 0) {
      lastReason = 'unexpected response shape';
      continue;
    }
    let total = 0;
    let validRows = 0;
    for (const row of body.row) {
      if (!row || typeof row !== 'object') {
        return { ok: false, provider: 'seoul_living_pop', reason: 'invalid living population row' };
      }
      const val = parseStrictNumeric(row.TOT_LVPOP_CO);
      if (val === null || val <= 0) {
        return { ok: false, provider: 'seoul_living_pop', reason: 'invalid living population value' };
      }
      total += val;
      validRows += 1;
    }
    if (validRows < 25) {
      return { ok: false, provider: 'seoul_living_pop', reason: 'incomplete district rows' };
    }
    const roundedTotal = Math.round(total);
    if (!inRange(roundedTotal, ANCHOR_BOUNDS.mobility.liveObservations.seoulLivingPopTotal)) {
      return { ok: false, provider: 'seoul_living_pop', reason: 'value out of valid bounds' };
    }
    const period = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
    const reference = `Seoul Open Data Plaza SPOP_LOCAL_RESD_JACHI (${validRows} district rows, total ${roundedTotal})`;
    return {
      ok: true,
      provider: 'seoul_living_pop',
      metric: 'seoulLivingPopTotal',
      observation: {
        value: roundedTotal,
        unit: 'persons',
        agency: 'Seoul Open Data Plaza',
        period,
        reference,
        measured: true,
      },
      source: {
        metric: 'seoulLivingPopTotal',
        agency: 'Seoul Open Data Plaza',
        period,
        reference,
        measured: true,
      },
    };
  }
  return { ok: false, provider: 'seoul_living_pop', reason: lastReason };
}

async function fetchSeoulBusRidership(apiKey, { request, nowDate }) {
  const keyEnc = encodeURIComponent(String(apiKey).trim());
  const candidates = recentYms(nowDate, 6);
  let lastReason = 'no recent data';
  for (const ym of candidates) {
    const url = `https://openapi.seoul.go.kr/${keyEnc}/json/CardBusTimeNew/1/10/${ym}/`;
    const res = await safePublicJsonFetch(url, { request });
    if (!res.ok) {
      lastReason = res.reason;
      if (res.status === 401 || res.status === 403) break;
      continue;
    }
    const body = res.data?.CardBusTimeNew;
    const code = body?.RESULT?.CODE || res.data?.RESULT?.CODE || '';
    if (code === 'INFO-200') {
      lastReason = 'no data for probed month';
      continue;
    }
    if (code !== 'INFO-000' || !Array.isArray(body?.row) || body.row.length === 0) {
      lastReason = 'unexpected response shape';
      continue;
    }
    let sampleSum = 0;
    for (const row of body.row) {
      if (!row || typeof row !== 'object') {
        return { ok: false, provider: 'seoul_bus_ridership', reason: 'unexpected response shape' };
      }
      for (const [k, v] of Object.entries(row)) {
        if (k.endsWith('_RIDE_NUM') || k.endsWith('_ALIGHT_NUM')) {
          const n = parseStrictNumeric(v);
          if (n === null || n < 0) {
            return { ok: false, provider: 'seoul_bus_ridership', reason: 'invalid ridership numeric value' };
          }
          sampleSum += n;
        }
      }
    }
    if (sampleSum <= 0) {
      return { ok: false, provider: 'seoul_bus_ridership', reason: 'no positive ridership sample values' };
    }
    const metricVal = Math.round(sampleSum);
    if (!inRange(metricVal, ANCHOR_BOUNDS.mobility.liveObservations.seoulBusMonthlySampleRidership)) {
      return { ok: false, provider: 'seoul_bus_ridership', reason: 'value out of valid bounds' };
    }
    const period = `${ym.slice(0, 4)}-${ym.slice(4, 6)}`;
    const reference = `Seoul Open Data Plaza CardBusTimeNew (${body.row.length} sampled rows, period ${period})`;
    return {
      ok: true,
      provider: 'seoul_bus_ridership',
      metric: 'seoulBusMonthlySampleRidership',
      observation: {
        value: metricVal,
        unit: 'boardings_sample',
        agency: 'Seoul Open Data Plaza',
        period,
        reference,
        measured: true,
      },
      source: {
        metric: 'seoulBusMonthlySampleRidership',
        agency: 'Seoul Open Data Plaza',
        period,
        reference,
        measured: true,
      },
    };
  }
  return { ok: false, provider: 'seoul_bus_ridership', reason: lastReason };
}

async function fetchSemasStoreCount(apiKey, { request, nowDate }) {
  const url =
    'https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInDong?serviceKey=' +
    safeServiceKey(apiKey) +
    '&divId=signguCd&key=11620&numOfRows=1&pageNo=1&type=json';
  const res = await safePublicJsonFetch(url, { request });
  if (!res.ok) {
    return { ok: false, provider: 'data_go_kr_semas', reason: res.reason };
  }
  const code = String(res.data?.header?.resultCode ?? '').trim();
  const hasItems = Array.isArray(res.data?.body?.items);
  if ((code && code !== '00') || (!code && !hasItems)) {
    return { ok: false, provider: 'data_go_kr_semas', reason: 'unexpected response shape' };
  }
  const totalCount = parseStrictNumeric(res.data?.body?.totalCount);
  if (totalCount === null || !inRange(totalCount, ANCHOR_BOUNDS.mobility.liveObservations.seoulDistrictStoreCount)) {
    return { ok: false, provider: 'data_go_kr_semas', reason: 'value out of valid bounds' };
  }
  const period = formatIsoDateUtc(nowDate);
  const roundedCount = Math.round(totalCount);
  const reference = `Small Enterprise and Market Service storeListInDong (Gwanak-gu 11620, totalCount ${roundedCount})`;
  return {
    ok: true,
    provider: 'data_go_kr_semas',
    metric: 'seoulDistrictStoreCount',
    observation: {
      value: roundedCount,
      unit: 'stores',
      agency: 'Small Enterprise and Market Service (data.go.kr)',
      period,
      reference,
      measured: true,
    },
    source: {
      metric: 'seoulDistrictStoreCount',
      agency: 'Small Enterprise and Market Service (data.go.kr)',
      period,
      reference,
      measured: true,
    },
  };
}

async function triggerReloadEndpoint(
  reloadUrl,
  { token = '', allowLargeJump = false, request = fetch, log = console.log } = {},
) {
  let u;
  try {
    u = new URL(reloadUrl);
  } catch {
    log('[FAIL] reload trigger: invalid reload URL');
    return { ok: false, status: null, reason: 'invalid reload URL' };
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    log('[FAIL] reload trigger: unsupported protocol');
    return { ok: false, status: null, reason: 'unsupported protocol' };
  }
  const headers = { 'content-type': 'application/json' };
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }
  let status = null;
  try {
    const res = await request(reloadUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(allowLargeJump ? { allowLargeJump: true } : {}),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    status = Number.isInteger(res?.status) ? res.status : null;
    if (res?.ok) {
      log(`[OK] reload trigger HTTP ${status}`);
      return { ok: true, status };
    }
    log(`[FAIL] reload trigger HTTP ${status ?? 'unknown'}`);
    return { ok: false, status, reason: status !== null ? `HTTP ${status}` : 'request failed' };
  } catch {
    log('[FAIL] reload trigger request failed');
    return { ok: false, status, reason: 'request failed' };
  }
}

export async function refreshAnchors({
  filePath = DEFAULT_ANCHORS_PATH,
  fetchOnline = false,
  dryRun = false,
  reloadUrl = '',
  token = '',
  allowLargeJump = false,
  maxRelativeJump = 0.5,
  env = null,
  request = fetch,
  log = console.log,
  now = () => new Date(),
  repoRoot = DEFAULT_REPO_ROOT,
} = {}) {
  const resolved = path.resolve(String(filePath || DEFAULT_ANCHORS_PATH));
  const checked = validateAnchorsFile(resolved, { checkRefFiles: true, repoRoot });
  if (!checked.ok) {
    for (const err of checked.errors) {
      log(`[FAIL] anchors check: ${err}`);
    }
    return {
      ok: false,
      mode: fetchOnline ? 'fetch' : 'check',
      filePath: resolved,
      written: false,
      updated: false,
      errors: checked.errors,
      warnings: checked.warnings,
      anchors: null,
    };
  }

  if (!fetchOnline) {
    log(
      `[OK] anchors check passed (${checked.anchors.schema}, updatedAt=${checked.anchors.updatedAt}, economy.cpiYoYPct=${checked.anchors.economy.cpiYoYPct})`,
    );
    return {
      ok: true,
      mode: 'check',
      filePath: resolved,
      written: false,
      updated: false,
      errors: [],
      warnings: checked.warnings,
      anchors: checked.anchors,
    };
  }

  const activeEnv = env && typeof env === 'object' ? env : envWithLocalFile(repoRoot);
  const nowDate = typeof now === 'function' ? now() : new Date(now);
  const seoulKey = String(activeEnv.SEOUL_OPEN_API_KEY || '').trim();
  const dataGoKey = String(activeEnv.DATA_GO_KR_API_KEY || '').trim();

  const providers = [];
  let attempted = 0;

  if (seoulKey) {
    attempted += 2;
    const popRes = await fetchSeoulLivingPopulation(seoulKey, { request, nowDate });
    providers.push(popRes);
    if (popRes.ok) {
      log(`[OK] Seoul Open Data Plaza (SPOP_LOCAL_RESD_JACHI) period=${popRes.observation.period} measured=true`);
    } else {
      log(`[FAIL] Seoul Open Data Plaza (SPOP_LOCAL_RESD_JACHI) ${popRes.reason}`);
    }

    const busRes = await fetchSeoulBusRidership(seoulKey, { request, nowDate });
    providers.push(busRes);
    if (busRes.ok) {
      log(`[OK] Seoul Open Data Plaza (CardBusTimeNew) period=${busRes.observation.period} measured=true`);
    } else {
      log(`[FAIL] Seoul Open Data Plaza (CardBusTimeNew) ${busRes.reason}`);
    }
  } else {
    providers.push({ ok: false, skipped: true, provider: 'seoul_open_data', reason: 'missing SEOUL_OPEN_API_KEY' });
    log('[SKIP] Seoul Open Data Plaza (SEOUL_OPEN_API_KEY not set)');
  }

  if (dataGoKey) {
    attempted += 1;
    const semasRes = await fetchSemasStoreCount(dataGoKey, { request, nowDate });
    providers.push(semasRes);
    if (semasRes.ok) {
      log(`[OK] Public Data Portal (SEMAS storeListInDong) period=${semasRes.observation.period} measured=true`);
    } else {
      log(`[FAIL] Public Data Portal (SEMAS storeListInDong) ${semasRes.reason}`);
    }
  } else {
    providers.push({ ok: false, skipped: true, provider: 'data_go_kr_semas', reason: 'missing DATA_GO_KR_API_KEY' });
    log('[SKIP] Public Data Portal (DATA_GO_KR_API_KEY not set)');
  }

  if (attempted === 0) {
    log('[WARN] no public API keys configured, leaving anchors unchanged');
    return {
      ok: true,
      mode: 'fetch',
      degraded: true,
      filePath: resolved,
      written: false,
      updated: false,
      errors: [],
      warnings: ['no public API keys configured'],
      providers,
      anchors: checked.anchors,
    };
  }

  const succeeded = providers.filter(p => p.ok);
  if (succeeded.length === 0) {
    const errs = providers.filter(p => !p.skipped).map(p => `${p.provider}: ${p.reason}`);
    log('[FAIL] all public statistics fetch attempts failed, leaving anchors unchanged');
    return {
      ok: false,
      mode: 'fetch',
      degraded: true,
      filePath: resolved,
      written: false,
      updated: false,
      errors: errs,
      warnings: checked.warnings,
      providers,
      anchors: checked.anchors,
    };
  }

  const candidate = JSON.parse(JSON.stringify(checked.anchors));
  candidate.updatedAt = formatIsoDateUtc(nowDate);
  candidate.mobility.liveObservations = {
    ...(candidate.mobility.liveObservations && typeof candidate.mobility.liveObservations === 'object'
      ? candidate.mobility.liveObservations
      : {}),
  };

  for (const item of succeeded) {
    candidate.mobility.liveObservations[item.metric] = item.observation;
    candidate.mobility.sources = upsertSourceEntry(candidate.mobility.sources, item.source);
  }

  const validated = validateKoreanAnchors(candidate, {
    prevAnchors: checked.anchors,
    maxRelativeJump,
    allowLargeJump,
    checkRefFiles: true,
    repoRoot,
  });
  if (!validated.ok) {
    for (const err of validated.errors) {
      log(`[FAIL] candidate anchors rejected: ${err}`);
    }
    return {
      ok: false,
      mode: 'fetch',
      degraded: false,
      filePath: resolved,
      written: false,
      updated: false,
      errors: validated.errors,
      warnings: validated.warnings,
      providers,
      anchors: checked.anchors,
    };
  }

  if (dryRun) {
    log(`[OK] dry-run validated ${succeeded.length} live measurement(s), no file written`);
    return {
      ok: true,
      mode: 'fetch',
      dryRun: true,
      degraded: succeeded.length < attempted,
      filePath: resolved,
      written: false,
      updated: true,
      errors: [],
      warnings: validated.warnings,
      providers,
      anchors: validated.normalized,
    };
  }

  writeAnchorsAtomic(resolved, validated.normalized, {
    prevAnchors: checked.anchors,
    maxRelativeJump,
    allowLargeJump,
    checkRefFiles: true,
    repoRoot,
  });
  log(`[OK] atomically updated anchors with ${succeeded.length} measured snapshot(s) (updatedAt=${validated.normalized.updatedAt})`);

  let reload = null;
  if (reloadUrl) {
    reload = await triggerReloadEndpoint(reloadUrl, {
      token: token || String(activeEnv.NSIM_TOKEN || ''),
      allowLargeJump,
      request,
      log,
    });
  }

  const errors = [];
  let ok = true;
  if (reloadUrl && reload && !reload.ok) {
    ok = false;
    errors.push(`reload trigger failed: ${reload.reason || 'request failed'}`);
  }

  return {
    ok,
    mode: 'fetch',
    dryRun: false,
    degraded: succeeded.length < attempted,
    filePath: resolved,
    written: true,
    updated: true,
    errors,
    warnings: validated.warnings,
    providers,
    reload,
    anchors: validated.normalized,
  };
}

function parseCliArgs(argv) {
  const get = (flag, def = '') => {
    const i = argv.indexOf(flag);
    return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def;
  };
  const fetchOnline = argv.includes('--fetch');
  const check = argv.includes('--check') || !fetchOnline;
  return {
    check,
    fetchOnline,
    filePath: get('--file', DEFAULT_ANCHORS_PATH),
    dryRun: argv.includes('--dry-run'),
    reloadUrl: get('--reload-url', ''),
    token: get('--token', ''),
    allowLargeJump: argv.includes('--allow-large-jump'),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cfg = parseCliArgs(process.argv.slice(2));
  const result = await refreshAnchors({
    filePath: cfg.filePath,
    fetchOnline: cfg.fetchOnline,
    dryRun: cfg.dryRun,
    reloadUrl: cfg.reloadUrl,
    token: cfg.token,
    allowLargeJump: cfg.allowLargeJump,
  });
  if (!result.ok) {
    process.exitCode = 1;
  }
}
