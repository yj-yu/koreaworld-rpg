# 지방 어린이보호구역 접근로 / Regional school approaches

## 한국어

지방자치단체가 [전국어린이보호구역표준데이터](https://www.data.go.kr/data/15012891/standard.do)에 공개한 시설 좌표를 사용합니다. 공공데이터포털의 [파일 이용 조건](https://www.data.go.kr/data/15012891/fileData.do)은 이용허락범위 제한 없음입니다.

이번 내려받기 14,613행 중 지정 여부가 명시적으로 Y인 1,009행만 검토했습니다. 공란과 N은 제외합니다. 서울, 2025년 이전 자료, 주소의 시군구 또는 좌표를 확인할 수 없는 행과 중복을 제외한 815곳은 모두 2026년 기준입니다. 장소명, 주소 원문, 경찰서와 카메라 정보는 보관하지 않습니다.

원래 그리던 학교와 겹치지 않는 20개 시군구에 접근로 322곳을 추가합니다. 함평군 19곳, 함양군 6곳, 의성군과 봉화군 각각 5곳 등 7개 군에 43곳이 있습니다. 도로의 실제 지정 범위와 울타리, 표지판 위치는 알 수 없습니다. 게임에서는 시설 좌표와 같은 읍면동의 75m 이내에 있는 도로를 찾아 80m 길이, 30m 너비의 구역을 추정합니다. 노면과 표지판을 그릴 공간은 기존 렌더러가 확인합니다. 학교 담장이나 방지턱을 추정하는 데에는 이 지점을 사용하지 않습니다. 실도로의 속도 제한과 경계를 안내하는 데이터가 아닙니다.

통계청 SGIS 공공누리 제1유형 행정동 경계, vuski/admdongkor 가공 CC BY 4.0, ESA WorldCover 2021 CC BY 4.0, OpenStreetMap 기여자 및 Overture Maps 도로와 기존 학교 면 ODbL 1.0을 사용합니다. [행정구역 처리](REGIONAL-AREAS.md)와 [데이터 출처](../LICENSE-DATA.md)를 참고하세요.

## English

The public export contains facility points. Only an explicit Y in the designation field qualifies. Match the district in the address to the district of the point, including the combined Jeonnam and Gwangju label. Pick a non-bridge class 3 or 4 road segment within 75 m in the same town. Reject water and unknown land cover at the centre and ends of the estimate. Reserve clearance around existing school grounds and other approaches.

The KSZ1 prefix retains the original 5,818 rectangles and their order. An optional KSA1 section after the original records has the same count and 14-byte record layout. Older clients can read the original prefix. The playground builder still reads only school grounds. This change adds no legal speed-limit data or new school traffic schedules.

On the first regional trip the browser keeps one binary and stores cell links in unsigned 16-bit arrays. It decodes nearby rows through a fixed 256-slot cache. Seoul keeps its original IDs. The new points inform road paint and sign placement only. Fences and speed humps still use only original school grounds. Closing the last observer aborts pending reads and releases the index.

## 재생성 / Rebuild

Only the first command needs the network. Omit `--check` to refresh a snapshot or rebuild the supplement. A full rebuild from Overture via `scripts/build-school-zones.mjs --korea` also writes the supplement.

```sh
python scripts/regional-services/import-school-approaches.py --check
python tests/region-school-approaches.py
node scripts/build-school-approaches.mjs --check
node --test tests/region-school-approaches.test.mjs
node tests/school-zone.mjs
node tests/school-zone-speed.mjs
node tests/speed-humps.mjs
node tests/hump-ride.mjs
node tests/road-covers.mjs
```
