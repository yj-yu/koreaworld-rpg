# Buseoksa flagpole supports, Yeongju / 영주 부석사 당간지주

[Heritage record and map / 국가유산포털 지도](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123702550000) |
[AKS dimensions and oblique / 한국민족문화대백과사전 치수와 사선 사진](https://encykorea.aks.ac.kr/Article/E0024298) |
[Yeongju city / 영주시](https://www.yeongju.go.kr/open_content/tour/page.do?cmd=2&code_uid=266&con_uid=629&mnu_uid=11838) |
[Dated views / 촬영일이 있는 사진](https://dapsa.kr/blog/?p=46052)

At the lower temple approach in Bukji-ri, the plain inner faces frame a clear gap above a single socket stone. The 28 October 2022 obliques show the taper, open inner notches and transition to rough feet. The 8 December 2017 close view shows a sloping lower edge on the stone between them. The first flat underside lost this slope. The revised block rises to the right in the front view and has an estimated inset contact surface. The dates follow the photo stamps. Photos served only for visual comparison.

영주 북지리 부석사 진입로 아래쪽에서 보면 장식 없는 두 안쪽 면 사이에 받침돌 하나가 있다. 사진에 찍힌 날짜를 기준으로 2022년 10월 28일 사선 사진에서 위로 좁아지는 기둥과 안쪽 홈, 거친 아랫부분을 대조했다. 2017년 12월 8일 근접 사진에서 받침돌 하단이 기울어 보인다. 처음 평평하게 만든 하단을 정면에서 오른쪽으로 올라가게 고치고 지면과 닿는 부분은 안쪽으로 들여 추정했다. 사진은 눈으로만 대조했다.

## Dimensions and checks / 치수와 확인

AKS gives 4.28 m height, 1 m separation, 54 mm edge bands and a 51 mm central band descending from the break in the double curve. AKS and the city describe a 300 mm circular hole. Estimated dressed sections narrow from 0.62 by 0.73 m to 0.45 by 0.59 m. Relief up to 13 mm, 180 by 190 by 180 mm inner slots, twelve simplified lotus lobes, socket depth, stone wear and colors are estimates. No lost platform or pole reconstructed.

백과사전은 높이 4.28 m, 간격 1 m, 가장자리 띠 폭 54 mm, 두 곡선이 만나는 곳에서 내려오는 가운데 띠 폭 51 mm를 기록한다. 백과사전과 영주시가 밝힌 원공 지름은 300 mm다. 다듬은 부분의 단면은 아래 0.62 x 0.73 m에서 위 0.45 x 0.59 m로 좁아지게 추정했다. 최대 13 mm의 돋을새김, 안쪽 홈 180 x 190 x 180 mm, 단순화한 연꽃잎 12개, 원공 깊이, 마모와 색은 추정이다. 사라진 기단과 깃대는 복원하지 않았다.

[Front / 정면](yeongju-buseoksa-flagpole-supports-front.jpg) |
[Approach / 진입로](yeongju-buseoksa-flagpole-supports-approach.jpg) |
[Crown / 머리](yeongju-buseoksa-flagpole-supports-crest.jpg) |
[Socket / 받침돌](yeongju-buseoksa-flagpole-supports-socket.jpg)

Blender reimport rays checked the gap at three heights, outward fall at five points per crown, both slot floors, backs and cheeks, three raised strips on each broad face, bore radius and ground contact. Keep unplaced pending survey of the midpoint, grade and bearing. The map pin [128.685641, 36.997383] is provisional. Local X follows the reported east-west pair, with +Z as the review front and Y=0 at ground.

블렌더에서 내보낸 파일을 다시 불러와 세 높이에서 간격을, 머리마다 다섯 곳에서 바깥으로 낮아지는 곡선을 검사했다. 두 홈의 바닥과 안쪽 벽, 양옆 면, 넓은 면마다 세 줄의 돌출부, 원공 반지름과 지면 접촉도 확인했다. 지도 좌표 [128.685641, 36.997383]는 임시값이다. 기록상 동서 방향을 X축으로 잡고 검토 정면은 +Z, 지면은 Y=0으로 두었다. 중심과 지면 높이, 방위 확인 전까지 배치하지 않는다.

## Integration checks / 통합 검증

This model has no game placement. The nearest mapped wall is about 52.5 game meters from the provisional pin. At 36 points on a 1.3 m radius, the game's terrain varies by about 0.25 m. These readings use the local map at [b46aa2439](https://github.com/yj-yu/koreaworld-rpg/commit/b46aa2439a7d61b250fa29b68df4a981392878d7). The existing Muryangsujeon and stone lantern are separate entries more than 220 game meters from this locator. Measure the tilt and exposed lower edge of the socket block.

게임에는 배치하지 않았다. 임시 좌표에서 가장 가까운 게임 건물 벽까지 약 52.5 m다. 반경 1.3 m 원주에서 게임 지형 높이를 36곳에 걸쳐 확인한 결과 최고점과 최저점 차이는 약 0.25 m다. 실제 지면 높이는 현장 확인이 필요하다. 기존 무량수전과 석등은 게임에서 이 기준점과 220 m 이상 떨어진 별도 항목이다. 받침돌 기울기와 아랫면의 노출 범위를 확인해야 한다.

The [generator](../../scripts/blender/gen_hero_yeongju_buseoksa_flagpole_supports.py) exports the GLB and applies the project watermark with Node.js. Run Blender in background mode with the generator, then append `-- check` to test the saved file without rendering. Use `-- review` to regenerate the views. The linked images come from the [original contribution](https://github.com/yj-yu/koreaworld-rpg/commit/a8cec4db3122c42bb8d3b94151b099f07f66e72b) and show the earlier surface finish.

The Blender 4.3.2 rebuild uses 1,039,220 bytes, 39,118 triangles, one draw and no textures. Blender reimport and 48 Three.js rays checked the geometry. Both registry and blind watermark checks passed.

생성기를 실행하면 GLB를 내보낸 뒤 Node.js로 프로젝트 워터마크를 적용한다. 같은 명령 뒤에 `-- check`를 붙이면 렌더링 없이 저장 파일을 검사한다. `-- review`는 렌더도 다시 만든다. 위에 연결한 이미지는 원본 기여 당시의 표면을 보여 준다.

Blender 4.3.2에서 다시 생성한 파일은 1,039,220바이트, 삼각형 39,118개, 드로 콜 1회, 텍스처 0개다. 블렌더 재반입과 Three.js 광선 48개로 형상을 확인했고 등록 목록을 사용한 검사와 독립 워터마크 검사를 통과했다.
