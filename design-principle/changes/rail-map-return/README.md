# 서울역에서 지상 노선도로 돌아오기 / Back to the surface map at Seoul Station

- Before `1dec816f95291873387806a9b71fa2a15c88d728`
- After `e16fcea9fceea91f0ce30a110d6a2fd3fddef925`
- PC 1280 × 720, mobile 390 × 844, CSS pixel ratio 1, Chrome 151 headless, ko-KR, Asia/Seoul.

같은 로컬 배포 빌드 조건에서 서울역 중앙 출입문으로 들어가 대합실에서 KTX 경부선을 골랐습니다. 지상으로 걸어 나온 후 지도와 목록을 다시 열었습니다. 양쪽 모두 역 안에서는 63개 중 10개 역이 보였습니다. 지상에서는 빈 목록이 전철역 661개로 복구되고 전체 노선이 선택됩니다. 기존의 지상 검색 유지 동작은 별도 회귀 검사에 포함했습니다.

두 화면 모두 [비교 시나리오](../../rail-map-return.mjs)를 `npm run ui:visual`로 실행했습니다. 노선도만 촬영했습니다. 3D 배경, 네이티브 PC와 실제 휴대전화는 이번 비교에서 제외했습니다.

Both local production builds use the same entrance, concourse, KTX Gyeongbu filter and walk back to street level. Both showed 10 of 63 intercity stations inside. Upon reopening outside, the empty directory returns to 661 stations with all lines selected. A separate regression test covers a surface search across reopenings.

Run `npm run ui:visual` with `--scenario design-principle/rail-map-return.mjs` and two local builds. These images isolate the map. They exclude 3D rendering, native PC and physical mobile devices.
