"""Regional metro, light rail and intercity rail stations for the travel table (CURATED, positions approximate).

    python research/nationsim/build_regional_rail.py           # writes research/nationsim/data/regional_rail.json
    python research/nationsim/build_regional_rail.py --check   # exit 1 if the file on disk differs from a fresh build

Why curated: the repo has no station or line data outside Seoul. public/data/railways.json is only a tile index of
public/korea/rw_*.json (surface tracks, catenary masts and platform polygons without names; tunnels are dropped, so
the mostly underground metros of Busan, Daegu, Daejeon and Gwangju are not there), public/data/subway-stations.json
holds the 307 Seoul stations only, and public/data/korea-atlas.json names a few stations as places. So the station
ORDER of each line below is transcribed from the operators' published line maps (Busan Transportation Corporation,
Daegu Metro, Daejeon Express Transit, Gwangju Metro, Incheon Transit, Korail, SR; lines open in 2026, small recent
extensions may be missing), and each station position starts from an approximate coordinate written with it.

Positions are then checked against measured data in the repo: OpenStreetMap bus stops (public/korea/bs_*.json, via
Overture, ODbL-1.0) whose name contains the station name followed by 역 ("서면역", "롯데호텔백화점(서면역)"). When
such stops lie within MATCH_M of the approximate point, the station is moved to their median (stops sit at the
station exits, typically within 100 to 200 m of the station) and marked "src": "bus stops"; otherwise it keeps the
approximate point ("src": "approx"). The output records per station the number of matching stops and the distance
moved, and per line the share of measured positions. Seoul subway stations are not listed here: the travel build
takes them from public/data/subway-stations.json (KTX stations with a Seoul subway station of the same name within
MERGE_M are merged with it there).

Line parameters (speeds, dwell, waits, transfer and access times) are ASSUMED, by kind:

    kind       speed km/h  dwell s  wait s  vertical s  transfer s   examples
    metro         32         30      240       60          240       Busan 1 to 3, Daegu 1 and 2
    metro_s       32         30      300       60          240       Daejeon 1, Gwangju 1, Incheon 1 and 2
    lrt           30         25      300       60          240       Busan 4, Busan Gimhae LRT, Daegu 3 (monorail)
    commuter      50         40      600       90          600       Donghae line Busan to Ulsan (Korail)
    ktx          170        120     1200      300         1200       KTX and SRT trunk lines

(wait = half the typical headway plus boarding; vertical = station access per end; transfer = cost of changing to
a line of this kind at the same station; track length = straight line x 1.15 between stations, as for Seoul.)
Deterministic: same inputs, same bytes. No network access.
"""
from __future__ import annotations

import argparse
import glob
import hashlib
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / "data" / "regional_rail.json"
MATCH_M = 900.0       # bus stops named "<station>역" within this distance of the approximate point
MERGE_M = 600.0       # same name on two lines within this distance = one station (interchange)
O_LAT, O_LON, KX, KZ = 37.5665, 126.978, 111320.0 * math.cos(math.radians(37.5665)), 110950.0

KINDS = {
    "metro": {"speed_kmh": 32.0, "dwell_s": 30.0, "wait_s": 240.0, "vertical_s": 60.0, "transfer_s": 240.0},
    "metro_s": {"speed_kmh": 32.0, "dwell_s": 30.0, "wait_s": 300.0, "vertical_s": 60.0, "transfer_s": 240.0},
    "lrt": {"speed_kmh": 30.0, "dwell_s": 25.0, "wait_s": 300.0, "vertical_s": 60.0, "transfer_s": 240.0},
    "commuter": {"speed_kmh": 50.0, "dwell_s": 40.0, "wait_s": 600.0, "vertical_s": 90.0, "transfer_s": 600.0},
    "ktx": {"speed_kmh": 170.0, "dwell_s": 120.0, "wait_s": 1200.0, "vertical_s": 300.0, "transfer_s": 1200.0},
}

