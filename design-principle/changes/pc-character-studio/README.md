# 캐릭터 편집기 검토 / Character Studio review

- 기준 / Before `d2214e24583a9fa488e665392610d1bb0b3f53a3`
- 변경 / After `c7934b92997ae8ce3977741d4de901a347204973`
- 대상 / Views 1280 x 720 desktop, 390 x 844 touch, Korean and English
- 도구 / Tool `npm run ui:visual` with [compare.mjs](../../../tools/pc/studio/compare.mjs)

## 한국어

기존 명령줄 설정에 독립된 PC 편집 화면을 추가한다. 이전 리비전에는 이 경로가 없어 404를 검사하고 빈 배경을 남겼다. 두 버전에서 같은 얼굴을 비교한 자료로 해석하지 않는다. 새 화면은 개인 저장 없이 첫 의상, 자연광, 얼굴 시점, 기본값과 동작 줄이기 조건에서 촬영했다. 작은 화면에서는 조절 목록만 스크롤한다. 이 비교는 별도 검토용이며 배포 웹에 편집기와 모델을 싣지 않는다.

## English

The previous version provided command line settings only. Its standalone editor URL returns 404. The blank comparison frame records the missing view. This is a review of a new screen, so the percentages are not face quality scores. The new view uses the first outfit, daylight, face framing, default controls, reduced motion and no private save. On the smaller screen the control list scrolls. The deployed game receives no editor assets.

| 언어 / Language | 화면 / Device | 이전 / Before | 변경 / After | 차이 / Diff |
|---|---|---|---|---|
| ko | pc | [before](studio-ko/pc-before.png) | [after](studio-ko/pc-after.png) | [diff](studio-ko/pc-diff.png) |
| ko | mobile | [before](studio-ko/mobile-before.png) | [after](studio-ko/mobile-after.png) | [diff](studio-ko/mobile-diff.png) |
| en | pc | [before](studio-en/pc-before.png) | [after](studio-en/pc-after.png) | [diff](studio-en/pc-diff.png) |
| en | mobile | [before](studio-en/mobile-before.png) | [after](studio-en/mobile-after.png) | [diff](studio-en/mobile-diff.png) |
