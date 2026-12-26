# 성별과 나이에 맞는 직업 / Occupations that fit sex and age

- 날짜: 2026-12-26
- 등급: 측정
- 주제: [경제학](../topics/economics.md), [사회학](../topics/sociology.md)

## 문제

전국 인구 표본(40만 명)에서는 일하는 여성의 7.4%가 지게차 같은 장치와 기계를 다루었다(통계 2.2%). 돌봄, 음식점, 미용 같은 서비스직은 12.9%뿐이었다(18.6%). 남성은 전화 상담원, 비서, 사무 보조원이 많아 사무직이 20.7%였다(15.0%).

## 자료

- 직업 대분류의 남녀 비율: `public/data/npc/ko-personas-tables.json`의 `kscoNat`.
- [2025년 상반기 지역별고용조사](https://mods.go.kr/boardDownload.es?bid=211&list_no=439006&seq=3): 성별, 나이별 직업 중분류 상위 표.
- [경제활동인구조사, 2025년 11월](https://mods.go.kr/boardDownload.es?bid=210&list_no=442326&seq=9): 직업별 취업자(전체).

## 결과

| 아홉 직업의 비율 차이를 모두 더한 값 (%p) | 전 | 후 |
|---|---:|---:|
| 남성 | 19.7 | 8.2 |
| 여성 | 21.5 | 7.0 |

| 중분류 (%) | 후 | 조사 |
|---|---:|---:|
| 여성 조리와 음식 | 9.4 | 8.9 |
| 여성 돌봄과 보건 | 5.9 | 5.7 |
| 여성 매장 판매 | 6.7 | 6.9 |
| 남성 조리와 음식 | 4.0 | 3.8 |
| 남성 매장 판매 | 4.3 | 4.3 |
| 15~29세 조리와 음식 | 11.6 | 12.2 |
| 50대 조리와 음식 | 6.6 | 6.1 |

전체로는 서비스직이 7.8%에서 11.4%로(조사 12.5%), 단순노무가 15.1%에서 14.0%로(13.9%), 사무직이 20.0%에서 17.8%로(18.2%) 갔다.

## 어떻게 넣었나

`swapJobs`, `JOB_SWAP`, `NEW_JOBS`(public/npc/population-clock.js)가 타일을 읽을 때 여성은 장치조작과 기능원, 남성은 사무 보조와 경비원의 일부를 모자란 일로 옮긴다. 서비스직이 늘어 주말 근무도 늘어나므로 `scripts/bake-work-hours.mjs`의 `WEEKEND_FIT`으로 토요일 근무 18%를 지켰다.

## 한계

- 일터의 자리는 그대로다. 표본의 일터에는 업종이 없어서 음식점이 실제 음식점 건물에 있지는 않다.
- 나이별로 옮긴 몫과 직업 이름의 무게는 추정이다.
- 중분류는 직업 이름으로 묶은 것이라 조사의 분류와 조금 다를 수 있다.
- 관리자는 2.4%로 조사(1.4%)보다 많다.

## 재현

`node tests/population-stream.mjs`

## English

In the national sample 7.4% of working women drove machines (statistics 2.2%) and only 12.9% had service jobs (18.6%), while men held too many clerical jobs. When a tile is read, part of the women in machine and craft jobs and part of the men in clerical support and guarding now work in kitchens, care, shops, hair salons, driving and repair. The summed gap over the nine major occupations falls from 19.7 to 8.2 points for men and from 21.5 to 7.0 for women. Middle groups agree with the regional employment survey too: women in food service 9.4% (8.9), care 5.9% (5.7), shop sales 6.7% (6.9). Workplaces stay where they were because the sample has no industry for them, and the split by age is an estimate.
