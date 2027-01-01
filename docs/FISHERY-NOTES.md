# 어장 학습 도감 조사 / Fisheries field notes

원자료는 해양수산부 국립해양조사원 [어장정보](https://www.data.go.kr/data/15130109/fileData.do)입니다. 공공누리 제1유형으로 공개된 어장정보의 지역별 분류와 품종 표기를 집계했습니다. [공공누리 제1유형](https://www.kogl.or.kr/info/licenseType1.do)에 따라 출처를 표시합니다. 이 자료를 게임용으로 분류, 요약하고 영어로 옮겼으며 원자료 제공기관의 공식 게임이나 검증을 의미하지 않습니다.

제공 안내에는 조사 기준을 2022년으로 설명하지만 파일의 개정 연도는 2020년부터 2023년까지 섞여 있습니다. 집계는 과거 수록 행 수입니다. 현재 영업, 이용 가능 여부, 생산량, 면허 수나 실제 시설 수를 나타내지 않습니다. 게임의 해안 소품과 도감의 어장은 일대일 대응하지 않습니다. 해당 지역의 같은 어업 종사자가 누구인지, 어디에서 일하는지 알 수 없도록 어장별 좌표나 명칭, 허가번호 또는 주소는 게임 자료에 포함하지 않습니다.

자료 14,858행의 시도명과 시군구명을 대조했습니다. 게임에 같은 지역의 해안 후보가 없는 인천 연수구 두 행은 제외했습니다. 남은 14,856행은 시군구 62곳, 그중 28개 군에 해당합니다. 강원 고성과 경남 고성처럼 이름이 같은 지역을 구분합니다. 안산, 포항, 창원은 시 안의 구가 아닌 시 단위로 묶었습니다. 대상을 단일 명칭으로 기재한 일부 품목만 예시로 표시합니다. 섞어 기르는 경우나 '등' 표기는 임의로 쪼개지 않으며 품목별 행 수 합계가 전체에 미치지 않습니다.

The Korea Hydrographic and Oceanographic Agency, Ministry of Oceans and Fisheries released its [fishing ground survey](https://www.data.go.kr/data/15130109/fileData.do) under [KOGL Type 1](https://www.kogl.or.kr/info/licenseType1.do). District totals, selected examples, explanations and translations are adaptations for this game. The agency has not endorsed them.

The portal describes a 2022 survey. Individual revision years range from 2020 to 2023. All counts refer to historical rows. They cannot establish which operations are active or accessible, the number of farms or licenses, or output. Game props merely open notes about the wider district. No address, coordinates or permit number from the survey appear in the game.

The guide groups 14,856 of the 14,858 records in 62 districts, including 28 counties. Yeonsu in Incheon has two records and no matching game shore district. Both province and district must match. In Ansan, Pohang and Changwon, subdistricts inherit the city summary. A curated set of exact, single-name records supplies examples. Mixed descriptions remain unparsed. These examples cannot sum to complete district totals.

## 이용과 갱신 / Playing and rebuilding

게임 속 해안에서 그물이나 상자처럼 실제로 표시된 작은 소품 곁에 걸어서 다가가세요. 어장 학습 도감이 뜨면 E 키 또는 터치로 엽니다. 퀴즈는 서로 다른 행 수를 가진 두 항목만 비교합니다. 다른 지역과 비교할 때에도 같은 어업 종류의 행 수를 사용합니다. 기록 행 수는 공개 자료의 구성에 영향을 받으므로 지역의 실제 산업 규모 비교에 쓸 수 없습니다.

Walk near a small rendered shore prop and use E or the touch prompt when offered. The questions compare distinct survey row counts. The district comparison uses one shared fishery category and prefers another district in the province with a different count. It does not rank fisheries by commercial scale. The quiz has no reward or save data.

The build reads the DBF attributes in the KHOA archive, checks the pinned table digest and accepts only matching pairs of district and province labels. It groups fishery types, revision years and selected single-name examples. Geometry, permit fields and full locations are excluded. The English wording, comparisons and questions are editorial adaptations. The game fetches a single aggregate only when opening the guide. The attribution link is optional.

~~~sh
python -B scripts/regional-services/fishing_survey.py --download --check
python -B tests/fishing-survey.py
node tests/fishery-notes.mjs
node tests/fishery-sites.mjs
node tests/fishery-notes-ui.mjs
~~~

The first command uses the public portal. The remaining checks are offline. Remove the check flag to regenerate the aggregate after reviewing the release, redistribution terms, years, classes, labels and shore coverage.
