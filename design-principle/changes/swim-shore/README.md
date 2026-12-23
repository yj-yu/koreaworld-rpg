# 물가 안내 / Shore guidance

높은 둑에 막혔을 때 기존 알림 영역에 가까운 낮은 물가의 추정 방향을 표시합니다. 후보가 없으면 방향을 추측하지 않고 물가를 따라 이동하도록 안내합니다. 자동 이동이나 새 고정 버튼은 없습니다.

The existing toast suggests a compass direction when a low bank is found. Otherwise it asks the player to try another spot. It never moves the player.

## 비교 조건 / Comparison

- Before 3586bdcbd6caf625163e527c0c5f81bd1b791402
- After f88e0c86ccef809dcc149916e734fb4603fc7dc9
- PC 1280 x 720, touch 390 x 844, Korean and English

실제 수영 모듈과 알림 스타일을 분리해 테스트했습니다. 가상 지형에서 동쪽 8 m 지점의 3 m 높이 둑을 향해 헤엄칩니다. direction은 북쪽에 낮은 발판이 있고 blocked는 둑이 이어집니다. 기존 버전은 여기서 방향 알림을 띄우지 않아 비교 전 화면이 비어 있습니다. 3D 배경과 알림 대기열은 제외했습니다.

Isolated browser comparison using the swim module and toast styling on synthetic terrain. Swim east toward a 3 m quay at x = 8 m. The direction case has a low step to the north. The blocked case has a continuous wall. Before is blank because there was no bank hint. The fixture excludes the 3D scene and notification queue.

| View | PC changed | Touch changed |
| --- | ---: | ---: |
| direction-ko | 0.93% | 3.36% |
| direction-en | 1.16% | 3.36% |
| blocked-ko | 1.36% | 3.36% |
| blocked-en | 1.32% | 3.36% |
