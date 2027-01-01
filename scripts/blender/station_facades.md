# 역세권 건물 모델 / Station architecture

## 한국어

강남역은 지형과 주소를 가진 기존 건물에 외벽을 입힌다. 새 외벽의 층 높이는 보도와 지붕 사이에서 정하고 모서리는 이웃 면과 맞댄다. 대지와 1층 상점은 청크가 맡는다. 강남대로 376번, 374번, 372번은 이전 건물보다 넓은 상층부를 따로 만들고 아래 통로는 열어 둔다. 메리츠타워는 공중의 빈 공간을 남기기 위해 업무층 위의 두 날개와 덮개를 따로 그린다.

강남역 북쪽은 22개 건물을 네 구간으로 나눠 불러온다. 강남대로 412번과 422번의 곡면 전광판은 휘어진 모서리를 포함해 화면 폭을 잰다. 전광판에 나오는 공연과 풍경은 창작물이다. 419번은 게임의 한글 표기 원칙에 맞게 모서리 글자를 한글로 바꿨다. 확인하지 못한 간판, 지붕 정원 배치와 나무, 조명은 추정이다.

서초대로에서는 부띠크 모나코, 강남빌딩, 그레이츠 강남의 도로 쪽 입면과 뒷면을 나눠 만들었다. 부띠크 모나코는 저층부 네 층 위에서 23개 층의 윤곽을 나눠 15곳을 비웠다. 빈 공간의 층과 폭, 정원, 난간, 연결 통로 다섯 곳은 사진을 바탕으로 추정했다. 블렌더에서 쓰는 외곽선과 게임에서 착지를 판정하는 면은 같은 층별 도면을 쓴다.

테헤란로와 남쪽 골목 13동은 모델 다섯 개로 나누었다. 테헤란로 108, 111, 116, 119, 120번과 테헤란로4길 6번의 높이는 추정이다. 119번은 공사 중인 모습으로, 20층 계획을 바탕으로 84 m로 추정했다. 크레인 위치와 작업 진도는 추정이며 가로대 충돌은 열두 구간으로 단순화했다. 이전 건물 상점 일곱 곳은 이 부지에서 제외했다.

여의도 LG 트윈타워는 강 쪽의 계단식 입면과 두 동 사이의 저층부를, FKI타워는 접힌 외벽과 회관, 연결 통로를 같은 좌표로 만든다. 압구정로데오역 갤러리아 서관은 두 모서리를 감싸는 유리 원판과 야간 발광에 서로 다른 UV 좌표를 쓴다.

아래 출처의 높이와 외형을 참고했다. 대장에 없는 층별 높이와 옥상 설비, 외벽 깊이, 뒷면, 창문, 조명, 반사, 실내, 출입문 위치는 추정이다. 간판 데이터는 기존 상점 자료를 따르며 현 입점 여부는 별도로 확인되지 않았다. 화면 그림과 무늬는 코드로 그린다. 사진과 상표 이미지를 배포하지 않는다.

## English

Four street sections cover 22 buildings north of the station. The screen widths at 412 and 422 include their curved returns. The displays use original scenes and concert art. The vertical title at 419 uses Korean lettering for the game. Signs, planting, roof garden layouts and lighting are estimated unless documented.

In Gangnam, the chunk supplies the terrain, address, footprint, roof and street-level shops. Each facade meets the sidewalk and the existing roof. Upper floors at 376, 374 and 372 span a larger outline above an open passage. At Meritz Tower the worker builds two wings and a suspended roof above the offices to keep the sky window open.

On Seocho-daero, Boutique Monaco, Gangnam Building and Greits Gangnam have separate street and service elevations. Above Boutique Monaco's four-storey podium the contours of 23 floors leave 15 voids. The levels and widths of those voids, planting, railings and five crossings are estimates from photos. The cladding in Blender and the game's landing surfaces share the same floor plans.

Five models cover thirteen buildings along Teheran-ro and its southern side street. Heights at 108, 111, 116, 119 and 120 Teheran-ro and 6 Teheran-ro 4-gil are estimates. No. 119 depicts construction in progress, with an estimated height of 84 m based on a plan for twenty storeys. The crane position and stage of work are estimates. Twelve collision segments approximate the jib. Seven listings from the previous building were removed from the site.

