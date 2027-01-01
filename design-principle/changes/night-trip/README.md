# 첫차까지 / Until the first train

기준 9e8167352ce3d3b7d07670dd6b9f04d1e91984a4
변경 ca1a41dc23d2bf8ab1c874f3b632473ff753d0c8

퀘스트 창의 도시 도장 탭에서 지역 놀이와 날씨를 고릅니다. 되감기 탐정 다음에 첫차까지가 들어갑니다. 기존 카드는 뒤로 이동합니다. 밤을 고른 뒤 같은 창에서 차편, 정류장 수첩, 분실물 접수, 정산과 아침 편지를 볼 수 있습니다. 도시 도장 목록으로 돌아가면 선택한 분류가 유지됩니다.

The city stamp tab gains a card after Rewind Detective in Local activities and weather. Existing cards move down. New views replace the list inside the same dialog. The category selection remains available. The baseline for every new view is the existing activity list, as these views did not exist before.

## 비교 조건 / Comparison setup

- Chromium, PC 1280 × 720, touch 390 × 844 and 844 × 390, scale 1, Korean and English.
- `npm run ui:visual`, original quest manager, quest catalog, city discovery, CSS, shared controls and translations. Isolated local quest fixture with the 3D scene and unrelated district state omitted. The same fresh state is used on both sides. It is not a full WebGL performance run.
- 같은 초기 상태로 실제 퀘스트 창을 열었습니다. 3D 장면과 다른 구의 진행 정보는 비교에서 제외했습니다. 첫 번째 밤에 길 비교, 정류장, 분실물과 도움말을 확인하고 인쇄소 버스로 귀가합니다. 기록에서 되감기를 취소한 뒤 정산과 편지를 확인하고 목록으로 돌아갑니다.
- The panel grows or shrinks with card count. Long content scrolls vertically within the quest body. The layout check rejects horizontal overflow in cards and buttons. The interaction run also rejects residual Korean in English story screens.
- 주황색은 바뀐 픽셀입니다. 카드 개수에 따라 창 높이가 바뀌며 긴 화면은 기존 세로 스크롤을 사용합니다. 목록 외의 영어 화면에 한글이 남거나 카드와 버튼 안에서 가로로 넘치면 검사가 실패합니다.

Each folder pairs the original before, after and pixel diff for one view and language. Each filename begins with pc, mobile or landscape.

최신 main의 지역 놀이 목록과 사전을 반영해 한영 21개 화면을 기기별로 다시 비교했습니다. 누락된 화면은 없습니다.

Refreshed all 21 views against the current activity list and dictionary in both languages on all three device sizes. No missing comparisons.