# (line id, city, kind, "name lat lon; ...") in line order; coordinates approximate (see the module doc)
LINES = [
    ("busan-1", "부산", "metro",
     "노포 35.2836 129.0951; 범어사 35.2728 129.0920; 남산 35.2651 129.0923; 두실 35.2575 129.0913; "
     "구서 35.2489 129.0918; 장전 35.2384 129.0880; 부산대 35.2296 129.0893; 온천장 35.2200 129.0864; "
     "명륜 35.2128 129.0797; 동래 35.2059 129.0786; 교대 35.1960 129.0802; 연산 35.1860 129.0816; "
     "시청 35.1794 129.0767; 양정 35.1729 129.0713; 부전 35.1625 129.0627; 서면 35.1578 129.0592; "
     "범내골 35.1473 129.0592; 범일 35.1405 129.0592; 좌천 35.1336 129.0533; 부산진 35.1278 129.0477; "
     "초량 35.1206 129.0430; 부산역 35.1149 129.0391; 중앙 35.1039 129.0359; 남포 35.0981 129.0346; "
     "자갈치 35.0968 129.0270; 토성 35.0997 129.0200; 동대신 35.1101 129.0174; 서대신 35.1110 129.0110; "
     "대티 35.1047 128.9958; 괴정 35.0997 128.9925; 사하 35.0995 128.9830; 당리 35.1037 128.9741; "
     "하단 35.1060 128.9668; 신평 35.0954 128.9605; 동매 35.0874 128.9692; 장림 35.0807 128.9771; "
     "신장림 35.0748 128.9762; 낫개 35.0656 128.9798; 다대포항 35.0577 128.9714; 다대포해수욕장 35.0484 128.9665"),
    ("busan-2", "부산", "metro",
     "장산 35.1700 129.1767; 중동 35.1667 129.1680; 해운대 35.1634 129.1587; 동백 35.1612 129.1482; "
     "벡스코 35.1693 129.1386; 센텀시티 35.1690 129.1317; 민락 35.1673 129.1218; 수영 35.1656 129.1153; "
     "광안 35.1578 129.1132; 금련산 35.1495 129.1107; 남천 35.1415 129.1078; 경성대부경대 35.1378 129.1001; "
     "대연 35.1355 129.0920; 못골 35.1345 129.0850; 지게골 35.1347 129.0778; 문현 35.1381 129.0706; "
     "국제금융센터부산은행 35.1450 129.0670; 전포 35.1527 129.0656; 서면 35.1578 129.0592; 부암 35.1611 129.0510; "
     "가야 35.1557 129.0425; 동의대 35.1593 129.0331; 개금 35.1529 129.0218; 냉정 35.1512 129.0124; "
     "주례 35.1525 129.0030; 감전 35.1557 128.9915; 사상 35.1625 128.9850; 덕포 35.1748 128.9840; "
     "모덕 35.1830 128.9850; 모라 35.1897 128.9899; 구남 35.1980 128.9941; 구명 35.2034 128.9993; "
     "덕천 35.2104 129.0050; 수정 35.2186 129.0057; 화명 35.2346 129.0119; 율리 35.2440 129.0115; "
     "동원 35.2539 129.0128; 금곡 35.2615 129.0166; 호포 35.2775 129.0130; 증산 35.3077 129.0127; "
     "부산대양산캠퍼스 35.3172 129.0185; 남양산 35.3260 129.0240; 양산 35.3373 129.0279"),
    ("busan-3", "부산", "metro",
     "수영 35.1656 129.1153; 망미 35.1714 129.1065; 배산 35.1772 129.0960; 물만골 35.1817 129.0880; "
     "연산 35.1860 129.0816; 거제 35.1900 129.0740; 종합운동장 35.1912 129.0645; 사직 35.1960 129.0610; "
     "미남 35.2052 129.0670; 만덕 35.2120 129.0360; 남산정 35.2135 129.0214; 숙등 35.2130 129.0140; "
     "덕천 35.2104 129.0050; 구포 35.2097 128.9963; 강서구청 35.2080 128.9810; 체육공원 35.2105 128.9730; "
     "대저 35.2125 128.9615"),
    ("busan-4", "부산", "lrt",
     "미남 35.2052 129.0670; 동래 35.2059 129.0786; 수안 35.2010 129.0855; 낙민 35.1990 129.0920; "
     "충렬사 35.2000 129.0990; 명장 35.2040 129.1060; 서동 35.2120 129.1070; 금사 35.2170 129.1130; "
     "반여농산물시장 35.2220 129.1260; 석대 35.2283 129.1335; 영산대 35.2350 129.1450; "
     "동부산대학 35.2412 129.1530; 고촌 35.2460 129.1590; 안평 35.2510 129.1655"),
    ("busan-gimhae", "부산", "lrt",
     "사상 35.1625 128.9850; 괘법르네시떼 35.1630 128.9790; 서부산유통지구 35.1660 128.9580; 공항 35.1720 128.9480; "
     "덕두 35.1780 128.9390; 등구 35.1880 128.9350; 대저 35.2125 128.9615; 평강 35.2210 128.9440; "
     "대사 35.2280 128.9310; 불암 35.2260 128.9150; 지내 35.2290 128.9070; 김해대학 35.2380 128.9060; "
     "인제대 35.2465 128.9000; 김해시청 35.2350 128.8885; 부원 35.2290 128.8820; 봉황 35.2310 128.8760; "
     "수로왕릉 35.2370 128.8770; 박물관 35.2430 128.8730; 연지공원 35.2500 128.8700; 장신대 35.2580 128.8690; "
     "가야대 35.2660 128.8650"),
    ("donghae", "부산", "commuter",
     "부전 35.1625 129.0627; 거제해맞이 35.1850 129.0710; 거제 35.1900 129.0740; 교대 35.1960 129.0802; "
     "동래 35.2050 129.0880; 안락 35.1995 129.0990; 부산원동 35.1925 129.1100; 재송 35.1880 129.1210; "
     "센텀 35.1785 129.1250; 벡스코 35.1693 129.1386; 신해운대 35.1810 129.1770; 송정 35.1870 129.2000; "
     "오시리아 35.1960 129.2080; 기장 35.2470 129.2160; 일광 35.2640 129.2330; 좌천 35.3160 129.2460; "
     "월내 35.3240 129.2780; 서생 35.3520 129.2930; 남창 35.4200 129.2830; 망양 35.4500 129.2850; "
     "덕하 35.4870 129.2970; 개운포 35.5100 129.3150; 태화강 35.5390 129.3530"),
    ("daegu-1", "대구", "metro",
     "설화명곡 35.7990 128.4890; 화원 35.8040 128.5000; 대곡 35.8100 128.5110; 진천 35.8150 128.5230; "
     "월배 35.8190 128.5300; 상인 35.8195 128.5385; 월촌 35.8255 128.5465; 송현 35.8325 128.5545; "
     "서부정류장 35.8395 128.5560; 대명 35.8410 128.5680; 안지랑 35.8371 128.5768; 현충로 35.8420 128.5838; "
     "영대병원 35.8462 128.5865; 교대 35.8520 128.5895; 명덕 35.8571 128.5913; 반월당 35.8654 128.5930; "
     "중앙로 35.8710 128.5940; 대구역 35.8775 128.5960; 칠성시장 35.8775 128.6050; 신천 35.8785 128.6135; "
     "동대구역 35.8775 128.6280; 동구청 35.8860 128.6355; 아양교 35.8930 128.6450; 동촌 35.8925 128.6585; "
     "해안 35.8890 128.6720; 방촌 35.8820 128.6795; 용계 35.8770 128.6900; 율하 35.8670 128.6950; "
     "신기 35.8660 128.7050; 반야월 35.8660 128.7150; 각산 35.8660 128.7250; 안심 35.8710 128.7350; "
     "대구한의대병원 35.8930 128.7600; 부호 35.9050 128.7860; 하양 35.9120 128.8180"),
    ("daegu-2", "대구", "metro",
     "문양 35.8650 128.4070; 다사 35.8630 128.4430; 대실 35.8600 128.4560; 강창 35.8580 128.4710; "
     "계명대 35.8540 128.4880; 성서산업단지 35.8520 128.5020; 이곡 35.8490 128.5150; 용산 35.8530 128.5270; "
     "죽전 35.8505 128.5375; 감삼 35.8520 128.5455; 두류 35.8555 128.5555; 내당 35.8580 128.5650; "
     "반고개 35.8600 128.5740; 신남 35.8630 128.5840; 반월당 35.8654 128.5930; 경대병원 35.8650 128.6040; "
     "대구은행 35.8630 128.6150; 범어 35.8590 128.6250; 수성구청 35.8585 128.6330; 만촌 35.8635 128.6440; "
     "담티 35.8620 128.6560; 연호 35.8530 128.6720; 대공원 35.8460 128.6820; 고산 35.8410 128.7020; "
     "신매 35.8390 128.7110; 사월 35.8370 128.7250; 정평 35.8360 128.7320; 임당 35.8370 128.7430; "
     "영남대 35.8360 128.7535"),
    ("daegu-3", "대구", "lrt",
     "칠곡경대병원 35.9555 128.5635; 학정 35.9490 128.5610; 팔거 35.9445 128.5580; 동천 35.9385 128.5570; "
     "칠곡운암 35.9330 128.5600; 구암 35.9280 128.5590; 태전 35.9215 128.5500; 매천 35.9145 128.5470; "
     "매천시장 35.9075 128.5470; 팔달 35.8995 128.5500; 공단 35.8940 128.5570; 만평 35.8885 128.5640; "
     "팔달시장 35.8845 128.5710; 원대 35.8800 128.5760; 북구청 35.8760 128.5800; 달성공원 35.8730 128.5800; "
     "서문시장 35.8695 128.5815; 청라언덕 35.8650 128.5850; 남산 35.8610 128.5880; 명덕 35.8571 128.5913; "
     "건들바위 35.8540 128.5975; 대봉교 35.8530 128.6040; 수성시장 35.8500 128.6090; "
     "수성구민운동장 35.8450 128.6150; 어린이세상 35.8410 128.6220; 황금 35.8370 128.6270; "
     "수성못 35.8300 128.6250; 지산 35.8250 128.6370; 범물 35.8170 128.6420; 용지 35.8120 128.6460"),
    ("daejeon-1", "대전", "metro_s",
     "판암 36.3225 127.4605; 신흥 36.3190 127.4520; 대동 36.3305 127.4430; 대전역 36.3323 127.4345; "
     "중앙로 36.3290 127.4280; 중구청 36.3255 127.4210; 서대전네거리 36.3220 127.4120; 오룡 36.3260 127.4000; "
     "용문 36.3375 127.3935; 탄방 36.3440 127.3950; 시청 36.3510 127.3875; 정부청사 36.3585 127.3800; "
     "갈마 36.3570 127.3700; 월평 36.3580 127.3640; 갑천 36.3605 127.3500; 유성온천 36.3540 127.3415; "
     "구암 36.3570 127.3300; 현충원 36.3600 127.3200; 월드컵경기장 36.3670 127.3180; 노은 36.3740 127.3170; "
     "지족 36.3830 127.3170; 반석 36.3910 127.3140"),
    ("gwangju-1", "광주", "metro_s",
     "녹동 35.1110 126.9450; 소태 35.1210 126.9340; 학동증심사입구 35.1330 126.9300; 남광주 35.1390 126.9230; "
     "문화전당 35.1460 126.9200; 금남로4가 35.1505 126.9150; 금남로5가 35.1540 126.9100; "
     "양동시장 35.1550 126.9020; 돌고개 35.1540 126.8940; 농성 35.1510 126.8870; 화정 35.1500 126.8760; "
     "쌍촌 35.1510 126.8650; 운천 35.1510 126.8580; 상무 35.1530 126.8490; 김대중컨벤션센터 35.1470 126.8410; "
     "공항 35.1400 126.8120; 송정공원 35.1390 126.7980; 광주송정역 35.1380 126.7910; 도산 35.1310 126.7860; "
     "평동 35.1260 126.7690"),
    ("incheon-1", "인천", "metro_s",
     "계양 37.5714 126.7360; 귤현 37.5665 126.7425; 박촌 37.5535 126.7445; 임학 37.5450 126.7385; "
     "계산 37.5435 126.7280; 경인교대입구 37.5385 126.7225; 작전 37.5300 126.7225; 갈산 37.5170 126.7215; "
     "부평구청 37.5080 126.7210; 부평시장 37.4985 126.7230; 부평 37.4895 126.7240; 동수 37.4855 126.7180; "
     "부평삼거리 37.4780 126.7105; 간석오거리 37.4670 126.7080; 인천시청 37.4573 126.7022; "
     "예술회관 37.4495 126.7010; 인천터미널 37.4425 126.6990; 문학경기장 37.4345 126.6985; 선학 37.4265 126.6990; "
     "신연수 37.4180 126.6935; 원인재 37.4125 126.6870; 동춘 37.4045 126.6830; 동막 37.3970 126.6735; "
     "캠퍼스타운 37.3880 126.6620; 테크노파크 37.3820 126.6560; 지식정보단지 37.3780 126.6450; "
     "인천대입구 37.3860 126.6390; 센트럴파크 37.3930 126.6340; 국제업무지구 37.3995 126.6305; "
     "송도달빛축제공원 37.4070 126.6260"),
    ("incheon-2", "인천", "metro_s",
     "검단오류 37.5945 126.6270; 왕길 37.5950 126.6420; 검단사거리 37.6020 126.6570; 마전 37.5975 126.6670; "
     "완정 37.5925 126.6735; 독정 37.5855 126.6750; 검암 37.5690 126.6740; 검바위 37.5620 126.6770; "
     "아시아드경기장 37.5515 126.6775; 서구청 37.5450 126.6765; 가정 37.5280 126.6745; "
     "가정중앙시장 37.5195 126.6760; 석남 37.5065 126.6765; 서부여성회관 37.5010 126.6755; "
     "인천가좌 37.4900 126.6765; 가재울 37.4840 126.6830; 주안국가산단 37.4790 126.6900; 주안 37.4650 126.6800; "
     "시민공원 37.4610 126.6865; 석바위시장 37.4570 126.6930; 인천시청 37.4573 126.7022; "
     "석천사거리 37.4535 126.7120; 모래내시장 37.4490 126.7215; 만수 37.4545 126.7320; 남동구청 37.4475 126.7370; "
     "인천대공원 37.4485 126.7520; 운연 37.4400 126.7590"),
    # intercity (KTX, SRT): main stops only; trains that skip stops are not modelled
    ("ktx-gyeongbu", "", "ktx",
     "서울역 37.5547 126.9707; 광명 37.4165 126.8848; 천안아산 36.7945 127.1045; 오송 36.6203 127.3275; "
     "대전역 36.3323 127.4345; 김천구미 36.1137 128.1808; 동대구역 35.8775 128.6280; 신경주 35.7980 129.1390; "
     "울산 35.5515 129.1385; 부산역 35.1149 129.0391"),
    ("ktx-honam", "", "ktx",
     "용산 37.5299 126.9646; 광명 37.4165 126.8848; 천안아산 36.7945 127.1045; 오송 36.6203 127.3275; "
     "공주 36.3748 127.0983; 익산 35.9400 126.9460; 정읍 35.5760 126.8430; 광주송정역 35.1380 126.7910; "
     "나주 35.0160 126.7170; 목포 34.7910 126.3870"),
    ("ktx-jeolla", "", "ktx",
     "용산 37.5299 126.9646; 광명 37.4165 126.8848; 천안아산 36.7945 127.1045; 오송 36.6203 127.3275; "
     "공주 36.3748 127.0983; 익산 35.9400 126.9460; 전주 35.8500 127.1620; 남원 35.4110 127.3610; "
     "순천 34.9460 127.5030; 여수엑스포 34.7530 127.7480"),
    ("ktx-gyeongjeon", "", "ktx",
     "서울역 37.5547 126.9707; 광명 37.4165 126.8848; 천안아산 36.7945 127.1045; 오송 36.6203 127.3275; "
     "대전역 36.3323 127.4345; 김천구미 36.1137 128.1808; 동대구역 35.8775 128.6280; 밀양 35.4740 128.7690; "
     "진영 35.3070 128.7330; 창원중앙 35.2420 128.6960; 창원 35.2550 128.6070; 마산 35.2440 128.5810; "
     "진주 35.1510 128.1170"),
    ("srt-gyeongbu", "", "ktx",
     "수서 37.4870 127.1015; 동탄 37.2000 127.0960; 평택지제 36.9920 127.0880; 천안아산 36.7945 127.1045; "
     "오송 36.6203 127.3275; 대전역 36.3323 127.4345; 김천구미 36.1137 128.1808; 동대구역 35.8775 128.6280; "
     "신경주 35.7980 129.1390; 울산 35.5515 129.1385; 부산역 35.1149 129.0391"),
    ("srt-honam", "", "ktx",
     "수서 37.4870 127.1015; 동탄 37.2000 127.0960; 평택지제 36.9920 127.0880; 천안아산 36.7945 127.1045; "
     "오송 36.6203 127.3275; 공주 36.3748 127.0983; 익산 35.9400 126.9460; 정읍 35.5760 126.8430; "
     "광주송정역 35.1380 126.7910; 나주 35.0160 126.7170; 목포 34.7910 126.3870"),
    ("ktx-gangneung", "", "ktx",
     "서울역 37.5547 126.9707; 청량리 37.5800 127.0470; 양평 37.4920 127.4920; 만종 37.3758 127.8780; "
     "진부 37.6450 128.5590; 강릉 37.7640 128.8990"),
    ("ktx-jungang", "", "ktx",
     "청량리 37.5800 127.0470; 양평 37.4920 127.4920; 원주 37.3197 127.9590; 제천 37.1290 128.2030; "
     "영주 36.8060 128.6250; 안동 36.5650 128.7120"),
]


