# F8에서 시민에게 바로 묻기 | Quick questions in F8

시민에게 지금 하는 일이나 취미를 물어보고, 원하면 로컬 모델로 대화를 이어 간다.

1.6.1에서는 로컬 모델이 없는 PC의 F8 창에 설치 안내만 나왔다. 1.6.2에서는 대화 중인 시민에게 물어볼 질문 네 개를 바로 고를 수 있다. 여기서는 두 사람이 함께 걸으므로 네 번째 질문은 동행에 관한 내용이다. 모델이 준비된 창에는 같은 질문과 입력란이 함께 보인다. 작은 창에서는 설명과 녹화 안내가 잘리지 않도록 간격을 줄였다.

Ask a resident about their day or hobby, then continue with a local model if desired.

In 1.6.1, the F8 panel offered only installation help until a model was ready. In 1.6.2, a player speaking with a resident can select one of four questions immediately. These two people are walking together, so the last question asks about their companion. With the model ready, the panel also shows the message field. Compact spacing keeps the instructions and recording help in view.

## 비교 조건 | Conditions

- main `0c1b4b634e89b5c315381038d65849b809becfab`
- 1.6.1 `8c24320865f75ac2b4d4208d7fdf41d231ac902d`
- 1.6.2 `e48c8a16d93ef90a1c683155e29f36c111dc9fcb`
- 1.6.3 `680061495369f7017467e6672506244cb1c6a469`

이 main에는 `apps/desktop/pc.html`이 없다. 표의 main은 해당 요청의 404를 확인한 뒤 도구가 배경만 남긴 화면이다. 실제 변경 사항은 같은 기능이 있었던 1.6.1과 비교한다. Electron 전용 창이라 터치와 모바일 화면은 없다.

The main revision has no `apps/desktop/pc.html`. The main images show the common matte after a confirmed 404. Use the separate 1.6.1 comparison to see changes to an existing panel. This window is exclusive to the desktop app. There is no mobile or touch equivalent.

두 크기 모두 Chrome for Testing 151.0.7922.34, 배율 1, 한국어와 영어, 각 언어에서 모델 설치 전과 설치 후를 비교했다. 동행, 화면 설정, 남은 공간과 성능 표시에는 같은 시험용 값을 사용했다. 첫 표는 질문이나 다운로드를 시작하기 전이다. 표시된 프레임과 용량은 고정된 예시다.

Both sizes use Chrome for Testing 151.0.7922.34 at scale 1. Each language covers the same walking pair before and after model installation. The display settings, storage and performance values are fixed test inputs. The first table shows the panel before any questions or downloads. Frame rates and disk space are illustrative.

## 화면 | Views

| Size | Language | Model | main | 1.6.1 | 1.6.3 | Diff from main | Diff from 1.6.1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 870 × 630 | ko | Off | [Main](quick-ko/pc-before.png) | [Previous](quick-ko/pc-1.6.1.png) | [After](quick-ko/pc-after.png) | [Diff](quick-ko/pc-diff.png) | [Diff](quick-ko/pc-from-1.6.1.png) |
| 870 × 630 | ko | Ready | [Main](ready-ko/pc-before.png) | [Previous](ready-ko/pc-1.6.1.png) | [After](ready-ko/pc-after.png) | [Diff](ready-ko/pc-diff.png) | [Diff](ready-ko/pc-from-1.6.1.png) |
| 870 × 630 | en | Off | [Main](quick-en/pc-before.png) | [Previous](quick-en/pc-1.6.1.png) | [After](quick-en/pc-after.png) | [Diff](quick-en/pc-diff.png) | [Diff](quick-en/pc-from-1.6.1.png) |
| 870 × 630 | en | Ready | [Main](ready-en/pc-before.png) | [Previous](ready-en/pc-1.6.1.png) | [After](ready-en/pc-after.png) | [Diff](ready-en/pc-diff.png) | [Diff](ready-en/pc-from-1.6.1.png) |
| 740 × 500 | ko | Off | [Main](quick-ko/compact-before.png) | [Previous](quick-ko/compact-1.6.1.png) | [After](quick-ko/compact-after.png) | [Diff](quick-ko/compact-diff.png) | [Diff](quick-ko/compact-from-1.6.1.png) |
| 740 × 500 | ko | Ready | [Main](ready-ko/compact-before.png) | [Previous](ready-ko/compact-1.6.1.png) | [After](ready-ko/compact-after.png) | [Diff](ready-ko/compact-diff.png) | [Diff](ready-ko/compact-from-1.6.1.png) |
| 740 × 500 | en | Off | [Main](quick-en/compact-before.png) | [Previous](quick-en/compact-1.6.1.png) | [After](quick-en/compact-after.png) | [Diff](quick-en/compact-diff.png) | [Diff](quick-en/compact-from-1.6.1.png) |
| 740 × 500 | en | Ready | [Main](ready-en/compact-before.png) | [Previous](ready-en/compact-1.6.1.png) | [After](ready-en/compact-after.png) | [Diff](ready-en/compact-diff.png) | [Diff](ready-en/compact-from-1.6.1.png) |

