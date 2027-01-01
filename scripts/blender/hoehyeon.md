# 회현지하쇼핑센터 1번, 2번 출입구

서울중앙우체국 앞 소공로 보도에 있는 두 지하상가 입구다. 지붕 윤곽을 높이 7 m의 상가로 처리하던 두 곳에 유리벽, 화강석 턱, 스테인리스 기둥, 점자 블록과 조명을 만들었다. 1번의 두 에스컬레이터와 측면 세로 글씨는 사진에서 확인했다. 붉은 전광판은 가변 문구 대신 상가 이름을 표시한다. 2번은 유리 측벽과 번호를 확인했고, 계단과 난간의 내부 배치는 추정이다. 높이는 사진 비례로 산정했다.

진입부의 첫 단과 손잡이를 얕게 만들어 내려가는 방향을 나타낸다. 지형은 그대로 두고 계단 앞에서 보행을 막는다. 지하 실내로 이동하는 기능은 없다. 같은 청크의 서울중앙우체국과 다른 건물, 도로는 보존한다.

## Hoehyeon Underground Shopping Center

Two low canopies on Sogong-ro serve the shopping centre in front of Seoul Central Post Office. The entrance numbers belong to this centre. Measurements below describe the model. Widths and lengths follow the mapped roof edges. Heights are estimates from photographs, measured above the raised sill.

| Entrance | Chunk 0,1 index | Width | Length | Height | Approach |
| --- | --- | --- | --- | --- | --- |
| 1 | 373 | 5.80 m | 16.96 m | 3.74 m | North |
| 2 | 372 | 4.34 m | 14.97 m | 3.45 m | Southeast |

The first entrance has twin escalators, illuminated soffit panels, brushed metal newels and tactile paving. The red matrices use the centre name in place of changing announcements. The second entrance has a narrower glazed enclosure. Its straight steps and internal rails are an interpretation. For both, a few shallow treads and a receding texture suggest the descent. The first handrail marks the walking limit. The terrain stays continuous. There is no playable underground room.

## Evidence / 근거

* Overture Maps 2026-11-18.0 in `data/gwanghwamun/overture-myeongdong.json` records the roof outlines without heights. Entrance 1 is `023a29b0-0968-4687-a853-3ac31cfe830e` and entrance 2 is `1908a6bc-77e0-4946-9d5f-410e93c2561b`.
* [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Match the [first outline](https://www.openstreetmap.org/way/775237062/history/1) to the [entrance 1 label](https://www.openstreetmap.org/node/7297927659/history/2), and the [second outline](https://www.openstreetmap.org/way/775237061/history/1) to the [entrance 2 label](https://www.openstreetmap.org/node/7297927658/history/1).
* [뉴스포스트, 2022-01-15](https://www.newspost.kr/news/articleView.html?idxno=96203) shows the entrance opposite the department store. [아주경제, 2022-12-18](https://www.ajunews.com/view/20221216183626006) locates the public viewing area between entrances 1 and 2.
* Public photo references on Naver Blog include [the escalators and suspended header](https://blog.naver.com/chansxor1/220415834544), [the granite and vertical pillar label](https://blog.naver.com/knu_math/222952289562), [the second roof and side glazing from above](https://blog.naver.com/minicy/224119567976), [the number 2 beside the post office](https://blog.naver.com/kokopop48/224097869300) and [the illuminated entrance in November 2026](https://blog.naver.com/lovely9626/224470767232). All surfaces and lettering are generated locally. No photographs, map tiles, logos or advertisements are included in the asset.

## Rebuild / 재생성

Use Blender 4.3 with Pillow, Noto Sans CJK Bold and the project's gltfpack.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/hoehyeon.py
node scripts/watermark-assets.mjs --file public/models/heroes/hoehyeon-entrances.glb
node scripts/fit-hoehyeon-entrances.mjs --write
node scripts/fit-hoehyeon-entrances.mjs --check
node tests/hoehyeon-entrances.mjs
```

The fit keeps both original indices, updates the chunk hash in both architecture records and drops two generated house doorways from the source bake and its runtime tile. The landmark has one near asset and two independent notched collision outlines, available before streaming. Repeat the fit after a map rebuild. If the source rings have changed, review the survey in `hoehyeon.json` first.
