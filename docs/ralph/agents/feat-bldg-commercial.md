# [BLDG-A] 상업 건물(k=3) — feat/bldg-commercial 작업 기록

기준선(HEAD 37bc6d25): DC 105 · 삼각형 1,148,860 · worker gzip 14,526B(14.2KB) · totalJS 359.1KB

- 2026-12-07 08:33Z | 상가 1층 차양(어닝): k=3 길가 shop 띠 면의 70%(해시), 간판 아래(st−1.2m)에서 0.6~0.9m 돌출·끝 0.3m 처짐+앞 드림 0.25m, 양끝 0.4m 들여씀, 색은 SIGN 팔레트 해시(절차적 추정), detB(detail 2)·면당 6 tri | DC 105(±0) / 삼각형 1,153,576(+0.41%) / worker +222B(14.4KB) / totalJS 359.3KB · audit overlap 0·onRoad 0 · perf exit 0 | 37.56935,126.98790 bearing 60 eyeH 2 (.agent-shots/awn5.png), 37.56955,126.98790 bearing 90 (awn4.png) | 완료
- 2026-12-07 08:42Z | 옥상 간판 프레임: k=3·h 12~26m(4~8층)·≤5각 외곽·건물 해시(r2>0.8, 약 20%)의 길가 면마다 면 중점에서 0.6m 안쪽 옥상에 철골 다리 2(0.15×0.8m, AC색) + 무창 단색 판(폭 min(0.6L,8m)×2.4m, 그 면 간판색), detB(절차적 추정) / worker 예산 맞추려 차양 변경: 앞 드림 제거→끝 0.4m 처짐(윗면+밑면 4tri), 색은 그 면 간판색 | DC 105(±0; 1회차 107은 스트리밍 타이밍 노이즈, 재측정 105) / 삼각형 1,153,084(+0.37%; 1회차 1,181,538) / worker 누적 +249B(14,775B, 14.4KB) / totalJS 359.4KB · audit overlap 0·onRoad 0 · perf exit 0 | 37.56935,126.98598 bearing 0 eyeH 22 (.agent-shots/sign5.png), 37.56890,126.98684 bearing 10 eyeH 20 (sign4.png), 차양 37.56885,126.98650 (sign2.png) | 완료
- 2026-12-07 08:42Z | 상가 옥상 테두리 난간(파라펫) | 미착수 — worker gzip 누적 +249B로 에이전트 예산(≤250B) 소진. 추가하려면 리드의 예산 재배정 필요 | - | 포기(예산)
