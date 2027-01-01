# Regional atlas coordinate checks / 지역 지도 좌표 점검

## English

Run from the game repository root after the [portal export](../../docs/ATLAS-SOURCES.md)
and the atlas bake. The checks run offline. They read the filtered source
files and the final map sheets. No raw records go into the game.

~~~sh
node scripts/atlas-poi-quality/audit.mjs ../atlas-inputs --check
node scripts/atlas-poi-quality/audit.mjs ../atlas-inputs --json
node tests/atlas-poi-quality.mjs
~~~

Use the same input snapshot for the bake and audit. To compare a previous
export, add `--shards PATH` with the directory of its JSON sheets. In check
mode the command exits with an error if any published portal pin lacks a
matching geographically eligible source. The check uses the exact name,
category and both game coordinates. Heritage sites have a separate source.
Multiple records may support a single pin. Some eligible records will not
appear because the map removes duplicates and limits density.

The [building cluster file](../../public/data/kr-dong-points.json) stores
representative points for administrative neighbourhoods. It covers buildings
outside Seoul and is created by
[build-kr-dong-points.mjs](../build-kr-dong-points.mjs).
A municipality may have many clusters, including some on distant islands.
Points estimate local support. They are neither boundaries nor surveyed
entrances. Distances are in game metres.

- Group sources by province and municipality. Keep autonomous districts
  distinct. If an address cannot be resolved, or structured fields and
  addresses point to different municipalities, keep the original district
  check. The report counts these as unknown or conflicting.
- For a place rejected by the original check, require a matching cluster
  closer than 1,500 m. Extend this to less than 8,000 m when the nearest
  matching cluster has the same named eup or myeon as the street or parcel
  address. If another municipality has a point within 2,000 m, the matching
  point must be strictly closer.
- If all matching points are at least 10,000 m away, quarantine the row when
  a different municipality has a point within 2,000 m. Also quarantine it
  when a six-place decimal pair could represent degrees and minutes or
  degrees, minutes and seconds within 4,000 m of a matching cluster. A
  candidate encoding is only a clue. Never substitute the decoded point.
- Distance alone is weak evidence on islands and in rural areas. The report
  marks distant rows without independent evidence as sparse and keeps the
  original decision.

In JSON, each finding gives the source category, one-based record number,
original projected point, decision and estimated distances. Inspect the
corresponding input locally. For an apparent encoding error, verify the
provider's published coordinates before proposing a correction. No full
address or contact field is emitted.

## 한국어

[공공데이터 수집](../../docs/ATLAS-SOURCES.md)과 지도 생성을 마친 뒤 저장소
최상위 폴더에서 위 명령을 실행합니다. 지도 생성에 쓴 것과 같은 시점의 입력 파일이
필요합니다. 네트워크 연결 없이 실행하며 원본 행은 게임에 넣지 않습니다.
이전 지도와 비교하려면 `--shards 경로`로 이전 JSON 지도 폴더를 지정합니다.

`--check`는 게시된 공공데이터 지점과 이름, 분류, 게임 좌표 두 값이 모두 일치하고
지리 검사를 통과한 자료가 한 건도 없으면 오류를 반환합니다. 국가유산은 별도 자료로
관리합니다. 출처가 여러 건인 지점도 있고, 검사를 통과해도 중복이나 표시 밀도 제한
때문에 지도에 나오지 않는 곳도 있습니다.

서울 밖 [행정동별 건물 대표점](../../public/data/kr-dong-points.json)은
[생성 스크립트](../build-kr-dong-points.mjs)로 만들어집니다. 한 시군구 안에
여러 대표점이 있으며 멀리 떨어진 섬에도 대표점이 있을 수 있습니다. 거리는 게임의
미터 단위입니다. 대표점만으로 행정 경계나 실제 출입구를 확정할 수 없습니다.

- 시도와 시군구를 함께 봅니다. 일반구가 있는 시는 시 단위로 묶고 자치구는
  구분합니다. 지역을 찾을 수 없거나 주소와 행정구역 필드가 서로 다르면 기존
  판정을 유지하고 따로 집계합니다.
- 기존 검사에서 빠진 지점은 해당 지역 대표점이 1,500 m 미만 거리에 있어야
  다시 후보에 넣습니다. 도로명 주소나 지번 주소의 읍면 이름까지 가장 가까운
  해당 지역 대표점과 같으면 8,000 m 미만까지 허용합니다. 다른 지역 대표점이
  2,000 m 이내에 있다면 해당 지역 대표점이 더 가까워야 합니다.
- 해당 지역의 모든 대표점이 10,000 m 이상 떨어져 있고 다른 지역 대표점이
  2,000 m 이내에 있으면 제외합니다. 소수점 여섯 자리인 위경도를 도분 또는
  도분초로 읽었을 때 해당 지역의 대표점과 4,000 m 미만으로 가까워지는 경우도
  제외합니다. 표기 방식은 추정에 불과하므로 좌표를 자동으로 고치지 않습니다.
- 섬이나 농산어촌은 대표점이 드물 수 있습니다. 먼 거리 외에 다른 근거가 없으면
  자료가 드문 사례로 표시하고 기존 판정을 유지합니다.

`--json` 결과에는 분류, 입력 파일의 행 번호(1부터 시작), 원래 게임 좌표, 판정과
추정 거리가 나옵니다. 주소 전체와 연락처는 출력하지 않습니다. 좌표 표기가 의심되면
해당 행과 제공기관의 원자료를 대조한 후 수정하세요.
