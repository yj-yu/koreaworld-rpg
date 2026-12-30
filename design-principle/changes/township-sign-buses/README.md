# 읍면 생활권 버스 / Township buses

- Before / origin/main `81e90e3653a9a69caed1ed487dda2edd6ac22fbc`
- After / feature `4a522b16b1c56f0296b28db729c3c51c5f37d94a`

|화면 / View|환경 / Viewport|Before|After|Diff|
|---|---|---|---|---|
|기본 목록 / Regular list|PC 1366 × 768|[Before](regular/pc-before.png)|[After](regular/pc-after.png)|[9.25%](regular/pc-diff.png)|
|환승 지점 / Hub choice|PC 1366 × 768|[Before](selector/pc-before.png)|[After](selector/pc-after.png)|[22.43%](selector/pc-diff.png)|
|갈 때 / Outbound|PC 1366 × 768|[Before](destination/pc-before.png)|[After](destination/pc-after.png)|[22.29%](destination/pc-diff.png)|
|올 때 / Return|PC 1366 × 768|[Before](return/pc-before.png)|[After](return/pc-after.png)|[22.25%](return/pc-diff.png)|
|기본 목록 / Regular list|Mobile 360 × 740|[Before](regular/mobile-before.png)|[After](regular/mobile-after.png)|[1.98%](regular/mobile-diff.png)|
|환승 지점 / Hub choice|Mobile 360 × 740|[Before](selector/mobile-before.png)|[After](selector/mobile-after.png)|[52.89%](selector/mobile-diff.png)|
|갈 때 / Outbound|Mobile 360 × 740|[Before](destination/mobile-before.png)|[After](destination/mobile-after.png)|[46.60%](destination/mobile-diff.png)|
|올 때 / Return|Mobile 360 × 740|[Before](return/mobile-before.png)|[After](return/mobile-after.png)|[46.49%](return/mobile-diff.png)|

기존 목록과 읍면 생활권 버튼을 누른 상태를 비교합니다. 평일 함평 터미널에서 호암떡방앗간을 검색하면 갈 때는 함사거리정류장에서 내리고 올 때는 원사거리에서 탑니다. 기존 화면은 같은 검색어로 결과가 없습니다.

Both revisions use the directory's real Korean UI, CSS and local data. Only the new flow offers the hub selector. Searching for the same sign in the old directory yields no matching route. The two directions use independent stops. The comparison uses desktop and touch emulation, without the 3D scene. English interactions were checked separately.
