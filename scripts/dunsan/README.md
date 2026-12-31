# 대전 둔산동 타임월드 주변 / Dunsan-dong, Daejeon

타임월드 서쪽과 북쪽 건물 40동, 점포가 있는 벽 44면의 144칸을 다룬다. 게임의 지역 타일에서 건물 중심과 높이를 읽고 간판의 순서와 벽의 폭에 맞춰 배치했다. 백화점 모델과 충돌 윤곽, 기존 간판 위치를 유지한다.

## 로드뷰 대조 / Street references

카카오맵 2026년 9월과 10월 촬영분을 2026년 12월 30일에 확인했다. 아래 10면의 `note`에 파노라마 번호와 방향을 기록했다. 나머지 34면과 가려진 칸, 정확한 색, 층수, 창 간격은 추정이다.

| 지점 / Location | 확인한 부분 / Visible details |
|---|---|
| 떡반집과 슈퍼크리스피 | 짙은 차양과 붉은 외벽 / Dark counter awning and red surround |
| 굴뚝막창 | 밝은 옆벽 사이 넓은 계단 / Wide steps between pale walls |
| 유성닭발 | 검은 접이문과 낮은 단 / Black folding doors and shallow step |
| 바다생선과 써클 | 붉은 줄무늬 차양, 파란 하부와 어두운 입구 / Striped awning, blue base and recessed entry |
| 용용선생 | 짙은 창틀과 얇은 붉은 선 / Dark frames and a thin red edge |
| 메가커피와 금은방 | 노란 차양과 카운터, 검은 진열창 틀 / Yellow shade and counter, black display framing |
| 공차와 면집 | 크림색 간판 바탕, 붉은 테두리, 옆집 나무틀 / Cream fascia, red edge and timber frame next door |
| 스타벅스 | 유리 모서리와 어두운 기둥 / Glazed corner and dark column |
| 파리바게뜨 | 남색 차양과 양옆의 밝은 기둥 / Navy shade between pale piers |
| 마라인더컵과 맘스터치 | 주황 입구와 노란 외장, 입간판 / Orange entrance, yellow surround and menu boards |

공차처럼 게임 간판과 실제로 보이는 출입구가 반대편인 곳은 상점 형태만 참고했다. 실제 출입구 위치를 재현하지 않는다.

Ten of 44 walls were compared with September and October 2026 Kakao Map Roadview on 2026-12-30. The panorama and heading are in each wall's `note`. Where game signs face a different street, the treatment follows the sign in game. Unseen bays, exact colours, storey counts and spacing are estimates. No street imagery is included. Views use world metres.

굴뚝막창 앞은 보도의 폭과 경사에 따라 두 단, 한 단 또는 평지로 표시한다. 25칸에 업종별 진열이나 계단을 적용했다. 진열 상품과 단 높이는 추정이다.

The grill entrance uses two treads, one or none according to the pavement. The 25 updated bays use estimated stock and step heights.

```sh
node scripts/regional-streets/build.mjs dunsan
node scripts/snu-station/fronts.mjs
node tests/regional-streets.mjs
node tests/storefronts.mjs
# Vite on port 5199
node scripts/regional-streets/walls.mjs dunsan /tmp/dunsan.json
VIEWS=scripts/dunsan/views.json node scripts/snu-station/look.mjs /tmp/dunsan-day
```
