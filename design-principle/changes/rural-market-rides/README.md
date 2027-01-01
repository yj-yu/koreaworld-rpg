# 읍면 버스 찾기 / Rural bus routes

- Before / origin/main `e82c6982329a8ecae3d7cebd5bdf7e5bc4d81dda`
- After / feature `22ccfade563baf66eaf94b9471cb0db41808dc67`

|화면 / View|기기 / Device|변경 전|변경 후|차이 / Diff|
|---|---|---|---|---|
|시군구 / Districts|PC 1366 × 768|[Before](directory/pc-before.png)|[After](directory/pc-after.png)|[0.84%](directory/pc-diff.png)|
|마을 / Localities|PC 1366 × 768|[Before](localities/pc-before.png)|[After](localities/pc-after.png)|[1.29%](localities/pc-diff.png)|
|시장행 / Market|PC 1366 × 768|[Before](pc-before.png)|[After](pc-after.png)|[1.55%](pc-diff.png)|
|귀가 / Return|PC 1366 × 768|[Before](home/pc-before.png)|[After](home/pc-after.png)|[1.25%](home/pc-diff.png)|
|시군구 / Districts|Mobile 360 × 740|[Before](directory/mobile-before.png)|[After](directory/mobile-after.png)|[3.22%](directory/mobile-diff.png)|
|마을 / Localities|Mobile 360 × 740|[Before](localities/mobile-before.png)|[After](localities/mobile-after.png)|[4.64%](localities/mobile-diff.png)|
|시장행 / Market|Mobile 360 × 740|[Before](mobile-before.png)|[After](mobile-after.png)|[6.14%](mobile-diff.png)|
|귀가 / Return|Mobile 360 × 740|[Before](home/mobile-before.png)|[After](home/mobile-after.png)|[5.10%](home/mobile-diff.png)|

한국어로 수요일 전남광주 함평군 나산면 모정마을 정류장(x -32011, z 272205)에서 지역 탐색, 시군구별 찾기를 엽니다. 변경 후 화면에서 읍면 버스 찾기, 전남광주, 함평군, 나산면, 양방향만, 전통시장을 고릅니다. 모정마을에서 월야시장 방면 79번을 확인하고 반대편 운행 보기로 57번을 확인합니다. 두 방향 모두 횟수 추정 표시가 있습니다. 기존 화면에는 이 기능이 없어 시군구 메뉴를 유지했습니다.

Both sides start in Korean on Wednesday at the Mojeong stop, Hampyeong County. The search manager opens Browse by district. Only After can select Rural bus routes, Jeonnam-Gwangju, Hampyeong, Nasan, both directions and traditional markets. Selecting Mojeong shows bus 79 toward Worya market. The reverse direction shows bus 57. Both are labelled estimates. Before stays on the existing district menu.

검색 모듈과 지역 자료, 검색 스타일을 브라우저에서 비교했습니다. 휴대폰은 터치 화면을 모의했으며 영문 동작은 별도로 확인했습니다.

The comparison uses the real search modal fixture, stylesheet and local data with `npm run ui:visual`. Mobile captures emulate touch. English controls were checked separately. The fixture excludes the 3D scene.
