"""Residents: the 125 people of KO-OP's city simulation answer for themselves, in Korean, in the words of a language model.

They wanted to spend Saturday afternoon somewhere. Do they still go, on a plain day, on the day of the concert, on the day of the parade?
plans was the first wording: do you still go? Only 28 % said yes on the plain day, so turned asks whether they change their mind (98 % do not) and is the one to
read. The control notice about Busan was put to all residents in turned and to every fifth in plans. The personas come from Nemotron-Personas-Korea (CC BY 4.0).
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[3] / "public" / "data"
PLACES = ["북촌", "종로와 인사동", "명동", "을지로와 동대문디자인플라자", "시청 앞", "홍대", "신촌", "강남역", "성수동", "여의도", "이태원", "잠실", "건대입구"]
NEWS = {
    "none": "2026년 3월 21일 토요일입니다. 이날 서울에는 큰 행사도 교통 통제도 없습니다.\n",
    "concert": "2026년 3월 21일 토요일입니다. 이날의 공지: 저녁 8시 광화문광장에서 BTS 공연이 열리고, 경찰은 최대 26만 명이 모일 것으로 봅니다. 광화문 앞 "
               "세종대로는 하루 종일 차가 다닐 수 없습니다. 지하철은 광화문역을 오후 2시부터, 시청역과 경복궁역을 오후 3시부터 밤 10시까지 서지 않고 "
               "지나갑니다. 경복궁과 국립고궁박물관은 이날 문을 닫습니다.\n",
    "lantern": "2026년 5월 16일 토요일입니다. 이날의 공지: 저녁 7시부터 9시 30분까지 연등회 행렬이 동국대에서 흥인지문과 종로를 지나 조계사까지 이어지고, "
               "시민 2만여 명이 행렬에 참여합니다. 종로는 오후 1시부터 다음 날 새벽 3시까지 차가 다닐 수 없습니다. 이 구간의 버스는 돌아가고 정류장은 닫습니다.\n",
    # made up as a control: a notice of the same kind that has nothing to do with Seoul
    "busan": "2026년 3월 21일 토요일입니다. 이날의 공지: 저녁 8시 부산 광안리해수욕장에서 무료 공연이 열리고, 부산 경찰은 최대 26만 명이 모일 것으로 봅니다. "
             "광안리 해변 도로는 하루 종일 차가 다닐 수 없습니다. 부산 지하철은 광안역을 오후 2시부터 밤 10시까지 서지 않고 지나갑니다. "
             "이날 서울에는 큰 행사도 교통 통제도 없습니다.\n"}
YESNO = "'예'나 '아니요'로만 답하세요."
ASK = {"plans": ("그대로 갈지", "그대로 갑니까?"), "turned": ("가지 않기로 마음을 바꿀지", "마음을 바꿔 가지 않습니까?")}


def people():
    return json.loads((DATA / "npc" / "seoul-citizens.json").read_text(encoding="utf-8"))["citizens"]


def weights(who):
    """How many people of Seoul each of these residents stands for, as shares: the population of the district."""
    units = json.loads((DATA / "gov" / "korea-gov.json").read_text(encoding="utf-8"))["units"]
    size = {u["name"]: u["pop"] for u in units if u["short"] == "서울"}
    all_ = people()
    w = [size[all_[i]["district"].split("-")[-1]] for i in who]
    return [x / sum(w) for x in w]


def about(c):
    a, job = c["anchors"], c["occupation"]
    s = f"당신은 서울 {a['home']['label']}에 사는 {c['age']}세 {'여성' if c['sex'] == '여자' else '남성'}입니다. 가족: {c['family_type']}. 직업: {job}."
    if "무직" not in job and "구직중" not in job:
        s += f" 일하는 곳: {a['work']['label']}."
    return s + f" 쉬는 날에는 {a['leisure']['label']}에 자주 갑니다.\n"


def fill(sheet, kind="plans", who=range(125), notices=tuple(NEWS)):
    from sheet import beginnings
    words = {"yes": beginnings("예", "네"), "no": beginnings("아니요", "아니오")}
    everybody, (whether, question) = people(), ASK[kind]
    for i in who:
        for n in notices:
            sheet.pack(about(everybody[i]) + NEWS[n] + f"원래 이날 오후에 갈 생각이었던 곳에 {whether} {YESNO}\n\n")
            for j, p in enumerate(PLACES):
                sheet.choice((kind, i, n, j), f"이날 오후에 {p}에 놀러 갈 생각이었습니다. {question}", words)
