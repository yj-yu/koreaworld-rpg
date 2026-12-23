#!/usr/bin/env node
// Unit and live HTTP tests for Park et al. (2023/2024) hierarchical reflection trees
// (L0 observations -> L1 reflections -> L2 life-theme beliefs) and bounded 24/7 compaction.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MemoryStream } from '../research/seoulsim/society/memory.mjs';
import {
  REFLECTION_THEMES,
  DEFAULT_TREE_OPTIONS,
  createReflectionTree,
  classifyTheme,
  synthesizeL1Reflections,
  synthesizeL2Beliefs,
  compactMemoryStream,
  stepReflectionTree,
  serializeReflectionTree,
  restoreReflectionTree,
  beliefContextSummary,
  inspectReflectionTree,
} from '../research/seoulsim/society/reflection-tree.mjs';
import { MindService, PooledBrain, serve } from '../research/seoulsim/society/mind-service.mjs';
import { LLMBrain, RuleBrain } from '../research/seoulsim/society/llm.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const FORBIDDEN_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const t0 = Date.now();
const tmpDirs = [];

function mkTmpDir(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

process.on('exit', () => {
  for (const d of tmpDirs) {
    try { fs.rmSync(d, { recursive: true, force: true }); } catch {}
  }
});

// 1. Monotonic IDs after compaction (zero ID reuse collisions)
{
  const mem = new MemoryStream('mono:1', { reflectThreshold: 100 });
  const mind = { id: 'mono:1', p: { name: '김민준' }, mem, reflectionTree: createReflectionTree('mono:1') };
  for (let i = 0; i < 40; i++) {
    mem.add(i, `동네 산책 기록 ${i}`, 'obs', [], 2 + (i % 4));
  }
  assert.equal(mem.items.length, 40);
  const cRes = compactMemoryStream(mind, 50, { maxMemories: 15 });
  assert.equal(cRes.compacted, true);
  assert.equal(mem.items.length, 15);
  assert.equal(cRes.evicted, 25);

  const idsAfterCompact = new Set(mem.items.map(m => m.id));
  const maxBefore = Math.max(...idsAfterCompact);
  for (let i = 0; i < 10; i++) {
    const added = mem.add(60 + i, `새 관찰 ${i}`, 'obs', [], 3);
    assert.ok(added.id > maxBefore, 'new id must be strictly greater than pre-compaction ids');
    assert.ok(!idsAfterCompact.has(added.id), 'must never collide with existing ids');
    idsAfterCompact.add(added.id);
  }
  const allIds = mem.items.map(m => m.id);
  for (let i = 1; i < allIds.length; i++) {
    assert.ok(allIds[i] > allIds[i - 1], 'memory stream ids stay strictly increasing');
  }
  // L2 and belief kinds must not inflate acc
  const accBefore = mem.acc;
  mem.add(80, '인생 신념 테스트', 'reflection_l2', [], 9, [1, 2]);
  mem.add(81, '신념 항목 테스트', 'belief', [], 8, [1, 2]);
  assert.equal(mem.acc, accBefore, 'reflection_l2 and belief must not inflate mem.acc');
}

// 2. Theme classifier coverage across all 5 REFLECTION_THEMES
{
  assert.deepEqual([...REFLECTION_THEMES], ['social', 'work_economy', 'housing_place', 'wellbeing', 'civic_trust']);
  assert.equal(classifyTheme('월세와 전세 부담 때문에 동네를 고민했다', 'obs', []), 'housing_place');
  assert.equal(classifyTheme('출근길 통근과 회사 월급 물가가 걱정된다', 'obs', []), 'work_economy');
  assert.equal(classifyTheme('시청 정책과 세금 예산 뉴스를 봤다', 'news', []), 'civic_trust');
  assert.equal(classifyTheme('요즘 피곤하고 스트레스가 커서 휴식이 필요하다', 'obs', []), 'wellbeing');
  assert.equal(classifyTheme('오랜 친구를 만나 반갑게 대화했다', 'meet', ['친구']), 'social');
}

// 3. L0 -> L1 -> L2 hierarchy, strict evidence lineage, and deterministic reproducibility
{
  const runScenario = async () => {
    const ms = new MindService({ hot: 50, reflectThreshold: 20, l2Threshold: 3, maxMemories: 96 });
    const id = 'tree:det';
    const profile = { name: '이서연', age: 33, job: '회사원', region: 'seoul:mapo', place: '마포역' };
    const batches = [
      [
        ['직장 동료와 회사 물가와 월급 이야기를 나눴다', 'chat', ['동료A'], 7],
        ['출근길 통근이 길어져 피곤했다', 'obs', [], 7],
        ['동료A와 점심을 먹으며 일자리 전망을 얘기했다', 'meet', ['동료A'], 7],
      ],
      [
        ['뉴스에서 시청 교통 요금 정책과 세금 소식을 봤다', 'news', ['media'], 7],
        ['이웃과 동네 월세와 주거 환경 이야기를 나눴다', 'chat', ['이웃B'], 7],
        ['요즘 스트레스가 쌓여 산책으로 마음을 달랬다', 'obs', [], 7],
      ],
      [
        ['동료A와 야근 후 일과 생활비 균형을 이야기했다', 'chat', ['동료A'], 7],
        ['버스 파업 뉴스를 보고 공공 서비스 신뢰를 생각했다', 'news', ['media'], 7],
        ['주말에 친구와 만나 마음이 한결 편해졌다', 'meet', ['친구C'], 7],
      ],
    ];
    let t = 1;
    for (const batch of batches) {
      for (const [text, kind, who, imp] of batch) {
        ms.observe(id, t++, text, kind, who, imp, profile);
      }
      await ms.tick(t++, [id], { [id]: profile });
    }
    return { ms, tree: ms.getReflectionTree(id) };
  };

  const runA = await runScenario();
  const runB = await runScenario();
  assert.deepEqual(runA.tree, runB.tree, 'reflection tree synthesis must be deterministic under RuleBrain');

  const { tree } = runA;
  assert.equal(tree.estimated, true);
  assert.ok(tree.levels.l1Count >= 3, `expected >= 3 L1 reflections, got ${tree.levels.l1Count}`);
  assert.ok(tree.levels.l2Count >= 1, `expected >= 1 L2 life-theme belief, got ${tree.levels.l2Count}`);

  const l1IdSet = new Set(tree.l1.map(n => n.id));
  const l1MemIdSet = new Set(tree.l1.map(n => n.memId));
  for (const n of tree.l1) {
    assert.equal(n.level, 1);
    assert.ok(REFLECTION_THEMES.includes(n.theme), `L1 theme ${n.theme} must be valid`);
    assert.ok(Array.isArray(n.evidenceIds) && n.evidenceIds.length >= 1, 'L1 must cite L0 evidenceIds');
    assert.ok(!FORBIDDEN_RE.test(n.text), 'L1 text must not contain banned punctuation');
  }
  for (const b of tree.l2) {
    assert.equal(b.level, 2);
    assert.ok(REFLECTION_THEMES.includes(b.theme), `L2 theme ${b.theme} must be valid`);
    assert.ok(Array.isArray(b.evidenceNodeIds) && b.evidenceNodeIds.length >= 1, 'L2 must cite L1 node ids');
    for (const nid of b.evidenceNodeIds) {
      assert.ok(l1IdSet.has(nid), `L2 evidenceNodeId ${nid} must reference a real L1 node`);
    }
    assert.ok(Array.isArray(b.evidenceIds) && b.evidenceIds.length >= 1, 'L2 must cite L1 memIds');
    for (const mid of b.evidenceIds) {
      assert.ok(l1MemIdSet.has(mid), `L2 evidenceId ${mid} must reference a real L1 memId`);
    }
    assert.ok(!FORBIDDEN_RE.test(b.text), 'L2 text must not contain banned punctuation');
  }
  assert.ok(tree.edges.some(e => e.fromLevel === 0 && e.toLevel === 1), 'tree must contain L0 -> L1 edges');
  assert.ok(tree.edges.some(e => e.fromLevel === 1 && e.toLevel === 2), 'tree must contain L1 -> L2 edges');

  const summary = beliefContextSummary(runA.ms.hot.get('tree:det').reflectionTree);
  assert.ok(summary.length > 0 && summary.length <= 110, 'beliefContextSummary returns concise string');
  assert.ok(!FORBIDDEN_RE.test(summary), 'beliefContextSummary must have zero banned punctuation');
}

// 4. 300-observation 24/7 bounded compaction preserving Simile bio anchors & L2 beliefs
{
  const ms = new MindService({ hot: 10, maxMemories: 32, reflectThreshold: 30, l2Threshold: 3 });
  const id = 'longrun:24x7';
  const profile = { name: '박도윤', age: 41, job: '자영업', region: 'seoul:gangnam', place: '역삼역' };
  const m = ms.mind(id, profile);
  const initialBios = m.mem.items.filter(x => x.kind === 'bio').map(x => x.text);
  assert.equal(initialBios.length, 3, 'Simile grounding seeds 3 biographical anchors');

  for (let i = 0; i < 300; i++) {
    const texts = [
      `가게 매출과 임대료 정산 ${i}`,
      `단골 손님과 동네 이야기 ${i}`,
      `시청 소상공인 정책 뉴스 확인 ${i}`,
      `퇴근 후 피곤해서 잠시 산책 ${i}`,
    ];
    ms.observe(id, i + 1, texts[i % texts.length], i % 3 === 0 ? 'chat' : 'obs', i % 3 === 0 ? ['단골'] : [], 2 + (i % 3), profile);
    assert.ok(m.mem.items.length <= 32, `memory length ${m.mem.items.length} exceeded maxMemories 32 at step ${i}`);
    if ((i + 1) % 25 === 0) {
      await ms.tick(i + 1, [id], { [id]: profile });
      assert.ok(m.mem.items.length <= 32, `memory length exceeded 32 after tick at step ${i}`);
    }
  }

  const tree = ms.getReflectionTree(id);
  assert.ok(tree.compaction.compactions >= 1, 'compactions should trigger during 300-obs workload');
  assert.ok(tree.compaction.evictedTotal > 200, `expected > 200 evictions, got ${tree.compaction.evictedTotal}`);
  assert.equal(tree.compaction.bioAnchorsRetained, 3, 'all 3 Simile bio anchors must survive compaction');
  for (const bioText of initialBios) {
    assert.ok(m.mem.items.some(x => x.kind === 'bio' && x.text === bioText), 'specific bio anchor preserved');
  }
  assert.ok(tree.levels.l2Count >= 1, 'L2 beliefs must be synthesized and preserved');
  assert.ok(m.mem.items.some(x => x.kind === 'reflection_l2'), 'L2 belief item preserved in MemoryStream');
  assert.ok(
    tree.l1.some(n => n.archivedEvidenceCount > 0) || tree.edges.some(e => e.fromLevel === 0 && e.live === false),
    'archived L0 evidence must be tracked cleanly after compaction',
  );
  assert.ok(tree.levels.l1Count <= DEFAULT_TREE_OPTIONS.maxL1Nodes, 'L1 node count bounded');
  assert.ok(tree.levels.l2Count <= DEFAULT_TREE_OPTIONS.maxL2Nodes, 'L2 node count bounded');

  const st = ms.stats();
  assert.equal(st.maxMemories, 32);
  assert.ok(st.reflectionL1Total >= 3);
  assert.ok(st.reflectionL2Total >= 1);
  assert.ok(st.compactionsTotal >= 1);
  assert.ok(st.avgMemoriesPerHotMind > 0 && st.avgMemoriesPerHotMind <= 32);
}

// 5. Optional LLMBrain path: valid JSON + banned-punctuation scrubbing + invalid evidence pinning + broken JSON fallback
{
  const emDash = String.fromCharCode(0x2014);
  const enDash = String.fromCharCode(0x2013);
  const midDot = String.fromCharCode(0x00b7);
  let calls = 0;
  const mockFetch = async (_url, init) => {
    calls++;
    const body = JSON.parse(init.body);
    const sys = body.messages[0].content;
    const usr = body.messages[1].content;
    if (usr.includes('broken-citizen')) {
      return { json: async () => ({ choices: [{ message: { content: 'not valid json {{{' } }] }) };
    }
    if (sys.includes('1st-order')) {
      return {
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                insights: [
                  {
                    text: `동네 이웃과 자주 소통하며${emDash}생활비와${midDot}통근을 함께 고민한다`,
                    theme: 'social',
                    evidence: [999999, -1], // invalid ids must be pinned to real candidate ids
                  },
                ],
              }),
            },
          }],
        }),
      };
    }
    if (sys.includes('2nd-order')) {
      return {
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                beliefs: [
                  {
                    text: `일상의 안정과${enDash}이웃 연대가 삶의 버팀목이다`,
                    theme: 'social',
                    evidenceNodeIds: ['l1:1', 'l1:999'],
                  },
                ],
              }),
            },
          }],
        }),
      };
    }
    return { json: async () => ({ choices: [{ message: { content: JSON.stringify({ thought: '오늘도 차분히 지내야지' }) } }] }) };
  };

  const ms = new MindService({ brain: new LLMBrain({ fetchFn: mockFetch }), reflectThreshold: 15, l2Threshold: 2 });
  ms.observe('llm:ok', 1, '이웃과 장을 보며 물가 이야기를 나눴다', 'chat', ['이웃'], 8, { name: '정지우' });
  ms.observe('llm:ok', 2, '퇴근길 이웃과 다시 인사했다', 'meet', ['이웃'], 8, { name: '정지우' });
  await ms.reflectMind('llm:ok', { t: 3, force: true });
  ms.observe('llm:ok', 4, '이웃과 주말 모임을 약속했다', 'chat', ['이웃'], 8, { name: '정지우' });
  const r2 = await ms.reflectMind('llm:ok', { t: 5, force: true, forceL2: true });

  assert.ok(calls >= 2, 'mock LLM should have been called');
  assert.ok(r2.tree.l1.length >= 2);
  assert.ok(r2.tree.l2.length >= 1);
  assert.ok(!FORBIDDEN_RE.test(JSON.stringify(r2.tree)), 'LLM outputs must be scrubbed of banned punctuation');
  for (const n of r2.tree.l1) {
    assert.ok(n.evidenceIds.length >= 1 && n.evidenceIds.every(id => id < 999999), 'invalid LLM evidence ids must be pinned to real candidate ids');
  }
  for (const b of r2.tree.l2) {
    assert.ok(b.evidenceNodeIds.includes('l1:1') && !b.evidenceNodeIds.includes('l1:999'), 'L2 evidenceNodeIds must filter out bogus ids');
  }

  // Broken JSON fallback must succeed without throwing
  ms.observe('llm:broken', 1, '출근길에 비가 왔다', 'obs', [], 8, { name: 'broken-citizen' });
  ms.observe('llm:broken', 2, '회사에서 회의를 했다', 'obs', [], 8, { name: 'broken-citizen' });
  const rb = await ms.reflectMind('llm:broken', { t: 3, force: true });
  assert.equal(rb.ok, true);
  assert.ok(rb.tree.l1.length >= 1, 'broken LLM JSON must fall back to deterministic rule reflection');
  assert.ok(ms.brain.failures >= 1);
}

