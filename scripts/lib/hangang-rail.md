# 한강철교 / Hangang Railway Bridge

## 자료와 모형

[여의도 쪽 사진][river]과 [열차 사진][train]에서 노들섬에 가까운 단선 두 개의 수평 상현재와 뒤쪽 복선 두 개의 높은 트러스를 구분할 수 있다. [수면 사진][water]과 [교각 사진][arch]을 바탕으로 가운데 복선교 아래에 아치와 두 개의 기초을 두었다. [위성 사진][air]과 [지도][plan]는 북쪽 짧은 거더 구간과 단선 두 개가 좁아지는 방향을 파악하는 데 썼다. 원본 이미지는 게임에 포함하지 않는다.

게임의 남쪽 기준점부터 북쪽으로 잰 거리를 쓴다. 기존 여섯 선로와 양안 진입 경사를 유지하고, 차도와의 간격을 확보하기 위해 145m에서 625m까지 60m 간격, 625m에서 1025m까지 20m 간격으로 교각을 놓는다. 북단에서 간격이 좁아지는 두 선로는 받침을 공유한다. 이 위치와 색, 교각 치수, 9m와 14m의 상현재 높이는 게임용 추정이다. 차량 공간은 선로 중앙에서 좌우 1.6m, 레일 정점에서 위로 6m를 가정해 검사한다.

## References and geometry

The [Yeouido view][river] and [passing train][train] show two straight single-track trusses on the Nodeul side and two taller, variable-depth double-track trusses behind them. The [water-level view][water] and [pier photograph][arch] show the paired feet and open arch under the middle double track. The [satellite view][air] and [mapped outlines][plan] show the shorter northern spans and the converging tracks. The game ships no source photos.

Station distances run north from the game's southern reference point. The supporting rows follow the existing six tracks at 60 m intervals between stations 145 and 625, then 20 m intervals up to 1025. This leaves the bank roads clear and preserves the existing approach grades. The two converging decks share supports at the north end. Stations, colours, pier shapes and 9 m and 14 m chord heights are estimates. The test sweeps an assumed envelope extending 1.6 m either side of the centreline and 6 m above the rail head.

지도 / Map © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.

## 다시 만들기 / Rebuild

```sh
node scripts/build-han-bridges.mjs
node tests/hangang-rail-grade.mjs
node tests/han-rail-continuity.mjs
```

[river]: https://commons.wikimedia.org/wiki/File:Cityscape_of_Yeouido_skyscrapers_and_Hangang_Railway_Bridge_20240501113854.jpg
[train]: https://commons.wikimedia.org/wiki/File:Hangang_Bus_KTX_Sancheon_20250918_(01).jpg
[water]: https://commons.wikimedia.org/wiki/File:Four_bridges_(3538578756).jpg
[arch]: https://commons.wikimedia.org/wiki/File:서울_한강철도교_교각2_(촬영년도_2015년).jpg
[air]: https://commons.wikimedia.org/wiki/File:아리랑_3A호가_촬영한_대한민국_서울_한강철교_(821).jpg
[plan]: https://www.openstreetmap.org/way/880050987
