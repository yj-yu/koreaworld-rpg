# 3D 에셋 출처 확인 / Checking the origin of 3D assets

```sh
npm run asset:check -- /path/to/model.glb
```

## 한국어

로컬 GLB 한 개를 읽어 현재 저장소의 랜드마크 모델과 비교합니다. 네트워크 요청이나 사용자별 표식은 없습니다.

- `meshMark: true`는 KO-OP 빌드에서 쓰는 삼각형 기록 패턴과 일치한다는 뜻입니다. 삼각형의 세 인덱스를 순환 이동해 시작점만 바꿉니다. 삼각형 순서, 방향, 정점 위치, 재질과 파일 크기는 그대로입니다.
- `matchingBinary`는 GLB의 BIN 부분이 같은 원본 또는 배포 모델의 파일명입니다. 파일명이나 제작자 정보가 달라도 검사합니다. 여러 파일의 BIN이 같으면 첫 번째만 표시합니다. 일치하지 않으면 `null`입니다.
- 일반 빌드에서 `dist/models/heroes` 안의 적합한 모델에 적용합니다. 원본과 기존 압축 모델은 그대로 두며 바이너리 비교로 확인할 수 있습니다.

재내보내기, 정점 재정렬, 압축 등으로 표식이 사라질 수 있습니다. 공개된 패턴은 복제도 가능합니다. 결과는 출처 조사 단서이며 AI 사용, 제작자나 소유권을 입증하지 않습니다. 라이선스는 그대로입니다.

## English

The command compares one local GLB with landmark models in this checkout. It sends no requests and includes no per-user identifiers.

- `meshMark: true` indicates a match for the KO-OP build pattern. It cyclically rotates triangle indices, changing only the starting corner. Face order, winding, vertex positions, materials and file length stay the same.
- `matchingBinary` names the first original or built model with an identical GLB BIN payload, even if the filename or generator metadata differs. It is `null` without a match.
- Normal builds mark eligible models in `dist/models/heroes`. Source files and already compressed models remain unchanged and can be checked by binary comparison.

Re-exporting, reindexing or compressing a model can remove the signal. The public pattern can also be copied. A match is a provenance clue, not proof of AI use, authorship or ownership. Licenses are unchanged.
