# 기내 모니터의 국내선 지도 / Domestic route display

Before 72a43176d0557e5943a54d7964b9e21f0290b03f

After a29f75bbe27b215ed6409caa26121b7eb2ddb0a7

기내 모니터의 오른쪽 정보판을 피하도록 지도 중심과 좌표 배율을 조정했습니다. 비행 경로 양 끝의 공항 코드를 바깥쪽에 놓았습니다. 제주에서 포항경주로 갈 때 KPO가 정보판에 가려지지 않고, 양양에서 제주로 갈 때 양쪽 글자가 화면 안에 들어옵니다.

The map leaves room for the telemetry panel. Codes sit outside the line joining the endpoints. KPO clears the panel on the eastbound trip, and both labels fit vertically on the southbound trip.

| Flight | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| CJU-KPO | pc | [before](cju-kpo/pc-before.png) | [after](cju-kpo/pc-after.png) | [diff](cju-kpo/pc-diff.png) |
| CJU-KPO | mobile | [before](cju-kpo/mobile-before.png) | [after](cju-kpo/mobile-after.png) | [diff](cju-kpo/mobile-diff.png) |
| YNY-CJU | pc | [before](yny-cju/pc-before.png) | [after](yny-cju/pc-after.png) | [diff](yny-cju/pc-diff.png) |
| YNY-CJU | mobile | [before](yny-cju/mobile-before.png) | [after](yny-cju/mobile-after.png) | [diff](yny-cju/mobile-diff.png) |

동일한 비행 중간점에서 실제 기내 캔버스의 지도 영역을 분리해 ui:visual로 촬영했습니다. PC 1280×720, 터치 모의 390×844입니다. 두 장면은 배치 검증용이며 실제 운항 시간표와 무관합니다.

ui:visual captures the map cell from the cabin canvas at the same simulated midpoint on desktop (1280×720) and touch emulation (390×844). These layout fixtures make no claim about scheduled service. Full cabin perspective and physical handsets were outside this comparison.