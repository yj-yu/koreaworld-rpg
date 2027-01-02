# 신과 몸

[한국어](#신과-몸) | [English](#english)

플레이어는 시뮬레이션 바깥의 신이고, 세상을 만지려면 몸에 깃들어야 합니다 ([STORY.md](STORY.md)). 그래서 상태는 두 주인으로 나뉩니다. 신의 것은 몸을 바꿔도 따라오고, 몸의 것은 그 몸에 남습니다. 몸에 깃들면 그 사람의 관계, 집, 지갑, 피로를 그대로 이어받고, 떠나면 그 몸의 것은 그 몸에 남겨 둡니다.

## 몸은 둘 중 하나

| id | 뜻 |
|---|---|
| `me` | 나의 캐릭터. 아무 시민에게도 깃들지 않았을 때 (내 모습으로 시작, 나로 살기) |
| 시민 uuid | 깃든 시민 한 사람 |

지금 몸은 `localStorage['seoulworld-rpg.body.v1'].cur`에 있고, 시민으로 살아보기 저장(`seoulsim.nim.key.life`)과 늘 같아야 합니다. 둘이 어긋나면(저장된 시민을 못 찾는 경우) 몸을 `me`로 되돌립니다.

## 누구의 것인가

| 상태 | 주인 | 저장 |
|---|---|---|
| 권능, 레벨마다 고른 선물(`gf`), 프롤로그, 성향 검사(Big Five), 인연(도와준 시민), 흔적, 소원 수, 나의 분신 | 신 | `seoulworld-rpg.god.v1` |
| 레벨과 경험치, 탐험한 구, 사진 명소, 시간의 문, 일 횟수, 일의 연속(`shift`)과 순간이동으로 마친 횟수(`jumps`), 시험에 붙어 열린 직업(`career`) | 신 | `seoulworld.quests.v1`의 `won`과 `dayPasses`를 제외한 기록 |
| 플레이 기록 | 신 | `seoulworld-rpg.playlog.v1` |
| 폰 설정(배경, 소리, 음성), 찍은 사진, 업적 (깃든 몸이 원래 가진 지인과 집은 업적에 세지 않음) | 신 | `seoulworld-rpg.phone.v1`의 몸 필드 말고 전부 |
| 욕구, 기분 효과, 생활 능력, 행복 포인트와 특성, 인생 목표, 일기, 방 꾸미기, 마지막으로 받은 기적(`miracle`)과 최근 기억(`afterWish`) | 몸 | `seoulworld-rpg.life.v1` 전체 |
| 충주 텐덤 강하와 활공장 체험 비행 | 결제한 몸 | 장소별 `visit`의 `paid`에 날짜와 구매자를 기록하고, 강하는 높이도 남긴다. 탑승에 성공하면 그 사람의 표 한 장만 쓴다. 구매자 정보가 없는 예전 표는 당일 한 번 쓸 수 있다. |
| 한강 오리배와 카약의 세 부표 기록 | 개인 기록은 몸, 공용 기록과 경험치는 신 | 생활 저장의 `pedaloBest`에 선착장과 기종별 최단 시간(초)을 둔다. 예전 공용 기록으로 개인 기록을 채우지 않는다. |
| 지갑(돈) | 몸 | `seoulworld.quests.v1`의 `won` |
| 죽도에서 가장 길게 탄 파도 | 보드를 탄 몸 | `visit.surf.surfBest`에 게임 날짜와 시민별 최장 거리(m)를 저장한다. 같은 날짜에 보드를 다시 빌리거나 물가로 돌아오면 해당 시민의 기록을 보여준다. |
| 죽도 보드 대여권, 화천 입장권과 상품권 | 결제한 몸 | `seoulworld.quests.v1`의 `dayPasses["@<id>"]`에 잔액 변경과 함께 저장한다. 몸을 바꿔도 구매자가 같은 날 다시 이용하면 재결제하지 않는다. 예전 장소 기록에 구매자 없이 남은 표는 저장된 날짜에만 인정한다. 낚시 최고 기록과 하루 첫 경험치는 계속 공유한다. |
| 가진 차, 집 계약, 할부, 서울살이 열 단계 | 몸 | `seoulworld-rpg.own.v1` (`public/life/own.js`) |
| 깃들어 일한 임금 중 다음 월급날 실수령에서 뺄 몫 | 몸 | `seoulworld-rpg.wage.v1` (12차, `public/npc/life-pay.js`) |
| 최근 지출과 한국 시간 기준 월별 합계 | 몸 | `seoulworld-rpg.spend.v1`, `seoulworld-rpg.spend-month.v1` |
| K-패스 승차 내역과 추첨 대기표 | 몸 | `seoulworld-rpg.kpass.v1`, `seoulworld-rpg.lotto.v1` |
| 연락처, 함께 사는 가족, 메시지, 집, 전화번호 | 몸 | `seoulworld-rpg.phone.v1`의 `ct fam msgs unread home num` |
| 수배 단계 | 몸 (저장 안 함) | 몸을 바꾸면 풀린다 |
| 시민이 이 몸에 대해 가진 호감, 대화, 함께한 기억 | 몸 | `seoulsim.nim.key.mem` |
| 시민과의 만남, 소식, 외출 기억 | 몸 | `seoulsim.nim.key.citizen-memory` |
| 낯익음(여러 번 마주친 시민) | 몸 | `seoulsim.nim.key.seen` |
| 말벗 기록(외로운 시민의 단골) | 몸 | `seoulworld-rpg.psy.v1` |
| 이 몸이 시민에게 한 일(도움, 다툼)과 동네 평판 | 몸 | `seoulsim.nim.key.deed`, `seoulsim.nim.key.rep` |

구버전의 월별 합계에는 지출한 사람의 식별자가 없습니다. 처음 몸을 바꿀 때 기존 합계를 떠나는 몸에 남깁니다. 최근 영수증 20건만으로는 과거에 섞인 금액을 구분할 수 없어 임의로 나누지 않습니다.

표는 `public/god/body.js`의 `SCOPE`와 같아야 합니다. 몸 상태를 새로 저장하는 기능을 만들면 여기와 `SCOPE`에 함께 넣습니다.

예전 웹 저장에서 여러 시민의 월 합계가 이미 섞여 있으면 각 결제의 주인을 복구할 수 없습니다. 첫 전환 때 기존 합계를 현재 몸에 두고 이후부터 분리합니다. 합계가 빠진 이전 PC 저장은 그대로 읽습니다. 최근 영수증만으로 한 달 치를 추측하지 않습니다.

소원 들어주기 권능의 첫 사용은 신에게 기록합니다. 시민이 받은 기적은 이 몸의 생활 저장에 `miracle: [게임 날짜, 이야기 ID, 선택 번호, 행동 코드]` 하나만 남깁니다. 사연을 읽기만 하면 기록하지 않습니다. 답장과 생활 변화는 같은 저장에 들어가며, 공간이 부족하면 효과를 다시 주지 않고 저장만 재시도합니다. 저장에 이 필드가 없던 몸도 바로 시작할 수 있습니다. 행동 코드가 없던 예전 답장도 읽을 수 있습니다.

그 사람이 직접 행동을 마치면 같은 저장의 `afterWish` 한 칸에 그 기적의 네 값과 행동한 날짜, 시각, 강수(비, 눈 또는 빈 값), 실천한 날 수(최대 3)를 남깁니다. 새 기적을 골라도 그 행동을 해 보기 전까지 지난 기억은 남습니다. 같은 날짜에 다시 하거나 온라인 시계가 뒤로 가도 횟수는 늘지 않습니다. 행동과 이야기의 짝이 맞을 때만 일기에서 보여 줍니다. 개인적인 감상은 표시할 때 언어에 맞춰 읽어 옵니다.

죽도나 화천의 이용권이 있는 저장에서는 보상을 먼저 화면에 보여 준다. Web Locks를 지원하는 브라우저에서는 탭들이 이용권 결제와 보상 저장을 한 번에 하나씩 처리한다. 뒤에 저장하는 탭은 자신이 얻은 경험치와 사진만 최신 기록에 반영한다. 몸을 바꾸거나 페이지를 떠날 때는 대기 중인 보상을 즉시 저장한다. Web Locks가 없으면 즉시 저장한다. 다른 여행을 먼저 선택하면 검색 중에도 앞서 매표소에서 시작한 미결제 요청을 취소한다. 이미 결제한 표는 유지한다.

모든 잔액 변경에 탭 간 잠금이 걸리지는 않는다. 첫 표를 인식하기 전의 보상 저장, 일반 수입과 지출, 종료 시 즉시 저장은 잠금 밖에서 실행될 수 있다. 다른 탭에서 그 짧은 읽기와 쓰기 사이에 결제를 끝내면 저장 순서를 보장하지 않는다.

## 몸을 바꾸는 순서

`body.switchTo(id, n)` 하나만 몸을 바꿉니다 (지금은 `public/npc/npc-ui.js`의 `liveAs`가 부릅니다).

1. 생활, 폰, 퀘스트, 시민 기억은 몸을 바꾸기 전에 `koop:body-save`를 받고 바로 저장합니다. 저장에 실패한 모듈은 `preventDefault()`로 전환을 중단합니다. 시민 기억 자동 저장이 실패하면 다음 저장 때 다시 시도합니다.
2. 이어하기 정보를 바꾸고 떠나는 몸의 상태를 그 몸의 칸에 넣습니다. 들어오는 몸의 상태는 저장 키에 풀고 칸은 비웁니다. 몸 목록은 마지막에 씁니다. 쓰기 중 오류가 나면 성공한 순서의 반대로 이어하기 정보까지 복구합니다. 먼저 저장에 성공한 진도는 원래 몸의 것입니다.
3. 성공했을 때만 `koop:body`로 `id`, `prev`, `n`, `fresh`, `away`를 보냅니다. 실행 중인 모듈은 바뀐 상태를 다시 읽고, 나중에 시작하는 모듈은 그때 읽습니다.

이 복구는 실패 후에도 저장소에 접근할 수 있을 때 작동합니다. 브라우저는 여러 키의 쓰기를 한꺼번에 보장하지 않습니다. 쓰는 도중 탭이 닫히는 경우까지 복구하지는 못합니다.

생활과 휴대폰은 처음 불러온 몸 목록을 탭마다 기억합니다. 몸 전환이 끝날 때마다 목록의 `handoff`가 바뀝니다. 같은 시각에 원래 시민에게 돌아와도 이전 탭은 생활, 문자, 지갑을 덮어쓰지 못합니다. 현재 시민을 다시 선택하면 이전 상태를 비우고 최신 저장을 읽습니다. 이전 탭은 다시 보일 때와 목록이 바뀐 것을 알았을 때, 목록의 시민이 자기가 보여 주던 시민과 같으면 스스로 그렇게 합니다. 다른 시민을 고르면 먼저 목록의 시민을 읽은 뒤 바꿉니다. 페이지를 다시 열지 않습니다. 다른 탭에서 같은 시민으로 계속 플레이하며 동시에 쓰는 경우까지 조정하지는 않습니다.

## 처음 깃드는 시민 몸

`seedOf(n)`이 그 사람의 데이터로 시작값을 만듭니다.

- 연락처: `routines.json`의 관계(친구, 직장 동료, 이웃)와 강도. 그 사람들은 처음부터 이 몸을 알아보고 반기고(호감 0.15 ~ 0.55), 낯익은 사람으로 인사합니다.
- 집: 그 사람의 집 위치(`anchors.home`).
- 가족 (`public/god/family.js`): 가구 유형(예: 배우자, 자녀와 거주)에서 함께 사는 가족을 정하고, 이 몸에 깃든 동안 거리 시민 목록에 '가족 시민'으로 넣습니다. 가구원 개인 자료가 없어 모두 추정입니다. 이름은 한국 관습대로 아이는 아버지 성, 배우자와 어머니는 다른 성이고, 이름은 시민 자료에서 같은 성별, 비슷한 나이 사람의 이름을, 아이는 출생신고 상위 이름 묶음(대법원 이름 통계, 2010년대)을 씁니다. 하루는 어른이면 같은 성별, 비슷한 나이, 같은 일 여부의 실제 시민 일과(`routines.json`)를 빌리고(일하지 않으면 동네에서), 아이는 학교급별 등하교와 학원 시간표(초등 8:30 ~ 14시, 중 ~ 15:40, 고 ~ 17:30, 학원은 그 뒤, 추정)이며 쉬는 날은 휴일 일과입니다. 거리 시민 체계가 이 일과대로 회사, 학교, 동네에 세우고(찾아가면 만날 수 있게 앞순위, 아이도 혼자 다님), 실내 일과면 다른 시민처럼 건물에 들어갑니다. 폰 문자도 "아내 송혜란"처럼 이름으로 오고, 그 시각에 어울리는 말을 12 ~ 25분에 한 번 보냅니다. 깃든 몸의 가족에게는 깃들 수 없습니다. 깃들었던 몸(body.js가 기억하는 최근 12명)의 가족은 몸을 떠난 뒤에도, 다시 불러와도 거리 시민으로 남습니다. 저장하지 않고 그 시민의 자료에서 늘 같은 사람으로 다시 만들어서(최대 36명) 자료 크기가 늘지 않습니다. 가족끼리, 그리고 원래 시민과 아는 사이(관계 rel)라 같은 바깥 일과면 함께 걷고, 거리 시민과 같은 마음 모형(psyche)으로 성격, 삶의 만족, 외로움, 스트레스가 정해집니다.
- 집 안의 가족: 그 시각에 집에 있을 가족(출근, 등교 시간에는 나가 있음, 부모가 나이 들었으면 하루 종일 집)이 거리 시민과 같은 NPC 모델로 집 안에 있습니다. `npc.js`의 `guests`가 거리 시민의 인스턴스 메시에 가족을 함께 그리고, 집 안 화면을 그릴 때만 그 메시를 실내 장면으로 옮깁니다 (새 메시, 새 draw call 없음). 나이와 성별은 호칭과 이 몸의 나이에서 추정합니다. 가족은 가구를 돌아 걸으며 소파와 의자를 옮겨 앉고 부엌(냉장고, 싱크대, 가스레인지)에 다녀옵니다. 밥을 지으면 식탁으로 모이고, 함께 먹으면 식탁에 온 가족 수만큼 친구 욕구가 더 찹니다(👪 가족과 한 끼). E로 말을 걸면 그 시각다운 한마디("왔어? 밥 먹자")를 하고 친구 욕구가 찹니다(5분에 한 번). 가족이 앉은 자리에는 앉을 수 없습니다.
- 집 앞 길 (`public/home/famout.js`): 가족 시민은 집에 있는 시간대(일과에서 1분 단위로 읽음)가 끝나면 다음 일과 장소 쪽으로 집을 나서고, 시작에 맞춰 돌아옵니다. 깃든 몸이 집 300m 안에 있으면 그 길을 `nav.js` 칸 길 찾기로 집에서 200m까지 직접 걷게 하고(게임 시계 1시간이 90초라 단순화), 그동안과 집에 있는 동안은 거리 시민 체계가 그 사람을 따로 세우지 않습니다(`npc.hide`). 집에 계속 머물러도 거리에서 쓰는 가족 일정을 따라 식구가 현관으로 들어오거나 나갑니다. 집 안에서는 이미 돌고 있는 가족 시계가 재실 여부가 바뀔 때만 변경을 알립니다. 방문한 다른 사람의 집에는 내 가족이 나타나지 않습니다. 식탁에서는 내가 앉을 의자 하나를 비워 둡니다. 마주치면 "다녀올게!", "다녀왔습니다!" 같은 한마디와 함께 친구 욕구가 조금 찹니다.
- 원래 알던 친구, 동료, 이웃의 문자도 그 사이다운 말로 옵니다.
- 지갑은 `monthOf`의 한 달 수입과 지출로 추정합니다. 일하는 시민은 모형 임금이나 연령, 성별, 지역, 업종에 따른 추정 임금에서 보험료와 세금을 뺍니다. 가구원 수, 배우자 소득, 지역 물가, 계절 광열비로 이 사람이 낼 생활비를 계산합니다. 나머지는 저축입니다. `walletOf`는 마지막 급여일 이후 지난 날짜로 시작 잔액을 추정합니다.
- 생활 능력: 직업과 학력에서 (조리 직업은 요리, 교사와 연구직은 지식 등). 추정입니다.
- 욕구: 그 사람의 마음 상태(`psyche.js`, 외로움, 스트레스, 시간 빈곤, 삶의 만족)에서.

같은 몸에 다시 깃들면 떠날 때 그대로입니다. 다만 떠나 있던 동안 그 사람은 스스로 살았습니다.

- 6시간 넘게 떠나 있었다면 욕구를 그 사람의 마음 상태로 다시 맞춥니다.
- 직업란의 `가사`는 집안일을 전담하는 역할입니다. 가사 도우미, 사무직과 연구직은 일하는 직업으로 셉니다. 구직 중인 시민과 가사 전담자에게는 직장 급여나 근무 수당이 붙지 않습니다. 학생은 학교 목적지를 그대로 사용합니다.
- `settleWallet`은 떠난 시각 이후부터 돌아온 시각까지 지난 한국 시각 자정을 최대 92일치 셉니다. 자정을 넘기지 않으면 잔액을 그대로 둡니다. 해당 월의 생활비, 1일 주거비, 지급일의 급여와 저축, 추가 정산액을 추정하고 미리 받은 임금을 차감합니다. 잔액을 넘겨 쓰지 않습니다.

## 내 캐릭터의 살림

`public/life/own-rules.js`가 값과 규칙을, `own.js`가 저장과 화면 연결을 맡습니다. 시민에게 깃들면 그 사람의 원래 집과 주거비로 살고, 여기 적힌 시작은 나의 캐릭터(`me`)와 내 이름으로 만든 시민(`local:`)에게만 적용합니다.

- 시작: 원룸 하나(보증금 1,000만 원과 첫 달 월세는 냈음)와 7년 된 125cc 스쿠터 하나. 이 기능 전부터 하던 사람은 몰던 세단과 계약한 집을 월세 없이 그대로 갖고 스쿠터를 더 받습니다.
- 차: 새 차나 7년 된 중고를 한 번에 또는 36개월 할부로 삽니다. 취득세를 내고, 팔 때는 차령만큼 값이 떨어집니다. 관용차와 항공기는 팔지 않습니다. 아무 차나 고르는 자유 차고는 메뉴의 이동과 여행 안쪽에 놀이로 남겼습니다.
- 집: 폰의 내 집에서 원룸, 투룸, 아파트로 이사합니다. 보증금은 돌려받고 중개보수를 냅니다.
- 하루의 돈: 월세, 관리비와 공과금, 할부는 30으로, 차의 보험료, 자동차세, 정비비는 365로 나눠 게임 하루마다 냅니다. 시민의 시계가 없는 `me`는 플레이 36분을 하루로 셉니다. 모자라면 밀린 돈으로 남고, 갚을 때까지 새로 사거나 이사할 수 없습니다. 차나 집을 빼앗지는 않습니다(단순화).
- 서울살이 열 단계는 장소 카드에 지금 할 하나만 보이고, 전체는 메뉴에 있습니다.
- 차값, 월세, 이자, 감가는 2026년 자료에서 옮긴 추정입니다.
- 갖고 있으면 드는 돈(`public/life/upkeep.js`, 모두 추정): 보험료는 시민의 보험(`lib/car-insurance.js`)과 같은 표에 나이와 사고 경력을 평균으로 두고, 자동차세는 시민과 같은 `lib/car-tax.js`로 셈합니다. 125cc 스쿠터에는 자동차세가 없습니다. 정비비는 차령에 따른 고정 몫과 내 차로 실제 달린 거리에서 나옵니다. 관리비는 집 넓이와 서울 안팎으로 다르고, 공과금에는 집이 있는 지역의 이달 난방, 냉방비가 더해집니다.
- 집은 모두 세 들어 사는 것이라 재산세를 내지 않습니다. 시민의 몸은 공과금과 원래 타던 세단의 보험, 세금을 그 사람의 살림에서 이미 내므로 관리비(스스로 계약했을 때)와 새로 산 차의 몫만 냅니다. 주차비와 휴대폰, 인터넷 요금은 아직 없습니다.
- 상금 레이스(`public/racing/cup.js`, 규칙과 금액은 `prize-rules.js`): 참가비를 내고 내 차나 빌린 차로 같은 급의 상대 다섯 대와 겨뤄 3등까지 상금을 받습니다. 상금은 코스마다 게임 하루에 한 번, 첫 우승 상금은 코스와 차급마다 한 번입니다. 기록은 `own.v1`의 `n.cup`에 둡니다. 내 차로 달리다 상하면 끝나고 내구도 1에 400원(정비소의 4만 원과 같은 값)을 내고 달리기 전 상태로 돌려받습니다. 빌린 차는 물어내지 않습니다. 내구도 16에서 멈춰 완주하지 못한 것이 되므로 내 차가 터지지는 않습니다. 돈이 모자라면 상한 차가 그대로 남습니다.
- 상대 차는 `racing-lines.json`의 줄을 같은 차의 힘과 붙잡는 힘으로 달리고, 플레이어에게 맞춰 빨라지거나 느려지지 않습니다. 솜씨와 금액은 모두 추정입니다. 혼자 나간 판의 상대 차와 막아 둔 길은 달리는 사람의 화면에만 있고, 같은 방의 다른 사람에게는 그 사람이 모는 차만 보입니다.
- 함께하는 레이스(`public/racing/meet.js`, 약속은 `meet-rules.js`): 같은 서버의 사람 누구나 코스와 차급을 골라 45초 동안 모으고, 모두 출발선에 서면 같은 시각에 출발합니다. 여덟 명까지이고 여섯이 안 되면 상대 차가 채웁니다. 같은 급의 내 차가 없으면 빌린 차로, 오늘 상금을 이미 받았거나 돈이 모자라면 참가비와 상금 없이 나갑니다. 서버는 그대로 두고 외형 토큰 한 개(`q...`)로 상태, 출발 시각, 기록을 주고받습니다. 상대 차는 판의 번호를 씨앗으로 모두의 화면에서 같은 계획으로 달려 순위가 서로 맞습니다. 기록은 저마다의 기기가 재므로 속임수를 막지 못하고, 사람끼리는 부딪히지 않습니다(단순화).

## 지켜야 할 것

- 경험치와 돈을 줄 때는 저장 키를 직접 고치지 말고 `quests.addXp(xp, won)`이나 `addWon(w)`을 부릅니다. 경험치는 신에게, 돈은 지금 몸에게 갑니다.
- 레벨은 `public/god/levels.js`의 `levelOf` 하나로만 계산합니다. 레벨마다 선물을 하나 고르고, 효과를 쓰는 곳은 `giftOf(id)`만 부릅니다. 일의 보수, 팁, 연속, 등급은 `public/quests/shift.js`의 표 하나로 셈하고 `quests.finishJob`으로 줍니다.
- 깃든 시민은 거리에 또 한 명 나오지 않습니다 (`npc.js` 명단에서 뺍니다).
- 이 몸이 원래 알던 사람과의 대화는 처음 만남으로 치지 않습니다.
- 나의 생활 창 맨 위에 지금 몸이 누구인지와, 무엇이 몸의 것이고 무엇이 신의 것인지 한 줄로 보입니다.
- `seoulworld-rpg.body.v1`에는 현재 깃든 몸 외에 시민을 열두 명까지 기억합니다. 60만 자를 넘으면 오래전에 떠난 시민부터 지웁니다. 나의 캐릭터와 이번에 떠나는 몸, 들어가는 몸은 지우지 않습니다. 이 셋만으로 한도를 넘거나, 저장 형식을 읽을 수 없거나, 복원할 수 없는 필드가 있으면 몸을 바꾸지 않습니다.
- 가족 시민의 배고픔과 기운은 저장하지 않고 일과에서 계산합니다 (`family.js famNeeds`): 일어난 시각부터 기운이 줄고 일한 시간만큼 더 줄며, 점심(학교 급식 포함)이나 같이 먹은 저녁 뒤로 배고픔이 다시 찹니다. 집에서 말을 걸면 그 상태를 말하고, 지친 사람은 앉아 쉬고 배고픈 사람은 부엌에 더 자주 갑니다.
- `node tests/god-body.mjs`, `node tests/citizen-memory.mjs`, `node tests/citizen-drawer.mjs`로 소유권과 저장 실패, 재시도, 폰 전환을 시험합니다.

## 남은 약점

- 소득과 가구 생활비 분담은 모형 추정입니다. 신용카드 빚과 대출은 다루지 않습니다.
- 나의 캐릭터(`me`)는 신이 떠나 있는 동안 시간이 멈춥니다. 놀이를 위한 단순화입니다.
- 가족 시민의 일과는 빌린 것이고, 마음은 일과와 가구에서 나온 모형 추정입니다. 열두 몸보다 오래된 몸의 가족은 잊힙니다. 학교 위치는 학교 구역 자료의 가장 가까운 곳(1.5km 안)이고 학원 위치는 가까운 역 둘레로 둔 추정입니다.
- 인생 목표의 '여러 구 가 보기'는 신의 탐험 기록을 씁니다. 몸마다 따로 세야 맞습니다.
- 떠난 몸의 수배 기록은 남기지 않습니다. 다시 깃들면 깨끗합니다.
- 가족 시민의 지갑은 따로 없습니다. 맞벌이 배우자의 소득은 가구 생활비 몫을 나누는 데만 쓰입니다. 가족의 배고픔과 기운은 일과에서 나온 추정이고, 같이 먹은 저녁은 이번 실행 동안만 기억합니다.
- 시민 몸의 집 평면은 건물과 집 이름으로 고른 추정이고, 가구는 기본 세트에서 시작합니다. 그 사람의 가구 유형(1인, 부부, 자녀)에 맞춘 살림이 필요합니다.
- 경제 창의 일한 기록은 아직 신 쪽에 남아 있습니다.

## English

### What belongs to whom

The first use of Grant a wish belongs to the god. Only the last confirmed miracle is kept on each remembered body, as `miracle: [game day, story ID, choice index, activity code]`. Reading a wish leaves no receipt. Its reply, effects and receipt go into one life save. A retry after storage failure only saves the changes. Older bodies can start without this field. Three-field receipts remain readable.

On completion, `afterWish` holds the four values of the associated miracle, the date, local game time, precipitation (rain, snow or empty) and number of practice days (up to three). One memory stays with the body until another activity replaces it. Choosing a new miracle alone leaves the memory intact. Same-day repeats and a clock moving backwards add no practice days. The diary checks the story and activity against each other and resolves the text in the current language.

In KO-OP you keep your identity as a god while you play as different citizens. A body is either your own character (`me`) or one citizen's UUID. Return to that body to pick up its life, home, contacts and wallet. A citizen you possess no longer appears separately in the street.

The active ID in `seoulworld-rpg.body.v1` must agree with the citizen resume key `seoulsim.nim.key.life`. An absent resume key means `me`. If a saved citizen cannot be found, the game returns to your character.

| State | Owner | Storage |
|---|---|---|
| Powers, prologue, personality, bonds, wishes and avatar | God | `seoulworld-rpg.god.v1` |
| XP, level, exploration, photos, gates, job counts, the job streak (`shift`) and jobs finished by teleport (`jumps`), jobs opened by a test (`career`) | God | All fields except `won` and `dayPasses` in `seoulworld.quests.v1` |
| Play history | God | `seoulworld-rpg.playlog.v1` |
| Settings, photos and achievements | God | Other fields of `seoulworld-rpg.phone.v1` |
| Needs, mood, skills, traits, goals, diary, furnishings, latest miracle (`miracle`) and recent memory (`afterWish`) | Body | `seoulworld-rpg.life.v1` |
| Tandem skydiving and paragliding | The paying body | Each site's `paid` field under `visit` records the day and buyer, plus the skydiving altitude. Boarding consumes only that rider's ticket. A legacy unowned ticket works once on the original day. |
| Han River pedal boat and kayak laps | Personal times belong to the rider. The shared best and XP belong to the god. | The life save keeps the fastest time in seconds by jetty and craft in `pedaloBest`. Existing shared times stay unassigned. |
| Wallet | Body | `won` in `seoulworld.quests.v1` |
| Longest wave at Jukdo | Rider | `visit.surf.surfBest` stores the in-game day and each rider's longest distance in metres. The same renter sees it again at the water or when returning through the app that day. |
| Jukdo board rental, Hwacheon admission and vouchers | Paying body | The balance and `dayPasses["@<id>"]` are saved together in `seoulworld.quests.v1`. The buyer can return on the same day without paying again. Legacy receipts without an owner cover only their recorded dates. Personal bests for fishing and the first XP award of the day remain shared. |
| Vehicles owned, lease, loans and the ten steps of Life in Seoul | Body | `seoulworld-rpg.own.v1` (`public/life/own.js`) |
| Advance against the next paycheck, receipts and KST monthly totals | Body | `seoulworld-rpg.wage.v1`, `seoulworld-rpg.spend.v1`, `seoulworld-rpg.spend-month.v1` |
| K-Pass rides and pending tickets | Body | `seoulworld-rpg.kpass.v1`, `seoulworld-rpg.lotto.v1` |
| Contacts, family, messages, home and phone number | Body | `ct`, `fam`, `msgs`, `unread`, `home` and `num` in `seoulworld-rpg.phone.v1` |
| Conversations, social memory and familiarity | Body | `seoulsim.nim.key.mem`, `seoulsim.nim.key.citizen-memory`, `seoulsim.nim.key.seen` |
| Companionship, deeds and local reputation | Body | `seoulworld-rpg.psy.v1`, `seoulsim.nim.key.deed`, `seoulsim.nim.key.rep` |
| Wanted level | Body | Cleared on a switch |

Older monthly totals had no actor ID. On the first switch the outgoing body keeps that total. The last 20 receipts cannot reliably separate older spending by different people.

Keep both tables in sync with `SCOPE` in [body.js](../public/god/body.js). Award XP and money through `quests.addXp(xp, won)` or `addWon(w)` so each goes to the correct owner. Existing contacts and a home inherited from a citizen do not count towards achievements.

Older web saves can have a combined monthly total with no reliable attribution. The active body keeps that value at the first switch. Later spending stays separate. Older PC saves without totals keep their original history. Recent receipts cannot reconstruct a complete month.

### Your own character's household

`public/life/own-rules.js` holds prices and rules, `own.js` the save and the screens. It applies to `me` and to citizens you name (`local:`). A citizen you inhabit keeps their own home and housing cost.

- You start with one studio flat (deposit and first month paid) and one seven-year-old 125cc scooter. Older saves keep the sedan and the leased home, rent free, and also get the scooter.
- Vehicles are bought new or used, in full or on a 36-month loan, with acquisition tax. They lose value with age. Service vehicles and aircraft are not for sale. The free garage stays in the menu as play.
- Rent, maintenance fee, utilities and loans (a month over 30 days) and car insurance, vehicle tax and servicing (a year over 365 days) are charged per game day (36 minutes of play for `me`). Missing money becomes arrears that block new purchases. Nothing is repossessed, a simplification.
- Prices, rents, interest and depreciation are estimates from 2026 sources.
- Running costs live in `public/life/upkeep.js` and are all estimates. Insurance uses the citizens' table (`lib/car-insurance.js`) for an average driver, vehicle tax the citizens' `lib/car-tax.js`. A 125cc scooter pays no vehicle tax. Servicing has a fixed part that grows with age and a part for the distance really driven. The maintenance fee follows the size of the home and whether it is in Seoul. Utilities add this month's heating or cooling where the home stands.
- Every home is rented, so there is no property tax. A citizen's body already pays utilities and the original sedan from that person's budget, so it pays only the fee of a home you signed for and the cars you bought. Parking, phone and internet bills are not modelled yet.
- Prize races (`public/racing/cup.js`, rules and amounts in `prize-rules.js`): you pay an entry fee and race your own car or a loan car against five rivals in the same class. The first three places are paid. A course pays once per game day, and a first win once per course and class. The record is `n.cup` in `own.v1`. Damage to your own car is billed after the race at 400 won per point (the garage's 40,000 won for a full repair) and the car returns as it was. Loan cars are never billed. A car stops at 16 points and does not finish, so your own car never explodes. Without enough money it stays damaged.
- Rivals follow the lines in `racing-lines.json` with the same power and grip as the player's car and never speed up or slow down for the player. Skills and amounts are estimates. When you race alone, the rivals and the closed road exist only on your screen and others in the room see only your car.
- Racing together (`public/racing/meet.js`, rules in `meet-rules.js`): anyone on the same server can pick a course and class and gather players for 45 seconds. Everybody starts at the same moment once all stand on the grid. Up to eight can race, and rivals fill the field up to six. Without a car of that class you get a loan car. If today's prize is taken or money is short you race without fee and prize. The server is unchanged: one look token (`q...`) carries the state, the start time and the finish time. Rivals are seeded by the race number and follow the same plan on every screen, so the places agree. Each device times its own run, so cheating is not prevented, and players' cars do not collide with each other (simplifications).

For saves with a Jukdo or Hwacheon pass, rewards appear on screen immediately. Browsers with Web Locks serialize pass purchases and reward writes across tabs. Each tab adds its own progress to the latest quest record. A body switch or page exit flushes queued rewards immediately. Without Web Locks, writes are immediate. Selecting another trip cancels a pending counter charge as soon as search starts. A completed sale keeps its receipt.

The lock does not order all balance changes. Rewards before a tab sees its first pass, ordinary deposits and withdrawals, and shutdown writes can bypass it. If a sale in another tab commits between that read and write, the wallet and receipt can still be overwritten.

### Switching and recovery

`liveAs` in [npc-ui.js](../public/npc/npc-ui.js) calls `body.switchTo`.

1. While the old body is still current, life, phone, quests and citizen memory flush on the cancelable `koop:body-save` event. A failed writer calls `preventDefault()`. This stops the switch before any owner changes. An unsuccessful idle journal write stays pending for another flush.
2. Update the resume markers. Copy the outgoing body fields into its slot and unpack the incoming fields into the live keys. The active slot has no duplicate copy. Write the body index last. If storage rejects a write, undo completed writes in reverse order, including the resume markers. Successfully flushed progress still belongs to the outgoing body.
3. Only after success, dispatch `koop:body` with `id`, `prev`, `n`, `fresh` and `away`. Loaded modules reread their state. Other modules read it when they start.

Storage can reject a write at any time. This rollback handles synchronous failures while storage remains accessible. Browser storage does not provide a transaction across keys or protect against a tab closing during a write. At most 12 inactive citizens are kept. The oldest inactive slots go first when the serialized index exceeds 600,000 characters. The player and both bodies involved in a switch are protected. A switch stops if these slots alone would exceed the budget, the index is unreadable, or a slot contains fields this client cannot restore.

Life and phone remember the body index first read by this tab. Each switch changes its `handoff` counter, even on a return to the same citizen within one clock tick. A stale tab cannot save life, messages or the wallet over that change. Selecting the active citizen again reads the latest data without flushing the old tab. The old tab does this by itself when it becomes visible or sees the index change, if the index names the citizen it already shows. Choosing another citizen first reads the indexed one, then switches. The page is never reloaded. This does not coordinate simultaneous writes by two tabs that stay on the same citizen.

### Living as a citizen

On first entry, `seedOf` uses the home anchor and the relationship graph in `routines.json`. Friends, neighbors and coworkers recognize the new owner. Occupation and education inform skills. The psyche model informs needs. Family members are generated estimates based on the household type, with plausible names, ages and routines. They can send messages and share activities. You cannot possess them.

[family.js](../public/god/family.js) recreates family members for remembered citizens. Adults borrow suitable schedules and children use estimated school and study hours. Nearby routes use [famout.js](../public/home/famout.js) for walking to and from home. The indoor and street scenes share the schedule and character meshes to avoid showing someone twice. The existing family clock tells your room when a member returns or heads out, even if you stay indoors all day. Their walk starts or ends at the entrance. Visiting another home keeps that household separate. A family member at home can sit, talk or join dinner. One chair stays free for the player. Hunger and energy follow the routine and meals. Relatives' fullness lasts for the session. A seated shared meal connected to a miracle can also leave a saved recollection on the player's current body.

The occupation label `가사` describes a homemaker. Paid domestic help, office staff and researchers count as workers. Job seekers and homemakers receive no employment wages or shift advances. Students keep their school destination.

The wallet is a model estimate. `monthOf` combines pay, deductions, household size, the citizen's share, regional costs and seasonal utilities. A working spouse can change the share but has no separate wallet. `walletOf` estimates the starting balance using time since payday. When a citizen returns, `settleWallet` counts KST midnights after departure through the instant of return, up to the last 92 days. Without a midnight crossing the balance stays unchanged. Each month uses its own daily costs, housing on the first, pay, savings and adjustments. Payday also accounts for advance wages. Cash limits spending. After a long absence, needs are estimated again. Your own character pauses while you are away.

Family schedules, school locations, interiors and finances are estimates. The model does not track card debt or loans. Evicted households are forgotten. The district goal uses shared exploration and the economy history still follows the player.

Run `node tests/god-body.mjs`, `node tests/citizen-memory.mjs` and `node tests/citizen-drawer.mjs` to check ownership, retries, rollback and the phone handoff.
