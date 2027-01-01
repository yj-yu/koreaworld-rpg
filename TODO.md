# 재미있을 것 같은 것들 / Things that could be fun

앞으로 넣어 보면 재미있을 놀이를 모아 두는 곳입니다. 할 일을 배정한 표가 아니라 생각을 나누는 자리예요. 여기 없는 것을 만들어도 되고, 여기 있는 것을 다르게 풀어도 됩니다.

- 다 만들었으면 그 구현 PR에서 항목을 통째로 지웁니다. 완료 표시나 기록은 남기지 않습니다. 일부만 만들었으면 남은 부분만 적어 둡니다.
- 떠오른 생각은 누구든 더합니다. 무엇이 재미있는지, 가장 작은 첫 판은 무엇인지 두세 문장이면 됩니다. 한국어와 영어를 한 항목에 함께 적습니다.
- 시작하기 전에 열린 PR과 코드에서 같은 것이 있는지 찾아봅니다. 해 보니 재미없으면 지워도 됩니다. 까닭은 PR에 적습니다.
- 순서는 우선순위가 아닙니다. 사실성, 성능, UI 검토 규칙은 [AGENTS.md](AGENTS.md)를 그대로 따릅니다.

This is a place to share ideas for play, not a list of assigned work. Build something that isn't here, or solve one of these in your own way.

- When an idea is built, delete its whole entry in the PR that builds it. Leave no done marks or history. If only part is built, keep what remains.
- Anyone can add an idea. Two or three sentences will do: what makes it fun, and the smallest first version. Write Korean and English in the same entry.
- Before starting, look for the same thing in the open PRs and the code. If a try turns out not to be fun, delete the entry and say why in the PR.
- The order is not a priority. Realism, performance and UI review rules in [AGENTS.md](AGENTS.md) still apply.

## 남의 하루로 / Through someone else's day

### 고양이로 하루 / A day as the alley cat

사람 말고 동네 고양이에게 깃듭니다. 담장과 실외기가 길이 되고, 방금 세운 차의 따뜻한 보닛이 목적지가 됩니다. 사람들은 나를 보고 쪼그려 앉거나 못 본 척 지나갑니다. 말을 못 하니 같은 동네가 전혀 다르게 보입니다.

첫 판: 골목 한 블록, 따뜻한 곳 셋 찾기, 밥 챙겨 주는 사람 한 명 만나기. 이어 쓸 것: `public/street/cat.js`, `public/journey/street-animals.js`.

Possess the neighbourhood cat instead of a person. Walls and air conditioner units become paths, and the warm bonnet of a car that just parked becomes a destination. People crouch down for you or pretend not to see you. Unable to speak, you see the same block very differently.

First version: one block, three warm spots to find and one person who puts out food. Builds on `public/street/cat.js` and `public/journey/street-animals.js`.

## 권능을 내려놓고 / Without the powers

권능을 없애는 것이 아니라 플레이어가 스스로 쓰지 않기로 하는 도전입니다. 언제든 그만두고 날아가도 됩니다.

These are challenges the player chooses. The powers stay available, and you can quit and fly away at any moment.

### 만 원으로 땅끝까지 / To the southern tip on 10,000 won

서울에서 만 원만 들고 해남 땅끝까지 갑니다. 날거나 순간이동하면 끝입니다. 모자란 차비는 가는 길의 시장과 농가에서 일해서 벌고, 어디서 자고 무엇을 탈지 직접 정합니다. 사람마다 다른 길이 나오므로 끝나면 지나온 길과 만난 사람을 한 장으로 남깁니다.

첫 판: 서울에서 대전까지 한 구간. 이어 쓸 것: 시외버스와 기차, `public/quests/shift.js`, `public/share`.

Leave Seoul with 10,000 won and reach Ttangkkeut in Haenam. Flying or teleporting ends the run. Earn the missing fare by working at markets and farms along the way, and decide where to sleep and what to ride. Every run takes a different road, so finish with one page of the route and the people you met.

First version: the single leg from Seoul to Daejeon. Builds on intercity buses and trains, `public/quests/shift.js` and `public/share`.

### 귀성길 / The holiday drive home

