# 과수원 출하 연습 / Orchard shipping practice

지역 장날 찾기에서 농산물을 취급하는 시장에만 출하 연습 버튼을 추가했다.
화면은 한국 시간 2027년 1월 1일 정오, 지도 원점에서 거리순으로 본 자료다.
농장과 주문은 게임 설정이다. 기존 장날과 지도 이동, 지갑은 바꾸지 않는다.

The directory adds an orchard practice button only to produce markets.
Before, after and pixel comparisons use the directory in isolation,
the same register, nearest first, map origin and noon KST on 2027-01-01.
Chromium viewports are 1280 x 800 and 360 x 740 with touch, each in
Korean and English. See the PR for the base and branch revisions.
New practice screens have no predecessor. The interaction test checks
three harvests, undo, repacking, resume and dismissal in both languages.
These captures do not show the world or native clients.
