# 다중 로컬 서버 병렬 작업 분배판 (`FLEET-DISPATCH`)

갱신: 2026-12-09 (`main` `17182d79` 기준 · 히어로 랜드마크 **44거점** · `REALISM` R01~R10 & R12~R15 완료 · `chunk-worker < 15KB` CI 복구 완료)

---

## 1. 현재 로컬 서버 생존·정체 진단 (2026-12-09 실측)

| 브랜치 | 최근 푸시 | 상태 | 조치 |
|---|---|---|---|
| `origin/art/local-assets` | 30분 전 (`2301a0d0`) | **정상 가동 중** | 계속 유지 (클라우드가 주기적 검증·머지) |
| `origin/art/local-realism` | 2시간 전 (`d9f6815a`) | **정상 가동 중** | 계속 유지 (클라우드가 주기적 검증·머지) |
| `origin/feat/arch-qa2` (`a06-claude`) | 1시간 전 (`6b7414f6`) | **정상 가동 중** | `ARCH-QA2` 완료 대기 |
| `origin/feat/merge-loops` | 1시간 전 (`86cbdf85`) | **정상 가동 중** | 통합 완료 후 `main` 반영 |
| `origin/feat/bldg-integrate` | 최근 (`9d26c1e9`) | **정상 가동 중** | 아파트 놀이터·자전거 거치대 bake 등 |
| `origin/feat/auto-3d-assets` | **12-07 (`31ffe461`, A06)** | **정지됨 (2일 정체)** | 아래 재시작 명령으로 `origin/main` 리셋 후 **Lane 1 (`A23`~`A34`)** 투입! |
| `origin/feat/auto-realism` | **12-09 01:28 (`03094133`, R10)** | **정지됨 (12시간 정체)** | 아래 재시작 명령으로 `origin/main` 리셋 후 **Lane 2 (`R11`/`R16`~`R22`)** 투입! |

---

## 2. 🚨 예산 경고 (`2026-12-09` 실측)
- **`heroes` JS 청크 합계:** `38.8 / 40.0 KB` (여유 **1.2 KB**)
- **`totalJS` gzip 합계:** `393.1 / 400.0 KB` (여유 **6.9 KB**)
- **핵심 해법 (`A25` 최우선):** 공용 **Zero-JS GLB 히어로 로더**를 1회 구현(`<= +0.6 KB`)하면, 이후 `A26`~`A34` 및 모든 신규 랜드마크를 **`public/models/heroes/<id>.glb` + `landmarks-meta.json`**만으로 **`+0 B JS`** 무제한 확장 가능!

---

## 3. 다중 로컬 서버 충돌 0% 재배치표 (6개 레인)

| 레인 | 배정 서버 | 브랜치 | 담당 작업 | 독점 편집 영역 (충돌 방지) |
|---|---|---|---|---|
| **Lane 1 (GLB 히어로 엔진 + 랜드마크 A)** | 정지된 서버 #1 재투입 | `feat/auto-3d-assets` (리셋) | `A25` (Zero-JS GLB 로더) → `A23` · `A24` → `A26`~`A29` | `src/landmarks/`, `public/models/heroes/`, `public/data/landmarks-meta.json`, `world-static.json` |
| **Lane 2 (랜드마크 B — Blender GLB)** | 여분 Blender 서버 (`art/local-assets`) | `art/local-assets` 또는 `feat/auto-3d-assets-b` | `A30`~`A34` (FKI타워·GFC/포스코·대법원·아산병원·김포공항 GLB) | `scripts/blender/`, `public/models/heroes/` (Lane 1과 ID 미중복) |
| **Lane 3 (극사실 Wave 2~3)** | 정지된 서버 #2 재투입 | `feat/auto-realism` (리셋) | `R11`(T45 야간 창문) → `R16`(감사) → `R17`~`R22` | `public/data/streamer-shaders.json`, `src/streamer.js`, `src/props/`, `src/weather.js`, `src/signs.js` |
| **Lane 4 (아키타입 65만동 + QA)** | `herdr-lead` / `a06-claude` | `feat/arch-qa2` / `feat/arch-3d` | `ARCH-3d` 셸 멀티드로우 · `ARCH-QA2` · `?arch=1` 기본 ON | `src/arch-instancing.js`, `public/data/arch-inst/` |
| **Lane 5 (일반 건물·단지 생활화)** | `snupi-5090-1` | `feat/bldg-integrate` | `T59` 옥탑방 · `T60` 골목 전봇대 · `T61` 옥상 화분 · 단지 bake | `scripts/bake-*`, `public/data/bldg-*` |
| **Lane 6 (타 월드 확장)** | 여분 서버 1~2대 | `yj-yu/world-rpg-template` (`feat/rig-004`) | `RIG-004` 스켈레탈 아바타 이식 + `univ-rpg` 잔여 대학 QA | 별도 저장소 (`seoulworld-rpg`와 충돌 0%) |

---

## 4. 정지된 로컬 서버 1줄 복구·재시작 명령 (Herdr PowerShell)

> ⚠️ `feat/auto-3d-assets`(A06 정체)와 `feat/auto-realism`(R10 정체)은 기존 작업이 이미 `main`에 전부 반영되었으므로, **오래된 브랜치를 버리고 최신 `origin/main`에서 깨끗하게 다시 시작**해야 충돌이 안 납니다!

### 정지된 서버 #1 → **Lane 1 (`A25` Zero-JS GLB 로더 + `A23`~`A29`)**
```powershell
cd C:\Users\young\seoulworld\seoulworld-rpg
git fetch origin main
git checkout -B feat/auto-3d-assets origin/main
npm install
powershell -ExecutionPolicy Bypass -File .\scripts\local-3d-loop.ps1 -Branch feat/auto-3d-assets -QueueFile docs/ralph/ASSETS-QUEUE.md -TaskPrefix A -SleepSeconds 180
```

### 정지된 서버 #2 → **Lane 3 (`R11` 야간 창문 + `R16`~`R22`)**
```powershell
cd C:\Users\young\seoulworld\seoulworld-realism
git fetch origin main
git checkout -B feat/auto-realism origin/main
npm install
powershell -ExecutionPolicy Bypass -File .\scripts\local-3d-loop.ps1 -Branch feat/auto-realism -QueueFile docs/ralph/REALISM-QUEUE.md -TaskPrefix R -SleepSeconds 180
```

### 여분 서버 #3 (새 Worktree) → **Lane 2 (`A30`~`A34` Blender GLB 랜드마크 B)**
```powershell
cd C:\Users\young\seoulworld\seoulworld-rpg
git fetch origin main
git worktree add ..\seoulworld-landmarks-b -b feat/auto-3d-assets-b origin/main
cd ..\seoulworld-landmarks-b
npm install
powershell -ExecutionPolicy Bypass -File .\scripts\local-3d-loop.ps1 -Branch feat/auto-3d-assets-b -QueueFile docs/ralph/ASSETS-QUEUE.md -TaskPrefix A -SleepSeconds 240
```
*(팁: 서버 #1과 #3이 같은 항목을 잡지 않게 하려면 서버 #3의 대화형 Claude/Codex에 `A30~A34`만 지정하거나, `A25` 완료 후 각 서버에 `A26~A29` / `A30~A34`를 나눠 지시하세요.)*
