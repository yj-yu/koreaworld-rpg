# Code, Data and 3D Asset License Notice (코드, 지도 데이터 및 3D 에셋 라이선스 안내)

## Source Code: GNU AGPL-3.0-or-later

All source code in KO-OP (`src/`, `scripts/`, `tests/`, `index.html`, `public/**/*.js`, `research/`) is licensed under the **GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)**. See [LICENSE](LICENSE) for the full text.

Under AGPL-3.0 (including Section 13), anyone who modifies KO-OP and distributes it or operates it as a publicly accessible web app or network service must preserve copyright and attribution notices ([NOTICE](NOTICE)) and make the complete corresponding source code of their modified version available under AGPL-3.0.

### Compatibility with Prior MIT Contributions

Revisions of this repository prior to the AGPL-3.0 upgrade were published under the MIT License (`Copyright (c) 2026 Youngjae Yu and SeoulWorld RPG / KO-OP Contributors`). Those prior commits retain their original MIT license notices, and MIT-licensed contributions are combined into this project under `AGPL-3.0-or-later` with full preservation of original copyright attribution.

---

## Geodata, Elevation, Textures and 3D Assets

Geodata, elevation tiles, textures and 3D assets follow their respective open data and open content licenses (documented in full in [docs/ASSETS.md](docs/ASSETS.md)):

- North Korea / 북한 (`public/north/`) uses OSM and Overture (ODbL-1.0), Copernicus DEM, Sentinel, ESA WorldCover and 3D-GloBFP. See [source credits and terms / 자료 출처와 이용 조건](docs/NORTH.md).
- Map and Vector Footprint Data (`public/chunks/`, `public/data/`, OpenFreeMap MVT):
  (c) OpenStreetMap contributors (ODbL-1.0) and Overture Maps Foundation (ODbL-1.0)
- Elevation / DEM (`public/chunks/terrain_*.bin`, `public/data/korea-overview.bin`):
  AWS Terrain Tiles (SRTM / ETOPO1 / GMTED2010 public domain sources)
- PBR Textures and Modular Citizen / Avatar Meshes (`public/textures/`, `public/avatar-assets/`):
  Poly Haven and Quaternius (CC0-1.0 Public Domain)
- Realistic people (`scripts/people/`, packs `*.kpl`, in preparation, not shown to visitors yet):
  bodies, skin, eyes and brows from MakeHuman data 1.1.1 (CC0-1.0), sewing patterns by FreeSewing 4.10.2
  (MIT, Joost De Cock and contributors), three layered hairstyles rebuilt after hair by Elvaerwyn
  (MakeHuman asset pack hair02, CC BY, scripts/people/HAIR-CREDITS.md), some garments and shoes by MakeHuman
  community authors (CC0, CC BY 3.0, CC BY 4.0, changed by KO-OP, listed one by one in docs/ASSETS.md),
  everything else by KO-OP (CC-BY-SA-4.0).
  실사풍 인물(준비 중): 몸, 피부, 눈, 눈썹은 MakeHuman(CC0), 재단 패턴은 FreeSewing(MIT),
  레이어드 머리 세 가지는 Elvaerwyn의 머리(CC BY)를 따라 다시 만든 것, 일부 기성 옷과 신발은
  MakeHuman 공동체 제작자들(CC0, CC BY, 목록은 docs/ASSETS.md), 나머지는 KO-OP 제작입니다.
