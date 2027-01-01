# Flagpole supports in Banjuk-dong, Gongju / 공주 반죽동 당간지주

## Site and scale / 위치와 크기

The [KHS map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123401500000&pageNo=1_1_1_1) gives a provisional point at 127.122432 E, 36.451689 N. The [2017 site plan](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903000815654212115&type=T) shows the enclosure skewed against north. The [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0004469) describes an east and west pair. Local +X denotes the damaged eastern support and +Z the nominal south approach in the Y-up export. Keep the centered base unplaced pending independent confirmation of its midpoint, ground level and azimuth. The enclosure, drain and loose stones are outside this model.

[국가유산포털 지도](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123401500000&pageNo=1_1_1_1)의 동경 127.122432도, 북위 36.451689도는 임시 위치다. 2017년 배치도에서 울타리는 정북과 어긋난다. 한국학중앙연구원의 동서 구분에 따라 Y축이 위인 파일에서 손상된 동쪽 지주를 +X, 남쪽을 +Z로 정했다. 받침돌 바닥 중심과 지면 높이, 방위각을 따로 확인할 때까지 배치하지 않는다. 울타리와 배수구, 주변 석재는 제외했다.

The [KHS record](https://digital.khs.go.kr/heri/heriDetail.do?ctptUid=13898859668009200194) identifies granodiorite. Both records give 3.29 m. The Academy describes an approximately 1 m curved descent and a lower fixing about 0.50 m above the foot. The surveyed south image shows roughly 495 pixels of exposed shaft, 74 across one shaft and 74 across the gap. Taking 3.29 m from seat to tip gives about 0.49 m for both widths. This datum remains uncertain. The 0.56 m depth, 0.33 m exposed base, 0.155 m top cut depth, 0.162 m horizontal socket depth and 0.018 m outer relief are estimates. The joint lines, east fracture, shallow lobed panels and weathering simplify eroded surfaces.

국가유산청은 암석을 화강섬록암으로 기록한다. 두 자료의 높이는 3.29 m다. 한국학중앙연구원은 머리 곡선의 높이 차를 약 1 m, 아래 구멍의 위치를 밑에서 약 0.50 m로 설명한다. 남측 사진에서 지주 높이는 약 495픽셀, 폭과 사잇간은 각각 약 74픽셀이다. 받침돌 위부터 정상까지를 3.29 m로 해석하면 폭과 간격은 각각 약 0.49 m다. 높이 기준점은 미확인이다. 깊이 0.56 m, 받침 높이 0.33 m, 위 홈 깊이 0.155 m, 아래 구멍 깊이 0.162 m, 외측 띠 돌출 0.018 m는 추정이다. 이음새와 동쪽 파손부, 안상과 풍화는 단순화했다.

## Geometry review / 형상 확인

The [2017 survey archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748266326900424&ctptNo=1123401500000&ctptUid=13898859668009200194) groups these views by project year. Individual shutter dates are unknown. Only the original Blender renders are stored here.

- [South render](gongju-banjukdong-flagpole-supports-south.jpg) from (0, -10, 3) in Blender, 4.2 m frame. Compare [south](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984452005867906978&type=T) and [north](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984452002685906013&type=T). The inner edges stay straight as the shoulders fall outward. The broken frame is on the viewer's right from the south. The north face retains more of its border.
- [Upper detail](gongju-banjukdong-flagpole-supports-pins.jpg) from (3, -4, 6.2), 2.48 m frame. Compare the inward opening of each square seat with the [overhead](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984451998680905199&type=T) and the three ribs with the [east end](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984452004781906675&type=T). The lower recess is visible in [KHS oblique 1](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?elementsUid=&ctptNo=1123401500000&type=O&sn=1&isDetail=true). Its concealed end is inferred.

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_gongju_banjukdong_flagpole_supports.py -- review`. On reimport, 22 rays checked the two crown profiles, both socket pairs, adjacent solid faces and alternating relief across both ends. The export measures 2.32 x 3.62 x 1.59 m, base Y 0, 638,496 bytes, 22,336 triangles, one draw and no images.

2017년 조사 자료의 개별 촬영일은 미상이다. 남측과 북측 사진에서 안쪽은 곧고 바깥은 둥글게 낮아진다. 남쪽에서 오른쪽 지주의 테두리가 아래에서 끊기며 북면에는 더 많이 남아 있다. 직상방 사진에서 위쪽 홈이 안으로 열리고 동측면에서 세 줄의 띠가 보인다. 사선 사진에서 확인한 아래 구멍의 안쪽 끝은 추정이다. 다시 불러온 모형에서 광선 22개로 두 머리의 윤곽과 위아래 홈, 주변 면, 양쪽 세로띠의 높이 차를 확인했다. 저장한 이미지는 직접 만든 모형의 렌더다.

## Next revision / 다음 수정

[Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md) is already modeled. Compare the three unequal spans and the middle and broad arch dragon attachments in the [October 2012 obliques](https://dapsa.kr/blog/?p=48137) and [August 2015 elevation](https://www.hiks.or.kr/HonamHeritage/28/read/493). Require a dated underside view before revising the estimated 0.47 m projection. Retain the current ceiling of 1,157,812 bytes, 16,164 triangles and one draw.

다음 수정 대상은 보성 벌교 홍교다. 2012년 10월 사선 사진과 2015년 8월 정면 사진에서 세 홍예의 너비 차이와 가운데 및 넓은 홍예의 용두석 연결부를 대조한다. 촬영일이 확인된 아래쪽 사진을 확보할 때까지 돌출 길이 추정값 0.47 m를 유지한다. 현재 1,157,812바이트, 삼각형 16,164개, 드로 콜 1회 이내로 제한한다.
