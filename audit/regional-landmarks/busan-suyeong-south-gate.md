# Suyeong Historical Park south gate, 부산 경상좌수영성 남문

## Evidence and scale

The [Korea Heritage Service listing](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2112100170000) supplies the park address and provisional longitude and latitude [129.115041027175, 35.1704521550311]. [Busan's landscape inventory](https://www.busan.go.kr/depart/ablandscape03/333494) traces the move via the school to the park and describes separate front and back arches and paired guardians. The [district guide](https://www.suyeong.go.kr/down/suyeong/05_haengjeong/suyeong_history_visit_2018.pdf#page=22) places the gate at the east entrance. The historic name does not establish the present bearing.

[Busan's city paper](https://www.busan.go.kr/news/totalnews01/view?dataNo=61121) reports 1.3 m base stones and about 10 m of wall around the arch. I used the former for the exposed jamb above the threshold and interpreted the latter as roughly the whole front. Both interpretations need a survey. The [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0031568) describes a stone gate without a pavilion. Its 64 square metres describe an area and do not determine the depth.

## Entrance and carving

[First blockout](busan-suyeong-south-gate-baseline.jpg) / [Final approach](busan-suyeong-south-gate-approach.jpg) / [Heritage front photograph, date unknown](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1636649.jpg)

From the stepped entrance, the opening looks about twice as wide as the straight jamb is tall. I read five wedges on either side of the central stone. The modeled 2.60 m opening and eleven wedges per ring are visual interpretations. The [park photo series published 4 February 2014](https://okgolf0820.tistory.com/5465177) shows sky beyond a single ring in the oblique view, three low wall courses and one raised block beside each spring. The [high view](busan-suyeong-south-gate-rings.jpg) checks the open interval and staggered wall joints. The initial full-depth wall blocks were subdivided. The [guardian view](busan-suyeong-south-gate-guardian.jpg) checks the lowered haunches, projecting paws and inward head turn against the paired side photographs. The carving is simplified. The photographs were consulted visually only.

The exported envelope is 10.27 m wide, 3.55 m high and 5.02 m deep. All are model estimates. Ring spacing, hidden joints, wall ends, wear and step depths remain uncertain. The freestanding markers and park stairs beyond the gate are outside the model. Local +Z faces the posts. The ground origin lies under the passage midpoint. No placement or gameplay access test until center, grade and bearing are verified.

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_busan_suyeong_south_gate.py -- --review`. Reimport rays check both crowns, soffits, shoulders, the open center, passage clearance and both head and back heights.

## Next revision

[Jecheon Cheongpung Hanbyeongnu](jecheon-cheongpung-hanbyeongnu.md) is next. Use the [heritage record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123305280000&ctptUid=13898859670490200399) and relocated-site front and oblique views to check the four by three main bays and three by one wing. Compare the floor and bracket heights where the stair roof meets the main eaves before changing geometry.

## 한국어

수영사적공원 동쪽 입구로 옮겨진 남문을 모델링했다. 국가유산포털 좌표는 임시 위치다. 부산시보가 기록한 기단석 높이 1.3 m를 문 옆 기둥돌에 적용하고 좌우 성벽 약 10 m를 전체 폭으로 해석했다. 모형 폭 10.27 m, 높이 3.55 m, 깊이 5.02 m와 통로 폭 2.60 m는 추정값이다.

국가유산포털 정면 사진과 2014년 2월 4일 공개된 공원 사진을 보고 앞뒤 홍예 사이의 빈 공간, 어깨돌과 양쪽 박견의 자세를 대조했다. 성벽 돌을 깊이 방향으로 나누고 박견의 몸을 낮췄다. GLB를 다시 불러와 홍예와 통로, 박견 높이를 검사했다. 뒤쪽 줄눈, 계단 깊이, 조각과 색은 추정했다. 원점은 통로 중앙 지면이며 +Y가 위, +Z가 박견 쪽이다. 중심점과 지면, 방위를 확인할 때까지 배치하지 않는다.

다음 검토 대상은 제천 청풍 한벽루다. 이건한 현장의 정면과 사선 사진으로 본채 4칸과 3칸, 익랑 3칸과 1칸의 구성을 확인하고 두 지붕이 만나는 곳의 마루와 공포 높이를 비교한다.
