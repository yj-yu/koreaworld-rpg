# 송도 센트로드 / Songdo Centroad

[세 동의 낮과 밤 / Five paired views](songdo-centroad.jpg)

![초안 위, 수정 아래 / Draft above and revision below](songdo-centroad-review.jpg)

## 검토 / Review

초안에서 상가 불빛이 일정하게 반복되고 중앙 업무동 모서리가 상가 지붕 밖으로 나왔다. 상층부의 위치와 폭을 조절하고 세 동의 모서리 좌표를 지상 외곽선과 대조했다. 상가에는 출입구와 차양을 추가하고 1층에 따뜻한 조명을 집중했다. 업무동은 청록색 사무실 불빛이 여러 칸씩 이어지고 오피스텔은 따뜻한 빛이 개별 창에 들어온다.

The draft repeated a regular shop lighting pattern and the middle office extended beyond the retail roof. The revision changes the shaft width and position, adds entrance canopies and separates the brighter street level from the upper shop windows. Open office roof screens contrast with the solid residential parapet. The paired views isolate the group in the game loader. Blender comparisons cover the middle tower from opposite directions.

## 근거와 추정 / Evidence and estimates

- [건물 자료 / Building data](https://ko.wikipedia.org/wiki/송도_센트로드). 북측 업무동 34층 148 m, 중앙 업무동 33층 152 m, 남측 오피스텔 45층 163 m로 배치했다. 오피스텔은 표의 190 m와 본문의 163 m가 달라 지도 기록 160 m에 가까운 본문 값을 택했다. The offices use the published 148 m and 152 m heights. The 45-storey residence uses 163 m from the article text, closer to the mapped 160 m than the table's 190 m. The assignment to the three positions is estimated. Labels describe location.
- [주간 / Day](https://commons.wikimedia.org/wiki/File:Songdo_International_Business_District_11.JPG), [야경 / Night](https://commons.wikimedia.org/wiki/File:도시의탄생.jpg). 유리 외벽, 격자 창, 옥상과 상가 불빛을 참고했다. The photographs informed the glass, pale window grid, roof screens and retail lighting. No logos or photographic textures were used.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. KR -62,37 #0, #2, #4. 지형 높이 3 m. 중앙 건물의 긴 저층부는 지도 윤곽을 따라 별도의 충돌면으로 구성했다. Heights of the retail frontage, entrance locations, upper footprints, equipment and lighting are estimates. All three anchors use the game's 3 m terrain datum.

## 재생성 / Rebuild

Run `node scripts/gen-songdo-centroad.mjs` and `node tests/songdo-centroad.mjs`. Check each tower's outline, roof height, neighbouring exclusions, lighting and GLB budget.
