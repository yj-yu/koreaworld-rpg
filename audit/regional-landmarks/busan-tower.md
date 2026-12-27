# Busan Tower (부산타워)

One exterior landmark in Yongdusan Park, Jung-gu, Busan. Baseline `6869f5e4` contained no dedicated tower GLB, contribution manifest or hero placement under the searched names and IDs. The regional worktree had no pending edits in the contribution directories. The asset wishlist and its comments, open proposals and pull requests, and local and tracked asset trees showed no competing Busan Tower contribution. PR #71 covers Cheomseongdae in a separate worktree. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open landmark PR](https://github.com/yj-yu/koreaworld-rpg/pull/71)

## Evidence

- **Reported overall height: 120 m.** Busan Metropolitan City and the Korea Tourism Organization give the same figure. Jung-gu also reports a site altitude of 69 m above sea level. Its vertical datum and correspondence to the tower threshold are unspecified, so the GLB uses a local ground plane. [Busan Metropolitan City](https://www.busan.go.kr/eng/park09) [VisitKorea](https://english.visitkorea.or.kr/svc/contents/rmsCsulView.do?menuSn=958&vcontsId=219689) [Jung-gu](https://www.bsjunggu.go.kr/eng/index.junggu?menuCd=DOM_000001202002001000)
- **Provisional origin: 129.03223 E, 35.10129 N (WGS84).** The point is a rounded visual center of the main curved portion of OpenStreetMap way 480601129, version 33 (2025-12-06). The named shape includes irregular extensions. The Wikidata point sits about 10 m southeast, so the site anchor needs confirmation against a georeferenced overhead view or survey. Only the provisional point is carried into the manifest. [Way history](https://www.openstreetmap.org/way/480601129/history) [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright) [Wikidata Q490777](https://www.wikidata.org/wiki/Q490777)
- **Qualitative exterior references.** The VisitKorea overview photo (capture date and camera pose unknown) shows the slim shaft, wider observation deck, eaves and finial together with neighboring park buildings. The 2018-10-13 park photo by bryan... (CC BY-SA 2.0) looks northwest from southeast of the shaft and shows the crown above the separate bell pavilion. Yeong-Nam's 2016-08-30 street photo (CC BY-SA 2.0) shows the shaft taper and crown from below, with the lower approach partly obscured. The photos were viewed for architectural reference. The geometry and materials were authored from scratch in Blender. [VisitKorea overview photo](https://tong.visitkorea.or.kr/cms/resource/29/3456129_image2_1.jpg) [Park approach](https://commons.wikimedia.org/wiki/File:Busan_Tower_Busan_(45023979954).jpg) [Street approach](https://commons.wikimedia.org/wiki/File:In_late_summer_(29385325145).jpg)

## Modeled estimates

| Component | Model dimensions or interpretation |
| --- | --- |
| Podium | 21.58 m across X and Z at the broadest tier, 6.3 m high. Simplified as a compact stepped volume. |
| Shaft | Approx. 8.5 m diameter at the lower shaft and 7.6 m at the upper shaft. The collar begins 96 m above local ground. |
| Observation deck and roof | Octagonal interpretation. Eaves span 20.9 m corner to corner. The 120 m envelope includes the finial. |
| Finishes | Estimated warm white concrete, muted glazing and reddish spandrels. Bay count, jointing, roof profile and exact finishes are approximate. |

## Original export

- Blender 5.3 exported one mesh with five material primitives. The first GLB was 121 KiB with 2,420 triangles and zero images. It spanned 21.58 × 120 × 21.58 m with its base centered at local Y=0. Local +Z is a flat crown face for preview. No geographic bearing is assigned.
- The landmark-only validator and manifest checker both passed with zero warnings. Two CPU Cycles previews of the reimported GLB checked the low-view silhouette and the crown close-up against the source views qualitatively. Camera poses were illustrative. The elevation coverage is partial at podium level.

## Plaza wall and approaches, model at 6c11086b76

The model now includes a hall and plaza. Its [builder](../../scripts/lib/nampo/tower.mjs) estimates the shaft position from an aerial view. The registry uses 129.0322959 E, 35.1011458 N, a baked height of 44.70 m, a 56 m exclusion radius and a polygon. The lowest 15 vertices in plan belong to the buried wall foot at local Y = -11 m. Measuring that ring tests wall coverage. It cannot verify the elevation of the walking surface.

Run `node tests/busan-tower-ground.mjs` for the offline checks. Build with `npm run build`, then run `UI_BROWSER_CHANNEL=chrome node scripts/regional-landmarks/busan-tower-ground.mjs` with Chrome installed. Omit the variable for Playwright Chromium with SwiftShader. Keep the three views and samples.json together. Check the terrain tile flags before comparing runs.

The plaza, overhead and north views agreed in Chrome. The game reported 44.58 m at the centre and no ordinary roof at the centre or the 15 foot samples. The foot was 6.02 to 15.29 m below terrain. The sampled terrain tile reported no fallback. These are game measurements. A surveyed ground control point with a vertical datum is still needed.

Each ray retains the original 37 independent probes from 16 to 52 m. The `blocked` field includes all collisions. The `plaza` field lists distances inside the transformed polygon or within the player's 0.4 m radius of its edges. Only hits outside that mask appear in `blockedOutside`. The mask is horizontal and does not identify the object responsible for a collision. A clear sample does not prove a continuous walkable route.

| Direction / 방향 | Plaza / 광장 | Outside / 외부 | Blocked outside / 외부 충돌 |
| --- | ---: | ---: | ---: |
| N | 8 | 29 | 0 |
| NE | 28 | 9 | 0 |
| E | 35 | 2 | 0 |
| SE | 25 | 12 | 0 |
| S | 26 | 11 | 0 |
| SW | 8 | 29 | 0 |
| W | 2 | 35 | 0 |
| NW | 6 | 31 | 0 |
| Total / 합계 | 138 | 158 | 0 |

## 광장 옹벽과 접근로, 6c11086b76 모델

항공 사진으로 추정한 탑 중심은 동경 129.0322959도, 북위 35.1011458도다. 등록 지형 높이는 44.70 m이며 주변 건물 제외 반경은 56 m이고 다각형도 있다. 새 모델의 최하단 15점은 광장 옹벽의 매립부다. 이 점들로 보행면의 실제 표고를 판단할 수 없다.

오프라인 검사는 `node tests/busan-tower-ground.mjs`로 실행한다. `npm run build` 후 위 Chrome 명령으로 광장, 상공, 북쪽을 촬영한다. 세 시점의 게임 측정값이 일치했다. 중심 높이는 44.58 m이고 중심과 옹벽 하단 15점에 일반 건물 지붕이 없었다. 옹벽 하단은 지형 아래 6.02~15.29 m였다. 표본 타일에서 대체 지형 사용 기록은 없었다. 실제 표고 검증에는 수직 기준면이 알려진 측량점이 필요하다.

각 방향 16~52 m를 1 m 간격으로 검사한다. 전체 충돌 기록을 유지하면서 회전과 이동을 적용한 광장 내부와 경계에서 0.4 m 이내인 표본을 따로 분류한다. 외부 158점에서는 충돌이 없었다. 평면 분류만으로 충돌 원인이나 연속 보행 가능 여부를 단정할 수 없다.

## Historical placement, 2026-12-20

The tower is **provisionally placed**. The earlier export figures above describe the original shell. The shipped asset is 101,248 bytes with 2,328 triangles, five material primitives and no images. Its local base and top are 0 and 120 m. The [world registry](../../public/data/world-static.json) uses the estimated WGS84 anchor, `est=1`, a 12 m exclusion radius and a baked height of 42.38 m. The [model record](../../public/data/landmarks-meta.json) has `approxDims=true`, `ry=0`, `yOff=-2` and a nominal 1,840 m near range. The bearing and the site elevation still need independent verification.

### Reproduce the baseline for [#106](https://github.com/yj-yu/koreaworld-rpg/issues/106)

1. Run `node tests/busan-tower-ground.mjs` offline to check the registry, base vertices, rotation, terrain handling and signed gaps.
2. With Chromium installed for Playwright, run `npm run build` and `node scripts/regional-landmarks/busan-tower-ground.mjs`. The tool writes three screenshots and `samples.json` to the temporary directory it prints. It never rewrites placement or collision. Retain the camera coordinates for any later comparison.
3. Compare the plaza and north approaches at 1.7 m eye height and the elevated view. Check for missing terrain, camera displacement and successful zoom 14 tile responses before comparing heights. A streamed terrain tile may contain fallback values. All numbers below are game measurements from builds based on `f777482ac` and `e91effbb4`, in metres.

| Sample / 표본 | Y or range / 높이 또는 범위 |
| --- | ---: |
| Coarse overview at shaft / 중심 개괄 지형 | 37.99 |
| Loaded `heightAt` at shaft / 로드된 중심 지형 | 42.33 |
| Rendered base / 모델 바닥 | 40.33 |
| Collision box corners NW, NE, SE, SW / 충돌 상자 북서, 북동, 남동, 남서 | 37.85, 42.13, 45.27, 40.75 |
| Base minus terrain at 16 GLB vertices / 실제 모델 바닥 16개 꼭짓점과 지형의 높이 차 | -4.55 to +1.10 |
| Overlapping roof at shaft / 중심을 덮는 지붕 | 61.41 |

The three views agreed across both runs. The initial camera settle flag was false. The subsequent samples used the visible near mesh, synchronized terrain and loaded chunk with no reported DEM misses. The [landmark manager](../../src/landmarks/index.js) re-seats the mesh on loaded terrain plus the offset. Five of the 16 vertices sit above the ground. The largest gap is northwest, the deepest burial southeast. The square collision corners are outside the actual podium. The collision top at 162.33 m is 2 m above the rendered tip.

A second building covers the shaft center and nine base vertices. Its roof hides the podium from the plaza. The [regional filter](../../src/korea-stream.js) checks the mean of the footprint vertices against the [circular exclusion](../../src/districts.js). For the roof outline that mean is 32.11 m from the shaft, outside 12 m. Player-sized probes spaced 1 m apart from 16 to 52 m encountered collisions at all 37 samples south and southeast and 34 east. North and west were clear at the tested points. These are discrete probes. A complete walking route still needs testing.

### Remaining evidence

The [city article](https://www.busan.go.kr/news/storyreport/view?dataNo=58861) reports 69 m altitude and 120 m height. The altitude lacks a specified control point and vertical datum. Do not add the 26.62 m difference to the baked elevation. Obtain dated, georeferenced ground control for the shaft and podium. Reconcile the actual base, adjoining structures, crown orientation and plaza access against the [park plan notice 2024-343](https://www.eum.go.kr/web/gs/gv/gvGosiDet.jsp?chrgorg=&enddt=&geul_yn=&gihyung_yn=&gosino=&mobile_yn=&pageNo=264&prj_cat_cd=&prj_nm=&selSggCd=26&select2=2600000000&select_3=&seq=597839&silsi_yn=&startdt=&zonenm=) and dated views before adjusting geometry, terrain or exclusions. Keep the original height and asset budgets.

I inspected the two revised drawings issued by Busan Metropolitan City on 2024-10-23. The 1:1,000 overall plan places facility 6-1 north of the central plaza, with a path around it. The octagonal outline spans about one fifth of the 100 m scale bar, roughly 19 to 20 m. The plan does not identify that outline as the base of the tower. The 21.58 m model podium remains an estimate. The sheet labelled 1:300 covers the southern entry, wall fountain and stairs. It omits the tower. Neither drawing establishes the shaft or corner elevations with a vertical datum. The drawings were consulted visually only. Check reuse terms separately before any redistribution.

## 이전 모델의 배치와 검증 방법, 2026-12-20

부산타워는 용두산공원에 **추정 배치**돼 있다. 위의 초기 제작 기록과 달리 배포 모델은 101,248바이트, 삼각형 2,328개, 재질 5개다. 높이는 120 m다. 등록 위치는 동경 129.03223도, 북위 35.10129도다. 등록 지형은 42.38 m, 모델 높이 보정은 -2 m, 회전은 0이다. 실제 기단의 높이와 방위는 아직 확인되지 않았다.

1. `node tests/busan-tower-ground.mjs`로 등록 위치, 기단 꼭짓점, 회전, 기울기와 지형 누락 처리를 검사한다.
2. Playwright용 Chromium을 설치한 환경에서 `npm run build` 후 `node scripts/regional-landmarks/busan-tower-ground.mjs`를 실행한다. 출력된 임시 폴더에 광장과 북쪽에서 바라본 눈높이 1.7 m 화면, 상공 화면, `samples.json`이 남는다. 다음 비교 때 카메라 좌표와 지형 타일 응답, 대체 지형 사용 여부를 확인한다.
3. 위 표는 두 번의 실행과 세 시점에서 일치한 게임 측정값이다. 최초 카메라 대기 시점에는 장면 로딩이 끝나지 않았다. 이후 지형과 모델 높이가 동기화되고 청크와 근접 모델이 로드된 상태에서 측정했다. 실제 기단 꼭짓점 16개 중 5개가 지형 위에 뜬다. 북서쪽은 최대 1.10 m 뜨고 남동쪽은 최대 4.55 m 묻힌다. 사각형 충돌 범위의 모서리는 실제 기단 밖에 있다. 충돌 상단은 모델 꼭대기보다 2 m 높다.

일반 건물 지붕이 중심과 기단 꼭짓점 9개를 덮는다. 건물 외곽 꼭짓점의 평균 위치는 타워 중심에서 32.11 m 떨어져 반경 12 m의 제외 기준을 벗어난다. 중심에서 16~52 m 구간을 1 m마다 검사했다. 남쪽과 남동쪽은 37곳 모두, 동쪽은 34곳에서 충돌했다. 북쪽과 서쪽은 표본에서 충돌이 없었지만 실제 보행 경로를 따로 검증해야 한다.

[부산시보](https://www.busan.go.kr/news/storyreport/view?dataNo=58861)의 해발 69 m는 기준점과 수직 기준면이 명시되지 않았다. 등록값과의 차이 26.62 m를 그대로 더하지 않는다. 측량 시점과 기준면이 있는 기단 중심 및 외곽 표고, 공원 조성계획 도면, 촬영 시점이 확인되는 사진으로 기단과 주변 건물, 전망대 방향, 광장 접근로를 대조해야 한다.

부산광역시 고시 제2024-343호(2024-10-23)의 변경 도면 두 장을 열람했다. 축척 1:1,000 총괄도에서 시설 6-1 부산탑전망대는 중앙광장 북쪽에 있고 산책로가 바깥을 돈다. 팔각형 표시는 100 m 축척 막대의 약 5분의 1로 19~20 m 정도다. 기단 외곽이라는 표기가 없어 모델 폭 21.58 m는 추정값으로 유지한다. 1:300으로 표시된 부분도는 남쪽 출입부, 벽천, 계단을 보여 주며 타워는 범위 밖이다. 두 도면에서 기단 중심과 외곽의 측량 표고, 수직 기준면을 확인할 수 없다. 도면은 시각 대조에만 사용했고 재배포 시 이용 조건을 따로 확인해야 한다.
