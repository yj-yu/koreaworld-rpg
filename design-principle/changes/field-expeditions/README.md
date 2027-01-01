# 전국 탐방 수첩 / Field expeditions

| 비교 / Comparison | 코드 / Code |
| --- | --- |
| 변경 전 / Before | `df1439cd723c536e3c259a18b2f949d12c724e5e` |
| 변경 후 / After | `c09af272e51137af3900db0a02295e7c7ab5f505` |

## 한국어

같은 Chromium에서 한국어로 강원 영월군을 선택하고 게임 시각을 2026년 12월 1일 오전 9시(한국 시간)로 고정했습니다. PC 1280 × 720과 터치 화면 390 × 844에서 3D 장면을 제외한 우리 고장 퀴즈 창을 비교했습니다. 변경 전 파일 7개와 변경 후 파일 54개를 각각 해당 커밋과 대조했습니다.

권역 선택 화면에 수첩을 여는 버튼이 추가됐습니다. 직접 코스 짜기에서 ‘영월 지도’를 검색해 한 곳을 고른 뒤, 지역 도전장의 ‘불 꺼진 관측소’를 진행합니다. 결과를 확인하고 흩어진 일지에서 순서 단서를 열어 복원까지 마칩니다. 이전 버전에는 수첩이 없어 새 화면의 변경 전 사진은 진입 지점인 기존 선택 화면입니다.

## English

The same Chromium browser opened the Korean local quiz in Yeongwol, Gangwon, at a fixed 09:00 KST on 1 December 2026. The comparison isolates the dialog from the 3D scene on a 1280 × 720 desktop and a 390 × 844 touch screen. The seven files served before and the 54 served after matched their respective Git revisions.

A new button opens the journal from the region selector. The scenario searches for a map activity in Yeongwol, selects a stop, then plays the observatory challenge. It opens the results and uses a chronological clue to restore the shuffled journal. The previous version has no journal, so the original selector provides the baseline for each new view.

```sh
npm run ui:visual -- --before http://127.0.0.1:5364/ --after http://127.0.0.1:5365/ --scenario design-principle/field-expeditions.mjs --out design-principle/changes/field-expeditions
```
