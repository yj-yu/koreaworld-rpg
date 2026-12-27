# 전주 덕진공원 / Deokjin Park, Jeonju

## 연화교에서 연화정도서관까지

35.84909482, 127.12333331의 마당을 기준으로 북쪽 돌다리를 건너면 홍예와 옆길 중 하나를 고를 수 있습니다. 대문 안으로 들어와 누마루를 거쳐 마당으로 돌아오거나 남쪽 굽은 다리와 조망대로 이어서 걸을 수 있습니다. 열람실은 외관만 구현했습니다.

[전주시 개관 자료](https://www.jeonju.go.kr/planweb/board/view.9is?boardUid=ff8080818b5bc5cf018ba8ca7216641f&contentUid=ff8080818990c349018b041a87fe3960&dataUid=9be517a88020ab7301812369d2045b46&page=946)와 [한국관광공사](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=217632)에서 연화당과 연화루가 ㄱ자로 만나는 구성을 확인했습니다. [전주시 준공 자료](https://www.jeonju.go.kr/planweb/board/view.9is?boardUid=ff8080818b5bc5cf018ba8ca7216641f&contentUid=ff8080818990c349018b041a87fe3960&dataUid=9be517a87617da6e017621b2f5623995&page=1326&subPath=)에 따르면 다리는 길이 284.3m, 폭 3.06m입니다. 게임에서는 물 위 교면을 같은 폭으로 만들고 양안 진입부를 마른 땅까지 연장했습니다. [북쪽](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/103075/223640)과 [남쪽](https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/103076/223640) 항공 영상으로 방향과 굴곡을 대조했습니다. 처마와 창살, 지붕, 홍예의 높이와 계단 수는 [누마루](https://www.nationthailand.com/lifestyle/travel/40032357)와 [다리](https://www.sisunnews.co.kr/news/articleView.html?idxno=223251) 사진을 기준으로 추정했습니다.

도서관과 다리는 520m 안에 들어오면 공용 작업자에서 만들고 645m 밖이나 지하철에서는 장면과 충돌체를 함께 회수합니다. 새로 추가한 지역 물 자료는 덕진호수가 걸친 두 지형 구역에서만 읽습니다. 벡터 지도를 받으면 그 지도를 사용하고, 없을 때는 섬 둘을 비운 내장 윤곽을 같은 수면 처리기에 전달합니다. 수면 높이는 양쪽이 같은 호수 전역의 표고 표본으로 계산합니다. 동쪽으로 넘어가는 폭 1.7m 구간까지 서쪽 수면 한 장에 담아 경계에서 별도 그리기 호출이 생기지 않습니다.

## Walking the pond

From the north bank take the arched steps or the side route to the gate. Cross the open timber floor and the courtyard, then follow the bend to the lookout and the south bank. The reading room is an exterior. The span uses the city's 3.06 m width. The landings extend to dry ground. The roof, timber details, stair count and arch height are estimates from photographs and aerial views.

A single local mesh uses the shared worker and 22 elevation samples. The filled foundation can lift someone already standing in the courtyard when it arrives. It leaves people under the bridge alone. The narrow slice east of X 13000 uses the same whole-pond samples as the west. Its bank cannot seed the height of either the full lake or a later terrain revision. The fallback fits the existing water pass and adds no separate renderer. Only the west tile draws the surface, including its 1.7 m tip. Both tiles keep their own water and ground masks.

The fallback outline derives from [OpenStreetMap relation 6955387](https://www.openstreetmap.org/relation/6955387), outer way 35358035 v14 and islands 471478382 v6 and 472050431 v2. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). It is stored in metres relative to terrain tile (12,190). Photographs and imagery are references only.

## 재현 / Checks

```sh
node tests/deokjin-pond.mjs
node tests/coast-yeonhwajeong.mjs
node tests/coast-live.mjs
```
