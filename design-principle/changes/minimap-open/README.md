# 미니맵 눌러 크게 보기 / Opening the minimap

집, 가게, 역 안에서 미니맵을 누르면 순간이동 지도 대신 같은 그림을 크게 연다. 거리에서는 원래대로 전체 지도가 열리고, 제목 옆에 지금 있는 동네 이름이 함께 나온다. 닫기 버튼, 바깥 영역, Esc로 닫는다.

Indoors the minimap opens an enlarged copy of itself, not the travel map that teleports. On the street the full map opens as before and now names the current neighbourhood beside its title. Close with the button, the backdrop or Esc.

| 화면 / View | Before | After | Diff |
| --- | --- | --- | --- |
| home pc | ![before](home/pc-before.png) | ![after](home/pc-after.png) | ![diff](home/pc-diff.png) |
| home mobile | ![before](home/mobile-before.png) | ![after](home/mobile-after.png) | ![diff](home/mobile-diff.png) |
| home landscape | ![before](home/landscape-before.png) | ![after](home/landscape-after.png) | ![diff](home/landscape-diff.png) |
| street pc | ![before](street/pc-before.png) | ![after](street/pc-after.png) | ![diff](street/pc-diff.png) |
| street mobile | ![before](street/mobile-before.png) | ![after](street/mobile-after.png) | ![diff](street/mobile-diff.png) |
| street landscape | ![before](street/landscape-before.png) | ![after](street/landscape-after.png) | ![diff](street/landscape-diff.png) |

`main` e4bab828과 비교했다. 같은 시민과 시작 시각, 한국어, 배율 1로 찍고 3D 화면과 다른 HUD는 가렸다. 촬영: `design-principle/minimap-open.mjs`.

Compared with `main` e4bab828 using the same citizen, start time and language at scale 1. The 3D view and unrelated HUD are hidden.
