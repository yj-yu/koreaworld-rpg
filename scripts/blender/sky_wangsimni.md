# 왕십리역 / Wangsimni Station

근접 모델은 `wangsimni-station`의 기존 위치와 회전각 0.14라디안을 사용한다. 로컬 좌표의 +X는 동쪽, +Z는 남쪽이고 단위는 미터다. 중심점은 `data/transit/wikidata-seoul-stations.csv`의 Q17184다. 기존 지상부 네 곳 안에 건물 하부를 놓고, `public/rail/s_1_0.json`의 선로가 이어지는 방향과 지하철 12번 출구에서 13번 출구로 이어지는 동서 통로를 열어 뒀다.

The near model uses the existing `wangsimni-station` anchor and 0.14 radian yaw. Local +X points east and +Z south before placement. Units are metres. The reference point is Q17184 in `data/transit/wikidata-seoul-stations.csv`. The lower wings follow the four established ground footprints, keeping both the track alignment in `public/rail/s_1_0.json` and the cross passage between subway exits 12 and 13 open.

## 형태 참고 자료 / Visual references

- [왕십리역 민자역사 전경 / Station plaza, 안우석, 2012-10-20](https://ko.wikipedia.org/wiki/파일:P00241020_124711294_BA69014D-6AB6-42C5-A96E-211BBCF5AA19.JPG). 청록색 유리 탑과 담황색 외벽, 양쪽 높이가 다른 상업동, 회랑과 외부 계단, 푸른 한영 역명, 원형 천장등과 기둥 위치 / Folded green glazing, buff cladding, staggered wings, arcade and exterior stair, blue bilingual name, circular ceiling light and support placement.
- [경의중앙선 승강장 / Platform, 2018-09-14](https://commons.wikimedia.org/wiki/File:Korail-K116-Wangsimni-station-platform-20180914-083716.jpg). 노출된 구조 부재와 길게 이어지는 조명 / Exposed structure and continuous strip lighting.

사진의 형태와 색을 참고해 지오메트리와 텍스처를 직접 만들었다. 영업 시설의 상표와 광고는 생략했다. 한영 역명은 입체물에 붙인 글자 메시다. 조명에는 기존 랜드마크의 야간 발광 처리를 사용한다.

Geometry and textures were authored locally using the photographs as visual references. Commercial signs and advertisements are omitted. The Korean and English station names use static lettering geometry. The existing landmark night cycle controls the emissive materials.

- Esri World Imagery 위성 사진 (2026-12 열람, 저장하지 않음). 북쪽 광장 쪽의 높은 흰 건물과 그 위 흰 입체 트러스와 짙은 녹색 유리 지붕, 동쪽 벽의 세로 창 열 줄, 동쪽과 남쪽을 덮는 옥상 주차장, 광장 쪽 낮은 부속동, 남서쪽 타원형 차량 경사로 / Satellite photograph, viewed only: tall white block on the plaza side at the north under a white space frame and dark green glass, ten vertical window slots on its east wall, an open car deck along the east and south, the lower annex, and the oval car ramp in the south-west.

## 추정 범위 / Estimates

이전의 둥근 중앙 지붕은 위성 사진에 없어 없앴다. 건물 높이 56m는 주변 40.4m 아파트와 사진 속 기울어짐을 견줘 구한 추정이고, 주차장 바닥 17m와 부속동 27m도 추정이다. 실제 높은 건물은 약 7도 더 돌아가 있고 서쪽으로 몇 미터 더 나오지만, 게임 도로를 막지 않도록 역사 축과 기존 지상부에 맞췄다. 서쪽과 북쪽 위층 입면, 창 수, 승강장 지붕, 치수와 야간 점등은 추정이다. 외부 계단과 회랑은 외관 표현용이고 내부는 재현하지 않았다. 문선과 멀리언, 석재 기둥, 빈 상가 간판띠, 루버, 옥상 냉각기도 추정이다.

The former rounded central roof is absent from the satellite photograph and was removed. The 56 m height is an estimate from the lean of the block in that photograph against neighbouring 40.4 m apartments. The 17 m car deck and 27 m annex are estimates too. The real block is turned about 7 degrees further and reaches a few metres further west. Here it follows the station axis and the established footprint so that the game roads stay open. Upper west and north elevations, window counts, platform canopies, sizes and evening lights are estimates. Stairs and arcades are visual only and no interior is modelled. Door hardware, stone piers, blank tenant fascias, louvres and rooftop coolers are estimates.

## 재생성 / Rebuild

Blender 4.3 or the bpy 5.3 module, [Noto Sans CJK Bold](https://github.com/notofonts/noto-cjk) (SIL Open Font License 1.1), npm `gltfpack`.

```sh
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/sky_wangsimni.py
node tests/sky-wangsimni.mjs
node tests/wangsimni-station.mjs
```
