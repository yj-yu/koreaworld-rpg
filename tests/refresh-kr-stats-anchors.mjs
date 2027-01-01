#!/usr/bin/env node
// Unit tests for scripts/refresh-kr-stats-anchors.mjs and strict anchor validation.
// Runs 100% offline using injected mock request/env/log handlers and temp copies.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  ANCHOR_BOUNDS,
  DEFAULT_ANCHORS_PATH,
  loadKoreanAnchorsStrict,
  validateKoreanAnchors,
} from '../research/seoulsim/korean-calibrator.mjs';
import {
  refreshAnchors,
  validateAnchorsFile,
  writeAnchorsAtomic,
} from '../scripts/refresh-kr-stats-anchors.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;

async function test(name, fn) {
  await fn();
  passed += 1;
}

function makeTempAnchorsCopy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-anchors-refresh-'));
  const filePath = path.join(dir, 'kr-calibration-anchors.json');
  fs.copyFileSync(DEFAULT_ANCHORS_PATH, filePath);
  return { dir, filePath };
}

function cloneBaseAnchors() {
  return JSON.parse(fs.readFileSync(DEFAULT_ANCHORS_PATH, 'utf8'));
}

// 1. Real repo anchors file passes offline --check and strict loader
await test('offline --check passes on tracked kr-calibration-anchors.json', async () => {
  const checked = validateAnchorsFile(DEFAULT_ANCHORS_PATH, { repoRoot: ROOT });
  assert.equal(checked.ok, true, `expected valid anchors: ${checked.errors.join('; ')}`);
  assert.equal(checked.errors.length, 0);
  assert.equal(checked.anchors.schema, ANCHOR_BOUNDS.schema);

  const strict = loadKoreanAnchorsStrict(DEFAULT_ANCHORS_PATH, { checkRefFiles: true, repoRoot: ROOT });
  assert.equal(strict.ok, true);
  assert.equal(strict.anchors.economy.cpiYoYPct, 2.7);

  const logs = [];
  const res = await refreshAnchors({
    filePath: DEFAULT_ANCHORS_PATH,
    fetchOnline: false,
    log: line => logs.push(line),
    repoRoot: ROOT,
  });
  assert.equal(res.ok, true);
  assert.equal(res.written, false);
  assert.ok(logs.some(l => l.includes('[OK] anchors check passed')));

  // CLI --check invocation exits 0
  const stdout = execFileSync(
    process.execPath,
    [path.join(ROOT, 'scripts/refresh-kr-stats-anchors.mjs'), '--check'],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.match(stdout, /\[OK\] anchors check passed/);
});

// 2. Schema, range, provenance, age-share sum, punctuation, and outlier jump rejection
await test('validateKoreanAnchors rejects corrupt schema, out-of-range metrics, bad sums, missing provenance, and outlier jumps', () => {
  const base = cloneBaseAnchors();

  // Wrong schema version
  const badSchema = cloneBaseAnchors();
  badSchema.schema = 'wrong-schema/9';
  assert.equal(validateKoreanAnchors(badSchema).ok, false);

  // Missing section
  const missingSec = cloneBaseAnchors();
  delete missingSec.demography;
  assert.equal(validateKoreanAnchors(missingSec).ok, false);

  // Invalid date
  const badDate = cloneBaseAnchors();
  badDate.updatedAt = '2026-02-30';
  assert.equal(validateKoreanAnchors(badDate).ok, false);

  // Non-finite / string / out-of-bounds value
  const badCpi = cloneBaseAnchors();
  badCpi.economy.cpiYoYPct = 99.5;
  assert.equal(validateKoreanAnchors(badCpi).ok, false);

  const nanRate = cloneBaseAnchors();
  nanRate.economy.baseRatePct = Number.NaN;
  assert.equal(validateKoreanAnchors(nanRate).ok, false);

  const strRate = cloneBaseAnchors();
  strRate.psycheAndSocial.lonelinessRate = '0.211';
  assert.equal(validateKoreanAnchors(strRate).ok, false);

  // Adult age shares not summing to 1.0
  const badSum = cloneBaseAnchors();
  badSum.demography.ageGroupAdultShares['60_plus'] = 0.55;
  const badSumRes = validateKoreanAnchors(badSum);
  assert.equal(badSumRes.ok, false);
  assert.ok(badSumRes.errors.some(e => e.includes('ageGroupAdultShares sum')));

  // Missing provenance fields
  const badProv = cloneBaseAnchors();
  badProv.economy.sources[0].agency = '';
  badProv.economy.sources[0].measured = 'yes';
  const badProvRes = validateKoreanAnchors(badProv);
  assert.equal(badProvRes.ok, false);
  assert.ok(badProvRes.errors.some(e => e.includes('agency')));
  assert.ok(badProvRes.errors.some(e => e.includes('measured')));

  // Banned punctuation rejected
  const badPunct = cloneBaseAnchors();
  badPunct.note = 'bad\u2014dash';
  assert.equal(validateKoreanAnchors(badPunct).ok, false);

  // Outlier jump guard rejects sudden large jump vs prevAnchors unless allowLargeJump=true
  const jumped = cloneBaseAnchors();
  jumped.economy.cpiYoYPct = 12.0; // > 50% relative jump from 2.7
  const jumpBlocked = validateKoreanAnchors(jumped, { prevAnchors: base });
  assert.equal(jumpBlocked.ok, false);
  assert.ok(jumpBlocked.errors.some(e => e.includes('outlier jump')));

  const jumpForced = validateKoreanAnchors(jumped, { prevAnchors: base, allowLargeJump: true });
  assert.equal(jumpForced.ok, true);

  // Strict loader never falls back to FALLBACK_ANCHORS
  const missingStrict = loadKoreanAnchorsStrict(path.join(os.tmpdir(), 'does-not-exist-anchors-99999.json'));
  assert.equal(missingStrict.ok, false);
  assert.equal(missingStrict.anchors, null);
});

// 3. Mocked --fetch: HTTPS-only, fixed hosts, redirect:'error', atomic write, provenance, reload trigger, zero secret leakage
await test('mocked --fetch validates hosts/options, writes atomically with provenance, and never leaks secrets or URLs', async () => {
  const { dir, filePath } = makeTempAnchorsCopy();
  const secret = 'private/test-sentinel';
  const env = {
    SEOUL_OPEN_API_KEY: secret,
    DATA_GO_KR_API_KEY: encodeURIComponent(secret),
    NSIM_TOKEN: 'reload-token-sentinel',
  };
  const seenHosts = new Set();
  let reloadCalled = false;
  let reloadAuthHeader = '';

  const mockRequest = async (url, options) => {
    const u = new URL(url);
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal, 'AbortSignal timeout must be supplied');

    if (u.hostname === '127.0.0.1') {
      reloadCalled = true;
      reloadAuthHeader = options.headers?.authorization || '';
      return Response.json({ ok: true, reloaded: true });
    }

    assert.equal(u.protocol, 'https:');
    assert.ok(
      u.hostname === 'openapi.seoul.go.kr' || u.hostname === 'apis.data.go.kr',
      `unexpected fetch host: ${u.hostname}`,
    );
    seenHosts.add(u.hostname);

    if (u.hostname === 'openapi.seoul.go.kr' && u.pathname.includes('/SPOP_LOCAL_RESD_JACHI/')) {
      assert.equal(u.pathname.split('/')[1], encodeURIComponent(secret));
      return Response.json({
        SPOP_LOCAL_RESD_JACHI: {
          RESULT: { CODE: 'INFO-000', MESSAGE: 'OK' },
          row: Array.from({ length: 25 }, (_, i) => ({
            ADSTRD_CODE_SE: String(11110 + i),
            TOT_LVPOP_CO: '390000',
          })),
        },
      });
    }
    if (u.hostname === 'openapi.seoul.go.kr' && u.pathname.includes('/CardBusTimeNew/')) {
      return Response.json({
        CardBusTimeNew: {
          RESULT: { CODE: 'INFO-000', MESSAGE: 'OK' },
          list_total_count: 15000,
          row: [
            { EIGHT_RIDE_NUM: '1200', EIGHT_ALIGHT_NUM: '1100' },
            { NINE_RIDE_NUM: '950', NINE_ALIGHT_NUM: '900' },
          ],
        },
      });
    }
    if (u.hostname === 'apis.data.go.kr') {
      assert.equal(u.searchParams.get('serviceKey'), secret);
      return Response.json({
        header: { resultCode: '00', resultMsg: 'NORMAL SERVICE' },
        body: { totalCount: 24500, items: [{ bizesId: '1' }] },
      });
    }
    return new Response('not found', { status: 404 });
  };

  try {
    const fixedNow = () => new Date('2026-12-23T06:00:00Z');
    const logs = [];

    // Dry-run does not mutate file on disk
    const beforeRaw = fs.readFileSync(filePath, 'utf8');
    const dryRes = await refreshAnchors({
      filePath,
      fetchOnline: true,
      dryRun: true,
      env,
      request: mockRequest,
      log: l => logs.push(l),
      now: fixedNow,
      repoRoot: ROOT,
    });
    assert.equal(dryRes.ok, true);
    assert.equal(dryRes.written, false);
    assert.equal(dryRes.updated, true);
    assert.equal(fs.readFileSync(filePath, 'utf8'), beforeRaw);

    // Real write + reload trigger
    const res = await refreshAnchors({
      filePath,
      fetchOnline: true,
      dryRun: false,
      reloadUrl: 'http://127.0.0.1:8765/api/calibration/reload',
      env,
      request: mockRequest,
      log: l => logs.push(l),
      now: fixedNow,
      repoRoot: ROOT,
    });
    assert.equal(res.ok, true);
    assert.equal(res.written, true);
    assert.equal(res.updated, true);
    assert.equal(seenHosts.has('openapi.seoul.go.kr'), true);
    assert.equal(seenHosts.has('apis.data.go.kr'), true);
    assert.equal(reloadCalled, true);
    assert.equal(reloadAuthHeader, 'Bearer reload-token-sentinel');
    assert.equal(res.reload.ok, true);

    const writtenObj = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    assert.equal(writtenObj.updatedAt, '2026-12-23');
    assert.equal(writtenObj.economy.cpiYoYPct, 2.7); // core anchors untouched
    assert.equal(writtenObj.mobility.liveObservations.seoulLivingPopTotal.value, 9750000);
    assert.equal(writtenObj.mobility.liveObservations.seoulLivingPopTotal.measured, true);
    assert.equal(writtenObj.mobility.liveObservations.seoulBusMonthlySampleRidership.value, 4150);
    assert.equal(writtenObj.mobility.liveObservations.seoulDistrictStoreCount.value, 24500);
    assert.ok(writtenObj.mobility.sources.some(s => s.metric === 'seoulLivingPopTotal' && s.measured === true));
    assert.ok(writtenObj.mobility.sources.some(s => s.metric === 'seoulDistrictStoreCount' && s.measured === true));
    assert.equal(validateAnchorsFile(filePath, { repoRoot: ROOT }).ok, true);

    // Ensure no leftover .tmp files
    const leftovers = fs.readdirSync(dir).filter(f => f.endsWith('.tmp'));
    assert.equal(leftovers.length, 0);

    // Secret/URL redaction check under failure modes (thrown URL, 401 echoing URL, 200 non-JSON echoing URL)
    const errLogs = [];
    for (const badReq of [
      async url => { throw new Error(`network failure at ${url}`); },
      async url => new Response(`denied ${url}`, { status: 401 }),
      async url => new Response(`<html>${url}</html>`, { status: 200 }),
    ]) {
      const failRes = await refreshAnchors({
        filePath,
        fetchOnline: true,
        env,
        request: badReq,
        log: l => errLogs.push(l),
        now: fixedNow,
        repoRoot: ROOT,
      });
      assert.equal(failRes.ok, false);
      assert.equal(failRes.written, false);
    }
    assert.doesNotMatch([...logs, ...errLogs].join('\n'), /sentinel|https?:/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// 4. Missing API keys degrade cleanly; out-of-range and outlier fetched values are rejected without corrupting file
await test('missing keys degrade cleanly and out-of-range or outlier fetched payloads leave file untouched', async () => {
  const { dir, filePath } = makeTempAnchorsCopy();
  try {
    const initialRaw = fs.readFileSync(filePath, 'utf8');

    // Missing keys -> degraded but ok, no file mutation
    const missingLogs = [];
    const missingRes = await refreshAnchors({
      filePath,
      fetchOnline: true,
      env: {},
      request: async () => { throw new Error('should not call network when keys missing'); },
      log: l => missingLogs.push(l),
      repoRoot: ROOT,
    });
    assert.equal(missingRes.ok, true);
    assert.equal(missingRes.degraded, true);
    assert.equal(missingRes.written, false);
    assert.equal(fs.readFileSync(filePath, 'utf8'), initialRaw);

    // Out-of-range API response rejected cleanly
    const oorRes = await refreshAnchors({
      filePath,
      fetchOnline: true,
      env: { DATA_GO_KR_API_KEY: 'private/test-sentinel' },
      request: async () => Response.json({ header: { resultCode: '00' }, body: { totalCount: 999999999, items: [] } }),
      log: () => {},
      repoRoot: ROOT,
    });
    assert.equal(oorRes.ok, false);
    assert.equal(oorRes.written, false);
    assert.equal(fs.readFileSync(filePath, 'utf8'), initialRaw);

    // Outlier jump on liveObservations rejected vs prior snapshot
    const seeded = cloneBaseAnchors();
    seeded.mobility.liveObservations = {
      seoulDistrictStoreCount: {
        value: 25000,
        unit: 'stores',
        agency: 'Small Enterprise and Market Service (data.go.kr)',
        period: '2026-12-22',
        reference: 'seed',
        measured: true,
      },
    };
    writeAnchorsAtomic(filePath, seeded, { repoRoot: ROOT });
    const seededRaw = fs.readFileSync(filePath, 'utf8');

    const jumpRes = await refreshAnchors({
      filePath,
      fetchOnline: true,
      env: { DATA_GO_KR_API_KEY: 'private/test-sentinel' },
      request: async () => Response.json({ header: { resultCode: '00' }, body: { totalCount: 80000, items: [] } }),
      log: () => {},
      repoRoot: ROOT,
    });
    assert.equal(jumpRes.ok, false);
    assert.equal(jumpRes.written, false);
    assert.ok(jumpRes.errors.some(e => e.includes('outlier jump')));
    assert.equal(fs.readFileSync(filePath, 'utf8'), seededRaw);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// 5. Prototype keys, provider error codes, strict numeric/district parsing, allowLargeJump reload forwarding, and failing reload-url exit
await test('rejects prototype keys, SEMAS error codes, boolean/negative/unit-mixed ridership, and incomplete living pop', async () => {
  // Prototype-polluting keys in mobility.liveObservations must return ok:false without throwing TypeError
  for (const key of ['toString', 'constructor', 'valueOf', 'hasOwnProperty', 'prototype']) {
    const obj = cloneBaseAnchors();
    obj.mobility.liveObservations = {
      [key]: {
        value: 100,
        agency: 'Test Agency',
        period: '2026-12',
        reference: 'Test ref',
        measured: true,
      },
    };
    const res = validateKoreanAnchors(obj);
    assert.equal(res.ok, false, `expected prototype key ${key} to be rejected`);
    assert.ok(res.errors.some(e => e.includes(key)));
  }

  // Also test JSON-parsed __proto__ own property
  const protoRaw = cloneBaseAnchors();
  protoRaw.mobility.liveObservations = JSON.parse(
    '{"__proto__":{"value":100,"agency":"a","period":"2026-12","reference":"r","measured":true}}',
  );
  assert.equal(Object.hasOwn(protoRaw.mobility.liveObservations, '__proto__'), true);
  const protoRes = validateKoreanAnchors(protoRaw);
  assert.equal(protoRes.ok, false);
  assert.ok(protoRes.errors.some(e => e.includes('__proto__')));

  const { dir, filePath } = makeTempAnchorsCopy();
  try {
    const initialRaw = fs.readFileSync(filePath, 'utf8');

    // SEMAS resultCode: "99" with body.items: [] must be rejected
    const semasErr = await refreshAnchors({
      filePath,
      fetchOnline: true,
      env: { DATA_GO_KR_API_KEY: 'private/test-sentinel' },
      request: async () => Response.json({
        header: { resultCode: '99', resultMsg: 'SERVICE_ERROR' },
        body: { totalCount: 24500, items: [] },
      }),
      log: () => {},
      repoRoot: ROOT,
    });
    assert.equal(semasErr.ok, false);
    assert.equal(semasErr.written, false);
    assert.equal(fs.readFileSync(filePath, 'utf8'), initialRaw);

    // CardBusTimeNew: boolean true in list_total_count or row *_RIDE_NUM, and all-negative/NaN rows with list_total_count
    for (const badBusPayload of [
      {
        CardBusTimeNew: {
          RESULT: { CODE: 'INFO-000', MESSAGE: 'OK' },
          list_total_count: true,
          row: [{ EIGHT_RIDE_NUM: 0 }],
        },
      },
      {
        CardBusTimeNew: {
          RESULT: { CODE: 'INFO-000', MESSAGE: 'OK' },
          list_total_count: 15000,
          row: [{ EIGHT_RIDE_NUM: true }],
        },
      },
      {
        CardBusTimeNew: {
          RESULT: { CODE: 'INFO-000', MESSAGE: 'OK' },
          list_total_count: 15000,
          row: [{ EIGHT_RIDE_NUM: '-5000', EIGHT_ALIGHT_NUM: 'NaN' }],
        },
      },
    ]) {
      const busRes = await refreshAnchors({
        filePath,
        fetchOnline: true,
        env: { SEOUL_OPEN_API_KEY: 'private/test-sentinel' },
        request: async url => {
          if (url.includes('/SPOP_LOCAL_RESD_JACHI/')) {
            return Response.json({ SPOP_LOCAL_RESD_JACHI: { RESULT: { CODE: 'INFO-200' } } });
          }
          return Response.json(badBusPayload);
        },
        log: () => {},
        repoRoot: ROOT,
      });
      assert.equal(busRes.ok, false);
      assert.equal(busRes.written, false);
      assert.equal(fs.readFileSync(filePath, 'utf8'), initialRaw);
    }

    // SPOP_LOCAL_RESD_JACHI: mixed negative rows and incomplete (<25) district rows must be rejected
    for (const badPopRows of [
      [
        { ADSTRD_CODE_SE: '11110', TOT_LVPOP_CO: '9000000' },
        ...Array.from({ length: 24 }, (_, i) => ({
          ADSTRD_CODE_SE: String(11111 + i),
          TOT_LVPOP_CO: '-500000',
        })),
      ],
      Array.from({ length: 10 }, (_, i) => ({
        ADSTRD_CODE_SE: String(11110 + i),
        TOT_LVPOP_CO: '900000',
      })),
    ]) {
      const popRes = await refreshAnchors({
        filePath,
        fetchOnline: true,
        env: { SEOUL_OPEN_API_KEY: 'private/test-sentinel' },
        request: async url => {
          if (url.includes('/CardBusTimeNew/')) {
            return Response.json({ CardBusTimeNew: { RESULT: { CODE: 'INFO-200' } } });
          }
          return Response.json({
            SPOP_LOCAL_RESD_JACHI: {
              RESULT: { CODE: 'INFO-000', MESSAGE: 'OK' },
              row: badPopRows,
            },
          });
        },
        log: () => {},
        repoRoot: ROOT,
      });
      assert.equal(popRes.ok, false);
      assert.equal(popRes.written, false);
      assert.equal(fs.readFileSync(filePath, 'utf8'), initialRaw);
    }

    // --allow-large-jump forwarded to --reload-url (HTTP 200) and failing --reload-url propagates ok:false
    const seeded = cloneBaseAnchors();
    seeded.mobility.liveObservations = {
      seoulDistrictStoreCount: {
        value: 25000,
        unit: 'stores',
        agency: 'Small Enterprise and Market Service (data.go.kr)',
        period: '2026-12-22',
        reference: 'seed',
        measured: true,
      },
    };
    writeAnchorsAtomic(filePath, seeded, { repoRoot: ROOT });

    let forwardedBody = null;
    const jumpReloadOk = await refreshAnchors({
      filePath,
      fetchOnline: true,
      allowLargeJump: true,
      reloadUrl: 'http://127.0.0.1:8788/anchors/reload',
      token: 'reload-secret-sentinel',
      env: { DATA_GO_KR_API_KEY: 'private/test-sentinel' },
      request: async (url, options) => {
        if (url.startsWith('http://127.0.0.1')) {
          forwardedBody = JSON.parse(options.body);
          return Response.json({ ok: true, reloaded: true });
        }
        return Response.json({
          header: { resultCode: '00', resultMsg: 'NORMAL SERVICE' },
          body: { totalCount: 80000, items: [{ bizesId: '1' }] },
        });
      },
      log: () => {},
      repoRoot: ROOT,
    });
    assert.equal(jumpReloadOk.ok, true);
    assert.equal(jumpReloadOk.written, true);
    assert.equal(jumpReloadOk.reload.ok, true);
    assert.deepEqual(forwardedBody, { allowLargeJump: true });

    // Failing --reload-url must return ok:false while preserving written:true and reload metadata without leaking secrets
    const failLogs = [];
    const reloadFail = await refreshAnchors({
      filePath,
      fetchOnline: true,
      reloadUrl: 'http://127.0.0.1:8788/anchors/reload',
      token: 'reload-secret-sentinel',
      env: { DATA_GO_KR_API_KEY: 'private/test-sentinel' },
      request: async url => {
        if (url.startsWith('http://127.0.0.1')) {
          return new Response('unauthorized reload-secret-sentinel', { status: 401 });
        }
        return Response.json({
          header: { resultCode: '00', resultMsg: 'NORMAL SERVICE' },
          body: { totalCount: 82000, items: [{ bizesId: '1' }] },
        });
      },
      log: l => failLogs.push(l),
      repoRoot: ROOT,
    });
    assert.equal(reloadFail.ok, false);
    assert.equal(reloadFail.written, true);
    assert.equal(reloadFail.reload.ok, false);
    assert.equal(reloadFail.reload.status, 401);
    assert.ok(reloadFail.errors.some(e => e.includes('HTTP 401')));
    assert.doesNotMatch([...failLogs, ...reloadFail.errors].join('\n'), /sentinel|https?:/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// 6. Banned punctuation hygiene across new files
await test('zero banned punctuation (U+2013, U+2014, U+00B7) in refresh script and test', () => {
  const banned = [0x2013, 0x2014, 0x00b7].map(c => String.fromCharCode(c));
  const files = [
    path.join(ROOT, 'scripts/refresh-kr-stats-anchors.mjs'),
    path.join(ROOT, 'tests/refresh-kr-stats-anchors.mjs'),
  ];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    for (const ch of banned) {
      assert.ok(!text.includes(ch), `banned char U+${ch.charCodeAt(0).toString(16)} in ${path.basename(f)}`);
    }
  }
});

console.log(`refresh-kr-stats-anchors tests passed: ${passed}/${passed}`);
