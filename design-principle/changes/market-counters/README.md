# 시장에 도착한 다음 / After arriving at a market

Before `274fee1c301c6a51fe0f67ad61d84e99215131c1`

After `4c449caec71d07453bf0f938cb52e96123ccc40c`

## 직접 해 보기

휴대폰의 액티비티에서 목적지를 고른다. 도착하면 모바일에서 손을 누르거나 PC에서 F를 누른다. 시장 13곳의 목적지 18개에서 선택한 장소의 행동을 먼저 찾는다.

- 가락시장에서는 귤을 사거나 저녁 8시에 경매장으로 간다. 낙찰가를 예상하고 첫 결과를 보고 다음 물건에도 무료로 도전할 수 있다.
- 노량진에서 생선을 사면 2층으로 올라갈 수 있다. 앉았다가 음식이 나오기 전에 일어나면 생선과 상차림비가 남는다. 다시 앉아 음식이 나오면 한 번만 상차림비를 낸다.
- 간절곶에서 소원을 골라 엽서를 부친다. 나중에 우체통에서 지난번에 쓴 소원을 확인한다. 강릉 단오장에서는 그네부터 탄다.

## Try it

Choose a destination in Activities. On arrival tap the hand or press F. Each of the 18 destinations at 13 markets remembers the selected place.

- Buy fruit at Garak or guess a winning bid at the auction hall at 20:00. Use the result to try the next lot for free.
- At Noryangjin, buy fish and go upstairs. Leave before service to keep the fish and table fee. Come back and stay for the meal to pay the fee once.
- At Ganjeolgot, write a wish and post the card. Check which wish came back on a later visit. Try the swing on arrival at Gangneung Danoje.

## 비교 조건 / How to read the captures

같은 언어, 입력 방식과 게임 시간으로 비교했다. PC는 1280 x 720, 모바일은 390 x 844다. `npm run ui:visual`에서 실제 전화 앱과 장소 등록, 근접 판정, 키와 터치 입력, 거래 카드를 불러왔다. 단색 배경과 고정 시계로 화면을 분리했다. 실기기 속도나 현지 영업시간은 측정하지 않았다.

The browser ran the phone, place registration, proximity scan, controls and transaction cards against a plain backdrop with a controlled clock. The two sides used the same language, input and in-game time. Captures are 1280 x 720 for keyboard and 390 x 844 for touch. These are interaction checks. They do not measure device speed or real opening hours.

이전 위치로 이동하면 때로는 준비 중 문구만 보이거나 아무것도 뜨지 않았다. 경매 선택지, 구매 후 행동과 엽서 도착 비교에서는 이전 버전도 해당 매대와 우체통까지 옮겨서 찍었다. 노량진은 10만 원에서 광어 구입 후 4만 4천 원, 식사 전 일어났을 때도 4만 4천 원, 상차림을 받은 뒤 3만 9천 원이었다.

The old pin sometimes left only a loading prompt or an empty view. For the later comparisons the baseline visits the same counter or mailbox explicitly. The Noryangjin run started at 100,000 won. Buying flatfish left 44,000. Leaving before service still left 44,000. After service the balance was 39,000.

각 폴더의 같은 기기에서 before, after, diff를 비교한다. `market-list`는 휴대폰, `choices`와 `another-lot`은 연이은 경매, `live`와 `stairs`는 활어 구입 전후, `wish`와 `letter`는 엽서를 부치기 전과 도착 후다.

Compare before, after and diff for each device. Start with `market-list` for the phone, `choices` and `another-lot` for successive bids, `live` and `stairs` for fish, `wish` and `letter` for the postcard.

검토 기준은 `fd51275ba5e0cc984b83d727e8cc4189fab1579b`이다. 캡처 뒤 추가된 변경과 비교에 쓰인 경로 317개를 대조했다. 이 중 바뀐 파일은 영어 사전뿐이며, 순천 풍덕리 관련 네 문구는 이 화면에서 쓰지 않는다. 장난감점의 영업시간 화면에 직전 뽑기 결과가 잠시 보일 수 있다.

Review baseline `fd51275ba5e0cc984b83d727e8cc4189fab1579b`. Of 317 paths checked against the capture, only the dictionary changed. The four additional strings belong to Phungdok-ri and none occur in the reviewed views. The previous capsule result can still be fading out above the toy shop hours.
