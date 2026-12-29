# KO-OP가 가려는 곳

[한국어](#한국어) | [English](#english)

## 한국어

### 한 문장으로

나를 이해하고, 세상을 이해하게 되는, 끝까지 밀어붙인 시뮬레이터를 만들고 싶습니다.

공공데이터로 다시 지은 한국 안에서 사람들이 일하고, 장을 보고, 외로워하고, 다시 친구를 만납니다. 당신은 그 세계에 잠깐 깃들어 누군가의 하루를 살아 보고, 그러다 보면 두 가지를 알게 됩니다. 이 나라가 실제로 어떻게 돌아가는지, 그리고 그 안에서 내가 어떤 선택을 하는 사람인지.

### 게임을 먼저 완성합니다

한 동네를 걸을 때 어느 가게에 들어가고 싶은지, 안에서 누구를 만나 무엇을 할 수 있는지, 내 선택으로 다음 방문이 어떻게 달라지는지부터 살핍니다. 길을 찾기 어렵거나 문 앞에서 조작이 막히면 그 장면부터 고칩니다.

개발 중에는 거리와 기능이 자주 바뀝니다. 업데이트마다 통근 같은 시뮬레이션을 대규모로 다시 검사하지 않습니다. 지금은 바꾼 장면을 직접 플레이하고, 실제 통계와의 종합 비교와 모형 보정은 게임이 완성된 뒤 모아서 합니다.

### 기준: 게임이어도 모든 것이 사실적으로

이 프로젝트의 모든 작업은 이 기준으로 판단합니다. 게임이라는 이유로 현실과 다르게 두지 않습니다. 건물과 거리의 모습, 빛과 날씨, 차와 사람이 움직이는 방식, 가게와 돈의 흐름, 시민의 하루와 마음까지 실제에 맞추려 합니다.

물론 브라우저와 휴대폰에는 하드웨어 한계가 있습니다. 그 한계 안에서 사실감을 지키는 방법을 찾고 제안하는 것도 이 프로젝트의 목적입니다. 보이는 곳만 자세히 그리기, 무거운 계산을 게임 밖 서버나 미리 굽는 단계로 옮기기, 같은 품질을 더 적은 바이트로 담기 같은 방법을 찾아 공개합니다. 한계 때문에 실제와 다르게 둔 곳은 숨기지 않고 추정이나 단순화로 표시합니다.

예외는 게임적 허용입니다. 시민에게 깃들기, 스카이 슈트 비행, 하늘과 시간 바꾸기, 만약에 타임머신, 로켓 같은 신의 권능과, 순간이동이나 퀘스트 같은 편의 기능은 놀이입니다. 하지만 그 힘이 닿는 세상, 곧 시민, 교통, 경제, 인구, 공공 서비스의 시뮬레이션은 실제 세상을 만들어 나간다는 마음가짐으로 짓습니다.

### 세상을 이해하기

같은 시민의 하루를 웹과 PC에서 이어 가는 [클라이언트 개발 계획](CLIENTS.md#한국어)이 있습니다. 시간, 행동과 결과는 공유하고 기기마다 다른 조작과 화면으로 그 세계를 보여 줍니다.

지도만 있는 디지털 트윈은 텅 빈 무대입니다. KO-OP의 한국은 그 무대 위에서 계속 살아 있으려고 합니다.

- 지형, 도로, 건물, 간판은 전국 17개 시도가 하나의 세계로 이어져 있고, 지금은 서울이 가장 자세합니다. 나머지 지역도 같은 수준까지 채워 가는 중입니다.
- 그 위에서 인구, 가계와 일자리, 동네 살림, 공공 서비스가 통계청과 공공데이터에 맞춰 돌아갑니다. 한 동네에 시설 하나를 더하고 몇 해 뒤를 들여다볼 수도 있습니다.
- 이 결과는 예언이 아니라 모형의 추정입니다. 무엇이 실측이고 무엇이 추정인지는 화면과 데이터 파일에 그대로 표시합니다. 세상을 이해한다는 말에는 모형이 어디까지 아는지도 함께 이해한다는 뜻이 들어 있습니다.

### 나를 이해하기

게임은 플레이어를 가장 잘 관찰할 수 있는 자리이기도 합니다.

- 어떤 시민의 소원을 들어주는지, 혼자 탐험하는지 함께 다니는지, 장면마다 어떤 선택을 하는지가 조금씩 쌓여 성격 5요인 추정이 됩니다. 짧은 공개 문항(Mini-IPIP)을 더하면 더 정확해집니다.
- 그 추정을 시민 마음 모형에 넣으면, 나와 닮은 사람이 이 사회에서 대체로 어떤 삶의 만족과 외로움을 느끼는지 볼 수 있고, 내 성격대로 걷고 말을 거는 분신을 세상에 남길 수도 있습니다.
- 이것도 진단이 아니라 모형 추정이며, 기록은 플레이어 브라우저에만 남고 어디에도 보내지 않습니다.

### 깊고 재미있게

깊이는 기능 개수에서 나오지 않는다고 생각합니다. 지금의 중심은 단순한 고리 하나입니다. 소식에 힘든 시민이 보이고, 그 사람에게 깃들어, 세상에서 직접 그 소원을 들어주고, 며칠 뒤 그 사람이 어떻게 지내는지 다시 소식으로 봅니다. 같은 사람을 다시 도우면 인연이 깊어집니다. 이 고리가 실제 데이터와 시뮬레이션 위에서 돌기 때문에, 가벼운 놀이가 이 나라 사람들의 삶에 대한 이해로 이어지기를 바랍니다.

옆에서 끼어드는 질문이나 장면은 작은 카드로만 뜨고, 고르지 않으면 저절로 닫힙니다. 놀이를 막지 않는 것이 원칙입니다.

### AI와 함께 만들어 가는 세계

KO-OP는 처음부터 사람과 AI가 같이 만들고 있습니다.

- 코드, 데이터 가공, 랜드마크 3D 모델, 화면 점검의 많은 부분을 AI 에이전트가 사람과 함께 합니다. 사람은 방향을 정하고 결과를 확인합니다.
- 동네를 가장 잘 아는 건 그 동네 사람입니다. 게임 안에서 건물 색이나 가게를 제보하면 그 고침이 저장소에 들어갑니다. 이야기 속 마지막 권능인 세상 고치기가 바로 이것입니다.
- 시민은 선택하면 브라우저 안의 작은 언어 모형으로 말을 겁니다. 처음 켤 때만 내려받고, 끄면 아무 부담이 없습니다.

그래서 이 세계는 완성본이 아니라 계속 함께 고쳐 쓰는 창작물에 가깝습니다.

### 실제와 다르면 AI가 고친다

게임이 실제와 다르면 고칩니다. 겉모습만이 아닙니다. 건물 색, 도로 모양, 간판이 틀린 것도, 버스가 실제 노선과 다르게 다니는 것, 시민의 하루가 실제 생활 인구와 어긋나는 것, 가게 매출이나 집값의 흐름이 통계와 맞지 않는 것도 똑같이 고칠 대상입니다. 개발 중에는 직접 플레이하며 발견한 문제부터 고치고, 모형을 보정할 때는 고친 결과가 다른 지역과 시간대에서도 맞는지 확인합니다.

지금은 이 일을 사람과 AI 에이전트가 함께 합니다. 겹침과 도로 점검 스크립트, 실제 사진과 같은 시점으로 찍어 비교하는 방법, 시뮬레이션 결과를 공공 통계와 맞대는 검증, 화면과 놀이를 고쳐 나가는 점검 반복이 그 도구입니다. 길게 보면 AI가 이 고리를 스스로 돌리고, 사람은 그 고침이 맞는지 확인하는 쪽으로 가려 합니다.

### 장기 목표: 실제처럼 돌아가도록 지키는 AI 서버

길게 보면, 시뮬레이션을 돌리고 지키는 일을 AI 서버가 맡게 하려고 합니다.

- 수백만에서 천만 명 규모의 시민 생활을 서버(GPU)에서 돌리고, 게임은 받은 결과를 보간해 그리기만 합니다. 플레이 중 기기 부담은 늘지 않게 하는 것이 조건입니다.
- 새 공공데이터가 나오면 모형을 다시 맞추고, 시뮬레이션이 실제 통계에서 멀어지면 알아채서 바로잡습니다. 시민 중 일부는 언어 모형 에이전트로 기억하고 계획하고 서로 대화합니다.
- 지금 있는 것은 그 바탕입니다: 헤드리스 시뮬레이터와 검증 결과(`docs/research/RESULTS.md`), 전국 GPU 시뮬레이션 설계(`docs/research/NATION-SIM-GPU.md`), 언어 모형 에이전트 부품(`docs/research/AI-SOCIETY.md`). 서버가 실제 게임과 이어져 상시로 도는 단계는 아직 아닙니다.

### 지키는 것

- 게임이어도 모든 것이 사실적으로. 하드웨어 한계는 피할 핑계가 아니라 풀어야 할 문제입니다.
- 실제와 다르면 고칩니다. 겉모습도, 플레이도, 끊임없이.
- 실측과 추정을 섞지 않습니다. 추정에는 표시를 답니다.
- 플레이를 무겁게 하지 않습니다. 시뮬레이션 비용은 게임 밖에서 냅니다.
- 개인의 기록은 플레이어 기기에만 둡니다.
- 만든 것은 모두 공개합니다. 코드는 MIT, 데이터는 출처의 라이선스를 따릅니다.

이야기의 뼈대는 [STORY.md](STORY.md), 연구 문서는 [research/](research/)에 있습니다.

## English

### In one sentence

We want to build a simulator pushed as far as it will go, one that helps you understand yourself and understand the world.

In a Korea rebuilt from public data, people go to work, shop, get lonely and find friends again. You slip into that world for a while and live someone's day, and along the way you learn two things: how this country actually runs, and what kind of choices you make inside it.

### Finish the game first

Walk through a neighborhood. Which shop draws you in? Who can you meet inside, what can you do together, and how will your choices change your next visit? If you lose your way or the controls fail at the door, fix that scene first.

Streets and features change often during development. We play through the scenes we change and avoid running large simulations of commuting and other systems after every update. Once the game is complete, we will compare the models with real statistics and calibrate them together.

### The standard: realistic in everything, even in a game

Every piece of work in this project is judged by this. Being a game is not a reason to differ from reality. The look of buildings and streets, light and weather, how cars and people move, shops and the flow of money, citizens' days and even their minds are all meant to match the real thing.

Browsers and phones have hardware limits, of course. Finding and proposing ways to keep things realistic within those limits is itself a purpose of this project: drawing detail only where you look, moving heavy computation to a server or an offline bake step, fitting the same quality into fewer bytes, and publishing those methods. Where a limit forces the game to differ from reality, that is not hidden; it is marked as an estimate or a simplification.

The exception is game allowance. The god's powers (possessing citizens, the Sky Suit, changing the sky and time, the what-if time machine, the rocket) and conveniences such as teleporting or quests are play. The world those powers act on, the simulation of citizens, traffic, the economy, population and public services, is built with the mindset of building the real world.

### Understanding the world

The [client plan](CLIENTS.md#english) follows a citizen's day across web and PC. The clients share time, actions and outcomes while each has its own controls and presentation.

A digital twin that is only a map is an empty stage. KO-OP's Korea tries to stay alive on that stage.

- Terrain, roads, buildings and shop signs connect all 17 provinces and metropolitan cities into one world. Seoul is the most detailed region today, and the rest of the country is being filled in toward the same level.
- On top of it, population, household budgets and jobs, local finances and public services run against Statistics Korea and other public data. You can add one facility to a neighborhood and look a few years ahead.
- These results are model estimates, not predictions. What is measured and what is estimated is marked on screen and in the data files. Understanding the world includes understanding how much the model actually knows.

### Understanding yourself

A game is also one of the best places to observe a player.

- Whose wish you grant, whether you explore alone or with others, and what you pick in small scenes add up, little by little, to an estimate of your Big Five personality traits. A few short public questionnaire items (Mini-IPIP) make it sharper.
- Feed that estimate into the citizen psychology model and you can see roughly how life satisfaction and loneliness tend to go for people like you in this society, or leave a double of yourself in the world that walks and talks the way you would.
- This is a model estimate too, not a diagnosis. The record stays in your browser and is never sent anywhere.

### Deep, and fun

We don't think depth comes from the number of features. The center right now is one simple loop. The feed shows a citizen having a hard time, you step into that person, you grant their wish by actually doing it in the world, and a few days later the feed tells you how they are doing. Help the same person again and the bond grows. Because the loop runs on real data and a real simulation, we hope light play turns into a real sense of how people in this country live.

Side questions and scenes only appear as small cards that close on their own if you ignore them. Nothing is allowed to block play.

### A world made together with AI

KO-OP has been made by people and AI together from the start.

- AI agents do much of the coding, data processing, landmark 3D modeling and UI review alongside people. People set the direction and check the results.
- The people who know a neighborhood best live there. Report a building color or a shop from inside the game and the fix goes into this repository. That is the last power in the story, mending the world.
- If you turn it on, citizens can talk through a small language model running in your browser. It downloads only the first time, and costs nothing when off.

So this world is less a finished product and more a creative work that keeps being rewritten together.

### If it differs from reality, AI fixes it

When the game differs from the real thing, it gets fixed. Not only the look. A wrong building color, road shape or shop sign is a bug, and so is a bus that runs off its real route, a citizen's day that does not match the real living population, or shop revenue and rents that drift from the statistics. During development we fix problems we encounter in play first. When we calibrate a model, we check whether the results hold in other places and at other times of day.

Today people and AI agents do this together. The tools are overlap and road audits, same-viewpoint captures compared against real photos, validation of simulation output against public statistics, and a review loop that keeps polishing the screen and the play. In the long run we want AI to run this loop on its own, with people checking that each fix is right.

### The long-term goal: an AI server that keeps the simulation true to life

In the long run we want an AI server to run and look after the simulation.

- The daily lives of millions, up to ten million, citizens run on a server (GPU), and the game only interpolates and draws what it receives. A hard condition is that this adds no load to the player's device during play.
- When new public data comes out, the server refits the model, and when the simulation drifts away from real statistics it notices and corrects it. Some citizens become language model agents that remember, plan and talk with each other.
- What exists today is the groundwork: the headless simulator and its validation (`docs/research/RESULTS.md`), the nationwide GPU simulation design (`docs/research/NATION-SIM-GPU.md`) and the language model agent components (`docs/research/AI-SOCIETY.md`). A server connected to the live game and running all the time is not there yet.

### What we hold to

- Realistic in everything, even in a game. Hardware limits are a problem to solve, not an excuse.
- If it differs from reality, fix it. The look and the play alike, continuously.
- Never mix measured and estimated values. Estimates carry a flag.
- Keep play light. The simulation pays its cost outside the game.
- Personal records stay on the player's device.
- Everything we make is open. Code is MIT, data follows the license of its source.

The story outline is in [STORY.md](STORY.md), and research notes are in [research/](research/).
