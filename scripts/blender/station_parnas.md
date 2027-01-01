# Samseong Station, Parnas Tower and the hotel

From the east, two recesses break up the glazed tower. One opens toward the
street. The other cuts into the upper part of the adjacent face. Behind it,
the hotel has a darker wall and a much lower roof. Windows, blinds, lobby
lighting and the folded ribbon on the screen are drawings made by the
generator. The photographs below are visual references only.

Each of the two long street elevations has a 192 by 432 night map in
the same 1024 by 1024 texture as the sky reflection and hotel rooms. Compare
the two bright strips near the roof with the setback over Yeongdong-daero
in the dusk view below. The lights follow groups of bays, with separate
ceiling strips and dim desks. The corner display and hotel ribbon use
original artwork. The pattern is an interpretation of the scene.

The published office height is 183 m. The hotel's 111.6 m silhouette follows
the prior map block. Facade widths, structural bays, the 8.8 m
shopping podium, terraces, lighting, stairs and the shape of the passenger
drop-off are visual estimates. They are tied to the current game terrain.

`fit-parnas.mjs` keeps the shops in the existing outline in `c_14_12.bin`.
The office and hotel share that low base. The far skyline uses the same
centres and orientation. The origin is the local map anchor at (7308,6353).
The placement script refuses to replace an unfamiliar block. Verify the
outline before adapting it to newer map geometry.

## Passenger court

In the full-resolution dusk view 7, the lower screen has a tapered foot
in front of the garden. Paving separates the base of the screen from the hotel.
The game places one freestanding display here with an original fan drawing
and a plain building name. The vertical ribbon stays on the hotel.
Compare the dark roof of the office canopy and the illuminated grid in
the drive with view 3. The ground follows the existing one-way loop.
The planted island, three sets of folded fins, paired decorative lights
and the winter trees with timber supports are estimated from both views.

The screen is 28.55 game metres tall, the covered well is 10.12 m across
and both are exterior details. Paving, soil and glass have their own
walking heights. The thin branches and low shrubs are decorative.
The western inset garden suggests the lower walkway with bands of light.
It does not provide a basement entrance. The canopy stops short of the
utility pole in the existing map. The local contact coordinates in
`station_access.json` refer to this building, except for `stairs`,
which uses the Artium frame. The two bakes sample the same terrain as
the player. The regression walks and runs in both directions on 19 routes,
including the covered well, both walks and all eight door approaches. This addition leaves the elevation tile and roads intact.

# 삼성역 파르나스타워와 그랜드 인터컨티넨탈 서울 파르나스

동쪽에서 보면 유리로 감싼 타워에 두 곳이 움푹 들어가 있다. 한 면은
거리에서 시작하고 옆면은 위쪽에 홈이 있다. 그 뒤편 호텔은 벽 색이 짙고
지붕이 훨씬 낮다. 창, 블라인드, 로비 조명과 전광판의 접힌 리본은 생성
스크립트로 직접 그렸다. 아래 사진은 형태와 빛을 확인하는 데만 사용했다.

영동대로에서 보이는 상층 홈은 주황빛을 띤다. 양쪽 사무실은 여러 칸을
묶어 불을 켜고 천장과 책상에 닿는 밝기를 나눴다. 양쪽 면에 192 x 432
픽셀씩 배정하고 하늘 반사와 호텔 객실까지 한 장의 1024 x 1024 텍스처에
넣었다. 사무실 점등 분포는 해 질 녘 사진에서 받은 인상을 살린 연출이다.
모서리 전광판과 호텔의 세로 화면에는 이 장면을 위해 그린 그림을 넣었다.

업무동의 공개 높이는 183m다. 호텔의 111.6m는 기존 지도 건물에서 가져온
추정치다. 입면 너비와 기둥 간격, 8.8m 상가 기단, 테라스, 조명, 계단과
승하차 공간은 사진과 게임 지형을 참고해 근사했다.

`fit-parnas.mjs`는 `c_14_12.bin`의 상가와 건물 번호를 유지하고 두 건물의
낮은 기단을 하나로 잇는다. 원경에도 같은 중심과 방향을 쓴다. 기준점은
게임 지도 좌표 (7308,6353)이다. 건물 윤곽이 바뀐 지도에서는 자동 덮어쓰기가
중단된다. 그때는 새 지도의 경계를 먼저 맞춘다.

## 승하차 공간

7번 사진 원본을 확대하면 아래 전광판은 호텔 벽에서 떨어져 화단 앞에
서 있고 아래로 갈수록 받침이 좁아진다. 이 자리에 부채꼴 그림을 새로 그린
독립형 전광판을 두고 건물 이름만 일반 글자로 넣었다. 호텔 벽 위쪽의
세로 화면은 유지했다. 3번 사진과 대조해 업무동의 어두운 차양과 중앙
화단의 격자형 채광창을 표현했다. 접힌 금속판 세 무리와 장식 조명,
지지목을 댄 겨울 가로수는 두 사진을 바탕으로 근사했다.

게임에서 전광판 높이는 28.55m, 덮개를 씌운 채광창 지름은 10.12m다.
석재 보행로와 화단, 유리 덮개의 높이를 각각 발밑 지형에 맞췄다. 작은
가지와 관목은 장식이다. 서쪽 화단은 낮은 통로의 불빛만 표현하며
지하로 내려가는 입구는 없다. 업무동 차양은 기존 전신주 앞에서 끝난다.
`station_access.json`은 `stairs`만 아티움 기준이고 나머지는 파르나스
기준이다. 채광창, 보행로, 여덟 출입구 앞을 포함한 19개 경로를 양방향으로
걷고 뛰는 회귀 테스트를 추가했다. 지형과 일방통행 도로는 그대로 뒀다.

## Sources / 참고 자료

- [Office height and floor count / 타워 높이와 층수](https://ko.wikipedia.org/wiki/파르나스_타워)
- [Daytime glazing and roofline / 낮 유리면과 지붕선](https://commons.wikimedia.org/wiki/File:Park_Hyatt_Seoul_view.jpg)
- [East entrance at dusk / 해질녘 동측 진입부](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_3.jpg)
- [Hotel, avenue and lobby lights / 호텔과 대로, 로비 조명](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)
- [Hotel corner / 호텔 모서리](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_8.jpg)

- [Passenger loop / 회차로](https://www.openstreetmap.org/way/919196552),
  [© OpenStreetMap contributors / ODbL](https://www.openstreetmap.org/copyright)

## Build / 제작

Blender needs Pillow and Noto Sans CJK Bold. Set `COEX_FONT` if the font
is elsewhere. Run in the repository root with the project packages installed.
For a full rebuild, prepare the plaza and Artium models first. The fit
also sets the heights of the plaza shop roofs and the Artium steps.

Blender에서 Pillow와 Noto Sans CJK Bold를 사용한다. 글꼴 위치가 다르면
`COEX_FONT`로 지정한다. 프로젝트 패키지 설치 후 저장소 루트에서 실행한다.
전체 재생성 시 광장과 아티움 모델을 먼저 만든다. 배치 스크립트는 상가
지붕 높이와 아티움 계단의 보행 높이도 함께 설정한다.

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_parnas.py
node scripts/fit-parnas.mjs
node scripts/watermark-assets.mjs --file public/models/heroes/samseong-parnas.glb
node scripts/fit-parnas.mjs --check
node tests/station-parnas.mjs
node tests/station-entrances.mjs
```
