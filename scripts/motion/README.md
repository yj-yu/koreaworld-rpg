# Recorded human motion

[English](#recorded-human-motion) | [한국어](#한국어)

Turns motion capture into `public/avatar-assets/motion.bin`: walks, runs, standing, turning, sitting, talking and phone use for every character, near and far.

## Rebuild

```
node scripts/motion/bake.mjs --style <100STYLE bvh folder> --cmu <cmu-mocap/data> --rig <folder with skeleton-woman.glb and skeleton-man.glb>
node scripts/motion/gait.mjs
node tests/motion-pipeline.mjs && node tests/motion-clips.mjs
```

The recordings are not in the repository. Sources and terms are in [LICENSE-DATA.md](../../LICENSE-DATA.md). Which take feeds which clip is listed in `clips.mjs`.

`gait.mjs` corrects the walks and runs in that file and needs nothing but the file itself. The retarget leaves bent standing knees (25 to 38 degrees where people have about 10), palms that look ahead, arms that hardly swing and the uneven step of one performer. The step puts the two sides level, sets step length, knee, heel, bounce and sway from gait measurements, keeps a planted foot where it is, and hangs the arms with the mean swing of seven CMU walks. The values per gait are the table `GAITS`. It marks the file and refuses to run on it twice, so start from the output of `bake.mjs`.

A second file, `public/avatar-assets/motion-more.bin`, holds 13 long recordings (10 to 20 seconds) of standing, waiting, talking, laughing and sitting from the Microsoft Rocketbox library. The game fetches it some time after the start, and people within a few steps of the viewer use it. Further away, and without the file, the short clips play.

```
node scripts/motion/more.mjs --fbx <folder with the .fbx takes, f_ or m_ in front> --figures <folder with f.fbx and m.fbx, one figure of each> --rig <the same folder as above>
```

## Look at it

```
node scripts/motion/preview.mjs --rig <folder> --serve 8123     # then open http://127.0.0.1:8123/?clips=plain,wait,sit
node scripts/motion/preview.mjs --rig <folder> --out sheet.jpg
```

Add `--figure`, or `&figure` in the address, for a plain jointed figure. Set `PLAYWRIGHT_DIR=$(npm root -g)` when Playwright is installed globally.

## Use it

- `public/avatar/motion-clips.js`: `loadMotion`, `samplePose`, `mixPose`, `applyPose` and `clipHands` for one character, `bakeCrowd` for a texture that a crowd shader reads. `phaseStep` ties the walk to the ground speed.
- `public/npc/motion-pick.js`: turns today's walk styles, age and posture into a clip, and keeps neighbours off the same clip.

### Gestures measured on recordings

`public/people/gestures.js` stays hand written, because a gesture has to work on either side, while walking, with something in the other hand and on every body size. Compared with the Microsoft Rocketbox takes, three were changed to measured values: clapping (3.5 claps a second instead of 2.4, one hand across the other), yawning (5 s, the head turns away, goes back, then sinks) and waving (half a second to raise the arm, quick swings that die away). Drinking stayed ours, since the recorded hand misses the mouth on our bodies.

손동작은 어느 손으로든, 걸으면서도, 어떤 체격에서도 되어야 하므로 녹화를 그대로 틀지 않습니다. 박수, 하품, 손 흔들기는 녹화에서 잰 박자와 흐름으로 바꾸었고, 음료 마시기는 녹화한 손이 우리 몸의 입에서 벗어나 원래 것을 씁니다.

## Known limits

- The walk itself comes from CMU takes. The style comes from 100STYLE as a difference from its neutral walk. How much of it is used is our choice, not a measurement.
- Knee, heel, bounce and arm values of an ordinary walk follow published gait measurements (Winter 1991; Perry and Burnfield 2010). How far a style, such as a tired or a proud walk, departs from them is an estimate.
- Hand-made on top of recorded poses: a phone held in front of the chest, hands in side pockets, the slow weight shift and head turns of quiet stands, and feet brought to about hip width. Recorded talking gestures are toned down.
- Seated loops of the first file are short, 2 to 3 seconds; skirts and tables still use them. Feet of taller bodies can hang up to 3 cm above the floor when seated.
- The recorded performers are not Korean pedestrians, and we did not check how many are women.

## 한국어

사람을 녹화한 움직임을 `public/avatar-assets/motion.bin` 하나로 만듭니다. 걷기, 뛰기, 서기, 돌기, 앉기, 대화, 전화가 들어 있고 가까운 인물과 먼 군중이 함께 씁니다.

만드는 법과 보는 법은 위 명령과 같습니다. 녹화 원본은 저장소에 없고, 출처와 조건은 [LICENSE-DATA.md](../../LICENSE-DATA.md)에 있습니다.

`gait.mjs`는 그 파일의 걷기와 뛰기를 바로잡으며 다른 자료가 필요 없습니다. 옮겨 온 동작은 디딘 무릎이 25 ~ 38도로 굽고(사람은 약 10도), 손바닥이 앞을 보고, 팔을 거의 흔들지 않고, 녹화한 한 사람의 짝짝이 걸음이 남습니다. 좌우를 맞추고, 보폭과 무릎, 뒤꿈치, 위아래와 좌우 움직임을 보행 측정값에 맞추고, 디딘 발을 제자리에 두고, 팔은 CMU 걷기 일곱 개의 평균대로 흔듭니다. 걸음마다의 값은 `GAITS` 표에 있습니다. 한 번 고친 파일에는 표시가 남아 다시 돌지 않으므로 `bake.mjs`의 결과에서 시작합니다.

두 번째 파일 `motion-more.bin`에는 Microsoft Rocketbox의 긴 녹화 13개(10 ~ 20초)가 있습니다. 서기, 기다리기, 대화, 웃음, 앉기입니다. 게임이 시작되고 조금 뒤에 받으며, 가까이 있는 사람만 씁니다. 멀리 있거나 파일이 없으면 짧은 동작이 나옵니다. 만드는 명령은 위의 `more.mjs`입니다.

남은 한계:

- 걸음은 CMU 녹화이고, 걸음새는 100STYLE의 보통 걸음과의 차이를 더한 것입니다. 더하는 정도는 측정값이 아니라 우리가 고른 값입니다.
- 보통 걸음의 무릎, 뒤꿈치, 위아래 움직임과 팔은 발표된 보행 측정값(Winter 1991, Perry와 Burnfield 2010)을 따릅니다. 지친 걸음이나 으스대는 걸음이 거기서 얼마나 벗어나는지는 추정입니다.
- 녹화한 자세 위에 손으로 더한 것: 가슴 앞에 휴대폰을 든 팔, 주머니에 넣은 손, 가만히 설 때 천천히 무게를 옮기고 고개를 돌리는 움직임, 골반 너비쯤으로 좁힌 발 간격. 대화 손짓은 녹화보다 줄였습니다.
- 첫 파일의 앉은 동작은 2 ~ 3초로 짧게 되풀이되며, 치마를 입었거나 식탁에 앉으면 아직 이것을 씁니다. 키가 큰 몸은 앉았을 때 발이 바닥에서 최대 3 cm 뜰 수 있습니다.
- 녹화한 사람은 한국 보행자가 아니며, 여성이 얼마나 되는지는 확인하지 못했습니다.
