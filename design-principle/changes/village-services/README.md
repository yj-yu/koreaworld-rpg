# 코스 주변 시설 / Facilities along route

기준 커밋 `0a50e8ebbb63`과 이 변경의 여행 수첩을 같은 조건에서 비교했습니다.
한국어 Chromium에서 PC는 1280×720 마우스, 모바일은 390×844 터치로 실행했습니다.
플레이어 위치는 북위 35.2756°, 동경 127.13816°이며 한국 시각은 2027년 1월 31일 00시 01분입니다.
새 저장 상태로 강릉시 도시보건지소 배달 코스를 열었습니다. 시설 목록과 상세 화면이 없던 기준판에서는 진입 직전 코스 미리보기를 기록했습니다.

The baseline is `0a50e8ebbb63`. Both sides use Chromium in Korean with a mouse at 1280×720 and touch at 390×844.
Each run opens the same Gangneung delivery with a fresh save, player coordinates 35.2756° N, 127.13816° E
and a fixed clock at 00:01 KST on 31 January 2027. The new list and detail views use the delivery preview
as their baseline because that was the last screen available before entering the feature.

| 화면 / View | 변경 / Change |
| --- | --- |
| [미리보기 / Preview](preview/) | 출발 전 시설 조회 버튼 / Look up facilities before departure |
| [시설 목록 / Nearby](nearby/) | 코스 전체에서 종류별 최단거리 한 곳씩 / Closest entry for each type across the route |
| [상세 / Details](details/) | 강릉역 안내센터의 기준 정류장, 방향, 거리와 자료 기준일 / Reference stop, bearing, distance and source dates for Gangneung Station tourist information |
| [배달 중 / Active](active/) | 첫 목적지 안내를 유지하며 시설 조회 / Open facilities while keeping the first checkpoint |

각 폴더에 PC와 모바일의 변경 전후 화면과 픽셀 차이가 있습니다. 전체 게임 배경은 제외하고 실제 여행 수첩 대화 상자만 비교했습니다.
Each folder contains before, after and pixel-difference images for both devices. The comparison isolates
the actual Journeys dialog on a common background. The full game world is outside the capture.

Serve each checkout's `public/` at its own origin, then run

```sh
npm run ui:visual -- --before "$BASE_URL" --after "$BRANCH_URL" --scenario scripts/regional-access/visual.mjs --out design-principle/changes/village-services
node scripts/regional-access/browser.mjs
```
