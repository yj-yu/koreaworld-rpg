// Nationwide Korean phone feed & citizen LLM prompt/fallback/abort realism tests
import assert from 'node:assert/strict';
import {
  escFeedHtml,
  REGIONAL_FEED,
  regionalFeedPosts,
} from '../public/phone/feed.js';
import {
  sanitizeLlmReply,
  buildCitizenPrompt,
  supported,
  get as getLlm,
  dispose as disposeLlm,
} from '../public/llm/npc-llm.js';

// 1) Phone feed escaping, 17-sido regional local-life posts & weather/NaN safety
{
  assert.equal(escFeedHtml(`<b>'x'&"y"</b>`), '&#60;b&#62;&#39;x&#39;&#38;&#34;y&#34;&#60;/b&#62;');
  assert.equal(escFeedHtml(undefined), '');

  const sidos = Object.keys(REGIONAL_FEED);
  assert.equal(sidos.length, 17, 'All 17 Korean sido covered in REGIONAL_FEED');
  for (const [sd, rows] of Object.entries(REGIONAL_FEED)) {
    for (const [author, tag, ko, en] of rows) {
      assert.ok(author && tag && ko && en, `${sd} row complete`);
      if (sd !== '서울') assert.ok(!/서울|한강|강남/.test(ko), `${sd} feed must not leak Seoul references`);
      assert.ok(!/[\u2013\u2014\u00B7]/.test(author + tag + ko + en), `No forbidden punctuation in ${sd}`);
      assert.ok(!/현대차|기아차|테슬라|벤츠|BMW/i.test(ko + en), `No car brands in ${sd}`);
    }
  }

  const ts = Date.parse('2026-08-15T14:20:00+09:00');
  const p1 = regionalFeedPosts({ sido: '부산', weather: 'clear', now: ts, limit: 2 });
  const p2 = regionalFeedPosts({ sido: '부산', weather: 'clear', now: ts, limit: 2 });
  assert.deepEqual(p1, p2, 'Deterministic per 10-minute slot');
  assert.equal(p1.length, 2);
  assert.ok(p1.every(p => p.sd === '부산' && p.sim === 1 && p.estimated === true));

  const rainPost = regionalFeedPosts({ sido: '제주', weather: 'rain', now: ts, limit: 1 })[0];
  assert.ok(rainPost.t.includes('우산') && rainPost.tEn.includes('umbrella'), 'Weather-aware rain note');

  const nanSafe = regionalFeedPosts({ sido: '대구', now: NaN, limit: NaN });
  assert.ok(nanSafe.length >= 1 && Number.isFinite(nanSafe[0].at), 'NaN timestamp/limit safe');
  console.log('[PASS] Nationwide 17-sido phone feed posts, escaping, weather & NaN guards');
}

// 2) Citizen LLM sanitizer & nationwide grounded prompt builder
{
  assert.equal(sanitizeLlmReply('<think>internal</think> 안녕하세요\u2014반갑습니다\u00B7'), '안녕하세요,반갑습니다,');
  assert.equal(sanitizeLlmReply('   <think>only thought</think>  ', '기본 인사예요.'), '기본 인사예요.');
  assert.equal(sanitizeLlmReply(null, '대체 문구'), '대체 문구');
  assert.ok(sanitizeLlmReply('가'.repeat(400)).length <= 240, 'Reply length capped');

  const busanPrompt = buildCitizenPrompt({
    name: '김민수', age: 42, occupation: '상인', region: '부산광역시', place: '해운대',
    weather: 'rain', hour: 18, mood: '차분함', register: 'haeyo',
  });
  assert.ok(busanPrompt.includes('부산광역시 해운대'), 'Grounded in Busan Haeundae');
  assert.ok(!busanPrompt.includes('서울'), 'No Seoul hardcoding in Busan prompt');
  assert.ok(busanPrompt.includes('해요체') && busanPrompt.includes('18시') && busanPrompt.includes('비'));
  assert.ok(busanPrompt.includes('실존 정치인') && busanPrompt.includes('자동차 브랜드'));
  assert.ok(!/[\u2013\u2014\u00B7]/.test(busanPrompt));

  const jejuPrompt = buildCitizenPrompt({ name: '이서연', age: NaN, region: '제주특별자치도', hour: NaN, register: 'banmal' });
  assert.ok(jejuPrompt.includes('제주특별자치도') && jejuPrompt.includes('30세') && jejuPrompt.includes('반말'));
  console.log('[PASS] Citizen LLM reply sanitization & nationwide prompt grounding');
}

// 3) Offline WebGPU fallback, AbortSignal cancellation, invalid JSON & clean worker dispose()
{
  const origNav = globalThis.navigator;
  const origWorker = globalThis.Worker;
  try {
    // Without WebGPU -> returns 0 and reports status
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    assert.equal(supported(), false);
    let status = '';
    assert.equal(getLlm('test-model', s => { status = s; }), 0);
    assert.ok(status.includes('WebGPU'));

    // With mock WebGPU + mock Worker
    let terminated = false, lastWorker = null;
    class MockWorker {
      constructor() { lastWorker = this; }
      postMessage(msg) {
        if (msg.t === 'load') setTimeout(() => this.onmessage?.({ data: { id: msg.id, ok: 1 } }), 0);
        else if (msg.t === 'chat' && msg.body?.messages?.[0]?.content !== 'hang') {
          setTimeout(() => this.onmessage?.({ data: { id: msg.id, ok: 1, text: '<think>x</think> 부산 날씨 좋아요\u2014' } }), 0);
        }
      }
      terminate() { terminated = true; }
    }
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: {} } });
    globalThis.Worker = MockWorker;

    assert.equal(getLlm('m1', () => {}), 0);
    await new Promise(r => setTimeout(r, 15));
    const fn = getLlm('m1', () => {});
    assert.equal(typeof fn, 'function', 'Loaded model returns fetchFn');

    // Invalid JSON & empty messages return { ok: false } without throwing
    const badJson = await fn('/chat', { body: '{not-json' });
    assert.equal(badJson.ok, false);
    const emptyMsg = await fn('/chat', { body: JSON.stringify({ messages: [] }) });
    assert.equal(emptyMsg.ok, false);

    // Aborted signal cancels cleanly
    const ac = new AbortController();
    const hangP = fn('/chat', { body: JSON.stringify({ messages: [{ role: 'user', content: 'hang' }] }), signal: ac.signal });
    ac.abort();
    const aborted = await hangP;
    assert.equal(aborted.ok, false, 'Aborted chat resolves safely as ok=false');

    // Valid response sanitized
    const okRes = await fn('/chat', { body: JSON.stringify({ messages: [{ role: 'user', content: '안녕' }] }) });
    assert.equal(okRes.ok, true);
    const j = await okRes.json();
    assert.equal(j.choices[0].message.content, '부산 날씨 좋아요,');

    // Dispose terminates worker cleanly
    assert.ok(lastWorker);
    disposeLlm();
    assert.equal(terminated, true, 'Worker terminated on dispose()');
    console.log('[PASS] LLM offline fallback, invalid JSON, AbortSignal & clean worker dispose()');
  } finally {
    disposeLlm();
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: origNav });
    globalThis.Worker = origWorker;
  }
}

console.log('\nALL kr-feed-llm-realism unit tests PASSED!');
