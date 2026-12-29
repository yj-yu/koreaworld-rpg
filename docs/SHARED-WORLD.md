# 하나의 세계와 각자의 하루 / One world, local lives

[한국어](#한국어) | [English](#english) | [실행과 검증 / Run and verify](#run)

## 한국어

한 시민이 어제 걸었던 길에서 지인을 다시 만난다. 두 사람이 같이 걸을지는 남은 시간, 가는 방향, 서로의 기억에 달렸다. 누군가의 하루를 미리 쓰지 않고도 다음 만남이 달라지는 것이 목표다.

### 누가 무엇을 기억하는가

| 상태 | 소유자 | 연결이 끊기면 |
| --- | --- | --- |
| 내 몸, 위치, 지갑, 소지품, 대화와 사적인 관계 | 기존 [생활 저장](GOD-BODY.md) | 기기에서 계속 플레이한다. 서로 다른 잔액이나 관계를 합치지 않는다. |
| 거리에서 시민끼리 끝낸 대화와 동행 | 로컬 인구의 두 시민 ID | 한 기기에 최대 128쌍, 7일 동안 활동별 최대 3일을 기억한다. 네트워크 방문 중의 기억은 세션에만 둔다. |
| 동의한 생활 관측과 마지막 공개 요약 | 해당 기기의 IndexedDB | 마지막 리비전에서 관측을 보관한다. 공용 시계는 전진시키지 않는다. |
| 공용 시계, 수신 내역, 지역별 외출 경향 | NationSim의 전용 SQLite 파일 | 서버 프로세스가 멈추면 동결된다. 다른 플레이어가 없어도 켜져 있는 서버는 계속 계산한다. |
| 가상 시민의 관계와 거시 세계 | 같은 월드 전용 MindService와 MacroService | 각 서비스의 체크포인트로 복원한다. 공용 시간을 백본에서 받는다. |

```mermaid
flowchart LR
  A["웹 / PC"] -->|개인 플레이| L["로컬 저장 / Local save"]
  A -->|동의한 관측| Q["기기 보관함 / Outbox"]
  Q -->|같은 서버와 월드| W["공용 시계와 수신 기록 / NationSim"]
  W -->|저장 확인| Q
  W -->|지역별 경향| P["다음 생활 계획 / Plans"]
  P -->|실제 정차 구간| S["만남과 기억 / Minds"]
  S -->|집계 정서| M["도시와 국가 / Macro"]
  P -->|실현된 활동 비율| M
  M -->|주간 고용과 다음 일정 마감 / Regional employment| P
  W -->|공개 요약| A
  P -->|주변 이동 구간| A
```

### 한 번의 선택이 다음 날들에 닿기까지

1. 실제 유료 식사, 약속 장소의 대면, 함께 걷기 완료만 관측한다. 취소, 단순 접근, 시민끼리 자동으로 나눈 대화는 올리지 않는다. 송신하는 이벤트는 무작위 ID, 기준 리비전, 활동 종류와 가상 시도 네 값이다. 실명, 대화 내용, 시민 ID, 정밀 좌표와 금액은 포함하지 않는다.
2. 수신 확인은 SQLite 커밋 뒤에 보낸다. 같은 관측을 재전송해도 한 번만 집계한다. 서버가 15분 구간을 닫을 때 최근 7일을 요약한다. 시도별 활동 지수는 `round(100 × n / (24 + n))`이다. 한 사람이 반복해도 영향은 점차 작아진다.
3. 한국 시각 오후 6시에 **다다음 날**의 점심 외식, 저녁 외출, 낮 외출 성향을 확정한다. 일찍 귀가한 시민은 이미 다음 날 첫 출발을 정했을 수 있다. 진행 중인 길과 약속을 보전하기 위해 30시간 전에 마감한다. 직장과 학교에 갈 확률, 날씨, 이동 속도는 이 신호로 바꾸지 않는다.
4. 세 성향의 합을 유지하며 각각 최대 2%포인트만 조정한다. 외출할 수 있는 조건이 다르므로 실제 외출 횟수의 합은 달라질 수 있다. 이미 확률이 0이나 1인 선택은 고정된다. 누구를 강제로 만나게 하거나 돈을 직접 지급하지 않는다.
5. 거시 모형은 서버 시민이 실제 선택한 활동을 구간마다 한 번씩 표본으로 남겨 최근 7일 평균을 읽는다. 빠진 구간은 채우지 않는다. 한 구간을 다시 받아도 여론이나 경제가 두 번 움직이지 않는다. 활동 비율과 시민들의 집계 정서가 도시와 국가의 주간 경제 모형에 들어간다.
6. 한 주를 마친 경제 모형은 시도별 고용이 초기 수준에서 얼마나 달라졌는지 계산한다. 오후 6시 마감 때 같은 월드에서 끝난 최신 주의 고용 자료가 있어야 다다음 날 일정에 쓴다. 고용이 늘어난 지역은 점심 외식에 조금 더 무게를 두고 줄어든 지역은 조금 덜 둔다. 모형상의 가정이며 총 조정 한도는 그대로다. 서버는 확인한 고용 요약을 한 건만 보관해 마감 직전에 재시작해도 그 주의 값을 잃지 않는다. 마감 시각과 같은 시각에 생성된 결과는 다음 마감부터 쓴다. 늦게 도착한 결과가 과거 일정을 바꾸지 않는다.

### 만남을 기억하는 조건

- 길에서는 양쪽이 대화를 마치고 같은 방향의 열린 보도와 일정이 있을 때 보조를 맞춘다. 동행 중에는 한 사람만 길모퉁이에서 임의로 쉬지 않는다. 신호를 기다리거나 각자의 일정으로 돌아갈 수 있다. 양쪽 모두 5m 이상 함께 걸어야 동행으로 남는다. 길이 갈라지거나 배우가 교체되면 중단한다. 짧은 재회에서는 먼저 말을 거는 사람이 바뀔 수 있다. 마지막으로 끝낸 이웃 대화의 주제 번호와 250m 격자의 해시만 기억해 다음에 다른 이야기를 꺼낸다. 긴 외출은 각자의 일정에 맞춰 장보기, 카페 휴식, 공원 산책으로 나뉜다. 이 기억은 기기에 남으며 대사 원문은 저장하지 않는다.
- 서버에서 자세히 계산 중인 가상 시민은 최근 관측한 상점 또는 여가 정차 구간이 겹쳐야 한다. 20m 격자의 거리 상한이 100m 이하이고, 인사와 왕복을 감당할 시간이 있으며 서로를 골라야 만남으로 본다. 한 번의 방문은 한 번만 센다. 마지막 상대를 기억하면 다음 방문 때 더 짧게 인사할 수 있다. 실제 건물 내부에서 만났다는 보장은 없다.
- 아무 지역도 구독하지 않을 때도 시계가 흐르는 공유 서버에서는 만남이 생길 수 있다. 5게임분 이상 지나고 기존 심리 갱신 주기가 돌아오면 서로 다른 인구 구간에서 최대 4,096명만 번갈아 살핀다. 상점이나 여가 장소에서 6분 이상 머물렀고 30초 이상 더 머무를 시민 중 이웃한 최대 8명에게만 같은 선택 규칙을 적용한다. 이 관측은 이동을 지시하지 않는다. 후보가 없으면 건너뛰고 구독이 돌아오면 보이는 지역에 계산을 쓴다.
- 기준값은 모두 **게임 모형의 가정**이다. 관측된 한국인의 인구 통계나 실측 보행 자료가 아니다.

### 단절, 복구와 경계

일반 플레이에서는 관측용 코드나 전국 인구를 추가로 내려받지 않는다. 한 번 연결한 공용 월드의 수신이 끊어지면 기존 로컬 인구나 정적 타일을 사용한다. 오프라인에서 생긴 사적인 변화는 그 저장본에 남는다. 다시 연결해도 로컬 경과 시간, 전체 저장 파일, 시민 관계망을 서버에 덮어쓰지 않는다. 서버를 처음 만나기 전에 쌓인 기록도 소급 전송하지 않는다.

한 기기는 최대 128건을 보관하고 한 번에 8건까지 보낸다. 한 구간에 512건이 차면 서버는 초과분을 보류한다. 이때 기기는 공용 시계가 다음 구간으로 넘어갈 때까지 기다린다. 수신 확인 자체가 끊겼을 때만 같은 ID로 재시도한다. 접속 직후 서버가 정원 초과로 연결을 닫아도 기존 동네와 재접속 대기 간격을 유지한다.

정상 종료 시 마지막 완료 틱을 저장한다. 강제 종료 시 마지막 저장 틱 이후의 시계는 되돌아갈 수 있다. 살아 있는 동안 약 15초마다 또는 구간 경계에서 저장한다. 수신 확인한 관측은 별도 트랜잭션으로 남는다. 서버가 멈춘 기간은 복귀 시 더하지 않는다. 글로벌 동결은 이 모드를 켠 서버에 적용된다. 일반 멀티플레이의 실시간 시계와 기기의 개인 날짜는 독립적이다.

한 프로필은 한 월드에만 참여한다. 주소가 같아도 월드 ID가 다르면 보관함을 보내지 않는다. 다른 월드로 옮기려면 원래 월드에서 동기화를 끝내고 참여를 해제한다. 해제하면 전송이 중단되고 미전송 관측도 지워진다. 저장소에 문제가 생기면 삭제할 보관함을 표시하거나 참여 키부터 지운다. 다른 탭은 삭제된 보관함을 다시 만들 수 없다. `leaveCommunity()`가 `false`를 반환하면 해제나 삭제가 끝나지 않았을 수 있다. 특히 두 저장소에 모두 쓸 수 없으면 이 기기의 다른 게임 탭을 닫고 저장소가 복구된 뒤 같은 프로필에서 다시 해제한다. 참여 설정과 거리의 만남 기록은 기기에 남으므로 PC 세이브를 옮겨도 새 기기에서 다시 동의해야 한다.

### 서비스별 중단과 복구

백본이 계속 켜져 있으면 시민의 생활은 진행된다. 거시 서비스가 멈춘 동안에도 매주 마감한 활동 비율과 당시 확인한 집계 정서만 최대 52주 보존한다. 거시 서비스는 재시작하면 마지막으로 처리한 시점을 확인하고 필요한 주를 순서대로 반영한다. 마감 자료가 없으면 `missing_week`로 멈춘다. 그사이 시민이 내린 결정을 과거 정책으로 다시 쓰지는 않는다. 세 서비스를 함께 껐다면 세상의 시간도 그 자리에 남는다.

## English

The shared server owns a clock, a population and the consequences of aggregate activity. Each browser or desktop profile owns its personal save. A local encounter can influence the next encounter. An explicitly shared observation can influence later plans in its region. This prototype uses the web runtime shared by the browser and desktop app. Native Unreal and Godot clients have no independent uploader.

### Protocol and authority

- Keep `seoulworld-rpg` and the [existing client identity contract](CLIENTS.md#english). A server creates a random world instance in its private directory. It checks the population fingerprint, geography, seed, travel mode and clock rate on reopen. One SQLite writer owns that directory. A different roster needs a separate world.
- A server sends `communityState` on connect and at completed quarter hours. A client opts in explicitly for the exact WebSocket URL and instance. A link alone grants no permission. Each grant has an independent IndexedDB queue. Two tabs use serialized transactions. The server acknowledges a committed batch by event ID. Only a matching acknowledgement drains it. The last public snapshot stays fixed while the local branch plays.
- One batch contains at most 8 events. An event has exactly `id` (32 random hexadecimal characters), `base` (last observed slot), `area` (one of 17 Korean province codes) and `kind` (`meal`, `meet` or `walk`). Use synthetic virtual places only. The server assigns the next open slot. It never replays a player's clock or imports money, private dialogue, contacts, inventory or actor records.
- Bound the queue at 128 and server admission at 512 per slot. A committed reply that omits an ID defers it until the slot changes. A missing reply retries the original batch. An open socket alone cannot replace the local neighborhood or reset backoff. Wait for a valid state, tile or heartbeat. Expired or conflicting entries and local overflow remain local, counted by `privateCount`. Reject future bases. Reject new observations more than 28 served days behind. Expire the receipt ledger only after that retry horizon. A normal observation retries with its original base and ID. A restored world behind a client cannot absorb that newer branch.
- A grant can be withdrawn. The next pairing does not resend discarded entries. Already accepted aggregates are not reversed. IP addresses, existing tile subscriptions and timing may still correlate on the same server. Small counts are distinguishable. These are low trust, capped simulation signals. They confer no ownership or rewards. Do not expose the research server or management APIs to the public Internet.

Each browser profile may join one world at a time. Finish sending any pending observations before leaving. Leaving stops submissions and drops unsent entries even after switching to local play. If IndexedDB is unavailable a deletion marker normally blocks reactivation. If a full profile prevents writing the marker, the client attempts to remove the grant and discard its queue independently. Other tabs cannot recreate a removed queue. Treat `false` from `leaveCommunity()` as incomplete withdrawal. If both stores block writes, close other game tabs and retry on the same profile when storage is available. Replacing the world on an open socket also halts submissions until a new handshake. A copied PC save does not carry the sharing grant or the private street ledger.

### Feedback without double counting

The server closes a rolling seven-day window every 900 served seconds. For a discretionary propensity `p` let `w = p(1 - p)`. Start each score `s` at its regional saturation index divided by 100.

After a completed economic week, the server can close the loop. At the daily cutoff it accepts only the latest completed week from that instance, already observed before the cutoff. Add `clamp(0.08 × jobsChangePct, -0.20, 0.20)` to the meal score. The percentage is regional employment relative to the starting level. This is a modeling assumption about discretionary spending. If the three scores span more than 1, divide all three by that span. A single validated regional report survives a restart just before cutoff. A report stamped exactly at cutoff is eligible for the next decision. The server retains four days of sealed inputs for reconstruction. Without a qualifying report from that week the employment effect is zero.

Use `p' = p + 0.08 w (s - mean)`, where `mean` is the weighted mean of the three scores using `w`. A zero denominator leaves the row alone. This preserves the row sum, fixed choices and all commute rules. It bounds a change at two percentage points. The 18:00 KST cutoff applies to the day after tomorrow, since early arrivals can already reserve tomorrow's departure. A restart reconstructs the sealed tables from receipts and the stored employment inputs.

The server can estimate encounters among individually observed public stops. It requires fresh overlapping visits, conservative travel time and reciprocal choice. Only the last partner, encounter time and stop expiry are added to that citizen's checkpoint. Active visits must be observed again. Local street encounters use separate, bounded memory. A completed exchange may change the speaker or make neighbors choose a different topic next time. Only the last topic index is needed. A phone call that interrupts a new exchange creates no such memory. A long outing can pass from shopping to a cafe to a park. The current phase determines whether two walkers have time to keep each other company. Paired walkers skip optional solo stops at waypoints. They still wait for signals and can part. Neither mechanism turns simulated meetings into fresh client submissions.

While a shared server is running without tile subscriptions, its mind service can still observe encounters. After at least five game minutes and the usual service interval, a rotating sample of at most 4,096 people yields up to eight candidates. Each has stopped at a shop or leisure location for six minutes with at least 30 seconds left. The same reciprocal choices apply, with no travel overrides. A sample can be empty. A subscription takes priority. These counts cannot estimate national contact rates.

The macro service consumes realized population activity and sentiment. It receives no second demand shock from the input scores. It uses the mean of observed quarter-hour samples over the last seven served days, avoiding a weekly update based on a single midnight sample. The same instance and slot cannot advance opinions twice, even after a checkpoint reload. Calendar progress uses elapsed server uptime. No wall time is caught up during downtime.

If the population keeps running while the macro service is unavailable, the backbone seals weekly activity shares with the latest available aggregate sentiment. It keeps up to 52 weekly records locally. The economy resumes from its own acknowledged revision and consumes those weeks in order. A missing week stops that feedback path with `missing_week`. A lost reply cannot apply the same week twice. A retry always uses the original sealed sample. A failed sentiment poll clears the stale reading. An empty weekly sample carries zero observations and neutral mood. This recovers the weekly inputs. It does not reconstruct missed quarter-hour opinion polls, infer past policy effects or undo trips already taken.

<a id="run"></a>
## Run

Node 22와 NumPy가 설치된 Python, `flock`을 쓸 수 있는 Linux 또는 WSL에서 아래 두 명령을 각각 별도 터미널에서 실행한다. 첫 번째 명령은 게임, 두 번째는 로컬 공용 월드다. 저장 디렉터리는 월드별로 따로 둔다. 게임 주소에 아래 접속 매개변수를 붙인 뒤 운영자가 확인한 월드 ID와 일치할 때만 `joinCommunity`를 호출한다.

Use Node 22, Python with NumPy, a private state directory and the existing Linux or WSL launcher with `flock`. These commands keep the three services on loopback. Serve the game from the exact origin below. Substitute the actual game origin and local port together.

```bash
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

In another terminal, start one private world.

```bash
NSIM_STATE_DIR=.cache/nationsim-shared NSIM_PROFILE=rtx5080-dev \
bash scripts/run-rtx5080-server.sh --shared-world --shared-origin http://127.0.0.1:5173 \
  --backend numpy --device cpu --agents 24000 --no-paths --travel line --calib none --detail none
```

Open the local game with `?nationsim=ws://127.0.0.1:8765/ws`. Verify the world instance with the operator's `GET /api/world` → `community.instance`. On a trusted local development page only, inspect the feed and join with the verified value.

```js
const feed = window.__game.nationsim
feed.community()
await feed.joinCommunity('ws://127.0.0.1:8765/ws', '<verified instance>')
feed.community()
```

`await feed.leaveCommunity()` revokes sharing on this profile. `feed.setServer('', { persist: true })` also disconnects the live feed. Neither step removes a personal save. For a remote service use authenticated WSS behind a trusted gateway. Keep secrets out of URLs, page storage, logs and repository files.

Stop the launcher cleanly and keep the directory together. Use the same settings to resume. The default hour takes 3600 served seconds. `--shared-hour-s 2` is for a separate accelerated test world. The three services persist independently. Stop all three before backup and restore them together. An untimely crash can leave different checkpoint ages. The receipt ledger is transactional, not a distributed save of every subsystem. Without a running server, launch normal single player. It never needs this stack.

### PC에서 중단과 복귀 / Pause and resume on PC

PC용 `World.zip`을 푼 폴더에서 평소에는 `python3 play.py`로 실행한다. 실험용 공용 월드에 연결할 때만 아래 명령을 쓴다. `--online`은 게임의 다른 외부 서비스에도 연결을 허용한다. 서버를 시작할 때 위 명령에 `--shared-origin http://127.0.0.1:47361`을 추가한다. PC 화면에서 아래 주소를 열고 같은 참여 절차를 거친다. 참여한 뒤에는 브라우저 프로필과 게임 주소(포트 포함)를 유지해야 기기에 보관한 관측을 이어서 보낼 수 있다. 로컬 파일만 복사해도 참여 정보는 따라가지 않는다.

From the extracted PC folder, use `python3 play.py` for default offline play. For the shared experiment, append `--shared-origin http://127.0.0.1:47361` to the server command above. The following PC launch permits the game's other external services as well. Open the URL and join as above. For offline play and later reconnection, keep the same browser profile and game origin, including the port. Copying the archive does not copy its consent or queue.

```bash
python3 play.py --port 47361 --online
```

`http://127.0.0.1:47361/?nationsim=ws://127.0.0.1:8765/ws`

### Code map / 구현 위치

| Layer | Source |
| --- | --- |
| 거리의 동행과 재회 / Street encounters | [NPC](../public/npc/npc-sim.js), [Memory](../public/npc/citizen-ties.js) |
| 동의와 오프라인 보관 / Consent and offline queue | [Feed](../public/nationsim/nationsim-feed.js), [Outbox](../public/nationsim/community.js) |
| 시계와 활동 집계 / Time and sampling | [Backbone](../research/nationsim/backbone.py), [Ledger](../research/nationsim/shared_world.py) |
| 시민과 거시 모형 / Population and macro feedback | [Schedule](../research/nationsim/schedule.py), [Shared visits](../research/seoulsim/society/shared-plans.mjs), [Coupler](../research/nationsim/macro_bridge.py), [Macro](../research/seoulsim/macro-service.mjs) |

## Verify

```bash
node tests/shared-world.mjs
node tests/mind-shared-plans.mjs
node tests/shared-history.mjs
node tests/street-meetings.mjs
node tests/nationsim-hour-packs.mjs
```

`test_visit_mix.py`의 고정 시드 3 실험에서 월요일 17시 59분 59초에 서울 동행 24건을 추가했다. 합성 시민 6,000명 가운데 수요일 정오 활동이 대조군과 달라진 사람은 서울 6명, 부산 0명이었다. 실제 시각을 9일 뒤로 옮겨 재시작한 뒤 같은 공용 시각에서 비교한 상태 차이는 0명이었다. 이 값은 게임 규칙 검증용이며 한국인의 실제 행동에 관한 추정치는 아니다.

Among 6,000 synthetic citizens (seed 3), 24 Seoul walks before Monday's cutoff changed Wednesday noon activity for 6 citizens in the Seoul group and none in the Busan group. Restarting nine wall days later produced zero state differences at the same served time.

첫 명령은 84.5게임시간의 점심에 합성 시민 6,000명(시드 3)의 실제 정차 구간을 심리 서비스로 보낸다. 구독자가 없는 상태에서 인접한 후보 네 쌍 중 두 쌍이 서로를 선택했다. 같은 시각을 재처리하거나 체크포인트를 불러와도 추가 만남과 이동 변경은 모두 0건이었다. 이어서 브라우저의 관측 전송과 복구를 검사한다.

At game hour 84.5 the first command passes observed public stops from 6,000 synthetic people (seed 3) to the mind service over HTTP. Two of four candidate pairs chose each other. Repeating that lunch, even after a checkpoint reload, added zero encounters. No route was overridden. It then uses Playwright Chromium, two profiles, an additional tab, a dropped acknowledgement, a replacement world on the same port, restart and consent withdrawal. The remaining commands check reciprocal choices, repeat visits, body replacement and interruption. The results describe these fixtures. A phone viewport does not measure performance on physical devices.

같은 합성 인구에서 서울 고용 변화율 **-2.5%를 가정**해 계산한 경우, 다음 일정 적용일 정오의 활동이 서울에서 3명, 부산에서 0명 달라졌다. 취업 여부를 직접 바꾸지 않는다.

With the same synthetic population, a separate stress test supplies a hypothetical -2.5% Seoul employment change. Three Seoul activities differed at noon on the affected day and none differed in Busan. Employment status stayed fixed.

### 서비스 복구 리허설 / Rehearse a service outage

```bash
python3 research/nationsim/client/check_shared_week.py
```

선택 검사에는 `websockets>=15`가 필요하다. 실제 실행기를 임시 폴더에서 시작해 시민 24,000명과 거시 서비스를 분리하고 서울 동행 24건을 보낸다. 수신을 확인하면 지역 구독을 모두 해제한다. 시계를 3,600배로 가속한 한 실행에서 4번 구간부터 첫 주 마감까지 활동 표본 668개를 얻었다. 구독이 없는 동안 심리 관측을 451회 시도해 인접한 후보 27쌍을 찾았다. 같은 실행에서 시민이 서로를 선택한 만남은 4건이었다. 양쪽에 긍정적인 관계가 저장된 4쌍 모두 두 번의 재시작 뒤에도 남았다. 후보 수에는 같은 쌍이 다시 포함될 수 있다. 거시 서비스를 켠 뒤 674번 구간에서 1주차, 다시 시작한 뒤 683번 구간에서도 1주차였다. 시작일로부터 9일 뒤의 외출 계획에 저장한 17개 시도의 고용 입력은 거시 서비스 출력과 일치했다. 시각과 부하에 따라 표본 수와 구간 번호는 달라진다.

This optional test uses Python `websockets>=15`. It starts the actual stack with 24,000 agents and the economy offline, rejects a second writer and submits 24 walks. It then releases all tile subscriptions. At 3,600 times normal speed, one run started at slot 4 and captured 668 activity samples by the first weekly boundary. The idle sampler reported 27 candidate pairs in 451 attempts, including possible repeat observations. The model recorded four mutually chosen encounters that week. Four distinct pairs had positive ties in both directions. All four were still present in both restored checkpoints. Two restarts reported week 1 at slots 674 and 683. The input to plan day 9 (starting at day 0) matched the economic output in all 17 regions. The counts depend on start time and host load. The check requires a consistent world, retained observations and exactly one weekly update.
