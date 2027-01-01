// 모두의 AI / 에이전트 연결 어댑터 (번들 밖 모듈, public/phone/ai.js가 지연 로드).
// 지원: 오프라인 신의 시선 분석, Claude(Anthropic), GPT(OpenAI), Gemini, OpenAI 호환(Ollama, vLLM, OpenRouter, 커스텀 에이전트), KO-OP RTX 5080 서버 백본.
// 보안: API 키는 기본으로 세션 저장소(sessionStorage)에만 두고, 사용자가 직접 켠 경우에만 기기(localStorage)에 저장합니다. 선택한 제공자 외 어디에도 보내지 않습니다.

const CFG_KEY = 'seoulworld-rpg.ai-oracle.cfg.v1';
const SEC_KEY = 'seoulworld-rpg.ai-oracle.sec.v1';

export const PROVIDERS = [
  {
    id: 'local',
    name: '오프라인 분석',
    badge: '내장',
    needsKey: false,
    needsUrl: false,
    defaultUrl: '',
    defaultModel: 'koop-local-context-v1',
    models: ['koop-local-context-v1'],
    hint: '키 없이 KO-OP 저장소 통계와 현재 도시 상태로 바로 진단합니다.',
  },
  {
    id: 'claude',
    name: 'Claude',
    badge: 'Anthropic',
    needsKey: true,
    needsUrl: false,
    defaultUrl: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4-6',
    models: ['claude-sonnet-4-6', 'claude-opus-4-6', 'claude-haiku-4-5'],
    hint: 'Anthropic API 키를 입력하면 브라우저에서 Claude와 직접 대화합니다.',
  },
  {
    id: 'openai',
    name: 'GPT',
    badge: 'OpenAI',
    needsKey: true,
    needsUrl: false,
    defaultUrl: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o',
    models: ['gpt-4o', 'gpt-4o-mini', 'o4-mini'],
    hint: 'OpenAI API 키를 입력하면 브라우저에서 GPT와 직접 대화합니다.',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    badge: 'Google',
    needsKey: true,
    needsUrl: false,
    defaultUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    hint: 'Google AI Studio API 키로 Gemini와 직접 대화합니다.',
  },
  {
    id: 'compat',
    name: '모두의 AI / 호환',
    badge: 'OpenAI 호환',
    needsKey: false,
    needsUrl: true,
    defaultUrl: 'http://localhost:11434/v1',
    defaultModel: 'qwen2.5:7b',
    models: ['qwen2.5:7b', 'llama3.1:8b', 'gpt-4o-mini'],
    hint: 'Ollama, vLLM, LM Studio, OpenRouter 또는 직접 만든 에이전트 주소를 연결합니다.',
  },
  {
    id: 'backbone',
    name: '5080 서버 백본',
    badge: 'KO-OP 서버',
    needsKey: false,
    needsUrl: true,
    defaultUrl: 'http://localhost:8765',
    defaultModel: 'server-default',
    models: ['server-default'],
    hint: '워크스테이션 GPU 서버(backbone.py /api/oracle)에 연결합니다. API 키를 서버에만 둘 수 있습니다.',
  },
];

export const providerOf = id => PROVIDERS.find(p => p.id === id) || PROVIDERS[0];

export function sanitizeReply(raw, maxLen = 4000) {
  const s = String(raw ?? '')
    .replace(/<think>[\s\S]*?(<\/think>|$)/gi, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[\u2013\u2014\u00B7]/g, ',')
    .trim();
  return s.length > maxLen ? s.slice(0, maxLen).trim() : s;
}

