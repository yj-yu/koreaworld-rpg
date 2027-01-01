# 되감기 탐정 / Rewind detective

| 구분 / Revision | Commit |
| --- | --- |
| Before | `b755d7fc2d7c43a77a19dbb159e4c01996a935d1` |
| After | `774b127a9317a05414773d61f7037853eb678eef` |

## 한국어

`design-principle/rewind-detective.mjs`에서 같은 궁동의 시민 다섯 명과 고정 일과로 퀘스트 창의 놀이 탭을 엽니다. PC 영어(1280×720), 터치 한국어(390×844 및 844×390), 좁은 터치 영어(320×670)를 비교했습니다. 같은 브라우저에서 전후 모두 배경을 고정하고 실제 퀘스트 모듈을 불러왔습니다. 3D 장면은 별도 실행 검사에서 확인합니다.

놀이 탭에 수사 수첩을 여는 카드가 생겼습니다. 변경 전에는 수첩이 없으므로 새 화면들의 비교 기준은 기존 놀이 탭입니다. 새벽의 보온병 사건에서 증언을 모으고 추리표와 가능한 동선을 확인합니다. 보고 뒤에는 반대신문, 시계 보정, 단서 수거와 경로 복기를 시험합니다. 시간과 거리는 게임용이며 실제 사람의 이동 기록을 수집하지 않습니다. 수사 코드 내보내기와 손님 칸 복원도 비교합니다.

## English

Run `design-principle/rewind-detective.mjs` with the same five residents and fixed routines in Gung-dong. Compare English desktop (1280×720), Korean touch (390×844 and 844×390) and narrow English touch (320×670). Both sides use the real quest module over the same matte. The boot and UI checks cover the 3D scene separately.

The Play tab gains a casebook card. For views without an earlier counterpart the baseline is the existing Play tab. Follow the morning flask case from interviews, notes and timeline through the report. Cross-examine testimony, correct the clocks, gather evidence on a timed detour and review the walk. These are fictional reconstructions, with no record of real journeys. The final views show export and restore into a separate guest slot.

| 장면 / View | Desktop | Touch | Narrow | Landscape |
| --- | --- | --- | --- | --- |
| entry | [pc](entry/pc-after.png) | [mobile](entry/mobile-after.png) | [small](entry/small-after.png) | [landscape](entry/landscape-after.png) |
| files | [pc](files/pc-after.png) | [mobile](files/mobile-after.png) | [small](files/small-after.png) | [landscape](files/landscape-after.png) |
| rewind | [pc](rewind/pc-after.png) | [mobile](rewind/mobile-after.png) | [small](rewind/small-after.png) | [landscape](rewind/landscape-after.png) |
| evidence | [pc](evidence/pc-after.png) | [mobile](evidence/mobile-after.png) | [small](evidence/small-after.png) | [landscape](evidence/landscape-after.png) |
| notes | [pc](notes/pc-after.png) | [mobile](notes/mobile-after.png) | [small](notes/small-after.png) | [landscape](notes/landscape-after.png) |
| conflict | [pc](conflict/pc-after.png) | [mobile](conflict/mobile-after.png) | [small](conflict/small-after.png) | [landscape](conflict/landscape-after.png) |
| theory | [pc](theory/pc-after.png) | [mobile](theory/mobile-after.png) | [small](theory/small-after.png) | [landscape](theory/landscape-after.png) |
| report | [pc](report/pc-after.png) | [mobile](report/mobile-after.png) | [small](report/small-after.png) | [landscape](report/landscape-after.png) |
| solution | [pc](solution/pc-after.png) | [mobile](solution/mobile-after.png) | [small](solution/small-after.png) | [landscape](solution/landscape-after.png) |
| hearing | [pc](hearing/pc-after.png) | [mobile](hearing/mobile-after.png) | [small](hearing/small-after.png) | [landscape](hearing/landscape-after.png) |
| objection | [pc](objection/pc-after.png) | [mobile](objection/mobile-after.png) | [small](objection/small-after.png) | [landscape](objection/landscape-after.png) |
| ruling | [pc](ruling/pc-after.png) | [mobile](ruling/mobile-after.png) | [small](ruling/small-after.png) | [landscape](ruling/landscape-after.png) |
| review | [pc](review/pc-after.png) | [mobile](review/mobile-after.png) | [small](review/small-after.png) | [landscape](review/landscape-after.png) |
| clocks | [pc](clocks/pc-after.png) | [mobile](clocks/mobile-after.png) | [small](clocks/small-after.png) | [landscape](clocks/landscape-after.png) |
| discrepancy | [pc](discrepancy/pc-after.png) | [mobile](discrepancy/mobile-after.png) | [small](discrepancy/small-after.png) | [landscape](discrepancy/landscape-after.png) |
| aligned | [pc](aligned/pc-after.png) | [mobile](aligned/mobile-after.png) | [small](aligned/small-after.png) | [landscape](aligned/landscape-after.png) |
| sweep | [pc](sweep/pc-after.png) | [mobile](sweep/mobile-after.png) | [small](sweep/small-after.png) | [landscape](sweep/landscape-after.png) |
| pickup | [pc](pickup/pc-after.png) | [mobile](pickup/mobile-after.png) | [small](pickup/small-after.png) | [landscape](pickup/landscape-after.png) |
| delivery | [pc](delivery/pc-after.png) | [mobile](delivery/mobile-after.png) | [small](delivery/small-after.png) | [landscape](delivery/landscape-after.png) |
| route | [pc](route/pc-after.png) | [mobile](route/mobile-after.png) | [small](route/small-after.png) | [landscape](route/landscape-after.png) |
| finish | [pc](finish/pc-after.png) | [mobile](finish/mobile-after.png) | [small](finish/small-after.png) | [landscape](finish/landscape-after.png) |
| debrief | [pc](debrief/pc-after.png) | [mobile](debrief/mobile-after.png) | [small](debrief/small-after.png) | [landscape](debrief/landscape-after.png) |
| export | [pc](export/pc-after.png) | [mobile](export/mobile-after.png) | [small](export/small-after.png) | [landscape](export/landscape-after.png) |
| import | [pc](import/pc-after.png) | [mobile](import/mobile-after.png) | [small](import/small-after.png) | [landscape](import/landscape-after.png) |

