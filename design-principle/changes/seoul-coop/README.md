# 서울 이웃 협동조합 / Seoul neighbourhood co-op

도시 도장 → 여행 수집 기록 → 조합 수첩 열기. 이웃을 고르고 동네 일감 일곱 가지에서 원하는 놀이를 시작합니다.
공방이나 장터 등 일감 하나를 끝내면 해당 이웃의 우편함이 열립니다. 여덟 구의 부탁을 세 구간씩 배달합니다.
지역 놀이의 기존 이삿날과는 별도입니다. 협동조합에서는 이사 도전을 건너뛰고도 모든 배달을 마칠 수 있습니다.
기존 이삿날의 3D 집들이와 내보내기 기록은 바꾸지 않습니다.

In City Stamps, select Travel collections, then Open co-op journal.
Choose any local job to open a neighbour’s mail route. No move is required.
The optional six-stage challenge includes night lifts, donation backhauls, timed streets,
print restoration, a furniture walking tour and deduction over dinner.
The existing Moving day activity, 3D visits and exported movingHomes data are untouched.
The two journals have independent stories, storage and progression.

## 다시 찾아갈 때 / Coming back

- 새집 소식에서 일곱 가지 동네 일감을 자유롭게 선택합니다.
- 이사를 마친 구를 방문해 새집 소식을 열면 이웃의 쪽지가 남습니다.
- 이웃 우편함에서 부탁을 고릅니다. 해당 구에서 수령 또는 전달을 누르세요.
- 각 경로에는 세 번의 전달이 있습니다. 기념품은 마지막 전달 후 남습니다.
- 지도에는 구 대표 지점이 표시됩니다. 집 주소와 이웃은 가상입니다.
- 배달 순서는 직선거리로 계산합니다. 교통이나 실제 도로 정보는 쓰지 않습니다.

Choose any local job from a household. Return after the optional move to read a note.
Neighbour mail begins with a pickup in the sender’s district after any job or the optional move.
Collect and hand over parcels manually in the destination districts.
Each route ends with a keepsake after three deliveries. The bag carries three parcels.
Pins point to existing district landmarks. The new homes and residents are fictional.
The route suggestion minimises straight-line distances to landmarks, without traffic or road data.

## 기록과 복구 / Persistence

- 브라우저의 같은 출처와 기기에서 이어집니다. 다른 기기나 계정으로 동기화하지 않습니다.
- 다른 탭이 먼저 저장하면 덮어쓰지 않고 임시 진행으로 전환합니다.
- 연습에서는 실제 판의 진행이나 점수를 바꾸지 않습니다.
- 재도전하면 가장 높은 점수가 남고 동점일 때 조작 수가 적은 기록이 남습니다.

The journal and courier log use separate localStorage keys on this origin.
A failed storage write, incompatible format or concurrent edit switches to session-only play.
Reloading loses temporary progress. There is no account or cloud synchronisation.
Practice boards are disposable. Best results survive replays, with fewer moves breaking ties.
The postage album retains three difficulty pages per household.

## 화면 비교 재현 / Reproducing the comparison

Install dependencies in the baseline and proposed worktrees. From the proposed checkout
serve the two roots on separate loopback ports using the included fixture.

```sh
review=design-principle/changes/seoul-coop
node "$review/fixture.mjs" /path/to/main 5261
# In another terminal
node "$review/fixture.mjs" . 5262
```

In a third terminal run the scenario once per device and language.
Use a dedicated output directory outside the worktree.

```sh
review=design-principle/changes/seoul-coop
for device in pc mobile landscape; do
  for lang in ko en; do
    MOVING_DEVICE="$device" MOVING_LANG="$lang" npm run ui:visual -- \
      --before http://127.0.0.1:5261/ --after http://127.0.0.1:5262/ \
      --scenario "$review/scenario.mjs" --out /tmp/moving-day-review
  done
done
node "$review/smoke.mjs"
node --test tests/moving-day.mjs
```

실제 퀘스트 관리자, 웹 스타일과 번역 사전을 사용합니다. 현재 구는 마포구로 고정합니다.
3D 세계, 거리 이동, 지형과 NPC는 재현하지 않습니다. 기존 화면은 같은 탭의 여행 수집 기록입니다.
새 화면은 이전 버전에 없으므로 같은 진입점을 기준으로 비교합니다.
PC는 1280×720, 세로 터치는 390×844, 가로 터치는 844×390이며 배율은 1입니다.

The fixture uses the web quest manager, CSS and translation dictionary.
District detection is fixed to Mapo. It does not exercise 3D rendering, travel between
districts, terrain, native controls or NPCs. The existing Travel collections tab is
the baseline for newly added screens that have no prior equivalent.
PC 1280×720, portrait touch 390×844, landscape touch 844×390, scale 1.
The smoke run also checks a narrow 320×700 viewport.

## 비교 순서 / Plate order

원본 크기의 화면 세 장을 세로 모바일에서는 왼쪽부터, 나머지는 위부터 읽습니다.
Read the three unscaled captures left to right on portrait mobile plates and top to bottom otherwise.

| Folder | 1 | 2 | 3 |
| --- | --- | --- | --- |
| start | Travel collections | Dispatch | Household |
| book | Records | Activity scores | Resume |
| goals | Goals | Recommendation | Result |
| lift | Day | Night | Practice |
| truck | Packing | Donation | Practice |
| travel | Route | Print | Dinner |
| home | Furniture | Guest walk | Practice |
| news | New home | Local jobs | Crane |
| craft | Garden | Lanterns | Mural |
| trade | Market | Reuse | Mail bag |
| mail | Parcel | Delivery order | Postage |

## 검토 기준 / Compared revisions

- 이전 / Before 9e8167352ce3d3b7d07670dd6b9f04d1e91984a4
- 이후 / After e0ac9c7657508d6858f9bb2a3ff05641f0a92074

각 모드에서 한국어와 영어 33개 화면을 확인했습니다. 기존 탭에는 협동조합 수첩 카드가 하나 더 보입니다. 새 화면은 별도 대화상자에서만 열립니다.

Reviewed 33 screens per language and device. Travel collections gains one card. New screens open inside the journal dialog. No missing comparisons.

## 수령 취소 / Stranded parcel recovery

Before e8a13cef72a0f20183e42f271c8d1eb99f9abf6e / After e139e019d5725166fa9544c1ee7234990ff4033c

마포구에서 일감 기록 없이 수령만 남은 소포를 열고 수령 취소를 눌러 가방을 비웠습니다. 재접속 후에도 다시 잠긴 경로와 빈 가방을 확인했습니다.
The recovery-ko and recovery-en folders use the same devices and travel tab baseline as above. With a saved flour pickup and no matching job, open the first neighbour’s mail in Mapo. Only return is available. The smoke test verifies the empty bag after reopening.
