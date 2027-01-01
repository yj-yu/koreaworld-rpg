# 종각역에서 지하철 타기 / Boarding at Jonggak

[기준 코드](https://github.com/yj-yu/koreaworld-rpg/commit/ed38174871a04e7fd7f2c7cf2061c3ea44ddd411)와 [지하철 변경 코드](https://github.com/yj-yu/koreaworld-rpg/commit/430c6975f29ae6c0772207e7b540d31cf0376a51)를 각각 빌드해 비교했습니다. 두 화면 모두 서울 종각역, 한국어, 여름 정오, 최저 화질, 기기 배율 1입니다. PC는 1280 × 720, 터치 기기는 390 × 844입니다. 화면의 차이를 확인할 수 있도록 게임 배경과 다른 조작부를 가렸습니다.

- [입구](entrance)에서 기존 승차 버튼과 계단 진입 후 나타나는 요금 안내를 비교합니다. 기준 버전에는 걸어 들어가는 계단과 개찰구가 없어 두 화면은 진입 과정의 서로 다른 시점입니다.
- [노선도](map)에서 역을 확인하고, [휴대폰](phone)에서 열차 방향과 남은 시간을 봅니다. 출발 시각과 대기 시간은 촬영 시점에 따라 달라집니다.
- 각 폴더의 before, after, diff는 순서대로 기준 화면, 변경 화면, 픽셀 차이입니다. 아래 GIF는 실제 플레이에서 대기와 반복되는 이동을 줄이고 일부 구간을 빨리 재생한 영상입니다.

The [baseline](https://github.com/yj-yu/koreaworld-rpg/commit/ed38174871a04e7fd7f2c7cf2061c3ea44ddd411) and [subway build](https://github.com/yj-yu/koreaworld-rpg/commit/430c6975f29ae6c0772207e7b540d31cf0376a51) use Jonggak, Korean, summer noon, low graphics and device scale 1. Desktop uses 1280 × 720 and touch uses 390 × 844. The comparison tool masks the world and unrelated controls.

- [Entrance](entrance) pairs the original boarding action with the fare notice on the stairs. These are consecutive interaction points because the baseline has no walkable station interior.
- [Map](map) and [phone](phone) compare the route map and departures at the same station. Departure times and countdowns depend on capture time.
- Each folder contains before, after and pixel difference images. The gameplay clips omit waits and speed up parts of the walk and ride.

[계단과 개찰구 / Stairs and gates](entry.gif) | [열차 탑승 / Boarding](train.gif) | [환승 / Transfer](transfer.gif) | [인천 환승 / Incheon transfer](incheon.gif)

## 공용 대합실과 복선 / Common hall and paired tracks

- 종각역의 [출구 통로](concourse.jpg)와 [개찰구](fare-bank.jpg)는 같은 대합실입니다. [상대식 승강장](side-platforms.jpg)에서는 두 선로 건너편에 반대 방향 열차가 보입니다. [터널 주행](paired-tracks.jpg) 화면에는 종로3가역을 출발해 다가오는 열차가 보입니다.
- 서울대입구역의 [섬식 승강장](island-platform.jpg)은 중앙 계단 옆으로 걸어서 반대편 열차를 탈 수 있습니다.
- [한강철교](hangang.gif)와 [용인 에버라인](everline.gif)은 외부와 운전실 시점을 이어 붙인 영상입니다. 외부는 고정 카메라로 느리게 재생하고, 복선 주행은 탑승 후 게임 속도로 촬영했습니다.

The stills show Jonggak's public hall, fare bank, side platforms and opposing train, plus Seoul National University Station's island platform. Both GIFs combine a slowed exterior shot and a separate cab ride at game speed. The local recording harness controlled the service clock. The entrance and transfer clips include the common hall and paired tracks.

[건대입구 6번 출구에서 7호선으로 / Konkuk University exit 6 to Line 7](konkuk-transfer.gif) | [공용 대합실 / Common hall](concourse-walk.gif) | [종각역 / Jonggak](side-crossing.gif) | [서울대입구역 / Seoul National University](island-crossing.gif)

건대입구역 6번 출구에서 지상 대합실로 올라가 개찰구 한 곳을 지나 7호선으로 내려갑니다. 촬영 중 열차 시계를 제어했고 일부 구간은 빠르게 재생했습니다. 인천 도시 퀴즈와 지역 안내 배너는 촬영 화면에서 가렸습니다.

At Konkuk University, the walk climbs from exit 6, passes one fare gate and descends to Line 7. The recording uses a controlled train clock and speeds up some sections. The city quiz and regional banners were hidden for filming.