export function normalizeBaseUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (/^wss:\/\//i.test(s)) s = 'https://' + s.slice(6);
  else if (/^ws:\/\//i.test(s)) s = 'http://' + s.slice(5);
  try {
    const u = new URL(s);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return u.href.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function resolveChatEndpoint(providerId, baseUrl) {
  const meta = providerOf(providerId);
  const clean = normalizeBaseUrl(baseUrl || meta.defaultUrl);
  if (!clean) return '';
  if (providerId === 'claude') return clean.endsWith('/messages') ? clean : clean + '/v1/messages';
  if (providerId === 'backbone') {
    try {
      const u = new URL(clean);
      return u.origin + '/api/oracle';
    } catch {
      return '';
    }
  }
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v1$/i.test(clean) || /\/openai$/i.test(clean)) return clean + '/chat/completions';
  return clean + '/v1/chat/completions';
}

function readStorage(store, key) {
  try {
    const raw = store?.getItem?.(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(store, key, val) {
  try {
    if (val == null) store?.removeItem?.(key);
    else store?.setItem?.(key, JSON.stringify(val));
  } catch {}
}

export function loadConfig({ localStore = globalThis.localStorage, sessionStore = globalThis.sessionStorage, nationsimUrl = '' } = {}) {
  const saved = readStorage(localStore, CFG_KEY) || {};
  const provider = PROVIDERS.some(p => p.id === saved.provider) ? saved.provider : 'local';
  const meta = providerOf(provider);
  const rememberKey = !!saved.rememberKey;
  const secSession = readStorage(sessionStore, SEC_KEY) || {};
  const secLocal = rememberKey ? (readStorage(localStore, SEC_KEY) || {}) : {};
  const keys = { ...secLocal, ...secSession };
  const defaultBackbone = normalizeBaseUrl(nationsimUrl) || meta.defaultUrl;
  return {
    provider,
    model: String(saved.model || meta.defaultModel).trim() || meta.defaultModel,
    baseUrl: String(saved.baseUrl || (provider === 'backbone' ? defaultBackbone : meta.defaultUrl)).trim(),
    rememberKey,
    apiKey: String(keys[provider] || '').trim(),
    keys,
  };
}

export function saveConfig(next, { localStore = globalThis.localStorage, sessionStore = globalThis.sessionStorage } = {}) {
  const provider = PROVIDERS.some(p => p.id === next?.provider) ? next.provider : 'local';
  const meta = providerOf(provider);
  const rememberKey = !!next?.rememberKey;
  const prevSession = readStorage(sessionStore, SEC_KEY) || {};
  const prevLocal = readStorage(localStore, SEC_KEY) || {};
  const keys = { ...prevLocal, ...prevSession, ...(next?.keys || {}) };
  if (typeof next?.apiKey === 'string') {
    const k = next.apiKey.trim();
    if (k) keys[provider] = k;
    else delete keys[provider];
  }
  writeStorage(localStore, CFG_KEY, {
    provider,
    model: String(next?.model || meta.defaultModel).trim() || meta.defaultModel,
    baseUrl: String(next?.baseUrl ?? meta.defaultUrl).trim(),
    rememberKey,
  });
  writeStorage(sessionStore, SEC_KEY, keys);
  if (rememberKey) writeStorage(localStore, SEC_KEY, keys);
  else writeStorage(localStore, SEC_KEY, null);
  return loadConfig({ localStore, sessionStore });
}

export function clearKeys({ localStore = globalThis.localStorage, sessionStore = globalThis.sessionStorage } = {}) {
  writeStorage(sessionStore, SEC_KEY, null);
  writeStorage(localStore, SEC_KEY, null);
}

export function maskKey(key) {
  const s = String(key || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '****';
  return s.slice(0, 4) + '...' + s.slice(-4);
}

export function buildProviderRequest({ config, systemPrompt, messages, scope = 'nation', contextObj = null, maxTokens = 900 }) {
  const provider = providerOf(config?.provider).id;
  const model = String(config?.model || providerOf(provider).defaultModel).trim();
  const apiKey = String(config?.apiKey || '').trim();
  const safeMsgs = (Array.isArray(messages) ? messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && String(m.content || '').trim())
    .slice(-12)
    .map(m => ({ role: m.role, content: String(m.content).trim() }));

  if (provider === 'claude') {
    const url = resolveChatEndpoint('claude', config?.baseUrl);
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          system: systemPrompt,
          messages: safeMsgs,
        }),
      },
      parse: data => {
        const parts = Array.isArray(data?.content) ? data.content.filter(b => b?.type === 'text').map(b => b.text) : [];
        return sanitizeReply(parts.join('\n'));
      },
    };
  }

  if (provider === 'backbone') {
    const url = resolveChatEndpoint('backbone', config?.baseUrl);
    const headers = { 'content-type': 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const lastUser = [...safeMsgs].reverse().find(m => m.role === 'user')?.content || '';
    return {
      url,
      init: {
        method: 'POST',
        headers,
        body: JSON.stringify({
          prompt: lastUser,
          scope,
          history: safeMsgs.slice(0, -1),
          system: systemPrompt,
          context: contextObj,
          model: model === 'server-default' ? '' : model,
          max_tokens: maxTokens,
        }),
      },
      parse: data => sanitizeReply(data?.reply || data?.text || ''),
    };
  }

  // OpenAI, Gemini (OpenAI-compatible), and generic OpenAI-compatible (Ollama, vLLM, OpenRouter, custom agents)
  const url = resolveChatEndpoint(provider, config?.baseUrl);
  const headers = { 'content-type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  return {
    url,
    init: {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature: 0.4,
        messages: [{ role: 'system', content: systemPrompt }, ...safeMsgs],
      }),
    },
    parse: data => {
      const choice = data?.choices?.[0];
      const text = choice?.message?.content ?? choice?.text ?? '';
      return sanitizeReply(text);
    },
  };
}

export async function callProvider({
  config,
  systemPrompt,
  messages,
  scope = 'nation',
  contextObj = null,
  localFallback,
  fetchImpl = globalThis.fetch,
  timeoutMs = 35000,
  signal,
} = {}) {
  const provider = providerOf(config?.provider).id;
  const lastUser = [...(messages || [])].reverse().find(m => m?.role === 'user')?.content || '';

  if (provider === 'local') {
    const text = sanitizeReply(typeof localFallback === 'function' ? localFallback(lastUser) : '');
    return { ok: true, provider: 'local', model: 'koop-local-context-v1', text, estimated: true };
  }

  const meta = providerOf(provider);
  if (meta.needsKey && !String(config?.apiKey || '').trim()) {
    return { ok: false, provider, error: 'missing_key', message: 'API 키를 먼저 입력해 주세요.' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, provider, error: 'no_fetch', message: '네트워크 요청 도구를 찾을 수 없어요.' };
  }

  const req = buildProviderRequest({ config, systemPrompt, messages, scope, contextObj });
  if (!req.url) {
    return { ok: false, provider, error: 'bad_url', message: '연결할 서버 주소를 확인해 주세요.' };
  }

  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const onAbort = () => { try { ac?.abort(); } catch {} };
  signal?.addEventListener?.('abort', onAbort, { once: true });
  const timer = setTimeout(onAbort, Math.max(2000, timeoutMs));

  try {
    const res = await fetchImpl(req.url, { ...req.init, signal: ac?.signal });
    const rawText = await res.text();
    let json = null;
    try { json = rawText ? JSON.parse(rawText) : null; } catch {}
    if (!res.ok) {
      const detail = json?.error?.message || json?.error || json?.message || `HTTP ${res.status}`;
      const msg = res.status === 401 || res.status === 403
        ? '인증에 실패했어요. API 키나 서버 토큰을 확인해 주세요.'
        : res.status === 429
          ? '요청 한도에 닿았어요. 잠시 뒤 다시 시도해 주세요.'
          : `연결 오류 (${res.status}): ${sanitizeReply(String(detail), 160)}`;
      return { ok: false, provider, status: res.status, error: 'http_error', message: msg };
    }
    const text = req.parse(json);
    if (!text) {
      return { ok: false, provider, error: 'empty_reply', message: '응답이 비어 있어요. 모델 이름을 확인해 주세요.' };
    }
    return {
      ok: true,
      provider,
      model: json?.model || config?.model || meta.defaultModel,
      text,
      estimated: true,
      serverProvider: json?.provider || provider,
    };
  } catch (err) {
    const isAbort = err?.name === 'AbortError';
    const msg = isAbort
      ? '응답 시간이 길어져 요청을 멈췄어요.'
      : '서버에 닿지 못했어요. 주소, 인터넷 연결, 또는 CORS 허용 설정을 확인해 주세요.';
    return { ok: false, provider, error: isAbort ? 'timeout' : 'network_error', message: msg };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', onAbort);
  }
}
