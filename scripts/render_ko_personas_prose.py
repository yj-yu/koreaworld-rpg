#!/usr/bin/env python3
"""Streaming Nemotron-style Korean Prose Renderer for KO-Personas-Full-51M.

Standalone pure-Python core (imports cleanly with Python 3.12 stdlib only;
pyarrow and duckdb are imported lazily inside Parquet streaming functions).
Can be uploaded directly inside a Hugging Face dataset repository so users
downloading the compact modular dataset can materialize 3 natural Korean prose
facets on the fly for any sido, sigungu, age range, or all 51,217,221 rows.

Parity with research/seoulsim/society/persona-modules/pgm-korea.mjs and
narrative-ko.mjs:
- Exact 295-entry real public-figure blocklist with Unicode Cf/Mn/variation
  selector normalization and lone-surrogate safety.
- Deterministic secondary Korean surname pool when surname_id == 40 ("기타")
  so "기타" never leaks into any rendered name.
- Birth-cohort x sex generational naming (150 given names across 10 buckets)
  with deterministic same-bucket reroll away from blocked public figures.
- Hangul josa() / josa_only() with jongseong and DIGIT_BATCHIM (1, 7, 8 -> ㄹ).
- 3 focused Korean prose facets:
  - persona (<= 125 chars)
  - professional_persona (<= 95 chars)
  - daily_civic_persona (<= 95 chars)
- Full 0..100 lifecycle support including minors (0..6 preschool, 7..12
  elementary, 13..15 middle, 16..18 high school) with zero adult debt/golf/
  stock/real-estate/parenting leakage.
- Zero PII, zero banned punctuation (U+2013, U+2014, U+00B7).
"""
from __future__ import annotations

import argparse
from functools import lru_cache
import json
import math
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any, Iterator

# ---------------------------------------------------------------------------
# Canonical Lookup Tables (exact alignment with ko_personas_dataset.py & Wave 1)
# ---------------------------------------------------------------------------

PROVS: tuple[str, ...] = (
    "서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종",
    "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
)

PROVS_EN: tuple[str, ...] = (
    "Seoul", "Busan", "Daegu", "Incheon", "Gwangju", "Daejeon", "Ulsan", "Sejong",
    "Gyeonggi", "Gangwon", "Chungbuk", "Chungnam", "Jeonbuk", "Jeonnam",
    "Gyeongbuk", "Gyeongnam", "Jeju",
)

KSCO_NAMES: tuple[str, ...] = (
    "0_비취업", "1_관리자", "2_전문가", "3_사무", "4_서비스",
    "5_판매", "6_농림어업", "7_기능원", "8_장치조작", "9_단순노무",
)

KSCO_SHORT: tuple[str, ...] = (
    "비취업", "관리자", "전문가", "사무", "서비스",
    "판매", "농림어업", "기능원", "장치조작", "단순노무",
)

KSIC_CODES: tuple[str, ...] = (
    "UTIL", "MFG", "CON", "TRADE", "TRANS", "FOOD", "ICT", "FIN",
    "RE", "PRO", "BIZ", "PUB", "EDU", "HEALTH", "ARTS", "PERS",
)

KSIC_KR: tuple[str, ...] = (
    "기반산업", "제조", "건설", "도소매", "운수", "음식숙박", "정보통신", "금융",
    "부동산", "전문서비스", "사업지원", "공공행정", "교육", "보건복지", "여가", "개인서비스",
)

HOBBY_TAGS: tuple[str, ...] = (
    "등산", "러닝", "헬스", "골프", "축구", "요가", "자전거", "수영",
    "카페탐방", "맛집", "요리", "베이킹", "독서", "영화", "드라마", "웹툰",
    "게임", "음악감상", "공연전시", "사진", "여행", "캠핑", "낚시", "반려동물",
    "주식투자", "부동산관심", "어학공부", "자격증", "봉사활동", "종교모임", "동호회", "육아커뮤니티",
)

INFO_HOBBIES: frozenset[str] = frozenset({
    "부동산관심", "주식투자", "자격증", "어학공부", "육아커뮤니티",
})

ACTIVE_HOBBIES: frozenset[str] = frozenset({
    "등산", "러닝", "헬스", "골프", "축구", "요가", "자전거", "수영", "캠핑", "낚시",
})

HOUSING_TYPES: tuple[str, ...] = (
    "아파트", "연립다세대", "단독주택", "오피스텔", "원룸고시원",
)

HOUSING_TENURES: tuple[str, ...] = (
    "자가", "전세", "월세", "공공/기타",
)

MARITAL_NAMES: tuple[str, ...] = (
    "미혼", "기혼", "사별/이혼",
)

EDU_NAMES: tuple[str, ...] = (
    "미취학", "초등", "중등", "고등", "전문대", "대졸", "대학원",
)

LFP_NAMES: tuple[str, ...] = (
    "미성년/학생", "취업", "실업", "비경제활동",
)

COMMUTE_MODES: tuple[str, ...] = (
    "비통근", "도보", "대중교통", "승용차", "광역/고속철",
)

SPEECH_REGISTERS: tuple[str, ...] = (
    "해체", "해요체", "하십시오체", "서비스경어",
)

CIVIC_ROLES: tuple[str, ...] = (
    "neighbor_helper",
    "merchant_advocate",
    "commuter_voice",
    "youth_planner",
    "senior_care_ally",
    "quiet_observer",
)

CIVIC_ROLE_KO: tuple[str, ...] = (
    "이웃 돌봄형",
    "상권 관심형",
    "통근 생활형",
    "청년 계획형",
    "어르신 연대형",
    "차분한 관찰형",
)

LIFE_STAGES: tuple[str, ...] = (
    "preschool",
    "elementary",
    "middle_school",
    "high_school",
    "college_student",
    "early_career",
    "mid_career",
    "late_career",
    "jobseeker",
    "homemaker",
    "retired_senior",
    "adult_break",
)

VOICE_STYLES: tuple[str, ...] = (
    "plain_narrative",
    "daily_grounded",
    "calm_observer",
    "warm_conversational",
)

# Canonical 32-skill catalog indexed by skill_mask (uint32, bits 0..31)
SKILL_CATALOG_32: tuple[str, ...] = (
    "팀 일정 조율",        # 0  관리자
    "예산 계획 수립",      # 1  관리자
    "데이터 분석",         # 2  전문가
    "전문 문서 작성",      # 3  전문가
    "디지털 도구 활용",    # 4  전문가 / 학생
    "품질 검증",           # 5  전문가 / 제조
    "문서 자동화",         # 6  사무
    "회계 정산 관리",      # 7  사무
    "민원 응대",           # 8  사무 / 공공
    "고객 응대",           # 9  서비스
    "위생 안전 관리",      # 10 서비스
    "매장 운영 관리",      # 11 판매 / 서비스
    "온라인 주문 처리",    # 12 판매
    "시설 작물 재배",      # 13 농림어업
    "계절 출하 계획",      # 14 농림어업
    "설비 점검 수리",      # 15 기능원
    "현장 안전 시공",      # 16 기능원
    "공정 설비 운전",      # 17 장치조작
    "안전 운행 관리",      # 18 장치조작 / 운수
    "물류 분류 작업",      # 19 단순노무
    "시설 순회 점검",      # 20 단순노무
    "전공 과제 정리",      # 21 대학생
    "어학 시험 준비",      # 22 대학생 / 구직자
    "자격증 실기 준비",    # 23 구직자
    "이력서 포트폴리오",   # 24 구직자
    "가계 예산 관리",      # 25 주부 / 은퇴
    "돌봄 일정 조율",      # 26 주부
    "건강 걷기 관리",      # 27 은퇴
    "지역 봉사 참여",      # 28 은퇴 / 시민
    "기초 읽기 놀이",      # 29 영유아 / 초등
    "교과 기초 탐구",      # 30 초등 / 중등
    "동아리 협업 활동",    # 31 중등 / 고등
)

# Canonical career/life goal catalog indexed by career_goal_id (uint8)
CAREER_GOAL_CATALOG: tuple[str, ...] = (
    # 0..3: minors
    "건강하게 자라며 친구와 어울리기",      # 0 preschool (0..6)
    "재미있게 배우며 흥미 찾기",            # 1 elementary (7..12)
    "기초 학업과 관심 분야 넓히기",         # 2 middle (13..15)
    "원하는 진로와 학업 기초 다지기",       # 3 high (16..18)
    # 4..6: college / adult student
    "전공 졸업과 첫 직장 입사",             # 4
    "직무 자격증 취득과 자립 준비",         # 5
    "실무 경험 축적과 안정 취업",           # 6
    # 7..12: jobseeker (young / mid)
    "정규직 취업과 생활비 자립",            # 7
    "원하는 직무 입사와 저축 시작",         # 8
    "자격증 취득과 경력 첫걸음",            # 9
    "안정된 재취업과 가계 회복",            # 10
    "경력을 살린 일자리 복귀",              # 11
    "새 기술 습득과 소득 안정",             # 12
    # 13..15: homemaker
    "가족 건강과 알뜰한 가계 운영",         # 13
    "돌봄 균형과 시간제 일 복귀",           # 14
    "자녀 성장 지원과 생활 안정",           # 15 (only when hh_size >= 3 & marital != 0)
    # 16..18: retired
    "건강한 노후와 동네 이웃 교류",         # 16
    "연금 생활 안정과 소일거리 유지",       # 17
    "무리 없는 운동과 지역 봉사",           # 18
    # 19..22: early career
    "직무 전문성 강화와 전세 자금",         # 19 (non-owner only)
    "실무 역량 확대와 연봉 도약",           # 20
    "경력 안착과 내 집 기반 마련",          # 21 (non-owner only)
    "전문 역량 심화와 자산 안정",           # 22
    # 23..26: mid career
    "핵심 직책 성장과 주거 안정",           # 23
    "가계 부채 축소와 자녀 교육 준비",      # 24 (married + hh_size >= 3 only)
    "꾸준한 경력 유지와 노후 저축",         # 25
    "일과 삶의 균형과 전문성 강화",         # 26
    # 27..29: late career
    "정년 이후 일감과 은퇴 자금 확보",      # 27
    "현장 노하우 전수와 건강 관리",         # 28
    "부채 정리와 안정된 노후 설계",         # 29
    # 30..32: senior working
    "건강을 지키며 오래 일하기",            # 30
    "무리 없는 일과와 생활비 보탬",         # 31
    "동네 일터 유지와 활력 지키기",         # 32
    # 33..35: adult_break (age 19..59, lfp == 3, non-student, non-homemaker)
    "생활 리듬 회복과 진로 재정비",         # 33
    "건강 회복과 새 일자리 탐색",           # 34
    "자기 계발과 새 출발 기반 마련",        # 35
)

BEHAVIORAL_HISTORY_DOMAINS: tuple[str, ...] = (
    "spending", "housing", "commute", "civic", "media", "micro_econ",
)

