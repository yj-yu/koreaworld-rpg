# KO-OP (`yj-yu/koreaworld-rpg`) 작업 규칙

공공데이터로 대한민국을 웹 브라우저 3D 오픈월드로 만드는 저장소입니다. 세계 ID, 저장 namespace, 멀티플레이 방 접두사, localStorage 키, Cloudflare/R2 이름은 기존 데이터 호환을 위해 `seoulworld-rpg`를 유지합니다.

## 0. 기준
- 게임이어도 모든 것이 사실적이어야 합니다. 겉모습(건물, 거리, 빛, 날씨)뿐 아니라 플레이(교통, 사람의 움직임, 돈, 시민의 하루와 마음)도 실제와 다르면 고칠 대상이며, 차이를 찾아 고치고 다시 재는 일을 끝없이 되풀이합니다.
- 하드웨어 한계는 피할 핑계가 아니라 풀 문제입니다. 한계 안에서 사실감을 지키는 방법을 찾고 제안하는 것도 프로젝트의 목적입니다. 한계 때문에 실제와 다르게 둔 곳은 추정이나 단순화로 표시합니다. 방향 전체는 `docs/VISION.md`.
- 예외는 게임적 허용입니다. 신 이야기와 권능(깃들기, 스카이 슈트, 하늘과 시간 바꾸기, 만약에, 로켓), 순간이동이나 퀘스트 같은 편의 기능은 놀이로 둡니다. 다만 그 아래의 시뮬레이션(시민, 교통, 경제, 인구, 공공 서비스)은 실제 세상을 만들어 나간다는 마음가짐으로 실제 데이터를 따릅니다.
- 모든 협업 에이전트가 읽는 공통 안내는 `AGENTS.md`입니다. 이 규칙을 바꾸면 그 파일도 함께 고칩니다.

## 1. 지형, 도로, 건물, 상가 변경 전
- `.claude/skills/real-world-reconstruction/SKILL.md`를 읽고 따릅니다 (도로: `references/urban-roads.md`, 상가와 간판: `references/urban-commerce.md`).
- Copy-First: `gwanak-rpg`, `univ-rpg-template`, `world-rpg-template`, `rpg-core`에 검증된 아바타, 차량, 셰이더, 도구가 있으면 새로 만들지 않고 출처 SHA와 라이선스를 적어 가져옵니다.

## 2. 데이터, 저작권, 안전
- 허용 데이터: OpenStreetMap, Overture Maps (ODbL), 국토지리정보원, V-World, 공공데이터포털, 서울 열린데이터광장, 통계청 KOSIS (공공누리 제1유형), Wikidata (CC0), ESA WorldCover (CC BY 4.0), Copernicus Sentinel-2 위성 영상 (무료 공개, 분류 결과만 저장).
- 로드뷰, 거리뷰, S-Map은 눈으로 대조하는 참고용입니다. 이미지, 타일, 로고를 저장소에 넣지 않습니다.
- 확인되지 않은 높이, 외벽, 상호, 통계는 추정치 플래그를 달고 실측처럼 쓰지 않습니다. 시뮬레이션 결과는 예측이 아니라 모형 추정이라고 밝힙니다.
- 상용 게임, 영화, 캐릭터 이름을 비유로 쓰지 않고, 실제 차량 브랜드, 엠블럼, 체인점 실내 디자인을 흉내 내지 않습니다. 실존 정치인 이름을 게임에 넣지 않습니다.
- API 키, 토큰, 개인 경로, 개인 연락처를 커밋, 로그, 번들에 넣지 않습니다.
- 문장부호 U+2014, U+2013, U+00B7은 어떤 텍스트 파일에도 쓰지 않습니다 (`node scripts/strip-middle-dot.mjs`).

