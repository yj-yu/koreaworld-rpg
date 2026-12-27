# 프레임 제한 / Frame limit

설정 → 그래픽과 소리에서 배터리 절약 스위치를 30 FPS와 60 FPS 선택 버튼으로 바꿨습니다. 새 프로필의 기본값은 모바일 30 FPS, PC 60 FPS입니다. 사진은 한국어 Chrome에서 설정 목록의 끝까지 스크롤한 상태입니다. PC 1280×720, 터치 에뮬레이션 390×844, 배율 1에서 같은 메뉴를 비교했습니다. 매번 달라지는 장면 미리보기는 비웠습니다. 실제 휴대폰의 발열이나 소비 전력은 측정하지 않았습니다.

Settings → Graphics and sound now offers 30 FPS and 60 FPS in place of the battery switch. Fresh profiles default to 30 on mobile and 60 on desktop. The Korean Chrome captures show the bottom of the settings list at 1280×720 and 390×844 (touch emulation), both at 1×. The dynamic preview is masked. Phone temperature and power use were not measured.

- Before `3a56e4322e` · After `1fd0f63d7a`
- `npm run ui:visual -- --before http://127.0.0.1:5218 --after http://127.0.0.1:5217 --out design-principle/changes/frame-rate --scenario design-principle/frame-rate.mjs`

| | 이전 / Before | 이후 / After | 차이 / Diff |
|---|---|---|---|
| PC | ![PC before](settings/pc-before.png) | ![PC after](settings/pc-after.png) | ![PC diff](settings/pc-diff.png) |
| 모바일 / Mobile | ![Mobile before](settings/mobile-before.png) | ![Mobile after](settings/mobile-after.png) | ![Mobile diff](settings/mobile-diff.png) |
