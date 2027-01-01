# 서울어린이대공원 동물 관찰 / Seoul Children's Grand Park

비교 기준은 main `30fb5475e6`, 게임 변경은 `1538582a14`입니다. 두 버전에서 PC 1100×680, 모바일 390×844, 한국어와 영어로 도움말을 비교했습니다. 변경 전 검색 결과에는 동물원이 없습니다. 변경 후 다섯 목적지에서 사육장 앞 안내판으로 이동합니다.

Help was compared on main `30fb5475e6` and the game branch `1538582a14` in Korean and English. The new search result has five destinations. The isolated menu captures use the real help module and dictionaries on a common background. Orange highlights changed pixels.

| 화면 / View | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| PC 한국어 | ![](ko/pc-before.png) | ![](ko/pc-after.png) | ![](ko/pc-diff.png) |
| PC English | ![](en/pc-before.png) | ![](en/pc-after.png) | ![](en/pc-diff.png) |
| 모바일 한국어 | ![](ko/mobile-before.png) | ![](ko/mobile-after.png) | ![](ko/mobile-diff.png) |
| Mobile English | ![](en/mobile-before.png) | ![](en/mobile-after.png) | ![](en/mobile-diff.png) |

## 게임에서 보기 / In game

[이전 관찰 화면](https://github.com/yj-yu/koreaworld-rpg/blob/19ea4c688d7c86f2ebefa82305ad42a2c0785c22/design-principle/changes/neungdong-zoo/ko/pc-game.png)과 같은 사육장을 게임에서 다시 확인했습니다. 아래 도움말 진입 후의 네 화면은 `540fdaf699`에서 촬영했습니다. 도움말 화면 구성은 그대로입니다.

The four elephant views below show the game at `540fdaf699` after entering from Help. The [previous enclosure](https://github.com/yj-yu/koreaworld-rpg/blob/19ea4c688d7c86f2ebefa82305ad42a2c0785c22/design-principle/changes/neungdong-zoo/ko/site-after.png) provides a reference. The Help layout is unchanged.

브라우저에서 각 언어로 새 게임을 시작하고 도움말에서 어린이대공원 또는 Grand Park를 검색합니다. 맹수마을을 선택하고 도착 후 F 키나 터치 버튼으로 관찰합니다. 게임 시각은 6월 12일 정오, 기온은 25.2℃였습니다. 도움말 비교와 별도로 게임 전체 화면을 캡처했습니다. 변경 전에는 목적지가 없어 같은 좌표로 직접 이동했습니다.

Start the game in each language, search Help for Grand Park and select Predator Village. Press F or tap the observation button. These are full gameplay screenshots from Chromium with low graphics, a June 12 noon clock and 25.2°C. The main build has no jump button, so the baseline uses the same coordinates directly (37.549032, 127.082680). Camera orientation changes on observation. Mobile captures use touch emulation.

| 기기 / Device | 한국어 | English |
| --- | --- | --- |
| PC | ![](ko/pc-game.png) | ![](en/pc-game.png) |
| Mobile | ![](ko/mobile-game.png) | ![](en/mobile-game.png) |

[기존 부지 / Original site](ko/site-before.png) | [코끼리사 / Elephant yard](ko/site-after.png)

## 정문에서 맹수마을까지 / From the main gate to Predator Village

첫 위치만 정문 앞에 지정하고 Shift와 W로 음악분수 남쪽을 돌아 꿈마루 북쪽 길을 따라갔습니다. 팔각당 서쪽에서 물새장과 열대동물관 사이로 내려와 코끼리사 앞까지 이동한 뒤 F 키를 눌렀습니다. 33개 지점을 잇는 약 753m 경로입니다. 아래 두 장은 이때 촬영했습니다.

From the gate, hold Shift and W and steer south around the fountain, north of Dream Hall, then west of the octagonal pavilion. Turn south between the aviary and tropical house, then east to the elephant yard. The two captures below are from a continuous run along 33 waypoints covering about 753 m, followed by F.

| 도착 / Arrival | 관찰 / Observation |
| --- | --- |
| ![](route/arrival.png) | ![](route/watch.png) |

환경연못은 `894c50b6c5`에서 약 119m를 한 바퀴 돌았습니다. 물 위에 있는 구간에서 데크 높이가 유지됐으며 수영 상태로 전환되지 않았습니다.

We also completed a separate 119 m boardwalk loop in `894c50b6c5`. The character stayed on the deck above the water without entering swim mode.

![환경연못 산책 데크 / Pond boardwalk](route/deck.png)

각 지점으로 다시 이동해 건물과 길을 촬영했습니다. 실내는 포함하지 않습니다.

For the following exterior views, we returned to individual locations in the game to check paths, planting and buildings.

| 정문 / Main gate | 환경연못 / Pond |
| --- | --- |
| ![](route/gate.png) | ![](route/entry.png) |
| 음악분수 / Music fountain | 갈림길 / Junction |
| ![](route/fountain.png) | ![](route/fork.png) |
| 산책로 / Walk | 팔각당 / Pavilion |
| ![](route/trees.png) | ![](route/pavilion.png) |
| 식물원 / Botanical garden | 열대동물관 / Tropical house |
| ![](route/garden.png) | ![](route/tropical.png) |
| 물새장 / Aviary | 맹수마을 관람 난간 / Predator Village rail |
| ![](route/bird.png) | ![](route/bear-rail.png) |

## 동물별 관찰 / Animal views

코끼리 외 아홉 곳은 게임 내 좌표 이동으로 각 안내판 앞에 도착한 뒤 F 키로 관찰했습니다. 관찰은 5초 동안 이어지고, 이동하거나 시점을 바꾸면 끝납니다. 두 마리가 있는 사육장에서는 앞쪽 개체를 보여 줍니다.

For these nine captures we used in-game coordinate travel to reach each sign, then pressed F. The view follows the nearer animal for five seconds. Moving or changing the camera ends the observation.

| 미어캣, Meerkat | 작은발톱수달, Small-clawed otter | 은색기번, Silvery gibbon |
| --- | --- | --- |
| ![](ko/meerkat.png) | ![](ko/otter.png) | ![](ko/gibbon.png) |
| 반달가슴곰, Asiatic black bear | 붉은여우, Red fox | 미니말, Miniature horse |
| ![](ko/bear.png) | ![](ko/fox.png) | ![](ko/pony.png) |
| 알파카, Alpaca | 붉은캥거루, Red kangaroo | 점박이물범, Spotted seal |
| ![](ko/alpaca.png) | ![](ko/kangaroo.png) | ![](ko/seal.png) |

## 도움말 비교 재현 / Reproduce the Help comparison

두 버전의 Vite 서버를 각각 5791과 5792에서 실행합니다. Start Vite for main on 5791 and the feature branch on 5792.

```sh
dir=design-principle/changes/neungdong-zoo
npm run ui:visual -- --before http://127.0.0.1:5791/ --after http://127.0.0.1:5792/ --scenario "$dir/scenario.mjs" --out "$dir"
```

[서울시설공단 관람안내 / Zoo visitor guide](https://www.sisul.or.kr/open_content/childrenpark/guidance/animal/guide.jsp) | [음악분수 / Fountain](https://sisul.or.kr/open_content/childrenpark/guidance/fun/water.jsp) | [© OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright)

[공원 안내도와 맹수마을 / Park map and Predator Village](https://www.sisul.or.kr/open_content/childrenpark/guidance/animal/zone_fierce.jsp) | [정문과 연못 / Gate and pond](https://www.sisul.or.kr/open_content/childrenpark/guidance/photo/photo_spot.jsp) | [초식동물마을 / Grazers](https://www.sisul.or.kr/open_content/childrenpark/guidance/animal/zone_grazer.jsp) | [원숭이마을 / Primates](https://www.sisul.or.kr/open_content/childrenpark/guidance/animal/zone_monkey.jsp)

안내도와 현장 사진은 배치와 형태를 잡을 때 참고했습니다. 실제 건물의 치수, 우리 경계, 마릿수와 동물의 움직임은 게임용 추정치입니다. 모델은 `scripts/bake-neungdong.py`에서 생성합니다. 게임은 동물원에 접근할 때 `public/models/neungdong-herd.bin`을 읽습니다.

The park map and on-site photos informed the layout and shapes. Building dimensions, enclosure boundaries, counts and motion are estimates. The game loads `public/models/neungdong-herd.bin` on approach. Run `scripts/bake-neungdong.py` from the repository root to rebuild the original meshes.
