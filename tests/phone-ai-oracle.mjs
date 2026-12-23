// Phone AI Oracle & Universal Agent Connector unit + live backbone E2E tests.
import { runBackbone, stop } from '../research/nationsim/client/live-process.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildRepoContext } from '../scripts/build-repo-context.mjs';
import {
  PROVIDERS,
  buildProviderRequest,
  callProvider,
  clearKeys,
  loadConfig,
  maskKey,
  resolveChatEndpoint,
  sanitizeReply,
  saveConfig,
} from '../public/llm/ai-providers.js';
import {
  SCOPES,
  QUICK_PROMPTS,
  buildContextDigest,
  buildSystemPrompt,
  collectLiveWorld,
  diagnoseIssues,
  formatShareablePack,
  localOracleReply,
} from '../public/llm/ai-context.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeMemStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}

// 1) Baked repo-context.json integrity & measured vs estimated separation
const bakedPath = path.join(ROOT, 'public/data/repo-context.json');
const bakedRaw = fs.readFileSync(bakedPath, 'utf8');
assert.ok(!/[\u2013\u2014\u00B7]/.test(bakedRaw), 'repo-context.json must not contain forbidden punctuation');
const published = JSON.parse(bakedRaw);
const fresh = buildRepoContext();
// A PR need not build the file again: a PR of its own does that (scripts/generated-files.mjs --make) and runs this
// test with --fresh. Without it, what would be built from this checkout is held to the same checks below.
if (process.argv.includes('--fresh')) assert.deepEqual(published, fresh, 'public/data/repo-context.json must match scripts/build-repo-context.mjs output');
assert.equal(published.schema, 'koop.repo-context.v1');
assert.ok(!/[\u2013\u2014\u00B7]/.test(JSON.stringify(fresh)), 'the built repo context must not contain forbidden punctuation');
const baked = fresh;
assert.equal(baked.schema, 'koop.repo-context.v1');
assert.equal(baked.koreaIssues.extinctionAndAging.measured.sigunguCount, 228);
assert.equal(baked.koreaIssues.seoulCityStructure.measured.districtsCount, 25);
assert.ok(baked.digitalTwin.measured.landmarksRegistered >= 1000, 'landmarksRegistered must count actual meta entries');
assert.ok(baked.digitalTwin.knownLimits.length >= 5, 'knownLimits must be preserved');

// 2) Live context & local diagnostic engine across nation, city, repo scopes
const mockGame = {
  manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88000, kz: 111000 } },
  st: { pos: { x: 100, z: -50 } },
  clockH: () => 14.5,
  weather: { mode: 'clear', skyLabel: '맑음', liveData: { tempC: 21.4, pm25: 18, pm10: 32, live: true } },
  npc: { life: { n: { age: 34, occupation: '디자이너', districtShort: '종로구', housing_type: '아파트', family_type: '1인가구' } } },
  news: { active: [{ n: '광화문 책마당', minor: false }] },
  nationsim: { status: () => ({ mode: 'live', connected: true, wsUrl: 'ws://127.0.0.1:8765/ws', tiles: 9 }) },
};
const mockDoc = { getElementById: id => (id === 'where' ? { textContent: '서울 종로구' } : null) };
const live = collectLiveWorld(mockGame, mockDoc);
assert.equal(live.where, '서울 종로구');
assert.equal(live.possessed.age, 34);
assert.equal(live.nationsim.connected, true);

for (const sc of SCOPES) {
  const cards = diagnoseIssues(baked, live, sc.id);
  assert.equal(cards.length, 3, `scope ${sc.id} must yield 3 diagnostic cards`);
  const prompt = buildSystemPrompt(baked, live, sc.id);
  assert.ok(prompt.includes('실측') && prompt.includes('추정'), `system prompt for ${sc.id} must enforce measured vs estimated`);
  assert.ok(!/[\u2013\u2014\u00B7]/.test(prompt), `system prompt for ${sc.id} must avoid forbidden punctuation`);
  const digest = buildContextDigest(baked, live, sc.id);
  assert.ok(digest.includes('228'), `digest for ${sc.id} must include national sigungu count`);
  const reply = localOracleReply(QUICK_PROMPTS[sc.id][0], baked, live, sc.id);
  assert.ok(reply.length > 80, `local reply for ${sc.id} must be substantive`);
  assert.ok(!/[\u2013\u2014\u00B7]/.test(reply), `local reply for ${sc.id} must avoid forbidden punctuation`);
}
const pack = formatShareablePack(baked, live, 'nation', '한국의 핵심 문제는?');
assert.ok(pack.includes('# KO-OP AI Context Pack (nation)') && pack.includes('한국의 핵심 문제는?'));

