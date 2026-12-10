// 브라우저 내장 NPC 대화 (선택 기능). src/npc/index.js가 tier3을 고른 사용자에게만 동적으로 불러온다.
// get(model, onStatus): 준비가 끝났으면 OpenAI 호환 fetch 함수를 돌려주고, 아니면 내려받기를 시작하고 0을 돌려준다.
// 준비 전에는 게임이 미리 써둔 대사(tier0)로 대답한다.
let w = null, seq = 0, ready = '', loading = '', failed = '';
const wait = new Map();
const mb = n => Math.round(n / 1048576);

function worker() {
  if (w) return w;
  w = new Worker(new URL('./npc-llm-worker.js', import.meta.url), { type: 'module' });
  w.onmessage = ({ data: d }) => {
    if (d.t === 'p') return void w.onStatus?.(d.b ? `AI 모델 내려받는 중 ${mb(d.a)}/${mb(d.b)}MB (${Math.floor(d.a / d.b * 100)}%)` : 'AI 모델 준비 중');
    const r = wait.get(d.id); if (!r) return;
    wait.delete(d.id); d.ok ? r[0](d) : r[1](Error(d.err));
  };
  w.onerror = () => { failed = loading; loading = ''; w.onStatus?.('AI 모델을 불러오지 못해 기본 대화를 씁니다'); for (const [, r] of wait) r[1](Error('worker')); wait.clear(); };
  return w;
}
const call = msg => new Promise((ok, no) => { const id = ++seq; wait.set(id, [ok, no]); worker().postMessage({ ...msg, id }); });

const fetchFn = async (_url, init) => {
  const body = JSON.parse(init?.body || '{}');
  const r = await call({ t: 'chat', body: { messages: body.messages, max_tokens: body.max_tokens, temperature: body.temperature } });
  return { ok: !!r.text, json: async () => ({ choices: [{ message: { role: 'assistant', content: r.text } }] }) };
};

export const supported = () => !!globalThis.navigator?.gpu;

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
