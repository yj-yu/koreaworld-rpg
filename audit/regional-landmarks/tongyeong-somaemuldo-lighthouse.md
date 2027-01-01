# Somaemuldo Lighthouse, Tongyeong / 통영 소매물도등대

## Location and scale / 위치와 크기

The [Masan maritime office](https://masan.mof.go.kr/ko/page.do?menuIdx=2400) identifies the light at 246 Somaemuldo-gil on Deungdaeseom. The [light record](https://typhoon-air.tistory.com/1124) gives 34°37′10.7″ N, 128°32′52.7″ E. The resulting provisional [128.547972, 34.619639] agrees within rounding with [KR-2172](https://plusbeauxjours.com/lighthouse-night/light/KR-2172/). The existing shared white lighthouse proxy at [128.54809, 34.61977] lies roughly 18 m northeast. This dedicated GLB remains unplaced. Survey the center, grade, access and bearing before replacing the proxy. Its scale, yaw and collision boxes have not been transferred. The base center is Y=0 and the portholes face local +Z.

The maritime office and the sign beside the station in the [8 May 2021 walk](https://www.100mountain.co.kr/2026/02/tongyeong-somaemuldo.html) give 13 m above ground. The [Academy](https://encykorea.aks.ac.kr/Article/E0069815) describes a round white concrete tower and gives 16 m. The model provisionally takes 13 m to the top of the finial. The measurement endpoint and discrepancy remain unresolved. The shaft diameters of 2.124 and 1.74 m, lower and upper gallery diameters of 4.96 and 3.96 m and all smaller dimensions are visual estimates.

마산지방해양수산청과 2021년 5월 8일 촬영한 관리소 안내판은 지상 높이를 13 m로 기록한다. 한국민족문화대백과사전에는 16 m로 나온다. 높이 기준점이 불분명해 꼭대기까지 13 m로 가정했다. 몸체와 난간 지름 등 세부 치수는 추정이다. 임시 경위도 [128.547972, 34.619639]는 기존 공용 모델 위치에서 남서쪽으로 약 18 m 떨어져 있다. 바닥 중심은 Y=0, 원형 창은 로컬 +Z 방향이다. 기초 중심, 지면 높이, 출입로와 방위를 확인할 때까지 새 모델은 배치하지 않는다.

## Visual and geometry checks / 외형과 형상 검증

- [Island elevation](tongyeong-somaemuldo-lighthouse-island.jpg). The [office overview published 2 January 2024](https://masan.mof.go.kr/ko/board.do?bbsIdx=101866&menuIdx=2311), attachment [전경11](https://masan.mof.go.kr/boardFileDown.do?file_idx=108241), shows the broad lower platform, narrowing shaft, smaller upper gallery and red domed lantern. The two ledges below the upper gallery widen in sequence. Capture date unknown.
- [Trail](tongyeong-somaemuldo-lighthouse-trail.jpg) and [upper detail](tongyeong-somaemuldo-lighthouse-crown.jpg). In DSC05377 in the May 2021 walk, three dark circular recesses rise in a single line to the paired collars. The approach render shows all three after moving the camera back to clear the lower rail. Flat soffit normals retain the sharp gallery edges. A 0.416 m opening and 0.139 m setback approximate the shadows. The underside, rear, railing divisions, glazing bars and vent are simplified. The obscured entrance, terrain, paths, station and operating light are omitted.
- The generator imports Biyangdo mesh helpers and reopens the watermarked export in Blender. Eight horizontal rays test the lower platform, shaft taper, both collars, upper platform, lantern sill and dome lip. Paired rays 0.16 and 0.22 m from each window center test all four edges. The three Cycles cameras approximate the views. The GLB measures 4.96 x 13 x 4.96 m, 655,220 bytes, 20,651 triangles, four draws and zero images.

2024년 1월 2일 공개된 전경 사진에서 넓은 아래 발코니, 위로 좁아지는 등탑, 좁은 위 발코니와 붉은 지붕을 대조했다. 2021년 탐방 사진에서 세로로 늘어선 둥근 창 세 곳과 상부의 두 단 받침을 확인했다. 창 지름 0.416 m와 유리 후퇴 깊이 0.139 m는 추정이다. 다시 불러온 파일에서 단면 여덟 곳과 창 가장자리 열두 곳을 광선으로 검사했다. 뒷면과 난간, 환기구는 단순화했고 가려진 출입구, 주변 시설과 점등은 제외했다.

## Next revision / 다음 수정

Check [Jeju Chagwido Jukdo Light](jeju-chagwido-lighthouse.md). The ten parapet sectors are estimated. Compare the staggered slots in the [July 2024 front](https://v.daum.net/v/8bplQDsd4F) and [July 2020 oblique](https://v.daum.net/v/20200711080126356) against a reverse view before changing their count. Keep the 482,880 byte, 11,042 triangle and three draw limits.

다음은 제주 차귀도 죽도등대다. 정면과 사선 사진을 뒷면 사진과 대조해 엇갈린 난간 구멍이 열 구간으로 반복되는지 확인한다. 현재 용량과 삼각형 수, 드로 콜 한도를 유지한다.
