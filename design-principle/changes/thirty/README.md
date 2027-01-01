# 정류장의 30초 / Thirty seconds at the bus stop

Before `87216fe007777d676d755edbd877d8595360591b`

After `15407a2bb620563682e0f41901d12ec99f5a1ca3`

## 진입과 범위 / Scope

퀘스트 → 도시 도장 → 교통과 시티 투어 → 운행 수첩 열기.
망원동에서 잠실동까지 저녁 여덟 편과 가상의 승객 24명을 만납니다.
출발을 정하기 전에 한 명 이상에게 질문합니다. 두 갈래는 정해진 신호와 걷기 속도를 사용한 모형의 추정입니다.
실제 길 안내나 운행 정보로 사용할 수 없습니다. 어느 쪽을 고르든 두 결과를 볼 수 있습니다.

Open Quests, City stamps, transport and tours, then Open the timetable.
Ask one rider a question before choosing a departure. The two alternatives are fictional estimates.
Practice results and timers are independent of the story decision. There is no moral grade or wallet reward.
Each evening counts once after the story and ten distinct labs. Either departure suffices for each lab.

## 화면 비교 / Review

| Profile | CSS pixels | Input |
| --- | --- | --- |
| pc | 1280 × 720 | keyboard, mouse |
| mobile | 390 × 844 | touch |
| landscape | 844 × 390 | touch |

한국어와 영어를 각각 확인합니다. 비교 기준은 동일한 초기 도시 도장 화면입니다.
이전 버전에는 수첩이 없어 하위 화면도 진입 지점과 비교했습니다.
이미지는 자르거나 줄이지 않았습니다. 세로폰은 왼쪽부터, 나머지는 위부터 읽습니다.
진입 전 선택 상자의 포커스 테두리에 차이가 있는 경우 별도 비교 원본을 보존했습니다.

Both languages use the game's quest manager, styles and local data in the existing isolated quest fixture.
The main-world canvas, streaming performance, real device keyboards and live transit data are outside this comparison.
The earlier revision has no counterpart for the new dialog. Its transport directory is the common starting point.
A focus ring may differ between otherwise identical baseline captures. See the baseline index below.
After and Diff sheets retain the original viewport pixels. Read mobile horizontally and the other two vertically.

| Sheet | Order |
| --- | --- |
| log | Directory, home, evening, paired results, passenger log |
| people | Conversation, reply, consequences, synchronized diary, return |
| lists | Compose, preview, share |
| editor | Sign editor, two-clock validation, custom round |
| transfer | Connections, suggestion, finish |
| dispatch | Dispatch, plan, finish |
| platform | Access paths, proposed build, finish |
| letters | Lost records, suggested placement, finish |
| repair | Relief service, proposed run, finish |
| depot | Charging, proposed duty, finish |
| studio | Meetings, proposed slot, finish |
| signs | Wayfinding, suggested sign, finish |
| timing | Departure window, probe, finish |
| cabin | Boarding, movement plan, finish |

## 재현 / Reproduce

Use separate checkouts with dependencies, generated shaders and the same quest data.
The following commands run from the After repository. The comparison script starts two loopback fixtures
and uses the same visual-review runner as npm run ui:visual. Repeat for each profile and language.

```sh
node tests/thirty.mjs
node design-principle/changes/thirty/smoke.mjs .
node design-principle/changes/thirty/side-trips.mjs .
node design-principle/changes/thirty/campaign.mjs .
node design-principle/changes/thirty/capture.mjs ../before . /tmp/thirty pc ko
```

시나리오는 첫 번째 저녁에 30초 기다린 뒤 열 가지 실습을 완료합니다.
표지판 설계실에서 시험 운행을 하고 첫 추천 실습표를 저장합니다.
비교표에는 이 상태를 사용합니다. 환경마다 렌더링과 포커스 테두리는 조금씩 달라질 수 있습니다.