BEHAVIORAL_HISTORY_ACTIONS: dict[str, tuple[str, ...]] = {
    "spending": (
        "cut_discretionary", "precautionary_save", "maintain_budget",
        "maintain_spending", "impulse_spend",
    ),
    "housing": (
        "renew_current", "shift_to_wolse", "seek_jeonse",
        "downsize_move", "stay_owner_wait",
    ),
    "commute": (
        "subway_bus", "remote_wfh", "walk_bike",
        "car_taxi", "staggered_transit",
    ),
    "civic": (
        "help_neighbor", "join_local_care", "follow_advisory",
        "observe_quietly", "voice_complaint",
    ),
    "media": (
        "verify_news", "share_local_news", "follow_economic_brief",
        "discuss_online", "tune_out",
    ),
    "micro_econ": (
        "stick_default", "cautious_hold", "cooperate_local",
        "switch_provider", "accept_fair_offer", "reject_unfair_offer",
    ),
}

# Exact top-40 surnames from ko_personas_dataset.py (indices 0..39); index 40 is "기타"
SURNAMES_TOP40: tuple[str, ...] = (
    "김", "이", "박", "최", "정", "강", "조", "윤", "장", "임",
    "한", "오", "서", "신", "권", "황", "안", "송", "전", "홍",
    "유", "고", "문", "양", "손", "배", "백", "허", "남", "심",
    "노", "하", "곽", "성", "차", "주", "우", "구", "민", "진",
)

# Deterministic real Korean surname pool replacing surname_id == 40 ("기타")
SECONDARY_SURNAMES: tuple[str, ...] = (
    "탁", "표", "변", "염", "여", "추", "도", "소", "석", "선",
    "설", "마", "길", "연", "방", "위", "명", "기", "반", "금",
    "옥", "육", "인", "맹", "제", "모", "남궁", "황보", "선우", "사공",
)

# Exact 10 cohort x sex given-name buckets (150 names) from ko_personas_dataset.py
GIVEN_NAMES_BUCKETS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("pre1950_M", ("영수", "영호", "영식", "정웅", "성호", "종수", "병철", "상철", "춘식", "만수", "광수", "영철", "동수", "재호", "기철")),
    ("pre1950_F", ("영자", "정자", "순자", "춘자", "경자", "옥자", "명자", "숙자", "영숙", "정숙", "순옥", "말순", "옥순", "분순", "복순")),
    ("1950_69_M", ("영수", "성수", "영철", "정수", "상훈", "성훈", "재훈", "진수", "현수", "승호", "경수", "창수", "병호", "동현", "태호")),
    ("1950_69_F", ("영숙", "정숙", "미숙", "경숙", "영희", "명숙", "현숙", "경희", "은숙", "미경", "선희", "정희", "혜숙", "순희", "은희")),
    ("1970_89_M", ("정훈", "성훈", "지훈", "현우", "민수", "준호", "동현", "승현", "재현", "진우", "태현", "상현", "성민", "영진", "우진")),
    ("1970_89_F", ("지영", "은영", "현정", "은정", "미영", "수진", "지현", "혜진", "은주", "선영", "유진", "지혜", "수정", "소영", "민정")),
    ("1990_07_M", ("민준", "서준", "도윤", "예준", "시우", "하준", "주원", "지호", "지후", "준우", "현준", "건우", "도현", "우진", "선우")),
    ("1990_07_F", ("서연", "서윤", "지우", "서현", "민서", "하은", "하윤", "윤서", "지유", "지민", "채원", "지윤", "수빈", "예은", "다은")),
    ("2008p_M",   ("이준", "서준", "하준", "도윤", "은우", "시우", "지호", "예준", "유준", "수호", "로한", "이안", "선우", "도현", "우주")),
    ("2008p_F",   ("서아", "이서", "아윤", "지아", "지안", "서윤", "아린", "하린", "하윤", "시하", "채아", "유주", "소율", "다인", "나윤")),
)

GIVEN_NAMES_FLAT: tuple[str, ...] = tuple(
    n for _, pool in GIVEN_NAMES_BUCKETS for n in pool
)

# Exact 295-entry real public-figure blocklist (verbatim parity with pgm-korea.mjs)
BLOCKED_POLITICIAN_NAMES: frozenset[str] = frozenset({
    # Presidents & former presidents
    "이승만", "윤보선", "박정희", "최규하", "전두환", "노태우", "김영삼", "김대중",
    "노무현", "이명박", "박근혜", "문재인", "윤석열", "이재명",
    # Prime ministers, deputy PMs & cabinet ministers
    "한덕수", "김부겸", "정세균", "이낙연", "황교안", "이완구", "정홍원", "김황식",
    "정운찬", "한승수", "한명숙", "이해찬", "고건", "김석수", "이한동", "박태준",
    "김종필", "최상목", "홍남기", "강만수", "유일호", "현오석", "박재완", "윤증현",
    "김동연", "추경호", "원희룡", "한동훈", "박범계", "추미애", "조국", "이상민",
    "박진", "조태열", "강경화", "정의용", "유은혜", "박영선", "김현미", "전해철",
    "권영세", "김문수", "신원식", "김용현", "안덕근", "유인촌", "이주호", "조규홍",
    "박상우", "김완섭", "박성재", "송미령", "유상임", "오영주", "강도형", "김영호",
    "정진석", "이관섭", "김대기", "노영민", "임종석", "성태윤", "반기문",
    # Party leaders, presidential candidates, mayors & governors
    "안철수", "오세훈", "홍준표", "이준석", "유승민", "심상정", "나경원", "김기현",
    "박형준", "유정복", "김진태", "박원순", "안희정", "김경수", "김종인", "송영길",
    "손학규", "정동영", "이회창", "김무성", "최경환", "우원식", "박찬대", "권성동",
    "김민석", "정청래", "박지원", "김영록", "이철우", "박완수", "김관영", "김태흠",
    "김영환", "오영훈", "강기정", "이장우", "김두겸", "최민호", "노회찬", "권영길",
    "김근태", "이인제", "서병수", "안상수", "송철호", "염태영",
    # Sitting & former National Assembly lawmakers
    "박용진", "주호영", "윤재옥", "천하람", "송언석", "윤상현", "조경태", "이인영",
    "우상호", "정성호", "고민정", "서영교", "전현희", "강훈식", "이광재", "안규백",
    "김병기", "진성준", "조정훈", "전혜숙", "김정훈", "최민희", "김태년", "김성환",
    "한정애", "남인순", "박주민", "김영주", "윤호중", "박홍근", "김교흥", "박광온",
    "홍익표", "김한규", "이탄희", "장철민", "김용민", "박성준", "이소영", "장경태",
    "전용기", "안호영", "신정훈", "서삼석", "이개호", "문진석", "어기구", "임호선",
    "송기헌", "허영", "민형배", "윤건영", "이해식", "최재형", "김태호", "윤한홍",
    "정점식", "박대출", "김도읍", "장제원", "이철규", "김석기", "김정재", "임이자",
    "이만희", "윤영석", "성일종", "박덕흠", "이종배", "배현진", "김은혜", "김재섭",
    "박정훈", "신동욱", "진종오", "유용원", "조은희", "김용태", "용혜인", "한창민",
    "김선민", "황운하", "신장식", "이해민", "김준형", "차규근", "박은정", "서왕진",
    "김재연", "윤종오", "정혜경", "전종덕", "하태경", "유의동", "최형두", "배준영",
    "김미애", "박정하", "김승수", "권영진", "주진우", "곽규택", "이헌승", "조승환",
    "허은아", "김병민", "김웅", "이언주", "한준호", "김병주", "박정", "윤후덕",
    "김주영", "박상혁", "권칠승", "이학영", "이재정", "강득구", "민병덕", "김영배",
    "오기형", "김남국", "최강욱", "김의겸", "류호정", "장혜영", "이은주", "김종대",
    "조승래", "박수현", "김종민", "황정아", "이성윤", "한병도", "김윤덕", "이춘석",
    "백혜련", "김승원", "김영진", "소병훈", "송옥주", "박지현", "김상욱", "서범수",
    # Major well-known Korean public/historical/business/cultural figures
    "이건희", "이재용", "정주영", "정의선", "최태원", "구광모", "신동빈", "정용진",
    "김범수", "이해진", "손흥민", "김연아", "박지성", "봉준호", "유재석", "강호동",
    "신동엽", "이효리", "임영웅", "백종원", "서태지", "김구", "안중근", "윤봉길",
    "유관순", "이순신", "신사임당", "김수환",
})

# Coherent job titles keyed by (ksco7_id, ksic_code)
JOB_BY_KSCO_KSIC: dict[tuple[int, str], tuple[str, ...]] = {
    (2, "ICT"): ("소프트웨어 개발자", "데이터 분석가", "보안 엔지니어"),
    (2, "HEALTH"): ("간호사", "물리치료사", "임상병리사"),
    (2, "EDU"): ("중등 교사", "초등 교사", "학원 강사"),
    (2, "FIN"): ("회계 담당자", "재무 분석가", "세무 담당자"),
    (2, "PRO"): ("연구원", "디자이너", "컨설턴트"),
    (2, "PUB"): ("행정 주무관", "정책 연구원"),
    (3, "FIN"): ("금융 창구 직원", "여신 심사 담당", "보험 사무 직원"),
    (3, "TRANS"): ("물류 사무 직원", "배차 관리 직원"),
    (3, "PUB"): ("공공 행정 직원", "민원 사무 담당"),
    (4, "FOOD"): ("카페 운영자", "외식 조리사", "식당 홀 매니저"),
    (4, "HEALTH"): ("돌봄 서비스 종사자", "요양 보호사"),
    (4, "PERS"): ("미용 서비스 종사자", "생활 서비스 담당"),
    (5, "TRADE"): ("유통 매장 직원", "소매점 자영업자", "온라인 판매 운영자"),
    (7, "CON"): ("건축 시공 기술자", "전기 설비 기사", "배관 시공 기사"),
    (7, "MFG"): ("정밀 가공 기사", "전기 설비 기사", "품질 검사 기술자"),
    (7, "FOOD"): ("제빵 기술자", "식품 가공 기사"),
    (8, "TRANS"): ("시내버스 운전기사", "화물 운송 기사", "택배 운송 기사"),
    (8, "MFG"): ("제조 공정 기사", "반도체 장비 기사", "생산 라인 기사"),
    (8, "CON"): ("건설 장비 기사", "현장 중장비 기사"),
    (9, "TRANS"): ("물류 센터 직원", "배송 보조 직원"),
    (9, "BIZ"): ("시설 관리 직원", "환경 미화 직원", "보안 순찰 직원"),
}

JOB_TITLES_BY_KSCO: dict[int, tuple[str, ...]] = {
    1: ("기업 팀장", "지점 관리자", "공공기관 과장", "프로젝트 매니저"),
    2: ("연구원", "회계 담당자", "디자이너", "기획 전문가"),
    3: ("일반 사무직", "인사 총무 담당", "경영 지원 직원"),
    4: ("카페 운영자", "외식 조리사", "돌봄 서비스 종사자", "미용 서비스 종사자"),
    5: ("유통 매장 직원", "소매점 자영업자", "영업 담당자", "온라인 판매 운영자"),
    6: ("지역 농가 경영인", "시설 원예 농부", "연안 어업 종사자"),
    7: ("전기 설비 기사", "자동차 정비 기사", "설비 보수 기사"),
    8: ("설비 운전 기사", "장비 운영 기사", "물류 장비 기사"),
    9: ("물류 센터 직원", "시설 관리 직원", "배송 보조 직원", "환경 미화 직원"),
}

