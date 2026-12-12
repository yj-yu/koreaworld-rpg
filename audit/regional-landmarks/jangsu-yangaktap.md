# Yangaktap Pagoda, Jangsu

## Inventory and relocated site

The worktree was clean at `6aef3de0` after the Yongin Eobi-ri round. Both tier-two candidates already have committed GLBs, manifests and audit records. This round adds the first dedicated Jangsu County hero asset found in the inventory. The local and tracked art branch inventories, open asset wishlist and open regional PR showed no duplicate or competing assignment for Yangaktap. [Wishlist #63](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Busan Beomeosa PR #73](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The pagoda now stands beside Yongyeonjeong, below Yangak Dam. The Jangsu Cultural Center's photo shows the fenced enclosure next to the pavilion. The Korea Heritage Service locator is longitude 127.642359763356, latitude 35.8037094122014 (WGS84). The pin is provisional for the foundation center. The model's +Z side corresponds to the face used for the approach render. Its true bearing and the local grade remain unverified, so the asset is unplaced. The enclosure, pavilion and terrain are outside this reconstruction. [County site description](https://www.jangsu.go.kr/town/index.jangsu?menuCd=DOM_000001307004000000) [Official map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113500210000) [Cultural Center site photograph](https://jangsuculture.or.kr/jangsu/heritages/04/)

## Dimensions and construction evidence

- **Published height.** The Academy of Korean Studies reports approximately 2 m and identifies the material as granite. Its construction description records inverted compound roof and body stones and a rounded crown above the last surviving roof. [Academy entry and front photograph](https://encykorea.aks.ac.kr/Article/E0048603)
- **Visual estimates.** The export measures 0.79 × 2.00 × 0.79 m (X, Y, Z). The first body is approximately 0.60 m tall. The base width, body taper, eave spans, crown profile and tread sizes are estimates. The Cultural Center's text counts three tiers while its site photograph shows four projecting roof stones. The designation photograph and HeritageWiki's account support the four surviving roofs used here. The exact chips, recesses, edge profiles and weathering remain simplified. [Cultural Center photo and description](https://jangsuculture.or.kr/jangsu/heritages/04/) [HeritageWiki](https://dh.aks.ac.kr/~heritage/wiki/index.php/%EC%9E%A5%EC%88%98_%EC%96%91%EC%95%85%ED%83%91)

## Blender verification

The Blender 5.3 Cycles renders use the reimported GLB. The approximate cameras isolate the pagoda. The public reference photographs were viewed for comparison and have no listed capture date.

| View | Comparison |
| --- | --- |
| [Approach](jangsu-yangaktap-approach.jpg) | The Korea Heritage Service oblique and Cultural Center site photograph show a tall lower body over a low base, a broad first eave, three progressively narrower eaves and a rounded crown. The exported silhouette follows that stack. The rendered stone edges and crown are more regular than the weathered originals. [KHS oblique](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1639388.jpg) |
| [Low oblique](jangsu-yangaktap-inverted-roof-stones.jpg) | The Academy front view shows the three upper units widening upward from short downward-projecting bodies into the roof rims. Each compound unit uses a continuous mesh profile. The low oblique makes the three soffit courses on each of these units visible. The broad lowest roof has a simpler underside in the model, following the visible profile in the relocated photographs. The extent of any worn steps on the lowest stone is uncertain. [Academy front photograph](https://encykorea.aks.ac.kr/Article/E0048603) |

The focused check passed with zero warnings. The export uses 329,664 bytes, 4,444 triangles, one draw call, zero textures, and a base at Y=0.

## Next regional revision

Queue the main deck railing of Cheongpung Hanbyeongnu in Jecheon for the next revision. The current generator tapers straight posts. Use the Chungbuk archive's dedicated gyeja railing photographs to verify the direction and profile of the curved supports. Compare a deck-height oblique and the full pavilion silhouette after any supported adjustment. Preserve the existing 1,353,484-byte, 25,228-triangle, one-draw-call envelope and unplaced status. [Jecheon baseline](jecheon-cheongpung-hanbyeongnu.md) [Chungbuk archive railing view 119012](https://archive.chungbuk.re.kr/prog/assetsMediaDetail/Photo/AS0000048232Sz1vW9wo/view.do?assetsId=AS000000007885Ce1wQ0&mediaNo=119012) [Chungbuk archive railing view 119032](https://archive.chungbuk.re.kr/prog/assetsMediaDetail/Photo/AS0000048232Sz1vW9wo/view.do?assetsId=AS000000007885Ce1wQ0&mediaNo=119032)

## Lowest roof revision

The worktree opened clean at `5026a2eb` after the Chilgok asset round. Jecheon and Namwon already had committed GLBs, manifests and generators. The Chilgok audit queued this Jangsu revision. Local inventory showed one Yangaktap hero and no runtime placement. Wishlist #63 had no assignees or comments, the Yangaktap issue search found no open claim, and the open asset PR covers Busan Beomeosa. [Chilgok handoff](chilgok-giseongri-pagoda.md) [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open asset PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The KHS oblique and Cultural Center view beside Yongyeonjeong both show the broad sloping top of the lowest roof stone meeting a narrow outer edge. The Academy's more frontal view, with a different enclosure visible, also shows the underside rising toward a distinct edge. Its capture date and relation to the move are uncertain. The baseline put most of the stone's depth below its widest section. The revision lowers that section by an estimated 0.05 m and carries the upper slope farther down toward the rim. The contact heights and seven profile rings are retained. The photographs establish the visible edge and slope qualitatively. Exact edge thickness, chips and hidden underside steps remain unresolved. [KHS oblique](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1639388.jpg) [Cultural Center relocated-site view](https://jangsuculture.or.kr/jangsu/heritages/04/) [Academy front view](https://encykorea.aks.ac.kr/Article/E0048603)

- The matched [baseline approach](jangsu-yangaktap-approach.jpg) and [revised approach](jangsu-yangaktap-lowest-roof-approach.jpg) show four projecting roofs above the tall lower body and the rounded crown. The revised lowest roof presents a longer upper slope and a shallower overhang below the edge, consistent with the relocated-site obliques.
- The matched [baseline detail](jangsu-yangaktap-lowest-roof-baseline.jpg) and [revised detail](jangsu-yangaktap-lowest-roof-revised.jpg) show the change across two faces and the near corner. The corner and stone wear remain simplified. Both detail views use the same approximate camera and lighting on reimported GLBs.

The focused asset check passed with zero warnings at 329,664 bytes, 4,444 triangles, one draw call and zero textures. Bounds remain 0.79 x 2.00 x 0.79 m in meters with +Y up and base Y=0. The 2 m height is published as approximate. The provisional KHS locator is [127.642359763356, 35.8037094122014] in longitude, latitude order. The asset remains unplaced pending confirmation of the footing center, grade and true bearing. Rebuild and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jangsu_yangaktap.py -- --review`.

## Next regional revision

Queue Gwanghallu in Namwon for the pond-side railing apron. The full-size KHS photograph dated 2015 shows narrow lobed openings below the handrail. The current generator frames rectangular openings. Use the archived south elevation and a closer dated oblique to establish the cutout contour and check whether its depth can be inferred. Verify with an apron close-up and a full pond-side Blender view. Keep the asset unplaced within 1,530,160 bytes, 36,824 triangles, one draw call and zero textures. [2015 pond-side photograph](https://www.heritage.go.kr/unisearch/images/treasure/2021051117363802.jpg) [KHS survey archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748262101900042&ctptNo=1123502810000&ctptUid=13898859668960200274) [Namwon audit](namwon-gwanghallu.md)
