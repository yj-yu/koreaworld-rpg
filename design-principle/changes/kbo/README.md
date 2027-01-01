# 야구장 관람과 선수 참여 / Watching and playing at a ballpark

관람석에서 경기를 보는 동안 점수와 아웃 수를 확인하고 한 자리만 맡아 직접 투구하거나 타격한다. 관람을 끝내면 입장 때의 보행 위치로 돌아온다. 잠실의 같은 그라운드 위치에서 입장 전후를 비교했다. 고척에서는 기존 실내 입장과 퇴장도 확인했다.

Watch from a seat, keep track of the score and outs, or take one spot to pitch or swing. Leaving the view restores the walking position. The full game captures use the same field position at Jamsil. The existing indoor entrance and exit were checked at Gocheok.

| 화면 / Screen | 이전 / Before | 이후 / After |
| --- | --- | --- |
| PC | [잠실 / Jamsil](pc-before.png) | [잠실 / Jamsil](pc-after.png) |
| Mobile | [잠실 / Jamsil](mobile-before.png) | [잠실 / Jamsil](mobile-after.png) |

## 조작부 / Controls

`npm run ui:visual`과 [비교 장면](../../kbo.mjs)으로 새 조작부만 분리했다. 기본 브랜치에는 이 조작부가 없어 배경만 보인다. 동작과 판정은 [경기 안내](../../../docs/KBO.md)에 정리했다.

The [visual scenario](../../kbo.mjs) for `npm run ui:visual` isolates the new controls. The base branch has no corresponding controls, so the baseline is a blank matte. See the [game guide](../../../docs/KBO.md) for the rules and interaction checks.

| 화면 / Screen | 기기 / Device | 이전 / Before | 이후 / After | 차이 / Diff |
| --- | --- | --- | --- | --- |
| 입장 / Entry | PC | [Before](entry/pc-before.png) | [After](entry/pc-after.png) | [Diff](entry/pc-diff.png) |
| 입장 / Entry | 세로 / Portrait | [Before](entry/mobile-before.png) | [After](entry/mobile-after.png) | [Diff](entry/mobile-diff.png) |
| 입장 / Entry | 가로 / Landscape | [Before](entry/landscape-before.png) | [After](entry/landscape-after.png) | [Diff](entry/landscape-diff.png) |
| 관람 / Seat | PC | [Before](seat/pc-before.png) | [After](seat/pc-after.png) | [Diff](seat/pc-diff.png) |
| 관람 / Seat | 세로 / Portrait | [Before](seat/mobile-before.png) | [After](seat/mobile-after.png) | [Diff](seat/mobile-diff.png) |
| 관람 / Seat | 가로 / Landscape | [Before](seat/landscape-before.png) | [After](seat/landscape-after.png) | [Diff](seat/landscape-diff.png) |
| 참여 / Lineup | PC | [Before](lineup/pc-before.png) | [After](lineup/pc-after.png) | [Diff](lineup/pc-diff.png) |
| 참여 / Lineup | 세로 / Portrait | [Before](lineup/mobile-before.png) | [After](lineup/mobile-after.png) | [Diff](lineup/mobile-diff.png) |
| 참여 / Lineup | 가로 / Landscape | [Before](lineup/landscape-before.png) | [After](lineup/landscape-after.png) | [Diff](lineup/landscape-diff.png) |
| 투구 / Pitcher | PC | [Before](pitcher/pc-before.png) | [After](pitcher/pc-after.png) | [Diff](pitcher/pc-diff.png) |
| 투구 / Pitcher | 세로 / Portrait | [Before](pitcher/mobile-before.png) | [After](pitcher/mobile-after.png) | [Diff](pitcher/mobile-diff.png) |
| 투구 / Pitcher | 가로 / Landscape | [Before](pitcher/landscape-before.png) | [After](pitcher/landscape-after.png) | [Diff](pitcher/landscape-diff.png) |
| 타격 / Batter | PC | [Before](batter/pc-before.png) | [After](batter/pc-after.png) | [Diff](batter/pc-diff.png) |
| 타격 / Batter | 세로 / Portrait | [Before](batter/mobile-before.png) | [After](batter/mobile-after.png) | [Diff](batter/mobile-diff.png) |
| 타격 / Batter | 가로 / Landscape | [Before](batter/landscape-before.png) | [After](batter/landscape-after.png) | [Diff](batter/landscape-diff.png) |
| 경기 기록 / Box score | PC | [Before](book/pc-before.png) | [After](book/pc-after.png) | [Diff](book/pc-diff.png) |
| 경기 기록 / Box score | 세로 / Portrait | [Before](book/mobile-before.png) | [After](book/mobile-after.png) | [Diff](book/mobile-diff.png) |
| 경기 기록 / Box score | 가로 / Landscape | [Before](book/landscape-before.png) | [After](book/landscape-after.png) | [Diff](book/landscape-diff.png) |

실제 게임 화면은 한국어 PC 1366 x 768과 모바일 터치 390 x 844에서 확인했다. 관람석에서 확대하고 원래 배율로 돌아온 뒤 투구와 타격을 확인했다. [9회말 끝내기 기록](box-final.png)은 모바일에서 경기를 빠르게 진행해 촬영했다.

The live Korean views use a 1366 x 768 desktop and a 390 x 844 touch viewport. The checks cover zooming from the same seat, resetting zoom, pitching and swinging. The [final scorebook](box-final.png) is from an accelerated mobile game ending in a walk-off in the bottom of the ninth.
