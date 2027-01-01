# Stupa at Yongamsa Temple Site, Jinju

The worktree was clean. Jecheon's Hanbyeongnu and Namwon's Gwanghallu already had committed GLBs, generators and manifests. Jinju has a Cheonggoksa pagoda asset. The GLB, manifest, generator and placement inventories had no Jinju Yongamsa stupa. Wishlist #63 had zero assignees and comments, and the open regional PR covered Busan Beomeosa. The KHS record identifies the octagonal stupa restored in 1962. Scope is the stupa on its stone footing in the present fenced clearing in Ibanseong-myeon. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73) [KHS digital record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123803720000&ctptUid=13898859669472200317)

## Site and dimensions

- The KHS designation pin is `[128.330154981189, 35.1628372756357]` in WGS84 longitude, latitude. The NRIH 2010 site view and the Jinju citizen reporter describe the stupa beside a tree and a separate stone lantern. The municipal heritage dataset mirror lists a different pin roughly 280 m away. The KHS pin is provisional. Verify the exact footing center, contact grade and the azimuth of an identifiable carved face before placement. The centered local base is at Y=0, with +Y up and local +Z facing a representative flat face. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123803720000) [NRIH photo record](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=382) [Jinju site account](https://blog.naver.com/thejinjucity/223853348982) [Municipal dataset mirror](https://kor.clubrichtour.co.kr/bbs/board.php?bo_table=public_nvpc_cltur&wr_id=2741)
- The Academy reports a total height of 1.93 m, used here as the model's provisional scale. NRIH lists 5.8 m and KHS Digital displays a unitless height entry of 1200. The 2020 survey is indexed and the total-height datum needs reconciliation. [Academy record](https://encykorea.aks.ac.kr/Article/E0039578) [NRIH dimensions](https://portal.nrich.go.kr/kor/stoneUserView.do?menuIdx=738&stone_idx=382) [KHS survey index](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748261807900015&ctptNo=1123803720000&ctptUid=13898859669472200317)
- Visual estimates across opposing faces are 1.296 m for the footing, 1.024 m for the lower pedestal and 0.890 m for the eaves. The pedestal recess reaches an estimated 25 mm. Individual course heights, stone color, carving depths and ornament shapes are estimates.

## Blender verification

| Check | Reimported GLB | Reference comparison |
| --- | --- | --- |
| Overall silhouette | [Approach render](jinju-yongamsa-stupa-approach.jpg) | The KHS and Academy obliques show an octagonal footing, broad carved lower pedestal, shorter intermediate block, lighter restored body, a single flared roof and a stacked finial. The render preserves their order and relative widths. |
| Roof hips | [Roof detail](jinju-yongamsa-stupa-roof-corners.jpg) | KHS describes flower ornaments where the hips meet the eaves. The photographs show projecting lobes at the raised corners and open intervals across each face. The modeled clusters approximate those masses. |

The source views were used for visual comparison. The GLB contains original geometry and granite vertex colors. Shallow volumes represent the guardian figures and cloud-headed recesses. Their individual poses, folds and chisel marks remain simplified, as do the lotus bands, stone losses and crown relief. The render cameras approximate the reference approaches. [KHS oblique](https://www.heritage.go.kr/unisearch/images/treasure/1622523.jpg) [Academy full and detail views](https://encykorea.aks.ac.kr/Article/E0039578) [KHS construction description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123803720000&ctptUid=13898859669472200317)

Blender verified the ground and crown heights. Thirty-two rays checked eight pedestal recesses, eight eave faces, eight raised hip ends and their eight open intervals. The focused validator passed with 1,484,708 bytes, 25,012 triangles, one draw call, zero textures and zero warnings. Rounded Y-up bounds are 1.30 x 1.93 x 1.30 m.

Rebuild and render with `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_jinju_yongamsa_stupa.py -- --review`.

## Next regional revision

Queue the first-roof underside of the Bonjeoksa Temple Site pagoda in Taebaek. The May 2017 field account identifies a drip groove that the generator lacks. Obtain the 2023 measured section or an unobstructed soffit view before deciding the cross-section and corner returns. If established, verify the groove in a low oblique render and recheck the full approach silhouette. Preserve the current 340,684-byte and 6,300-triangle ceilings, one draw call and zero textures. The existing placement is provisional. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [2017 field views](https://12977705.tistory.com/8725416) [Measured survey index](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

진주 용암사지 승탑의 현재 복원 모습을 블렌더에서 제작했다. 팔각 기단과 몸돌, 지붕의 추녀 끝 꽃장식, 상륜부의 전체 윤곽을 공개 사진과 대조했다. 한국학중앙연구원의 높이 1.93 m를 임시 기준으로 사용했다. 다른 기관의 높이 표기와 차이가 있어 실측 자료 확인이 필요하다. 폭과 부조 깊이는 사진에 따른 추정치다. 수호상, 꽃장식과 상륜부의 세부 조각은 단순화했다. 내보낸 GLB를 다시 불러와 지붕과 기단을 검사했다. 기단 중심, 지면 높이와 방위를 확인하기 전까지 게임에는 배치하지 않는다. 다음 수정 대상으로 태백 본적사지 삼층석탑의 초층 지붕돌 물끊기 홈을 기록했다.
