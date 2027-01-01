# Trade Tower and the COEX halls

The south convention hall, its east entrance and Trade Tower use the
existing `coex` anchor. Baking the street bearing into the mesh keeps
the origin used by the terrain and by old saves. The north hall uses
building 135 in chunk (14, 11). The street screen south of the tower
is on the [Artium](station_artium.md).

The two mapped outlines in
[Overture](../../data/gwanghwamun/overture-coex.json) start with
`46f52f9b` and `8fc67162`. The tower has a recorded height of 228 m.
Its four setbacks, the cut of the metal returns, the hall vault and the
east lobby follow the photographs below. The 0.382 radian bearing, the
recesses for access roads, wall dimensions, glass tints, blind positions
and lights are visual estimates. The opposite building on the south
glass is an original drawing on the facade. It stays in place when the
viewer moves. The room and entrance lighting changes with time. No photograph
or advertising art is bundled.

# 트레이드타워와 코엑스 전시장

코엑스 남쪽 전시장과 동문, 트레이드타워는 기존 코엑스의 기준점을
공유합니다. 지형과 저장 위치가 어긋나지 않도록 건물의 방향을 모델에
반영했습니다. 북쪽 전시장은 (14, 11) 청크의 135번 건물을 유지합니다.
타워 남쪽의 길가 대형 화면은 [아티움](station_artium.md)에 있습니다.

[오버추어](../../data/gwanghwamun/overture-coex.json)의 건물 두 곳은 각각
`46f52f9b`와 `8fc67162`로 시작합니다. 타워의 자료상 높이는 228m입니다.
아래 사진에서 네 번 좁아지는 외벽, 금속 모서리, 긴 아치 지붕과 동문을
참고했습니다. 회전각 0.382라디안, 진입로와의 간격, 외벽 크기, 창 색과
블라인드, 조명은 추정입니다. 남쪽 유리에 비친 건물은 표면에 직접 그려
넣어서 보는 위치가 바뀌어도 제자리에 있습니다. 실내와 입구의 조명은
시간대에 따라 달라집니다. 원본 사진과 광고 그림은 포함하지 않습니다.

## References / 참고 사진

