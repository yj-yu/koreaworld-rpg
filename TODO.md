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

### 되감기 탐정 / Rewind detective

골목에서 자전거가 사라졌습니다. 신은 그 골목의 시간을 한 시간씩 되감아 누가 지나갔는지 보고, 한 사람을 골라 뒤를 따라가 까닭을 알아냅니다. 훔친 줄 알았는데 급한 이웃에게 빌려준 것일 수도 있습니다. 시민의 일과가 날짜와 사람으로 정해지니 단서가 꾸며 낸 글이 아니라 실제 동선이 됩니다.

첫 판: 골목 하나, 사건 하나, 지나간 사람 셋. 이어 쓸 것: `public/npc/work-day.js`의 `planForDay`, `public/npc/citizen-memory.js`.

A bicycle is gone from an alley. As the god you rewind that alley hour by hour, see who passed, pick one person and follow them to find out why. It may not be a theft at all, only a loan to a neighbour in a hurry. A citizen's day is fixed by date and person, so the clues are real movements instead of written text.

First version: one alley, one case, three passers-by. Builds on `planForDay` in `public/npc/work-day.js` and `public/npc/citizen-memory.js`.

### 여섯 다리 건너기 / Six introductions

모르는 시민 한 명이 목표로 주어집니다. 지도도 순간이동도 없이, 아는 사람에게 소개를 받아 한 다리씩 건너 그 사람을 만나야 합니다. 친한 사람일수록 더 먼 인연을 소개해 줍니다. 끝나면 나와 그 사람을 이은 길이 지도에 한 줄로 남습니다.

첫 판: 같은 구 안에서 세 다리. 이어 쓸 것: `public/god/ripple.js`의 `ties`, `public/npc/citizen-ties.js`, `docs/CITIZEN-MEMORY.md`의 이웃 소개.

You are given one stranger to meet. No map pin, no teleport: you get there only by being introduced, one acquaintance at a time. The closer someone is to you, the farther the person they will introduce. At the end the chain between you two stays on the map as a line.

First version: three introductions inside one district. Builds on `ties` in `public/god/ripple.js`, `public/npc/citizen-ties.js` and the introductions in `docs/CITIZEN-MEMORY.md`.

### 같은 길, 다른 몸 / Same street, another body

늘 걷던 500 m를 여섯 살 아이, 무릎이 아픈 어르신, 휠체어를 탄 사람으로 다시 갑니다. 눈높이와 걸음 속도가 바뀌고, 계단 두 칸과 짧은 초록불이 갑자기 큰일이 됩니다. 막힌 곳을 신고하면 동네 지도에 쌓이고, 다음 사람의 길이 그만큼 쉬워집니다.

첫 판: 지하철역에서 병원까지 한 길, 몸 셋. 보행 속도와 신호 시간은 공식 기준을 찾아 쓰고, 실제 턱 높이를 모르면 추정으로 표시합니다. 장애를 벌칙처럼 그리지 않습니다.

Walk a familiar 500 m again as a six-year-old, as an older person with a bad knee and in a wheelchair. Eye height and pace change, and two steps or a short green light suddenly matter. Reports of blocked spots collect on the neighbourhood map and make the way easier for the next person.

First version: one route from a metro station to a hospital, three bodies. Take walking speeds and signal times from official standards, and mark kerb heights as estimates when unknown. Never present a disability as a penalty.

### 하루만 바꿔 살기 / Swapped for a day

두 시민의 하루를 맞바꿉니다. 새벽에 일어나는 시장 상인이 야근하는 개발자의 자리에 앉고, 그 반대도 벌어집니다. 한쪽을 직접 살고 나면 다른 쪽이 어떤 하루를 보냈는지 들려줍니다. 서로를 조금 알게 된 두 사람은 나중에 거리에서 알아보고 인사합니다.

첫 판: 정해 둔 두 사람, 장면 넷씩. 이어 쓸 것: `public/god/body.js`, `public/npc/daily-life.js`, `public/npc/bond-greeting.js`.

Swap the days of two citizens. A market trader who rises before dawn takes the seat of a programmer working late, and the other way round. After you live one side, you hear how the other side went. Later the two recognise each other in the street and say hello.

First version: two chosen people, four scenes each. Builds on `public/god/body.js`, `public/npc/daily-life.js` and `public/npc/bond-greeting.js`.

### 고양이로 하루 / A day as the alley cat

사람 말고 동네 고양이에게 깃듭니다. 담장과 실외기가 길이 되고, 방금 세운 차의 따뜻한 보닛이 목적지가 됩니다. 사람들은 나를 보고 쪼그려 앉거나 못 본 척 지나갑니다. 말을 못 하니 같은 동네가 전혀 다르게 보입니다.

첫 판: 골목 한 블록, 따뜻한 곳 셋 찾기, 밥 챙겨 주는 사람 한 명 만나기. 이어 쓸 것: `public/street/cat.js`, `public/journey/street-animals.js`.

Possess the neighbourhood cat instead of a person. Walls and air conditioner units become paths, and the warm bonnet of a car that just parked becomes a destination. People crouch down for you or pretend not to see you. Unable to speak, you see the same block very differently.

