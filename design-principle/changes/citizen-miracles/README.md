# 시민의 소원과 저녁 식탁 / A citizen’s wish and a family dinner

| 기준 / Revision | Commit |
| --- | --- |
| Before, origin/main | `8795bd9a5940ea797024268c99cdc82e12b538ed` |
| After, feature code | `b0d0f2937a8f986994ec1c0dcd28ee119491bdc8` |

## 집에 돌아와서 / Coming home

다른 시각에 밥을 먹는 식구들이 한자리에 모이면 좋겠다는 가상 시민의 기도입니다. 집이 비어 있으면 일기를 통해 나중에 다시 이어 갈 수 있습니다. 요리를 한 번 취소한 뒤 재료비를 확인하고 식사를 준비했습니다. 식구가 맞은편에 앉은 뒤 함께 먹어야 이 저녁이 추억으로 남습니다.

A fictional resident misses eating with family. The apartment is empty at lunch. After someone returns, the player cancels at the stove, opens the diary and chooses to cook. One payment buys the ingredients. Sharing the meal leaves a memory.

| 소원 / Wish | 답장 / Reply | 일기 속 약속 / Invitation |
| --- | --- | --- |
| ![한 상에 모이고 싶은 가족](play/choice.png) | ![저녁을 함께 먹자는 답장](play/reply.png) | ![집에서 한 상 차리기](play/plan.png) |

| 낮의 빈집 / At lunch | 귀가 / Homecoming | 부엌 / Kitchen |
| --- | --- | --- |
| ![낮에는 빈집](play/day.png) | ![식구가 돌아온 저녁의 조명](play/return.png) | ![재료비와 취소](play/kitchen.png) |

| 밥상 / Table | 함께 먹기 / Dinner | 일기 / Memory |
| --- | --- | --- |
| ![두 사람의 상차림](play/table.png) | ![함께 먹는 저녁](play/eating.png) | ![저녁 식사를 기록한 일기](play/diary.png) |

한국어 터치 430 x 932, Chromium 151, 소프트웨어 WebGL의 저사양 설정입니다. 로컬 빌드에서 점심에 비고 저녁에 사람이 돌아오는 가구를 골랐습니다. 교감 수치를 1로, 다른 욕구를 75로 맞추고 게임의 시간 넘기기로 저녁까지 진행했습니다. 가족과 의자, 결제, 일기는 실제 플레이 장면입니다.

These Korean captures use a 430 x 932 touch viewport, Chromium 151 and the low preset on software WebGL. The local playback picks a household by its schedule, sets social need to 1 and the other needs to 75, and uses the game clock to skip to evening. It uses the actual home, relatives, wallet and diary.

## 학교 앞 분식집의 맛 / A favourite after school

| 답장 / Reply | 부엌 / Kitchen | 일기 / Diary |
| --- | --- | --- |
| ![초록 접시의 기억](play/solo-reply.png) | ![요리를 마친 부엌](play/solo-home.png) | ![간을 보며 떠오른 기억](play/solo-diary.png) |

같은 화면 크기에서 포만감을 1로 맞추고 첫 기적을 골랐습니다. 직접 맛을 내고 싶은 소원은 요리를 마쳤을 때 이뤄집니다.

In the same viewport with fullness set to 1, the first choice brought back a favourite dish. Cooking it at home was enough to complete the invitation.

## 친구에게 먼저 말 걸기 / Reaching out to a friend

| 소원 / Wish | 대화 / Conversation | 기억 / Diary |
| --- | --- | --- |
| ![함께 걷고 싶은 친구](play/neighbor-wish.png) | ![먼저 안부를 묻다](play/neighbor-conversation.png) | ![친구와 나눈 이야기](play/neighbor-diary.png) |

같은 설정으로 혼자 살고 친구가 있는 시민을 골랐습니다. 소원에 답하고 그 친구와 대화창을 열어 직접 안부를 물었습니다. 자동 인사만으로는 추억이 생기지 않았고, 같은 날 두 번 말해도 한 번만 남았습니다.

In the same setup, a resident living alone opens a conversation with a friend from their existing contacts. The automatic greeting leaves the diary unchanged. The first player message creates the memory, and a second message that day keeps the count at one.

## 같은 조건에서 본 화면 / Controlled comparisons

