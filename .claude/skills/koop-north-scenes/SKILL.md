---
name: koop-north-scenes
description: Check KO-OP northern scenes, search pins and concurrent atlas edits. 북부 장면의 진입과 해제, 검색 위치, 지도 병합 누락을 점검한다.
---

# 북부 장면과 검색 / Northern scenes and search

[한국어](#한국어) | [English](#english)

## 한국어

[북부 자료](../../../docs/NORTH.md)와 [지역 기능](../../../docs/LOCAL-FEATURES.md#한국어)을 먼저 본다. 아래 명령은 저장소 루트에서 실행한다.

북한에서 건물 이름을 검색했는데 평양의 위치가 다르면 `python3 .claude/skills/koop-north-scenes/scripts/check_places.py`로 원본, 아틀라스와 검색 자료를 비교한다. 좌표가 같으면 도착 방향과 실제 건물을 확인한다.

1. 검색 결과에서 한글과 영문 이름, 추정 위치 표시, 위도와 경도를 확인한다. `scripts/north/atlas.py`의 장소 행과 `public/app-ext/north-world.js`의 도착 방향을 대조한다. 예를 들어 운봉리 김장마당을 검색해 도착하면 의도한 길에서 마당이 보여야 한다. 이름이 맞아도 시선과 발밑이 다를 수 있다.
2. 처음에는 멀리서 시작하고, 접근한 뒤 로딩 중 이탈한다. 다시 들어가 장면이 한 번만 나타나는지 본다. `streetDisplays`는 진입 거리보다 멀리 나가야 해제된다. 해제 거리 밖에서는 발판과 충돌도 사라져야 한다. 날씨, 계절, 주변 차량이 있는 장면이면 해당 갱신도 확인한다.
3. 장소를 수정한 뒤 아래 [기본 검사](scripts/check_places.py)를 사용한다. 원본 장소 목록, `public/north/atlas.bin`, `public/data/peninsula.json`의 행 전체와 순서를 대조한다. 좌표의 실제 정확성은 사진과 출처로 따로 확인한다.

### 같은 지도를 함께 수정한 경우

1. 작업을 커밋한 PR 브랜치에서 `node scripts/merge-main.mjs`로 시작한다. 자동 병합되면 병합 커밋이 생긴다. 충돌이 남으면 `git diff --name-only --diff-filter=U`로 확인한다.
2. 같은 두 장소 사이에 새 행이 겹쳤다면 원본에서 조사 순서를 결정한다. 두 이름, 위치와 추정 표시를 모두 보존한다. 번역 이름으로 정렬하면 순서가 달라진다. 장면 등록, 발판 해제, 차량 갱신, 두 장면의 검사와 설명도 대조한다. 예를 들어 우물가와 김장마당의 검사에서 같은 줄에 가져오기를 추가했다면 양쪽 검사를 실행한다.
3. `scripts/north/atlas.py`에서 순서를 정한 뒤 압축 파일이 충돌한 경우에만 아래 `--candidate`를 쓴다. 두 부모에서 장소만 추가했고 나머지 내용이 공통 조상과 바이트까지 같을 때만 임시 파일을 만든다. 출력 경로를 확인하고 내용이 맞으면 그 파일을 `public/north/atlas.bin`으로 복사한다. 다른 필드도 바뀌었다면 [북부 제작 절차](../../../docs/NORTH.md)에서 해당 원본과 빌드를 확인한다.
4. `node scripts/north/navigation.mjs`로 검색 자료를 갱신한다. 이 명령은 이미 만들어진 아틀라스에서 읽는다. 실행 뒤 검색 위치와 의도하지 않은 지형 변경이 없는지 확인한다.
5. 아래 `--merge` 검사는 양쪽이 장소만 추가한 경우에 쓴다. 병합 중이거나 방금 만든 두 부모 병합 커밋에서 양쪽 목록이 순서대로 남았는지 확인한다. 삭제나 위치 변경이 의도된 경우에는 각 차이를 검토하고 기본 검사로 결과를 확인한다. [공통 작업 절차](../../../AGENTS.md)에 따라 해당 검사와 병합 열차를 사용한다.

## English

Read [northern sources](../../../docs/NORTH.md) and [local features](../../../docs/LOCAL-FEATURES.md#english). Run the commands below from the repository root.

If a street in North Korea looks empty or a building search lands in the wrong part of Pyongyang, compare the source, atlas and search pins with `python3 .claude/skills/koop-north-scenes/scripts/check_places.py`. If the coordinates agree, check the arrival view and building.

1. Check both search names, any approximate location qualifier and the coordinates. Compare the survey row in `scripts/north/atlas.py` with the arrival view in `public/app-ext/north-world.js`. For example, after a search jump to the Unbong kimchi yard the player should see the yard from the approach. Check the direction and the ground underfoot.
2. Start far away, approach, leave during loading and return. Expect a single scene. The release radius of `streetDisplays` exceeds the entry radius. Cross the outer radius and check that support surfaces and collisions disappear. Exercise seasonal, weather and vehicle updates where applicable.
3. Run the [default check](scripts/check_places.py) after editing a place. It compares complete rows in order across the survey list, `public/north/atlas.bin` and `public/data/peninsula.json`. Verify geographic accuracy separately against photos and sources.

### Concurrent map edits

1. From a clean, committed PR branch, run `node scripts/merge-main.mjs`. It commits a clean merge. Otherwise inspect `git diff --name-only --diff-filter=U`.
2. If both inserts fall between the same two places, decide the survey order in the source. Keep both names, coordinates and qualifiers. Sorting by translated name changes the order. Compare scene registration, release of walking surfaces, vehicle updates, checks and documentation. If checks for a village well and a kimchi yard add imports on the same line, exercise both.
3. Resolve the order in `scripts/north/atlas.py`. If the packed atlas conflicts, `--candidate` writes a temporary file only when both parents preserve the survey and all bytes outside the place list match the common ancestor after decompression. Review the result at the printed path before copying it over `public/north/atlas.bin`. If other fields changed, review their sources and use the [northern build instructions](../../../docs/NORTH.md).
4. Run `node scripts/north/navigation.mjs` to rebuild search from the resolved packed atlas. Check the pins and look for unexpected terrain changes.
5. Use `--merge` below only for additions to the survey list. It checks that each parent survives in order during the merge or at the two-parent commit just created. For intentional moves or deletions, review the differences and run the default check. Follow the [shared workflow](../../../AGENTS.md) for related tests and the merge train.

## 검사 선택 / Choose checks

- 장소와 검색 / Survey and search
  `python3 .claude/skills/koop-north-scenes/scripts/check_places.py`
- 임시 파일만 생성 / Create a temporary atlas only
  `python3 .claude/skills/koop-north-scenes/scripts/check_places.py --candidate`
- 양쪽 추가분 / Additions from both parents
  `python3 .claude/skills/koop-north-scenes/scripts/check_places.py --merge`
- 장면과 불러오기 / Scenery and imports
  `node scripts/ci-tests.mjs only north-kiosks.mjs app-ext-modules.mjs`
- 목록 병합 규칙 / Shared list rules
  `node tests/json-merge.mjs`
- 지도 통합 / Map integration
  `node scripts/ci-tests.mjs only north-map.mjs`
