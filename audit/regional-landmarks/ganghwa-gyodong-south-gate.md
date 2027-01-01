# Gyodong Eupseong south gate, Ganghwa / 강화 교동읍성 남문 유량루

## Evidence and limits

The [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0005460) reports a passage 3.44 m wide, 3.85 m high and 3.14 m long, ten dressed arch stones, and a three by two bay pavilion restored in 2018. [Ganghwa County](https://www.ganghwa.go.kr/open_content/tour/tour/tourInfoDetail.do?tour_seq=39&tourdiv=all) identifies the south gate as 庾亮樓. The sign uses original simplified strokes read from right to left.

The [Incheon Tourism gallery](https://itour.incheon.go.kr/ssst/ssst/detail.do?cotId=ITD22012111135584797) shows the pavilion despite the older description of a bare arch. The [Seoul Shinmun bank view published 21 May 2026](https://www.seoul.co.kr/news/2026/05/21/20260521025001) independently shows the restored roof and upper steps. Capture dates are unknown. Only the geometry and vertex colors made in Blender are included.

The tourism locator [126.295374, 37.769524] is provisional. The local origin is the passage midpoint at ground level, +Y up and +Z toward the inscribed front. Verify the gate center, bearing, terrain and wall connections before placement. No runtime entry, collision or walk test. The model ends at the stairs and short wall returns. It excludes the surrounding rampart, approach fencing and freestanding signs.

## Comparison

- [Front](ganghwa-gyodong-south-gate-approach.jpg) and [tourism front photograph](https://itour.incheon.go.kr/common/viewImg.do?imgId=DBI22012111190192659). Four post lines frame a wider central bay. The outer bays appear about 0.55 of the center bay. The estimated spacing is 2.02, 3.60 and 2.02 m. The roof has raised corners and a shorter, upswept ridge. The two projecting blocks have a central notch. Their interpretation as drains and the 0.12 m channel depth are estimates.
- [Arch](ganghwa-gyodong-south-gate-arch.jpg) and [oblique photograph](https://itour.incheon.go.kr/common/viewImg.do?imgId=DBI22012111190192847). Two jamb courses carry a darker ring against pale masonry. The joint at the crown separates the middle pair. The 1.39 m spring height follows the apparent jamb to opening ratio. The elliptical profile, inner vault seams and masonry colors are estimates. Weathering and engraved stone inscriptions are omitted.
- [Bank](ganghwa-gyodong-south-gate-bank.jpg) and [rear photograph](https://itour.incheon.go.kr/common/viewImg.do?imgId=DBI22012111190193841). The end gable rises over the low hip. The first isolated model left the steps unsupported beyond the arch block. Short masonry returns now support both flights. The mirrored seven steps, bank cutoff, 4.78 m deck, painted brackets and overall 15.92 x 9.26 x 5.69 m XYZ bounds are estimates.

Run `blender -b -P scripts/blender/gen_hero_ganghwa_gyodong_south_gate.py -- --review`. Blender 5.3 reimported the watermarked GLB. Rays checked width and crown at three depths, both jamb faces, three clear through lines, ten faces and nine recessed joints on each ring, both channel lips and beds, three open front bays and lifted ridge ends. The export uses 1,314,276 bytes, 19,386 triangles, one draw and no images.

## 근거와 확인 범위

한국민족문화대백과사전은 개구부 폭 3.44 m, 높이 3.85 m, 길이 3.14 m와 홍예석 10개를 기록한다. 2018년 복원된 문루는 정면 세 칸, 측면 두 칸이다. 강화군이 기록한 유량루 이름을 오른쪽부터 간략한 획으로 그렸다. 인천투어 설명에는 문루가 없다고 나오지만 사진과 2026년 5월 21일 서울신문 보도에서 팔작지붕과 계단이 보인다. 촬영일은 미상이다. 사진은 눈으로만 대조했다.

인천투어 좌표 [126.295374, 37.769524]는 임시 위치다. 통로 중앙 지면이 원점이며 +Y는 위, +Z는 현판 쪽이다. 중심과 방위, 지면 높이, 성벽 연결을 확인할 때까지 배치하지 않는다. 게임 내 충돌과 보행은 확인하지 않았다. 주변 성벽 전체와 울타리, 안내판, 홍예석 명문은 생략했다.

정면 사진에서 양옆 칸은 가운데 칸 폭의 약 55%로 보여 기둥 간격을 2.02, 3.60, 2.02 m로 추정했다. 홍예 양쪽 돌의 홈을 깊이 0.12 m인 배수로로 해석했다. 사선 사진에서 두 단의 기단석과 정상부 줄눈을 확인했다. 홍예 시작 높이 1.39 m, 곡률과 안쪽 줄눈은 추정이다. 뒤에서 보니 처음에는 계단 끝이 떠 있어 양쪽에 짧은 석축을 덧댔다. 일곱 단 계단, 석축 끝, 마루 높이 4.78 m, 단청과 전체 XYZ 크기 15.92 x 9.26 x 5.69 m는 추정이다.

블렌더에서 내보낸 파일을 다시 열어 세 깊이에서 폭과 높이를 확인했다. 통로 길이와 관통 여부, 양면 홍예석 각 10개와 줄눈 각 9곳, 두 배수 홈, 정면 세 칸과 용마루 양끝을 광선으로 검사했다. 1,314,276바이트, 삼각형 19,386개, 그리기 1회이며 이미지는 없다.

## Reproducibility / 재생성 확인

Two Blender 4.3.2 exports produced the same watermarked GLB. Compared with the earlier Blender 5.3 study, positions, normals and triangle indices match. The largest linear vertex color difference is under 0.00000003. The checks cover the arch, recessed joints, two drainage channels, seven steps at either end and the open pavilion.

Blender 4.3.2에서 두 번 내보낸 파일이 일치했다. 기존 Blender 5.3 비교본과 정점 위치, 법선, 삼각형 인덱스가 같다. 선형 정점색 차이는 0.00000003 미만이다. 홍예와 줄눈, 두 배수 홈, 양쪽 일곱 단 계단과 문루의 열린 칸을 확인했다.
