# 처리장 반입 / Unloading a full truck

Before `8202c5ffba` · After `b10150e91c` · Chrome · ko · PC 1280×720 · touch 390×844

밤 10시 6분에 같은 시작 위치에서 퀘스트 안내를 비교한다. 기준 버전에는 미화원 직업이 없어 근무 전 화면을 사용한다. 변경 버전에서는 자격을 부여하고 봉투 세 개를 집어 수거차에 싣는다. 장거리 이동은 좌표를 옮겨 단축한다. 별도의 게임 화면 두 장은 처리장에서 비우기 전후 모습이다.

Compare the quest HUD at 22:06. Main has no sanitation shift. On the branch, grant the qualification, start the shift and use the pickup and load actions three times. Move the test player and truck between stops to shorten the trip. The two gameplay captures show the same bay before and after unloading.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5204/ --after http://127.0.0.1:5203/ --scenario design-principle/changes/refuse-depot/scenario.mjs --out design-principle/changes/refuse-depot
```
