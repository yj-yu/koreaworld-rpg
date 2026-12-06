# Seoul World RPG 랄프 루프 (자율 개선 회차 규칙)

이 파일은 예약 작업(`/schedule`)이나 장기 작업(`/goal`)이 새 세션을 띄울 때 읽는 회차 규칙입니다. 세션 간 기억은 `docs/ralph/` 폴더와 git 이력뿐입니다. (원본 패턴: `yj-yu/univ-rpg-template/docs/ralph/PROMPT.md`)

## 0. 시작 (5분 이내)
1. `yj-yu/seoulworld-rpg` 저장소를 최신 `origin/main`과 동기화합니다 (`git fetch origin main && git checkout -B main origin/main`).
   - 라이브 배포 주소: `https://yj-yu.github.io/seoulworld-rpg/` (`main` 푸시 시 GitHub Pages 자동 배포).
2. 읽는 순서:
   - `CLAUDE.md`
   - `docs/ralph/PROMPT.md` (이 파일)
   - `docs/ralph/LEARNINGS.md` (전문)
   - `docs/ralph/PROGRESS.md` (상단 15줄)
   - `docs/ralph/TASKS.md`
   - 구역 정밀화 작업이면 `docs/ralph/DISTRICTS.md` 및 `.claude/skills/real-world-reconstruction/SKILL.md`

## 1. 작업 선택 및 점유
- `docs/ralph/TASKS.md`에서 최상위 `[ ]` 항목 1개를 선택합니다.
- 첫 작업이 25분 안에 끝나면 같은 회차에서 2번째 작업까지 수행합니다 (회차당 최대 2개).
- 30분 이상 걸릴 큰 작업은 하위 항목으로 쪼개 `TASKS.md`에 적고 첫 조각만 완료합니다.
- `[~]`로 표시된 작업은 다른 세션이 진행 중이므로 건드리지 않습니다 (점유 후 60분 경과 시 회수 가능).
- 작업 시작 전 해당 줄을 `[~] (YYYY-MM-DD HH:MMZ)`로 갱신합니다.

## 2. 실행 원칙
- **성능 우선**: Draw Calls < 220, 초기 청크 전송 < 8MB, Web Worker 오프로드, `geometry.dispose()` 누수 0을 절대 깨지 않습니다.
- **근거 우선**: 실제 건물 높이·외벽·차선·랜드마크는 공공 API(V-World/건축물대장/서울 T-GIS/상가정보) 또는 브라우저로 확인한 S-Map/로드뷰를 근거로 삼습니다. API 키나 자료가 없으면 짐작으로 실측인 척 만들지 말고 `[!] (근거/키 대기)`로 기록하고 다음 가능한 태스크로 넘어갑니다.
- **Copy-First**: 기존 `gwanak-rpg`, `seoultech-rpg`, `UOS-rpg`, `univ-rpg-template`, `rpg-core`의 검증된 자산·스킬을 우선 재사용합니다.

## 3. 필수 검증 게이트 (커밋 전)
1. `npm run build` — Vite 프로덕션 번들 무오류 확인
2. `node scripts/build-chunks.mjs` (데이터/포맷 변경 시) — 바이너리 청크 & HLOD 재생성
3. `node scripts/audit-conflicts.mjs` — 건물/도로/캠퍼스 겹침 0건 확인
4. `node tests/perf-budget.mjs` — 실제 브라우저 부팅, 콘솔 에러 0건, Web Worker 청크 스트리밍, Draw Calls·메모리·`__game.shot()` 통과 확인
5. 3회 수정 후에도 실패하면 변경을 되돌리고 `TASKS.md`에 `[!]` + 실패 원인을 기록합니다.

## 4. 기록 · 커밋 · 자기 회고
1. `docs/ralph/TASKS.md`: 완료 항목 `[x]`, 새로 발견된 이슈/개선점은 `[ ]`로 추가.
2. `docs/ralph/PROGRESS.md` 맨 위에 1줄 추가:
   `- YYYY-MM-DD HH:MMZ #회차 T번호 결과 | 소요분 | DrawCalls/Chunks/Heap | 한 일 요약`
3. `docs/ralph/DISTRICTS.md`: 작업한 자치구의 커버리지·감사 상태 갱신.
4. `docs/ralph/LEARNINGS.md`: 다음 회차가 시간을 아낄 함정·팁 1~2줄 추가 (중복 금지).
5. **4회차마다 자기 회고**: `PROGRESS.md`를 검토해 실패율이 높거나 체감 효과가 낮은 태스크를 쪼개거나 내리고, 플레이어 체감 퀄리티/최적화 효과가 큰 태스크를 위로 올립니다.
6. 한국어 커밋 메시지로 변경 사항을 커밋합니다.

## 변경 기록
- 2026-12-06 #0 최초 생성: `univ-rpg-template` 랄프 루프를 서울 25개 구 스트리밍·S-Map·성능예산 기준으로 이식.
