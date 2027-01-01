"""Derive bilingual facts from six Korean Public Data Portal registers."""
from datetime import date

FIELDS = {
    '15012894': ('market', 'MRKT_NM'),
    '15017323': ('museum', 'FCLTY_NM'),
    '15013109': ('library', 'LBRRY_NM'),
    '15012890': ('park', 'PARK_NM'),
    '15013111': ('forest', 'RCRFRST_NM'),
    '15021141': ('attraction', 'TRRSRT_NM'),
}

PARKS = {
    '수변공원': 'waterfront park', '문화공원': 'cultural park', '근린공원': 'neighborhood park',
    '역사공원': 'historical park', '체육공원': 'sports park', '소공원': 'pocket park',
}


def reference(source, row):
    if source == '15012894':
        return f"{row['REFERENCE_DATE']} {row['RDNMADR']}"
    if source == '15012890':
        return row['MANAGE_NO']
    name = ' '.join(row[FIELDS[source][1]].split())
    return f"{row['INSTT_CODE']}:{row['REFERENCE_DATE']}:{name}"


def market(r, year):
    opened = int(r['ESTBL_YEAR'])
    cycle = r['MRKT_ESTBL_CYCLE']
    if not 1800 <= opened <= year:
        return
    if cycle == '매일':
        ko = '장날은 매일로 기록돼요.'
        en = 'The register lists a daily market.'
    elif cycle in {'1일+6일', '2일+7일', '3일+8일', '4일+9일', '5일+10일'}:
        a, b = [int(d[:-1]) % 10 for d in cycle.split('+')]
        ko = f'날짜 끝자리가 {a} 또는 {b}인 날에 장이 서는 것으로 기록돼요.'
        en = f'The recorded market days end in {a} or {b}.'
    else:
        return
    return (f'개설 연도는 {opened}년이에요. {ko}',
            f'The recorded opening year is {opened}. {en}',
            [str(opened), cycle, r['MRKT_TYPE']])


def museum(r, year):
    kind = r['FCLTY_TYPE']
    if kind not in ('국립', '공립'):
        return
    public = 'national' if kind == '국립' else 'public'
    adult, child = int(r['ADULT_CHRGE']), int(r['CHILD_CHRGE'])
    if not 0 <= child <= adult <= 50000:
        return
    if adult:
        ko = f'어른 관람료는 {adult:,}원, 어린이 관람료는 {child:,}원으로'
        en = f'fees of {adult:,} won for adults and {child:,} won for children'
    else:
        ko = '어른과 어린이 관람료가 모두 무료로'
        en = 'free admission for adults and children'
    return (f'{year}년 자료에서 {kind} 시설로 분류돼요. {ko} 기록돼요.',
            f'The {year} register lists this as a {public} institution with {en}.',
            [kind, r['RDNMADR'] or r['LNMADR'], adult, child])


def library(r, year):
    books, seats = int(r['BOOK_CO']), int(r['SEAT_CO'])
    if r['LBRRY_SE'] != '공공도서관' or not (1000 < books < 3000000 and 5 <= seats < 5000):
        return
    return (f'{year}년 자료에 따르면 도서 {books:,}권과 열람 좌석 {seats:,}석을 갖췄어요.',
            f'The {year} register records {books:,} books and {seats:,} reading seats.',
            [books, seats])


def park(r, year):
    kind = r['PARK_SE']
    area = float(r['PARK_AR'])
    notice = date.fromisoformat(r['APPN_NTFC_DATE']).year
    if not (1900 <= notice <= year and 100 <= area <= 5000000 and kind in PARKS):
        return
    size = f'{area:,}'.removesuffix('.0')
    return (f'면적이 {size}㎡인 {kind}이에요. 공원 지정 고시 연도는 {notice}년이에요.',
            f'This {PARKS[kind]} covers {size} square meters. The designation notice dates to {notice}.',
            [area, kind, str(notice)])


def forest(r, year):
    kind = r['RCRFRST_TYPE']
    if kind not in ('국유림', '공유림') or r['STAYNG_POSBL_YN'] != 'Y':
        return
    en = 'national forest' if kind == '국유림' else 'locally owned public forest'
    capacity = int(r['ACEPTNC_CO'] or 0)
    if 5 <= capacity <= 10000:
        return (f'{year}년 자료에 따르면 숙박이 가능한 {kind}이에요. 기록된 수용 인원은 {capacity:,}명이에요.',
                f'The {year} register lists a {en} with overnight accommodation and a visitor capacity of {capacity:,}.',
                [kind, r['RDNMADR'], 'Y', capacity])
    return (f'{year}년 자료에서 숙박이 가능한 {kind}으로 분류돼요.',
            f'The {year} register lists a {en} with overnight accommodation.',
            [kind, r['RDNMADR'], 'Y'])


def attraction(r, year):
    spaces = int(r['PRKPLCE_CO'])
    if not 5 <= spaces <= 10000 or r['TRRSRT_SE'] not in ('관광지', '관광단지'):
        return
    return (f'{year}년 관광지 자료에 주차 공간이 {spaces:,}면으로 기록돼요.',
            f'The {year} tourism register lists {spaces:,} parking spaces here.',
            [r['TRRSRT_SE'], r['RDNMADR'] or r['LNMADR'], spaces])


RENDER = dict(park=park, library=library, museum=museum, market=market, forest=forest, attraction=attraction)
