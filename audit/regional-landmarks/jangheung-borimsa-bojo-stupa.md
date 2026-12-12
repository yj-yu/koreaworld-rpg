# Stupa of Master Bojo at Borimsa Temple, Jangheung

## Site and inventory

The tier-two queue already has committed assets for Jecheon Hanbyeongnu and Namwon Gwanghallu. The hero GLBs, manifests, generators, placement metadata, active regional branches and open work showed no Master Bojo stupa asset or assignment. Borimsa's existing south pagoda is a separate monument in the main courtyard. Wishlist #63 had no assignees or comments, and open regional PR #73 covered Busan Beomeosa. The new asset covers the hillside stupa. The separate stele, fence, walls and terrain are outside its footprint. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

The Academy of Korean Studies places the stupa east of the temple core on the slope of Gajisan, with the stele about 40 m away. The heritage map control gives [126.897489787911, 34.8084994344863] WGS84. This is a provisional locator for the model origin. The Academy describes a north guardian figure on the southwest face, which is evidence of the body's present configuration. The photographs establish which faces adjoin the false door. They do not fix the exact true bearing of the modeled door or the grade at the footing. Keep the asset unplaced until a site survey or georeferenced view resolves all three. The model uses meters, a centered base at Y=0, +Y up and a false-door face toward local +Z. [KHS register and map control](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123601570000&pageNo=1_1_1_1) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0023309)

## Shape and scale

| Feature | Documented | Modeled estimates |
| --- | --- | --- |
| Overall | The Academy gives a 4.10 m height and describes the octagonal body and roof, round cloud-scroll stone and surviving finial. | 1.87 x 4.10 x 1.87 m in X/Y/Z. Individual course heights and widths are inferred from the visible proportions. |
| Pedestal | The Academy describes nested recessed contours in the slightly swelling middle stone, above the round scroll collar and below the upturned lotus. | The outer inset is 12 mm deep and the inner floor is 20 mm deep. The repeated shoulder shapes, collar scrolls and lotus petals are simplified geometry. The weathered relief on the lowest stones is omitted. |
| Body and roof | The Academy identifies opposing false doors, four guardian faces, two faces without figures, and carved roof channels between eight raised hips. The thick eave lifts at each corner. | The doors and guardian reliefs use simplified outlines. The roof projects about 0.25 m past the body face at midspan. Tile channel count and depth, hip profile, soffit carving and finial profiles are approximate. |

[KHS representative oblique](https://www.heritage.go.kr/unisearch/images/treasure/1618905.jpg) [KHS detail photo archive](https://digital.khs.go.kr/buis/buisDetail.do?bizUid=13898748261818900016&ctptNo=1123601570000&ctptUid=13898859668091200201&nation=&page=9&stakeholdersSes=) [Academy of Korean Studies, description and front photography](https://encykorea.aks.ac.kr/Article/E0023309)

## Blender verification

- The [approach render](jangheung-borimsa-bojo-stupa-approach.jpg) shows the broad two-course foot, round collar, narrow middle pedestal, larger body, thick eave and tall finial seen in the KHS representative photo and the Academy front photo. The reference views have no listed capture dates. Camera poses approximate the public approaches.
- The [eave and pedestal render](jangheung-borimsa-bojo-stupa-eave-and-pedestal.jpg) shows how the curved channels meet the raised hips and how the two recessed lines sit above the scroll collar. Rays against the reimported GLB checked three depths on each of eight pedestal faces, roof overhang on each side and a channel and corner rise on each roof face. References were used for visual comparison. No photos, textures or existing models were used in the mesh.

The focused check passed with 1,544,380 bytes, 22,260 triangles, one draw call, zero embedded images and zero warnings. Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_jangheung_borimsa_bojo_stupa.py -- --review`.

## Next regional revision

Queue the first roof stone of Taebaek's Bonjeoksa Site Three-story Stone Pagoda for the next revision. The field account identifies a drip groove. The National Assembly Library catalogue lists underside drawing 3-28 on p. 121 and section 3-32 on p. 123. Obtain readable copies or a scaled underside photograph to establish the groove path, corner returns and depth before editing. Compare the hill-backed silhouette and a low soffit view after any supported cut. Preserve the existing 2.97 m reconstruction height, unplaced status, 341,164-byte and 6,332-triangle ceilings, one draw call and zero textures. [Taebaek audit](taebaek-bonjeoksa-pagoda.md) [May 2017 field account](https://12977705.tistory.com/8725416) [Survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## 한국어 요약

장흥 보림사 중심 건물 동쪽 비탈에 있는 보조선사탑을 블렌더에서 제작했다. 전체 높이 4.10 m는 한국민족문화대백과사전 기록을 따랐다. 너비와 각 부재의 치수, 조각의 깊이와 간격은 추정치다. 국가유산청과 한국학중앙연구원의 사진을 바탕으로 팔각 지붕과 상륜부, 구름무늬 받침을 비교했다. GLB를 다시 불러와 여덟 면의 이중 안상과 지붕돌의 골, 돌출부, 들린 모서리를 확인했다. 국가유산청 지도 좌표는 임시로 사용했으며 기단 중심, 지면 높이와 문비 면의 방위를 확인할 때까지 배치를 보류한다. 다음 수정 대상으로 태백 본적사지 삼층석탑의 초층 지붕돌 물끊기 홈을 기록했다. 홈의 경로와 깊이, 모서리 형상을 확인할 수 있는 실측 도면이 필요하다.
