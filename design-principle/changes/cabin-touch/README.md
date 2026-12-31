# 기내 좌석 연속 입력 / Repeated cabin seat input

Before (origin/main) `eb424d15a07c279cbff68b5d0f755dd11490e44f`
After `7d356acba9b432cd2ae9fad6d4d5b1ecd237841c`

한국어, DPR 1, PC 1280×720 클릭과 모바일 390×844 터치로 여수 출발 기내 16C 옆에서 16A를 선택했습니다. 두 버전에서 같은 빌드 스타일로 실제 좌석 모듈을 표시했습니다. 3D 배경과 비행 시뮬레이션은 제외했습니다.

좌석 선택(sit)과 일어나기(stand) 화면의 픽셀 차이는 두 기기에서 모두 0%입니다. 일어나기를 한 프레임에 두 번 실행하면(double-stand) 기존에는 16C에 다시 앉고, 수정 후에는 일어선 상태가 유지됩니다. 이 상태 차이로 PC 1.60%, 모바일 4.12%가 달라집니다.

The comparison uses Korean at DPR 1 with desktop clicks at 1280×720 and mobile taps at 390×844. It uses the actual cabin controls with shared build styles, excluding the 3D background and flight simulation. The passenger selects 16A from beside 16C on a flight from Yeosu.

The seat picker (sit) and stand button (stand) are identical on both devices. Sending two DOM clicks to stand in one frame (double-stand) previously seated the passenger in 16C. They now remain standing. This state change accounts for the 1.60% desktop and 4.12% mobile pixel differences.
