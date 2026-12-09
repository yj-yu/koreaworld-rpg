# MOBILE-DC 모바일 프로필 장면 Draw Call (2026-12-10, a06-claude, perf/mobile-dc)

예산: 모바일 장면 Draw Call < 120 (CLAUDE.md 3절). 측정: `scripts/mobile-dc-probe.py`, 헤드리스 Chromium 1개(SwiftShader), 뷰포트 844x390, 터치, 기기 DPR 2, `?touch=1&lowspec=1`(저사양 안전장치: 렌더 DPR 1, 그림자 끔, 스트리머 low LOD). 각 지점에서 걷기 카메라를 0, 90, 180, 270도로 돌리거나(지상) 150m 높이에서 20도 내려다보며(150m) 스트리밍이 멈출 때까지 기다린 뒤 한 프레임을 렌더해 `renderer.info.render.calls`를 읽었다. 칸은 최대값(4방향 값)이다.

| 프로필, 시점 | 강남 강남역 | 종로 종각 | 마포 홍대입구 | 노원 노원역 | 관악 신림역 |
|---|---:|---:|---:|---:|---:|
| 기본, 지상 | 40 (33, 40, 32, 37) | 71 (51, 57, 71, 39) | 40 (32, 32, 40, 34) | 39 (37, 38, 39, 32) | 48 (36, 33, 39, 48) |
| 기본, 150m | 38 (32, 37, 30, 38) | 65 (49, 33, 65, 52) | 37 (30, 30, 37, 30) | 36 (34, 31, 36, 33) | 41 (30, 41, 33, 31) |
| arch=1, 지상 | 40 (35, 40, 32, 39) | 72 (52, 58, 72, 40) | 40 (33, 33, 40, 35) | 40 (38, 39, 40, 33) | 49 (38, 34, 40, 49) |
| arch=1, 150m | 39 (32, 38, 31, 39) | 66 (49, 33, 66, 53) | 37 (31, 31, 37, 31) | 38 (36, 32, 38, 35) | 42 (32, 42, 34, 32) |

- 5개 지점, 4개 프로필 모두 120 미만이다(최대 72, 종로 종각 180도, `?arch=1`). 초과 지점이 없어 소품, 표지, 인스턴스 분할 코드는 바꾸지 않았다(전후 동일).
- 삼각형은 지점마다 약 0.96M~1.23M.
- `?arch=1`은 기본 대비 +0~+4다. 이름 없는 장면 직속 InstancedMesh는 a10의 ARCH-3g 범위라 건드리지 않았다.

가장 높은 시점(종로 종각, 180도, 71)의 호출 출처 상위 10개:

| 호출 | 객체(부모>) | 종류 | 재질 |
|---:|---|---|---|
| 10 | `player>` | Mesh | MeshStandardMaterial |
| 9 | `chunk-streamer>` | BM | MeshStandardMaterial |
| 7 | `lm-near-seoul-station>` | Mesh | MeshStandardMaterial |
| 6 | `chunk-streamer>` | IM | MeshStandardMaterial |
| 6 | `lm-near-city-hall>` | Mesh | MeshStandardMaterial |
| 5 | `seoul-metro-network>` | IM | MeshStandardMaterial |
| 5 | `lm-near-myeongdong-cathedral>` | Mesh | MeshStandardMaterial |
| 5 | `lm-near-namsan-tower>` | Mesh | MeshStandardMaterial |
| 4 | `lm-near-daehanmun>` | Mesh | MeshStandardMaterial |
| 3 | `lm-near-bosingak>` | Mesh | MeshStandardMaterial |

종각은 히어로 랜드마크 근거리 메시(서울역, 시청, 명동성당, 남산타워, 대한문, 보신각 합계 30)가 다른 지점보다 많아 높다. 플레이어 아바타 10회는 모든 지점에 공통이다. 다음으로 줄일 여지는 근거리 랜드마크 메시의 재질 병합과 아바타 부품 병합이다. 둘 다 이번 예산에는 필요 없다.
