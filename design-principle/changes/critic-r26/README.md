# 크리틱 26차 비교 / Critic round 26 comparison

`npm run ui:visual -- --scenario design-principle/critic-r26.mjs`, Before = `origin/main` a78bdbc39, After = 이 브랜치(this branch). 두 빌드 모두 로컬 `vite preview`, SwiftShader, 영어 화면(`?lang=en&lowspec=1&touch=1`), 같은 검토 시민(`prepareCitizen`), 같은 난수 순서, 움직임 줄이기. 가로 폰 844x340(sland), 세로 폰 390x664(sport), 터치, 배율 1.

| 화면 / View | 바뀐 점 / Change |
|---|---|
| `start` (sland) | 시작 단추가 왼쪽 칸 아래에 붙어 '마음 힘든 사람', '전국', '내 이름으로' 칩을 덮던 것을 지도 칸 아래 고정 자리로 옮겼다. 지도는 그만큼 작아지고 남한, 북한 단추는 한 줄. 칩 셋 모두 스크롤 0과 맨 아래에서 elementFromPoint가 자기 자신. '새 사람 선택'(이어하기 때)과 GPS는 왼쪽 칸 맨 아래(한 번 스크롤). / The start button no longer sticks over the filter chips; it sits in a fixed spot under the map column. The map shrinks to make room and the South/North toggle stays on one line. All three chips are their own hit at scroll 0 and at the bottom. 'Pick someone new' (when continuing) and GPS stay at the bottom of the left column (one scroll). |
| `start` (sport) | 배치는 그대로다. 차이는 뽑힌 첫 후보(시민 묶음 9개를 신정동 영어 이름으로 다시 만든 탓)와 그 소개 줄뿐. / Layout unchanged; the difference is the first drawn candidate and its card (nine deck files were rebuilt for the Sinjeong-dong English name). |
| `walk`, `walk-use` (sland, sport) | 밖에서 걸을 때(근처 행동 모드) 숨겨졌던 차 단추가 다시 보인다. 가로는 날기 오른쪽 위, 세로는 날기 왼쪽. 근처 행동 줄('Go into my home')이 떠 있어도 겹치지 않는다. / The car button hidden in nearby mode is back: top right of Fly in landscape, left of Fly in portrait, clear of the nearby action row. |

- 배경은 검토용 무늬로 지웠고, 시각과 위치판 글자는 실행마다 조금 다를 수 있다. / The world is masked; the clock and place line can differ slightly between runs.
- 겹침: `node scripts/ui-overlap-check.mjs --vp sport,sland` 0건. 이 검사는 이제 근처 행동 모드가 켜진 뒤 근처 행동 줄을 띄운 상태(`car-call+use`)에서 차 단추가 44px 이상, 맨 위인지 보고, 한 번 눌러 운전까지 잰다 (세로 4.1초, 가로 7.0초, SwiftShader에서 차 모듈을 처음 받는 시간 포함). / Overlaps: 0 on sport and sland; the check now waits for nearby mode, shows a nearby action row (`car-call+use`), requires a car button of at least 44 px on top, and times one tap to driving (4.1 s portrait, 7.0 s landscape on SwiftShader including the first vehicle module download).
- 비교하지 못한 것: 1280x720, 1440x900 시작 화면은 탐침으로만 쟀다 (1440x900은 큰 제목이 한 줄이 되어 시작 단추가 칸 안에 든다). / Not compared here: the 1280x720 and 1440x900 start screens were measured by probe only (at 1440x900 the title now fits on one line and the start button is inside the panel).
