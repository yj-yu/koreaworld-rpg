# 땅끝길 여행 화면 비교

Before `77d8213f5ac2810bd2cdcfed22bac1092e380799`

After `27fe3f3cc762c40935cafe1e7238f1d02842811e`

휴대폰 지역 여행에서 땅끝길을 열고 대전에서 익산으로 가는 기차를 선택합니다. 지도 안내를 누른 뒤 목적지 좌표에서 다시 열어 우산 찾기 일을 시작했습니다. 기존 화면에 땅끝길이 없어 산지 장터를 비교 기준으로 사용했습니다. npm run ui:visual로 Vite 격리 빌드의 한글과 영어, PC와 모바일을 비교했습니다. 휴대폰 패널과 여행 모듈을 사용하고 이동은 좌표로 재현했습니다.

Open the regional travel panel, choose the train to Iksan, follow its map pin and start the umbrella job. The old build shows the market tab. The fixture uses game phone styles and simulated movement.

선택을 저장할 때 과거 기록을 매번 처음부터 재생하는 대신 이번 선택으로 바뀔 상태를 준비합니다. 저장에 실패하면 현재 화면과 여비는 그대로 남습니다. 저장 잠금 요청 실패, 연속 터치, 탭을 닫은 뒤 응답하는 경우를 확인했습니다. Node 검사 3,586개, 화면 검사 14건, 24개 출발지에서 416개 완주 경로를 확인했습니다.

기존 PR fbd1df86과 Chromium 141 모바일 모의 환경에서 비교했습니다. 390×844, DPR 2, CPU 4배 감속, ABBA 순서로 각 40회입니다. 단계별 첫 선택을 누른 뒤 다음 프레임까지 측정했고 임시 힙은 선택 직전과 직후의 차이입니다. 저장은 동기식 localStorage를 사용했으며 실제 기기와 3D 장면을 포함하지 않았습니다.

| 이전 선택 수 | 중앙값 ms | p95 ms | 임시 힙 중앙값 B | 화면 종료 후 GC 잔류 중앙값 B |
| --- | ---: | ---: | ---: | ---: |
| 0 | 17.3 → 18.0 | 26.8 → 30.7 | 23444 → 23364 | 852 → 2832 |
| 16 | 20.2 → 19.6 | 32.1 → 37.9 | 133864 → 39256 | 1248 → 5824 |
| 32 | 17.7 → 15.0 | 36.3 → 24.8 | 58216 → 18516 | 9552 → 0 |

긴 기록에서 임시 할당이 줄었습니다. 첫 선택의 중앙값과 16단계 p95는 늘어 모든 단계의 지연이 줄었다고 볼 수 없습니다.

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| departure-en | 1280×720 | ![before](departure-en/pc-before.png) | ![after](departure-en/pc-after.png) | ![diff](departure-en/pc-diff.png) |
| departure-en | 390×844 | ![before](departure-en/mobile-before.png) | ![after](departure-en/mobile-after.png) | ![diff](departure-en/mobile-diff.png) |
| departure-ko | 1280×720 | ![before](departure-ko/pc-before.png) | ![after](departure-ko/pc-after.png) | ![diff](departure-ko/pc-diff.png) |
| departure-ko | 390×844 | ![before](departure-ko/mobile-before.png) | ![after](departure-ko/mobile-after.png) | ![diff](departure-ko/mobile-diff.png) |
| guide-en | 1280×720 | ![before](departure-en/pc-before.png) | ![after](guide-en/pc-after.png) | ![diff](guide-en/pc-diff.png) |
| guide-en | 390×844 | ![before](departure-en/mobile-before.png) | ![after](guide-en/mobile-after.png) | ![diff](guide-en/mobile-diff.png) |
| guide-ko | 1280×720 | ![before](departure-ko/pc-before.png) | ![after](guide-ko/pc-after.png) | ![diff](guide-ko/pc-diff.png) |
| guide-ko | 390×844 | ![before](departure-ko/mobile-before.png) | ![after](guide-ko/mobile-after.png) | ![diff](guide-ko/mobile-diff.png) |
| menu-en | 1280×720 | ![before](menu-en/pc-before.png) | ![after](menu-en/pc-after.png) | ![diff](menu-en/pc-diff.png) |
| menu-en | 390×844 | ![before](menu-en/mobile-before.png) | ![after](menu-en/mobile-after.png) | ![diff](menu-en/mobile-diff.png) |
| menu-ko | 1280×720 | ![before](menu-ko/pc-before.png) | ![after](menu-ko/pc-after.png) | ![diff](menu-ko/pc-diff.png) |
| menu-ko | 390×844 | ![before](departure-ko/mobile-before.png) | ![after](menu-ko/mobile-after.png) | ![diff](menu-ko/mobile-diff.png) |
| work-en | 1280×720 | ![before](departure-en/pc-before.png) | ![after](work-en/pc-after.png) | ![diff](work-en/pc-diff.png) |
| work-en | 390×844 | ![before](departure-en/mobile-before.png) | ![after](work-en/mobile-after.png) | ![diff](work-en/mobile-diff.png) |
| work-ko | 1280×720 | ![before](departure-ko/pc-before.png) | ![after](work-ko/pc-after.png) | ![diff](work-ko/pc-diff.png) |
| work-ko | 390×844 | ![before](departure-ko/mobile-before.png) | ![after](work-ko/mobile-after.png) | ![diff](work-ko/mobile-diff.png) |