BANNED_PUNCT_RE = re.compile("[\u2013\u2014\u00b7]")
CONTROL_CHAR_RE = re.compile(r"[\x00-\x1f\x7f-\x9f\ufeff]")
ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200d\ufeff]")
TRAILING_PUNCT_RE = re.compile(r"[)'\"\]}.,!?]+$")
MULTI_SPACE_RE = re.compile(r"\s+")
HANGUL_FILLER_CPS: frozenset[int] = frozenset({0x115F, 0x1160, 0x3164, 0xFFA0})
COPRIME_STEPS_15: tuple[int, ...] = (1, 2, 4, 7, 8, 11, 13, 14)
PRESCHOOL_SAFE_HOBBIES: tuple[str, ...] = (
    "독서", "음악감상", "반려동물", "영화", "여행", "캠핑", "사진",
)
PRESCHOOL_SAFE_HOBBY_SET: frozenset[str] = frozenset(PRESCHOOL_SAFE_HOBBIES)

DIGIT_BATCHIM: dict[str, int] = {
    "0": 1,  # 영
    "1": 8,  # 일 (ㄹ)
    "2": 0,  # 이
    "3": 1,  # 삼
    "4": 0,  # 사
    "5": 0,  # 오
    "6": 1,  # 육
    "7": 8,  # 칠 (ㄹ)
    "8": 8,  # 팔 (ㄹ)
    "9": 0,  # 구
}

# ---------------------------------------------------------------------------
# Pure-Python Deterministic Hashing, Blocklist Normalization & Hangul Josa
# ---------------------------------------------------------------------------

def mix32(x: int) -> int:
    """Fast deterministic 32-bit avalanche mixer (Murmur3 fmix32)."""
    x &= 0xFFFFFFFF
    x ^= (x >> 16)
    x = (x * 0x85EBCA6B) & 0xFFFFFFFF
    x ^= (x >> 13)
    x = (x * 0xC2B2AE35) & 0xFFFFFFFF
    x ^= (x >> 16)
    return x


_FAST_SCRUB_CLEAN_RE = re.compile(r"\A[가-힣0-9A-Za-z .,!?%()\"'~\-/:+]+\Z")


def to_well_formed(raw: Any) -> str:
    """Replace lone UTF-16 surrogates safely so Python strings stay valid UTF-8."""
    if raw is None:
        return ""
    s = raw if isinstance(raw, str) else str(raw)
    if s.isascii():
        return s
    try:
        s.encode("utf-8")
        return s
    except UnicodeEncodeError:
        return s.encode("utf-8", errors="replace").decode("utf-8")


@lru_cache(maxsize=16384)
def _normalize_name_cached(name: str) -> str:
    s = to_well_formed(name)
    out_chars: list[str] = []
    for ch in s:
        cp = ord(ch)
        if (
            cp == 0x034F
            or cp in HANGUL_FILLER_CPS
            or (0xFE00 <= cp <= 0xFE0F)
            or (0xE0100 <= cp <= 0xE01EF)
            or (0x200B <= cp <= 0x200D)
            or cp == 0xFEFF
        ):
            continue
        if cp <= 0x1F or (0x7F <= cp <= 0x9F):
            continue
        if ch.isspace():
            continue
        cat = unicodedata.category(ch)
        if cat == "Cf" or cat.startswith("M") or cat.startswith("P") or cat.startswith("S"):
            continue
        out_chars.append(ch)
    compact = unicodedata.normalize("NFC", "".join(out_chars))
    compact = "".join(
        ch for ch in compact
        if ord(ch) not in HANGUL_FILLER_CPS and not unicodedata.category(ch).startswith("M")
    )
    compact = unicodedata.normalize("NFC", compact).strip()
    return compact


def normalize_name_for_blocklist(name: Any) -> str:
    """Normalize name string for blocklist lookup (strips Cf, M*, Hangul fillers, P*, S*, whitespace)."""
    if not isinstance(name, str):
        return ""
    return _normalize_name_cached(name)


def is_blocked_public_figure_name(name: Any) -> bool:
    if not isinstance(name, str):
        return False
    compact = _normalize_name_cached(name)
    return len(compact) > 0 and compact in BLOCKED_POLITICIAN_NAMES


@lru_cache(maxsize=16384)
def _scrub_text_cached(s: str, max_len: int) -> str:
    if _FAST_SCRUB_CLEAN_RE.match(s) and "  " not in s:
        stripped = s.strip()
        if len(stripped) <= max_len:
            return stripped
        return stripped[:max_len].strip()
    s2 = to_well_formed(s)
    s2 = BANNED_PUNCT_RE.sub(",", s2)
    s2 = ZERO_WIDTH_RE.sub("", s2)
    s2 = CONTROL_CHAR_RE.sub(" ", s2)
    s2 = MULTI_SPACE_RE.sub(" ", s2).strip()
    if len(s2) <= max_len:
        return s2
    return s2[:max_len].strip()


def scrub_text(raw: Any, max_len: int = 260) -> str:
    """Remove lone surrogates, banned punctuation, and control characters."""
    if raw is None:
        return ""
    s = raw if isinstance(raw, str) else str(raw)
    if len(s) <= 260:
        return _scrub_text_cached(s, max_len)
    s2 = to_well_formed(s)
    s2 = BANNED_PUNCT_RE.sub(",", s2)
    s2 = ZERO_WIDTH_RE.sub("", s2)
    s2 = CONTROL_CHAR_RE.sub(" ", s2)
    s2 = MULTI_SPACE_RE.sub(" ", s2).strip()
    if len(s2) <= max_len:
        return s2
    return s2[:max_len].strip()


@lru_cache(maxsize=16384)
def _last_jongseong_cached(word: str) -> int:
    s = unicodedata.normalize("NFC", TRAILING_PUNCT_RE.sub("", to_well_formed(word).strip()))
    if not s:
        return 0
    ch = s[-1]
    code = ord(ch)
    if 0xAC00 <= code <= 0xD7A3:
        return (code - 0xAC00) % 28
    if ch in DIGIT_BATCHIM:
        return DIGIT_BATCHIM[ch]
    return 0


def last_jongseong(word: Any) -> int:
    if word is None:
        return 0
    return _last_jongseong_cached(word if isinstance(word, str) else str(word))


@lru_cache(maxsize=16384)
def _josa_only_cached(word: str, pair: str) -> str:
    jong = _last_jongseong_cached(word)
    has_batchim = jong != 0
    if pair == "은/는":
        return "은" if has_batchim else "는"
    if pair == "이/가":
        return "이" if has_batchim else "가"
    if pair == "을/를":
        return "을" if has_batchim else "를"
    if pair in ("와/과", "과/와"):
        return "과" if has_batchim else "와"
    if pair in ("으로/로", "로/으로"):
        return "로" if (jong == 0 or jong == 8) else "으로"
    if pair in ("으로서/로서", "로서/으로서"):
        return "로서" if (jong == 0 or jong == 8) else "으로서"
    if pair == "이나/나":
        return "이나" if has_batchim else "나"
    if pair == "이랑/랑":
        return "이랑" if has_batchim else "랑"
    parts = pair.split("/")
    if len(parts) == 2:
        return parts[0] if has_batchim else parts[1]
    return ""


def josa_only(word: Any, pair: str = "은/는") -> str:
    if word is None:
        return _josa_only_cached("", str(pair))
    return _josa_only_cached(word if isinstance(word, str) else str(word), pair if isinstance(pair, str) else str(pair))


@lru_cache(maxsize=16384)
def _josa_cached(word: str, pair: str) -> str:
    w = to_well_formed(word).strip()
    if not w:
        return ""
    return w + _josa_only_cached(w, pair)


def josa(word: Any, pair: str = "은/는") -> str:
    if word is None:
        return ""
    return _josa_cached(word if isinstance(word, str) else str(word), pair if isinstance(pair, str) else str(pair))


def bucket_index_for(birth_year: int, sex: int) -> int:
    """Return 0..9 bucket index matching GIVEN_NAMES_BUCKETS."""
    is_f = 1 if int(sex) == 1 else 0
    if birth_year < 1950:
        return 0 + is_f
    if birth_year < 1970:
        return 2 + is_f
    if birth_year < 1990:
        return 4 + is_f
    if birth_year < 2008:
        return 6 + is_f
    return 8 + is_f