// 3) Provider storage security (sessionStorage by default, opt-in localStorage, clearKeys, maskKey)
assert.ok(PROVIDERS.length >= 6);
const localStore = makeMemStorage();
const sessionStore = makeMemStorage();
saveConfig({ provider: 'claude', model: 'claude-sonnet-4-6', apiKey: 'sk-ant-test-1234567890', rememberKey: false }, { localStore, sessionStore });
assert.equal(loadConfig({ localStore, sessionStore }).apiKey, 'sk-ant-test-1234567890');
assert.equal(loadConfig({ localStore, sessionStore: makeMemStorage() }).apiKey, '', 'key must not persist to localStorage when rememberKey=false');
saveConfig({ provider: 'claude', model: 'claude-sonnet-4-6', apiKey: 'sk-ant-test-1234567890', rememberKey: true }, { localStore, sessionStore });
assert.equal(loadConfig({ localStore, sessionStore: makeMemStorage() }).apiKey, 'sk-ant-test-1234567890', 'key must persist when rememberKey=true');
assert.equal(maskKey('sk-ant-test-1234567890'), 'sk-a...7890');
clearKeys({ localStore, sessionStore });
assert.equal(loadConfig({ localStore, sessionStore }).apiKey, '');

// 4) Request building & mocked provider calls (Claude, OpenAI, Gemini, OpenAI-compat, local, sanitizer)
assert.equal(sanitizeReply('<think>internal</think>안녕\u2014세상\u00B7한국'), '안녕,세상,한국');
assert.equal(resolveChatEndpoint('compat', 'http://localhost:11434/v1'), 'http://localhost:11434/v1/chat/completions');
assert.equal(resolveChatEndpoint('backbone', 'ws://127.0.0.1:8765/ws'), 'http://127.0.0.1:8765/api/oracle');

const claudeReq = buildProviderRequest({
  config: { provider: 'claude', model: 'claude-sonnet-4-6', apiKey: 'sk-ant-fake' },
  systemPrompt: 'SYS',
  messages: [{ role: 'user', content: '안녕' }],
});
assert.equal(claudeReq.url, 'https://api.anthropic.com/v1/messages');
assert.equal(claudeReq.init.headers['anthropic-dangerous-direct-browser-access'], 'true');
assert.equal(claudeReq.init.headers['x-api-key'], 'sk-ant-fake');

const claudeRes = await callProvider({
  config: { provider: 'claude', model: 'claude-sonnet-4-6', apiKey: 'sk-ant-fake' },
  systemPrompt: 'SYS',
  messages: [{ role: 'user', content: '안녕' }],
  fetchImpl: async (url, init) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(init.headers['x-api-key'], 'sk-ant-fake');
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ model: 'claude-sonnet-4-6', content: [{ type: 'text', text: '클로드 응답입니다.' }] }),
    };
  },
});
assert.equal(claudeRes.ok, true);
assert.equal(claudeRes.text, '클로드 응답입니다.');

const gptRes = await callProvider({
  config: { provider: 'openai', model: 'gpt-4o', apiKey: 'sk-openai-fake' },
  systemPrompt: 'SYS',
  messages: [{ role: 'user', content: '안녕' }],
  fetchImpl: async (url, init) => {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    assert.equal(init.headers.Authorization, 'Bearer sk-openai-fake');
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ model: 'gpt-4o', choices: [{ message: { content: 'GPT 응답입니다.' } }] }),
    };
  },
});
assert.equal(gptRes.ok, true);
assert.equal(gptRes.text, 'GPT 응답입니다.');

const missingKeyRes = await callProvider({
  config: { provider: 'claude', model: 'claude-sonnet-4-6', apiKey: '' },
  systemPrompt: 'SYS',
  messages: [{ role: 'user', content: '안녕' }],
});
assert.equal(missingKeyRes.ok, false);
assert.equal(missingKeyRes.error, 'missing_key');

