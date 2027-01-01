# 번동 PC 검증판 / Beon PC preview

- Before `176e82d8c9f5ea6ada66a1b560e79bdad7be3b25` (origin/main)
- After `3ac1235e4477e2bf3e28397654038aad50cc7f7b` (codex/beon-preview)

## 한국어

기존 웹과 기존 데스크톱 앱의 화면은 그대로다. 이 변경에서 추가한 별도 Godot 앱은 이전 커밋에 존재하지 않아 이전 화면은 비교 도구의 빈 배경이다. 실제 실행한 검증판의 도시, 시민과 경제, 물수제비, 보행등, 공동현관을 촬영했다. 모두 마우스와 키보드 입력, 1440 × 900, 배율 1, 번동, 평일 표본이다. 메뉴와 시간 막대, 화면별 조작을 분리했다. 언어를 바꿔 동일한 시점을 확인했다. 언리얼 화면이나 모바일 변경은 포함하지 않는다.

기본 모델과 선택 모델 제작법은 [클라이언트 문서](../../../docs/CLIENTS.md#tools)를 참고한다. 아래 명령에서 캡처 경로는 Godot의 사용자 데이터 폴더다. 이후 이 화면을 변경할 때는 이전 빌드의 별도 촬영 폴더도 `KOOP_PC_BEFORE`에 지정한다.

## English

The existing web client and its desktop wrapper keep their current screens. The standalone Godot client is new, so Before is the comparison tool's empty matte. After uses original game frames with mouse and keyboard at 1440 × 900, scale 1, a weekday in Beon. The top navigation, timeline and actions change with the active mode. Each view is captured in both languages. This comparison covers the preview only. It contains no Unreal or mobile captures.

Prepare optional models using the [asset recipes](../../../docs/CLIENTS.md#tools). Set the capture directory to the Godot user data folder. For future changes, also point `KOOP_PC_BEFORE` at the previous build's separately recorded frames.

```sh
npm run pc:native
KOOP_NODE="$(command -v node)" godot --path out/pc-native --resolution 1440x900 -- --verify --capture --require-simulation
export KOOP_PC_AFTER="${XDG_DATA_HOME:-$HOME/.local/share}/KO-OP-Beon-Preview"
npm run ui:visual -- --before https://github.com/yj-yu/koreaworld-rpg/tree/176e82d8c9f5ea6ada66a1b560e79bdad7be3b25 --after https://github.com/yj-yu/koreaworld-rpg/tree/3ac1235e4477e2bf3e28397654038aad50cc7f7b --scenario design-principle/beon-pc.mjs --out design-principle/changes/beon-pc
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
