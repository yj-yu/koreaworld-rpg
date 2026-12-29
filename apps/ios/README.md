# KO-OP on your own iPhone

[한국어](#맥에서-내-아이폰에-설치하기)

Use a Mac with Xcode and an iPhone running iOS 17 or later. This project displays [KO-OP](https://yj-yu.github.io/koreaworld-rpg/) in a full-screen WebKit view. It needs the network. The phone stores the app's local progress separately from Safari. Updates to the website reach the same app. There are no external build dependencies.

1. Open `KOOP.xcodeproj` in Xcode. Choose Xcode Settings, Accounts (Apple Accounts on newer Xcode versions), then add your Apple Account on your Mac.
2. Connect your unlocked iPhone to this Mac. Trust the Mac on the phone. If prompted, enable Developer Mode in Settings, Privacy & Security, then follow the restart prompt.
3. Select the blue KOOP project, the **KOOP target**, then **Signing & Capabilities**. Keep **Automatically manage signing** on. Choose your **Personal Team**. Xcode fills the team suffix of the bundle identifier. If Xcode reports a conflict, set a unique identifier and keep it for updates.
4. Select your iPhone as the run destination. Press **Command-R**. If iOS asks for trust, open Settings, General, VPN & Device Management and approve your own development identity. Start KO-OP.

If the city stops loading, touch and hold **KO-OP** on the iPhone Home Screen and select **Open with minimum graphics**. A running game asks before restarting. If the city is responsive, the game will try to reopen at the same spot. Unsaved actions can be lost. The shortcut applies once. To keep minimum graphics, choose it in the game settings.

A free Personal Team can install builds for personal testing. Its provisioning profile normally expires after seven days. Run from Xcode again with the same team and identifier. Removing the app can delete its local progress. Your Apple account stays in Xcode. Keep signing details and device IDs out of Git.

To try it in the simulator, select an iPhone simulator in Xcode or run `bash Tests/simulator.sh`. The script tests URL routing and export names first. The simulator does not verify a physical device, provisioning or phone memory limits.

## 맥에서 내 아이폰에 설치하기

맥에 Xcode를 설치하고 iOS 17 이상인 아이폰을 준비하세요. App Store에 올리거나 TestFlight에 등록할 필요가 없습니다. 이 앱은 [KO-OP 웹게임](https://yj-yu.github.io/koreaworld-rpg/)을 전체 화면으로 엽니다. 인터넷 연결이 필요하며 게임 업데이트는 웹판과 함께 반영됩니다. 아이폰 앱의 진행 상황은 Safari와 별도로 저장됩니다.

1. 압축을 푼 폴더에서 **KOOP.xcodeproj**를 엽니다. Xcode 설정의 **Apple Accounts** 또는 **Accounts**에서 본인 Apple 계정을 등록하세요.
2. 잠금을 해제한 아이폰을 맥에 연결하고 이 컴퓨터를 신뢰하세요. 개발자 모드 요청이 표시되면 아이폰 **설정 → 개인정보 보호 및 보안 → 개발자 모드**를 켜고 재시동 안내를 따르세요.
3. Xcode 왼쪽의 파란 **KOOP** 프로젝트에서 **TARGETS → KOOP → Signing & Capabilities**를 엽니다. **Automatically manage signing**을 켜고 **Team**에서 본인 **Personal Team**을 고르세요. 식별자 끝에 팀 정보가 붙습니다. 중복 오류가 나면 본인만의 Bundle Identifier를 지정하고 이후에도 유지하세요.
4. 상단 실행 기기로 실제 아이폰을 선택하고 **⌘R**을 누르세요. 신뢰 요청이 뜨면 아이폰 **설정 → 일반 → VPN 및 기기 관리**에서 본인의 개발자 서명을 확인한 뒤 KO-OP를 여세요.

도시가 열리지 않으면 아이폰 홈 화면에서 **KO-OP** 아이콘을 길게 누르고 **최저 화질로 열기**를 선택하세요. 이미 게임이 실행 중이면 다시 열기 전에 묻습니다. 게임이 응답하면 있던 곳에서 이어 열기를 시도합니다. 저장 전 행동은 사라질 수 있습니다. 이번 실행에만 적용되며, 계속 쓰려면 게임 설정에서 최저 화질을 선택하세요.

무료 Personal Team의 개인 테스트용 서명은 보통 7일간 유효합니다. 만료되면 앱을 지우지 않고 같은 팀과 식별자로 다시 실행하세요. 삭제하면 기기에 있던 진행 상황이 사라질 수 있습니다. 계정은 Xcode에서만 사용하고 서명 정보와 기기 식별자는 저장소에 올리지 마세요.

시뮬레이터는 Xcode에서 아이폰 시뮬레이터를 선택하거나 `bash Tests/simulator.sh`로 실행할 수 있습니다. 시뮬레이터 검사는 실제 아이폰의 서명, 메모리와 터치 검사를 대신할 수 없습니다.

[Apple developer membership](https://developer.apple.com/support/compare-memberships/) | [Run on a device](https://developer.apple.com/documentation/xcode/running-your-app-in-simulator-or-on-a-device) | [KO-OP source and licenses](https://github.com/yj-yu/koreaworld-rpg)
