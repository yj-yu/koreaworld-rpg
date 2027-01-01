# Daechang-ri, Gangneung / 강릉 대창리 당간지주

The [KHS record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200820000&ctptUid=13898859667515200152) and [AKS description](https://encykorea.aks.ac.kr/Article/E0001084) identify the pair at Okcheon-dong 334. Use the [KHS map point](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200820000) [128.901237, 37.760907] only for review. AKS gives 5.10 m height, 1 m separation and a north-south alignment. Keep the ground midpoint unplaced until grade, center and azimuth are surveyed.

[AKS front](https://devin.aks.ac.kr/image/d08b8703-fea9-4f78-99e8-22d7a8073996?preset=orig) shows plain shafts about three quarters as wide as the opening. The left shoulder rolls down farther in this view. Compare the [front render](gangneung-daechangri-flagpole-supports-front.jpg). The [AKS oblique](https://devin.aks.ac.kr/image/acff66f4-4254-4a6d-87c2-11778edf6f6f?preset=orig) and [KHS 1616285](https://www.heritage.go.kr/unisearch/images/treasure/1616285.jpg) show the dressed outer edges and a dark notch opening into the gap on the far stone. AKS dates the oblique to before 2016. The KHS image metadata reads 7 April 2010. Compare the [65 mm approach at 1.65 m](gangneung-daechangri-flagpole-supports-approach.jpg) and [pin seat](gangneung-daechangri-flagpole-supports-crest.jpg).

Estimated base sections of 0.78 by 1.06 m taper to 0.705 by 0.97 m. Shoulder drops of 0.54 and 0.38 m, 85 mm chamfers, weathering and both seat dimensions are estimates. The reverse faces are approximate. No pole, fence or conjectural footing is included.

Run Blender with `-b -P scripts/blender/gen_hero_gangneung_daechangri_flagpole_supports.py`, then repeat with `-- review`. Reimport rays found each inner face within 20 mm of 0.50 m from center at three heights. Four samples per crown descend outward. Each slot floor is at 4.82 m, with a back 0.74 m from center and cheeks 0.12 m either side of its axis. The exported mesh spans 2.57 by 5.11 by 1.07 m including roughness.

국가유산청과 한국민족문화대백과사전에서 강릉시 옥천동 334번지의 두 지주를 확인했다. 높이 5.10 m, 간격 1 m이며 남북으로 마주 본다. 지도 좌표 [128.901237, 37.760907]는 참고용이다. 지면 높이와 중심, 정확한 방위를 확인할 때까지 배치하지 않는다.

정면 사진에서 왼쪽 바깥 어깨가 더 낮게 둥글어지고, 2016년 이전 사선 사진과 2010년 4월 7일로 기록된 사진에서 바깥 모서리와 안쪽 간구가 보인다. 밑면 0.78 x 1.06 m, 어깨 낙차 0.54 m와 0.38 m, 모서리와 뒷면, 풍화 정도는 추정이다. 기단은 복원하지 않았다. 내보낸 모형을 다시 불러와 세 높이에서 간격을, 양쪽 네 지점씩에서 어깨 곡선을 확인했다. 추정한 간구의 바닥 높이 4.82 m와 너비 및 깊이 각 0.24 m도 확인했다.

## Integration checks / 통합 검증

This model has no game placement. The nearest mapped wall is about 12.5 game meters from the provisional pin. The nearest road edge is about 6.3 m away. At 36 points on a 1.4 m radius, the game's terrain varies by about 0.03 m. These readings use the local map at [b46aa2439](https://github.com/yj-yu/koreaworld-rpg/commit/b46aa2439a7d61b250fa29b68df4a981392878d7). Match the more rounded shoulder to the surveyed north or south post before assigning the front view to the site.

게임에는 배치하지 않았다. 임시 좌표에서 가장 가까운 게임 건물 벽까지 약 12.5 m다. 도로 가장자리까지는 약 6.3 m다. 반경 1.4 m 원주에서 게임 지형 높이를 36곳에 걸쳐 확인한 결과 최고점과 최저점 차이는 약 0.03 m다. 실제 지면 높이는 현장 확인이 필요하다. 정면 사진에서 더 둥글게 내려오는 지주가 실제 남북 어느 쪽인지 확인해야 한다.

The [generator](../../scripts/blender/gen_hero_gangneung_daechangri_flagpole_supports.py) exports the GLB and applies the project watermark with Node.js. Run Blender in background mode with the generator, then append `-- check` to test the saved file without rendering. Use `-- review` to regenerate the views. The linked images come from the [original contribution](https://github.com/yj-yu/koreaworld-rpg/commit/f68db3314df6742822845f84f072fb49aa1096fc) and show the earlier surface finish. A fixed seed keeps the estimated stone wear repeatable. Two consecutive builds produced the same SHA-256 digest.

The Blender 4.3.2 rebuild uses 902,616 bytes, 37,944 triangles, one draw and no textures. Blender reimport and 28 Three.js rays checked the geometry. Both registry and blind watermark checks passed.

생성기를 실행하면 GLB를 내보낸 뒤 Node.js로 프로젝트 워터마크를 적용한다. 같은 명령 뒤에 `-- check`를 붙이면 렌더링 없이 저장 파일을 검사한다. `-- review`는 렌더도 다시 만든다. 위에 연결한 이미지는 원본 기여 당시의 표면을 보여 준다. 돌 표면의 마모를 추정하는 난수 초깃값을 고정했다. 두 번 연속 생성한 파일의 SHA-256 값이 일치했다.

Blender 4.3.2에서 다시 생성한 파일은 902,616바이트, 삼각형 37,944개, 드로 콜 1회, 텍스처 0개다. 블렌더 재반입과 Three.js 광선 28개로 형상을 확인했고 등록 목록을 사용한 검사와 독립 워터마크 검사를 통과했다.
