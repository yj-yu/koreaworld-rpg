# 현대아이파크타워 영동대로

봉은사역 6번 출구 남쪽, 아셈타워 건너편의 업무용 건물이다. 삼성역에서 영동대로를 따라 북쪽으로 볼 때 오른편에 좁은 유리 측면이 보인다. 뒤의 삼성동 아이파크 주거동 세 개, 남쪽의 공사 부지와 구별했다.

## 사진으로 확인한 부분

- 설계사 [Studio Libeskind의 Tangent Façade](https://libeskind.com/work/tangent-facade-design-for-the-hyundai-development-company/)는 2005년 준공, 기존 사옥에 덧붙인 203피트 고리, 기울어진 금속 구조물, 발코니와 루버를 설명한다. [정면](https://libeskind.com/wp-content/uploads/5-c-kim-yong-kwan-511x650.jpg)에서는 남쪽으로 치우친 원과 돌출 상자의 위치를, [해 질 무렵](https://libeskind.com/wp-content/uploads/1-c-kim-yong-wong-1140x650.jpg)에는 푸른 유리와 그 안의 흰 조명을 참고했다. [외부 루버](https://libeskind.com/wp-content/uploads/11-c-kim-yong-kwan-1140x650.jpg), [안에서 본 대각 무늬](https://libeskind.com/wp-content/uploads/7-c-kim-yong-kwan-1140x650.jpg), [옥상](https://libeskind.com/wp-content/uploads/12-c-kim-yong-kwan-2280x1773.jpg)의 마감도 관찰했다.
- [Striker9498의 2024년 1월 거리 사진](https://commons.wikimedia.org/wiki/File:20240105_영동대로.jpg)은 남쪽의 밝은 녹색 유리 단면, 원 가장자리, 붉은 금속 봉, 고리 안 HDC 글자가 보인다. 2005년 자료에 있던 옛 표지와 구별했다. 정면의 HDC 세 글자를 직선과 곡선으로 그렸다. [포니정재단 사진 설명](https://ponychung.org/kor/index.do)의 삼성동 아이파크타워와 포니정홀Ⅰ도 현재 지도에서 같은 자리에 잡힌다.
- [kallerna의 2022년 12월 교차로 전경](https://commons.wikimedia.org/wiki/File:Teheran-ro_Yeongdong-daero_crossing_7.jpg)과 [같은 곳에서 본 영동대로](https://commons.wikimedia.org/wiki/File:Yeongdong-daero_from_Hyatt.jpg)에서는 도로 동쪽의 측면과 대로 너머 주거동의 관계를 참고했다. [Striker9498의 2023년 영동대로 사진](https://commons.wikimedia.org/wiki/File:20230518_영동대로.jpg)에 보이는 별도 공사 부지는 모델 범위에서 제외했다.

사진은 형태와 색을 관찰하는 데만 사용했다. 모든 메시, 문자, 반사광, 루버, 블라인드, 밤의 실내 불빛은 생성기에서 직접 만든다.

## 지도 정합과 추정

서울 청크 c_14_11의 137번 건물은 지상 94.1m, 11점 다각형, 회전 외접 사각형 약 69.76 × 20.76m다. 지도상 중심은 북위 37.5136322°, 동경 127.0611725° 부근이며 게임의 X 7338.924, Z 5865.683에 해당한다. 봉은사역 6번 출구에서 이 중심까지 직선 약 56.5m다. 118번, 136번과 구별했고 137번에는 기존 전용 입체 외관이 없었다.

서측 긴 변의 실제 양 끝은 (7315.3, 5838.0)과 (7344.2, 5901.5)이다. 203피트는 정면 사진에서 건물 폭 대비 고리의 비율이 약 0.89인 점을 참조해 외경 61.87m로 해석했다. 유리면과 저층부의 높이, 원 중심, 강재 돌출 깊이, 루버 수, 창 분할과 야간 점등 패턴은 추정이다. 지도상의 직육면체가 정면 사진의 본체 비례보다 높다. 기존 옥상과 출입구를 유지하면서 고리 위에 유리 띠를 남기고 흰색 경사 부재 끝을 약 105.4m로 맞췄다. 옥상 돌출 부재에는 별도 충돌이 없다. 북쪽의 하부 경사 구조는 보행로를 막지 않게 저층 벽 위에 접어 붙였다.

원래 건물, 지상 상가, 보도, 신호, 시민, 원경 HLOD는 그대로 쓴다. 1층과 세로 간판 주변에 외피를 잘라 개구부를 뒀다. 사진으로 확인된 정면 표지가 있는 이 건물에서 네 벽에 자동으로 복제되던 옥상 한글 이름만 합성 목록과 생성기에서 제외했다. 옥상 임차인 자동 표지는 상세 외피 뒤에 있다. 실제 근경에는 HDC 글자 한 벌만 추가된다. 원거리에는 기존 지도 실루엣을 사용한다.

## 재생성

프로젝트 루트에서 Blender 4.3과 Node 22로 실행한다. 지문 레지스트리와 에셋 목록은 최종 배포 기준으로 갱신한다.

```sh
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/blender/ipark_tower.py
node scripts/compress-heroes.mjs public/models/heroes/ipark-tower.glb
node scripts/watermark-assets.mjs --file public/models/heroes/ipark-tower.glb --id models/heroes/ipark-tower.glb
node scripts/fit-ipark-tower.mjs
node scripts/fit-ipark-tower.mjs --check
node tests/ipark-tower.mjs
```
