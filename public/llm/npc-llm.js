// 브라우저 내장 NPC 대화 (선택 기능). src/npc/index.js가 tier3을 고른 사용자에게만 동적으로 불러온다.
// get(model, onStatus): 준비가 끝났으면 OpenAI 호환 fetch 함수를 돌려주고, 아니면 내려받기를 시작하고 0을 돌려준다.
// 준비 전에는 게임이 미리 써둔 대사(tier0)로 대답한다.
let w = null, seq = 0, ready = '', loading = '', failed = '';
const wait = new Map();
const mb = n => Math.round(n / 1048576);

export function sanitizeLlmReply(raw, fallback = '') {
  const s = String(raw ?? '')
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[\u2013\u2014\u00B7]/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return String(fallback || '');
  return s.length > 240 ? s.slice(0, 240).trim() : s;
}

const REG_STYLE = {
  hapsyo: '정중한 하십시오체 존댓말',
  haeyo: '부드러운 해요체 존댓말',
  banmal: '친근한 반말',
};

/** 전국 지역, 날씨, 시간대, 말투를 반영한 가상 시민 시스템 프롬프트 생성 */
export function buildCitizenPrompt({ name = '시민', age = 30, occupation = '주민', region = '대한민국', place = '', weather = 'clear', hour = 12, mood = '', register = 'haeyo' } = {}) {
  const safeAge = Number.isFinite(age) ? Math.max(5, Math.min(110, Math.round(age))) : 30;
  const safeHour = Number.isFinite(hour) ? (((Math.floor(hour) % 24) + 24) % 24) : 12;
  const reg = String(region || '대한민국').trim() || '대한민국';
  const loc = place ? `${reg} ${String(place).trim()}` : reg;
  const style = REG_STYLE[register] || REG_STYLE.haeyo;
  const wxLabel = { clear: '맑음', rain: '비', snow: '눈', haze: '흐림', heat: '더움', cold: '추움' }[weather] || '맑음';
  return [
    `당신은 ${loc}에 사는 가상 시민 ${String(name || '시민').trim()}(${safeAge}세, ${String(occupation || '주민').trim()})입니다.`,
    `현재 시각은 ${safeHour}시, 날씨는 ${wxLabel}입니다.${mood ? ` 지금 기분은 ${String(mood).trim()} 쪽입니다.` : ''}`,
    `${style}로 1~2문장으로 자연스럽게 답하세요.`,
    '실존 정치인 이름, 실제 자동차 브랜드, 확인되지 않은 사실은 말하지 마세요.',
  ].join(' ');
}

function rejectAll(err) {
  for (const [, r] of wait) {
    r.cleanup?.();
    r.no(err);
  }
  wait.clear();
}

function worker() {
  if (w) return w;
  w = new Worker(new URL('./npc-llm-worker.js', import.meta.url), { type: 'module' });
  w.onmessage = ({ data: d }) => {
    if (d?.t === 'p') return void w.onStatus?.(d.b ? `AI 모델 내려받는 중 ${mb(d.a)}/${mb(d.b)}MB (${Math.floor(d.a / d.b * 100)}%)` : 'AI 모델 준비 중');
    const r = wait.get(d?.id); if (!r) return;
    wait.delete(d.id); r.cleanup?.();
    d.ok ? r.ok(d) : r.no(Error(d.err || 'llm'));
  };
  w.onerror = () => {
    failed = loading; loading = '';
    w.onStatus?.('AI 모델을 불러오지 못해 기본 대화를 씁니다');
    rejectAll(Error('worker'));
  };
  return w;
}

const call = (msg, { signal, timeoutMs = 0 } = {}) => new Promise((ok, no) => {
  if (signal?.aborted) return no(Error('aborted'));
  const id = ++seq;
  let timer = 0;
  const onAbort = () => {
    if (!wait.delete(id)) return;
    if (timer) clearTimeout(timer);
    no(Error('aborted'));
  };
  const cleanup = () => {
    if (timer) { clearTimeout(timer); timer = 0; }
    signal?.removeEventListener?.('abort', onAbort);
  };
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      if (!wait.delete(id)) return;
      cleanup();
      no(Error('timeout'));
    }, timeoutMs);
  }
  signal?.addEventListener?.('abort', onAbort, { once: true });
  wait.set(id, { ok, no, cleanup });
  worker().postMessage({ ...msg, id });
});

const fetchFn = async (_url, init) => {
  let body = {};
  try { body = JSON.parse(init?.body || '{}') || {}; } catch { return { ok: false, json: async () => ({ choices: [] }) }; }
  if (!Array.isArray(body.messages) || !body.messages.length) return { ok: false, json: async () => ({ choices: [] }) };
  try {
    const r = await call(
      { t: 'chat', body: { messages: body.messages, max_tokens: body.max_tokens, temperature: body.temperature } },
      { signal: init?.signal, timeoutMs: 25000 },
    );
    const text = sanitizeLlmReply(r?.text);
    return { ok: !!text, json: async () => ({ choices: text ? [{ message: { role: 'assistant', content: text } }] : [] }) };
  } catch {
    return { ok: false, json: async () => ({ choices: [] }) };
  }
};

export const supported = () => !!globalThis.navigator?.gpu;

export function dispose() {
  rejectAll(Error('disposed'));
  if (w) { try { w.terminate?.(); } catch {} w = null; }
  ready = ''; loading = ''; failed = '';
}

export function get(model, onStatus) {
  if (!supported()) { onStatus?.('이 브라우저는 WebGPU가 없어 기본 대화를 씁니다'); return 0; }
  worker().onStatus = onStatus;
  if (ready === model) return fetchFn;
  if (failed === model) { onStatus?.('AI 모델을 불러오지 못해 기본 대화를 씁니다'); return 0; }
  if (loading !== model) {
    loading = model; ready = ''; onStatus?.('AI 모델 준비 중');
    call({ t: 'load', model }).then(() => { if (loading === model) { ready = model; onStatus?.('브라우저 AI 준비 완료'); } },
      () => { if (loading === model) { failed = model; loading = ''; onStatus?.('AI 모델을 불러오지 못해 기본 대화를 씁니다'); } });
  }
  return 0;
}
