# 모두의 AI 및 에이전트 연결 안내 / Connect Any AI or Agent

[한국어](#한국어) | [English](#english)

## 한국어

### 개요

KO-OP 인게임 스마트폰의 **AI** 앱을 열면, 대한민국 국가 단위, 현재 도시와 서울 단위, 그리고 이 저장소(KO-OP) 자체를 컨텍스트로 삼아 신의 시선으로 문제를 짚고 질의응답을 할 수 있습니다.

- **부팅 JS 증가 0 B**: `public/phone/ai.js`, `public/llm/ai-providers.js`, `public/llm/ai-context.js`는 폰에서 AI 버튼을 처음 누를 때만 지연 로드됩니다.
- **실측과 추정의 구분**: `scripts/build-repo-context.mjs`가 저장소의 공공 통계(`korea-social.json`, `seoul-social.json`, `korea-demography.json`, `gov/`, `economy/`, `twin/validation.json`)에서 추출한 `public/data/repo-context.json`을 바탕으로 실측 수치와 모형 추정치를 구분해 전달합니다.
- **키 없이 바로 시작**: 처음에는 오프라인 분석 모드로 동작하며, 1클릭 `컨텍스트 복사`로 외부 Claude나 ChatGPT 앱에 그대로 붙여 넣을 수도 있습니다.

### 지원하는 AI 및 에이전트 연결 방식

스마트폰 AI 앱 상단의 `AI 연결` 탭에서 아래 6가지 방식 중 원하는 것을 고를 수 있습니다.

1. **오프라인 분석 (내장)**: API 키 없이 저장소 통계와 현재 위치, 날씨, 깃든 시민 상태로 즉시 진단합니다.
2. **Claude (Anthropic)**: 브라우저에서 Anthropic Messages API(`https://api.anthropic.com/v1/messages`)로 직접 연결합니다 (`claude-sonnet-4-6`, `claude-opus-4-6`, `claude-haiku-4-5` 또는 커스텀 모델).
3. **GPT (OpenAI)**: OpenAI Chat Completions API(`https://api.openai.com/v1/chat/completions`)로 직접 연결합니다 (`gpt-4o`, `gpt-4o-mini`, `o4-mini` 또는 커스텀 모델).
4. **Gemini (Google)**: Google AI Studio OpenAI 호환 엔드포인트로 연결합니다 (`gemini-2.5-flash`, `gemini-2.5-pro`).
5. **모두의 AI / 호환 (OpenAI 호환)**: Ollama(`http://localhost:11434/v1`), vLLM, LM Studio, OpenRouter, 또는 직접 만든 에이전트 서버의 Base URL과 모델 이름을 입력해 연결합니다.
6. **5080 서버 백본 (KO-OP 서버)**: 워크스테이션 GPU 서버(`research/nationsim/backbone.py`)의 `POST /api/oracle`에 연결합니다. API 키를 브라우저에 넣지 않고 서버 환경 변수(`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `KOOP_ORACLE_API_KEY`)나 로컬 vLLM/Ollama에만 둘 수 있습니다.

### RTX 5080 서버 백본과 함께 쓰기

```bash
# 1) 로컬 Ollama 또는 vLLM을 백본 AI로 연결
python3 research/nationsim/backbone.py --profile rtx5080-balanced \
  --oracle-provider openai-compat \
  --oracle-url http://127.0.0.1:11434/v1 \
  --oracle-model qwen2.5:7b

# 2) 서버 환경 변수의 Anthropic Claude를 백본 AI로 연결 (브라우저에 키 불필요)
ANTHROPIC_API_KEY="..." python3 research/nationsim/backbone.py \
  --profile rtx5080-balanced \
  --oracle-provider anthropic \
  --token "your-backbone-token"
```

외부 에이전트나 스크립트는 백본 서버의 `GET /api/context`와 `POST /api/oracle`을 직접 호출할 수도 있습니다.

### 브라우저 외부 에이전트 인터페이스 (`window.__koopAgent`)

AI 앱이 열린 뒤에는 브라우저 확장이나 개발자 도구에서 공용 객체 `window.__koopAgent`로 현재 세계와 저장소 컨텍스트를 읽고 질의할 수 있습니다.

```js
// 현재 국가/도시/리포 컨텍스트 읽기 (실측 + 모형 추정)
window.__koopAgent.getContext('nation');

// 구조적 문제 진단 카드 얻기
window.__koopAgent.diagnose('city');

// 설정된 AI 제공자로 질의하기
await window.__koopAgent.ask('서울 25개구 주야간 인구 격차의 원인과 실험할 정책을 알려 줘', { scope: 'city' });

// 현재 연결 설정 확인 (API 키 원문은 노출하지 않음)
window.__koopAgent.getConfig();
```

### 개인정보와 보안 원칙

- 브라우저에 입력한 API 키는 기본적으로 세션 저장소(`sessionStorage`)에만 보관되어 탭을 닫으면 사라집니다. `이 기기에 키 기억하기`를 직접 켠 경우에만 `localStorage`에 남으며, `키 지우기` 버튼으로 즉시 삭제할 수 있습니다.
- API 키는 사용자가 선택한 제공자 주소 외의 어느 곳으로도 전송되지 않으며, 저장소나 로그에 기록되지 않습니다.
- AI의 답변과 시뮬레이션 수치는 모형 추정 및 참고용 분석이며, 공식 통계 예언이나 정치적 판단이 아닙니다.

---

## English

### Overview

Open the **AI** app inside KO-OP's in-game smartphone to examine South Korea at the national level, the current city and Seoul level, or the KO-OP repository itself from a god's-eye simulator lens.

- **0 B boot JS growth**: `public/phone/ai.js`, `public/llm/ai-providers.js`, and `public/llm/ai-context.js` load lazily only when the user taps the AI button on the phone.
- **Measured vs estimated clarity**: `scripts/build-repo-context.mjs` builds `public/data/repo-context.json` from KO-OP's verified public datasets (`korea-social.json`, `seoul-social.json`, `korea-demography.json`, `gov/`, `economy/`, `twin/validation.json`) so every prompt clearly separates measured statistics from model estimates.
- **Works with zero API key**: Offline analysis runs immediately, and one-click context copy lets you paste the full repo and live city context pack into external Claude or ChatGPT apps.

### Supported AI and Agent Connectors

Choose any of the six connection modes in the `Connect AI` tab:

1. **Offline Analysis (Built-in)**: Immediate data-grounded diagnostics from repository statistics and live game state without an API key.
2. **Claude (Anthropic)**: Direct browser BYOK via `https://api.anthropic.com/v1/messages` (`claude-sonnet-4-6`, `claude-opus-4-6`, `claude-haiku-4-5`, or custom model).
3. **GPT (OpenAI)**: Direct browser BYOK via `https://api.openai.com/v1/chat/completions` (`gpt-4o`, `gpt-4o-mini`, `o4-mini`, or custom model).
4. **Gemini (Google)**: Direct browser BYOK via Google AI Studio's OpenAI-compatible endpoint (`gemini-2.5-flash`, `gemini-2.5-pro`).
5. **OpenAI-Compatible (Any AI or Agent)**: Connect Ollama (`http://localhost:11434/v1`), vLLM, LM Studio, OpenRouter, or any custom agent gateway.
6. **5080 Server Backbone (`backbone.py`)**: Connect to `POST /api/oracle` on your RTX 5080 workstation so API keys or local GPU LLMs stay server-side.

### Browser Agent Bridge (`window.__koopAgent`)

Once the AI app initializes, browser scripts or external agent tools can inspect context and send queries through `window.__koopAgent`:

```js
window.__koopAgent.getContext('repo');
window.__koopAgent.diagnose('nation');
await window.__koopAgent.ask('Summarize the 5 documented digital twin limits in this repo', { scope: 'repo' });
window.__koopAgent.getConfig(); // never exposes raw API keys
```

### Privacy and Honest Claims

- Browser API keys default to `sessionStorage` (cleared when the tab closes). Persisting to `localStorage` is opt-in and removable in one click.
- Keys are sent only to the endpoint you choose and are never logged or stored in the repository.
- AI responses and simulation outputs are model estimates for exploration, not forecasts.
