# PC 게임 파일과 설정 / Desktop files and settings

| Revision | Commit |
| --- | --- |
| Before | `01565ab596e797a80547faf821c637ace8084a62` |
| Files and F8 | `890938aea32c5f5e87bee21f91056662922cd4a3` |
| F9 | `24acd3f521fc4d685d445c9860faa3ca5804b0eb` |

첫 실행에서 필수 지역을 선택한 상태로 비교했다. PC에서는 전국을 받는 동안 시작할 수 있다.
작은 창에서도 기존 지역 선택과 시작 버튼을 유지한다. 안드로이드에는 전국 버튼을 추가하지 않았다.
새 F8 창은 이전 화면이 없어 설치 전 모습만 기록한다. 게임 창과 별개로 열리며, F9 녹화에 들어가지 않는다.

Both captures show the initial required packs selected. Desktop players can start while the rest of the country downloads.
The compact layout keeps the existing region controls and start button. Android retains its original controls.
The separate F8 window is new. Its screenshots show setup before model installation. It stays outside the F9 recording.

| View | Dimensions | Korean changed pixels | English changed pixels |
| --- | --- | --- | --- |
| PC | 980 x 670 | 3.91% | 5.13% |
| Compact | 860 x 465 | 6.18% | 8.09% |
| Android portrait | 390 x 844 | 0% | 0% |
| Android landscape | 844 x 390 | 0% | 0% |
| F8 | 870 x 630, 740 x 540 | New | New |
| F9 | 154 x 32 | New | New |

F9는 게임 위에 별도 타이머를 엽니다. 다시 누르거나 타이머를 눌러 종료합니다.
게임 창 너비 1600, 1140에서 중앙 정렬을 확인했습니다. 타이머는 녹화에서 빠집니다.

F9 opens a separate recording control. Use the same key or click the timer to stop.
The timer stays centered at window widths of 1600 and 1140. Its native view is outside the recorded surface.

![한국어](settings/record-ko.png) ![English](settings/record-en.png)

두 버전의 `apps/desktop/ui/packs.html`을 HTTP로 열고 아래 명령으로 비교한다.
Serve each revision of `apps/desktop/ui/packs.html` over HTTP. Compare both locales with the same fixture.

```sh
npm run ui:visual -- --before "$BEFORE_URL" --after "$AFTER_URL" --out "$OUT" --scenario design-principle/desktop-packs.mjs
```
