# 명동예술극장 / Myeongdong Theater

명동역 6번 출구에서 명동8길을 따라 올라오면 명동길을 만나는 북쪽 모서리에 극장이 있다. [국립극단 오시는 길](https://www.ntck.or.kr/ko/information/location)의 335m 안내와 지도 핀을 [시설소개](https://www.ntck.or.kr/ko/information/facilities)의 1층 매표소, 2~4층 객석, 5층 사무실 배치와 함께 참고했다.

[주간 정면 사진](https://commons.wikimedia.org/wiki/File:National_Theater_Company_of_Korea,_MyeongDong_Theater.jpg)에서 정면 세 줄의 창과 원창, 메달 장식 기둥, 낮은 아치형 매표창과 한영 극장명을 확인했다. [공식 야간 사진](https://www.ntck.or.kr/assets/images/guide/slide_img_01.png)의 녹색 장식 조명, 황금색 객석 창, 청백색 차양과 [로비](https://www.ntck.or.kr/assets/images/guide/slide_img_04.png)의 목재 천장과 석재를 바탕으로 재질을 그렸다. 사진과 공연 포스터는 배포 파일에 포함하지 않는다.

The theater faces the corner of Myeongdong-gil and Myeongdong 8-gil, north of exit 6. The [NTCK map](https://www.ntck.or.kr/ko/information/location) pin is interpreted as EPSG:5179 and checked against the named building in Overture Maps (`cdaeddd2-a829-4d6c-be50-378f52d73884`, local release 2026-11-18.0, includes © OpenStreetMap contributors, ODbL). Street alignment follows the mapped northbound axis. On the west, the inset return preserves the existing adjoining shop. On the east the canopy stops clear of the lane. Neither the underlying shop records nor the public roads are replaced.

[Daylight reference](https://commons.wikimedia.org/wiki/File:National_Theater_Company_of_Korea,_MyeongDong_Theater.jpg) and [night reference](https://www.ntck.or.kr/assets/images/guide/slide_img_01.png) guide the three stacks of windows, roundels, relief, lettering, ticket windows and blue canopy. The [floor guide](https://www.ntck.or.kr/ko/information/facilities) places the ticket office on the first floor, auditorium on levels two to four and offices above. All surface artwork is procedural. Photos and show graphics are excluded.

[해질녘 모습](https://commons.wikimedia.org/wiki/File:Myeongdong,_Seoul_-_Myeongdong3165.jpg)에서 위층 유리창 아래 좁은 붉은 띠와 창의 푸른빛을 확인했다. 극장 출입구와 명동8길이 이어지도록 지형의 국지적 급경사를 완화했다. 보행면의 경사는 실측값이 아니다.
The [dusk view](https://commons.wikimedia.org/wiki/File:Myeongdong,_Seoul_-_Myeongdong3165.jpg) informs the red edge below the cooler office glazing. Grades on the approach are estimates that smooth a local spike in the game terrain.

지상 5개 층과 정면의 특징은 자료에서 확인했다. 높이, 후면, 서측 날개, 지붕 설비와 조명의 강도는 추정이다. 기단 높이는 게임 지형에 맞췄다.
Height, rear mass, west return, rooftop plant, ornament dimensions and light levels are estimates. The plinth follows the game terrain. This is an exterior model.

## 다시 만들기 / Rebuild from the repository root

```sh
node scripts/grade-myeongdong-theater.mjs
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/myeongdong_theater.py
node scripts/fit-myeongdong-theater.mjs
node scripts/fit-myeongdong-theater.mjs --check
node tests/myeongdong-theater.mjs
```

전용 랜드마크 로더가 Meshopt를 해제한다. 기존 프로젝트의 에셋 지문 절차로 완성된 GLB를 등록하고 검증한다.
The dedicated landmark loader decodes Meshopt. Apply the project asset watermark and verify the registered GLB after export.
