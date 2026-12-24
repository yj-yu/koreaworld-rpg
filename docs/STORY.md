# KO-OP 이야기: 시뮬레이션 속 한국에 깃든 신

## 한 줄로

공공데이터로 다시 지은 한국이 있고, 그 안에서 사람들은 출근하고 장 보고 늙어 갑니다. 당신은 그 바깥에서 들어온 존재입니다. 몸이 없어서 시민 한 사람에게 깃들어야 세상을 만질 수 있고, 깃들어 지내는 동안 이 세상의 규칙이 하나씩 손에 들어옵니다.

## 이 이야기가 하려는 것

신의 이야기는 핑계입니다. 남의 하루에 깃들어 그 사람의 소원을 들어주다 보면, 이 나라 사람들이 실제로 어떻게 사는지 보이고, 내가 그 자리에서 어떤 선택을 하는 사람인지도 보입니다. 나를 이해하고 세상을 이해하게 되는 시뮬레이터, 그것이 프로젝트 전체가 가려는 곳입니다 ([VISION.md](VISION.md)). 세상 고치기 권능이 실제 저장소로 이어지는 것처럼, 이 세계는 플레이어와 AI가 함께 계속 고쳐 써 가는 창작물입니다.

## 세계

- 이 한국은 실제 지도, 건물, 도로, 통계로 만든 모형입니다. 시민들은 자기 하루를 삽니다. 자기가 모형 안에 산다는 사실은 모릅니다.
- 세상은 당신이 없어도 돌아갑니다. 당신이 와서 달라지는 건 당신이 손댄 곳뿐입니다.
- 시뮬레이션 결과는 예언이 아니라 모형의 추정입니다. 게임 안에서도 미래를 보는 권능은 "이럴 수도 있다"는 장면으로만 보여 줍니다.

## 당신

- 바깥에서 온 무언가. 이름도 몸도 없습니다. 깨어날 때마다 다른 사람의 하루 한가운데에서 눈을 뜹니다 (첫 시작은 무작위 시민에게 깃듭니다).
- 깃든 사람의 삶은 진짜로 그 사람의 것입니다. 그 사람의 일과를 그대로 따라 살아도 되고, 그 몸을 빌려 마음대로 돌아다녀도 됩니다. 언제든 내 모습으로 돌아올 수 있습니다.
- 신이지만 전능하지 않습니다. 하늘과 시간, 장소와 "만약"은 바꿀 수 있어도 사람의 마음은 바꿀 수 없습니다. 시민은 자기 뜻대로 삽니다.

## 권능

권능은 잠겨 있지 않습니다. 처음 써 보는 순간 깨어나고, 깨어난 권능은 메뉴 홈의 권능 칸에 밝게 표시됩니다. 아직 깨우지 못한 권능은 어떻게 깨우는지 한 줄로 알려 줍니다. 게임의 기존 기능을 이야기 속 이름으로 다시 부르는 것이라 새로 무거운 시스템을 더하지 않습니다.

| 권능 | 하는 일 | 게임 기능 |
|---|---|---|
| 👤 깃들기 | 시민 한 사람에게 깃들어 그 하루를 산다 | 무작위 시민 시작, 시민으로 살아보기 |
| 🚪 순간이동 | 지도 위 어디로든 건너간다 | 장소 검색 (/), 전국 지도 (M), 무작위 여행 |
| 🦾 하늘 걸음 | 스카이 슈트를 입고 하늘을 난다 | 슈트 변신 비행 (G), 자동 비행 (Z) |
| 🌦️ 하늘 바꾸기 | 낮과 밤, 비와 눈을 부른다 | 시간대 (T), 날씨 (N) |
| 🛰️ 세상의 실 | 이 세상이 어떤 자료로 짜였는지 본다 | 디지털 트윈 (Shift+T) |
| ⏳ 미래 엿보기 | 동네에 하나를 더하고 몇 해 뒤를 본다 | 만약에 타임머신 (Shift+Y) |
| 🏛️ 다스림 | 구와 나라의 살림을 정책으로 움직인다 | 시정 국정 (Shift+I) |
| 🧭 살핌 | 도움이 늦게 닿는 사람을 찾아 살핀다 | 사회문제 실험실 (Shift+U) |
| ✏️ 세상 고치기 | 잘못 지어진 곳을 고친다 | 오픈소스 참여 (O) |
| 💗 마음 보기 | 둘레 사람들의 오늘 마음을 빛으로 보고 힘든 사람을 찾는다 (푸른 빛 힘듦, 금빛 마음이 풀림, 마음 모형 추정) | 마음 보기 (Shift+M), 가까이 가서 대화(E)하면 외로운 시민은 그날 풀린다 |
| 🚀 하늘 너머 | 나로호를 타고 땅을 떠나 태양계를 굽어본다 | 나로우주센터 발사, 태양계 비행 (Shift+L) |

