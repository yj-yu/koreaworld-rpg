# 도서관 사이 책 배달 / Interlibrary delivery

| 비교 / Comparison | 코드 / Code |
| --- | --- |
| 변경 전 / Before | `3fd20346f76be66d274f1f88cb9b713f9925d90a` |
| 변경 후 / After | `bc12e1f26fbcae63cd95014d5cd755a5bcaa5001` |

## 한국어

대전의 게임 좌표 (30157, 140168)에서 빈 도시 기록으로 시작합니다. 읽기 목록이 사용하는 파일 13개의 Git 객체를 변경 전 기준과 대조했습니다. 같은 Chromium에서 한국어와 영어, PC 1280 × 720과 터치 390 × 844를 비교했습니다. 화면 배율은 1이고 동작 줄이기를 켰습니다. 지도 이동은 목적지 좌표를 테스트 위치에 대입합니다. 실제 도로 이동이나 3D 배경은 이 비교의 대상에서 제외됩니다.

기존 도서관 목록에는 책 배달 진입 버튼이 생겨 아래 검색 항목이 이동합니다. 이후 화면은 모두 새 기능입니다. 변경 전에는 해당 기능이 없어 같은 위치의 목록을 보여 줍니다. 파일 내용이 일치하는 변경 전 화면은 한 번만 저장했습니다. 최초 목록은 `catalog-ko`, 부산에서 열어 본 기록은 `archive-ko`, 그 외 화면은 `dispatch-ko`의 변경 전 이미지를 사용합니다. 차이 이미지에서 바뀐 픽셀은 주황색입니다.

현재 main과 제안 브랜치에서 실제로 읽은 파일을 각각 13개와 49개 대조했습니다. 22개 화면을 두 언어와 두 기기에서 다시 촬영했습니다. 소포 속 물건을 뜻하는 ‘실패’가 게임 결과로 읽히지 않게 ‘실이 감긴 실패’로 풀어 썼습니다. 한국어 모바일 단서와 한국어 PC 및 모바일 도착 기록에서 변경 후 화면과 차이 이미지 6개를 갱신했습니다. 나머지 11개 경로의 채널별 차이는 최대 2로 비교 기준 12보다 작아 기존 이미지를 유지했습니다.

## English

The fixture starts with an empty city record in Daejeon at game coordinates (30157, 140168). All 13 inputs for the original directory were checked against Git object IDs on the baseline. The same Chromium ran in Korean and English at 1280 × 720 with a mouse and 390 × 844 with touch, scale 1 and reduced motion. The fixture moves to the requested coordinates directly. Street travel and the 3D background are outside this comparison.

The delivery button moves the directory filters down. The following views are new, so the original directory at the same location supplies their baseline. Exact duplicate baseline images are stored once. The initial catalogue uses the Before in `catalog-en` and the archive uses the Busan directory in `archive-en`. Other views share the Before in `dispatch-en`. Orange marks changed pixels.

We verified all 13 files read from main and all 49 files read from the proposed branch against Git. We recaptured 22 views in both languages on both devices. The Korean word for a spool can also mean failure, so the parcel now explicitly mentions thread. We updated the six After and Diff images for the Korean mobile clues and both Korean register views. Eleven other image paths differed by at most two levels per RGB channel, below the comparison threshold of 12. We kept those images.

## 조작 확인 / Interaction checks

| 검사 / Check | 확인할 결과 / Expected result |
| --- | --- |
| 다른 지역에서 복기 / Review from another region | 부산에서 대전 운송을 보고 나오면 부산을 유지합니다. / Read the Daejeon trip from Busan and exit back to Busan. |
| 다시 도전 / Retry | 수정한 경로를 적용할 때만 대전 운송을 시작합니다. / Start a new Daejeon shift only when applying a revised route. |
| 연결 실패 / Unavailable catalogue | 저장된 인계 기록이 남고 다시 불러올 수 있습니다. / Retry the catalogue request without losing the handoff log. |
| 다른 탭에서 저장 / Cross-tab save | 이전 탭의 도시 진행을 저장해도 최신 책 기록이 남습니다. / Saving city progress from an older tab keeps the latest book journal. |

```sh
node tests/library-relay-storage.mjs
node tests/library-relay-browser.mjs --dist
node tests/library-relay-exchange.mjs --dist
```

두 브라우저 검사는 `npm run build` 뒤에 실행합니다. / Build with `npm run build` before the two browser checks.

## 화면 순서 / Screen order

각 폴더 뒤에 `-ko` 또는 `-en`을 붙입니다. 파일명은 `pc` 또는 `mobile` 다음에 `-before.png`, `-after.png`, `-diff.png`를 붙입니다.

Append `-ko` or `-en` to each directory name. File names start with `pc` or `mobile`, followed by `-before.png`, `-after.png` or `-diff.png`.

| 폴더 / Directory | 한국어 | English |
| --- | --- | --- |
| catalog | 도서관 목록과 진입 버튼 | Directory entry point |
| dispatch | 맞교환 운송 선택 | Exchange signup |
| night | 첫 접수 후 다음 추천 | Timetable after the first pickup |
| conservation | 희귀본 보호 운송 | Rare book challenge |
| handoff | 출발지의 실제 수거 선택 | Pickup selection at the home branch |
| practice | 최단 거리 연습 | Shortest route rehearsal |
| return | 전달과 수거를 나누고 복귀 | Return after separate delivery and pickup |
| review | 줄일 수 있는 인계 | Extra handoff analysis |
| exhibition | 책장 배치와 사서 메모 | Shelf puzzle and librarian notes |
| anthology | 권역별 독자 답장 진행률 | Regional letter collection |
| theater | 종이극장 소품 수집 | Traveling theater props |
| studio | 제본할 수 있는 책 | Books available for binding |
| binding | 제본 순서 힌트 | Stack reversal hint |
| bound | 제본한 책과 독자 답장 | Completed book and reader reply |
| binding-review | 뒤집기 전후 비교와 재도전 | Compare both sides of a turn and retry from there |
| album | 첫 엽서와 잠긴 답장 | First postcard and locked reply |
| postcard | 네 번의 단서 적용 후 | Picture after four hints |
| postmark | 복원한 빗방울 엽서 | Restored raindrop card |
| mailroom | 기념품과 지역 사건 | Keepsakes and regional cases |
| clues | 첫 사건에서 얻은 단서 | Evidence in the first case |
| register | 발신자 한 명을 적은 기록 | Register with one sender entered |
| archive | 부산 목록에서 불러온 대전 운송 기록 | Daejeon routes opened from the Busan directory |

## 재현 / Reproduction

두 코드 버전의 public 폴더를 각각 로컬 서버로 열고 아래 명령을 사용합니다. 제출 직전에 최신 main과 비교해 변경된 화면을 갱신합니다.

Serve the two public directories locally, then run the command below. Refresh affected comparisons against the latest main before opening the PR.

```sh
npm run ui:visual -- --before http://127.0.0.1:8100/ --after http://127.0.0.1:8200/ --out /tmp/library-relay-review --scenario design-principle/library-relay.mjs
```
