# 이삿날 / Moving day

Before `111ed1c4fa39e236ba66821016efb9d32e91fae1`  
After `1b1a6ebfe8f579b2719509e2b6dc07aecfcf5748`

기존 도시 도장 놀이 목록에서 물수제비 아래에 이웃 목록을 여는 카드를 한 장 추가했습니다. 메뉴의 다른 동작과 카드 순서는 유지됩니다. 새 화면은 기존 버전에 없으므로 아래에 변경 후 모습만 별도로 첨부합니다.

The city play section gains one card after stone skipping. The adjacent cards retain their previous order. The new dialog has no counterpart on main, so the extra captures below show only the new flow.

| 화면 / View | 입력 / Input | Before | After | Changed |
| --- | --- | --- | --- | --- |
| 1280 × 720 EN | Mouse | [PC](pc-before.png) | [PC](pc-after.png) | 1.07% |
| 390 × 844 KO | Touch | [Mobile](mobile-before.png) | [Mobile](mobile-after.png) | 6.36% |
| 844 × 390 KO | Touch | [Landscape](landscape-before.png) | [Landscape](landscape-after.png) | 2.40% |
| 320 × 670 EN | Touch | [Small](small-before.png) | [Small](small-after.png) | 3.87% |

[사다리차 / Lift](pair/mobile-after.png) → [적재 / Truck](cargo/mobile-after.png) → [가구 배치 / Layout](room/pc-after.png) → [집들이 / Visit](tour/pc-after.png) → [저녁 / Evening](night/mobile-after.png)

실제 퀘스트 창과 도시 기능을 고정된 테스트 환경에서 열어 비교했습니다. 사다리차에서 상자 두 개를 내리고, 되돌리기와 다시 하기를 거친 뒤 페이지를 새로 열어 이사를 마치고 집을 다시 방문했습니다. 지형과 시민의 실시간 시뮬레이션은 이 비교에 포함되지 않습니다.

The visual runner mounts the real quest manager and city modules with a fixed test environment. On each viewport we collected two boxes, undid and redid the lift, reloaded, finished the move and revisited the saved room. The comparison excludes streaming terrain and live citizen simulation.


## 집들이 버퍼 / Tour buffers

Before `d2b56ee8d827fbf1a9be2d92855e0305977514f3`  
After `c933d516a0fb32f468ff0b667783cc96c3847f47`

같은 이사를 마친 뒤 가구 J를 방문하고 저녁에 시점을 돌려 가구 A를 선택했습니다. 24줄 단위로 렌더링하며 최대 가로 해상도는 540픽셀입니다. 작은 화면에서 모서리가 조금 더 부드럽게 보일 수 있습니다. 대화창과 가구 버튼의 위치는 유지됩니다. 가로 모바일에서 아래쪽은 이전과 같이 스크롤합니다.

After the same move, visit J, switch to evening, rotate, look down and visit A. The new 24-row raster caps width at 540 pixels. Edges change on high-density displays. Controls stay in place. Landscape phones scroll vertically as before.

| View | Before | After | Diff | Changed |
| --- | --- | --- | --- | --- |
| tour mobile | [before](buffers/tour/mobile-before.png) | [after](buffers/tour/mobile-after.png) | [diff](buffers/tour/mobile-diff.png) | 1.75% |
| night mobile | [before](buffers/night/mobile-before.png) | [after](buffers/night/mobile-after.png) | [diff](buffers/night/mobile-diff.png) | 1.33% |
| tour pc | [before](buffers/tour/pc-before.png) | [after](buffers/tour/pc-after.png) | [diff](buffers/tour/pc-diff.png) | 0.00% |
| night pc | [before](buffers/night/pc-before.png) | [after](buffers/night/pc-after.png) | [diff](buffers/night/pc-diff.png) | 0.00% |
| tour landscape | [before](buffers/tour/landscape-before.png) | [after](buffers/tour/landscape-after.png) | [diff](buffers/tour/landscape-diff.png) | 1.80% |
| night landscape | [before](buffers/night/landscape-before.png) | [after](buffers/night/landscape-after.png) | [diff](buffers/night/landscape-diff.png) | 3.39% |
| tour small | [before](buffers/tour/small-before.png) | [after](buffers/tour/small-after.png) | [diff](buffers/tour/small-diff.png) | 3.65% |
| night small | [before](buffers/night/small-before.png) | [after](buffers/night/small-after.png) | [diff](buffers/night/small-diff.png) | 3.62% |

## 이웃 이름 / Neighbour name

Before `3dcdb34c98bfb45044994f15cce36271486f11d3`  
After `b49048444573359e5bb0c51c416efdd4ea5e6462`

도시 놀이에서 이삿날의 여덟 번째 이웃을 선택했습니다. 재료 이름과 구별하기 위해 이름표를 유리 씨로 바꿨습니다. 영어 표기는 Yuri로 유지됩니다. 같은 시나리오에서 이름표만 한국어 두 화면에서 달라졌습니다.

Select the eighth neighbour from the same directory. The Korean heading adds an honorific to distinguish the name from glass in the shared dictionary. The English heading remains Yuri.

| View | Before | After | Diff | Changed |
| --- | --- | --- | --- | --- |
| mobile | [before](yuri/mobile-before.png) | [after](yuri/mobile-after.png) | [diff](yuri/mobile-diff.png) | 0.03% |
| pc | [before](yuri/pc-before.png) | [after](yuri/pc-after.png) | [diff](yuri/pc-diff.png) | 0.00% |
| landscape | [before](yuri/landscape-before.png) | [after](yuri/landscape-after.png) | [diff](yuri/landscape-diff.png) | 0.03% |
| small | [before](yuri/small-before.png) | [after](yuri/small-after.png) | [diff](yuri/small-diff.png) | 0.00% |