## 흐름

세 막으로 생각합니다. 순서를 강제하지는 않고, 다음에 깨울 만한 권능을 메뉴가 넌지시 알려 줍니다.

1. **깃듦**: 낯선 사람의 하루에서 눈을 뜹니다. 그 사람의 길을 따라 걷다가 무작위 여행으로 다른 동네에 건너가 봅니다.
2. **하늘**: 스카이 슈트를 입고 서울 위로 올라가 전국을 내려다봅니다. 밤을 부르고 비를 내려 봅니다.
3. **세상의 실**: 이 세상이 무엇으로 짜였는지 들여다보고, 만약을 시험하고, 다스리고, 살핍니다.
4. **세상 고치기**: 마지막 권능은 게임 밖으로 이어집니다. 잘못 지어진 건물 색, 빠진 가게를 제보하면 그 고침이 실제 저장소에 들어가 모두의 세상이 됩니다. 신이 한 일이 현실로 새어 나가는 유일한 길입니다.

깨운 권능 수에 따라 부르는 이름이 바뀝니다: 깃든 자 (1 ~ 2), 떠도는 신 (3 ~ 4), 하늘의 신 (5 ~ 6), 세상을 읽는 신 (7 ~ 8), 별을 건너는 신 (9 ~ 10), 다 깨어난 신 (11).

## 톤

- 장난스럽고 따뜻하게. 거창한 신화보다는 "오늘은 이 사람으로 살아 볼까" 하는 가벼움.
- 결국 가장 큰 권능은 한 동네 사람들의 삶을 조금 낫게 하는 일이라는 것을 조용히 보여 줍니다. 사회문제 실험실과 만약에 타임머신이 그 자리입니다.
- 상용 게임, 영화, 캐릭터 이름을 쓰지 않습니다. 슈트는 스카이 슈트입니다.

## 만든 방식 (성능)

