# 환경미화원 근무 / Sanitation shift

Before `3bdca9df22` · After `2e43a27632` · Chrome · ko · PC 1280×720 · touch 390×844

같은 야간 시각과 택시 6회 경력으로 직업 창과 휴대폰 알바 목록을 연다. 기존 버전은 어부, 추가 후에는 환경미화원을 선택한다. 근무 안내를 비교할 때만 변경 버전에 시험 합격을 설정한 뒤 실제 출근 동작을 실행한다.

Open the jobs panel and the phone job list at night with six taxi trips. Select fishing on main and sanitation on the branch. For the duty HUD only, grant the test profile the qualification on the branch and start the shift.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5204/ --after http://127.0.0.1:5203/ --scenario design-principle/changes/sanitation/scenario.mjs --out design-principle/changes/sanitation
```