First version: one block, three warm spots to find and one person who puts out food. Builds on `public/street/cat.js` and `public/journey/street-animals.js`.

## 권능을 내려놓고 / Without the powers

권능을 없애는 것이 아니라 플레이어가 스스로 쓰지 않기로 하는 도전입니다. 언제든 그만두고 날아가도 됩니다.

These are challenges the player chooses. The powers stay available, and you can quit and fly away at any moment.

### 첫차까지 / Until the first train

홍대에서 막차를 놓쳤고 지갑에는 2만 원이 있습니다. 심야버스를 기다릴지, 찜질방에서 눈을 붙일지, 모르는 사람과 택시를 나눠 탈지, 그냥 한강을 걸어서 건널지 고릅니다. 새벽 도시에는 낮에 못 보는 사람들이 있고, 집에 닿았을 때 뜨는 해가 보상입니다.

첫 판: 출발지 하나, 집 하나, 방법 넷. 이어 쓸 것: `public/metro/metro-clock.js`, `public/traffic-ext/bus-service.js`의 심야버스, `public/props-ext/bathhouses.js`, 지갑.

You missed the last train in Hongdae with 20,000 won in your wallet. Wait for the night bus, doze in a bathhouse, share a taxi with a stranger or simply walk home across the Han. The city before dawn has people you never meet by day, and the sun coming up as you reach home is the reward.

First version: one start, one home, four ways. Builds on `public/metro/metro-clock.js`, the night buses in `public/traffic-ext/bus-service.js`, `public/props-ext/bathhouses.js` and the wallet.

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

### 버스를 30초 붙잡으면 / Hold the bus for thirty seconds

뛰어오는 사람을 위해 버스를 30초 붙잡을 수 있습니다. 잡으면 그 사람은 면접에 늦지 않지만, 안에 탄 누군가는 환승을 놓칩니다. 저녁에 두 갈래의 하루를 나란히 보여 줍니다. 정답은 없고, 내가 누구를 보고 결정했는지가 남습니다.

첫 판: 정류장 하나, 영향받는 사람 셋. 두 갈래는 모형의 추정이라고 밝힙니다. 이어 쓸 것: `public/traffic-ext/bus-boarding.js`, `public/god/two-views.js`.

You can hold a bus for thirty seconds for someone running to catch it. They make their interview, but somebody on board misses a transfer. In the evening you see both versions of the day side by side. There is no right answer, only whom you were looking at when you decided.

First version: one stop, three people affected. Say that both branches are model estimates. Builds on `public/traffic-ext/bus-boarding.js` and `public/god/two-views.js`.

### 내가 도운 사람의 결혼식 / The wedding of someone you helped

오래 도와준 시민이 청첩장을 보냅니다. 식장 자리는 그 사람의 실제 가족과 친구, 그리고 내가 도와 다시 이어진 사람들로 채워집니다. 내가 지나친 인연은 빈 의자로 남습니다. 축의금을 얼마 낼지, 늦은 신랑 친구를 어떻게 데려올지 같은 작은 일을 맡습니다.

첫 판: 인연이 가장 깊은 시민 한 명, 식장 하나, 맡을 일 셋. 이어 쓸 것: 인연 기록(`public/god/wish.js`), `ties`, `public/interact/rooms`.

A citizen you have helped for a long time sends you an invitation. The seats fill with their actual family and friends, and with people who found each other again through you. The ties you passed by stay as empty chairs. You get small jobs, such as choosing how much to give or fetching a late friend of the groom.

First version: the citizen with the deepest bond, one hall, three jobs. Builds on the bonds in `public/god/wish.js`, `ties` and `public/interact/rooms`.

### 이삿날 / Moving day

이웃의 이사를 돕습니다. 사다리차가 창문으로 상자를 내리고, 나는 트럭 짐칸에 무거운 것부터 빈틈없이 쌓습니다. 상자에서 나온 물건으로 이 사람이 어떻게 살았는지 알게 되고, 새집에서는 바닥에 앉아 짜장면을 먹습니다. 다음에 그 동네에 가면 그 사람이 정말 그 집에 삽니다.

첫 판: 짐 열 개, 트럭 한 대, 같은 구 안의 이사. 이어 쓸 것: `public/interact/hands.js`, `public/interact/loose.js`, `public/home`.

Help a neighbour move. A ladder truck brings boxes down from the window while you pack the lorry tightly, heavy things first. What comes out of the boxes tells you how this person lived, and in the new home you eat jajangmyeon on the floor. Next time you visit, they really live there.

First version: ten items, one lorry, a move inside one district. Builds on `public/interact/hands.js`, `public/interact/loose.js` and `public/home`.

### 하나씩 늘어나는 합주 / A band that gathers

혼자 치는 기타 소리에서 시작합니다. 동네를 돌며 악기를 다루는 시민을 찾아 데려오면 한 명마다 소리가 한 겹씩 쌓입니다. 드럼 치는 사람은 야근 중이고, 해금 켜는 어르신은 낮에만 나옵니다. 저녁에 모두 모이면 지나가던 사람들이 멈춰 섭니다.

