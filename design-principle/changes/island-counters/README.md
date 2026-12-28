# 섬 여객선 매표소 안내 / Island ferry ticket booths

- 변경 전 / Before · `5a12dff80b6ceed6738263a121680309968df91c`
- 변경 후 / After · `89b567c6e82fbb44f21fed8edb905f5fdf55e39b`
- Chrome · PC 1280 × 720 · Mobile 390 × 844 · DPR 1 · KO / EN · 2026-12-28 10:30 KST

여수항에서는 연도 역포항행 탑승구 상태와 매표소 길 안내를 볼 수 있습니다. 울릉도 저동항에서는 기존 포항행과 후포행 매표소를 도착항 이름으로 구분합니다. 운항이 중지되면 길 안내를 제공하지 않습니다. 빠른 이동의 예상 시간표와 실제 게임 속 배의 운항 상태는 별개입니다.

Yeosu now shows the gate and ticket booth for Yeondo Yeokpo. At Jeodong on Ulleungdo, the existing Pohang and new Hupo directions identify the destination of each booth. Suspended sailings have no directions button. The game’s physical ferries run independently of the fast travel estimates.

## 비교 조건 / Matching conditions

지역 여행의 ‘섬과 항구’에서 출발 선착장 제목이 고정 탭 바로 아래 보이도록 맞췄습니다. 캐릭터는 출발항에서 도보 상태이고 저장된 여정과 짐은 없습니다. 게임 휴대폰과 항로 모듈을 사용하고, 두 버전 모두 탑승구가 열린 시각과 매표소 위치를 고정했습니다. 비교 대상은 Chrome의 휴대폰 UI입니다. 실기기나 3D 부두는 촬영하지 않았습니다.

In Local trips → Island ferries, the departure heading sits below the pinned tabs. The player is on foot at the pier with no saved itinerary or parcel. The [scenario](compare.mjs) uses the game phone and ferry service modules with simulated attached counters and the same open-gate phase. These are Chrome desktop and emulated touch captures. Physical handsets and the 3D quays are outside the comparison.

| 항구·언어·화면 / Port, language and viewport | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 여수 / Yeosu · KO · PC | [Before](yeosu/pc-before.png) | [After](yeosu/pc-after.png) | [Diff](yeosu/pc-diff.png) · 6.71% |
| 여수 / Yeosu · KO · Mobile | [Before](yeosu/mobile-before.png) | [After](yeosu/mobile-after.png) | [Diff](yeosu/mobile-diff.png) · 24.86% |
| 저동 / Jeodong · KO · PC | [Before](jeo/pc-before.png) | [After](jeo/pc-after.png) | [Diff](jeo/pc-diff.png) · 5.02% |
| 저동 / Jeodong · KO · Mobile | [Before](jeo/mobile-before.png) | [After](jeo/mobile-after.png) | [Diff](jeo/mobile-diff.png) · 18.75% |
| 여수 / Yeosu · EN · PC | [Before](yeosu-en/pc-before.png) | [After](yeosu-en/pc-after.png) | [Diff](yeosu-en/pc-diff.png) · 7.86% |
| 여수 / Yeosu · EN · Mobile | [Before](yeosu-en/mobile-before.png) | [After](yeosu-en/mobile-after.png) | [Diff](yeosu-en/mobile-diff.png) · 30.83% |
| 저동 / Jeodong · EN · PC | [Before](jeo-en/pc-before.png) | [After](jeo-en/pc-after.png) | [Diff](jeo-en/pc-diff.png) · 5.16% |
| 저동 / Jeodong · EN · Mobile | [Before](jeo-en/mobile-before.png) | [After](jeo-en/mobile-after.png) | [Diff](jeo-en/mobile-diff.png) · 19.14% |

모든 비교에서 가로 넘침이 없었고 매표소 버튼 높이는 44px 이상이었습니다. 비교 후 자동 기여 원장 변경 `fec6b61adf47`은 이 화면에 영향을 주지 않았습니다.

All views passed horizontal overflow checks. Every ticket booth button was at least 44 CSS pixels tall. The subsequent automated credits update `fec6b61adf47` left these screens unchanged.

## 재현 / Reproduce

```sh
UI_BROWSER_CHANNEL=chrome npm run ui:visual -- --before http://localhost:5207/ --after http://localhost:5199/ \
  --scenario design-principle/changes/island-counters/compare.mjs --out design-principle/changes/island-counters
```

변경된 화면 모듈은 위 커밋에서 읽고 두 버전에서 동일한 나머지 코드는 변경 후 작업 트리에서 읽습니다. 모든 요청을 Playwright에서 처리합니다.

The scenario reads the changed screen module from the two commits above and the unchanged shared files from the After checkout. Playwright intercepts all requests locally.
