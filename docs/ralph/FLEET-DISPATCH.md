# 다중 로컬 서버 병렬 작업 분배판 (`FLEET-DISPATCH`)

갱신: 2026-12-08 · 로컬 서버 여러 대(Herdr + Claude/Codex)가 **파일 충돌 0%**로 동시 풀가동할 수 있도록 레인(Lane)별 담당 파일과 브랜치를 분리합니다.

---

## 🚨 최우선 긴급 게이트 (Lane 0 — 모든 PR 통과 전 선결)
- **현상:** `main` 및 열린 PR #1/#2/#3의 `Quality Gate CI`가 `chunk-worker JS >= 15KB gzip` (**15.4 KB**, `0.4 KB` 초과)로 실패 중.
- **담당:** 번들/성능 전담 워커 (예: `s10` · 브랜치 `feat/js-diet-worker`)
- **목표:** `src/chunk-worker.js` 출력 등가 유지하며 gzip `< 14.8 KB`로 감량 (`npm run build` + `npm run perf` + `tests/` 통과) → `main` 머지 시 PR #1/#2/#3 일괄 초록불 복구.

---

## 로컬 서버별 병렬 레인 (충돌 0% 파일 소유권)

| 레인 | 추천 서버 수 | 전용 브랜치 | 큐 / 작업 대상 | 독점 편집 영역 (다른 레인 금지) |
|---|---:|---|---|---|
| **Lane 0 (P0)** | 1대 (`s10`) | `feat/js-diet-worker` | `chunk-worker.js` `15.4 → <14.8 KB` 감량 + `feat/js-diet` 마무리 | `src/chunk-worker.js` 리팩터링 (기능 불변), `vite.config.js` |
| **Lane 1 (랜드마크 A)** | 1~2대 | `feat/auto-3d-assets` | [ASSETS-QUEUE.md](ASSETS-QUEUE.md) `A15`~`A19` (국립중앙박물관·전쟁기념관·창덕궁·보신각·KSPO DOME) | `src/landmarks/heroes/<id>.js` (신규 파일), `public/data/world-static.json` |
| **Lane 2 (랜드마크 B)** | 1대 | `feat/auto-3d-assets-b` | [ASSETS-QUEUE.md](ASSETS-QUEUE.md) `A20`~`A24` (상암 DMC·타워팰리스·노들섬·아크로서울포레스트·은평한옥 누각) | `src/landmarks/heroes/<id>.js` (신규 파일 — Lane 1과 ID 겹침 금지) |
| **Lane 3 (극사실 PBR·소품)** | 1대 | `feat/auto-realism` | [REALISM-QUEUE.md](REALISM-QUEUE.md) `R11`~`R16` (T45/T62 야간 창문/상가/커튼월 + 거리/한강 GLB + 비/눈 PBR) | `src/streamer.js` 재질/셰이더, `src/environment.js`, `src/weather.js`, `src/props/`, `public/textures/` |
| **Lane 4 (아키타입 65만동)** | 1~2대 (`herdr-lead`/`snupi-5090`) | `feat/arch-instancing` / `feat/bldg-*` | [ARCHETYPES.md](ARCHETYPES.md) `ARCH-3` 마무리(`?arch=1` → 기본 ON 전환) + `T59`~`T61` | `src/arch-instancing.js`, `public/data/arch-inst/`, `scripts/blender/arch_*` |
| **Lane 5 (다른 월드 저장소)** | 여분 1~2대 | `yj-yu/world-rpg-template` (`feat/rig-004`) | `world-rpg-template` `RIG-004` 스켈레탈 아바타 이식 + `univ-rpg` 잔여 대학 확산 | 별도 저장소 (`seoulworld-rpg`와 충돌 0%) |

---

## 로컬 서버별 즉시 실행 명령 (Herdr PowerShell / Linux bash)

### Lane 1 (랜드마크 `A15`~`A19`)
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\local-3d-loop.ps1 -Branch feat/auto-3d-assets -QueueFile docs/ralph/ASSETS-QUEUE.md -TaskPrefix A -SleepSeconds 180
```

### Lane 3 (극사실 Wave 2 `R11`~`R16`)
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\local-3d-loop.ps1 -Branch feat/auto-realism -QueueFile docs/ralph/REALISM-QUEUE.md -TaskPrefix R -SleepSeconds 180
```

### Lane 0 (긴급 `chunk-worker.js` `0.4 KB` 감량 — 대화형 Claude/Codex 1회 투입)
> `CLAUDE.md`와 `docs/ralph/TASKS.md`의 `[JS-DIET]`을 읽고, `feat/js-diet-worker` 브랜치에서 `src/chunk-worker.js`의 동작/출력 해시를 100% 유지하면서 gzip 크기를 `15.4 KB → 14.5 KB 이하`로 줄여라. `npm run build`, `node scripts/audit-conflicts.mjs`, `npm run perf` 전부 통과 후 push하라.

---

## 클라우드 Antigravity 통합 규칙 (매 1시간 자동)
1. `Quality Gate CI` (`entry < 60KB`, `worker < 15KB`, `boot < 300KB`) 최우선 모니터링.
2. 열린 PR(#1~#3) 및 `feat/auto-3d-assets*`, `feat/auto-realism`, `feat/t45-night-windows`, `feat/js-diet*`를 순차 검증·머지.
3. 각 큐의 잔여 `[ ]`가 4개 이하로 떨어지면 기구축 35+ 거점과 중복 없는 새 항목 자동 보충.
