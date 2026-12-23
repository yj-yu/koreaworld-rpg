# The switch to the realistic people

[한국어](#한국어)

## On and off

One line in `public/people/switch.js`:

```js
export const ON = true;   // true draws the realistic people, false the earlier ones
```

The line below it, `PHONES`, says whether `ON` counts on phones and tablets too. When a phone's browser closes the page for its memory, the next visit starts with a smaller city; after a second time in a row the earlier people come back for a day.

`?people=1` and `?people=0` in the address choose for one visit, on every device. Nothing else has to change in either direction. No saved avatar is rewritten.

While it is on, the game goes back to the earlier people for the rest of the visit, everybody at once, when

- a pack cannot be loaded after several tries,
- the third error comes up in the new people,
- the browser or graphics chip lacks something the crowd needs, or a shader does not compile,
- the last two starts were cut off (the page ran out of memory). Then the earlier people stay for a day.

The console says why, in one line that begins with `[people] back to the earlier people`.

## Before the line becomes true

1. The published set made by `ship.mjs` is in `public/people-packs` ([Loading](README.md#loading)). If not, every visit falls back and the boot check in CI reports the missing files.
2. `npm run build`, then `PEOPLE_PACKS=<folder with the packs> npm run people:check` passes all four scenes. Without a matching Playwright browser also set `CHROMIUM_PATH`.
3. The gaps listed below are closed or accepted by the project owner.
4. `npm run pc:source:check -- --trace` before the change and `npm run pc:impact` after it. The desktop and Android apps show the web game, so they need no pack of their own.

| Scene | What it proves |
|---|---|
| `off` | The earlier people stand on the street and no file of the new ones is requested, apart from the switch |
| `missing` | No pack loads: player, officer, cyclist and portrait are all back in earlier bodies |
| `on` | Player, citizens and roles get new bodies. Walking, sitting, jumping, phone and night run without an error |
| `late` | Packs stop loading in the middle of a visit: everybody changes back, whole and in their pose |

One scene alone: `npm run people:check -- late`. `SHOT=<folder>` saves a picture. CI runs `off` and `missing` (`tests/people-fallback.mjs`). It does not run `on` and `late`.

## Present tests and their new versions

The earlier people are the way back, so **every present test stays** as long as they do. The right column is what checks the same thing on the new people.

| Subject | Present tests | New version |
|---|---|---|
| Looks, saved avatars, styling | avatar-look, avatar-style, npc-look, clothes-weather, north-wardrobe | people-wardrobe. Clothes of North Korean citizens: **none yet** |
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
| Unreal clothing cuts | pc-tailoring | Not part of this switch |

A test marked none yet belongs to the part that owns the subject. When it is written, add it to `test:oss` in `package.json` and to `public/people/` in `scripts/ci-tests.mjs`.

Two traps found while writing these tests:

- In the new skeleton the foot hangs on the lower leg, in the earlier one on the root. Code that writes a foot position must leave it out when the parent is the lower leg.
- Rest poses differ. Carry a pose over by the direction of each bone, never by copying rotations.

## 한국어

### 켜고 끄기

`public/people/switch.js`의 한 줄이 전부입니다.

```js
export const ON = true;   // true면 실사풍 인물, false면 지금까지의 인물
```

바로 아래 줄 `PHONES`는 `ON`을 휴대폰과 태블릿에도 적용할지 정합니다. 휴대폰 브라우저가 메모리 때문에 페이지를 닫으면 다음에는 도시를 더 작게 올리고, 연달아 두 번 닫히면 하루 동안 이전 인물로 돌아갑니다.

주소에 `?people=1`이나 `?people=0`을 붙이면 그 방문에만 적용됩니다. 켤 때도 끌 때도 다른 것은 바꾸지 않습니다. 저장된 아바타는 고쳐 쓰지 않습니다.

켜져 있을 때 아래 일이 생기면 그 방문이 끝날 때까지 모두가 한꺼번에 이전 인물로 돌아갑니다.

- 여러 번 시도해도 묶음 파일을 받지 못함
- 새 인물에서 오류가 세 번 남
- 브라우저나 그래픽 칩에 필요한 기능이 없거나 셰이더가 컴파일되지 않음
- 최근 두 번의 시작이 도중에 끊김(메모리 부족). 이때는 하루 동안 이전 인물을 씁니다.

이유는 콘솔에 `[people] back to the earlier people`로 시작하는 한 줄로 남습니다.

### 켜기 전에

1. `ship.mjs`로 만든 배포 묶음이 `public/people-packs`에 있어야 합니다([Loading](README.md#loading)). 없으면 방문마다 이전 인물로 돌아가고 CI의 시작 검사가 빠진 파일을 알립니다.
2. `npm run build` 뒤 `PEOPLE_PACKS=<묶음 폴더> npm run people:check`의 네 장면이 모두 통과해야 합니다. 맞는 Playwright 브라우저가 없으면 `CHROMIUM_PATH`도 지정합니다.
3. 위 표에서 **none yet**(아직 없음)으로 적은 빈틈을 메우거나 프로젝트 주인이 받아들여야 합니다.
4. 바꾸기 전 `npm run pc:source:check -- --trace`, 바꾼 뒤 `npm run pc:impact`를 돌립니다. 데스크톱과 안드로이드 앱은 웹 게임을 띄우므로 따로 묶음이 필요 없습니다.

| 장면 | 확인하는 것 |
|---|---|
| `off` | 이전 인물이 거리에 서 있고, 스위치 말고는 새 인물 파일을 요청하지 않음 |
| `missing` | 묶음을 하나도 못 받으면 플레이어, 경찰관, 자전거 탄 사람, 초상이 모두 이전 몸으로 돌아옴 |
| `on` | 플레이어, 시민, 역할 인물이 새 몸을 입고 걷기, 앉기, 뛰기, 전화, 밤이 오류 없이 돎 |
| `late` | 방문 도중 묶음을 못 받게 되면 모두 온전한 몸과 자세로 돌아옴 |

CI는 `off`와 `missing`만 돌립니다. `on`과 `late`는 직접 돌려야 합니다.

### 지금 시험과 새 시험

이전 인물이 돌아갈 곳이므로 지금 시험은 **하나도 지우지 않습니다.** 짝이 되는 새 시험은 위 영어 표에 있습니다. 아직 짝이 없는 것은 옷의 소매, 치마, 끈, 정장, 스카이 슈트, 밤 조명, 개인별 걸음, 실제 의자와 벤치, 스쿠터, 차에 타고 치이기, 역할 제복, 북한 시민 옷, 키와 비율, 공유 카드 사진, 눈 깜빡임 시점, 새 인물을 켠 상태의 프레임 시간과 메모리입니다. 해당 부분을 맡은 쪽이 만들고 `package.json`의 `test:oss`와 `scripts/ci-tests.mjs`에 넣습니다.
