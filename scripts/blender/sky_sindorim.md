# 신도림역 양쪽의 디큐브시티와 신도림테크노마트

`sky_sindorim.py`가 두 근거리 모델을 만든다. 원점, 지형 높이 보정, 원거리
실루엣과 보행 가능한 지붕은 기존 `landmarks-meta.json` 설정을 사용한다.
상가 외곽은 `c_-16_12` 42번의 119개 꼭짓점과 `c_-16_13` 16번의 28개
꼭짓점에서 읽는다. 디큐브시티의 굽은 부분은 기존 충돌면과 같은 지점에서
나눈다. 4.8m 아래는 기존 게임의 상점과 출입문 영역이다.

## 확인한 자료와 추정한 범위

- [JERDE 설계사 프로젝트 자료](https://www.jerde.com/projects/7375/d-cube-city)의
  [두 건물 원경](https://www.jerde.com/thumbs/976x723/files/wonly/aerial--new_53163.png),
  [설계안과 준공 후 사진](https://www.jerde.com/thumbs/1275x0/files/wonly/tower-side-by-side_54239.png),
  [입면 단면](https://www.jerde.com/thumbs/1275x0/files/wonly/tower-facade-diagram-edit_10453.png)을 대조했다.
  실제 사진의 유리색 변화, 중간의 어두운 띠와 상부 이중선, 공연장의 연속 조명을 반영했다.
  설계 개요의 층수와 공개 자료의 층수 표기에 차이가 있어 층별 실측으로 간주하지 않았다.
- [승강장 쪽 유리 입면과 공연장](https://commons.wikimedia.org/wiki/File:SIndorim_Station_%26_D_Cube_City.jpg),
  [역 앞 저층부](https://commons.wikimedia.org/wiki/File:Sindorim_Station.jpg),
  [공원 쪽 석재 돌출부](https://commons.wikimedia.org/wiki/File:Sindorim_Station_park.jpg)를 참고했다.
  게임의 상가 40m, 공연장 56m, 디큐브시티 타워 189m 경계와 높이 보정 +0.48m를 유지했다.
- [CTBUH 건물 기록](https://www.skyscrapercenter.com/building/shindorim-techno-mart/2252)의
  신도림테크노마트 높이는 182m다. [두 타워와 선로](https://commons.wikimedia.org/wiki/File:Sindorim_Station_and_and_rail_lines.jpg)와
  [열차 너머 상가](https://commons.wikimedia.org/wiki/File:ITX_Cheongchun_in_Sindorim.jpg)에서
  푸른 유리의 청동색 연결부, 저층부의 붉은 수평 띠와 두 유리 통층부를 확인했다.
  기존 56m 상가 옥상과 높이 보정 -0.28m를 유지했다.
- 창 간격, 재료의 반사도와 색, 옥상 설비 구획, 차양 위치, 글자와 점등 패턴은 추정이다.
  글자는 장소명과 용도 안내를 위해 Noto Sans CJK Bold로 모델링했다.
  실제 매장 광고, 회사 로고, 원본 사진이나 도면을 모델에 삽입하지 않았다.
  야경은 고정 시드로 구성한 조명에 기존 시간대별 밝기를 적용한다.
  실제 건물의 실시간 재실 정보는 사용하지 않는다.

## 재생성

저장소 루트에서 Blender 4.3.2, Node.js와 Noto Sans CJK Bold를 사용한다.
`--` 뒤에 임시 출력 폴더를 지정하면 저장소의 GLB를 덮어쓰지 않고 미리 볼 수 있다.

```sh
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_sindorim.py
node tests/dcube-city.mjs
node tests/sindorim-techno-mart.mjs
node tests/sky-sindorim.mjs
```

출력은 세 가지 재질과 1/160m 정밀도의 `KHR_mesh_quantization`을 사용한다.
파일에 별도 Meshopt 압축을 적용하면 기존 단독 로더와 호환되지 않는다.
배포용 모델에는 저장소 워터마크 절차를 적용한다.
독립 검사는 GLB 유효성, 출입구 차양과 점등 영역, 드로 수와 전송 크기를 본다.
실제 화면과 프레임 시간은 게임에서 별도로 확인한다.
