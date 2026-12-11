# 보안 정책 (Security Policy)

## 보안 설계 원칙
1. **클라이언트 시크릿 제로(Zero Client Secrets)**:
   - 본 프로젝트는 정적 웹 애플리케이션(Vite + Three.js + Cloudflare Pages/R2)으로 동작하며, 어떠한 비공개 API 키(`.env`)도 번들(`dist/`)이나 Git 저장소에 커밋하지 않습니다.
   - 오프라인 데이터 파이프라인용 공공 API 키(`VWORLD_API_KEY`, `DATA_GO_KR_API_KEY`, `SEOUL_OPEN_API_KEY`)는 로컬 `.env`에만 보관하며 `.gitignore`로 제외됩니다.
   - 인게임 선택형 LLM(NVIDIA NIM 등) 키는 브라우저 `sessionStorage`에만 일시 보관되며 외부 telemetry 서버로 전송되지 않습니다.
2. **프롬프트 인젝션 및 XSS 방어**:
   - 모든 사용자 입력,커뮤니티 기여 텍스트,외부 지도 URL은 DOM 렌더링 시 HTML 이스케이프 처리되며, `src/npc/core.js`의 프롬프트 인젝션 필터(`tests/npc-sim.mjs` 5a/5b)로 검증됩니다.
   - `npm run contrib:check`는 기여 JSON 내 스크립트/외부 URL/연락처 삽입 및 비정상 바이너리 GLB 헤더를 CI 단계에서 차단합니다.

## 취약점 제보 방법 (Reporting a Vulnerability)
보안 취약점(XSS, 멀티플레이어 WebSocket 메시지 처리 취약점, 노출된 키 등)을 발견하신 경우 공개 이슈 대신 GitHub Security Advisories(**"Report a vulnerability"** 버튼)를 통해 비공개로 제보해 주세요. 확인 후 빠르게 패치하고 기여자 크레딧을 기록해 드립니다.
