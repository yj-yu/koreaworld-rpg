# 롯데아울렛 청주점 / Lotte Outlet Cheongju

[게임 지형 위 낮과 밤 40쌍 / Forty paired views on the game terrain](cheongju-biha-outlet.jpg)

![위 여덟 쌍이 초안, 아래 여덟 쌍이 같은 시점에서 본 수정본 / Eight pairs before and after the changes](cheongju-biha-outlet-review.jpg)

## 위치와 형태 / Site and form

[서청주점 안내](https://company.lottemart.com/shop/shop_search.asp?schWord=%EC%84%9C%EC%B2%AD%EC%A3%BC%EC%A0%90)의 2순환로 1004를 기준으로 [개점 당시 외관과 층별 구성](https://www.inews365.com/news/article.html?no=257654), [개점 보도](https://www.inews365.com/news/article.html?no=258716), [2022년 매장 개편](https://www.inews365.com/news/article.html?no=729592)을 대조했다. 1층 마트와 1~3층 상점 위로 4~5층 상영관이 솟는다. 남동 모서리의 밝은 상자와 그 아래 빈틈, 계단 옆의 세로창, 남쪽 황토색 기둥 세 곳에 주목했다. 포스터 두 종은 직접 그린 커튼과 일몰이다. 상표, 영화 포스터와 실내 매장은 재현하지 않았다.

The long east wall, recessed loading side and corners follow [OpenStreetMap contributors, way 469010187](https://www.openstreetmap.org/way/469010187) (ODbL). The block is about 90 by 147 m. The [aerial view](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) informed the two roof pitches, paired rows of plant, the glazed roof, the half blue cap on the rotunda and the stepped outline of the cinema. The published opening photo informed the position and proportions of the ochre piers, the glazing and the rooftop box. The 35.3 m peak above the centre, floor heights, surface finishes, individual fixtures, pitch dimensions, planting and night lighting are estimates. This is an exterior model. None of the reference images are shipped as textures.

## 화면을 보고 고친 곳 / Review and changes

1. 초안의 평평한 북쪽 옥상이 영화관과 구분되지 않았다. 두 면의 40 × 20 m 풋살장에 각각 골대와 그물, 중앙 원, 페널티 구역과 경기장 선을 만들었다. 서쪽 네 출입구는 비우고 두 코트 사이에는 울타리를 세웠다. 그 옆에 송풍기 열두 개를 두고 채광창은 두 방향으로 기울였다.
2. The first night pass left the goals and door approaches almost black. Pale frames and dimmer netting now catch the field light. Each pitch has six pools of light. The east entrance projects farther over the pavement than the two flanking doors, so its warm patch moves outward. The glass drum has a separate blue band, with warmer light below its canopy. The images use the web loader and a local terrain sample with surrounding scenery hidden.
3. 남북의 고저차 때문에 평평한 보도는 한쪽 끝에서 땅에 묻힌다. 보이는 보도와 발이 닿는 면에 같은 경사를 적용했다. 약 0.5 m 간격으로 25,448곳을 대조한 결과 지형보다 2.2~11.7 cm 높고 차도에 놓인 지점은 없었다. 일반 건물은 중심의 한 채만 교체한다.

## 다시 확인하기 / Verification

Run `node scripts/gen-cheongju-biha-outlet.mjs` and `node tests/cheongju-biha-outlet.mjs`. The tests check both render distances, unloading and returning, six fans with two rotors each, the four gates through the fence, four goals, both playing surfaces, the ridge and corner heights, the space below the east shelter and the sloped approaches. The near model has 17,964 triangles in one draw. Its 18 distant boxes add at most 216 triangles.

두 명령으로 모델을 다시 만들고 실제 로더의 근거리와 원거리 전환, 재방문, 야간 발광과 차도 경계를 점검한다. 낮과 밤의 조명은 현장 실측값이 아니다.
