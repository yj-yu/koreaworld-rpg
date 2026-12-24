# 직업에 맞는 옷차림 / Workwear by job

- 날짜: 2026-12-24
- 등급: 측정 (어느 직업이 언제 작업복을 입는지는 모두 추정)
- 주제: [경제학](../topics/economics.md), [행위자 기반 모형](../topics/agent-based-modeling.md)

## 문제

전국 인구 표본에서 온 거리 시민은 직장이 있으면 모두 '사무' 외형이었다. 30~64세 남자는 용접공도 지게차 기사도 택배원도 양복 차림이었다. 짓고, 고치고, 나르고, 조작하는 직업은 표본의 일하는 30~64세 남자 87,996명 가운데 34.7%다.

## 무엇을 고쳤나

| 작업복을 입은 30~64세 남자 취업자 (%) | 전 | 후 |
|---|---:|---:|
| 일터에서 점심 먹으러 나온 길 | 0 | 17.5 |
| 출퇴근길 | 0 | 5.3 |
| 볼일을 볼 때 | 0 | 0 |

현장 직업의 절반이 점심 길에, 15%가 출퇴근길에 입는다. 많은 사람이 일터에서 갈아입으므로 출퇴근길은 적게 잡았다. 근거 통계는 찾지 못한 추정이다. 버스, 택시, 승용차 기사와 식당 일은 뺐다.

브라우저(가산동, 평일 낮 12시 24분)에서 지게차 운전원과 건물 경비원이 작업복으로 나오는 것을 보았다. 시작 자리에서는 밤 11시에 저녁조가 퇴근하는 것도 확인했다. 새벽 5시에는 표본에서 온 사람이 없다.

## 남은 것

- 작업복 모델은 남자 하나뿐이다. 여자, 30세 아래, 65세 위의 현장 직업은 예전 외형 그대로다.
- 경비원과 용접공이 같은 옷을 입는다.
- 새벽 4~5시에 나서는 청소원과 첫차 기사가 없다.

## 재현

`node tests/population-stream.mjs`

## English

Every employed person from the national sample wore office clothes, so welders and couriers walked in suits. People in building, repair, transport and machine jobs (34.7% of employed men aged 30 to 64) now wear workwear on half of lunch walks and 15% of commutes, never on errands. Both shares are estimates. Seen in the browser in Gasan-dong. Only a male adult model exists, so women and other ages are unchanged.
