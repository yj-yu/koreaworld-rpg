# 농부에게 철이 생겼다 / Farmers got a season

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [경제학](../topics/economics.md), [사회학](../topics/sociology.md), [한국학](../topics/korean-studies.md)

## 문제

[농부를 넣은 뒤에도](2026-12-26-farmers.md) 농부의 하루는 회사원과 같았다. 1월에도 7월에도 아침 7~8시에 나가 하루 9.1시간 일하고, 토요일과 일요일에는 쉬었다.

## 자료

- [한국농촌경제연구원 농촌 주민 조사](https://repository.krei.re.kr/bitstream/2018.oak/30883/1/D_R997-1.pdf): 농사짓는 응답자 385명의 하루 농사일은 농번기 6.7시간, 농한기 3.2시간.
- [2023년 여성농업인 실태조사](https://www.mafra.go.kr/bbs/woman/428/584177/download.do) 표 3-11: 농번기와 농한기에 여성 6.2와 2.9시간, 남성 7.2와 3.6시간. 서로 다른 두 조사가 같은 크기를 말한다.
- [고용동향의 설명](https://vwserver.kif.re.kr/html/KM/132895483021539345_ssec2201.hwp.files/Sections1.html): 농번기는 4~10월, 농한기는 11~3월.

## 결과

| 농부의 하루 농사일 (시간) | 전 | 후 | 조사 |
|---|---:|---:|---:|
| 4~10월 | 9.1 | 6.8 | 6.7 |
| 11~3월 | 9.1 | 3.1 | 3.2 |

평일 한낮(12시 30분)에 일터에 있는 농부는 59%에서 0%(집에서 점심)가 되고, 1월 오후 4시 30분은 84%에서 0%, 5월 아침 7시는 17%에서 73%가 된다. 한 주에 엿새 일하고 하루 쉰다. 농사짓는 부부는 같은 날 쉰다. 어느 토요일에 일하는 취업자는 전과 같이 18.0%다.

## 어떻게 넣었나

`farmer`, `farmDay`(public/npc/population-clock.js). 쓰이지 않던 부호(역할 2에 저녁조)를 농부에게 주고 `scripts/bake-work-hours.mjs`가 적는다. 계절은 게임의 날짜로 정한다.

## 한계

- 나가고 돌아오는 시각, 한 주에 하루 쉬는 것, 6~8월 한낮을 피하는 시간은 추정이다.
- 축산 농가와 시설 재배도 같은 철을 따른다. 실제로는 겨울에도 일이 많다.
- 4월 1일과 11월 1일에 하루아침에 바뀐다. 월별 농사 시간은 찾지 못했다.
- 남녀의 차이(1시간)는 넣지 않았다. 밭에서 일하는 동안에는 거리에 보이지 않는다.

## 재현

`node scripts/bake-work-hours.mjs --check && node tests/population-stream.mjs`

## English

After farmers were added they still kept office days: out at 7 or 8, 9.1 hours of work, weekends off, in January as in July. Two separate surveys agree on the size of a farm day: 6.7 hours in the busy season and 3.2 in the off season (rural residents, 385 people who farm), and 6.2 and 2.9 for women, 7.2 and 3.6 for men (2023 women farmers survey). Farmers now work 6.8 hours from April to October and 3.1 from November to March, eat lunch at home, avoid the midday heat in summer and rest one day a week, couples on the same day. The share of all workers at work on a Saturday stays at 18.0%. Clock times, the weekly day off and the summer break are estimates, livestock and greenhouse farms follow the same season although they are busy in winter too, and the season changes overnight because no monthly figures were found.
