# 공예 여행 화면 비교 / Craft trail review

- Before `6a4ab3d33aba6e30a37c34d7a6c7d6059990d7b2`
- After `ef958b9c09928a03307bb5d5944e974e9f906389`
- PC 1280 × 720, touch 390 × 844, Korean, DPR 1, 2026-10-14 11:00 KST.

게임 공방 모듈을 두 커밋에서 직접 불러와 똑같은 위치와 입력 조건으로 비교했습니다. 기존 버전에는 작업창이 없어 Before에는 배경만 보입니다. 도자기, 베틀, 한지와 염색, 채상, 징, 장독길, 그릇 카드, 작품장과 길안내를 확인합니다. 각 폴더의 before, after, diff PNG를 함께 봅니다.

The repository visual-review tool captures the actual workshop dialogs in isolation. The same visitor starts on foot with an empty craft record, fixed daylight, flat test ground, low graphics and a seeded shuffle. The earlier revision offers no studio at the selected standing points, so its isolated frame is blank. The sequence includes a saved pot, cloth and paper design. World rendering, unrelated HUD, road navigation and physical device performance are outside this comparison.

`npm run ui:visual` with the included `scenario.mjs` uses two local servers exposing each recorded revision at its repository root. Serve the shared controls and screens styles with a device-width viewport and make the installed Three.js modules available at /node_modules/three/build/. The scenario exercises the same live providers on both sides. Actions inside new dialogs apply only where those dialogs exist.


## Replay

Use a checkout containing both listed commits and the project dependencies, with Playwright Chromium installed. Run these commands from the repository root in separate terminals.

```sh
python3 design-principle/changes/regional-crafts/serve.py
```

```sh
npm run ui:visual -- --before http://127.0.0.1:18571/ --after http://127.0.0.1:18572/ --scenario design-principle/changes/regional-crafts/scenario.mjs --out /tmp/crafts-review
```
