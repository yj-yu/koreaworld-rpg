# 부산 WBC 더 팰리스와 센텀리더스마크 / WBC The Palace and Centum Leaders Mark

[세 동의 낮과 밤 / Five paired views](centum-wbc.jpg)

![초안 위, 수정 아래 / Draft above and revision below](centum-wbc-review.jpg)

## 외관 검토 / Review

초안에서 팰리스 지붕의 윗선이 밤하늘에 묻히고 리더스마크 옥상은 막힌 상자처럼 보였다. 팰리스에는 경사 지붕을 따라 지지대와 위아래 금빛 조명을 추가했다. 리더스마크는 옥상 덮개 아래 공간을 열고 유리 외벽의 수평선을 밝게 했다. 각 건물에 유리문과 매달린 차양을 넣었다.

The first pass lost the upper edges of the two crowns at night. The revision adds inclined ribs, two gold outlines on each roof and separate warning lamps. On the office tower the roof canopy now stands on columns and the horizontal light strips are brighter. The paired views isolate the three buildings in the game loader. Blender comparisons cover 101 from opposite angles.

## 근거와 추정 / Evidence and estimates

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [101](https://www.openstreetmap.org/way/421026803), [102](https://www.openstreetmap.org/way/421026802), [센텀리더스마크](https://www.openstreetmap.org/way/421026805). KR 379,532 #9 and 380,532 #24, #21. 지형 기준은 각각 2.6, 2.6, 3.32 m다. Each building follows a separate map outline and terrain anchor.
- [WBC 더 팰리스](https://ko.wikipedia.org/wiki/WBC_더_팰리스)는 두 동 모두 51층이다. 본문의 186 m보다 정밀한 지도 값 186.8 m를 사용했다. [센텀리더스마크](https://ko.wikipedia.org/wiki/센텀리더스마크)는 본문의 200 m, 44층과 지도 기록이 다르다. 게임 지도 높이 180 m에 가까운 179 m, 43층을 채택했다. The 51-storey pair uses the map's 186.8 m. The office uses the mapped 179 m and 43 storeys, close to the 180 m game record. The article gives 200 m and 44 storeys. This discrepancy remains unresolved.
- [강변 / Riverside](https://commons.wikimedia.org/wiki/File:Busan_Haeundae_Centum_City.jpg), [벡스코 / Plaza](https://commons.wikimedia.org/wiki/File:Plaza_in_Front_of_BEXCO_and_Centum_City_Skyline.jpg), [야경 / Night](https://commons.wikimedia.org/wiki/File:Gwangandaegyo_Bridge_in_Busan,_South_Korea_(iau2207b).jpg). 외벽 구획과 지붕 형태, 야간 조명의 방향과 색을 참고했다. 창별 점등, 출입구와 설비 위치, 층간 간격은 추정이다. The photographs informed facade divisions, roof profiles and lighting. Individual window lights, entrances, equipment and vertical spacing are estimates. Exterior only, without interiors or roof landings. No photographic textures or logos.

## 재생성 / Rebuild

Run `node scripts/gen-centum-wbc.mjs` and `node tests/centum-wbc.mjs`.
