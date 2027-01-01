// City names of the airports abroad that Incheon and Gimpo fly to, as Korean departure boards write them: [Korean, English].
// The boards show cities, so two airports of one city carry the airport after it.
export const cities = Object.fromEntries(`
ADD 아디스아바바 Addis Ababa|AKL 오클랜드 Auckland|ALA 알마티 Almaty|AMS 암스테르담 Amsterdam|AOJ 아오모리 Aomori|ASB 아시가바트 Ashgabat
ATL 애틀랜타 Atlanta|AUH 아부다비 Abu Dhabi|BCN 바르셀로나 Barcelona|BKI 코타키나발루 Kota Kinabalu|BKK 방콕 Bangkok|BNE 브리즈번 Brisbane
BOS 보스턴 Boston|BTH 바탐 Batam|BUD 부다페스트 Budapest|BWN 반다르스리브가완 Bandar Seri Begawan|CAN 광저우 Guangzhou|CDG 파리 Paris
CEB 세부 Cebu|CGK 자카르타 Jakarta|CGO 정저우 Zhengzhou|CGQ 창춘 Changchun|CIT 심켄트 Shymkent|CKG 충칭 Chongqing|CMB 콜롬보 Colombo
CNX 치앙마이 Chiang Mai|CPH 코펜하겐 Copenhagen|CRK 클라크 Clark|CSX 창사 Changsha|CTS 삿포로 Sapporo|CXR 나트랑 Nha Trang|DAD 다낭 Da Nang
DEL 델리 Delhi|DFW 댈러스 Dallas|DLC 다롄 Dalian|DOH 도하 Doha|DPS 발리 Bali|DTW 디트로이트 Detroit|DXB 두바이 Dubai|DYG 장자제 Zhangjiajie
EWR 뉴욕_뉴어크 New York Newark|FCO 로마 Rome|FOC 푸저우 Fuzhou|FRA 프랑크푸르트 Frankfurt|FSZ 시즈오카 Shizuoka|FUK 후쿠오카 Fukuoka|GUM 괌 Guam
HAK 하이커우 Haikou|HAN 하노이 Hanoi|HEL 헬싱키 Helsinki|HFE 허페이 Hefei|HGH 항저우 Hangzhou|HIJ 히로시마 Hiroshima|HKD 하코다테 Hakodate
HKG 홍콩 Hong Kong|HKT 푸껫 Phuket|HND 도쿄_하네다 Tokyo Haneda|HNL 호놀룰루 Honolulu|HPH 하이퐁 Haiphong|HRB 하얼빈 Harbin|HSG 사가 Saga
IAD 워싱턴 Washington|ISG 이시가키 Ishigaki|IST 이스탄불 Istanbul|JFK 뉴욕 New York|JMU 자무쓰 Jiamusi|KHH 가오슝 Kaohsiung|KIJ 니가타 Niigata
KIX 오사카 Osaka|KKJ 기타큐슈 Kitakyushu|KLO 칼리보 Kalibo|KMG 쿤밍 Kunming|KMI 미야자키 Miyazaki|KMJ 구마모토 Kumamoto|KMQ 고마쓰 Komatsu
KOJ 가고시마 Kagoshima|KTI 프놈펜 Phnom Penh|KTM 카트만두 Kathmandu|KUL 쿠알라룸푸르 Kuala Lumpur|KWE 구이양 Guiyang|LAS 라스베이거스 Las Vegas
LAX 로스앤젤레스 Los Angeles|LHR 런던 London|LIS 리스본 Lisbon|MAD 마드리드 Madrid|MDC 마나도 Manado|MEL 멜버른 Melbourne|MEX 멕시코시티 Mexico City
MFM 마카오 Macau|MNL 마닐라 Manila|MSP 미니애폴리스 Minneapolis|MUC 뮌헨 Munich|MXP 밀라노 Milan|MYJ 마쓰야마 Matsuyama|NGB 닝보 Ningbo
NGO 나고야 Nagoya|NGS 나가사키 Nagasaki|NKG 난징 Nanjing|NQZ 아스타나 Astana|NRT 도쿄_나리타 Tokyo Narita|OIT 오이타 Oita|OKA 오키나와 Okinawa
OKJ 오카야마 Okayama|ORD 시카고 Chicago|PEK 베이징 Beijing|PKX 베이징_다싱 Beijing Daxing|PQC 푸꾸옥 Phu Quoc|PRG 프라하 Prague
PVG 상하이_푸둥 Shanghai Pudong|RGN 양곤 Yangon|RMQ 타이중 Taichung|SAI 시엠립 Siem Reap|SDJ 센다이 Sendai|SEA 시애틀 Seattle
SFO 샌프란시스코 San Francisco|SGN 호찌민 Ho Chi Minh City|SHA 상하이_훙차오 Shanghai Hongqiao|SHE 선양 Shenyang|SHI 미야코지마 Miyakojima
SIN 싱가포르 Singapore|SJW 스자좡 Shijiazhuang|SLC 솔트레이크시티 Salt Lake City|SPN 사이판 Saipan|SYD 시드니 Sydney|SYX 싼야 Sanya|SZX 선전 Shenzhen
TAG 보홀 Bohol|TAK 다카마쓰 Takamatsu|TAO 칭다오 Qingdao|TAS 타슈켄트 Tashkent|TFU 청두 Chengdu|TKS 도쿠시마 Tokushima|TNA 지난 Jinan
TPE 타이베이 Taipei|TSA 타이베이_쑹산 Taipei Songshan|TSN 톈진 Tianjin|UBN 울란바토르 Ulaanbaatar|UKB 고베 Kobe|URC 우루무치 Urumqi|VIE 빈 Vienna
VTE 비엔티안 Vientiane|WAW 바르샤바 Warsaw|WEH 웨이하이 Weihai|WNZ 원저우 Wenzhou|WRO 브로츠와프 Wroclaw|WUH 우한 Wuhan|WUS 우이산 Wuyishan
WUX 우시 Wuxi|XIY 시안 Xi'an|XMN 샤먼 Xiamen|YGJ 요나고 Yonago|YNJ 옌지 Yanji|YNT 옌타이 Yantai|YNZ 옌청 Yancheng|YTY 양저우 Yangzhou
YVR 밴쿠버 Vancouver|YYZ 토론토 Toronto`.trim().split(/\||\n/).map(s => {
  const [code, ko, ...en] = s.trim().split(' ');
  return [code, [ko.replace('_', ' '), en.join(' ')]];
}));
