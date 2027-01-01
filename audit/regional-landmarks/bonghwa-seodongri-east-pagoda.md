# Seodong-ri east pagoda, Bonghwa / 봉화 서동리 동탑

[Heritage map / 국가유산 지도](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123700520000)
[Heritage dimensions / 국가유산 크기](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123700520000&ctptUid=13898859667251200130)
[Academy of Korean Studies / 한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0024054)
[East oblique, before 2009 / 2009년 이전 동탑](https://devin.aks.ac.kr/image/d04c4f13-2d26-49a5-9b9e-de0c9839b800?preset=orig)
[Pair, capture date unconfirmed / 두 탑, 촬영일 미확인](https://www.heritage.go.kr/unisearch/images/treasure/2021040708491501.jpg)

The Academy places the two towers 13.5 m apart at Chunyang Middle School. It gives 3.85 m for the east tower and 3.94 m for the west. Only the east tower is modeled. The map pin at 128.91491045 E, 36.94729052 N covers the pair. Keep the asset unplaced until the east footing center, ground level and bearing are verified.

The heritage record lists 2820 by 3850 without identifying the width endpoints. The model assumes the width includes paving. The 2.82 m square apron, 2.41 m step, individual course heights and 1.24, 1.06 and 0.88 m eave spans are estimates. The east photograph shows a low square block above the third roof although both descriptions say only the west retains its original finial base. The model follows the visible outline. The block's date, original status and present condition need confirmation. The fence, underground structure and west tower are excluded.

한국민족문화대백과사전은 춘양중학교 교정에 있는 두 탑 사이를 13.5 m, 동탑 높이를 3.85 m, 서탑 높이를 3.94 m로 기록한다. 동탑만 제작했다. 동경 128.91491045도, 북위 36.94729052도는 두 탑의 대표 위치다. 동탑 중심과 지면 높이, 방위를 검증할 때까지 배치하지 않는다.

국가유산 기록의 가로 2820, 높이 3850 중 가로의 측정 범위는 불분명하다. 바닥 포장 폭 2.82 m와 그 위 단의 폭 2.41 m, 부재 높이, 지붕 폭 1.24, 1.06, 0.88 m는 추정이다. 두 설명에는 서탑에만 노반이 남았다고 하나 동탑 사진에도 낮은 네모꼴 돌이 보여 그 윤곽을 반영했다. 이 돌의 제작 시기와 원부재 여부, 현 상태는 미확인이다. 울타리와 지하 구조, 서탑은 제외했다.

## Blender verification / 블렌더 검증

[Approach / 전체](bonghwa-seodongri-east-pagoda-approach.jpg) and [lower cap / 아래 갑석](bonghwa-seodongri-east-pagoda-cap.jpg) use the reimported GLB. The first view follows the Academy photograph from the left, with a tall first body and two short upper bodies. The opposite oblique shows how the lower cap breaks back on the right, exposing the corner below. The two long cap slabs, rounded and square mouldings and single center strip on each pedestal face follow the Academy description. The fracture angle, hidden faces, joints and weathering are simplified. The cameras approximate the approaches.

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_bonghwa_seodongri_east_pagoda.py -- --review` to check the envelope and probe the twelve roof steps, three eaves, recessed fields, cut corner and low top block.

GLB를 다시 불러와 왼쪽 사선에서 사진처럼 긴 첫 몸돌과 짧은 위 두 층을 확인했다. 반대쪽에서는 아래 갑석 오른쪽이 깨져 밑돌 모서리가 드러난다. 긴 판석 두 장과 둥근 굄, 각진 굄, 기단 각 면의 가운데 기둥 하나를 백과사전 설명에 맞췄다. 광선으로 각 층 네 단씩 총 열두 단의 받침과 처마 세 곳, 기단과 몸돌의 새김, 깨진 부분, 꼭대기 돌을 검사했다. 파손 각도와 보이지 않는 면, 이음새, 풍화는 단순화했고 시점은 추정했다.

## Next revision / 다음 수정

At [Jecheon Hanbyeongnu](jecheon-cheongpung-hanbyeongnu.md), compare the two main corner arms and single stair wing arm in the [18 October 2007 approach](https://commons.wikimedia.org/wiki/File:Korea-Jecheon-Cheongpung_Cultural_Properties_Center_Hanbyeong-nu_3309-07.JPG) with the [2024 inspection, pp. 228 to 230](https://portal.nrich.go.kr/file_link/newFolder/1046/Report/20250417175413736_00003.pdf#page=229). Check the relocated four by three bay hall and wing silhouette before changing projections. Retain the limits of 1,209,640 bytes, 23,175 triangles and one draw.

다음 수정 대상은 제천 한벽루다. 2007년 10월 18일 사진과 2024년 조사 자료 228쪽부터 230쪽까지에서 본루 모서리의 두 살미와 익랑의 한 살미를 대조한다. 돌출 길이를 바꾸기 전 이건한 정면 네 칸, 측면 세 칸 본루와 익랑의 윤곽을 확인한다. 1,209,640바이트, 삼각형 23,175개와 그리기 1회 이내로 유지한다.
