# Dokdo Lighthouse, Dongdo / 독도 동도 등대

## Reference views / 참고 사진

The [Pohang maritime office](https://pohang.mof.go.kr/ko/page.do?menuIdx=2931) identifies the station at 63 Dokdoisabu-gil. Its [path view](https://pohang.mof.go.kr/ko/office/pohang/resources/images/sub/05/01/04/img_con_02_06.jpg) shows the tower projecting from the end of the station. The [navigation institute booklet, page 32](https://katon.or.kr/resources/document/2018_lighthouses_16.pdf#page=32) shows two dark triangular profiles above the long wall from offshore. Its smaller end view separates the two stacked tower windows from the intermediate window on the left. The gallery widens below an open guard and a narrower glazed lantern with a rounded cap. Capture dates are unavailable. The photographs were consulted visually only.

[포항지방해양수산청](https://pohang.mof.go.kr/ko/page.do?menuIdx=2931)의 진입로 사진에서 관리동 끝으로 돌출된 등탑을 확인했다. 한국항로표지기술원 자료 32쪽 바다 방향 사진에는 긴 벽 위로 삼각형 두 개가 보인다. 작은 정면 사진에서는 등탑 창 두 개와 왼쪽 벽의 중간 창, 바깥으로 넓어지는 발코니와 난간, 그 안쪽의 좁은 등롱과 둥근 지붕을 확인했다. 촬영일은 확인되지 않았다. 사진은 눈으로만 대조했다.

## Scale and limits / 크기와 한계

The [institute](https://katon.or.kr/page/37) gives 15 m for the white round concrete tower. The booklet's 104 m above mean sea level describes the light elevation. The model assigns 15 m to the vent tip. All other dimensions are estimates, including the 3.38 m shaft, 5.00 m gallery and 8.20 by 11.70 m station walls. The overall X/Y/Z bounds are 10.70 by 15 by 14.69 m. The opposite wall repeats the visible windows provisionally. The rear, entrance steps, roof frames and rail spacing need closer views. The foreground terrace, separate masts and cliff are outside the model.

백색 원형 콘크리트 등탑의 공표 높이는 15 m다. 평균 해면 기준 등화 높이는 104 m다. 모형은 환기구 끝까지 15 m로 두었다. 등탑 지름 3.38 m, 발코니 지름 5.00 m, 관리동 벽체 8.20 x 11.70 m는 추정값이다. 반대편 창은 보이는 쪽을 따라 배치했다. 뒷면과 계단, 지붕틀, 난간 간격은 추가 확인이 필요하다. 앞쪽 테라스, 별도 철탑과 절벽은 제외했다.

The office position 37°14.61′ N, 131°54.55′ E converts to [131.909167, 37.2435]. Its precision cannot resolve the tower axis. Keep unplaced until the center, bearing, grade and present configuration are confirmed. Local +Z faces the end view, +Y is up and the tower base is at zero.

공표 좌표를 경도, 위도 순으로 환산한 [131.909167, 37.2435]는 임시 위치다. 등탑 중심과 방위, 지면 높이, 현재 외형을 검증할 때까지 배치하지 않는다. 정면은 +Z, 위는 +Y이며 등탑 밑면 중심이 원점이다.

## Export checks / 내보내기 검증

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_ulleung_dokdo_lighthouse.py -- --review-only` to check the existing GLB. The [oblique](ulleung-dokdo-lighthouse-approach.jpg) retains both ridges and the projecting tower. The [end](ulleung-dokdo-lighthouse-end.jpg) shows the staggered openings and recessed entrance. The [gallery](ulleung-dokdo-lighthouse-gallery.jpg) shows daylight between the rails. Rays sample five profile heights, two window reveals, three points across the doorway, four hoops and gaps, and both ridges with the valley between. The exact number of rails is estimated.

다시 불러온 파일에서 사선으로 두 지붕선과 돌출 등탑을, 정면에서 엇갈린 창과 안쪽으로 들어간 출입구를 확인했다. 확대 화면과 광선 검사로 난간 사이의 빈 공간과 등탑 단면, 창 깊이, 출입구, 지붕 두 곳과 그 사이의 낮은 부분을 확인했다. 난간 가로대 수는 추정이다.

## Next revision / 다음 수정

Review the unplaced [Hanam Dongsa five-story pagoda](hanam-dongsa-five-story-pagoda.md). The [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0005295) describes an exposed core at the damaged south pedestal. Obtain current south and oblique views to establish the break before editing the closed face. Preserve 594,588 bytes, 10,284 triangles, one draw call and zero textures as ceilings.

다음은 미배치 상태인 하남 동사지 오층석탑이다. 한국민족문화대백과사전이 기록한 남쪽 기단의 파손과 드러난 찰주석을 최근 남측 정면과 사선 사진으로 확인한 뒤 수정한다. 기존 파일 크기와 삼각형 수, 드로 콜, 텍스처 한도를 유지한다.
