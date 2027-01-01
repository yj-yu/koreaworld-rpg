# koreaworld-rpg 전국 NPC 400만 명 v1

게임용 합성 인구다. 실제 거주자, 재학생 또는 직원 정보가 아니다. 위치와 관계 배정은 추정치이며 게임 엔진에는 아직 연결하지 않았다.

## 파일 사용법

npcs_1.parquet부터 npcs_4.parquet까지 각각 기존 npc_id 순서로 100만 명씩 담았다. 가족이 파일 경계를 넘을 수 있어 네 파일을 함께 읽는다. DuckDB에서 다음 예시를 실행할 수 있다.

```sql
CREATE VIEW npc AS SELECT * FROM read_parquet('npcs_*.parquet');
SELECT n.npc_id, n.name, n.age, n.household_id, n.unit_no,
       b.dong, b.lon, b.lat, w.lon AS work_lon, w.lat AS work_lat,
       s.school_name, i.source_file, i.row_index, n.nemotron_uuid
FROM npc n
JOIN 'buildings.parquet' b ON n.home_building_id=b.building_id
LEFT JOIN 'buildings.parquet' w ON n.workplace_id=w.building_id
LEFT JOIN 'schools.parquet' s ON n.school_id=s.school_id
LEFT JOIN 'nemotron_index.parquet' i ON n.nemotron_uuid=i.nemotron_uuid
WHERE n.household_id=(SELECT household_id FROM npc WHERE npc_id=1);
```

- npc_id는 이전 버전의 고유 번호다. 이름은 바뀔 수 있다. routine_seed는 행동 생성용 정수다.
- 성인 3,429,834명은 원본 속성 제공자의 nemotron_uuid를 갖는다. 원본 997,340명을 여러 번 참조한다. 이름, 가족, 연령, 상세 이력은 원문과 다를 수 있다. 19세 미만에게는 UUID가 없다. source_로 시작하는 필드는 기존 표본 정보다. 현재 관계와 주거지는 연결 필드가 우선한다.
- nemotron_index.parquet에는 원본 100만 명 전부의 파일명과 0부터 시작하는 행 번호가 있다. 아래에 명시한 버전의 data 폴더에서 해당 파일을 읽어 uuid가 같은지 확인한 다음 persona, professional_persona, family_persona 등을 가져온다. 긴 원문은 이 배포본에서 제외했다.
- household_id는 대표 NPC의 번호다. 배우자와 부모는 spouse_id, mother_id, father_id로 npc_id에 연결한다. 연결이 없는 관계는 NULL이다. 가족은 시군구 안에서 연령, 혼인 여부, 동거 특성으로 매칭했다. 실제 한국 관행과 달리 배우자도 가족 대표의 성 한 글자를 공유하도록 한 게임 규칙이다. 복성은 별도 처리하지 않았다. 가구 내 동명이인은 이름을 변경했다. 별거 관계나 다른 가구 친척은 생성하지 않았다.
- homes.parquet의 building_id와 unit_no가 집을 식별한다. unit_no는 게임용 세대 번호다. 같은 건물의 다른 세대와 구분하며 실제 호수는 아니다. 1인 가구 비중은 42.6%로 2024년 인구주택총조사 36.1%보다 높다.
- buildings.parquet의 좌표는 WGS84 경도와 위도, 건물 도형의 대표점이다. source 1은 서울 청크, 2는 전국 타일이다. kind 1은 아파트, 2는 기타 주택, 3은 상업과 업무, 6은 산업, 7은 공공 용도다. 건물 용도, 연면적과 수용량은 추정이며 등기나 실제 입주 여부를 확인한 자료가 아니다. 동일 시군구 내에서 주택 유형과 추정 연면적을 반영해 집을 배정했다.
- workplace_id는 취업자의 추정 근무 건물 번호다. 무직자와 미성년자는 비워 뒀다. 일부 생산직은 산업 건물로, 나머지는 업무와 공공 건물로 배정했다. 주변 거리와 규모를 반영했으며 실제 고용주나 통근 경로는 확인하지 않았다.
- schools.parquet에는 운영 중인 학교 12,004곳이 있다. 7~12세는 초등학교, 13~15세는 중학교, 16~18세는 고등학교로 배정했다. 학교 이름으로 일부 남녀 학교를 구분하고 가까운 학교를 골랐다. 학구, 정원, 실제 재학과 진학은 반영하지 않았다. 대학과 유치원은 포함하지 않았다.
- validation.json은 검증 결과, SHA256SUMS는 파일 무결성 대조용이다.

## 출처와 가공 범위

인구는 행정안전부 KOSIS DT_1B04005N 2024년 12월 자료의 시도, 성별, 5세 단위 714개 구간을 비례 배분했다. 0~19세는 각 구간 안에서 균등 배분했고 100세 이상은 100으로 표시했다. 시군구는 합성 표본 기반 추정이며 2025년 경계를 사용한다.

NVIDIA Nemotron-Personas-Korea, CC BY 4.0. 이름과 속성을 재조합하고 가족과 위치를 추가했다.
https://huggingface.co/datasets/nvidia/Nemotron-Personas-Korea/tree/ada0f5b53a38bb5a30cce09358adde883c1ab63a
https://creativecommons.org/licenses/by/4.0/

건물은 yj-yu/koreaworld-rpg 커밋 3689dc57b339bf6b08eb743f741f467426667003의 서울 및 전국 건물 타일에서 가공했다. 국토교통부 V-World GIS 건물통합정보 공공누리 제1유형, Overture Maps Foundation, © OpenStreetMap contributors. 파생 건물 데이터베이스는 ODbL 1.0에 따른다. 추가 출처는 해당 저장소 README를 참조한다.
https://github.com/yj-yu/koreaworld-rpg/tree/3689dc57b339bf6b08eb743f741f467426667003
https://opendatacommons.org/licenses/odbl/1-0/

행정동은 vuski/admdongkor 2025-04-01 경계와 대표점을 대조했다.
https://github.com/vuski/admdongkor/tree/master/ver20250401

학교는 한국교육시설안전원 전국초중등학교위치표준데이터의 학교 ID, 이름, 학교급, 좌표, 데이터 기준일을 추출했다.
https://www.data.go.kr/data/15021148/standard.do
