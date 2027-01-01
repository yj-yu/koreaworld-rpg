# 마을 왕복 수첩 화면 비교

Before `77d8213f5ac2810bd2cdcfed22bac1092e380799`

After `5d71e3107c92f3bca3327ecbcdbce835d8bacb35`

지역 탐색에서 시군구별 찾기, 읍면 버스 찾기, 왕복 수첩 순서로 들어가 강촌역에서 한덕리로 출발했습니다. 마을 도장을 받은 뒤 역으로 돌아와 기념 승차권 1/4을 확인했습니다. 이전 버전에 수첩이 없어 비교 기준은 읍면 버스 찾기 화면입니다.

실제 검색과 지역 모듈을 격리된 검색창에서 실행했습니다. 3D 월드 이동은 지도 핀 좌표로 대체했습니다. npm run ui:visual로 한글과 영어 PC 및 모바일 28쌍을 비교했습니다. 가로 넘침은 없었습니다. 역 출발, 마을 도장, 마을 도착 버튼에 전용 영문 번역을 적용했습니다.

The return ticket path starts at Gangchon Station, visits Handeok-ri and ends with the first of four souvenirs. The earlier version shows the rural bus directory. The search fixture uses the game modules and moves to each map pin without loading the 3D world. The PR records mobile timings for the storage changes.

| Route | View | Before | After | Diff |
| --- | --- | --- | --- | --- |
| collection-en | 1280×720 | ![before](collection-en/pc-before.png) | ![after](collection-en/pc-after.png) | ![diff](collection-en/pc-diff.png) |
| collection-en | 390×844 | ![before](collection-en/mobile-before.png) | ![after](collection-en/mobile-after.png) | ![diff](collection-en/mobile-diff.png) |
| collection-ko | 1280×720 | ![before](collection-ko/pc-before.png) | ![after](collection-ko/pc-after.png) | ![diff](collection-ko/pc-diff.png) |
| collection-ko | 390×844 | ![before](collection-ko/mobile-before.png) | ![after](collection-ko/mobile-after.png) | ![diff](collection-ko/mobile-diff.png) |
| depart-en | 1280×720 | ![before](collection-en/pc-before.png) | ![after](depart-en/pc-after.png) | ![diff](depart-en/pc-diff.png) |
| depart-en | 390×844 | ![before](collection-en/mobile-before.png) | ![after](depart-en/mobile-after.png) | ![diff](depart-en/mobile-diff.png) |
| depart-ko | 1280×720 | ![before](collection-ko/pc-before.png) | ![after](depart-ko/pc-after.png) | ![diff](depart-ko/pc-diff.png) |
| depart-ko | 390×844 | ![before](collection-ko/mobile-before.png) | ![after](depart-ko/mobile-after.png) | ![diff](depart-ko/mobile-diff.png) |
| entry-en | 1280×720 | ![before](entry-en/pc-before.png) | ![after](entry-en/pc-after.png) | ![diff](entry-en/pc-diff.png) |
| entry-en | 390×844 | ![before](entry-en/mobile-before.png) | ![after](entry-en/mobile-after.png) | ![diff](entry-en/mobile-diff.png) |
| entry-ko | 1280×720 | ![before](entry-ko/pc-before.png) | ![after](entry-ko/pc-after.png) | ![diff](entry-ko/pc-diff.png) |
| entry-ko | 390×844 | ![before](entry-ko/mobile-before.png) | ![after](entry-ko/mobile-after.png) | ![diff](entry-ko/mobile-diff.png) |
| journal-en | 1280×720 | ![before](collection-en/pc-before.png) | ![after](journal-en/pc-after.png) | ![diff](journal-en/pc-diff.png) |
| journal-en | 390×844 | ![before](collection-en/mobile-before.png) | ![after](journal-en/mobile-after.png) | ![diff](journal-en/mobile-diff.png) |
| journal-ko | 1280×720 | ![before](collection-ko/pc-before.png) | ![after](journal-ko/pc-after.png) | ![diff](journal-ko/pc-diff.png) |
| journal-ko | 390×844 | ![before](collection-ko/mobile-before.png) | ![after](journal-ko/mobile-after.png) | ![diff](journal-ko/mobile-diff.png) |
| return-en | 1280×720 | ![before](collection-en/pc-before.png) | ![after](return-en/pc-after.png) | ![diff](return-en/pc-diff.png) |
| return-en | 390×844 | ![before](collection-en/mobile-before.png) | ![after](return-en/mobile-after.png) | ![diff](return-en/mobile-diff.png) |
| return-ko | 1280×720 | ![before](collection-ko/pc-before.png) | ![after](return-ko/pc-after.png) | ![diff](return-ko/pc-diff.png) |
| return-ko | 390×844 | ![before](collection-ko/mobile-before.png) | ![after](return-ko/mobile-after.png) | ![diff](return-ko/mobile-diff.png) |
| souvenir-en | 1280×720 | ![before](collection-en/pc-before.png) | ![after](souvenir-en/pc-after.png) | ![diff](souvenir-en/pc-diff.png) |
| souvenir-en | 390×844 | ![before](collection-en/mobile-before.png) | ![after](souvenir-en/mobile-after.png) | ![diff](souvenir-en/mobile-diff.png) |
| souvenir-ko | 1280×720 | ![before](collection-ko/pc-before.png) | ![after](souvenir-ko/pc-after.png) | ![diff](souvenir-ko/pc-diff.png) |
| souvenir-ko | 390×844 | ![before](collection-ko/mobile-before.png) | ![after](souvenir-ko/mobile-after.png) | ![diff](souvenir-ko/mobile-diff.png) |
| village-en | 1280×720 | ![before](collection-en/pc-before.png) | ![after](village-en/pc-after.png) | ![diff](village-en/pc-diff.png) |
| village-en | 390×844 | ![before](collection-en/mobile-before.png) | ![after](village-en/mobile-after.png) | ![diff](village-en/mobile-diff.png) |
| village-ko | 1280×720 | ![before](collection-ko/pc-before.png) | ![after](village-ko/pc-after.png) | ![diff](village-ko/pc-diff.png) |
| village-ko | 390×844 | ![before](collection-ko/mobile-before.png) | ![after](village-ko/mobile-after.png) | ![diff](village-ko/mobile-diff.png) |