// 6. Cold demotion, JSONL checkpoint round-trip, and legacy 5-tuple backward compatibility
{
  const dir = mkTmpDir('rt-ckpt-');
  const file = path.join(dir, 'minds-cold.jsonl');

  const ms1 = new MindService({ hot: 1, reflectThreshold: 12, l2Threshold: 2 });
  ms1.observe('c1', 1, '동료와 일자리와 물가 이야기를 했다', 'chat', ['동료'], 7);
  ms1.observe('c1', 2, '회사 출근길에 교통 혼잡을 겪었다', 'obs', [], 7);
  await ms1.reflectMind('c1', { t: 3, force: true });
  ms1.observe('c1', 4, '이웃과 동네 월세 이야기를 했다', 'chat', ['이웃'], 7);
  await ms1.reflectMind('c1', { t: 5, force: true, forceL2: true });
  const beforeTree = ms1.getReflectionTree('c1');
  assert.ok(beforeTree.levels.l1Count >= 2);
  assert.ok(beforeTree.levels.l2Count >= 1);

  // Demote c1 by promoting c2 (hot: 1)
  ms1.mind('c2');
  assert.ok(ms1.cold.has('c1'), 'c1 should be demoted to cold');
  const saveRes = ms1.save(file);
  assert.equal(saveRes.ok, true);

  // Append a legacy 5-tuple mind line (no `rt`, 5-element memory tuples) to verify backward compatibility
  const legacyLine = JSON.stringify([
    'legacy:1',
    {
      mood: 0.25,
      mem: [
        [1, '시장에서 옛 친구를 만났다', 'meet', ['친구'], 8],
        [2, '뉴스에서 정책 소식을 들었다', 'news', ['media'], 5],
      ],
      opinions: { tax: 0.1, local: -0.2 },
      ties: {},
      knownNews: [],
      socialReliefDay: null,
      bioSeeded: true,
    },
  ]);
  fs.appendFileSync(file, legacyLine + '\n', 'utf8');

  const ms2 = new MindService({ hot: 10, reflectThreshold: 12, l2Threshold: 2 });
  const loadRes = ms2.load(file);
  assert.ok(loadRes.loaded >= 3);

  const restoredTree = ms2.getReflectionTree('c1');
  assert.equal(restoredTree.levels.l1Count, beforeTree.levels.l1Count, 'L1 nodes survive cold + JSONL round-trip');
  assert.equal(restoredTree.levels.l2Count, beforeTree.levels.l2Count, 'L2 beliefs survive cold + JSONL round-trip');
  assert.deepEqual(restoredTree.l2.map(x => x.text), beforeTree.l2.map(x => x.text));

  // Verify nextId advanced past restored IDs so subsequent observes never collide
  const c1Mind = ms2.hot.get('c1');
  const maxRestored = Math.max(...c1Mind.mem.items.map(x => x.id));
  const newItem = c1Mind.mem.add(20, '복원 후 새 기억', 'obs', [], 4);
  assert.ok(newItem.id > maxRestored, 'nextId must advance past restored memory ids');

  // Legacy 5-tuple citizen promotes cleanly with empty fresh reflection tree
  const legTree = ms2.getReflectionTree('legacy:1');
  assert.equal(legTree.owner, 'legacy:1');
  assert.equal(legTree.levels.l1Count, 0);
  assert.equal(legTree.levels.l2Count, 0);
  assert.ok(ms2.hot.get('legacy:1').mem.items.some(x => x.text.includes('옛 친구')));

  // Direct restoreReflectionTree handles malformed/null input safely
  const emptyTree = restoreReflectionTree('safe:1', null);
  assert.equal(emptyTree.owner, 'safe:1');
  assert.deepEqual(emptyTree.nodes, []);
  assert.equal(serializeReflectionTree(null), null);
}

