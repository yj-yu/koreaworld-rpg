# 서울 5대 궁궐 보행 검증 / Seoul palace walks

기준 커밋 0bec7299e6a51a8f27d294467782bb0a7b29c496. 게임 외부 공간 기준이며 실내와 출입 통제는 검증 대상에서 제외했다.

| 장소 | 주 동선 | 별도 구간 |
| --- | --- | --- |
| 경복궁 | 광화문 쪽에서 흥례문과 근정문을 지나 근정전 앞 | 경회루 접근로 일부 |
| 창덕궁 | 돈화문에서 금천교 방향으로 돌아 인정전 앞 | 부용지 일대 |
| 창경궁 | 홍화문에서 서쪽 명정전 앞 | 춘당지 일대 |
| 덕수궁 | 대한문에서 중화전 앞 | 석조전 정면 계단 |
| 경희궁 | 흥화문에서 숭정문과 숭정전을 거쳐 자정전 앞 | 태령전 접근로와 동쪽 금천교 |

## 재현 / Reproduction

Run Vite and use the actual local URL. Install Playwright Chromium first if needed.

    node scripts/palace-walks.mjs http://127.0.0.1:5273/ build/main-walks
    node scripts/palace-walks.mjs http://127.0.0.1:5273/ build/garden-walks buyongji chundangji seokjojeon gyeonghoeru taeryeongjeon

Each route teleports to its start, then turns the camera and holds W + Shift through the game simulation. Each leg must finish in walk mode within 0.5 game metres. The script saves frames and walks.json. The recorded run used Chromium SwiftShader and smaller 700×420 captures for the supplementary tests. This checks ground traversal, not frame rate or surveyed accuracy.

11개 경로 67개 목표점에서 약 1,718m 이동했다. 석조전은 최초 시험에서 현관 충돌 영역까지 진입하려다 막혔다. 계단 16단에 보행면을 추가하고 현관 벽 앞 계단 상단에서 시험을 끝냈다. 경희궁 금천교 난간 회전 보정 후 해당 다리도 다시 건넜다. 동선별 시작 위치가 다르다. 후원 전체, 모든 샛길, 실제 개방 구역과의 일치는 확인하지 않았다.

## 근거 및 한계 / References and limits

