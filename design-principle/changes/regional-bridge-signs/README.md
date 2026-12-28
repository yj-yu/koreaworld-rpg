# 여수공항 탑승교 / Yeosu jet bridge

청사로 돌아갈 때 천장에 가리던 출구 표지가 보인다. 청사 방향은 민트색, 항공기 방향은 노란색 바닥 화살표로 표시했다. 표지 배치는 게임용 추정이다.

The exit sign is now visible below the roof on the way back to the hall. Mint arrows lead to the hall and amber arrows lead to the aircraft. These markings are a model approximation.

- Before / 변경 전 `98de5512cadc3078690453181279fcb771bcfabd`
- After / 변경 후 `a4cb545facb21d9fec2fd88774a3a00093fc3478`

| 시점 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 출구 / Exit · PC 960×540 | [Before](exit/pc-before.png) | [After](exit/pc-after.png) | [1.26%](exit/pc-diff.png) |
| 출구 / Exit · Mobile 390×844 | [Before](exit/mobile-before.png) | [After](exit/mobile-after.png) | [3.02%](exit/mobile-diff.png) |
| 탑승 / Boarding · PC 960×540 | [Before](boarding/pc-before.png) | [After](boarding/pc-after.png) | [1.74%](boarding/pc-diff.png) |
| 탑승 / Boarding · Mobile 390×844 | [Before](boarding/mobile-before.png) | [After](boarding/mobile-after.png) | [3.67%](boarding/mobile-diff.png) |

Chrome에서 여수공항 장면만 같은 조명과 시점으로 렌더링해 비교했다. 모바일은 터치 화면 에뮬레이션이며 실기기 성능과 전체 게임 HUD는 비교하지 않았다.

The repository's `ui:visual` script captured the isolated RSU model in Chrome with fixed lighting, ko-KR, DPR 1 and a 66° vertical field of view. The camera stands 1.6 m above the deck at local z = −25 m facing the hall or −20 m facing the aircraft. Mobile uses touch emulation. The views exclude the game HUD and do not measure phone performance.