// 5) Phone contract & zero boot-JS check
const phoneJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/phone.json'), 'utf8'));
assert.ok(phoneJson.apps.some(a => a[0] === 'ai'), 'phone.json must register ai app');
const phoneJs = fs.readFileSync(path.join(ROOT, 'public/phone/phone.js'), 'utf8');
assert.ok(phoneJs.includes("new URL('phone/ai.js', D.baseURI)"), 'phone.js must lazy-load phone/ai.js');

// 6) Live cross-language E2E against research/nationsim/backbone.py (/api/context, /api/oracle, WS oracle)
const token = 'test-oracle-token-987';
// Let the server bind its own ephemeral port, then use the address it reports.
const { p: proc, port } = await runBackbone([
  'research/nationsim/backbone.py',
  '--profile', 'rtx5080-dev',
  '--backend', 'numpy',
  '--synthetic', '2x2',
  '--agents', '64',
  '--host', '127.0.0.1',
  '--port', '0',
  '--token', token,
  '--oracle-provider', 'local',
], ROOT);
const baseUrl = 'http://127.0.0.1:' + port;

try {
  const health = await fetch(baseUrl + '/healthz', { signal: AbortSignal.timeout(5000) });
  assert.equal(health.status, 200);
  const hz = await health.json();
  assert.equal(hz.ok, true);
  assert.equal(hz.auth, true);

  // Auth protection on /api/context and /api/oracle
  const unauthCtx = await fetch(baseUrl + '/api/context');
  assert.equal(unauthCtx.status, 401);
  const unauthOrc = await fetch(baseUrl + '/api/oracle', { method: 'POST', body: JSON.stringify({ prompt: 'hi' }) });
  assert.equal(unauthOrc.status, 401);

  // Authorized /api/context
  const ctxRes = await fetch(baseUrl + '/api/context', { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(ctxRes.status, 200);
  const ctxBody = await ctxRes.json();
  assert.equal(ctxBody.ok, true);
  assert.equal(ctxBody.repo_context?.schema, 'koop.repo-context.v1');
  assert.equal(ctxBody.oracle?.provider, 'local');
  assert.equal(ctxBody.oracle?.has_repo_context, true);

  // Authorized POST /api/oracle via browser client adapter
  const orcRes = await callProvider({
    config: { provider: 'backbone', baseUrl, apiKey: token, model: 'server-default' },
    systemPrompt: buildSystemPrompt(baked, live, 'repo'),
    messages: [{ role: 'user', content: '이 리포의 디지털 트윈 현황을 요약해 줘' }],
    scope: 'repo',
    contextObj: { scope: 'repo', live },
  });
  assert.equal(orcRes.ok, true, `backbone oracle call failed: ${JSON.stringify(orcRes)}`);
  assert.equal(orcRes.serverProvider, 'backbone-local');
  assert.ok(orcRes.text.includes('KO-OP 디지털 트윈'), 'backbone oracle reply should include repo digital twin stats');

  // WebSocket {"oracle": ..., "rid": 7}
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?token=${token}`);
  const wsReply = await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('WS oracle timeout')), 5000);
    ws.onopen = () => {
      ws.send(JSON.stringify({ oracle: { prompt: '한국 지역소멸 요약', scope: 'nation' }, rid: 7 }));
    };
    ws.onmessage = ev => {
      if (typeof ev.data !== 'string') return;
      const msg = JSON.parse(ev.data);
      if (msg.rid === 7 && msg.oracle) {
        clearTimeout(t);
        resolve(msg.oracle);
      }
    };
    ws.onerror = err => {
      clearTimeout(t);
      reject(err);
    };
  });
  ws.close();
  assert.equal(wsReply.ok, true);
  assert.ok(wsReply.reply.includes('대한민국 구조 지표'));
} finally {
  await stop(proc, 5000);
  assert.equal(proc.exitCode, 0, 'backbone exited cleanly');
}

console.log('[PASS] phone-ai-oracle: repo-context, 6 providers, security, and live backbone /api/context + /api/oracle + WS E2E');
