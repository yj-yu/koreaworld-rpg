# 가음면 마을 안내판 / Gaeum-myeon town board

Before d05acace97093c202ea669b072b29ca0d5463211, After 91d5092fd81aa8319306f81f079cc2fd3e2993d5

기존 지도 안내판 옆에서 실제 배치된 마을 풍경과 쉼터, 제철 농산물의 방향과 직선거리를 확인할 수 있습니다. 각 종류에서 가장 가까운 곳만 표시하며 이동 경로는 계산하지 않습니다.

Run npm run ui:visual with Chrome at 1280×720 and 360×680 (touch). Both revisions use the same isolated city interaction fixture, with the game’s town list, town.build, createCityInteract, styles and English translation switch. Position x 154450, z 150364, yaw and pitch 0, day 169 at noon. Flat unobstructed placement, no rendered scene, wallet 100,000 won. On PC the fixture invokes the interaction handler, on mobile it taps the prompt. The previous build has no prompt or panel here, so its screenshots show the empty backdrop.

Cost: +0 WebGL draws, +0 triangles. No extra data requests during repeated visits. Mobile town.sites p50/p95 went from 0.002/0.006 ms to 0.004/0.006 ms for 25 batches of 50 queries. After ten enter, interact and leave cycles, the post-GC JS heap delta was +538,060 bytes before and +505,632 bytes after. The retained site count returned to zero on every departure. These measurements are from a single desktop Chrome emulation run. They do not measure whole-game frames or physical phone memory.

| Screen | Before | After | Diff |
|---|---|---|---|
| prompt-ko pc | ![prompt-ko pc before](prompt-ko/pc-before.png) | ![prompt-ko pc after](prompt-ko/pc-after.png) | ![prompt-ko pc diff](prompt-ko/pc-diff.png) |
| prompt-ko mobile | ![prompt-ko mobile before](prompt-ko/mobile-before.png) | ![prompt-ko mobile after](prompt-ko/mobile-after.png) | ![prompt-ko mobile diff](prompt-ko/mobile-diff.png) |
| panel-ko pc | ![panel-ko pc before](panel-ko/pc-before.png) | ![panel-ko pc after](panel-ko/pc-after.png) | ![panel-ko pc diff](panel-ko/pc-diff.png) |
| panel-ko mobile | ![panel-ko mobile before](panel-ko/mobile-before.png) | ![panel-ko mobile after](panel-ko/mobile-after.png) | ![panel-ko mobile diff](panel-ko/mobile-diff.png) |
| prompt-en pc | ![prompt-en pc before](prompt-en/pc-before.png) | ![prompt-en pc after](prompt-en/pc-after.png) | ![prompt-en pc diff](prompt-en/pc-diff.png) |
| prompt-en mobile | ![prompt-en mobile before](prompt-en/mobile-before.png) | ![prompt-en mobile after](prompt-en/mobile-after.png) | ![prompt-en mobile diff](prompt-en/mobile-diff.png) |
| panel-en pc | ![panel-en pc before](panel-en/pc-before.png) | ![panel-en pc after](panel-en/pc-after.png) | ![panel-en pc diff](panel-en/pc-diff.png) |
| panel-en mobile | ![panel-en mobile before](panel-en/mobile-before.png) | ![panel-en mobile after](panel-en/mobile-after.png) | ![panel-en mobile diff](panel-en/mobile-diff.png) |
