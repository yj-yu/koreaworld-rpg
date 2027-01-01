# 수거차 동승 근무

Chrome 한국어 환경에서 평일 22시 6분으로 맞췄다. 7ad7591787의 main에는 환경미화원 근무가 없어 해당 안내 영역이 비어 있다. 76f3393684에서는 자격을 부여하고 야간 근무를 시작한 뒤 가까운 봉투 옆에 정차했다.

| 화면 | 변경 전 | 변경 후 | 차이 |
| --- | --- | --- | --- |
| PC 1280×720 | ![](crew/pc-before.png) | ![](crew/pc-after.png) | ![](crew/pc-diff.png) |
| 터치 390×844 | ![](crew/mobile-before.png) | ![](crew/mobile-after.png) | ![](crew/mobile-diff.png) |

두 버전을 5204, 5203에서 각각 실행한 뒤 다음 명령으로 비교한다.

```sh
npm run ui:visual -- --before http://127.0.0.1:5204/ --after http://127.0.0.1:5203/ --scenario design-principle/changes/sanitation-crew/scenario.mjs --out /tmp/sanitation-crew
```

## 게임에서 확인한 수거 과정

운전석에 플레이어가 앉아 있고 조수석과 가운데 자리에 동료가 한 명씩 앉는다. 여러 봉투가 있는 정류 상황을 재현하기 위해 가까운 봉투 옆에 차를 배치하고 주택 배출 목록에 두 개를 추가했다. 별도 시점에서 동승, 수거, 적재, 복귀를 촬영했다.

| 동승 | 하차 후 수거 |
| --- | --- |
| ![](seat.jpg) | ![](carry.jpg) |
| 적재대에서 순서대로 싣기 | 재탑승과 만차 |
| ![](loading.jpg) | ![](done.jpg) |

수거 도중 가속 입력을 보냈을 때 속도는 0으로 유지됐다. 세 봉투에 대한 누적 지급액은 5,300원이었고 두 동료가 자리에 돌아오자 처리장까지 운전하라는 안내가 표시됐다.
