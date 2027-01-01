# 서울 풍경과 연구 결과 / Seoul views and study results

[Before a78bdbc39](https://github.com/yj-yu/koreaworld-rpg/commit/a78bdbc3965cf9cfb70651dd190ada45bfa0d18a) / [After eab48b914](https://github.com/yj-yu/koreaworld-rpg/commit/eab48b91450b5ed2ce587f06c10bc440b561a2fe) / [시나리오 / Scenario](review.mjs)

## 한국어

서울 다섯 곳을 골라 같은 시점의 낮과 밤을 비교하고, 주변을 360도로 둘러볼 수 있습니다. 전체 풍경, 비교, 360도 보기를 오갈 때 같은 장소의 구도가 유지됩니다. 오른쪽 위 링크로 현재 방향, 확대율 또는 낮과 밤의 비율을 공유합니다. 장소 이름은 게임에서 걸을 수 있는 지점으로 연결됩니다. 풍경은 게임 엔진으로 그렸으며 건물과 지형 일부는 추정입니다.

도감은 한글과 영문 이름을 함께 검색합니다. 평양, 개성, 해주는 북한 지도에서 여는 장소로 구분합니다. 시간별 그래프에서 자치구, 요일과 시간을 공유하거나 언어를 바꿔 비교할 수 있습니다.

## English

Explore five Seoul locations in 360 degrees or compare daylight with night from the same camera. Switching between views at the same location keeps the camera angle and divider position. The link button preserves the direction and zoom or the divider position. Select the location name to begin on foot in the game. The views are game renders. Some building and terrain details are estimates.

Search the atlas in Korean or English. Pyongyang, Kaesong and Haeju open on the separate northern map. The hourly chart keeps the district, day type and hour when sharing a link or changing languages.

## 비교 / Comparison

프로젝트 페이지, 광화문 안내와 PC의 게임 시작 장면은 [e8ee07d89](https://github.com/yj-yu/koreaworld-rpg/commit/e8ee07d894410176198febe411da941a38517af0)에서 촬영했습니다. 세로 휴대폰 게임 시작 장면은 위의 After에서 촬영했습니다. 두 버전은 시민의 버스 발판 높이 필드 초기화 한 줄만 다릅니다. 게임 시작 비교에서는 시민을 생성하지 않습니다.

The research page, Gwanghwamun guide and PC street starts use [e8ee07d89](https://github.com/yj-yu/koreaworld-rpg/commit/e8ee07d894410176198febe411da941a38517af0). The portrait street starts use After above. The only difference is initialization of the citizen step height. Street captures have NPC spawning disabled.

Chrome, 1 CSS px per output pixel. PC 1440 x 900, touch 390 x 844 and 844 x 390. Each research page view below includes Before, After and Diff PNGs at these three sizes.

남산 표지는 게임의 여름 오후 7시 33분 풍경입니다. 비교 장면의 두 버전은 같은 장소에 서로 다른 표지 구도를 씁니다. 동일한 화면 크기, 입력 방식, 언어와 장소로 비교했습니다. 낮과 밤, 360도는 이전 페이지에 같은 기능이 없어 같은 남산 풍경을 연 상태와 비교했습니다. 이전 페이지에는 북한 검색 결과, 그래프 공유와 언어 전환 시 선택 유지가 없어 같은 입력 후 상태를 기록했습니다. 클립보드는 시험용으로 대체했습니다. 휴대폰은 브라우저의 터치 모드로 확인했습니다.

The cover shows Namsan at a simulated 19:33 in summer. Its framing changes between versions. Each pair uses the same size, input mode, language and place. The previous page has no light divider or 360 viewer, so both use its open Namsan image as the reference. Search, sharing and language changes show the previous page's response to the same inputs where available. The clipboard is simulated and touch is emulated in Chrome.

| 화면 / View | 조건 / State |
| --- | --- |
| [남산 첫 화면 / Namsan cover](start-ko/) | 한국어 / Korean |
| [남산 첫 화면 / Namsan cover](start-en/) | 영어 / English |
| [남산의 낮과 밤 / Namsan light](lighting/) | 낮 38%, 밤 62% / 38% day, 62% night |
| [남산 360도 / Namsan panorama](around/) | 방위각 103°, 고도각 -7°, 100% / 103° heading, -7° tilt, 100% |
| [잠실 / Jamsil](jamsil/) | 첫 화면에서 이전 / Previous from the first view |
| [잠실 확대 / Jamsil viewer](viewer/) | 선택한 풍경 열기 / Open the selected view |
| [평양 / Pyongyang](pyongyang/) | 한국어로 평양 검색 / Korean search for Pyongyang |
| [광화문 / Gwanghwamun](atlas/) | 한국어 화면에서 Gwanghwamun 검색 / English query on the Korean page |
| [류경호텔 / Ryugyong Hotel](ryugyong/) | 영어 화면에서 Ryugyong 검색 / English query for Ryugyong |
| [시간별 비교 / Hourly comparison](figure/) | 종로구 주말 18시 / Jongno, weekend, 18:00 KST |
| [그래프 링크 / Chart link](share/) | 같은 시각에 링크 복사 / Copy at the same hour |
| [영어로 보기 / Switch to English](translated/) | 위 선택 후 언어 전환 / Change language after selecting an hour |

## 재현 / Reproduce

각 버전의 `public/`을 해당 포트의 `/koreaworld-rpg/`에서 정적으로 제공합니다. URL 끝에 슬래시를 포함하세요.

Serve each version of `public/` at `/koreaworld-rpg/` on its own port. Use a trailing slash on both project URLs.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5331/koreaworld-rpg/project/ --after http://127.0.0.1:5332/koreaworld-rpg/project/ --scenario design-principle/changes/project-city-lens/review.mjs --out out/project-review
```

[촬영 스크립트 / Camera settings](../../../scripts/project-scenes.mjs) / [미리보기 / Thumbnails](../../../scripts/project-previews.mjs)

## 현장에서 시작 / Street arrivals

강남역에서는 안내판 글자가 선명하게 보이도록 했습니다. 입간판과 배달 오토바이는 출구 계단과 진입로를 비웁니다.

At Gangnam, station nameplates stay legible and shop displays and parked delivery bikes stay clear of the stairs and approach.

장소 이름을 눌러 게임을 시작하면 강남역 출구, 광화문 월대나 산책로 쪽을 향합니다. 남산과 한강의 길은 게임 지도에 있는 지상 경로이고 광화문은 월대 앞입니다. 사용자가 다른 시작 지점을 고르면 링크에 담긴 방향을 적용하지 않습니다.

Choose a location name to start on the ground, facing a gate, station entrance or park path. Picking another point on the game's opening map discards the link's initial direction.

* [남산 숲길 / Namsan hillside trail](enter-namsan/), 37.5517865, 126.9884912. 193°
* [광화문 월대 앞 / Gwanghwamun Gate forecourt](enter-gwanghwamun/), 37.5754182, 126.9768116. 358°
* [강남역 11번 출구 / Gangnam Station, Exit 11](enter-gangnam/), 37.4988378, 127.0274934. 157°
* [여의도 한강공원 / Yeouido Hangang Park](enter-yeouido/), 37.5290759, 126.9314755. 155°
* [잠실 한강공원 / Jamsil Hangang Park](enter-jamsil/), 37.5231811, 127.0999102. 163°

PC 1280 x 720, 세로 터치 / portrait touch 390 x 844. Chrome, DPR 1, ko, summer, noon, NPC spawn disabled.

같은 위경도와 방향을 두 게임에 전달합니다. 이전 게임은 링크 속 방향을 무시해 189도를 봅니다. 화면에 도착한 뒤 지면과 플레이어 위치를 확인하고 게임 캔버스만 비교합니다. 교통과 나무의 흔들림은 프레임에 따라 다를 수 있습니다.

Each pair receives the same coordinates and bearing. The previous game ignores the bearing and faces 189 degrees. The scenario checks ground contact and records the game canvas on arrival. Traffic and foliage may vary between frames.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5317/ --after http://127.0.0.1:5320/ --scenario design-principle/changes/project-city-lens/arrivals.mjs --out out/arrivals
```

## 방향 검증 / Bearing check

장소마다 여섯 면의 중심과 그 사이 세 방향의 픽셀을 렌더링에 쓴 원본에서 계산해 화면과 대조합니다. 설치한 Playwright 브라우저 이름을 마지막에 넣습니다.

The check compares pixels against the source WebPs for the six face centers and three views across seams. Pass the installed browser name as the last argument.

```sh
for browser in chrome webkit firefox
do
  node design-principle/changes/project-city-lens/projection.mjs http://127.0.0.1:5320/project/ "$browser"
done
```

## 겹치지 않는 광화문 안내 / Two controls at Gwanghwamun

처음 가이드와 궁궐 투어가 함께 떠도 다음, 건너뛰기, 투어 시작을 누를 수 있습니다. 낮은 화면에서는 방향 보기와 자동 걷기를 한 줄에 둡니다. 안내를 접거나 종료할 수 있고 긴 설명과 출처는 카드 안에서 스크롤합니다.

The coach buttons stay reachable with the palace guide open or closed. On short screens, the direction and walking controls share a row. The card can be collapsed or closed. Scroll inside the card for longer notes and source links.

[처음 가이드 / Invitation](tour-invite/), [투어 첫 지점 / First stop](tour-card/), [시나리오 / Scenario](tour.mjs)

Chrome, DPR 1, ko. PC 1280 x 720, keyboard 568 x 320. Touch 390 x 844, 320 x 568, 844 x 390, 568 x 320.

게임에서 쓰는 처음 가이드와 궁궐 경로를 불러와 38m 남은 지점에서 비교합니다. 배경은 가렸고 캐릭터와 날씨는 재현하지 않았습니다. 버튼 중앙이 실제 터치를 받는지 확인하고 자동 걷기를 시작한 뒤 중단합니다.

The fixture uses the game coach, palace route and styles at a point 38 m from the first stop. The background is masked. It omits actors and weather. The scenario checks hit targets at the button centres and starts and stops automatic walking.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5317/ --after http://127.0.0.1:5320/ --scenario design-principle/changes/project-city-lens/tour.mjs --out out/tour
```
