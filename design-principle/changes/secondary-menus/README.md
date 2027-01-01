# KO-OP 게임 메뉴 / In-game menus

한국어 Chrome에서 PC 1280 × 720, 터치 에뮬레이션 390 × 844로 촬영했습니다. 메뉴 41종, 전후 81쌍입니다. 더보기는 PC 전용입니다. 타이틀, 시민 선택과 스마트폰은 범위에서 제외했습니다.

Chrome in Korean at 1280 × 720 and 390 × 844 with touch emulation. The 41 views include 81 before and after pairs. More is desktop only. The title, citizen selection and phone are unchanged.

- 차고는 모델을 돌려 보고 확정합니다. 레이싱은 거리, 시간대, 난이도와 기록을 비교합니다. 유료 메뉴는 결제 전에 선택을 확인합니다.
- The garage previews models before selection. Race details show distance, time of day, difficulty and records. Purchases require confirmation.
- 사진 공유는 대상과 후기, 오픈소스 참여는 입력과 JSON을 함께 보여 줍니다. 우주 비행은 발사 시야, 카운트다운과 천체 선택을 다듬었습니다.
- Photo sharing shows destinations and review controls. Contributions show the form and JSON. Space flight reframes the launch and updates countdown and navigation controls.

## 비교 조건 / Capture notes

기준 커밋은 `bb56faae0`입니다. 항공기는 기존 통합 차고와 비교합니다. 캐릭터, 하늘, 상점 영업 상태, 위치, 선택값과 촬영 시점은 다를 수 있습니다. 함께하기와 채팅은 로컬 접속 데이터를 사용했습니다. 기존 채팅은 열어도 입력창이 숨겨져 있습니다. 외부 게시나 실제 서버 전송은 하지 않았습니다.

The baseline is `bb56faae0`. Aircraft previously shared the garage list. Characters, sky, opening hours, location, selection and capture timing can vary. Online and chat use simulated local connection data. The original chat input remained hidden on open. No posts or messages were sent.

