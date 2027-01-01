# Lighthouse on Eocheongdo Island, Gunsan

Both tier-two pavilions already have committed GLBs, manifests and generators. The local inventory and main, regional, batch and Cheomseongdae branch trees showed no Eocheongdo lighthouse. The asset wishlist had no assignees or comments, the open regional PR covered Busan Beomeosa, and an issue search for Eocheongdo and 어청도 found no open match. Gunsan already has an inland contribution at Impi Station. This model adds coverage for its outlying Eocheongdo island. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The maritime office identifies the circular concrete tower at the northwest tip of Eocheongdo in Okdo-myeon. The designation portal links to WGS84 [125.967956, 36.124992]. The August 2021 approach shows the entrance within a walled compound above the sea. The locator and approaches identify the site. The surveyed base center, true entrance bearing and contact grade still need confirmation. The asset remains unplaced. The local origin is the center of the round base, in meters with +Y up and +Z toward the entrance. The wall, terrain and adjacent station buildings are outside this model. [KHS locator](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=4413503780000) [Gunsan maritime office](https://gunsan.mof.go.kr/ko/page.do?menuIdx=1077)

| Basis | Dimensions and interpretation |
| --- | --- |
| Published | KHS reports a 14.7 m height and 7.2 m² building area. The model uses 14.7 m from local base to finial. Published heights vary, with the Lighthouse Directory listing 12 m and a Gunsan tourism page listing 15.7 m. The measurement datums remain unclear. The published area does not establish the outside base diameter. |
| Estimated | Base diameter 3.46 m, gallery diameter 3.96 m, gallery floor 8.30 m above the base and dome eave about 12.6 m high. The 3.96 x 14.70 x 4.46 m GLB bounds include the entrance steps. Taper, bracket count and sections, railing, ladder and glazing dimensions are photo-based estimates. |
| Simplified | The lantern interior uses an optic proxy. The pediment bud, fanlight, mullions, fasteners and decorative profiles use simplified original geometry. The maritime office records replacement of the lantern in 2001. Hidden hardware and the exact bracket joinery remain uncertain. |

[KHS designation and dimensions](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=4413503780000&ctptUid=13898859682957301469) [Lighthouse Directory](https://www.ibiblio.org/lighthouse/krokdo.htm) [Gunsan tourism height](https://www.gunsan.go.kr/tour/m2208)

## Blender verification

- The [full approach](gunsan-eocheongdo-lighthouse-approach.jpg) shows the tall tapered shaft, flared gallery, narrower upper neck and red domed lantern, alongside the entrance pediment and fanlight. The arrangement matches the August 2021 photograph and the maritime office oblique. The model simplifies the opening frames and pediment ornament. [SangHo Park, August 2021](https://www.ibiblio.org/lighthouse/krokdo.htm) [Maritime office oblique, capture date unlisted](https://gunsan.mof.go.kr/ko/page.do?menuIdx=1077)
- The [low gallery oblique](gunsan-eocheongdo-lighthouse-gallery-detail.jpg) shows the separate, outward-raking rafter ends below the gallery, as visible in both views and described by the maritime office. Reimported Blender rays confirmed the shaft taper, gallery overhang and dome eave, and measured more than 0.22 m difference between a rafter face and the open gap beside it at the same height. The camera positions approximate the reference approaches. The photographs were used for visual comparison.
- The focused check passed at 340,124 bytes, 8,500 triangles, five draw calls, zero textures and zero warnings. A Blender reimport confirmed the Y=0 base and 14.70 m height. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_gunsan_eocheongdo_lighthouse.py -- --review`.

## Next regional revision

Carry forward the Taebaek Bonjeoksa first-roof drip groove review. The May 2017 field account identifies the groove, and the 2023 measured survey indexes figure 2-37 and drawings 3-28 and 3-32. Obtain those sheets or a dated underside view that resolves the groove section and corner return before cutting. Compare a close soffit view and the full hill-backed silhouette. Preserve the 2.97 m reconstruction height, upper socket, and existing limit of 340,684 bytes and 6,300 triangles, with one draw call and zero textures. The existing provisional placement calls for a separate footing, bearing and grade review. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 field account](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

군산 어청도 북서쪽 끝의 등대를 블렌더로 제작했다. 국가유산청 자료의 높이 14.7 m를 모델에 적용했다. 기관마다 높이 표기가 달라 측정 기준은 확인이 필요하다. 기단과 전망대 지름, 전망대 바닥 높이, 받침 부재의 단면과 간격은 사진을 바탕으로 추정했다. 내보낸 GLB를 다시 불러와 위로 좁아지는 흰 등탑과 붉은 돔의 윤곽, 전망대 아래로 돌출된 받침 사이의 빈 공간을 확인했다. 기재 좌표는 국가유산청 지도의 임시 위치다. 기단 중심, 출입구 방위와 지면 높이를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑 첫 지붕돌의 물끊기 홈을 기록했다.
