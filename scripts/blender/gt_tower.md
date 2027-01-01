# 강남역 GT타워 동관

강남역 9번 출구에서 서쪽으로 보이는 물결형 타워다. 소유사는 [서초대로 411, 서초동 1317-23](https://www.gttower.co.kr/gttower/location.php)과 [건축면적 1,538.20㎡, 지상 24층, 지하 8층, 옥탑 2층](https://www.gttower.co.kr/gttower/about.php)을 기재한다. [2011년 2월 9일 이투데이 준공 보도](https://www.etoday.co.kr/news/view/404547)에서 높이 130m와 네 면이 서로 다른 경사의 곡면 유리로 이루어졌음을 확인했다.

## 자료에서 확인한 형태

- 소유사의 [1층 안내](https://www.gttower.co.kr/gttower/floor.php?ptype=view&prdcode=1612220044&catcode=10320000), [12층 평면](https://www.gttower.co.kr/gttower/floor.php?ptype=view&prdcode=1612220074&catcode=10210000), [24층 평면](https://www.gttower.co.kr/gttower/floor.php?ptype=view&prdcode=1612220098&catcode=10100000)에서 저층 출입부와 두 업무층 기준 치수 33.8 × 40.8m를 확인했다. 지상 상가와 코어를 구분하고 기준층 외측의 알루미늄 핀도 참고했다.
- [소유사 거리와 옥상 사진](https://www.gttower.co.kr/gttower/surround.php)에서 검은 돌출 차양과 매입 조명, 닫힌 금속 문틀, 나무 바닥의 옥상 정원과 수목, 밝은 골재, 천장 프레임을 확인했다. [두 면이 보이는 근경](https://www.gttower.co.kr/gttower/img/about_bg.jpg)에서는 모서리와 평지붕의 관계를 참고했다.
- [2018년 LittleT889](https://commons.wikimedia.org/wiki/File:Seocho_Garak_Tower_East.jpg)의 보행자 사진에서 저층의 이웃 건물 반사, 상부 푸른 빛, 어두운 세로선과 측면의 따뜻한 반짝임을 확인했다. [2013년 Nelson Pérez](https://commons.wikimedia.org/wiki/File:Gangman,Se%C3%BAl,_Corea_Del_Sur_-_panoramio_(3).jpg)의 근접 사진에서는 수직재의 깊이와 좁은 가로줄 간격을 참고했다.

사진과 평면도는 관찰에만 사용했다. 유리 반사, 창 안의 조명, 루버와 차양, 정원 요소는 생성기에서 직접 만든다. 서쪽 별동이나 입점 브랜드 표시는 추가하지 않는다.

## 지도에 맞춘 부분

서울 청크 c_8_15의 23번은 13꼭짓점, 건축면적 약 1,552.54㎡, 높이 12m인 ㄴ자 상업 건물이다. 22번의 높이 7m 계단실, 21번의 높이 67m 아라타워와 구분했다. 기존 표지에는 GT타워 명판과 지티타워약국, GT 타워 코오롱, 써브웨이가 있고 옥상에 자동 고층 건물명은 없다. 동관의 원경 블록과 고층부가 모두 비어 있었다.

모델 원점은 23번의 회전 외접 사각형 중심 X 4236.94, Z 7597.18이다. X는 동쪽, Z는 남쪽, 단위는 m다. 기저 높이는 게임 지형에서 22.897m다. 도로와 나란한 남측 면을 따라 20.18° 돌리고 그 좌표계에서 탑 중심을 서쪽 1m, 남쪽 1.95m 옮겼다. 23번 기단 모서리를 직접 따라 상단을 감싸고 상가 벽과 계단 쪽에는 하중 지지물을 세우지 않았다. 상가, 출입점, 보도와 차량 신호는 기존 청크와 표지를 계속 사용한다.

커튼월의 곡률과 유리 경사, 창 모듈 수, 층고, 저층 차양 및 정원의 크기, 업무실의 야간 점등은 사진과 지도를 바탕으로 추정했다. 특히 소유사 사진의 입구와 선큰 테라스는 지상 상가가 있는 게임 지형에 맞추어 상부 외장으로 표현했다. 고도별 충돌 하한이 없는 지도에서 저층 통행을 유지하려고 상층 충돌은 원래 건물 안쪽의 코어에만 적용했다. 지붕 외곽과 돌출부에는 별도 충돌이 없다.

원경용 저해상도 외곽은 동일한 원점과 높이를 따르며 네 면의 경사를 여덟 단으로 근사한다. 배경용 기존 공유 배치에 포함되고 상세 모델이 보일 때는 숨겨진다. 저층부 가림이나 원경 중복을 피하기 위해 월드의 배제 구역이나 서울 HLOD를 추가하지 않는다.

## 재생성

프로젝트 루트에서 아래 명령을 순서대로 실행한다. 메타데이터 적용은 이 타워 한 항목과 영어 이름만 갱신한다.

```sh
blender -b -t 1 --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/blender/gt_tower.py
node scripts/compress-heroes.mjs public/models/heroes/gangnam-gt-tower.glb
node scripts/watermark-assets.mjs --file public/models/heroes/gangnam-gt-tower.glb --id models/heroes/gangnam-gt-tower.glb
node scripts/fit-gt-tower.mjs
node scripts/fit-gt-tower.mjs --check
node tests/gangnam-gt-tower.mjs
```

배포본의 자산 지문 목록도 프로젝트 기준에 따라 갱신한다.
