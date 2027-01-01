# 부산 숙박 예약과 산책 / Booking a stay and taking a walk in Busan

Before `80730147fc56ba0d39d3c6d39172b072812104d3`, After `699dd0a05f1376dd1ca6b7ab831df6b21806a8d1`

`npm run ui:visual`, ko/en, PC 1280×720, touch 390×844, 844×390, 320×640.

게임 시각 16시, 30세 시민, 지갑 50만 원으로 부산 숙소 이용(stay), 1박 예약(book), 결제 확인(pay), 입실 뒤 안내(guest)를 비교했습니다.
기존 버전에는 예약 단계가 없어 같은 이름과 지역을 지정한 숙소의 첫 화면을 유지했습니다. 새 버전은 74,000원이 한 번 차감되어 426,000원이 남습니다.
산책은 해변 출발(shore), 동쪽 90m(east), 출발점 복귀(back)의 안내를 누릅니다. 기존 버전에는 대응 안내가 없어 배경만 보입니다.
두 버전의 index.html 스타일과 public 모듈을 직접 불러왔습니다. 월드, 플레이어 위치와 지갑은 모의이며 3D 객실과 실제 이동은 비교하지 않았습니다.

Both sides start at 16:00 with the same 30-year-old citizen and 500,000 won. The baseline stays on the initial lodging menu because it has no reservation steps.
The branch confirms a one-night stay, debits 74,000 won once and shows the guest menu. The walk starts at the shore, continues 90 m east and returns to the starting point. The baseline has no corresponding prompts.
The fixture serves the original index styles and public modules from both revisions. World, positions and wallet are simulated. The comparison excludes 3D rooms and travel.

한국어와 영어에서 7단계씩 네 화면 크기로 비교했습니다. 56쌍 모두 가로 넘침이 없었습니다. 예약 메뉴가 새로 보이는 320px 영어 화면의 차이가 가장 컸습니다. 각 폴더의 before, after, diff는 같은 크기의 원본 비교 결과입니다.

Each language covers seven steps at four viewport sizes. None of the 56 comparisons showed horizontal overflow. The largest difference came from the new booking menu at 320px in English. Each folder contains the matching before, after and diff images.
