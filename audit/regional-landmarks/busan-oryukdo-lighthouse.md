# Oryukdo Lighthouse, Busan

Jecheon Hanbyeongnu and Namwon Gwanghallu already have committed GLBs, manifests and Blender generators. The previous Goseong audit pointed to Changnyeong's East Pagoda, which now has a provisional runtime entry. Local and remote art inventories and placement data had no Oryukdo Lighthouse asset. Wishlist #63 had no assignees or comments, the Oryukdo issue search returned no assignment, and the open regional PR covers Busan Beomeosa. Busan has other hero assets. This station fills a gap in the southern harbor approach. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Site and dimensions

The Korea Institute of Aids to Navigation lists the station at 130 Oryukdo-ro, Nam-gu, Busan. The Lighthouse Directory identifies the white tower on Deungdaeseom, the southernmost islet, separately from the nearby breakwater lights. The light list locator is [129.126833, 35.091417] in longitude, latitude order. It lies about 12 m from the center of the Directory's linked satellite view. Local +Z faces the recessed balcony at the projecting end of the keeper's block. The asset is unplaced pending confirmation of the tower and building footprint, rock grade at the pier feet, and true azimuth of the balcony end. The centered model origin is at Y=0 below the keeper's block. [Institute station record](https://katon.or.kr/page/37) [Lighthouse Directory](https://www.ibiblio.org/lighthouse/krbusc.htm) [Light list locator](https://en.wikipedia.org/wiki/List_of_lighthouses_in_South_Korea#O) [Directory satellite link](https://maps.google.com/?ll=35.091312%2C129.126799&spn=0.001308%2C0.002256&t=h&z=19)

| Basis | Dimensions and scope |
| --- | --- |
| Published | The institute's lighthouse guide gives a 27.5 m white, round concrete light and a focal plane 53 m above mean sea level. It leaves the tower-height endpoints unspecified. The model uses 27.5 m from its local base to mast tip. |
| Photo estimates | The keeper's block is 8.90 m wide and 21.00 m long. The open bay reaches 7.55 m above the model datum. The shaft diameter is 3.90 m, and the outer gallery is 6.02 m across. The overall envelope is 8.90 x 27.50 x 21.00 m in GLB X/Y/Z. |
| Simplifications | The roof fittings, rail spacing, glazing and lower-wall arrangement are approximate. The exterior excludes the island terrain, its hillside stair and landing, and internal navigation equipment. The model levels the bases of the two piers. |

[Institute lighthouse guide, Oryukdo entry](https://katon.or.kr/resources/document/2018_lighthouses_16.pdf#page=6) [Busan Metropolitan City photograph, 2019-10-20](https://commons.wikimedia.org/wiki/File:Oryukdo,_Busan,_South_Korea_03.jpg) [Park Woo-geun oblique, October 2024](https://www.ibiblio.org/lighthouse/photos/Korea2/Oryukdo_KRBUSC.jpg)

## Blender verification

- The [approach render](busan-oryukdo-lighthouse-approach.jpg) approximates the 2019 boat view. It shows the long keeper's block beneath the round shaft, broad lower glazed crown, ring gallery and narrower lantern beneath a shallow circular cap. The 2024 oblique confirms the gallery and the roof slab's projection past the end piers. The model regularizes the envelope and glazing rhythm. [2019 boat view](https://commons.wikimedia.org/wiki/File:Oryukdo,_Busan,_South_Korea_03.jpg) [2024 oblique](https://www.ibiblio.org/lighthouse/photos/Korea2/Oryukdo_KRBUSC.jpg)
- The [open-bay render](busan-oryukdo-lighthouse-open-bay.jpg) shows the two supports below the projecting keeper's floor, the open volume behind them, and the separate recessed balcony above. Eleven Blender rays checked pier faces, bay clearance, underside height and loggia depth on the reimported GLB. Sixteen further rays checked shaft, observation course, gallery slab and lantern radii on the four cardinal model axes. The small terrace and rear enclosure are simplified. [2024 low oblique](https://www.ibiblio.org/lighthouse/photos/Korea2/Oryukdo_KRBUSC.jpg)
- Focused validation passed at 265,492 bytes, 4,624 triangles, four draw calls, zero textures and zero warnings. The GLB uses meters, Y up and a centered Y=0 base. All meshes are original Blender geometry. Reference photographs were consulted visually.

Rebuild with `PYTHONDONTWRITEBYTECODE=1 blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_busan_oryukdo_lighthouse.py -- --review`.

## Next regional revision

Queue the stone lantern in front of Gakhwangjeon at Hwaeomsa, Gurye. The Academy describes three shallow bearing courses under the upper lotus stone. The current generator uses a continuous flare between the drum shaft and the upper lotus. Compare the Academy's side view and the measured survey's east view to locate the three courses before separating them. Check the full courtyard outline and a close view of the underside of the lotus support. Keep the 6.36 m model height, centered base, unplaced status and existing ceilings of 228,380 bytes, 9,164 triangles, one draw call and zero textures. [Gurye audit](gurye-hwaeomsa-gakhwangjeon-lantern.md) [Academy description and side view](https://encykorea.aks.ac.kr/Article/E0064787)

## 한국어 요약

부산 남구 등대섬의 오륙도등대를 블렌더로 제작했다. 한국항로표지기술원의 27.5 m 기록을 모형의 기단부터 꼭대기 마스트까지 적용했다. 건물 폭과 길이, 기둥 사이 개방 공간의 높이, 전망대와 등롱의 지름은 사진을 바탕으로 추정했다. 2019년 해상 사진과 2024년 사선 사진을 전체 및 하부 렌더와 비교했다. 다시 불러온 GLB에서 두 기둥과 그 사이의 열린 공간, 위층 발코니의 깊이, 원형 몸체와 전망대의 폭을 광선으로 확인했다. 암반 지형과 섬 계단은 포함하지 않았다. 건물 중심과 암반 접지 높이, 발코니의 실제 방위를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 구례 화엄사 각황전 앞 석등의 윗 연꽃받침 아래 세 단을 기록했다.
