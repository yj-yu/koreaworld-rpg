# 하루씩 나눠 보기 / Plan by day

Before `9b61b520a0c03b278bcf0ad58a817c27ffe799e5`

After `43722fb050c59638f80c86702a6debe9fea0c815`

## 한국어

기존 지역 여행 화면이 있는 PR #2240의 직전 버전과 비교했다. 기본 브랜치와의 비교는 원래 PR에 있다. 같은 휴대폰에 변경 전후의 지역 여행 모듈을 불러와 촬영했다.

Playwright Chromium에서 `tests/regional-phone.mjs`의 휴대폰과 고정 좌표를 사용했다. 한국어, 오전 10시 30분, 위도 34.316도, 경도 126.755도, 도보, 처음 방문한 캐릭터다. 터치는 360 × 720, 마우스는 1280 × 800에 408 × 760 휴대폰으로 비교했다. 게임 전체나 실제 기기 화면은 포함하지 않았다.

목록에는 일정 만들기 버튼이 추가됐다. 상세에서는 지도를 보기 전에 같은 기능을 선택할 수 있다. 차이 그림의 주황색은 달라진 픽셀이다. 일정 조건, 저장한 일정, 목표 깃발은 새 화면이어서 변경 전 그림이 없다. 올레길6의 1-1 구간을 보통 걸음으로 하루 45분씩 나눴다. 휴식 10분이 포함된다. 영어 터치 화면에서도 같은 순서로 조작해 가로 넘침과 한글 노출을 확인했다.

## English

This follows the existing regional travel interface on PR #2240. The original PR carries the main branch comparison. Both captures load the corresponding travel modules in the same handset.

Playwright Chromium used the handset fixture from `tests/regional-phone.mjs` with a fresh character on foot at 34.316 N, 126.755 E, 10:30, Korean. Touch uses 360 × 720. Mouse uses 1280 × 800 with a 408 × 760 handset. The fixture excludes the full world renderer and physical hardware.

The list and stage views add a planning action. Orange pixels mark differences. Settings, saved days and the goal flag are new views with no previous equivalent. Olle 6, run 1, stage 1 uses a regular walking pace and 45 minutes per day including a 10 minute break. The same mobile flow in English was checked for horizontal overflow and untranslated Korean.

|화면 / View|Touch|Mouse|
|---|---|---|
|목록 / List|[Before](mobile-before.png) [After](mobile-after.png) [Diff](mobile-diff.png)|[Before](pc-before.png) [After](pc-after.png) [Diff](pc-diff.png)|
|구간 / Stage|[Before](detail/mobile-before.png) [After](detail/mobile-after.png) [Diff](detail/mobile-diff.png)|[Before](detail/pc-before.png) [After](detail/pc-after.png) [Diff](detail/pc-diff.png)|
|조건 / Settings|[Touch](settings/mobile-after.png)|[Mouse](settings/pc-after.png)|
|일정 / Plan|[Touch](plan/mobile-after.png)|[Mouse](plan/pc-after.png)|
|목표 / Goal|[Touch](goal/mobile-after.png)|[Mouse](goal/pc-after.png)|
