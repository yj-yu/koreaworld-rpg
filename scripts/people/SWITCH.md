# The switch to the realistic people

[한국어](#한국어)

## On and off

One line in `public/people/switch.js`:

```js
export const ON = true;   // true draws the people, false draws nobody
```

The line below it, `PHONES`, says whether `ON` counts on phones and tablets too. When a phone's browser closes the page for its memory, the next visit starts with a smaller city; after a second time in a row the same people come in their light setting (`lite` in `public/people/levels.js`) for a day.

`?people=1` and `?people=0` in the address choose for one visit, on every device. `?people=lite` shows the light setting. Nothing else has to change in either direction. No saved avatar is rewritten.

While it is on, faults are treated like this:

- One garment, hairstyle or skin that cannot be loaded: whoever wears it waits in the plain shape or out of sight, the file is asked for again after 10 s, 20 s, 40 s and so on, and nobody else notices.
- A pack that everybody needs is missing, the worker ends, a shader does not compile, or the third error of another kind comes up: all of them are put away at once and loaded again after 8 s, then 30 s, 2 min and 5 min. The street is empty for that time. From the second time on they come in their light setting. An officer, a cyclist or a friend who was already there is made again in the same place and pose.
- The browser or graphics chip lacks something the crowd needs: nobody is drawn for this visit. The game and the citizens' lives go on, and a citizen can still be talked to.

The console says why, in one line that begins with `[people] put away` or `[people] nobody for this visit`.

## Before the line becomes true

1. The published set made by `ship.mjs` is in `public/people-packs` ([Loading](README.md#loading)). If not, the streets stay empty and the boot check in CI reports the missing files.
2. `npm run build`, then `PEOPLE_PACKS=<folder with the packs> npm run people:check` passes all four scenes. Without a matching Playwright browser also set `CHROMIUM_PATH`.
3. The gaps listed below are closed or accepted by the project owner.
4. `npm run pc:source:check -- --trace` before the change and `npm run pc:impact` after it. The desktop and Android apps show the web game, so they need no pack of their own.

| Scene | What it proves |
|---|---|
| `off` | Nobody is drawn, the citizens live on and can be talked to, and neither packs nor drawing code are requested |
| `missing` | No pack loads: the game runs without them. With the packs they come once the files can be loaded |
| `on` | Player, citizens and roles get new bodies. Walking, sitting, jumping, phone and night run without an error |
| `late` | Clothes stop loading in the middle of a visit: nobody else is touched. Then all are put away and made again, whole and in their pose |

One scene alone: `npm run people:check -- late`. `SHOT=<folder>` saves a picture. CI runs `off` and `missing` (`tests/people-fallback.mjs`). It does not run `on` and `late`.

## Present tests and their new versions

The right column is what checks the same thing on the people of `public/people`. Tests that only looked at the removed bodies are gone. The others stay.

| Subject | Present tests | New version |
|---|---|---|
| Looks, saved avatars, styling | avatar-look, avatar-style, npc-look, clothes-weather, north-wardrobe | people-wardrobe. Clothes of North Korean citizens: north-wardrobe |
| Same person near, far and possessed | citizen-avatar | people-switch, people-levels |
| Looks sent to friends | online-avatar, kr-twin-share-avatar | people-roles (looks sent). The share card picture: **none yet** |
| Face and eyes | avatar-eyes, npc-blink | people-faces. Blink timing in the running crowd: **none yet** |
| Hair | avatar-hair-flow | people-swing |
| Sleeves, skirts, straps, suits | avatar-sleeve, sleeve-cuff, avatar-skirt, avatar-straps, avatar-suit | **None yet.** Clothing over moving joints is only looked at in pictures |
| Sky suit | suit | **None yet** |
| Night light on people | avatar-night-fill | **None yet.** The light itself is in `materials.js` (city) |
| Gestures, reading, phone, things held | avatar-motion, home-reading, crowd-grip | people-gestures, people-street |
| Walking and running | npc-gait, walk-style, motion-clips, citizen-footstep | motion-clips (same recordings). Personal walk styles and feet on the ground: **none yet** |
| Seats | indoor-seats, npc-bench-route | people-gestures (the pose). Real chairs and benches: **none yet** |
| Bicycles | cycle-rider | people-roles |
| Player on a scooter | scooter-rider | **None yet** |
| Cars: getting in, being hit | carjack, car-hits-people | **None yet** |
| Police, busker, guides | role-people | people-roles (body and riding). Their uniforms: **none yet** |
| Far crowd, triangles, draws | ambient-crowd, people-animal-tiers | people-levels |
| Heights and proportions | npc-realism | **None yet** |
| Loading, memory, frame time | app-ext-modules, data-contracts, perf-budget | people-loading, people-check, people-fallback. Frame time and memory with the new people: **none yet** |
| Citizens' lives | npc-sim | Not about bodies, needs none |
| Unreal PC version | pc-people | pc-people. It has only the new people |

A test marked none yet belongs to the part that owns the subject. When it is written, add it to `test:oss` in `package.json` and to `public/people/` in `scripts/ci-tests.mjs`.

Two traps found while writing these tests:

- In the new skeleton the foot hangs on the lower leg, in the earlier one on the root. Code that writes a foot position must leave it out when the parent is the lower leg.
- Rest poses differ. Carry a pose over by the direction of each bone, never by copying rotations.

## 한국어

### 켜고 끄기

`public/people/switch.js`의 한 줄이 전부입니다.

```js
export const ON = true;   // true면 사람을 그리고 false면 아무도 그리지 않음
```

바로 아래 줄 `PHONES`는 `ON`을 휴대폰과 태블릿에도 적용할지 정합니다. 휴대폰 브라우저가 메모리 때문에 페이지를 닫으면 다음에는 도시를 더 작게 올리고, 연달아 두 번 닫히면 하루 동안 같은 인물을 가벼운 설정(`public/people/levels.js`의 `lite`)으로 보여 줍니다.

주소에 `?people=1`이나 `?people=0`을 붙이면 그 방문에만 적용됩니다. `?people=lite`는 가벼운 설정을 보여 줍니다. 켤 때도 끌 때도 다른 것은 바꾸지 않습니다. 저장된 아바타는 고쳐 쓰지 않습니다.

켜져 있을 때 문제가 생기면 이렇게 합니다.

- 옷, 머리, 피부 하나를 받지 못함: 그것을 입은 사람만 단순한 모양으로 있거나 보이지 않고, 10초, 20초, 40초처럼 간격을 늘려 다시 받습니다. 다른 사람은 그대로입니다.
- 모두에게 필요한 묶음이 없거나, 작업자가 멈추거나, 셰이더가 컴파일되지 않거나, 다른 오류가 세 번 남: 모두 한꺼번에 치우고 8초, 30초, 2분, 5분 뒤에 다시 불러옵니다. 그동안 거리는 비어 있습니다. 두 번째부터는 가벼운 설정으로 나옵니다. 이미 서 있던 경찰관, 자전거 탄 사람, 친구는 같은 자리와 자세로 다시 만들어집니다.
- 브라우저나 그래픽 칩에 필요한 기능이 없음: 그 방문 동안 아무도 그리지 않습니다. 게임과 시민의 하루는 그대로 이어지고 시민에게 말도 걸 수 있습니다.

이유는 콘솔에 `[people] put away` 또는 `[people] nobody for this visit`로 시작하는 한 줄로 남습니다.

### 켜기 전에

1. `ship.mjs`로 만든 배포 묶음이 `public/people-packs`에 있어야 합니다([Loading](README.md#loading)). 없으면 거리가 비고 CI의 시작 검사가 빠진 파일을 알립니다.
2. `npm run build` 뒤 `PEOPLE_PACKS=<묶음 폴더> npm run people:check`의 네 장면이 모두 통과해야 합니다. 맞는 Playwright 브라우저가 없으면 `CHROMIUM_PATH`도 지정합니다.
3. 위 표에서 **none yet**(아직 없음)으로 적은 빈틈을 메우거나 프로젝트 주인이 받아들여야 합니다.
4. 바꾸기 전 `npm run pc:source:check -- --trace`, 바꾼 뒤 `npm run pc:impact`를 돌립니다. 데스크톱과 안드로이드 앱은 웹 게임을 띄우므로 따로 묶음이 필요 없습니다.

| 장면 | 확인하는 것 |
|---|---|
| `off` | 아무도 그리지 않지만 시민은 계속 살고 말을 걸 수 있으며, 묶음과 그리는 코드를 요청하지 않음 |
| `missing` | 묶음을 하나도 못 받아도 게임이 돌고, 묶음이 있으면 받을 수 있게 된 뒤 사람들이 나옴 |
| `on` | 플레이어, 시민, 역할 인물이 새 몸을 입고 걷기, 앉기, 뛰기, 전화, 밤이 오류 없이 돎 |
| `late` | 방문 도중 옷을 못 받아도 다른 사람은 그대로이고, 모두 치운 뒤에는 온전한 몸과 자세로 다시 나옴 |

CI는 `off`와 `missing`만 돌립니다. `on`과 `late`는 직접 돌려야 합니다.

### 지금 시험과 새 시험

지운 몸만 보던 시험은 없앴고 나머지는 그대로 둡니다. 짝이 되는 새 시험은 위 영어 표에 있습니다. 아직 짝이 없는 것은 옷의 소매, 치마, 끈, 정장, 스카이 슈트, 밤 조명, 개인별 걸음, 실제 의자와 벤치, 스쿠터, 차에 타고 치이기, 역할 제복, 북한 시민 옷, 키와 비율, 공유 카드 사진, 눈 깜빡임 시점, 새 인물을 켠 상태의 프레임 시간과 메모리입니다. 해당 부분을 맡은 쪽이 만들고 `package.json`의 `test:oss`와 `scripts/ci-tests.mjs`에 넣습니다.
