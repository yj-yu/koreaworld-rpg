# Three-story Stone Pagoda of Cheonggoksa Temple, Jinju

## Selection

The regional worktree was clean at `d1583e3e`. The preceding asset round covered Former Impi Station in Gunsan. Both tier-two entries, Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, already had tracked GLBs, generators, manifests and audit records. The hero directory, manifests, generators, audits, placement registry and tracked art branch trees yielded no Jinju Cheonggoksa counterpart. The wishlist had no assignees or comments, English and Korean issue and PR searches yielded no matching work, and the open regional PR covered Busan Beomeosa. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and orientation

The Korea Heritage Service (KHS) designation lists 138 Wolasan-ro 1440beon-gil, Geumsan-myeon, Jinju. Its locator gives `[128.18168349, 35.19029146]` in WGS84 longitude-latitude order. The Academy of Korean Studies locates the structure to the left of Daeungjeon. Its courtyard views show the pagoda between the hall and the retaining wall, with the low boundary wall visible from the other approach. The model covers the standing stonework. The export uses meters, +Y up and a centered Y=0 base. Local +Z faces the modeled capstone chip for review. Exact footing center, grade and true face azimuth remain unverified, so the asset is unplaced. [KHS designation and locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113800050000) [Academy site and photographs](https://encykorea.aks.ac.kr/Article/E0056264)

## Geometry evidence

| Published evidence | Model estimates |
| --- | --- |
| The Academy reports a height of 2.50 m and a three-story granite pagoda on a two-tier pedestal. | The footing span of 1.53 m, eave spans of 0.86, 0.78 and 0.70 m, and individual tier elevations were estimated from the obliques. |
| The Academy describes corner pilasters and a center pilaster on the upper pedestal, corner pilasters on the body stones, a damaged capstone and surviving crown pieces. | Pilaster relief, the position and depth of the localized capstone recession and the stacked crown profiles are simplified. Weathering uses procedural vertex colors. |
| The Academy describes four stepped supports beneath each roof. The HeritageWiki interpretation counts three. The Academy's low crown photograph shows shallow stacked bands. | Four courses follow the Academy's construction description. Individual tread depths and corner lift are approximate. Close inspection would help reconcile whether the counts use the same convention. |

[Academy dimensions and construction](https://encykorea.aks.ac.kr/Article/E0056264) [HeritageWiki interpretation](https://dh.aks.ac.kr/~heritage/wiki/index.php/진주_청곡사_삼층석탑)

## Blender verification

- The [courtyard render](jinju-cheonggoksa-pagoda-courtyard.jpg) was compared with the Academy's courtyard obliques and KHS's designation photo. The broad two-tier base, tall first body, three narrowing roofs with lifted corners and compact crown are visible. The relief and capstone chip are recognizable, with more regular edges and lighter weathering than the photographs. [Academy oblique, media 562de8c1](https://devin.aks.ac.kr/image/562de8c1-d23b-4dce-871f-624fdbe79f2c?preset=orig) [KHS designation photo](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641336.jpg)
- The [low oblique render](jinju-cheonggoksa-pagoda-soffits-crown.jpg) shows the shallow stepped undersides, square crown plinth and rounded stacked pieces. Ray casts on the reimported GLB verified 48 soffit samples, 12 eave extents and the chipped capstone edge. The photo capture dates are unlisted and the render cameras are approximate. [Academy crown detail, media b51dc9f3](https://devin.aks.ac.kr/image/b51dc9f3-551d-4bd4-9af3-2168bda99498?preset=orig)

The focused check passed with 417,616 bytes, 7,248 triangles, one draw call, zero textures and zero warnings. The GLB bounds are 1.53 x 2.50 x 1.53 m with a Y=0 base. The generator reproduces the export and both views with `blender -b --python-exit-code 1 --python scripts/blender/gen_hero_jinju_cheonggoksa_pagoda.py -- --review`.

## Next regional revision

Carry forward the Geochang Galgye-ri pagoda review from the Gunsan round. The construction account describes two steps in the seat above the roof stones, while the current generator uses one ledge. The KHS southeast photo shows the body-to-roof junctions, but the low angle hides parts of the top seats. Compare the roadside view and archive coverage to establish which tiers support a second step. Verify any supported revision against a low oblique and the full three-roof silhouette. Keep Geochang unplaced and within its current 582,508-byte, 11,640-triangle, one-draw-call envelope. [Gunsan handoff](gunsan-old-impi-station.md#next-revision) [Geochang audit](geochang-galgye-pagoda.md) [KHS southeast archive detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984802892522157543&type=T) [Roadside construction account](https://12977705.tistory.com/8728111)
