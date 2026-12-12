# Maehyangbi Stele of Heungsa-ri, Sacheon

The worktree was clean at `9b32cb04` and the latest asset commit covered Uijeongbu. The tier-two inventory already had committed GLBs and manifests for Jecheon Hanbyeongnu and Namwon Gwanghallu, in queue order. Sacheon had no matching hero, manifest, generator or placement. The main and regional art refs showed no Maehyangbi contribution. Wishlist #63 had no assignees or comments, and open issue searches for Maehyang, Heungsari and 흥사리 found no matching work. Open PR #73 covered Busan Beomeosa. Cheomseongdae has its own branch. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site, dimensions and model

The KHS designation lists Heungsa-ri san 48-2, Gonyang-myeon, and supplies the provisional WGS84 locator **[128.014946904611, 35.0865854697662]** in longitude-latitude order. The Academy's 2017 shelter and stone photographs show the standing monolith inside the open pavilion. The GLB covers the exposed stone alone. It uses meters, +Y up and a centered ground origin at Y=0. The inscribed face points toward local +Z. Exact footing center, grade and compass bearing still need independent confirmation before placement. [KHS designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123806140000) [Academy 2017 gallery](https://encykorea.aks.ac.kr/Article/E0026006)

| Evidence | Model interpretation |
| --- | --- |
| NRICH catalogs the stone at 1.60 m tall, 1.30 m wide and 1.20 m thick. KHS survey A-04 and A-06 show the exposed silhouette against a ground line, with height and front width nearly equal and the side span slightly larger. | The exposed envelope is estimated at 1.40 m wide, 1.39 m tall and 1.47 m deep from the survey views. The reason for the difference from the published catalog dimensions is unresolved. |
| A-04 and the 2017 front view show the crown rising to the viewer's right over a broad, uneven inscription face. A-06 and the obliques show a rear flank that widens toward grade. | The loft gives the crest a high right shoulder and the flank a broader base. The crown roll, face relief and footing contour are approximated. |
| The front and obliques show a long irregular fracture rising across the face and fading near the right shoulder. The Academy describes an inscription carved into the original uneven rock face. | The fracture is an integrated shallow groove. Its depth and the right-side spall are visual estimates. Individual inscription strokes, minor cracks and precise stone weathering are omitted. |

[NRICH dimensions](https://portal.nrich.go.kr/kor/ksmUsrView.do?ksm_idx=3495&menuIdx=584) [KHS survey A-04 front elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903001006427626806&type=T) [KHS survey A-06 side elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13903001006452626808&type=T)

## Blender verification

- The [front render](sacheon-heungsari-maehyangbi-front.jpg) shows the rising crown and the uneven fracture through the face. Blender rays verified that the right shoulder rises by more than 0.12 m relative to the sampled left shoulder and found at least 5 mm of relief across the groove at four points. The render simplifies the photographed chips and omits the lettering. [Academy 2017 front](https://devin.aks.ac.kr/image/f34ea03d-dee3-4e1d-b3cc-f30c4ed92617?preset=orig)
- The [right oblique render](sacheon-heungsari-maehyangbi-right-oblique.jpg) shows the retreat of the upper rear flank and the groove fading at the shoulder. The photographed side has sharper fractures and more irregular transitions. The render cameras approximate the reference approaches. [Academy 2017 right oblique](https://devin.aks.ac.kr/image/7c03d9ff-94e1-4e6a-913f-c63b66f10e33?preset=orig)

These views use the reimported GLB. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_sacheon_heungsari_maehyangbi.py -- --review`. The focused asset validator passed with 782,140 bytes, 32,536 triangles, one draw call, zero textures and zero warnings. The generator uses original Blender geometry and procedural vertex colors.

## Next regional revision

Carry forward the Yangju Hoeamsa Temple Site Sarira Pagoda upper pedestal review. The Academy describes eight guardian reliefs that the current model omits. Check which panels and relief profiles are visible in the Academy gallery and KHS low oblique before editing. Recheck the supported panels in a close render and preserve the globe, hips and finial in the full approach. Keep the 6.00 m modeled height, 430,648-byte and 10,188-triangle ceilings, one draw call, zero textures and unplaced status. [Yangju baseline](yangju-hoeamsa-sarira-pagoda.md) [Academy construction record](https://encykorea.aks.ac.kr/Article/E0065531) [KHS low view](https://www.heritage.go.kr/unisearch/images/treasure/2021062409430400.jpg)
