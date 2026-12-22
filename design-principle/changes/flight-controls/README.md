# 휴대폰 비행 버튼 / Touch flight controls

- Before `bd85043bebecb905648942ca694a6f44d1b052ab` (main)
- After: 이 폴더를 추가한 커밋 / the commit that adds this folder
- `npm run ui:visual -- --before <main> --after <branch> --scenario design-principle/flight-controls.mjs --out design-principle/changes/flight-controls`

## 한국어

스카이 슈트 비행과 헬기의 터치 버튼을 390 × 844 세로와 844 × 390 가로, 한국어와 영어로 비교했다. 걷기와 운전에 쓰는 흰색 선 아이콘이 비행에는 빠져 있어 이모지가 남아 있었다. 상승, 하강, 착지 아이콘을 새로 그리고 나머지는 기존 아이콘을 썼다. 걷기 화면처럼 글자 없이 아이콘만 보이고, 이름은 화면 낭독기용으로 남는다. 버튼의 위치, 크기, 동작은 바꾸지 않았다. 3D 캔버스는 비교에서 제외했다. 비행기는 헬기와 같은 규칙을 쓰지만 따로 찍지 않았다.

## English

Compares the touch buttons for sky suit flight and the helicopter at 390 × 844 and 844 × 390, in Korean and English. Walking and driving already used white line icons, but flight still showed emoji. Climb, descend and land have new icons; the rest reuse existing ones. As in walking, buttons show the icon only; names remain for screen readers. Button positions, sizes and actions are unchanged. The 3D canvas is hidden. Planes share the helicopter rules and were not captured separately.

| View | Before | After | Diff |
| --- | --- | --- | --- |
| fly-ko mobile | [Before](fly-ko/mobile-before.png) | [After](fly-ko/mobile-after.png) | [Diff](fly-ko/mobile-diff.png) |
| fly-ko landscape | [Before](fly-ko/landscape-before.png) | [After](fly-ko/landscape-after.png) | [Diff](fly-ko/landscape-diff.png) |
| fly-en mobile | [Before](fly-en/mobile-before.png) | [After](fly-en/mobile-after.png) | [Diff](fly-en/mobile-diff.png) |
| fly-en landscape | [Before](fly-en/landscape-before.png) | [After](fly-en/landscape-after.png) | [Diff](fly-en/landscape-diff.png) |
| heli-ko mobile | [Before](heli-ko/mobile-before.png) | [After](heli-ko/mobile-after.png) | [Diff](heli-ko/mobile-diff.png) |
| heli-ko landscape | [Before](heli-ko/landscape-before.png) | [After](heli-ko/landscape-after.png) | [Diff](heli-ko/landscape-diff.png) |
| heli-en mobile | [Before](heli-en/mobile-before.png) | [After](heli-en/mobile-after.png) | [Diff](heli-en/mobile-diff.png) |
| heli-en landscape | [Before](heli-en/landscape-before.png) | [After](heli-en/landscape-after.png) | [Diff](heli-en/landscape-diff.png) |
