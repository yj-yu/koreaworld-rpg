# Cheonggye Plaza to Mojeongyo | 청계광장에서 모전교까지

From [the waterfall](cheonggye-falls.md), follow the north pavement to the stairs. Walk with the current, then turn around just past the bridge. The arch frames the cascade. At street level, look northeast for the dark square window bays of the SK Seorin Building. The entrance to [the history museum](../scripts/blender/korean_history_museum.md) faces Gwanghwamun Square further north.

[청계폭포](cheonggye-falls.md)에서 북쪽 보도를 따라 계단을 내려가세요. 물길을 따라 다리를 조금 지나서 뒤돌아보면 아치 사이로 폭포가 보입니다. 지상에서 북동쪽으로 올려다보면 짙은 정사각 창틀의 SK서린빌딩이 보입니다. 더 북쪽의 [대한민국역사박물관](../scripts/blender/korean_history_museum.md)은 광화문광장을 향해 입구가 나 있습니다.

## What the model represents | 근거와 추정

[Seoul Facilities Corporation](https://www.sisul.or.kr/open_content/cheonggye/intro/sculpture.jsp) lists a width of 27.5 m and a length of 19.5 m. The model spans the existing channel on the game's street alignment. The stonework, openings, paths, lights, seasonal flowers and the glass and offices at Seorin are interpretations of the photographs below. These details and elevations are estimates. The bulbs and offices lit at night are illustrative. All surfaces use original geometry and generated textures.

The banks, the pavement edges and the street kerbs follow the national HD road survey (NGII), so the arch now reaches both walls of a channel about 20 m wide. The stair goes down right beside the falls on the north side, as in the photographs. Its 28 risers, landings and the stone end posts are estimates.

[서울시설공단](https://www.sisul.or.kr/open_content/cheonggye/intro/sculpture.jsp)의 모전교 안내에 나온 폭 27.5m와 길이 19.5m를 기준으로 게임의 하천과 도로 방향에 맞췄습니다. 석재와 아치, 보행로, 조명, 계절 꽃과 서린빌딩의 유리 및 사무실은 아래 사진을 참고해 직접 만들었습니다. 세부 치수와 높이는 추정값입니다. 야간 조명과 사무실 점등은 실제 점등 상황과 다를 수 있습니다.

하천 벽과 보도, 차도 경계는 국토지리정보원 정밀도로지도를 따릅니다. 그래서 아치가 너비 약 20m인 물길의 양쪽 벽에 닿습니다. 북쪽 계단은 사진처럼 폭포 바로 옆에서 내려갑니다. 28단의 단수와 계단참, 난간 끝 돌기둥의 크기는 추정입니다.

- [West face and cascade, 서쪽 명판과 폭포](https://commons.wikimedia.org/wiki/File:Mojeon_Bridge_crossing_Cheonggyecheon_(14846856373).jpg)
- [Parapets and abutments, 난간과 교대](https://commons.wikimedia.org/wiki/File:Cheonggyecheon-mogeonBridge.jpg)
- [Soffit and waterside steps, 아치 안쪽과 물가 단차](https://commons.wikimedia.org/wiki/File:KOCIS_Cheonggyecheon_(stream)_in_Seoul_(6939808096).jpg)
- [East bank planting, 동쪽 산책로의 화단](https://commons.wikimedia.org/wiki/File:Cheonggyecheon_stream_with_flowers_and_bridge_at_sunrise_near_Cheonggye_Plaza_in_Seoul.jpg)
- [Walk between the bridges, 모전교와 광통교 사이](https://blog.naver.com/011gilbut/223554727373)
- [Seorin by day, 서린빌딩 외관](https://blog.naver.com/anstn0708/222735471751) / [Seorin at dusk, 종로 야경](https://blog.naver.com/wefunding/222978827358)

## Rebuilding | 다시 만들기

Use Blender 4.3 with Pillow and Noto CJK Serif and Sans Bold. The bridge generator keeps the existing road, trims the three old crossing masks and reads the fitted channel section. The crossing tool prints the joint paint table for the two banks. Review it against the generated road mesh if the road data changes.

Blender 4.3과 Pillow, Noto CJK 명조와 고딕 굵은체가 필요합니다. 모전교 생성기는 기존 차도를 유지하고 옛 횡단 마스크 세 개만 걷어냅니다. 현재 맞춰 둔 청계천 단면을 사용합니다. 횡단보도 도구는 양안의 도색표를 출력합니다. 도로 자료가 바뀌면 새 차도 메시와 대조해 주세요.

```sh
node scripts/grade-mojeongyo.mjs --write
node scripts/patches/mojeongyo.mjs --write
node scripts/gen-mojeongyo.mjs --write
node scripts/fit-mojeongyo-crossings.mjs
node scripts/gen-office-towers.mjs --check
node tests/mojeongyo.mjs
node tests/road-paint.mjs
node tests/citizen-outing.mjs
```
