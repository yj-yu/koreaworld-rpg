// 인게임 스마트폰 AI 앱 (번들 밖 지연 모듈, phone.js가 AI 앱을 처음 열 때만 불러옵니다).
// Claude, GPT, Gemini, OpenAI 호환(Ollama, vLLM, OpenRouter, 커스텀 에이전트), KO-OP RTX 5080 서버 백본,
// 그리고 키 없이 바로 쓰는 오프라인 신의 시선 분석을 지원합니다.
// 외부 브라우저 에이전트를 위한 window.__koopAgent 인터페이스도 함께 제공합니다.

import {
  PROVIDERS,
  providerOf,
  loadConfig,
  saveConfig,
  clearKeys,
  maskKey,
  callProvider,
} from '../llm/ai-providers.js';
import {
  SCOPES,
  QUICK_PROMPTS,
  collectLiveWorld,
  diagnoseIssues,
  buildContextDigest,
  buildSystemPrompt,
  localOracleReply,
  formatShareablePack,
} from '../llm/ai-context.js';

const D = globalThis.document;
const U = p => new URL(p, D.baseURI).href;
const L = s => globalThis.window?.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

const LAB_BTN = {
  whatif: ['만약에 타임머신 열기', '[data-sim="whatif"]'],
  gov: ['시정 국정 열기', '[data-sim="gov"]'],
  social: ['사회문제 실험실 열기', '[data-sim="social"]'],
  twin: ['디지털 트윈 열기', '[data-sim="twin"]'],
  fix: ['세상 고치기 열기', '#oss-btn'],
};

