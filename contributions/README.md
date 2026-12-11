# 오픈소스 월드 기여 디렉터리 (`contributions/`)

PR 하나당 JSON 파일 하나만 추가하면 충돌(Merge Conflict) 없이 서울,수도권,전국 3D 월드에 **실제 건물 외벽색,마감재,3D 한글 간판,명소,특화 구역(GLB/캠퍼스)**이 반영됩니다.

## 폴더 구조
- `contributions/assets/<id>.json`, 3D 모델(GLB), 텍스처 매니페스트. 안내: [docs/CONTRIBUTING-ASSETS.md](../docs/CONTRIBUTING-ASSETS.md) (English first)
- `contributions/places/<id>.json`, 동네 명소,맛집,거리,역세권 거점 (검색 `/`, 큰 지도 `M`, 3D 간판, 건물 색상 동시 반영)
- `contributions/buildings/<id>.json`, 실제 건물 외벽/지붕/포인트 색상 및 마감재(`panel`,`stone`,`brick`,`glass`), 디테일(`crown`,`band`,`fins`,`sign`)
- `contributions/zones/<id>.json`, 대학교 캠퍼스(`zones/<id>.json`) 또는 커스텀 3D 모델(`public/zones/<id>/*.glb`, `1.5 MB` 이하 CC0/CC-BY)

## 1분 기여 명령어
```bash
# 네이버,카카오,구글 지도 URL로 새 명소 JSON 자동 생성 (행정구역 자동 감지)
npm run contrib:new -- --type place --id daejeon-sungsimdang --name "대전 성심당 본점" \
  --url "https://map.kakao.com/link/map/성심당,36.32766,127.42728" \
  --wall "#b86b43" --style brick --sign "성심당 본점" --contributor 본인깃허브ID

# 런타임 레지스트리(public/data/community.json) 컴파일 & 스키마,안전성 검증
npm run contrib:build
npm run contrib:check
```

게임 화면 상단 **`🤝 오픈소스` (`O`)** 버튼을 누르면 지금 서 있는 3D 캐릭터 위치에서 바로 JSON을 생성하거나 **코드 없이 30초 만에 GitHub 이슈로 제보**할 수도 있습니다.
