# Stupa of Hyegeo at Mangwolsa, Uijeongbu / 망월사 혜거국사 부도

## Inventory and site / 목록과 위치

The clean worktree followed Jeju Gwandeokjeong. In tier-two order, Jecheon Hanbyeongnu and Namwon Gwanghallu both already had committed hero GLBs, manifests and generators. The checked local asset paths, placement data, live main and regional art trees had no Mangwolsa or Hyegeo asset. Uijeongbu is represented by the Hoeryongsa pagoda, and this stupa adds a separate mountainside site. Wishlist #63 had zero assignees and comments. The issue search found no claim, PR #73 covers Busan Beomeosa, and Cheomseongdae has its own branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The historic stupa stands above the approach at Mangwolsa in Howon-dong. The 2 October 2024 site photographs show the stupa behind the inscribed worship stone, approached from below. The published National Park Service resource locator is WGS84 [127.0208, 37.7036], in longitude/latitude order. Its precision is insufficient to anchor the footing. The model remains unplaced pending an independently checked base center, bedrock elevation and bearing. [Korea Heritage Service record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113101220000&ctptUid=13898859692536402283) [Park resource record mirror](https://gmt.purpleo.kr/article/378) [Dated approach sequence](https://hh2953.tistory.com/7874)

## Dimensions and construction / 치수와 구조

- **Published dimensions.** Dobong District gives the stupa height as 1.80 m, used from the modeled footing datum to the finial tip. The Academy of Korean Studies publishes the separate worship stone as 1.57 x 1.05 x 0.30 m. Its position relative to the stupa and bedrock needs survey evidence, so both the worship stone and bedrock are outside this GLB. [Dobong District height](https://tour.dobong.go.kr/Contents.asp?code=10006265) [Academy account](https://encykorea.aks.ac.kr/Article/E0017891)
- **Estimated dimensions.** The 1.11 x 1.80 x 1.11 m export envelope in X/Y/Z includes an estimated 1.11 m widest octagonal footing. The rounded chamber peaks at about 0.65 m in diameter. The three visible soffit ledges have estimated face-to-face spans of 0.57, 0.62 and 0.68 m. Individual course heights, roof pitch, exact stone contours and edge wear are visual estimates. [Gyeonggi archive, front and soffit photographs](https://gjicp.ggcf.kr/mediaObjects/520)
- **Construction.** The stepped footing, narrow octagonal pedestal with a scored band, rounded chamber, underside steps and thick lifted hips follow the archive's description and views. The original mesh uses continuous profiles to suggest the single roof-and-finial stone. Shallow relief represents the 16-petal band and smaller leaves at the chamber foot. The finial's relief, beads and corner ornaments are simplified. Granite color is procedural. Reference photographs and models contributed no mesh or texture data. [Gyeonggi archive](https://gjicp.ggcf.kr/mediaObjects/520)

## Verification / 검증

The [approach render](uijeongbu-mangwolsa-hyegeo-stupa-approach.jpg) was compared with the Gyeonggi archive front photograph and the 2024 approach. The broad base, rounded chamber and projecting cap remain legible in that sequence. The [low oblique render](uijeongbu-mangwolsa-hyegeo-stupa-soffit.jpg) shows the three slender octagonal soffit steps below the upswept roof, as in the archive underside close-up. The cameras approximate the reference viewpoints. Blender reimport verified centered bounds, the 1.80 m height, the eave projection on all eight face axes and 24 upward hits on the three soffit ledges. [Gyeonggi archive](https://gjicp.ggcf.kr/mediaObjects/520) [2024 field sequence](https://hh2953.tistory.com/7874)

The GLB has 638,064 bytes, 18,160 triangles, one draw call and zero textures, with its centered base at Y=0. Focused file and manifest validation passed with zero warnings. Regenerate and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_uijeongbu_mangwolsa_hyegeo_stupa.py -- --review`.

## Next regional revision / 다음 지역 수정

Keep Gurye Hwaeomsa's Gakhwangjeon stone lantern queued for the next revision. The measured survey reports plain masonry near the north corner of the lower plinth, while the current mesh repeats paired recesses on all eight faces. Confirm the plain area's extent and seams with a keyed elevation or compass-oriented low view before changing the mesh. Recheck the courtyard silhouette and plinth close-up and retain the 6.36 m height, 224,108-byte and 8,932-triangle ceilings, one draw call, zero textures and unplaced status. [Gurye audit and survey references](gurye-hwaeomsa-gakhwangjeon-lantern.md#roof-underside-courses)

## 한국어 요약

의정부시 호원동 망월사의 혜거국사 부도를 원본 Blender 형상으로 제작했다. 도봉구가 공개한 전체 높이 1.80 m를 적용했다. 바닥 너비 약 1.11 m, 둥근 탑신 지름 약 0.65 m, 각 단과 조각의 치수는 추정값이다. 경기역사문화유산원 사진과 2024년 10월 2일 답사 사진을 바탕으로 계단형 기단, 둥근 탑신, 솟은 팔각 지붕, 지붕 밑 세 단을 반영했다. 별도의 배례석과 암반은 배치 확인이 필요해 모델에서 제외했다. 연꽃, 보주와 귀꽃 장식은 단순화했다.

GLB를 다시 불러온 정면과 낮은 사선 렌더를 공개 사진과 비교했다. 여덟 면에서 지붕의 돌출과 그 밑 세 단을 광선으로 검사했다. 삼각형 18,160개, 드로우콜 1개, 텍스처와 검사 경고 0건이다. 좌표는 공원 문화자원 자료의 임시값이며 바닥 중심과 암반 높이, 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정은 구례 화엄사 각황전 석등 하단석이다. 북쪽 모서리의 무문석 범위와 이음을 도면이나 방향을 확인할 수 있는 사진으로 검증한 뒤 수정한다.
