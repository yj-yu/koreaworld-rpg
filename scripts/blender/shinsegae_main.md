# 신세계백화점 본점 본관 / Shinsegae Main Store Heritage Building

`shinsegae-main`은 명동 한국은행 앞 교차로에서 남서쪽을 바라볼 때 보이는 본관이다. `c_0_1`의 363번 건물 외곽선과 기존 모델의 회전각 -0.066라디안, 최고점 30.2m를 따른다. 좌표는 기준점에서 잰 미터 단위다. 북동쪽 모서리가 둥글게 꺾이는 다섯 지점에 맞춰 창호와 발코니를 연결했다. 경사진 땅에 놓인 입구 문턱은 기준점보다 0.27m 낮다.

The heritage building faces the Bank of Korea intersection in Myeongdong. The model follows building 363 in `c_0_1` and keeps the existing yaw of -0.066 radians and highest point of 30.2 m. Local coordinates are in metres. The windows and balcony follow five bends around the northeast corner. The entrance threshold sits 0.27 m below the origin on the sloped ground.

## 형태 참고 자료 / Visual references

- [신세계 본점 안내 / Store directory](https://www.shinsegae.com/store/main.do?storeCd=SC00001). 옥상 녹지와 측면 창호 / Roof planting and side windows.
- [교차로 전경 / Corner elevation](https://commons.wikimedia.org/wiki/File:Shinsegae_Department_Store_in_Seoul.jpg). 석재 줄눈, 세 칸 창, 중앙 시계와 돌출 발코니 / Granite joints, triple windows, central clock and projecting balcony.
- [야경 / Night elevation](https://commons.wikimedia.org/wiki/File:Shinsegae_Department_Store_Main_Store_at_night_01.JPG). 상층 처마등과 창의 밝기 / Cornice lights and window glow.
- [발코니 / Balcony detail](https://commons.wikimedia.org/wiki/File:Shinsegaedept01.jpg). 발코니 아랫면과 지지대, 난간 / Soffit, brackets and balusters.
- [신세계스퀘어 / Shinsegae Square](https://www.shinsegaegroupnewsroom.com/shinsegae-christmas-reveals-landmark-square/). 양쪽 윗벽에 걸쳐 이어지는 미디어 화면의 위치 / Extent of the modern media surface on both upper facades.

## 재현과 추정 / Representation and estimates

낮에는 스크린 설치 전 사진에 보이는 전통 석재 입면을 보여 준다. 밤에는 별과 붉은 주름막, 금빛 무대를 그린 자체 제작 정지 그림을 윗벽에 켠다. 원본 사진과 광고 영상은 파일에 포함되지 않는다. 화면은 별도 평면 없이 같은 창과 벽의 두 번째 UV 좌표를 사용한다. 기존 시간대별 발광이 밝기를 조절하며 시계 바늘은 고정이다. 두 시대의 모습을 시간대에 따라 보여 주는 연출로, 현장의 실제 상영 일정과 다르다. 창 개수와 치수, 후면, 조명과 진열물은 추정이다. 지붕은 위성사진에서 보이는 동쪽 절반(단이 진 옥상층, 남쪽의 낮은 마당, 북쪽 화단 띠)을 따랐고 그늘진 서쪽 절반은 추정이다.

The daytime view represents the stone facade seen before the screen installation. At night, an original still composition of hanging stars, velvet curtains and a gilded stage lights the upper walls. The asset contains no source photos or advertising footage. A second UV set on the windows and stone carries the projection, with the existing night cycle controlling brightness. The clock is static. This combines two periods of the building's appearance and follows an artistic day and night cycle. Actual programming varies. Window counts, dimensions, rear elevations, lighting and display objects are estimates. The roof follows the east half seen from the air (stepped core, sunken south court, planted strips on the north). The shaded west half is an estimate.

## 재생성 / Rebuild

Blender 4.3, [Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk) (SIL Open Font License 1.1), npm `gltfpack`.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_a59_shinsegae_main.py
node tests/shinsegae-main-asset.mjs
```