- [궁능유적본부 창덕궁 안내](https://royal.khs.go.kr/ROYAL/contents/R701000000.do?menuId=03_02_03&schGroupCode=cdg)와 인정전 월대의 난간 유무를 대조했다.
- [한국민족문화대백과사전 숭정전](https://encykorea.aks.ac.kr/Article/E0032098), [서울역사박물관 경희궁](https://museum.seoul.go.kr/www/intro/annexIntro/annex_20/annex_20_04.jsp?sso=ok)을 참고했다. 숭정전은 단층으로 수정했다. 경희궁 부속 전각, 행각의 높이와 세부 장식은 추정치다.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Ways 196071778, 196072055, 768444112, 381956900, 779290371, 613392480, 380863312. 지도에 나타난 문, 다리, 연못의 위치 및 기존 게임 지형을 참고했다.
- 모델은 게임용으로 단순화했다. 재질 표현은 절차적으로 생성하며 사진 측량과 건물별 실측 검증은 수행하지 않았다. 기존 수목과 수면은 그대로 사용했다.
- Keep the hero GLBs and their collision data in public/data/landmarks-meta.json together. The palace generator produces court and bridge platforms. Gyeonghuigung and Seokjojeon have separately authored platforms in the metadata.

## 현장 투어 / On-site guide

웹 게임에서 보행 상태로 주 동선의 기준점 85m 안이나 별도 산책 코스 기준점 26m 안에 들어가면 가까운 코스를 제안한다. 시작하면 가까운 경유점을 선택한다. 해설과 진행률을 확인하면서 직접 이동하거나 다음 지점까지 자동으로 걸을 수 있다. 자동 걷기는 걸음마다 기존 보행 물리와 충돌 처리를 거친다. 이동 키, 다른 창, 수동 중지, 정체가 발생하면 멈춘다. 경로 밖의 임의 위치에서 장애물 우회는 보장하지 않는다. 종료하면 해당 구역을 나갔다가 다시 접근할 때까지 재표시를 억제한다. 코스 진행은 세션 내 임시 상태다.

The 5 main routes have 21 interpretive stops. Six shorter walks add 13 stops. They are separate trails. Localized text and camera cues are available in English and Korean. No real tickets are sold, no in-game fee applies, and guidance does not model opening hours or admission permissions. The web guide does not change saved characters or travel rights.

PowerShell, after starting the local server

    node scripts/palace-guide-ui.mjs http://127.0.0.1:5273/
    $env:PALACE_GUIDE='1'
    node scripts/palace-walks.mjs http://127.0.0.1:5273/ build/guided
    $env:PALACE_GUIDE='auto'
    node scripts/palace-walks.mjs http://127.0.0.1:5273/ build/automatic
    Remove-Item Env:PALACE_GUIDE

The UI fixture checks language, layout bounds, progress, interruption and resumption on a flat test surface. The browser test uses game terrain. Auto mode clicks the walking control once per stop and advances the game's own movement simulation.

### 입구 및 담장 / Entrance evidence

© OpenStreetMap contributors, ODbL. The offsets in src/palace-entrances.json use the first point of each main route. Counter locations reference way 609871494, way 986085456 and nodes 6423410667, 3841651691, 6414256223. Additional wall segments reference ways 370282516, 236942288, 788189946, 788189947, 381941848 and 381941854. The runtime builds instanced masonry, ridge tiles and counters. Matching horizontal footprints are in public/data/landmarks-meta.json. Retain both if editing these entrances. Keep the original route origins when editing stops.

[서울역사박물관의 경희궁 관람 안내](https://museum.seoul.go.kr/www/intro/annexIntro/annex_20/annex_20_01.jsp?sso=ok)를 참고해 무료 관람 장소에는 게임용 안내판을 설치했다. 실제 매표 창구의 수, 창호와 지붕, 담 높이, 안내판 위치, 단청 문양은 추정 표현이다. 매표소는 외관만 구현했다. 기존 담장과 연결하는 일부 구간을 보완했으며 전 구간의 연속성을 실측하지 않았다.

## 국가유산청 3D 자료 / Korea Heritage Service assets

Korea Heritage Service, Digital Heritage Service, KOGL Type 1. Geometry, material, scale and encoding adapted for play. The tree positions, slopes, bridge recesses and interior interactions are visual estimates.

국가유산청 국가유산 디지털 서비스 , 공공누리 제1유형 , 게임용으로 형상, 크기, 재질 및 압축 방식 변경

https://www.kogl.or.kr/info/licenseType1.do

- gyeonghoeru.glb [경복궁 경회루](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13984207324387057553&order=1&type=1)
- myeongjeongjeon.glb [창경궁 명정전](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891610557028617&order=1&type=1)
- junghwamun.glb [덕수궁 중화문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891593488014518&order=1&type=1)
- junghwajeon.glb [덕수궁 중화전](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891593718014940&order=1&type=1)
- okcheongyo.glb [창경궁 옥천교](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891610969029048&order=1&type=1)
- honghwamun.glb [창경궁 홍화문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891611940029834&order=1&type=1)
- changdeok-bridge.glb [창덕궁 금천교](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891666075069077&order=1&type=1)
- donhwamun.glb [창덕궁 돈화문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891678090078436&order=1&type=1)
- injeongmun.glb [창덕궁 인정문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891691782088273&order=1&type=1)
- gwanghwamun.glb [경복궁 광화문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13928228084127100040&order=1&type=1)
- heungnyemun.glb [경복궁 흥례문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13984207351093076980&order=1&type=1)
- deoksu-bridge.glb [덕수궁 금천교](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891581027005252&order=1&type=1)
- fence.glb [덕수궁 담장](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891586452009134&order=1&type=1)
- public/palaces/deoksu-wall.jpg: 위 덕수궁 담장 모델의 색을 정면과 위에서 찍은 그림 / the colours of the wall model above, taken square on (`scripts/bake-palace-wall.mjs`)
- public/models/heroes/palace-gate-{daehanmun,donhwamun,injeongmun,junghwamun}.glb: 이 목록의 대한문, 돈화문, 인정문, 중화문 실측 모델에서 만든 가벼운 사본 / light copies made from the surveys of these four gates in this list (`scripts/bake-palace-gate.mjs`)
- daehanmun.glb [덕수궁 대한문](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891580557004973&order=1&type=1)
- seokjojeon.glb [덕수궁 석조전](https://digital.khs.go.kr/heritage/catalogDetail.do?id=13999891579367004088&order=1&type=1)

## Browser checks / 브라우저 검사

Use a running Vite dev server and Chromium. These scripts require WebGL, a local server URL, and a writable capture directory. The model and ground tests run without a browser.
개발 서버를 실행하고 아래 명령으로 실내, 동선, 사진 시점과 투어 화면을 확인합니다.

    node scripts/palace-guide-ui.mjs http://127.0.0.1:5273/
    node scripts/hall-walk.mjs http://127.0.0.1:5273/ build/halls
    node scripts/heritage-walk.mjs http://127.0.0.1:5273/ build/heritage
    node scripts/photo-check.mjs http://127.0.0.1:5273/ build/photos
    node tests/palace-grounds.mjs
    node tests/palace-portals.mjs
