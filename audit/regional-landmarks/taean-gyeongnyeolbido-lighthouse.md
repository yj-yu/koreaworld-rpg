# Gyeongnyeolbido Lighthouse, Taean / 태안 격렬비열도등대

[Daesan's aerial view](https://daesan.mof.go.kr/ko/page.do?menuIdx=3157) places the white round tower between low buildings on Bukgyeongnyeolbido. The [July 2025 summit view](https://www.dailycc.net/news/articleView.html?idxno=844437) confirms the island setting. Only the tower and entry steps are modeled. The island is distinct from [Ongdo](taean-ongdo-lighthouse.md), also in Taean. The [printed position](https://librewiki.net/wiki/격렬비열도등대) of 36°37′32.9″ N, 125°33′33.2″ E gives provisional WGS84 [125.559222, 36.625806]. The page's map marker differs. Keep unplaced until the plinth center, grade and door bearing are independently verified. Units are meters, +Y is up, local +Z faces the approach.

[Daesan](https://daesan.mof.go.kr/ko/page.do?menuIdx=3158) gives 17.2 m. The [Lighthouse Directory, KR-3288](https://www.ibiblio.org/lighthouse/krtaea.htm) gives 14 m and distinguishes the previous hexagonal tower. [KATON](https://www.katon.or.kr/page/37) lists a 9.7 m hexagon, inconsistent with the visible round shaft. Neither round-tower height has clear endpoints. Taking 17.2 m to the rod tip is an estimate. The shaft narrows from 4.42 to 3.36 m across below a 5.70 m gallery. The flared base, 1.12 m arch span, window spacing, rail divisions, ladder position, lens and finishes are visual estimates. The rear is unresolved. No station buildings, interior access or active light are included.

## Blender views / 블렌더 대조

- Compare the [approach](taean-gyeongnyeolbido-lighthouse-approach.jpg) and [entrance](taean-gyeongnyeolbido-lighthouse-entrance.jpg) with the [April 2011 oblique](https://www.ibiblio.org/lighthouse/photos/Korea2/Gyeongnyeolbido_KRTAEA.jpg). Two narrow windows align above the arched recess. Sloping cheeks flank short steps up to the circular base. The doorway was open in the photograph, so the closed leaf and hardware are illustrative.
- Compare the [gallery](taean-gyeongnyeolbido-lighthouse-gallery.jpg) with the [May 2018 summit photograph](https://www.korea.kr/newsWeb/resources/attaches/2018.05/17/25%282%29.jpg) in the [field report](https://www.korea.kr/news/policyNewsView.do?newsId=148850784). The outer rail has a horizontal middle ring. The ladder rises left of the window axis past the smaller drum to the domed cap. The exact rung count and roof fittings are uncertain.
- Rebuild with `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_taean_gyeongnyeolbido_lighthouse.py`. On reimport, rays sample both sides of the arch lip at three offsets, the door, window recesses, taper, gallery edge, rod tip and all 14 modeled rungs. The three Cycles cameras are illustrative. The focused check passed at 862,268 bytes, 28,552 triangles, four draws, zero images and 5.80 x 17.20 x 6.43 m, base Y=0.

대산지방해양수산청 사진과 2025년 7월 공개된 전경에서 북격렬비도 정상의 흰 원형 등탑을 확인했다. 옹도등대와 별개다. 리브레 위키의 표기 좌표와 지도 표시가 달라 [125.559222, 36.625806]은 임시값이다. 기단 중심과 지면 높이, 출입구 방위를 확인하기 전까지 배치하지 않는다. 미터 단위로 기단 중심을 원점에 두고 +Y를 위쪽, +Z를 계단 쪽으로 잡았다.

대산청의 17.2 m와 등대 목록의 14 m는 측정 기준이 불분명하다. 한국항로표지기술원의 육각형 9.7 m 기록은 사진 속 원형 등탑과 다르다. 바닥부터 맨 위 막대까지 17.2 m, 몸체 지름 4.42 m에서 3.36 m, 전망대 지름 5.70 m, 아치 폭 1.12 m는 추정이다. 2011년 4월 사진에서 계단과 아치, 세로로 정렬된 창 두 개를, 2018년 5월 사진에서 난간 중간 가로대와 사다리, 둥근 지붕을 대조했다. 다시 불러온 모형에서 아치 경계 세 곳의 안팎, 문과 창의 깊이, 몸체와 전망대, 막대 끝과 사다리 발판 14개를 광선으로 검사했다. 뒤쪽 개구부는 확인되지 않았고 닫힌 문과 등명기, 난간 간격은 추정이다.

## Next revision / 다음 수정

Review [Boseong Beolgyo Honggyo](boseong-beolgyo-honggyo.md) against the [October 2012 views](https://dapsa.kr/blog/?p=48137) and [August 2015 elevation](https://www.hiks.or.kr/img/newsletter/newsletter146_img3.jpg). The arch lips obscure the dragon roots. Require a dated underside view separating the central and broad outer carvings from their arch stones before revising the estimated 0.47 m drop. Retain the three unequal spans and ceilings of 1,158,292 bytes, 16,172 triangles and one draw.

다음은 보성 벌교 홍교다. 2012년 10월과 2015년 8월 사진에서 홍예 가장자리가 용두석 윗부분을 가린다. 가운데와 넓은 바깥 홍예의 조각이 돌에서 갈라지는 지점을 촬영일이 확인된 하부 사진으로 대조한 뒤 돌출 길이 추정값 0.47 m를 재검토한다. 세 경간의 차이를 유지하고 1,158,292바이트, 삼각형 16,172개, 드로 콜 1회 이내로 제한한다.
