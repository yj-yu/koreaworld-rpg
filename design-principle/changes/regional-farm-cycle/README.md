# 산지 장터 농장 / Regional farm

- Before `1ea5dc2da10802995a596be8cb022f89a9113c1c`
- After `d13645c32d401c764e3d8a2cfab95820cfd80e3f`

전체 게임 빌드와 별개로 장터 모듈만 격리해 비교했습니다. 축사와 밭은 양쪽 모두 170px 내렸습니다.

This checks the isolated market modules, not full game builds. Both barn and field views scroll 170px.

횡성 집하장, 2026년 11월 11일 오전 10시 KST, 새 운전자 기록을 사용했습니다. PC 1280×720, 터치 390×844에서 같은 폭의 장터 패널을 한국어와 영어로 비교했습니다. 집하장에는 농장 열기 단추가 추가됩니다. 축사 화면에는 사료와 작업 단계가, 옥수수밭에는 농기계 임대가 나타납니다. 임대와 수확을 마치면 창고에 네 상자가 쌓입니다. 출하 단추를 보이도록 양쪽 화면을 330px 아래로 내렸습니다. 기존 버전에 농장이 없어 같은 품목의 기본 출하 화면을 비교 대상으로 사용했습니다.

The paired isolated panels use the rural panel at Hoengseong with a fresh driver save and a fixed 10:00 KST clock on 11 November 2026. PC uses 1280×720 and touch uses 390×844. The isolated panel uses each revision's English dictionary. The depot gains an entry button. The barn shows feed and work progress. The field offers machinery hire. The last view shows four crates after a mechanized corn harvest, with both panels scrolled 330px to expose dispatch. Before shows the corresponding original commodity screen because it has no farm.

각 폴더의 before, after, diff PNG를 비교하세요. 아래 수치는 전체 화면의 변경 픽셀 비율입니다.

Each folder contains before, after and diff PNGs. Percentages are changed viewport pixels from `npm run ui:visual`.

| View | PC | Touch |
| --- | ---: | ---: |
| [depot-ko](depot-ko/) | 7.70% | 28.36% |
| [barn-ko](barn-ko/) | 9.54% | 34.07% |
| [field-ko](field-ko/) | 10.40% | 39.21% |
| [storage-ko](storage-ko/) | 13.99% | 46.87% |
| [depot-en](depot-en/) | 7.89% | 28.45% |
| [barn-en](barn-en/) | 10.27% | 32.89% |
| [field-en](field-en/) | 8.81% | 39.89% |
| [storage-en](storage-en/) | 14.98% | 46.09% |
