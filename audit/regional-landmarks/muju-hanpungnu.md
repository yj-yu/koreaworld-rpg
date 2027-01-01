# Hanpungnu Pavilion, Muju

## Selection and site

The worktree was clean at `2d475581`, following the Gunwi Jibosa revision. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu, checked in queue order, each already had a committed GLB and manifest. Local GLBs, manifests, generators, placement data and audits had no Hanpungnu match or Muju regional asset. The live main, regional, regional batch and local asset branch trees had no Muju asset paths. The wishlist had no comments or assignment to this pavilion, the issue search found no claim, and the open regional PR covers Busan Beomeosa. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

Muju County identifies the relocated pavilion as Treasure 2129 in Jinam Park. The Academy gives 326-5 Hanpungnu-ro, Muju-eup, and KHS records the 1971 relocation and 2022-2023 column and base repairs. The KHS map locator supplies provisional WGS84 **[127.662294, 36.003940]**, in longitude/latitude order. The 2021 designation photo and the digital gallery show the pavilion on the park pad. Local +Z faces the 2021 designation-photo approach. Both long faces carry a plaque. The asset uses meters, +Y up and a centered ground origin at Y=0. Precise pad center, grade and absolute bearing await a georeferenced footprint or survey. The asset remains unplaced. [Muju County site](https://tour.muju.go.kr/tour/selectTourCntntsDetail.do?ctgryNo=31&key=507&pageIndex=1&searchCnd=all&searchKrwd=&sortTy=&tourNo=1460) [KHS designation and map locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123521290000) [Academy site record](https://encykorea.aks.ac.kr/Article/E0019258)

## Evidence and dimensions

| Feature | Published or observed evidence | Blender interpretation |
| --- | --- | --- |
| Scale | KHS lists a designated area of 155 m². The reviewed records did not give measured building spans or height. | Estimated 13.70 x 7.60 x 9.97 m envelope in X/Y/Z, 9.10 x 6.10 m outer post grid and 2.34 m deck height. |
| Lower and upper bays | The Academy specifies three-by-four bays below and three-by-two above. The KHS side photos show five lower post positions and three upper positions along each short side. The rear photo shows the narrow wooden stair inside the footprint. | Timber posts on square stone feet, an open undercroft, shorter upper post rows, and an offset internal stair rising through a deck opening. The unseen interior posts, joints and stair section are approximate. |
| Roof and brackets | KHS identifies double eaves, two-tier projecting column brackets and a five-purlin hip-and-gable roof. The straight long elevation shows the depressed ridge center and raised corners. Side photos show red gable boards above the lower hip. | Curved tile strips, side gables, raised corners, a shallow sag along the main ridge, and paired rising arms at exterior posts. Tile and bracket profiles and visible framing are simplified. |
| Deck rail | Both long elevations and side photos show an open handrail above low green infill with repeated horizontal openings. | Open timber rail above low green panels with pierced lozenges. Opening size and spacing, colors and painted ornament are approximate. Plaque lettering is omitted. |

The 2021 date comes from the designation photo metadata. The dates on gallery elevations 2 through 5 are July 2025 file metadata. Photographs served as visual references for original Blender geometry. [KHS digital gallery and construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123521290000&ctptUid=13898859704420503299) [2021 designation photo](https://www.heritage.go.kr/unisearch/images/treasure/2021062409395000.jpg) [Official designation notice](https://www.eum.go.kr/web/gs/gv/gvGosiDet.jsp?mobile_yn=&seq=519347)

## Blender verification

- [Long-face approach](muju-hanpungnu-approach.jpg) compares the raised deck, open lower story, centered ridge and lifted corners with the KHS long elevations. The camera approximates the approach. Downward rays on the reimported GLB verify the center ridge height and a 0.17-0.27 m rise near the end relative to the center.
- [Side oblique](muju-hanpungnu-side-oblique.jpg) shows the lower hip, upper gable and extra lower post positions. Horizontal rays verify four posts along the upper front, three on the upper side and five on the lower side, plus a clear line through the center of the undercroft.
- [Rail and bracket detail](muju-hanpungnu-rail-and-brackets.jpg) shows the stacked projecting arms and openings beneath the handrail. Rays verify two different bracket projections and pass through a rail opening while striking the solid panel immediately above it.

The focused check passed with 1,323,128 bytes, 25,380 triangles, one draw call, zero images and zero warnings. To reproduce the export and Blender checks, run `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_muju_hanpungnu.py -- --review` with repository npm dependencies installed.

## Next regional revision

Carry forward the Three-story Stone Pagoda of Naesosa Temple in Buan from the Gunwi handoff. The baseline uses a continuous 12 mm drip groove and generalized edge loss. Compare the 2024 courtyard, rear and side photos with the NRICH roof sections and the Academy account to determine where the groove survives before revising the profile. Verify the courtyard silhouette and revised soffits from a low oblique. Keep the 3.46 m height, 1.43 m lower pedestal span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Buan baseline](buan-naesosa-pagoda.md) [Gunwi handoff](gunwi-jibosa-pagoda.md#next-regional-revision-after-gunwi) [Academy account](https://encykorea.aks.ac.kr/Article/E0012490) [NRICH survey](https://portal.nrich.go.kr/kor/originalUsrView.do?info_idx=241&menuIdx=1046) [2024 courtyard views](https://dapsa.kr/blog/?p=127000)
