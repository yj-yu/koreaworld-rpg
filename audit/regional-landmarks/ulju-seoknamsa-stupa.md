# Stupa of Seoknamsa Temple, Ulju

## Selection and site

The worktree was clean at `34969bc4`, following the committed Seongnam Bongguksa hall. Both tier-two entries, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had a GLB, manifest and generator. The hero inventory includes assets elsewhere in Ulsan, including the Old Namchang Station in Ulju. Searches for Seoknamsa, Seongnamsa and 석남사 across the hero inventory, manifests, generators, audits, placement metadata and regional branch found no duplicate. The wishlist had no comments or assignees, and the open art PR covers Busan Beomeosa. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Treasure 369 stands on the wooded hillside behind Seoknamsa in Sangbuk-myeon, Ulju. The Korea Heritage Agency distinguishes it from the three-story pagodas elsewhere in the complex. The KHS WGS84 pin is **[129.032633318151, 35.6216999807517]** in lon/lat order. It is a provisional locator. The GLB origin is at the center of the ground stone, with Y up and Y=0 at its underside. The locked door face defines local +Z. Keep the model unplaced pending an independent check of the base center, locked face's true bearing and ground contact grade. The surrounding rail and terrain are outside the asset scope. [KHS locator and gallery](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1122603690000) [Korea Heritage Agency's Seoknamsa segment](https://uci.k-heritage.tv/resolver/I801:1605002-015-V00002)

## Dimensions and construction

| Feature | Public evidence | Model |
| --- | --- | --- |
| Height and silhouette | The Academy of Korean Studies and Korea Heritage Agency report **3.53 m**. The KHS oblique photograph shows the bulging drum, broad shallow eaves, and narrower canopy and pointed jewel stacked above the roof. | Uses the published height. The **1.35 m** plan envelope and component heights are estimates. |
| Roof | The Academy describes two square support tiers, square rafter ends, raised hips and grooves between hips. The oblique photo shows the eave edge and its repeating underside. | Eight hips and two support steps. Seven rafters are modeled on each facet as an estimated repeat count. Their profile, spacing, and the degree of hip lift are estimates. |
| Body | The Academy describes opposing false doors, with a lock on the front only, and guardians on the facets flanking that front. | Opposing recessed panels with a projecting front lock. Panel depth and proportions are estimates. The guardian carvings are omitted from this pass. |
| Pedestal and crown | The Academy describes a cloud band, drum panels, upturned lotus and surviving lotus, canopy and jewel in the finial. | Broad pedestal and finial profiles with simplified lotus and cloud bands. Lion relief, drum flowers and small corner ornaments are omitted. |

[KHS reference oblique, capture date unknown](https://www.heritage.go.kr/unisearch/images/treasure/thumb/1615548.jpg) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0028373)

## Blender verification

The [approach render](ulju-seoknamsa-stupa-approach.jpg) shows the tall body, shallow main eaves and narrower upper canopy from an illustrative oblique. The KHS photograph shows more irregular stone edges and finer carving. The [low door and eave render](ulju-seoknamsa-stupa-door-and-eaves.jpg) exposes the support steps, square rafters and recessed false door. The generator reimports the actual GLB and checks base and height, all eight outer hip vertices, door fields and jamb depth on both faces, front-only lock, and a rafter and adjacent gap on each roof facet. The photographs were used for visual comparison.

The focused validator passed with **517,996 bytes, 7,200 triangles, one draw call and zero textures**, with no warnings for this asset.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_ulju_seoknamsa_stupa.py -- --review`. Run `npm run assets:check -- --file public/models/heroes/ulju-seoknamsa-stupa.glb --kind landmark`.

## Next regional revision

Queue the **Naesosa Three-story Stone Pagoda in Buan**, carrying forward the Seongnam handoff. The Academy records a drip groove, and the current Buan model estimates a 12 mm recess. Use a measured section or low corner photograph that resolves depth and continuity before editing. If the evidence supports a change, compare matched courtyard and low-oblique renders and probe the channel against its flanking soffit. Preserve the unplaced status, 3.46 m height, 1.43 m pedestal width, and the existing ceiling of 442,820 bytes, 8,588 triangles, one draw call and zero textures. [Buan baseline and rim revision](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0012490) [January 2024 photographs](https://dapsa.kr/blog/?p=127000) [NRICH survey catalogue](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046)