The capture chooses the first evening, waits 30 seconds, completes ten exercises, tests the sign editor and
saves the first suggested itinerary. The two record views use that completed first-evening state.
The sign design and itinerary codes contain no player identity or saved solutions.
The separate journal key is `koop.thirty-seconds.v1`. A blocked write, newer tab or unrecognized book
leaves the stored value intact and permits play for the lifetime of the page.

## 비교 원본 / Baseline index

Each row names frames in the scenario file. Identical baseline images are stored once per profile and language.

### pc-ko

- pc-ko-before.png / directory, clocks
- pc-ko-1-before.png / home, voices, people, reply, recorded, compose, preview, share, transfer, dispatch-done, platform-plan, platform-done, letters-done, repair, repair-plan, repair-done, depot-plan, depot-done, signs, timing-plan, cabin, cabin-done
- pc-ko-2-before.png / evening, design, depot
- pc-ko-3-before.png / outcomes, diary, verification, custom, transfer-plan, transfer-done, dispatch, dispatch-plan, platform, letters, letters-plan, studio, studio-plan, studio-done, signs-plan, signs-done, timing, timing-done, cabin-plan

### mobile-ko

- mobile-ko-before.png / directory, clocks, platform-done, studio
- mobile-ko-1-before.png / home, evening, voices, people, reply, outcomes, diary, recorded, compose, preview, share, design, verification, custom, transfer, transfer-plan, transfer-done, dispatch, dispatch-plan, dispatch-done, platform, platform-plan, letters, letters-plan, letters-done, repair, repair-plan, repair-done, depot, depot-plan, depot-done, studio-plan, studio-done, signs, signs-plan, signs-done, timing, timing-plan, timing-done, cabin, cabin-plan, cabin-done

### landscape-ko

- landscape-ko-before.png / directory, clocks, preview, custom, platform-plan, repair-done, cabin-done
- landscape-ko-1-before.png / home, evening, voices, people, reply, outcomes, diary, recorded, compose, share, design, verification, transfer, transfer-plan, transfer-done, dispatch, dispatch-plan, dispatch-done, platform, platform-done, letters, letters-plan, letters-done, repair, repair-plan, depot, depot-plan, depot-done, studio, studio-plan, studio-done, signs, signs-plan, signs-done, timing, timing-plan, timing-done, cabin, cabin-plan

### pc-en

- pc-en-before.png / directory, clocks
- pc-en-1-before.png / home, evening, voices, transfer
- pc-en-2-before.png / people, reply, outcomes, diary, recorded, compose, preview, share, design, verification, custom, transfer-done, dispatch, dispatch-plan, dispatch-done, platform, platform-plan, platform-done, letters, letters-plan, letters-done, repair-plan, repair-done, depot, depot-plan, depot-done, studio, studio-plan, studio-done, signs, signs-done, timing, timing-plan, timing-done, cabin, cabin-plan, cabin-done
- pc-en-3-before.png / transfer-plan, repair, signs-plan

### mobile-en

- mobile-en-before.png / directory, clocks, voices, recorded, dispatch, depot-done, timing-plan
- mobile-en-1-before.png / home, evening, people, reply, outcomes, diary, compose, preview, share, design, verification, custom, transfer, transfer-plan, transfer-done, dispatch-plan, dispatch-done, platform, platform-plan, platform-done, letters, letters-plan, letters-done, repair, repair-plan, repair-done, depot, depot-plan, studio, studio-plan, studio-done, signs, signs-plan, signs-done, timing, timing-done, cabin, cabin-plan, cabin-done

### landscape-en

- landscape-en-before.png / directory, clocks, outcomes, dispatch-plan, signs-plan
- landscape-en-1-before.png / home, evening, voices, people, reply, diary, recorded, compose, signs-done, timing, timing-done, cabin
- landscape-en-2-before.png / preview, share, design, verification, custom, transfer, transfer-plan, transfer-done, dispatch, dispatch-done, platform, platform-plan, platform-done, letters, letters-plan, letters-done, repair, repair-plan, repair-done, depot, depot-plan, depot-done, studio, studio-plan, studio-done, signs, timing-plan, cabin-plan, cabin-done
