# 번동 언리얼 조작 패널 / Beon Unreal controls

- Before `72d46f5ab741cdc76828310b2376af2ab0179bde` (origin/main)
- After `d4072943626a036c5467831f29f6d390e05bcf73` (codex/unreal-beon)

## 한국어

승인된 [번동 PC 검증판](../beon-pc/README.md)의 메뉴, 정보 카드와 시간 막대를 언리얼의 Slate로 옮겼다. 새 네이티브 패널이 이전 커밋에 없어 Before는 빈 배경이다. PC, 1440 × 900, 배율 1, 키보드와 마우스, 번동의 평일 12시 30분으로 고정했다. 도시, 시민과 경제, 물수제비, 보행등과 공동현관의 조작을 각각 한영으로 비교한다. 기존 Godot, 데스크톱 웹 앱과 모바일 화면에는 변경이 없다.

이 비교는 실제 C++ 배치 코드에서 나온 사각형, 색과 문구를 빈 배경에 그린 것이다. Noto Sans CJK KR 기준으로 텍스트 폭을 확인하고, 별도 C++ 검사에서 다섯 가지 창 모양, 240가지 패널 상태와 시간 막대의 48개 지점을 점검한다. **언리얼 실행 화면은 아직 촬영하지 않았다.** 엔진과 그래픽 장치가 있는 컴퓨터에서 [검증 절차](../../../apps/unreal/README.md)를 따라 `evaluate`로 실장면 12장을 확인한다. 글꼴, 그림자, 물가와 표면 반사는 기기에서 직접 검토한다.

## English

The Unreal Slate panel reuses the [reviewed PC preview](../beon-pc/README.md) navigation, cards and timeline. The previous revision has no Unreal panel, so Before is an empty matte. Both sides use a 1440 × 900 viewport, scale 1, keyboard and mouse, and a weekday in Beon at 12:30 KST. Only the native panel is in scope. Mobile, web and the existing Godot client are unchanged.

The comparison renders the C++ control rectangles, colours and strings on the matte with Noto Sans CJK KR. It checks text fit. The separate C++ test covers 240 states across five viewport shapes and all 48 scrub positions. **These images are layout checks. No Unreal game frames were captured here.** Follow the [hardware review](../../../apps/unreal/README.md) to run `evaluate` and inspect 12 in-game captures on a machine with an installed engine, including Slate font fallback, lighting, reflections and banks.

```sh
npm run ui:visual -- --before https://github.com/yj-yu/koreaworld-rpg/tree/72d46f5ab741cdc76828310b2376af2ab0179bde --after https://github.com/yj-yu/koreaworld-rpg/tree/d4072943626a036c5467831f29f6d390e05bcf73 --scenario design-principle/unreal-controls.mjs --out design-principle/changes/unreal-controls
```

| 화면 / View | Before | After | Diff |
|---|---|---|---|
| 도시 탐사 / Explore (KO) | [Before](city/pc-before.png) | [After](city/pc-after.png) | [Diff](city/pc-diff.png) |
| 도시 탐사 / Explore (EN) | [Before](city_en/pc-before.png) | [After](city_en/pc-after.png) | [Diff](city_en/pc-diff.png) |
| 시민과 경제 / People and economy (KO) | [Before](lab/pc-before.png) | [After](lab/pc-after.png) | [Diff](lab/pc-diff.png) |
| 시민과 경제 / People and economy (EN) | [Before](lab_en/pc-before.png) | [After](lab_en/pc-after.png) | [Diff](lab_en/pc-diff.png) |
| 물수제비 / Skip stones (KO) | [Before](shore/pc-before.png) | [After](shore/pc-after.png) | [Diff](shore/pc-diff.png) |
| 물수제비 / Skip stones (EN) | [Before](shore_en/pc-before.png) | [After](shore_en/pc-after.png) | [Diff](shore_en/pc-diff.png) |
| 보행등 / Path light (KO) | [Before](detail/pc-before.png) | [After](detail/pc-after.png) | [Diff](detail/pc-diff.png) |
| 보행등 / Path light (EN) | [Before](detail_en/pc-before.png) | [After](detail_en/pc-after.png) | [Diff](detail_en/pc-diff.png) |
| 공동현관 / Shared entrance (KO) | [Before](entry_detail/pc-before.png) | [After](entry_detail/pc-after.png) | [Diff](entry_detail/pc-diff.png) |
| 공동현관 / Shared entrance (EN) | [Before](entry_detail_en/pc-before.png) | [After](entry_detail_en/pc-after.png) | [Diff](entry_detail_en/pc-diff.png) |