def resolve_korean_name(
    agent_id: int,
    surname_id: int,
    given_name_id: int,
    birth_year: int,
    sex: int,
) -> str:
    """Resolve full Korean name with zero '기타' leaks and zero blocked names."""
    aid = int(agent_id) & 0xFFFFFFFF
    sid = int(surname_id)
    if 0 <= sid < len(SURNAMES_TOP40):
        surname = SURNAMES_TOP40[sid]
    else:
        surname = SECONDARY_SURNAMES[mix32(aid ^ 0x517CC1B7) % len(SECONDARY_SURNAMES)]

    bucket_idx = bucket_index_for(int(birth_year), int(sex))
    gid = int(given_name_id)
    if 0 <= gid < len(GIVEN_NAMES_FLAT) and (gid // 15) == bucket_idx:
        slot0 = gid % 15
    elif 0 <= gid < len(GIVEN_NAMES_FLAT):
        slot0 = gid % 15
    else:
        slot0 = mix32(aid ^ 0x9E3779B9) % 15

    pool = GIVEN_NAMES_BUCKETS[bucket_idx][1]
    step = COPRIME_STEPS_15[mix32(aid ^ 0x243F6A88) % len(COPRIME_STEPS_15)]
    for attempt in range(len(pool)):
        cand_given = pool[(slot0 + attempt * step) % len(pool)]
        full = surname + cand_given
        if not is_blocked_public_figure_name(full):
            return full

    # Ultra-rare fallback: switch to deterministic secondary surname
    for offset in range(len(SECONDARY_SURNAMES)):
        alt_sur = SECONDARY_SURNAMES[(mix32(aid) + offset) % len(SECONDARY_SURNAMES)]
        full = alt_sur + pool[slot0]
        if not is_blocked_public_figure_name(full):
            return full
    return "탁" + pool[slot0]


# ---------------------------------------------------------------------------
# Natural Korean Prose Composition (3 Nemotron-style Facets)
# ---------------------------------------------------------------------------

TEMPERAMENT_CLAUSES: dict[tuple[str, bool], tuple[str, ...]] = {
    ("O", True): (
        "새 변화에 호기심이 많고",
        "낯선 경험도 열린 마음으로 받아들이며",
        "새로운 방식을 즐겨 살피고",
        "다양한 관점에 귀를 기울이며",
    ),
    ("O", False): (
        "익숙한 생활 질서를 중시하고",
        "검증된 방식을 차분히 지키는 편이며",
        "안정된 일상을 소중히 여기고",
        "차분하게 익숙한 리듬을 따르며",
    ),
    ("C", True): (
        "일정을 꼼꼼히 챙기는 성격이며",
        "계획을 세워 차근차근 실행하고",
        "약속과 순서를 단정히 지키며",
        "맡은 일을 성실히 마무리하고",
    ),
    ("C", False): (
        "격식에 매이지 않고 유연하게 움직이며",
        "상황에 맞춰 자유롭게 하루를 보내며",
        "흐름에 따라 여유롭게 대응하고",
        "부담 없이 가볍게 일상을 풀어가며",
    ),
    ("E", True): (
        "사람들과 어울리며 활력을 얻고",
        "먼저 말을 건네는 밝은 기질이며",
        "모임에서 분위기를 부드럽게 이끌고",
        "주변과 활발히 소통하는 편이며",
    ),
    ("E", False): (
        "조용한 혼자만의 시간을 아끼고",
        "과묵하지만 속정이 깊은 편이며",
        "차분한 공간에서 에너지를 채우고",
        "조용히 생각을 정리하는 편이며",
    ),
    ("A", True): (
        "주변 사정을 세심히 배려하고",
        "상대 입장을 먼저 헤아리는 편이며",
        "이웃의 작은 부탁도 기꺼이 돕고",
        "따뜻하게 주변을 살피는 편이며",
    ),
    ("A", False): (
        "자기 기준이 분명하고 솔직하며",
        "핵심만 또렷하게 판단하는 편이며",
        "원칙을 세워 단호히 결정하고",
        "군더더기 없이 담백하게 말하며",
    ),
    ("N", True): (
        "작은 변화에도 민감해 미리 대비하고",
        "걱정이 앞설 때도 신중히 점검하며",
        "세세한 변수까지 꼼꼼히 살피고",
        "미리 준비해 마음을 놓는 편이며",
    ),
    ("N", False): (
        "큰일에도 쉽게 흔들리지 않고",
        "무던하고 차분한 태도를 유지하며",
        "갑작스런 일에도 침착히 대응하고",
        "여유 있는 시선으로 하루를 넘기며",
    ),
}

LOCAL_FLAVORS: tuple[str, ...] = (
    "동네", "생활권", "주변", "근처", "지역", "일대", "도심", "이웃",
)


_POLITE_END_3_EXACT: dict[str, str] = {
    "보낸다": "보내요.",
    "지낸다": "지내요.",
    "살핀다": "살펴요.",
    "챙긴다": "챙겨요.",
    "즐긴다": "즐겨요.",
    "지킨다": "지켜요.",
    "다진다": "다져요.",
    "가꾼다": "가꿔요.",
    "나눈다": "나눠요.",
    "맞춘다": "맞춰요.",
    "배운다": "배워요.",
    "키운다": "키워요.",
    "세운다": "세워요.",
    "이룬다": "이뤄요.",
    "노린다": "노려요.",
    "돌린다": "돌려요.",
    "꿈꾼다": "꿈꿔요.",
    "찾는다": "찾아요.",
    "얻는다": "얻어요.",
    "듣는다": "들어요.",
    "고른다": "골라요.",
    "오른다": "올라요.",
    "삼는다": "삼아요.",
    "쌓는다": "쌓아요.",
    "자란다": "자라요.",
    "채운다": "채워요.",
    "꾀한다": "꾀해요.",
}

_POLITE_END_2_EXACT: dict[str, str] = {
    "한다": "해요.",
    "된다": "돼요.",
    "본다": "봐요.",
    "준다": "줘요.",
    "둔다": "둬요.",
    "진다": "져요.",
    "간다": "가요.",
}


def _end(text: str, polite: bool) -> str:
    """Ensure clean Korean declarative ending (다. or 요.)."""
    t = scrub_text(text, 240).rstrip(". ")
    if not t:
        return "일상을 차분히 보낸다." if not polite else "일상을 차분히 보내요."
    if not polite:
        last = t[-1]
        if last == "다" or last == "요":
            return t + "."
        return t + "다."
    n = len(t)
    if n >= 3:
        rep3 = _POLITE_END_3_EXACT.get(t[-3:])
        if rep3 is not None:
            return t[:-3] + rep3
    if n >= 2:
        suf2 = t[-2:]
        rep2 = _POLITE_END_2_EXACT.get(suf2)
        if rep2 is not None:
            return t[:-2] + rep2
        if suf2 == "이다":
            stem = t[:-2]
            return stem + ("이에요." if last_jongseong(stem) != 0 else "예요.")
    last = t[-1]
    if last == "다":
        return t[:-1] + "요."
    if last == "요":
        return t + "."
    return t + "요."


def _pick_first_fit(candidates: list[str], max_len: int) -> str:
    """Pick the first grammatical candidate that fits strictly within max_len."""
    for cand in candidates:
        cleaned = scrub_text(cand, max_len + 40)
        if len(cleaned) <= max_len and (cleaned.endswith("다.") or cleaned.endswith("요.")):
            return cleaned
    # Guaranteed fallback: shortest candidate clipped before sentence boundary never happens
    # because every caller includes a concise fallback well below max_len.
    shortest = min((scrub_text(c, max_len + 40) for c in candidates), key=len)
    if len(shortest) <= max_len:
        return shortest
    # Last-resort clean Korean ending within cap
    cut = shortest[: max(1, max_len - 2)].rstrip(" ,.")
    return cut + "다."


def _decode_hobbies(hobby_mask: int, primary_id: int | None, secondary_id: int | None, age: int) -> tuple[str, str]:
    bits = [i for i in range(32) if (hobby_mask >> i) & 1]
    if primary_id is not None and 0 <= primary_id < 32:
        h0 = HOBBY_TAGS[primary_id]
    elif bits:
        h0 = HOBBY_TAGS[bits[0]]
    else:
        h0 = "독서"
    if secondary_id is not None and 0 <= secondary_id < 32 and HOBBY_TAGS[secondary_id] != h0:
        h1 = HOBBY_TAGS[secondary_id]
    else:
        h1 = next((HOBBY_TAGS[b] for b in bits if HOBBY_TAGS[b] != h0), "음악감상" if h0 != "음악감상" else "독서")
    # Strict age-appropriate guards
    if age <= 6:
        if h0 not in PRESCHOOL_SAFE_HOBBY_SET:
            h0 = "독서"
        if h1 not in PRESCHOOL_SAFE_HOBBY_SET or h1 == h0:
            h1 = "음악감상" if h0 != "음악감상" else "반려동물"
    elif age < 19:
        forbidden_minor = {"골프", "주식투자", "부동산관심", "육아커뮤니티"}
        if age < 10:
            forbidden_minor = forbidden_minor | {"어학공부", "자격증", "봉사활동", "동호회"}
        if h0 in forbidden_minor:
            h0 = "독서"
        if h1 in forbidden_minor or h1 == h0:
            h1 = "음악감상" if h0 != "음악감상" else "자전거"
    return h0, h1


def _decode_skills(skill_mask: int, life_stage_id: int) -> tuple[str, str]:
    bits = [i for i in range(32) if (skill_mask >> i) & 1]
    if life_stage_id == 0:
        # Never emit club collaboration ("동아리 협업 활동", bit 31) for preschoolers
        safe_bits = [b for b in bits if b in (29, 27, 30)]
        if len(safe_bits) >= 2:
            return SKILL_CATALOG_32[safe_bits[0]], SKILL_CATALOG_32[safe_bits[1]]
        return "기초 읽기 놀이", "건강 걷기 관리"
    if len(bits) >= 2:
        return SKILL_CATALOG_32[bits[0]], SKILL_CATALOG_32[bits[1]]
    if life_stage_id in (1, 2, 3):
        return "교과 기초 탐구", "동아리 협업 활동"
    if life_stage_id == 4:
        return "전공 과제 정리", "디지털 도구 활용"
    if life_stage_id == 8:
        return "자격증 실기 준비", "이력서 포트폴리오"
    if life_stage_id == 9:
        return "가계 예산 관리", "돌봄 일정 조율"
    if life_stage_id == 10:
        return "건강 걷기 관리", "지역 봉사 참여"
    if life_stage_id == 11:
        return "가계 예산 관리", "건강 걷기 관리"
    return "디지털 도구 활용", "민원 응대"


def _coherent_job(ksco7_id: int, ksic_id: int, seed: int) -> str:
    ksic_code = KSIC_CODES[ksic_id] if 0 <= ksic_id < len(KSIC_CODES) else ""
    exact = JOB_BY_KSCO_KSIC.get((ksco7_id, ksic_code))
    if exact:
        return exact[seed % len(exact)]
    pool = JOB_TITLES_BY_KSCO.get(ksco7_id)
    if pool:
        return pool[seed % len(pool)]
    return "직장인"


_SECTOR_OVERLAP_STEMS: dict[str, tuple[str, ...]] = {
    "기반산업": ("기반", "산업"),
    "제조": ("제조",),
    "건설": ("건설",),
    "도소매": ("도소매", "도매", "소매"),
    "운수": ("운수",),
    "음식숙박": ("음식", "숙박"),
    "정보통신": ("정보", "통신"),
    "금융": ("금융",),
    "부동산": ("부동산",),
    "전문서비스": ("전문", "서비스"),
    "사업지원": ("사업", "지원"),
    "공공행정": ("공공", "행정"),
    "교육": ("교육",),
    "보건복지": ("보건", "복지"),
    "여가": ("여가",),
    "개인서비스": ("개인", "서비스"),
    "지역": ("지역",),
}


def _format_sector_job(sector: str, job_title: str, with_field: bool = False) -> str:
    """Combine sector and job_title without repeating overlapping stems."""
    if not sector or job_title.startswith(sector) or sector in job_title:
        return job_title
    stems = _SECTOR_OVERLAP_STEMS.get(sector, (sector,))
    if any(stem in job_title for stem in stems):
        return job_title
    return f"{sector} 분야 {job_title}" if with_field else f"{sector} {job_title}"


def _finite_float(val: Any, default: float) -> float:
    """Convert to float, returning default on None, non-numeric, NaN, or Inf."""
    if val is None:
        return default
    try:
        f = float(val)
    except (TypeError, ValueError):
        return default
    return f if math.isfinite(f) else default


def _format_place(sido_id: int, district_name: str | None) -> str:
    prov = PROVS[sido_id] if 0 <= sido_id < len(PROVS) else "서울"
    if not district_name:
        return prov
    d = scrub_text(district_name, 28)
    if not d:
        return prov
    if "-" in d:
        parts = [p.strip() for p in d.split("-", 1)]
        if len(parts) == 2 and parts[1]:
            sub = parts[1]
            if sub.startswith(prov):
                return sub
            return f"{prov} {sub}"
    if d.startswith(prov):
        return d
    return f"{prov} {d}"


def _temperament_clause(b5: tuple[float, float, float, float, float], variant: int) -> str:
    keys = ("O", "C", "E", "A", "N")
    top_idx = max(range(5), key=lambda i: abs(b5[i]))
    key = keys[top_idx]
    high = b5[top_idx] >= 0.0
    clauses = TEMPERAMENT_CLAUSES[(key, high)]
    return clauses[variant % len(clauses)]


def _hobby_sentence(h0: str, h1: str, variant: int, minor: bool) -> str:
    idx = variant & 0xFFFFFFFF
    if minor:
        opts = (
            f"방과 후엔 {josa(h0, '와/과')} {josa(h1, '을/를')} 즐긴다.",
            f"주말이면 {josa(h0, '으로/로')} 쉬고 {josa(h1, '을/를')} 가까이한다.",
            f"쉬는 시간엔 {josa(h0, '을/를')} 즐기며 {josa(h1, '으로/로')} 흥미를 키운다.",
            f"평소 {josa(h0, '와/과')} {josa(h1, '을/를')} 즐기며 활기차게 보낸다.",
        )
        return opts[idx % len(opts)]

    if h0 in INFO_HOBBIES:
        if h1 in INFO_HOBBIES:
            opts = (
                f"평소 {josa(h0, '와/과')} {h1} 흐름을 살핀다.",
                f"틈날 때마다 {josa(h0, '와/과')} {h1} 정보를 챙긴다.",
            )
            return opts[idx % len(opts)]
        opts = (
            f"평소 {h0} 흐름을 살피고 {josa(h1, '으로/로')} 숨을 돌린다.",
            f"여가에는 {h0} 정보를 읽고 {josa(h1, '을/를')} 가까이한다.",
            f"틈날 때마다 {h0} 소식을 챙기며 {josa(h1, '을/를')} 즐긴다.",
        )
        return opts[idx % len(opts)]

    if h0 in ACTIVE_HOBBIES:
        if h1 in INFO_HOBBIES:
            opts = (
                f"주말이면 {josa(h0, '으로/로')} 체력을 챙기고 {h1} 소식을 살핀다.",
                f"쉬는 날엔 {josa(h0, '을/를')} 즐기며 {h1} 정보를 챙긴다.",
            )
            return opts[idx % len(opts)]
        opts = (
            f"주말이면 {josa(h0, '으로/로')} 몸을 풀며 {josa(h1, '을/를')} 즐긴다.",
            f"쉬는 날에는 {josa(h0, '와/과')} {josa(h1, '을/를')} 즐기며 활력을 얻는다.",
            f"틈날 때마다 {josa(h0, '을/를')} 꾸준히 하며 {josa(h1, '을/를')} 가까이한다.",
        )
        return opts[idx % len(opts)]

    if h1 in INFO_HOBBIES:
        opts = (
            f"쉬는 날에는 {josa(h0, '을/를')} 즐기고 {h1} 소식도 살핀다.",
            f"주말이면 {josa(h0, '으로/로')} 쉬며 {h1} 흐름을 챙긴다.",
        )
        return opts[idx % len(opts)]
    opts = (
        f"주말이면 {josa(h0, '으로/로')} 일상의 숨을 고르며 {josa(h1, '을/를')} 즐긴다.",
        f"쉬는 날에는 {josa(h0, '와/과')} {josa(h1, '을/를')} 즐긴다.",
        f"평소 {josa(h0, '을/를')} 가까이하고 {josa(h1, '으로/로')} 여가를 채운다.",
        f"한가한 저녁이면 {josa(h0, '으로/로')} 하루를 정리하며 {josa(h1, '을/를')} 즐긴다.",
    )
    return opts[idx % len(opts)]


def _infer_life_stage(age: int, lfp_status: int, marital_id: int, hh_size: int, edu_id: int) -> int:
    if age <= 6:
        return 0
    if age <= 12:
        return 1
    if age <= 15:
        return 2
    if age <= 18:
        return 3
    if lfp_status == 1:
        if age < 35:
            return 5
        if age < 55:
            return 6
        return 7
    if lfp_status == 0 or (lfp_status == 3 and age <= 25 and edu_id >= 3):
        return 4
    if lfp_status == 2:
        return 8
    if marital_id == 1 and hh_size >= 2 and age < 65:
        return 9
    if age >= 60:
        return 10
    return 11


def _default_career_goal_for_stage(
    life_stage_id: int,
    age: int,
    marital_id: int,
    hh_size: int,
    housing_tenure_id: int,
    nseed: int,
) -> int:
    if life_stage_id in (0, 1, 2, 3):
        return life_stage_id
    if life_stage_id == 4:
        return (4, 5, 6)[nseed % 3]
    if life_stage_id == 5:
        opts = (20, 22) if housing_tenure_id == 0 else (19, 20, 21, 22)
        return opts[nseed % len(opts)]
    if life_stage_id == 6:
        opts = (23, 24, 25, 26) if (marital_id == 1 and hh_size >= 3) else (23, 25, 26)
        return opts[nseed % len(opts)]
    if life_stage_id == 7:
        opts = (27, 28, 29) if age < 65 else (30, 31, 32)
        return opts[nseed % len(opts)]
    if life_stage_id == 8:
        opts = (7, 8, 9) if age < 35 else (10, 11, 12)
        return opts[nseed % len(opts)]
    if life_stage_id == 9:
        opts = (13, 14, 15) if (marital_id == 1 and hh_size >= 3) else (13, 14)
        return opts[nseed % len(opts)]
    if life_stage_id == 10:
        return (16, 17, 18)[nseed % 3]
    return (33, 34, 35)[nseed % 3]


def render_persona_prose(row: dict[str, Any]) -> dict[str, str]:
    """Render 3 focused Nemotron-style Korean prose facets for one resident row.

    Caps enforced strictly with clean Korean endings (다./요.) and zero '...':
    - persona: <= 125 chars
    - professional_persona: <= 95 chars
    - daily_civic_persona: <= 95 chars
    """
    aid = int(row.get("agent_id", 0))
    sido_id = int(row.get("sido_id", 0))
    sex = int(row.get("sex", 0))
    age = max(0, min(100, int(row.get("age", 30))))
    birth_year = int(row.get("birth_year", 2025 - age))
    marital_id = int(row.get("marital_id", 0))
    edu_id = int(row.get("edu_id", 5))
    lfp_status = int(row.get("lfp_status", 1))
    ksco7_id = int(row.get("ksco7_id", 0))
    ksic_id = int(row.get("ksic_id", 255))
    surname_id = int(row.get("surname_id", 0))
    given_name_id = int(row.get("given_name_id", 0))
    hh_size = max(1, int(row.get("hh_size", 1)))
    commute_km = max(0.0, _finite_float(row.get("commute_km"), 0.0))
    commute_mode = int(row.get("commute_mode", 0))
    annual_wage_k = int(row.get("annual_wage_krw_k", 0) or 0)
    hh_disp_k = int(row.get("hh_disposable_krw_k", 36000) or 36000)
    housing_tenure_id = int(row.get("housing_tenure", 0))
    wfh_eligible = int(row.get("wfh_eligible", 0))

    b5 = (
        _finite_float(row.get("b5_O"), 0.0),
        _finite_float(row.get("b5_C"), 0.0),
        _finite_float(row.get("b5_E"), 0.0),
        _finite_float(row.get("b5_A"), 0.0),
        _finite_float(row.get("b5_N"), 0.0),
    )
    loneliness_prob = _finite_float(row.get("loneliness_prob"), 0.15)
    social_trust = _finite_float(row.get("social_trust"), 5.5)

    housing_type_id = int(row.get("housing_type_id", 0))
    dsr_ratio = max(0.0, _finite_float(row.get("dsr_ratio"), 0.0))
    if age < 19 or lfp_status != 1 or annual_wage_k <= 0:
        dsr_ratio = 0.0
    loss_lambda = _finite_float(row.get("loss_aversion_lambda"), 2.1)
    hobby_mask = int(row.get("hobby_mask_clean", row.get("hobby_mask", 0)) or 0)
    skill_mask = int(row.get("skill_mask", 0) or 0)
    civic_role_id = int(row.get("civic_role_id", 5) or 5)
    digital_ai_2025 = _finite_float(row.get("digital_ai_2025", 0.2), 0.0)
    shortform_2025 = _finite_float(row.get("shortform_2025", 0.6), 0.0)

    nseed = int(row.get("narrative_seed", mix32(aid ^ 0xA5A55A5A))) & 0xFFFFFFFF
    voice_style_id = int(row.get("voice_style_id", nseed & 3)) & 3
    inferred_stage = _infer_life_stage(age, lfp_status, marital_id, hh_size, edu_id)
    raw_stage = row.get("life_stage_id")
    if raw_stage is None:
        life_stage_id = inferred_stage
    else:
        life_stage_id = int(raw_stage)
        if age < 19:
            life_stage_id = inferred_stage
        elif life_stage_id < 4 or life_stage_id >= len(LIFE_STAGES):
            life_stage_id = inferred_stage
        elif life_stage_id == 10 and age < 60:
            life_stage_id = inferred_stage

    raw_goal = row.get("career_goal_id")
    default_goal = _default_career_goal_for_stage(
        life_stage_id, age, marital_id, hh_size, housing_tenure_id, nseed
    )
    if raw_goal is None:
        career_goal_id = default_goal
    else:
        career_goal_id = int(raw_goal)
        if age < 19:
            career_goal_id = life_stage_id
        elif (
            career_goal_id < 4
            or career_goal_id >= len(CAREER_GOAL_CATALOG)
            or (age < 60 and career_goal_id in (16, 17, 18))
        ):
            career_goal_id = default_goal

    work_frame_id = int(row.get("work_frame_id", (nseed >> 4) & 7)) & 7
    daily_rhythm_id = int(row.get("daily_rhythm_id", (nseed >> 8) & 7)) & 7
    civic_stance_id = int(row.get("civic_stance_id", civic_role_id % 6)) % 6
    hobby_primary_id = row.get("hobby_primary_id")
    hobby_secondary_id = row.get("hobby_secondary_id")
    local_flavor_id = int(row.get("local_flavor_id", (nseed >> 12) & 7)) & 7

    polite = (voice_style_id == 3)
    h1_hash = mix32(nseed ^ 0x11111111)
    h2_hash = mix32(nseed ^ 0x22222222)
    h3_hash = mix32(nseed ^ 0x33333333)
    h4_hash = mix32(nseed ^ 0x44444444)

    raw_name = row.get("full_name")
    cleaned_name = scrub_text(raw_name, 20) if raw_name is not None else ""
    norm_name = normalize_name_for_blocklist(cleaned_name)
    if (
        not cleaned_name
        or not norm_name
        or "기타" in cleaned_name
        or norm_name.startswith("기타")
        or is_blocked_public_figure_name(cleaned_name)
    ):
        full_name = resolve_korean_name(aid, surname_id, given_name_id, birth_year, sex)
    else:
        full_name = cleaned_name

    place = _format_place(sido_id, row.get("sigungu_name") or row.get("district_name"))
    prov_only = PROVS[sido_id] if 0 <= sido_id < len(PROVS) else "서울"
    htype = HOUSING_TYPES[housing_type_id] if 0 <= housing_type_id < len(HOUSING_TYPES) else "아파트"
    if htype == "원룸고시원" and (hh_size > 1 or housing_tenure_id in (0, 3)):
        htype = "연립다세대"
    tenure_ko = HOUSING_TENURES[housing_tenure_id] if 0 <= housing_tenure_id < len(HOUSING_TENURES) else "월세"
    if housing_tenure_id in (0, 1, 2):
        house = f"{tenure_ko} {htype}"
    elif hh_size == 1:
        house = f"공공임대 {htype}"
    else:
        house = f"가족 거주 {htype}"
    if age < 19:
        house = f"가족과 사는 {htype}"

    h0, h1 = _decode_hobbies(
        hobby_mask,
        int(hobby_primary_id) if hobby_primary_id is not None else None,
        int(hobby_secondary_id) if hobby_secondary_id is not None else None,
        age,
    )
    sk0, sk1 = _decode_skills(skill_mask, life_stage_id)
    goal = CAREER_GOAL_CATALOG[career_goal_id]
    temp_clause = _temperament_clause(b5, h2_hash)
    flavor = LOCAL_FLAVORS[local_flavor_id]

    def _fit_end(raw_text: str, max_len: int) -> str | None:
        cand = _end(raw_text, polite)
        if len(cand) <= max_len and (cand.endswith("다.") or cand.endswith("요.")):
            return cand
        return None

    name_topic = josa(full_name, "은/는")

    # ------------------------------------------------------------------
    # Facet 1: persona (<= 125 chars)
    # ------------------------------------------------------------------
    if age < 19:
        stage_title = ("미취학 어린이", "초등학생", "중학생", "고등학생")[min(3, life_stage_id)]
        p_idx = h1_hash & 3
        if hh_size >= 2:
            if p_idx == 0:
                s1_raw = f"{birth_year}년생 {name_topic} {place} {htype}에서 {hh_size}인 가족과 자라는 {stage_title}이다."
            elif p_idx == 1:
                s1_raw = f"{place} {flavor} {htype}에 사는 {birth_year}년생 {name_topic} {hh_size}인 가정의 {stage_title}이다."
            elif p_idx == 2:
                s1_raw = f"{birth_year}년 태어난 {name_topic} {place} {htype}에서 가족과 함께 지내는 {stage_title}이다."
            else:
                s1_raw = f"{place} {htype}에서 생활하는 {birth_year}년생 {name_topic} 밝은 {stage_title}이다."
        else:
            if p_idx == 0:
                s1_raw = f"{birth_year}년생 {name_topic} {place} {htype}에서 지내는 {stage_title}이다."
            elif p_idx == 1:
                solo_minor_desc = "가족 돌봄을 받는" if age < 13 else "기숙 생활을 하는"
                s1_raw = f"{place} {flavor} {htype}에 사는 {birth_year}년생 {name_topic} {solo_minor_desc} {stage_title}이다."
            elif p_idx == 2:
                s1_raw = f"{birth_year}년 태어난 {name_topic} {place} {htype}에서 생활하는 {stage_title}이다."
            else:
                s1_raw = f"{place} {htype}에서 생활하는 {birth_year}년생 {name_topic} 밝은 {stage_title}이다."
        s1 = _end(s1_raw, polite)
        if age <= 6:
            s2_raw = f"{temp_clause} 가족과 그림책, {josa(h0, '을/를')} 즐긴다."
        else:
            s2_raw = f"{temp_clause} {_hobby_sentence(h0, h1, h4_hash, minor=True)}"
        s2 = _end(s2_raw, polite)
        p0 = f"{s1} {s2}"
        if len(p0) <= 125 and (p0.endswith("다.") or p0.endswith("요.")):
            persona = p0
        else:
            s1_short = _end(f"{birth_year}년생 {name_topic} {prov_only} {htype}의 {stage_title}이다.", polite)
            p1 = f"{s1_short} {s2}"
            if len(p1) <= 125 and (p1.endswith("다.") or p1.endswith("요.")):
                persona = p1
            else:
                s2_short = _end(f"{temp_clause} {josa(h0, '을/를')} 즐긴다.", polite)
                persona = _pick_first_fit([p0, p1, f"{s1_short} {s2_short}"], 125)
    else:
        edu_short = ("초등", "초등", "중등", "고졸", "전문대", "대졸", "대학원")[min(6, max(0, edu_id))]
        if marital_id == 0:
            marital_ko = "미혼"
        elif marital_id == 1:
            marital_ko = "기혼"
        elif marital_id == 2:
            marital_ko = "사별" if (age >= 68 or (age >= 58 and (h1_hash & 1) == 1)) else "이혼"
        else:
            marital_ko = "미혼"
        if hh_size == 1:
            living = "혼자 지내는" if age >= 60 else "혼자 사는"
        else:
            living = f"{hh_size}인 가족과 사는"
        job_noun = _coherent_job(ksco7_id, ksic_id, h1_hash) if lfp_status == 1 else (
            "대학생" if life_stage_id == 4 else
            "구직자" if life_stage_id == 8 else
            "주부" if life_stage_id == 9 else
            "은퇴 주민" if life_stage_id == 10 else
            "휴식기 주민"
        )
        p_idx = (h1_hash + voice_style_id) % 6
        if p_idx == 0:
            s1_raw = f"{birth_year}년생 {name_topic} {place} {house}에서 {living} {edu_short} {marital_ko} 주민이다."
        elif p_idx == 1:
            edu_job = job_noun if job_noun.startswith(edu_short) else f"{edu_short} {job_noun}"
            s1_raw = f"{place} {house}에 자리 잡은 {birth_year}년생 {name_topic} {living} {edu_job}이다."
        elif p_idx == 2:
            s1_raw = f"{birth_year}년생 {edu_short} {name_topic} {place} {house}에서 {living} {marital_ko} 이웃이다."
        elif p_idx == 3:
            s1_raw = f"{place} {flavor} {house}에 사는 {birth_year}년생 {name_topic} {living} {edu_short} 시민이다."
        elif p_idx == 4:
            s1_raw = f"{birth_year}년 태어난 {name_topic} {place} {house}에서 {living} {job_noun}이다."
        else:
            edu_marital_job = (
                f"{marital_ko} {job_noun}" if job_noun.startswith(edu_short) else f"{edu_short} {marital_ko} {job_noun}"
            )
            s1_raw = f"{place} {house}에 터를 둔 {birth_year}년생 {name_topic} {edu_marital_job}이다."
        s1 = _end(s1_raw, polite)
        s2 = _end(f"{temp_clause} {_hobby_sentence(h0, h1, h4_hash, minor=False)}", polite)
        p0 = f"{s1} {s2}"
        if len(p0) <= 125 and (p0.endswith("다.") or p0.endswith("요.")):
            persona = p0
        else:
            s1_short = _end(f"{birth_year}년생 {name_topic} {prov_only} {htype}에서 {living} {job_noun}이다.", polite)
            p1 = f"{s1_short} {s2}"
            if len(p1) <= 125 and (p1.endswith("다.") or p1.endswith("요.")):
                persona = p1
            else:
                s2_short = _end(f"{temp_clause} {josa(h0, '을/를')} 즐긴다.", polite)
                persona = _pick_first_fit([p0, p1, f"{s1_short} {s2_short}"], 125)

    # ------------------------------------------------------------------
    # Facet 2: professional_persona (<= 95 chars)
    # ------------------------------------------------------------------
    goal_obj = josa(goal, "을/를")
    if life_stage_id == 0:
        professional_persona = _fit_end(
            f"{place}에서 가족 돌봄 속에 {josa(sk0, '와/과')} 생활 습관을 익히며 {goal_obj} 이어간다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"{age}세 어린이로 {josa(sk0, '을/를')} 즐기며 {goal_obj} 키워간다.", polite),
                _end(f"{age}세 미취학 일과 속에 그림책과 놀이로 건강히 자란다.", polite),
            ], 95)
    elif life_stage_id in (1, 2, 3):
        sch_label = ("초등학교", "중학교", "고등학교")[life_stage_id - 1]
        professional_persona = _fit_end(
            f"{place} {sch_label}에 다니며 {josa(sk0, '와/과')} {josa(sk1, '을/를')} 익혀 {goal_obj} 목표로 삼는다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"{age}세 {sch_label} 생활 속에 {josa(sk0, '을/를')} 배우며 {goal_obj} 차근히 이어간다.", polite),
                _end(f"{sch_label} 수업과 {josa(sk0, '으로/로')} {goal_obj} 목표로 한다.", polite),
            ], 95)
    elif lfp_status == 1:
        sector = KSIC_KR[ksic_id] if 0 <= ksic_id < len(KSIC_KR) else "지역"
        job_title = _coherent_job(ksco7_id, ksic_id, h1_hash)
        sector_job = _format_sector_job(sector, job_title, with_field=False)
        wf_idx = work_frame_id & 3
        if wf_idx == 0 or wf_idx == 2:
            raw_mode_ko = COMMUTE_MODES[commute_mode] if 0 <= commute_mode < len(COMMUTE_MODES) else "대중교통"
            mode_ko = "광역철도" if raw_mode_ko == "광역/고속철" else raw_mode_ko
            if wfh_eligible == 1 and work_frame_id % 2 == 0:
                comm_bit = "재택과 출근을 병행하는"
            elif commute_km >= 1.0 and commute_mode > 0:
                comm_bit = f"{mode_ko} {commute_km:.0f}km 통근의"
            else:
                comm_bit = f"{prov_only} 생활권의"
            if wf_idx == 0:
                chosen = f"{comm_bit} {josa(sector_job, '으로/로')} {josa(sk0, '와/과')} {josa(sk1, '을/를')} 살려 {goal_obj} 꾀한다."
            else:
                chosen = f"{comm_bit} {sector_job}이며 {josa(sk0, '와/과')} {sk1} 역량으로 {goal_obj} 바라본다."
        elif wf_idx == 1:
            sector_field_job = _format_sector_job(sector, job_title, with_field=True)
            chosen = f"{josa(sector_field_job, '으로서/로서')} {josa(sk0, '을/를')} 다지며 {goal_obj} 목표로 삼는다."
        else:
            chosen = f"{josa(sector_job, '으로/로')} 일하며 {josa(sk0, '을/를')} 발휘해 {goal_obj} 노린다."
        professional_persona = _fit_end(chosen, 95)
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"{josa(sector_job, '으로/로')} {josa(sk0, '을/를')} 살려 {goal_obj} 목표로 한다.", polite),
                _end(f"{sector_job}이며 {goal_obj} 목표로 삼는다.", polite),
            ], 95)
    elif life_stage_id == 4:
        professional_persona = _fit_end(
            f"{place}에서 공부하는 {age}세 학생으로 {josa(sk0, '와/과')} {josa(sk1, '을/를')} 익혀 {goal_obj} 목표로 삼는다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"학업에 힘쓰는 {age}세 학생이며 {josa(sk0, '을/를')} 갈고닦아 {goal_obj} 꿈꾼다.", polite),
                _end(f"{age}세 학생으로 {josa(sk0, '을/를')} 익히며 {goal_obj} 목표로 한다.", polite),
            ], 95)
    elif life_stage_id == 8:
        professional_persona = _fit_end(
            f"{place}에서 새 일자리를 찾는 {age}세 구직자로 {josa(sk0, '와/과')} {josa(sk1, '을/를')} 다져 {goal_obj} 노린다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"{age}세 구직 활동 속에 {josa(sk0, '을/를')} 보완하며 {goal_obj} 향해 나아간다.", polite),
                _end(f"{age}세 구직자로 {josa(sk0, '을/를')} 다지며 {goal_obj} 목표로 한다.", polite),
            ], 95)
    elif life_stage_id == 9:
        professional_persona = _fit_end(
            f"{place} {hh_size}인 가구 살림을 맡아 {josa(sk0, '와/과')} {josa(sk1, '을/를')} 꾸리며 {goal_obj} 살핀다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"{age}세 가사 전담으로 {josa(sk0, '을/를')} 챙기며 {goal_obj} 지향한다.", polite),
                _end(f"{hh_size}인 가구 생활을 꾸리며 {goal_obj} 챙긴다.", polite),
            ], 95)
    elif life_stage_id == 10:
        professional_persona = _fit_end(
            f"{place}에서 은퇴 뒤 {age}세 일상을 꾸리며 {josa(sk0, '와/과')} {josa(sk1, '을/를')} 이어가 {goal_obj} 챙긴다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"현업에서 물러난 {age}세 이웃으로 {josa(sk0, '으로/로')} 하루를 채우며 {goal_obj} 가꾼다.", polite),
                _end(f"{age}세 은퇴 일과 속에 {josa(sk0, '으로/로')} {goal_obj} 챙긴다.", polite),
            ], 95)
    else:
        professional_persona = _fit_end(
            f"{place}에서 재충전과 {josa(sk0, '을/를')} 챙기며 {goal_obj} 목표로 삼는다.", 95
        )
        if professional_persona is None:
            professional_persona = _pick_first_fit([
                _end(f"{age}세 일상 정비 속에 {josa(sk0, '을/를')} 익히며 {goal_obj} 향해 나아간다.", polite),
                _end(f"일상을 정비하며 {goal_obj} 목표로 삼는다.", polite),
            ], 95)

    # ------------------------------------------------------------------
    # Facet 3: daily_civic_persona (<= 95 chars)
    # ------------------------------------------------------------------
    if age < 19:
        if age <= 6:
            daily_civic_persona = _fit_end(
                f"{place} {flavor} 놀이터와 가족 일과 속에 그림책과 놀이로 하루를 보낸다.", 95
            )
            if daily_civic_persona is None:
                daily_civic_persona = _pick_first_fit([
                    _end("가족과 함께 동네 산책을 즐기며 밝게 하루를 보낸다.", polite),
                ], 95)
        else:
            media_minor = (
                "디지털 학습 도구와 짧은 영상을 챙긴다."
                if digital_ai_2025 >= 0.50
                else ("짧은 영상과 친구 이야기로 소식을 나눈다." if shortform_2025 >= 0.50 else "책과 학교 소식으로 하루를 채운다.")
            )
            rhythm_minor = (
                "학교 친구들과 어울리며"
                if social_trust >= 5.0 and loneliness_prob < 0.35
                else "가까운 친구와 차분히 지내며"
            )
            daily_civic_persona = _fit_end(
                f"용돈과 학업 일정을 알뜰히 챙기고 {rhythm_minor} {media_minor}", 95
            )
            if daily_civic_persona is None:
                daily_civic_persona = _pick_first_fit([
                    _end(f"{rhythm_minor} 동네 안전과 학교생활을 살피고 {media_minor}", polite),
                    _end(f"학교와 가족 일과를 지키며 {media_minor}", polite),
                ], 95)
    else:
        monthly_man = max(60, int(round((annual_wage_k if annual_wage_k > 0 else hh_disp_k) / 120.0)))
        dsr_pct = int(round(dsr_ratio * 100.0))
        if dsr_pct >= 28:
            spend_note = f"상환 {dsr_pct}% 부담에 외식을 줄이고"
        elif dsr_pct >= 10:
            spend_note = f"월 {monthly_man}만원 선에서 상환 {dsr_pct}%를 감안해 소비를 조절하고"
        elif loss_lambda >= 2.40:
            spend_note = f"물가에 민감해 월 {monthly_man}만원 안에서 꼼꼼히 아끼고"
        else:
            spend_note = f"월 {monthly_man}만원 선에서 알뜰히 생활비를 맞추고"

        role_notes = (
            "이웃을 세심히 챙기며",
            "동네 상권과 물가를 살피며",
            "교통과 출퇴근 편의를 살피며",
            "미래 계획을 세우며",
            "어르신과 동네 돌봄에 마음을 보태며",
            "조용히 지역 변화를 살피며",
        )
        civic_note = role_notes[civic_stance_id % 6]
        if loneliness_prob >= 0.45 and daily_rhythm_id % 2 == 1:
            civic_note = "혼자 보내는 시간이 많아 신중히 지내며"

        if digital_ai_2025 >= 0.45:
            media_note = "생성형 AI와 숏폼으로 소식을 챙긴다."
        elif shortform_2025 >= 0.55:
            media_note = "짧은 영상과 동네 소식으로 정보를 얻는다."
        else:
            media_note = "차분히 뉴스와 주변 이야기로 소식을 듣는다."

        c_idx = (h3_hash + daily_rhythm_id) & 3
        if c_idx == 0:
            chosen_civ = f"{spend_note} {civic_note} {media_note}"
        elif c_idx == 1:
            chosen_civ = f"{civic_note} {spend_note} {media_note}"
        elif c_idx == 2:
            chosen_civ = f"{prov_only} 일과 속에 {spend_note} {media_note}"
        else:
            chosen_civ = f"{spend_note} {civic_note} 틈틈이 {media_note}"
        daily_civic_persona = _fit_end(chosen_civ, 95)
        if daily_civic_persona is None:
            daily_civic_persona = _pick_first_fit([
                _end(f"{spend_note} {media_note}", polite),
                _end(f"{civic_note} {media_note}", polite),
            ], 95)

    return {
        "full_name": full_name,
        "persona": persona,
        "professional_persona": professional_persona,
        "daily_civic_persona": daily_civic_persona,
    }


