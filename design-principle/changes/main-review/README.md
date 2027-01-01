# KO-OP UI 비교 / UI review

| 기준 / Source | 버전 / Revision |
| --- | --- |
| Before | [main, 465bae7a6](https://github.com/yj-yu/koreaworld-rpg/commit/465bae7a6db96e02305b6d33fce3b066b4978d78) |
| After | [feat/refine-menu-home-and-pc-help, 15dc4c13e](https://github.com/yj-yu/koreaworld-rpg/commit/15dc4c13ec9e4908e42d302a98625a326562f9f1) |

**54개 장면, 108쌍**　각 행에서 같은 기기의 전후 사진을 연다. 처음에는 시민증, 메뉴 홈, 레이스, 스마트폰 홈 순으로 보면 좋다.

- 최신 `origin/main`을 별도 작업 폴더에서 실행해 Before를 새로 촬영했다. After는 작업 브랜치에서 같은 순서로 촬영했다. 양쪽 모두 한국어 Chrome, PC 1280 × 720, 터치 에뮬레이션 390 × 844다. 좁은 창과 가로 폰만 640 × 720, 568 × 320이다.
- 시민증과 스폰 직후는 가산디지털단지역 근처의 정상국, 오전 11시 04분으로 맞췄다. 일반 탐색과 메뉴는 서울대입구역에서 시작했다. 레이스는 테헤란로 미드나잇 스프린트다. 일부 장면은 게임에 있는 열기 함수로 재현했다.
- 미션 제목을 누른 뒤에는 같은 입력의 결과를 비교한다. `main`에서는 미션이 그대로 보이고 작업 브랜치에서는 한 줄로 접힌다. 작은 스마트폰에서는 뉴스 앱을 다시 연 상태를 비교한다.
- 시간, 시민, 알림, 교통, 시뮬레이션 값은 실행마다 달라질 수 있다. 사회실험은 양쪽 모두 데이터 대기 상태다. 실기기, 모든 하위 단계, 온라인 전송은 비교 범위에 포함하지 않았다.

**54 views, 108 pairs**　Open the two links for the same device in each row. Start with the ID, menu home, race HUD and phone home.

- Before captures come from a separate checkout of the latest fetched `origin/main`. After captures follow the same steps on the feature branch. Both use Korean Chrome at 1280 × 720 desktop and 390 × 844 touch emulation. The narrow and landscape cases use 640 × 720 and 568 × 320.
- The opening uses the same citizen near Gasan Digital Complex Station at 11:04. Exploration and menus start near Seoul National University Station. Both races use Teheran-ro Midnight Sprint. Some views use the game's own functions to open a specific state.
- After tapping the mission title, the panel stays open on main and collapses on the branch. The small phone comparison reopens News. Both social lab screens show pending data. Clock, traffic, people, alerts and simulation values can vary. This comparison excludes physical devices, exhaustive subviews and live posting.

## 시작과 이동 / Arrival and exploration

| 화면 / View | PC | 모바일 / Touch |
| --- | --- | --- |
| 첫 소원과 시민증 / First wish and ID | [전 / Before](citizen/pc-before.png)　[후 / After](citizen/pc-after.png) | [전 / Before](citizen/mobile-before.png)　[후 / After](citizen/mobile-after.png) |
| 시민 선택 직후 / First moments | [전 / Before](story/pc-before.png)　[후 / After](story/pc-after.png) | [전 / Before](story/mobile-before.png)　[후 / After](story/mobile-after.png) |
| 일정 따라가기 / Follow | [전 / Before](follow/pc-before.png)　[후 / After](follow/pc-after.png) | [전 / Before](follow/mobile-before.png)　[후 / After](follow/mobile-after.png) |
| 역 근처 탐색 / Walking near a station | [전 / Before](explore/pc-before.png)　[후 / After](explore/pc-after.png) | [전 / Before](explore/mobile-before.png)　[후 / After](explore/mobile-after.png) |
| 사진 미션 / Photo mission | [전 / Before](mission/pc-before.png)　[후 / After](mission/pc-after.png) | [전 / Before](mission/mobile-before.png)　[후 / After](mission/mobile-after.png) |
| 미션 제목을 누른 뒤 / After tapping the mission title | [전 / Before](collapsed/pc-before.png)　[후 / After](collapsed/pc-after.png) | [전 / Before](collapsed/mobile-before.png)　[후 / After](collapsed/mobile-after.png) |

## 메뉴와 주요 화면 / Menus and panels

| 화면 / View | PC | 모바일 / Touch |
| --- | --- | --- |
| 메뉴 홈 / Home | [전 / Before](home/pc-before.png)　[후 / After](home/pc-after.png) | [전 / Before](home/mobile-before.png)　[후 / After](home/mobile-after.png) |
| 내 장소 / Saved places | [전 / Before](places/pc-before.png)　[후 / After](places/pc-after.png) | [전 / Before](places/mobile-before.png)　[후 / After](places/mobile-after.png) |
| 도움말 / Help | [전 / Before](help/pc-before.png)　[후 / After](help/pc-after.png) | [전 / Before](help/mobile-before.png)　[후 / After](help/mobile-after.png) |
| 나의 생활 / Life | [전 / Before](life/pc-before.png)　[후 / After](life/pc-after.png) | [전 / Before](life/mobile-before.png)　[후 / After](life/mobile-after.png) |
| 친구와 시민 / Friends and citizens | [전 / Before](friends/pc-before.png)　[후 / After](friends/pc-after.png) | [전 / Before](friends/mobile-before.png)　[후 / After](friends/mobile-after.png) |
| 퀘스트 / Quests | [전 / Before](quests/pc-before.png)　[후 / After](quests/pc-after.png) | [전 / Before](quests/mobile-before.png)　[후 / After](quests/mobile-after.png) |
| 장소 검색 / Search | [전 / Before](search/pc-before.png)　[후 / After](search/pc-after.png) | [전 / Before](search/mobile-before.png)　[후 / After](search/mobile-after.png) |
| 설정 / Settings | [전 / Before](settings/pc-before.png)　[후 / After](settings/pc-after.png) | [전 / Before](settings/mobile-before.png)　[후 / After](settings/mobile-after.png) |
| 지도 / Map | [전 / Before](map/pc-before.png)　[후 / After](map/pc-after.png) | [전 / Before](map/mobile-before.png)　[후 / After](map/mobile-after.png) |
| 좁은 창과 가로 폰 / Narrow and landscape | [전 / Before](home-small/pc-before.png)　[후 / After](home-small/pc-after.png) | [전 / Before](home-small/mobile-before.png)　[후 / After](home-small/mobile-after.png) |

## 이동 수단과 활동 / Transport and activities

| 화면 / View | PC | 모바일 / Touch |
| --- | --- | --- |
| 차고 / Garage | [전 / Before](garage/pc-before.png)　[후 / After](garage/pc-after.png) | [전 / Before](garage/mobile-before.png)　[후 / After](garage/mobile-after.png) |
| 스트리트 레이싱 코스 / Course selection | [전 / Before](courses/pc-before.png)　[후 / After](courses/pc-after.png) | [전 / Before](courses/mobile-before.png)　[후 / After](courses/mobile-after.png) |
| 레이스 중 / Race HUD | [전 / Before](race/pc-before.png)　[후 / After](race/pc-after.png) | [전 / Before](race/mobile-before.png)　[후 / After](race/mobile-after.png) |
| 레이스 종료 후 / Driving after a race | [전 / Before](drive/pc-before.png)　[후 / After](drive/pc-after.png) | [전 / Before](drive/mobile-before.png)　[후 / After](drive/mobile-after.png) |
| 지하철 / Subway | [전 / Before](metro/pc-before.png)　[후 / After](metro/pc-after.png) | [전 / Before](metro/mobile-before.png)　[후 / After](metro/mobile-after.png) |
| PC방 / Internet cafe | [전 / Before](store/pc-before.png)　[후 / After](store/pc-after.png) | [전 / Before](store/mobile-before.png)　[후 / After](store/mobile-after.png) |
| 사진 공유 / Photo sharing | [전 / Before](share/pc-before.png)　[후 / After](share/pc-after.png) | [전 / Before](share/mobile-before.png)　[후 / After](share/mobile-after.png) |

## 스마트폰 / Phone

| 화면 / View | PC | 모바일 / Touch |
| --- | --- | --- |
| 스마트폰 홈 / Phone home | [전 / Before](phone/pc-before.png)　[후 / After](phone/pc-after.png) | [전 / Before](phone/mobile-before.png)　[후 / After](phone/mobile-after.png) |
| 좁은 창과 가로 폰 / Narrow and landscape | [전 / Before](phone-small/pc-before.png)　[후 / After](phone-small/pc-after.png) | [전 / Before](phone-small/mobile-before.png)　[후 / After](phone-small/mobile-after.png) |
| 지도 / Map | [전 / Before](app-map/pc-before.png)　[후 / After](app-map/pc-after.png) | [전 / Before](app-map/mobile-before.png)　[후 / After](app-map/mobile-after.png) |
| 지하철 / Subway | [전 / Before](app-sub/pc-before.png)　[후 / After](app-sub/pc-after.png) | [전 / Before](app-sub/mobile-before.png)　[후 / After](app-sub/mobile-after.png) |
| 노선도 / Lines | [전 / Before](app-smap/pc-before.png)　[후 / After](app-smap/pc-after.png) | [전 / Before](app-smap/mobile-before.png)　[후 / After](app-smap/mobile-after.png) |
| 버스 / Bus | [전 / Before](app-bus/pc-before.png)　[후 / After](app-bus/pc-after.png) | [전 / Before](app-bus/mobile-before.png)　[후 / After](app-bus/mobile-after.png) |
| 따릉이 / Bike | [전 / Before](app-bike/pc-before.png)　[후 / After](app-bike/pc-after.png) | [전 / Before](app-bike/mobile-before.png)　[후 / After](app-bike/mobile-after.png) |
| 택시 / Taxi | [전 / Before](app-taxi/pc-before.png)　[후 / After](app-taxi/pc-after.png) | [전 / Before](app-taxi/mobile-before.png)　[후 / After](app-taxi/mobile-after.png) |
| 내 집 / My home | [전 / Before](app-home/pc-before.png)　[후 / After](app-home/pc-after.png) | [전 / Before](app-home/mobile-before.png)　[후 / After](app-home/mobile-after.png) |
| 배달 / Delivery | [전 / Before](app-food/pc-before.png)　[후 / After](app-food/pc-after.png) | [전 / Before](app-food/mobile-before.png)　[후 / After](app-food/mobile-after.png) |
| 알바 / Jobs | [전 / Before](app-job/pc-before.png)　[후 / After](app-job/pc-after.png) | [전 / Before](app-job/mobile-before.png)　[후 / After](app-job/mobile-after.png) |
| 음악 / Music | [전 / Before](app-music/pc-before.png)　[후 / After](app-music/pc-after.png) | [전 / Before](app-music/mobile-before.png)　[후 / After](app-music/mobile-after.png) |
| 날씨 / Weather | [전 / Before](app-wx/pc-before.png)　[후 / After](app-wx/pc-after.png) | [전 / Before](app-wx/mobile-before.png)　[후 / After](app-wx/mobile-after.png) |
| 생활 / Life | [전 / Before](app-life/pc-before.png)　[후 / After](app-life/pc-after.png) | [전 / Before](app-life/mobile-before.png)　[후 / After](app-life/mobile-after.png) |
| 심리검사 / Questionnaire | [전 / Before](app-psy/pc-before.png)　[후 / After](app-psy/pc-after.png) | [전 / Before](app-psy/mobile-before.png)　[후 / After](app-psy/mobile-after.png) |
| 설정 / Settings | [전 / Before](app-set/pc-before.png)　[후 / After](app-set/pc-after.png) | [전 / Before](app-set/mobile-before.png)　[후 / After](app-set/mobile-after.png) |
| AI 시민 / Citizens | [전 / Before](app-citizens/pc-before.png)　[후 / After](app-citizens/pc-after.png) | [전 / Before](app-citizens/mobile-before.png)　[후 / After](app-citizens/mobile-after.png) |
| 메시지 / Messages | [전 / Before](app-msg/pc-before.png)　[후 / After](app-msg/pc-after.png) | [전 / Before](app-msg/mobile-before.png)　[후 / After](app-msg/mobile-after.png) |
| 피드 / Feed | [전 / Before](app-feed/pc-before.png)　[후 / After](app-feed/pc-after.png) | [전 / Before](app-feed/mobile-before.png)　[후 / After](app-feed/mobile-after.png) |
| 카메라 / Camera | [전 / Before](app-cam/pc-before.png)　[후 / After](app-cam/pc-after.png) | [전 / Before](app-cam/mobile-before.png)　[후 / After](app-cam/mobile-after.png) |
| 지갑 / Wallet | [전 / Before](app-pay/pc-before.png)　[후 / After](app-pay/pc-after.png) | [전 / Before](app-pay/mobile-before.png)　[후 / After](app-pay/mobile-after.png) |
| 뉴스 / News | [전 / Before](app-news/pc-before.png)　[후 / After](app-news/pc-after.png) | [전 / Before](app-news/mobile-before.png)　[후 / After](app-news/mobile-after.png) |
| 업적 / Achievements | [전 / Before](app-ach/pc-before.png)　[후 / After](app-ach/pc-after.png) | [전 / Before](app-ach/mobile-before.png)　[후 / After](app-ach/mobile-after.png) |
| 우주 / Space | [전 / Before](app-space/pc-before.png)　[후 / After](app-space/pc-after.png) | [전 / Before](app-space/mobile-before.png)　[후 / After](app-space/mobile-after.png) |
| 시뮬레이션 / Simulations | [전 / Before](app-sims/pc-before.png)　[후 / After](app-sims/pc-after.png) | [전 / Before](app-sims/mobile-before.png)　[후 / After](app-sims/mobile-after.png) |
| 시정 / Government | [전 / Before](app-gov/pc-before.png)　[후 / After](app-gov/pc-after.png) | [전 / Before](app-gov/mobile-before.png)　[후 / After](app-gov/mobile-after.png) |
| 경제 / Economy | [전 / Before](app-econ/pc-before.png)　[후 / After](app-econ/pc-after.png) | [전 / Before](app-econ/mobile-before.png)　[후 / After](app-econ/mobile-after.png) |
| 인구 / Population | [전 / Before](app-pop/pc-before.png)　[후 / After](app-pop/pc-after.png) | [전 / Before](app-pop/mobile-before.png)　[후 / After](app-pop/mobile-after.png) |
| 사회실험 / Social lab | [전 / Before](app-social/pc-before.png)　[후 / After](app-social/pc-after.png) | [전 / Before](app-social/mobile-before.png)　[후 / After](app-social/mobile-after.png) |
| 만약에 / What if | [전 / Before](app-whatif/pc-before.png)　[후 / After](app-whatif/pc-after.png) | [전 / Before](app-whatif/mobile-before.png)　[후 / After](app-whatif/mobile-after.png) |
| 트윈 / Digital twin | [전 / Before](app-twin/pc-before.png)　[후 / After](app-twin/pc-after.png) | [전 / Before](app-twin/mobile-before.png)　[후 / After](app-twin/mobile-after.png) |
