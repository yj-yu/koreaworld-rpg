# 영덕군 보호수 좌표 검증 / Yeongdeok village trees

Before `c86b06c20209d51a7eb4f0e05f62e8b4c9aa839c`

After `6d63da2f93389d834731f072f46e05d9040308eb`

본 화면을 촬영한 뒤 main의 750caa8fdeb2cc820291e4ce5a963c1138cf3eaf에서 기여자 기록만 바뀌었습니다. 비교에 쓰인 지도 파일은 동일합니다.

The subsequent main revision 750caa8fdeb2cc820291e4ce5a963c1138cf3eaf changed credits only. All visual inputs match the captured baseline.

한국어 Chrome에서 같은 좌표와 배율로 영덕군 보호수 지도를 비교했습니다. 창수면, 지품면, 강구면, 남정면의 느티나무를 확인했습니다. PC 화면은 1280x720, 터치 입력을 켠 모바일 화면은 390x844입니다.

The comparison shows four Yeongdeok village zelkovas at verified register coordinates. Chrome used Korean labels, identical map centers and zoom, a 1280x720 desktop and a 390x844 touch viewport.

실제 지역 지도 렌더러에 각 커밋의 지형, 도로, 지명과 지역 표지 파일을 불러왔습니다. 플레이어, HUD, 별도 작업자가 그리는 건물과 상점은 비교 대상에서 제외했습니다.

The ui:visual scenario loads each revision’s regional map renderer, terrain, roads, base names and local sheets. The isolated canvas excludes the player, HUD, hero markers and worker-rendered buildings and shops. No whole-game or physical handset comparison is implied.

### 창수면 창수리 / Changsu-ri

(199978, 107854) , 0.113 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![changsu pc before](changsu/pc-before.png) | ![changsu pc after](changsu/pc-after.png) | ![changsu pc diff](changsu/pc-diff.png) |
| mobile 390×844 | ![changsu mobile before](changsu/mobile-before.png) | ![changsu mobile after](changsu/mobile-after.png) | ![changsu mobile diff](changsu/mobile-diff.png) |

### 지품면 신양리 / Sinyang-ri

(205407, 125923) , 0.113 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![sinyang pc before](sinyang/pc-before.png) | ![sinyang pc after](sinyang/pc-after.png) | ![sinyang pc diff](sinyang/pc-diff.png) |
| mobile 390×844 | ![sinyang mobile before](sinyang/mobile-before.png) | ![sinyang mobile after](sinyang/mobile-after.png) | ![sinyang mobile diff](sinyang/mobile-diff.png) |

### 강구면 화전리 / Hwajeon-ri

(209370, 132817) , 0.113 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![hwajeon pc before](hwajeon/pc-before.png) | ![hwajeon pc after](hwajeon/pc-after.png) | ![hwajeon pc diff](hwajeon/pc-diff.png) |
| mobile 390×844 | ![hwajeon mobile before](hwajeon/mobile-before.png) | ![hwajeon mobile after](hwajeon/mobile-after.png) | ![hwajeon mobile diff](hwajeon/mobile-diff.png) |

### 남정면 부경리 / Bugyeong-ri

(211116, 143958) , 0.113 px/m

| 화면 / Screen | Before | After | Diff |
|---|---|---|---|
| pc 1280×720 | ![bugyeong pc before](bugyeong/pc-before.png) | ![bugyeong pc after](bugyeong/pc-after.png) | ![bugyeong pc diff](bugyeong/pc-diff.png) |
| mobile 390×844 | ![bugyeong mobile before](bugyeong/mobile-before.png) | ![bugyeong mobile after](bugyeong/mobile-after.png) | ![bugyeong mobile diff](bugyeong/mobile-diff.png) |
