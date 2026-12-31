# 앱 업데이트 / App updates

## 한국어

기존 **보기 > 게임 파일** 바로 아래에 **앱 업데이트 확인**을 둔다. 파일 관리와 설치판 교체를 별도로 고를 수 있다. 시작할 때는 메뉴에만 새 버전을 알린다. 직접 확인하면 이전 설치 파일에서 다시 쓸 용량과 받을 용량을 보여준다. 플레이 중에 새 창을 띄우거나 게임을 종료하지 않는다. 녹화가 끝나면 메뉴에서 이어받기를 선택한다.

## English

**View > Check for App Updates** sits below **Game Files**. The player can manage downloaded areas and update the desktop app separately. Background checks leave a menu hint. A manual check shows how much can be reused and how much will be transferred. Completion never opens a dialog or quits the game. Resume from the menu after recording.

| 화면 / View | 이전 / Before | 변경 / After | 차이 / Diff |
|---|---|---|---|
| 보기 | ![이전 메뉴](menu-ko/pc-before.png) | ![앱 업데이트 메뉴](menu-ko/pc-after.png) | ![메뉴 변경](menu-ko/pc-diff.png) |
| View | ![Original menu](menu-en/pc-before.png) | ![Update command](menu-en/pc-after.png) | ![Menu changes](menu-en/pc-diff.png) |
| 받기 | ![이전 보기](offer-ko/pc-before.png) | ![예상 용량](offer-ko/pc-after.png) | ![다운로드 안내](offer-ko/pc-diff.png) |
| Download | ![Previous View menu](offer-en/pc-before.png) | ![Transfer estimate](offer-en/pc-after.png) | ![Offer changes](offer-en/pc-diff.png) |
| Mac 받기 | ![이전 보기](macoffer-ko/pc-before.png) | ![Mac ZIP 용량](macoffer-ko/pc-after.png) | ![Mac 안내](macoffer-ko/pc-diff.png) |
| Mac download | ![Previous View menu](macoffer-en/pc-before.png) | ![Mac ZIP size](macoffer-en/pc-after.png) | ![Mac offer changes](macoffer-en/pc-diff.png) |

기준은 main의 Electron 메뉴다. 이전 버전에는 이 명령이 없어 같은 위치에 보기 메뉴를 열었다. 새 확인 창은 Linux의 Electron에서 Windows와 Mac의 실제 파일, 시험용 배포 응답으로 재현했다. Windows와 Mac에서는 운영체제가 그리는 메뉴와 버튼 모양이 다르다.

The baseline is the Electron menu on main. Without an update command the same action ends at View. The offers use real Windows and Mac files and test release responses in Electron on Linux. Native controls differ on Windows and macOS.
