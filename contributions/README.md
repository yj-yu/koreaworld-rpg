# contributions/

## Add a local spot

Start with a preview. This example uses a market already in the map, so you can see a nearby match without adding a duplicate.

```bash
npm run --silent contrib:new -- --type place --place-only --dry-run \
  --id market-preview --name "부산 국제시장" --contributor your-github-id \
  --url "https://map.kakao.com/link/map/국제시장,35.1009,129.0286"
```

- Replace the ID, name, contributor and coordinates with your own. Check the suggested region and use `--region` to correct it.
- Google Maps place links and Naver Map links with `lat` and `lng` use the selected point first. If the link only contains a map center, check the preview coordinates before saving.
- `--dry-run` prints the proposed JSON to stdout and writes nothing, even with `--force`. Review notes go to stderr. Places with the same name under 400 m away and other names under 15 m away are worth checking. The lookup uses local community files, landmarks, photo spots and jump points. It does not query external maps.
- `--place-only` adds a search and map entry without changing nearby walls or inventing a sign. Add `--sign` only for a real sign. Omit `--place-only` when contributing building details.
- Check missing dictionary keys in `public/i18n/en.json`. A missing exact key may already be handled by automatic name translation.

Remove `--dry-run` to write your entry. Run `npm run contrib:build` and `npm run contrib:check`, then press `/` in the game and search for the place. Include the source JSON, generated registry, any new translations and a screenshot in your PR.

## 동네 명소 추가하기

위 예시는 지도에 이미 있는 부산 국제시장으로 중복 후보를 확인합니다. 미리보기만 실행하면 파일이 생기지 않습니다.

- ID, 이름, 기여자와 좌표를 바꾸고 행정구역이 다르면 `--region`으로 바로잡으세요.
- 구글 지도 장소 링크와 `lat`, `lng`가 있는 네이버 지도 링크는 선택한 지점의 좌표를 우선합니다. 화면 중심만 담긴 링크라면 저장 전에 미리보기에서 좌표를 확인하세요.
- `--dry-run`은 JSON을 표준 출력으로, 검토할 항목을 표준 오류로 보냅니다. `--force`를 함께 써도 파일을 변경하지 않습니다. 커뮤니티 명소, 랜드마크, 사진 명소, 바로가기에서 400m 미만의 동명 장소와 15m 미만의 다른 이름을 찾습니다. 외부 지도에는 요청을 보내지 않습니다.
- `--place-only`를 쓰면 건물 외벽과 간판을 건드리지 않고 검색과 지도에 명소만 등록합니다. 실제 간판이 있으면 `--sign`으로 지정하세요. 건물 정보까지 제출하려면 `--place-only`를 빼세요.
- `public/i18n/en.json`에 없는 문구를 확인하세요. 일부 지명은 자동으로 번역됩니다.

`--dry-run`을 빼고 파일을 만든 뒤 `npm run contrib:build`와 `npm run contrib:check`를 실행하세요. 게임에서 `/`를 누르고 장소를 검색하세요. 작성한 JSON과 생성된 목록, 추가한 번역, 검색 화면을 PR에 포함하세요.

## Files / 파일

- `places/<id>.json` Local spot / 동네 명소
- `buildings/<id>.json` Building colors and finish / 건물 색과 마감재
- `zones/<id>.json` Campus or custom GLB area / 캠퍼스 또는 특화구역
- `assets/<id>.json` [3D model or texture / 3D 모델 또는 텍스처](../docs/CONTRIBUTING-ASSETS.md)

Press `O` in the game to suggest a change without Git. 게임에서 `O`를 누르면 Git 없이도 변경을 제안할 수 있습니다.
