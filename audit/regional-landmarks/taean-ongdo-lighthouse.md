# Ongdo Lighthouse, Taean / 태안 옹도등대

Original procedural exterior by KO-OP (yj-yu/koreaworld-rpg), CC-BY-SA-4.0. No source imagery is embedded. The asset starts at the visitor plaza. It excludes the hillside retaining works, accommodation, exhibit objects, interiors and operating light.

KO-OP (yj-yu/koreaworld-rpg)가 직접 만든 외관 모형이다. CC-BY-SA-4.0을 적용하며 사진은 포함하지 않았다. 광장을 기준으로 만들었고 사면 옹벽, 숙소, 전시물, 내부와 점등 기능은 제외했다.

## Location and scale / 위치와 크기

The [Daesan office](https://daesan.mof.go.kr/ko/page.do?menuIdx=3153) describes the present ship-inspired concrete station on Ongdo. Its [facility record](https://daesan.mof.go.kr/ko/page.do?menuIdx=3154) gives six floors and a 25.4 m maximum for the lighthouse building. The history also mentions a 21.2 m tower. The [Lighthouse Directory, Ongdo (2), M4154](https://www.ibiblio.org/lighthouse/krtaea.htm) lists 14 m for the 2009 tower and a 75 m focal plane. The three heights lack a common documented datum. The optical elevation does not determine the building height.

The [15 May 2022 visit](https://saninthe.tistory.com/315) gives 126°00'30.8"E, 36°38'50.6"N. Treat [126.008556, 36.647389] as a provisional WGS84 locator. Keep unplaced until the plaza center, terrain levels and stair bearing are surveyed. Local +Z faces the approach, +Y is up, and the origin is at plaza level on the centerline where the round frontage meets the straight sides.

대산지방해양수산청은 함선을 본뜬 콘크리트 등대동을 지상 6층, 최고 25.4 m로 소개한다. 건립 배경에는 등탑 21.2 m가 나온다. 등대 목록에는 2009년 등탑 14 m와 등화 표고 75 m가 나온다. 각 높이의 기준점이 일치하는지 확인되지 않았다. 2022년 5월 15일 방문기에 기재된 경위도를 환산한 [126.008556, 36.647389]는 잠정 위치다. 원점은 둥근 전면과 직선 측면이 만나는 단면의 광장 높이 중앙이다. +Y는 위, +Z는 계단 앞쪽이다. 중심과 지반 높이, 계단 방위를 검증할 때까지 배치하지 않는다.

## Visual checks / 외관 검증

- [Plaza render](taean-ongdo-lighthouse-approach.jpg). The August 2019 approach credited to Lee Young-min in the directory and the dated May 2022 plaza view show a round terrace over columns flanking an open stair. Above it the narrow drum widens into a gallery and contracts to a glazed lantern and cap.
- [Deck render](taean-ongdo-lighthouse-deck.jpg). The 2022 close view shows three dark circular openings with narrow collars centered between vertical ribs. Estimated glass diameter 0.43 m, pitch 2.60 m and recess 0.12 m. The lowest opening appears closer to the rail in the render. Camera distance and terrace depth remain uncertain.
- [Opposite oblique](taean-ongdo-lighthouse-sea.jpg). The [2013 Daesan view](https://www.ibiblio.org/lighthouse/photos/Korea2/OngdoKOR6.jpg) shows two visible shaft ports, a bowed overhang on brackets, two large round windows and smaller side ports. Vegetation hides the lower wall. Mirrored side counts, panel spacing, rail profiles and colors are estimates.

Estimated bounds are 15.73 x 21.20 x 16.70 m in XYZ order. The 21.2 m plaza-to-rod fit, 5.70 m deck level and 3.60 m shaft diameter are modeling choices. The stair count and landing are approximate. Blender reimport checked six profile samples including a baluster and the sill behind it, fifteen window depths and all 32 treads from 2.1 m above each step. The watermarked GLB passed at 917,696 bytes, 19,327 triangles, four draws and no images.

2019년 8월과 2022년 5월 광장 사진에서 계단 양옆의 기둥과 둥근 전망대, 위로 넓어지는 등탑 상부와 유리 등롱을 확인했다. 전망대 근접 사진에는 세로 돌출선 사이에 원형 창 세 개가 있다. 유리 지름 0.43 m, 간격 2.60 m, 깊이 0.12 m는 추정이다. 렌더에서는 맨 아래 창과 난간이 더 가까워 보인다. 촬영 거리와 전망대 깊이는 미확인이다. 2013년 반대편 사진에는 등탑 창 두 개와 받침이 달린 곡선 돌출부, 큰 창 두 개와 작은 측창이 보인다. 하부는 식생에 가렸다. 양 측면의 대칭, 줄눈, 난간, 색은 추정이다.

추정 크기는 XYZ 순서로 15.73 x 21.20 x 16.70 m다. 광장에서 피뢰침 끝까지 21.2 m, 전망대 높이 5.70 m, 등탑 지름 3.60 m로 가정했다. 계단 수와 계단참도 추정이다. 내보낸 파일을 다시 불러와 외곽 여섯 지점과 창 깊이 열다섯 지점, 계단 32단을 검사했다. 파일은 917,696바이트, 삼각형 19,327개, 드로 콜 4회이며 이미지가 없다.

## Next revision / 다음 수정

Review [Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md). Match the three unequal openings in the [August 2015 elevation](https://www.hiks.or.kr/HonamHeritage/28/read/493) to dated underside views of the dragon stones described in the [heritage record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123603040000&ctptUid=13898859669121200288). Keep the repeated profiles until each carving can be assigned to its span. Preserve 1,203,872 bytes, 16,724 triangles and one draw as upper limits.

다음 검토 대상은 보성 벌교 홍교다. 2015년 8월 전경의 폭이 다른 홍예 세 곳과 국가유산청이 설명하는 용두석의 촬영일이 확인된 하부 사진을 대조한다. 각각의 위치가 확인될 때까지 기존 형상을 유지한다. 1,203,872바이트, 삼각형 16,724개, 드로 콜 1회를 넘지 않는다.