// 7. Live HTTP API: GET /reflections, POST /reflect, additive GET /stats and GET /snapshot
{
  const ms = new MindService({ hot: 20, maxMemories: 40, reflectThreshold: 15, l2Threshold: 2 });
  const srv = await serve(ms, 0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    // Missing id -> 400
    const badGet = await fetch(`${base}/reflections`);
    assert.equal(badGet.status, 400);
    const badPost = await fetch(`${base}/reflect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badPost.status, 400);

    // Seed observations via HTTP
    for (let i = 0; i < 4; i++) {
      const obsRes = await fetch(`${base}/observe`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          id: 'http:m1',
          t: i + 1,
          text: `이웃과 동네 교통 및 물가 이야기를 나눴다 ${i}`,
          kind: 'chat',
          who: ['이웃'],
          importance: 6,
        }),
      });
      assert.equal(obsRes.status, 200);
    }

    const r1 = await (await fetch(`${base}/reflect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'http:m1', t: 10, force: true }),
    })).json();
    assert.equal(r1.ok, true);
    assert.equal(r1.estimated, true);
    assert.ok(r1.tree.levels.l1Count >= 1);

    const r2 = await (await fetch(`${base}/reflect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'http:m1', t: 12, force: true, forceL2: true }),
    })).json();
    assert.equal(r2.ok, true);
    assert.ok(r2.tree.levels.l2Count >= 1);

    const gRes = await fetch(`${base}/reflections?id=http:m1`);
    assert.equal(gRes.status, 200);
    const gJson = await gRes.json();
    assert.equal(gJson.owner, 'http:m1');
    assert.equal(gJson.estimated, true);
    assert.ok(gJson.levels.l1Count >= 2);
    assert.ok(gJson.levels.l2Count >= 1);
    assert.ok(!FORBIDDEN_RE.test(JSON.stringify(gJson)), 'HTTP reflection response must have zero banned punctuation');

    const snap = await (await fetch(`${base}/snapshot?ids=http:m1`)).json();
    assert.ok(snap['http:m1'].l2Beliefs >= 1, 'snapshot includes additive l2Beliefs');

    const stats = await (await fetch(`${base}/stats`)).json();
    assert.equal(stats.maxMemories, 40);
    assert.ok(stats.reflectionL1Total >= 2);
    assert.ok(stats.reflectionL2Total >= 1);
    assert.ok(Number.isFinite(stats.avgMemoriesPerHotMind));
  } finally {
    srv.close();
  }
}

// 8. Punctuation hygiene scan across modified/added Part A source & test files
{
  const files = [
    path.join(ROOT, 'research/seoulsim/society/memory.mjs'),
    path.join(ROOT, 'research/seoulsim/society/reflection-tree.mjs'),
    path.join(ROOT, 'research/seoulsim/society/mind-service.mjs'),
    path.join(ROOT, 'tests/reflection-tree.mjs'),
  ];
  for (const f of files) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!FORBIDDEN_RE.test(content), `Forbidden punctuation found in ${path.relative(ROOT, f)}`);
  }
}

// Ensure standalone direct calls to synthesizeL1Reflections / synthesizeL2Beliefs / stepReflectionTree work
{
  const mem = new MemoryStream('direct:1', { reflectThreshold: 10 });
  const mind = { id: 'direct:1', p: { name: '최수아' }, mem, reflectionTree: createReflectionTree('direct:1') };
  mem.add(1, '직장 일자리가 안정되었다', 'obs', [], 6);
  mem.add(2, '월급과 생활비 계획을 세웠다', 'obs', [], 6);
  const l1 = await synthesizeL1Reflections(mind, 3, new RuleBrain());
  assert.ok(l1.length >= 1);
  mem.add(4, '동네 월세가 조금 올랐다', 'obs', [], 6);
  const st = await stepReflectionTree(mind, 5, new RuleBrain(), { force: true, forceL2: true });
  assert.ok(st.l1Count >= 2);
  assert.ok(st.l2Count >= 1);
  const l2Extra = await synthesizeL2Beliefs(mind, 6, new RuleBrain());
  assert.ok(l2Extra.length >= 1);
}

// 9. Regression (Finding 1): 1,100-obs 24/7 stress across maxMemories = 16, 32, 96 (no L0/chat starvation, no L2 leak)
{
  const isL0NonBio = k => k !== 'bio' && k !== 'reflection' && k !== 'reflection_l2' && k !== 'belief';
  for (const maxMem of [16, 32, 96]) {
    const ms = new MindService({ hot: 10, maxMemories: maxMem, reflectThreshold: 15, l2Threshold: 2 });
    const id = `stress:${maxMem}`;
    const prof = { name: '김하준', age: 35, job: '회사원', region: 'seoul:mapo', place: '합정역' };
    const m = ms.mind(id, prof);
    const initialBios = m.mem.items.filter(x => x.kind === 'bio').map(x => x.text);
    assert.equal(initialBios.length, 3);

    let l0ZeroSlotsSteps = 0;
    for (let i = 1; i <= 1100; i++) {
      ms.observe(id, i, `출근길과 동네 물가 관찰 기록 ${i}`, 'obs', [], 3, prof);
      assert.ok(m.mem.items.length <= maxMem, `maxMemories=${maxMem}: length ${m.mem.items.length} exceeded cap at step ${i}`);
      const l2InMem = m.mem.items.filter(x => x.kind === 'reflection_l2').length;
      assert.ok(l2InMem <= DEFAULT_TREE_OPTIONS.maxL2Nodes, `maxMemories=${maxMem}: reflection_l2 count ${l2InMem} leaked past maxL2Nodes`);
      const nonBioL0 = m.mem.items.filter(x => isL0NonBio(x.kind)).length;
      if (nonBioL0 === 0) l0ZeroSlotsSteps++;
      if (i % 25 === 0) {
        await ms.tick(i, [id], { [id]: prof });
        assert.ok(m.mem.items.length <= maxMem);
      }
    }
    assert.equal(l0ZeroSlotsSteps, 0, `maxMemories=${maxMem}: L0 working slots must never hit 0`);

    // Fresh observe must survive immediately
    ms.observe(id, 1200, '방금 새로 본 중요한 동네 소식', 'obs', [], 3, prof);
    assert.ok(m.mem.items.some(x => x.text === '방금 새로 본 중요한 동네 소식'), `maxMemories=${maxMem}: fresh observe must survive`);

    // 2-turn chat must retain player memory (knows === true on 2nd turn)
    await ms.chat(id, 1205, '안녕하세요, 요즘 동네 물가가 어때요?', prof);
    const c2 = await ms.chat(id, 1210, '지난번에 나눈 이야기 기억하시나요?', prof);
    assert.equal(c2.knows, true, `maxMemories=${maxMem}: second chat turn must recognize player (knows === true)`);
    assert.ok(m.mem.items.some(x => x.kind === 'chat' && x.who.includes('player')), `maxMemories=${maxMem}: chat memory must be retained`);

    // Bio anchors, L2 parity, and archivedEvidenceCount accuracy
    for (const bioText of initialBios) {
      assert.ok(m.mem.items.some(x => x.kind === 'bio' && x.text === bioText), `maxMemories=${maxMem}: bio anchor preserved`);
    }
    const tree = ms.getReflectionTree(id);
    const liveIds = new Set(m.mem.items.map(x => x.id));
    assert.ok(tree.l2.length >= 1, `maxMemories=${maxMem}: L2 beliefs synthesized`);
    for (const b of tree.l2) {
      assert.ok(liveIds.has(b.memId), `maxMemories=${maxMem}: active L2 belief ${b.id} must be retained in MemoryStream`);
    }
    for (const n of tree.l1) {
      const expectedArchived = n.evidenceIds.filter(eid => !liveIds.has(eid)).length;
      assert.equal(n.archivedEvidenceCount, expectedArchived, `maxMemories=${maxMem}: archivedEvidenceCount mismatch for ${n.id}`);
    }
  }
}

// 10. Regression (Finding 2): 24/7 idle applyWorldBrief() + socialTick() stays bounded <= maxMemories
{
  const ms = new MindService({ hot: 10, maxMemories: 20 });
  const a = ms.mind('idle:a', { region: 'seoul:jongno', place: '종로', activity: 'out' });
  const b = ms.mind('idle:b', { region: 'seoul:jongno', place: '종로', activity: 'out' });
  for (let day = 1; day <= 30; day++) {
    ms.applyWorldBrief({
      gameDay: day,
      week: Math.ceil(day / 7),
      weather: { label: day % 2 === 0 ? '비' : '맑음', rain: day % 2 === 0 },
      topNewsKo: `${day}일차 서울시 물가와 교통 정책 브리핑 소식`,
      cpiYoY: 2.4,
      unemployment: 3.1,
      seoulSat: 63,
      nationSat: 60,
    });
    ms.socialTick(day * 24 + 12, { maxPairs: 16 });
    assert.ok(a.mem.items.length <= 20, `idle mind A exceeded maxMemories=20 on day ${day}: ${a.mem.items.length}`);
    assert.ok(b.mem.items.length <= 20, `idle mind B exceeded maxMemories=20 on day ${day}: ${b.mem.items.length}`);
  }
  assert.ok(ms.stats().compactionsTotal >= 1, 'idle worldBrief + socialTick must trigger compactions');
}

// 11. Regression (Finding 3): Cold demotion nextId monotonicity & archivedEvidenceCount reconciliation
{
  const ms = new MindService({ hot: 2, maxMemories: 48, reflectThreshold: 12, l2Threshold: 2 });
  const ids = ['dem:0', 'dem:1', 'dem:2', 'dem:3'];
  const prevNextId = new Map();
  let t = 1;
  for (let round = 0; round < 12; round++) {
    for (const id of ids) {
      const m = ms.mind(id);
      if (prevNextId.has(id)) {
        assert.ok(
          m.mem.nextId >= prevNextId.get(id),
          `nextId rolled back for ${id} at round ${round}: ${m.mem.nextId} < ${prevNextId.get(id)}`,
        );
      }
      const liveIds = new Set(m.mem.items.map(x => x.id));
      for (const n of m.reflectionTree.nodes) {
        if (n.level === 1) {
          const expected = n.evidenceIds.filter(eid => !liveIds.has(eid)).length;
          assert.equal(n.archivedEvidenceCount, expected, `cold round ${round} archivedEvidenceCount mismatch on ${id}/${n.id}`);
        }
      }
      ms.observe(id, t++, `직장 동료와 통근 물가 이야기 ${round}`, 'chat', ['동료'], 7);
      ms.observe(id, t++, `동네 월세와 정책 뉴스 확인 ${round}`, 'news', ['media'], 7);
      await ms.reflectMind(id, { t: t++, force: true, forceL2: round % 2 === 1 });
      prevNextId.set(id, m.mem.nextId);
    }
  }

  // Specific truncated-mem scenario: 6 bio + 10 L2 + newer L1 node with higher memId than kept 16 items
  const ms2 = new MindService({ hot: 1, maxMemories: 64, reflectThreshold: 10, l2Threshold: 2 });
  const mA = ms2.mind('trunc:a');
  for (let i = 0; i < 3; i++) mA.mem.add(0, `추가 생애 기억 ${i}`, 'bio', [], 9);
  for (let i = 1; i <= 12; i++) {
    ms2.observe('trunc:a', i * 2, `동네 일자리와 주거 변화 ${i}`, 'obs', [], 7);
    await ms2.reflectMind('trunc:a', { t: i * 2 + 1, force: true, forceL2: true });
  }
  ms2.observe('trunc:a', 100, '최신 회고 대상 관찰', 'obs', [], 7);
  await ms2.reflectMind('trunc:a', { t: 101, force: true, forceL2: false });
  const nextBefore = mA.mem.nextId;
  // Demote trunc:a by promoting trunc:b
  ms2.mind('trunc:b');
  assert.ok(ms2.cold.has('trunc:a'));
  const rePromoted = ms2.mind('trunc:a');
  assert.ok(rePromoted.mem.nextId >= nextBefore, `nextId rewound across demotion: ${rePromoted.mem.nextId} < ${nextBefore}`);
  const treeRefIds = new Set();
  for (const n of rePromoted.reflectionTree.nodes) {
    if (n.memId >= 0) treeRefIds.add(n.memId);
    for (const eid of n.evidenceIds) treeRefIds.add(eid);
  }
  const fresh = rePromoted.mem.add(105, '복원 직후 새 관찰', 'obs', [], 4);
  assert.ok(!treeRefIds.has(fresh.id), `new memory id ${fresh.id} collided with reflectionTree reference`);
}

// 12. Regression (Finding 4): Corrupt JSONL checkpoint recovery & memory/node ID deduplication
{
  const dir = mkTmpDir('rt-corrupt-');
  const file = path.join(dir, 'corrupt.jsonl');
  const lines = [
    'not-json-at-all{{{',
    JSON.stringify(['dup:1', {
      mood: 0.1,
      mem: [
        [1, '첫 기억 A', 'obs', [], 4, null, 0],
        [2, '중복 ID 기억 B', 'obs', [], 5, null, 0],
        [3, '기억 C', 'obs', [], 4, null, 5],
        [4, '중복 ID 기억 D', 'obs', [], 5, null, 5],
        [5, '레거시 5튜플 기억', 'obs', [], 4],
      ],
      rt: {
        nodes: [
          { id: 'l1:1', memId: 60, level: 1, t: 10, theme: 'social', text: '회고 1', importance: 7, evidenceIds: [0, 5], evidenceKinds: ['obs'], archivedEvidenceCount: 0 },
          { id: 'l1:1', memId: 61, level: 1, t: 11, theme: 'social', text: '중복 노드', importance: 7, evidenceIds: [0], evidenceKinds: ['obs'], archivedEvidenceCount: 0 },
        ],
      },
      bioSeeded: true,
    }]),
    JSON.stringify(['hostile:1', {
      mood: { toString: 1, valueOf: 1 },
      nextId: { toString: 1 },
      ties: {
        badObj: { toString: 1, valueOf: 1 },
        toString: 0.9,
        constructor: 0.8,
        'good:friend': 0.75,
      },
      knownNews: [
        { id: 'n1', text: '소식' + String.fromCharCode(0x2014) + '테스트', bias: { toString: 1 }, t: { toString: 1 } },
      ],
      mem: [
        [1, { toString: 1, valueOf: 1 }, 'obs', [], 3],
        [{ toString: 1 }, 'bad time', 'obs', [], 3],
        [2, '정상 기억은 살아남는다', 'obs', [{ toString: 1 }, '이웃'], 5, ['bad', 1], 2],
      ],
      rt: {
        lastReflectT: { toString: 1 },
        nodes: [
          { id: { toString: 1, valueOf: 1 }, level: 1, text: 'bad id' },
          { id: 'l1:2', level: 1, text: { toString: 1, valueOf: 1 } },
          { id: 'l1:3', level: 1, memId: 10, t: { toString: 1 }, text: '정상 회고 노드', evidenceIds: [2] },
        ],
      },
      bioSeeded: true,
    }]),
  ];
  fs.writeFileSync(file, lines.join('\n') + '\n', 'utf8');

  const ms = new MindService({ hot: 10 });
  const loadRes = ms.load(file);
  assert.equal(loadRes.loaded, 2);

  const mDup = ms.mind('dup:1');
  const dupIds = mDup.mem.items.map(x => x.id);
  assert.equal(new Set(dupIds).size, dupIds.length, `restored mem IDs must be strictly unique, got ${JSON.stringify(dupIds)}`);
  assert.ok(mDup.mem.nextId > 60, `nextId (${mDup.mem.nextId}) must advance past rt node memId 60`);
  assert.equal(mDup.reflectionTree.nodes.length, 1, 'duplicate rt node ids must be deduplicated');

  const mHostile = ms.mind('hostile:1');
  assert.equal(mHostile.mem.items.length, 1, 'corrupt mem tuples skipped without throwing');
  assert.equal(mHostile.mem.items[0].text, '정상 기억은 살아남는다');
  assert.equal(mHostile.reflectionTree.nodes.length, 1, 'corrupt rt nodes skipped without throwing');
  assert.equal(mHostile.reflectionTree.nodes[0].id, 'l1:3');
  assert.deepEqual(mHostile.ties, { 'good:friend': 0.75 }, 'corrupt c.ties must filter hostile objects and prototype keys');
  assert.equal(mHostile.knownNews.length, 1);
  assert.ok(!FORBIDDEN_RE.test(mHostile.knownNews[0].text), 'restored knownNews must scrub banned punctuation');
}

// 13. Regression (Finding 5 & 6): null coercion, PooledBrain sync throw, rejecting/whitespace brain, highLoss branch, live HTTP 0x500
{
  const msNull = new MindService({ maxMemories: null, reflectThreshold: '', l2Threshold: false });
  assert.equal(msNull.maxMemories, DEFAULT_TREE_OPTIONS.maxMemories);
  assert.equal(msNull.reflectThreshold, DEFAULT_TREE_OPTIONS.l1Threshold);
  assert.equal(msNull.l2Threshold, DEFAULT_TREE_OPTIONS.l2Threshold);

  msNull.observe('proto', 10, '직장 일과 물가 이야기', 'obs', [], 7);
  await msNull.tick(50, ['proto']);
  const rNullT = await msNull.reflectMind('proto', { t: null, force: true });
  assert.equal(rNullT.tree.l1[rNullT.tree.l1.length - 1].t, 50, 'reflectMind({ t: null }) must fall back to m.last (50), not 0');

  // PooledBrain wrapping a sync-throwing inner brain must not leak inflight or throw
  const syncThrowBrain = { name: 'sync-boom', ask() { throw new Error('sync boom'); } };
  const pooled = new PooledBrain(syncThrowBrain, { concurrency: 2 });
  const pbOut = await pooled.ask('reflect_l1', 'k1', [], () => ({ ok: 'fallback' }), () => true);
  assert.deepEqual(pbOut, { ok: 'fallback' });
  assert.equal(pooled.inflight, 0, 'PooledBrain inflight must return to 0 after sync throw');

  // Direct synthesizeL1Reflections & synthesizeL2Beliefs with rejecting brain and whitespace-only brain
  const mem = new MemoryStream('err:1', { reflectThreshold: 10 });
  const mind = {
    id: 'err:1',
    p: { name: '최수아' },
    mem,
    grounding: { biasProfile: { lossAversion: 0.8, trustPrior: 0.5 } },
    reflectionTree: createReflectionTree('err:1'),
  };
  mem.add(1, '직장 월급과 생활비 물가가 부담된다', 'obs', [], 6);
  mem.add(2, '출근길 통근과 일자리 안정을 고민했다', 'obs', [], 6);

  const rejectingBrain = { ask: async () => { throw new Error('async reject'); } };
  const l1Rej = await synthesizeL1Reflections(mind, 3, rejectingBrain);
  assert.ok(l1Rej.length >= 1, 'rejecting brain must fall back cleanly on L1');

  const wsBrain = { ask: async () => ({ insights: [{ text: '   ', theme: 'work_economy' }], beliefs: [{ text: '   ', theme: 'work_economy' }] }) };
  const l1Ws = await synthesizeL1Reflections(mind, 4, wsBrain);
  assert.ok(l1Ws.length >= 1, 'whitespace-only brain must fall back cleanly on L1');

  const l2Rej = await synthesizeL2Beliefs(mind, 5, rejectingBrain);
  assert.ok(l2Rej.length >= 1, 'rejecting brain must fall back cleanly on L2');
  assert.ok(
    l2Rej.some(b => b.text.includes('안정이 우선')),
    `highLoss branch (>= 0.65) must be reachable for lossAversion=0.8, got: ${l2Rej.map(b => b.text).join(' | ')}`,
  );

  const l2Ws = await synthesizeL2Beliefs(mind, 6, wsBrain);
  assert.ok(l2Ws.length >= 1, 'whitespace-only brain must fall back cleanly on L2');

  // Banned-punctuation-only bypass brain must trigger fallback (never pure commas)
  const punctOnly = String.fromCharCode(0x2014, 0x2013, 0x00b7, 0x20, 0x2014);
  const punctBrain = {
    ask: async () => ({
      insights: [{ text: punctOnly, theme: 'work_economy' }],
      beliefs: [{ text: punctOnly, theme: 'work_economy' }],
    }),
  };
  const l1Punct = await synthesizeL1Reflections(mind, 7, punctBrain);
  assert.ok(l1Punct.length >= 1 && !/^[\s,]+$/.test(l1Punct[0].text), 'banned-punct-only brain must fall back to Korean text on L1');
  assert.ok(!FORBIDDEN_RE.test(l1Punct[0].text));
  const l2Punct = await synthesizeL2Beliefs(mind, 8, punctBrain);
  assert.ok(l2Punct.length >= 1 && !/^[\s,]+$/.test(l2Punct[0].text), 'banned-punct-only brain must fall back to Korean text on L2');
  assert.ok(!FORBIDDEN_RE.test(l2Punct[0].text));

  // Live HTTP hostile barrage: 0 HTTP 500s, zero banned punctuation echoed, safe prototype activity lookup
  const msHttp = new MindService({ hot: 20 });
  msHttp.observe('seed:a', 1, '동네 산책을 다녀왔다', 'obs', [], 4);
  msHttp.observe('seed:b', 2, '출근길 지하철을 탔다', 'obs', [], 4);
  const srv = await serve(msHttp, 0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const enDash = String.fromCharCode(0x2013);
    const emDash = String.fromCharCode(0x2014);
    const midDot = String.fromCharCode(0x00b7);
    const hostileObj = { toString: 1, valueOf: 1 };
    const hostilePosts = [
      ['/reflect', JSON.stringify({ id: hostileObj }), 400],
      ['/reflect', JSON.stringify({ id: {} }), 400],
      ['/reflect', JSON.stringify({ id: ['a', 'b'] }), 400],
      ['/reflect', JSON.stringify({ id: 'opt:2', t: hostileObj }), 400],
      ['/reflect', JSON.stringify({ id: 'opt:3', t: null }), 400],
      ['/reflect', JSON.stringify({ id: 'opt:4', profile: 'evil' }), 400],
      ['/reflect', JSON.stringify({ id: 'opt:6', profile: { name: hostileObj, job: { toString: 1 } } }), 200],
      ['/observe', 'null', 400],
      ['/observe', JSON.stringify({ id: { toString: 1 } }), 400],
      ['/observe', JSON.stringify({ id: `bad${emDash}obs`, t: 1, text: 'hi' }), 400],
      ['/tick', 'null', 400],
      ['/tick', JSON.stringify({ t: 6, ids: [`bad${emDash}1${midDot}x`] }), 400],
      ['/chat', 'null', 400],
      ['/chat', JSON.stringify({ id: `bad${enDash}chat`, t: 1, text: '안녕' }), 400],
      ['/social-tick', JSON.stringify({ t: 1, maxPairs: hostileObj }), 200],
      ['/social-tick', JSON.stringify({ t: 1, eps: hostileObj }), 200],
      ['/social-tick', JSON.stringify({ t: 1, seed: hostileObj }), 200],
      ['/world-brief', JSON.stringify({ gameDay: hostileObj }), 200],
      ['/world-brief', JSON.stringify({ gameDay: 1, weather: { label: hostileObj } }), 200],
      ['/world-brief', JSON.stringify({ gameDay: 2, topNewsKo: `서울${enDash}교통${emDash}물가${midDot}소식`, news: [`뉴스${emDash}1`] }), 200],
      ['/panel-survey', JSON.stringify({ sampleSize: hostileObj, seed: hostileObj }), 200],
      ['/calibrate', JSON.stringify({ moodBias: hostileObj, targets: { lifeSat: hostileObj }, observed: { meanMood: hostileObj } }), 200],
    ];
    for (const [ep, rawBody, expected] of hostilePosts) {
      const resp = await fetch(`${base}${ep}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: rawBody,
      });
      assert.notEqual(resp.status, 500, `POST ${ep} with ${rawBody} must never return HTTP 500`);
      assert.equal(resp.status, expected, `POST ${ep} with ${rawBody} expected ${expected}, got ${resp.status}`);
      const txt = await resp.text();
      assert.ok(!FORBIDDEN_RE.test(txt), `POST ${ep} response must not contain banned punctuation: ${txt}`);
    }

    for (const ep of [
      `/reflections?id=${encodeURIComponent(`m${emDash}1${midDot}x`)}`,
      `/grounding?id=${encodeURIComponent(`bad${emDash}g`)}`,
      `/snapshot?ids=${encodeURIComponent(`bad${emDash}g`)}`,
    ]) {
      const resp = await fetch(`${base}${ep}`);
      assert.equal(resp.status, 400, `GET ${ep} must reject banned punctuation in id`);
      const txt = await resp.text();
      assert.ok(!FORBIDDEN_RE.test(txt), `GET ${ep} must not echo banned punctuation`);
    }

    // Prototype activity lookup bug regression: profile.activity = "toString" must produce valid Korean thought
    const actResp = await fetch(`${base}/tick`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ t: 5, ids: ['act:1'], profiles: { 'act:1': { activity: 'toString' } } }),
    });
    assert.equal(actResp.status, 200);
    const actData = await actResp.json();
    assert.ok(actData['act:1'] && typeof actData['act:1'].thought === 'string');
    assert.notEqual(actData['act:1'].thought, 'undefined', 'activity="toString" must never produce "undefined" thought');
    assert.ok(actData['act:1'].thought.length > 0 && !FORBIDDEN_RE.test(actData['act:1'].thought));
  } finally {
    srv.close();
  }
}

console.log(`reflection-tree ok (${Date.now() - t0} ms)`);
