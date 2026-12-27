# 철도역 정면과 맞이방 / Mainline station entrances and halls

[역별 설계값](../../public/metro/rail-plans.js)은 정면에서 출입구가 차지하는 폭, 문 중심 간격, 처마와 맞이방의 높이를 게임 단위로 정합니다. 건물 전체의 실측 치수가 아닙니다. [서울역](intercity.md)은 별도 모델을 사용합니다.

사진은 정면의 형태와 실내 재료를, 배치도는 공간의 비율과 매표 구역의 방향을 판단하는 데 사용했습니다. 층별 안내, 상가 배치와 역 구역도는 해당 범위만 뒷받침합니다. 안내도가 없는 곳은 내부 동선을 추정했습니다. 자동문 수와 좌석, 매장은 게임에 맞춰 배치했습니다. 사진의 촬영 시점과 현황이 다를 수 있으며, 밀양은 조감도, 천안은 임시역사, 사상은 경부선 역사 사진을 참고했습니다.

The links cover entrance wings, interiors and selected circulation or retail plans. Dimensions and doors are game approximations. Interior layouts without plans are inferred. Photos can predate alterations. No photos ship as game textures.

## 맞이방 안의 시설 / What stands in a hall

[배치 계산](../../public/metro/rail-layout.js)이 63개 역의 매표 창구, 발매기, 화장실, 편의점, 음식점, 대기석, 안내 데스크와 사람의 자리를 정하고 [모형](../../public/metro/rail-fittings.js)이 그립니다. 창구, 발매기, 매장, 좌석, 사람의 수는 [한국철도공사 역별 승하차 현황](https://www.data.go.kr/data/15029727/fileData.do)(2025년 12월 31일 기준, 이용 허락 범위 제한 없음)의 하루 평균 승하차 인원에 따라 늘어납니다. 이 자료에 없는 수서, 동탄, 평택지제는 추정치입니다. 전의, 추풍령, 남성현처럼 하루 300명이 안 되는 역에는 창구 직원과 매장이 없습니다.

- 매장의 위치와 종류, 창구 수, 시간대별 붐비는 정도, 음식값, 포스터 그림은 추정하거나 지어낸 것이며 실제 상호를 쓰지 않습니다. 매장 안내도가 있는 역도 매장의 순서까지 옮기지는 않았습니다.
- 간선 철도역은 2009년부터 개찰구 없이 바닥의 노란 [운임경계선](https://www.segye.com/newsView/20230208525277)으로 유료 구역을 나눕니다.
- 의자, 발매기, 창구, 매장 진열품은 [둥근 모형](../../public/metro/rail-objects.js)입니다. [공용 도형](../../public/metro/soft-shapes.js)은 가까운 물건만 곱게 그리고 먼 물건과 등 뒤의 물건은 줄여서 그리기 2회로 끝냅니다. `node tests/soft-shapes.mjs`가 63개 역의 삼각형과 점의 수를 검사합니다. 생김새와 진열품은 특정 제품이 아닌 일반적인 모습의 추정입니다. 높은 창의 하늘빛은 들어간 시각을 따릅니다.
- Chairs, machines, counters and goods are [rounded models](../../public/metro/rail-objects.js) made with [shared shapes](../../public/metro/soft-shapes.js): fine near the camera, simple further off, left out behind it, in two draw calls. Their looks are generic estimates. The sky in the high windows follows the hour of arrival.
- 가구와 매장은 지도와 충돌에 같은 값을 씁니다. `node tests/rail-layout.mjs`가 63개 역에서 겹침, 막힌 통로, 필수 시설을 검사합니다.

The layout sets windows, machines, toilets, shops, benches, the information desk and the people of each hall. Their numbers grow with the average daily boardings and alightings of 2025 published by Korail. Suseo, Dongtan and Pyeongtaek Jije are not in that file and are estimates. Stations with fewer than 300 people a day have no staffed window and no shop. Positions and kinds of shops, prices, posters and the share of people by hour are estimates or invented, without real brands. Mainline stations have had no gates since 2009, only a yellow fare line on the floor. Furniture uses the same numbers for the picture, the floor map and collisions.

| 역 / Station | 자료 / Sources | 게임에 반영한 특징 / Features |
| --- | --- | --- |
| 광명 | [외관](https://www.yeongnam.com/web/view.php?key=20220403010000222) [실내](https://www.alphawiki.org/w/%EA%B4%91%EB%AA%85%EC%97%AD) [층별 안내](https://www.gm.go.kr/pt/partInfo/tf/gmktx/PTMN381.jsp) | 아치형 유리벽과 철골 지붕 |
| 천안아산 | [외관](https://www.dtnews24.com/news/articleView.html?idxno=438068) [실내](https://ikkujun.com/1014) | 반복 아치와 상층 회랑 |
| 오송 | [외관](https://www.inews365.com/news/article.html?no=152277) [실내](https://inews365.com/news/article.html?no=628998) [배치](https://allads.imweb.me/30/?idx=455) | 휘어진 차양과 수평 조명 |
| 대전 | [외관](https://view.nate.com/travel/view/94899/) [실내](https://v.daum.net/v/20260329151426463) | 청색 창띠와 높은 기둥 |
| 김천구미 | [외관](https://www.imaeil.com/page/view/2024042321111927730) [실내](https://www.welfarehello.com/community/hometownNews/d0de0f59-77c1-4f07-bde5-edec094fb2d1) | 비대칭 흰색 외피와 격자 천장 |
| 동대구 | [외관](https://www.wallpaperflare.com/search?wallpaper=daegu) [실내](https://comple.co.kr/301) | 길게 휘는 유리면과 격자 보 |
| 경주 | [외관](https://ameblo.jp/q-bi/entry-12832940331.html) [실내](https://blog.naver.com/gillhwa/223627415323) [배치](https://findooh.co.kr/media-group/detail/fixed/156) | 부채꼴로 벌어지는 지붕 리브 |
| 울산 | [외관](https://4travel.jp/os_shisetsu/10414109) [실내](https://www.welfarehello.com/community/hometownNews/579087b6-c5c5-471a-85dd-abba1a2bc560) | 돌출 현관과 세로 기둥 |
| 부산 | [외관](https://silverkris221.livedoor.blog/archives/402888.html) [배치](https://meheartseoul.blogspot.com/2014/07/busan-station.html) | 곡면 정면과 맞이방 철골 |
| 용산 | [외관](https://world.nol.com/ja/content/pois/c1c28737-6329-4fbd-a8f0-94f27dd3e6b6) [배치](https://mo5.ch-crash.com/entry/%EC%9A%A9%EC%82%B0%EC%97%AD-KTX-%ED%83%80%EB%8A%94%EA%B3%B3%EC%9A%A9%EC%82%B0%EC%97%ADKTX%EC%97%B4%EC%B0%A8-%EC%8B%9C%EA%B0%84%ED%91%9C) | 원통형 유리 정면과 상층 회랑 |
| 공주 | [외관](https://firstage.ai/zh-tw/spots/gongju-station) [실내](https://firstage.ai/zh-tw/spots/gongju-station) | 낮고 긴 아치 지붕 |
| 익산 | [외관](https://www.welfarehello.com/community/hometownNews/45a08e21-1a45-4e92-9488-6755d69f9bee) [실내](https://www.welfarehello.com/community/hometownNews/815b7072-b35e-4ed4-acc4-df8871dded36) | 돌출 유리 상자와 기둥 |
| 정읍 | [외관](https://www.kric.go.kr/jsp/board/portal/sub05/res/themeEssayDetail.jsp?board_seq=2452) | 사선으로 벌어지는 출입구 지지대 |
| 광주송정 | [외관](https://4travel.jp/travelogue/11144726) [실내](https://www.kric.go.kr/jsp/board/portal/sub05/res/themeEssayDetail.jsp?board_cd=M020204&board_seq=4065&q_naGubunALL=all) | 곡면 유리벽과 상부 채광창 |
| 나주 | [외관](https://japanese.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=69877) [실내](https://www.kric.go.kr/jsp/board/portal/sub05/res/themeEssayDetail.jsp?board_cd=M020204&board_seq=4078&q_naGubunALL=all) | 단차가 있는 입면과 원형 조명 |
| 목포 | [외관](https://www.khan.co.kr/article/202312111551001) | 반복되는 낮은 아치 |
| 전주 | [외관](https://creatrip.com/zh-HK/blog/13161) [실내](https://4travel.jp/os_shisetsu/10428530) | 기와 박공과 격자 천장, 노란 좌석 |
| 남원 | [외관](https://www.welfarehello.com/community/hometownNews/09befada-c109-4840-95ab-ea4c25214601) [실내](https://firstage.ai/zh-tw/spots/namwon-station) | 기와 끝 곡선과 밝은 기둥 |
| 순천 | [외관](https://blog.naver.com/2yun_yun2/221641102574?viewType=pc) [실내](https://ittekuru.com/2020/05/17/rail-report-standard-class-on-the-ktx-from-suncheon-station-to-yeosu-expo-south-korea/) | 깊은 수평 처마와 유리면 |
| 여수엑스포 | [외관](https://ittekuru.com/2020/07/09/rail-report-first-class-on-the-ktx-from-yeosu-expo-station-to-suncheon-south-korea/) [실내](https://ittekuru.com/2020/07/09/rail-report-first-class-on-the-ktx-from-yeosu-expo-station-to-suncheon-south-korea/) | 입구 옆 수직 탑과 철골 천장 |
| 밀양 | [조감도](https://mobile.newsis.com/view/NISX20240513_0002733093) [실내](https://japanese.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=78475) | 신축 조감도에 따른 세로 차양 |
| 진영 | [외관](https://ko.wikipedia.org/wiki/진영역) [실내](https://www.welfarehello.com/community/hometownNews/217ca188-9b7b-41ff-8a39-0153bc8f8fc9) | 녹색 창과 황토색 세로 면 |
| 창원중앙 | [외관](https://triple.guide/attractions/5562db91-ae67-4bba-8d66-ac7942ecce7a) [실내](https://www.redaily.co.kr/news/articleView.html?idxno=4265) | 돌출 현관과 유리창 격자 |
| 창원 | [외관](https://firstage.ai/zh-tw/spots/changwon-station) [실내](https://www.welfarehello.com/community/hometownNews/1ecf60b9-c009-4e54-a308-fea64252bc04) | 곡면 정면과 하부 차양 |
| 마산 | [외관](https://blog.naver.com/korailblog/223214996181) [실내](https://blog.naver.com/base02014/223288417902) [역 구역도](https://blog.naver.com/korailblog/223214996181) | 높은 창과 매표 창구 |
| 진주 | [외관](https://triple.guide/attractions/6ba6f090-384c-47f0-aa1f-0cd85408fb68) | 긴 기와 처마와 붉은 기둥 |
| 수서 | [외관](https://m.ceoscoredaily.com/page/view/2021022313111368638) [실내](https://www.asiae.co.kr/en/article/2021012610450866298) [매장 배치](https://eticket.srail.kr/cms/archive.do?pageId=TE0305010000) | 흰색 비대칭 지붕과 지하 맞이방 |
| 동탄 | [진입부](https://hogangnono.com/community/apts-7390337) [실내](https://www.shinailbo.co.kr/news/articleView.html?idxno=1239074) [층별 안내](https://cardcarcare.com/%EB%8F%99%ED%83%84%EC%97%AD-%EC%A3%BC%EC%B0%A8%EC%9E%A5-srt-%EB%B0%8F-%EC%A3%BC%EB%B3%80-%EC%A3%BC%EC%B0%A8%EC%9E%A5-%EC%A3%BC%EC%B0%A8%EC%9A%94%EA%B8%88-%EC%A0%95%EB%A6%AC/) [매장 배치](https://eticket.srail.kr/cms/archive.do?pageId=TE0305020000) | 지하 진입부와 긴 상업 통로 |
| 평택지제 | [외관](https://pyeongtaekinsight.blogspot.com/2020/11/jije-station-srt-station-is-now.html) [실내](https://news.nate.com/view/20260216n07619) [매장 배치](https://eticket.srail.kr/cms/archive.do?pageId=TE0305030000) | 입면을 감싼 사각 틀과 넓은 중앙 통로 |
| 청량리 | [외관](https://www.kric.go.kr/jsp/board/portal/sub05/res/themeEssayDetail.jsp?board_cd=M020204&board_seq=2854&pageNo=8&q_naGubun=&q_naGubunALL=all&q_name=all&q_value=) | 나란한 유리면과 사선 골조 |
| 양평 | [외관](https://www.24news.kr/news/articleView.html?idxno=212793) [실내](https://firstage.ai/en/spots/yangpyeong-station) | 상부 단차와 유리 띠 |
| 만종 | [외관](https://triple.guide/attractions/1284c4fa-1f9e-4d93-9776-a58cc1024585) [실내](https://www.fnnews.com/news/202602131527563185) | 접힌 지붕과 목재색 벽 |
| 진부 | [외관](https://winterfriend.com/?bmode=view&idx=13570814) | 물결형 처마와 목재 보 |
| 강릉 | [외관](https://jonsewose.blogspot.com/2020/11/ktx.html) [실내](https://news.nate.com/view/20171105n06023) | 둥근 흰색 차양과 노출 철골 |
| 원주 | [외관](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/locIntrdnList.do?vcontsId=68262) | 기울어진 처마와 사선 창틀 |
| 제천 | [외관](https://www.welfarehello.com/community/hometownNews/4706e883-a339-4a92-bdee-04161611d4e4) [실내](https://m.joongdo.co.kr/view.php?key=20200531010010401) | 곡면 정면과 선형 조명 |
| 영주 | [외관](https://www.yeongnam.com/web/view.php?key=20230418010002322) [실내](https://www.welfarehello.com/community/hometownNews/0827a8b8-d989-4ddc-b43b-52b5dc3473c9) | 신역사의 세로 목재 차양 |
| 안동 | [외관](https://www.newspim.com/news/view/20201214000718) [실내](https://www.welfarehello.com/community/hometownNews/5158d896-577a-4411-b26a-d5137724c4f0) | 물결 지붕과 원형 조명 |
| 영등포 | [외관](https://www.newsworks.co.kr/news/articleView.html?idxno=503717) | 상업 건물에 붙은 수직 창 |
| 수원 | [외관](https://korea.kr/news/reporterView.do?newsId=148940348) [실내](https://commons.wikimedia.org/wiki/File%3A2009-09-25_-_Panorama_inside_Suwon_Station.jpg) | 둥근 외벽과 천장 조명 |
| 오산 | [외관](https://news.nate.com/view/20171101n32132) [실내](https://wikimapia.org/21672587/Osan-Station-Seoul-Subway-Line-1) | 환승센터의 접힌 지붕 |
| 평택 | [외관](https://www.stripes.com/branches/army/2024-11-19/army-soldier-assault-arrest-korea-15896902.html) [실내](https://www.welfarehello.com/community/hometownNews/5ce64e60-8eb5-47f9-a8e3-a295975d5f7c) | 상업시설 입면과 격자 천장 |
| 성환 | [외관](https://nuriwiki.net/wiki/%EC%84%B1%ED%99%98%EC%97%AD) | 중앙 아치창과 녹색 띠 |
| 천안 | [외관](https://ko.wikipedia.org/wiki/천안역) | 임시역사 기준 긴 창띠 |
| 전의 | [외관](https://www.sjpost.co.kr/news/articleView.html?idxno=54723) | 분홍색 박공과 낮은 처마 |
| 조치원 | [외관](https://www.welfarehello.com/community/hometownNews/59fa9702-e6d5-415d-99d7-f13f001a1a24) [실내](https://wikimapia.org/115990/Jochiwon-Korail-Station) | 끝이 들리는 곡선 처마 |
| 부강 | [외관](https://ko.wikipedia.org/wiki/부강역) | 분홍색 벽과 단차 있는 현관 |
| 신탄진 | [외관](https://www.welfarehello.com/community/hometownNews/%EC%97%AD%EC%82%AC%EC%99%80-%EB%AF%B8%EB%9E%98%EB%A5%BC-%EC%9E%87%EB%8A%94-%EC%97%AC%EA%B0%9D%EA%B3%BC-%EB%AC%BC%EB%A5%98%EC%9D%98-%EC%A4%91%EC%8B%AC%EC%A7%80-%EC%8B%A0%ED%83%84%EC%A7%84%EC%97%AD--7c68c353-2a1c-429b-9bb0-7181fee41a5f) [실내](https://www.welfarehello.com/community/hometownNews/11f93e4f-cbed-47a7-ad46-d8ab76f4de1f) | 붉은 테두리와 사각형 유리벽 |
| 옥천 | [외관](https://triple.guide/attractions/95310e2a-b879-4d30-98bd-e7aad7ba974b) [실내](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003201789) | 벽돌색 양 날개와 경사진 지붕 |
| 영동 | [외관](https://v.daum.net/v/XqbKRfsdTA) | 연속된 작은 아치 |
| 추풍령 | [외관](https://sisatoday.co.kr/article/179573451749891) | 비대칭 처마와 좁은 출입구 |
| 김천 | [외관](https://chueok.pics/p/Rina/724456724780867654) [실내](https://www.redaily.co.kr/news/articleView.html?idxno=3481) | 긴 창띠와 붉은 수평선 |
| 구미 | [외관](https://www.dkilbo.com/news/articleView.html?idxno=411103) [실내](https://www.lifegoodtimes.com/news/articleView.html?idxno=1545) | 큰 중앙 아치와 상층 회랑 |
| 왜관 | [외관](https://www.welfarehello.com/community/hometownNews/3f408dd6-9a49-412f-b730-e5c469dde32b) | 광장 쪽 시계 기둥 |
| 대구 | [외관](https://4travel.jp/os_shisetsu/10551798) [실내](https://vacuum.name/en/life/daegu.2022) | 상업시설의 청색 수직 창 |
| 경산 | [외관](https://winnerguy-football.tistory.com/122) [실내](https://trip.opqr.info/korea-05_gyeongsan-city/) | 수직 기둥과 유리 맞이방 |
| 남성현 | [외관](https://ko.wikipedia.org/wiki/남성현역) | 벽돌색 소형 역사와 중앙 현관 |
| 청도 | [외관](https://www.welfarehello.com/community/hometownNews/386ff9d4-ae8c-49fe-90d1-49fa4a1b7262) | 붉은 벽면과 가로 창 |
| 삼랑진 | [외관](https://blog.naver.com/btac228kc/223309451114) [실내](https://www.welfarehello.com/community/hometownNews/e1372b0b-89d0-4093-b35c-58a01c689bd9) | 긴 흰색 처마와 녹색 창 |
| 물금 | [외관](https://blog.naver.com/eyangsancity/223747318906) [실내](https://www.walkview.co.kr/7761) | 상부 아치창과 중앙 돌출부 |
| 구포 | [외관](https://blog.naver.com/ksug1119/223368176537) | 낮은 가로 띠와 밝은 벽 |
| 사상 | [외관](https://ko.wikipedia.org/wiki/사상역_%28한국철도공사%29) [환승 표지](https://vocus.cc/article/69e5a284fd89780001aaf11d) | 경부선 역사 사진 기준 박공 지붕 |
