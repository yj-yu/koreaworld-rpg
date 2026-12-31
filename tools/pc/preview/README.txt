KO-OP @VERSION@   |   서울 오프라인 체험판 @BUILD@

평소에는 설치한 KO-OP를 여세요. 이 폴더는 공용 게임의 변경을 미리 볼 때만 씁니다. 설치판과 사용자별 저장 위치를 분리합니다. 기존 진행 기록, 계정과 로컬 AI는 가져오지 않습니다.

1. KO-OP 앱에서 기본 파일과 서울 건물을 끝까지 받으세요. 게임을 닫고 이 압축 파일을 새 폴더에 모두 푸세요. 앱과 체험판은 같은 운영체제 계정에서 실행하세요.
2. Windows는 Start.cmd를 여세요. Mac은 응용 프로그램에 KO-OP를 복사한 뒤 Start.command를 여세요. Linux는 풀어 놓은 폴더 옆에 실행 권한이 있는 AppImage를 두고 폴더에서 sh Start.command를 실행하세요. AppImage 경로를 첫 번째 인수로 줄 수도 있습니다.
3. 처음에는 파일을 확인하느라 기다릴 수 있습니다. 창을 닫지 마세요. 기본 설치 위치에서 KO-OP를 찾고 앱에 포함된 Node로 prepare.cjs를 실행한 뒤 별도 프로필에서 게임을 시작합니다. 관리 권한이나 웹 서버는 필요하지 않습니다.
4. 기존 아이콘은 공개판을 엽니다. 이 체험판은 위 시작 파일로 다시 여세요. 업데이트와 멀티플레이, 추가 다운로드는 공개판에서 이용하세요.

Start는 설치 자료를 확인할 때 인터넷에 연결하지 않습니다. 기본 파일과 서울 건물을 다 받았는데도 지도가 부족하고 Repair-Map-Online이 들어 있다면, Windows에서 Repair-Map-Online.cmd를 한 번 실행하세요. Mac과 Linux에서는 위와 같은 방법으로 Repair-Map-Online.command를 여세요. 이때만 raw.githubusercontent.com에서 이 버전의 빠진 지도 조각과 건물 배치 파일만 받아 확인합니다. 저장 기록을 보내거나 프로그램과 AI 모델을 내려받지 않습니다. 복구가 끝나면 다시 Start를 쓰세요.

다른 지역도 여행하려면 먼저 평소 앱에서 보기 > 게임 파일을 열고 해당 지역을 받으세요. 예를 들어 여수는 광주, 전라에 있습니다. 지역 탐색 자료도 받으면 지역 검색에 쓸 수 있습니다. 앱을 종료하고 체험판을 열면 방문할 때 필요한 자료만 확인합니다. 이 버전과 크기와 내용이 일치하는 파일을 읽어 쓰며, 다른 지역을 체험판 폴더에 복사하지 않습니다. 지원하는 버전에서 바뀐 자료 중 일부는 이 ZIP에 들어 있을 수 있습니다. 맞는 파일이 이미 설치돼 있으면 그 파일을 씁니다. 지역 선택은 그대로 둡니다. 자료가 없거나 달라진 곳은 일부 지형이나 건물이 안 보일 수 있습니다.

체험판은 공개판 @BASE@의 기본 파일과 서울 건물을 기준으로 합니다. reserve.gz가 들어 있는 체험판에는 같은 버전의 지역 안내 프로그램도 포함됩니다. 이 파일이 있으면 공개판 업데이트로 사라진 스크립트, 교통 시간표와 기타 표, 서울 지역 지도 조각을 처음 실행할 때 자동으로 복구합니다. 3D 모델이나 다른 지형 파일도 바뀌어 파일이 부족하면 평소 앱을 사용하고 호환되는 새 체험판을 받으세요. 기존 게임 파일을 지울 필요가 없습니다.

