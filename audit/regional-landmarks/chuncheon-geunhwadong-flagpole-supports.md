# Geunhwa-dong flagpole supports, Chuncheon / 춘천 근화동 당간지주

[Approach / 전경](chuncheon-geunhwadong-flagpole-supports-approach.jpg), [Crown / 간구](chuncheon-geunhwadong-flagpole-supports-crown.jpg), [Socket / 간대석](chuncheon-geunhwadong-flagpole-supports-socket.jpg)

## Evidence / 근거

The [Korea Heritage Service record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123200760000&ctptUid=13898859667455200147) and [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0058004) give 3.52 m. The model uses the exposed post height above the paving. The [portal pin](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123200760000) gives provisional WGS84 [127.721659, 37.892072]. The local origin is between the feet, +Y up, +Z facing the review camera. The published east-west pairing does not resolve exact rotation. Verify the midpoint, paving elevation and bearing before placement.

Compare the [undated agency oblique](https://www.heritage.go.kr/unisearch/images/treasure/1616243.jpg) with [11 October 2023 views 5, 6, 7 and 13](https://sm-sunny.tistory.com/entry/춘천근화동-당간지주). The front shows the taper and outward quarter rounds. The side looks almost flat. The oblique reveals an open rectangular notch on the inner lip. The close view shows a dark, worn block with a low octagonal upper stone and circular recess. The academy describes 16 upright petals and two recessed panels on each broad lower face. Wear obscures their contours, so the relief is shallow and approximate. The absent pole, modern paving, markers and fence are excluded.

국가유산청과 한국민족문화대백과사전의 높이 3.52 m를 포장면 위 지주 높이로 적용했다. 국가유산포털의 임시 경위도는 [127.721659, 37.892072]다. 두 지주 밑동 사이가 원점이며 +Y가 위, +Z가 검토용 정면이다. 동서로 마주 본다는 기록만으로 정확한 방향을 정할 수 없어 중심점, 포장면 높이와 방위를 확인할 때까지 배치하지 않는다.

촬영일 미상의 국가유산청 사선 사진과 2023년 10월 11일 사진 5, 6, 7, 13을 대조했다. 위로 좁아지는 지주의 바깥쪽 곡선은 정면에서 뚜렷하고 옆에서는 거의 평평해 보인다. 안쪽 윗면에는 사각 간구가 열려 있다. 어두운 간대석의 팔각 윗돌과 둥근 구멍을 확인했다. 문헌에 기록된 연꽃잎 16개와 아랫돌 앞뒤의 안상 두 개씩은 마모가 심해 얕은 부조와 음각으로 추정했다. 사라진 당간과 주변 포장, 표석, 울타리는 제외했다.

## Geometry / 형상 검증

Estimated XYZ envelope 1.81 x 3.52 x 0.78 m. Only height is source-backed. The 0.74 m gap, 0.148 m slot width, 0.17 m slot drop, 0.228 m bore diameter, stone colors and weathering are estimates. On reimport, a single cap polygon flattened one shoulder. Separate strips restore the arc. At 0.41 and 0.71 m from center, the right crown now reads 3.520 and 3.349 m instead of 3.485 and 3.280 m. Both sides pass four profile samples, three shaft levels and seat and ground probes. Radial rays check 16 petal peaks against their margins. Additional rays check the two panel pairs and the rim and floor of the socket.

모형의 가로, 높이, 깊이는 1.81 x 3.52 x 0.78 m다. 높이 외에는 추정값이다. 지주 간격 0.74 m, 간구 폭 0.148 m와 깊이 0.17 m, 구멍 지름 0.228 m, 색과 마모 정도를 추정했다. 윗면을 여러 띠로 나누어 한쪽 곡선이 눌리던 문제를 고쳤다. 중심에서 0.41 m와 0.71 m 떨어진 오른쪽 높이는 3.485 m와 3.280 m에서 3.520 m와 3.349 m로 바뀌었다. 다시 불러온 양쪽 지주의 곡선 네 지점, 몸체 세 높이, 간구와 접지면을 검사했다. 광선으로 꽃잎 16개와 경계, 앞뒤 안상, 구멍의 테두리와 바닥을 확인했다.

## Integration checks / 통합 검증

This model has no game placement. The nearest mapped wall is about 18.0 game meters from the provisional pin. The nearest road edge is about 5.8 m away. At 36 points on a 1 m radius, the game's terrain varies by about 0.03 m. These readings use the local map at [b46aa2439](https://github.com/yj-yu/koreaworld-rpg/commit/b46aa2439a7d61b250fa29b68df4a981392878d7). Locate the two feet on the paving and check the height of the socket stone independently of the fence.

게임에는 배치하지 않았다. 임시 좌표에서 가장 가까운 게임 건물 벽까지 약 18.0 m다. 도로 가장자리까지는 약 5.8 m다. 반경 1 m 원주에서 게임 지형 높이를 36곳에 걸쳐 확인한 결과 최고점과 최저점 차이는 약 0.03 m다. 실제 지면 높이는 현장 확인이 필요하다. 울타리를 기준으로 삼지 말고 포장면 위 두 밑동과 간대석의 높이를 확인해야 한다.

The [generator](../../scripts/blender/gen_hero_chuncheon_geunhwadong_flagpole_supports.py) exports the GLB and applies the project watermark with Node.js. Run Blender in background mode with the generator, then append `-- check` to test the saved file without rendering. Use `-- review` to regenerate the views. The linked images come from the [original contribution](https://github.com/yj-yu/koreaworld-rpg/commit/b46f9e01868960e08c249e246298e3cfcf508342) and show the earlier surface finish.

The Blender 4.3.2 rebuild uses 943,788 bytes, 38,190 triangles, one draw and no textures. Blender reimport and 66 Three.js rays checked the geometry. Both registry and blind watermark checks passed.

생성기를 실행하면 GLB를 내보낸 뒤 Node.js로 프로젝트 워터마크를 적용한다. 같은 명령 뒤에 `-- check`를 붙이면 렌더링 없이 저장 파일을 검사한다. `-- review`는 렌더도 다시 만든다. 위에 연결한 이미지는 원본 기여 당시의 표면을 보여 준다.

Blender 4.3.2에서 다시 생성한 파일은 943,788바이트, 삼각형 38,190개, 드로 콜 1회, 텍스처 0개다. 블렌더 재반입과 Three.js 광선 66개로 형상을 확인했고 등록 목록을 사용한 검사와 독립 워터마크 검사를 통과했다.