def to_xz(lat, lon):
    return (lon - O_LON) * KX, -(lat - O_LAT) * KZ


def parse(spec: str):
    out = []
    for part in spec.split(";"):
        name, la, lo = part.split()
        out.append((name, float(la), float(lo)))
    return out


def bus_stops(root: Path = ROOT):
    """(x, z, name) of every OSM bus stop outside Seoul in public/korea/bs_*.json (x, z in decimeters)."""
    rows = []
    for f in sorted(glob.glob(str(root / "public/korea/bs_*.json"))):
        for r in json.loads(Path(f).read_text("utf8")):
            rows.append((r[0] / 10.0, r[1] / 10.0, r[4]))
    rows.sort()
    return rows


def _base(name: str) -> str:
    return name[:-1] if name.endswith("역") and len(name) > 2 else name


def geocode(name, x, z, stops, by_name_cache):
    """Median position of the bus stops named "<name>역" (or containing the name if it already ends in 역) within
    MATCH_M of (x, z); (x, z, n) or None."""
    key = _base(name) + "역"
    cand = by_name_cache.get(key)
    if cand is None:
        cand = [(sx, sz) for sx, sz, nm in stops if key in nm.replace(" ", "").replace("\u00b7", "").replace(".", "")]
        by_name_cache[key] = cand
    near = [(sx, sz) for sx, sz in cand if math.hypot(sx - x, sz - z) <= MATCH_M]
    if not near:
        return None
    xs, zs = sorted(p[0] for p in near), sorted(p[1] for p in near)
    k = len(near)
    med = lambda v: v[k // 2] if k % 2 else 0.5 * (v[k // 2 - 1] + v[k // 2])  # noqa: E731
    return med(xs), med(zs), k


def build(root: Path = ROOT) -> dict:
    stops = bus_stops(root)
    cache = {}
    stations, lines = [], []
    where = {}                      # name -> list of station indices (several stations can share a name)
    for lid, city, kind, spec in LINES:
        seq = []
        for name, la, lo in parse(spec):
            x, z = to_xz(la, lo)
            hit = None
            for si in where.get(name, []):
                s = stations[si]
                if math.hypot(s["ax"] - x, s["az"] - z) <= MERGE_M:
                    hit = si
                    break
            if hit is None:
                g = geocode(name, x, z, stops, cache)
                st = {"name": name, "ax": x, "az": z, "lat_approx": la, "lon_approx": lo, "lines": []}
                if g is not None:
                    st.update(x=g[0], z=g[1], src="bus stops", stops=g[2], moved_m=round(math.hypot(g[0] - x, g[1] - z)))
                else:
                    st.update(x=x, z=z, src="approx", stops=0, moved_m=0)
                hit = len(stations)
                stations.append(st)
                where.setdefault(name, []).append(hit)
            if lid not in stations[hit]["lines"]:
                stations[hit]["lines"].append(lid)
            seq.append(hit)
        lines.append({"id": lid, "city": city, "kind": kind, "stations": seq,
                      "measured_share": round(sum(stations[i]["src"] == "bus stops" for i in seq) / len(seq), 3)})
    out_st = []
    for s in stations:
        lat, lon = O_LAT - s["z"] / KZ, O_LON + s["x"] / KX
        out_st.append({"name": s["name"], "lat": round(lat, 6), "lon": round(lon, 6), "lines": s["lines"],
                       "src": s["src"], "stops": s["stops"], "moved_m": s["moved_m"]})
    moved = sorted(s["moved_m"] for s in out_st if s["src"] == "bus stops")
    src_files = sorted(glob.glob(str(root / "public/korea/bs_*.json")))
    h = hashlib.sha256()
    for f in src_files:
        h.update(Path(f).read_bytes())
    return {
        "schema": "nationsim-regional-rail/1",
        "estimated": True,
        "note": ("Regional metro, light rail, Donghae commuter line and KTX / SRT trunk lines for the nationsim "
                 "travel table. Station order transcribed from the operators' line maps (curated, not a file in the "
                 "repo); positions approximate, moved to the median of OSM bus stops named after the station where "
                 "such stops exist (src). All speeds and waits ASSUMED (kinds)."),
        "sources": {"order": "operators' published line maps (Busan Transportation Corporation, Daegu Metro, Daejeon "
                             "Express Transit, Gwangju Metro, Incheon Transit, Korail, SR), transcribed",
                    "positions": "public/korea/bs_*.json: OpenStreetMap bus stops via Overture (ODbL-1.0); else "
                                 "approximate coordinates written in build_regional_rail.py",
                    "bus_stops_sha256": h.hexdigest()[:16], "bus_stop_files": len(src_files)},
        "license": "ODbL-1.0 for positions derived from OpenStreetMap; station names and order are facts",
        "params": {"match_m": MATCH_M, "merge_m": MERGE_M, "kinds": KINDS, "track_detour": 1.15},
        "summary": {"lines": len(lines), "stations": len(out_st),
                    "measured": sum(s["src"] == "bus stops" for s in out_st),
                    "moved_m_p50": moved[len(moved) // 2] if moved else None,
                    "moved_m_p90": moved[int(len(moved) * 0.9)] if moved else None},
        "stations": out_st,
        "lines": lines,
    }


def dumps(d: dict) -> str:
    return json.dumps(d, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=str(OUT))
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    d = build()
    s = dumps(d)
    out = Path(a.out)
    if a.check:
        same = out.exists() and out.read_text("utf8") == s
        print("same" if same else "DIFFERENT")
        sys.exit(0 if same else 1)
    out.write_text(s, "utf8")
    print(json.dumps(d["summary"], ensure_ascii=False), f"-> {out} ({len(s.encode())} bytes)")
    for ln in d["lines"]:
        print(f"  {ln['id']:16s} {len(ln['stations']):3d} stations, measured {ln['measured_share']:.2f}")


if __name__ == "__main__":
    main()
