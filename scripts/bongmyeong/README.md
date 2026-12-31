# 대전 유성구 봉명동 / Bongmyeong-dong, Daejeon

2026년 12월 31일 카카오맵 로드뷰 2026년 9월 촬영분에서 건물 10동의 외벽 16면을 대조했다. [외벽별 기록](../../data/bongmyeong/fronts/bongmyeong-spa.json)에 파노라마 번호와 방향, 관찰 범위를 적었다. 게임의 점포 50칸을 꾸몄으며 상호, 출입구, 건물 높이와 충돌 경계는 유지했다. 도로에서 가려진 부분과 색상, 간격은 추정이다.

The survey covers 50 game bays on 16 faces of 10 buildings. The wall notes give headings and panorama IDs for September 2026 Kakao Map imagery viewed on 2026-12-31. Materials, spacing and hidden details are estimates. Game tenants, heights, doors and collision remain unchanged. No photos or logos are distributed.

| 위치 / Site | 로드뷰에서 확인한 특징 / Street observations |
|---|---|
| 아케이드커피 안뜰 | 노란 천 차양과 목재 좌석, 오른쪽 밝은 벽돌 벽의 원형 구멍 / Yellow fabric, timber seating and an opening through the right brick screen |
| 안뜰 옆 골목 | 회색 금속판과 검은 계단 입구, 수목이 있는 단 / Grey metal, dark stair entrance and raised planting |
| 맞은편 식당가 | 밝은 벽과 빨간 차양 끝단, 옆 가게의 어두운 창과 화분, 목재 격자 / Red trim on ivory, dark glass, planters and wood lattice |
| 스탕달호텔 | 얼룩진 회색 석재, 검은 캐노피, 긴 화단의 대나무 / Mottled grey stone, black canopy and bamboo troughs |
| 대로변 병원과 마트 | 밝은 기둥과 푸른 유리, 마트의 녹색 띠와 분홍 타일 / Pale piers, blue glass, green supermarket fascia and pink tile |

안뜰은 1215428325에서 북쪽과 북동쪽을 보고 1215428328과 1215428331에서 계단을 확인했다. 맞은편은 1215428313, 1215428319, 1215428322를 비교해 목재 창과 주차장 쪽을 구분했다. 실제 안뜰의 높이 차와 전구 줄은 생략하고 차양은 두 칸으로 나눴다. 마트는 사진보다 높다.

The court was checked looking north and northeast from 1215428325 and back from the stairs at 1215428328 and 1215428331. Three views across the street locate the timber windows and the garage at opposite ends. The court uses two awnings and omits the raised terrace and string lights. The game supermarket is taller.

## 재현 / Reproduction

```sh
node scripts/regional-streets/build.mjs bongmyeong
node scripts/snu-station/fronts.mjs
node tests/regional-streets.mjs
node tests/storefronts.mjs
# With Vite running on port 5199
VIEWS=scripts/bongmyeong/views.json node scripts/snu-station/look.mjs /tmp/bongmyeong-views
```