| 화면 / View | PC | 모바일 / Mobile |
| --- | --- | --- |
| 차고 | [이전 / Before](garage/pc-before.png) [이후 / After](garage/pc-after.png) | [이전 / Before](garage/mobile-before.png) [이후 / After](garage/mobile-after.png) |
| 항공기 | [이전 / Before](air/pc-before.png) [이후 / After](air/pc-after.png) | [이전 / Before](air/mobile-before.png) [이후 / After](air/mobile-after.png) |
| 스트리트 레이싱 | [이전 / Before](race/pc-before.png) [이후 / After](race/pc-after.png) | [이전 / Before](race/mobile-before.png) [이후 / After](race/mobile-after.png) |
| 지하철 노선도 | [이전 / Before](rail/pc-before.png) [이후 / After](rail/pc-after.png) | [이전 / Before](rail/mobile-before.png) [이후 / After](rail/mobile-after.png) |
| 아바타 꾸미기 | [이전 / Before](closet/pc-before.png) [이후 / After](closet/pc-after.png) | [이전 / Before](closet/mobile-before.png) [이후 / After](closet/mobile-after.png) |
| 사진 모드 | [이전 / Before](photo/pc-before.png) [이후 / After](photo/pc-after.png) | [이전 / Before](photo/mobile-before.png) [이후 / After](photo/mobile-after.png) |
| 사진 공유 | [이전 / Before](share/pc-before.png) [이후 / After](share/pc-after.png) | [이전 / Before](share/mobile-before.png) [이후 / After](share/mobile-after.png) |
| 편의점 | [이전 / Before](shop-conv/pc-before.png) [이후 / After](shop-conv/pc-after.png) | [이전 / Before](shop-conv/mobile-before.png) [이후 / After](shop-conv/mobile-after.png) |
| 카페 | [이전 / Before](shop-meal/pc-before.png) [이후 / After](shop-meal/pc-after.png) | [이전 / Before](shop-meal/mobile-before.png) [이후 / After](shop-meal/mobile-after.png) |
| 노래방 | [이전 / Before](shop-kara/pc-before.png) [이후 / After](shop-kara/pc-after.png) | [이전 / Before](shop-kara/mobile-before.png) [이후 / After](shop-kara/mobile-after.png) |
| 주유소 | [이전 / Before](shop-fuel/pc-before.png) [이후 / After](shop-fuel/pc-after.png) | [이전 / Before](shop-fuel/mobile-before.png) [이후 / After](shop-fuel/mobile-after.png) |
| 택시 | [이전 / Before](shop-taxi/pc-before.png) [이후 / After](shop-taxi/pc-after.png) | [이전 / Before](shop-taxi/mobile-before.png) [이후 / After](shop-taxi/mobile-after.png) |
| 버스 정류장 | [이전 / Before](shop-bus/pc-before.png) [이후 / After](shop-bus/pc-after.png) | [이전 / Before](shop-bus/mobile-before.png) [이후 / After](shop-bus/mobile-after.png) |
| 서울대입구역 | [이전 / Before](shop-subway/pc-before.png) [이후 / After](shop-subway/pc-after.png) | [이전 / Before](shop-subway/mobile-before.png) [이후 / After](shop-subway/mobile-after.png) |
| 즉석 라면 | [이전 / Before](shop-ramen/pc-before.png) [이후 / After](shop-ramen/pc-after.png) | [이전 / Before](shop-ramen/mobile-before.png) [이후 / After](shop-ramen/mobile-after.png) |
| 온수기와 전자레인지 | [이전 / Before](shop-water/pc-before.png) [이후 / After](shop-water/pc-after.png) | [이전 / Before](shop-water/mobile-before.png) [이후 / After](shop-water/mobile-after.png) |
| 은행 | [이전 / Before](shop-bank/pc-before.png) [이후 / After](shop-bank/pc-after.png) | [이전 / Before](shop-bank/mobile-before.png) [이후 / After](shop-bank/mobile-after.png) |
| ATM | [이전 / Before](shop-atm/pc-before.png) [이후 / After](shop-atm/pc-after.png) | [이전 / Before](shop-atm/mobile-before.png) [이후 / After](shop-atm/mobile-after.png) |
| 공인중개사 | [이전 / Before](shop-realty/pc-before.png) [이후 / After](shop-realty/pc-after.png) | [이전 / Before](shop-realty/mobile-before.png) [이후 / After](shop-realty/mobile-after.png) |
| 공중전화 | [이전 / Before](shop-phone/pc-before.png) [이후 / After](shop-phone/pc-after.png) | [이전 / Before](shop-phone/mobile-before.png) [이후 / After](shop-phone/mobile-after.png) |
| 우리 집 현관 | [이전 / Before](shop-furniture/pc-before.png) [이후 / After](shop-furniture/pc-after.png) | [이전 / Before](shop-furniture/mobile-before.png) [이후 / After](shop-furniture/mobile-after.png) |
| 나의 성격 리포트 | [이전 / Before](profile/pc-before.png) [이후 / After](profile/pc-after.png) | [이전 / Before](profile/mobile-before.png) [이후 / After](profile/mobile-after.png) |
| 시민 상황판 | [이전 / Before](board/pc-before.png) [이후 / After](board/pc-after.png) | [이전 / Before](board/mobile-before.png) [이후 / After](board/mobile-after.png) |
| 시정과 국정 | [이전 / Before](gov0/pc-before.png) [이후 / After](gov0/pc-after.png) | [이전 / Before](gov0/mobile-before.png) [이후 / After](gov0/mobile-after.png) |
| 인구 시뮬레이션 | [이전 / Before](pop0/pc-before.png) [이후 / After](pop0/pc-after.png) | [이전 / Before](pop0/mobile-before.png) [이후 / After](pop0/mobile-after.png) |
| 사회문제 실험실 | [이전 / Before](social0/pc-before.png) [이후 / After](social0/pc-after.png) | [이전 / Before](social0/mobile-before.png) [이후 / After](social0/mobile-after.png) |
| 만약에 타임머신 | [이전 / Before](whatif0/pc-before.png) [이후 / After](whatif0/pc-after.png) | [이전 / Before](whatif0/mobile-before.png) [이후 / After](whatif0/mobile-after.png) |
| 디지털 트윈 | [이전 / Before](twin0/pc-before.png) [이후 / After](twin0/pc-after.png) | [이전 / Before](twin0/mobile-before.png) [이후 / After](twin0/mobile-after.png) |
| 목적지 | [이전 / Before](place/pc-before.png) [이후 / After](place/pc-after.png) | [이전 / Before](place/mobile-before.png) [이후 / After](place/mobile-after.png) |
| 지역 이동 | [이전 / Before](cross/pc-before.png) [이후 / After](cross/pc-after.png) | [이전 / Before](cross/mobile-before.png) [이후 / After](cross/mobile-after.png) |
| 지구로 귀환 | [이전 / Before](return/pc-before.png) [이후 / After](return/pc-after.png) | [이전 / Before](return/mobile-before.png) [이후 / After](return/mobile-after.png) |
| 여정 코드 | [이전 / Before](import/pc-before.png) [이후 / After](import/pc-after.png) | [이전 / Before](import/mobile-before.png) [이후 / After](import/mobile-after.png) |
| 내 장소 | [이전 / Before](saved/pc-before.png) [이후 / After](saved/pc-after.png) | [이전 / Before](saved/mobile-before.png) [이후 / After](saved/mobile-after.png) |
| 더보기 | [이전 / Before](more/pc-before.png) [이후 / After](more/pc-after.png) | PC only |
| 오픈소스 참여 | [이전 / Before](oss/pc-before.png) [이후 / After](oss/pc-after.png) | [이전 / Before](oss/mobile-before.png) [이후 / After](oss/mobile-after.png) |
| 참여 목록 | [이전 / Before](osslist/pc-before.png) [이후 / After](osslist/pc-after.png) | [이전 / Before](osslist/mobile-before.png) [이후 / After](osslist/mobile-after.png) |
| 태양계 비행 | [이전 / Before](solar/pc-before.png) [이후 / After](solar/pc-after.png) | [이전 / Before](solar/mobile-before.png) [이후 / After](solar/mobile-after.png) |
| 나로호 발사 | [이전 / Before](launch/pc-before.png) [이후 / After](launch/pc-after.png) | [이전 / Before](launch/mobile-before.png) [이후 / After](launch/mobile-after.png) |
| 윷놀이 | [이전 / Before](yut/pc-before.png) [이후 / After](yut/pc-after.png) | [이전 / Before](yut/mobile-before.png) [이후 / After](yut/mobile-after.png) |
| 함께하기 | [이전 / Before](online/pc-before.png) [이후 / After](online/pc-after.png) | [이전 / Before](online/mobile-before.png) [이후 / After](online/mobile-after.png) |
| 채널 대화 | [이전 / Before](chat/pc-before.png) [이후 / After](chat/pc-after.png) | [이전 / Before](chat/mobile-before.png) [이후 / After](chat/mobile-after.png) |
