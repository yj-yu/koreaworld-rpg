# 캐릭터 스튜디오 / Character Studio

## 한국어

PC 검토 전용이다. 웹에 설치하거나 공개 서버를 열지 않는다. 저장소 루트에서 Node 22와 설치된 Playwright Chromium을 사용한다. 실제 게임의 옷장과 얼굴 뼈를 그대로 읽어 편집용 표현을 더한다. 언리얼 안의 편집 화면은 별도로 확인해야 한다.

- 얼굴, 상반신, 전신을 선택하고 모델을 드래그해 돌린다. 방향키로도 회전한다. 조명을 바꾸고 원본과 비교하거나 사진을 저장한다.
- 일반 문서에서 내보내는 JSON에는 얼굴 조정값만 들어간다. 의상과 조명은 미리 보기다. 같은 외형을 게임에서 확인할 때는 `pc:drive -- --portrait`에 그 JSON 파일을 전달한다.
- 저장 칸을 열 때는 편집할 인물이 맞는지 확인한다. 로컬 적용은 그 인물의 얼굴 설정만 바꾼다. 외부 변경이나 인물 전환으로 저장이 거부되면 설정을 파일로 내보낸 뒤 저장 칸을 다시 연다. 개인 저장으로 만든 HTML과 사진은 공유하지 않는다.
- 배포 전 한국어 및 영어, 터치와 키보드, 취소와 다시 실행, 미설치 모델, 기존 저장과 충돌을 확인한다. `compare.mjs`는 독립 HTML을 두 로컬 주소에서 비교한다. 이전 버전에 도구가 없으면 이전 주소는 404를 반환해야 한다. 이 경우 이전 화면은 빈 비교판으로 기록한다.

## English

This desktop review tool uses the original wardrobe, fitted head and face settings. Run from the repository root with Node 22 and an installed Playwright Chromium. It creates no public server or production web dependency. Review the Unreal view separately.

- Inspect a face, bust or full figure. Drag or use the arrow keys to turn. Try different lighting, compare the original and save a photo.
- The exported JSON holds face adjustments only. Outfits and lighting are previews. Pass the file to `pc:drive -- --portrait` to inspect the same settings in a local development session.
- Check the active character before applying changes to a slot. Only that character's facial settings are written. If a different actor or an external save invalidates an edit, export it and reopen the slot. Keep personal documents and photos private.
- Review both languages, keyboard and touch controls, undo and redo, profile conflicts and missing art before release. The manual visual scenario compares two loopback URLs. If the older build lacks the editor, serve a 404 for that path. The resulting empty comparison frame records the absence of a previous screen.

## Commands

```sh
node tools/pc/studio/build.mjs --output out/character.html --level ultra
node tools/pc/studio/test.mjs out/character.html
node tools/pc/studio/build.mjs --lang en --look 1
node tools/pc/studio/build.mjs --slot my-local-slot
npm run ui:visual -- --before http://127.0.0.1:4173/character.html --after http://127.0.0.1:4174/character.html --out out/character-review --scenario tools/pc/studio/compare.mjs
```

기존 파일은 덮어쓰지 않는다. 출력 디렉터리를 먼저 만든다. / Create the output directory first. The exporter refuses to overwrite an existing file.
