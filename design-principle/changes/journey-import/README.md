# Journey code import / 여정 코드 가져오기

Before `1835d23c51b0dcb3f5863e83aaadc388a7051dfc`
After `897afda6bfeeb626570aceb21a909bcece95d2bf`

## 한국어

기존에는 여정 저장소가 쓰기를 거부해도 성공 안내가 뜨고 창이 닫혔습니다. 수정 후에는 원래 여정과 붙여 넣은 코드를 유지하며 같은 창에 오류를 표시합니다. 덮어쓰기를 누른 뒤 코드를 바꾸면 이전 확인은 취소됩니다. 바꾼 코드로 다시 누르면 경고부터 표시합니다.

두 버전 모두 빈 브라우저 저장소에서 첫 안내를 완료한 상태로 시작합니다. 게임 내 한국어와 영어, 서울 시간, 기본 UI 배율, 모션 감소, 저사양 모드, NPC 끄기를 동일하게 적용했습니다. 게임이 시작되면 배경만 멈추고 실제 창과 알림을 조작합니다. PC에서는 클릭하고 모바일에서는 탭합니다.

부산 도장 하나가 든 코드로 합치기를 누를 때 여정 쓰기만 거부합니다. 다음에는 저장을 허용한 뒤 새 창에서 부산 코드로 덮어쓰기를 한 번 누르고 광주 코드로 바꿉니다. 편집 직후와 다시 누른 직후를 비교합니다. 이전 버전에서 창이 닫히면 성공 알림을 촬영합니다. 마지막으로 별도 창에서 덮어쓰기를 한 번 누르고 Esc로 닫습니다. 미니맵 버튼에 초점이 돌아오고 게임 메뉴가 열리지 않는지 확인합니다. 모든 쌍을 촬영했습니다.

## English

If storage rejects a write, the old dialog closes and announces success. The updated dialog keeps the original journey and pasted code and explains the failure. Editing the code clears the pending overwrite. The next press asks for confirmation of the edited code.

Each run starts in a fresh browser context with the guide completed, Korean and English game text in a ko-KR browser, Seoul time, normal UI scale, reduced motion, low graphics and NPCs off. Once the game starts, the 3D background is held while the live dialog and timers run. Desktop uses clicks and touch uses taps.

Merge a code containing one Busan stamp with only the journey write denied. Restore storage and open a new dialog. Press Replace once, change the code to a Gwangju stamp and press again. Compare the edit and the next press separately. When the old dialog closes, the reference captures the resulting success notification. In a fresh dialog, focus Replace, press Escape and check that focus returns to the minimap button without opening the game menu. In this comparison the minimap remains visible as a reference. All pairs are present.