The LG Twin Towers use a stepped profile facing the river and a lower glazed link. FKI Tower, its folded facade, conference hall and bridge share one local frame. At Galleria West, by Apgujeong Rodeo Station, the glass discs wrap around both corners with separate UV coordinates for the daytime finish and night lighting.

Heights and profiles are based on the sources below. Unpublished storey heights, rooftop equipment, facade depth, rear elevations, panes, lighting, reflections, interiors and door positions are estimates. Current occupancy has not been independently verified. Artwork and surface patterns are procedural. Photos and brand images are excluded.

## 제작 / Rebuild

저장소 루트에서 실행한다. Blender의 Python에 Pillow가 필요하다. 한글 글꼴은 Noto Sans KR 가변 글꼴을 사용하고 경로가 다르면 `STATION_FONT`로 지정한다. 일반 모델은 출력 인자로 GLB와 편집용 blend 경로를 차례로 지정할 수 있다. 게임에 이미 있는 건물 본체는 편집용 파일의 참조 컬렉션에 둔다.

Run from the project root with the Node dependencies installed. Use Pillow in Blender's Python and the Noto Sans KR variable font. Set `STATION_FONT` to its location if needed. The regular exporters accept optional output GLB and blend paths after `--`. Host masses supplied by the game appear in a reference collection in the editable file.

```sh
node scripts/fit-station-landmarks.mjs
node scripts/fit-gangnam-crossing.mjs
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/gen_a66_lg_twin_towers.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/gen_hero_fki_tower.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/gen_a50_galleria_west.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_crossing.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_avenue.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_south.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_seocho.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_yeoksam.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_pagoda.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_city.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_starplex.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_yuhwa.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_monaco.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_greits.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_cambridge.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_central.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_teheran.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_kb.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/station_gangnam_gukgiwon.py
blender -b --factory-startup --python-use-system-env --python-exit-code 1 -P scripts/blender/block_meritz.py -- public/models/heroes/meritz-tower.glb
node scripts/compress-heroes.mjs public/models/heroes/meritz-tower.glb
node scripts/watermark-assets.mjs --all
node scripts/fit-station-landmarks.mjs --check
node scripts/fit-gangnam-crossing.mjs --check
node tests/station-facades.mjs
node tests/gangnam-station.mjs
```

## 근거와 추정 / Sources and estimates

