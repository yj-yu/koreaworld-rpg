# 여수공항 도착 수하물 / Yeosu baggage return

여수공항 출구 쪽 컨베이어에 기존 주황색 가방을 배치했습니다. 도착 승객이 수하물 수취선을 지나면 가방만 사라지고 빈 바구니는 남습니다. 실제 여수공항의 배치나 수하물 처리 절차를 재현한 것은 아닙니다.

The existing orange suitcase waits on the exit side of the conveyor. The tray remains after pickup. This is a game layout.

- Before `2372e58151fcc3063a533f7f21548f0073aa1440`
- After `6c4d11d1ecddf5bfa4954b5a042902844339c26b`
- Chrome, ko-KR, DPR 1, 66° vertical FOV, local camera (0.74, 1.67, 12.34). The fixed camera faces the conveyor for both captures.
- ui:visual, isolated 3D terminal, simulated arrival panel state. The walk and pickup trigger are tested separately. No phone hardware or full-game HUD.
- 동일한 카메라로 청사 3D 장면의 가방 수취 전후를 비교했습니다. 도착 상태는 직접 입력했고 실제 휴대폰과 게임 전체 화면은 포함하지 않았습니다.

| 장면 / Scene | PC 960×540 | Touch 390×844 |
| --- | ---: | ---: |
| 수취 전 / ready | 3.96% | 15.32% |
| 수취 후 / collected | 3.34% | 12.93% |

각 폴더에 변경 전후와 차이 이미지를 함께 저장했습니다. Each folder includes before, after and difference images.
