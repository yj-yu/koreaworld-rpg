# 청계광장 물길 / Cheonggye Plaza cascade

## 실물 근거와 추정

[한국관광공사 청계광장 안내](https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=4d1961f8-5aa2-4928-a5f8-6b0937d4d5df)는 삼색 조명의 캔들분수, 4m 낙차의 2단 폭포, 폭포 양옆에 놓인 팔도 석재를 설명한다.
[모전교에서 서쪽을 본 2026년 2월 야경](https://blog.naver.com/gina171/224179366692)과
[2026년 9월 수변 산책로 사진](https://blog.naver.com/geonak0219/224408049525)에서 사각 물받이 네 개, 짧은 윗단과 긴 아랫단, 밝은 포말과 어두운 돌 사이의 대비를 확인했다.
[수면 가까이서 본 조명](https://commons.wikimedia.org/wiki/File:Cheonggyecheon_Waterfall_at_Night.jpg)과
[2026년 10월 야간 보행 사진](https://blog.naver.com/leeanna2054/224454119857)에는 푸른빛과 백색 조명이 서로 다른 강도로 보인다.
날짜는 게시 시점을 뜻한다. 사진은 구조와 색을 확인할 때만 보았다. 물결, 조명, 화강석과 부조는 코드로 그렸다.

게임의 기존 수로 첫 단면은 물 높이 35.02m, 산책로 높이 35.30m, 양쪽 보행 폭 각 3.5m다. 벽 사이 너비는 정밀도로지도의 보도 끝선에서 약 19m로 맞췄다. 북쪽 보행로는 폭포 옆 계단으로 광장과 이어진다. 폭포 남쪽의 어두운 통로는 아직 만들지 않았다.
수로 깊이에 맞추느라 모형은 윗단 약 1m와 아랫단 약 4.1m로 나누었다.
두 단의 비율, 팔석담 판석 배치, 분수 노즐의 수와 색, 난간과 석재 마감은 추정했다.
기존 광장 보행면과 충돌을 유지하므로 분수와 낙수부 사이에는 걸을 수 있는 공간이 남는다.
낮의 역광에는 물방울에 흩어지는 빛을 근사하도록 낙수면의 법선을 하늘 쪽으로 기울였다.
모형에는 폭포와 포말, 분수 물줄기가 멈춘 모습으로 구워져 있다. 게임에서는 `public/app-ext/fountains.js`가 `Plaza_Water` 재질과 조각 모양을 읽어 낙수면과 포말을 흘리고, 캔들분수 물줄기를 움직이는 띠로 바꾸고, 낙수 자리에 물보라를 더한다. 광화문광장의 명량분수, 터널분수, 역사물길과 동상 연못도 같은 파일이 움직인다. 물줄기의 높낮이 순서와 조명색은 추정이다. 실제 분수는 겨울에 쉬지만 게임에서는 늘 흐른다. 수면 아래로 끝을 낮춰 움직이는 기존 하천과 이었다.

## Evidence and estimates

The Korea Tourism Organization entry above describes three-colour fountain lights, a two-stage drop of 4 m and stone from the eight provinces on either side.
The February and September 2026 posts show four square spouts over a shallow step and a longer curtain.
The low-angle Commons photograph and the October 2026 post show different blue and white lighting conditions.
Dates refer to publication. The images informed the geometry and colours. The granite, relief, flow and lighting textures are procedural.

The existing channel starts at a water elevation of 35.02 m with two 3.5 m paths at 35.30 m.
The walls stand about 19 m apart, fitted to the pavement edges in the NGII HD road survey. A stair beside the falls joins the north path to the plaza. The dark passage south of the falls is not modelled yet.
The game channel is deeper than the published drop. Its model uses an upper fall of about 1 m and a lower fall of about 4.1 m.
The relative heights, Palseokdam paving arrangement, nozzle count, hues, rails and stone finishes are estimates.
The original walkable space between the fountain and the lip remains open.
The sheet normals tilt skyward to approximate daylight scattering by backlit droplets.
The model holds the falls, foam and jets as they stood still. In the game `public/app-ext/fountains.js` reads the `Plaza_Water` material and the shape of its pieces. It lets the sheets and foam flow, swaps the candle jets for moving strips and adds mist at the foot. The same file moves the Myeongnyang and tunnel fountains, the history channel and the statue basin at Gwanghwamun. The order of the show and the lamp colours are estimates. The real fountains rest in winter, the game keeps them running. The edges of the sheets taper below the animated stream.

## 청계광장만 다시 굽기 / Rebuild this plaza

Blender 4.3의 Python 환경에 NumPy와 Shapely 2.1이 필요하다. 기존 bpy 환경을 쓰면 BPY에 해당 Python 실행 파일을 지정한다.
Use Blender 4.3 with NumPy and Shapely 2.1 in its Python environment, or set BPY to a Python executable with bpy and these dependencies.

```sh
bash scripts/gwanghwamun/build-city-plazas.sh --falls-only
node scripts/gwanghwamun/apply-cheonggye-plaza.mjs
node tests/cheonggye-falls.mjs
```

이 옵션은 기존 청계광장 에셋을 압축하고 워터마크를 넣는다. 스프링, 서울광장, 하천 데이터는 유지한다. 충돌 상자와 보행면이 바뀌면 두 번째 명령이 공용 메타데이터의 청계광장 항목만 고친다.
This mode packs and watermarks the existing plaza GLB. It leaves Spring, Seoul Plaza, and the stream data untouched. The second command updates only the plaza entry in the shared metadata when its walls or walking surfaces change.
