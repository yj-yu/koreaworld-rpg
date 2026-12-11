# Five-story Stone Pagoda in Jukjang-ri, Gumi

## Selection

The worktree was clean at `dd622559`, following Chungju Tappyeong-ri. Both tier-two candidates, Jecheon Hanbyeongnu and Namwon Gwanghallu, already had committed hero GLBs and manifests. The hero, manifest, generator and placement inventories, tracked asset branches and live main showed no Gumi Jukjang-ri counterpart. Wishlist #63 had no assignees or comments, Korean and English issue searches found no Jukjang-ri assignment, and the open regional PR covers Busan Beomeosa. Cheomseongdae has a separate branch. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and bearing

The designation locates the standing pagoda at 90 Jukjang 2-gil, Seonsan-eup, Gumi. The 2015 view shows the niche from the courtyard with the neighboring hall behind the pagoda. The designation map gives a provisional WGS84 locator of `[128.281699693, 36.248557992]` in longitude-latitude order. Local +Z faces the niche that the Academy identifies as the south face. Its exact azimuth, the footing center, grade and approach clearance still need a georeferenced plan or survey. The GLB is unplaced. Its scope is the pagoda from footing to surviving crown block. [Designation and map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1113701300000) [KHS south-facing oblique, 2015](https://www.heritage.go.kr/unisearch/images/national_treasure/thumb/2021070710384302.JPG) [Academy entry](https://encykorea.aks.ac.kr/Article/E0028756)

## Dimensions and construction

- The KHS size fields give depth 7070 and height 10720 without visible unit labels. The model interprets them as millimeters, giving 7.07 m depth and 10.72 m height. KHS prose and the Academy report about 10 m. The dimensional datum for that difference is unresolved. The model uses 7.07 m for both plan axes based on the square form. [KHS dimensions and description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1113701300000&ctptUid=13898859666454200065) [Academy description](https://encykorea.aks.ac.kr/Article/E0028756)
- The Academy records a two-tier pedestal, five roofs with stepped upper and lower surfaces, a first-story south niche and a surviving crown base. The first roof has six underside steps and seven upper steps. The higher roofs have three to five underside steps and five to six upper steps. Their specific counts in the model are estimates within those ranges. [Academy construction account](https://encykorea.aks.ac.kr/Article/E0028756)
- Individual course heights, eave spans (about 4.84 m at the first roof to 2.58 m at the fifth), niche depth, joints and gneiss tones are visual estimates. Masonry joints are simplified. The squared niche omits the carved surround, hinge sockets and wear. The roof omits engraved drainage grooves. The photographs informed original Blender geometry and procedural color.

## Verification

- The [approach render](gumi-jukjangri-pagoda-approach.jpg) shows the wide two-tier base, tall first story, five tapering roofs and compact crown block in a south-facing oblique. It matches the main profile of the 2015 view. The render has more regular masonry, and its higher camera exposes more of the roof tops than the photograph. [KHS courtyard photograph, 2015](https://www.heritage.go.kr/unisearch/images/national_treasure/thumb/2021070710384302.JPG)
- The [close oblique](gumi-jukjangri-pagoda-niche-and-roof.jpg) shows the empty niche, first-roof soffit and upper terraces. Blender ray casts on the reimported GLB verified six distinct underside tread heights and seven distinct upper tread heights on the first roof. Three additional rays verified a 0.612 m modeled recess relative to the adjacent south face, with a solid north face. The Academy's archival view corroborates the south niche and stepped soffit. [Academy archival photograph](https://devin.aks.ac.kr/image/473afa3f-1a90-4fa7-9e01-92b79c3ef632?preset=orig)
- Blender 5.3 Cycles rendered the reimported GLB. The focused asset check passed with zero warnings at 104,720 bytes, 1,660 triangles, one draw call and zero textures. Bounds are 7.07 x 10.72 x 7.07 m with a centered base at Y=0.

## Next regional revision

Queue the Buseoksa Stone Lantern in Yeongju. The Academy documents two arched panels per face on the square base stone, and the existing audit identifies their omission. Compare the Academy's base photographs with a close model oblique to establish the contour and position. Check two panels on each of the four faces and recheck the full courtyard silhouette. Preserve the existing 2.97 m height, 260,076-byte and 3,692-triangle budget, one draw call and unplaced status. [Yeongju baseline](yeongju-buseoksa-stone-lantern.md) [Academy account and base photographs](https://encykorea.aks.ac.kr/Article/E0024300)
