# Local heritage journal

Open the heritage directory from the city journal. Choose the municipal journal and
select a district. Search by registered name, category and period. The era exercise
uses the full district so filtering to one period never determines the answer.
Practice has no effect on stamps, travel, saves or rewards.

## Scope

[National Local Heritage Dataset, 15021147](https://www.data.go.kr/data/15021147/standard.do)
records municipal designations. These are distinct from the national register.
The [portal terms](https://www.data.go.kr/data/15021147/fileData.do) permit unrestricted reuse.
Each item shows its own reporting and designation dates. The snapshot contains
4,130 entries for 156 districts including 1,655 entries in 50 counties. The list
is a selection and does not establish that a designation is still in force.

The importer checks both address prefixes when present against the SGIS polygon
containing the coordinates. It skips ambiguous same-name ties, invalid dates,
pre-2023 reports and rows without a supported jurisdiction. It discards exact
locations, addresses, owner and contact fields. Never publish raw portal responses
or interpret a designation as permission to visit a property.

Only exact single periods in the construction field enter the quiz. Compound,
uncertain and missing periods remain searchable under the unclassified filter.
The designation date never supplies the answer.

## Refresh

Use Python 3.11 or later and the repository Node version from the project root.

```sh
python -B scripts/local-heritage/register.py --check
python -B scripts/local-heritage/test_register.py
node scripts/local-heritage/bake.mjs --check
node tests/local-heritage.mjs
```

The first command uses the live portal. The others are offline. Review changes
to licensing, source fields and coverage before running the two generators
without the check switch. Remove stale packs identified by the generator after
confirming they are absent from the rebuilt index. Check the snapshot diff and
run the offline tests again.

The optional dialog reads a small district index and one content-addressed pack
of at most 24 KiB at a time. The pack groups adjacent names in sorted order.
Only the selected district is rendered, five rows at a time. Changing districts
cancels obsolete requests and closing the dialog releases the active records.