export async function create(G, hooks = {}) {
  let repoCtx = null;
  try {
    repoCtx = await fetch(U('data/repo-context.json')).then(r => (r.ok ? r.json() : null));
  } catch {
    repoCtx = null;
  }

  const nsUrl = () => (typeof G?.nationsim?.status === 'function' ? G.nationsim.status().wsUrl : '');
  let cfg = loadConfig({ nationsimUrl: nsUrl() });
  let scope = 'nation';
  let tab = 'chat'; // 'chat' | 'connect' | 'ctx'
  let busy = false;
  let testMsg = '';
  let lastUi = null;
  const threads = { nation: [], city: [], repo: [] };

  // 데스크탑 넓게 보기 옆 창 (#ph-aiw, 프로필 창 #ph-pf와 같은 자리)
  let wideEl = D.getElementById('ph-aiw');
  if (!wideEl) {
    wideEl = D.createElement('div');
    wideEl.id = 'ph-aiw';
    D.body.appendChild(wideEl);
  }
  let wideOpen = false;
  let wActs = [];
  const WA = fn => (wActs.push(fn), wActs.length - 1);
  wideEl.onclick = e => {
    const b = e.target.closest('[data-w]');
    if (b && !b.disabled) wActs[+b.dataset.w]?.();
  };

  const liveNow = () => collectLiveWorld(G, D);
  const redraw = () => {
    try { lastUi?.refresh?.(true); } catch {}
    if (wideOpen) renderWide();
  };

  function closeWide() {
    if (!wideOpen) return;
    wideOpen = false;
    wideEl.classList.remove('on');
  }

  function openWide() {
    wideOpen = true;
    wideEl.classList.add('on');
    renderWide();
  }

  function openLab(labId) {
    const entry = LAB_BTN[labId];
    if (!entry) return;
    closeWide();
    hooks.closePhone?.();
    D.querySelector(entry[1])?.click();
  }

  async function copyContext(question = '') {
    const pack = formatShareablePack(repoCtx, liveNow(), scope, question);
    try {
      await navigator.clipboard.writeText(pack);
      hooks.toast?.(L('리포와 도시 컨텍스트를 클립보드에 복사했어요'));
      return true;
    } catch {
      hooks.toast?.(L('클립보드 복사에 실패했어요. 컨텍스트 미리보기에서 직접 복사해 주세요'));
      return false;
    }
  }

  async function askQuestion(rawText, opts = {}) {
    const text = String(rawText || '').trim();
    if (!text || busy) return null;
    const useScope = SCOPES.some(s => s.id === opts.scope) ? opts.scope : scope;
    scope = useScope;
    tab = 'chat';

    const list = threads[useScope];
    list.push({ role: 'user', content: text, at: Date.now() });
    if (list.length > 24) list.splice(0, list.length - 24);
    busy = true;
    redraw();

    const live = liveNow();
    const sys = buildSystemPrompt(repoCtx, live, useScope);
    const ctxObj = { scope: useScope, live, repoContextSchema: repoCtx?.schema || null };
    const useCfg = opts.config ? { ...cfg, ...opts.config } : cfg;

    const res = await callProvider({
      config: useCfg,
      systemPrompt: sys,
      messages: list,
      scope: useScope,
      contextObj: ctxObj,
      localFallback: q => localOracleReply(q, repoCtx, live, useScope),
    });

    busy = false;
    if (res.ok) {
      const pName = providerOf(res.serverProvider || res.provider).name;
      list.push({
        role: 'assistant',
        content: res.text,
        meta: `${pName}, ${res.model || ''}`.replace(/,\s*$/, ''),
        at: Date.now(),
      });
    } else {
      list.push({
        role: 'assistant',
        content: res.message || L('응답을 받지 못했어요.'),
        err: true,
        meta: providerOf(useCfg.provider).name,
        at: Date.now(),
      });
    }
    redraw();
    return res;
  }

  async function testConnection() {
    if (busy) return;
    testMsg = L('연결을 확인하는 중...');
    redraw();
    const live = liveNow();
    const res = await callProvider({
      config: cfg,
      systemPrompt: buildSystemPrompt(repoCtx, live, scope),
      messages: [{ role: 'user', content: '현재 연결 상태를 한 문장으로 짧게 확인해 줘.' }],
      scope,
      contextObj: { scope, live },
      localFallback: () => '오프라인 신의 시선 분석이 준비됐습니다. 저장소 통계와 현재 도시 상태로 바로 답할 수 있어요.',
      timeoutMs: 20000,
    });
    testMsg = res.ok
      ? `${L('연결 성공')}: ${res.text.slice(0, 90)}`
      : `${L('연결 실패')}: ${res.message || ''}`;
    redraw();
  }

  function applyDraftFrom(container) {
    const modelEl = container?.querySelector?.('[data-ai-f="model"]');
    const urlEl = container?.querySelector?.('[data-ai-f="url"]');
    const keyEl = container?.querySelector?.('[data-ai-f="key"]');
    const remEl = container?.querySelector?.('[data-ai-f="rem"]');
    const next = {
      ...cfg,
      model: modelEl ? modelEl.value.trim() : cfg.model,
      baseUrl: urlEl ? urlEl.value.trim() : cfg.baseUrl,
      rememberKey: remEl ? !!remEl.checked : cfg.rememberKey,
    };
    if (keyEl && keyEl.value.trim()) next.apiKey = keyEl.value.trim();
    cfg = saveConfig(next);
  }

  function renderBody(A, containerGetter, isWide) {
    const pMeta = providerOf(cfg.provider);
    const live = liveNow();
    const scopeBar = '<div class="ai-sc">' + SCOPES.map(s =>
      `<button class="${scope === s.id ? 'on' : ''}" data-${isWide ? 'w' : 'k'}=${A(() => { scope = s.id; redraw(); })}>${s.icon} ${esc(L(s.label))}</button>`
    ).join('') + '</div>';

    const attr = isWide ? 'data-w' : 'data-k';
    const tabBar = `<div class="ai-tb">`
      + `<button class="${tab === 'chat' ? 'on' : ''}" ${attr}=${A(() => { tab = 'chat'; redraw(); })}>${esc(L('대화'))}</button>`
      + `<button class="${tab === 'connect' ? 'on' : ''}" ${attr}=${A(() => { tab = 'connect'; redraw(); })}>${esc(L('AI 연결'))}</button>`
      + `<button class="${tab === 'ctx' ? 'on' : ''}" ${attr}=${A(() => { tab = 'ctx'; redraw(); })}>${esc(L('컨텍스트'))}</button>`
      + (!isWide ? `<button ${attr}=${A(() => { wideOpen ? closeWide() : openWide(); })}>${esc(L('넓게'))}</button>` : '')
      + '</div>';

    const statusLine = `<div class="ai-st"><i class="${cfg.provider === 'local' ? 'loc' : cfg.apiKey || !pMeta.needsKey ? 'ok' : 'warn'}"></i><span>${esc(L(pMeta.name))}</span><small>${esc(cfg.provider === 'local' ? L('키 불필요') : cfg.model)}</small></div>`;

    if (tab === 'connect') {
      const provBtns = '<div class="chips">' + PROVIDERS.map(p =>
        `<button class="${cfg.provider === p.id ? 'on' : ''}" ${attr}=${A(() => {
          const defUrl = p.id === 'backbone' ? (nsUrl() || p.defaultUrl) : p.defaultUrl;
          cfg = saveConfig({ ...cfg, provider: p.id, model: p.defaultModel, baseUrl: defUrl, apiKey: cfg.keys?.[p.id] || '' });
          testMsg = '';
          redraw();
        })}>${esc(L(p.name))}</button>`
      ).join('') + '</div>';

      const modelChips = pMeta.models.length > 1
        ? '<div class="chips">' + pMeta.models.map(m =>
          `<button class="${cfg.model === m ? 'on' : ''}" ${attr}=${A(() => { cfg = saveConfig({ ...cfg, model: m }); redraw(); })}>${esc(m)}</button>`
        ).join('') + '</div>'
        : '';

      const showUrl = pMeta.needsUrl || cfg.provider === 'claude' || cfg.provider === 'openai';
      const showKey = cfg.provider !== 'local';
      const keyPlaceholder = cfg.apiKey
        ? `${L('저장된 키')}: ${maskKey(cfg.apiKey)}`
        : (cfg.provider === 'backbone' ? L('서버 토큰 (선택)') : L('API 키 입력'));

      return statusLine + tabBar
        + `<div class="card"><h4>${esc(L('모두의 AI 연결'))}</h4>${provBtns}<div class="m">${esc(L(pMeta.hint))}</div></div>`
        + (cfg.provider !== 'local' ? `<div class="card"><h4>${esc(L('모델과 주소'))}</h4>${modelChips}`
          + `<input data-ai-f="model" value="${esc(cfg.model)}" placeholder="${esc(L('모델 이름'))}" autocomplete="off">`
          + (showUrl ? `<input data-ai-f="url" value="${esc(cfg.baseUrl)}" placeholder="${esc(pMeta.defaultUrl)}" autocomplete="off">` : '')
          + (cfg.provider === 'backbone' && nsUrl() ? `<button class="btn k" ${attr}=${A(() => { cfg = saveConfig({ ...cfg, baseUrl: nsUrl() }); redraw(); })}>${esc(L('현재 연결된 5080 주소 채우기'))}</button>` : '')
          + (showKey ? `<input type="password" data-ai-f="key" value="" placeholder="${esc(keyPlaceholder)}" autocomplete="off">` : '')
          + (showKey ? `<label class="ai-chk"><input type="checkbox" data-ai-f="rem"${cfg.rememberKey ? ' checked' : ''}><span>${esc(L('이 기기에 키 기억하기'))}</span></label>` : '')
          + `<div class="two">`
          + `<button class="btn" ${attr}=${A(() => { applyDraftFrom(containerGetter()); hooks.toast?.(L('AI 연결 설정을 저장했어요')); redraw(); })}>${esc(L('저장'))}</button>`
          + `<button class="btn g" ${attr}=${A(async () => { applyDraftFrom(containerGetter()); await testConnection(); })}>${esc(L('연결 테스트'))}</button>`
          + `</div>`
          + (cfg.apiKey ? `<button class="btn k" ${attr}=${A(() => { clearKeys(); cfg = loadConfig({ nationsimUrl: nsUrl() }); testMsg = ''; hooks.toast?.(L('저장된 API 키를 지웠어요')); redraw(); })}>${esc(L('키 지우기'))}</button>` : '')
          + (testMsg ? `<div class="ai-tm">${esc(testMsg)}</div>` : '')
          + `</div>` : `<div class="card"><button class="btn g" ${attr}=${A(() => testConnection())}>${esc(L('오프라인 진단 테스트'))}</button>${testMsg ? `<div class="ai-tm">${esc(testMsg)}</div>` : ''}</div>`)
        + `<div class="note">${esc(L('API 키는 이 브라우저에만 저장되며 선택한 AI 제공자 주소로만 직접 전송됩니다. 모형 답변은 참고용 추정입니다.'))}</div>`;
    }

    if (tab === 'ctx') {
      const cards = diagnoseIssues(repoCtx, live, scope);
      const digest = buildContextDigest(repoCtx, live, scope);
      return statusLine + tabBar + scopeBar
        + `<div class="card"><h4>${esc(L('현재 세계와 저장소 컨텍스트'))}</h4>`
        + `<div class="m">${esc(L('위치'))}: ${esc(live.where)}${live.weather.tempC != null ? `, ${live.weather.tempC}°C` : ''}${live.nationsim?.connected ? `, ${esc(L('5080 백본 연결됨'))}` : ''}</div>`
        + `<button class="btn" ${attr}=${A(() => copyContext())}>${esc(L('컨텍스트 복사 (외부 AI 붙여넣기)'))}</button></div>`
        + cards.map(c => `<div class="card ai-ic"><h4><em class="ai-tg">${esc(L(c.tag))}</em> ${esc(L(c.title))}</h4><div class="m">${esc(c.summary)}</div>`
          + `<div class="two">`
          + `<button class="btn k" ${attr}=${A(() => askQuestion(`${c.title}에 대해 더 깊게 분석하고 해결 방향을 짚어 줘.`))}>${esc(L('AI에게 묻기'))}</button>`
          + (LAB_BTN[c.lab] ? `<button class="btn k" ${attr}=${A(() => openLab(c.lab))}>${esc(L(LAB_BTN[c.lab][0]))}</button>` : '')
          + `</div></div>`).join('')
        + `<details class="card ai-raw"><summary>${esc(L('AI에 전달되는 컨텍스트 원문 보기'))}</summary><pre>${esc(digest)}</pre></details>`;
    }

    // Default: chat tab
    const list = threads[scope];
    const quick = QUICK_PROMPTS[scope] || [];
    const msgsHtml = list.length
      ? list.map(m => `<div class="cb${m.role === 'user' ? ' me' : ''}${m.err ? ' ai-err' : ''}">${esc(m.content)}${m.meta ? `<span class="ai-mt">${esc(m.meta)}</span>` : ''}</div>`).join('')
      : `<div class="ai-em"><b>${esc(L('신의 시선으로 도시와 나라를 묻다'))}</b><p>${esc(L('KO-OP 저장소의 실측 공공통계와 시뮬레이션 모형, 현재 도시 상태를 컨텍스트로 대화합니다. 아래 질문을 누르거나 직접 물어보세요.'))}</p></div>`;

    const inputId = isWide ? 'ph-aiw-in' : 'ph-ai-in';
    const sendFn = () => {
      const el = containerGetter()?.querySelector?.('#' + inputId);
      if (!el) return;
      const v = el.value;
      el.value = '';
      askQuestion(v);
    };

    return statusLine + tabBar + scopeBar
      + `<div class="ai-log" data-ai-log="1">${msgsHtml}${busy ? '<div class="cb dots"><i></i><i></i><i></i></div>' : ''}</div>`
      + `<div class="chips ai-q">` + quick.map(q => `<button ${attr}=${A(() => askQuestion(q))}>${esc(L(q))}</button>`).join('') + `</div>`
      + `<div class="cin"><input id="${inputId}" placeholder="${esc(L('한국, 도시, 리포에 대해 물어보세요'))}" autocomplete="off" maxlength="400"><button ${attr}=${A(sendFn)}>${esc(L('전송'))}</button></div>`
      + (list.length ? `<div class="ai-ft"><button ${attr}=${A(() => { threads[scope] = []; redraw(); })}>${esc(L('대화 지우기'))}</button><button ${attr}=${A(() => copyContext(list.at(-1)?.content || ''))}>${esc(L('컨텍스트 복사'))}</button></div>` : '');
  }

  function wireChatInput(container, inputId) {
    const log = container?.querySelector?.('[data-ai-log]');
    if (log) log.scrollTop = log.scrollHeight;
    const inp = container?.querySelector?.('#' + inputId);
    if (inp) {
      inp.onkeydown = e => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          const v = inp.value;
          inp.value = '';
          askQuestion(v);
        }
      };
    }
  }

  function renderWide() {
    if (!wideOpen) return;
    wActs = [];
    const body = renderBody(WA, () => wideEl, true);
    wideEl.innerHTML = `<div class="hd"><b>✨ ${esc(L('AI 신의 시선'))}</b><button data-w=${WA(closeWide)}>✕</button></div><div class="bd ai-bd">${body}</div>`;
    wireChatInput(wideEl, 'ph-aiw-in');
  }

  // 외부 에이전트 / 스크립트 공용 인터페이스 (모두의 AI 연결)
  const agentApi = {
    version: 1,
    providers: () => PROVIDERS.map(({ id, name, badge, needsKey, needsUrl, models }) => ({ id, name, badge, needsKey, needsUrl, models })),
    getContext: (s = scope) => ({
      scope: SCOPES.some(x => x.id === s) ? s : scope,
      live: liveNow(),
      repo: repoCtx,
      digest: buildContextDigest(repoCtx, liveNow(), SCOPES.some(x => x.id === s) ? s : scope),
    }),
    getPrompt: (s = scope) => buildSystemPrompt(repoCtx, liveNow(), SCOPES.some(x => x.id === s) ? s : scope),
    diagnose: (s = scope) => diagnoseIssues(repoCtx, liveNow(), SCOPES.some(x => x.id === s) ? s : scope),
    ask: (prompt, opts = {}) => askQuestion(prompt, opts),
    getConfig: () => ({
      provider: cfg.provider,
      model: cfg.model,
      baseUrl: cfg.baseUrl,
      rememberKey: cfg.rememberKey,
      hasKey: !!cfg.apiKey,
      maskedKey: maskKey(cfg.apiKey),
    }),
    setConfig: next => {
      cfg = saveConfig({ ...cfg, ...(next || {}) });
      redraw();
      return agentApi.getConfig();
    },
    clearKeys: () => {
      clearKeys();
      cfg = loadConfig({ nationsimUrl: nsUrl() });
      redraw();
    },
    open: (s = scope) => {
      if (SCOPES.some(x => x.id === s)) scope = s;
      hooks.openPhoneAi?.();
      redraw();
    },
    openWide,
    closeWide,
  };
  if (globalThis.window) globalThis.window.__koopAgent = agentApi;

  return {
    render(ui) {
      lastUi = ui;
      setTimeout(() => wireChatInput(D.querySelector('#ph .ph-v'), 'ph-ai-in'), 0);
      return `<div class="ai-wrap">${renderBody(ui.A, () => D.querySelector('#ph .ph-v'), false)}</div>`;
    },
    isWideOpen: () => wideOpen,
    closeWide,
    agent: agentApi,
  };
}
