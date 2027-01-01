# Yeongdo Lighthouse, 부산 영도등대

## Site and scale, 위치와 크기

The [Ministry of Oceans and Fisheries](https://www.mof.go.kr/doc/ko/selectDoc.do?bbsSeq=10&docSeq=26659&menuSeq=971) and [IALA heritage record](https://heritage.iala.int/lighthouses/yeongdo-lighthouse/) identify the 2004 white cylindrical concrete tower at Taejongdae. Both report 35 m. The model uses that distance from the base center to the rod tip. The survey endpoints are unknown. The tower stands separately in this asset. The adjoining exhibition and rest buildings and elevated link need a site plan before integration.

[GeoNames 1918057 via Mapcarta](https://mapcarta.com/16181792) gives [129.09207, 35.05237] in longitude, latitude order. [MarineRadar](https://www.marineradar.com/lighthouse/yeongdo-14642) lists [129.0922, 35.0524]. The [Busan office](https://busan.mof.go.kr/ko/page.do?menuIdx=4551) confirms 181 Jeonmang-ro but prints 35 degrees 05.3 minutes N, 129 degrees 06.9 minutes E. Those coordinates fall several kilometres away. The game uses a shared white lighthouse about 280 m from the provisional point, at [129.08958, 35.05089]. Leave that instance untouched. Verify the tower footprint, window azimuth, grade and bridge landing against a georeferenced plan before placement.

해양수산부와 IALA 자료에 따르면 태종대의 현 등탑은 2004년에 세운 높이 35 m의 흰색 원형 철근콘크리트 구조물이다. 높이의 기준점은 확인되지 않아 바닥 중심에서 피뢰침 끝까지로 가정했다. 경도와 위도 순으로 [129.09207, 35.05237]을 임시 좌표로 썼다. 부산지방해양수산청의 주소는 일치하지만 표기 좌표는 수 km 떨어져 있다. 게임의 공용 등대와도 약 280 m 차이가 난다. 등탑 중심, 창 방향, 지반 높이와 연결교 접점을 확인할 때까지 배치하지 않는다. 전시동과 휴게동, 연결교는 제외했다.

## View checks, 시점별 검증

- [Approach render](busan-yeongdo-lighthouse-approach.jpg) and [IALA nomination view 1](https://heritage.iala.int/content/uploads/2026/10/Yeongdo-Lighthouse-1.jpg). The 2026 submission shows four dark round windows in a vertical line below a broad enclosed lookout, then a narrow lantern with a red dome. The roof appears a little over twice the shaft width. The model ratio is 10.74 / 5.00. The lower shaft disappears behind the sloping building in the photo. The modeled first window center at 5.10 m and subsequent 3.80 m spacing are estimates.
- [Low oblique render](busan-yeongdo-lighthouse-lookout.jpg) and [Busan office approach](https://busan.mof.go.kr/ko/office/busan/resources/images/sub/lighthouse_yd.jpg). The soffit sweeps outward below a projecting sill. The glazed band widens toward a second projecting rim. The model uses estimated glazing radii of 4.69 and 4.97 m and 24 panes. The upper rail, pane divisions and opaque reflections are simplified. Neither photo gives a capture date or a calibrated camera. Back and entrance details remain unseen.

Blender reimported the watermarked GLB in meters, +Y up, with the window row facing +Z. The bounds are 10.74 x 35 x 10.74 m. Rays sampled 52 radial positions across seven heights. At each window, the glass is 0.205 m behind the shaft face. Paired samples at 0.32 and 0.38 m from center hit the frame and outer wall respectively. These checks confirm the modeled recesses. Their depths and 0.69 m diameters are estimates. The focused validator reports 735,912 bytes, 10,600 triangles, two draw calls and no textures.

2026년 IALA 제출 사진에서 원형 창 네 개, 등탑 지름의 두 배가 넘는 전망대 지붕, 붉은 돔을 확인했다. 부산청 사진에서는 전망대 아래가 넓게 벌어지고 유리면이 위로 갈수록 바깥으로 기운다. 두 사진의 촬영일은 미상이다. 등탑 지름 5 m, 지붕 지름 10.74 m, 창 지름 0.69 m, 창 간격 3.80 m와 유리 깊이 0.205 m는 추정이다. 뒷면과 출입구는 확인되지 않았다. 최종 파일을 블렌더에 다시 불러와 두 시점에서 대조하고 단면 52곳과 각 창의 유리, 테두리, 바깥 벽을 검사했다. 단위는 m이며 +Y가 위쪽, +Z가 창이 있는 방향이다.

## Next revision, 다음 수정

[Name and scope of the Namwon pavilion](namwon-gwanghallu.md). Compare the plain west return at local X = -7.99 m with the lobed apron visible around the corner in the [southwest view published 24 April 2026](https://www.donga.com/news/Culture/article/all/20260424/133805970/1) and the [KHS west elevation A-08](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000883620717380&type=T). Check the pond elevation, wing joint and bearing separately. Resolve the live GLB reference before replacement. Retain the existing limits of 1,524,756 bytes, 36,679 triangles and one draw call.

다음 수정은 남원 광한루 서쪽 난간이다. 2026년 4월 24일 공개된 남서쪽 사진과 국가유산청 서쪽 입면도에서 모서리 너머 투각 무늬의 범위를 확인한다. 연못 쪽 입면, 익루 접합부와 방위도 따로 대조한다. 게임의 기존 참조를 확인하고 위 용량과 삼각형 수, 드로 콜 한도를 지킨다.
