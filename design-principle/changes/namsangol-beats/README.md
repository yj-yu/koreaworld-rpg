# 남산골 첫 발차기 / First kick at Namsangol

| 기준 / Revision | 커밋 / Commit |
| --- | --- |
| Before, main | `ec564307585a49ff5ea0bee04fc338d68479b398` |
| After, gameplay | `f15d5a008631ad1e9d89466ae6560a2f8e6aa08a` |

| 조작 / Input | Before | After | Diff |
| --- | --- | --- | --- |
| PC 1280x720, F | [PC](pc-before.png) | [PC](pc-after.png) | [PC](pc-diff.png) |
| Mobile 390x844, tap | [Mobile](mobile-before.png) | [Mobile](mobile-after.png) | [Mobile](mobile-diff.png) |

## 한국어

제기를 한 번 찬 직후, 주변 행동을 다시 찾기 전의 `#explore-use`만 비교했다. 이전 화면이 비어 있는 이유는 이 순간에 버튼이 사라졌기 때문이다. 수정 후에는 기존 자리에 '제기 차기'가 남고 버튼 중앙에서 터치가 잡힌다. 배치와 스타일은 같다.

Chromium의 새 세션에서 한국어, 화요일 정오, 저사양 설정, 서버 끔, 화면 배율 1로 맞췄다. 같은 자리에 서서 F나 화면 버튼으로 제기를 집고 찼다. 다음 자동 갱신을 멈추고 발차기마다 입력 시점을 한 주기의 96%로 맞췄다. 촬영 뒤에는 같은 조작을 아홉 번 더 해 기록 10회, 재미 15 증가와 저장값을 확인했다. 3D 그리기는 생략했다. 다른 HUD와의 겹침, 영어, 다른 놀이와 촬영 화면은 이 비교에 포함하지 않았다.

## English

The images isolate `#explore-use` after the first kick and before the next nearby action scan. The empty Before view records a missing control. After the fix the action stays in its usual position and its center accepts input. Layout and styling are unchanged.

Fresh Chromium sessions used Korean, Tuesday noon, low graphics, server off and device scale 1. Both builds used the same spot, pickup and kick via F or a tap. The scenario pauses automatic updates before the next scan and aligns each kick to 96% of a cycle. After capturing the prompt it repeats the input nine times to check the record of ten, the 15 point increase in fun and the saved value. It skips 3D drawing. The images do not compare other HUD elements, English, other games or camera views.

## 재현 / Reproduce

```sh
npm run ui:visual -- --before "$BEFORE_URL" --after "$AFTER_URL" --scenario design-principle/namsangol-beats.mjs --out "$OUTPUT_DIR"
node tests/visit-jegi-input.mjs
node tests/visit-pause.mjs
```