# ---------------------------------------------------------------------------
# Streaming Parquet / DuckDB Reader & CLI (lazy imports only)
# ---------------------------------------------------------------------------

def _load_districts_lookup(data_dir: Path) -> list[str]:
    dict_path = data_dir / "dictionaries.json"
    if not dict_path.is_file():
        return []
    try:
        data = json.loads(dict_path.read_text(encoding="utf-8"))
        dists = data.get("districts", [])
        return [str(d) for d in dists] if isinstance(dists, list) else []
    except Exception:
        return []


def _sql_quote_path(path: Path) -> str:
    return path.as_posix().replace("'", "''")


class _BufferedParquetStream:
    """Slice a PyArrow ParquetFile into exact fixed-size RecordBatch-like Tables."""

    def __init__(self, pf: Any, columns: list[str] | None, read_batch: int) -> None:
        self._it = pf.iter_batches(batch_size=read_batch, columns=columns)
        self._buf: Any = None

    def take(self, n: int) -> Any:
        import pyarrow as pa  # type: ignore

        chunks: list[Any] = []
        have = 0
        if self._buf is not None:
            chunks.append(self._buf)
            have = self._buf.num_rows
            self._buf = None
        while have < n:
            try:
                batch = next(self._it)
            except StopIteration:
                break
            tbl = pa.Table.from_batches([batch])
            chunks.append(tbl)
            have += tbl.num_rows
        if not chunks:
            return None
        combined = pa.concat_tables(chunks) if len(chunks) > 1 else chunks[0]
        if combined.num_rows > n:
            out = combined.slice(0, n)
            self._buf = combined.slice(n)
            return out
        return combined


