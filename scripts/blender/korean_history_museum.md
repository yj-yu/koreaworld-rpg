# 대한민국역사박물관, 서울 종로구 세종대로 198

광화문광장 동쪽 본관을 서쪽 보행로에서 바라보면 왼편에 두 갈래 계단이 있고 오른편에는 낮은 차양 아래 유리 출입문이 있다. [정림건축 준공 사진](https://junglim.com/natl-museum-of-kor-contemp-history/)과 [대림 2012 기술자료](https://www.dlenc.co.kr/rnd/download/download.do?no_ntc_plte_sral=9485) 149쪽부터 155쪽까지를 참고했다. 시공사 자료의 지상 8층, 최고 높이 32.72m는 기존 게임 건물 높이 32.7m와 부합한다. 배치도와 입면에서 반투명 유리 루버, 하얀 수평 띠, 뒤로 물러난 상층, 옥상 잔디와 차양의 관계를 확인했다.

[2024년 4월 현장 사진](https://commons.wikimedia.org/wiki/File:20240413_National_Museum_of_Korean_Contemporary_History.jpg)과 [같은 날의 원경](https://commons.wikimedia.org/wiki/File:National_Museum_of_Korean_Contemporary_History(20240413).jpg)은 서쪽 벽의 대형 화면과 그 위의 한글 및 영문 표기를 보여 준다. [문화체육관광부의 광화벽화 소개](https://www.korean-culture.org/koreanet/view.do?seq=1040842)와 [2022년 야간 보도 사진](https://www.ajunews.com/view/20220226111107384)에서 북쪽 벽으로 돌아가는 둥근 모서리와 화면 아래의 푸른빛을 확인했다. 달과 산 능선, 새 세 마리는 게임용으로 직접 그린 정지 화면이다. 실제 작가의 영상, 기관 표장, 로고, 사진은 넣지 않았다.

공개된 배치와 외관 사진에서 확인할 수 있는 범위에 맞춰 본관에 한정했다. 북동쪽 부속 공간은 게임의 이웃 건물과 일부 겹쳐 손대지 않았다. 계단 하단 여섯 단에는 보행면을 붙이고 원래 벽 안으로 이어지는 계단은 원근을 살려 그렸다. 이곳을 통해 실내로 새로 들어갈 수는 없다. 서쪽 보행로와 북쪽 기존 유리 차양, 본관 충돌 벽과 옥상은 유지했다. 유리의 간격, 계단의 깊이, 실내 반사, 야간 조도와 옥상 정원의 세부 배치는 추정이다.

## National Museum of Korean Contemporary History

The venue in Overture Maps 2026-11-18.0, building 508f7337-a53a-4310-88c4-3a8788cacdc7 in the local Gwanghwamun Square extract, matches the original public building in chunk (-1,-2), index 90. The extract credits OpenStreetMap contributors, ODbL. The nearby Seoul Museum of History is a separate institution. The model follows the existing main block, including the stepped south wall. The northeast return in the map data crosses an occupied neighbouring footprint, so the model stops at the main block.

The completion report gives eight floors and 32.72 m. The game retains its 32.7 m roof and raised service core. A set-back glazed attic encloses that core. The top edge of the sloped photovoltaic tables reaches 36.49 m above the game anchor. These vertical offsets are a fit to the existing playable shell. The garden paving, grass plots, shade frames and benches interpret the roof plan on page 152 and the view on page 153. They are approximate. The west door aligns with the endpoint of the existing 2.6 m footpath. The six lower steps support walking. Perspective relief continues the stair behind the piers without creating an opening through the generic collision wall.

The linked 2024 views and [KOCCA release](https://www.kocca.kr/kocca/koccanews/reportview.do?menuNo=204767&nttNo=202) document the facade after installation of Gwanghwa Byeokhwa. The moonlit ridge is an original still, continuous around the northwest curve. The script paints both the daytime and emissive textures and typesets the museum names in plain text. It uses no photographic pixels or artwork from the screen. Interior light, window divisions, material colours and lamp brightness are estimates.

## Regeneration and checks

Run from the project root with Blender 4.3, Pillow, Noto Sans CJK Bold, DejaVu Sans Bold and the project's gltfpack dependency.

```sh
blender -b -t 1 --python-exit-code 3 -P scripts/blender/korean_history_museum.py
node scripts/watermark-assets.mjs --file public/models/heroes/korean-history-museum.glb
node scripts/fit-korean-history-museum.mjs --write
node tests/korean-history-museum.mjs
```

The fitter without flags checks for drift. It changes only one inline landmark entry, its elevation in world-static.json and its English name in en.json. It preserves the chunk, sign slots, props, roads, terrain, neighbouring structures and generic distance model. To remove the three entries use `node scripts/fit-korean-history-museum.mjs --restore --write`. Manage the GLB and watermark registry separately.

The test decodes the watermarked asset and runs the landmark manager at both 1 and 0.6 near-distance scales. It checks screen continuity, lighting states, the worker's building and sign ownership, pedestrian clearance along the full footway, canopy height and step surfaces against ray hits on the decoded model.
