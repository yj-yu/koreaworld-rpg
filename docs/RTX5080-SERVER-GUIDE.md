# RTX 5080 워크스테이션 서버 안내 / RTX 5080 Workstation Server Guide

[한국어](#rtx-5080-워크스테이션-서버-안내) | [English](#rtx-5080-workstation-server-guide)

---

## RTX 5080 워크스테이션 서버 안내

KO-OP의 전국 시뮬레이션(`research/nationsim`)과 시민 마음 서비스(`research/seoulsim/society/mind-service.mjs`)를 유저 브라우저가 아니라 단일 **RTX 5080 (16 GB VRAM, Blackwell `sm_120`)** 워크스테이션에서 백본 서버로 실행하는 방법입니다.

핵심 구조는 다음과 같습니다.

1. GPU 메모리 절약형 공간 필터링 (`TileIndex.for_tiles`, `occupied_top`): 200만에서 1,000만 명의 시민 위치를 GPU에서 바로 걸러 플레이어가 보고 있는 타일의 시민만 CPU로 전송합니다.
2. 단일 포트 통합 HTTP + WebSocket 백본 (`research/nationsim/backbone.py`): 포트 하나(기본 `8765`)로 상태 조회(`/healthz`, `/api/stats`, `/api/world`), 대화(`/api/chat`), 바이너리 `NSIM` 타일 스트리밍(`/` 및 `/ws`)을 모두 처리합니다. `websockets` 패키지가 없어도 Python 3.12 표준 라이브러리만으로 RFC 6455 WebSocket이 동작합니다.
3. 적응형 활성/유휴 루프와 원자적 체크포인트: 접속자가 1명 이상이면 빠른 틱(`0.25s`)으로 돌고, 접속자가 없으면 유휴 틱(`2.0s` 또는 `5.0s`)으로 전환해 전력과 발열을 줄입니다. 첫 클라이언트가 접속하는 순간 즉시 깨어납니다. 상태는 `--state-dir`에 임시 파일 후 `os.replace`로 원자적 저장합니다.

### 16 GB VRAM 프로필과 예산

실측 기준(에이전트 1명당 상주 52 바이트, CUDA 12.8 PyTorch 할당량 측정치 기반 추정 포함)은 아래와 같습니다.

| 프로필 | 시민 수 | 상주 상태 | 예상 PyTorch 피크 | 프로세스 총 VRAM 추정 | VRAM 상한 (`--vram-limit-gb`) | 16 GB RTX 5080 여유 | 용도 |
|---|---:|---:|---:|---:|---:|---:|---|
| `rtx5080-balanced` (기본) | 2,000,000 | 104 MB | 약 0.85 GB | 약 1.2 ~ 1.6 GB | 5.0 GB | 약 10+ GB | 도로 경로 + KOSIS 보정 + 4B~8B 양자화 로컬 LLM 동시 실행 |
| `rtx5080-mega` | 10,000,000 | 520 MB | 약 2.72 ~ 2.85 GB | 약 4.5 ~ 5.5 GB | 11.0 GB | 약 5+ GB | 전국 1,000만 시민 단일 GPU 집중 실행 (규칙 두뇌 또는 소형 모델) |
| `rtx5080-dev` | 200,000 | 10.4 MB | 약 0.28 GB | 약 0.6 GB | 2.0 GB | 약 15 GB | 개발, 테스트, 자동 CUDA/NumPy CPU 폴백 |

### 준비 사항 (Linux / WSL2)

- NVIDIA 드라이버 570 이상, CUDA 12.8 이상 (RTX 5080 `sm_120` 필수)
- Python 3.12, `numpy`, PyTorch 2.7 이상 CUDA 12.8 휠:
  ```bash
  pip install --upgrade torch --index-url https://download.pytorch.org/whl/cu128
  pip install numpy websockets
  ```
- Node.js 22 LTS (`mind-service.mjs` 실행용)

사전 점검만 먼저 돌리려면 아래 명령을 실행합니다.

```bash
python3 research/nationsim/backbone.py --profile rtx5080-balanced --preflight-only
```

### 네이티브 원커맨드 실행 (Linux / WSL2)

```bash
# 기본 균형 프로필 (200만 시민 + mind-service 자동 기동 + 로컬 LLM 자동 탐지)
./scripts/run-rtx5080-server.sh

# 1,000만 시민 메가 프로필
NSIM_PROFILE=rtx5080-mega ./scripts/run-rtx5080-server.sh

# 빠른 개발 프로필 (GPU 없으면 NumPy CPU 자동 폴백)
NSIM_PROFILE=rtx5080-dev ./scripts/run-rtx5080-server.sh

# 외부 공개용 토큰 보호 설정
NSIM_TOKEN="your-long-random-secret" ./scripts/run-rtx5080-server.sh
```

실행 스크립트는 `LLM_ENDPOINT`가 비어 있으면 `http://127.0.0.1:8000/v1/models`(vLLM/SGLang)와 `http://127.0.0.1:11434/v1/models`(Ollama)를 순서대로 확인해 로컬 LLM이 켜져 있으면 자동으로 `--brain llm`으로 연결하고, 없으면 네트워크 없이 동작하는 결정적 `--brain rule`로 `mind-service.mjs`를 띄웁니다.

### Docker Compose 실행 (NVIDIA Container Toolkit)

```bash
# NationSim + Mind Service 단독 실행
docker compose -f docker/docker-compose.rtx5080.yml up -d --build

# 16 GB RTX 5080에서 NationSim (rtx5080-balanced) + 로컬 vLLM 동시 실행
# vLLM은 --gpu-memory-utilization 0.55 (~8.8 GB)로 상한을 두어 안전하게 공존합니다.
LLM_ENDPOINT=http://vllm:8000/v1 \
  docker compose -f docker/docker-compose.rtx5080.yml --profile llm up -d --build
```

Docker 이미지는 크기를 줄이기 위해 기본 도로망(`roadpath_korea.npz`)만 포함합니다. 컨테이너 안에서 세밀한 골목 단위 도로 경로(`paths=True`)까지 사용하려면 `docker/docker-compose.rtx5080.yml`의 주석 처리된 `public/chunks`, `public/korea` 읽기 전용 볼륨 마운트를 활성화하세요.

### HTTPS / WSS 외부 연결과 토큰 보호

브라우저가 HTTPS 페이지(예: GitHub Pages, Cloudflare Pages)에서 실행될 때는 보안 정책상 `wss://` 연결이 필요합니다. 백본이 단일 포트 HTTP+WS를 제공하므로 리버스 프록시 설정이 간단합니다.

1. Cloudflare Tunnel (빠른 테스트 또는 고정 도메인):
   ```bash
   NSIM_TOKEN="your-long-random-secret" NSIM_HOST=127.0.0.1 ./scripts/run-rtx5080-server.sh
   cloudflared tunnel --url http://127.0.0.1:8765
   ```
2. Tailscale Funnel:
   ```bash
   tailscale funnel 8765
   ```
3. Caddy (자동 TLS):
   ```caddy
   sim.example.com {
     reverse_proxy 127.0.0.1:8765
   }
   ```

`--token` 또는 `NSIM_TOKEN`을 켜면 `/healthz`는 헬스체크를 위해 열려 있고(토큰은 절대 노출하지 않음), `/api/*`와 WebSocket 업그레이드는 `Authorization: Bearer <token>` 헤더 또는 `?token=<token>` 쿼리 파라미터가 있어야 통과하며 누락 시 `401`을 반환합니다.

### 브라우저에서 백본 서버 연결

게임 URL에 쿼리 파라미터를 붙이거나 개발자 콘솔에서 바로 연결할 수 있습니다.

- URL 파라미터:
  `https://<your-game-url>/?nationsim=wss://sim.example.com/ws`
  (로컬 테스트: `http://localhost:5173/?nationsim=ws://127.0.0.1:8765/ws`)
  (토큰 사용 시: `?nationsim=wss://sim.example.com/ws?token=<token>`)
- 브라우저 콘솔 (`window.__game.nationsim`):
  ```js
  __game.nationsim.status();
  await __game.nationsim.world();
  await __game.nationsim.chat(42, '오늘 날씨 어때요?');
  __game.nationsim.setServer('wss://sim.example.com/ws', { persist: true });
  ```

### HTTP 및 WebSocket API 요약

| 경로 / 메시지 | 설명 |
|---|---|
| `GET /healthz` | 서버 상태, 프로필, 모드(`active`/`idle`), 백엔드, GPU 요약, 시민 수, 접속자 수, 매크로 연결 및 감사 상태 |
| `GET /api/stats` | 틱 지연(p50/p99/max), GPU VRAM 사용량, 전송 바이트, 체크포인트, 마인드 및 매크로 커플러 상태 |
| `GET /api/world` | 서버 시계, 활동별 시민 분포(`home..transit`), 상위 밀집 타일, 거시/심리/감사 요약, 추정치 고지 |
| `GET /api/macro` | 서울 25개 구 + 전국 17개 시도/228개 시군구 실시간 거시 상태, 지시사항, 뉴스, 시민 심리 집계 |
| `GET /api/news` | 최신 도시, 국가 시뮬레이션 속보 링 버퍼 (`?limit=20`) |
| `GET /api/audit` | 실측 공공 통계 대비 실시간 시뮬레이션 현실 격차 및 패널 다양성 감사 리포트 (`?refresh=1`로 즉시 재측정) |
| `GET /api/calibration` | 한국 공공 통계 기준표(`measured`)와 누적 칼만 보정 원장(Calibration Ledger) 조회 |
| `POST /api/calibration/run` | `{ force? }` 한국 공공 통계 대비 즉시 칼만 보정 1주기 실행 (`macro-service` + `mind-service`) |
| `GET / POST /api/panel` | Simile 인터뷰 접지 기반 KOSIS 연령 가중 시민 패널 설문, 행동경제학 게임, 분산 축소 진단 조회 및 실행 |
| `GET /api/grounding?id=<id>` | 시민 1인의 반구조화 생애사 인터뷰, 3인 전문가 회고, 접지 문서 조회 |
| `POST /api/policy` | `{ seoul?, nation?, economy?, autoStep? }` 정책 레버를 `macro-service`로 적용하고 `mind-service`에 전파 |
| `POST /api/shock` | `{ kind, region?, severity?, durationDays?, action? }` 외부 충격을 주입하고 `DaySchedule` 및 뉴스 전파 |
| `POST /api/chat` | `{ id, text, profile? }`를 `mind-service.mjs`로 전달 (오프라인 시 HTTP `503` 구조화 JSON 반환) |
| `GET /api/context` | 실시간 시뮬레이션, 거시, 패널, 보정, 감사, 뉴스 요약과 저장소 컨텍스트(`public/data/repo-context.json`), 오라클 연결 상태 반환 |
| `POST /api/oracle` | `{ prompt, scope?, history?, system?, model? }`를 서버 측 Claude, GPT, 로컬 Ollama/vLLM 또는 데이터 기반 오프라인 진단으로 응답 (자세한 설정은 [AI-AGENT-CONNECT.md](AI-AGENT-CONNECT.md)) |
| WS `/` 및 `/ws` | 기존 `NSIM` 바이너리 타일, `{"sub": [...]}`, `{"agent": id, "rid": r}`, `{"hot": n}`, `{"stats": 1}`, `{"world": 1, "rid": r}`, `{"chat": {...}, "rid": r}`, `{"oracle": {...}, "rid": r}` 및 `{"macro": 1}`, `{"news": 1}`, `{"audit": 1}`, `{"calibration": 1}`, `{"calibrate": {...}}`, `{"panel": {...}}`, `{"policy": {...}}`, `{"shock": {...}}` |

3서비스(백본 `:8765`, 마인드 `:8787`, 매크로 `:8788`) 폐루프 아키텍처와 현실 격차 감사 상세 내용은 [BACKGROUND-SIM-ARCHITECTURE.md](BACKGROUND-SIM-ARCHITECTURE.md)를 참고하세요.

### 정직한 모형 추정 고지

이 서버가 생성하는 시민 이동, 활동 분포, 타일 밀도, 거시 경제, 행정 만족도, 대화 기억과 반응은 합성 인구와 공공 통계 보정(KOSIS, 서울 생활인구 등)에 기반한 **모형 추정치(model estimate)**입니다. 실시간 인구 센서스나 미래 예측이 아닙니다.

---

## RTX 5080 Workstation Server Guide

This guide explains how to run KO-OP's nationwide simulation (`research/nationsim`), city and national macro service (`research/seoulsim/macro-service.mjs`), and citizen mind service (`research/seoulsim/society/mind-service.mjs`) on a single **RTX 5080 (16 GB VRAM, Blackwell `sm_120`)** workstation instead of inside the user's browser.

Key architecture points:

1. GPU-native watched-tile spatial filtering (`TileIndex.for_tiles`, `occupied_top`): filters 2M to 10M agents directly on the GPU so only citizens inside player-watched tiles cross PCIe to the CPU.
2. Unified single-port HTTP + WebSocket backbone (`research/nationsim/backbone.py`): serves `/healthz`, `/api/stats`, `/api/world`, `/api/macro`, `/api/news`, `/api/audit`, `POST /api/policy`, `POST /api/shock`, `POST /api/chat`, and binary `NSIM` WebSocket tiles (`/` and `/ws`) on one port (default `8765`). Includes a pure Python 3.12 stdlib RFC 6455 WebSocket implementation so it runs cleanly even when the optional `websockets` package is not installed.
3. Adaptive active/idle loop, closed-loop macro/mind coupling, and atomic checkpointing: runs fast ticks (`0.25s`) while clients are connected and switches to quiet background ticks (`2.0s` or `5.0s`) when idle, waking immediately on first client connect. Checkpoints for all three services (`backbone-state.json`, `macro-state.json`, `minds-cold.jsonl`) write to `--state-dir` atomically via temp file plus rename.

### 16 GB VRAM Profiles and Budget

Numbers combine exact resident per-agent state (`52 B/agent`) with measured PyTorch CUDA 12.8 allocation scaling (total process VRAM includes CUDA context and allocator headroom, estimated):

| Profile | Agents | Resident State | Est. PyTorch Peak | Est. Process VRAM | VRAM Cap (`--vram-limit-gb`) | Free on 16 GB RTX 5080 | Intended Use |
|---|---:|---:|---:|---:|---:|---:|---|
| `rtx5080-balanced` (default) | 2,000,000 | 104 MB | ~0.85 GB | ~1.2 to 1.6 GB | 5.0 GB | ~10+ GB | Road paths, KOSIS calibration, plus co-resident 4B-8B quantized local LLM |
| `rtx5080-mega` | 10,000,000 | 520 MB | ~2.72 to 2.85 GB | ~4.5 to 5.5 GB | 11.0 GB | ~5+ GB | 10M nationwide Korean citizens on one GPU (rule brain or small model) |
| `rtx5080-dev` | 200,000 | 10.4 MB | ~0.28 GB | ~0.6 GB | 2.0 GB | ~15 GB | Fast dev/CI loop with automatic CUDA or NumPy CPU fallback |

### Prerequisites (Linux / WSL2)

- NVIDIA driver 570+, CUDA 12.8+ (required for RTX 5080 Blackwell `sm_120`)
- Python 3.12, `numpy`, and PyTorch 2.7+ with CUDA 12.8 wheels:
  ```bash
  pip install --upgrade torch --index-url https://download.pytorch.org/whl/cu128
  pip install numpy websockets
  ```
- Node.js 22 LTS (for `macro-service.mjs` and `mind-service.mjs`)

Run a GPU/VRAM preflight check without starting the server:

```bash
python3 research/nationsim/backbone.py --profile rtx5080-balanced --preflight-only
```

### One-Command Native Launch (Linux / WSL2)

```bash
# Default balanced profile (2M agents + macro-service + mind-service + automatic local LLM detection)
./scripts/run-rtx5080-server.sh

# 10M nationwide citizens mega profile
NSIM_PROFILE=rtx5080-mega ./scripts/run-rtx5080-server.sh

# Fast development profile (auto CPU fallback if no GPU)
NSIM_PROFILE=rtx5080-dev ./scripts/run-rtx5080-server.sh

# Enable bearer/query token auth for remote access
NSIM_TOKEN="your-long-random-secret" ./scripts/run-rtx5080-server.sh
```

When `LLM_ENDPOINT` is unset, the launcher probes `http://127.0.0.1:8000/v1/models` (vLLM/SGLang) and `http://127.0.0.1:11434/v1/models` (Ollama). If a local OpenAI-compatible server responds, `mind-service.mjs` starts with `--brain llm`; otherwise it falls back cleanly to the deterministic offline `--brain rule` mode.

### Docker Compose (NVIDIA Container Toolkit)

```bash
# NationSim + Macro Service + Mind Service
docker compose -f docker/docker-compose.rtx5080.yml up -d --build

# Co-resident NationSim (rtx5080-balanced) + vLLM on one 16 GB RTX 5080
# vLLM is capped at --gpu-memory-utilization 0.55 (~8.8 GB) for safe co-residency.
LLM_ENDPOINT=http://vllm:8000/v1 \
  docker compose -f docker/docker-compose.rtx5080.yml --profile llm up -d --build
```

To keep the Docker image compact, only the base road graph (`roadpath_korea.npz`) is copied into the image. If you want fine street-level `paths=True` routing inside Docker, uncomment the optional read-only `public/chunks` and `public/korea` volume mounts in `docker/docker-compose.rtx5080.yml`.

### HTTPS / WSS Remote Access and Token Protection

When the game runs on an HTTPS origin (such as GitHub Pages or Cloudflare Pages), browsers require `wss://`. Because the backbone serves HTTP and WebSocket on a single port, any standard reverse proxy works out of the box:

1. Cloudflare Tunnel:
   ```bash
   NSIM_TOKEN="your-long-random-secret" NSIM_HOST=127.0.0.1 ./scripts/run-rtx5080-server.sh
   cloudflared tunnel --url http://127.0.0.1:8765
   ```
2. Tailscale Funnel:
   ```bash
   tailscale funnel 8765
   ```
3. Caddy (automatic TLS):
   ```caddy
   sim.example.com {
     reverse_proxy 127.0.0.1:8765
   }
   ```

When `--token` (or `NSIM_TOKEN`) is set, `GET /healthz` stays reachable for health probes without leaking the token, while `/api/*` and WebSocket upgrades require `Authorization: Bearer <token>` or `?token=<token>` (returning HTTP `401` otherwise).

### Connecting from the Browser

Attach the `?nationsim=` query parameter or use the `window.__game.nationsim` console API:

- Query parameter:
  `https://<your-game-url>/?nationsim=wss://sim.example.com/ws`
  (Local dev: `http://localhost:5173/?nationsim=ws://127.0.0.1:8765/ws`)
  (With token: `?nationsim=wss://sim.example.com/ws?token=<token>`)
- Console API (`window.__game.nationsim`):
  ```js
  __game.nationsim.status();
  await __game.nationsim.world();
  await __game.nationsim.chat(42, 'How is the weather today?');
  __game.nationsim.setServer('wss://sim.example.com/ws', { persist: true });
  ```

### HTTP and WebSocket Endpoints

| Route / Message | Purpose |
|---|---|
| `GET /healthz` | Liveness, active profile, `active`/`idle` mode, backend, GPU summary, agent/client counts, macro and audit status |
| `GET /api/stats` | Tick latency (p50/p99/max), GPU VRAM telemetry, delivered bytes/messages, checkpoint, mind, and macro coupler status |
| `GET /api/world` | Authoritative world clock, activity breakdown (`home..transit`), top occupied tiles, macro/sentiment/audit summaries |
| `GET /api/macro` | Live Seoul 25-gu + Korea 17-sido/228-sigungu macro state, active directives, news, and citizen sentiment |
| `GET /api/news` | Breaking bilingual simulation news ring buffer (`?limit=20`) |
| `GET /api/audit` | Live `RealityAuditor` calibration and panel-diversity report comparing simulated outputs against measured public baselines (`?refresh=1`) |
| `GET /api/calibration` | Measured Korean public statistics anchors and cumulative Kalman Calibration Ledger |
| `POST /api/calibration/run` | `{ force? }` Runs one immediate Kalman-gain calibration cycle against Korean statistics (`macro-service` + `mind-service`) |
| `GET / POST /api/panel` | Runs or fetches KOSIS age-weighted Simile citizen panel survey, behavioral economics games, and variance-compression diagnostics |
| `GET /api/grounding?id=<id>` | Fetches one citizen's semi-structured life-story interview, 3 expert reflections, and Markdown grounding document |
| `POST /api/policy` | Applies `{ seoul?, nation?, economy?, autoStep? }` levers via `macro-service` and pushes updated `worldBrief` to `mind-service` |
| `POST /api/shock` | Injects `{ kind, region?, severity?, durationDays?, action? }` shocks and propagates `DaySchedule` overrides and news |
| `POST /api/chat` | Proxies `{ id, text, profile? }` to `mind-service.mjs` (returns structured HTTP `503` JSON when offline) |
| `GET /api/context` | Returns live world, macro, panel, calibration, audit, and news summaries, repository context digest (`public/data/repo-context.json`), and non-secret oracle status |
| `POST /api/oracle` | Routes `{ prompt, scope?, history?, system?, model? }` to server-side Claude, GPT, local Ollama/vLLM, or deterministic data-grounded fallback (see [AI-AGENT-CONNECT.md](AI-AGENT-CONNECT.md)) |
| WS `/` and `/ws` | Backward-compatible `NSIM` binary frames, `{"sub": [...]}`, `{"agent": id, "rid": r}`, `{"hot": n}`, `{"stats": 1}`, `{"world": 1, "rid": r}`, `{"chat": {...}, "rid": r}`, `{"oracle": {...}, "rid": r}`, plus `{"macro": 1}`, `{"news": 1}`, `{"audit": 1}`, `{"calibration": 1}`, `{"calibrate": {...}}`, `{"panel": {...}}`, `{"policy": {...}}`, and `{"shock": {...}}` |

For full 3-service closed-loop architecture details, see [BACKGROUND-SIM-ARCHITECTURE.md](BACKGROUND-SIM-ARCHITECTURE.md).

### Honest Model-Estimate Disclosure

All citizen movements, activity distributions, tile densities, macro indicators, governance ratings, and dialogue memories produced by this server are **model estimates** derived from synthetic schedules and public statistical calibrations (such as KOSIS and Seoul living-population data). They are not a real-time census or a prediction.