PC에서는 나의 하루 안의 나의 권능에, 터치에서는 권능 목록에 소원 들어주기가 있습니다. 짧은 화면에서는 선택지를 누르면 확인 버튼까지 스크롤됩니다. 일기는 나의 생활의 공통 상단바와 하단바를 씁니다. 요리를 마쳐야 재료비가 나갑니다.

The action is in My powers under My day on desktop and in Powers on touch. Choosing an answer on a short screen scrolls Confirm into reach. The diary uses the shared My Life header and footer. The ingredient cost is charged on completion.

[비교 시나리오 / Scenario](../../citizen-miracles.mjs)에서 양쪽 모두 한국어, Chromium 151, 마포구의 김지윤, 포만감 27로 맞췄습니다. 2026년 12월 20일 21시 15분에 첫 기적을 고른 뒤 다음 날 10시에 다시 읽습니다. 비 오는 날 19시 30분에 요리 전후를 비교하고 두 날 더 요리해 아침의 변화도 봅니다. 부엌 비교에는 실제 선택 메뉴와 실내 표시 규칙을 썼습니다. 새 창이 없거나 메뉴가 가려져 있던 이전 화면은 단색 배경입니다.

Both sides use Korean in Chromium 151, the same fictional Mapo resident and fullness of 27. The first answer at 21:15 on 20 December 2026 is revisited at 10:00 the next day. The diary shows a rainy 19:30 before and after cooking, then two more days of practice. The kitchen fixture isolates the actual menu builder and indoor visibility rules. A plain background means the earlier build had no such dialog or hid the choices.

| 바뀐 픽셀 / Changed pixels | PC 1280 x 720 | Touch 390 x 844 | Touch 844 x 390 | Touch 320 x 440 | Touch 653 x 280 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [나의 권능 / My powers](menu/) | 4.54% | 8.42% | 17.89% |  |  |
| [도움말 / Help](help/) | 0.71% | 2.22% | 1.95% |  |  |
| [터치 권능 / Powers](powers/) |  | 2.84% | 4.20% | 11.84% | 8.75% |
| [소원 선택 / Choose a miracle](wish/) | 12.96% | 26.50% | 30.94% | 45.68% | 38.83% |
| [시민의 답장 / Reply](reply/) | 7.53% | 16.50% | 19.06% | 30.31% | 24.62% |
| [다음 날 아침 / Next morning](tomorrow/) | 14.38% | 29.06% | 38.59% | 43.73% | 36.38% |
| [이어 할 일 / Invitation](plan/) | 1.36% | 11.66% |  |  |  |
| [부엌에서 선택 / Kitchen choice](kitchen/) | 0.53% | 1.34% | 1.34% | 3.13% | 2.41% |
| [첫 기억 / First memory](diary/) | 8.56% | 17.47% | 15.00% | 28.89% | 42.20% |
| [기억을 꺼내는 소원 / Next letter](remember/) | 13.21% | 26.94% | 31.19% |  |  |
| [세 번째 날 / Third day of practice](routine/) | 13.56% | 21.83% |  |  |  |
| [두 사람의 밥상 / Two place settings](table/) | 7.75% | 3.73% |  |  |  |

빈 칸은 해당 조합을 촬영하지 않았다는 뜻입니다. / Blank cells indicate combinations outside this capture.

[두 사람의 밥상](table.mjs)은 두 버전 모두 같은 원룸에 두 자리를 예약하고 같은 조명과 카메라로 각 버전의 상차림 함수를 실행했습니다. 자세와 시각에 따른 차이를 피하려고 사람을 숨겼습니다. 이전 버전은 식기를 만들고도 장면에 추가하지 않아 식탁이 비어 있었습니다. / [Two place settings](table.mjs) runs each revision’s serving code in the same studio with two seats reserved, fixed light and camera, and no people in the way. The earlier version built dishes but never attached them to the scene.

```sh
npm run ui:visual -- --before <main-url> --after <branch-url> --scenario design-principle/citizen-miracles.mjs --out <folder>
npm run ui:visual -- --before <main-url> --after <branch-url> --scenario design-principle/changes/citizen-miracles/table.mjs --out <folder>
node tests/citizen-miracles.mjs --browser <branch-url>
node tests/citizen-miracles.mjs --play http://127.0.0.1:4173/ --family --shots <family-folder>
node tests/citizen-miracles.mjs --play http://127.0.0.1:4173/ --shots <solo-folder>
```