* [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright), [Geofabrik](https://download.geofabrik.de/asia/south-korea.html). 건물 외곽선과 일부 층 구분을 참고해 현 지형에 맞춰 단순화했다. Building footprints and parts were simplified to fit the existing terrain. LG ways 461308712 to 461308723, 384946742 and 462465102 to 462465131, FKI hall 681805214, Gangnam 561457411.
* [LG, Junglim](https://junglim.com/en/2022_lg-twin-towers-remodeling/), [SPACE](https://vmspace.com/eng/project/project_view.html?base_seq=MzUwOQ%3D%3D). 34층, 기존 144 m 높이를 유지했다. 34 floors, existing 144 m envelope.
* [FKI](https://hall.fki.or.kr/site/about/building.do), [Smith + Gill](https://www.smithgill.com/work/fki/), [Thornton Tomasetti](https://www.thorntontomasetti.com/project/federation-korean-industries-headquarters). 타워 245.47 m, 회관 곡면과 연결부는 추정이다. Tower 245.47 m, estimated hall curvature and link.
* [UNStudio](https://www.unstudio.com/projects/further/galleria-department-store-facade/), [Galleria](https://cdndept.galleria.co.kr/upload/official/promotion/mu/og/116524312/news/contentImage/ql116524377xf.jpg). 원판 4,330개의 배열과 색 변화는 추정이다. Estimated layout and colour sequence for 4,330 discs.
* 건축물대장 공개 항목과 높이, building register heights. [343 GANGNAM](https://zippoom.com/부동산/서울-서초구-서초동-343GANGNAM/aecizu) 99.9 m, [AHN385](https://xn--hq1bk10a0wb12g.kr/building/1000000000000006488555/) 77.8 m, [Opus 407](https://zippoom.com/부동산/서울-서초구-서초동-오퍼스407/4kprwo) 94.6 m, [DS Tower](https://zippoom.com/부동산/서울-서초구-서초동-ds타워/fqrl0r) 94.6 m, [8258](https://zippoom.com/부동산/서울-강남구-역삼동-강남8258빌딩/ol40q5) 72.2 m, [K-Square Gangnam 2](https://zippoom.com/부동산/서울-강남구-역삼동-케이스퀘어강남2/45879w) 98.79 m. 청크에는 0.1 m 단위로 저장한다. Chunk values are rounded to 0.1 m.
* 강남역 사거리 외관 참고, crossing elevations. [대각빌딩](https://junglim.com/daegak-building/), [미진프라자](https://data.si.re.kr/photo/06a07511db22000), [아라타워](https://www.ooh-wa.com/media/ooh-0356), [전광판 / Displays](https://motnt.kr/Article/?bmode=view&idx=13163569), [시계탑](https://drawingoffice.co.kr/building/742), [인춘재단](https://drawingoffice.co.kr/building/846), [강남A타워](https://cdn.zippoom.com/부동산/서울-강남구-역삼동-강남A타워/5ch676), [메디타워](https://www.drawingcorp.co.kr/office/201).
* 강남대로 외관 참고, avenue elevations. [Meritz](https://www.keatingarchitecture.com/meritz-securities-tower), [Polycor](https://www.polycor.com/projects/meritz-tower/), [베어스텔](https://bdlogin.co.kr/rent/25290), [YBM](https://drawingoffice.co.kr/building/948), [글라스타워](https://www.drawingcorp.co.kr/building/748), [DS](https://drawingcorp.co.kr/building/95), [서초현대](https://kbland.kr/se/c/1702), [홍우](https://www.drawingcorp.co.kr/building/735), [준빌딩](https://www.bluepinrealty.co.kr/buildings/역삼동-준빌딩), [8258](https://joa-office.co.kr/건물/역삼동/825-8), [케이스퀘어](https://dbritz.kr/prime-assets/?bmode=view&idx=123393960).
* 강남대로 남쪽, 건물 높이와 층수 / South of Gangnam Station, register heights and storeys. [DF](https://zippoom.com/부동산/서울-서초구-서초동-DFTower\(DF타워\)/x0g13t), [대우도씨에빛](https://zippoom.com/부동산/서울-서초구-서초동-대우도씨에빛/e52xdp), [363](https://zippoom.com/부동산/서울-서초구-서초동-363강남타워/89t2qr), [대우도씨에빛2](https://zippoom.com/부동산/서울-서초구-서초동-대우도씨에빛2/knt9gp/b), [화인](https://zippoom.com/부동산/서울-강남구-역삼동-FINETOWER/qhkq4t), [미왕](https://zippoom.com/부동산/서울-강남구-역삼동-미왕빌딩/bq42d0) 85.5 m, [대륭](https://zippoom.com/부동산/서울-강남구-역삼동-대륭강남타워/c5toiz), [370](https://heyzip.kr/building/1168010100108260023). 370번은 외관도 추정이다. The facade at 370 is an estimate.
* 서초동 입면 / Seocho elevations. [DF](https://drawingoffice.co.kr/building/847), [대우도씨에빛](https://www.bluepinrealty.co.kr/buildings/서초동-대우도씨에빛), [363](https://www.drawingcorp.co.kr/building/625), [정림건축, 도씨에빛2](https://junglim.com/daewoo-dossie-bit-ii/). 옥외계단 배치와 후면 곡률은 추정이다. Stair layout and rear curvature are estimates.
* 역삼동 입면 / Yeoksam elevations. [화인](https://drawingoffice.co.kr/building/1722), [동인](https://officefind.co.kr/역삼동826-22동인빌딩), [대륭](https://officefind.co.kr/역삼동826-20대륭강남타워), [미왕](https://www.drawingcorp.co.kr/building/728). [미왕 전광판 / Miwang display](https://adtype.work/gangnam-miwang-building-billboard-ad) 12.6 m x 17.3 m. 설치 높이는 추정이다. Mounting height is estimated.
* 강남대로 북쪽, 거리와 옥상 / North of Gangnam Station, street and roof photographs. [대동빌딩](https://drawingoffice.co.kr/building/584), [파고다와 양옆 건물 / Pagoda and neighbours](https://www.wonjinbeauty.com/en/about/location.php), [효봉빌딩](https://www.doctorbom.co.kr/), [주류성빌딩](https://drawingoffice.co.kr/building/974), [유화빌딩](https://drawingoffice.co.kr/building/963), [서산빌딩](https://drawingoffice.co.kr/building/968).
* 공개 건축물대장 높이 / Register heights. [만이빌딩](https://juso.zzxxccvv.com/a/서울/강남구/강남대로/428) 39.8 m, [442번](https://juso.zzxxccvv.com/a/서울/강남구/강남대로/442) 30 m, [스타플렉스](https://juso.zzxxccvv.com/a/서울/강남구/강남대로/438) 70 m, [점프밀라노](https://juso.zzxxccvv.com/a/서울/강남구/강남대로/432) 46.1 m.
* 옥외 화면 규격과 현장 사진 / Display dimensions and street views. [규정빌딩](https://www.paad.co.kr/media/kyujung-gangnam/) 28 x 8 m, [씨티빌딩](https://www.paad.co.kr/media/gvison-gangnam/) 24.4 x 8.6 m, [점프밀라노](https://adtype.work/gangnam-jump-milano-billboard-ad) 11.2 x 20 m, [스타플렉스](https://adtype.work/gangnam-gm-live-billboard-ad) 25 x 12 m. 설치 높이와 곡률, 지지대는 추정이다. Mounting heights, radii and supports are estimates.
* 서초대로 397 부띠크 모나코 / Boutique Monaco. [한국건축가협회, 층수와 비운 공간 / Korean Institute of Architects, storeys and voids](https://www.kia.or.kr/data/works.php?code=works&idx=15686&page=17&ptype=view), [대장 높이 / register height 105.9 m](https://zippoom.com/부동산/서울-서초구-서초동-부띠크모나코/xiq9mn), [저층부 / podium](https://images.skyscrapercenter.com/building/boutiquemonaco_base_mg.jpg), [모서리와 정원 / corner cuts and gardens](https://s3.amazonaws.com/images.skyscrapercenter.com/thumbs/31722_500x650.jpg).
* 서초대로 396 [강남빌딩 / Gangnam Building](https://www.drawingcorp.co.kr/building/216), [높이 / height 83.1 m](https://juso.zzxxccvv.com/a/서울/서초구/서초대로/396). 서초대로 398 [그레이츠 강남 / Greits Gangnam](https://www.shalphareit.com/kr/sub/portfolio/assets_detail.php?idx=240), [높이 / height 81.4 m](https://tong.teamtiger.co.kr/b/18729/).
* 테헤란로 입면과 출입구 / Teheran-ro elevations and entrances. [캠브리지 / Cambridge](https://www.shalphareit.com/kr/sub/portfolio/assets_detail.php?idx=242), [109번 / no. 109](https://gajaseoul.com/en/store/gattensushi_gangnam), [목화밀라트 / Mokhwa Millat](https://honorsgroupcorp.com/property/역삼동-목화밀라트-오피스텔-월세/), [강남역 센트럴 푸르지오 시티 / Central Prugio City](https://v.daum.net/v/20210530060513137), [역삼빌딩 / Yeoksam](https://drawingoffice.co.kr/insights/167), [동경빌딩 / Donggyeong](https://www.drawingcorp.co.kr/building/243), [상경빌딩 / Sanggyeong](https://www.drawingcorp.co.kr/building/430), [KB](https://www.drawingcorp.co.kr/building/2125).
* 테헤란로 대장 높이 / Teheran-ro register heights. [109](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/109) 40.2 m, [110](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/110) 83.6 m, [113](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/113) 83.6 m, [114](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/114) 80.9 m, [115](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/115) 66.3 m, [117](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/117) 85.8 m, [121](https://juso.zzxxccvv.com/a/서울/강남구/테헤란로/121) 55.7 m.
* 테헤란로 119 / 119 Teheran-ro. [20층 계획 / 20-storey plan](https://www.bluepinrealty.co.kr/buildings/역삼동-국기원가서리-신축), [공사 현장 사진 / site photograph](https://gall.dcinside.com/mgallery/board/view/?id=kcity&no=2404&page=1).
