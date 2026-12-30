# 전국 투어 카드 / Regional tour cards

- Before `0c908c9f3bd989b269177565c3d2608440c13517` (main)
- After `1b5fe6f4385f2d3d4c82fb15bd806cddcbccc8e8`
- PC 1280 x 720, mobile touch 390 x 844, Korean, DPR 1

퀘스트 창의 투어 카드만 분리해서 비교했습니다. 담양에서 시작하는 빈 저장 기록과 대구의 첫 정류장을 방문한 상태를 사용했습니다. 가까운 미완주 코스 세 개와 권역 및 테마를 먼저 표시하고, 진행 중에는 저장하고 멈추는 동작을 안내합니다. 비교에는 다른 카드, 배경 지도와 실제 기기 성능이 포함되지 않습니다.

Isolated Chromium comparison using the repository visual review script, each revision's journey module, quest card rendering code, templates and styles. The picker starts near Damyang with an empty save. The active view follows the first stop in Daegu. Nearby routes and region or theme controls replace the flat list. Pausing retains visits. Each directory contains matched before, after and diff images. The full world, other cards and physical device performance are outside this comparison.
