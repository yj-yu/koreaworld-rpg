# Hongseong, Ogwan-ri flagpole supports / 홍성 오관리 당간지주

[Registry map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123405380000&pageNo=1_1_1_0) |
[KHS photographs and description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123405380000&ctptUid=13898859670592200407) |
[2017 survey drawings](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748266347900426&ctptNo=1123405380000&ctptUid=13898859670592200407) |
[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0064170)

## Evidence and scale

The map point [126.668059929059, 36.6036916608023] locates the monument provisionally. The Academy describes an east-west pair. Check the exact azimuth, socket center and current grade before placement. The GLB uses meters with Y up, origin under the bore at grade and +Z toward the pointed end. No pole survives.

KHS reports 4.8 m height and 0.78 m separation. The Academy reports 4.7 m. Sheet 05 shows about 4.66 m from its ground line to the taller crown. The model follows that elevation and uses the KHS gap near the feet. The reason for the height difference is uncertain. Sheets 04 and 06 show the unequal foot depths and a socket stone about 2.38 m long. Its irregular outline, 0.31 m bore diameter, 0.182 m recess, 0.028 m rib projection, paired 0.11 m wide pin cuts, stone colors and wear are estimates. The buried portions are omitted.

## Export review

- [Approach](hongseong-ogwanri-flagpole-supports-approach.jpg). KHS views 2 and 3 and sheet 05 show near-vertical inner edges and outward flares above exposed rough feet. Four outer samples per post narrow steadily toward the rounded heads. The taller head reaches 4.66 m.
- [Crown](hongseong-ogwanri-flagpole-supports-crown.jpg). KHS views 4 and 5 show the narrow outer ornament. Sheet 09 shows the inner cut. Rays at 2 m found both raised lines on each post about 0.024 m proud of the center. Each pin seat opens inward with its floor 0.215 m below the crown.
- [Socket](hongseong-ogwanri-flagpole-supports-socket.jpg). Sheet 04 shows a round seat between the posts and a tapering projection toward the viewer. Four vertical samples hit the floor at 0.30 m and lip at 0.482 m. The archive photos have no confirmed capture date. All three images here are renders of the reimported GLB.

Run Blender with `-b --python-exit-code 1 -P scripts/blender/gen_hero_hongseong_ogwanri_flagpole_supports.py` to build, then append `-- review` to check and render. The focused validator measured 2.62 x 4.66 x 2.40 m, base Y=0.

## 근거와 검증

국가유산포털 좌표 [126.668059929059, 36.6036916608023]는 임시 위치다. 한국민족문화대백과사전은 두 지주가 동서로 마주 선다고 설명한다. 간대 구멍 중심 아래 지면이 원점이고 Y축이 위, +Z가 간대의 긴 돌출부 방향이다. 중심, 방위각과 현재 지면을 확인할 때까지 배치하지 않는다.

국가유산청은 높이 4.8 m와 간격 0.78 m, 백과사전은 높이 4.7 m를 제시한다. 높이 차이의 원인은 확인되지 않았다. 2017년 실측도 05의 지면 기준 높이 약 4.66 m와 하부 간격 0.78 m를 적용했다. 도면 04와 06에서 서로 다른 지주 하부 폭과 약 2.38 m 길이의 간대를 확인했다. 구멍 지름 0.31 m와 깊이 0.182 m, 세로띠 돌출량, 간구 치수, 풍화와 색상은 추정이다. 땅속 부분은 생략했다.

촬영일이 확인되지 않은 국가유산청 사진 2, 3과 정면도에서 위로 좁아지는 윤곽을, 사진 4, 5와 도면 09에서 바깥쪽 두 줄과 안쪽 홈을 대조했다. GLB를 다시 불러와 세 방향으로 렌더링하고 광선으로 양쪽 지주의 높이별 폭, 두 줄의 돌출, 간구 바닥과 원형 구멍의 단차를 확인했다.

## Integration checks / 통합 검증

This model has no game placement. The nearest mapped wall is about 13.5 game meters from the provisional pin. The nearest road edge is about 7.7 m away. At 36 points on a 1.9 m radius, the game's terrain varies by about 0.03 m. These readings use the local map at [b46aa2439](https://github.com/yj-yu/koreaworld-rpg/commit/b46aa2439a7d61b250fa29b68df4a981392878d7). Verify both exposed foot heights and the bearing of the longer socket projection against the 2017 survey.

게임에는 배치하지 않았다. 임시 좌표에서 가장 가까운 게임 건물 벽까지 약 13.5 m다. 도로 가장자리까지는 약 7.7 m다. 반경 1.9 m 원주에서 게임 지형 높이를 36곳에 걸쳐 확인한 결과 최고점과 최저점 차이는 약 0.03 m다. 실제 지면 높이는 현장 확인이 필요하다. 두 밑동이 드러난 높이와 간대의 긴 돌출부가 향하는 방위를 2017년 도면과 대조해야 한다.

The [generator](../../scripts/blender/gen_hero_hongseong_ogwanri_flagpole_supports.py) exports the GLB and applies the project watermark with Node.js. Run Blender in background mode with the generator, then append `-- check` to test the saved file without rendering. Use `-- review` to regenerate the views. The linked images come from the [original contribution](https://github.com/yj-yu/koreaworld-rpg/commit/f256f84ffcd8d53fbe7b9f3ce34c25ae3a27bb32) and show the earlier surface finish.

The Blender 4.3.2 rebuild uses 1,091,332 bytes, 44,802 triangles, one draw and no textures. Blender reimport and 28 Three.js rays checked the geometry. Both registry and blind watermark checks passed.

생성기를 실행하면 GLB를 내보낸 뒤 Node.js로 프로젝트 워터마크를 적용한다. 같은 명령 뒤에 `-- check`를 붙이면 렌더링 없이 저장 파일을 검사한다. `-- review`는 렌더도 다시 만든다. 위에 연결한 이미지는 원본 기여 당시의 표면을 보여 준다.

Blender 4.3.2에서 다시 생성한 파일은 1,091,332바이트, 삼각형 44,802개, 드로 콜 1회, 텍스처 0개다. 블렌더 재반입과 Three.js 광선 28개로 형상을 확인했고 등록 목록을 사용한 검사와 독립 워터마크 검사를 통과했다.