- 게임 메인 번들에 한 바이트도 더하지 않습니다. index.html의 작은 인라인 스크립트가 키와 클릭을 보고 처음 쓴 권능만 기록하고, 새 권능이 깨어나거나 메뉴를 열 때만 `public/god/god.js`를 불러옵니다.
- 프레임마다 도는 코드, 타이머, 백그라운드 계산이 없습니다. 기록은 localStorage `seoulworld-rpg.god.v1` 하나입니다.
- 시작 카드(무작위 시민 빙의)에 처음 한 번만 짧은 프롤로그가 붙습니다.
- 신의 것(권능, 레벨, 성향, 인연)과 몸의 것(욕구, 지갑, 연락처, 집, 관계)은 나뉩니다. 깃들면 그 시민의 관계와 집과 지갑을 이어받습니다. 자세한 표는 [GOD-BODY.md](GOD-BODY.md).
- 강림 연출: 깃드는 순간 하늘에서 빛기둥과 빛 덩어리가 내려와 그 사람에게 스며들고, 빛의 띠가 퍼지며, 카메라가 하늘에서 어깨 뒤로 내려옵니다. 소리는 Web Audio로 그 자리에서 만듭니다. 약 3초, 아무 키로 건너뜁니다 (`public/god/descend.js`).
- 깃든 하루: 장면은 불쑥 뜨지 않고 폰의 심리검사 앱에서 열 때만 나옵니다. 처음 열면 그 사람의 마음 상태(모형 추정)로 고른 첫 장면과 선택지, 일과가 바뀌면 두 번째 장면, 떠날 때 남긴 것 한 줄. 선택은 나의 생활 활동, 외로운 시민의 외로움 풀기, 지갑에 실제로 반영되고, 같은 사람에게 다시 깃들면 지난번 흔적이 보입니다. 글은 `public/data/god/vignettes.json`, 코드는 `public/god/vignette.js` (깃든 동안만 15초에 한 번 일과를 읽음). 카드는 화면 오른쪽에 작게 뜨고 게임을 멈추지 않으며, 30초 안에 고르지 않으면 아무것도 바꾸지 않고 닫힙니다.
- 실제 상황에서 읽는 성격 (`public/god/moments.js`): 버스에서 옆에 선 어르신(`public/street/seat.js`), 길에서 만난 사람, 내가 차를 빼앗거나 친 사람이 따질 때(`public/street/encounters.js`) 고른 말과 행동이 성격 추정에 남습니다. 끄려면 리포트나 Esc 메뉴 나의 권능의 체크를 풉니다. 꺼도 사건은 일어나고 기록만 멈춥니다.
- 나의 성격 리포트와 분신 (`public/god/me.js`, 근거와 검증은 docs/research/PLAYER-B5.md): Mini-IPIP 문항(폰 앱이나 리포트에서 원할 때), 실제 상황에서 고른 답과 깃든 하루 장면 선택(상황판단 문항), 플레이 기록을 베이즈 갱신으로 합쳐 성격 5요인을 백분위와 80% 구간으로 보이고, 시민 마음 모형으로 삶의 만족, 외로움, 스트레스 등을 예측합니다. 모형 추정이며 심리 검사가 아닙니다. 나를 NPC로 복사하기는 지금 자리에 그 성격대로 걷고 쉬고 말을 거는 분신 NPC를 남깁니다 (600m 안에서만 장면에 있음, 기록은 브라우저에만).
- 오늘의 소원: 깃든 사람마다 마음 상태에 맞는 소원 하나(친구 만나러 가기, 쉬는 곳에 머무르기, 약국이나 찜질방 같은 가게 들르기, 알바로 벌기). 선택지를 고르는 것으로는 이루어지지 않고, 플레이어가 세상에서 직접 해 줘야 합니다. 이루면 외로운 사람의 외로움이 풀리고(모형), 흔적과 경험치가 남고, 메뉴의 권능 칸에 소원을 들어준 사람 수가 쌓입니다. 사람마다 하루 한 번. 안부, 인사, 고민, 기분 나누기 소원을 들어주면 1분쯤 뒤 그 친구나 이웃에게서 답장 문자가 온다 (wishes.json rp, 폰 메시지 맨 위에 30분 동안). 본 일기는 권능 메뉴의 📔 일기장에 쌓인다 (s.dl, 20장, 최근 6장을 보여 줌). 그날 기분(나의 생활)이 좋은데 마음(psyche)이 무거우면 둘 다 그대로 적는다. 글은 `public/data/god/wishes.json`, 코드는 `public/god/wish.js`.
- 알아서 하기: 소원 알림의 버튼을 누르면 소원 장소(친구, 쉬는 곳, 맞는 가게, 가까운 시민, 일터)까지 실제 길을 따라 인도 쪽으로 걸어갑니다. 700 m보다 멀면 가까운 찻길로 걸어가 차를 불러 자동 주행으로 가고, 차가 못 가면 버스나 지하철을 탄 것으로 칩니다. 시민도 지금 일과의 장소가 가까우면 갈림길마다 그쪽 길을 고릅니다. 도착하면 가게 메뉴를 열거나 시민에게 말을 걸고, 머무르거나 알바 앱을 엽니다. 고르는 것(메뉴, 대화)은 플레이어 몫이고, 직접 움직이면 바로 멈춥니다.
- 작은 소원: 큰 소원 말고도 지금 몸 상태(배고픔, 피곤, 심심함, 외로움, 씻기, 지갑, 밤늦은 시각, 끼니때)에서 작은 바람이 두세 개 저절로 생깁니다. 안 해도 아무 일 없고, 해 주면 경험치가 조금 붙습니다. 소원 상자는 기본으로 한 줄 칩으로 접혀 있고 눌러야 펼쳐집니다.
- 인연: 같은 사람의 소원을 다른 날 다시 들어주면 인연이 깊어집니다(최대 3). 깊어질수록 보너스 경험치가 커지고, 두 번째부터는 그 사람의 외로움도 함께 풀립니다(모형). 며칠 뒤 피드에 그 사람의 근황이 올라오고, 다시 힘들어졌으면 그렇게 씁니다. 다시 도울 이유가 됩니다.
- 마음의 파문 (`public/god/ripple.js`): 소원을 이루면 그 사람의 기분이 곁으로 번집니다. 확률은 Fowler와 Christakis(2008, BMJ)가 20년 추적에서 잰 값입니다: 같은 건물 이웃 34%, 1.6 km 안에 사는 친구 25%, 함께 사는 배우자 8%, 두 다리 건너면 그 64%. 직장 동료와 멀리 사는 친구에게는 번지지 않습니다(연구에서 뚜렷한 효과 없음). 같은 성향끼리 어울린 효과가 섞였다는 반론이 있어 모형 추정이며, 번진 사람의 마음 모형 값은 바꾸지 않습니다. 이룬 순간 그 사람들 집 쪽으로 빛 알갱이가 뻗고, 도운 사람과 번진 사람의 집은 30일 동안 밤하늘(70 m 위에서)과 큰 지도에 금빛으로 남습니다. 낮 하늘에서는 해처럼 보여 켜지 않습니다. 번진 사람은 그날 폰 피드에 짧은 글을 씁니다. 거리 시민은 인구의 작은 표본이라 표본에 같은 건물 이웃이 없으면 옆집 사람 한 명을 추정으로 둡니다. 번진 사람 가운데 실제 거리 시민이 있으면 소원 상자에 '그 사람의 하루로 건너가기' 버튼이 생겨, 눌러서 바로 그 사람에게 깃들 수 있습니다(친구가 먼저). 도움이 관계를 따라 도시를 건너가는 놀이 고리입니다.
- 25구 빛 모으기: 도운 사람과 마음이 번진 사람이 사는 구가 하나씩 영구히 밝혀집니다(처음 밝힐 때 +30 XP). 메뉴와 큰 지도 범례에 '빛이 닿은 구 N/25'로 보입니다. 거리 시민이 구마다 5명이라 모든 구에 닿을 수 있습니다. 서울 곳곳을 돌아다닐 긴 목표입니다.
- 마음 보기 지도: 마음 보기(Shift+M)를 켜고 큰 지도(M)를 열면 서울 거리 시민 모두가 지금 일과 자리(일과표로 추정)에 파란 점(힘든 사람)과 금빛 점(오늘 마음이 풀린 사람)으로 보입니다. 찾아가서 도울 사람을 고르는 지도입니다. 점을 누르면 그 사람(이름과 힘든 이유)이 목적지가 되고, 폰 피드의 힘든 사람 글에도 '찾아가기' 버튼이 있어 바로 길 안내가 시작됩니다. 집에 있는 사람은 속이 빈 점으로 보이고, 누르면 집 앞까지 안내합니다. 힘든 사람 비율은 약 45%로, 일상에서 스트레스를 느낀다는 응답(통계청 사회조사 2022, 44.9%)과 비슷합니다. 모형 추정입니다.
- 집으로 찾아가기 (`public/god/visit.js`): 집에 있는 힘든 시민의 집 앞(28 m 안)에 가면 문 앞 카드가 뜹니다. 초인종을 누르면 아는 사이(일과표 관계, 몸의 식구)는 90%, 전에 말벗이 된 사이는 65%, 모르는 사람은 20%만 문을 열어 줍니다(모형 추정, 낯선 사람에게 문을 잘 열지 않는 한국 도시 생활을 따름). 아파트, 다세대, 오피스텔은 공동현관 인터폰부터 거칩니다. 문을 열면 그 사람이 집 앞에 나와 마주 서고(현관 자리는 자료에 없어 플레이어 앞 1.6 m, 단순화), 처지에 맞는 짧은 이야기를 나누며 그만큼 시간이 흐르고(5 ~ 40분, 추정), 그 사람은 금빛이 되고 외로운 사람은 그날 외로움이 풀리며, 소원처럼 마음의 파문이 번지고 인연(s.b)이 쌓여 다음 날 피드에 그 뒤 이야기가 올라옵니다. 열어 주지 않으면 문 앞(아파트는 경비실)에 쪽지와 귤을 두고 갈 수 있습니다(3,000원). 그 사람은 그걸 보고 그날이나 다음 날 피드에 글을 올립니다(누가 두고 갔는지는 모릅니다). 밤 21시 반부터 아침 8시까지는 초인종을 누르지 않습니다. 같은 사람에게는 하루 한 번이고 결과는 날마다 정해져 다시 눌러도 바뀌지 않습니다.
- 다시 온 날: 날짜(KST)가 바뀐 뒤 처음 들어오면, 전에 도운 사람(소원, 집 찾아가기로 쌓인 인연) 가운데 요즘 괜찮은 사람 수와 다시 힘들어진 사람(모형 마음 상태)을 한 장으로 보여 줍니다. 그 사람에게 바로 다시 찾아가거나(집에 있으면 집 앞까지) 소식 피드에서 그 뒤 이야기를 볼 수 있습니다. 시작 화면이나 다른 창에 가려지면 조금 뒤 다시 띄웁니다.
- 하루 일기: 깃든 사람의 시계가 밤 10시를 넘기면 그 사람 말투로 오늘을 한 장에 적는다 (`public/god/night.js`). 들어준 소원, 이 몸으로 찾아간 집, 나의 생활 일기, 마음 변화(모형 추정), 내일 첫 일정. 공유하기와 내일 도울 사람(마음 보기와 큰 지도). 사람마다 하루 한 번.
- 처음 5분: 성격 질문은 저절로 묻지 않는다. 소원 칩은 수 대신 '오늘의 소원: 내용 (+작은 소원 수)'.
- 이 순간 공유: 소원을 이루거나 문이 열린 순간의 결과 상자에 '📸 이 순간 공유' 버튼이 있어, 지금 화면에 그 일 한 줄('OO 씨 집에 찾아가 안부를 물었어요 💗 빛이 닿은 구 N/25')을 얹은 공유 카드(사진 모드의 공유 창)를 엽니다. 올리는 일은 플레이어가 직접 합니다.
- 목격담 (`public/god/sighting.js`): 스카이 슈트로 낮게(지면 4~60 m) 날면 45 m 안 시민 10명 중 4명이 멈춰 올려다보고 사진을 찍습니다. 한 번 나는 동안 5명 넘게 보면 그 동네 소식에 '하늘에 사람이 날아다닌다는 목격담'이 오르고(구마다 하루 한 번), 이름 있는 목격자는 그날 폰 피드에 글을 씁니다. 먼 군중의 이름 없는 행인도 같은 비율로 셉니다.
- 왜 힘들까: 피드에서 힘든 사람의 글을 누르면, 그리고 깃든 순간 카드에 마음 모형이 그 사람을 힘들게 잡은 입력(혼자 삶, 연락하는 사람이 거의 없음, 주 52시간 넘게 일함, 긴 출퇴근, 또래보다 낮은 소득, 자기 시간 부족)을 두 개까지 보여 줍니다. 모형 추정이라고 밝힙니다. 누구를 도울지 고르면서 세상이 어떻게 돌아가는지 보게 됩니다.

