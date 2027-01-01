# 향토유산 해설 시민기록관

보존 시즌에서 선택한 등록 유산을 시민 해설로 재구성하는 가상 플레이입니다. 등록 자료, 현장 관찰, 가상 인터뷰를 분리하고 인터뷰 동의, 접근성 형식, 패널 순서, 관람객 피드백을 확인해야 완료됩니다. 실제 문화재 해설이나 주민 인터뷰를 대신하지 않습니다.

## 흐름

1. 세 유산과 이야기 주제를 선택합니다.
2. 주민, 학생, 방문객 중 관객을 정하고 관객에게 허용된 접근성 형식을 고릅니다.
3. 각 패널의 출처와 설명을 작성하고 동의를 기록합니다.
4. 접근성 체크리스트와 관람객 피드백을 반영합니다.
5. 완료 상태를 검증된 해시 스냅샷으로 보관하고 다음 실행에서 복원합니다.

Cost: none

## 검증

node tests/local-heritage-interpretation.mjs
node tests/local-heritage-interpretation-accessibility.mjs
node tests/local-heritage-interpretation-archive.mjs
