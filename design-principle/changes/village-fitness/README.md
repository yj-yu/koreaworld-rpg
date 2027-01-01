# 고성군 죽왕면의 야외 운동기구 / Using village exercise stations

Before e82c6982329a8ecae3d7cebd5bdf7e5bc4d81dda, After b927515f2225136998fc71e3b9cc4d6b895cd97c

마을 앞 운동기구에 걸어서 다가가 손잡이 잡고 옆구리 풀기, 허리 돌리기, 어깨 돌리기 중 기구에 맞는 동작을 시작합니다. 6초 동안 운동을 마치고 손을 떼면 기존 운동 효과가 한 번 적용됩니다. 걷기 입력으로 멈추면 기구에서 내려오며 운동 효과는 없습니다. 떠났거나 다른 인물로 바뀌었거나 기구가 철거되면 운동을 취소하고 위치를 바꾸지 않습니다.

기존 51,721개 마을 중 가장 넓은 9m 공터를 찾았을 때 운동기구를 둘 수 있는 후보는 2,924곳입니다. 82개 군의 후보 1,341곳 가운데 군별로 한 곳씩 지형을 대조한 결과, 63개 공터에 기구 126대가 들어갔습니다. 게임이 추정 배치한 기구이며 실제 시설 지도는 아닙니다.

On foot, approach the front of a rendered handrail, twisting plate or shoulder wheel. The player reaches the fixed grips and exercises for six seconds. Only a complete release applies the game's usual workout effect, which also spends energy and hygiene. A fresh check protects each tap. A blocked landing, a removed model or a change of player cancels the interaction.

For the offline sample, take the middle candidate in decoded tile order for each county. Use the terrain tiles, road and building data, the village layout, its generated solids and ChunkCollider to check the landing 1.35 m in front. The 63 equipped sites yielded 47 handrails, 35 plates and 44 wheels. Other themes, live obstacles and the current player's position can limit availability in play.

Chrome at 1280×720 and touch 360×680, with a fixed camera, summer date and village key 134152,-82021 in Jugwang-myeon. The comparison isolates the generated village meshes and real interaction prompt on a level background. The surrounding world, foliage and avatar are omitted. The scenario taps a rail, interrupts the pose, completes one shoulder workout and checks stale taps and departure. A separate mobile fixture also loaded village platforms from d16ed63b to test switching between a seat and the two exercise stations in Dongsong-eup, Cheorwon.

| View | Before | After | Diff |
|---|---|---|---|
| wheel-ko pc | ![wheel-ko pc before](wheel-ko/pc-before.png) | ![wheel-ko pc after](wheel-ko/pc-after.png) | ![wheel-ko pc diff](wheel-ko/pc-diff.png) |
| wheel-ko mobile | ![wheel-ko mobile before](wheel-ko/mobile-before.png) | ![wheel-ko mobile after](wheel-ko/mobile-after.png) | ![wheel-ko mobile diff](wheel-ko/mobile-diff.png) |
| rail-ko pc | ![rail-ko pc before](rail-ko/pc-before.png) | ![rail-ko pc after](rail-ko/pc-after.png) | ![rail-ko pc diff](rail-ko/pc-diff.png) |
| rail-ko mobile | ![rail-ko mobile before](rail-ko/mobile-before.png) | ![rail-ko mobile after](rail-ko/mobile-after.png) | ![rail-ko mobile diff](rail-ko/mobile-diff.png) |
| wheel-en pc | ![wheel-en pc before](wheel-en/pc-before.png) | ![wheel-en pc after](wheel-en/pc-after.png) | ![wheel-en pc diff](wheel-en/pc-diff.png) |
| wheel-en mobile | ![wheel-en mobile before](wheel-en/mobile-before.png) | ![wheel-en mobile after](wheel-en/mobile-after.png) | ![wheel-en mobile diff](wheel-en/mobile-diff.png) |
| rail-en pc | ![rail-en pc before](rail-en/pc-before.png) | ![rail-en pc after](rail-en/pc-after.png) | ![rail-en pc diff](rail-en/pc-diff.png) |
| rail-en mobile | ![rail-en mobile before](rail-en/mobile-before.png) | ![rail-en mobile after](rail-en/mobile-after.png) | ![rail-en mobile diff](rail-en/mobile-diff.png) |

## 비용과 수명 / Cost and lifetime

An isolated 360×680 desktop Chrome touch viewport enters and leaves the area with two interaction updates per round trip. Before has no prompt. After shows and hides a real button, with two deferred JS module requests at the first approach in this fixture. There is no additional geometry or map data. Three alternating pairs of fresh contexts, median. Each warm run starts after 762 visits. Additional heap growth compares forced GC after a further 1,500 visits. These timings include prompt work and do not measure physical phone frame times.

| Revision | Round trip (ms) | First JS heap (bytes) | Warm JS heap (bytes) | Additional JS heap (bytes) | Repeat requests |
|---|---:|---:|---:|---:|---:|
| before | 0.0680 | 4779040 | 5108564 | 31048 | 0 |
| after | 0.0780 | 4798064 | 5205304 | 31212 | 0 |

같은 화면에서 최초 힙 사용량은 약 19KB 늘었고, 762회 예열한 뒤에는 약 97KB 늘었습니다. 두 번의 안내 갱신을 포함한 한 차례 방문이 0.010ms 길어졌습니다. 모바일 크기의 첫 방문에서는 안내 버튼과 모듈에 비용이 듭니다. 이후 반복 방문에서는 추가 요청이 없었습니다. 실제 기기가 아닌 데스크톱 Chrome의 터치 화면에서 측정했습니다.

## 검증 / Verification

운동 중 걷기, 자리 변경, 장면 이탈, 철거, 인물 교체, 취소 후 재시도와 한 번의 완료 효과를 확인했습니다. 초기 로컬 복사에서 빠졌던 변전소 입력 자료를 같은 기준 커밋에서 복원한 뒤 32개 검사를 전부 실행했습니다.

The runtime checks cover the three poses, stale prompts, withdrawal during the release, interruption, provider reuse and one completed effect. The related suite ran against the same base after restoring the missing local substation input. All 32 selected checks passed. The full Korean and English UI checks, smoke, quick performance checks and dictionary coverage passed.
