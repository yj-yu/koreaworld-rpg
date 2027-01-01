# 운전 페달과 조작 전환 / Driving pedals and steering mode

Before `8719f4a186d6ded75c01cef961f44a7d866b7ba6`

After `6442e57d9c73db4f3c3f3bb3dab0e966f3475570`

## 휴대폰과 PC 터치 모드

같은 차에서 운전대를 켰다. 페달과 조작 전환 글자를 14px로 맞췄다. 제동은 가로 홈, 가속은 세로 홈으로 구분한다. 깊게 밟아도 누른 만큼 차오르는 밝은 테두리 안에서 글자를 읽을 수 있다. 정차한 차에서 후진을 누르면 R이 뜬다. 버튼 위치와 크기, 압력 곡선은 그대로다.

한국어와 영어로 실제 터치 조작 모듈을 실행했다. PC는 1280x720에서 터치를 켰다. 휴대폰은 기본과 가속 화면이 390x844, 정차 후 후진은 667x375다. 각 폴더에 변경 전후와 차이 화면이 있다. 추가로 320x568, 568x320, 360x740, 720x320에서 둘째 줄까지 글자가 안에 들어오는지 확인했다. 배경은 비교를 위해 단색 계열로 맞췄다. 실제 운전 중 오조작 빈도는 측정하지 않았다.

## Touch controls on phones and desktops

The wheel is active in each comparison. All three labels use 14px type. The brake has horizontal grooves, the accelerator vertical ones. A bright edge shows pressure while a dark center keeps the label legible. Pressing the brake at rest still shows R. Control positions, sizes and pressure curves are unchanged.

The browser loaded the existing touch module in Korean and English. Desktop uses 1280x720 with touch controls enabled. The phone uses 390x844 at rest and under throttle, then 667x375 in reverse. Each folder pairs the original and updated images with their difference. Additional checks cover label bounds and wrapping at 320x568, 568x320, 360x740 and 720x320. The background is neutral to isolate the controls. These checks do not measure driver error rates on physical devices.
