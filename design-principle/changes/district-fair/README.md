# 우리 동네 축제단 / Neighbourhood festival crew

기준은 main 9e8167352ce3d3b7d07670dd6b9f04d1e91984a4입니다. 이 자료까지 포함하는 제출 커밋은 PR 본문을 참고하세요.
대전 유성구의 모든 연도 기록을 한국어 달력에서 열고, 같은 월을 선택했습니다. PC는 1280x720 마우스, 모바일은 390x844 터치입니다.
기존 월별 표 아래에 진입 버튼이 추가됩니다. 새 화면은 이전 버전에 없어 기존 달력을 비교 기준으로 사용했습니다.
공연과 축제의 기록 일수는 기존 자료를 사용합니다. 초청장, 공연 내용, 요리, 행렬, 교대와 체험은 창작입니다.

|화면 / View|검토 내용 / What to check|
|---|---|
|calendar, studio, road, route, map|달력에서 초청지를 비교하고 행사장을 선택합니다. Select a month, compare invitations and choose a tent.|
|stage, kitchen, parade|공연 준비, 손님 응대, 등불 행렬에서 안내와 다음 동작을 확인합니다. Follow the cue sheet, serve guests and guide a procession.|
|stamp, crew, poster, album|행사장을 닫고 이어서 교대를 배정합니다. Resume between venues and keep the completed poster.|
|backstage, garden, craft, vessel|추리극, 텃밭, 도자기를 완성해도 본편 별은 유지됩니다. Play the theatre mystery, tend the garden and deliver a pot without changing the fair score.|

Before uses the main commit above. The PR names the exact head containing this evidence.
Both runs use the same Korean calendar in Yuseong, Daejeon, with all years selected, at 1280x720 mouse and 390x844 touch.
The launcher appears below the monthly chart. The calendar is the closest previous screen for the new activity.
The existing start-day counts drive fictional invitations. No live performance, traffic or weather is implied.

Run design-principle/district-fair.mjs against static public roots with npm run ui:visual.
The scenario uses live controls, a fresh local save and the hint paths for a consistent walkthrough. It excludes 3D rendering.
Long forms scroll inside the dialog. Images show the top of each form and do not include every scroll position.
