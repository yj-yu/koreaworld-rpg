# West coast island journeys

Nine game links join eight more island destinations to the existing phone journal.
Deokjeokdo has two departure ports. Uido requires a change at Dochodo when
travelling from Mokpo. The journal uses the same route graph for deliveries,
suggestions, departure boards, return windows and recovery.

## Source checks

- [MOF Badanavi routes](https://www.data.go.kr/data/15134237/fileData.do), 2026-06-07, gives the route spellings. Coordinates can be rounded, missing or represent a partial leg.
- [KOMSA passenger vessels](https://www.data.go.kr/data/15042771/fileData.do), 2026-05-26, provides the vessel types for the matched route names. The express route name identifies the corridor. Vehicle carriage is never guaranteed.
- [MOF historical ports of call](https://www.data.go.kr/data/15147764/fileData.do), 2021-11-30, lists Hanagwol and Sangnagwol on the same route. The game uses the southern island. Only one Uido meeting point is used.
- [MOF local fishing ports](https://www.data.go.kr/data/15147449/fileData.do) helped locate Gudo and Janggo. [MOF small ports](https://www.data.go.kr/data/15148635/fileData.do) supplied candidates for Songi, Hanagwol and Uido. In the small port snapshot the column labelled latitude contains the longitude and vice versa.
- [National bus stops](https://www.data.go.kr/data/15067528/fileData.do) near the Incheon, Bangameori, Sammok and Daecheon terminals and Sinjindo village provide road references. For the other meeting points use the vicinity of the named MOF route waypoints.

The public downloads allow unrestricted reuse. These sources support historical
connections only. All anchors are approximate game meeting points on dry road
vertices, never berth coordinates. Roads are from OpenStreetMap via Overture
(ODbL), land cover from ESA WorldCover 2021 (CC BY 4.0), see LICENSE-DATA.
The game uses illustrative travel times and intervals, without drawing straight
paths over land. The physical harbour counters use their own game clock.

Run the following with the two original downloads outside the repository.

```
python scripts/audit-island-routes.py MOF.zip KOMSA.csv --tiles public/korea
node tests/island-journey.mjs
node tests/island-connections.mjs
node tests/islands-return-window.mjs
node tests/islands-return-ui.mjs
```

Each new link is tested in both directions, including boarding, disembarkation
and recording the visit. The journal keeps six cards at a time, with the search
field mounted while paging or composing Korean text. Search still considers
the full set of islands and their connecting ports.
