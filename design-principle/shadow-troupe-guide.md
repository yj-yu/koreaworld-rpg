# 순회 그림자극단 / Touring shadow theatre

[English](#touring-shadow-theatre)

## 첫 상영까지

문화 달력에서 순회 그림자극단을 엽니다. 처음에는 인형 연습이 보입니다.
그림자극단의 무대, 인물, 이동 시간, 운임, 날씨와 관객 수는 놀이를 위해 만든 설정입니다.
본편의 돈과 물건을 쓰지 않습니다.

대전에서 출발한다면 세 번의 행동으로 첫 초청작을 만들 수 있습니다.

1. 순회 일정에서 거리 공연을 합니다.
2. 바로 가는 교통편에서 청주행 버스를 탑니다.
3. 청주에서 거리 공연을 한 번 더 합니다.
4. 순회 초청 상영회에서 **첫 장의 바람**을 고릅니다.
5. 두 공연 사이에 버스 장면을 넣고 완성작을 상영합니다.

다른 도시에서 시작해도 됩니다. 이웃 도시까지 버스로 이동하면 특별 조건이 맞습니다.
이동 전에 수선이나 장비 구입을 넣으면 첫 장면부터 마지막 장면까지 걸린 기간이 길어집니다.

기존 순회표를 유지하고 예시만 보려면 **다른 극단의 초청작 보기**에 아래 코드를 붙여 넣습니다.

```
STP1:ford:012:STT1|bridge|5|street|go:mill|street
```

## 순회 준비

- **인형 연습**에서 관절을 직접 끌거나 수치 버튼으로 그림자를 맞춥니다.
- **지역 공연**에서 한 편을 마치면 순회 일정에서 그 작품을 올릴 수 있습니다.
- **자유 연출**에서 인형 두 개의 자세와 등장 순서를 정합니다. 한 박자는 0.25초입니다.
- **무대 조명**에서 빛을 나누고 반사해 창에 필요한 색을 보냅니다.
- **균형 장식**에서 지렛대의 길이와 무게를 맞춘 뒤 연출실에 걸어 봅니다.
- **구슬 상자**는 여러 방향의 투영을 함께 보고 채웁니다.
- **한지 병풍**은 접은 상태에서 뚫은 구멍이 어디까지 겹치는지 확인합니다.
- **조각보**에는 조각을 꿰는 작업대와 실을 짜는 순회 베틀이 있습니다.

## 24일 안에 돌아보기

순회 일정의 잔액, 마모, 명성, 관객은 같은 순회표 안에서 이어집니다.
연습실과 편집실에서 작업하는 동안에는 순회일이 지나지 않습니다.

| 행동 | 확인할 사항 |
|---|---|
| 버스 | 하루, 운임 9, 기본 마모 1 |
| 열차 | 하루, 운임 16, 기본 마모 0 |
| 여객선 | 이틀, 운임 19, 기본 마모 2. 돌풍에는 하루 더 소요 |
| 휴식과 수선 | 마모 최대 5 회복 |
| 정식 공연 | 개관일, 선호작, 좌석 수, 반복 공연과 날씨 영향 |
| 직물 행사 | 한 도시에서 한 번. 두 작품을 함께 쓰면 관객 증가 |

마모가 9를 넘거나 잔액이 음수가 되는 행동은 실행할 수 없습니다.
이동에 쓰는 날까지 합산하므로 출발 전에 도착일을 확인합니다.
순회 장부에서 마지막 행동을 되돌릴 수 있습니다.

## 관객을 맞는 법

### 전시장

입구에서 출구까지 모든 통로를 한 번씩 지납니다.
작품 번호는 순서대로 방문하고 화살표는 떠나는 방향을 나타냅니다.
소문자 발판은 같은 대문자 문을 열거나 닫습니다.
구슬 작품이나 한지 병풍을 가져오면 관객이 늘지만 좌석 수가 상한입니다.

내 전시장 설계에서는 입구와 출구를 옮기고 통로를 돌리거나 뒤집을 수 있습니다.
경로 분석은 두 가지 이상의 진행 방향이 있는 칸을 표시합니다.
실제로 끝까지 걸은 뒤에만 도전 코드가 만들어집니다.
받은 코드는 전시장 설계에서 열고 설계자의 회전 수와 비교합니다.

### 조각보와 베틀

조각의 맨 윗줄에서 왼쪽 첫 칸을 기준으로 놓습니다.
금색 점선은 조각 사이의 솔기이고 흰 실은 같은 조각 안에 있어야 합니다.
완성한 조각보는 연출실에 걸거나 해당 도시의 장터에 가져갈 수 있습니다.

베틀 왼쪽은 작업 중인 천, 오른쪽은 맞춰야 할 앞면입니다.
발판은 위로 올라오는 날실을 정합니다. 나머지 칸에는 북의 실 색이 보입니다.
뒷면을 보더라도 판정은 앞면을 기준으로 합니다.
같은 방향으로 실이 길게 뜨면 색이 맞아도 북을 보낼 수 없습니다.

### 깃발 행렬

순회 주문대에서 행렬을 연습할 수 있습니다.
이동할 인형을 고른 뒤 한 박자를 보냅니다. 모두 선택 해제하면 한 박자를 쉽니다.
같은 칸에 들어가거나 마주 보고 서로를 통과할 수 없습니다.
먼저 가는 인형이 비운 자리로 따라갈 수 있습니다.
문이 열리는 때와 쉬는 박자, 동시에 도착해야 하는 번호를 함께 확인합니다.

박자표를 고칠 때는 수정할 박자 직전으로 이동합니다.
끼워 넣기와 덮어쓰기는 이후 장면이 유효해야 적용됩니다.
여기서 다시 시작을 선택하면 뒤에 있던 박자는 지워집니다.
완성 기록을 보관하면 같은 도시에서 두 천의 행렬을 열 때 반영됩니다.

## 기록을 보관하는 법

작업 중인 코드와 완성품 기록이 따로 있는 공방에서는 초안을 풀어도 완성품이 남습니다.
다른 창이 같은 보관함을 먼저 변경했거나 저장 공간이 부족하면 새 기록을 복사해 두세요.
초청작 한 편의 코드가 손상돼도 나머지 정상 작품은 보관함에서 다시 볼 수 있습니다.
같은 초청작에 기록이 여러 개면 어느 쪽도 자동으로 선택하지 않습니다.
보호 상태에서는 원본을 덮어쓰지 않으므로 새로 만든 작품은 창을 닫기 전에 관람 코드를 복사하세요.
상영표 PNG는 장면을 담은 그림입니다. 나중에 다시 재생하려면 별도의 관람 코드가 필요합니다.

| 코드 시작 | 여는 곳 |
|---|---|
| STT1 | 순회 일정에서 순회표 교체 |
| STD1, STD2, STD3, STD4 | 자유 연출에서 장면 열기 |
| STG1 | 내 전시장 설계에서 도전 열기 |
| STQ1 | 조각보 이어 하기와 공유 |
| STW1 | 베틀 기록 옮기기 |
| STM1 | 행렬 연습 코드 |
| STP1 | 다른 극단의 초청작 보기 |

관람 코드를 공유하면 마지막 장면까지의 순회 행동과 작품 기록도 전달됩니다.
다른 사람의 영화를 보는 것만으로 내 순회표나 초청작 최고 기록이 바뀌지는 않습니다.

## Touring shadow theatre

Open the theatre from the culture calendar. Its company, schedules, weather,
earnings and venues belong to a fictional production. The tour has its own funds.

### First screening

1. Open **On tour** and busk.
2. Take a bus to a neighbouring town.
3. Busk again and open **Tour film festival**.
4. Choose **Wind on the first page** and add the two shows with the ride between them.
5. Screen the cut. Expand the screening poster to save a PNG.

To watch without replacing a tour, paste the sample above into **Watch a visiting company**.
A screening code contains the route through the last selected day.
The poster is a still image. Keep the code separately for playback.

### Building a programme

- Complete a regional play before booking it at a venue. Check opening days and wear.
- Try a gallery walk. Visit each tile once, taking numbered works in order.
- Step on a lowercase switch to toggle its uppercase gate. Arrows control departures.
- Design a layout and finish a proof walk before sharing a challenge.
- Carry bead sculptures and paper screens to their galleries for additional visitors.
- Mount a finished mobile, screen or curtain in the directing room.

### Textile orders

Place a patch using the first occupied square on its top row.
Gold seams divide patches, while white threads must remain inside one patch.
At the loom, compare the left fabric against the right chart.
Check both warp and weft floats. An inverted return changes the lift on even rows.
The cloth is judged from the front even when you are inspecting the reverse.

A textile event occupies one tour day. Each town hosts at most one.
A workshop uses woven fabric. A market uses patchwork. A procession requires both.
Rehearse the local parade to earn an extra audience and reputation bonus.
Choose moving flags for each beat or clear them all to wait.
Follow a departing pole into its old space, but do not swap two poles.
A retimed sequence is accepted only if the remaining beats still work.

### Editing a tour

Choose scenes in chronological order. An event can fill only one slot.
The span includes the full travel time of the last selected ride.
The editor can preserve the start of a cut or search all recorded days.
Single-scene comparisons show changes to stars, audience and duration.
Archived cuts favour stars, guests, shorter duration and then earlier starts.

Festival films replay the recorded parade and gallery movements.
Other stage performances are represented by a bow from the shadow puppets.
The viewing controls support pause, seeking and scene selection.

### Save recovery

If a ticket is damaged, the library can still replay other verified films.
Multiple records for one invitation are withheld to avoid guessing which to keep.
The original archive stays untouched. Copy any new screening codes before closing.

If another window changes a collection or storage fails, copy the current work
before closing the dialogue. A visit to someone else's film does not adopt their tour.
Use a tour ticket only if you intend to replace your current itinerary.
The matching code prefixes and destinations are listed in the table above.
