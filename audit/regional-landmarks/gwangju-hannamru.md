# 남한산성 행궁 한남루

[정면과 상공, 성 안쪽, 오른쪽 통로, 현판](gwangju-hannamru.jpg)을 낮과 밤에 비교했다. 게임의 랜드마크 로더에 해당 좌표의 지형 높이를 적용했다. 주변 지도와 수목은 생략했다.

## 근거와 추정

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [한남루 윤곽](https://www.openstreetmap.org/way/872196108)에서 중심과 방향, 지붕의 크기 약 14.84 m × 9.44 m를 추정했다. 지형 기준 높이 10.32 m, 기둥 간격, 담장 길이와 야간 조명은 실측값이 아니다.
- [한남루 정면](https://commons.wikimedia.org/wiki/File:한남루_(2).jpg)에서 흰 현판에 오른쪽부터 漢南樓, 앞기둥 주련 네 폭과 난간, 장초석을 확인했다. 주련은 사진을 판독해 서체로 다시 조판했으므로 원본과 글자 모양이나 일부 한자가 다를 수 있다.
- [행궁 입구](https://commons.wikimedia.org/wiki/File:남한산성행궁.jpg)와 [전경](https://commons.wikimedia.org/wiki/File:남한산성_행궁_전경_(한국민족문화대백과사전,_2016).jpg)은 문짝의 개방 상태가 다르다. 게임에서는 양옆을 열고 가운데와 왼쪽 협문을 닫았다. 앞 계단 다섯 단과 안쪽 바닥을 경사에 맞췄다. 사진은 비교에만 썼다.

## 시안 검토

[위쪽 초안과 아래쪽 최종본](hannamru-review.jpg)을 같은 시점에서 비교했다. 첫 모델에서는 기존 성문의 어두운 현판이 그대로 남았고, 밤에는 목재와 석재의 색이 비슷했다. 현판의 바탕과 글자색을 바꾸고 문고리, 잡상과 기둥 글판, 협문과 누각 아래 들보를 추가했다. 빛을 받는 목재의 붉은색을 살리고 계단의 과도한 명암 차를 낮췄다. Blender로 앞뒤 실루엣도 비교했다.

최종 GLB는 1,109,656 B이며 파일 기준 삼각형 17,290개, 그리기 호출 3회, 텍스처 4장이다.

안마당 쪽 계단 두 단의 높이 19 cm와 깊이 45 cm는 게임 지형에서 추정했다. 상세 지형에서는 대부분 땅에 묻힌다. 넓은 지역을 표시하는 개요 지형에서는 안에서 바깥으로 왼쪽 협문을 지날 때 66 cm 턱이 생겨 두 단을 덧댔다. 양쪽 길마다 중심과 좌우 네 위치에서 걷기와 달리기로 오가며 10, 20, 30, 60 Hz를 비교했다. 개요 지형에서 통과한 경우는 160회 중 120회에서 160회, 상세 지형에서는 전후 모두 160회였다.

## Reproduction

Run `node scripts/gen-jihwamun.mjs` with Noto CJK installed. Then run `node tests/jihwamun.mjs` to check the four fortress gates and the palace entrance. The palace test traces both open lanes and the shut centre, checks step levels against mesh intersections and traverses each lane at two speeds in both directions using separate terrain profiles. It repeats both routes on the detailed and fallback surfaces. The two court-side treads fit these game surfaces and are estimates. Use `node scripts/gen-jihwamun.mjs --only palace` to rebuild just this entrance.
