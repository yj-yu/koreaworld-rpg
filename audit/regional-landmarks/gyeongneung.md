# 고양 서오릉 경릉의 두 능침

[덕종릉](goyang-gyeongneung-deokjong.jpg)과 [소혜왕후릉](goyang-gyeongneung-sohye.jpg)을 각각 다섯 방향에서 검토했다. 각 행의 왼쪽이 낮이고 오른쪽이 밤이다. 게임 로더와 지형을 사용했으며 주변 나무와 건물은 제외했다.

## 배치와 석물

- [항공사진](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉_전경(항공).jpg)에서 두 언덕을 확인했다. [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [덕종릉](https://www.openstreetmap.org/way/461481319)과 [소혜왕후릉](https://www.openstreetmap.org/way/461481321) 외곽에서 곡장 모서리를 각각 여섯 개씩 따고 열린 쪽을 정면으로 삼았다. 지도에는 봉분 경계가 따로 없어 봉분 위치와 반경은 추정했다.
- [덕종릉 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉(덕종)_능침.jpg)과 [문석인](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉(덕종_문석인).jpg)을 참고했다. 의경세자로 안장된 덕종의 봉분에는 난간을 두지 않았고 문석인과 석마를 한 쌍씩 세웠다.
- [소혜왕후릉 정면](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉(소혜왕후)_능침.jpg)과 [후면](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉(소혜왕후릉)_능침_미술_2009년(출처_국립문화재연구소).jpg)에서 난간, 망주석, 두 줄의 문무석인과 석마를 확인했다. [무석인](https://commons.wikimedia.org/wiki/File:고양_서오릉_경릉(소혜왕후)_무석인.jpg)의 갑옷과 검을 단순화했다.
- 사진은 참고 자료로만 사용했다. 봉분의 높이, 석수의 종류와 세부 배치, 조각 문양과 야간 밝기는 추정이다. 능침의 실제 평탄한 단과 달리 게임의 지형 경사를 유지했다. 정자각과 홍살문은 별도 작업이다.

## 시안 검토

[위쪽 초안과 아래쪽 수정본](gyeongneung-review.jpg)을 비교했다. 경사진 땅이 봉분 위쪽까지 영향을 주어 정상이 치우쳐 보였다. 정점에 가까울수록 지형의 영향을 더 빠르게 줄였다. 장명등에 팔각 지붕의 골과 연꽃 장식을 새기고 문석인 관모의 앞뒤 높이를 다르게 했다. 어두울 때 잔디와 돌이 구별되도록 밝기를 조정했다. Blender로 앞뒤 형상을 확인했다.

| 모델 | 삼각형 | GLB 바이트 | 그리기 호출 |
| --- | ---: | ---: | ---: |
| 덕종릉 | 14,672 | 688,500 | 1 |
| 소혜왕후릉 | 20,876 | 875,096 | 1 |

## Reproduction

Run `node scripts/gen-gyeongneung-grounds.mjs` and `node tests/ikneung.mjs`. The tests check terrain placement, the presence or absence of railing caps, stone figures and collision footprints, the lamp, the offering table, night materials and mesh budgets.