- 길에서 만나는 일(`public/street`): 걷다 보면 하루 최대 6번, 몸으로 풀 일이 생깁니다. 떨어진 지갑, 길 묻는 사람, 굴러가는 귤, 사진 부탁, 길 잃은 아이, 가방 도둑. 모른 척 지나가면 그냥 끝나고, 도와준 시민은 20분 뒤부터 같은 몸을 알아보고 인사합니다. 주운 현금을 가지면 나중에 들킬 수 있습니다. 기록은 신의 `s.en`에 두되 사람과 빚은 몸 이름과 함께 적습니다. 일어나는 비율은 놀이를 위한 추정입니다(소매치기는 실제 거리에서 드뭅니다). 사람은 한 번에 많아야 둘을 세우고, 그리기 예산에 자리가 있을 때만 시작합니다. 이어지는 이야기의 오늘 일이 어떤 자리에 가는 것이면 그 사람이 정말 거기 서 있습니다. 같이 걷고, 쉬고, 뛰고, 상자를 옮기고, 날아간 편지를 찾고, 공을 주고받고, 떨어진 캔을 모아 버리고, 차로 데려다주고, 다툰 친구에게 같이 가 줍니다. 사흘 이야기 18가지의 54단계 모두에 그 사람과 할 일이 있습니다(`public/street/deeds-town.js`): 증명사진 찍기, 진짜 가게에서 사다 주기, 면접과 시험 연습, 박자 맞추기, 지나가는 이웃에게 인사와 전단, 옷 골라 주기, 날아간 종이 잡기, 어머니 마중, 달리기 시합. 이야기마다 결말에 남는 선택이 하나 있습니다(`stories.json`의 `pick`): 고양이 이름, 골라 준 옷, 배울 것, 연습한 답. 결말에 그 선택이 한 줄로 나오고, 연습에서 엉뚱한 답을 많이 고르면 사흘을 다 도왔어도 가장 좋은 결말까지는 가지 않습니다. 지금 그 사람으로 살고 있거나 자리가 3 km 넘게 멀면 예전처럼 혼자 해도 됩니다. 길고양이는 정말 거기 있습니다. 천천히 다가가면 다가오고, 뛰어가면 달아납니다. 이야기는 18가지이고, 아직 보지 않은 이야기가 있으면 그것부터 시작합니다. 결말 날에는 길에서 먼저 다가와 소식을 들려줍니다. 이 만남은 하루 6번에 넣지 않습니다.

