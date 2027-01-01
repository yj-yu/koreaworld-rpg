# 남한산성 행궁 좌승당과 일장각

[좌승당](gwangju-jwaseungdang.jpg)과 [일장각](gwangju-iljanggak.jpg)을 게임 로더로 불러와 현장 지형 위에서 각각 다섯 방향으로 촬영했다. 왼쪽은 낮, 오른쪽은 밤이다. 주변 건물과 나무는 비교에서 제외했다.

## 근거와 한계

[OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [좌승당](https://www.openstreetmap.org/way/873374983)과 [일장각](https://www.openstreetmap.org/way/893880486) 외곽을 지붕 기준으로 해석했다. 폭은 각각 약 17.7 m와 11.2 m다. 좌승당의 지형은 중심에서 좌우 6 m 지점끼리 약 2 m 차이가 난다. 게임 지형에 맞춰 기단을 깊게 하고 앞에 12단과 15단의 진입 계단을 두었다. 기단 높이와 계단 수는 현장 실측값이 아니다.

행궁 사진에서 [높은 마루의 초석과 팔작 처마](https://commons.wikimedia.org/wiki/File:Korea_Namhansanseong_Fortress_20_(14143512334).jpg), [네 칸의 창호와 판벽](https://commons.wikimedia.org/wiki/File:Korea_Namhansanseong_Fortress_08_(14140405272).jpg)을 참고했다. 사진 속 현판으로 건물명을 확인하지 못해 전각별 세부 배치와 형태, 높이, 단청과 조명은 추정했다. 사진과 글자는 모델에 넣지 않았다. 두 전각은 외관과 앞 기단까지 구현했으며 내부는 닫혀 있다.

## 시안 검토

[위쪽 초안과 아래쪽 최종본](side-halls-review.jpg)을 같은 위치에서 비교했다. 두 전각의 창호가 비슷했고 일장각 옆면과 처마 밑이 밋밋했다. 일장각은 두 짝 창호에 붉은 판벽을 붙이고 옆벽에 돌과 벽돌 무늬를 넣었다. 좌승당은 마루 앞 디딤돌과 측면 공포를 추가했다. 보 끝 단청과 밤에 보이는 창살의 밝기도 구분했다. Blender에서 지붕과 기단을 앞뒤로 비교했다.

| 전각 | 삼각형 | GLB 바이트 | 그리기 호출 | 텍스처 |
| --- | ---: | ---: | ---: | ---: |
| 좌승당 | 17,248 | 1,069,532 | 3 | 4 |
| 일장각 | 12,840 | 836,512 | 3 | 4 |

## Reproduction

Run `node scripts/gen-side-halls.mjs` and `node tests/jihwamun.mjs`. The tests compare each approach tread against its mesh, check closed fronts and exercise both directions at walking and running speed on sampled terrain.
