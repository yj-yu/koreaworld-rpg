# Namsan-ri Five-story Stone Pagoda, Damyang / 담양 남산리 오층석탑

## Site and scale / 위치와 크기

The [Korea Heritage Service map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1123605060000&pageNo=1_1_1_1) identifies Namsan-ri 342 at approximately [126.991802, 35.319924] in WGS84 longitude and latitude. The [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0013816) reports 700 cm. The export uses this for the full surviving height. The 3.82 m square ground slab, course heights and all other dimensions are visual estimates. The origin is the slab center at Y=0. Local +Z faces the approach camera. Keep unplaced until the site center, grade and bearing are independently checked.

국가유산포털의 담양읍 남산리 342번지 위치는 경도 126.991802도, 위도 35.319924도다. 한국민족문화대백과사전의 높이 700 cm를 현존 석탑 전체에 적용했다. 바닥 한 변 3.82 m와 나머지 치수는 추정값이다. 원점은 바닥 중앙이며 +Y가 위쪽이고 +Z는 검토용 정면이다. 중심 좌표와 지면 높이, 방위 확인 전까지 배치하지 않는다.

## Visual checks / 형상 확인

The [KHS gallery](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123605060000&ctptUid=13898859670366200389) shows the field setting in view 1 and the silhouette against trees and sky in views 2 to 5. Camera bearings and capture dates were unavailable. The [approach render](damyang-namsanri-pagoda-approach.jpg) uses a 1.6 m eye height at roughly 17 m. Check the low single pedestal, the long first shaft and five shrinking eaves ending without a finial. The first roof spans 2.38 m across a 2.19 m pedestal cap. The wider stepped ground slabs visible in the [base detail](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453599939391041&type=T) are separate from that cap.

The [oblique render](damyang-namsanri-pagoda-soffit.jpg) looks up at the [first roof and second seat](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453609268394365&type=T). A convex course projects between two square steps. The corners rise above the level soffit. The [top view](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453611863395245&type=T) shows a central recess. The [fifth roof corner](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13984453613527395888&type=T) shows two mouths on adjacent faces. A straight 24 mm diagonal bore per corner is an estimate. Internal routing, losses at individual corners, chips, staining and the socket profile remain unresolved. No reference pixels are embedded.

국가유산청 사진 1에서 들판 입지를, 사진 2부터 5에서 낮은 단층 기단과 높은 첫 몸돌, 위로 갈수록 작아지는 지붕돌 다섯 장과 상륜부가 없는 모습을 대조했다. 촬영일과 방위는 확인되지 않았다. 정면 렌더에서 첫 지붕돌 폭 2.38 m가 기단 갑석 폭 2.19 m보다 넓다. 사선 렌더에서 각진 두 단 사이의 둥근 받침과 귀퉁이의 들림을 확인했다. 다섯째 지붕돌 윗면의 홈과 모서리 양면의 풍경공을 참고했다. 지름 24 mm의 사선 통로와 각 모서리의 보존 상태, 마모와 색은 추정이다.

Run `blender -b --python-exit-code 1 -P scripts/blender/gen_hero_damyang_namsanri_pagoda.py -- --review` to rebuild both views from the exported GLB. Probes checked all five roof profiles, 20 holes with solid margins and 120 shaft and pedestal positions. The focused check passed at 959,348 bytes, 13,888 triangles, one draw and a single 256 px procedural texture.

내보낸 GLB를 다시 불러와 지붕돌 다섯 장의 단면과 풍경공 20곳의 안팎, 몸돌과 기단 120곳을 검사했다. 파일은 959,348바이트이며 삼각형 13,888개, 드로 콜 1회, 절차적으로 만든 256픽셀 텍스처 한 장을 사용한다.

## Next revision / 다음 수정

At [Jecheon Hanbyeongnu](jecheon-cheongpung-hanbyeongnu.md), check the assumed symmetry of the far stair rail against the [18 October 2007 wing approach](https://commons.wikimedia.org/wiki/File:Korea-Jecheon-Cheongpung_Cultural_Properties_Center_Hanbyeong-nu_3309-07.JPG) and an opposite view of the relocated pavilion. Require a clear view of the step near the second column pair before changing the far rail. Retain the four-bay main front, three-bay wing and current ceiling of 1,277,072 bytes, 24,239 triangles and one draw.

다음은 제천 청풍 한벽루다. 2007년 10월 18일 익랑 사진과 이전 후 반대편 사진에서 계단 양쪽 난간의 대칭 여부를 확인한다. 둘째 기둥 쌍 부근의 단차가 보일 때만 수정한다. 본루 정면 네 칸과 익랑 세 칸을 유지하고 1,277,072바이트, 삼각형 24,239개, 드로 콜 1회를 넘지 않는다.
