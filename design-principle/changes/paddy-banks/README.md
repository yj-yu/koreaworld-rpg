# 논둑과 작물 줄 / Paddy banks and crop rows

[배치 비교 / Compare placement](paddy-proof.png)

김제시 백산면의 게임 좌표를 기준으로 경사가 없는 모의 논을 놓고 같은 날짜에 작물 줄의 두 끝과 중심을 비교했습니다. 빨간색은 수정 전 서로 다른 논에 걸쳤던 줄이고 초록색은 같은 논 안으로 돌려놓은 줄입니다. 노란 선은 논둑 중심입니다. 단일 포기는 그림에서만 생략하고 수량에는 포함했습니다. 실제 농지 경계나 위성 사진은 사용하지 않았습니다.

The plan view uses actual instance transforms from the crop renderer, with controlled terrain and input directions. The centre and tips of each strip must be inside one field. The before and after use the same day, position, layout and range. The two lower rows summarise a separate rotation sweep. These counts describe the simulated geometry. They do not measure frame time or real-world farming.

## 재현 / Reproduction

Run from the proposed revision with dependencies installed. The baseline archive supplies the previous strip generator. The script verifies its identity before comparing it with the working version.

```sh
mkdir -p /tmp/paddy-base
git archive b3ad60862e package.json public/countryside/paddy public/countryside/field/calendar.js public/nature | tar -x -C /tmp/paddy-base
node tests/countryside/paddy-proof.mjs /tmp/paddy-base /tmp/paddy-proof.svg
node --test tests/countryside-paddy.mjs tests/countryside-paddy-banks.mjs
```
