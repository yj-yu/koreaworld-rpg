# 부안군 백산면의 평상 / Sitting on a village platform

Before e82c6982329a8ecae3d7cebd5bdf7e5bc4d81dda, After d16ed63bf2a39417729df2f639dbe7149d780e3c

그늘나무 아래 평상 앞에서 앉기를 누르면 평상 가장자리에 앉습니다. 움직이거나 상호작용 키를 다시 누르면 앞쪽으로 내려옵니다. 주민이 자리 잡고 있거나 고추를 말리는 평상은 사용할 수 없습니다. 실제 시설 위치는 아니며 게임이 기존 마을 배치 규칙으로 만든 평상입니다.

The existing village plan can include a wooden platform in 16,403 of 51,721 villages across 224 districts, including 82 rural counties. These are candidate plans, not mapped real-world facilities. Terrain, available space, crops and village residents determine whether a player can sit. The game checks the approach, the active person and the current seat again before sitting. Leaving the scene detaches the reader.

Chrome at 1280×720 and touch 360×680 with the same camera, summer date and village on both sides. The view isolates the game's generated platform, the nearby site meshes and the city prompt, using Baeksan-myeon village key -16423,202746. The comparison uses a level background at the sampled height. Pooled foliage, the player and the surrounding world are omitted. It exercises createCityInteract, including a tap, getting up beyond the front edge, occupation while a prompt is open and travel while seated.

실제 게임 지형과 도로로 마을 공터를 찾고 그 위치와 높이에서 평상과 상호작용 안내을 따로 비교했습니다. 나무의 잎과 주변 풍경은 별도 풀에서 그리므로 이 화면에서 생략했습니다.

| View | Before | After | Diff |
|---|---|---|---|
| platform-ko pc | ![platform-ko pc before](platform-ko/pc-before.png) | ![platform-ko pc after](platform-ko/pc-after.png) | ![platform-ko pc diff](platform-ko/pc-diff.png) |
| platform-ko mobile | ![platform-ko mobile before](platform-ko/mobile-before.png) | ![platform-ko mobile after](platform-ko/mobile-after.png) | ![platform-ko mobile diff](platform-ko/mobile-diff.png) |
| platform-en pc | ![platform-en pc before](platform-en/pc-before.png) | ![platform-en pc after](platform-en/pc-after.png) | ![platform-en pc diff](platform-en/pc-diff.png) |
| platform-en mobile | ![platform-en mobile before](platform-en/mobile-before.png) | ![platform-en mobile after](platform-en/mobile-after.png) | ![platform-en mobile diff](platform-en/mobile-diff.png) |

## 비용과 수명 / Cost and lifetime

An isolated 360×680 desktop Chrome touch viewport enters and leaves the area with two interaction updates per round trip. Before has no prompt. After shows and hides a real button, with two deferred JS module requests at the first approach in this fixture. There is no additional geometry or map data. Three alternating pairs of fresh contexts, median. Each warm run starts after 762 visits. Additional heap growth compares forced GC after a further 1,500 visits. These timings include prompt work and do not measure physical phone frame times.

| Revision | Round trip (ms) | Initial JS heap (bytes) | Additional JS heap (bytes) | Repeat requests |
|---|---:|---:|---:|---:|
| before | 0.0660 | 4745444 | 26896 | 0 |
| after | 0.0760 | 4760936 | 26936 | 0 |

A separate Node check queried 320 decoded game villages 15 times each, providing the same synthetic narrow lane at each village. Both versions returned 4,800 walks and made 320 road lookups. The reader remained live while the villages were dropped. Across five forced-GC trials, retained village objects fell from 300 to 0 and median JS heap growth fell from 973,840 to 48,080 bytes.

모바일 크기의 첫 방문에서는 안내 버튼과 모듈에 비용이 듭니다. 이후 반복 방문에서는 추가 요청이 없었습니다. 별도 Node 검사에서는 실제 게임 마을 320곳에 같은 조건의 가상 보행로를 적용했고, 지역을 떠난 뒤 남은 마을 참조가 300개에서 0개로 줄었습니다.