| View / 화면 | Input / 입력 | Before | After | Diff |
| --- | --- | --- | --- | --- |
| Write rejected / 저장 거부 (ko) | PC 1280 × 720 | [before](ko/quota/pc-before.png) | [after](ko/quota/pc-after.png) | [8.69%](ko/quota/pc-diff.png) |
| After editing / 코드 편집 직후 (ko) | PC 1280 × 720 | [before](ko/edited/pc-before.png) | [after](ko/edited/pc-after.png) | [2.41%](ko/edited/pc-diff.png) |
| Second press / 편집 뒤 재확인 (ko) | PC 1280 × 720 | [before](ko/changed/pc-before.png) | [after](ko/changed/pc-after.png) | [9.01%](ko/changed/pc-diff.png) |
| Escape from button / 버튼에서 Esc (ko) | PC 1280 × 720 | [before](ko/escape/pc-before.png) | [after](ko/escape/pc-after.png) | [54.06%](ko/escape/pc-diff.png) |
| Write rejected / 저장 거부 (ko) | Touch 390 × 844 | [before](ko/quota/mobile-before.png) | [after](ko/quota/mobile-after.png) | [19.81%](ko/quota/mobile-diff.png) |
| After editing / 코드 편집 직후 (ko) | Touch 390 × 844 | [before](ko/edited/mobile-before.png) | [after](ko/edited/mobile-after.png) | [5.89%](ko/edited/mobile-diff.png) |
| Second press / 편집 뒤 재확인 (ko) | Touch 390 × 844 | [before](ko/changed/mobile-before.png) | [after](ko/changed/mobile-after.png) | [20.44%](ko/changed/mobile-diff.png) |
| Escape from button / 버튼에서 Esc (ko) | Touch 390 × 844 | [before](ko/escape/mobile-before.png) | [after](ko/escape/mobile-after.png) | [48.85%](ko/escape/mobile-diff.png) |
| Write rejected / 저장 거부 (ko) | Touch 844 × 390 | [before](ko/quota/landscape-before.png) | [after](ko/quota/landscape-after.png) | [21.40%](ko/quota/landscape-diff.png) |
| After editing / 코드 편집 직후 (ko) | Touch 844 × 390 | [before](ko/edited/landscape-before.png) | [after](ko/edited/landscape-after.png) | [6.77%](ko/edited/landscape-diff.png) |
| Second press / 편집 뒤 재확인 (ko) | Touch 844 × 390 | [before](ko/changed/landscape-before.png) | [after](ko/changed/landscape-after.png) | [22.89%](ko/changed/landscape-diff.png) |
| Escape from button / 버튼에서 Esc (ko) | Touch 844 × 390 | [before](ko/escape/landscape-before.png) | [after](ko/escape/landscape-after.png) | [50.44%](ko/escape/landscape-diff.png) |
| Write rejected / 저장 거부 (en) | PC 1280 × 720 | [before](en/quota/pc-before.png) | [after](en/quota/pc-after.png) | [8.84%](en/quota/pc-diff.png) |
| After editing / 코드 편집 직후 (en) | PC 1280 × 720 | [before](en/edited/pc-before.png) | [after](en/edited/pc-after.png) | [2.66%](en/edited/pc-diff.png) |
| Second press / 편집 뒤 재확인 (en) | PC 1280 × 720 | [before](en/changed/pc-before.png) | [after](en/changed/pc-after.png) | [8.99%](en/changed/pc-diff.png) |
| Escape from button / 버튼에서 Esc (en) | PC 1280 × 720 | [before](en/escape/pc-before.png) | [after](en/escape/pc-after.png) | [53.40%](en/escape/pc-diff.png) |
| Write rejected / 저장 거부 (en) | Touch 390 × 844 | [before](en/quota/mobile-before.png) | [after](en/quota/mobile-after.png) | [20.25%](en/quota/mobile-diff.png) |
| After editing / 코드 편집 직후 (en) | Touch 390 × 844 | [before](en/edited/mobile-before.png) | [after](en/edited/mobile-after.png) | [6.59%](en/edited/mobile-diff.png) |
| Second press / 편집 뒤 재확인 (en) | Touch 390 × 844 | [before](en/changed/mobile-before.png) | [after](en/changed/mobile-after.png) | [20.38%](en/changed/mobile-diff.png) |
| Escape from button / 버튼에서 Esc (en) | Touch 390 × 844 | [before](en/escape/mobile-before.png) | [after](en/escape/mobile-after.png) | [50.18%](en/escape/mobile-diff.png) |
| Write rejected / 저장 거부 (en) | Touch 844 × 390 | [before](en/quota/landscape-before.png) | [after](en/quota/landscape-after.png) | [21.73%](en/quota/landscape-diff.png) |
| After editing / 코드 편집 직후 (en) | Touch 844 × 390 | [before](en/edited/landscape-before.png) | [after](en/edited/landscape-after.png) | [7.50%](en/edited/landscape-diff.png) |
| Second press / 편집 뒤 재확인 (en) | Touch 844 × 390 | [before](en/changed/landscape-before.png) | [after](en/changed/landscape-after.png) | [24.71%](en/changed/landscape-diff.png) |
| Escape from button / 버튼에서 Esc (en) | Touch 844 × 390 | [before](en/escape/landscape-before.png) | [after](en/escape/landscape-after.png) | [50.52%](en/escape/landscape-diff.png) |

## Reproduce / 재현

Serve both revisions on separate local ports. 두 버전을 서로 다른 로컬 포트에서 실행합니다.

```sh
npm run ui:visual -- --before http://127.0.0.1:5496/ --after http://127.0.0.1:5497/ --scenario design-principle/journey-import.mjs --out design-principle/changes/journey-import/ko
JOURNEY_LANG=en npm run ui:visual -- --before http://127.0.0.1:5496/ --after http://127.0.0.1:5497/ --scenario design-principle/journey-import.mjs --out design-principle/changes/journey-import/en
```