def iter_rendered_batches(
    data_dir: Path,
    *,
    sido: int | None = None,
    sigungu: int | None = None,
    age_min: int | None = None,
    age_max: int | None = None,
    limit: int | None = None,
    batch_size: int = 50_000,
) -> Iterator[list[dict[str, Any]]]:
    """Stream joined KO-Personas rows in bounded batches and yield rendered dicts."""
    if limit is not None and int(limit) < 0:
        raise ValueError(f"limit must be >= 0, got {limit}")
    bs = int(batch_size)
    if bs < 1:
        raise ValueError(f"batch_size must be >= 1, got {batch_size}")
    if limit is not None and int(limit) == 0:
        return

    data_dir = Path(data_dir)
    districts = _load_districts_lookup(data_dir)
    has_swm = (data_dir / "ext_behavioral_swm.parquet").is_file()
    has_plan = (data_dir / "ext_narrative_plan.parquet").is_file()

    where_clauses: list[str] = []
    if sido is not None:
        where_clauses.append(f"c.sido_id = {int(sido)}")
    if sigungu is not None:
        where_clauses.append(f"c.sigungu_id = {int(sigungu)}")
    if age_min is not None:
        where_clauses.append(f"c.age >= {int(age_min)}")
    if age_max is not None:
        where_clauses.append(f"c.age <= {int(age_max)}")
    where_sql = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
    limit_sql = f"LIMIT {int(limit)}" if (limit is not None and int(limit) > 0) else ""

    swm_select = (
        ", b.loss_aversion_lambda, b.housing_type_id, b.dsr_ratio, b.hobby_mask_clean, "
        "b.career_goal_id, b.skill_mask, b.civic_role_id, b.digital_ai_2025, b.shortform_2025"
        if has_swm else ""
    )
    swm_join = (
        f"JOIN read_parquet('{_sql_quote_path(data_dir / 'ext_behavioral_swm.parquet')}') b USING(agent_id)"
        if has_swm else ""
    )
    plan_select = (
        ", n.narrative_seed, n.voice_style_id, n.life_stage_id, n.work_frame_id, "
        "n.daily_rhythm_id, n.civic_stance_id, n.hobby_primary_id, n.hobby_secondary_id, n.local_flavor_id"
        if has_plan else ""
    )
    plan_join = (
        f"JOIN read_parquet('{_sql_quote_path(data_dir / 'ext_narrative_plan.parquet')}') n USING(agent_id)"
        if has_plan else ""
    )

    try:
        import duckdb  # type: ignore

        con = duckdb.connect()
        try:
            q = f"""
                SELECT c.agent_id, c.sido_id, c.sigungu_id, c.sex, c.age, c.birth_year,
                       c.marital_id, c.edu_id, c.lfp_status, c.ksco7_id, c.ksic_id,
                       c.surname_id, c.given_name_id,
                       s.hh_size, s.commute_km, s.commute_mode,
                       e.annual_wage_krw_k, e.hh_disposable_krw_k, e.housing_tenure, e.wfh_eligible,
                       p.b5_O, p.b5_C, p.b5_E, p.b5_A, p.b5_N, p.loneliness_prob, p.social_trust, p.hobby_mask
                       {swm_select}
                       {plan_select}
                FROM read_parquet('{_sql_quote_path(data_dir / 'core_demographics.parquet')}') c
                JOIN read_parquet('{_sql_quote_path(data_dir / 'spatial_kinship_od.parquet')}') s USING(agent_id)
                JOIN read_parquet('{_sql_quote_path(data_dir / 'economy_finance.parquet')}') e USING(agent_id)
                JOIN read_parquet('{_sql_quote_path(data_dir / 'psyche_behavior.parquet')}') p USING(agent_id)
                {swm_join}
                {plan_join}
                {where_sql}
                ORDER BY c.agent_id
                {limit_sql}
            """
            rel = con.sql(q)
            reader = rel.to_arrow_reader(batch_size=bs) if hasattr(rel, "to_arrow_reader") else rel.fetch_record_batch(bs)
            while True:
                try:
                    batch = reader.read_next_batch()
                except StopIteration:
                    break
                rows_out: list[dict[str, Any]] = []
                for rec in batch.to_pylist():
                    sg_idx = int(rec.get("sigungu_id", 0))
                    if 0 <= sg_idx < len(districts):
                        rec["sigungu_name"] = districts[sg_idx]
                    rendered = render_persona_prose(rec)
                    rows_out.append({
                        "agent_id": int(rec["agent_id"]),
                        "sido_id": int(rec["sido_id"]),
                        "age": int(rec["age"]),
                        "full_name": rendered["full_name"],
                        "persona": rendered["persona"],
                        "professional_persona": rendered["professional_persona"],
                        "daily_civic_persona": rendered["daily_civic_persona"],
                    })
                if rows_out:
                    yield rows_out
        finally:
            con.close()
        return
    except ImportError:
        pass

    # PyArrow-only positional streaming fallback (all modules aligned on agent_id 0..N-1)
    import pyarrow.parquet as pq  # type: ignore

    opened: list[Any] = []
    try:
        f_core = pq.ParquetFile(data_dir / "core_demographics.parquet")
        opened.append(f_core)
        f_sp = pq.ParquetFile(data_dir / "spatial_kinship_od.parquet")
        opened.append(f_sp)
        f_ec = pq.ParquetFile(data_dir / "economy_finance.parquet")
        opened.append(f_ec)
        f_ps = pq.ParquetFile(data_dir / "psyche_behavior.parquet")
        opened.append(f_ps)
        f_swm = pq.ParquetFile(data_dir / "ext_behavioral_swm.parquet") if has_swm else None
        if f_swm is not None:
            opened.append(f_swm)
        f_plan = pq.ParquetFile(data_dir / "ext_narrative_plan.parquet") if has_plan else None
        if f_plan is not None:
            opened.append(f_plan)

        total_rows = f_core.metadata.num_rows
        for name, pf in (
            ("spatial_kinship_od.parquet", f_sp),
            ("economy_finance.parquet", f_ec),
            ("psyche_behavior.parquet", f_ps),
            ("ext_behavioral_swm.parquet", f_swm),
            ("ext_narrative_plan.parquet", f_plan),
        ):
            if pf is not None and pf.metadata.num_rows != total_rows:
                raise ValueError(f"{name}: row count mismatch ({pf.metadata.num_rows} != {total_rows})")

        s_core = _BufferedParquetStream(f_core, None, bs)
        s_sp = _BufferedParquetStream(f_sp, ["agent_id", "hh_size", "commute_km", "commute_mode"], bs)
        s_ec = _BufferedParquetStream(f_ec, ["agent_id", "annual_wage_krw_k", "hh_disposable_krw_k", "housing_tenure", "wfh_eligible"], bs)
        s_ps = _BufferedParquetStream(f_ps, ["agent_id", "b5_O", "b5_C", "b5_E", "b5_A", "b5_N", "loneliness_prob", "social_trust", "hobby_mask"], bs)
        s_swm = _BufferedParquetStream(f_swm, None, bs) if f_swm is not None else None
        s_plan = _BufferedParquetStream(f_plan, None, bs) if f_plan is not None else None

        emitted = 0
        while True:
            tc = s_core.take(bs)
            if tc is None or tc.num_rows == 0:
                break
            n_take = tc.num_rows
            tsp = s_sp.take(n_take)
            tec = s_ec.take(n_take)
            tps = s_ps.take(n_take)
            tswm = s_swm.take(n_take) if s_swm is not None else None
            tplan = s_plan.take(n_take) if s_plan is not None else None

            if tsp is None or tec is None or tps is None or tsp.num_rows != n_take or tec.num_rows != n_take or tps.num_rows != n_take:
                raise ValueError("aligned Parquet stream ended prematurely")
            if tswm is not None and tswm.num_rows != n_take:
                raise ValueError("ext_behavioral_swm.parquet stream ended prematurely")
            if tplan is not None and tplan.num_rows != n_take:
                raise ValueError("ext_narrative_plan.parquet stream ended prematurely")

            c_ids = tc.column("agent_id").to_pylist()
            for mod_name, tbl in (
                ("spatial_kinship_od.parquet", tsp),
                ("economy_finance.parquet", tec),
                ("psyche_behavior.parquet", tps),
                ("ext_behavioral_swm.parquet", tswm),
                ("ext_narrative_plan.parquet", tplan),
            ):
                if tbl is not None and tbl.column("agent_id").to_pylist() != c_ids:
                    raise ValueError(f"{mod_name}: agent_id alignment mismatch in PyArrow fallback")

            rows_c = tc.to_pylist()
            rows_sp = tsp.to_pylist()
            rows_ec = tec.to_pylist()
            rows_ps = tps.to_pylist()
            rows_swm = tswm.to_pylist() if tswm is not None else None
            rows_plan = tplan.to_pylist() if tplan is not None else None

            rows_out = []
            for idx, rec in enumerate(rows_c):
                if sido is not None and int(rec["sido_id"]) != int(sido):
                    continue
                if sigungu is not None and int(rec["sigungu_id"]) != int(sigungu):
                    continue
                if age_min is not None and int(rec["age"]) < int(age_min):
                    continue
                if age_max is not None and int(rec["age"]) > int(age_max):
                    continue
                merged = dict(rec)
                merged.update(rows_sp[idx])
                merged.update(rows_ec[idx])
                merged.update(rows_ps[idx])
                if rows_swm is not None:
                    merged.update(rows_swm[idx])
                if rows_plan is not None:
                    merged.update(rows_plan[idx])
                sg_idx = int(merged.get("sigungu_id", 0))
                if 0 <= sg_idx < len(districts):
                    merged["sigungu_name"] = districts[sg_idx]
                rendered = render_persona_prose(merged)
                rows_out.append({
                    "agent_id": int(merged["agent_id"]),
                    "sido_id": int(merged["sido_id"]),
                    "age": int(merged["age"]),
                    "full_name": rendered["full_name"],
                    "persona": rendered["persona"],
                    "professional_persona": rendered["professional_persona"],
                    "daily_civic_persona": rendered["daily_civic_persona"],
                })
                emitted += 1
                if limit is not None and emitted >= int(limit):
                    break
            if rows_out:
                yield rows_out
            if limit is not None and emitted >= int(limit):
                break
    finally:
        for pf in opened:
            try:
                pf.close()
            except Exception:
                pass


