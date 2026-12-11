# AGENTS.md

이 저장소에서 일하는 AI 에이전트는 먼저 아래를 읽습니다.
1. `CLAUDE.md`: 규칙, 성능 예산, 데이터 라이선스, 안전 원칙
2. `.claude/skills/real-world-reconstruction/SKILL.md`, `.claude/skills/add-city-rpg/SKILL.md`

## 검증 명령
```bash
npm run build-chunks             # 데이터 변경 시 청크와 HLOD 재생성
npm run build                    # 프로덕션 빌드
node scripts/audit-conflicts.mjs # 건물, 도로, 캠퍼스 겹침 0건
npm run perf:quick               # 푸시 직전: 빌드와 전송, gzip 예산
npm run perf                     # CI 전체 검사
```
