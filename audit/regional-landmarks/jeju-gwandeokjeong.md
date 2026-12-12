# Gwandeokjeong Pavilion, Jeju / 제주 관덕정

## Selection and site / 선정 및 위치

Jecheon Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests and runtime placements. The existing Jecheon eave handoff requires an independent site check before revising its placed asset. The current inventory and the main, regional art, regional batch and local art branch trees had no matching Jeju Gwandeokjeong asset. The wishlist had no assignee or comment, the English and Korean issue searches returned no claim, and the open regional art PR concerns Busan Beomeosa. The pavilion adds Jeju City's historic center to an inventory that already includes Jeju island sites. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional art PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The standing pavilion is at 19 Gwandeok-ro, Samdo 2-dong. The KHS map marker gives provisional WGS84 `[126.521489, 33.513361]` in longitude and latitude order. OSM way 288746175 v10 maps the roof. Its eastern long edge gives an outward normal of approximately 98 degrees true, consistent with the plaque-facing plaza approach in the plan and dated oblique. That mapped edge establishes an estimate. Confirm true bearing, the center of the ground plinth and the plaza-to-plinth grade independently before placement. The exported origin is at the plinth center with the plaza toward local +Z. The adjoining office complex, square and statues are outside the model. [Official locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123903220000) [OSM roof geometry](https://www.openstreetmap.org/way/288746175) [OSM attribution](https://www.openstreetmap.org/copyright) [January 2013 plaza oblique, Thddbwnd](https://commons.wikimedia.org/wiki/File:Gwandeokjeong_Pavilion_3.JPG)

## Published construction and scale / 공개 자료와 치수

| Public evidence | Interpretation in Blender |
| --- | --- |
| The KHS describes five front bays, four side bays, a single-story hip-and-gable roof, double eaves and two projecting bracket arms above the perimeter posts. | The eaves follow the broad curved silhouette in the KHS photograph, with original raised white ridges, lifted corners, dark tile courses and separate round ends. Bracket sections, eave curvature, ridges and tile profiles are estimates. |
| The Academy records 26 round columns, two rows of four tall interior posts and a double stone platform. The KHS plan shows the interior columns in the second and fourth cross rows, a stone forebay and timber flooring in the three bays behind it. | The model uses 18 perimeter and eight tall interior posts. The stone forebay meets the raised timber surface at the S01 line. Timber joinery and the stone coursing are simplified. |
| The KHS lists the S01 plaque as 1.791 m wide and 0.590 m tall. Its plan locates the board at the front edge of the timber floor. | The model uses those published dimensions for the plain white proxy. The board thickness and mount height are estimates. The lettering, painted murals and carved ornament are omitted. |
| The OSM roof polygon spans approximately 24 x 20 m when projected onto its principal axes. | The export bounds are 24.42 x 8.01 x 19.89 m in X/Y/Z. The 17.60 x 13.06 m post grid, 0.91 m stone floor datum, roof height and stair rises are modeling estimates. |

[KHS designation and plaque inventory](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123903220000&ctptUid=13898859669250200299) [KHS plan with plaque locations](https://digital.khs.go.kr/heri/imageViewObjectStorageFile.do?atype=%EB%B0%B0%EC%B9%98%EB%8F%84&ctptNo=1123903220000%20&locationNo=1&type=A) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0004770) [KHS plaza photograph, capture date unlisted](https://www.heritage.go.kr/unisearch/images/treasure/1623059.jpg)

## Verification / 검증

- The [plaza render](jeju-gwandeokjeong-plaza.jpg) and [full oblique](jeju-gwandeokjeong-oblique.jpg) show the same principal roof outline, pale ridge, long upturned eaves, open post grid and stepped base as the official front view and 2013 plaza oblique. Viewpoints are approximations. Reference images served as visual evidence for original geometry and vertex colors.
- The [bracket detail](jeju-gwandeokjeong-brackets.jpg) shows the two arms above the perimeter columns and three smaller supports between bracket sets. The export simplifies the carved profiles to their projecting timber sections. Blender reimport rays sampled both bracket arms at each of the six front posts, four roof heights, all 26 column axes, ten open bays and the stone-to-wood floor change.
- The 1,067,196-byte GLB has 32,808 triangles, one draw call and zero textures. Focused file and manifest checks returned zero warnings. The model uses meters and +Y up with its base at Y=0. Reproduce the export, checks and Cycles renders with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jeju_gwandeokjeong.py -- --review`.

## Next regional revision / 다음 지역 수정

Queue the Gakhwangjeon stone lantern at Hwaeomsa in Gurye. The measured survey describes uncarved masonry near the north corner of the lower plinth, and the current generator repeats paired recesses on all eight faces. Use a compass-oriented field view or keyed survey elevation to resolve which panel or face is plain and how the joints meet it. Check the supported asymmetry in a low plinth view and verify the courtyard silhouette. Preserve the 6.36 m height, 224,108-byte and 8,932-triangle ceilings, one draw call, zero textures and unplaced status. [Gurye baseline and survey references](gurye-hwaeomsa-gakhwangjeon-lantern.md#roof-underside-courses)

## 한국어 요약

제주시 삼도2동에 있는 관덕정을 원본 Blender 형상으로 제작했다. 국가유산청 기록의 정면 다섯 칸, 측면 네 칸과 현판 S01 치수 1.791 x 0.590 m를 적용했다. 평면도와 한국학중앙연구원 자료를 대조해 기둥 26개, 높게 올라가는 안쪽 기둥 두 줄, 앞 한 칸의 석재 바닥과 뒤 세 칸의 우물마루를 반영했다. 전체 크기 24.42 x 8.01 x 19.89 m, 기둥 간격과 계단 높이는 추정치다. 현판 글씨와 벽화는 생략했고 단청과 조각은 단순화했다.

다시 불러온 GLB의 정면과 사선 렌더에서 흰 마루, 솟은 겹처마, 열린 기둥 사이와 계단을 공개 사진과 대조했다. 광선 검사로 처마와 지붕 높이, 기둥 배열, 석재에서 마루로 바뀌는 위치, 정면 기둥 위의 두 공포 부재를 확인했다. 삼각형 32,808개, 드로우콜 1개, 내장 이미지와 검사 경고 0건이다. 국가유산청 좌표는 임시값이며 건물 중심과 광장 높이, 실제 방위를 독립적으로 확인할 때까지 배치를 보류한다. 다음 수정은 구례 화엄사 각황전 앞 석등의 하단석으로 지정했다. 북쪽 모서리의 무문석 범위를 확인한 뒤 수정한다.
