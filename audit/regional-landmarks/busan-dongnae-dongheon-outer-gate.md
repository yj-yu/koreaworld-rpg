# Dongnae Dongheon Outer Gate, Busan

## Inventory and scope

The regional worktree was clean at `6581251c`. The latest regional asset commit, `2e30824e`, contributed Naju Old Nampyeong Station. Jecheon Cheongpung Hanbyeongnu and Namwon Gwanghallu were checked in tier-two order and each already has a committed GLB, manifest and Blender generator. The hero and manifest inventory, runtime registry, art branches and GitHub assignments showed no Dongnae outer gate. The wishlist has general categories and no comments or claims. The open regional PR covers Beomeosa in Geumjeong-gu, while this gate is in Dongnae-gu, a district without an existing hero contribution in the checked inventory. The modeled scope is the gate and its stone stair, including the raised center bay and both side bays. [Wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Open regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73)

## Current site and bearing

Dongnae District identifies the gate at 61 Myeongnyun-ro 112beon-gil in Suan-dong, following its August 2014 return from Geumgang Park. The August 2020 photo approach shows the gate between stone walls and a street in front. The February 2026 Busan City report independently confirms it is back at the Dongheon complex. References showing the gate at Geumgang Park describe an earlier site. [District heritage record](https://www.dongnae.go.kr/index.dongnae?menuCd=DOM_000000401002031003) [5 August 2020 approach](https://leeke2000.tistory.com/16509758) [19 February 2026 Busan City report](https://www.busan.go.kr/news/storyreport/view?dataNo=72425)

The provisional WGS84 locator is **[129.086083, 35.203167]** in longitude/latitude order. It falls within the OSM complex boundary, but that way describes the compound and does not establish the gate footprint or street-facing normal. The asset uses meters, +Y up and Y=0 at the base of the main stone platform. Local +Z faces the street-side plaques. The gate stays unplaced pending an oriented gate footprint or orthophoto tied to the street view, a confirmed base center and ground grade. [Public coordinate listing](https://www.youtube.com/watch?v=Dth2vDS4OaE) [Mapped complex](https://www.openstreetmap.org/way/477118860) [OSM attribution](https://www.openstreetmap.org/copyright)

## Published dimensions and model estimates

| Feature | Published or observed evidence | Model estimate |
| --- | --- | --- |
| Bays and stone approach | District and Academy record three bays across and one deep. The current district oblique shows round posts on low footing stones above the street stair. | Post grid 7.30 m wide by 2.48 m deep. Main platform 8.42 m wide and 0.67 m above the base. Four modeled risers represent the approach, with step heights and the courtyard-side grade estimated. |
| Roof silhouette | District and Academy identify a single-eaved raised-center gate. The district and dated approach show the three roof sections with lifted verge ends, pale ridge bodies and dark tiled slopes. | Nominal center ridge surface 5.71 m and side ridge surfaces 4.99 m before the lifted tips and caps. The exported envelope is 8.54 x 6.19 x 4.83 m in X, Y, Z order. Roof profiles and tile courses are modeled proportions. |
| Eave construction | Busan City describes a projecting first-order ikgong bracket at the middle bay and exposed rafters. The district oblique shows deep colored timber under the center of the roof and records red bars under the ceiling. | Single projecting arms on the center posts and shorter bearing blocks on the end posts. Exposed rafter ends, trim and upper red bars have estimated sections, spacing and setbacks. |

The district oblique and 2020 approach show the closed-door state represented here. The Busan City report also describes a doorless state, so it is used for the post, bracket and rafter description. Plaque faces are blank, dancheong motifs are simplified to trim bands, and rear joinery and exact bar count remain uncertain. Photography was consulted visually. The asset and its comparison renders use original Blender geometry and vertex colors. [District photograph](https://www.dongnae.go.kr/index.dongnae?menuCd=DOM_000000401002031003) [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0016037) [Busan City construction account](https://www.busan.go.kr/news/storyreport/view?dataNo=49257) [August 2020 approach](https://leeke2000.tistory.com/16509758)

## Blender verification

- [Street front](busan-dongnae-dongheon-outer-gate-front.jpg) compares the three-bay eave line, elevated central ridge and centered stone approach with the August 2020 approach. The camera is approximate.
- [Approach oblique](busan-dongnae-dongheon-outer-gate-oblique.jpg) compares the district photo's lifted pale verge profiles, single eaves, round posts and timber depth. The render shows the relative projection of the center and outer supports. The exact paint pattern and bracket profile remain approximate.
- The reimported GLB passed ray checks for the three ridge heights, center-to-side eave step, ground plane, center bracket projection and the alternating solid and open segments between the red bars. The focused validator reported **1,187,196 bytes, 16,796 triangles, one draw call, zero textures and Y=0 at the base**.

Rebuild and review with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_busan_dongnae_dongheon_outer_gate.py -- --review`. Check the export with `npm run assets:check -- --file public/models/heroes/busan-dongnae-dongheon-outer-gate.glb --kind landmark`.

## Next regional revision

Carry forward **Taebaek's Bonjeoksa Three-story Stone Pagoda** for the next regional revision. The 21 May 2017 field close-up identifies the drip groove on the original first roof stone. Obtain the survey detail on p. 85 and the underside and section on pp. 121 and 123, or equivalent dated evidence, to establish its cross-section and corner continuity before cutting the geometry. Compare the hill-backed silhouette and a close underside view after reimport. Preserve the 2.97 m height, unplaced status and ceilings of 341,164 bytes, 6,332 triangles, one draw call and zero textures. [Naju handoff](naju-old-nampyeong-station.md#next-regional-revision) [Taebaek baseline](taebaek-bonjeoksa-pagoda.md) [Dated field report](https://12977705.tistory.com/8725416) [Measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)