## 질문 세 개를 연달아 누른 뒤 | After three questions

로컬 모델 없이 동행, 다음 일정, 취미를 차례로 묻는다. 1.6.2는 설치 버튼이 사라졌다가 돌아오면서 마지막 답을 가렸다. 1.6.3은 그 자리를 유지하고 완성된 답이 보이도록 대화칸을 스크롤한다. 실제 답변 함수에서 만든 같은 세 문장을 사용한다. 질문을 고르기 전 화면은 1.6.2와 1.6.3에서 동일하다.

Ask about a companion, the next plan and a hobby with no model installed. In 1.6.2 the Install button disappeared during a reply and covered part of the answer when it returned. In 1.6.3 it keeps its place and the chat scrolls to the completed reply. Both runs use the same three answers from the game’s local reply function. The initial views in 1.6.2 and 1.6.3 match.

| Size | Language | main | 1.6.2 | 1.6.3 | Diff from main | Diff from 1.6.2 |
| --- | --- | --- | --- | --- | --- | --- |
| 870 × 630 | ko | [Main](answers-ko/pc-before.png) | [Previous](answers-ko/pc-1.6.2.png) | [After](answers-ko/pc-after.png) | [Diff](answers-ko/pc-diff.png) | [Diff](answers-ko/pc-from-1.6.2.png) |
| 870 × 630 | en | [Main](answers-en/pc-before.png) | [Previous](answers-en/pc-1.6.2.png) | [After](answers-en/pc-after.png) | [Diff](answers-en/pc-diff.png) | [Diff](answers-en/pc-from-1.6.2.png) |
| 740 × 500 | ko | [Main](answers-ko/compact-before.png) | [Previous](answers-ko/compact-1.6.2.png) | [After](answers-ko/compact-after.png) | [Diff](answers-ko/compact-diff.png) | [Diff](answers-ko/compact-from-1.6.2.png) |
| 740 × 500 | en | [Main](answers-en/compact-before.png) | [Previous](answers-en/compact-1.6.2.png) | [After](answers-en/compact-after.png) | [Diff](answers-en/compact-diff.png) | [Diff](answers-en/compact-from-1.6.2.png) |

## 재현 | Reproduce

각 리비전의 설치판 파일을 로컬에서 제공하고 아래 명령을 실행한다. 첫 화면은 1.6.1, 대화는 1.6.2와도 비교한다. 제안 화면은 비교마다 픽셀이 일치했다. 버튼은 언어에 맞는 동행 질문을 선택했고 창 경계를 벗어난 조작 요소는 없었다.

Serve each revision locally and run the following command. Repeat with 1.6.1 for the initial panel and 1.6.2 for the conversation. The proposed screenshots matched across runs. The companion button sent the correct question in each language. The controls fit both sizes.

```sh
npm run ui:visual -- --before http://127.0.0.1:5207/apps/desktop/pc.html \
  --after http://127.0.0.1:5199/apps/desktop/pc.html \
  --scenario design-principle/desktop-residents.mjs --out /tmp/koop-f8-review
```
