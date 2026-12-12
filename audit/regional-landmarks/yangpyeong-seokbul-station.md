# Seokbul Station waiting room, Yangpyeong / 양평 석불역 대합실

The worktree was clean after the committed Hwasun circular pagoda. Both tier-two pavilions, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had GLBs, generators and manifests. The branch inventory had a different Yangpyeong asset, Old Gudun Station. Seokbul had no matching hero GLB, manifest, generator, placement entry or open assignment. The wishlist includes rural station buildings, and the open regional PR is for Busan Beomeosa. Cheomseongdae has a dedicated branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale / 위치와 치수

Gyeonggi Province's September 2019 article identifies the relocated waiting room at Mangmi-ri 1319-2. A 2018 illustrated account places construction of the new room in 2013. The October 2024 walking account reports the same blue walls and red roof. The model covers the waiting room and its attached cream entrance bay. The separate green platform passage, tracks and surrounding paving are outside the modeled footprint. [Gyeonggi Province, 2019](https://gnews.gg.go.kr/news/news_detail.do?number=201909241354006389C094&s_code=C094) [Illustrated account, 2018](https://www.maeili.com/cms/contents/contentsView.do?categoryCd1=13&categoryCd2=2&categoryCd3=0&idx=3592) [Walking account, 2024](https://by6323.tistory.com/7714056)

- **Mapped evidence.** The WGS84 locator `[127.6550486, 37.4602331]` is the approximate centroid of OSM station building way 1156295091, version 1. The outline has mapped edges of about 2.82 to 10.68 m and long axes near 42.5 and 131 degrees. These describe the mapped outline. The photo entrance and edge pair have yet to be tied to a georeferenced overhead image, and the outline may include adjoining cover. The manifest uses a provisional locator while the true bearing, footing center and entrance grade remain unresolved. [OpenStreetMap footprint](https://www.openstreetmap.org/way/1156295091)
- **Model estimates.** No survey of the waiting-room dimensions was found. The GLB envelope is 9.93 x 6.89 x 8.28 m in X, Y, Z order. The high ridge, shallow lower gable, side cross-gable, glazing and standing-seam spacing are photo-based estimates. The footprint center is the local ground origin at Y=0. Local +Z faces the cream entrance. The rear shape is approximate. The interior, secondary lettering and small fittings are omitted. Glazing is modeled as recessed opaque panes.

## Blender verification / Blender 검증

- The [front render](yangpyeong-seokbul-station-front.jpg) follows the published straight-on waiting-room view. Compare the low broad blue bay on the left with the steep red gable above the cream entrance on the right. The roof between them steps down, and the lower entry canopy intersects below the tall sign. [Front photo credited to Korea Tourism Organization, published 2018](https://www.maeili.com/cms/contents/contentsView.do?categoryCd1=13&categoryCd2=2&categoryCd3=0&idx=3592)
- The [oblique render](yangpyeong-seokbul-station-oblique.jpg) shows the perpendicular side gable, raised metal roof seams and framed square sash windows. The inset doors and cream horizontal courses remain visible beneath the entrance canopy. The seam spacing, window muntins and raised Hangul are modeled approximations. [Gyeonggi Province trail oblique, capture date unlisted](https://www.gg.go.kr/myggd/vol177/sub3_1.html) [2016 approach photo](https://image.chosun.com/sitedata/image/201605/11/2016051100347_1.jpg)

The views are original Cycles renders of the exported GLB after reimport. Vertical rays checked all three ridge profiles and the lower entry canopy. Horizontal rays checked the glazing setback from the door frame. The focused asset check passed with 220,000 bytes, 2,808 triangles, one draw call and zero textures. The asset remains unplaced.

## Next regional revision / 다음 지역 수정

Queue the Hwaeomsa Gakhwangjeon stone lantern in Gurye. The measured survey reports plain masonry near the north corner of the lower plinth, which the current export represents with paired recesses on all eight faces. Confirm the plain span and joints from a keyed elevation or a compass-oriented close view before editing. Review the lower plinth and overall courtyard silhouette in Blender and retain the existing 6.36 m height, 224,108-byte ceiling, 8,932-triangle ceiling, one draw call, zero textures and unplaced status. [Gurye asset audit and measured survey](gurye-hwaeomsa-gakhwangjeon-lantern.md)

## 한국어 요약

경기도 자료에서 양평군 지평면 망미리 1319-2로 옮긴 석불역 대합실을 확인했다. 정면과 사선 사진을 참고해 빨간 지붕의 높낮이, 옆면의 직교 박공, 파란 벽과 격자창, 낮은 출입구 지붕과 안쪽으로 들어간 유리문을 모델링했다. 외곽 치수 9.93 x 6.89 x 8.28 m와 세부 부재 치수는 추정값이다. Blender에 GLB를 다시 불러와 렌더와 광선 검사로 지붕 세 곳과 유리문의 깊이를 확인했다. OSM 건물 윤곽의 중심은 임시 좌표이며 실제 방위와 출입구 지면 높이를 확인할 때까지 배치하지 않는다. 다음 수정은 구례 화엄사 각황전 석등 하단석의 북쪽 무문석 범위를 실측도나 방향이 확인된 근접 사진으로 확인하는 작업이다.