첫 판: 연주자 셋, 곡 하나, 자리 하나. 소리는 그 자리에서 합성하거나 쓸 수 있는 녹음만 씁니다. 이어 쓸 것: `public/journey/busk-core.js`, `public/journey/city-sounds.js`, `public/npc/audience-wave.js`.

It starts with one guitar. Walk the neighbourhood, find citizens who play and bring them along, and each adds one layer of sound. The drummer is working late, and the older haegeum player comes out only by day. When everyone gathers in the evening, passers-by stop to listen.

First version: three players, one tune, one spot. Synthesise the sound or use only recordings with a suitable licence. Builds on `public/journey/busk-core.js`, `public/journey/city-sounds.js` and `public/npc/audience-wave.js`.

## 함께, 그리고 다시 오게 / Together, and back again

### 시민인 척 / Pretend to be a citizen

함께하기에서 하는 술래잡기입니다. 숨는 사람은 거리의 시민처럼 걷고, 신호를 기다리고, 가게를 들여다봐야 합니다. 술래는 하늘에서 내려다보며 어색한 한 사람을 찾습니다. 시민이 사실적으로 움직일수록 더 재미있어지는 놀이입니다.

첫 판: 한 블록, 술래 하나에 숨는 사람 셋, 5분. 두 화면에서 거리의 시민이 같은 자리에 보이는지부터 확인합니다. 이어 쓸 것: `public/online/univ-online.js`, `public/npc/walk-style.js`.

Hide and seek for Together mode. Hiders have to walk like the citizens around them, wait at the lights and look into shop windows. The seeker watches from above for the one person who seems off. The more lifelike the citizens are, the better this game gets.

First version: one block, one seeker, three hiders, five minutes. Check first that both screens show the same citizens in the same places. Builds on `public/online/univ-online.js` and `public/npc/walk-style.js`.

### 골목 눈싸움 / Snowball fight in the alley

눈이 쌓이면 동네 아이들이 먼저 한 덩이를 던집니다. 차 뒤에 숨어 눈을 뭉치고, 맞은 아이는 웃으며 편을 바꿉니다. 지나가는 어르신이 맞으면 게임을 멈추고 사과해야 합니다. 끝나면 다 같이 골목 눈을 치웁니다.

첫 판: 아이 넷, 골목 하나, 3분. 다치는 표현은 없습니다. 이어 쓸 것: `public/interact/loose.js`의 던지기, `public/journey/snow-core.js`, `public/npc/pace.js`.

When snow settles, the local kids throw first. Pack snow behind a parked car, and a child you hit laughs and changes sides. Hit an older passer-by and the game stops until you apologise. Afterwards everyone clears the alley together.

First version: four kids, one alley, three minutes, and nobody gets hurt. Builds on throwing in `public/interact/loose.js`, `public/journey/snow-core.js` and `public/npc/pace.js`.

### 종소리에서 첫 해까지 / From the bell to the first sunrise

12월 31일 밤 보신각에서 종소리를 듣고, 그대로 밤을 새워 새해 첫 해를 보러 갑니다. 같이 갈 시민을 한 명 고르고, 추운 산길을 오르며 지난 한 해에 내가 이 세상에서 한 일을 이야기합니다. 해가 뜨는 순간 새해 소원 하나를 남기고, 다음 해 같은 날 다시 읽습니다.

첫 판: 보신각에서 남산이나 아차산까지 한 길. 그해 행사 시각과 교통 통제는 공식 안내로 확인합니다. 이어 쓸 것: `public/news`의 행사, `public/journey/sun-core.js`, `public/god/lately.js`.

Hear the bell at Bosingak on the night of 31 December, stay up and go to see the first sunrise of the year. Choose one citizen to come along, and on the cold path up talk over what you did in this world during the year. As the sun appears you leave one wish, and read it again on the same day a year later.

First version: one route from Bosingak to Namsan or Achasan. Check that year's event times and road closures in the official notice. Builds on the events in `public/news`, `public/journey/sun-core.js` and `public/god/lately.js`.

### 타임캡슐 / Time capsule

좋아하는 자리에 물건 하나와 한 줄 편지를 묻습니다. 실제로 한 달이 지나야 열립니다. 열면 묻던 날 곁에 있던 시민들이 그동안 어떻게 지냈는지 함께 나옵니다. 언제 돌아와도 나를 기다리는 것이 하나쯤 있게 됩니다.

첫 판: 캡슐 하나, 30일, 곁에 있던 시민 셋의 근황. 편지는 플레이어 기기에만 두고, 저장 옮기기에도 포함되는지 확인합니다. 이어 쓸 것: `public/god/lately.js`, `public/journey/save-code.js`.

Bury one object and a one-line letter in a place you like. It opens only after a real month. Inside you also find how the citizens who stood nearby that day have been since. Whenever you come back, something is waiting for you.

First version: one capsule, 30 days, news of three citizens who were there. Keep the letter on the player's device and check that moving a save carries it along. Builds on `public/god/lately.js` and `public/journey/save-code.js`.
