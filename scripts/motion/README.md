# Recorded human motion

[English](#recorded-human-motion) | [한국어](#한국어)

Turns motion capture into `public/avatar-assets/motion.bin`: walks, runs, standing, turning, sitting, talking and phone use for every character, near and far. Nothing in the game loads it yet. It goes live together with the new realistic characters.

## Rebuild

```
node scripts/motion/bake.mjs --style <100STYLE bvh folder> --cmu <cmu-mocap/data> --rig <folder with skeleton-woman.glb and skeleton-man.glb>
node tests/motion-pipeline.mjs && node tests/motion-clips.mjs
```

The recordings are not in the repository. Sources and terms are in [LICENSE-DATA.md](../../LICENSE-DATA.md). Which take feeds which clip is listed in `clips.mjs`.

## Look at it

```
node scripts/motion/preview.mjs --rig <folder> --serve 8123     # then open http://127.0.0.1:8123/?clips=plain,wait,sit
node scripts/motion/preview.mjs --rig <folder> --out sheet.jpg
```

Add `--figure`, or `&figure` in the address, for a plain jointed figure. Set `PLAYWRIGHT_DIR=$(npm root -g)` when Playwright is installed globally.

## Use it

- `public/avatar/motion-clips.js`: `loadMotion`, `samplePose`, `mixPose`, `applyPose` and `clipHands` for one character, `bakeCrowd` for a texture that a crowd shader reads. `phaseStep` ties the walk to the ground speed.
- `public/npc/motion-pick.js`: turns today's walk styles, age and posture into a clip, and keeps neighbours off the same clip.

## Known limits

- The walk itself comes from CMU takes. The style comes from 100STYLE as a difference from its neutral walk. How much of it is used is our choice, not a measurement.
- Hand-made on top of recorded poses: a phone held in front of the chest, hands in side pockets, the slow weight shift and head turns of quiet stands, and feet brought to about hip width. Recorded talking gestures are toned down.
- Seated loops are short, 2 to 3 seconds. Feet of taller bodies can hang up to 3 cm above the floor when seated.
- The recorded performers are not Korean pedestrians, and we did not check how many are women.

## 한국어

사람을 녹화한 움직임을 `public/avatar-assets/motion.bin` 하나로 만듭니다. 걷기, 뛰기, 서기, 돌기, 앉기, 대화, 전화가 들어 있고 가까운 인물과 먼 군중이 함께 씁니다. 아직 게임은 이 파일을 불러오지 않으며, 새 인물과 함께 한 번에 바뀝니다.

만드는 법과 보는 법은 위 명령과 같습니다. 녹화 원본은 저장소에 없고, 출처와 조건은 [LICENSE-DATA.md](../../LICENSE-DATA.md)에 있습니다.

남은 한계:

- 걸음은 CMU 녹화이고, 걸음새는 100STYLE의 보통 걸음과의 차이를 더한 것입니다. 더하는 정도는 측정값이 아니라 우리가 고른 값입니다.
- 녹화한 자세 위에 손으로 더한 것: 가슴 앞에 휴대폰을 든 팔, 주머니에 넣은 손, 가만히 설 때 천천히 무게를 옮기고 고개를 돌리는 움직임, 골반 너비쯤으로 좁힌 발 간격. 대화 손짓은 녹화보다 줄였습니다.
- 앉은 동작은 2 ~ 3초로 짧게 되풀이됩니다. 키가 큰 몸은 앉았을 때 발이 바닥에서 최대 3 cm 뜰 수 있습니다.
- 녹화한 사람은 한국 보행자가 아니며, 여성이 얼마나 되는지는 확인하지 못했습니다.
