# 강한 바람 안내 / Strong wind messages

강풍 전환 알림에서 바람길이라는 말을 지우고 첫 접속의 키 안내를 실제 기능에 맞춥니다. 바람의 방향과 세기, 비와 눈, 실제 날씨 기능은 그대로입니다. 휴대전화의 첫 안내에는 원래 이 표현이 없어 키 안내 비교는 데스크톱만 포함합니다.

The game no longer draws streaks during strong winds. This change removes the obsolete reference to wind corridors in the notification and the desktop shortcut hint. The mobile welcome message did not mention them. Wind direction, wind speed, live weather and precipitation are unchanged.

## 비교 조건 / Conditions

- Before `332af6b4d1934f427257b5109ac308e92ae09ce3`
- After `572f4d0ec5b6ad370d217c80f9649f19f78dc41a`
- Chromium with software WebGL, CSS scale 1, Korean and English, Asia/Seoul. The default Seoul spawn, offline data, winter at noon, snow followed by the wind action, then the first visit hint on desktop. Both builds use the same local server configuration. As in `design-principle/clock-news.mjs`, 3D drawing is skipped behind the masked background.
- 같은 시작 위치와 시각, 글꼴 크기, 화면 크기에서 변경 전후를 비교합니다. 강풍 알림을 띄우고 데스크톱에서는 처음 보이는 키 안내도 확인합니다. 안내문을 제외한 배경은 공통 검토 도구가 가립니다.
- PC에서는 N 키를 누르고 휴대전화에서는 같은 날씨 전환 함수를 호출했습니다. 첫 안내는 실제 배포 데이터의 같은 문구를 알림 함수로 표시했습니다. 긴 영문 안내는 N 키 설명이 있는 구간을 비교했습니다.
- Press N on desktop and exercise the same weather action on touch devices. The welcome test passes the shipped hint to the game’s toast function. The long English hint appears in parts. Compare the part containing N. The English pairs disable NPC spawning and use the full message setting. The replay holds the notification timer during capture so the message cannot disappear on a slow machine.
- Use `npm run ui:visual -- --before <base-url> --after <branch-url> --out <directory> --scenario design-principle/changes/strong-wind/scenario.mjs`. Run again with `EN=1`.

## 화면 / Views

| 화면 / View | 변경 전 / Before | 변경 후 / After | 차이 / Diff |
| --- | --- | --- | --- |
| 강풍 KO 1280x720 | ![wind-ko pc before](wind-ko/pc-before.png) | ![wind-ko pc after](wind-ko/pc-after.png) | ![wind-ko pc diff](wind-ko/pc-diff.png) |
| 강풍 KO 390x844 | ![wind-ko mobile before](wind-ko/mobile-before.png) | ![wind-ko mobile after](wind-ko/mobile-after.png) | ![wind-ko mobile diff](wind-ko/mobile-diff.png) |
| 강풍 KO 844x390 | ![wind-ko landscape before](wind-ko/landscape-before.png) | ![wind-ko landscape after](wind-ko/landscape-after.png) | ![wind-ko landscape diff](wind-ko/landscape-diff.png) |
| 키 안내 KO 1280x720 | ![welcome-ko pc before](welcome-ko/pc-before.png) | ![welcome-ko pc after](welcome-ko/pc-after.png) | ![welcome-ko pc diff](welcome-ko/pc-diff.png) |
| 강풍 EN 1280x720 | ![wind-en pc before](wind-en/pc-before.png) | ![wind-en pc after](wind-en/pc-after.png) | ![wind-en pc diff](wind-en/pc-diff.png) |
| 강풍 EN 390x844 | ![wind-en mobile before](wind-en/mobile-before.png) | ![wind-en mobile after](wind-en/mobile-after.png) | ![wind-en mobile diff](wind-en/mobile-diff.png) |
| 강풍 EN 844x390 | ![wind-en landscape before](wind-en/landscape-before.png) | ![wind-en landscape after](wind-en/landscape-after.png) | ![wind-en landscape diff](wind-en/landscape-diff.png) |
| 키 안내 EN 1280x720 | ![welcome-en pc before](welcome-en/pc-before.png) | ![welcome-en pc after](welcome-en/pc-after.png) | ![welcome-en pc diff](welcome-en/pc-diff.png) |

알림은 같은 높이에 가운데 정렬됩니다. 글자 수에 따라 좌우 여백이 바뀌며 긴 영어 안내는 한 번에 표시되는 범위도 달라집니다. 주황색은 달라진 픽셀입니다.

Each message remains centred at the same height. The horizontal margins and the text that fits into one part of the English shortcut hint change. Orange marks changed pixels.