def run_cli(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Stream Nemotron-style Korean prose from KO-Personas Parquet modules.")
    ap.add_argument("--dir", required=True, help="Directory containing KO-Personas Parquet modules")
    ap.add_argument("--sido", type=int, default=None, help="Filter by sido_id (0..16)")
    ap.add_argument("--sigungu", type=int, default=None, help="Filter by sigungu_id")
    ap.add_argument("--age-min", type=int, default=None, help="Minimum age inclusive")
    ap.add_argument("--age-max", type=int, default=None, help="Maximum age inclusive")
    ap.add_argument("--limit", type=int, default=None, help="Maximum rows to render (>= 0)")
    ap.add_argument("--out", default=None, help="Output file path (required for --format parquet; stdout if omitted for jsonl)")
    ap.add_argument("--format", choices=["jsonl", "parquet"], default="jsonl", help="Output format")
    ap.add_argument("--batch-size", type=int, default=50_000, help="Streaming batch size (>= 1)")
    args = ap.parse_args(argv)

    data_dir = Path(args.dir)
    if not data_dir.is_dir():
        raise FileNotFoundError(f"dataset dir not found: {data_dir}")
    if args.sido is not None and not (0 <= args.sido <= 16):
        raise ValueError(f"--sido must be 0..16, got {args.sido}")
    if args.limit is not None and args.limit < 0:
        raise ValueError(f"--limit must be >= 0, got {args.limit}")
    if args.batch_size < 1:
        raise ValueError(f"--batch-size must be >= 1, got {args.batch_size}")

    total_written = 0
    if args.format == "jsonl":
        out_fh = open(args.out, "w", encoding="utf-8") if args.out else sys.stdout
        try:
            for batch in iter_rendered_batches(
                data_dir,
                sido=args.sido,
                sigungu=args.sigungu,
                age_min=args.age_min,
                age_max=args.age_max,
                limit=args.limit,
                batch_size=args.batch_size,
            ):
                for row in batch:
                    out_fh.write(json.dumps(row, ensure_ascii=False) + "\n")
                    total_written += 1
        finally:
            if args.out:
                out_fh.close()
        if args.out:
            print(json.dumps({"ok": True, "format": "jsonl", "rows": total_written, "out": str(args.out)}))
        return 0

    if not args.out:
        raise ValueError("--out is required when --format parquet")

    import pyarrow as pa  # type: ignore
    import pyarrow.parquet as pq  # type: ignore

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    schema = pa.schema([
        ("agent_id", pa.uint32()),
        ("sido_id", pa.uint8()),
        ("age", pa.uint8()),
        ("full_name", pa.string()),
        ("persona", pa.string()),
        ("professional_persona", pa.string()),
        ("daily_civic_persona", pa.string()),
    ])
    writer = pq.ParquetWriter(out_path, schema, compression="zstd", compression_level=3)
    try:
        for batch in iter_rendered_batches(
            data_dir,
            sido=args.sido,
            sigungu=args.sigungu,
            age_min=args.age_min,
            age_max=args.age_max,
            limit=args.limit,
            batch_size=args.batch_size,
        ):
            tbl = pa.table(
                {
                    "agent_id": pa.array([r["agent_id"] for r in batch], type=pa.uint32()),
                    "sido_id": pa.array([r["sido_id"] for r in batch], type=pa.uint8()),
                    "age": pa.array([r["age"] for r in batch], type=pa.uint8()),
                    "full_name": pa.array([r["full_name"] for r in batch], type=pa.string()),
                    "persona": pa.array([r["persona"] for r in batch], type=pa.string()),
                    "professional_persona": pa.array([r["professional_persona"] for r in batch], type=pa.string()),
                    "daily_civic_persona": pa.array([r["daily_civic_persona"] for r in batch], type=pa.string()),
                },
                schema=schema,
            )
            writer.write_table(tbl)
            total_written += len(batch)
    finally:
        writer.close()

    print(json.dumps({"ok": True, "format": "parquet", "rows": total_written, "out": str(out_path)}))
    return 0


if __name__ == "__main__":
    raise SystemExit(run_cli())
