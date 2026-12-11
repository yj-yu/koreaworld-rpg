# Mokpo Modern History Museum Hall 1

## Selection

The regional worktree started clean at `99a601f5`, after the Yangju Hoeamsa round. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu already had committed GLBs and manifests, in queue order. The hero, manifest, generator and placement inventories had no Mokpo museum asset. The live regional comparison had no matching files, the wishlist had no assignee or comments, and the open regional PR covered Busan Beomeosa. Gyeongju Cheomseongdae has its own worktree. [Asset wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and scale

The Korea Heritage Service identifies Historic Site 289, the 1900 former consulate on the slope of Yudalsan. Mokpo confirms the building at this site now houses Hall 1. The aerial photo connects the building's projecting porch to the axial stair and public road below. In OpenStreetMap way 1108915085 (version 4, 9 October 2026), the long north wall edge runs from [126.3819430, 34.7876060] to [126.3822362, 34.7876110]. The porch-shaped projection is on the south edge. Its direction is consistent with the aerial stair and approximately 181° true when estimated as the outward normal of that mapped wall. The main block center is provisionally **[126.382091, 34.787542]** (WGS84 longitude, latitude). The model uses meters, +Y up and local +Z toward the porch, with its origin at grade under the main block center. Confirm the footprint center, approach bearing and grade independently before placement. The forecourt, stair down to the street, retaining walls and interior are outside this building asset. [KHS record and views](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1333602890000&ctptUid=13898859676440300906) [Mokpo visitor record](https://visit.mokpo.go.kr/home/content/view?contIdx=L21043000027) [OpenStreetMap footprint](https://www.openstreetmap.org/way/1108915085)

| Feature | Source evidence | Model dimensions and interpretation |
| --- | --- | --- |
| Scale | Hangdo Mokpo, printed p. 389, reports a height of 13.65 m at construction and 597.68 m² gross floor area. | The 26.8 x 14.5 m wall rectangle comes from a local metric conversion of the mapped outline and an extrapolated wall line behind the porch. The historic height sets the 13.65 m chimney cap. The source leaves the original measurement endpoint and datum unspecified. |
| Silhouette | KHS aerial view 1 shows the long hipped main roof, two chimney pairs and central dormer. Side views 4 and 5 show the lower side roofs. | The 12.61 m main ridge, 9.30 m eave and chimney positions are estimates. The east service wing is included in simplified form. Small rear and west service hoods are omitted. |
| South facade | KHS views 1 and 2 show two storeys, two window axes on each side of the projecting bay, cream brick bands and arched openings. | Recessed glazing and arched reveals establish the openings. Brick joints, the twin-headed central sash and ornamental brickwork are simplified. |
| Porch | KHS views 2 and 6 show a low separate hipped canopy, blue-grey timber frieze, paired posts on masonry pedestals, lateral openings and stairs to the door. | The porch roof is about 5.76 x 5.18 m in plan. Pedestal heights, post sections, frieze battens and tread dimensions are estimated. Fine perforations and brackets are simplified. |

The KHS gallery labels the views but gives no capture dates. Images were used for visual comparison only. The historical dimensions are from the local history volume. [Hangdo Mokpo, history volume](https://dh.aks.ac.kr/~okehkim/data/paper/mokpo/history/mh-01-5.pdf#page=92)

## Verification

- The [south approach render](mokpo-modern-history-museum-south-approach.jpg) shows the long hipped roof descending toward the ends, four chimneys, central dormer and low porch against the two-storey main block. Compare it with the KHS aerial view. The camera is approximate.
- The [porch oblique render](mokpo-modern-history-museum-porch-oblique.jpg) shows paired timber supports seated on brick-and-stone blocks, open space beneath the lateral frieze and the recessed entrance. Compare it with the KHS front and porch-side views. The camera is approximate.
- Blender ray checks on the reimported GLB verified base and maximum height, the main ridge and descending hip, and that rays hitting a porch post stop well in front of rays through the post gap or center opening.
- The focused asset check passed at 839,624 bytes, 10,918 triangles, one draw call and zero textures or warnings. Bounds are 30.75 x 13.65 x 20.69 m (X/Y/Z). The asset is unplaced.

Rebuild and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_mokpo_modern_history_museum.py -- --review`.

## Next regional revision

Queue Buan Naesosa Three-story Stone Pagoda for the drip-groove corner review identified in the Yangju handoff. The Academy account establishes a drip groove under the roof stone, and the January 2024 underside and reverse photos establish which faces to compare. Check the Naesosa entries in the 2004 provincial pagoda survey and the 2007 study of roof-stone drip grooves for an underside drawing or close corner photo before revising the current continuous groove. Only a site-specific view or drawing can settle how the groove turns or terminates at the corners. Recheck the courtyard silhouette and the low soffit after any supported edit. Keep the 3.46 m height, 1.43 m lower-pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md#upper-roof-rim-revision) [January 2024 views](https://dapsa.kr/blog/?p=127000) [Academy construction account and bibliography](https://encykorea.aks.ac.kr/Article/E0012490)
