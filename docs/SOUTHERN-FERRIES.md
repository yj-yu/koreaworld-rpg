# Southern islands and the Mukho crossing

The phone journal adds nine crossings, including two ways to reach Marado
from Jeju. The journey from Wando to Marado can continue overland between
Jeju Port and Unjin, with a further change for Sanisudong. On Ulleungdo,
Sadong and Jeodong are distinct visits. Changing between them by road lets
a player arrive from Mukho and return to Gangneung or Pohang.

| Game departure | Destination |
| --- | --- |
| Gaochi | Saryangdo, Geumpyeong |
| Unjin or Sanisudong | Marado |
| Songgong | Heuksando |
| Singi | Geumodo, Yeocheon |
| Hwaheungpo | Soando |
| Junghwa | Yokjido |
| Tongyeong | Dumido, Bukgu |
| Mukho | Ulleungdo, Sadong |

## Evidence and limits

The [MOF route register](https://www.data.go.kr/data/15134237/fileData.do)
provides the route names. The [KOMSA vessel register](https://www.data.go.kr/data/15042771/fileData.do)
provides vessel categories. The [MOF historical calls](https://www.data.go.kr/data/15147764/fileData.do)
confirm both endpoints on each mapped route. The Unjin connection matches
the Moseulpo south terminal. The game skips intermediate calls such as Gapado.
All times, transfer durations and service intervals are game estimates.
These datasets cannot confirm current departures or vehicle boarding.

Road anchors use OpenStreetMap via Overture (ODbL) and ESA WorldCover
(CC BY 4.0). See LICENSE-DATA.md. A meeting point is on a nearby game road.
Gaochi, Junghwa, Unjin, Sanisudong and Singi have bus connections meeting
the existing 350 m limit for boarding and alighting.

## Reproduction

Keep the portal downloads outside the repository. Supply the original
route ZIP, vessel CSV and historical call CSV in that order.

```sh
python scripts/audit-island-routes.py MOF.zip KOMSA.csv --calls calls.csv --tiles public/korea
node scripts/audit-southern-shores.mjs
node tests/southern-ferries.mjs
node tests/regional-island-hubs.mjs
node tests/islands-return-window.mjs
```

For recovery, flood-fill four adjacent dry cells at a time from each island
meeting point on the 40 m grid. Cover the component with rectangles, splitting
bounds wherever they admit another dry component. Merge rectangles only if
the combined bounds still exclude other shores. The offline audit checks
each dry cell against these bounds and the actual recovery selector. Jeodong
and Sadong can both serve Ulleungdo. These checks do not expand boarding
or visit radii. No terrain tiles are requested by the journal.
