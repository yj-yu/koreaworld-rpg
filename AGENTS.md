# AGENTS.md — Seoul World RPG (`yj-yu/seoulworld-rpg`)

이 저장소에서 작업하는 모든 AI 에이전트는 시작 시 아래 문서를 순서대로 읽습니다:
1. `CLAUDE.md` — 프로젝트 규칙, 성능 예산(Draw Calls < 220, 초기 청크 < 8MB, 무충돌 0건), 데이터 라이선스·보안 원칙
2. `.claude/skills/real-world-reconstruction/SKILL.md` 및 `.claude/skills/add-city-rpg/SKILL.md` — 이식된 3D 현실화 스킬
3. `docs/ralph/PROMPT.md` & `docs/ralph/TASKS.md` — 1개월+ 장기 자율 개선 루프 규칙 및 백로그
4. `docs/ralph/DISTRICTS.md` — 서울 25개 자치구 완성도 스코어카드

## 필수 검증 명령어
```bash
npm run build-chunks   # 데이터 변경 시 500m 바이너리 청크 및 HLOD 재생성
npm run build          # Vite 프로덕션 번들 빌드
node scripts/audit-conflicts.mjs   # 건물·도로·캠퍼스 겹침 0건 확인
npm run perf:quick     # 푸시 직전에 한 번: 프로덕션 빌드 + 정적 전송·gzip 예산 검증
npm run perf           # GitHub CI 전체 검증 또는 WebGL 성능 문제 진단 시
```
