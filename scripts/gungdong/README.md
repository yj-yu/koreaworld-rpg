# 대전 궁동 로데오거리 / Gung-dong, Daejeon

충남대 앞 상가 13동의 벽 14면에 점포 전면 34칸을 맞췄다. 카카오맵 로드뷰 2026년 9월 촬영분을 2026년 12월 31일에 확인했다. data/streets/cnugung/fronts.json 각 벽의 `note`에 파노라마 번호, 방향과 관찰한 부분을 적었다. 가게가 바뀐 곳도 게임에 있던 상호와 출입구를 유지한다. 사진에 가려진 부분, 색상값, 층수와 창 간격은 추정이다.

The 14 walls use September 2026 Kakao Map Roadview, reviewed on 2026-12-31. Each wall records its panorama and heading. The two faces of the coffee shop share one building. Building footprints, heights, bays, signs and doors follow the game, including where tenants differ. Hidden parts, colour values, floor counts and window spacing are estimates. No street images are distributed.

| 위치 / Location | 사진에서 확인한 부분 / Visible details |
|---|---|
| 선마트 | 흰 간판과 녹색 차양, 옆 회색 타일 / Green awning below white panel, grey tiles next door |
| 포토이즘 | 유리문 위 흰 패널 / White panel over glass doors |
| 아트박스와 올리브영 | 흰 벽과 은색 골판, 위층 유리창 / White surround adjoining ribbed silver fascia below green glass |
| 아임일리터 모서리와 옆면 | 잘린 모서리의 베이지색 간판과 짙은 차양, 옆 가게 화분 / Tan corner, dark awning and pots at the next shop |
| 역전할머니맥주 | 검은 외장과 오른쪽 노란 간판 / Dark shop beside yellow panel |
| 헌터독 | 노란 차양과 양쪽 기계 / Machines flanking the entrance under a yellow awning |
| 설빙 쪽 | 밝은 띠와 짙은 유리, 입간판 / Pale fascia, dark glass and menu board |
| 춘해루 | 황토색 벽, 붉은 띠, 가로 블라인드 / Ochre wall, red fascia and horizontal blinds |
| 중앙칼국수 | 분홍빛 석재와 검은 차양 / Rose stone and black shade |
| 면식관 쪽 | 벽돌 외벽, 주황색 띠 옆 검은 미용실 / Brick above orange fascia and dark salon |
| 청춘블루스 쪽 | 흰 격자창과 메뉴판 / White window grids and menus |
| 작교2 쪽 | 검은 석재와 청동색 창틀 / Black stone and bronze frames |
| 연취 | 밝은 벽돌, 자주색 차양과 화분 / Pale brick, wine red awning and pots |

## 재현 / Reproduction

```sh
node scripts/streets/build.mjs
node scripts/snu-station/fronts.mjs
node tests/streets.mjs
node tests/storefronts.mjs
# With Vite on port 5199
VIEWS=scripts/gungdong/views.json node scripts/snu-station/look.mjs /tmp/gungdong
```
