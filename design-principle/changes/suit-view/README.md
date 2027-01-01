# 슈트 1인칭의 AI 보조 화면 / AI assist view of the suit

날 때 V 키, 끝까지 확대하기, 휴대폰의 눈 단추로 1인칭이 되고 AI 보조 화면이 뜹니다. 아래 줄에는 1인칭 키가 밝은 색으로 섭니다. 같은 자리, 언어, 화면 크기에서 `npm run ui:visual -- --scenario design-principle/suit-view.mjs`로 찍었습니다(PC 1280x720, 휴대폰 430x739와 932x380). 비교 도구가 숨긴 것을 다시 보이게 하므로 PC 그림의 오른쪽 아래 속도는 실제 화면에는 없습니다. `scene`은 도시까지 그린 화면이며 전(강남역)과 후(시청)의 장소가 다릅니다.

In flight, V, zooming all the way in or the eye button on phones opens the first person view with the AI assist display. The key line shows the first person key in a bright colour. Same place, language and viewport, taken with the command above (PC 1280x720, phone 430x739 and 932x380). The tool forces hidden parts to show, so the speed at the lower right of the PC picture is not there in the game. `scene` holds pictures with the city drawn. Their places differ: Gangnam Station before, City Hall after.

Before: `3dae1a85d` (main). After: `eed451da8` and the word wrap fix that follows it.
