# Portrait story choices / 세로 화면 이야기 선택지

Before `699689bc49707f19cdcc0f6f1b3c59fea87f4d82`, after `5e97a10aa41ea14f11c684873a270108eeed7dce`.

Chrome touch emulation, 390 × 664 CSS pixels, interview day two, fixed answer order. The isolated card uses the game's story, translations and rendering functions. The scene and other HUD elements are absent. The skip button extended 45 px below the card in Korean and 78 px in English. The third English answer extended 28 px below it. All four buttons now fit in two rows at 55 px each. Tapping the third answer returns index 2. Longer text and shorter screens can still scroll. Landscape (844 × 390) and desktop (1280 × 720) comparisons of the same card showed no changed pixels in either language.

Chrome 터치 에뮬레이션에서 390 × 664 CSS 픽셀로 면접 둘째 날의 답 순서를 고정했습니다. 게임의 이야기 자료와 번역, 화면 함수를 그대로 쓰고 장면과 다른 HUD는 제외했습니다. 건너뛰기 버튼이 한국어에서 45px, 영어에서 78px 아래로 벗어났고 영어 셋째 답도 28px 가려졌습니다. 이제 버튼 넷이 높이 55px씩 두 줄로 보입니다. 셋째 답을 누르면 인덱스 2가 전달됩니다. 글이 더 길거나 화면이 더 짧으면 계속 스크롤할 수 있습니다. 가로 폰(844 × 390)과 PC(1280 × 720)에서는 두 언어 모두 같은 카드의 픽셀 변화가 없었습니다.

| Language / 언어 | Before / 전 | After / 후 | Diff / 차이 |
| --- | --- | --- | --- |
| 한국어 | ![전](interview-ko/mobile-before.png) | ![후](interview-ko/mobile-after.png) | ![차이](interview-ko/mobile-diff.png) |
| English | ![Before](interview-en/mobile-before.png) | ![After](interview-en/mobile-after.png) | ![Diff](interview-en/mobile-diff.png) |

Serve each checkout root locally on the corresponding port. 두 버전의 저장소 루트를 각각 해당 포트에서 로컬로 엽니다.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:49281 --after http://127.0.0.1:49282 --scenario design-principle/story-choices.mjs --out design-principle/changes/story-choices
```
