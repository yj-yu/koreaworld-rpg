# 전국 인구 표본 / National population sample

## 한국어

게임은 data/npc-4m의 합성 인구 400만 명 중 40만 명을 시뮬레이션한다. 시군구와 가구원 수별로 가구 ID를 해시 순서로 정렬해 열 가구마다 한 가구를 선택하고, 반올림으로 모자란 인원은 1인 가구에서 채운다. 189,518가구를 통째로 선택해 배우자와 부모를 분리하지 않는다. 표본은 추정치다. 원본은 배포 폴더에 복사하지 않는다.

게임 시간 15분마다 워커가 전체 표본의 일과를 갱신한다. 처음에 40만 명의 일과 코드를 집계하고 이후에는 최대 256개 코드만 갱신한다. 평일에는 등교와 출근이 독립적이며, 쉬는 날에는 가구별로 외출하는 시간을 맞춰 근처에서 함께 걷고 이야기할 수 있다. 같은 장소에 남은 행인은 시간대가 바뀌어도 기존 보행을 이어간다. 같은 시각에 이동하면 활동 배열은 재사용한다. 근처 500m 구역이 속한 4km 타일만 풀고 최대 8개를 보관한다. 출퇴근은 집과 목적지에서 절반씩 보이며 실제 경로를 계산하지 않는다. 실내에 있는 사람과 만 7세 미만은 행인으로 만들지 않는다. 밤에는 집에서 쉬는 단순 모형이다. 빈 군중 자리와 특별 행사에는 별도 배경 인물이 나올 수 있다. 시민 상황판은 기존 연구 모형을 유지한다. 서버 모드와 데이터 오류 시에는 별도 모형을 사용한다.

브라우저의 window.__seoulsim.census에서 활동별 인원을 볼 수 있다. 개별 인물의 npc_id는 원본 명부와 같으며 원본에서 nemotron_uuid를 찾을 수 있다. 데이터 설명과 출처는 data/npc-4m/README.md에 있다.

## English

The game selects 400,000 of the four million synthetic residents under data/npc-4m. It takes every tenth household in hash order within each district and household size and fills the rounding remainder with single-person households. The 189,518 complete households keep parents and spouses together. These are estimates. The original tables stay out of the deployment.

The worker counts the 400,000 schedule codes once. Every 15 game minutes it updates at most 256 shared states. Weekday departure times are individual. On rest days family members share an outing window and can walk and talk together. Walkers who remain eligible in the same chunk keep their movement across clock updates. It decodes only the 4 km tiles covering nearby 500 m chunks and keeps at most eight tiles. Commuters spend half their trip near each endpoint. This approximation does not compute routes. Indoor residents and children under seven do not appear as pedestrians. The model assumes rest at home overnight. Spare crowd slots and special events may use ambient characters. The research dashboard retains its own reference model. Server mode and load failures use separate population models.

Inspect window.__seoulsim.census for activity counts. Join a character's npc_id to the source roster to recover nemotron_uuid. See data/npc-4m/README.md for sources and field definitions.

## 재생성 / Rebuild

Run from the repository root with Python 3.12, DuckDB 2.0.1 and NumPy.

```sh
(cd data/npc-4m && sha256sum -c SHA256SUMS)
python scripts/bake-population.py
node tests/population-stream.mjs
```

## 시작 화면의 후보 / Start screen deck

시작 화면은 이 표본에서 지역과 나이의 비율대로 뽑은 성인 2,400명을 12명씩 묶은 `public/who`를 쓴다. 이름 있는 서울 시민도 서울 몫에 들어 있다. 얼굴은 게임 속 그 사람을 미리 찍은 사진이며 증명사진처럼 모자와 마스크만 벗었다. 인구 표본, 이름 있는 시민, 직업 이름이 바뀌면 묶음을, 얼굴, 머리, 옷이 바뀌면 사진을 다시 만든다.

The start screen draws from 2,400 adults picked from this sample in proportion to region and age, in packs of 12 (`public/who`). The named Seoul citizens fill part of Seoul's share. Faces are photographs of the same person as in the game, without hat and mask as on an ID card. Rebuild the packs when the sample, the named citizens or job names change, and the photographs when faces, hair or clothes change.

```sh
node scripts/build-who-deck.mjs            # packs, seconds
node scripts/build-who-deck.mjs --faces    # missing photographs, add --all for every one (run --part=0/3, 1/3 and 2/3 side by side: about 18 minutes on four cores)
node tests/who-deck.mjs
```
