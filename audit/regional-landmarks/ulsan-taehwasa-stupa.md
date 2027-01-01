# Taehwasa stupa at Ulsan Museum / 울산 태화사지 십이지상 사리탑

## Site and scale / 위치와 크기

The [Korea Heritage Service](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1122604410000&ctptUid=13898859669910200353) records the move to Ulsan Museum in 2011. The [portal map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122604410000) gives WGS84 [129.308661, 35.527223] in Nam-gu. Keep this indoor object unplaced until the display center, elevation and bearing are confirmed. The origin is the center of the slab's bounding rectangle at Y=0. The niche faces local +Z. The rail, gravel bed and gallery are outside the model.

국가유산청은 2011년에 울산박물관으로 옮긴 사실을 기록했다. 국가유산포털의 남구 좌표 [129.308661, 35.527223]는 임시 위치다. 전시실 안의 중심점과 높이, 방위를 확인할 때까지 배치하지 않는다. 원점은 대석 외접 직사각형의 바닥 중심이고 감실은 +Z를 향한다. 전시 난간과 자갈, 전시실은 제외했다.

The [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0059114) reports a 1.79 m intact slab edge and 0.97 to 1.25 m on the damaged dimension. It questions whether this slab belonged to the stupa. The model shows the museum arrangement. KHS lists 1070 without a visible unit in the size field. In light of the Academy's roughly one meter description, the model interprets it as 1.07 m for the body. The 0.87 m nominal body diameter, 0.25 m slab thickness and resulting 1.32 m total height are estimates.

한국학중앙연구원은 온전한 변 1.79 m와 파손된 쪽 0.97~1.25 m를 기록했다. 이 대석이 원래 받침인지는 불확실해 박물관 전시 상태를 따랐다. 국가유산청 높이 항목의 1070에는 단위가 표시되지 않는다. 약 1 m라는 백과사전 설명을 참고해 몸돌 높이 1.07 m로 해석했다. 몸돌 지름 약 0.87 m, 대석 두께 0.25 m와 전체 높이 1.32 m는 추정이다.

## View checks / 시점별 검증

- [Approach](ulsan-taehwasa-stupa-approach.jpg) and [KHS front, 24 September 2012](https://www.heritage.go.kr/unisearch/images/treasure/2306135.jpg). Broad lower sides round into a short point. The centered opening sits above the reliefs. Three shallow panels cross the long front and two run down each short side.
- [Rear](ulsan-taehwasa-stupa-rear.jpg) and [KHS rear, 16 January 2015](https://www.heritage.go.kr/unisearch/images/treasure/2306130.jpg). The relief band continues across a closed back. The slab recedes on the viewer's left. The fracture path is approximate. Dates use original photo metadata. Camera positions and lighting are illustrative.
- [Niche](ulsan-taehwasa-stupa-niche.jpg). The Academy gives width 0.27 m, height 0.30 m and depth 0.29 m. The arch curve, flat inner surfaces, surrounding drainage groove and sill elevation are inferred. The twelve worn figures use simplified raised forms. Animal identities and individual gestures remain unresolved.

2012년 9월 24일 정면 사진에서 몸돌의 넓은 하부와 짧게 솟은 정상, 부조 위 감실을 대조했다. 대석 앞면에 안상 세 구, 양 옆면에 두 구씩 새겼다. 2015년 1월 16일 뒷면 사진에서 감실 없이 이어지는 부조와 보는 사람 왼쪽의 파손부를 대조했다. 날짜는 원본 사진 메타데이터를 따랐다. 파손선과 카메라 위치, 조명은 추정이다. 감실 너비 0.27 m, 높이 0.30 m, 깊이 0.29 m는 백과사전 기록이다. 아치 곡률과 내부 면, 배수 홈, 문턱 높이는 추정이다. 마모된 십이지상은 형태를 단순화했으며 개별 동물의 얼굴과 손동작은 확인하지 못했다.

Blender reimport checked the 1.79 x 1.32 x 1.25 m bounds, eight radial samples between figures at four heights, twelve raised heads and rays 2 mm inside and outside the niche edges. The distance from the center sill surface to the back was 0.289 m. The watermarked GLB passed at 1,186,732 bytes, 51,546 triangles, one draw and zero images. Use the [generator](../../scripts/blender/gen_hero_ulsan_taehwasa_stupa.py) with `-- --verify-only` to repeat these geometry checks without writing files.

블렌더에서 다시 불러와 가로 1.79 m, 높이 1.32 m, 깊이 1.25 m와 네 높이의 반지름 여덟 곳, 머리 돌출부 열두 곳, 감실 경계 안팎 2 mm를 검사했다. 문턱 중앙에서 안쪽 벽까지 0.289 m였다. 워터마크 적용 후 1,186,732바이트, 삼각형 51,546개, 드로 콜 1회, 이미지 0개로 검사를 통과했다. 생성기의 `-- --verify-only` 옵션은 파일을 쓰지 않고 형상을 검사한다.

## Placement review / 배치 검토

The locator lies inside a 26 m building, 29.4 m from its nearest wall in the game. This is a gallery object. Keep the outdoor footprint unchanged.

게임에서 기준점은 높이 26 m 건물 안에 있고 가장 가까운 벽까지 29.4 m다. 실내 전시품이므로 외부 건물과 광장을 그대로 둔다.

[Original contribution / 원본 기여](https://github.com/yj-yu/koreaworld-rpg/commit/e239e345e4a020309a0f373c4d851c23edcaf319)
