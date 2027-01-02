# 제설 작업자 / Snow removal worker

Before `9e8167352c`, after `fedeee349b`. Chrome, 한국어, 13시, 눈, PC 1280×720, 터치 390×844.

택시 6건을 마친 상태에서 일감 창을 열고, 자격을 얻은 뒤 휴대전화의 알바 목록을 확인한다. 이전 버전은 같은 위치의 환경미화원을 선택한다. 새 버전은 제설차에 탄 상태와 정차해 눈삽을 든 상태를 각각 비교한다. 이전 버전에는 제설 근무가 없어 이 두 화면은 빈 배경이다. 배경과 다른 조작은 가리고 해당 화면만 캡처한다.

Open the jobs menu after six taxi fares. Check the phone list with the qualification unlocked. The baseline selects the sanitation worker in the corresponding slot. Compare the plow controls while parked and the shovel controls after stepping out. The baseline has no snow shift, so those two panels start blank. Each comparison isolates the relevant UI from the moving street.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://localhost:5277/ --after http://localhost:5278/ --scenario design-principle/changes/snow-job/scenario.mjs --out design-principle/changes/snow-job
```
