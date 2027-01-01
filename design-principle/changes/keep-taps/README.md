# When a graphics comparison stops / 그래픽 비교가 중단됐을 때

[English](#english) | [한국어](#한국어)

## English

Before `567cc57d7cce8a361602ab06898da8ba6c9a5379` on main and after `e56edcefe0ca6e5c0c3cf2c9a8d6c38583a9559b` on the fix branch. Each folder shows the before, after and diff for PC (1280 x 720), portrait touch (390 x 844) and landscape touch (844 x 390). Both builds use the same Korean or English setting.

- **interrupted** shows a return to the game after the first speed measurement stopped before producing a result. The old page starts another measurement and requests a move to Gangnam. The new page waits. Three dots mean the meter has yet to sample a frame.
- **settings** shows the open panel. The controls keep their positions. Pressing the reflections button opens the chosen setting.

The focused captures use `npm run ui:visual`, the game's styles, translations, page guard and speed panel. A plain canvas stands in for the city. The frame meter has no samples yet and the request to travel stays pending so the first visible state can be compared.

## 한국어

메인 `567cc57d7cce8a361602ab06898da8ba6c9a5379`과 수정 브랜치 `e56edcefe0ca6e5c0c3cf2c9a8d6c38583a9559b`의 같은 장면을 비교합니다. 각 폴더에 데스크톱(1280 x 720), 세로 터치(390 x 844), 가로 터치(844 x 390) 화면의 변경 전, 변경 후, 차이 이미지가 있습니다. 두 빌드에서 같은 언어를 사용합니다.

- **interrupted**는 첫 속도 측정 결과가 나오기 전에 중단된 뒤 돌아온 화면입니다. 이전에는 강남대로로 이동해 다시 재려고 했습니다. 지금은 직접 비교를 눌러야 시작합니다. 점 세 개는 아직 속도 표본이 없다는 표시입니다.
- **settings**는 속도 표시를 눌러 연 설정입니다. 버튼 위치는 같습니다. 비침 설정을 누르면 선택한 설정으로 열립니다.

`npm run ui:visual`로 게임의 스타일, 번역, 이동을 막는 코드와 속도 표시를 함께 확인했습니다. 도시 대신 빈 캔버스를 썼습니다. 속도를 재기 전 첫 상태를 비교하려고 프레임 표본을 넣지 않고 장소 이동 요청은 대기 상태로 뒀습니다.