## 3. 한국어와 영어
- 게임은 영어가 기본이고 한국어는 한 번에 바꿀 수 있습니다. 화면에 보이는 한국어 문구(UI, 앱, 대사, 소식, 시뮬레이션 설명)를 새로 만들거나 고치면 같은 변경에서 `public/i18n/en.json`에 영어를 함께 넣습니다. 키는 한국어 원문, 값은 영어이고, 실행 중 채워지는 자리는 `{0}`이나 `{이름}`으로 둡니다.
- 사람, 지명, 시설 이름은 키 없이 실행 중 로마자로 바뀝니다. 일부러 한국어로 두는 고유명사는 `public/i18n/keep-ko.json`에 넣습니다. 3D 간판, 표지판 글자는 실제 한국처럼 한국어로 둡니다.
- 확인: `node scripts/i18n-extract.mjs --missing`이 빠진 문구를 보여 주고, `node tests/i18n-coverage.mjs`(test:oss, CI)가 하나라도 빠지면 실패합니다.

## 4. 성능 예산
| 항목 | 데스크톱 | 모바일 |
|---|---:|---:|
| 초기 코어 + 첫 3x3 청크 전송량 | < 8 MB | < 6 MB |
| p99 프레임 시간 | < 16.6 ms | 30 fps 이상 |
| Draw Calls | < 220 | < 120 |
| JS Heap | < 450 MB | < 220 MB |
| 건물, 도로, 캠퍼스 겹침 | 0건 | 0건 |

- 데이터는 500m 바이너리 청크(`public/chunks/c_{tx}_{tz}.bin`)와 원거리 HLOD로 스트리밍하고, 지오메트리는 Web Worker(`src/chunk-worker.js`)에서 만듭니다.
- 시야 밖 청크는 `geometry.dispose()`로 회수합니다. LOD는 Near 0 ~ 900m, Mid 900 ~ 2400m, Far 2400m 이상입니다.

## 5. 검증
- 작업 중에는 바꾼 기능의 시험만 돌립니다. 푸시 직전에 `npm run perf:quick`, 충돌에 영향이 있으면 `node scripts/audit-conflicts.mjs`도 돌립니다. 전체 브라우저 검사(`npm run perf`)는 CI에서 돕니다.
- 실제 장소와 비교할 때는 콘솔에서 `__game.shot(lat, lon, heading, eye, pitch, fov)`로 같은 시점을 찍고 `__game.endShot()`으로 돌아옵니다. 결과는 PR 설명에 적습니다.
- UI를 고칠 때는 항상 편의를 생각합니다. 누르면 눈에 보이는 반응이 있고, 숨겨도 필요한 정보는 잃지 않고, 단계는 줄이고, `npm run ui:overlap` 겹침 0건을 확인합니다.
- UI 정리는 없애기보다 한곳에 작게 모으고 필요할 때 펼치는 방식으로 합니다. 기능이나 정보를 빼기 전에 작은 자리(배지, 카드 한 줄, 눌러서 펼치기)를 먼저 찾습니다.

## 6. 배포
앱(`dist/`)은 GitHub Pages와 Cloudflare Pages, 큰 청크와 GLB는 Cloudflare R2(`VITE_ASSET_BASE_URL`)로 나눌 수 있습니다. 캐시 헤더는 `public/_headers`에 있습니다.

## 7. 기여 기록
- 기여도는 [CONTRIBUTORS.md](CONTRIBUTORS.md)에 점수, 비율, 한 일, 감사 인사로 남습니다. 점수는 `scripts/credits.mjs`가 `main`의 git 기록에서만 계산하고, 매일 `Contribution ledger` 워크플로가 `credits/ledger.jsonl`에 덧붙입니다. 규칙은 `credits/rules.json`.
- 품질 검사를 통과해 프로젝트를 나아가게 한 변경만 셉니다. 원장, 이메일 해시 매핑, 점수를 손으로 고치지 않고, 규칙을 바꾸면 버전과 변경 기록을 올립니다. `npm run credits:check`(test:oss, CI)가 막습니다.
- AI 커밋은 맡긴 사람 몫입니다. 메인테이너가 아닌 사람의 일이면 `Requested-by: <github-login>` 트레일러를 넣고, 남의 작업을 머지하면 `credits/people.json`에 영어와 한국어 감사 note를 더한 뒤 `node scripts/credits.mjs render`. 자세한 것은 `AGENTS.md` 7장.
