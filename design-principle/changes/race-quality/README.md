# A clear start on touch screens / 레이스 시작 화면

세로 화면에서 화질 안내가 경주 메뉴와 시간을 가렸다. 출발선에서 메뉴를 눌러도 안내가 터치를 받았다. 경주 중에는 안내를 잠시 접고 경주를 나가면 원래 두 선택지를 돌려준다. 가로 화면에서도 도로 앞을 가리지 않는다.

On a phone in portrait, the graphics prompt caught a tap meant for the race menu. The clock and controls now stay in view in both orientations. Leaving the race brings back the same choice. No graphics setting changes without a tap.

## Compare / 비교

| View | Before | After | Pixel difference |
| --- | --- | --- | --- |
| 390 x 664 | ![Before in portrait](race/mobile-before.png) | ![After in portrait](race/mobile-after.png) | ![Portrait difference](race/mobile-diff.png) |
| 844 x 390 | ![Before in landscape](race/landscape-before.png) | ![After in landscape](race/landscape-after.png) | ![Landscape difference](race/landscape-diff.png) |

Before `ba7090dee49ca1b04a12e55014863c37aa7f0cb6`

After `84188aca066382315cd6a965177444eca5105850`

Teheran Sprint, English UI, Chromium touch emulation, DPR 1, reduced motion, Asia/Seoul, 2026-12-20 at 12:15 KST. Both captures use the game's quality prompt at the start. The comparison isolates the race controls and prompt against the same background. It checks the actual hit target before isolating the controls.

테헤란로 출발선, 영어 화면, 크롬 터치 모드, 화면 배율 1, 동작 줄이기, 한국 시각 2026년 12월 20일 12시 15분에 비교했다. 같은 배경으로 바꾸기 전에 메뉴가 실제로 터치를 받는지 확인한다. 세로에서는 경주를 나가서 기존 설정 유지 버튼까지 누른다.

Build both revisions separately and serve their dist folders on the two loopback ports. 두 버전을 각각 빌드하고 dist 폴더를 아래 두 주소로 연다.

```sh
UI_LANG=en npm run ui:visual -- --before http://127.0.0.1:53262/ --after http://127.0.0.1:53263/ --out local-review --scenario design-principle/changes/race-quality/offer.mjs
```
