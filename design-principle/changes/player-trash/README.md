# 쓰레기봉투 배출 / Household rubbish

Before `30fb5475e6` · After `415eeb579b` · Chrome · ko · PC 1280×720 · touch 390×844

두 버전에서 같은 테스트 집의 현관 메뉴를 열고, 외출 후 같은 보도로 이동해 상호작용 안내를 비교한다. 기존 버전에서는 일반 외출을 선택한다.

The scenario opens the same home menu and places the player on the same sidewalk after leaving home. Choose a normal exit on main and take a bag on the branch. The comparison isolates the menu and nearby action from the moving street.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5204/ --after http://127.0.0.1:5203/ --scenario design-principle/changes/player-trash/scenario.mjs --out design-principle/changes/player-trash
```
