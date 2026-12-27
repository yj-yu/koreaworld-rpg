# Contributing assets (3D models, textures, sign data)

[English](#english) | [한국어](#한국어)

[원본과 PC 상세형 제작 기준](PC-ASSET-GUIDE.md#한국어) | [Master, browser and PC art](PC-ASSET-GUIDE.md#english)

<a id="english"></a>

KO-OP is an open, playable digital twin of Korea that runs in a web browser. Every model you add is streamed to phones and laptops, so assets have to be small, honest about where they came from, and free of brands. This guide explains what to make, how to check it, and how it reaches the game.

## Easiest way: the upload page (no git)

Open **https://yj-yu.github.io/koreaworld-rpg/contribute/**, drop your model (GLB, glTF, OBJ with MTL and textures, or FBX), and follow the four steps on the page. It converts to GLB, fixes units, axes and origin, merges parts that share a material, shows the model next to a person in day and night light, runs the same checks as CI, and fills in the license form. Then it downloads a small zip and opens a prefilled GitHub issue; drag the zip into the issue and submit. A bot checks the zip, comments within a few minutes, and puts the files on a review branch for a maintainer. You only need a GitHub account.

The rest of this guide is the detail behind those checks, and the git route for people who prefer pull requests.

## In five steps (git route)

1. Pick something on the [open asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues?q=is%3Aissue+is%3Aopen+label%3Aasset) or open an **Asset proposal** issue first, so two people do not build the same thing.
2. Model it in meters, base on the ground, origin at the base center ([spec](#spec)). Stay within the [budget](#budgets).
3. Put the file where the game reads it and add one manifest, `contributions/assets/<id>.json` ([format](#manifest)).
4. Run `npm run assets:check` and look at it on the [upload page](#preview).
5. Open a pull request against `main` with a screenshot. CI runs the same checks.

You do not need to write any code. Placing a prop across the city, adding collision, and wiring a landmark into the streaming system are done by maintainers after review.

## What you can contribute

| Kind | Examples | File goes to | How it reaches the game |
|---|---|---|---|
| `prop` | bench, bollard, kiosk, bus shelter part, street sign frame, playground set | `public/models/<id>.glb` | Instanced at real locations from open data (OSM, Overture, Seoul Open Data) by a bake script |
| `landmark` | a station building, a temple gate, a city hall, a bridge pylon | `public/models/heroes/<id>.glb` | Loaded lazily when the player comes near (`public/data/landmarks-meta.json`) |
| `zone` | a campus, a park, a market street, a plaza | `public/zones/<id>/<file>.glb` | Loaded when the player is inside its radius (`contributions/zones/<id>.json`) |
| `texture` | a pavement, roof tile or wall material | `public/textures/<id>.webp` | Used by shared materials; ask in an issue first |
| sign data | a shop name, a facade color, a local spot | `contributions/places/` or `contributions/buildings/` | No 3D file needed, see [CONTRIBUTING.md](../CONTRIBUTING.md) Track 1 and 2 |

<a id="spec"></a>

## Model spec

One web GLB also serves as the baseline for the PC prototypes. Keep the source and preserve the pivot and scale. See [optional PC detail packs](CLIENTS.md#models) for higher-detail versions and conversion checks.

- **Format**: binary glTF 2.0 (`.glb`), one file per asset. Blender: File > Export > glTF 2.0, format "glTF Binary", "+Y Up" on, "Apply Modifiers" on.
- **Units**: 1 unit = 1 meter. A bench is about 1.8 m long, a door 2.1 m tall, a floor about 3 m.
- **Axes**: +Y is up. In the world, +X points east and -Z points north. Model the front of a prop facing +Z; landmarks get their exact bearing from the `ry` value, so any facing is fine if you tell us which side is the front.
- **Origin**: props at the center of the base, on the ground (y = 0). Landmarks and zones at the point you give as `origin` [lon, lat], on the ground. A skirt below y = 0 that hides slopes is welcome (props down to -2 m, landmarks down to -20 m).
- **Materials**: plain metallic-roughness PBR. Vertex colors are encouraged, because they cost no texture bytes. Use as few materials as you can; every material in a mesh is one more draw call.
- **Night lights**: name a mesh or material with `glow` or `emissive` (for example `Night_Glow_Windows`) and give it an emissive color. The game turns it on after sunset.
- **Not supported**: Draco, Meshopt and KTX2/Basis compression (the game ships without those decoders to keep the download small), animations, skins, lights and cameras. Clearcoat, sheen, transmission, specular and similar material extensions are stripped from the game loader, so their look will not show.
- **Supported extensions**: `KHR_mesh_quantization`, `KHR_texture_transform`, `KHR_materials_emissive_strength`, `EXT_texture_webp`.
- **Names**: lowercase kebab-case ASCII for the id and file names (`gwangjang-market-gate.glb`). No brand, shop or product names anywhere in the file, including node, mesh and material names.

<a id="budgets"></a>

## Budgets

The validator enforces these numbers for files listed in a manifest.

| Kind | File size | Triangles | Draw calls | Embedded images | Max texture | Max extent |
|---|---|---|---|---|---|---|
| prop | 256 KB | 5,000 | 3 | 2 | 512 px | 30 m |
| landmark | 1536 KB | 60,000 | 8 | 4 | 1024 px | 600 m |
| zone | 1536 KB | 120,000 | 24 | 6 | 1024 px | 2,500 m |
| texture | 256 KB | | | | 1024 px | |

Why so tight: the whole first screen, including 3 x 3 map chunks, must stay under 8 MB on desktop and 6 MB on mobile, and the scene under 220 draw calls (120 on mobile). Props are drawn thousands of times, so 1,000 triangles on a bench is a lot. Texture sizes must be powers of two (256, 512, 1024).

### Shared textures (free downloads)

Reuse an atlas the game already loads and your model costs no texture bytes at all:

- `public/models/heroes/tex/palace-atlas.jpg`, `palace-giwa.jpg`, `hanyang-wall-stone.jpg`, `church-atlas.jpg`: reference them from a landmark GLB as an external image with uri `tex/<name>.jpg`. The game loads each one once and shares it on the GPU. `node scripts/palaces/share-textures.mjs` converts embedded copies to these references.
- `public/models/arch/atlas.png`: the building window atlas (4 x 4 cells, layout in `public/models/arch/atlas.json`).
- `public/textures/*.webp`: CC0 PBR maps from Poly Haven used by the shared materials (list in [ASSETS.md](ASSETS.md)).

### Level of detail

The world uses three tiers: Near (0 to 900 m, full detail and collision), Mid (900 to 2,400 m, light shells) and Far (beyond 2,400 m, a merged skyline). You only ship the detailed model. Props are drawn only in the Near tier. A tall landmark gets a far silhouette made from a few boxes (`farShapes`) that maintainers derive from your model; if you want to help, list 1 to 4 boxes in `notes`.

### Making it smaller

```bash
npx gltf-transform inspect my-model.glb          # triangles, textures, extensions
npx gltf-transform weld my-model.glb out.glb      # merge duplicate vertices
npx gltf-transform resize out.glb out.glb --width 512 --height 512
npx gltf-transform quantize out.glb out.glb       # KHR_mesh_quantization, supported
```

Do not run `draco` or `meshopt` on files for the game. Blender's Decimate modifier and joining objects that share a material are the biggest wins.

<a id="license"></a>

## Licenses and what is not allowed

Accepted:

- **Your own work**, released as `CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0` or `MIT`. Set `"ownWork": true` (and `attribution` for `CC-BY-4.0` or `CC-BY-SA-4.0`). KO-OP's own procedural 3D models use `CC-BY-SA-4.0` with attribution `KO-OP (yj-yu/koreaworld-rpg)`.
- **Someone else's CC0 or CC BY 4.0 asset** (Poly Haven, ambientCG, Kenney, Quaternius, a CC0 Sketchfab model and so on). Give the exact item URL in `sourceUrl`, and for CC BY the credit line in `attribution`.

Not accepted:

- NonCommercial (NC) or NoDerivatives (ND) licenses, "free for personal use", store licenses (TurboSquid, CGTrader, Unity Asset Store, Fab and similar standard licenses), ripped game assets, and anything without a clear license.
- **Brands**: logos, trademarks, shop signage designs, chain store color schemes or trade dress, vehicle maker emblems, product packaging, mascots and characters. Use generic shapes and plain colors. Shop names appear in the game only as plain text from public data.
- **Copied designs**: other people's 3D models of a real place (Google Earth, map providers, game rips), traced photos or textures taken from Kakao Map, Naver Map, Google Street View or S-Map (those are for eye comparison only), and detailed replicas of copyrighted public art or sculptures. A building you model yourself from public data and your own photos is fine; label guessed dimensions as estimates in `notes`.
- **People and private places**: faces of real people, readable license plates, private homes identified by address, phone numbers and emails.
- **AI generated** meshes or textures: allowed only if the tool's terms let you release the output under the license you chose and the result does not copy a brand or a protected design. Say so with `"aiAssisted": true`.

By opening a pull request you confirm you have the right to release the files under the stated license.

<a id="manifest"></a>

## Manifest

One JSON file per asset in `contributions/assets/<id>.json`, where `<id>` equals the file name:

```json
{
  "id": "seoul-bus-stop-bench",
  "kind": "prop",
  "name": "Bus stop bench, metal slats",
  "files": ["models/seoul-bus-stop-bench.glb"],
  "license": "CC-BY-SA-4.0",
  "attribution": "your-github-id",
  "author": "your-github-id",
  "ownWork": true,
  "noBrands": true,
  "aiAssisted": false,
  "notes": "Modeled from my own photos at several Seoul bus stops. Length 1.8 m measured, other sizes estimated."
}
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | lowercase kebab-case, same as the file name |
| `kind` | yes | `prop`, `landmark`, `zone` or `texture` |
| `files` | yes | paths under `public/`, in the folder for that kind |
| `license` | yes | `CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0` or `MIT` |
| `author` | yes | your name or GitHub id, shown in credits |
| `ownWork` or `sourceUrl` | one of them | `true` if you made it, otherwise the https URL of the exact CC0/CC BY item |
| `attribution` | for CC BY / CC BY-SA | the credit line the license asks for |
| `noBrands` | yes | must be `true`: no logos, trademarks, trade dress or copied designs |
| `origin` | landmark, zone | `[lon, lat]` of the model origin in WGS84 |
| `name`, `notes`, `aiAssisted` | no | display name, sources and estimates, AI disclosure |

Zones also need the existing `contributions/zones/<id>.json` entry ([CONTRIBUTING.md](../CONTRIBUTING.md) Track 3) so the game knows when to load them.

## Check it

```bash
npm run assets:check                                     # every manifest in contributions/assets
npm run assets:check -- --file path/to/draft.glb --kind prop   # one draft file, no manifest needed
node tests/validate-assets.mjs                           # validator self test
```

The check measures triangles, draw calls, bounding box, base height, origin, textures and extensions, and checks license fields and brand words. It runs in CI on every pull request, together with `npm run contrib:check` and `npm run perf:quick`.

<a id="preview"></a>

## Preview it

```bash
npm install
npm run dev
```

- **Model viewer**: open http://localhost:5199/contribute/index.html (or the [hosted page](https://yj-yu.github.io/koreaworld-rpg/contribute/)) and drop your file. It shows the model on a 1 m grid next to a 1.75 m person, with day and night lighting, and live numbers against the budget for the kind you pick. It is a separate page; the game never loads it.
- **In the game**: zones appear as soon as their `contributions/zones/<id>.json` exists and you run `npm run contrib:build`; walk there or search with `/`. For landmarks and props, the viewer is enough for review; maintainers place them.
- Screenshot the page in day and night mode and attach both to the pull request.

## Where assets land and what happens after you open a PR

1. CI validates the files (this guide), the contribution data, and the bundle budgets. Nothing in this flow adds JavaScript to the game, so the code bundle size does not change.
2. A maintainer reviews the look against the real place and the license, then wires the asset in: a bake slot for props placed from open data, an entry in `public/data/landmarks-meta.json` with bearing, collision boxes and far silhouette for landmarks, or the zone entry.
3. The pull request is merged into `main`, and GitHub Pages deploys it within minutes. Credits go to `docs/ASSETS.md` and the in-game credits.

Assets load only when the player is near, and props share one draw call per kind through instancing, so a well made asset costs nothing until someone walks up to it.

**About the asset sync branch**: the maintainers run an automated local art loop that pushes to `art/local-assets`; a workflow merges each push into `main`. Do not push to that branch or base your work on it. Open pull requests against `main`. If the loop changes a file you also changed, rebase on `main` and keep both sides. Some GLBs are generated by scripts in `scripts/blender/`; for those, change the generator instead of the GLB, or the next run will overwrite your edit.

## Review checklist

- [ ] Meters, +Y up, base on y = 0, origin at the base center (or at `origin` for landmarks and zones)
- [ ] Within budget, `npm run assets:check` passes
- [ ] Few materials, shared atlas where possible, power of two textures
- [ ] License is CC0-1.0, CC-BY-4.0, CC-BY-SA-4.0 or MIT; source and attribution filled in
- [ ] No logos, brand names, trade dress, copied models, traced map imagery, faces or plates
- [ ] Day and night screenshots attached

Questions are welcome in an **Asset proposal** issue.

---

<a id="한국어"></a>

# 에셋 기여 안내 (3D 모델, 텍스처, 간판 데이터)

KO-OP은 웹 브라우저에서 돌아가는 대한민국 오픈 디지털 트윈입니다. 추가한 모델은 휴대폰과 노트북으로 스트리밍되므로 작아야 하고, 출처가 분명해야 하며, 상표가 없어야 합니다. 위 영어 본문이 기준이고, 아래는 같은 내용을 줄여 옮긴 것입니다.

## 가장 쉬운 방법: 업로드 페이지

https://yj-yu.github.io/koreaworld-rpg/contribute/ 에 모델(GLB, glTF, OBJ와 MTL, FBX)을 끌어다 놓고 페이지의 네 단계를 따르면 됩니다. GitHub 계정만 있으면 되고 git은 필요 없습니다.

## 다섯 단계 (git 사용)

1. [에셋 위시리스트](https://github.com/yj-yu/koreaworld-rpg/issues?q=is%3Aissue+is%3Aopen+label%3Aasset)에서 고르거나 **Asset proposal** 이슈를 먼저 엽니다.
2. 미터 단위, 바닥이 y = 0, 원점은 바닥 가운데로 모델링하고 [예산](#budgets) 안에 맞춥니다.
3. 게임이 읽는 폴더에 파일을 두고 `contributions/assets/<id>.json` 매니페스트 하나를 추가합니다.
4. `npm run assets:check`로 검사하고 미리보기 페이지에서 확인합니다.
5. 스크린샷과 함께 `main` 대상 PR을 엽니다. CI가 같은 검사를 돌립니다.

코드를 쓸 필요는 없습니다. 도시 전역 배치, 충돌, 스트리밍 연결은 리뷰 후 관리자가 합니다.

## 종류와 위치

- `prop` (벤치, 볼라드, 키오스크, 놀이기구 등): `public/models/<id>.glb`. 공공 데이터(OSM, Overture, 서울 열린데이터광장)의 실제 위치에 인스턴스로 굽습니다.
- `landmark` (역사, 사찰 문, 시청, 교량 주탑 등): `public/models/heroes/<id>.glb`. 가까이 가면 지연 로드합니다.
- `zone` (캠퍼스, 공원, 시장 거리, 광장): `public/zones/<id>/<파일>.glb`와 `contributions/zones/<id>.json`.
- `texture`: `public/textures/<id>.webp`. 먼저 이슈로 상의해 주세요.
- 간판, 외벽색, 명소 데이터: 3D 파일 없이 `contributions/places/`, `contributions/buildings/` JSON 하나로 기여합니다 ([CONTRIBUTING.md](../CONTRIBUTING.md) Track 1, 2).

## 모델 규격

웹 GLB 하나가 PC 검증판의 기본 모델로도 쓰입니다. 원본을 보관하고 원점과 축척을 유지해 주세요. [선택형 PC 모델](CLIENTS.md#models)에 고디테일 버전과 변환 검사 방법이 있습니다.

- glTF 2.0 바이너리(`.glb`), 1 단위 = 1 m, +Y 위쪽, 세계에서 +X 동쪽, -Z 북쪽.
- 소품 원점은 바닥 가운데(y = 0). 랜드마크와 구역은 `origin` [경도, 위도] 지점. 경사를 가리는 아래쪽 스커트는 괜찮습니다(소품 -2 m, 랜드마크 -20 m까지).
- 기본 PBR 재질, 정점색 권장, 재질 수 최소화. 야간 조명은 메시나 재질 이름에 `glow` 또는 `emissive`를 넣고 발광색을 줍니다.
- Draco, Meshopt, KTX2 압축, 애니메이션, 스킨, 조명, 카메라는 지원하지 않습니다. `KHR_mesh_quantization`, `KHR_texture_transform`, `KHR_materials_emissive_strength`, `EXT_texture_webp`는 지원합니다.
- id와 파일 이름은 소문자 kebab-case. 노드, 메시, 재질 이름에도 상표나 상호를 넣지 않습니다.

## 예산

| 종류 | 파일 | 삼각형 | 드로우콜 | 내장 이미지 | 텍스처 | 최대 크기 |
|---|---|---|---|---|---|---|
| 소품 | 256 KB | 5,000 | 3 | 2 | 512 px | 30 m |
| 랜드마크 | 1536 KB | 60,000 | 8 | 4 | 1024 px | 600 m |
| 구역 | 1536 KB | 120,000 | 24 | 6 | 1024 px | 2,500 m |
| 텍스처 | 256 KB | | | | 1024 px | |

첫 화면 전송량 8 MB(모바일 6 MB), 장면 드로우콜 220(모바일 120) 상한을 지키기 위한 숫자입니다. 텍스처는 2의 거듭제곱 크기여야 합니다. 이미 받는 공유 아틀라스(`public/models/heroes/tex/*.jpg`를 uri `tex/<이름>.jpg`로 참조, `public/models/arch/atlas.png`, `public/textures/*.webp`)를 쓰면 텍스처 전송량이 0입니다. LOD는 Near(0~900 m) 하나만 만들면 되고, 원거리 실루엣은 관리자가 상자 몇 개로 만듭니다.

## 라이선스와 금지 사항

- 허용: 직접 만든 작업(`CC0-1.0`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `MIT` 중 선택, `"ownWork": true`, `CC-BY-4.0`과 `CC-BY-SA-4.0`은 `attribution` 필수; KO-OP 자체 제작 3D 모델은 `CC-BY-SA-4.0`, 표기 `KO-OP (yj-yu/koreaworld-rpg)` 사용), 또는 남의 CC0, CC BY 4.0 에셋(정확한 항목 주소를 `sourceUrl`에, CC BY는 `attribution`에 표기).
- 불가: NC, ND 라이선스, 개인용 무료, 상용 스토어 표준 라이선스, 게임 추출 에셋, 라이선스 불명.
- 상표 금지: 로고, 상표, 간판 디자인, 체인점 색 배합과 외관, 자동차 엠블럼, 포장, 캐릭터. 상호는 공공 데이터의 평범한 글자로만 게임에 나옵니다.
- 디자인 복제 금지: 남이 만든 실제 장소 3D 모델(구글 어스, 지도 서비스, 게임 추출), 카카오맵, 네이버 지도, 구글 스트리트뷰, S-Map 사진을 따라 그리거나 텍스처로 쓰기(눈 대조 참조만 허용), 저작권 있는 공공 조형물의 정밀 복제. 공공 데이터와 직접 찍은 사진으로 만든 건물은 괜찮고, 추정 치수는 `notes`에 추정이라고 적습니다.
- 실존 인물 얼굴, 읽히는 번호판, 주소로 특정되는 개인 주택, 전화번호와 이메일 금지.
- AI 생성물은 도구 약관상 선택한 라이선스로 공개할 수 있고 상표나 보호 디자인을 베끼지 않은 경우에만 허용하며 `"aiAssisted": true`로 밝힙니다.

## 매니페스트, 검사, 미리보기

- 매니페스트 예시와 필드 설명은 위 영어 [Manifest](#manifest) 절을 따릅니다. `noBrands: true`는 필수입니다.
- 검사: `npm run assets:check`, 초안 하나는 `npm run assets:check -- --file 경로.glb --kind prop`.
- 미리보기와 업로드: https://yj-yu.github.io/koreaworld-rpg/contribute/ (로컬은 `npm run dev` 후 `/contribute/index.html`)에 파일을 끌어다 놓습니다. GLB, OBJ, FBX를 GLB로 바꾸고 단위, 축, 원점을 맞추며, 1 m 격자와 사람 실루엣, 낮과 밤 조명, 예산 대비 수치를 보여 줍니다. 마지막에 zip을 받고 미리 채워진 GitHub 이슈에 끌어다 놓으면 봇이 검사해 리뷰 브랜치를 만듭니다. git을 몰라도 됩니다.

## PR 이후

CI 검사, 관리자 리뷰(실제 장소와 라이선스 대조), 배치 연결(소품 bake 슬롯, `public/data/landmarks-meta.json` 항목, 구역 항목), `main` 병합, GitHub Pages 배포 순서입니다. 게임 JS 번들은 늘지 않고, 에셋은 플레이어가 가까이 갈 때만 받습니다.

관리자의 로컬 아트 루프가 `art/local-assets` 브랜치에 푸시하고 워크플로가 `main`에 자동 병합합니다. 이 브랜치에 푸시하거나 이 브랜치를 기반으로 작업하지 말고 `main` 대상으로 PR을 여세요. 같은 파일이 바뀌었다면 `main`에 리베이스합니다. `scripts/blender/`가 만드는 GLB는 생성 스크립트를 고쳐야 다음 생성 때 덮어써지지 않습니다.
