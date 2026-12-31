# KO-OP apps

The Android and desktop apps open https://yj-yu.github.io/koreaworld-rpg/ and keep game files on the device.
They pick up published game changes online. Features built into the app, such as the desktop video encoder, need an app update.

| Folder | Platform | How it works |
|---|---|---|
| `android/` | Android 7 and newer | A full screen WebView in plain Java, no libraries. User agent `KOOPApp/x (android; WebView)`. |
| `desktop/` | Mac, Windows, Linux | Electron prefers the discrete GPU. The installed app supplies the desktop bridge and the `KOOPApp/x (desktop; ...)` marker for Ultra. |
| `unreal/` | High-end PC, in development | Unreal Engine 5 project. Not a shell: it draws the shared game data itself. See [its guide](unreal/README.md). |
| `store/` | Store listing | Listing text (Korean, English), Play icon and feature graphic. |

## PC 설치판 사용법

[설치판 업데이트와 배포](../docs/PC-UPDATES.md#한국어)

**1.6.5에서 시민에게 바로 묻기**　시민 대화 카드를 열고 F8을 누르세요. 로컬 AI를 설치하지 않아도 ‘지금 하는 일’, ‘다음 일정’, ‘취미’를 물어볼 수 있습니다. 네 번째 질문은 목격한 사건, 동행, 식당 주문 등에 따라 달라집니다. 다음 일정이 15분 이내이고 더 급한 화제가 없으면 ‘남은 시간’이 보입니다. 길에서 “다음 일정까지 얼마나 남았어요?”라고 직접 물어봐도 됩니다. 게임 안의 시계가 기준입니다.

**1.6.6에서 지금의 마음 묻기**　로컬 AI가 있다면 길에서 “지금 제일 뭐 하고 싶으세요?”라고 써 보세요. 허기가 지거나 피곤할 때, 말동무나 기분 전환이 필요할 때 대답이 달라집니다. 대답을 기다리는 사이에 식당에 앉으면 현재 상황에 맞게 답합니다. 이 질문은 약속이나 주문을 만들지 않습니다. 같은 사건을 보고 서로 이야기를 나누는 두 사람은 상대의 말에 맞춰 눈길을 돌리거나 고개를 끄덕입니다. 통화와 응급 처치는 늘 먼저입니다.

**1.6.7에서 거리의 행동 묻기**　시민이 손을 흔들 때 시민 카드를 열고 F8에서 ‘지금 하는 일’을 눌러 보세요. 걸음을 옮긴 뒤 “방금 뭐 하고 계셨어요?”나 “방금 손 흔드신 거예요?”라고 물어보세요. 대화와 거리 관찰은 같은 보행 동작을 읽습니다. 손짓을 누구에게 했는지, 걷는 목적지가 어딘지 추측하지 않습니다. 횡단을 기다릴 때와 건널 때도 구분합니다. 다음 일정은 기존 시간표를 따릅니다.

**1.6.8에서 다음 일정 이어 묻기**　F8의 ‘다음 일정’을 누르고 로컬 AI로 “기대되세요?”라고 물어보세요. 배가 고플 때 식사, 피곤할 때 귀가처럼 다음 활동과 지금 마음이 맞으면 그 이유를 말합니다. 이어 “그럼 몇 시쯤요?”라고 물어 시작 시각을 확인할 수 있습니다. 출근길에 뛰던 시민에게는 “아까 왜 서두르셨어요?”라고 물어보세요. 직전 행동을 본 경우만 답합니다.

**1.6.10에서 식사 시간 묻기**　시민 카드를 열고 F8에서 로컬 AI를 선택하세요. “지금 뭐 하고 싶으세요?”에 밥을 먹고 싶다고 답하면 “왜요?”, “언제쯤요?”, “그럼 얼마나 남았어요?”를 이어서 물어보세요. 출근이 먼저라면 “다음 일정은 몇 시예요?”와 “다음 식사는 언제예요?”를 비교해 보세요. 오늘 일과가 식사까지 끊기지 않아야 시간을 답합니다. 일정에 있는 식사만으로 이미 먹었다고 말하지 않습니다.

**1.6.11에서 최근 만남 묻기**　거리에서 인사를 마친 시민의 카드를 열고 F8에서 ‘최근 만남’을 누르세요. 게임 시간으로 두 시간 안에 만난 사람이 있다면 “아까 직장 동료를 만났어요”처럼 답합니다. 이 버튼은 AI 없이도 사용할 수 있습니다. 로컬 AI를 설치했다면 “반가웠어요?”에 이어 “왜요?”까지 물어보세요. 시민의 성향과 지금 컨디션에 따라 답이 달라집니다. 주문, 사고, 동행 중에는 관련 질문이 먼저 나옵니다. 세 번째 사람이 합류한 인사도 기록하려면 해당 변경이 반영된 게임 파일이 필요합니다. 시민, 만남과 기분이 그대로라면 곧바로 되물어도 직전 답을 사용합니다.

**1.6.12에서 함께 걸은 친구 알아보기**　서울에서 두 시민이 나란히 걷는 걸 5 m 이상 지켜본 뒤, 한 사람의 카드에서 F8을 누르고 ‘최근 만남’을 선택하세요. 기존 일과표에 등록된 친구와 같이 걸었다면 친구라고 답해요. “전에도 같이 걸었어요?”는 이번 동행보다 앞선 기록이 있는지 묻습니다. 인사하다 헤어진 경우도 실제로 답례를 마쳤을 때만 기억해요.

시장이나 공원에서 서서 대화하는 시민을 가까이서 보세요. Full 이상에서 여유가 있으면 말하는 사람과 듣는 사람의 눈썹도 차례에 맞춰 움직입니다. 낮음으로 시작했다면 높음을 선택한 뒤 다음 실행부터 가까운 인물에 더 큰 그래픽 예산을 쓸 수 있습니다.

동행 중인 시민에게 ‘동행’을 눌러 누구와 걷는지 확인하세요. 로컬 AI를 설치했다면 “같이 걸으니까 어때요?”라고 이어서 써 보세요. 피곤한 사람은 다리가 무겁다는 얘기를 하고, 조용한 사람은 옆에서 들리는 발소리에 안심할 수 있습니다. 대답하는 사이에 동행이 달라지면 앞사람과 걸을 때의 느낌을 다음 사람에게 옮기지 않습니다. 눈이 쌓인 날에는 가까운 운동화와 부츠, 구두가 남기는 자국도 살펴보세요. 밑창 모양과 물결은 그래픽 효과를 위한 추정입니다.

로컬 AI가 있다면 ‘취미’를 누르고 “어떤 점이 제일 마음에 들어요?”, “그때는 어떤 기분이 드세요?”라고 이어서 물어보세요. 모델이 앞 대답을 그대로 반복하거나 되물으면 그 취미에 맞게 미리 쓴 감상을 들려줍니다. 이 대화는 시민의 기억이나 실제 행동에 영향을 주지 않습니다.

‘다음 일정’ 뒤에는 “얼마나 남았어요?”처럼 짧게 물어봐도 됩니다. 예정이 바뀌면 이전 답을 이어 쓰지 않습니다. 다른 사람으로 바뀌면 작성 중이던 문장도 지웁니다.

- **앱 업데이트**　1.6.13부터 Windows와 Mac에서 보기 > 앱 업데이트 확인을 누르세요. 정식 새 버전이 있으면 시작 후 보기 메뉴에도 표시됩니다. 이전 설치 파일을 다운로드 폴더에 두거나 직접 고르면 같은 부분을 다시 받지 않습니다. 예상 용량을 확인하고 받으세요. 같은 메뉴에서 멈추거나 이어받을 수 있습니다. 설치 준비가 끝나면 진행 내용을 저장하고 보기 메뉴에서 설치를 선택하세요. F9 녹화가 끝난 뒤에 업데이트할 수 있습니다.
- **이전 버전에서 처음 올리기**　게임과 녹화를 종료하고 같은 Windows 계정으로 새 설치 파일을 실행하세요. 기존 버전을 제거할 필요가 없습니다. Mac은 ZIP을 풀거나 디스크 이미지를 열고 응용 프로그램에서 교체합니다. Mac용 ZIP 원본을 보관하면 다음 업데이트에 다시 쓸 수 있습니다. 사용자 폴더의 진행 기록과 설정, 지역 파일, 로컬 AI, 녹화 영상은 유지됩니다. 중요한 진행은 게임 안에서 저장 코드로도 보관하세요. 공용 게임 변경은 온라인 배포 후 기존 방식으로 반영됩니다.
- **시작 화질**　일반 PC는 최고, Intel HD와 UHD 내장 그래픽은 보통 낮음으로 시작합니다. 오래된 Intel HD 또는 소프트웨어 방식으로 화면을 그리는 PC에서는 처음 한 번 게임이 최저 화질로 다시 열립니다. 메뉴에서 직접 고른 화질이 있으면 그 선택을 우선합니다. F8에서 사용 중인 그래픽 장치를 확인하세요. 이전 게임 파일을 쓰는 동안에도 설치판 1.4.1은 소프트웨어 렌더러를 확인합니다.
- **처음 실행**　필요한 지역부터 받거나 전국 받으며 시작을 고릅니다. 플레이 중에는 보기 메뉴의 게임 파일에서 진행 상황을 보고 일시 정지할 수 있습니다. 공개판 `Prq7Sf`의 기본 파일과 서울은 합쳐서 약 0.78 GB, 전국은 약 2.52 GB입니다. 최신 용량은 게임 파일에서 확인하세요. 앱과 캐시, 업데이트 여유까지 4~5 GB를 권장합니다. 게임은 웹 배포를 따라가며, 브라우저에서 하던 진행은 게임의 저장 코드로 옮깁니다.
- **거리에서 만나는 사람들**　설치판 1.4부터 시민을 직접 만나 “무슨 일이 있었어요?”, “누가 도와줬어요?”, “누가 신고했어요?”, “누구 만났어요?”라고 물어보세요. “그때 뭐 하셨어요?”는 본인의 행동을 묻습니다. 두 사건에 반응한 사람에게는 “그 전에는 무슨 일이 있었어요?”라고 물어볼 수 있습니다. 다른 사람의 통화를 본 것만으로는 신고 여부를 단정하지 않습니다. 기억은 같은 실행 중 게임 시간으로 최대 두 시간입니다. 모델 설치는 필요 없습니다.
- **교통사고 현장**　1.5부터 목격자가 112 신고를 마치면 순찰차가 출동할 수 있습니다. 다친 사람이 있다면 기존 119 신고로 구급대와 경찰이 함께 움직입니다. 도착 전에 순찰차가 고장 나거나 길이 막히면 같은 신고로 다른 차를 요청합니다. 한 경찰관이 상태를 확인하는 동안 다른 경찰관은 고깔을 세우고 뒤차를 안내합니다. 처치나 이송이 끝나면 고깔을 거두고 차로 돌아갑니다. 근처에 남은 목격자에게 “경찰 왔어요?”, “구급차 왔어요?”라고 물어보세요. 도착해 멈춘 차를 직접 본 사람만 그 사실을 기억합니다.
- **야간 출동**　F8에서 거리 디테일 자동 확장을 켜면 여유가 있는 WebGL PC에서 순찰차, 구급차, 소방차의 경광등 불빛이 주변 노면에 번집니다. 비에 젖은 도로에는 길게 비치고 순찰차 뒤 고깔의 반사띠에도 색이 스밉니다. 녹화하거나 동작 줄이기를 쓰면 추가 조명을 끕니다. 신고와 출동은 화질과 무관합니다.
- **도로와 부하 조절**　여유가 있는 PC에서는 걸어서 차도로 다가갈 때 운전자가 움직임과 회전 경로를 함께 보고 먼저 속도를 줄일 수 있습니다. 모든 차가 멈추지는 않습니다. 녹화 중이거나 화면이 끊기면 주변 시민의 기억 갱신과 파일 받기를 먼저 줄입니다.
- **F8 PC 설정**　높음 이상의 화질에서 거리 디테일 자동 확장을 켭니다. WebGL에서 10초 이상 54 FPS와 CPU 작업 8 ms 미만을 유지하고 업로드가 없을 때만 적용합니다. 45 FPS 아래, CPU 작업 11 ms 초과, 절전, 저사양 또는 비행 중에는 기본 거리로 돌아갑니다. WebGPU는 자체 조절을 유지합니다. 카메라를 돌릴 때 걷는 사람 기준으로 가까운 그림자를 고정합니다. 낮음은 동적 그림자를 끕니다.
- **시민의 하루**　길에서 “방금 뭐 하고 계셨어요?”, “어디 가세요?”, “다음 일정은 뭐예요?”라고 물어보세요. 같은 시민을 계속 지켜봤다면 직전 행동과 앞으로의 계획을 구별해 답합니다. “다음 일정은 몇 시예요?”에는 오늘 일과표에서 지금 활동에 바로 이어지는 일정의 시작 시간이 확인될 때 답합니다. 몇 시간 뒤 퇴근하거나 야간 근무를 시작하는 날에도 물어볼 수 있습니다. “한가하면 보통 어떻게 시간을 보내세요?”는 대화 카드의 취미를 따릅니다. 길에서 묻는 데에는 모델이 필요 없습니다.
- **함께 걷는 사람들**　“지금 누구랑 걸어요?”에는 실제로 나란히 걷는 동행을, “누구 만났어요?”에는 최근에 만난 사람을 답합니다. 거리 디테일에 여유가 있는 PC에서는 두세 사람이 이야기를 주고받을 때 듣는 사람이 말하는 쪽으로 시선을 돌리거나 고개를 끄덕입니다. 길을 같이 가는 가족이나 동료, 같은 반 친구는 발이 빠른 쪽이 조금 늦춰 보폭을 맞춥니다. 횡단보도에선 각자 속도로 건넙니다.
- **함께 보낸 시간**　시민 대화 카드를 연 채 F8에서 “저 기억하세요?”, “인사 약속 기억나요?”, “같이 식사한 적 있어요?”라고 물어보세요. 현재 플레이하는 인물의 만남과 약속, 친구와 함께 식사한 기록을 바탕으로 답합니다. 약속을 맺고 지키는 건 거리에서 직접 해보세요.
- **같이 먹는 한 끼**　산책하던 친구와 카페나 식당에서 같은 테이블에 앉아 “우리 주문 나왔어요?”라고 물어보세요. 계산과 서빙을 구분합니다. 나란히 앉아 주문한 뒤 일어나면 그 자리에서만 하던 대답도 멈춥니다.
- **가까이서 보는 사람들**　F8 거리 디테일이 켜진 거리에서 가까운 시민이 일과에 따라 시선을 돌리거나 살짝 웃습니다. 눈이 쌓이면 걸음마다 신발 자국이 남다가 흐려지고 젖은 바닥에서는 짧은 파문이 납니다. 녹화 중이거나 동작 줄이기를 켜면 이 효과를 쉽니다.
- **F8 로컬 AI**　선택 설치입니다. 노트북은 1.7B로 시작하세요. 처음 설치할 때 512 MiB의 여유 공간을 포함해 1.7B는 약 1.77 GB, 4B는 약 3.16 GB가 필요합니다. F8에서 설치 전에는 부족한 용량을, 이어받을 때는 남은 필요 용량을 확인할 수 있습니다. 창을 닫아도 다운로드는 계속됩니다. 일시 정지 후 이어받거나 모델을 선택해 삭제할 수 있습니다. 시민 대화 중 F8을 열면 같은 가상 시민에게, 평소에는 여행 안내자에게 질문합니다. 답변을 기다리며 게임을 계속할 수 있습니다. 게임 진행이나 관계는 변하지 않습니다. 대화 창을 닫으면 기록을 지우고 모델을 메모리에서 내립니다.
- **F9 게임 영상 녹화**　다시 F9를 누르거나 타이머를 클릭하면 저장합니다. 타이머에 마우스를 올리면 인코더와 현재 녹화 프레임 상한이 보입니다. 보기 메뉴에서 녹화 폴더를 여세요. 동영상 폴더 안 `KO-OP`에 H.264 영상은 MKV로, VP9와 VP8 영상은 WebM으로 저장합니다. 게임 화면과 게임 소리만 녹화하고 타이머와 마이크는 제외합니다. 화면에 나온 대화와 이름은 공유 전에 확인하세요.
- **화질과 용량**　1080p 모니터라면 F11로 전체 화면에 들어가 도시가 부드럽게 움직인 뒤 F9를 누르세요. 여유가 있는 PC는 최대 1080p 60 FPS(분당 약 91 MB), 보통은 1080p 30 FPS(46 MB), 부하가 크면 720p 30 FPS(23 MB), 소프트웨어 렌더링이면 540p 24 FPS(13 MB)로 시작합니다. 작은 창은 원래 크기를 유지합니다. 게임이나 인코더가 밀리면 녹화 빈도를 먼저 낮추고 안정되면 천천히 회복합니다. 여유 공간이 512 MiB 아래로 내려가면 멈추고 저장합니다.

## Desktop controls

[Desktop updates and release guide](../docs/PC-UPDATES.md#english)

**Quick questions in 1.6.5**　Open a resident’s conversation card and press F8. Choose Now, Next plan or Hobby without a model download. The fourth button follows the situation, such as a witnessed incident, a walking companion or a shared order. Time left appears within 15 game minutes of the next activity if no other topic takes priority. In the street, ask “How long until your next activity?”

**Ask about a wish in 1.6.6**　With a local model installed, try “What do you feel like doing right now?” The reply reflects hunger, fatigue, a wish for company or the need for a change of scenery. If the resident sits down to eat while you wait, the answer follows the new situation. Asking makes no bookings or orders. Watch two witnesses discuss the same incident. They can turn their eyes or nod in time with the other speaker. Calls and first aid take priority.

**Ask about street actions in 1.6.7**　Open a resident’s card and select Now in F8 while they wave. Once they start walking, try “What were you doing just now?” or “Did you just wave?” The street observer and conversation use the same movement data. A gesture does not identify its recipient and a step does not establish a destination. Waiting to cross and crossing the road have separate answers. The next plan still comes from the original calendar.

**Continue a plan in 1.6.8**　Choose Next plan in F8. With a local model, try “Are you looking forward to it?” Hunger before a meal or fatigue on the way home can shape the reply. Follow up with “What time?” to check the start. After watching a commuter slow down, try “Why were you in a hurry?” The game needs to have observed that last action.

**Ask about a meal in 1.6.10**　Open a citizen’s card and select a local model in F8. Try “What do you feel like doing right now?” If they want a bite to eat, follow up with “Why?”, “When is that?” and “How long is left?” If work comes first, compare “When is your next activity?” with “When is your next meal?” They can give a time if today’s schedule reaches the meal without gaps. A planned meal does not say whether they have eaten.

**Ask about an encounter in 1.6.11**　After a street greeting, open a resident’s card, press F8 and select Encounter. Someone they saw in the last two game hours might have been a coworker or a neighbor. This button works without a model. With local AI installed, try “Was it nice to see them?” followed by “Why?” Their personality and present needs affect the reply. Orders, incidents and current companions get priority. Recording a newcomer’s greeting in a trio requires an updated game pack. Ask again right away and the same resident can repeat the reply if the encounter and feeling still match.

**Remember a walk in 1.6.12**　Watch two Seoul residents walk side by side for at least 5 m. Open one person’s card, press F8 and select Encounter. If they walked with a friend from their original schedule, the answer mentions the friend. “Have you walked together before?” checks for a previous walk. Greetings count only after a reply.

Look at people chatting at a stall or in a park. With headroom at Full or above, the speaker and listener raise their brows at different moments. If you started on Low, choosing High can give nearby people a larger graphics budget the next time you launch.

Press Company while two residents walk together. With a local model installed, try typing “What’s it like walking together?” A tired person might mention heavy legs, while a quiet walker might enjoy the sound of footsteps. If the pair changes before the answer arrives, the old reply cannot refer to the new companion. Look for different tracks from trainers, boots and dress shoes in the snow. Sole shapes and ripples are visual estimates.

With local AI installed, try Hobby followed by “What do you like about it?” and “How does that make you feel?” If the model echoes the previous reply or asks the question back, the resident can use a written line about that interest. This conversation leaves the resident’s memories and actions unchanged.

Try Next plan followed by “How long is left?” The resident checks the game clock and drops the earlier answer if the plan changes. Switching to another resident clears unfinished messages.

- **App updates**　From 1.6.13, use View > Check for App Updates on Windows and Mac. View also shows when a newer stable release is available. Keep the previous installer in Downloads or select it to reuse matching data. Check the download size, then start, pause or resume from the same menu. Save your progress before choosing Install update. Finish recording with F9 before updating.
- **First upgrade from older versions**　Stop recording and quit the game. On Windows, run the new installer from the same account over the previous version. On Mac, unzip or open the disk image and replace KO-OP in Applications. Keep the original Mac ZIP to reuse it for future updates. Progress, settings, downloaded areas, local models and recordings stay in your user folders. Keep a private copy of your save code for important progress. Published game changes still sync online.
- **Starting quality**　The app normally opens on Ultra. Intel HD and UHD graphics usually start on Low. With an older Intel HD chip or a software renderer the game reopens once on the lowest WebGL preset. A saved preset takes priority. Check the current renderer with F8. Version 1.4.1 also checks for software rendering when using older game packs.
- **First launch**　Pick areas or start while downloading the whole country. In public build `Prq7Sf`, the base files plus Seoul take about 0.78 GB and the whole country takes about 2.52 GB. Open View / Game Files to check the latest sizes or pause without leaving the street. Allow 4 to 5 GB including the app, cache and updates. Use the in-game save code to move progress between installations.
- **People on the street**　From desktop 1.4, ask a resident in person “What happened?”, “Who helped?”, “Who called?” or “Who did you meet?” Ask “What did you do then?” about their own actions. If they reacted to two incidents, try “What happened before that?” Watching somebody on the phone does not reveal who they called. Recent observations last up to two game hours in the same session. No model download is needed.
- **Road collisions**　From 1.5, a witness completing a 112 call can bring a police car. For an injury, the existing 119 report can bring both teams. If the patrol breaks down or gets stuck en route, the team can request another car on the same call. One officer checks on people while the other sets out cones and directs traffic. After care or transport, they collect the cones and walk back to their car. Ask a witness “Did the police arrive?” or “Did an ambulance come?” Only people who saw a vehicle stopped at the scene remember its arrival.
- **Night response**　With adaptive street detail enabled in F8 and enough WebGL headroom, emergency lights on police cars, ambulances and fire engines spill across the road. Wet pavement catches longer reflections and the bands on the cones pick up the patrol lights. Recording and reduced motion disable the extra lighting. Calls and dispatch work at every quality level.
- **Traffic and workload**　On supported PCs, drivers can slow down for a walker approaching their path, including on turns. Some drivers may still drive through. Recording or a cluster of long frames reduces background memory updates and downloads first.
- **F8 PC settings**　Use High or above for adaptive street detail. WebGL waits for ten seconds at 54 FPS or more with under 8 ms of CPU work and an empty upload queue. It restores normal distance below 45 FPS, above 11 ms, on low-end hardware, in battery saving mode or during flight. WebGPU keeps its own controller. Near shadows follow the walker through camera turns. Low switches dynamic shadows off.
- **A resident’s day**　Ask “What were you doing earlier?”, “Where are you headed?” or “What is next for you?” on the street. A resident you have kept in sight can distinguish their previous activity from their plan. Try “When is your next activity?” even if work ends or a night shift starts hours later. Residents give a time only when today’s schedule confirms the next activity directly after this one. “How do you spend your free time?” uses the hobby on their conversation card. These street questions work without a model.
- **Walking together**　“Who are you walking with?” asks about a companion still at their side. “Who did you meet?” asks about an earlier encounter. With enough headroom, the PC view lets listeners in pairs and small groups glance at the speaker and nod in turn. When relatives, coworkers or classmates share a walk, the faster walker eases off to keep pace. Each crosses the street at their own speed.
- **Time together**　With a resident’s conversation card open, ask “Do you remember me?”, “Do you remember our greeting?” or “Have we eaten together?” in F8. Replies reflect the current character’s visits, agreements and shared meals with friends. Make and keep promises in the street.
- **At the table**　Sit at the same table as a walking companion at a café or restaurant and ask “Is our order here?” Paying and receiving the order are separate events. Getting up ends these table replies.
- **Nearby residents**　With adaptive street detail active in F8, look for brief glances and smiles that match the resident’s day. Footsteps leave fading prints in settled snow and short ripples on wet pavement. Recording or reduced motion turns off these effects.
- **F8 Local AI**　Optional. Start with 1.7B on laptops. A fresh install needs about 1.77 GB for 1.7B or 3.16 GB for 4B, including 512 MiB of free space. F8 shows how much space to free up before installation and the remaining requirement when resuming. Closing the window leaves downloads running. You can pause, resume or remove a model. Ask the current fictional resident during a conversation, or talk to a travel guide. Keep playing while waiting. Replies have no effect on relationships or progress. Closing the window clears the conversation and unloads the model.
- **F9 Record gameplay**　Press F9 again or click the timer to save. Hover over the timer for the encoder and current frame rate limit. Choose View / Open recordings. H.264 uses MKV and VP9 or VP8 uses WebM in Videos / KO-OP. Clips include game picture and sound. The timer and microphone stay out of the movie. Check for chat and names before sharing.
- **Quality and space**　For full HD, use a 1080p or larger game view and start F9 after the game is running smoothly. Recording starts at up to 1080p 60 FPS (about 91 MB per minute), 1080p 30 FPS (46 MB), 720p 30 FPS under pressure (23 MB), or 540p 24 FPS with software rendering (13 MB). Smaller windows retain their native size. Capture slows down under load and recovers gradually. Below 512 MiB free space the app stops and saves.

### 서울 오프라인 체험판 / Seoul offline preview

공용 게임 변경을 배포 전에 시험할 때만 사용하세요. 일반 설치판은 공개 게임을 계속 동기화합니다. 같은 커밋에서 웹 빌드를 만들고, 비교할 공개판의 파일 목록으로 아래 명령을 실행하세요. 새 폴더 전체를 압축해 전달합니다. 체험판의 README.txt에 기준 버전과 실행 방법이 들어 있습니다.

Use this optional kit to try a shared change before deployment. The regular app keeps syncing the public game. Build the web game from the same checkout and pass the published catalog you want to compare. Zip the entire new directory. Its README.txt identifies the base and explains how to play.

공개 버전 여러 개를 지원하려면 출력 폴더 뒤에 다른 버전의 파일 목록도 넘기세요. 모든 버전의 기본 파일과 서울에 공통으로 들어 있는 내용만 재사용합니다.

To support several public builds, append their other catalog paths after the output directory. The preview reuses only content present in the base game and Seoul on every listed build.

팀에 전할 때는 아래 예시처럼 `--with-code`를 권장합니다. 웹 배포가 바뀌어 설치본에서 사라진 스크립트, JSON 표, 교통 시간표와 서울 지역 지도 조각(`korea/*.bin`)을 ZIP에서 복구할 수 있습니다. 앱과 같은 지역 분류를 쓰며, 빠진 파일만 압축을 풀어 크기와 해시를 대조합니다. 공용 3D 모델이나 다른 지형 파일이 바뀌면 새 목록으로 다시 만드세요. 지역 안내 코드도 같은 버전으로 함께 제공합니다.

For distribution use `--with-code` as below. If a public update removes scripts, JSON tables, departure boards or Seoul map tiles (`korea/*.bin`), the launcher recovers missing files from the ZIP. It uses the app’s regional packs and checks the size and hash of each recovered file. Rebuild against the new catalog when a shared 3D model or other terrain file changes. It also includes the matching regional guide scripts.

선택 지역의 검색 표나 지도도 바뀌었다면 `--region-bytes`에 추가할 자료의 압축 전 바이트 한도를 지정하세요. 아래 예시는 8 MiB입니다. 지원할 목록 중 하나라도 파일 내용이 다르면 ZIP에 한 번만 담습니다. 설치된 파일과 내용이 같으면 그 파일을 사용합니다. 한도를 넘으면 폴더를 만들기 전에 필요한 용량을 알립니다. 두 옵션을 모두 빼면 기본 파일과 서울의 차이만 담습니다.

Use `--region-bytes` to cap the uncompressed bytes of optional data that differ across the listed catalogs. The example allows 8 MiB. The kit includes each distinct change once and the launcher still uses matching local data. If the changes exceed the limit, the builder reports the required size before creating a directory. Omit both flags to include only base and Seoul differences.

```sh
npm run build
node tools/pc/desktop-preview.mjs --with-code --region-bytes 8388608 /path/to/published/app-files.txt out/KO-OP-Preview
node tests/desktop-preview.mjs
```

기본 파일과 서울을 내려받은 뒤 게임을 닫고 압축을 풀어 Start.cmd 또는 Start.command를 실행하세요. 앱의 Node와 원래 목록 판독기를 사용합니다. 처음 한 번 모든 파일을 검증하고 내용이 같은 게임 파일은 하드 링크로 연결합니다. 지원하지 않는 파일 시스템은 복사합니다. 프로필과 게임 목록은 별도입니다. 체험판에서 서버 접속을 끄며 계정, 저장 기록, AI는 이관하지 않습니다. 파일이 맞지 않으면 설치판을 그대로 두고 체험판 준비를 중단합니다.

Download Base game and Seoul landmarks, quit the app, extract and run Start.cmd or Start.command. The app’s Node runtime and catalog reader check each file on first use. Immutable game files are hard linked, with a copy fallback. The profile and catalog stay separate. The snapshot starts with the game server off. It never imports accounts, saves or AI. Missing or mismatched files stop preparation and leave the regular installation intact.

### Desktop development

Reuse the live calendar, needs and hobby selectors in `tools/pc/world/mind-scene.mjs`. Ask for only the current partner’s first template category. In `desktop/dialogue.js` reconstruct facts from the same bilingual lines as street conversation. Keep the previous activity only through continuous observation. Keep a 90 game minute window for passersby. For a direct conversation read the next contiguous activity today, even if it begins later. Stop at gaps and midnight. A visit to a restaurant is insufficient evidence of a purchase. Never pass a biography, a whole schedule, a chat log from the game or a place name from a private journal into inference. The optional model supplies short personal replies and can make mistakes.

Keep the existing body, outfit, pose and foot solver. `desktop/residents.js` adds a brief reaction before the joint upload for at most 4, 8 or 12 close residents. `desktop/footsteps.js` borrows the final foot contacts. It shares a single instanced draw for the player and the crowd with up to 24, 48 or 96 marks. No shadow casting or animation loop. Check real visible feet, the first step after a pause, a weather change, camera turns, a long teleport, changing bodies, capture and releasing the layer. A delayed pose must leave a later owner’s callback intact.

시민의 일과와 욕구, 취미는 게임에서 불러온 함수를 사용합니다. 대화 중인 시민의 첫 취미 분류만 사용합니다. 계속 지켜본 직전 행동과 예정된 일을 구분합니다. 주변 행인은 90분 앞까지, 대화 상대는 오늘 바로 이어지는 활동까지 봅니다. 시간표가 끊기거나 자정을 넘으면 멈춥니다. 내일 일정이나 구매 내역을 추측하지 않습니다. 인물 소개 원문, 시간표 전체, 게임 대화 기록, 개인 일지의 장소명은 모델에 보내지 않습니다. 자유 대화는 틀릴 수 있습니다.

기존 인물의 관절과 발 디딤을 그대로 씁니다. 가까운 시민 최대 4명, 8명, 12명에게만 표정을 더합니다. 플레이어와 시민이 하나의 묶음으로 자국을 최대 24개, 48개, 96개 그립니다. 그림자나 애니메이션 반복문을 추가하지 않습니다. 발을 디딜 때, 한참 쉬다 걸을 때, 날씨와 시점을 바꿀 때, 순간이동 후, 인물을 바꿀 때, 녹화 시작과 효과 해제 시점을 확인합니다. 다른 기능이 동작을 넘겨받았다면 해제할 때 그 기능을 유지합니다.

Keep the native panels and recorder outside `desktop/ui/`, which also ships on Android. The app reads the original game through the same URL and hashed packs. The game receives no model installation, chat, disk or capture API. Keep local chat text separate from shared gameplay commands. See the [PC asset guide](../docs/PC-ASSET-GUIDE.md) for detail tiers.

The optional [llama.cpp b13728 runtime](https://github.com/ggml-org/llama.cpp/releases/tag/b13728) (MIT) and the [1.7B](https://huggingface.co/unsloth/Qwen3-1.7B-GGUF) or [4B](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF) Qwen3 Q4_K_M weights (Apache 2.0) are separate downloads. Windows x64 uses the system tar tool, Linux x64 uses the Ubuntu build and Apple Silicon uses the arm64 build. Keep revisions, archive sizes and SHA-256 digests pinned in `desktop/local-ai.js`. The CPU worker runs on demand at low priority with an authenticated loopback endpoint. It exits after a minute idle.

Keep F9 separate from the simulation. Use the existing PC sampler. Offering 60 FPS requires accelerated compositing and video encoding, at least six logical processors, four recent one-second samples at 57 FPS or better, under 10 ms of game CPU work and no pending uploads. A frame cap, a reduced render scale or a low preset blocks promotion. The tab must also supply a 60 FPS track and the actual encoder must deliver a hardware keyframe. WebCodecs receives the tab frames directly in the private recorder view. Only compressed packets go to disk. Unsupported drivers fall back to the original MediaRecorder at up to 30 FPS. Keep dimensions fixed per file. When an encoder backs up, drop surplus video inputs, preserve audio timing and yield speculative downloads. The tooltip is a limit. Check the actual cadence with FFprobe on a moving scene.

Run `node tests/desktop-street.mjs`, `node tests/desktop-picture.mjs`, `node tests/desktop-ai.mjs` and `node tests/desktop-video.mjs` from the repository root. In a packaged app, verify F8 from the file manager and a resident, then F9 start, stop, seek, sound, close during capture and low storage. Check a busy street, a capped game and an encoder that refuses 60 FPS. On a capable Windows machine verify Video Encode activity in Task Manager while playing fullscreen and compare game frame times with recording off and on. Check camera rotation on the same street with Low, Ultra and Cinematic. Test device reset and a second launch offline.

## Game files on the device

- The build writes `app-files.txt` (`scripts/app-files.mjs`): every file of the game with its hash, sorted into packs. The base game and Seoul are
  ticked at first, palaces, seven regions and North Korea are a choice. A place that was left out loads when the player goes there and is kept.
- `desktop/files.js` and `android/.../Files.java` follow the same rules. A file is stored under its hash, so an update brings only what changed.
  An address with the key of another version is never answered from the device. Without a network the last version opens.
  `tests/app-files.mjs` runs the same cases through both: change them together.
- 업데이트 중에 다른 창이 열려도 저장 중인 파일은 유지합니다. 쓰기가 끝나 이름이 확정된 파일만 캐시에 포함합니다. 다른 프로세스가 남긴 임시 파일은 하루가 지난 뒤 시작할 때 정리합니다.
- A second cache scan must leave active writes alone. Only count final filenames. Give another process a day to finish its partial files before cleaning them up at startup. The two-reader test opens a store between the page write and its rename.
- `desktop/ui/packs.html` is the files screen of both apps. It comes at the first start, later from the menu (desktop) or the back button (Android).
- Saves belong to the app: progress made in a browser does not appear in it by itself. Use the save code in the game menu to carry it over.
- An app needs a new release only when something in `android/` or `desktop/` changes. Installed files stay.

`.github/workflows/apps.yml` builds all of them when `apps/android/` or `apps/desktop/` changes and attaches the files to the run.
Pushing a tag `app-v1.0.0` also publishes a GitHub Release with the Mac, Windows and Android files.

## Signing secrets (repository Settings, Secrets and variables, Actions)

Without secrets the builds are unsigned, which is fine for testing. For players the Android key matters: without it every build has another
throwaway key, and Android refuses to install a new version over the old one.

- Android upload key: `ANDROID_KEYSTORE_B64` (base64 of the .jks), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`
- Mac signing and notarization: `MAC_CERT_P12_B64`, `MAC_CERT_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`

Create an Android upload key once and keep it safe:

```
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 upload.jks   # paste into ANDROID_KEYSTORE_B64
```

## Local runs

```
cd apps/desktop && npm ci && npm start            # opens the live game
KOOP_URL=http://127.0.0.1:4173/ npm start          # opens a local build (npm run preview at the repo root)
KOOP_FILES=0 npm start                             # everything from the address, to compare with the web

cd apps/android && gradle assembleDebug            # needs the Android SDK (ANDROID_HOME)
adb shell am start -n io.github.yjyu.koop/.MainActivity -e url http://10.0.2.2:4173/   # a local build, test builds only
```

Icons come from `node scripts/app/make-icons.mjs`.