명절 전날, 가족을 태우고 고향으로 갑니다. 지금 떠날지 새벽에 떠날지, 고속도로를 버리고 국도로 갈지가 진짜 승부입니다. 뒷자리에서는 아이가 멀미를 하고 할머니는 휴게소에 들르자고 합니다. 가장 빨리 가는 것보다 모두 웃으며 도착하는 쪽이 점수가 높습니다.

첫 판: 한 노선, 출발 시각 셋, 차 안 사건 다섯. 정체는 공개된 명절 교통량으로 맞추고 추정이면 표시합니다. 이어 쓸 것: `public/god/family.js`, `src/traffic`.

The day before a holiday you drive the family to their hometown. The real contest is whether to leave now or before dawn, and when to give up the expressway for the old road. A child gets carsick in the back and grandmother wants to stop at the rest area. Arriving with everyone smiling scores higher than arriving first.

First version: one route, three departure times, five events in the car. Fit the jams to published holiday traffic and mark estimates. Builds on `public/god/family.js` and `src/traffic`.

## 작은 일이 커지는 순간 / Small things that grow

### 이삿날 / Moving day

진행 중. J에서 도시 놀이의 이사 돕기를 열면 가상 이웃 여덟 명의 사다리차 퍼즐, 짐 싣기, 하차와 가구 배치, 식사, 수첩에서 새집 3D 재방문을 할 수 있습니다. 월드에서 실제 시민의 거주지를 바꾸는 단계는 남아 있습니다.

In progress. Open Help with a move in the city play section of J to run a ladder truck, pack, unload, furnish and revisit eight fictional homes in 3D after dinner. Changing a resident's address in the live world is still open.

이웃의 이사를 돕습니다. 사다리차가 창문으로 상자를 내리고, 나는 트럭 짐칸에 무거운 것부터 빈틈없이 쌓습니다. 상자에서 나온 물건으로 이 사람이 어떻게 살았는지 알게 되고, 새집에서는 바닥에 앉아 짜장면을 먹습니다. 다음에 그 동네에 가면 그 사람이 정말 그 집에 삽니다.

첫 판: 짐 열 개, 트럭 한 대, 같은 구 안의 이사. 이어 쓸 것: `public/interact/hands.js`, `public/interact/loose.js`, `public/home`.

Help a neighbour move. A ladder truck brings boxes down from the window while you pack the lorry tightly, heavy things first. What comes out of the boxes tells you how this person lived, and in the new home you eat jajangmyeon on the floor. Next time you visit, they really live there.

First version: ten items, one lorry, a move inside one district. Builds on `public/interact/hands.js`, `public/interact/loose.js` and `public/home`.

### 서울 이웃 협동조합 / Seoul neighbourhood co-op

- [x] 도시 도장 → 여행 수집 기록 → 조합 수첩. 여덟 구에서 공방과 장터 등 일곱 일감을 골라 이웃의 배달 부탁을 엽니다. 이사 도전은 선택입니다. 기존 놀이의 이삿날과 저장 기록을 공유하지 않습니다.
- [x] In Travel collections, finish a local job to open the sender's district mail. Eight routes with three handovers each. The optional six-stage challenge has separate saves from Moving day in Local activities.

### 하나씩 늘어나는 합주 / A band that gathers

혼자 치는 기타 소리에서 시작합니다. 동네를 돌며 악기를 다루는 시민을 찾아 데려오면 한 명마다 소리가 한 겹씩 쌓입니다. 드럼 치는 사람은 야근 중이고, 해금 켜는 어르신은 낮에만 나옵니다. 저녁에 모두 모이면 지나가던 사람들이 멈춰 섭니다.

첫 판: 연주자 셋, 곡 하나, 자리 하나. 소리는 그 자리에서 합성하거나 쓸 수 있는 녹음만 씁니다. 이어 쓸 것: `public/journey/busk-core.js`, `public/journey/city-sounds.js`, `public/npc/audience-wave.js`.

It starts with one guitar. Walk the neighbourhood, find citizens who play and bring them along, and each adds one layer of sound. The drummer is working late, and the older haegeum player comes out only by day. When everyone gathers in the evening, passers-by stop to listen.

First version: three players, one tune, one spot. Synthesise the sound or use only recordings with a suitable licence. Builds on `public/journey/busk-core.js`, `public/journey/city-sounds.js` and `public/npc/audience-wave.js`.
