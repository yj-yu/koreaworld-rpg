# 산지 장터 출하 방식 / Rural packing choices

## 한국어

이 비교는 PR #2240의 후속 변경을 보여 준다. 기존 지역 여행 화면은
`9b61b520a0c03b278bcf0ad58a817c27ffe799e5`, 변경 화면은 `43722fb050c59638f80c86702a6debe9fea0c815`이다.
최초 메인 브랜치와의 비교는 PR의 기존 자료를 참고한다.

실제 전화 화면 모듈을 Playwright Chromium에서 열었다. 한국어, 청송,
2026-11-14 오전 10시 30분, 도보, 빈 장부로 맞췄다. 터치 화면은
390 × 844, 마우스 화면은 1024 × 768이다.

* `order`에서 사과 한 상자를 대구로 보낼 때 일반 출하, 보냉 포장,
  사과즙 가공의 수량과 정산일, 보상을 비교한다.
* `compare`에서 출하 방식으로 전국 의뢰를 좁힐 수 있다.
  첫 화면은 양쪽 모두 지금 영업 중인 곳을 산지까지 가까운 순으로 보여 준다.

전화 화면만 재현했다. 배경 월드와 실제 단말기 성능은 비교하지 않았다.
비교용 사진은 변경 후 기존 커밋을 다시 열어 촬영했다.

## English

This follow-up compares the existing PR #2240 phone at
`9b61b520a0c03b278bcf0ad58a817c27ffe799e5` with `43722fb050c59638f80c86702a6debe9fea0c815`.
The PR's original comparison covers the main branch.

The real phone modules ran in Playwright Chromium with Korean labels, a fresh
ledger, a walking player in Cheongsong and the clock set to 2026-11-14 at
10:30 KST. Touch captures are 390 × 844 and mouse captures are 1024 × 768.

* `order` compares one crate of apples for Daegu. Standard, insulated and
  juice processing options show the supported weight, sale date and points.
* `compare` adds a packing filter to nationwide orders. Both captures start
  with buyers open now, sorted by distance to pickup.

The comparison isolates the phone and excludes world rendering and physical
device performance. Before shots use a replay of the earlier revision.
