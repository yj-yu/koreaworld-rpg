# 의원 예방접종 카드 / Clinic vaccination card

- Before / main / `3a56e4322e2bd88f2c0accfca2f993e42fd8a9b3`
- After / PR #2166 / `ca274b3af356b17d61701bfaa3c74e1e7dbdbbe9`
- `npm run ui:visual` / Chromium 159.0.8154.6 / ko-KR / 1× / PC 1280×720 / touch 390×844

## 한국어

2026년 12월 29일 오후 2시(한국 시각)로 고정했습니다. 지갑에 50만 원이 있고 접종 이력이 없는 65세 여성으로 연세내과의원 카드를 열었습니다. 무료 독감 예방접종을 클릭하거나 터치한 뒤 같은 카드를 다시 열었습니다.

처음에는 포괄적인 예방주사 항목이 사라지고 대상 접종 5종과 각 가격이 보입니다. 다시 열면 독감 접종만 빠지고 잔액은 그대로입니다. 행 수에 따라 카드 높이가 바뀌면서 가운데 정렬된 카드의 위아래 위치도 달라집니다.

`tests/vaccines.mjs`를 참고한 브라우저 시나리오에서 시민과 지갑을 설정하고 병원 분류를 사용했습니다. Playwright가 각 체크아웃의 실제 모듈과 스타일을 로컬 파일에서 직접 읽었습니다. 화면은 `.ci-card`만 분리했으며 3D 거리, 게임 진입, 실제 휴대폰, 외부 웹폰트는 검사하지 않았습니다.

## English

At 14:00 KST on 29 December 2026, a 65-year-old woman with ₩500,000 and no prior doses opens the clinic card. She clicks or taps the free flu shot and reopens the same card.

Five eligible vaccines and their individual prices appear in place of the original vaccine choices. After the shot, only the flu row disappears and the balance stays at ₩500,000. The centered card shifts vertically as its row count changes.

The browser fixture follows `tests/vaccines.mjs` with a controlled citizen and wallet and the medical shop category. Playwright served the actual modules and styles directly from each local checkout. The comparison isolates `.ci-card`. It excludes the 3D street, game startup, physical phones and external web fonts.

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC / 첫 방문 / First visit | ![Before](clinic/pc-before.png) | ![After](clinic/pc-after.png) | ![10.55%](clinic/pc-diff.png) |
| PC / 접종 후 / After dose | ![Before](clinic-after-flu/pc-before.png) | ![After](clinic-after-flu/pc-after.png) | ![6.71%](clinic-after-flu/pc-diff.png) |
| Touch / 첫 방문 / First visit | ![Before](clinic/mobile-before.png) | ![After](clinic/mobile-after.png) | ![28.23%](clinic/mobile-diff.png) |
| Touch / 접종 후 / After dose | ![Before](clinic-after-flu/mobile-before.png) | ![After](clinic-after-flu/mobile-after.png) | ![14.51%](clinic-after-flu/mobile-diff.png) |
