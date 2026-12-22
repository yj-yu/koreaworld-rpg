# 대구 수성범어W / Suseong Beomeo W

[다섯 동 낮과 밤 / Five paired views](beomeo-w.jpg)

![초안 위, 수정안 아래 / Draft above, revision below](beomeo-w-review.jpg)

## 검토 / Review

초안은 전면 상단이 낮고 어두운 창이 촘촘해 시공사 사진보다 무거워 보였다. 정면의 흰 프레임을 넓히고 푸른 유리 구간을 밝히고, 중간층에 환기구를 넣었다. 옥상의 강한 붉은 띠는 작은 경고등으로 줄였다. 출입문에 손잡이와 차양 지지대를 추가했다.

The revision raises the front screen above the rear wings, widens the pale frames around the blue ribbon, and separates the mechanical floor with louvres. A cool gradient replaces the red roof band, leaving red only on the beacons. Game loader views isolate all five towers on level ground. Blender comparisons cover 103 from two sides.

## 근거와 추정 / Evidence and estimates

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [101](https://www.openstreetmap.org/way/1159195206), [102](https://www.openstreetmap.org/way/1159195205), [103](https://www.openstreetmap.org/way/1159195203), [104](https://www.openstreetmap.org/way/1159195204), [105](https://www.openstreetmap.org/way/1159195202). KR tile 290,379 record 37 and tile 291,379 records 48, 50, 37 and 13. The 50 or 54 perimeter points per tower control both collision and replacement of the existing shells.
- [시공사 / IS Dongseo](https://www.isdongseo.co.kr/project/list/14?category=0101), [외관 사진 / Exterior](https://www.isdongseo.co.kr/upload/project/0b0968a1c161ecfa30a2b7b130daa07f.jpg), [단지 개요 / Complex](https://ko.wikipedia.org/wiki/수성범어W). 지도 기본 건물의 175 m 대신 단지 자료의 59층, 지붕 190 m를 반영했다. The model uses the published 190 m roof and 59 levels, with three lobby levels and 56 window rows. The generic map records give 175 m.
- 푸른 유리 구간, 차양과 옥상 설비의 치수는 추정이다. 실제 점등 순서와 색은 확인하지 못해 상단 조명은 고정된 색 변화로 표현했다. 외관만 구현했다. Blue glazing, entrances, equipment and lighting are estimates. The crown uses a static gradient. Exterior only, without logos or photographic textures.

## 재생성 / Rebuild

Run `node scripts/gen-beomeo-w.mjs` and `node tests/beomeo-w.mjs`.
