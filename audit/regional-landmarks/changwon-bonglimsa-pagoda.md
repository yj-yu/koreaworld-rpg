# Bonglimsa Temple Site pagoda, Changwon / 창원 봉림사지 삼층석탑

Keep the model unplaced. The two location records differ by about 121 m. Neither establishes the footing center, grade or carved face bearing. The reported height is 2.70 m. The roof widths remain estimates.

배치는 보류한다. 두 위치 기록은 약 121 m 떨어져 있으며 어느 쪽도 탑의 중심, 지면 높이, 문비의 방위를 확정할 근거가 되지 않는다. 문헌에 기록된 높이는 2.70 m이며 지붕돌 너비는 추정값이다.

The exported GLB uses 535,524 bytes, 10,038 triangles, one draw call and no textures. The [school view](changwon-bonglimsa-pagoda-school-view.jpg) shows three diminishing roofs, with a rounded crown above them. After matching the height from the lowest rim to the tip, the middle and upper rims still appear 13.3% and 19.2% wider than in the photograph. The rim ratio alone cannot establish either width. The [second-story carving](changwon-bonglimsa-pagoda-second-story-door.jpg) is visible in the oblique view.

GLB 용량은 535,524바이트이며 삼각형 10,038개와 드로 콜 1회를 사용한다. 텍스처는 없다. [학교 시점](changwon-bonglimsa-pagoda-school-view.jpg)에서 위로 갈수록 좁아지는 세 지붕돌과 둥근 머리장식이 보인다. 일층 처마부터 꼭대기까지의 높이를 사진에 맞춰도 이층과 삼층 처마는 각각 13.3%, 19.2% 넓게 보인다. 두 처마의 폭 비율만으로는 실제 너비를 알 수 없다. [사선 시점](changwon-bonglimsa-pagoda-second-story-door.jpg)에서 이층 몸돌의 문비를 확인할 수 있다.