## 나중에 (지금은 하지 않음)

시민의 진화, 학습, 업데이트는 뒤로 미룹니다. 지금 시민은 부하가 없게 둡니다. 나중에 생각해 볼 것들:

- 깃든 사람의 삶에 남는 흔적: 당신이 빌린 하루 뒤에 그 사람의 기분과 관계가 조금 달라진다.
- 기적의 값: 큰 권능을 쓰면 세상에 작은 대가가 생긴다 (정전, 교통 체증 같은 뉴스).

## English summary

KO-OP's Korea is a model rebuilt from real maps, buildings, roads and statistics, and its citizens live their days without knowing that. You come from outside. With no body of your own, you wake up inside a random citizen's day, and powers wake up the first time you use them: crossing the map, flying in the Sky Suit, changing the sky and the hour, seeing what the world is made of, peeking at a neighborhood's future, running a district's budget, finding people whom help reaches late, riding a rocket out to the solar system, and finally mending the world, the one power that is real, because a fix you report goes into this repository.

Up to six times a day something happens on the street that you settle with your own body (`public/street`): a dropped wallet, a visitor asking the way, rolling tangerines, a photo request, a lost child, a bag thief. Walking past ends it without a penalty, and people you helped recognise the same body later. How often these happen is a guess made for play. When today's errand of a continuing story leads to a place, that person really stands there: you walk together, rest, run, carry boxes, look for a page the wind took, pass a ball, clear up cans, give a lift by car or go along to a friend they fell out with. All 54 steps of the 18 three-day stories now have the person there and something to do (`public/street/deeds-town.js`): take an ID photo, fetch something from a real shop, practise an interview or an exam, keep a beat, greet passers-by or hand out flyers, choose an outfit, catch papers in the wind, meet a mother with a suitcase, run a race. Each story has one choice that stays in its ending (`pick` in `stories.json`): the cat's name, the outfit, what to learn, the answers you practised. The ending names it, and if most practised answers were off, three days of help still stop one step short of the best ending. If you are living as that person, or the place is more than 3 km away, the older way of doing it alone still counts. The stray cat is really there: it comes to you if you are slow and bolts if you run. There are 18 stories, and ones you have not seen come first. On the last day they come up to you and tell the news. These meetings do not count towards the six.

Granting a wish also ripples outward. Using the effect sizes measured by Fowler and Christakis (BMJ 2008), the helped person's good mood reaches a next-door neighbor 34% of the time, a friend living within a mile 25%, a co-resident spouse 8%, and two steps away about 64% of that; coworkers and distant friends are not reached. It is a model estimate (the study's causal reading is disputed), shown as threads of light at the moment of the wish and as gold lights over the homes involved, visible from the sky and on the big map for 30 days.

The god story is an excuse. Stepping into other people's days and granting their wishes shows you how people in this country actually live, and what kind of choices you make in their place. A simulator that helps you understand yourself and the world is where the whole project is heading ([VISION.md](VISION.md)). The tone stays light and warm, simulation results are shown as model estimates rather than prophecy, and the god can change the sky and the hour but not a person's mind.
