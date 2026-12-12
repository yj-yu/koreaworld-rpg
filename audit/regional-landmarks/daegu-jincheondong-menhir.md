# Jincheon-dong Menhir, Daegu

The regional hero GLBs, manifests, generators, placement data and active art trees showed no match for the Jincheon-dong menhir, including its Korean name and Ipseok alias. Daegu already has regional assets. This is the first standalone hero found for Dalseo-gu. The asset wishlist had no assignees or comments, the open issue searches found no matching claim, and the active regional PR covered Busan Beomeosa. Both tier-two pavilions already had committed GLBs and manifests. Taebaek's first-roof groove stays in the revision queue. The 2017 views confirm its presence, while the published catalogue gives page numbers for the section and underside plan without resolving their geometry in the available views. [Asset wishlist](https://github.com/yj-yu/koreaworld-rpg/issues/63) [Active regional PR](https://github.com/yj-yu/koreaworld-rpg/pull/73) [Taebaek field views](https://12977705.tistory.com/8725416) [Taebaek measured survey catalogue](https://dl.nanet.go.kr/detail/MONO12024000009701)

## Present site and dimensions

The Korea Heritage Service identifies the site at Jincheon-dong 470-38, Dalseo-gu, Daegu. Its dated south aerial shows the standing stone on the open, rectangular grass terrace within the prehistoric site park. The gallery also distinguishes the excavated setting from the current grassed presentation. The official site pin is the provisional WGS84 longitude/latitude **[128.522061734793, 35.8099123042631]**. The asset uses meters and +Y up, with the origin at the center of the terrace base, and local +Z faces the approximate south approach. The directional photos establish the relative faces. The published point has site-level precision for this purpose, and placement still requires a georeferenced terrace center, a measured long-axis bearing and the grade at the wall foot. [KHS designation](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1332204110000) [KHS site point](https://www.khs.go.kr/cha/SearchKindOpenapiDt.do?ccbaKdcd=13&ccbaAsno=0004110000000&ccbaCtcd=22) [2024 south aerial](https://www.khs.go.kr/unisearch/images/history_site/2025011710450800.jpg)

| Feature | Published record | Model interpretation |
| --- | --- | --- |
| Granite monolith | The Academy reports dimensions of 1.50 x 1.10 x 2.10 m. The report does not tie the height datum to the present turf. | The plan is approximately 1.50 x 1.10 m using the published spans. The 1.40 m exposed height is a visual estimate from the apparent height to width in the south view. The crown profile, lean, surface wear and ground contact are estimated. |
| Terrace | The Academy reports 20 to 25 m length and 10 to 12.5 m width for the investigated platform. It estimates approximately 0.70 m original height at the old grade. | The current presentation uses an estimated rectangular 22 x 11 m plan and nominal 0.64 m coping height. The individual blocks and joint pattern are original geometry. The course count and corner bonding approximate the 2024 retaining wall, and the grass grade is simplified. |
| Rock markings | The Academy records six cups at the upper right and concentric rings on the upper west face. KHS supplies a cup-mark close-up. | The carvings are omitted pending a view or drawing that locates the marks relative to the current stone outline. The asset also excludes the surrounding park, burial features and paths. |

[Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0014137) [KHS cup-mark photograph, capture date unlisted](https://www.khs.go.kr/unisearch/images/history_site/1625167.jpg) [2024 masonry photograph](https://www.khs.go.kr/unisearch/images/history_site/2025011710451500.jpg)

## Blender verification

| Focused render | Comparison |
| --- | --- |
| [South profile](daegu-jincheondong-menhir-south.jpg) | The 2024 south image shows the blunt high left shoulder, falling crown and compact seated base. The render retains that shape. The original has a darker front and finer erosion. [KHS south profile](https://www.khs.go.kr/unisearch/images/history_site/2025011710452600.jpg) |
| [East profile](daegu-jincheondong-menhir-east.jpg) | The 2024 east view shows the crown rising behind the lower east-facing shoulder and a stone that narrows toward its top. The render retains that relationship with a simplified shoulder transition and less pronounced vertical streaking. [KHS east profile](https://www.khs.go.kr/unisearch/images/history_site/2025011710454500.JPG) |
| [Terrace and coping](daegu-jincheondong-menhir-terrace-oblique.jpg) | The 2024 obliques show a low rectangular turf terrace with thin staggered joints and wider pale coping projecting beyond the wall courses. The render shows the projecting cap at the return and along the long side, with more regular courses than the site. [KHS terrace view](https://www.khs.go.kr/unisearch/images/history_site/2025011710455500.JPG) [KHS wall detail](https://www.khs.go.kr/unisearch/images/history_site/2025011710451500.jpg) |

Blender rendered the reimported GLB from approximate reference directions. Downward rays checked the high and low sides of the crown and the adjacent turf. Twelve horizontal rays sampled the coping and lower masonry at six stations along the long side. The exported bounds are 11 x 1.99 x 22 m in X/Y/Z with a Y=0 base. The focused GLB and manifest checks passed with 962,416 bytes, 16,902 triangles, one draw call, zero textures and zero warnings. The asset remains unplaced.

Reproduce with `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_daegu_jincheondong_menhir.py -- --review`.

## Next regional revision

Queue **Pingmaebawi Dolmen in Hwasun** for its capstone opening. The existing GLB has a continuous crown. Hwasun County records an oval opening of 25 x 40 cm and 15 cm depth, and the site operator independently describes the crown opening. Use an elevated view that ties its plan location and long axis to the inscription face before cutting. Check the cut in an elevated reimport view and compare the full inscription approach, including the shoulder and underside clearance. Keep the unplaced status and preserve the existing 533,256-byte, 20,162-triangle, one-draw-call and zero-texture ceilings. [Hwasun baseline](hwasun-pingmaebawi-dolmen.md) [County dimensions](https://www.hwasun.go.kr/area/list.jsp?did=2&hi=100026&li=05&mi=05) [Site operator account](https://www.dolmen.or.kr/sub.php?PID=0103)

## 한국어 요약

국가유산청의 2024년 남측면, 동측면, 항공 및 석축 사진을 바탕으로 대구 달서구 진천동 입석과 현재의 잔디 단을 제작했다. 정면에서 왼쪽이 높고 오른쪽으로 내려가는 입석의 윤곽과 석축 앞쪽으로 돌출된 덮개돌을 블렌더에서 GLB를 다시 불러와 확인했다. 문헌에 실린 입석 높이 2.10 m의 기준면은 현재 잔디면과 대조되지 않아 노출 높이는 약 1.40 m로 추정했다. 단의 크기 22 x 11 m와 덮개돌 높이 0.64 m도 추정치다. 성혈과 동심원의 위치를 확인할 자료가 더 필요하다. 국가유산청 위치점은 임시 좌표이며 단의 중심, 접지 높이, 진북 기준 방위 확인 전에는 배치하지 않는다. 다음 보정 후보는 화순 핑매바위 덮개돌 윗면의 타원형 구멍이다.
