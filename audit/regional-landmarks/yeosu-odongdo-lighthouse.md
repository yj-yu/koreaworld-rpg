# Odongdo Lighthouse, Yeosu / 여수 오동도등대

## Site and scale / 위치와 크기

The [Yeosu maritime office](https://yeosu.mof.go.kr/ko/page.do?menuIdx=3956) describes the August 2002 replacement on the summit, a white octagonal reinforced concrete tower with an external observation lift. Its reported height is 27 m. The [Korea Tourism Organization](https://access.visitkorea.or.kr/ms/detail.do?cotId=8e080ef7-9033-445e-b3e0-bf615e313751) also gives 27 m. The [older city history, p. 78](https://yeosu.go.kr/contents/56/topic_2_1.pdf#page=78) gives 25 m. No survey establishes the height datum. The model uses 27 m to the finial.

[City record 625](https://www.yeosu.go.kr/tour/travel/info_each_area?idx=625&mode=view) places the attraction at 127.767605 E, 34.744559 N. The office gives 127°46.2′ E, 34°44.5′ N, about 390 m away. Keep the city pin provisional. Verify the tower footprint, ground and lift bearing independently before placement. Local Y starts at zero under the tower, with the lift toward negative X.

여수지방해양수산청과 한국관광공사는 2002년에 다시 세운 흰 팔각 철근콘크리트 등탑 높이를 27 m로 기록한다. 여수시 옛 자료 78쪽에는 25 m로 나온다. 모형은 꼭대기 봉 끝까지 27 m로 가정했다. 시 관광지 좌표와 해수청 위치는 약 390 m 차이가 난다. 시 좌표는 임시로만 쓰고 등탑 바닥 중심과 지면 높이, 승강기 방향을 확인하기 전에는 배치하지 않는다.

## View checks / 시점 검증

Compare the [court render](yeosu-odongdo-lighthouse-court.jpg) at eye height 1.6 m with the [office photograph published by Newsis on 19 February 2026](https://www.newsis.com/view/NISX20260219_0003518620). Look for the sloping skirt above a dark foot, four separate window hoods facing the lift, projecting deck ribs and a narrower round lantern. The [opposite view](yeosu-odongdo-lighthouse-link.jpg) shows the three upper link panes and daylight through the frame below, also visible above the trees in the city photograph. Neither photograph specifies capture date. The announced window replacement leaves current divisions and tint uncertain.

Estimated dimensions include the 13.59 by 9.55 m overall plan envelope, 7.25 m lift offset, 17.70 m deck underside and 2.65 m window pitch. The lobby openings, unseen faces, rail spacing and colors are approximate. The office building, interiors and operating equipment are outside this exterior study.

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_yeosu_odongdo_lighthouse.py`. After export and watermarking, Blender reimports the GLB. Rays compare eight face and corner radii at 8 m, sample four profile levels, test each hood against its pane and distinguish two open intervals from the frame and enclosed links. The GLB has 5,148 triangles, six draws, no images and 219,180 bytes.

2026년 2월 19일 뉴시스가 공개한 해수청 사진과 마당 렌더에서 넓어지는 하단, 창 네 곳의 차양, 전망대 아래 받침과 원형 등롱을 대조했다. 반대편은 여수시 사진에서 승강기 연결부의 창 세 칸과 아래 철골 사이로 보이는 하늘을 확인했다. 두 사진의 촬영일과 정비 이후 창호 형태는 확인되지 않았다.

전체 평면 범위 13.59 m x 9.55 m, 승강기 중심 거리 7.25 m, 전망대 하부 높이 17.70 m, 창 간격 2.65 m는 추정이다. 출입구와 가려진 면, 난간 간격과 색도 추정했다. 관리동과 내부, 작동 설비는 제외했다. GLB를 다시 불러와 광선으로 팔각 단면과 높이별 윤곽, 차양 네 곳, 철골 사이 빈 곳과 연결부를 검사했다.

## Next revision / 다음 수정

[Gwanghallu Pavilion in Namwon](namwon-gwanghallu.md) remains the next review. Compare the final east wing railing panel in the [2020 elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883591717378&type=T) with a dated unobstructed close view. Trees obscure the end in the [2015 pond view](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg). Keep the estimate until visible and check bearing separately. Stay within 885,640 bytes, 25,510 triangles and one draw.

다음은 남원 광한루 동쪽 익랑의 끝 난간이다. 2015년 연못 사진에서 나무에 가려진 부분을 2020년 정면도와 촬영일이 확인되는 근접 사진으로 대조한다. 확인 전에는 추정 수량을 유지하고 방위는 별도로 검사한다. 885,640바이트, 삼각형 25,510개, 드로 콜 1회 이내로 유지한다.