설치할 파일이 체험판에 들어 있거나 공개판에서 사라진 경우, 이 계정에서 미리 준비한 다른 KO-OP 체험판의 게임 자료를 확인합니다. 크기와 해시가 일치하면 다시 연결합니다. 저장과 AI 모델은 체험판마다 분리합니다. 어느 쪽에도 맞는 파일이 없고 체험판에도 포함되지 않았다면 호환되는 설치 자료가 필요합니다.

게임 내용만 파일 단위로 연결합니다. 하드 링크를 지원하지 않는 저장 장치에서는 약 0.9 GB를 추가로 복사할 수 있습니다. 저장소 파일을 직접 편집하지 마세요. 체험판을 없애려면 게임을 종료한 뒤 이 압축 해제 폴더와 아래 경로에서 이 버전 폴더만 삭제하세요. 체험판 진행도 함께 삭제됩니다.

Windows   %APPDATA%\KO-OP Preview\@BUILD@
Mac       ~/Library/Application Support/KO-OP Preview/@BUILD@
Linux     ~/.config/KO-OP Preview/@BUILD@  (또는 XDG_CONFIG_HOME 기준)

KO-OP @VERSION@   |   Seoul offline preview @BUILD@

The ordinary KO-OP shortcut still opens the public game. This optional test uses its own profile. It does not import your saves, account or local AI.

1. In KO-OP, finish downloading Base game and Seoul landmarks. Quit the game. Extract the entire archive into a new folder. Use the same OS account for both.
2. On Windows open Start.cmd. On Mac put KO-OP in Applications and open Start.command. On Linux put the executable AppImage beside the extracted folder and run sh Start.command in the folder. You may also pass the AppImage path as the first argument.
3. Leave the window open for the first file check. The launcher looks for the default installation, uses the app's Node runtime to run prepare.cjs and starts KO-OP with a separate profile. No administrator access or web server is required.
4. Reopen this snapshot with the same launcher. Use the normal game for updates, multiplayer and additional downloads.

Start checks local files offline. If map tiles are still missing after both required downloads and the kit includes Repair-Map-Online, run Repair-Map-Online.cmd on Windows or Repair-Map-Online.command on Mac or Linux once, the same way as Start. Only that launcher contacts raw.githubusercontent.com for missing map tiles and building placements pinned to this release. It checks each file, sends no saves and downloads no code or AI models. Use Start again next time.

To travel farther, open View > Game files in the normal app and finish downloading the desired region. For Yeosu choose Gwangju and Jeolla. Add Regional explorer for regional search. Quit the app, then reopen the preview. As you travel, it reads matching files from the installed packs after verifying their sizes and content. Other regions take no extra space in the preview folder. Missing or changed files may leave areas or buildings unavailable. This ZIP may also carry some files that differ between supported releases. The preview uses a matching installed copy when available. Your pack selection stays the same.

This kit uses the base game and Seoul from public builds @BASE@. A kit with reserve.gz includes matching regional guide code and can restore missing scripts, tables, departure boards and Seoul map tiles at first launch after a public update. If 3D models or other terrain files have also changed, use the regular app and a matching kit. Keep your installation.

For files included in the patch or missing from the public game, setup can reuse matching game data from another prepared KO-OP preview on this account. It checks both size and digest. Saves and models stay separate. Missing files still require a compatible installation if the kit has no backup.

Only immutable game content is linked. On a filesystem without hard links, the preview may copy about 0.9 GB. Please leave the store files untouched. To remove the preview, quit it and delete the extracted folder and only its version folder shown above. On Linux the path follows XDG_CONFIG_HOME if set. This also removes progress in that preview.

KO-OP, Korea Openworld Opensource Project
Copyright (c) 2026 Youngjae Yu and KO-OP Contributors
https://github.com/yj-yu/koreaworld-rpg/tree/@SOURCE@
Source and asset terms in NOTICE, LICENSE, LICENSE-DATA.md and docs/ASSETS.md.
