# Three-story Stone Pagoda of Jibosa Temple, Gunwi

## Selection and site

The worktree was clean at `41bda977`, whose last asset change was in Sokcho. Jecheon Hanbyeongnu and Namwon Gwanghallu, in queue order, each already had a committed GLB and manifest. The GLB, manifest and regional audit inventories had no Jibosa entry or Gunwi County asset. The wishlist had no claims in its comments, the open regional PR covered Busan Beomeosa, and Cheomseongdae had a separate branch. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Korea Heritage Service record identifies Treasure 682 at Jibosa, 233 Sanggok-gil, Gunwi County, Daegu. Its map control gives WGS84 [128.601954562692, 36.2576913064738], rounded for the manifest. The 2015 front photo shows the standing pagoda within its fenced terrace at the temple. The centered footing is the geometry origin at Y=0. Local +Z denotes the nominal front for review, and the exported GLB is Y-up. True azimuth, precise footing center and terrace grade await a georeferenced site plan or orthophoto. The asset remains unplaced. [KHS designation, site locator and front photo listing](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?VdkVgwKey=12,06820000,22)

## Dimensions and construction evidence

| Feature | Published evidence | Model |
| --- | --- | --- |
| Overall height | The Academy of Korean Studies gives 4.2 m. | 4.20 m from footing base to surviving crown tip. The publication gives no footing datum. |
| Pedestal | The 2015 front and the Academy rear oblique show two pedestal stages with a tall upper panel course, a heavy projecting cap and pilasters. | Footing width and depth are each estimated at 2.46 m. The upper panel course is estimated at 0.82 m high. Pedestal panel faces remain plain between pilasters. |
| Lotus support | The Academy describes a separate, square upturned-lotus bearing stone beneath the first body. Both views show a shallow projection below the first story and above the upper pedestal cap. | A separate 0.16 m high modeled stone with shallow lobes. The number and layout of lobes and their size are approximate. |
| Three roofs | The Academy describes high bodies, thick roofs and four underside steps on each roof. The front photo shows the tall first body, tapering roof spans and short crown. | Eave spans are estimated at 1.28, 1.09 and 0.90 m. Four flat treads per roof sit below a slightly lifted rim. Only the first body has false-door frames, one on each face. The square crown support and low bowl are simplified. |

The photographs served as visual references for original Blender geometry. Pedestal figures, stone joints, major first-roof damage and precise weathering remain simplified or omitted. [2015 KHS front photo](https://www.heritage.go.kr/unisearch/images/treasure/thumb/2021040610162001.jpg) [Academy construction account and rear oblique, captured before 1987](https://encykorea.aks.ac.kr/Article/E0054212)

## Blender verification

- [Front approach](gunwi-jibosa-pagoda-approach.jpg) reproduces the broad low footing, tall upper pedestal, first-story body taller than the upper bodies, three receding eaves and compact surviving crown in the 2015 view. The camera approximates the view direction.
- [Rear-oblique detail](gunwi-jibosa-pagoda-lotus-and-soffit.jpg) shows the separately projecting lotus stone, the shallow door frames on adjacent faces and the stepped underside. Upward rays through a face midpoint on each reimported roof hit four distinct tread levels. Heights in meters from bottom to top were 2.6900, 2.7204, 2.7509, 2.7813 on the first roof, 3.2300, 3.2594, 3.2888, 3.3182 on the second and 3.7500, 3.7773, 3.8046, 3.8319 on the third.

The focused asset check passed with zero warnings. The export has 4,724 triangles, one draw call, zero images and bounds of 2.46 x 4.20 x 2.46 m, with its base at Y=0.

## Next regional revision

Carry forward Gimje Geumsansa's five-story pagoda for the next revision, as queued after Sokcho. The Academy describes a two-piece first roof, while the current model uses a continuous stone. Locate the joint exits with the dated west and oblique views and the published roof detail before modeling the split. Recheck the silhouette and first-roof soffit, retaining the 7.20 m height, unplaced status and budget of 1,226,900 bytes, 18,620 triangles, one draw call and zero images. [Gimje audit and dated views](gimje-geumsansa-pagoda.md) [Academy construction account](https://encykorea.aks.ac.kr/Article/E0007810) [Published roof detail](https://www.kjah.org/upload/pdf/kjah-307-202009-002.pdf#page=9)
