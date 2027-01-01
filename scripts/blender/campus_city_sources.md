# 서울 대학 건축물 40동

이 묶음은 홍익대 홍문관과 기존 건물 39동의 외벽을 다룬다. 서울 소재 대학 전체의 건물 목록이 아니다. 별도의 정문, 신촌과 안암 등의 기존 랜드마크, 학교 단위 구역 모델과 겹치는 건물은 제외했다.

## 위치, 외곽선과 높이

- `campus_city_sites.json`의 `ck`는 `public/chunks`의 청크, `bi`는 건물 순번이다. `x,z`는 서울 원점 기준 동쪽, 남쪽 미터 좌표다. `pts`는 이 기준점에서 잰 원래 청크 외곽선이다. `front`는 그 배열에서 주 입면을 시작하는 변의 인덱스다.
- 건물 이름과 위치를 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [대한민국 2026-12-14 추출본](https://download.geofabrik.de/asia/south-korea.html)으로 대조했다. OSM은 ODbL 1.0이다. `source`의 w 뒤 숫자는 OSM way ID다. 가령 [홍문관 1441620363](https://www.openstreetmap.org/way/1441620363)이다. OSM의 이름 있는 건물 폴리곤과 게임의 청크 폴리곤을 같은 좌표계로 옮겨 겹친 면적을 합친 면적으로 나눴다. 선택한 쌍의 비율은 0.53~1.00이었다. 경계가 다른 경우 게임의 원래 벽을 따른다. 같은 지점의 서강대학교 복합관은 OSM [리치과학관](https://www.openstreetmap.org/way/367483783)으로 표기했다.
- `h`는 청크에 기록된 높이다. `demY`는 기준점, `grade`는 주 입면의 중앙 지표와 기준점의 높이 차다. 10m DEM 타일의 삼각 보간을 썼다. `top`은 기존 청크의 지붕 높이에서 `demY`를 뺀 값이다. 고도차가 크면 건물 높이와 달라진다. `base`는 경사 아래로 외벽을 연장하는 하단값이다. 벽면 단차, 창문 높이와 층수, 방향, 색상과 현판은 모형의 추정치다.
- 홍문관은 청크 `c_-10_3`의 89번 건물이었다. 원래 단일 폴리곤은 도로와 양쪽 인도를 가로막았다. 해당 자리의 기둥과 극장동, 표지석만 충돌체로 두고 공중 연결부 아래는 통과하도록 만들었다. `ry`는 +Z 입면을 홍대입구 방향으로 돌리는 라디안 값이다. 다른 39동은 청크의 원본 충돌과 지붕, 원거리 모델을 유지하며 GLB에는 외벽 위주로 담았다.

## 외관 참고

아래 Wikimedia Commons 사진은 보이는 비례와 특징을 확인하는 용도로만 사용했다. 사진과 학교 로고를 텍스처로 넣지 않았다. 다른 면과 표에 없는 건물은 청크 외곽선에 재료, 창호, 출입구를 추정하여 맞췄다. 사진을 대조한 건물도 실측 입면이 아니므로 모두 `approxFacade`와 `approxDims`를 표시한다.

| 학교 | 참고한 특징 | Wikimedia Commons 파일 |
| --- | --- | --- |
| 홍익대 | 앞뒤 연결부, 극장동, 세로명판, 정문 표석 | [거리 쪽](https://commons.wikimedia.org/wiki/File:Hongik_University_Gateway_from_Boulevard.jpg), [교정 쪽](https://commons.wikimedia.org/wiki/File:Hongik_University_Gateway_from_inside_campus.jpg), [정면](https://commons.wikimedia.org/wiki/File:Hongik_University_Gate.jpg) |
| 건국대 | 상허기념도서관 차양과 반복되는 수직 핀 | [도서관](https://commons.wikimedia.org/wiki/File:상허기념도서관_K148.jpg) |
| 광운대 | 화도관 박공과 중앙 아치창 | [화도관](https://commons.wikimedia.org/wiki/File:Kwangwoon_university1.jpg) |
| 국민대 | 북악관 띠창, 단부와 옥상 돌출부 | [북악관](https://commons.wikimedia.org/wiki/File:Bukak.jpg) |
| 동국대 | 명진관 중앙 탑과 석재 창틀 | [팔정도](https://commons.wikimedia.org/wiki/File:DONGGUK_UNIVERSITY_팔정도.jpg), [석재](https://commons.wikimedia.org/wiki/File:DONGGUK_UNIVERSITY.jpg) |
| 중앙대 | 본관 중앙과 양측의 서로 다른 박공 높이, 연속창 | [101관](https://commons.wikimedia.org/wiki/File:CAUbldg101.jpg) |
| 삼육대 | 100주년기념관의 두 겹 기둥과 낮은 현관 | [100주년기념관](https://commons.wikimedia.org/wiki/File:'100th_Anniversary_Memorial_Hall'_of_Sahmyook_University.jpg) |
| 성균관대 | 600주년기념관의 긴 차양, 유리와 석재 코어 | [비천당 뒤](https://commons.wikimedia.org/wiki/File:Sungkyunkwan_University_Bicheondang_and_600th_Anniversary_Hall.jpg), [도로 쪽](https://commons.wikimedia.org/wiki/File:600_Anniversary_Hall_%283%29.JPG) |
| 성신여대 | 상층 유리면과 옥상 교명 | [전경](https://commons.wikimedia.org/wiki/File:Sungshin1.jpg) |
| 한국외대 | 본관의 고전식 열주, 현관 박공과 상부 교명 | [서울캠퍼스](https://commons.wikimedia.org/wiki/File:Hankuk_University_of_Foreign_Studies,_Seoul_Campus.jpg) |
| 숙명여대 | 백주년기념관의 세 아치창과 지붕선 | [백주년기념관](https://commons.wikimedia.org/wiki/File:Centennial_Hall_at_SMU.JPG) |
| 명지전문대 | 본관 상단의 어두운 교명판과 작은 창 | [입구](https://commons.wikimedia.org/wiki/File:20100831_myongji_college.jpg) |
| 한국방송통신대 | 벽돌과 하부 유리의 재질 대비 | [캠퍼스](https://commons.wikimedia.org/wiki/File:Korea_National_Open_University.jpg) |

## 재생성

저장소 루트에서 Blender 4.3, Noto Sans CJK Bold와 프로젝트의 Node 의존성을 사용한다.

```sh
blender -b -t 1 --python-exit-code 1 -P scripts/blender/campus_city.py -- /tmp/city-campuses.json
node scripts/compress-heroes.mjs public/models/heroes/campus-city-*.glb
node tests/campus-city.mjs /tmp/city-campuses.json
node tests/campus-city.mjs
```

첫 번째 검사는 내보낸 배치값, 두 번째 검사는 게임에 등록된 배치값을 사용한다. 창문 불빛은 기존 랜드마크의 시간대 전환을 사용하며 실제 재실 측정값이 아니다. 건물별 애니메이션, 외부 텍스처, 실행 중의 글자 생성은 없다.
