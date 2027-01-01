# Cheonggyesa Temple History Stele, Uiwang

The regional worktree started clean at `ddfd04f6` after the Yesan Sudeoksa pagoda. Both tier-two entries already had committed GLBs, manifests and generators. The hero inventory, manifest list, placement registry and regional batch branch contained no Uiwang history stele. Wishlist #63 had no assignees or comments, searches for Cheonggyesa and 청계사 found no open issue, and the sole open PR covered Busan Beomeosa. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The designation and city records identify the 1689 history stele at Cheonggyesa, 475 Cheonggye-ro, Uiwang. The Gyeonggi Cultural Foundation's 2017 overview places the slim roof-capped stone in the stepped monument court on the temple approach. Its neighboring stones include a broader inscribed monument. The manifest uses the temple-level WGS84 locator **[127.035, 37.4119]** from Wikidata. Local +Z faces the inscription and +Y is up, with the slab centerline at grade. Placement remains pending a georeferenced view or survey resolving the stone's center, contact grade and true face bearing. [KHS designation](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113102880000&ctptUid=13898859693251402345) [Uiwang City record](https://www.uiwang.go.kr/culture/UWTOURSEE0306) [2017 court, front, rear and side photographs](https://ggc.ggcf.kr/p/5bc38ae52fe91a16f080c5cb) [Wikidata temple locator](https://www.wikidata.org/wiki/Q16100084)

| Feature | Published or observed evidence | Model interpretation |
| --- | --- | --- |
| Slab | Uiwang City and NRICH publish 1.76 m height, 0.92 m width and 0.27 m thickness. The frontal photograph shows the slab about twice as high as it is wide. The edge-on view confirms the slim section. | The published figures are applied to the slab based on these proportions. The records provide no component survey or measurement datum. Edge bevels are estimated. |
| Cap | The foundation describes a roof-shaped capstone. Its 2017 front and side views show an overhang in both axes, a rounded lower lip and a short raised ridge. | A single mesh forms the sloping shoulders, softened lip and raised ridge. The 1.20 x 0.60 m cap span, profile and ridge length are estimates. |
| Foot and height | The foundation describes a natural stone footing. The front and side views show it projecting unevenly at paving level. | The exposed footing is approximately 0.12 m high. The assembled bounds are 1.61 x 2.18 x 1.00 m in GLB X, Y, Z. The buried outline, wear and fine surface variations are unresolved. Inscription carving and neighboring stones are omitted. |

[NRICH dimensions and inscription record](https://portal.nrich.go.kr/kor/ksmUsrView.do?ksm_idx=301&menuIdx=584)

## Blender verification

The [front render](uiwang-cheonggyesa-history-stele-front.jpg) was checked against the foundation's 2017 front photograph for the tall slab, low irregular footing, cap width and short raised ridge. The [close oblique](uiwang-cheonggyesa-history-stele-cap-oblique.jpg) was checked against the front and side photographs for the projection on both axes and the continuous roof-shaped cap profile. The render uses an approximate camera and shows a smoother edge and simpler stone finish than the photographed original. Only original geometry, vertex colors and review renders are included.

Blender reimport checks verified the base, assembled height, slab width and depth, cap overhangs and ridge rise. The focused GLB and manifest checks passed with 51,868 bytes, 1,004 triangles, one draw call, zero textures and zero warnings. Rebuild with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_uiwang_cheonggyesa_history_stele.py -- --review`.

## Next regional revision

Queue Buan Naesosa Three-story Stone Pagoda, carrying forward the Yesan handoff. The Academy records a drip groove beneath the eaves. The current mesh uses a continuous 12 mm recess, and the January 2024 views establish the broader roof profile. Seek a scaled underside drawing or a close, dated view showing whether the groove turns the corners. Revise only where that evidence resolves a mismatch. Repeat the courtyard silhouette and low-oblique underside checks. Preserve the 3.46 m height, 1.43 m footing span, 442,820-byte and 8,588-triangle ceilings, one draw call, zero textures and unplaced status. [Yesan handoff](yesan-sudeoksa-pagoda.md#next-regional-revision) [Buan baseline](buan-naesosa-pagoda.md#upper-roof-rim-revision) [Academy construction record](https://encykorea.aks.ac.kr/Article/E0012490) [January 2024 photographs](https://dapsa.kr/blog/?p=127000)