[Site and dimensions](#site-and-dimensions) | [Roof widths and support counts](#roof-evidence) | [Scale trials](#width-fit) | [Run the checks](#verify-glb) | [Next revision](#next-site)

[현 소재지와 치수](#site-ko) | [지붕돌 폭과 받침 단수](#roof-evidence) | [축척 검토](#width-fit) | [검사 실행](#verify-glb) | [다음 수정](#next-site)

## Visual checks / 형태 확인

| Feature / 확인 대상 | Earlier model / 수정 전 | Current GLB / 현재 모델 | Reference / 근거 |
| --- | --- | --- | --- |
| First-story repair / 초층 보수 흔적 | [Before / 수정 전](changwon-bonglimsa-pagoda-repair-before.jpg) | [After / 수정 후](changwon-bonglimsa-pagoda-school-view.jpg) | [KHS school view, date unknown / 국가유산청 학교 전경, 촬영일 미상](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) |
| Roof taper and crown / 지붕돌 폭의 변화와 머리장식 | [School view / 학교 시점](changwon-bonglimsa-pagoda-school-taper-before.jpg) | [School view / 학교 시점](changwon-bonglimsa-pagoda-school-view.jpg) | [KHS, date unknown / 국가유산청, 촬영일 미상](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) |
| Second-story door and roof supports / 이층 문비와 지붕돌 받침 | [Oblique / 사선](changwon-bonglimsa-pagoda-block-before.jpg) | [Oblique / 사선](changwon-bonglimsa-pagoda-second-story-door.jpg) | [Academy of Korean Studies / 한국학중앙연구원, 2017-10-14](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) |

Compare the upper rim against the middle rim in the 556 x 800 school views. The 5 mm change in modeled span is small at this distance. In the 850 x 566 obliques, use the near corner of the carved block to see how much more stone is exposed between the roof below and the four ledges above. The corner height increased from about 37% to 46% of the projected block width. The Academy photograph gives about 48%.

556 x 800 학교 전경에서는 이층 처마를 기준으로 삼층 처마의 폭을 비교한다. 모델에서 줄인 5 mm는 이 거리에서 눈에 잘 띄지 않는다. 850 x 566 사선 화면에서는 아래 지붕돌과 위쪽 받침 네 단 사이로 드러난 이층 몸돌의 가까운 모서리를 비교한다. 화면상 몸돌 폭에 대한 모서리 높이의 비율은 약 37%에서 46%로 늘었다. 한국학중앙연구원 사진에서는 약 48%다.

In the fixed school view the previously plain panel now shows a faint line rising to the right between the first-story pilasters. It remains visible in the [low approach](changwon-bonglimsa-pagoda-approach.jpg). The [Academy](https://encykorea.aks.ac.kr/Article/E0054097) records two rejoined fragments. The line's tone, width and position are estimates. The surface stays flush and the mark stops at the pilasters because the photographs do not resolve its return.

학교 전경과 같은 시점에서 수정 전에는 밋밋했던 초층 몸돌에 오른쪽으로 올라가는 옅은 선이 보인다. [낮은 시점](changwon-bonglimsa-pagoda-approach.jpg)에서도 확인했다. [한국학중앙연구원](https://encykorea.aks.ac.kr/Article/E0054097)은 두 조각을 다시 붙였다고 기록한다. 선의 명암과 폭, 위치는 추정이다. 표면에 홈을 파지 않았고 모서리 너머의 경로가 불분명해 기둥 사이만 표현했다.

The [earlier repair](changwon-bonglimsa-pagoda-repair-height-before.jpg) sat low at the right pilaster. Using the exposed first story at column 240 as a scale, the left, middle and right samples projected to rows 537, 528 and 519 in the [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg). The [adjusted line](changwon-bonglimsa-pagoda-school-view.jpg) projects to 534, 523 and 512, near the visually estimated rows 534, 523 and 512. The five-pixel tolerance allows for shadow and wear. This comparison checks the fit to the same image used for modeling.

[수정 전 보수선](changwon-bonglimsa-pagoda-repair-height-before.jpg)은 오른쪽 모서리 기둥 가까이에서 낮게 보였다. 240열에서 보이는 초층 몸돌 높이를 기준으로 [학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에 맞춰 환산하면 왼쪽, 가운데, 오른쪽 표본은 각각 537, 528, 519행이었다. [수정 후](changwon-bonglimsa-pagoda-school-view.jpg)에는 사진에서 눈으로 추정한 534, 523, 512행에 가깝다. 그늘과 마모를 고려해 오차를 5픽셀까지 허용했다. 모델링에 사용한 같은 사진과의 일치도를 확인한 값이다.

After GLB reimport, seven samples along the repair rise from 0.715 to 0.836 m above the model base. Each has a lower green channel value than the vertices directly above and below it and stays flush with the tapered face within 0.001 mm. This checks the exported color and surface. The photo does not establish the height or depth of the repair.

GLB를 다시 불러와 보수선을 따라 일곱 곳을 검사했다. 왼쪽에서 오른쪽으로 모델 바닥 기준 0.715 m에서 0.836 m까지 높아졌다. 각 지점의 녹색 채널 값은 바로 위아래 정점보다 낮았고 몸돌의 경사면과의 차이는 0.001 mm 이내였다. 내보낸 모델의 색과 표면을 검사한 값이며 사진으로 실제 보수선의 높이나 깊이를 알 수 없다.

The earlier views show a faceted crown and a door outline on only one visible face. The current views show a smoother crown and a fainter outline on the adjoining face. The cameras differ. Use the school projection below to compare widths. The oblique supports four ledges under the middle roof, but it cannot establish the count under the lowest roof.

수정 전에는 둥근 머리장식의 각진 면이 두드러지고 보이는 두 면 중 한 면에만 문비 윤곽이 있었다. 현재 모델은 머리장식이 더 매끄럽고 인접한 면에도 희미한 윤곽이 보인다. 전후 시점이 달라 폭은 아래 학교 시점의 투영값으로 비교했다. 사선 사진에서 이층 지붕돌 받침은 네 단으로 보이지만 초층 받침 수는 확인할 수 없다.

In the [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig), the stepped supports turn the corner above the carved door. In the [850 by 566 render](changwon-bonglimsa-pagoda-second-story-door.jpg), rays through the centers of pixels in columns 333 and 563 first hit four separate vertical bands on each face. Each band covers six or seven consecutive rows. This checks visibility at this camera angle. It cannot settle the conflicting written counts for the lowest roof.

[한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 문비 위의 지붕돌 받침은 모서리를 돌아 이어진다. [850 x 566 렌더](changwon-bonglimsa-pagoda-second-story-door.jpg)의 333열과 563열에서 픽셀 중심을 지나는 광선이 가장 먼저 닿는 면을 확인했다. 두 면 모두 받침의 수직면 네 단이 서로 떨어져 보이며 각 단은 6행 또는 7행에 걸쳐 연속으로 나타난다. 이 시점에서 이층 받침의 가시성을 확인한 결과로, 기록이 엇갈리는 초층 받침 수는 판단할 수 없다.

### Earlier detail views / 세부 형태 대조

Use the corner of the second story to align the older 850 x 720 views with the current 850 x 566 oblique. The carved face occupies a different side of the frame. Compare the roof profile and the way the ledges wrap around the corner. The change in viewpoint prevents a direct comparison of pixel widths.

이전 850 x 720 화면과 현재 850 x 566 사선 화면은 이층 몸돌 모서리를 기준으로 맞춰 본다. 문비가 보이는 면의 화면상 위치가 다르다. 지붕돌 윤곽과 받침이 모서리를 돌아 이어지는 모양을 비교한다. 시점이 달라 픽셀 너비를 직접 비교할 수 없다.

| Current GLB / 현재 모델 | Earlier views / 수정 전 |
| --- | --- |
| [Approach / 전경](changwon-bonglimsa-pagoda-approach.jpg) | [Finial / 머리장식](changwon-bonglimsa-pagoda-finial-before.jpg), [Collar / 받침돌](changwon-bonglimsa-pagoda-collar-before.jpg) |
| [Crown / 상륜부](changwon-bonglimsa-pagoda-crown-detail.jpg) | [Profile / 윤곽](changwon-bonglimsa-pagoda-finial-profile-before.jpg), [Foot / 밑부분](changwon-bonglimsa-pagoda-crown-foot-before.jpg), [Joint / 이음부](changwon-bonglimsa-pagoda-collar-joint-before.jpg) |
| [Middle roof / 이층 지붕돌](changwon-bonglimsa-pagoda-second-story-door.jpg) | [Slope / 경사](changwon-bonglimsa-pagoda-slope-before.jpg), [Hip / 내림마루](changwon-bonglimsa-pagoda-middle-hip-before.jpg), [Corner rise / 추녀 들림](changwon-bonglimsa-pagoda-middle-eave-sweep-before.jpg), [Rim / 처마](changwon-bonglimsa-pagoda-eave-before.jpg), [Edge wear / 가장자리 마모](changwon-bonglimsa-pagoda-eave-ripple-before.jpg) |
| [Stone detail / 석재 세부](changwon-bonglimsa-pagoda-second-story-door.jpg) | [Door height / 문비 높이](changwon-bonglimsa-pagoda-door-height-before.jpg), [Upper joint / 삼층 이음부](changwon-bonglimsa-pagoda-upper-body-joint-before.jpg), [Rim shading / 처마 음영](changwon-bonglimsa-pagoda-rim-shading-before.jpg), [Surface / 표면](changwon-bonglimsa-pagoda-surface-before.jpg) |

### Roof extents in the GLB / GLB 지붕돌 외곽

The school photograph obscures both ends of the lowest roof. To check all three outlines independently of camera angle, Blender isolated each roof after import and measured its outermost vertices in four horizontal directions. All twelve limits were within 1 mm of the estimated half spans of 0.540, 0.490 and 0.3925 m, from bottom to top. This verifies the exported shape only. The rear edges and actual spans still need a measured plan.

학교 사진에서는 초층 처마 양끝이 가려진다. 촬영 각도와 관계없이 세 지붕돌의 외곽을 확인하기 위해 블렌더로 GLB를 다시 불러와 지붕돌을 각각 분리하고 수평 네 방향의 끝점을 쟀다. 열두 곳 모두 중심축에서 잰 거리가 아래층부터 추정한 반폭 0.540 m, 0.490 m, 0.3925 m와 1 mm 이내로 일치했다. 내보낸 모델의 형상을 확인한 결과이며 뒤쪽 처마와 실제 폭을 확인하려면 실측 평면도가 필요하다.

The [KHS description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) gives four support courses per roof. The [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows the ledges continuing around the near corner above the carved door. To check for a bevel hidden by the side profile, Blender cast 144 additional rays upward against the isolated roofs. At each of 48 ledge corners, the three underside samples at offsets of 4, 7 and 10 mm along both axes fell within 1 mm of the modeled level. This checks the modeled returns. The lowest underside and rear corners remain estimates.

[국가유산청 기록](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)은 각 지붕돌의 받침을 네 단으로 설명한다. [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서는 문비 위 받침이 앞쪽 모서리를 돌아 이어진다. 옆에서 보이지 않는 모서리 밑면의 경사를 확인하려고 지붕돌을 분리해 아래에서 위로 광선 144개를 추가로 쏘았다. 받침 모서리 48곳에서 두 축을 따라 각각 4, 7, 10 mm 떨어진 세 점의 높이가 모두 모델의 단별 기준 높이와 1 mm 이내로 일치했다. 초층 밑면과 뒤쪽 모서리의 실제 형태는 여전히 추정이다.

<a id="roof-evidence"></a>

### Limits of the comparison / 대조의 한계

| Roof / 지붕돌 | Photo (px) / 사진 | Render (px) / 렌더 | Raw difference / 원본 차이 | At equal height (px) / 높이를 맞춘 폭 | Difference at equal height / 보정 후 차이 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Middle / 이층 | 168 | 197.93 | +17.8% | 190.40 | +13.3% |
| Upper / 삼층 | 128 | 158.59 | +23.9% | 152.56 | +19.2% |

Both frames are 556 by 800 pixels. The span from the lowest rim to the tip measures about 305 px in the photograph and 317.07 px in Blender. Multiply each projected render width by 305 / 317.07 to reproduce the comparison in the manifest. The percentages use the photographed width as the denominator. A dimensioned elevation would resolve the actual widths.

The middle roof shows four support ledges in the oblique view. The same count on the other roofs follows the [KHS account](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453). The [Academy text](https://encykorea.aks.ac.kr/Article/E0054097) describes three per roof. The [upper roof close-up](https://12977705.tistory.com/8728075?category=524494) shows the rounded crown directly above the roof, identifying the third story. Count from the pale joint above the body toward the eave on the sunlit left face. The photograph shows four ledges turning the corner. The same four steps are visible head-on in the [Blender close-up](changwon-bonglimsa-pagoda-crown-detail.jpg). The dark channel farther out under the rim is a drip groove, excluded from the count and the model. A clear underside view of the lowest roof is still needed.

두 화면은 모두 556 x 800픽셀이다. 일층 처마부터 꼭대기까지의 높이는 사진에서 약 305픽셀, 렌더에서 317.07픽셀이다. 렌더의 처마 폭에 305 / 317.07을 곱하면 매니페스트와 같은 기준으로 비교할 수 있다. 차이는 사진의 폭을 기준으로 계산했다. 실제 너비를 확인하려면 실측 입면도가 필요하다. 사선 사진에서 이층 받침은 네 단으로 보인다. 나머지 층은 [국가유산청 설명](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)을 따라 네 단으로 모델링했다. [한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0054097)은 각 층의 받침을 세 단으로 기록한다. 그러나 [삼층 근접 사진](https://12977705.tistory.com/8728075?category=524494)에서는 지붕돌 바로 위에 둥근 상륜부가 보여 삼층임을 알 수 있다. 햇빛을 받는 왼쪽 면에서 몸돌 위의 밝은 이음부부터 처마 쪽으로 세면 네 단이 모서리를 돌아 이어진다. [블렌더 근접 화면](changwon-bonglimsa-pagoda-crown-detail.jpg)에서는 같은 네 단을 정면에서 볼 수 있다. 바깥쪽의 어두운 홈은 절수구로, 받침 수에서 제외했고 모델에도 생략했다. 초층 지붕돌 밑면은 가까이 찍은 사진이 필요하다.

The fixed school camera places the three front rim centers at rows 481.3, 357.4 and 250.7 from the bottom roof upward. Relative to rows 470, 354 and 260 in the [school photo](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg), the lowest rim sits 11.3 pixels low and the highest 9.3 pixels high. The check caps the absolute differences at 12, 4 and 10 pixels and the two span differences above at 30 and 32 pixels. These limits flag drift in this view only. Foliage hides the lowest roof ends.

학교 시점을 고정하면 아래층부터 처마 중앙이 화면 위에서 481.3, 357.4, 250.7행에 놓인다. [학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)의 470, 354, 260행과 비교하면 초층은 11.3픽셀 낮고 삼층은 9.3픽셀 높다. 이 시점에서 차이가 커지는지 확인하기 위해 각 층의 위치 차이는 12, 4, 10픽셀 이내로, 위 표의 두 폭 차이는 30, 32픽셀 이내로 제한한다. 초층 처마 양끝은 나뭇가지에 가려 폭 비교에서 제외했다.

### Exposed body heights / 몸돌이 드러난 높이

Column 240 in the [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) passes left of the marker. From bottom to top the bodies appear at roughly rows 495 to 582, 382 to 426 and 287 to 321. Shadows obscure the joints. In the [fixed render](changwon-bonglimsa-pagoda-school-view.jpg), 350 rays down that column find continuous faces at rows 504 to 602, 382 to 443 and 276 to 318. The exposed heights are 99, 62 and 43 pixels against about 88, 45 and 35. The middle body also looks too tall in this view. Changing roof widths alone would leave this difference unresolved. The upper and lower edges differ from the photograph by +9 and +20, 0 and +17, then -11 and -3 pixels. Positive values mean lower in the frame. Blender checks each edge as well as the exposed height, allowing two pixels beyond each absolute difference. This catches a vertical shift that leaves the height unchanged.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)의 240열은 표지석 왼쪽을 지난다. 아래층부터 몸돌이 보이는 범위는 약 495~582행, 382~426행, 287~321행이다. 그림자 때문에 이음부 경계는 불분명하다. [같은 시점의 렌더](changwon-bonglimsa-pagoda-school-view.jpg)에서 이 열에 광선 350개를 쏘면 504~602행, 382~443행, 276~318행에 몸돌이 끊김 없이 보인다. 높이는 사진에서 약 88, 45, 35픽셀이고 모델에서 99, 62, 43픽셀이다. 이층 몸돌도 높게 보여 지붕돌 폭만 고쳐서는 차이가 남는다. 사진과 비교한 위아래 경계의 차이는 아래층부터 +9와 +20, 0과 +17, -11과 -3픽셀이다. 양수는 화면에서 더 낮다는 뜻이다. 높이가 그대로인 채 위아래로 이동한 경우도 찾도록 각 경계와 노출 높이를 따로 검사한다. 각 차이의 절댓값에 2픽셀의 여유를 둔다.

At row 405 and column 240, the exposed second story has a projected width divided by height of 121/62 = 1.95 in Blender and about 100/45 = 2.22 in the school photograph. Narrowing the entire image to match the middle rim at fixed height would reduce the rendered ratio to 1.72 (1.95/1.133). Shadow matters here. Moving each horizontal joint three pixels outward gives 100/51 = 1.96, close to the render. A level view with both joints clearly lit or a measured body width and height would distinguish stone proportions from shadow and camera effects.

405행의 폭을 240열의 높이로 나누면 이층 몸돌의 가로세로비는 블렌더에서 121/62 = 1.95, 학교 사진에서 약 100/45 = 2.22다. 높이를 유지하고 이층 처마에 맞춰 화면 전체의 폭을 줄이면 렌더의 비율은 1.72(1.95/1.133)로 더 작아진다. 다만 그림자에 가린 위아래 이음선을 바깥쪽으로 각각 3픽셀 옮겨 읽으면 100/51 = 1.96으로 렌더와 가깝다. 실제 비례와 그림자 및 시점의 영향을 구분하려면 두 이음선에 빛이 고르게 드는 수평 정면 사진이나 몸돌의 폭과 높이 실측값이 필요하다.

### Roof alignment / 지붕돌 좌우 위치

The [school photo](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) and [Blender view](changwon-bonglimsa-pagoda-school-view.jpg) show both ends of the middle and upper roofs. For each roof, divide the visible overhang on each side by the projected body width below it. The photo columns below run from the left rim to the left and right body edges and then the right rim. Body rows count from the top. The lowest roof is partly hidden by foliage.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)과 [블렌더 화면](changwon-bonglimsa-pagoda-school-view.jpg)에서 지붕돌 양끝이 몸돌 밖으로 나온 길이를 각각 몸돌 폭으로 나눴다. 사진의 가로 좌표는 왼쪽 처마 끝, 몸돌 왼쪽과 오른쪽, 오른쪽 처마 끝 순서다. 몸돌의 행은 위에서부터 센다. 일층은 나뭇잎에 가려 제외했다.

| Roof / 층 | Photo columns (px) / 가로 좌표 | Body row / 몸돌 행 | Photo L, R / 사진 좌우 | GLB L, R / 모델 좌우 |
| --- | --- | ---: | --- | --- |
| Middle / 이층 | 180, 210, 310, 348 | 405 | 0.30, 0.38 | 0.293, 0.343 |
| Upper / 삼층 | 194, 218, 298, 322 | 304 | 0.30, 0.30 | 0.274, 0.312 |

All four ratios fall inside the ranges obtained by allowing two pixels per photo edge. The largest difference is on the right of the middle roof. This checks lateral alignment within the estimated view. The absolute width differences above remain unresolved.

사진 경계마다 2픽셀의 오차를 허용하면 네 비율 모두 범위 안에 든다. 차이가 가장 큰 곳은 이층 오른쪽이다. 추정 시점에서 좌우 위치를 확인한 결과이며 앞서 확인한 전체 폭 차이는 남아 있다.

## Ground contact / 지면 접촉면

The [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) shows a low stone below the sloping cap. The marker and foliage hide parts of its lower edge. In the model the footing widens from 1.42 m square at ground level to 1.48 m square at a height of 24 mm. Blender summed the reimported triangles on the ground plane and checked all four limits. The contact area is 2.0164 m², centered on the origin. Both widths and the bevel height are estimates. A survey must locate the stone separately from the surrounding pad.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 경사진 갑석 아래에 낮은 돌이 보인다. 표지석과 수풀에 가려 아래쪽 가장자리 일부는 보이지 않는다. 모델에서 이 돌의 한 변은 지면에서 1.42 m이고 높이 24 mm에서 1.48 m로 넓어진다. 블렌더로 다시 불러와 지면에 놓인 삼각형의 면적을 더하고 네 방향의 끝점을 확인했다. 접촉면은 원점 중심의 정사각형이며 면적은 2.0164 m²다. 두 너비와 모따기 높이는 추정값이다. 배치 전에 주변 바닥과 구분해 돌의 위치를 실측해야 한다.

## Site and dimensions

The pagoda was moved to Sangbuk Elementary School in 1960. The reconstruction covers the stones visible at the school above their contact plane. The surrounding pad, marker and fence are outside the model. The 1995 to 1998 excavation at the original temple site identified an upper-base facing stone and a lower-base capstone as parts of the relocated pagoda. The model covers the schoolyard assembly visible in the reference photographs. [Academy of Korean Studies](https://encykorea.aks.ac.kr/Article/E0054097) [Excavation summary](https://www.nrich.go.kr/gaya/page.do?menuIdx=746)

The Korea Heritage Service locator gives the provisional origin [128.65266473461, 35.2459410051332], in WGS84 longitude and latitude. The local heritage dataset mirror gives [128.653281, 35.246904], about 121 m away. The model remains unplaced pending confirmation of the footing center, ground elevation and bearing of the carved face. The GLB uses meters, a centered base at Y=0, +Y up and a carved face toward +Z. [KHS designation map](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113800260000) [Local dataset mirror](https://kor.clubrichtour.co.kr/bbs/board.php?bo_table=public_nvpc_cltur&wr_id=896)

The [Academy’s temple site entry](https://encykorea.aks.ac.kr/Article/E0023853) identifies the 2.70 m schoolyard pagoda as granite. The same entry gives a width of 79 cm, a height of 48 cm and corner pilasters 16 cm wide for a body stone left at the original site. Those measurements cannot establish the scale of the relocated assembly or validate the estimated 78.5 cm upper roof span.

The Academy records a total height of 2.70 m. Only parts of the original base survive. The two steps supporting the first story are carved into one capstone. They do not establish the dimensions of the original base tiers. The square footing measures 1.42 m per side at ground level in the model and reaches its maximum width of 1.48 m at Y=0.024 m. These footing dimensions, roof spans of 1.08, 0.98 and 0.785 m from bottom to top, and nominal 4 mm depth along the top and sides of the door incision are photo-based modeling estimates. The modeled lower groove varies from 1.0 mm near the left quarter to 4.0 mm where it meets the jambs. Roof sections, joint thicknesses and surface colors are also estimates. [Academy construction account](https://encykorea.aks.ac.kr/Article/E0054097)

Changwon’s 2023 excavation briefing independently identifies the school as the location of the relocated three-story pagoda. The briefing concerns the original temple site and gives no coordinates for the pagoda’s footing at the school. [Excavation briefing coverage](https://www.knnews.co.kr/news/articleView.php?idxno=1406528) The [8 September 2026 report in Gyeongnam Shinmun](https://www.knnews.co.kr/news/articleView.php?idxno=1550390) ([Daum copy](https://v.daum.net/v/20260908133115961)) distinguishes the three-story pagoda at Sangbuk Elementary School from the monk’s stupa and stele at the National Museum of Korea. The school name alone cannot resolve the two map points or establish the bearing.

The [KHS designation record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) and the Gyeongsangnam-do heritage inventory agree on the school address at 13-13 Jigwi-ro 60beon-gil, Uichang-gu, Changwon (Bonggok-dong). The inventory entry leaves the footing center, grade and carved-face bearing unresolved. [Provincial heritage inventory](https://www.data.go.kr/data/15056110/fileData.do)

## Reference comparison

The low inspection view uses an estimated 0.79 m eye height above the base to expose the lowest roof's underside. The school photograph shows more of its upper slope. The camera pose is approximate. The Academy's undated archival photograph shows a tapered crown, while the school approach shows a rounded one. The school view guides the modeled crown. [Academy archival view](https://devin.aks.ac.kr/image/a79a2565-739e-4690-b0d9-3f79377a8e09?preset=orig) [KHS school approach](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)

- The KHS approach and the Blender approach both show a tall first-story body, three stacked roofs and a rounded crown. The modeled first-to-second roof-width reduction is more pronounced than it appears in the photo, where foliage hides part of the lowest rim and a marker obscures the footing. The low Blender view shows more of the underside and a smoother, more continuous eave edge. The school photo shows irregular losses along the rim, especially on the lowest roof. The silhouette check supports the story arrangement and crown shape. It leaves the precise roof profile and chipped edge unresolved. A clear elevation or measured sections would help distinguish differences in profile from camera angle. [KHS approach, capture date unknown](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) [Blender approach](changwon-bonglimsa-pagoda-approach.jpg)
- The 2017 Academy oblique places the shallow rectangular door incision on the second-story body, beneath the raised corner and four visible corbel ledges. The reimported GLB reproduces that arrangement. Its incision is more even, its corner upturn broader, and its bedding joint smoother than in the photo. The Academy text describes three ledges, whereas the KHS record describes four. The model follows the KHS count. [KHS construction record](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) The Academy oblique supports it on the middle roof, and a field close-up supports it on the upper roof. The lowest roof needs a clear underside photograph. The complete path and section of the upper drip groove are unresolved, and the model omits it. [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) [Upper roof field photograph](https://12977705.tistory.com/8728075?category=524494) [Blender oblique](changwon-bonglimsa-pagoda-second-story-door.jpg) [Blender crown](changwon-bonglimsa-pagoda-crown-detail.jpg)

The [Academy oblique, 14 October 2017](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows the second-story block from about x=320 to 955 in a 1200 px frame. The corner at about x=730 puts 65% of the visible width on the left. In the [41 mm view](changwon-bonglimsa-pagoda-oblique-framing-before.jpg), the block fills 47% of the frame and the left face occupies 60% of the block. The [48 mm view](changwon-bonglimsa-pagoda-second-story-door.jpg) brings those fractions to 54% and 64%, close to the photograph’s 53% and 65%. The middle roof spans 88% of the frame against about 89% in the photograph. The four ledges continue around the corner above both incisions. The shoulder still looks rounder.

The near vertical corner runs from about y=410 to 715 in the photograph, about 48% of the projected block width. It occupies only about 37% in the [baseline oblique](changwon-bonglimsa-pagoda-block-before.jpg). Lowering the estimated seat by 60 mm and recentering both outlines brings the visible ratio to about 46% in the [revised oblique](changwon-bonglimsa-pagoda-second-story-door.jpg). The camera position and lens are unchanged. A vertical framing shift keeps the lower joint visible. The full edge including hidden overlap measures 49%. To isolate the visible portion, 320 rays from the oblique camera sample the front face 1 mm inside the corner at 1 mm height intervals. The uninterrupted visible segment projects to 214 px across a block width of 461 px (46.5%). The shallower lowest roof slope is visible in the [original approach](changwon-bonglimsa-pagoda-proportion-before.jpg) and [revised approach](changwon-bonglimsa-pagoda-approach.jpg) comparison. All three projected roof widths remain unchanged. The camera is estimated, so these checks cannot establish the stone dimensions.

The baseline approach render had a nearly continuous lowest rim. The updated approach from the same camera shows two shallow recesses interrupting the edge. The lowest front rim now has two localized recesses with estimated peak setbacks of 32 and 24 mm. The school photograph shows irregular rim loss. The exact extent and lateral position of each recess remain estimates. Foliage obscures the adjacent edge. Three extra ray probes compare the two recessed patches with the intact center. [KHS school approach](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) [Updated Blender approach](changwon-bonglimsa-pagoda-approach.jpg)

A field report published on 18 May 2015 shows the school facade behind the pagoda, the rounded crown and the relative widths of the three roofs from another angle. Its close-up shows the broad, shallow second-story incision. The upper-roof underside photo shows a drip groove near the rim. The photo leaves the groove cross section and the lowest roof ledges unresolved. The capture dates are unknown. [School field photographs](https://hanulh.tistory.com/724)

The Academy oblique shows a distinct diagonal hip from the upper body toward the near eave corner. In the baseline render it faded into the rounded shoulder. In the revised render from the same camera, the break in slope reads more clearly above the rim. The revised shoulder concentrates its rise near the diagonal without changing the eave outline. Vertical rays through the shoulder midpoint and corner measure about 41 mm of rise in the revised mesh, up from 32 mm. These are modeled values. The stone remains smoother than the photographed surface, and a measured section is needed to calibrate the rise. [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) [Revised Blender oblique](changwon-bonglimsa-pagoda-oblique-framing-before.jpg)

The [Academy oblique of 14 October 2017](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows the lower edge of the middle lip near row 315 at the shared corner, about 365 on the front and 350 on the shaded return. In the [Blender oblique](changwon-bonglimsa-pagoda-second-story-door.jpg), projecting the inset edge near x=293, 738 and 985 on a 1200 px wide frame and normalizing to the photograph's 1066 px rim span gives rises of 41 and 47 px. The photo suggests about 50 and 35 px. Both faces turn upward, but the model reverses which side rises more. A reading allowance of 8 px per endpoint covers both differences. Shadow, wear and the estimated camera make this comparison insufficient to justify an asymmetric cut.

[2017년 10월 14일 한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 이층 처마 아랫선은 앞면과 옆면에서 공통 모서리까지 각각 약 50픽셀과 35픽셀 올라간다. [블렌더 사선 화면](changwon-bonglimsa-pagoda-second-story-door.jpg)을 사진의 처마 폭 1066픽셀에 맞춰 환산하면 41픽셀과 47픽셀이다. 두 면 모두 모서리로 갈수록 높아지지만 더 많이 올라가는 쪽은 사진과 반대다. 각 끝점의 판독 오차를 8픽셀로 잡으면 두 차이 모두 허용 범위 안이다. 그늘과 마모, 추정한 촬영 각도 때문에 양쪽을 다르게 깎을 근거는 부족하다.

The Academy records that the first-story body was repaired from two broken pieces. The school approach shows a dark mark across the body, but this view does not establish the full path or profile of the repair seam. The model uses vertex color between the pilasters for the visible segment only. Close views of the exposed faces would help trace it. [Academy construction account](https://encykorea.aks.ac.kr/Article/E0054097)

Kim Hwan-dae's close-up, dated 8 March 2009 in the published JPEG's EXIF metadata, independently confirms the shallow, broad outline of the second-story door. Its top and right edges read more clearly than its worn lower edge. The Academy front close-up also shows a softer trace across the lower left and center. The baseline render had a uniform 4 mm deep bottom groove. The same camera now shows a fainter lower trace, with residual depths of 1.0, 1.6 and 2.8 mm sampled left to right. A scan at 1 mm intervals across the reimported face found a continuous groove at all 361 points between the jamb centers, including both ends. The three interior samples lie 90 mm left of center, at center and 90 mm right of center. The top and sides retain their nominal estimated 4 mm depth. [Academy front close-up](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) [Blender baseline](changwon-bonglimsa-pagoda-door-wear-before.jpg) A close view under raking light or a measured surface profile would help distinguish a surviving incision from surface wear and calibrate its depth. The photo shows the second-story block and does not resolve the first-story repair seam or the lowest roof's ledge count. [OhmyNews field report](https://m.ohmynews.com/NWS_Web/Mobile/at_pg.aspx?CNTN_CD=A0001086109) [Door photograph](https://ojsfile.ohmynews.com/STD_IMG_FILE/2009/0312/IE001027059_STD.jpg) [Blender face-on render](changwon-bonglimsa-pagoda-door-face.jpg)

The Academy oblique of 14 October 2017 shows a horizontal line and two vertical traces on the shaded face to the right of the carved block’s near corner. That face was blank in the baseline. The same view now shows a shallow, open-bottom outline on local +X. Its 360 mm width and 1 to 3 mm relief are estimates. Five rays check the three recessed edges, flush center and uncut lower edge. At 1 mm intervals, all 361 samples along each lintel showed a recess deeper than 0.5 mm from jamb to jamb. At the height of the worn front sill, all 333 samples between the inner shoulders on +X stayed within 0.3 mm of the flat face. These tolerances check the exported mesh only. The missing side sill is a modeling choice while the lower edge remains unclear. A square-on view under raking light is needed to resolve the bottom and distinguish wear from carving. The relative face is visible in the photograph, but its compass bearing is unknown. [Before](changwon-bonglimsa-pagoda-adjoining-face-before.jpg) [After](changwon-bonglimsa-pagoda-second-story-door.jpg) [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)

An OhmyNews detail published in 2004 shows rectangular traces on two adjoining faces of the second-story stone. The new comparison strengthens the evidence for a second outline, but the close crop leaves its orientation relative to the modeled face unresolved. A schoolyard elevation published in 2011 shows a diagonal line across one first-story face that is consistent with the documented repair. It is visible below the lowest roof, and rises toward the right in the school view. A second view tied to that face is needed to establish where the line turns the corner, and close raking light would help distinguish the seam profile from nearby cracks. Both publication dates are known; capture dates are unverified. [2004 detail](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0000205335) [2011 elevations](https://4242.net/562)

Two KHS archival schoolyard photographs corroborate the rounded crown and the repair line on the first-story block. The elevation shows a diagonal line meeting a near-vertical segment. An oblique shows an irregular line reaching the near corner. The scans carry February 2016 digitization metadata. The original capture date, seam depth, full path and bearing remain unverified. The geometry retains its continuous first-story surface pending closer photographs that distinguish the repair from adjacent cracks. [KHS archival elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T) [KHS archival oblique](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343969202717&type=T)

An additional KHS side photograph shows the rounded crown, three separate roof stones and the first-story line near the corner, with the schoolyard and sign frame visible. Its higher viewpoint exposes the roof slopes and supports the silhouette seen in the lower Blender approach. It leaves the repair depth, full path and carved-face bearing unresolved. The original capture date is unknown. [KHS side photograph](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898235954459515969&type=T)

The [Academy construction account](https://encykorea.aks.ac.kr/Article/E0054097) identifies two square steps on the capstone and corner pilasters on the first story. In the reimported model, the two steps have half-widths of 0.425 and 0.400 m at heights of 0.377 and 0.410 m. At each height, rays to all four face centers and four corners agree with the estimated square profile within 1 mm. At 0.70 m, probes on each of the four faces find both corner pilasters about 9 mm proud of the central panel. At 50 heights from 0.44 to 0.93 m in 10 mm steps, both edges of every face project between 2 and 15 mm beyond the panel at the same height. This checks that the pilasters extend from the seat to the roof within the sampled interval. The relief and symmetry are estimates.

The [Academy account](https://encykorea.aks.ac.kr/Article/E0054097) describes four distinct diagonal ridges on the sloping capstone below the first story. In the reimported GLB, 24 downward rays cross each diagonal at two distances. All eight sections show a crest more than 7 mm above both flanks, and each ridge slopes down toward its outer corner. The relief threshold checks the estimated mesh only. The account gives no measured slope.

The [Academy description](https://encykorea.aks.ac.kr/Article/E0054097) describes nearly level eaves turning up near the corners. Sixty upward rays sampled the undersides on all four sides at 97% of each roof’s half span from the axis. At 20% of that distance to either side of center, heights differed from center by at most 1.7 mm. At 90%, all 24 near-corner samples rose by 18.96 to 30.20 mm. On the front, the left and right rises were 26.3 and 29.2 mm on the lower roof, 26.8 and 27.8 mm on the middle roof, and 19.4 and 20.7 mm on the upper roof. These are GLB measurements. The source establishes the shape only.

A clean Blender 5.3.0 export reproduced the final draft GLB byte for byte. Blender rendered five views after reimporting the revised GLB. The reimport passed bounds and 15,152 ray probes (7,242 geometry samples, 72 body edge samples, 1,920 corner visibility samples across six widths, 320 vertical and 600 horizontal frontal samples, 324 frontal jamb samples, 488 samples beside those grooves, 1,132 oblique ledge samples, 312 oblique sightlines to the adjoining jambs, 722 to the two lintels, two school sightlines and 2,018 school image samples), including ground contact at the modeled footing center. For each of the four ledges under both the middle and upper roofs, two rays check the face centers and three check the visible corner and points 5 mm to either side. At 5 mm intervals, 556 additional rays on the middle roof and 476 on the upper roof follow the ledges toward that corner. Each hit lies within 3 mm of the modeled profile. This tests continuity visible in the Academy oblique and the upper roof close-up. The tolerances apply only to the mesh. All 24 corner samples fall within 1 mm of the modeled square profile.

The [KHS description](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) places the door on the second story and describes the first story as plain between corner pilasters. At 0.70 m above the model base, 561 rays per side sampled the central 0.56 m at 1 mm intervals. All four profiles stayed within 0.5 mm of their respective center depths. This checks for misplaced jambs at that height. It does not measure stone wear or locate the repair seam.

A separate scan sampled 63 heights at 1 mm intervals at the center of all four faces of each roof support. Outward jumps over 10 mm separated four ledges on each roof. Across all twelve profiles the transitions were 16, 31 or 32, and 47 mm above the bearing. All twelve profiles stepped outward without a reversal greater than 0.1 mm. Each transition fell within 1 mm of a quarter division of the 63 mm stack. The KHS account supports the count of four. Equal spacing is a modeling estimate. The rear and far side remain unverified in photographs. These dimensions describe the exported mesh only. To check the existing GLB without exporting or rendering, replace `--review` with `--check-only` in the command below. The focused asset checks passed without warnings. Bounds are 1.48 by 2.70 by 1.48 m (X, Y, Z). The GLB uses 535,524 bytes, 10,038 triangles, one draw call and zero textures. To reproduce, run `blender -b -t 6 --python-exit-code 1 -P scripts/blender/gen_hero_changwon_bonglimsa_pagoda.py -- --review`.

The focused oblique uses an estimated eye height of 1.57 m above the base. The lower viewpoint makes the four middle-roof corbel ledges and the worn door outline easier to compare with the Academy photograph. The reimported model still shows a smoother, more continuous hip and bedding joint than the photographed stone. The exact camera pose and stone profiles remain uncertain. [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) [Blender oblique](changwon-bonglimsa-pagoda-second-story-door.jpg)

<a id="site-ko"></a>

## 현 소재지와 치수

[2026년 9월 8일 경남신문 기사](https://www.knnews.co.kr/news/articleView.php?idxno=1550390)([다음 전재본](https://v.daum.net/v/20260908133115961))는 상북초등학교에 있는 삼층석탑과 국립중앙박물관에 있는 진경대사탑 및 탑비를 구분한다. 학교 이름만으로는 두 좌표 중 어느 쪽이 기단 중심인지, 문비가 어느 방향을 향하는지 알 수 없다.

탑은 1960년에 상북초등학교로 옮겨졌다. 학교에서 확인할 수 있는 현존 석재를 접지면 위로 모델링했다. 주변 바닥과 표지석, 울타리는 모델 범위에서 제외했다. 1995~1998년 옛 절터 발굴에서 나온 상층 기단 면석과 하층 기단 갑석은 이 석탑의 부재로 확인됐다. 모델은 학교 사진에 보이는 석탑을 기준으로 했다. [한국학중앙연구원](https://encykorea.aks.ac.kr/Article/E0054097) [발굴 조사 개요](https://www.nrich.go.kr/gaya/page.do?menuIdx=746)

2023년 창원시 발굴 현장 공개 보도에서도 이 석탑이 상북초등학교에 옮겨졌음을 확인했다. 공개한 발굴 현장은 옛 절터이며 학교 안 석탑의 기단 좌표는 제시하지 않았다. [발굴 현장 공개 보도](https://www.knnews.co.kr/news/articleView.php?idxno=1406528)

국가유산청 지정 지도 좌표 [128.65266473461, 35.2459410051332]를 임시 원점으로 기록했다. 경도와 위도 순서이며 WGS84 기준이다. 지역 문화유산 자료의 좌표 [128.653281, 35.246904]와 약 121 m 차이가 난다. 기단 중심, 접지 높이, 문비 면의 방위를 확인할 때까지 배치를 보류한다. GLB의 단위는 미터이며 바닥 중심은 Y=0, 위쪽은 +Y, 문비 면은 +Z다. [국가유산청 지정 지도](https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=2113800260000) [지역 문화유산 자료](https://kor.clubrichtour.co.kr/bbs/board.php?bo_table=public_nvpc_cltur&wr_id=896)

[한국학중앙연구원 봉림사지 항목](https://encykorea.aks.ac.kr/Article/E0023853)은 상북초등학교로 옮긴 높이 2.70 m의 탑을 화강암으로 만들었다고 기록한다. 같은 항목의 폭 79 cm, 높이 48 cm, 모서리 기둥 폭 16 cm는 원래 절터에 남은 몸돌 한 장의 치수다. 이 수치로 학교에 옮긴 탑의 비례나 삼층 지붕돌의 추정 폭 78.5 cm를 검증할 수 없다.

한국학중앙연구원이 기록한 전체 높이는 2.70 m다. 원래 기단은 일부만 남아 있다. 초층 몸돌을 받치는 두 단은 갑석 한 장에 새긴 것으로, 이 두 단을 근거로 사라진 기단의 치수를 알 수는 없다. 모델에서 기단 한 변의 길이는 지면에서 1.42 m이고 높이 0.024 m에서 최대 1.48 m다. 이 기단 치수와 아래부터 지붕돌 폭 1.08 m, 0.98 m, 0.785 m와 문비 홈 위쪽 및 양옆의 깊이 4 mm는 사진에 근거한 추정치다. 모델의 아래쪽 홈은 왼쪽에서 4분의 1 지점에서 깊이가 1.0 mm이고 양쪽 세로 홈과 만나는 곳에서는 4.0 mm다. 지붕 단면, 이음 두께, 표면 색도 추정치다. [한국학중앙연구원 건축 설명](https://encykorea.aks.ac.kr/Article/E0054097)

[국가유산청 지정 기록](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)과 경상남도 유형문화유산 현황에 기재된 학교 주소는 창원시 의창구 지귀로60번길 13-13(봉곡동)으로 일치한다. 탑 기단의 중심 좌표, 지면 높이와 문비 면의 방위는 이 자료로 확인할 수 없다. [경상남도 유형문화유산 현황](https://www.data.go.kr/data/15056110/fileData.do)

## 사진 대조와 검증

초층 지붕돌의 밑면을 살피기 위해 낮은 시점의 카메라를 모델 바닥에서 0.79 m 높이에 두었다. 국가유산청 학교 사진에는 초층 지붕돌의 윗면이 더 많이 보인다. 카메라 위치와 높이는 추정치다. 촬영일을 알 수 없는 한국학중앙연구원 옛 사진에는 위로 갈수록 좁아지는 상륜부가 보이고, 학교 사진에는 둥근 상륜부가 보인다. 모델의 상륜부는 학교 사진을 따랐다. [한국학중앙연구원 옛 사진](https://devin.aks.ac.kr/image/a79a2565-739e-4690-b0d9-3f79377a8e09?preset=orig) [국가유산청 학교 전경](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)

- 국가유산청 전체 사진과 블렌더 렌더에서 높은 초층 몸돌, 지붕돌 세 장, 둥근 상륜부를 확인했다. 낮은 시점의 렌더에서는 지붕돌 밑면이 더 많이 보이고 처마 테두리가 더 매끈하다. 학교 사진에서는 초층을 중심으로 테두리가 불규칙하게 떨어져 나간 모습이 보인다. 층의 배치와 상륜부 형태는 사진과 대조했다. 정확한 지붕 단면과 파손된 테두리 형상은 추가 확인이 필요하다. 사진에서 수풀과 표지석이 초층 테두리와 기단 일부를 가린다. 가림 없는 입면이나 실측 단면이 필요하다. [국가유산청 전체 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) [블렌더 전체 렌더](changwon-bonglimsa-pagoda-approach.jpg)
- 2017년 한국학중앙연구원 사선 사진에서 들린 이층 지붕돌 모서리와 받침 네 단 아래에 얕은 직사각형 문비가 보인다. 렌더에서는 문비 홈이 더 고르고, 처마가 들리는 구간이 더 넓으며, 밝은 이음도 더 매끈하다. 한국학중앙연구원 본문은 받침을 세 단으로 기술한다. 모델은 국가유산청의 네 단 기록을 따랐다. [국가유산청 구조 설명](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) 이층은 사선 사진, 삼층은 별도 답사 사진에서 네 단을 확인했다. 초층의 밑면 사진과 삼층 물끊기 홈의 단면 및 경로는 추가 확인이 필요하다. 홈은 모델에서 생략했다. [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) [삼층 답사 사진](https://12977705.tistory.com/8728075?category=524494) [블렌더 사선 렌더](changwon-bonglimsa-pagoda-second-story-door.jpg)

[한국학중앙연구원 사선 사진, 2017년 10월 14일](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 가로 1200픽셀 중 이층 몸돌은 약 320픽셀부터 955픽셀까지 보인다. 가까운 모서리는 약 730픽셀에 있어 왼쪽 면이 몸돌 폭의 약 65%를 차지한다. [41 mm 렌더](changwon-bonglimsa-pagoda-oblique-framing-before.jpg)에서 화면 대비 몸돌 폭과 몸돌 대비 왼쪽 면의 폭은 각각 47%, 60%였다. [48 mm 렌더](changwon-bonglimsa-pagoda-second-story-door.jpg)에서는 54%, 64%로 사진의 53%, 65%에 가까워졌다. 이층 지붕돌은 화면 폭의 88%로 사진의 약 89%와 비슷하다. 두 면의 문비 위로 받침 네 단이 모서리를 돌아 이어진다. 렌더에서는 지붕돌 어깨가 더 둥글게 보인다.

사진에서 가까운 모서리는 세로 약 410픽셀부터 715픽셀까지로 몸돌 전체 투영 폭의 약 48%다. [수정 전](changwon-bonglimsa-pagoda-block-before.jpg)에는 약 37%였다. 추정 받침 높이를 60 mm 낮추고 두 문비의 중심을 옮겨 [수정 후](changwon-bonglimsa-pagoda-second-story-door.jpg)에는 약 46%가 보인다. 카메라 위치와 렌즈는 유지하고 아래 이음이 보이도록 화면을 위아래로만 조정했다. 다시 불러온 메시의 모서리는 가려진 접합부까지 포함해 약 49%다. 사선 카메라에서 모서리보다 1 mm 안쪽인 앞면을 향해 높이 1 mm 간격으로 광선 320개를 쏘았다. 가리지 않고 이어지는 구간은 몸돌 투영 폭 461픽셀 대비 214픽셀(46.5%)이다. [접근 시점 수정 전](changwon-bonglimsa-pagoda-proportion-before.jpg)과 [수정 후](changwon-bonglimsa-pagoda-approach.jpg)를 비교하면 일층 지붕 경사가 완만해지고 세 지붕의 투영 폭은 그대로다. 카메라 위치가 추정치라서 이 비교로 석재 치수를 확정할 수 없다.

수정 전에는 초층 지붕돌 테두리가 거의 끊김 없이 이어졌다. 같은 카메라로 다시 렌더한 모델에는 앞쪽 테두리가 얕게 패인 두 곳이 보인다. 학교 사진에서 불규칙한 파손을 확인했다. 패인 곳의 최대 깊이 32 mm와 24 mm, 좌우 위치와 파손 범위는 추정치다. 수풀이 인접한 테두리를 가린다. 광선 세 개로 패인 두 구간을 중앙의 온전한 테두리와 비교했다. [국가유산청 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) [수정한 블렌더 전체 렌더](changwon-bonglimsa-pagoda-approach.jpg)

2015년 5월 18일 게시된 답사 사진에는 탑 뒤로 상북초등학교 건물이 보인다. 다른 각도에서 둥근 상륜부와 세 지붕돌의 폭 관계를 대조했다. 근접 사진에서는 이층의 넓고 얕은 문비 홈을 확인했다. 삼층 지붕돌 밑면 사진에는 테두리 가까이 물끊기 홈이 보인다. 홈의 단면과 초층 지붕돌의 받침 단수는 추가 확인이 필요하다. 촬영일은 알려지지 않았다. [학교 답사 사진](https://hanulh.tistory.com/724)

한국학중앙연구원 사선 사진에서는 위층 몸돌에서 가까운 처마 모서리로 향하는 지붕돌의 내림마루가 뚜렷하다. 수정 전 렌더에서는 둥근 어깨에 묻혔다. 같은 카메라로 비교한 수정 렌더에서는 처마 위의 경사 변화가 더 뚜렷하다. 처마 윤곽을 유지하면서 대각선 부근에 높이 변화를 집중시켰다. 어깨의 면 중앙과 모서리에 수직 광선을 쏘아 확인한 높이 차는 수정 전 약 32 mm, 수정 후 약 41 mm다. 두 수치는 모델의 추정치다. 모델의 돌 표면은 사진보다 매끈하며 정확한 높이 차를 보정하려면 실측 단면이 필요하다. [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) [수정한 블렌더 사선 렌더](changwon-bonglimsa-pagoda-oblique-framing-before.jpg)

한국학중앙연구원은 초층 몸돌이 깨진 두 조각을 붙여 놓은 것이라고 기록한다. 학교 전경 사진에서 몸돌을 가로지르는 어두운 자국이 보이지만, 이 사진만으로 보수 이음의 전체 경로나 단면을 확인하기 어렵다. 모서리 기둥 사이에서 보이는 부분만 정점 색으로 표현했다. 드러난 각 면의 근접 사진이 있으면 이음의 경로를 확인할 수 있다. [한국학중앙연구원 건축 설명](https://encykorea.aks.ac.kr/Article/E0054097)

공개된 JPEG의 EXIF에 2009년 3월 8일로 기록된 김환대의 근접 사진에서도 이층 몸돌의 넓고 얕은 문비 윤곽을 확인했다. 사진에서는 위쪽과 오른쪽 선이 마모된 아래쪽 선보다 뚜렷하다. 한국학중앙연구원 정면 근접 사진에서도 왼쪽과 중앙 아래쪽의 홈이 흐릿하다. 수정 전 렌더의 아래쪽 홈은 깊이가 4 mm로 일정했다. 같은 카메라로 다시 렌더한 모델의 아래쪽 홈은 더 희미하다. 다시 불러온 모델에서 양쪽 세로 홈의 중심 사이를 양 끝을 포함해 1 mm 간격으로 검사했다. 361곳 모두 홈이 이어졌다. 몸돌 중심에서 왼쪽 90 mm, 중앙, 오른쪽 90 mm에서 측정한 모델의 홈 깊이는 1.0 mm, 1.6 mm, 2.8 mm다. 이 수치와 위쪽 및 양옆에 유지한 4 mm는 추정치다. [한국학중앙연구원 정면 근접 사진](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) [수정 전 블렌더 렌더](changwon-bonglimsa-pagoda-door-wear-before.jpg) 낮은 각도에서 빛을 비춘 근접 사진이나 실측 단면이 있으면 남은 홈과 표면 마모를 구분하고 깊이를 보정할 수 있다. 사진은 이층 몸돌을 보여 주므로 초층 몸돌의 보수 이음과 초층 지붕돌 받침 단수는 확인하기 어렵다. [오마이뉴스 답사 기사](https://m.ohmynews.com/NWS_Web/Mobile/at_pg.aspx?CNTN_CD=A0001086109) [문비 사진](https://ojsfile.ohmynews.com/STD_IMG_FILE/2009/0312/IE001027059_STD.jpg) [블렌더 정면 렌더](changwon-bonglimsa-pagoda-door-face.jpg)

2017년 10월 14일 한국학중앙연구원 사선 사진에서 이층 몸돌의 가까운 모서리 오른쪽 그늘진 면에 가로선 하나와 세로선 두 개가 보인다. 수정 전에는 평평했던 모델의 +X 면에 아래쪽을 열어 둔 윤곽을 새겼다. 폭 360 mm와 깊이 1~3 mm는 추정치다. 광선 다섯 개로 세 변의 홈과 중앙 및 아래쪽의 평평한 면을 확인했다. 양쪽 위 홈을 세로 홈 중심 사이에서 1 mm 간격으로 각각 361곳씩 검사하니 모두 깊이가 0.5 mm를 넘었다. 정면의 닳은 아래 홈과 같은 높이에서 +X 면의 세로 홈 안쪽 사이 333곳은 평면과의 차이가 모두 0.3 mm 이내였다. 이 기준은 내보낸 모델에만 적용한다. +X 면 아래쪽은 판독이 어려워 모델에서는 평평하게 두었다. 아래쪽 경계와 마모 여부를 확인하려면 낮은 각도로 빛을 비춘 정면 사진이 필요하다. 사진에서 두 면의 상대 위치는 보이지만 실제 방위는 미확인이다. [수정 전](changwon-bonglimsa-pagoda-adjoining-face-before.jpg) [수정 후](changwon-bonglimsa-pagoda-second-story-door.jpg) [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)

2004년 오마이뉴스에 실린 근접 사진에서는 이층 몸돌의 인접한 두 면에 직사각형 흔적이 보인다. 두 번째 윤곽의 근거가 보강됐지만, 사진 범위가 좁아 모델의 문비 면과 방향을 대응시키기 어렵다. 2011년 게시된 학교 운동장 쪽 입면 사진에서는 초층 지붕돌 아래 몸돌을 비스듬히 가로지르는 선이 보인다. 문헌에 기록된 보수 이음과 부합하며, 학교 전경에서 오른쪽으로 올라간다. 같은 면을 포함한 다른 각도의 사진에서 선이 모서리 너머 어디로 이어지는지 확인하고, 낮은 각도의 빛으로 찍은 근접 사진에서 이음과 주변 균열을 구분할 필요가 있다. 두 자료의 게시일은 확인했으며 촬영일은 미확인이다. [2004년 근접 사진](https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0000205335) [2011년 입면 사진](https://4242.net/562)

국가유산청의 학교 운동장 보존 사진 두 장에서 둥근 상륜부와 초층 몸돌의 보수선을 다시 확인했다. 입면 사진에서는 비스듬한 선이 수직에 가까운 선과 만나고, 사선 사진에서는 불규칙한 선이 가까운 모서리에 닿는다. 스캔 메타데이터에는 2016년 2월이 기록되어 있다. 원본 촬영일, 이음의 깊이와 전체 경로 및 방위는 미확인이다. 보수선과 주변 균열을 구분할 수 있는 근접 사진을 확보할 때까지 초층 몸돌의 표면은 그대로 유지했다. [국가유산청 보존 입면 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T) [국가유산청 보존 사선 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343969202717&type=T)

국가유산청의 별도 측면 사진에서 둥근 상륜부, 지붕돌 세 장, 초층 몸돌의 모서리 부근 선을 확인했다. 배경에는 학교 운동장과 안내판 틀이 보인다. 낮은 시점의 블렌더 전체 렌더보다 높은 위치에서 찍어 지붕 경사면이 잘 보이며, 전체 형태도 대조할 수 있다. 보수선의 깊이와 전체 경로, 문비 면의 방위, 원본 촬영일은 미확인이다. [국가유산청 측면 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13898235954459515969&type=T)

[한국학중앙연구원 기록](https://encykorea.aks.ac.kr/Article/E0054097)은 갑석 위에 각형 탑신받침 두 단과 초층 몸돌 양쪽에 우주가 있다고 설명한다. 다시 불러온 모델에서 지면 위 0.377 m와 0.410 m 높이로 광선을 쏘면 두 받침의 앞면이 중심에서 각각 0.425 m와 0.400 m 떨어져 있다. 두 높이에서 각각 네 면의 중앙과 네 모서리를 검사한 결과, 모두 추정한 정사각형 단면과의 차이가 1 mm 이내였다. 높이 0.70 m에서 네 면을 각각 검사하니 양쪽 우주가 각 면의 중앙보다 약 9 mm 돌출된다. 받침 바로 위부터 첫 지붕 바로 아래까지 높이 0.44 m에서 0.93 m 사이를 10 mm 간격으로 검사했다. 50개 높이 모두에서 네 면 양쪽의 우주가 같은 높이의 중앙 면보다 2 mm 이상 15 mm 미만 돌출됐다. 돌출 깊이와 네 면의 대칭은 추정값이다.

[한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0054097)은 기단 갑석 윗면이 경사지고 네 귀퉁이의 합각선이 뚜렷하다고 기록한다. 다시 불러온 GLB에서 아래로 광선 24개를 쏘아 합각선마다 두 곳의 단면을 확인했다. 여덟 단면 모두 마루가 양옆보다 7 mm 넘게 높았고 네 합각선 모두 바깥 모서리로 갈수록 낮아졌다. 높이 차는 추정 형상을 검사하기 위한 기준이다. 문헌에 경사 실측값은 없다.

[한국학중앙연구원 설명](https://encykorea.aks.ac.kr/Article/E0054097)에 따르면 처마는 수평을 이루다가 모서리에서 살짝 들린다. 각 지붕돌 반폭의 97%만큼 중심축에서 네 면으로 나간 선에서 위로 광선을 쏘아 처마 밑면 60곳을 확인했다. 그 거리의 20%만큼 좌우로 이동한 지점은 중앙과 높이 차가 최대 1.7 mm였다. 90% 지점 24곳은 중앙보다 18.96 mm에서 30.20 mm까지 높았다. 정면의 좌우 들림은 아래층부터 각각 26.3과 29.2 mm, 26.8과 27.8 mm, 19.4와 20.7 mm였다. 문헌에서 확인되는 것은 형태이며 수치는 GLB에서 잰 값이다.

블렌더 5.3.0으로 최종 초안 GLB를 바이트 단위로 재현했다. 수정한 GLB를 다시 불러온 뒤 다섯 시점에서 렌더링했다. 다시 불러온 모델에서 경계와 광선 검사 15,152개(형상 7,242개, 몸돌 윤곽 72개, 여섯 가지 폭에서 모서리 가시성 1,920개, 정면 세로 320개와 가로 600개, 정면 문비 세로 홈 324개, 홈 양옆 488개, 사선 받침 표본 1,132개, 옆면 세로 홈 사선 시야 312개, 두 면의 가로 홈 사선 시야 722개, 학교 시선 2개, 학교 화면 표본 2,018개)를 통과했다. 기단 중심에서 모델 바닥이 Y=0에 닿는지 확인했다. 이층과 삼층 지붕돌 받침 네 단에서 각각 정면과 +X 옆면의 중앙 두 곳, 두 면이 만나는 모서리와 그 양옆 5 mm 지점을 검사했다. 사선 사진과 삼층 근접 사진처럼 네 단이 이어지는지 두 면 중앙에서 모서리 방향으로 5 mm 간격으로 이층 556곳과 삼층 476곳을 더 검사했다. 모두 모델 단면과의 차이가 3 mm 이내였다. 모서리 부근 24곳 모두 모델의 사각 단면과 차이가 1 mm 이내였다.

[국가유산청 설명](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)에 따르면 문비는 이층에 있고 일층 몸돌은 모서리 기둥 사이에 장식이 없다. 모델 바닥에서 0.70 m 높이로 각 면 중앙 0.56 m 구간을 1 mm 간격으로 561곳씩 검사했다. 네 면 모두 각 면 중앙과 깊이 차이가 0.5 mm 이내였다. 이 높이에 문설주 홈이 잘못 들어갔는지 확인한 검사로, 실제 돌의 마모나 접합선 위치는 알 수 없다.

각 층 지붕돌 받침의 네 면 중앙에서 1 mm 간격으로 63곳씩 별도 검사했다. 각 층에서 10 mm 넘게 돌출되는 경계가 세 곳 있어 네 단을 확인했다. 열두 단면에서 받침 아래부터 첫 경계는 16 mm, 둘째는 31 mm 또는 32 mm, 셋째는 47 mm였다. 열두 단면 모두 위로 갈수록 바깥으로 뻗고 0.1 mm 넘게 안으로 물러나는 구간은 없었다. 각 경계는 높이 63 mm를 사등분한 지점에서 1 mm 이내였다. 네 단이라는 기록은 국가유산청 설명에 따랐고 같은 간격은 추정이다. 뒷면과 반대쪽 옆면은 사진으로 확인하지 못했다. 이 치수는 모델에서만 측정했다. 위 명령에서 `--review` 대신 `--check-only`를 쓰면 내보내기나 렌더링 없이 기존 GLB를 검사한다. 이 허용 오차는 내보낸 메시 검사용이다. 매니페스트와 GLB 검사는 경고 없이 통과했다. 모델의 범위는 X, Y, Z 순서로 1.48 m, 2.70 m, 1.48 m다. 파일은 535,524바이트이며 삼각형 10,038개, 드로 콜 1회, 텍스처 0개다.

사선 세부 렌더의 카메라 높이는 바닥에서 1.57 m로 추정했다. 시점을 낮춰 이층 지붕돌 받침 네 단과 마모된 문비 윤곽을 한국학중앙연구원 사진과 비교하기 쉽게 했다. 다시 불러온 모델의 지붕 모서리와 이음은 사진의 석재보다 매끈하고 연속적이다. 사진의 정확한 시점과 석재 단면은 미확인이다. [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) [블렌더 사선 렌더](changwon-bonglimsa-pagoda-second-story-door.jpg)

## Middle roof and carving / 이층 지붕돌과 문비

In the [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig), the middle rim runs approximately from column 80 to 1146 and the body from 320 to 955. The left and right overhangs occupy 22.5% and 17.9% of the rim width. The [Blender oblique](changwon-bonglimsa-pagoda-second-story-door.jpg) gives 21.1% and 17.2%. At the photograph's rim width the model falls short by about 15 and 8 pixels, within the estimated 20 pixel allowance for wear and camera pose on each side. These projected offsets check the roof's position over the carving. They cannot establish physical overhang depths.

[한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 이층 지붕돌 양 끝은 가로 좌표 약 80과 1146, 몸돌 양 끝은 약 320과 955에 있다. 몸돌 바깥으로 나온 부분은 지붕돌 전체 폭의 왼쪽 22.5%, 오른쪽 17.9%다. [블렌더 사선 렌더](changwon-bonglimsa-pagoda-second-story-door.jpg)에서는 각각 21.1%, 17.2%다. 사진 속 지붕돌 폭을 기준으로 환산하면 약 15픽셀과 8픽셀 짧다. 두 값 모두 마모와 촬영 각도를 고려해 각 방향에 잡은 추정 허용 범위 20픽셀 안에 든다. 이 비교로 문비 위 지붕돌의 화면상 위치를 확인할 수 있지만 실제 돌출 길이는 알 수 없다.

The widest support ledge under the middle roof ends near columns 220 and 1030 in the [Academy oblique, 14 October 2017](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig). Aligning the [rendered rim](changwon-bonglimsa-pagoda-second-story-door.jpg) to columns 80 and 1146 puts the ledge ends at 216 and 1037. Both fall within the same 20 pixel allowance for shadow, wear and camera pose. This checks the width of the supporting steps relative to the rim. It leaves the absolute width unresolved.

[한국학중앙연구원 사선 사진, 2017년 10월 14일](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 이층 지붕돌 받침 중 가장 넓은 단의 양 끝은 약 220열과 1030열에 보인다. [렌더 화면](changwon-bonglimsa-pagoda-second-story-door.jpg)의 처마 양 끝을 사진의 80열과 1146열에 맞추면 받침 양 끝은 216열과 1037열이다. 그늘과 마모, 촬영 각도를 고려한 20픽셀 허용 범위 안에 든다. 처마에 대한 받침의 상대 폭을 확인한 값이며 실제 너비는 알 수 없다.

In the [Academy oblique, 14 October 2017](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig), the four ledges at the near corner descend from roughly row 335 to 410. The exposed block below spans rows 410 to 715. Allowing 15 pixels either way for the shadow at the top gives a stack height of about 20% to 30% of the exposed corner. The [Blender oblique](changwon-bonglimsa-pagoda-second-story-door.jpg) gives 45.7 px over 214.2 px (21.3%). This falls near the lower end. The shadow prevents a more precise estimate of the 63 mm modeled stack.

[한국학중앙연구원 사선 사진, 2017년 10월 14일](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 가까운 모서리의 받침 네 단은 약 335행부터 410행까지, 그 아래 드러난 몸돌은 410행부터 715행까지 보인다. 윗경계의 그늘을 고려해 위아래로 15픽셀을 허용하면 받침 높이는 몸돌 모서리 높이의 약 20%에서 30%다. [블렌더 사선 화면](changwon-bonglimsa-pagoda-second-story-door.jpg)에서는 214.2픽셀 중 45.7픽셀로 하한에 가까운 21.3%다. 그늘 때문에 모델의 추정 높이 63 mm를 더 정밀하게 검증하기 어렵다.

In the [Academy oblique, 14 October 2017](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig), the two vertical cuts appear near x=380 and 640 across a face from x=320 to 730. That puts them about 15% and 78% of the way from the left edge to the corner. Projecting the recessed vertices at mid-height in the [Blender oblique](changwon-bonglimsa-pagoda-second-story-door.jpg) gives 17.6% and 77.0%. Both fall within five percentage points of the visual estimates. Wear and the estimated camera pose limit precision. For vertical placement, the top groove at the face center lies near image row 487. Relative to the visible near corner from row 410 to 715, its drop from the top is about 25%. Raising the upper cut by an estimated 21 mm on both faces moved the central groove from [29.8% before](changwon-bonglimsa-pagoda-lintel-before.jpg) to [23.6% after](changwon-bonglimsa-pagoda-second-story-door.jpg) in the same camera. The reimport check allows 2.5 percentage points for wear and camera uncertainty. The photo gives a projected proportion only.

[한국학중앙연구원 사선 사진, 2017년 10월 14일](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 문비가 있는 면은 가로 320픽셀부터 730픽셀까지 보이고 두 세로 홈은 약 380픽셀과 640픽셀에 있다. 왼쪽 끝에서 모서리까지 폭의 약 15%와 78% 지점이다. [블렌더 사선 시점](changwon-bonglimsa-pagoda-second-story-door.jpg)에 몸돌 중간 높이의 홈 정점을 투영하면 각각 17.6%와 77.0%로 사진 판독치와의 차이가 모두 5%포인트 이내다. 세로 위치는 면 중앙에서 위쪽 홈이 지나는 약 487행을 기준으로 대조했다. 가까운 모서리의 보이는 구간(410행부터 715행까지)을 기준으로 위에서 약 25% 내려온 지점이다. 두 면의 위쪽 홈을 추정치 21 mm만큼 올렸다. 같은 시점에서 중앙 홈의 위치는 [수정 전 29.8%](changwon-bonglimsa-pagoda-lintel-before.jpg)에서 [수정 후 23.6%](changwon-bonglimsa-pagoda-second-story-door.jpg)로 바뀌었다. 다시 불러온 모델의 검사 허용 오차는 마모와 시점 차이를 고려해 2.5%포인트로 잡았다. 사진상 비율이며 문비의 실측 높이는 아니다.

In the [Academy frontal close-up](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig), the exposed second-story face runs from about row 285 to 640 at its center. The worn lower cut near row 565 sits about 79% of the way down. A vertical scan of the [front view](changwon-bonglimsa-pagoda-door-face.jpg) at 1 mm intervals on the reimported GLB puts the cut at 78.9%, excluding the overlapping stones. The upper cut near row 380 lies 26.8% down the face, compared with 26.6% in the model. The distance between the two groove centers occupies about 52.1% of the exposed height in the photograph and 52.3% in the model. The [previous front view](changwon-bonglimsa-pagoda-door-spacing-before.jpg) gave 49.0%. Raising both lintels by an estimated 5 mm and lowering the front sill by 5 mm improves the frontal spacing and the adjoining lintel position. The oblique front estimate shifts from 25.1% to 23.6%, slightly farther from the observed 25%. The same scan checks both positions and their separation within four percentage points for wear and perspective. This comparison supports the position of the cut. Its depth remains estimated.

[한국학중앙연구원 정면 사진](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) 중앙에서 이층 몸돌은 약 285행부터 640행까지 드러난다. 마모된 문비 아래 홈은 약 565행으로 위에서 약 79% 내려온 곳에 있다. 다시 불러온 GLB의 [정면](changwon-bonglimsa-pagoda-door-face.jpg) 중앙을 세로로 1 mm 간격으로 검사하고 위아래 돌에 가린 부분을 제외하면 78.9%다. 약 380행의 위쪽 홈은 사진에서 위로부터 26.8%, 모델에서 26.6% 지점에 있다. 두 홈 중심 사이의 간격은 드러난 몸돌 높이의 약 52.1%이고 모델에서는 52.3%다. [이전 정면](changwon-bonglimsa-pagoda-door-spacing-before.jpg)에서는 49.0%였다. 두 면의 위쪽 홈을 5 mm 올리고 정면 아래쪽 홈을 5 mm 내려 정면 간격과 옆면 위쪽 홈을 사진에 가깝게 맞췄다. 사선 시점에서 정면 위쪽 홈은 25.1%에서 23.6%로 바뀌어 사진의 약 25%와 차이가 조금 커졌다. 두 조정값은 추정치다. 같은 검사에서 마모와 원근 차이를 고려해 두 홈의 위치와 간격에 각각 4%포인트의 허용 오차를 적용했다. 홈의 위치를 대조했으며 깊이는 추정치다.

On the adjoining +X face in the same Academy oblique, the worn vertical cuts appear near x=790 and 917 between the shared corner at x=730 and the far edge near x=955. Their estimated positions are 27% and 83% across that face. The reimported jambs project at 23.4% and 82.7%, within five percentage points of each estimate. Near x=850 the upper cut crosses roughly row 475. Measured down from the top of the visible shared corner, that is about 21% of its height, compared with 21.4% in the render. The check allows four percentage points for shadow, wear and the estimated camera pose. The lower edge remains unclear in shadow.

같은 한국학중앙연구원 사선 사진에서 오른쪽 면(+X)은 공통 모서리 약 730픽셀부터 먼 쪽 끝 약 955픽셀까지 보인다. 마모된 세로 홈은 약 790픽셀과 917픽셀로, 이 면 폭의 약 27%와 83% 지점이다. 다시 불러온 모델의 투영 위치는 23.4%와 82.7%로 각각 사진 판독치와 5%포인트 이내로 일치한다. 가로 850픽셀 부근에서 위쪽 홈은 약 475행을 지난다. 공통 모서리의 보이는 구간을 기준으로 위에서 약 21% 내려온 위치이며 렌더에서는 21.4%다. 그늘과 마모, 추정 시점을 고려해 허용 오차를 4%포인트로 잡았다. 아래쪽 경계는 그늘에 가려져 여전히 불분명하다.

[Before](changwon-bonglimsa-pagoda-oblique-light-before.jpg) / [After](changwon-bonglimsa-pagoda-oblique-framing-before.jpg) / [Academy oblique, 14 October 2017](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)

The projecting rim shaded the entire incision in the first render. With the same camera and lower light from the left, four ledges are distinct above the lintel and continue onto the shaded right face. The lower border fades toward the left, while the right jamb remains legible. Both are more regular than in the photograph. The light is for inspection only. The GLB is unchanged.

[변경 전](changwon-bonglimsa-pagoda-oblique-light-before.jpg) / [변경 후](changwon-bonglimsa-pagoda-oblique-framing-before.jpg) / [한국학중앙연구원 사선 사진, 2017년 10월 14일](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)

처음에는 처마 그늘이 문비 전체를 가렸다. 같은 시점에서 왼쪽 낮은 각도로 빛을 비추니 문비 위 받침 네 단이 오른쪽 그늘진 면까지 이어지는 모습이 뚜렷하다. 문비 아래 선은 왼쪽으로 갈수록 흐려지고 오른쪽 세로선은 선명하다. 두 선 모두 사진보다 반듯하다. 검토용 조명만 바꾸었고 GLB는 동일하다.

## Body taper / 몸돌 폭의 변화

In the [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg), the three exposed bodies span about 122, 100 and 80 pixels at rows 535, 405 and 304 from the top. Their widths relative to the first story are 1, 0.82 and 0.66. In the centered low view used for the finial, twelve ray casts per edge locate the visible limits midway up each body. The projected widths are 222, 175 and 141 pixels, giving ratios of 1, 0.79 and 0.63. Both upper bodies appear slightly narrower in the model. The ratios fall within the range obtained by allowing two pixels per edge in the photograph. The camera pose is estimated, so these ratios only check the visible taper.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)의 위에서 535행, 405행, 304행을 보면 각 층 몸돌의 폭은 아래부터 약 122, 100, 80픽셀이다. 일층을 기준으로 한 폭의 비는 1, 0.82, 0.66이다. 상륜부를 확인한 낮은 정면 시점에서 각 몸돌 중간 높이의 좌우 경계를 광선 12개씩으로 찾았다. 모델의 폭은 222, 175, 141픽셀로 비율은 1, 0.79, 0.63이다. 모델의 위 두 층이 약간 좁아 보이지만 사진의 양쪽 경계에 각각 2픽셀의 오차를 허용하면 범위 안에 든다. 시점은 추정이므로 위로 갈수록 폭이 줄어드는 모습만 검증했다.

## Roof silhouette / 지붕돌 윤곽

The [Korea Heritage Service](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) describes steep roof slopes. The [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows a raised diagonal ridge on the middle roof. To check that the lifted corners still drain outward in the model, Blender sampled all four diagonals per roof at 31%, 37.5% and 44.5% of the full roof span along each axis from the center. All twelve profiles descend at both intervals. The outer part of the top roof is nearly level, dropping less than 1 mm between the last two samples. These 36 probes are included in the geometry count. The photos do not establish the exact pitch or the hidden corners.

[국가유산청](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)은 낙수면의 경사가 급하다고 설명한다. [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 이층 지붕돌 모서리에 솟은 내림마루가 보인다. 모서리를 들어 올린 모델에서도 바깥으로 경사가 내려가는지 확인했다. 각 층의 네 대각선을 따라 중심에서 두 축으로 지붕돌 전체 폭의 31%, 37.5%, 44.5%만큼 떨어진 곳을 검사했다. 열두 단면 모두 두 구간에서 높이가 낮아졌다. 삼층의 마지막 구간은 높이 차가 1 mm 미만으로 거의 평평하다. 이 36곳은 형상 검사 수에 포함했다. 사진만으로 정확한 경사와 가려진 모서리 형태를 확정할 수 없다.

The [Academy](https://encykorea.aks.ac.kr/Article/E0054097) and [Korea Heritage Service](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) describe steep roof slopes. In the reimported GLB, 36 downward rays sampled each face centerline at 31%, 37.5% and 44.5% of the full roof span from the axis. All twelve sections descend outward across both intervals. From bottom roof to top, the modeled drops were 103.0 to 103.7 mm, 90.1 to 90.4 mm and 40.8 to 41.2 mm. The upper roof is shallower over this section. The records give no pitch angles, so the check establishes the direction of fall only.

한국학중앙연구원과 국가유산청은 낙수면의 경사가 급하다고 설명한다. GLB를 다시 불러와 각 면의 중심선에서 탑 중심축으로부터 지붕돌 전체 폭의 31%, 37.5%, 44.5%만큼 떨어진 지점에 아래로 광선 36개를 쏘았다. 열두 단면 모두 두 구간에서 바깥쪽으로 낮아졌다. 모델의 높이 차는 아래층부터 각각 103.0에서 103.7 mm, 90.1에서 90.4 mm, 40.8에서 41.2 mm였다. 이 구간에서는 삼층의 경사가 더 완만하다. 두 기록에 경사각이 없어 물매의 방향만 확인했다.


The [school approach](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) shows three narrowing roofs. In the [school render](changwon-bonglimsa-pagoda-school-view.jpg) their projected widths are 218, 198 and 159 px from bottom to top. To check the sides hidden by this view, the Blender check selects rim vertices within 80 mm of each side’s centerline. All four sides recede at each story. Opposite reaches sum to 1.08, 0.98 and 0.785 m along both GLB X and Z. Those are model dimensions. The photograph cannot establish the rear profile or actual spans.

[학교 전경 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 위층으로 갈수록 지붕돌 폭이 줄어든다. [학교 시점 렌더](changwon-bonglimsa-pagoda-school-view.jpg)에서 아래부터 폭은 218, 198, 159픽셀이다. 가려진 면도 검사하기 위해 블렌더에서 각 면의 중심선 양쪽 80 mm 이내에 있는 처마 끝 꼭짓점을 확인했다. 네 면 모두 층마다 안쪽으로 물러난다. GLB의 X축과 Z축에서 마주 보는 두 면 사이의 폭은 각각 아래부터 1.08, 0.98, 0.785 m다. 이는 모델 치수다. 사진만으로는 뒷면 윤곽과 실제 폭을 확인할 수 없다.

The [school approach](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) shows roughly 175, 168 and 128 pixels across the visible rims from bottom to top. The [archival elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T) shows roughly 155, 123 and 98 pixels. Both capture dates are unknown. The middle roof appears nearly as wide as the lowest in one view and about four fifths as wide in the other. Foliage, edge loss and perspective limit the comparison.

Projecting the reimported roofs through the [approach camera](changwon-bonglimsa-pagoda-approach.jpg) gives widths of 336, 302 and 240 pixels. The middle and upper ratios to the lowest roof are 0.90 and 0.71. The review allows 0.77 to below 1.00 and 0.60 to 0.79 respectively, with margins for uncertain edges. These are visual checks for this camera. The photographs do not establish physical spans.

[학교 전경](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 아래부터 지붕돌의 보이는 폭은 약 175, 168, 128픽셀이고 [기록 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T)에서는 약 155, 123, 98픽셀이다. 두 사진의 촬영일은 알 수 없다. 이층 지붕돌이 한쪽에서는 일층과 거의 같은 폭으로, 다른 쪽에서는 일층의 약 5분의 4로 보인다. 나뭇잎과 가장자리 손상, 원근 때문에 비교에 한계가 있다.

다시 불러온 모델을 [접근 시점](changwon-bonglimsa-pagoda-approach.jpg)에 투영하면 폭은 아래부터 336, 302, 240픽셀이다. 일층 대비 이층과 삼층의 폭 비율은 0.90과 0.71다. 가장자리 판독 오차를 감안해 각각 0.77 초과 1.00 미만, 0.60 초과 0.79 미만으로 검사한다. 이 시점에서 윤곽을 비교하는 기준이며 실제 지붕돌 폭은 여전히 추정치다.

The centered camera used for the body taper also checks how far the roofs project beyond the masonry. In the [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg), the middle roof spans about 168 pixels over a 100 pixel body and the top roof spans 128 over 80. The centered render gives 293.8 over 174.7 and 230.8 over 141.1 pixels. The middle ratio agrees at 1.68. The upper ratio fell from 1.70 to 1.64 against about 1.60 in the photo.

Comparing the two unobstructed rims avoids the foliage below. Their upper-to-middle width ratio is about 0.762 in the school view and 0.797 in the archival elevation. Reducing the estimated upper span from 0.82 to 0.785 m brought the centered ratio from 0.818 to 0.780. The check allows two pixels per edge in each photograph. The two camera poses remain uncertain. [Before](changwon-bonglimsa-pagoda-upper-span-before.jpg) and [after](changwon-bonglimsa-pagoda-approach.jpg) show the same oblique approach.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 이층 지붕돌과 몸돌 폭은 약 168픽셀과 100픽셀, 삼층은 128픽셀과 80픽셀이다. 정면 렌더에서는 각각 293.8과 174.7픽셀, 230.8과 141.1픽셀이다. 이층의 폭 비율은 둘 다 1.68이다. 삼층은 사진에서 약 1.60이며 모델에서는 1.70에서 1.64로 줄었다.

나뭇잎에 가린 일층을 제외하면 이층 대비 삼층 지붕돌의 폭은 학교 사진에서 약 0.762배, 기록 사진에서 약 0.797배다. 삼층 지붕돌의 추정 폭을 0.82 m에서 0.785 m로 줄이자 정면에서 이 비율이 0.818에서 0.780으로 바뀌었다. 두 사진의 가장자리마다 2픽셀의 오차를 허용했다. 정확한 촬영 위치는 알 수 없다. [수정 전](changwon-bonglimsa-pagoda-upper-span-before.jpg)과 [수정 후](changwon-bonglimsa-pagoda-approach.jpg)는 같은 사선 시점이다.

The [school approach](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) places the front rim centers near rows 470, 354 and 260 from the top, starting with the lowest roof. The upper gap is about 0.81 of the lower gap. The [Blender approach](changwon-bonglimsa-pagoda-approach.jpg) gives rows 533, 348 and 197, a ratio of 0.82. The check uses the midpoint of each projecting front lip near its center, away from the lifted corners. A tolerance of 0.10 allows for several pixels of uncertainty in the worn edges and the estimated viewpoint. The tip falls near row 165 in the photo and row 94 in the render. The rise from the upper rim to the tip divided by the distance between the lowest and highest rims is about 0.45 in the photo and 0.31 in the render. A level orthographic projection of the same mesh gives 0.41. Perspective accounts for part of the apparent flattening. This comparison includes the upper roof slope and collar, so it cannot isolate the height of the rounded stone. A level elevation with a scale would help resolve its profile and the spacing before changing stone heights.

[학교 전경](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 앞쪽 처마 중앙은 일층부터 사진 위쪽 기준 약 470, 354, 260픽셀에 있다. 이층과 삼층 사이의 간격은 일층과 이층 사이의 약 0.81배다. [블렌더 전경](changwon-bonglimsa-pagoda-approach.jpg)에서는 각각 533, 348, 197픽셀로 약 0.82배다. 들린 모서리를 피해 앞으로 돌출된 처마 중앙의 위아래 중간점을 비교했다. 마모된 가장자리를 읽을 때 생기는 몇 픽셀의 오차와 추정 시점을 고려해 비율 차이가 0.10 미만인지 검사한다. 꼭대기는 사진에서 약 165픽셀, 렌더에서 약 94픽셀에 있다. 삼층 처마에서 꼭대기까지의 높이를 일층과 삼층 처마 사이의 거리로 나눈 값은 사진에서 약 0.45, 렌더에서 0.31이다. 같은 모델을 수평 정투영하면 0.41로, 원근이 납작해 보이는 차이의 일부를 설명한다. 이 구간에는 삼층 지붕의 경사면과 받침도 포함되므로 둥근 돌만의 높이는 알 수 없다. 돌 높이를 조정하려면 눈금이 있는 수평 정면 사진으로 상륜부 윤곽과 층간 간격을 확인해야 한다.

The rounded finial spans about 42 pixels above a 54 pixel square collar in the [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg), a ratio of 0.78. Centering the Blender camera on the face at the same horizontal distance and eye height gives 68.9 and 89.5 pixels, a ratio of 0.77. Allowing two pixels at each end of each stone in the photo gives a range of 0.66 to 0.92. The frontal width comparison falls within that range. It leaves the vertical discrepancy unresolved.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 둥근 꼭대기 돌의 폭은 약 42픽셀, 그 아래 사각 받침의 폭은 약 54픽셀로 비율은 0.78이다. 수평 거리와 눈높이를 유지한 채 블렌더 카메라를 정면으로 옮기면 각각 68.9픽셀과 89.5픽셀로 비율은 0.77이다. 사진 속 두 돌의 양 끝에 각각 2픽셀씩 오차를 허용한 범위인 0.66에서 0.92 사이에 든다. 높이 차이의 원인은 여전히 확인되지 않았다.

The [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) also allows a separate check of the rounded top stone. Its tip and the center of the narrow joint below it appear near rows 165 and 198 in the 556 by 800 image. The apparent height divided by width is about 33/42, or 0.79. Allowing two pixels at each boundary gives 29/46 to 37/38 (0.63 to 0.97). The [archival elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T) also shows a relatively tall rounded stone, about 25 pixels high by 34 wide between rows 70 and 95. Both capture dates are unknown.

In the [previous approach](changwon-bonglimsa-pagoda-approach-height-before.jpg) the upper roof gap looked too large and the [top stone](changwon-bonglimsa-pagoda-crown-detail-height-before.jpg) too flat. Lowering the upper roof, collar and narrow joint together by an estimated 30 mm shortened the exposed third body and increased the top stone height from 148 to 182 mm after a further 4 mm adjustment to the neck. The overall height stays fixed. The [new approach](changwon-bonglimsa-pagoda-approach.jpg) brings the spacing ratio from 0.87 to 0.82. The [revised stone](changwon-bonglimsa-pagoda-crown-detail.jpg) gives 0.64 instead of 0.58 from the centered low camera and 0.72 instead of 0.64 in level elevation. Both pass the respective photo ranges with two pixels of uncertainty per boundary. The roof-to-tip rise still looks short in perspective. A scaled elevation is needed to verify the individual heights.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 둥근 돌의 높이는 약 33픽셀, 폭은 42픽셀로 비율은 0.79다. [기록 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T)에서도 위에서 70행부터 95행까지 약 25픽셀, 폭은 34픽셀이다. 두 사진의 촬영일은 알 수 없다.

[수정 전 전경](changwon-bonglimsa-pagoda-approach-height-before.jpg)에서 위쪽 처마 간격이 넓고 [꼭대기 돌](changwon-bonglimsa-pagoda-crown-detail-height-before.jpg)이 납작했다. 삼층 지붕돌과 받침, 잘록한 이음을 함께 30 mm 내린 것으로 추정해 모델링했다. 삼층 몸돌의 노출 높이를 줄이고 이음을 4 mm 더 낮춰 둥근 돌 높이를 148 mm에서 182 mm로 늘렸다. 전체 높이는 유지했다. [수정 후 전경](changwon-bonglimsa-pagoda-approach.jpg)에서 처마 간격 비율은 0.87에서 0.82로 바뀌었다. [둥근 돌](changwon-bonglimsa-pagoda-crown-detail.jpg)의 높이와 폭의 비율은 낮은 정면에서 0.58에서 0.64로, 수평 정투영에서 0.64에서 0.72로 바뀌었다. 각 경계에 2픽셀씩 오차를 허용하면 두 사진의 범위에 각각 들어간다. 원근 시점에서 삼층 처마부터 꼭대기까지는 여전히 짧아 보인다. 돌마다 높이를 확인하려면 눈금이 있는 정면 사진이 필요하다.

The [school view](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) shows a rounded shoulder above the narrow neck. In the [earlier close-up](changwon-bonglimsa-pagoda-crown-profile-before.jpg), straight edges meet abruptly on both sides. The [same camera after refinement](changwon-bonglimsa-pagoda-crown-detail.jpg) shows a gentler turn into the cap. Five extra profile rings use vertices freed from straight footing edges. Front rays at 2.566, 2.675 and 2.696 m verify that the outline extends at least 2 mm beyond the former straight segments scaled to the revised diameter. These offsets are modeling estimates. The stone retains its height.

[학교 전경](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 좁은 목 위의 돌은 어깨가 둥글다. [수정 전 근접 화면](changwon-bonglimsa-pagoda-crown-profile-before.jpg)에서는 양쪽 직선이 각지게 만났다. 기단 직선부의 분할을 줄여 상륜부에 다섯 단면을 더하자 [같은 시점의 화면](changwon-bonglimsa-pagoda-crown-detail.jpg)에서 꼭대기까지 완만하게 이어진다. 바닥에서 2.566, 2.675, 2.696 m 높이에 정면 광선을 쏘아 수정한 지름에 맞춰 확대한 이전 직선보다 2 mm 이상 돌출된 것을 확인했다. 돌출량은 모델링 추정값이며 높이는 그대로다.

### Finial width / 꼭대기 돌의 폭

The [Korea Heritage Service](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) names the square base and inverted bowl. The [Academy](https://encykorea.aks.ac.kr/Article/E0054097) also names a jewel above the bowl. The [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) shows a constriction between two rounded forms. In the [Blender close-up](changwon-bonglimsa-pagoda-crown-detail.jpg) the lower form is partly hidden by the square base. The reimported profile narrows from 236 mm across at 2.486 m to 192 mm at 2.518 m, then widens to 254 mm at 2.596 m. Both forms share one mesh surface. A level side view with a scale would help establish the lower profile and whether the neck marks a physical joint.

[국가유산청](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)은 노반과 복발을, [한국학중앙연구원](https://encykorea.aks.ac.kr/Article/E0054097)은 그 위의 보주까지 기록한다. [학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서는 두 둥근 부분 사이가 잘록하다. [블렌더 근접 화면](changwon-bonglimsa-pagoda-crown-detail.jpg)에서는 노반이 아래쪽 곡면 일부를 가린다. 다시 불러온 모델의 폭은 높이 2.486 m에서 236 mm, 2.518 m에서 192 mm로 좁아졌다가 2.596 m에서 254 mm로 넓어진다. 두 부분은 하나의 곡면으로 이었다. 아래쪽 윤곽과 잘록한 곳의 실제 이음 여부를 확인하려면 눈금자를 함께 찍은 수평 측면 사진이 필요하다.

The rounded stone spans about 42 of 128 pixels across the upper roof in the school view and 34 of 98 in the archival view linked above. With two pixels of uncertainty per edge, the lower limits are 38/132 and 30/102. The [narrower stone](changwon-bonglimsa-pagoda-crown-width-before.jpg) projected at 0.273 of the roof width in the centered camera, below both limits. Increasing the estimated diameter from 232 to 254 mm above the neck gives 0.301 in the [revised model](changwon-bonglimsa-pagoda-crown-detail.jpg). The ratio remains near the low end because further widening would flatten the profile. The two views lack camera calibration.

위 학교 사진에서 삼층 지붕돌 폭 128픽셀 중 둥근 돌은 약 42픽셀이고, 기록 사진에서는 98픽셀 중 약 34픽셀이다. 양쪽 경계에 각각 2픽셀씩 오차를 허용하면 비율의 하한은 38/132와 30/102다. [수정 전](changwon-bonglimsa-pagoda-crown-width-before.jpg) 정면 투영 비율은 0.273으로 두 하한보다 작았다. 목 위쪽의 추정 지름을 232 mm에서 254 mm로 늘린 [수정 모델](changwon-bonglimsa-pagoda-crown-detail.jpg)의 비율은 0.301다. 더 넓히면 윤곽이 납작해져 하한에 가까운 폭을 유지했다. 두 사진의 카메라 보정 정보는 확인되지 않았다.

The neck below the rounded stone spans roughly 32 of 42 pixels in the [school view](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) and 26 of 34 in the [archival elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T). Both suggest a ratio near 0.76. The [earlier neck](changwon-bonglimsa-pagoda-crown-neck-before.jpg) was pinched at 0.59 in level elevation. The [same camera after widening](changwon-bonglimsa-pagoda-crown-detail.jpg) shows a gentler transition. The reimported joint spans 192 mm against a 254 mm cap, or 0.756. These are estimates. The test allows two pixels per edge for blur and the curve of the joint. Neither photograph has a confirmed capture date.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 둥근 돌의 폭 42픽셀 중 아래 목은 약 32픽셀이고 [기록 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T)에서는 34픽셀 중 약 26픽셀이다. 두 비율 모두 약 0.76이다. [수정 전](changwon-bonglimsa-pagoda-crown-neck-before.jpg) 수평 정투영에서 0.59로 잘록하던 목을 넓히니 [같은 시점](changwon-bonglimsa-pagoda-crown-detail.jpg)에서 더 완만하게 이어진다. 다시 불러온 모델에서 목과 둥근 돌의 폭은 각각 192 mm와 254 mm로 비율은 0.756이다. 두 치수는 추정값이다. 사진의 흐림과 이음의 곡률을 고려해 경계마다 2픽셀씩 오차를 허용했다. 두 사진 모두 촬영일은 확인되지 않았다.

### School approach / 학교에서 본 윤곽

[Low inspection view](changwon-bonglimsa-pagoda-approach.jpg), [school view](changwon-bonglimsa-pagoda-school-view.jpg), [KHS photograph 1641380, date unknown](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)

The photograph shows the slope above the lowest rim and the stepped support under the highest roof together. From an estimated eye height of 1.65 m at about 10 m with a 57 mm Blender lens, rays reach both sections within 5 mm of their model targets. That tolerance checks visibility only. In the 556 by 800 frame the tip is at row 164 and the base reaches 701, compared with roughly 165 and 690 in the photograph. The marker and vegetation obscure part of the base.

The three rim centers from top to bottom fall at rows 251, 357 and 481 against about 260, 354 and 470. The tip rise relative to the two roof gaps increases from 0.307 to 0.375 with the camera change alone, still below the photograph's 0.452. The upper and middle rims span 159 and 198 pixels against about 128 and 168. Both appear too wide at this framing even though their relative taper is close. A scaled frontal elevation would distinguish errors in stone widths from the effects of pose and lens.

학교 사진에는 초층 지붕돌 윗면과 삼층 지붕돌 아래 받침이 함께 보인다. 거리를 약 10 m, 눈높이를 1.65 m로 추정하고 블렌더 렌즈를 57 mm로 설정했다. 두 광선이 모델의 목표 지점에서 5 mm 이내에 닿았다. 이 허용치는 가시성만 확인한다. 가로 556, 세로 800픽셀 화면에서 꼭대기와 기단 하단은 164행과 701행에 있고 사진에서는 약 165행과 690행에 있다. 표지석과 나뭇잎이 기단 일부를 가린다.

처마 중앙은 위부터 251행, 357행, 481행에 있고 사진에서는 약 260행, 354행, 470행에 있다. 전체 처마 간격 대비 꼭대기 높이는 시점만 바꿔도 0.307에서 0.375로 늘지만 사진의 0.452보다 작다. 삼층과 이층 처마 폭은 159픽셀과 198픽셀로 사진의 약 128픽셀과 168픽셀보다 넓다. 두 폭의 비율은 비슷하다. 촬영 각도와 렌즈의 영향을 구분하려면 축척이 있는 정면도가 필요하다.

At rows 535, 405 and 304 of the same school view, rays through all 556 pixel centers per row hit continuous body spans of 151, 121 and 100 pixels from bottom to top. The photograph gives about 122, 100 and 80 pixels. The middle and upper roofs span 1.64 and 1.59 times the bodies below them, compared with about 1.68 and 1.60 in the photograph. Both ratios agree within an estimated two pixels per photographed edge. The bodies also look wide, so trimming only the eaves would introduce an overhang error.

같은 학교 시점의 535행, 405행, 304행에서 각 행의 556개 픽셀 중심으로 광선을 쏘았다. 몸돌이 끊김 없이 보이는 폭은 아래부터 151, 121, 100픽셀이고 사진에서는 약 122, 100, 80픽셀이다. 이층과 삼층 지붕돌은 바로 아래 몸돌 폭의 1.64배와 1.59배로 사진의 약 1.68배와 1.60배에 가깝다. 두 비율 모두 사진 경계마다 2픽셀로 추정한 판독 오차 범위에 든다. 몸돌도 넓게 보여 처마만 줄이면 돌출 폭이 부족해진다.

### Roof taper from the school camera / 학교 시점의 지붕돌 폭 비율

The [earlier school view](changwon-bonglimsa-pagoda-school-taper-before.jpg) needed 2.067 px per edge to match both roof widths in the [KHS photograph, date unknown](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg). Reducing the estimated upper span from 790 to 785 mm with the same camera gives 1.835 px per edge in the [revised view](changwon-bonglimsa-pagoda-school-view.jpg). The upper to middle ratio is 0.801 here and 0.780 head-on, versus about 128/168 or 0.762 in the photograph. The check rescales the two projected widths together to total 296 px. It tests proportions only.

[수정 전 학교 시점](changwon-bonglimsa-pagoda-school-taper-before.jpg)에서 국가유산청 사진의 두 처마 폭에 맞추려면 경계마다 2.067픽셀이 필요했다. 카메라를 그대로 두고 삼층 추정 폭을 790 mm에서 785 mm로 줄인 [수정 후 화면](changwon-bonglimsa-pagoda-school-view.jpg)에서는 1.835픽셀이다. 이층 대비 삼층 폭은 학교 시점에서 0.801, 정면에서 0.780이며 사진에서는 약 0.762(128/168)다. 두 폭의 합이 296픽셀이 되도록 같은 배율을 적용해 비례만 확인했다.

<a id="width-fit"></a>

### Width relative to height / 높이에 대한 폭

The marker obscures the base, so use the distance from the tip to the center of the lowest front rim. This also catches differences that cancel when comparing one width with another. The [school render](changwon-bonglimsa-pagoda-school-view.jpg) spans 317 px vertically between these points. The [KHS school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) spans about 305 px (rows 165 to 470) and the [archival elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T) about 242 px (rows 70 to 312). Capture dates are unknown.

| Rim width divided by vertical span / 높이에 대한 처마 폭 | Blender | School / 학교 | Archive / 기록 |
| --- | ---: | ---: | ---: |
| Middle / 이층 | 0.624 | 0.551 | 0.508 |
| Upper / 삼층 | 0.500 | 0.420 | 0.405 |

The raw pixel differences of 18% and 24% include a framing difference. Matching the 317 px model height above the lowest lip to the photograph's 305 px leaves the middle rim 13.3% wider and the upper rim 19.2% wider. Allowing two pixels at each photographed endpoint gives ranges of 9.2% to 17.6% and 14.1% to 24.6%, respectively. These ranges cover edge readings only. Perspective and lens distortion remain unknown.

렌더와 사진에서 직접 잰 폭 차이 18%와 24%에는 화면 배율 차이가 포함된다. 일층 처마부터 꼭대기까지 렌더의 317픽셀을 사진의 305픽셀에 맞추면 이층 처마는 13.3%, 삼층 처마는 19.2% 넓다. 사진에서 각 끝점에 2픽셀씩 오차를 허용하면 차이는 각각 9.2%에서 17.6%, 14.1%에서 24.6%다. 이 범위는 경계 판독 오차만 반영한다. 원근과 렌즈 왜곡의 영향은 알 수 없다.

The Blender check also limits the absolute width error after matching the vertical span. The limits of 13.4% and 19.2% round the current middle and upper errors upward to the next tenth of a percentage point. They guard against a worse fit in this view. They do not establish the actual stone widths.

블렌더 검사에서는 세로 길이를 맞춘 뒤에도 폭 오차의 절댓값을 확인한다. 현재 이층과 삼층의 오차를 소수 첫째 자리까지 올림한 13.4%와 19.2%를 각각 상한으로 삼았다. 이 시점에서 사진과의 차이가 커지는지 확인하는 기준이며 실제 석재 너비를 확정하는 값은 아니다.

In the [school render](changwon-bonglimsa-pagoda-school-view.jpg), the middle and upper rims span 1.636 and 1.586 times their respective body widths. To test narrowing only the roofs, hold the rendered bodies at 121 and 100 px and scale the photographed rims of 168 and 128 px by 317.07/305 to match the vertical span. The resulting ratios fall to 1.443 and 1.331. Even the lower bounds from the photograph are 164/104 = 1.577 and 124/84 = 1.476, allowing two pixels per edge. This image-plane correction would leave too little overhang on both stories. A measured body width or a calibrated elevation would help separate overall width from story height and perspective.

표지석이 기단을 가려 꼭대기부터 일층 정면 처마 중앙까지를 기준으로 삼았다. 두 폭을 서로 비교할 때 사라지는 공통 오차도 확인할 수 있다. 이 높이는 학교 시점 렌더에서 317픽셀, 학교 사진에서 약 305픽셀(165행부터 470행), 기록 사진에서 약 242픽셀(70행부터 312행)이다. 두 사진의 촬영일은 알 수 없다.

[학교 시점 렌더](changwon-bonglimsa-pagoda-school-view.jpg)에서 이층과 삼층 지붕돌의 폭은 각각 몸돌 폭의 1.636배와 1.586배다. 화면에서 지붕돌만 줄이는 경우를 검토했다. 렌더의 몸돌 폭은 121픽셀과 100픽셀로 두고 사진의 지붕돌 폭 168픽셀과 128픽셀에 세로 길이의 비율 317.07/305를 곱하면 각각 1.443배와 1.331배가 된다. 사진의 경계마다 2픽셀씩 오차를 허용한 하한인 164/104 = 1.577배와 124/84 = 1.476배보다 작아 두 층 모두 처마 돌출이 부족해진다. 전체 폭과 층별 높이, 원근의 영향을 구분하려면 몸돌의 실측 폭이나 보정된 정면도가 필요하다.

The [Academy frontal detail](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) provides a separate check on horizontal scale. In the 1200 by 800 image, the groove centers are near columns 420 and 800 and rows 380 and 565. The width divided by height is about 2.05. Allowing an estimated 8 px at each worn edge gives 1.81 to 2.34. The [reimported front](changwon-bonglimsa-pagoda-door-face.jpg) measures 360 mm between jamb centers and 161 mm between horizontal cuts, giving 2.24. Matching the two school rim ratios by scaling all widths at fixed height would require factors of about 0.88 and 0.83 respectively. The door ratio would fall to 1.97 or 1.86, both still plausible. The door alone cannot resolve the width discrepancy. Keep the widths provisional until a scaled view also reproduces the oblique corner height.

[한국학중앙연구원 정면 사진](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig)에서 문비의 가로세로비로 폭을 따로 확인했다. 가로 1200픽셀, 세로 800픽셀 사진에서 홈 중심은 약 420열과 800열, 380행과 565행이다. 가로세로비는 약 2.05이며 마모된 각 경계의 판독 오차를 8픽셀로 추정하면 범위는 1.81에서 2.34다. [다시 불러온 정면](changwon-bonglimsa-pagoda-door-face.jpg)에서 홈 중심 간격은 가로 360 mm, 세로 161 mm로 비율은 2.24다. 높이를 유지한 채 학교 사진의 이층과 삼층 처마 비율에 각각 맞추려면 전체 폭을 약 0.88배와 0.83배로 줄여야 한다. 문비 비율은 1.97과 1.86으로 둘 다 판독 범위 안이다. 문비만으로는 폭을 확정할 수 없다. 사선 사진의 모서리 높이도 재현하는 축척 자료를 확보할 때까지 폭은 추정치로 둔다.

### Testing narrower stones / 석재 폭을 줄였을 때의 비례

The [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows an exposed corner about 305 px high on a block 635 px wide. The existing comparison interval is 0.445 to 0.515. Blender projected the same GLB points at two trial horizontal scales from the school photograph, holding the oblique camera and stone heights fixed. At each width, rays sampled the corner every millimeter to locate both visible endpoints.

[한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 몸돌 폭은 약 635픽셀, 드러난 모서리 높이는 약 305픽셀이다. 기존 비교 범위는 0.445에서 0.515다. 블렌더에서 사선 카메라와 높이를 고정하고 학교 사진에서 얻은 두 배율로 GLB의 수평 좌표만 바꿔 투영했다. 각 폭에서 모서리를 1 mm 간격으로 검사해 노출 구간의 양 끝을 다시 찾았다.

| Horizontal scale / 수평 배율 | Exposed height over width / 노출 높이와 폭의 비 | Full height over width / 전체 높이와 폭의 비 |
| --- | ---: | ---: |
| Existing / 현재 1.000 | 0.465 | 0.489 |
| Middle rim / 이층 처마 0.882 | 0.511 | 0.538 |
| Upper rim / 삼층 처마 0.839 | 0.532 | 0.560 |

The middle trial fits only the exposed segment. The upper trial exceeds the interval for both segments. The full edge includes hidden stone at the joints. Both trials expose the same 308 mm of the corner, from 12 to 320 mm above the block foot. The block occupies 47.8% and 45.5% of the fixed frame respectively, below the photograph’s approximate 52.9% and outside the 2.5 percentage point tolerance. A different lens or crop could change the framing. Retain the estimated widths pending a measured section.

이층 기준은 노출 구간만 범위에 들어오고 삼층 기준은 두 값 모두 범위를 넘는다. 전체 모서리에는 이음부에 가려진 돌도 포함된다. 두 경우 모두 몸돌 하단에서 12 mm부터 320 mm까지 308 mm가 보인다. 같은 시점에서 몸돌은 화면 폭의 47.8%와 45.5%를 차지해 사진의 약 52.9%와 비교하면 허용 오차 2.5%포인트를 벗어난다. 렌즈와 사진을 자른 범위에 따라 달라질 수 있어 실측 단면을 확보할 때까지 추정 폭을 유지한다.

### Exposed second-story face / 이층 몸돌의 노출면

The [Academy frontal close-up](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) shows both outside edges near columns 285 and 935 at mid-height. The exposed center extends from about row 285 to 640. Comparing these lengths on one face removes dependence on the crop. The width-to-height ratio is about 1.83, or 1.71 to 1.96 allowing 8 px per weathered edge. This range covers reading uncertainty only. The camera tilt is unknown.

The [Blender front](changwon-bonglimsa-pagoda-door-face.jpg) measures 600 mm across and 308 mm exposed, giving 1.95. The middle-roof trial gives 1.72 and the upper-roof trial 1.63. Only the last falls outside the estimated interval. The photograph cannot distinguish the current width from the middle-roof trial reliably enough to justify resizing the assembly.

[한국학중앙연구원 정면 사진](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig)에서 이층 몸돌 중간 높이의 양 끝은 약 285열과 935열이고 중앙의 노출 구간은 약 285행부터 640행까지다. 같은 면에서 비교하면 사진을 자른 범위와 무관하게 가로세로비를 구할 수 있다. 비율은 약 1.83이고 마모된 각 경계에 8픽셀씩 판독 오차를 허용하면 1.71에서 1.96이다. 카메라 기울기는 알 수 없어 이 범위에 반영하지 않았다.

[블렌더 정면](changwon-bonglimsa-pagoda-door-face.jpg)에서 폭은 600 mm, 노출 높이는 308 mm로 비율은 1.95다. 이층 처마에 맞춘 값은 1.72, 삼층 처마에 맞춘 값은 1.63로 마지막 값만 판독 범위를 벗어난다. 이 사진만으로는 현재 폭과 이층 처마 기준 폭 중 어느 쪽이 실제에 더 가까운지 가리기 어려워 전체 폭을 유지했다.

### Joint width check / 다섯 폭의 종합 대조

With two pixels per edge, the three bodies admit a common horizontal image scale of 0.7934 to 0.8344. Adding both unobscured roofs narrows it to 0.8286 to 0.8323. Blender checks both intervals for overlap. The earlier 790 mm roof allowed at most 0.8270, below the middle roof minimum of 0.8286.

경계마다 2픽셀의 오차를 허용하면 세 몸돌의 공통 수평 배율은 0.7934에서 0.8344다. 두 처마까지 포함하면 0.8286에서 0.8323이다. 블렌더에서 두 경우 모두 공통 배율이 있는지 확인한다. 이전 삼층 폭 790 mm에서는 상한이 0.8270으로 이층 하한 0.8286보다 작았다.

The [school render](changwon-bonglimsa-pagoda-school-view.jpg) spans 317.1 pixels from the crown tip to the center of the lowest front lip. The [KHS photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) spans about 305 pixels (rows 165 to 470). Allowing two pixels at each end gives a vertical scale of 0.9493 to 0.9746. Even the largest scale compatible with all five widths leaves only 264 pixels of height. Uniform resizing cannot match both axes at this camera pose. The separate close-ups below constrain how far the stones can be narrowed.

[학교 시점 렌더](changwon-bonglimsa-pagoda-school-view.jpg)에서 꼭대기부터 초층 앞 처마 중앙까지는 317.1픽셀이다. [국가유산청 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서는 약 305픽셀이다(165행부터 470행). 양 끝에 각각 2픽셀의 오차를 허용하면 세로 배율은 0.9493에서 0.9746이다. 다섯 폭에 맞는 가장 큰 배율을 써도 높이는 264픽셀에 그친다. 이 시점에서는 가로와 세로를 같은 배율로 조정해 두 방향을 모두 맞출 수 없다. 아래 근접 사진을 보면 석재 폭을 줄이는 데에도 한계가 있다.

At the fixed school framing, a least-squares fit to the three body widths and the middle and upper rim widths gives a horizontal multiplier of 0.824. The fitted widths minus the photograph widths are +2.4, -0.3, +2.4, -4.9 and +2.6 px in that order. The lowest rim is partly hidden by foliage and was excluded.

Applying this trial multiplier to both horizontal axes at fixed height gives an exposed corner height of 0.540 times the block width in the Academy oblique, above the estimated upper limit of 0.515. The frontal face ratio falls to 1.60, below 1.71. The school view alone would suggest a narrower tower than either close-up supports at these camera poses. The multiplier describes the image comparison only.

학교 시점에서 몸돌 세 곳과 이층, 삼층 처마의 폭을 최소제곱법으로 맞춘 수평 배율은 0.824이다. 이 배율을 적용한 폭에서 사진의 폭을 빼면 순서대로 +2.4, -0.3, +2.4, -4.9, +2.6픽셀이다. 나뭇잎에 일부 가린 일층 처마는 제외했다.

높이를 유지하고 두 수평축에 이 배율을 적용하면 한국학중앙연구원 사선 시점에서 몸돌 폭 대비 모서리 노출 높이가 0.540로 추정 상한 0.515를 넘는다. 정면 노출면의 가로세로비는 1.60으로 하한 1.71보다 작다. 현재 시점에서 학교 사진에만 맞추면 두 근접 사진에서 보이는 것보다 탑이 좁아진다. 이 배율은 화면 비교에만 사용했다.

The least-squares trial misses the middle rim by more than 4 px. Testing the two limits that fit all five school widths (0.8286 and 0.8323) gives exposed corner ratios of 0.538 and 0.536 in the Academy oblique. Both exceed 0.515. At a fixed exposed height of 308 mm the frontal width-to-height ratio scales directly with width. The Academy frontal interval therefore requires a multiplier of 0.8772 to 1.0085. No width in the school interval fits that face at this height. A measured second-story width and exposed height would help resolve the discrepancy.

최소제곱법으로 맞추면 이층 처마의 오차가 4픽셀을 넘는다. 학교 사진의 다섯 폭을 모두 만족하는 배율의 양 끝값 0.8286과 0.8323을 적용하면 한국학중앙연구원 사선 시점에서 몸돌 폭 대비 모서리 노출 높이는 각각 0.538과 0.536으로 상한 0.515를 넘는다. 노출 높이를 308 mm로 고정하면 정면 가로세로비는 폭에 비례한다. 정면 사진에 맞는 배율은 0.8772에서 1.0085로 학교 사진의 범위와 겹치지 않는다. 이층 몸돌의 폭과 노출 높이를 실측하면 이 차이를 판단할 수 있다.

The fixed framing above also changes the apparent height. To compare proportions, divide the five-width scale interval by the vertical scale interval, pairing opposite endpoints. The school image then gives 0.85019 to 0.87675. The Academy frontal minimum is 0.87723. Reducing the shortest allowed school height from 301 to 300.83 px would close that gap. This fraction of a pixel is too small to distinguish the two estimates reliably. The camera poses remain approximate. Keep the estimated widths until a scaled elevation or measurements establish the proportions.

위 고정 구도에서는 화면에 보이는 높이도 다르다. 비례를 비교하기 위해 다섯 폭의 배율 하한을 세로 배율 상한으로, 폭의 상한을 세로 하한으로 나눴다. 학교 사진에서 얻은 범위는 0.85019에서 0.87675로 한국학중앙연구원 정면 사진의 하한 0.87723에 가깝다. 학교 사진에서 허용한 최소 높이를 301픽셀에서 300.83픽셀로만 줄여도 두 범위가 만난다. 촬영 구도가 추정인 데다 차이가 한 픽셀에도 못 미쳐 두 추정치를 확실히 구분하기 어렵다. 축척이 있는 입면도나 실측값을 확보할 때까지 추정 폭을 유지한다.

The [KHS archival elevation](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T) gives a separate test of that near agreement. Allowing two pixels per edge, divide each rim span (123 and 98 px, each within 4 px) by the tip-to-lowest-rim height (242 px within 4 px), then by the corresponding Blender ratio above. Both rims admit a common multiplier of 0.77490 to 0.85479. Only 0.85019 to 0.85479 also fits the school photograph. This falls below the Academy frontal minimum of 0.87723. A single horizontal rescaling cannot reconcile all three projections under these assumptions. Camera angle and edge loss remain unresolved.

[국가유산청 기록 사진](https://digital.khs.go.kr/record/imageViewObjectStorageFile.do?ichDataUid=13923037343956202716&type=T)으로 두 추정치가 얼마나 가까운지 다시 확인했다. 가장자리마다 2픽셀의 오차를 허용했다. 처마 폭 123픽셀과 98픽셀을 각각 꼭대기부터 일층 처마까지의 높이 242픽셀로 나눈 뒤 위 표의 블렌더 비율로 나눴다. 각 길이의 오차 범위는 4픽셀이다. 두 처마에 공통으로 맞는 배율은 0.77490에서 0.85479이고 학교 사진과 겹치는 범위는 0.85019에서 0.85479이다. 한국학중앙연구원 정면 사진의 하한 0.87723보다 작아 이 조건에서는 가로 배율 하나로 세 시점을 모두 맞출 수 없다. 촬영 각도와 모서리 손실의 영향은 아직 알 수 없다.

### Visible jambs / 문비 양쪽의 홈

The [Academy frontal detail](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) shows narrow lines framing the stone. In the [Blender view](changwon-bonglimsa-pagoda-door-face.jpg), check that the stone inside the outline stays flush with the surrounding face. At 122 heights per jamb, rays hit the face 16 mm to either side of the groove center. All 488 hits lay within 0.3 mm of the modeled face plane. The scan stops 20 mm short of each horizontal cut to avoid the worn corners. These distances test the mesh. The photograph does not resolve the surface to that precision.

[한국학중앙연구원 정면 사진](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig)에는 가는 선으로 새긴 문비가 보인다. [블렌더 정면 화면](changwon-bonglimsa-pagoda-door-face.jpg)에서 문비 안쪽 돌 표면과 바깥쪽 면이 나란한지 확인했다. 세로 홈마다 높이 122곳에서 중심 좌우 16 mm 지점에 광선을 쏘았다. 488곳 모두 모델의 기준면에서 0.3 mm 이내였다. 닳은 모서리를 피하려고 위아래 가로 홈 중심에서 각각 20 mm를 띄웠다. 이 수치는 모델 검사 기준이며 사진으로 그 정도의 단차를 판독할 수는 없다.

At mid-height, a horizontal scan of the reimported front at 1 mm intervals finds two separate grooves deeper than 0.5 mm. Their centers sit 118 mm from the left edge and 122 mm from the right, or 19.7% and 20.3% of the face width. The Academy frontal photograph above gives about 20.8% on each side (135 of 650 px). Both fall within the estimated 17.9% to 23.8% interval allowing 8 px per boundary. This checks the exposed cuts even if a new surface covers the underlying vertices. The photograph does not establish groove depth.

다시 불러온 몸돌 정면의 중간 높이에서 1 mm 간격으로 가로 단면을 검사하면 깊이 0.5 mm를 넘는 홈 두 곳이 따로 나타난다. 홈 중심까지의 거리는 왼쪽 끝에서 118 mm, 오른쪽 끝에서 122 mm로 몸돌 폭의 19.7%, 20.3%다. 위 한국학중앙연구원 정면 사진에서는 양쪽 모두 약 20.8%(650픽셀 중 135픽셀)다. 경계마다 8픽셀의 판독 오차를 허용하면 두 값 모두 추정 범위인 17.9%에서 23.8% 안에 든다. 이 검사는 새 표면이 기존 꼭짓점을 가려도 홈이 실제로 드러나는지 판별한다. 사진만으로 홈 깊이는 확인할 수 없다.

The [Academy frontal detail](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig) shows both vertical cuts reaching the worn lower border. Following each detected groove from the sill center to the lintel center at 1 mm intervals gave 162 consecutive hits per side deeper than 0.5 mm. This threshold tests continuity in the model. The photograph cannot resolve the depth or small losses along the cuts.

[한국학중앙연구원 정면 사진](https://devin.aks.ac.kr/image/566818b0-6fab-4346-8ac4-1a69c3442d78?preset=orig)에서 양쪽 세로 홈이 닳은 아래 테두리까지 이어진다. 모델에서 찾은 양쪽 홈을 아래 테두리 중심부터 위 테두리 중심까지 1 mm 간격으로 검사했다. 양쪽 각각 162개 지점에서 깊이가 모두 0.5 mm를 넘었다. 이 기준은 모델에서 홈이 끊어지지 않는지 확인하기 위한 값이다. 사진으로는 실제 깊이나 작은 손상까지 판별하기 어렵다.

The [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows two narrow vertical traces below the lintel on the shaded face. At each millimeter from 1.321 to 1.476 m above the modeled foot, rays sample each trace and the stone 16 mm to either side. All 936 samples confirm separate grooves with flush shoulders below the lintel and a recessed inner junction at the top. From the [oblique camera](changwon-bonglimsa-pagoda-second-story-door.jpg), all 312 rays to the groove centers first hit the sampled stone within 0.5 mm of the target. Neither the lip nor the overhanging roof hides those points. The lower ends fade in the photograph. These limits describe the mesh only.

[한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 그늘진 옆면의 위쪽 가로선 아래에 가느다란 세로 흔적 두 줄이 보인다. 모델 바닥에서 1.321 m부터 1.476 m까지 1 mm 간격으로 각 홈의 중심과 양옆 16 mm 지점을 검사했다. 광선 표본 936개로 두 홈의 양옆은 평평하고 위쪽 안쪽 모서리는 가로 홈과 이어지는 것을 확인했다. [사선 카메라](changwon-bonglimsa-pagoda-second-story-door.jpg)에서 두 홈의 중심으로 쏜 광선 312개 모두 목표점에서 0.5 mm 이내에 처음 닿았다. 홈 가장자리나 처마가 검사 지점을 가리지 않았다. 사진에서는 아래 끝이 흐려 검사 범위는 모델에만 해당한다.

The [2017 Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows the top line of each outline beneath the projecting stone. From the [same modeled approach](changwon-bonglimsa-pagoda-second-story-door.jpg), the first surface hit was within 0.5 mm of each of the 361 sampled points per lintel. This checks that neither groove disappears behind the roof or its own edge. The photograph does not resolve the depth or continuity of the weathered cuts at this scale.

[2017년 한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 돌출된 지붕돌 아래로 두 면의 문비 위쪽 가로선이 보인다. [모델의 같은 사선 시점](changwon-bonglimsa-pagoda-second-story-door.jpg)에서 가로 홈마다 361곳을 향해 광선을 쏘니 모두 목표점에서 0.5 mm 이내에 처음 닿았다. 지붕돌이나 홈 가장자리가 두 홈을 가리지 않는지 확인한 결과다. 사진만으로 닳은 홈의 깊이나 이 간격에서의 연속성을 판단할 수 없다.

### Camera distance and silhouette / 촬영 거리와 윤곽

The [low approach](changwon-bonglimsa-pagoda-approach.jpg) looks up from 0.79 m. For each trial on the reimported GLB, multiply the camera’s horizontal coordinates (-0.72, -5.8) and 41 mm lens by the same factor. Keep the target at (0, 0, 1.30) in Blender meters. Compare the central front lips with the [KHS school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg). The last column uses the vertical distance from the tip to the lowest lip, so the marker in front of the base does not affect it.

[낮은 접근 시점](changwon-bonglimsa-pagoda-approach.jpg)의 눈높이는 0.79 m다. GLB를 다시 불러와 카메라 수평 좌표 (-0.72, -5.8)와 초점거리 41 mm에 같은 배율을 적용했다. 블렌더에서 주시점은 (0, 0, 1.30) m로 고정했다. 정면 처마 중앙을 [국가유산청 학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)과 대조했다. 마지막 열은 기단 앞 표지석의 영향을 피하려고 꼭대기부터 일층 처마까지의 높이를 기준으로 삼았다.

| Scale / 배율 | Tip rise above top rim divided by total rim spacing / 전체 처마 간격 대비 꼭대기 높이 | Upper gap divided by lower gap / 아래 간격 대비 위 간격 | Middle rim width divided by vertical span / 높이 대비 이층 처마 폭 |
| --- | ---: | ---: | ---: |
| 1 | 0.307 | 0.820 | 0.688 |
| 9 / 5.8 | 0.344 | 0.844 | 0.678 |
| 15 / 5.8 | 0.370 | 0.858 | 0.673 |
| 30 / 5.8 | 0.390 | 0.866 | 0.671 |
| School photo / 학교 사진 | ~0.452 | ~0.810 | ~0.551 |

All four spacing ratios fall within 0.10 of the photograph. Moving back brings the crown closer to the reference but leaves the middle roof visibly broad. Even the more elevated school camera gives 0.624. Distance alone cannot account for the difference in these trials. A measured span or calibrated elevation is still needed before changing the estimated widths.

네 시점 모두 처마 간격 비율과 사진 판독값의 차이가 0.10 이내다. 뒤로 갈수록 꼭대기 높이 비율은 사진에 가까워지지만 이층 처마는 여전히 넓어 보인다. 눈높이를 높인 학교 시점에서도 폭 비율은 0.624다. 이번 비교에서는 촬영 거리만으로 폭 차이가 설명되지 않는다. 추정 폭을 수정하려면 실측 폭이나 축척을 확인한 정면도가 필요하다.

<a id="verify-glb"></a>

## Verify the exported asset / 내보낸 모델 검사

Run both checks from the repository root. The Blender command reads the existing GLB without rebuilding it. The Node check validates the manifest and enforces the draft's size, triangle and draw call limits.

저장소 최상위 폴더에서 두 검사를 실행한다. 블렌더는 기존 GLB를 다시 만들지 않고 읽어 검사한다. Node는 매니페스트를 검증하고 파일 용량, 삼각형 수, 드로 콜 수가 초안의 한도를 지키는지 확인한다.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_hero_changwon_bonglimsa_pagoda.py -- --check-only
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkManifest } from './scripts/validate-assets.mjs'
const path = 'contributions/assets/changwon-bonglimsa-pagoda.json'
const manifest = JSON.parse(readFileSync(path, 'utf8'))
assert.deepEqual(manifest.origin, [128.65266473461, 35.2459410051332])
const report = checkManifest(path, manifest)
assert.deepEqual(report.errors, [])
assert.deepEqual(report.warnings, [])
assert.deepEqual(report.files, ['public/models/heroes/changwon-bonglimsa-pagoda.glb'])
const [asset] = report.results
assert.deepEqual(asset.size_m, [1.48, 2.70, 1.48])
assert.equal(asset.minY, 0)
assert.ok(asset.bytes <= 535540 && asset.tris <= 10038, JSON.stringify(asset))
assert.equal(asset.drawCalls, 1)
assert.equal(asset.textures.length, 0)
console.log(asset)
JS
```

### Visible stone surfaces / 석재의 가시 면

The closed stones use single-sided rendering. The only change to the GLB was removing the double-sided material flag. The binary geometry and vertex colors match byte for byte. In both exports the first surface facing the camera covered 84,505 pixel centers in the school view and 290,635 in the oblique door detail. No first hit faced away from either camera. These separate visibility checks cover the silhouette and the recesses at the sampled resolution. They do not verify real dimensions or other viewing angles.

닫힌 석재의 바깥 면만 렌더링한다. GLB에서 재질의 양면 표시 설정만 제거했으며 형상과 정점 색상의 바이너리 데이터는 바이트 단위로 일치한다. 변경 전후 모두 학교 시점에서 84,505개, 문비 사선 시점에서 290,635개 픽셀의 중심을 지나는 광선이 석재에 닿았다. 처음 닿은 면이 카메라를 등진 경우는 없었다. 이 검사는 두 화면의 해상도에서 윤곽과 홈이 보이는지 확인하며 실제 치수나 다른 시점은 검증하지 않는다.

### Exported face directions / 내보낸 모델의 면 방향

Three.js r187 loaded the GLB without a placement transform. Its bounds run from (-0.74, 0, -0.74) to (0.74, 2.70, 0.74) m. To distinguish the full door from the partial outline in the [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig), cast rays toward the axis from 1 m away on each cardinal axis at the heights below. The table gives first-hit depths in mm behind the estimated 0.30 m half-width, rounded to 0.01 mm. These local directions do not establish a compass bearing.

Three.js r187에서 별도의 배치 변환 없이 GLB를 읽었다. 경계는 (-0.74, 0, -0.74) m부터 (0.74, 2.70, 0.74) m까지다. [한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에 보이는 문비와 옆면의 부분 윤곽을 구분하기 위해 아래 높이에서 네 방향으로 중심축에서 1 m 떨어진 지점부터 중심축을 향해 광선을 쏘았다. 몸돌 반폭을 0.30 m로 추정하고 이 기준면에서 처음 닿은 지점까지의 깊이를 0.01 mm 단위로 반올림했다. 모델 좌표만으로 현장 방위를 알 수 없다.

| Model face / 모델 면 | Y=1.315 m | Y=1.400 m | Y=1.476 m | Y=1.510 m |
| --- | ---: | ---: | ---: | ---: |
| +Z | 1.60 | 0 | 4.00 | 0 |
| +X | 0 | 0 | 3.00 | 0 |
| -Z | 0 | 0 | 0 | 0 |
| -X | 0 | 0 | 0 | 0 |

Run this check from the repository root with the project's Three.js dependency installed. It checks the ground plane, centered footprint and recorded height before testing both jambs on each carved face. The 0.01 mm tolerance checks mesh consistency only. The plain rear faces remain estimates.

프로젝트의 Three.js를 설치한 상태에서 저장소 최상위 폴더에서 실행한다. 바닥 높이, 밑면의 중심과 문헌에 기록된 높이를 확인한 뒤 문비가 있는 두 면의 좌우 홈을 검사한다. 허용 오차 0.01 mm는 메시의 일관성을 확인하는 데만 쓴다. 뒤쪽 두 면을 평평하게 둔 것은 추정이다.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const bytes = readFileSync('public/models/heroes/changwon-bonglimsa-pagoda.glb')
const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
scene.updateMatrixWorld(true)
const bounds = new Box3().setFromObject(scene, true)
for (const [corner, expected] of [
  ['min', new Vector3(-0.74, 0, -0.74)],
  ['max', new Vector3(0.74, 2.70, 0.74)]
]) {
  assert.ok(bounds[corner].distanceTo(expected) < 0.00001,
    `Unexpected ${corner} corner in meters: ${bounds[corner].toArray()}`)
}
for (const [face, x, z, lintel, sill] of [
  ['+Z', 0, 1, 4, 1.6], ['+X', 1, 0, 3, 0],
  ['-Z', 0, -1, 0, 0], ['-X', -1, 0, 0, 0]
]) {
  const center = face === '+Z' ? -0.002 : 0
  for (const [offset, y, expected] of [
    [0, 1.315, sill], [0, 1.400, 0], [0, 1.476, lintel], [0, 1.510, 0],
    [center - 0.18, 1.410, lintel], [center + 0.18, 1.410, lintel]
  ]) {
    const origin = new Vector3(x + z * offset, y, z - x * offset)
    const ray = new Raycaster(origin, new Vector3(-x, 0, -z))
    const [hit] = ray.intersectObject(scene, true)
    assert.ok(hit, `missing stone at ${face} ${offset} ${y}`)
    const depth = (hit.distance - 0.70) * 1000
    assert.ok(Math.abs(depth - expected) < 0.01,
      `${face} at offset ${offset}, Y=${y} measured ${depth} mm, expected ${expected} mm`)
  }
}
console.log('Verified 24 second-story samples in GLB coordinates')
JS
```

## Stone contacts / 석재 연결 상태

The [school view](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) partly obscures the footing. To check for gaps in the model, Blender tested 480 points around the capstone, 1 mm inside its estimated 1.34 m square base. At all four corners and along each side the capstone overlapped the footing by 7.00 mm to the nearest 0.01 mm. This is a modeling allowance. The photograph does not show the joint depth.

[학교 전경](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서는 기초 일부가 가려져 있다. 모델에 틈이 있는지 확인하려고 한 변을 1.34 m로 추정한 갑석 밑면의 가장자리에서 1 mm 안쪽으로 네 모서리를 포함해 480곳을 검사했다. 모든 지점에서 갑석과 기초가 0.01 mm 단위로 반올림해 7.00 mm씩 겹쳤다. 모델의 틈을 막기 위한 여유분이며 사진으로 실제 이음 깊이를 알 수 없다.

The [Korea Heritage Service](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453) places the carved door on the second story. A horizontal section of the first story can miss a sill or lintel. On the isolated first body, 12 vertical profiles followed the center and offsets of 0.20 m to either side on each face. From 0.460 to 0.930 m at 1 mm intervals, all 5,652 additional samples followed the straight taper within 0.001 mm, including across the colored repair. This checks the mesh only. Actual wear and the repair path remain estimates.

[국가유산청 기록](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=2113800260000&ctptUid=13898859694471402453)에 따르면 문비는 이층에 있다. 일층 몸돌의 가로 단면만 보면 문턱이나 인방의 가로 홈을 놓칠 수 있다. 일층 몸돌만 분리해 네 면의 중앙과 좌우 0.20 m 지점에서 세로 단면 12개를 검사했다. 높이 0.460 m부터 0.930 m까지 1 mm 간격으로 추가 검사한 5,652곳 모두 보수 흔적을 채색한 부분을 포함해 양 끝을 이은 직선에서 0.001 mm 이내였다. 모델 형상만 확인한 결과이며 실제 마모와 보수선의 경로는 추정이다.

In the [school photograph](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg), the rounded crown sits on a square block above the third roof. The [Blender view](changwon-bonglimsa-pagoda-school-view.jpg) shows the same sequence. To check for gaps away from the center, 480 additional component rays sampled 120 positions around each joint. The block overlaps the roof by 12.80 to 13.23 mm near the edge of its seat. The crown overlaps the block by about 3 mm. These are mesh contacts. The photograph does not establish the actual bedding depths.

[학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)과 [블렌더 화면](changwon-bonglimsa-pagoda-school-view.jpg)에서 삼층 지붕돌 위의 네모난 돌이 둥근 머리장식을 받친다. 중심에서 벗어난 곳에 틈이 있는지 확인하기 위해 두 접합부의 둘레를 각각 120곳씩, 구성 요소별 광선 총 480개로 추가 검사했다. 모델에서 네모난 돌과 지붕돌은 받침 가장자리 부근에서 12.80~13.23 mm, 둥근 머리장식과 네모난 돌은 약 3 mm 겹친다. 사진으로 실제 접합 깊이는 알 수 없다.

The [Academy account](https://encykorea.aks.ac.kr/Article/E0054097) places the door carving on the second body stone. Ten additional rays on that isolated GLB component compared each face center with its two jambs, lintel and lower edge. The front cuts recede 4 mm at the jambs and lintel and 1.6 mm at the sill center. The adjoining face recedes 3 mm at the jambs and lintel and stays flush at the lower center. The Academy oblique shows the upper groove between the jambs on both faces. At 361 positions per face, spaced 1 mm apart, the reimport check compared the groove at 1.476 m with the stone 34 mm above it. All samples were recessed, 4 mm on the front and 3 mm on the right within a 0.3 mm tolerance. These are model depths. The [oblique photograph](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) leaves the adjoining lower edge unclear.

[한국민족문화대백과사전](https://encykorea.aks.ac.kr/Article/E0054097)은 이층 몸돌에 문비를 새겼다고 기록한다. GLB에서 이층 몸돌만 분리해 광선 10개로 두 면의 중앙과 좌우 홈, 위아래 홈의 중앙을 비교했다. 정면의 양옆과 위는 4 mm, 아래 중앙은 1.6 mm 들어간다. 옆면의 양옆과 위는 3 mm 들어가고 아래 중앙은 평평하다. 한국학중앙연구원 사선 사진에서 두 면 모두 양옆 홈 사이로 위쪽 홈이 이어진다. 다시 불러온 모델에서 면마다 1 mm 간격으로 361곳을 골라 높이 1.476 m의 홈과 그보다 34 mm 위의 돌 표면을 비교했다. 모든 지점에서 허용 오차 0.3 mm 이내로 정면은 4 mm, 오른쪽 면은 3 mm 들어갔다. 깊이는 모델 추정값이다. [사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 옆면 아래쪽은 불분명하다.

Blender reimport found 14 closed, outward-facing components with no collapsed triangles. After welding shading splits within 0.001 mm on a temporary mesh, a separate axial section identified ten components from footing to crown. Each of the nine neighboring pairs overlaps along the centerline and has intersecting surfaces. All four off-axis pilasters intersect the first body directly. This excludes a gap hidden by a connection through a pilaster. The section uses 24 component rays in addition to the 15,152 scene probes. The four modeled corner pilasters overlap the first body to represent carved relief. The component count describes the mesh. It does not establish the number of separate stones or the actual joint depths.

GLB를 블렌더에 다시 불러와 임시 메시에서 0.001 mm 이내의 음영 경계 정점을 합쳤다. 구성 요소 14개 모두 표면이 닫혀 있고 바깥을 향하며 면적이 0인 삼각형은 없었다. 장면 광선 15,152개와 별도로 구성 요소별 광선 24개를 쏘아 중심축에서 기초부터 머리장식까지 열 부분을 확인했다. 맞닿은 아홉 쌍은 모두 중심축에서 겹치고 표면도 서로 교차했다. 모서리 기둥 네 개도 각각 일층 몸돌과 직접 교차해 기둥만으로 연결된 틈이 없음을 확인했다. 일층 몸돌에 새긴 모서리 기둥은 몸돌과 겹치는 네 부분으로 표현했다. 구성 요소 수는 모델 기준이며 실제 석재 수와 이음 깊이는 확인할 수 없다.

The [Academy account](https://encykorea.aks.ac.kr/Article/E0054097) describes both square steps as carved into one capstone. On reimport, 480 points around each square tread included all corners and side midpoints. At all 960 points a downward ray reached the same capstone within 1 mm of the estimated tread heights of 0.3895 and 0.435 m. Upward rays at those positions missed the first body and all four pilasters, so none concealed either sampled outline. These component checks are separate from the scene probes.

[한국학중앙연구원 기록](https://encykorea.aks.ac.kr/Article/E0054097)에 따르면 갑석 한 장에 각형 받침 두 단을 새겼다. GLB를 다시 불러와 각 단의 네 모서리와 각 변의 중점을 포함해 둘레를 따라 480곳씩 검사했다. 총 960곳에서 아래로 쏜 광선이 모두 같은 갑석에 닿았다. 아래 단과 위 단의 높이는 각각 추정값 0.3895 m와 0.435 m에서 1 mm 이내였다. 같은 위치에서 위로 쏜 광선은 일층 몸돌과 모서리 기둥 네 개를 모두 비켜가 두 단의 윤곽이 검사 지점에서 가려지지 않았다. 이 검사는 장면 광선 검사와 별도로 진행했다.

The [Academy description](https://encykorea.aks.ac.kr/Article/E0054097) identifies the corner pilasters as relief on the first body. The body concealed small gaps between the modeled relief and the uneven roof underside. Separate sections through the four pilaster centers found three gaps of 0.084, 0.143 and 0.322 mm. After extending the tops by 1 mm, a 3 by 3 grid on each pilaster checks the center, edge midpoints and corners, inset 1 mm from the perimeter. At these 36 positions, 144 component rays measure overlaps of 0.630 to 1.156 mm with the roof and 5 mm with the upper seat, independently of the body. All four pilasters intersect both adjoining surfaces. The overlap is a mesh allowance. The photographs cannot resolve these joints at this scale.

[한국학중앙연구원 기록](https://encykorea.aks.ac.kr/Article/E0054097)은 일층 몸돌 모서리에 기둥을 새겼다고 설명한다. 모델에서 몸돌에 가려진 기둥 네 곳의 중심 단면을 따로 검사하니 세 곳에서 지붕돌 밑면과 0.084, 0.143, 0.322 mm의 틈이 보였다. 기둥 윗면을 1 mm 높인 뒤 각 기둥의 중심과 가장자리에서 1 mm 안쪽인 네 변의 중앙과 네 모서리를 검사했다. 총 36곳에서 구성 요소별 광선 144개로 확인한 결과 지붕돌과 0.630에서 1.156 mm, 갑석 윗단과 5 mm 겹쳤다. 이는 모델의 틈을 막기 위한 여유분이며 사진으로 실제 이음부의 치수를 판별할 수 없다.

The [Academy oblique](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig) shows the carved second body seated between the roofs. The centerline check alone could miss a gap at the near corner. At 480 points along a square 1 mm inside the body perimeter, 1,920 rays tested the isolated block and both roofs. The mesh overlaps by 12.54 to 13.41 mm below and 3.68 to 4.38 mm above. These are modeling allowances. The photograph does not establish the hidden joints.

[한국학중앙연구원 사선 사진](https://devin.aks.ac.kr/image/00238f1b-2d88-45c9-8fac-ef86146bc569?preset=orig)에서 문비가 새겨진 이층 몸돌은 두 지붕돌 사이에 놓여 있다. 중심축 검사로 놓칠 수 있는 모서리 틈을 확인하기 위해 몸돌 둘레에서 1 mm 안쪽 480곳에 광선 1,920개를 쏘아 세 부재를 따로 검사했다. 모델에서 아래쪽은 12.54에서 13.41 mm, 위쪽은 3.68에서 4.38 mm 겹친다. 틈을 막기 위한 여유분이며 사진으로 내부 이음부의 치수는 알 수 없다.

The [school approach](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg) shows the taper of the first and third bodies. Their modeled feet are wider than their heads, so each joint needs its own sampling square. At 480 positions per joint, 1 mm inside each end, the first body overlaps the cap by 5.00 mm and its roof by 3.60 to 4.39 mm. The third body overlaps the middle roof by 10.17 to 11.52 mm and the top roof by 3.71 to 4.31 mm. Across all three bodies the six joints passed 2,880 paired contact tests on isolated stones. These mesh checks are separate from the scene probes. The taper and hidden overlaps remain estimates.

[학교 전경](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 일층과 삼층 몸돌이 위로 좁아지는 모습을 볼 수 있다. 모델에서도 아래가 더 넓어 위아래 단면에 맞춰 각각 가장자리에서 1 mm 안쪽 480곳을 검사했다. 일층 몸돌은 갑석과 5.00 mm, 일층 지붕돌과 3.60에서 4.39 mm 겹쳤다. 삼층 몸돌은 이층 지붕돌과 10.17에서 11.52 mm, 삼층 지붕돌과 3.71에서 4.31 mm 겹쳤다. 전체 장면 검사와 별도로 세 몸돌의 이음부 여섯 곳에서 석재를 분리해 마주 보는 표면 2,880쌍의 접촉을 확인했다. 몸돌의 기울기와 안쪽 겹침은 추정값이다.

### Roof tones / 지붕돌 명암

In the [KHS school photograph, date unknown](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg), the lower two slopes appear darker than their rims. The [previous school render](changwon-bonglimsa-pagoda-roof-tone-before.jpg) lost most of that contrast. The [revised view](changwon-bonglimsa-pagoda-school-view.jpg) uses estimated vertex colors on those slopes. The [oblique](changwon-bonglimsa-pagoda-second-story-door.jpg) still separates the pale bedding joint, raised corner, four ledges and incised door. Lighting and stone condition cannot be separated from these photographs.

In the 556 by 800 renders, mean green values in Blender's decoded JPEG pixels were sampled over columns 240 through 279 and five rows centered at each listed row, counting from the top starting at zero. The lower slope and rim (452, 474) changed from 0.464 and 0.473 to 0.328 and 0.472. The middle pair (328, 351) changed from 0.416 and 0.457 to 0.330 and 0.455. These are render comparisons only. The exported position, normal and index buffers remained byte-identical.

[국가유산청 학교 사진](https://www.heritage.go.kr/unisearch/images/tangible_cult_prop/1641380.jpg)에서 아래 두 지붕돌의 경사면은 처마 끝보다 어둡다. [수정 전](changwon-bonglimsa-pagoda-roof-tone-before.jpg)에는 차이가 작아 [수정 후](changwon-bonglimsa-pagoda-school-view.jpg) 두 경사면의 정점 색을 추정해 조정했다. 같은 시점에서 가로 40픽셀, 세로 5픽셀씩 비교하니 경사면의 녹색 채널 평균은 일층 0.464에서 0.328, 이층 0.416에서 0.330으로 낮아졌다. 실제 석재의 반사율은 알 수 없다. 사선 화면에서 밝은 이음부와 처마 모서리, 받침 네 단과 문비를 확인했다. 정점 위치와 법선, 삼각형 인덱스는 그대로다.

The reimport check also compares vertex colors before lighting. Across the central 0.32 m of each front face, the mean green channel on the shoulder divided by that on the outer rim is 0.500, 0.484 and 0.969 from bottom to top. The check uses 0.75 to distinguish the two darkened slopes from the pale top slope. This cutoff tests the modeled colors only.

다시 불러온 모델에서 조명을 적용하기 전의 정점 색도 비교했다. 각 정면 중앙 0.32 m 구간에서 지붕돌 경사면의 녹색 채널 평균을 처마 끝의 평균으로 나눈 값은 아래부터 0.500, 0.484, 0.969다. 아래 두 경사면과 밝은 삼층 경사면을 구별하는 기준값 0.75는 모델의 색을 검사하는 데만 쓴다.

## School view in two lighting conditions / 학교 시점의 주야간 비교

The [day](changwon-bonglimsa-pagoda-school-view.jpg) and [night](changwon-bonglimsa-pagoda-school-night.jpg) renders share a camera. The rounded crown and three separate roof outlines remain visible at night. The shadow below the middle eave obscures much of the incision. Use the [daylight oblique](changwon-bonglimsa-pagoda-second-story-door.jpg) to inspect the door and support ledges. The cool light is illustrative. The school lighting has not been surveyed. Use `--night-only` in place of `--check-only` above to render the existing GLB without exporting it.

[낮](changwon-bonglimsa-pagoda-school-view.jpg)과 [밤](changwon-bonglimsa-pagoda-school-night.jpg)은 같은 시점에서 렌더링했다. 밤에도 둥근 머리장식과 세 층의 지붕 윤곽은 구분된다. 이층 처마 아래 그늘에서는 문비의 홈이 잘 보이지 않는다. 문비와 받침 단은 [낮의 사선 화면](changwon-bonglimsa-pagoda-second-story-door.jpg)에서 확인할 수 있다. 야간의 푸른빛은 비교용으로 설정했으며 학교 조명은 실측하지 않았다. 위 명령에서 `--check-only`를 `--night-only`로 바꾸면 기존 GLB를 다시 내보내지 않고 야간 화면을 만든다.

<a id="next-site"></a>

## Next revision / 다음 수정

Queue the main pavilion eave at Jecheon Cheongpung Hanbyeongnu for the next regional revision. The Korea Heritage Service distinguishes its double eave from the single eave on the stair wing. The current Blender generator uses the same single row of projecting rafter ends on the main roof and stair wing. Compare the main roof's secondary rafters with the front photograph and the 24 April 2024 survey oblique on printed page 230. Page 228 records the relocated pavilion's south-facing orientation and column plan, with four front bays on the main pavilion and three on the stair wing. Match the front and wing oblique by the raised floor and roof junction. Keep the Blender export within 1,353,484 bytes, 25,228 triangles and one draw call. Compare the published file separately. The watermarked Jecheon GLB at `229734a83` is 1,353,808 bytes with the same triangle and draw counts. Pass the revision when the reimported front and wing oblique show two courses of timber ends on the main eave and one on the wing, with the roof silhouette and junction intact. Exact rafter dimensions and plinth azimuth still require measured evidence. [KHS designation](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123305280000&ctptUid=13898859670490200399) [2024 survey, printed pages 228 and 230](https://portal.nrich.go.kr/file_link/newFolder/1046/Report/20250417175413736_00003.pdf#page=229)

다음 지역 수정 대상으로 제천 청풍 한벽루 본루의 처마를 잡는다. 국가유산청은 본루를 겹처마, 계단 익랑을 홑처마로 기록한다. 현재 블렌더 생성 스크립트는 본루와 익랑에 같은 한 줄의 서까래 끝을 사용한다. 정면 사진과 2024년 4월 24일 조사 보고서 인쇄면 230쪽의 사선 사진에서 부연을 대조한다. 228쪽에는 이건된 건물의 남향과 본루 정면 4칸, 익랑 정면 3칸의 기둥 배치도가 실려 있다. 높은 마루와 지붕 접합부를 기준으로 정면과 익랑 쪽 사선 렌더의 시점을 맞춘다. 블렌더 출력은 1,353,484바이트, 삼각형 25,228개, 드로 콜 1회 이내로 유지한다. 배포본은 따로 비교한다. 워터마크가 포함된 `229734a83`의 제천 GLB는 1,353,808바이트이며 삼각형 수와 드로 콜 수는 같다. GLB를 다시 불러온 정면 및 익랑 사선 렌더에서 본루 처마의 두 줄과 익랑 처마의 한 줄을 확인하고 지붕 윤곽과 접합부가 유지되는지 대조한다. 부연의 정확한 치수와 기단의 방위각은 실측 근거가 필요하다. [국가유산청 지정 기록](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1123305280000&ctptUid=13898859670490200399) [2024년 조사 보고서 인쇄면 228쪽과 230쪽](https://portal.nrich.go.kr/file_link/newFolder/1046/Report/20250417175413736_00003.pdf#page=229)