- [East lobby / 동문](https://commons.wikimedia.org/wiki/File:COEX_Center.jpg)
- [Roof and street axis / 지붕과 도로 방향](https://commons.wikimedia.org/wiki/File:World_Trade_Center_Seoul.jpg)
- [View from Bongeunsa / 봉은사에서 본 윤곽](https://commons.wikimedia.org/wiki/File:Vue_sur_coex_depuis_temple.jpg)
- [South glazing / 남쪽 유리 외벽](https://commons.wikimedia.org/wiki/File:Park_Hyatt_Seoul_view.jpg)
- [Tower crown at dusk / 해 질 무렵 최상층](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)

## Evening from Teheran-ro / 테헤란로에서 본 저녁

In the [intersection photograph](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg),
a second tower is visible in the south glass. Above that dark reflection
there are several long, cool bands of ceiling lights. The Blender script
draws these layers independently, with four distinct office lighting maps
and one level for every four metres above the lobby. The placement of light
strips and occupied rooms is an estimate. The drawn reflection stays still as
you move. All four walls, the halls, the lettering and the east forecourt
share one 1024 x 1024 atlas. The guard in `tests/station-coex.mjs` checks
the night coordinates through 54 levels on both long walls.

[삼성역 사거리에서 본 사진](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)을
보면 남쪽 유리벽에 다른 타워가 어둡게 비친다. 그 위로 길고 푸른 천장등이
몇 줄 이어진다. 유리 반사와 점등 패턴을 따로 그려 로비 위 54개 층의 높이를
맞추고 건물 네 면에 각기 다른 불빛을 넣었다. 유리에 비친 형상은 고정된
그림이다. 불이 켜진 방과 조명 위치는 추정이다. 전시장과 동문 앞 광장까지
1024 x 1024 텍스처 한 장에 담았다. `tests/station-coex.mjs`는 두 긴 면의
54개 층을 관통하는 광선으로 창 조명 좌표가 어긋나지 않는지 확인한다.

## The east entrance / 동문

The [view from the crossing](https://commons.wikimedia.org/wiki/File:COEX_Crown_Media.jpg)
shows steps, a glazed lobby and an off-centre canopy. The
[street view](https://commons.wikimedia.org/wiki/File:Yeongdong-daero,_Gangnam-gu,_Seoul,_South_Korea.jpg)
shows the line of trees. The entrance and bus stops below help place the
forecourt. Its seven steps, the pitch of the two side paths, planting and
lighting are visual estimates. The curved screen carries an original
drawing of the Han River. Both the static reflections and the pools of
light on the paving use the same texture as the tower. The doors mark
the end of the outdoor walk.

[횡단보도에서 본 동문](https://commons.wikimedia.org/wiki/File:COEX_Crown_Media.jpg)의
계단과 유리 로비, 한쪽으로 뻗은 차양을 참고했습니다.
[영동대로 사진](https://commons.wikimedia.org/wiki/File:Yeongdong-daero,_Gangnam-gu,_Seoul,_South_Korea.jpg)의
가로수와 아래 지도에 있는 동문과 정류장의 위치를 기준으로 앞마당을 배치했습니다.
계단 일곱 단, 양쪽 경사로의 기울기, 식재와 조명은 추정입니다.
곡면 화면에는 한강을 그려 넣었습니다. 유리에 비친 고정 풍경과 돌 바닥을
비추는 조명은 타워와 텍스처를 공유합니다. 실외 보행 구간은 유리문 앞까지입니다.

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
[East Gate / 동문](https://www.openstreetmap.org/node/875806181),
[stops / 정류장](https://www.openstreetmap.org/node/357835212),
[north stop / 북쪽 정류장](https://www.openstreetmap.org/node/9884906553).

## Rebuild / 다시 만들기

Blender 4.3, Pillow, Noto Sans CJK Bold, gltfpack

```sh
node scripts/fit-coex-east.mjs --terrain --write
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/station_coex.py -- public/models/heroes/coex.glb /tmp/coex-ground.json
node scripts/fit-coex-east.mjs /tmp/coex-ground.json --write
node scripts/watermark-assets.mjs --file public/models/heroes/coex.glb
node tests/station-coex-east.mjs
node tests/station-coex.mjs
node tests/station-artium.mjs
```

The ground floor (`shopfront`) follows the paving. Heights at each 6 m bay are listed in `PAVING`, read in the game. Read them again after the ground around the hall is rebuilt. Stone piers, door positions and canopies are estimates, and the doors do not open.

1층(`shopfront`)은 보도 높이를 따라갑니다. 6 m 칸마다의 높이는 게임에서 읽어 `PAVING`에 적었으므로 주변 지면을 다시 만들면 다시 읽어야 합니다. 돌기둥, 문 위치와 차양은 추정이며 문은 열리지 않습니다.

## North entrance from Bongeunsa / 봉은사에서 본 북문

[This view from the temple](https://commons.wikimedia.org/wiki/File:COEX_as_seen_from_Bongeunsa_temple.jpg)
and the roof and street views above show the long curved roof, stone ends,
dark glazing and oval canopy with a single coex wordmark. The glass
reflections are an original drawing. The lettering, night lighting, materials
and heights are approximations. The map records a 39 m building. Its 12
corners stay in place. A 33 m core now sits inside the same vault as the
south hall, with an estimated 40.05 m crest. The joint supports rooftop
walking while leaving the ground below open. The north doors are exterior
scenery.

[봉은사에서 찍은 북문](https://commons.wikimedia.org/wiki/File:COEX_as_seen_from_Bongeunsa_temple.jpg)과
위의 전경 사진에서 아치 지붕과 석재 기둥, 짙은 유리벽과 타원형 캐노피,
그 중앙의 coex 글자를 확인했습니다. 유리 반사 무늬는 직접 그렸습니다.
글꼴과 야간 조명, 재질과 세부 높이는 추정입니다. 지도에 높이 39m로
기록된 135번 건물의 열두 꼭짓점은 그대로 유지했습니다. 높이 33m로 낮춘
내부 건물 위에 남관과 이어지는 아치 지붕을 얹었습니다. 추정 최고 높이는
40.05m입니다. 지붕 연결부는 위아래로 지나갈 수 있고 북문은 외관만 구현했습니다.

```sh
node scripts/fit-coex-north.mjs
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/station_coex_north.py
node scripts/watermark-assets.mjs --file public/models/heroes/coex-north.glb
node scripts/fit-coex-north.mjs --check
node tests/station-coex.mjs
```
