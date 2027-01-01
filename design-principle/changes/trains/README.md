# 기차와 궤도 차량 / Trains and guided vehicles

`main` 1cee771a와 작업 브랜치를 같은 카메라, 같은 빛, 1100 x 620 화면으로 비교했다. 게임 밖의 단독 보기에서 그린 그림이며, 주황색은 바뀐 화소다. 치수와 세부 모양은 추정이다.

`main` 1cee771a against the work branch with the same camera, light and 1100 x 620 frame. Drawn in a standalone viewer, not in the game. Orange marks changed pixels. Dimensions and small parts are estimates.

수정 후 그림은 디테일 버전이다. 중화질 이상에서는 45 m 안에서 디테일 버전, 그 밖에서 일반 버전, 표의 거리부터 멀리 버전을 쓴다. 저화질과 저사양 모드는 일반 버전부터 쓴다. 한국 열차는 900 m 밖에서 편성 전체를 한 번에 그린다.

The After pictures show the detailed version. On medium graphics and above it is used within 45 m, then the normal version, then the far version from the distance in the table. Low graphics starts from the normal version. Past 900 m a South Korean train is drawn in one call.

Triangles per car, or per whole tram, trolleybus or cabin. Station trains include the interior.

| Vehicle | Before | Detailed | Normal | Far | Far from |
| --- | ---: | ---: | ---: | ---: | ---: |
| KTX power car | 475 | 23,697 | 12,815 | 2,562 | 160 m |
| KTX coach | 276 | 11,914 | 5,946 | 1,210 | 160 m |
| Diesel locomotive | 516 | 26,042 | 11,678 | 2,274 | 160 m |
| Mugunghwa coach | 284 | 21,536 | 9,678 | 1,748 | 160 m |
| Container wagon | 116 | 10,288 | 4,828 | 828 | 160 m |
| Tank wagon | 124 | 13,228 | 6,232 | 1,296 | 160 m |
| Commuter train, end car | 420 | 23,368 | 11,050 | 2,220 | 160 m |
| Subway train in stations | 12,965 | 17,950 | 16,321 | 5,579 | 160 m |
| KTX in stations | 7,501 | 13,617 | 11,887 | 5,835 | 160 m |
| Electric locomotive (North Korea) | 3,868 | 14,340 | 9,464 | 1,244 | 155 m |
| Coach (North Korea) | 2,628 | 10,308 | 7,988 | 472 | 155 m |
| Gondola wagon (North Korea) | 1,944 | 8,832 | 4,676 | 672 | 155 m |
| Low-floor tram | 2,356 | 9,628 | 7,156 | 1,390 | 185 m |
| Three-section tram | 2,942 | 13,758 | 10,586 | 1,310 | 185 m |
| Red tram | 1,276 | 8,388 | 6,360 | 786 | 185 m |
| Green tram | 1,250 | 8,362 | 6,334 | 778 | 185 m |
| Trolleybus (Pyongyang) | 4,483 | 6,763 | 5,759 | 801 | 136 m |
| Trolleybus (Hamhung) | 5,276 | 7,676 | 6,672 | 774 | 136 m |
| Ski gondola | 344 | 8,756 | 3,020 | 228 | 180 m |
| Chair lift | 204 | 1,506 | 1,356 | 192 | 180 m |

The nose of the KTX was compared by eye with photographs of the real train. No photograph is stored here.

![Detailed, normal and far versions side by side](three-versions.png)

| Vehicle | Before | After | Diff |
| --- | --- | --- | --- |
| KTX power car | ![](ktx-power-car-before.png) | ![](ktx-power-car-after.png) | ![](ktx-power-car-diff.png) |
| KTX coach | ![](ktx-coach-before.png) | ![](ktx-coach-after.png) | ![](ktx-coach-diff.png) |
| Diesel locomotive | ![](diesel-locomotive-before.png) | ![](diesel-locomotive-after.png) | ![](diesel-locomotive-diff.png) |
| Mugunghwa coach | ![](mugunghwa-coach-before.png) | ![](mugunghwa-coach-after.png) | ![](mugunghwa-coach-diff.png) |
| Container wagon | ![](container-wagon-before.png) | ![](container-wagon-after.png) | ![](container-wagon-diff.png) |
| Tank wagon | ![](tank-wagon-before.png) | ![](tank-wagon-after.png) | ![](tank-wagon-diff.png) |
| Commuter train | ![](commuter-train-before.png) | ![](commuter-train-after.png) | ![](commuter-train-diff.png) |
| Subway train in stations | ![](station-metro-before.png) | ![](station-metro-after.png) | ![](station-metro-diff.png) |
| KTX in stations | ![](station-ktx-before.png) | ![](station-ktx-after.png) | ![](station-ktx-diff.png) |
| Electric locomotive (North Korea) | ![](north-electric-before.png) | ![](north-electric-after.png) | ![](north-electric-diff.png) |
| Coach (North Korea) | ![](north-coach-before.png) | ![](north-coach-after.png) | ![](north-coach-diff.png) |
| Gondola wagon (North Korea) | ![](north-gondola-before.png) | ![](north-gondola-after.png) | ![](north-gondola-diff.png) |
| Low-floor tram (Pyongyang) | ![](tram-low-floor-before.png) | ![](tram-low-floor-after.png) | ![](tram-low-floor-diff.png) |
| Three-section tram (Pyongyang) | ![](tram-three-section-before.png) | ![](tram-three-section-after.png) | ![](tram-three-section-diff.png) |
| Red tram (Pyongyang) | ![](tram-red-before.png) | ![](tram-red-after.png) | ![](tram-red-diff.png) |
| Green tram (Pyongyang) | ![](tram-green-before.png) | ![](tram-green-after.png) | ![](tram-green-diff.png) |
| Trolleybus (Pyongyang) | ![](trolleybus-pyongyang-before.png) | ![](trolleybus-pyongyang-after.png) | ![](trolleybus-pyongyang-diff.png) |
| Trolleybus (Hamhung) | ![](trolleybus-hamhung-before.png) | ![](trolleybus-hamhung-after.png) | ![](trolleybus-hamhung-diff.png) |
| Ski gondola | ![](ski-gondola-before.png) | ![](ski-gondola-after.png) | ![](ski-gondola-diff.png) |
| Chair lift | ![](chair-lift-before.png) | ![](chair-lift-after.png) | ![](chair-lift-diff.png) |
