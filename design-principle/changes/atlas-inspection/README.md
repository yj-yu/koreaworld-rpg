# 확대해 보는 전국 도감 / Inspecting the landmark atlas

변경 전 `4b635ad57b26c00802ebdd8b941596caa4b18a19`, 변경 후 `12e957c16642f26702180771fa083fa54d2687ad`. 한국어와 영어로 데스크톱 1280 × 720, 터치 390 × 844를 비교했습니다. 같은 Chromium에서 애니메이션을 끄고 `npm run ui:visual`로 각 절 첫 화면을 촬영했습니다. 어두운 여백은 다른 절을 가리는 비교 도구의 배경입니다.

- `overview`와 `tour`에서 같은 배치 기준으로 남쪽 1,974곳과 2,697곳을 비교했습니다. 같은 모델을 쓰는 여러 장소가 있을 수 있습니다.
- `search`에서 광화문광장을 찾았습니다. 목록과 그림이 늘어 선택 표시 위치가 달라졌습니다. 빈칸을 눌러도 입력 중인 이름을 덮지 않습니다.
- `map`은 처음 연 한반도 지도입니다. 북쪽을 포함해 2,482곳에서 3,157곳으로 바뀝니다.
- 각 화면의 전후와 차이는 `ko/`와 `en/` 아래에 있습니다. 스크롤 아래의 영역은 화면에 포함되지 않습니다. 실제 휴대전화의 성능 측정은 아닙니다.

Before `4b635ad57b26c00802ebdd8b941596caa4b18a19`. After `12e957c16642f26702180771fa083fa54d2687ad`. We ran `npm run ui:visual` in Chromium in Korean and English at 1280 × 720 with a mouse and 390 × 844 with touch emulation. The same section starts at the top of each comparison, with motion disabled. The dark matte masks adjacent sections.

- `overview` and `tour` compare 1,974 and 2,697 southern sites in geographic order. Some sites share a model.
- `search` uses Gwanghwamun Square. Its marker moves as the grid fills out. An empty cell no longer replaces text being typed.
- `map` opens at the peninsula scale. The map changes from 2,482 to 3,157 sites including the North.
- The `ko/` and `en/` folders contain the paired captures and pixel differences. Screens stop at the viewport edge. Physical device performance was outside this comparison.
