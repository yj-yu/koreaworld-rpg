# 대구역 오페라W / Daegu Station Opera W

[다섯 동의 낮과 밤 / Five paired views](opera-w.jpg)

![초안 위, 수정본 아래 / Draft above, revision below](opera-w-review.jpg)

## 외관 검토 / Review

첫 시안은 공원에서 본 전면이 지나치게 대칭이고 옥상이 평평했다. 시공사 사진을 참고해 넓은 파란 유리 구간과 흰 수직선의 위치를 달리하고, 네 층 간격으로 돌출된 띠를 넣었다. 103동은 정면의 구성을 좌우로 뒤집었다. 지붕은 두 높이로 나누고 낮은 쪽 가장자리에 푸른 조명을 넣었다.

The revision offsets the white piers and mirrors the east end of the park frontage. Projecting bands divide the blue glazing into groups of four floors. The stepped rooftop carries a separate light strip. Game loader views isolate the five towers on level ground. Blender comparisons cover 102 from opposite sides.

## 근거와 추정 / Evidence and estimates

[시공사 / IS Dongseo](https://www.isdongseo.co.kr/project/list/14?category=0101), [전면 사진 / Park view](https://www.isdongseo.co.kr/upload/project/7a518bfbbf31b7006b721389dd257509.jpg). [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. 게임 지도 283,374 타일과 지도 외곽선을 대조했다. 동 번호와 지붕 높이는 건축물대장을 출처로 명시한 SkyscraperPage의 위치와 미터 단위 기록을 참고했다.

| 동 / Map | 층 / Levels | 지붕 높이 / Roof (m) | KR record |
| --- | ---: | ---: | ---: |
| [101](https://www.openstreetmap.org/way/1415182312) | 44 | [134.7](https://skyscraperpage.com/cities/?buildingID=125473) | 361 |
| [102](https://www.openstreetmap.org/way/1415182311) | 44 | [138.1](https://skyscraperpage.com/cities/?buildingID=125475) | 365 |
| [103](https://www.openstreetmap.org/way/1415182313) | 45 | [137.8](https://skyscraperpage.com/cities/?buildingID=125476) | 366 |
| [104](https://www.openstreetmap.org/way/1415182314) | 45 | [137.8](https://skyscraperpage.com/cities/?buildingID=125477) | 308 |
| [105](https://www.openstreetmap.org/way/1415182315) | 44 | [134.7](https://skyscraperpage.com/cities/?buildingID=125478) | 307 |

[대구 마천루 목록](https://ko.wikipedia.org/wiki/대구광역시의_마천루_목록)과 일부 높이가 다르다. 103동은 목록에 135 m로 기재돼 있다. 출입구와 창 배치, 지붕 단차, 야간 조명은 추정이다. Exterior only. The regional list gives 135 m for 103. We used the more precise individual records linked above, which cite the Korean building register. Entrances, window spacing, roof steps and night lighting are estimates. No logos or photographic textures.

## 재생성 / Rebuild

Run `node scripts/gen-opera-w.mjs` and `node tests/opera-w.mjs`.
