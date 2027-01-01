# Sumanotap Pagoda of Jeongamsa Temple, Jeongseon

The hero inventory, asset manifests, generators and current art branches already contain both tier-two pavilions, Jecheon's Hanbyeongnu and Namwon's Gwanghallu. The clean worktree followed Goyang's Old Neunggok Station. Jeongseon has station assets, and the inventory and open work showed no Sumanotap asset or assignment. The open regional PR covers Busan Beomeosa. [Asset wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The pagoda stands on the retained mountain terrace behind Jeongamsa's Jeokmyeolbogung in Gohan-eup. The 2020 designation photograph shows the raised terrace, stone railing and stair arrival at the pagoda. The provisional hilltop locator [128.892565, 37.183062] (WGS84 longitude, latitude) is about 4 m from the Dongguk University archive pin and about 101 m from the Korea Heritage Service designation map pin. The academy identifies the door face as south. The GLB uses a centered, ground-level origin and local +Z toward that face. Exact footing center, terrace grade and true door azimuth require georeferenced verification before placement. The mesh covers the pagoda from the lowest base course through the finial. [Korea Heritage Service designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113203320000) [2020 heritage photograph](https://www.heritage.go.kr/unisearch/images/national_treasure/2021041309195400.jpg) [Tourism locator](https://ger.clubrichtour.co.kr/bbs/board.php?bo_table=datagokr_Kor&wr_id=9083) [Dongguk University archive](https://kabc.dongguk.edu/content/pop_view_bulpic?dataId=202205_HJI00450)

| Feature | Published evidence | Modeled interpretation |
| --- | --- | --- |
| Overall | Designation height 9 m, six foundation courses, seven stories and a finial. The KHS exhibition reports 3.04 m width. | 9.00 m high, 3.04 m square at the broadest foundation course. Applying the published width to that course, the square depth and individual course rises are interpretations. |
| First body and door | The Academy records a 1.78 m wide, 1.03 m high first body with 15 masonry courses. Its south face has a granite frame, a single stone leaf with a raised center line suggesting two leaves, and an iron pull. | First body uses those dimensions and course count. The jamb projection, leaf dimensions, setback and pull size are estimates. |
| Roof and crown | The Academy and Jeongseon County describe lower steps diminishing from 7 to 1 and upper steps from 9 to 3, corner bells, and a bronze finial. The public obliques show broad lower roofs, progressively narrower upper roofs and the tall narrow finial. | Estimated eave spans are 2.76, 2.46, 2.16, 1.86, 1.56, 1.28 and 1.02 m. The lower corners read as level in the model. Their slight local rise, individual bell survival, exact links and pierced bronze ornament require closer views. |

[Designation dimensions](https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000190750) [KHS exhibition](https://www.heritage.go.kr/DATA1/heritage/hub_img/html/cul_1113203320000.html) [Academy construction record](https://encykorea.aks.ac.kr/Article/E0050539) [Jeongseon County heritage record](https://www.jeongseon.go.kr/tour/jeongseontour/cultural_heritage?contentSeq=254753&mode=read)

## Blender verification

- The [approach render](jeongseon-jeongamsa-sumanotap-approach.jpg) checks the silhouette from the base to the crown. The 2019 low oblique shows the projecting eaves and corner bells. The elevated 2020 heritage photograph confirms the stack of seven roofs and slender metal finial. Perspective, grade and lighting differ across the reference views. [2019 low oblique](https://commons.wikimedia.org/wiki/File:%EC%88%98%EB%A7%88%EB%85%B8%ED%83%91.jpg) [2020 elevated oblique](https://www.heritage.go.kr/unisearch/images/national_treasure/2021041309195400.jpg)
- The [door and soffit render](jeongseon-jeongamsa-sumanotap-door-and-soffit.jpg) checks the granite frame, setback stone leaf and its center rib, plus the first eave's layered corbels. The Academy describes the leaf and its iron pull. The dated low oblique is used for the eave profile. [Academy construction record](https://encykorea.aks.ac.kr/Article/E0050539) [2019 low oblique](https://commons.wikimedia.org/wiki/File:%EC%88%98%EB%A7%88%EB%85%B8%ED%83%91.jpg)

Reimported GLB ray checks found seven eave spans, 28 lower and 42 upper roof steps, the recessed south leaf and solid masonry at the equivalent point on the rear. Bounds verified 3.04 x 9.00 x 3.04 m with a centered base at Y=0. The focused check passed at 1,412,608 bytes, 18,392 triangles, one draw call, zero textures and zero warnings. All geometry and vertex colors are original. Photographs were used for visual comparison.

Reproduce with `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_jeongseon_jeongamsa_sumanotap.py -- --review`.

## Next regional revision / 다음 지역 수정

Queue the north corner of the lower plinth on Gurye's Hwaeomsa Gakhwangjeon stone lantern. The 2013 survey identifies plain masonry near that corner. The existing model repeats paired recesses on all eight faces. Use the restoration footage to locate candidate seams, then confirm the extent with a compass-keyed elevation or close post-restoration north-corner view before editing. Compare a full courtyard silhouette and a matched low plinth view. Preserve the modeled 6.36 m height, the 224,108-byte and 8,932-triangle ceilings, one draw call, zero textures and the existing unplaced status. [Gurye survey notes](gurye-hwaeomsa-gakhwangjeon-lantern.md#lower-lotus-ornaments--하대석-귀꽃) [Restoration footage](https://www.youtube.com/watch?v=vJBIsSu6AGI)

## 한국어 요약

정선 정암사 수마노탑은 적멸보궁 뒤 산비탈의 석축 위에 있다. 지정 자료의 높이 9 m, 최대 너비 3.04 m, 기단 6단, 지붕 7층과 초층 탑신의 너비 1.78 m, 높이 1.03 m, 석재 15단을 반영했다. 남쪽 문틀과 한 장의 문비, 가운데 돌출선과 철제 문고리를 만들었다. 2019년과 2020년 사선 사진을 전체 윤곽과 대조하고, 다시 불러온 GLB에서 지붕의 위아래 층단과 남쪽 문의 깊이를 광선으로 검사했다. 각 층 처마 너비, 문 치수, 풍경과 상륜부 세부는 추정이다. 임시 좌표는 [128.892565, 37.183062]이며, 기단 중심과 접지 높이, 문 방향의 방위각을 확인할 때까지 배치를 보류한다. 다음 수정 순서는 구례 화엄사 각황전 앞 석등 하대석 북쪽 모서리다.
