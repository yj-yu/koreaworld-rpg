# 여수와 울산의 전망대 / Coastal lookouts

[여수엑스포관리 사진](https://www.expo2012.kr/web/bbs/content.php?co_id=sub013_19)에서 두 사일로 사이의 빈 공간과 낮은 파이프 위로 이어지는 가는 선을 확인했다. 파이프 높이, 와이어 간격, 승강기 곡률과 계단 난간은 추정했다. 기존 동백색 마감과 입구 위치를 유지했다.

The [operator's photographs](https://www.expo2012.kr/web/theme/yeosu/img/sub012_02_03.png) show open sky below the connecting gallery and slender wires above the low organ pipes. Pipe lengths, wire spacing, lift curvature and stair rails are estimates. The existing red finish and door positions remain.

[울산대교 전망대 사진](https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=bb7024e3-0e50-495e-9d4f-7a1050a21793)에서 전망층의 창틀과 유리 색 차이를 참고했다. 개폐창 수, 옥상 출입문과 난간, 조명 배치 등은 추정했다.

The [Korea Tourism Organization view](https://tongglobalcdn.visitkorea.or.kr/cms/resource/45/2940345_image2_1.bmp) informed the small windows and changes in blue across the glass facets. The number of opening windows, rooftop doors, rail and lighting layout are estimates. No photographs are embedded.

## 검증 / Checks

Blender 4.3.2, two fixed views per building. Both ground skirts and roof heights are unchanged. The test casts rays through the gap in Yeosu and checks the same two silos and connecting gallery. No placement or collision data changed.

두 건물의 전후 모습을 각각 같은 두 시점에서 비교했다. 여수는 높이 32m, 41m, 52m에서 사일로 사이로 시선이 통하고 양쪽에 벽이 있는지 검사한다. 지면 아래 기초와 최고 높이, 배치와 충돌 데이터는 유지했다.

| 장소 / Site | 삼각형 / Triangles | 바이트 / Bytes | 그리기 / Draws |
| --- | ---: | ---: | ---: |
| 여수 / Yeosu | 7,180 → 13,168 → 11,928 | 215,520 → 375,788 → 338,560 | 4 |
| 울산 / Ulsan | 3,228 → 4,352 | 107,888 → 136,628 | 3 |

여수의 마지막 수치는 건물 안쪽에 가려지는 면을 제거한 결과다. 지붕 가장자리와 차양 아래를 비스듬히 볼 때 드러나는 면을 검사하고, 얇은 계단 난간 살은 양쪽 삼각형을 모두 남긴다.

The last Yeosu figures exclude buried faces. The visibility check samples the roof edges and shallow views under the awning, and keeps both triangles of each stair picket.

## 재생성 / Rebuild

```sh
node scripts/gen-ulsan-details.mjs ulsan-bridge-observatory
node scripts/watermark-assets.mjs --register public/models/heroes/ulsan-bridge-observatory.glb
node scripts/regional-landmarks/build-modern.mjs yeosu-sky-tower
node tests/coastal-lookouts.mjs
```
