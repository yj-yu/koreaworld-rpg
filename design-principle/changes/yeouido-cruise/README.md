# Yeouido cruise / 여의도 유람선

Before `391150709b1747661685371f903c581aa631d9ae` / After `e32b04118bd83cab4bb80cfb1ceb385293ab8c66`

Chrome, ko-KR, PC 1280×720, mobile touch 390×844, DPR 1.

The new cabin and deck seat selectors show the first available seat. The café shows lemonade selected. The isolated UI scenario loads the dialog code from each revision. The base revision had no corresponding dialog, leaving the comparison background empty. Scene rendering and input handling are outside this comparison.

1층 선실과 2층 갑판은 첫 빈자리, 매점은 레몬에이드를 선택한 상태입니다. 두 커밋에서 창 코드만 분리해 비교했습니다. 기존 버전에는 해당 창이 없어 배경만 보입니다. 게임 장면과 입력 동작은 비교 범위에서 제외했습니다.

| View | Before | After | Diff |
|---|---|---|---|
| cabin pc | ![before](cabin/pc-before.png) | ![after](cabin/pc-after.png) | ![diff](cabin/pc-diff.png) |
| cabin mobile | ![before](cabin/mobile-before.png) | ![after](cabin/mobile-after.png) | ![diff](cabin/mobile-diff.png) |
| deck pc | ![before](deck/pc-before.png) | ![after](deck/pc-after.png) | ![diff](deck/pc-diff.png) |
| deck mobile | ![before](deck/mobile-before.png) | ![after](deck/mobile-after.png) | ![diff](deck/mobile-diff.png) |
| cafe pc | ![before](cafe/pc-before.png) | ![after](cafe/pc-after.png) | ![diff](cafe/pc-diff.png) |
| cafe mobile | ![before](cafe/mobile-before.png) | ![after](cafe/mobile-after.png) | ![diff](cafe/mobile-diff.png) |
