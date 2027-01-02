# 달고나 다음에는 철길을 따라 / Beyond the dalgona stall

Before `3ab6a490b11a481a0b29c3a4e96b36573d36cb4f`

After `cd099655a7afabc6ebd750db8f0a7483b51433f9`

- [한국어 / 매대에서 14 m](ko/on-rail) / [건너편 레일](ko/at-board)
- [English / 14 m from the stall](en/on-rail) / [Far rail by the board](en/at-board)

PC 1280 x 720, F. Mobile 390 x 844, touch. Chromium WebGL, pixel ratio 1. Each folder contains before, after and difference captures from `npm run ui:visual`.

경암동 매대에서 14시에 달고나를 두 번 만든다. 두 번 다 8초에 소다를 넣고 3.7초 뒤 누른다. 첫 번째는 4.2초, 두 번째는 0.7초 뒤에 별을 찍는다. 매대 옆 레일을 따라 14 m 걷고, 반대쪽 레일로 건너가 이야기판에 닿는다. 처음에는 돌아가서 다시 결제하는 행동이 떴고 건너편에서는 읽기가 뜨지 않았다. 이제는 10 m를 걸었을 때 남은 거리를 한 번 알려 준다. 끝에서는 이야기판을 읽을 수 있다. 매대로 돌아오면 다시 만들 수 있다.

The controlled scene uses the real village mesh and rail coordinates, nearby control, visitor and arrival logic, with a fixed camera, flat ground, a test wallet and scripted footsteps. The message is the latest game line replayed in the toast for comparison. The full city, the phone launch sequence and physical handset performance are outside these captures. The second view follows a switch to the far rail. The test presses the new action, then verifies that the same history mentions 2008. For the two track positions, direction, repeat visit and resident handoff run `node tests/visit-west-gyeongam.mjs`.