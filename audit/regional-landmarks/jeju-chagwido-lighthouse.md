# Jukdo Lighthouse on Chagwido / 차귀도 죽도등대

## Evidence and scale

The [Ministry of Oceans and Fisheries](https://www.mof.go.kr/doc/ko/selectDoc.do?bbsSeq=10&docSeq=68455&menuSeq=971) identifies the hilltop light renovated in 2015. Its [September 2026 poster, page 5, right](https://www.mof.go.kr/jfile/readDownloadFile.do?fileType=MOF_ARTICLE&fileTypeSeq=68455&fileNum=1#page=5) confirms the arch, open crown and projecting frame. The [Lighthouse Directory](https://www.ibiblio.org/lighthouse/krjeju.htm) distinguishes the 5 m round white tower M4255 from the offshore striped marker M4255.25. The 67 m focal plane is relative to sea level. The dimension used here is the rounded 5 m tower height. Its endpoint at the parapet is an interpretation.

The [secondary locator](https://librewiki.net/wiki/차귀도등대) gives 33°18′42.2″ N, 126°08′45.7″ E. Keep [126.146028, 33.311722] provisional and unplaced until a surveyed or georeferenced footprint confirms the center, door bearing and grade. Local +Z faces the door, Y=0 at the center of the foot. Estimated dimensions include a 2.58 m foot, 2.00 m neck, 1.10 m arch opening, 0.48 m door setback and 7.30 m overall height including the mast. The rear, exact opening count, frame azimuth and surface colors remain uncertain. The deck and operating light are outside this exterior.

## Approach and detail

The [July 2024 front view](https://v.daum.net/v/8bplQDsd4F) shows the low vent, projecting imposts and small slots above broad lower piers. The [July 2020 oblique](https://v.daum.net/v/20200711080126356) separates the vault from the tapered shaft and shows the frame projecting beyond the rim. Dates refer to publication. Only the original geometry is distributed. The generator reuses mesh helpers from the repository's Biyangdo script.

In the [trail render](jeju-chagwido-lighthouse-trail.jpg), check the widening foot, double neck molding, overhanging frame and offset lamp against the poster. The first pass showed too little frame beyond the rim and a shading seam above the arch. Turning the frame corner toward the approach and correcting the reveal normals resolved both in the repeat view. The [low oblique render](jeju-chagwido-lighthouse-crown.jpg) shows sky through both rows. After reimport, six short radial rays per modeled sector checked solid piers, open slots and raised sills. Front rays checked both jambs, leaf, soffit, arch and crown profile. The watermarked GLB measures 3.05 x 7.30 x 3.05 m in XYZ, 482,880 bytes, 11,042 triangles, three draws and zero textures.

## 근거와 검증

해양수산부 자료와 2026년 9월 포스터로 2015년에 개량된 차귀도 언덕 위 등대를 확인했다. 등대 목록의 흰 원형 등탑 높이는 5 m다. 해수면 기준 등화 높이 67 m와 구분했다. 난간 상단을 5 m로 잡은 해석과 하부 지름 2.58 m, 아치 폭 1.10 m, 문 후퇴 거리 0.48 m, 피뢰침 포함 높이 7.30 m는 추정이다. 임시 경위도 [126.146028, 33.311722]에서 기초 중심, 지면 높이와 출입구 방위를 확인하기 전까지 배치하지 않는다. 바닥 중심은 Y=0이며 문은 로컬 +Z를 향한다.

2020년 7월 사선 사진과 2024년 7월 정면 사진, 해양수산부 포스터에 맞춰 상부 틀이 양옆으로 돌출되도록 각도를 고치고 아치 위 음영 경계를 정리했다. 다시 불러온 모델에서 두 시점으로 외곽선을 살피고 광선으로 문과 아치, 상부 두 줄의 엇갈린 개구부를 검사했다. 뒤쪽 벽, 열 구간의 반복 수, 설비 배치와 색은 추정이다. 주변 데크와 점등은 제외했다.

## Entrance / 출입문

[Before](jeju-chagwido-lighthouse-door-before.jpg) and [after](jeju-chagwido-lighthouse-door-after.jpg) use the same 65 mm camera at Blender XYZ (0.52, -3.45, 0.85) aimed at (0, -0.90, 0.72). The [front published 29 July 2024](https://v.daum.net/v/8bplQDsd4F) shows light blades separated by shadow lines near the foot of the door and a round fitting above and left. The [oblique published 11 July 2020](https://v.daum.net/v/20200711080126356) confirms the low vent within the projecting arched surround. Capture dates are unknown. The former dark bars sat proud of an intact leaf. The revised leaf has a 0.31 x 0.22 m cut with five sloped blades and a 0.122 m round plate above it. Dimensions, blade count and boss profile are estimates. The alcove backs the slots. The interior is omitted.

The [approach](jeju-chagwido-lighthouse-trail.jpg) retains the taper, projecting arch and offset lamp. The [crown](jeju-chagwido-lighthouse-crown.jpg) shows the paired collars and alternating parapet openings. Neither reference establishes the rear spacing. Keep ten sectors provisional until a reverse view resolves the count. Blender reimport rays checked five blade edges, four recessed gaps, five adjacent leaf points and nine plate samples in addition to the arch, silhouette and 60 parapet checks. Removing one redundant ring on the straight drum brought the export to 478,600 bytes and 10,990 triangles with three draws and no images.

2024년 7월 29일 공개된 정면 사진에서 밝은 환기구 날개와 그 왼쪽 위 둥근 부속을 확인했다. 2020년 7월 11일 공개된 사선 사진에서도 아치 안쪽 문 아래에 환기구가 보인다. 촬영일은 미상이다. 문에 구멍을 내고 경사진 날개를 넣었다. 개구부 0.31 x 0.22 m와 날개 다섯 장, 원판 지름 0.122 m는 추정이다. 같은 시점에서 전후를 비교하고 다시 불러온 모형에서 문 23곳과 난간 60곳, 아치와 외곽선을 검사했다. 뒷면 사진을 확보할 때까지 난간 열 구간은 추정으로 둔다. 용량은 478,600바이트, 삼각형은 10,990개, 드로 콜은 3회다.

## Next revision / 다음 수정

Review [Beolgyo Honggyo in Boseong](boseong-beolgyo-honggyo.md). The [heritage record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123603040000&ctptUid=13898859669121200288) describes one dragon stone per arch. Match dated underside views to the unequal spans in the [August 2015 elevation](https://www.hiks.or.kr/HonamHeritage/28/read/493) before revising the repeated heads. Keep the bridge unplaced and within 1,203,872 bytes, 16,724 triangles and one draw.

다음은 보성 벌교 홍교다. 국가유산청은 각 홍예에 용두석 하나씩을 기록한다. 촬영일이 확인된 하부 사진을 2015년 8월 전경의 폭이 다른 홍예 세 곳과 대조한 뒤 용두 형상을 검토한다. 기존 용량과 삼각형 수, 드로 콜 한도와 미배치 상태를 유지한다.
