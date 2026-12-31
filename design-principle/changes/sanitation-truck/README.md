# 환경미화원 수거차

53a47eeeb5에서 d5b420a67a로 변경. Chrome 한국어 환경에서 평일 22시, 택시 경력 6회로 직업 화면의 환경미화원을 선택했다. PC 1280×720과 터치 390×844에서 같은 구도로 촬영한 차량 이미지가 교체되고 자격 시험 버튼은 그대로 보인다.

| 화면 | 변경 전 | 변경 후 | 차이 |
| --- | --- | --- | --- |
| PC | ![](jobs/pc-before.png) | ![](jobs/pc-after.png) | ![](jobs/pc-diff.png) |
| 모바일 | ![](jobs/mobile-before.png) | ![](jobs/mobile-after.png) | ![](jobs/mobile-diff.png) |

두 버전을 각각 5204, 5203 포트로 실행한 뒤 아래 명령으로 비교한다.

```sh
npm run ui:visual -- --before http://127.0.0.1:5204/ --after http://127.0.0.1:5203/ --scenario design-principle/changes/sanitation-truck/scenario.mjs --out /tmp/sanitation-truck
```

근무 차량을 앞에서 본 모습과 게임 내 처리장 화면. 테스트에서는 이동 구간을 위치 변경으로 단축하고 봉투 3개를 직접 집고 싣는 동작, 수거 보수, 비우기와 다음 수거 안내를 확인했다.

![운전석과 압축함](rf-truck1.webp)
![만차](rf-gate.jpg)
![비운 직후](rf-empty.jpg)
