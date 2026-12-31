# 설치판 업데이트 / Desktop app updates

[한국어](#한국어) | [English](#english) | [References](#references)

## 한국어

### 플레이어

1. 1.6.12까지는 게임을 종료하고 새 설치판을 한 번 직접 설치한다. Windows에서 같은 사용자로 기존 앱 위에 설치하면 된다. 이전 버전을 먼저 제거할 필요가 없다.
2. 1.6.13부터 Windows x64와 Mac에서 **보기 > 앱 업데이트 확인**을 사용한다. 일반 설치판은 실행 30초 뒤부터 12시간 간격으로 정식 버전을 확인한다. 자동 확인은 메뉴에만 표시한다. 개발 실행과 별도 게임 주소를 쓰는 오프라인 체험판은 자동 확인에서 제외한다.
3. 다운로드 폴더에 현재 버전의 원본 설치 파일을 그대로 두면 같은 부분을 재사용한다. 다른 폴더에 보관했다면 **이전 설치 파일 선택**으로 지정할 수 있다. 화면에 표시되는 받을 용량을 확인한다. 인터넷 사용량과 별개로 새 설치 파일 전체를 저장하고 설치할 공간이 필요하다.
4. 시작한 뒤 같은 메뉴에서 일시 정지하거나 이어받는다. F9 녹화를 시작하면 업데이트를 멈춘다. 녹화가 끝난 뒤 메뉴에서 다시 시작한다. 게임을 종료하거나 연결이 끊겨도 이미 준비한 부분을 보존한다.
5. **설치 준비 완료**가 보이면 먼저 진행 상황을 저장한다. Windows는 **종료하고 설치**를 누르고, Mac은 Finder에서 ZIP을 풀거나 디스크 이미지를 연 뒤 앱을 종료하고 응용 프로그램의 KO-OP을 교체한다. 앱을 자동으로 재시작하거나 게임을 새로고침하지 않는다.

### 개발과 배포

- 맵, 시민, 게임 규칙과 공용 파일은 기존 배포와 `files.js`의 콘텐츠 키를 쓴다. 설치판 고유의 코드, Electron 또는 설치 리소스를 바꿀 때 앱 버전을 올린다. 지역 데이터나 모델을 설치 파일에 복제하지 않는다.
- `apps/desktop/package.json`과 잠금 파일의 버전을 맞춘다. `apps.yml`의 Windows와 Mac 빌드는 최종 패키징 및 서명 과정 뒤에 `node update-blocks.js`를 실행한다. 수동 빌드도 `apps/desktop`에서 같은 명령을 실행한다. 파일을 다시 서명하거나 수정하면 목록도 다시 만든다.
- 정식 배포 승인 후 앱 버전과 일치하는 `app-vX.Y.Z` 태그로 기존 배포 흐름을 사용한다. Windows는 `KO-OP-X.Y.Z-win-x64.exe`, Mac은 `KO-OP-X.Y.Z-mac-universal.dmg`와 `KO-OP-X.Y.Z-mac-universal.zip`을 만든다. 각 파일 이름 뒤에 `.blocks.json`을 붙인 목록을 함께 게시한다. 호환을 위해 기존 `pc-vX.Y.Z`도 인식한다. 시험 빌드, 초안과 사전 공개는 업데이트 대상에 넣지 않는다. 이미 게시한 버전은 교체하지 않고 새 버전을 올린다.
- 앱은 공식 저장소의 최근 공개 릴리스 10개에서 운영체제에 맞는 가장 높은 정식 버전을 찾는다. 자동 확인은 시간과 ETag를 재사용한다. 수동 확인 시에는 공개 목록을 다시 조회한다. 설치 파일과 선택적 목록은 각각 GitHub가 제공하는 SHA-256과 길이를 검사한다. 설치 파일의 해시가 없거나 맞지 않으면 설치하지 않는다. 배포 계정 보호와 운영체제 코드 서명은 별도로 필요하다.
- Mac에서 ZIP과 해당 목록이 함께 있으면 ZIP을 우선 사용한다. 파일별 압축 덕분에 앱 내부의 다른 파일이 바뀌어도 공통 부분을 더 많이 재사용할 수 있다. 이전의 `KO-OP-X.Y.Z-mac-universal.zip`이 있어야 부분 다운로드가 가능하다. Actions에서 내려받은 묶음이라면 그 안의 ZIP을 선택한다. ZIP의 목록이 없는 예전 배포는 DMG를 쓴다.
- 파일 내용을 기준으로 16~128 KiB마다 경계를 잡고 마지막 조각은 더 작을 수 있다. 같은 해시와 길이의 조각을 이전 설치 파일에서 찾고, 연속된 나머지만 HTTP Range로 받는다. 원본이 여러 버전 전이어도 대상 목록 하나만 쓴다. 요청이 40곳을 넘거나 목록을 사용할 수 없으면 전체 용량을 제시한다. 서버가 부분 요청을 무시하면 전체 다운로드 전에 다시 확인한다.
- 사용자 데이터의 `updates` 폴더에서 대상 해시별로 `.part`를 이어 쓴다. 전체 검증이 끝난 파일만 설치 파일 이름으로 바꾼다. 다음 업데이트에 현재 설치 파일을 쓸 수 있도록 유지한다. 다른 프로그램 파일, 다운로드 폴더 원본, 지역 파일, 세이브, 녹화와 AI는 정리 대상에서 제외한다.
- 회귀 검사는 저장소 루트에서 `node tests/desktop-updates.mjs`와 `node tests/desktop-ai.mjs`로 실행한다. 배포 전에는 이전 버전에서 실제 조립한 파일이 새 빌드와 일치하는지 확인하고, 서명된 대상 OS에서 설치 후 버전과 저장 기록을 확인한다.

### Windows 설치 검증

공개하기 전에 GitHub Actions의 **Store apps**를 수동 실행할 수 있다. 이전 빌드와 새 빌드의 실행 번호를 각각 `upgrade_from`, `upgrade_to`에 적고 두 EXE 파일의 SHA-256을 `before_sha256`, `after_sha256`에 입력한다. 유지 관리자가 검토한 이 저장소의 빌드만 사용한다. ZIP 전체의 해시와 안에 있는 설치 파일의 해시는 다르다.

이 경로는 지정한 두 결과물을 Windows 임시 실행기에서 확인한다. 이전 앱을 설치하고 게임 파일, 설정, 모델과 브라우저 저장소에 시험 파일을 둔다. 새 설치 파일을 조립하다 멈추고 이어받은 뒤 원본과 일치해야 덮어쓴다. 설치 경로, 실행 파일 버전과 시험 파일 보존 여부를 확인한다. 일반 빌드나 정식 배포는 실행하지 않는다.

## English

### Players

1. Through 1.6.12, close the game and install the newer build manually once. On Windows use the same account and install over the existing app.
2. From 1.6.13, use **View > Check for App Updates** on Windows x64 and Mac. The installed app checks after 30 seconds and every 12 hours. A menu hint is the only automatic notice. Development runs and previews that use a custom game address skip background checks.
3. Leave the current installer with its original name in Downloads, or use **Choose old installer** to select it elsewhere. Check the proposed transfer size. Allow enough disk space for a complete new installer and the installation itself.
4. Pause and resume from the same menu. Recording with F9 pauses the update. Resume from the menu after recording. Saved progress survives a disconnect or exit.
5. When **Ready to install** appears, save your game. On Windows choose **Quit and install**. On Mac, unzip in Finder or open the disk image, quit the game and replace KO-OP in Applications. The updater never forces a game reload or restart.

### Development and release

- Maps, citizens, game rules and shared files use the existing deployment and content keys in `files.js`. Bump the desktop version for installed code, Electron or packaged resources. Keep regions and model weights out of the installer.
- Match the version in `apps/desktop/package.json` and the lockfile. On Windows and Mac `apps.yml` runs `node update-blocks.js` after final packaging and signing. For manual builds run it in `apps/desktop`. Rebuild the index after any change, including signing.
- Once approved for release, use the existing `app-vX.Y.Z` tag flow with a matching version. Ship `KO-OP-X.Y.Z-win-x64.exe`, `KO-OP-X.Y.Z-mac-universal.dmg` and `KO-OP-X.Y.Z-mac-universal.zip` with a matching `.blocks.json` appended to each file name. Legacy `pc-vX.Y.Z` tags also work. Keep CI artifacts, drafts and prereleases outside the stable feed. Publish a new version for any correction.
- The client picks the highest matching stable version from the ten most recent public releases in the official repository. Automatic checks reuse the last check time and ETag. Manual checks refresh the feed. Both the installer and the optional index must match their own GitHub SHA-256 and size before use. A missing or incorrect installer digest stops installation. Release account protection and OS code signing remain necessary.
- On Mac, prefer an indexed ZIP. Compression per file keeps more bytes reusable when unrelated files change inside the app. Keep the previous `KO-OP-X.Y.Z-mac-universal.zip` for differential updates. If you downloaded a bundle from Actions, select the inner ZIP. Older releases without an indexed ZIP still use the DMG.
- Content defines 16 to 128 KiB blocks with a possibly shorter final block. Match by SHA-256 and size, copy local blocks and use HTTP Range for continuous gaps. One target index works across multiple versions. More than 40 gaps or an unusable index leads to a full download offer. If a server ignores Range, obtain fresh consent for the full cost.
- Resume a digest-specific `.part` under `updates` in user data. Rename only after verifying the complete file. Keep the current installer for future updates. Cleanup excludes unrelated files, originals in Downloads, regions, saves, recordings and AI.
- Run `node tests/desktop-updates.mjs` and `node tests/desktop-ai.mjs` at the repository root. Before release compare the reconstructed file with the new build, then verify the upgraded version and saves on signed target builds.

### Windows installation check

Before publishing, run **Store apps** manually in GitHub Actions. Set `upgrade_from` and `upgrade_to` to the previous and next workflow run IDs. Supply the SHA-256 of each Windows EXE in `before_sha256` and `after_sha256`. Use only reviewed builds from this repository. The archive has its own, separate hash.

This path checks both artifacts on a disposable Windows runner. It installs the previous app, writes test markers for game files, settings, models and browser storage, interrupts assembly and resumes. It checks the complete new file before running setup and verifies the install path, executable version and markers afterwards. It skips normal builds and publishing.

## References

- [Valve, SteamPipe and pack file layout](https://partner.steamgames.com/doc/sdk/uploading?l=english) explains reuse, the cost of shifting offsets and staging an update beside the current version.
- [Epic Games, BuildPatchServices](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/BuildPatchServices) documents manifest comparison, chunk retrieval and delta optimisation. [ChunkDownloader](https://dev.epicgames.com/documentation/en-us/unreal-engine/implementing-chunkdownloader-in-your-gameplay-in-unreal-engine) illustrates checking the manifest before downloading content.
- [itch.io, patching single files](https://itch.io/docs/butler/single-files.html) illustrates why compressed builds can yield large patches. Measure the final signed installers. Savings depend on each pair of builds.
