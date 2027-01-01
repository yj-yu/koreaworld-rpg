# Donghwasa flagpole supports, Daegu / 대구 동화사 당간지주

## Reference and scale / 근거와 치수

[AKS, 대구 동화사 당간지주](https://encykorea.aks.ac.kr/Article/E0016911) reports two east-west granite supports 3.10 m high, 0.76 by 0.34 m in section, with a 0.66 m gap. The narrow faces frame the approach. The inner faces stay flat while the three exposed faces step inward for about a metre. There is no surviving base slab. The [Korea Heritage Service record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1122202540000&ctptUid=13898859668808200261) distinguishes the square upper and round lower fittings.

[Portal map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122202540000) gives a provisional WGS84 point at 128.704436 E, 35.992099 N. The Y-up origin lies halfway across the gap at grade. Local +Z looks out toward the path. The reported east-west relationship does not fix an installation angle. Confirm both feet, grade and true azimuth before placement. The fence, terrace and adjacent building are outside the asset.

한국민족문화대백과사전에 따르면 높이 3.10 m, 단면 0.76 x 0.34 m인 두 화강암 지주가 동서로 0.66 m 떨어져 있다. 안쪽을 제외한 세 면의 중간 부분을 약 1 m 길이로 얕게 깎았다. 국가유산포털 좌표는 위치 참고용이다. 두 기둥 사이 지면이 원점이며 +Y가 위, +Z가 진입로 쪽이다. 기둥 위치와 지면 높이, 방위각을 확인할 때까지 배치하지 않는다.

## Visual checks / 형상 검증

- [Path and oblique photographs, 28 February 2009](https://pjb1223.tistory.com/13347923), first four frames. Compare the [approach](daegu-donghwasa-flagpole-supports-approach.jpg) with the near frontal pair. The uninterrupted gap remains visible above the feet. The oblique shows the curved ends and both shoulders of the inset band.
- [KHS photograph 1615167](https://www.heritage.go.kr/unisearch/images/treasure/1615167.jpg), capture date unknown. The left inner crest breaks at the top, while the right outer face carries a central arris and two smaller depressions beside the low hole. Compare the [crest](daegu-donghwasa-flagpole-supports-crest.jpg) and [bore](daegu-donghwasa-flagpole-supports-bore.jpg). The open slot interpretation on both stones and the full passage of the lower pins are inferred. The fence obscures damage at the feet.
- Visual estimates in metres include the taper to 0.305 by 0.67, 0.012 inset between heights 1.20 and 2.15, 0.15 deep upper seat and 0.086 lower radius centered at 0.39. Tool marks, rear wear and granite color are approximate. All three views are orthographic inspections with estimated poses. No reference pixels are embedded.

2009년 2월 28일 진입로 사진과 국가유산청 사진 1615167을 대조했다. 윗부분의 둥근 윤곽, 안쪽 네모 홈, 아래 원형 구멍과 바깥면의 세로 능선을 확인했다. 중간 띠 깊이 12 mm, 윗홈 깊이 150 mm, 아래 구멍 반지름 86 mm는 추정이다. 구멍의 관통 여부와 뒷면 마모, 울타리에 가린 하부는 추가 확인이 필요하다.

Run Blender with the generator, then rerun it with `-- review`. Reimported rays test the gap at three heights, the crest and rolled ends, the notch floor and lip, both waist transitions and the circular opening against a solid diagonal. The exported pair spans 1.34 x 3.10 x 0.76 m in X/Y/Z.

내보낸 GLB를 다시 불러와 세 높이에서 간격을 재고 윗면 곡선, 홈 바닥, 중간 띠 경계와 아래 구멍을 광선 검사로 확인했다. 전체 크기는 X/Y/Z 순서로 1.34 x 3.10 x 0.76 m다.

## Integration checks / 통합 검증

This model has no game placement. The nearest mapped wall is about 18.9 game meters from the provisional pin. At 36 points on a 0.8 m radius, the game's terrain varies by about 0.24 m. These readings use the local map at [b46aa2439](https://github.com/yj-yu/koreaworld-rpg/commit/b46aa2439a7d61b250fa29b68df4a981392878d7). Measure the path and terrace at each foot before choosing a ground level or orienting the pair toward the path.

게임에는 배치하지 않았다. 임시 좌표에서 가장 가까운 게임 건물 벽까지 약 18.9 m다. 반경 0.8 m 원주에서 게임 지형 높이를 36곳에 걸쳐 확인한 결과 최고점과 최저점 차이는 약 0.24 m다. 실제 지면 높이는 현장 확인이 필요하다. 진입로를 향하는 방위와 기준 높이를 정하기 전에 두 밑동에서 길과 단의 높이를 각각 재야 한다.

The [generator](../../scripts/blender/gen_hero_daegu_donghwasa_flagpole_supports.py) exports the GLB and applies the project watermark with Node.js. Run Blender in background mode with the generator, then append `-- check` to test the saved file without rendering. Use `-- review` to regenerate the views. The linked images come from the [original contribution](https://github.com/yj-yu/koreaworld-rpg/commit/3b67c1c784e53567e271f9ad23e929e7659d5d7c) and show the earlier surface finish.

The Blender 4.3.2 rebuild uses 671,444 bytes, 26,122 triangles, one draw and no textures. Blender reimport and 34 Three.js rays checked the geometry. Both registry and blind watermark checks passed.

생성기를 실행하면 GLB를 내보낸 뒤 Node.js로 프로젝트 워터마크를 적용한다. 같은 명령 뒤에 `-- check`를 붙이면 렌더링 없이 저장 파일을 검사한다. `-- review`는 렌더도 다시 만든다. 위에 연결한 이미지는 원본 기여 당시의 표면을 보여 준다.

Blender 4.3.2에서 다시 생성한 파일은 671,444바이트, 삼각형 26,122개, 드로 콜 1회, 텍스처 0개다. 블렌더 재반입과 Three.js 광선 34개로 형상을 확인했고 등록 목록을 사용한 검사와 독립 워터마크 검사를 통과했다.
