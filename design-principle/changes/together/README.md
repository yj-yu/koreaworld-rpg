# 함께하기와 친구 초대 / Together and friend invites

[main f3bc40b75](https://github.com/yj-yu/koreaworld-rpg/commit/f3bc40b75e4e9760c0be92068cc9c60114b88544) → [#155 c07057a5c](https://github.com/yj-yu/koreaworld-rpg/commit/c07057a5cbbc93b82c30657addaf488baca49399)

상단 지구본으로 채널에 접속한다. 숫자는 자신을 포함한 접속자 수다. 같은 버튼으로 접속자 창을 다시 열고 친구를 초대하거나 채널을 나갈 수 있다. 친구 초대는 PC에서 링크를 복사하고 모바일에서 공유 창을 연다. 둘 다 사용할 수 없으면 링크를 직접 선택할 수 있다.

Use the globe to join and reopen the player panel. The badge includes you. Invite friends by copying a link on desktop or sharing on mobile. When neither option is available, select the link in the panel.

## 촬영 조건 / Capture setup

한국어, 서울 시간대, 1배율, 동일 시민과 테스트 계정 SeoulWalker. 지도와 도구 모음, 접속자 창을 각각 게임 배경에서 분리했다. 기존 모바일 화면은 접속자 창으로 바로 가는 버튼이 없어 내부 버튼을 호출했다. 모의 채널과 모의 공유 기능을 사용했다.

Korean, Asia/Seoul, DPR 1, same citizen and SeoulWalker profile. The map and toolbar and the players panel are captured separately on a neutral background. The mobile baseline opens the existing panel programmatically. Room, clipboard and sharing are simulated locally.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| hud 1280 × 720 | ![Before](hud/pc-before.png) | ![After](hud/pc-after.png) | ![Diff](hud/pc-diff.png) |
| hud 390 × 844 | ![Before](hud/mobile-before.png) | ![After](hud/mobile-after.png) | ![Diff](hud/mobile-diff.png) |
| panel 1280 × 720 | ![Before](panel/pc-before.png) | ![After](panel/pc-after.png) | ![Diff](panel/pc-diff.png) |
| panel 390 × 844 | ![Before](panel/mobile-before.png) | ![After](panel/mobile-after.png) | ![Diff](panel/mobile-diff.png) |
| 레이스 옵션 / Race options 390 × 844 | ![Before](race/mobile-before.png) | ![After](race/mobile-after.png) | ![Diff](race/mobile-diff.png) |

레이스 화면은 같은 main과 [4db4c6e6d](https://github.com/yj-yu/koreaworld-rpg/commit/4db4c6e6d2971d3a06d5160889c6f62ce008a4e4)를 비교했다. 좁은 화면에서 레이스 옵션을 열면 도구 모음이 미니맵 아래에 놓인다.

The race comparison uses the same main revision and 4db4c6e6d. On narrow screens, opening race options places the toolbar below the minimap.

## 재현 / Reproduce

각 커밋을 별도 로컬 서버에서 실행하고 저장소 루트에서 아래 명령을 실행한다.

Serve each revision locally and run this command from the repository root.

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://127.0.0.1:5355/ --after http://127.0.0.1:5356/ --scenario design-principle/together.mjs --out design-principle/changes/together
```