- Recorded human motion (`public/avatar-assets/motion.bin`), retargeted and shortened by KO-OP:
  The 100STYLE Dataset - Ian Mason (Ian Mason, Sebastian Starke, Taku Komura; CC-BY-4.0,
  https://www.ianxmason.com/100style/) and the CMU Graphics Lab Motion Capture Database. "The data used in
  this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
  CMU allows copying, modifying and redistributing, also inside products that are sold, but not selling the
  motion data itself, even converted. This file is therefore not covered by AGPL or CC-BY-SA-4.0.
  사람 움직임 녹화 자료(100STYLE, CMU)를 KO-OP이 뼈대에 맞춰 옮기고 줄인 파일입니다. CMU 자료는 변환한
  것이라도 움직임 데이터 자체를 팔 수 없습니다.
- Long recordings of standing, waiting, talking, laughing and sitting (`public/avatar-assets/motion-more.bin`), retargeted,
  shortened and looped by KO-OP from the animations of the Microsoft Rocketbox Avatar Library
  (https://github.com/microsoft/Microsoft-Rocketbox, MIT). None of its characters, faces or clothes are used.
  The rhythm and course of waving, clapping and yawning in `public/people/gestures.js` were measured on the same library. Its licence:
  서기, 기다리기, 대화, 웃음, 앉기를 길게 녹화한 움직임입니다. Microsoft Rocketbox(MIT)의 동작만 옮겨 다듬었고 인물, 얼굴,
  옷은 쓰지 않았습니다. `public/people/gestures.js`의 손 흔들기, 박수, 하품도 같은 녹화에서 박자와 흐름을 쟀습니다. 원문 라이선스:

  ```
  MIT License

  Copyright (c) 2020 Microsoft

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
  ```
- Korean Public Administrative, Commercial and Building Records (when imported):
  MOLIT V-World, Architecture HUB, SBIZ, Seoul Open Data Plaza (KOGL Type 1 / 공공누리 제1유형)
- Land cover (`public/korea/lc_*.bin`, Seoul terrain cover): ESA WorldCover 2021 v200
  (CC BY 4.0, (c) ESA WorldCover project / Contains modified Copernicus Sentinel data)
- Solar farms and wind turbines (`public/data/energy/`, `public/nature/energy-index.js`): Global Renewables Watch 2024 Q2
  (MIT, Copyright (c) Microsoft Corporation; Microsoft, The Nature Conservancy, Planet), some outlines OpenStreetMap (ODbL-1.0).
  The MIT permission notice is the one printed above.
- Places and facilities: Overture Maps Foundation places/base themes (CDLA-Permissive-2.0,
  OpenStreetMap-derived parts ODbL-1.0)
- Subway stations and lines (`data/transit/`): Wikidata (CC0-1.0)
- Road names: Ministry of the Interior and Safety road name address map (KOGL Type 1)
- Citizen persona attributes (`public/data/npc/`): NVIDIA Nemotron-Personas-Korea (CC-BY-4.0)
- Original procedural 3D models made for KO-OP (`public/models/`, `public/models/heroes/`,
  `public/models/arch/`, `public/zones/*.glb`, excluding third-party CC0 items such as
  `public/models/wall-ac-unit-polyhaven.glb`, `public/models/citizens/`, `public/avatar-assets/`,
  and `public/textures/`): **CC-BY-SA-4.0**, attribution `KO-OP (yj-yu/koreaworld-rpg)`,
  unless a file states otherwise. Own-work GLB models carry dual invisible watermarks and
  provenance metadata; do not strip them. Generator scripts (`scripts/blender/`,
  `scripts/gen-*.mjs`) are licensed under `AGPL-3.0-or-later`, same as the source code.
- Own synthesized sound effects (`public/sfx/own/*.mp3`, generator `scripts/sfx-synth.mjs`): **CC-BY-SA-4.0**,
  attribution `KO-OP (yj-yu/koreaworld-rpg)`.
- Street and recorded sounds (`public/sfx/street/*.mp3`, `public/sfx/recorded/*.mp3`): cut from Freesound recordings,
  **CC0** or **CC BY 3.0** per file, authors in the `LICENSE.txt` of each folder.
- Sound effects (`public/sfx/*.mp3`): generated with ElevenLabs on a paid plan. **Not** licensed under
  CC-BY-SA-4.0 or AGPL; they may be used only as part of KO-OP and must not be extracted or redistributed
  as standalone audio, samples or a sound library. Without them `public/sfx/sfx.js` synthesizes each sound.
- Real business and institution names come from the public records above. Trademarks
  and logos belong to their owners; the game does not draw brand logos.
- Community Contributions (`contributions/**`, `public/zones/**`):
  Contributed under CC0-1.0, CC-BY-4.0, CC-BY-SA-4.0, ODbL-1.0, MIT or AGPL-3.0-or-later as declared per entry.
