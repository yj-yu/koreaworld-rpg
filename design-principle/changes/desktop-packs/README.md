# PC 게임 파일과 설정 / Desktop files and settings

| Revision | Commit |
| --- | --- |
| Before | `01565ab596e797a80547faf821c637ace8084a62` |
| After | `890938aea32c5f5e87bee21f91056662922cd4a3` |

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

두 버전의 `apps/desktop/ui/packs.html`을 HTTP로 열고 아래 명령으로 비교한다.
Serve each revision of `apps/desktop/ui/packs.html` over HTTP. Compare both locales with the same fixture.

```sh
npm run ui:visual -- --before "$BEFORE_URL" --after "$AFTER_URL" --out "$OUT" --scenario design-principle/desktop-packs.mjs
```
