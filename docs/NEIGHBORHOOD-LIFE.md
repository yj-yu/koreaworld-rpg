# 이웃이 되는 과정 / How neighbours form

[한국어](#한국어) | [English](#english) | [재현 / Replay](#replay) | [공유 월드 / Shared world](SHARED-WORLD.md) | [기억과 소문 / Memory and rumours](CITIZEN-MEMORY.md)

## 한국어

친구를 한 명 만들어 주는 지시도, 특정 날에 일어날 사건표도 없다. 서로 다른 날에 같은 곳을 찾을 이유가 있고, 그곳에서 둘 다 시간을 내야 다음 선택이 달라진다. 아래의 거리, 시간, 심리 수치와 직업 판단은 모두 **게임 모형의 가정**이다.

### 플레이 중 확인하기

- 혼자 플레이할 때는 휴식 중인 이웃이 대화를 마치는지 지켜본다. 처음 인사할 때 상대가 점심을 먹으러 나왔거나 장을 보는 중이면 그 일과가 화제가 되기도 한다. 다른 날 다시 만나면 인사와 화제가 달라질 수 있다. 각자 행선지가 달라도 보도가 잠시 겹치면 나란히 걷는다. 옆에서 인사를 받기만 한 사람은 아직 친구가 아니다.
- [공유 서버](SHARED-WORLD.md#run)에서 길에 있는 대표 시민에게 “동네에 친구가 있어요?”, “누구랑 다퉜어요?”, “이직을 생각해요?”라고 물어본다. 그 시민이 겪은 일이 있을 때만 대답이 달라진다. 혼자 플레이할 때도 친구와 아직 풀지 못한 다툼에 관해 물을 수 있다.
- ‘마음 나누기’에서 친구가 부탁을 다시 설명하면 답하기 전에 대화를 닫아 본다. 다음 날 ‘이야기 마저 듣기’를 누르면 그 설명에서 이어진다. 그사이 내가 위로를 받거나 안부를 주고받아도 친구의 부탁과 남은 답변 기회는 그대로다. 친구가 되자는 제안을 받았다면 먼저 그 제안에 답하면 된다. 처음 부탁을 기억하는 기간은 일주일이다.
- 이름을 소개하거나 이미 한 약속을 지킬 때는 그 대화가 우선이다. 공유 시민에게 근황을 물을 때는 대표 시민의 번호만 조회한다. 이 조회로 질문 내용이나 주제를 보내지 않는다.
- 같은 번호가 다른 월드에서 다른 사람일 수 있다. 공유 시민과 플레이어 사이의 별명, 약속, 대화와 사고 기억은 현재 방문과 몸에만 남는다. 공유 시민으로 직접 살아갈 때는 월드와 시민 번호, 그 시민을 대표하는 개별 인물 번호로 이 기기의 몸을 구분한다. 이어하기는 같은 월드에 다시 연결해서 그 사람임을 확인할 수 있을 때만 가능하다. 예전 저장에 월드가 없으면 새 월드의 시민에게 그 돈이나 기억을 자동으로 옮기지 않는다. 서버가 바뀌면 창을 닫고 이전 답변이 늦게 도착해도 표시하지 않는다. 공유 시민끼리 쌓은 관계는 서버에서 이어진다. 개인 저장 파일의 기존 이웃과 약속도 그대로 남는다.

### 관찰에서 선택까지

1. **단골이 될 기회**. 공유 서버가 기존 점심과 일부 낮 외출의 목적지를 고를 때만 [지도에서 추린 식사 후보](../research/nationsim/meeting_places.py)를 쓴다. 같은 곳을 다시 찾거나 다른 곳을 탐색한다. 출근, 귀가, 외출 여부와 시간을 바꾸지 않는다.
2. **우정과 갈등**. 정차 중 시간이 겹쳐도 일자리를 알아보는 시간은 각자 따로 쓴다. 모두 비어 있는 가장 긴 연속 구간에서 왕복 보행 시간을 뺀다. 각자 대화 상대를 고르고 양쪽의 선택이 일치해야 한다. 안면이 있는 두 사람이 짧게 인사해도 같은 장소에 계속 머무르면 대화를 이어갈 수 있다. 인사 뒤 양쪽이 같은 방문 중인 것을 다시 확인하고, 왕복 시간을 빼고 2분 이상 겹쳐야 한다. 인사와 이어진 대화는 한 번의 만남이다. 긴 대화는 하루에 한 쌍당 한 번만 관계에 남는다. 사흘 이상 쌓인 신뢰가 충분하면 친구로 여기고, 심리적으로 지친 사람이 여러 주제에서 반복해서 의견이 갈리면 거리를 둔다. 양쪽의 감정이 다를 수 있다. 시간이 지나면 다시 말을 걸 수 있다. 지난 갈등을 기억하는 동안 같은 조건에서 또 부딪히면 신뢰가 더 떨어진다. 다음에 차분히 대화를 나누면 관계가 회복될 수 있다.
3. **동네 모임**. 서로 아는 사람이 지인을 소개할 수 있다. 둘 다 그 소개를 받아들일 여유가 있으면, 방금 소개자와 나눈 안부를 반복할 이유는 작아진다. 앞서 쌓은 신뢰가 클수록 이 효과는 약해진다. 처음 모이려면 세 쌍 모두 직접 대화한 이력이 있고 한 쌍 이상이 재회했으며 셋 모두 여유가 있어야 잠시 모일 수 있다. 두 사람이 먼저 이야기를 끝내도 그 자리에 계속 있는 지인이 나중에 합류할 수 있다. 세 사람의 현재 일정과 위치가 다시 확인돼야 한다. 초대는 최대 10분간 유효하다. 같은 자리에 계속 있어도 연장하지 않는다. 자리를 옮기거나 서버를 다시 시작하면 초대가 사라진다. 마지막으로 셋이 쉰 일은 모임 날부터 최대 14일간 기억한다. 오래전의 개인적 대화를 잊어도 처음 보는 사이로 다시 소개하지 않는다. 같은 셋이 그날 쉬었던 일을 모두 기억하고 두 사람이 다시 대화를 택하면, 그동안 개인적인 대화를 잊은 한 사람도 초대할 수 있다. 그사이 생긴 갈등과 본인의 의향을 다시 확인한다. 합석만으로 친밀도가 오르거나 잊은 신뢰가 돌아오지 않는다. 한 명만 자리를 떠나도 ‘함께 쉬는 중’이라고 말하지 않는다. 다른 날 그중 한 명과 대화를 마치고 서로 편한 사이면 그날만 그 안부를 들을 수 있다.
4. **직업 판단**. 서로 믿는 성인끼리 이야기한 뒤 다른 직종의 평균 임금, 대략적인 통근 거리, 새 일을 배울 부담을 현 직장과 비교한다. 고민을 미루거나 지인에게 다시 묻거나 다른 날 여유가 있을 때 8분간 스스로 살핀다. 조건이 맞지 않으면 현 직장에 남고, 마음이 기울면 그 분야의 공고를 찾기로 한다. 같은 친구와 다시 대화하면 달라진 통근 조건과 신뢰를 반영한다. 같은 직종을 재평가할 때는 기존 조사 시간과 기한을 유지하고, 지인이 새 직종을 소개하면 처음부터 알아본다. 처음 일을 소개한 사람이 은퇴했다고 대화 중 알게 되면 현직자에게 묻기로 했던 계획을 접는다. 이미 시작한 구직 활동은 이어간다. 추가로 물어볼 친구를 잊었거나 대화 중 그 친구가 은퇴했다는 사실을 알게 되면, 같은 직종의 다른 친구를 만나 그에게 물어볼 수 있다. 직업 정보가 빠진 것만으로 은퇴를 추정하지 않는다. 이미 들은 두 번째 의견은 유지한다. 이 선택은 채용, 자격, 임금, 사업장을 바꾸지 않는다.

먼저 만나고 싶었던 상대가 다른 사람을 고르면, 서로 친구로 여기는 다음 상대와 일 이야기를 할 수 있다. 본인이 물어볼 일이 있거나 지난번에 같이 쉰 친구가 새로 물어볼 일이 있어야 한다. 두 후보의 차이는 좋은 대화 한 번으로 쌓이는 신뢰의 영향보다 클 수 없다. 서로가 먼저 고른 상대와 본인이 가장 먼저 하려던 질문은 지킨다.

큰 월드에서는 관찰 대상을 4주마다 절반씩 바꾼다. 지난 4주에 실제로 관찰한 단골이 다음 관찰 대상에도 남으면, 점심 때 보았다는 이유로 저녁에 혼자 지내는 모습도 살펴볼 수 있다. 사회 관계나 이직 의향을 보고 표본을 고르지 않는다. 관찰에서 빠져도 기존 관계를 지우지 않는다. 이 단골 기록 자체는 서버를 재시작하면 비워진다. 같은 곳에 먼저 와 있던 사람은 5분에서 10분 뒤 여유 자리가 있으면 한 번 더 살펴볼 수 있다. 같은 방문으로 세고, 서버가 다시 켜지거나 플레이어가 참여하면 이때 쓴 위치 단서는 지운다. 같은 40m 구역 안에서 가게에 들른 세 명 중 두 명이 먼저 자리를 잡고 모두 11분 이상 머물 예정이라면, 한 쌍만 다음 관찰 때까지 기다려 볼 수 있다. 다음 관찰까지 게임 속 시간으로 6분이 넘게 걸리면 기다리지 않는다. 손님의 일정과 이동은 바꾸지 않는다.

기기의 장부에는 시민 쌍 128개까지 최근 일주일의 활동과 별도로 4주 이내의 친분 표시가 남는다. 대화 원문이나 이동 궤적을 수집하지 않는다. 전체 월드의 시계와 전국 인구 계산은 서버에만 있다. 서버를 끄면 그 시점부터 멈춘다. 기기에서 따로 보낸 시간이나 개인적인 기억을 공용 관계로 합치지 않는다.

## English

Two people may have reasons to return to the same place. Neither owes the other a conversation. The distances, timings, psychological thresholds and occupational estimates below are modelling assumptions. No event calendar, designated pair or friendship quota drives the outcomes.

**Try it.** Watch neighbours finish talking on breaks, then meet on another day. A first greeting can pick up on the listener's current lunch break, shopping trip, cafe stop or park visit. Where an open pavement and both plans permit it, they may walk together even when heading to different activities. Ask a nearby primary resident “Have you made any friends?”, “Did you have a fight?” or “Are you changing jobs?” The ordinary reply remains available without a matching experience. In solo play, ask about friends and unresolved arguments with them. Career advice requires a running [shared world](SHARED-WORLD.md#run).

Try leaving a conversation just after a friend explains what they need a second time. Hear them out the next day. You can ask for support, send or receive a greeting, or answer an offer of friendship first. You still have one chance to respond to the original request, within seven days of the question.

| Decision | Evidence and limits |
| --- | --- |
| Return to a stop | The shared server uses existing lunch and eligible midday outings. A 200 m index shortlists two stops. Check distance from the actual anchor, up to 340 m before within-pixel jitter. A daily draw favours the nearer candidate, sometimes the second, and retains independent exploration. A shortlist can miss a closer third option. |
| Speak or pass | A private, fresh observation places both visitors in 20 m cells. Use the farthest possible separation, at most 100 m, and allow for a return walk at 1.25 m/s. Count only the longest continuous overlap free of private job searches, including when a third neighbour joins. Both people have to choose each other. After a quick greeting both visitors must be observed again on the same uninterrupted stop. With two minutes together after travel, they may keep talking. The greeting and conversation count as one contact. |
| Take a question | If the first choice is unavailable, a second choice who wants to talk can ask about work after a shared break or answer a pending question. Both must still consider the other a friend. The preference gap can be at most the trust gained from one good conversation, weighted as in the first choice. A mutual first choice and one's own leading question keep priority. |
| Trust or withdraw | Each mind retains at most eight direct contacts. One exchange per pair per game day can count. Friendship takes at least three distinct days and sufficient trust. Repeated multi-topic disagreement under strain can cause one-sided avoidance. Tension eases with time. A new quarrel while a rupture is remembered lowers trust again. A calmer exchange can restore support. Acquaintances start fading after seven days, established ties after 28. |
| Introduce or join | A mutual acquaintance can introduce strangers. If both would accept, the appeal of immediately catching up again with the introducer falls in proportion to recency, with a floor for trust. This leaves friendships and advice intact. For a first meeting, all three pairs need direct history and at least one pair must have met on multiple days. Five free minutes, proximity, mood and the introducer's willingness matter. A third neighbour can join after the first two finish talking. A fresh observation of each person must confirm the same uninterrupted stop. An invitation ends after ten minutes, on departure or on a server restart. A fresh sighting at the same stop never extends it. The last break is remembered for up to 14 days even if an older one-to-one conversation fades. When all three remember the exact same break and two choose to speak again, the third can be invited even if earlier conversations have faded. The invitation still depends on interest, time, mood and any unresolved strain. Attending gives no trust and never revives a forgotten bond. Present company requires fresh observations of all three. A later conversation can lead to a same-day update about one member. The distinction between a first break and a reunion is kept only while there is live evidence. |
| Stay or look elsewhere | A trusted exchange exposes a different broad occupation. Compare average pay, distance from home using 1 km cells and learning cost. Further advice or independent initiative can lead to an eight-minute comparison on a subsequent leisure break. A tired or lonely person can choose rest. A cautious worker needs a larger margin to consider changing fields. A later conversation with the same friend can change the estimate and whom they approach without resetting the research time or deadline. A different field needs a new enquiry. Hearing of the original contact’s retirement ends the initial plan to ask a current worker. A search already under way can continue. If workers forget whom they planned to ask or learn in conversation that the friend has retired, they can turn to another friend they meet in the field. Missing job data alone does not imply retirement. A completed second opinion stands. No decision grants a vacancy, qualification, income or new workplace. |

### Boundaries and cost

- The device runs the existing [street actors](../public/npc/npc-sim.js). Its [128-pair ledger](../public/npc/citizen-ties.js) stores recent completed activity and a compact recognition marker. A group greeting alone cannot create a friendship. Interruptions do not teach a new topic. There is no new polling loop, population download or client upload of the ledger.
- Asking about a relevant experience uses the existing numeric agent lookup for a nearby primary representative only. This lookup sends neither text nor topic. The [speaker](../public/npc/neighbor-voice.js) uses a small vocabulary of states. Peer IDs, precise workplaces, private scores and job samples stay out of the answer. Existing private conversations and promises take priority. Personal conversation with a shared-world representative, including introductions, promises and incidents, lasts for this visit in this body. A shared citizen's local body slot is keyed by world instance, agent and replica. Resuming requires the same connected world to identify that citizen again. An older unscoped slot is never assumed to belong to that world. When the server changes, a reused numeric ID cannot inherit a conversation or a late reply. The relationships between residents live on the server. The checks on this route do not change separate optional language-model settings.
- The [idle observer](../research/nationsim/minds_bridge.py) runs at the existing service cadence, at least five game minutes apart. A maximum of 4,096 stop probes feeds up to eight detailed profiles. A spare slot can confirm an earlier visitor at the same stop once, five to ten minutes later. It counts as the same visit. The temporary cell record clears on restart or when players join. At most half the probes revisit a neighbourhood panel, selected from up to 32,768 host-side candidates once per 28 game days. When the population exceeds the candidate budget, split the panel into alternating waves. Renew one every 28 game days. Continuing visitors with a lunch observation in the previous period retain their eligibility for spare leisure slots. This sampling history is temporary. Restarting the server reconstructs the panel from the seed and period, without the leisure counters. A panel change does not erase a relationship. Other probes rotate. At most one newly observed pair can wait one observation for a third visitor. All three must be at shop stops in the same 40 m square. All need at least eleven scheduled minutes left. Skip this delay if the service clock puts the next probe more than six game minutes away. No future slot is reserved. A spare slot can follow a returning visitor during leisure, without reading their friendships or job goals. Only acknowledged visits consume a stop. A subscribed region takes priority. Idle observation issues no travel commands.
- The [baker](../research/nationsim/build_meeting_places.py) uses category 0 signs and the map's 40 m built-up mask. It retains a point per eligible 160 m cell, with no business names. The source credits and coordinate frame are in the file. The table is server-only. These are possible meeting sites. Hours, door access, actual occupancy and pedestrian reachability remain unverified.
- [Checkpoints](../research/seoulsim/society/mind-service.mjs) retain small contact records, the last group, a work lead if present, and simulation time. Fresh stop and job observations are discarded. Neither elapsed wall time during shutdown nor an optional research timer advances shared encounters. Personal save files cannot overwrite the community. Existing macro feedback uses the observed population and sentiment. Simulated meetings never become duplicate device events.

## Replay

**잠깐 들른 이웃이 먼저 떠나면**

혼자 플레이할 때 두 사람이 답을 주고받은 뒤, 뒤늦게 합류한 이웃이 전화를 보러 자리를 뜰 수 있다. 두 사람은 그 대화를 기억한다. 인사만 건넨 이웃과의 약속은 생기지 않는다. 그 뒤 출근길에 세 번 마주쳐도 최근 기록 세 칸 중 한 칸에는 함께 보낸 휴식이 남는다. 다른 날 다시 쉬면서 대화를 끝내면 서로를 친구로 알아볼 수 있다.

다툰 두 사람이 새 직장에서 만나면 일 이야기는 해도 나란히 걷지는 않는다. 같은 집에 살게 돼도 마찬가지다. 사과를 주고받은 뒤에는 함께 걸을 수 있다. 아래 검사는 같은 두 사람이 다시 만날 조건을 만들어 선택을 확인한다. 실제 거리에서 만나는 빈도는 측정하지 않았다.

`node tests/npc-meal-integration.mjs`에서 6일째에 다툰 친구에게 “누구랑 다퉜어요?”라고 묻는다. 그날 또 만나면 한 사람이 시간을 달라고 하고 두 사람은 각자 갈 길을 간다. 7일째에 사과가 끊기면 저장하고 다시 만나도 서먹하다. 둘 다 사과하면 그날부터 사흘 뒤까지 화해했다고 답한다. 소식을 늦게 들은 사람이 먼저 묻고 나중에 자기 말투를 사과한다. 소식을 전한 친구는 연락하지 못한 일을 사과한다. 다툼 중인 관계에만 어느 쪽이 섭섭했는지 표시하고, 화해하면 표시를 지우고 날짜를 남긴다. 예전 저장에 이 표시가 없으면 구체적인 잘못을 누구에게도 돌리지 않는다. 다른 친구가 있으면 “동네에 친구 있어요?”에는 그 인연을 떠올린다.

직접 말을 걸어 응원을 부탁한 친구에게 농담으로 답한 뒤 창을 닫아 본다. 다음 날부터 일주일이 지나기 전에 다시 만나면, 여유가 있는 친구는 ‘이야기 마저 듣기’에서 그 부탁을 이어 간다. 버튼을 누르는 사이 친구가 일을 시작해도 남은 답변 기회는 그대로다. 새 질문을 고르면 오늘의 대화가 시작된다.

**When a visitor leaves early**

In solo play, two neighbours remember a conversation they finished even if a newcomer walks away to check a phone. An unanswered greeting makes no promise. After three more chats on the way to work, one of the three existing records can still recall a shared break. A second conversation on a break another day can turn recognition into friendship.

After a quarrel, the two can discuss work without leaving together. A new job or a shared home cannot settle the dispute. Once both people finish making up, they can walk together again. The tests arrange opportunities to meet and check what happens next. They do not estimate how often those opportunities occur.

Run `node tests/npc-meal-integration.mjs`. Ask “Did you have a fight?” after the argument on day six. When they meet again that day, one asks for time and they go their separate ways. If the apology on day seven is interrupted, the answer survives a reload. After both finish apologizing, each remembers making up that day and for the next three days. The friend who heard last asks the question and later apologizes for speaking sharply. The other apologizes for losing touch. The pair record tracks who was upset only until they make up, when a date replaces that flag. Older saves with no flag use a mutual apology. Run `node tests/regional-neighbors.mjs` to check both speakers in both encounter orders on both days. If another friendship is intact, “Have you made any friends?” brings it up.

Try a joke when a friend needs encouragement, then close the conversation. Meet again on a later day within a week and choose “Hear the rest” when the friend has time. If work starts just as you tap, the earlier request and the remaining chance to answer survive. Asking a new question starts today's conversation instead.

**하루가 바뀌면**

같은 두 시민을 일주일간 매일 정오에 만나게 한다. 그날의 소식이 없어도 공유 서버의 시간으로 일별 감정을 계산한다. 같은 날에는 같은 조건으로 저장본을 불러와도 감정의 일별 변동분이 달라지지 않는다. 지난 폭우를 새 예보로 간주하지 않으며, 어제 시작한 대화의 답장이 늦게 도착해도 위로가 하루 늘지 않는다. 다음 날 이 시민을 먼저 조회하든 그대로 두든 외로움 집계와 다음 목표는 같다. 기상 소식이 끊기면 어제의 폭우를 이유로 오늘도 우산을 챙기지 않는다.

**A change of day**

In `tests/mind-long-ties.mjs`, two people meet at noon over seven days. Their daily affect follows the shared simulation clock even if there is no bulletin. Revisiting a profile or restoring its record does not reroll the day. Yesterday's rain does not enter today's calculation. A reply sent before midnight can arrive afterwards without extending relief. Checking on a citizen before the next round leaves the loneliness count and the next goal unchanged. A storm alert can prompt a thought about an umbrella on the reported day. The host uses the existing goal evaluation loop with no additional population scan or browser timer.

**은퇴 소식**. `tests/mind-work-choices.mjs`는 같은 성인에게 현재 직업을 알 수 없는 경우와 은퇴를 확인한 경우를 따로 입력한다. 짧은 인사가 끝나도 아직 질문이 남는다. 충분히 대화한 뒤에만 계획이 달라진다. 기존 인구 모형이 자동으로 은퇴 시기를 정한다는 뜻은 아니다.

**Retirement news**. `tests/mind-work-choices.mjs` supplies an explicit retirement observation and compares it with missing employment details. A short greeting leaves the question open. The plan changes only after a conversation. The fixture supplies the transition. It does not model when workers retire.

**열흘 만의 재회**. `node tests/mind-long-ties.mjs`에서 사흘 이상 알고 지낸 두 사람이 다툰 뒤 열흘 만에 다시 만난다. 재회 때 한 사람의 스트레스만 달리했다. 차분하게 대화한 경우 이튿날 옛 친구를 다시 골랐다. 또 다툰 경우 이튿날 두 사람 모두 만날 수 있어도 다른 이웃을 골랐다. 이후 두 경우 모두 우정을 회복했다. 세 가상 시민을 비교한 모형 실험이다.

**Meeting after ten days**. Run `node tests/mind-long-ties.mjs`. Two friends disagree under strain on consecutive days. Only one person's stress at the reunion changes between runs. Trust goes from 0.92 to 1 after a calm exchange and to 0.84 after another quarrel. Both people are available the next day. The first run picks the old friend and the second picks a neighbour. Six days after the reunion a calmer exchange restores friendship in both runs. These are model choices for three synthetic citizens.

```sh
node tests/shared-history.mjs
node tests/street-meetings.mjs
node tests/npc-meal-integration.mjs
node tests/citizen-drawer.mjs
node tests/mind-shared-plans.mjs
node tests/mind-long-ties.mjs
node tests/mind-circle.mjs
node tests/mind-work-choices.mjs
python3 research/nationsim/build_meeting_places.py --check
python3 research/nationsim/client/check_neighborhood.py --seeds 3 21 42
python3 research/nationsim/client/check_neighborhood.py --rollover --seeds 3 21 42
python3 research/nationsim/client/check_neighborhood.py --follow --seeds 3 21 42
```

**같은 점심, 다른 관찰 간격**. `mind-long-ties.mjs`는 같은 두 사람이 사흘간 매일 정오부터 30분 동안 같은 가게에 머무는 조건을 쓴다. 400초에만 확인할 때와 도중에 인사를 관찰할 때 모두 하루에 한 번씩 만나고 사흘째 서로를 친구로 여긴다. 누군가 떠나거나 목적지가 바뀌면 끝난 인사를 다시 잇지 않는다. `mind-work-choices.mjs`에서는 두 친구가 함께 있을 때 누구에게 이직 상담을 하려던 참이었는지도 첫 인사에 반영한다. 서로 선택한 뒤 왕복 보행 시간을 빼고 2분 이상 남아야 조언이 오간다. 도착 시점이나 거리가 다르면 먼저 만날 수 있는 상대가 달라진다. 이 시간과 신뢰 기준은 모의실험용 가정이다.

**Same lunch, different observation times**. In `mind-long-ties.mjs`, two people stop at the same shop from noon to 12:30 on three days. Sampling once at 400 seconds or also observing the earlier greeting yields one contact per day and mutual friendship on day three. Leaving or changing stops ends the greeting. In `mind-work-choices.mjs`, a question about changing jobs helps decide which friend to greet first. Advice requires mutual choice and at least two minutes after allowing for the walk both ways. Arrival time and distance can change who is available first. Timing and trust thresholds are modelling choices.

The first `check_neighborhood.py` command compares identical synthetic populations of 24,000 per seed over 28 game days. It samples lunch from 11:55 to 13:31 and evenings from 18:00 to 21:54 every six game minutes. Use `--lunch-only` to isolate the earlier window. The control keeps independent destinations and rotating probes. The comparison combines map-based stops and longitudinal observation. Both use the same decision rules and profile cap. The number of actual observations varies. The experiment cannot isolate the effect of either change or estimate contact rates for Korea.

The second command pairs two policy runs per seed on a larger synthetic population of 96,000 at lunchtime. Both observe the same people and the same stops on days 21 to 27, counted from day zero. On day 28 the control refreshes both halves of the panel. The other arm refreshes only one half, with the same draw for that half. Among the pairs that spoke before the change (`beforePairs`), `across` counts those seen speaking again on days 28 to 34. A missed observation does not show that the relationship ended.

The third command watches the 24,000-person neighbourhood for 84 days per seed. `friendsFourWeeksLater` requires a mutual friendship at least 28 days old. Check both memories **before and after** each return conversation. Restart the count if either friendship lapsed. `metAfterAvoidance` includes a new exchange even if the pair argued again. Both must still remember each other. `talkedAfterAvoidance` requires a subsequent conversation where both still remembered each other and neither avoided the other afterwards. `friendsAfterAvoidance` requires mutual friendship at the end of that or a later conversation, before either person forgets the other. `triosOnMultipleDays` counts the same people gathering on separate days, regardless of who invited them. `triosWithCatchup` counts distinct groups where at least one member could later tell the player about speaking again with one of the other two. The observer checks both speakers at the time of that conversation.

`repeated` counts pairs observed talking on different days. `everMutualFriends` and `everAvoided` count pairs that crossed a threshold at least once. `asked` counts people who formed an intention to ask. `sought` and `compared` count people who began a search and a comparison respectively. `stayed` and `pursuing` count distinct people who showed each preference after the comparison interval. A person may reconsider. `circles` counts distinct trios. `gatherings` counts all breaks together, including `reunions` where the introducer remembers that particular group. A group can form without ever reuniting. The driver runs local NumPy plans and the JS mind service in memory. It does not measure a GPU, frame rate, live server throughput or player enjoyment.

### 관찰된 일과 한계 / Observations and limits

같은 시작 조건으로 3회씩 실행한 합계다. 지인이나 사건은 따로 지정하지 않았다. 대화가 가능했던 관찰 건수 자체가 달라서 이 수치로 실제 주민의 우정 형성률이나 플레이 재미를 추정할 수 없다.

Each arm uses the same three seeds. These are simulated counts across runs, not a survey. The new observation pattern changes who can be seen.

| 28일 합계 / 28-day totals | 이전 목적지와 순환 관찰 / Rotating | 단골 장소와 연속 관찰 / Neighbourhood |
| --- | ---: | ---: |
| 정차 관찰 / Stop observations | 1,266 | 9,733 |
| 대화 / Exchanges | 469 | 3,515 |
| 여러 날 대화한 쌍 / Pairs on multiple days | 0 | 580 |
| 서로 친구로 여긴 쌍 / Ever mutual friends | 0 | 99 |
| 한쪽 이상이 거리를 둔 쌍 / Avoidance on either side | 0 | 7 |
| 세 사람 모임 / Distinct trios | 0 | 0 |
| 같은 셋의 재회 / Reunions | 0 | 0 |

단골 장소를 이어서 관찰한 표본에서 10명이 다른 직종에 관해 다시 물어보려 했다. 2명이 조건을 찾아 비교했다. 1명은 계속 알아보기로 했고 1명은 현직을 택했다. 28일 동안은 어느 쪽에서도 세 명이 함께 쉰 사례를 관찰하지 못했다.

In the neighbourhood runs, 10 people considered asking about another occupation. Two looked into it and compared options. One kept looking and one stayed. Neither arm recorded a three-person break in the first 28 days.

### 월 경계의 재관찰 / Sampling across the monthly boundary

9만 6천 명씩 세 표본에서 첫 주에 대화한 799쌍은 두 방식에서 모두 같았다. 둘째 주에도 대화가 관찰된 쌍은 전체를 교체할 때 8쌍, 절반만 교체할 때 49쌍이었다. 관찰이 이어진 횟수로, 우정이 유지된 비율은 알 수 없다.

Across the three larger populations, the first week produced the same 799 talking pairs in both arms. In the next week 8 were seen speaking again under full replacement (2, 4, 2), compared with 49 under staggered replacement (15, 22, 12). This measures repeated observation. It does not establish friendship survival.

### 열두 주 동안 다시 만난 사람 / Twelve weeks of return visits

시민을 미리 짝짓지 않고 표본마다 같은 2만 4천 명을 84일 동안 관찰했다. 28일 실험과 같은 출발점이므로 위 표에 더하지 않는다. 31,501건의 정차 관찰에서 직접 대화 10,555건, 서로 다른 쌍 6,483쌍을 보았다.

These 84-day runs start from the same three neighbourhood populations as the shorter runs. Each follows 24,000 people. They cover 31,501 stop observations and 10,555 conversations between 6,483 distinct pairs. They include the earlier weeks.

| 관찰 결과 / Observation | Seed 3 | Seed 21 | Seed 42 | 합계 / Total |
| --- | ---: | ---: | ---: | ---: |
| 여러 날 대화한 쌍 / Pairs on multiple days | 753 | 693 | 701 | 2,147 |
| 서로 친구로 여긴 쌍 / Ever mutual friends | 111 | 108 | 110 | 329 |
| 4주 뒤 대화 전에도 친구였던 쌍 / Still friends before speaking after four weeks | 30 | 22 | 27 | 79 |
| 한쪽 이상이 거리를 둔 쌍 / Avoidance on either side | 9 | 4 | 5 | 18 |
| 갈등 뒤 서로 기억한 채 다시 대화한 쌍 / Spoke again while both remembered | 3 | 3 | 0 | 6 |
| 대화를 마치고 둘 다 거리를 두지 않은 쌍 / Neither avoided the other after talking | 2 | 0 | 0 | 2 |
| 기억이 이어지는 동안 서로 친구가 된 쌍 / Mutual friends before either forgot | 2 | 0 | 0 | 2 |
| 세 사람 모임 / Distinct trios | 6 | 2 | 3 | 11 |
| 이후 두 사람이 다시 대화하고 이를 언급할 수 있었던 모임 / Trios with a later two-person catch-up | 3 | 1 | 2 | 6 |
| 다른 날 다시 모인 세 사람 / Trios seen together on multiple days | 0 | 0 | 0 | 0 |

재회한 날 대화를 시작하기 **전과 후**를 모두 확인했다. 한쪽이라도 친구로 여기지 않았다면 4주 계산을 처음부터 다시 한다. 한때 거리를 뒀던 두 사람이 다시 만났더라도 어느 한쪽이 상대를 잊었다면 대화 재개로 세지 않는다. 6쌍은 상대를 기억한 채 다시 말했고, 그중 2쌍은 대화가 끝난 뒤에 둘 다 더 이상 상대를 피하지 않았다. 이 두 쌍이 갈등 전에도 친구였는지는 알 수 없다. 관측되지 않은 사람의 관계를 추정하지 않는다.

The four-week count resets if either person no longer considers the other a friend before or after an exchange. Of the six pairs that spoke again, two ended a conversation with neither side avoiding the other. A later friendship does not imply the two people were friends before the disagreement. We cannot infer relationship outcomes outside these observations.

직종을 다시 물어볼 생각을 한 42명 중 18명이 탐색을 시작했고, 15명이 여유 시간에 조건을 비교했다. 13명은 탐색을 이어갔고 2명은 현직을 택했다. 세 사람의 재회는 조건을 지정한 별도 검사에서만 확인했다.

Of 42 workers who considered asking about another occupation, 18 started looking and 15 compared options during free time. 13 kept looking and 2 chose to stay. The three runs had no repeat gathering of the same trio.

같은 세 표본의 이전 실행과 비교하면 4주 뒤에도 친구였던 쌍은 73쌍에서 79쌍으로, 모임은 7개에서 11개로 늘었다. 여러 날 대화한 쌍은 2,168쌍에서 2,147쌍으로 줄었다. 실제로 관찰한 방문과 대화 수도 함께 달라졌다. 이 차이만으로 이용자가 더 재미를 느꼈다고 판단할 수 없다.

In the previous runs with the same seeds, 73 pairs were still friends after four weeks, 7 trios gathered and 2,168 pairs spoke on multiple days. The new runs found more surviving friendships and trios but fewer pairs talking on multiple days. Sampling and the number of conversations also changed. These observations do not measure player enjoyment.

`tests/mind-circle.mjs`에서는 같은 가게에 같은 세 사람을 30분간 머물게 하고 첫 6분 동안의 관찰 간격만 바꾼다. 두 사람의 대화가 먼저 끝나도, 세 번째 사람이 함께 쉴 시간이 되면 20초 간격과 6분 간격 모두 한 번씩 재회한다. 거절, 이동, 갈등, 다른 모임으로 기억이 바뀐 경우에는 합류하지 않는다.

In `tests/mind-circle.mjs`, the same visitors plan to spend half an hour at a shop. Sampling every 20 seconds or once at six minutes now leads to one reunion in each case. A refusal, departure, disagreement or changed group memory prevents the late arrival from joining.

대화 후 세 번째 사람이 늦게 도착하는 검사에서는 초대 후 10분까지는 재회가 한 번 기록됐고 세 명 모두 같은 모임을 이야기했다. 11분에는 같은 자리를 다시 관찰해도 초대가 끝나 재회로 세지 않았다.

In the delayed arrival check, joining exactly ten minutes after the invitation counts once and all three acknowledge the break. At eleven minutes the invitation has expired even when the same visits are still being observed.
