# 시외 환승 재조회 / Intercity search recovery

| 비교 / Comparison | 커밋 / Commit |
| --- | --- |
| 변경 전 / Before | `a3ff07948823cec8b732858fcbce9500978333c5` |
| 변경 후 / After | `82d31773d2916d99cbadad542da0b3754feb8bc6` |

## 한국어

`npm run ui:visual`로 게임 휴대폰과 내장 시간표를 Chromium에서 비교했다. 두 버전 모두 한국어, 서울 시간대, PC 1280×720 마우스와 모바일 390×844 터치 에뮬레이션을 사용했다. 배경은 가리고 휴대폰만 표시했다.

1. 창원중앙역에서 2026년 12월 27일 일요일 23:30에 시외 환승을 열고 휴대폰을 닫았다. 월요일 00:30에 다시 열 때 요일과 시각을 직접 바꾸지 않았다. 검색 양식이 월요일 00:30으로 갱신되고 첫 출발편도 이미 떠난 KTX 227편 23:36에서 KTX 202편 05:12로 바뀐다.
2. 월요일 07:00에 황간에서 평택고속버스터미널까지 직통으로 검색했다. 버스 결과가 없을 때 **다른 교통수단도 확인**을 누르면 황간역에서 평택역까지 가는 ITX-새마을 1002편(07:36 출발, 09:29 도착)이 나온다. 양 끝의 이동 거리 328 m와 278 m는 별도이며 이동 시간은 열차 시간에 포함되지 않는다.

변경 전에는 재조회 버튼이 없어 `options`와 `train`의 변경 전 사진에 마지막으로 도달한 검색 결과 화면을 담았다. 두 입력 방식 모두 가로 넘침과 버튼 글자 잘림은 관찰되지 않았다.

## English

The comparison used `npm run ui:visual` with the game phone and bundled schedules in Chromium. Both revisions used Korean, Asia/Seoul, a 1280×720 mouse viewport and a 390×844 emulated touch viewport. The capture isolates the phone from the world.

1. Open Intercity at Changwonjungang at 23:30 on Sunday, 27 December 2026. Close the phone and reopen it at 00:30 Monday without editing either field. The form now follows the new day. The first departure changes from the previous evening's KTX 227 at 23:36 to KTX 202 at 05:12.
2. At 07:00 Monday, search for a direct coach from Hwanggan to Pyeongtaek Express Bus Terminal. With no coach result, choose **Check other transport** and select the station pair. ITX-Saemaeul 1002 runs directly from Hwanggan Station at 07:36 to Pyeongtaek Station at 09:29. The train times exclude the two access legs of 328 m and 278 m.

The earlier revision has no retry action. The before images for `options` and `train` show the last reachable result. Neither input mode showed horizontal overflow or clipped button text.

| 화면 / Screen | PC Before / After / Diff | Mobile Before / After / Diff |
| --- | --- | --- |
| 출발 시각 / Clock | [Before](clock/pc-before.png) [After](clock/pc-after.png) [0.03%](clock/pc-diff.png) | [Before](clock/mobile-before.png) [After](clock/mobile-after.png) [0.09%](clock/mobile-diff.png) |
| 출발편 / Departures | [Before](board/pc-before.png) [After](board/pc-after.png) [0.47%](board/pc-diff.png) | [Before](board/mobile-before.png) [After](board/mobile-after.png) [1.53%](board/mobile-diff.png) |
| 직통 검색 / Direct search | [Before](direct/pc-before.png) [After](direct/pc-after.png) [2.06%](direct/pc-diff.png) | [Before](direct/mobile-before.png) [After](direct/mobile-after.png) [6.23%](direct/mobile-diff.png) |
| 대체 경로 / Alternatives | [Before](options/pc-before.png) [After](options/pc-after.png) [5.20%](options/pc-diff.png) | [Before](options/mobile-before.png) [After](options/mobile-after.png) [15.85%](options/mobile-diff.png) |
| 열차 선택 / Selected train | [Before](train/pc-before.png) [After](train/pc-after.png) [9.79%](train/pc-diff.png) | [Before](train/mobile-before.png) [After](train/mobile-after.png) [29.72%](train/mobile-diff.png) |
