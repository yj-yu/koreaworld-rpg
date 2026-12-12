# Suwoongyo Bell Pavilion, Daejeon

Jecheon's Hanbyeongnu and Namwon's Gwanghallu already have committed GLBs, manifests, generators and audit notes. The clean regional worktree contained no Suwoongyo asset in the hero inventory or placement metadata. The existing Daejeon Dongchundang asset is in Daedeok-gu. The wishlist had no claim for this Yuseong-gu pavilion, the open regional asset PR covers Busan Beomeosa, and Gyeongju Cheomseongdae has a separate branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional asset PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

- The heritage register locates the 1930 pavilion and 1952 bell at Chumok-dong 40-3, Yuseong-gu. The Korea Heritage Service overview shows the pavilion to the viewer's left of Gwangdeokmun, with its stair opening onto the front lawn. The register's map control gives [127.339547046303, 36.4195323104092] in WGS84 longitude, latitude order. Model +Z faces down the stair. Keep the GLB unplaced until the footing center, ground grade and stair bearing are independently verified. [Heritage register and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4412503350000&pageNo=1_1_1_1) [Korea Heritage Service overview](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4412503350000&ctptUid=13898859682599301438)
- The published entry records one storey, one bell, and 84 m² of total registered area. The area field does not specify the surveyed outline, so it was not used to set the footprint. The architectural description identifies a granite base, a hexagonal plan, double eaves, projecting dapo brackets and a cast bronze crown. [Korea Heritage Service record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4412503350000&ctptUid=13898859682599301438) [Dictionary of New Korean Religions](https://dic.newreligions.org/subPage/detail/index.jsp?no=2094&reqPageNo=187)
- The modeled envelope of 8.31 x 7.18 x 9.85 m in GLB X/Y/Z, the 1.62 m platform height and the 1.26 m bell diameter are estimates from the photos. The enclosure and roof are original geometry with vertex colors. Paint patterns, joinery, the openwork crown emblem and bell relief are simplified. Bell inscriptions and the surrounding compound are omitted. The openings reflect the gallery's closed front screen and open rear screen. Photo capture dates are unspecified. [Korea Heritage Service photo gallery, views 1 to 5](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4412503350000&ctptUid=13898859682599301438)

## Blender verification

| Reimported GLB | Reference comparison |
| --- | --- |
| [Approach](daejeon-suwoongyo-bell-pavilion-approach.jpg) | Gallery views 1 and 2 show a broad hexagonal roof pinched into a central finial with uplift at the hips. The tall granite platform, central stair and narrow red screen enclosure read in the same order as in the overview. |
| [Bracket oblique](daejeon-suwoongyo-bell-pavilion-brackets.jpg) | Views 2, 4 and 5 show projecting painted brackets between posts, larger stacks at the corners, and a second row of exposed rafter ends under the roof edge. The model uses successive arms that extend farther out on each tier and separate corner braces. The painted surfaces and carving are simplified. The oblique also shows the masonry stair cheeks and two slim railing bars separately from the stone posts. |

The reimport checks sampled all six hips against the eave midpoints, the crown height, all eleven modeled treads, the platform surface and the six projecting intermediate bracket stacks. The focused validator passed with zero warnings at 1,526,284 bytes, 36,632 triangles, one draw call and zero textures. The export uses meter units, Y up, and Y=0 at the center of the hexagonal base. The only glTF extension is vertex quantization.

Rebuild and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_daejeon_suwoongyo_bell_pavilion.py -- --review`.

## Next regional revision

Carry forward the first-roof drip groove on the Bonjeoksa Site Three-story Stone Pagoda in Taebaek. The dated field account identifies the groove, and the measured survey catalogue indexes the comparison on p. 85, the underside on p. 121 and the section on p. 123. The public field view leaves the depth and corner returns unresolved. Inspect the indexed survey sheets or an equivalent dated close-up before changing geometry. Repeat the roadside silhouette and low soffit checks. Preserve the 2.97 m published reconstruction estimate, the 340,684-byte and 6,300-triangle ceilings, one draw call and zero textures. The existing runtime entry is provisional. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [2017 field account](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

대전 유성구 추목동 수운교 종각을 블렌더에서 제작했다. 국가유산청 자료와 정면, 측면 사진에서 육각 지붕, 높은 화강암 기단, 정면 계단, 붉은 살창, 겹처마와 바깥으로 층층이 내민 공포를 확인했다. 등록 기록의 전체면적은 84 m²이며 모형의 평면 치수 산정에는 사용하지 않았다. 모형의 전체 크기, 기단 높이, 범종 지름은 사진을 바탕으로 한 추정치다. 단청, 공포 조각, 상륜 장식과 범종 문양은 단순화했고 글씨는 생략했다. 내보낸 GLB를 다시 불러와 지붕 귀 여섯 곳과 상륜, 계단 열한 단, 기단과 공포의 형상을 검사했다. 게임 배치는 기단 중심, 지면 높이와 계단 방위를 따로 확인할 때까지 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑의 첫 지붕돌 물끊기 홈을 기록했다. 실측 도면이나 날짜가 확인되는 근접 사진으로 홈의 깊이와 모서리 형상을 먼저 확인한다.
