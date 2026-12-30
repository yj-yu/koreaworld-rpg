# 지방 버스 환승 / Regional transfers

Before `87ae418a478da3b142733d1c25e21a8cb30cb964`

After `d2ae32369928d0e14b3865679f013de61a7d0a19`

영덕 금음3리에서 울진 본동까지 한 번 갈아타는 여정이다.
기존 버스 첫 화면과 비교했다. 기존 버전에 없는 화면도 같은 첫 화면을 기준으로 삼았다.
승차 버튼은 좁은 화면에서 상세 경로 위에 놓았다.

The phone harness in `tests/regional-phone.py` loads the Bus app from each revision.
The new screens use the previous bus home as their baseline.
The trip runs from Geumeum 3-ri in Yeongdeok to Bondong in Uljin with one transfer.
The boarding action precedes the detailed itinerary on both devices.

- 한국어 / Korean, 2026-12-27 10:00 KST, `n11717565611` to `n11677616072`
- PC 1280 x 720, touch 390 x 844, `npm run ui:visual`
- 게임의 다른 화면은 비교 범위에서 제외했다. / Other game screens are outside this comparison.

| 화면 / Screen | Before | After | Diff |
| --- | --- | --- | --- |
| bus (pc) | [before](bus/pc-before.png) | [after](bus/pc-after.png) | [diff](bus/pc-diff.png) |
| bus (mobile) | [before](bus/mobile-before.png) | [after](bus/mobile-after.png) | [diff](bus/mobile-diff.png) |
| regions (pc) | [before](regions/pc-before.png) | [after](regions/pc-after.png) | [diff](regions/pc-diff.png) |
| regions (mobile) | [before](regions/mobile-before.png) | [after](regions/mobile-after.png) | [diff](regions/mobile-diff.png) |
| origin (pc) | [before](origin/pc-before.png) | [after](origin/pc-after.png) | [diff](origin/pc-diff.png) |
| origin (mobile) | [before](origin/mobile-before.png) | [after](origin/mobile-after.png) | [diff](origin/mobile-diff.png) |
| board (pc) | [before](board/pc-before.png) | [after](board/pc-after.png) | [diff](board/pc-diff.png) |
| board (mobile) | [before](board/mobile-before.png) | [after](board/mobile-after.png) | [diff](board/mobile-diff.png) |
| interchange (pc) | [before](interchange/pc-before.png) | [after](interchange/pc-after.png) | [diff](interchange/pc-diff.png) |
| interchange (mobile) | [before](interchange/mobile-before.png) | [after](interchange/mobile-after.png) | [diff](interchange/mobile-diff.png) |
| neighbors (pc) | [before](neighbors/pc-before.png) | [after](neighbors/pc-after.png) | [diff](neighbors/pc-diff.png) |
| neighbors (mobile) | [before](neighbors/mobile-before.png) | [after](neighbors/mobile-after.png) | [diff](neighbors/mobile-diff.png) |
| destination (pc) | [before](destination/pc-before.png) | [after](destination/pc-after.png) | [diff](destination/pc-diff.png) |
| destination (mobile) | [before](destination/mobile-before.png) | [after](destination/mobile-after.png) | [diff](destination/mobile-diff.png) |
| plan (pc) | [before](plan/pc-before.png) | [after](plan/pc-after.png) | [diff](plan/pc-diff.png) |
| plan (mobile) | [before](plan/mobile-before.png) | [after](plan/mobile-after.png) | [diff](plan/mobile-diff.png) |
| ride (pc) | [before](ride/pc-before.png) | [after](ride/pc-after.png) | [diff](ride/pc-diff.png) |
| ride (mobile) | [before](ride/mobile-before.png) | [after](ride/mobile-after.png) | [diff](ride/mobile-diff.png) |
| exit (pc) | [before](exit/pc-before.png) | [after](exit/pc-after.png) | [diff](exit/pc-diff.png) |
| exit (mobile) | [before](exit/mobile-before.png) | [after](exit/mobile-after.png) | [diff](exit/mobile-diff.png) |
| transfer (pc) | [before](transfer/pc-before.png) | [after](transfer/pc-after.png) | [diff](transfer/pc-diff.png) |
| transfer (mobile) | [before](transfer/mobile-before.png) | [after](transfer/mobile-after.png) | [diff](transfer/mobile-diff.png) |
| history (pc) | [before](history/pc-before.png) | [after](history/pc-after.png) | [diff](history/pc-diff.png) |
| history (mobile) | [before](history/mobile-before.png) | [after](history/mobile-after.png) | [diff](history/mobile-diff.png) |
