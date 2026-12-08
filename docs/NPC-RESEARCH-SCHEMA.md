# SeoulSim — Data, Manifest & Telemetry Schema Specification
# 서울심(SeoulSim) — 데이터·매니페스트·텔레메트리 스키마 명세

Schema specifications for `public/data/npc/seoul-citizens.json`, `public/data/npc/manifest.json`, and JSONL simulation traces emitted by `scripts/run-npc-sim.mjs`.

---

## 1. `seoul-citizens.json` (`seoulsim.npc.v1`)

Compact JSON cohort file (`< 180 KB` raw; committed file is `176,481 B` / `172.3 KiB` for `125` citizens across all 25 Seoul autonomous districts).

### Top-Level Envelope
| Field | Type | Description |
|---|---|---|
| `schemaVersion` | `string` | `"seoulsim.npc.v1"` |
| `npkSchemaColumns` | `string[]` | Complete ordered list of 24 keys (`uuid` + 23 Nemotron-Personas-Korea core attributes) |
| `provenance` | `string` | `"hf-nemotron-personas-korea"` or `"offline-schema-seed"` |
| `seed` | `number` | Deterministic sampling & spatial grounding PRNG seed (e.g. `2026`) |
| `perDistrict` | `number` | Citizens per Seoul autonomous district (`5` → `125` total) |
| `count` | `number` | Total number of citizens (`125`) |
| `citizens` | `CitizenRecord[]` | Array of spatially grounded NPK citizen records |

### `CitizenRecord` — 23-Column `nvidia/Nemotron-Personas-Korea` Schema + Seoul Spatial Anchors

| # | Field | Type | Origin / Description |
|---:|---|---|---|
| 0 | `uuid` | `string` | Verbatim NPK record UUID (or deterministic SHA-256 hex in `offline-schema-seed`) |
| 1 | `persona` | `string` | Compact Korean persona overview (≤ 40 chars) |
| 2 | `professional_persona` | `string` | Work / career identity summary |
| 3 | `sports_persona` | `string` | Sports / physical activity preference |
| 4 | `arts_persona` | `string` | Arts / cultural taste |
| 5 | `travel_persona` | `string` | Travel habits |
| 6 | `culinary_persona` | `string` | Food & dining preferences |
| 7 | `family_persona` | `string` | Family dynamics |
| 8 | `cultural_background` | `string` | Korean regional / cultural background |
| 9 | `skills_and_expertise` | `string` | Practical skills & expertise |
| 10 | `hobbies_and_interests` | `string` | Hobbies & leisure interests |
| 11 | `career_goals_and_ambitions` | `string` | Career / life goals |
| 12 | `sex` | `"남자" \| "여자"` | Biological sex (KOSIS Korean labels) |
| 13 | `age` | `integer` | Age in years (`19..97` observed in Seoul cohort) |
| 14 | `marital_status` | `string` | `미혼`, `배우자있음`, `사별`, `이혼` |
| 15 | `military_status` | `string` | `비현역`, `현역` (audited against `sex`, `age`, `occupation`) |
| 16 | `family_type` | `string` | `1인가구`, `배우자와 거주`, `배우자·자녀와 거주`, `자녀와 거주 (한부모)`, `기타3세대`, etc. |
| 17 | `housing_type` | `string` | `아파트`, `다세대주택`, `단독주택`, `연립주택`, `오피스텔`, `원룸`, etc. |
| 18 | `education_level` | `string` | `무학`, `초등학교`, `중학교`, `고등학교`, `2~3년제 전문대학`, `4년제 대학교`, `대학원` |
| 19 | `bachelors_field` | `string` | `해당없음` or Korean major category (`보건·복지`, `정보통신기술`, `경영·행정·법`, `공학·제조·건설`, `교육`, `예술·인문`, `자연과학·수학`, `사회과학·언론`, `서비스`, `농림어업·수의학`) |
| 20 | `occupation` | `string` | Korean KSCO occupation label (or `무직`) |
| 21 | `district` | `string` | `"서울-<자치구>"` (e.g. `"서울-종로구"` .. `"서울-강동구"`) |
| 22 | `province` | `string` | `"서울"` |
| 23 | `country` | `string` | `"대한민국"` |
| + | `displayName` | `string` | Korean display name extracted from `persona` (or deterministic fallback) |
| + | `districtShort` | `string` | Normalized autonomous district name (`종로구` .. `강동구`) |
| + | `anchors` | `SpatialAnchors` | Real Seoul WGS84 `{ home, work, leisure, shelter }` coordinates & labels |

#### `SpatialAnchors`
```json
{
  "home":    { "lat": 37.582031, "lon": 126.985333, "label": "종로구 가회동" },
  "work":    { "lat": 37.586634, "lon": 127.00161,  "label": "종로구 혜화동 근무지" },
  "leisure": { "lat": 37.5759,   "lon": 126.9769,   "label": "광화문 · 경복궁" },
  "shelter": { "lat": 37.5716,   "lon": 126.9766,   "label": "광화문역", "stationId": "gwanghwamun" }
}
```
- **`home`** is strictly polygon-verified via `detectSeoulDistrict(lat, lon).name === districtShort` using `public/data/seoul-district-boundaries.json` (SGIS / KOGL Type 1).
- **`shelter`** snaps to the nearest real station in `public/data/subway-stations.json`.
- **`leisure`** grounds to `public/data/seoul-parks.json` or district landmarks in `public/data/world-static.json`.

---

## 2. `manifest.json` (`seoulsim.npc.manifest.v1`)

Records cryptographic integrity, exact provenance, and full `arXiv:2606.12433v1` audit reports before (`rawInputAudit`) and after (`auditedCohortAudit`) filtering:

```json
{
  "schemaVersion": "seoulsim.npc.manifest.v1",
  "generatedBy": "scripts/import-nemotron-personas.mjs",
  "seed": 2026,
  "perDistrict": 5,
  "auditFilterEnabled": true,
  "provenance": {
    "sourceType": "hf-nemotron-personas-korea",
    "dataset": "nvidia/Nemotron-Personas-Korea",
    "license": "CC-BY-4.0",
    "hfRevision": "ada0f5b53a38bb5a30cce09358adde883c1ab63a",
    "inputRowCount": 600
  },
  "files": {
    "citizens": {
      "path": "public/data/npc/seoul-citizens.json",
      "bytes": 176481,
      "sha256": "6731170df10bb52a039d488ce152f25ba1e812afdf24795e425ef2c594be27f3",
      "citizenCount": 125
    }
  },
  "jointAudit": {
    "methodology": "arXiv:2606.12433v1 (...)",
    "rawInputAudit": { "passed": false, "totalRecords": 600, "failedRecordCount": 6, "violationRate": 0.01 },
    "auditedCohortAudit": { "passed": true, "totalRecords": 125, "failedRecordCount": 0 }
  }
}
```

---

## 3. JSONL Simulation Telemetry Schema (`seoulsim.trace.v1`)

Emitted by `scripts/run-npc-sim.mjs --out <file.jsonl>`. Every line is a self-contained JSON object with a `type` discriminator:

### 3.1 `type: "tick"` (Agent Spatio-Temporal State)
```json
{
  "type": "tick",
  "step": 20,
  "simMin": 600,
  "todHour": 10,
  "weather": "heavy_rain",
  "uuid": "032aaa2b5ddd4bb89431d3e7fcb480fe",
  "district": "강남구",
  "activity": "rain_shelter",
  "lat": 37.4979,
  "lon": 127.0276,
  "placeLabel": "강남역",
  "shelterSeeking": true,
  "festivalAware": false
}
```
Allowed `activity` values: `home_rest`, `commute_transit`, `work_focus`, `lunch_local`, `park_leisure`, `rain_shelter`, `social_chat`.

### 3.2 `type: "dialogue"` (Korean Utterance & HVR Audit Event)
```json
{
  "type": "dialogue",
  "step": 20,
  "todHour": 10,
  "speakerUuid": "032aaa2b5ddd4bb89431d3e7fcb480fe",
  "listenerUuid": "0620ceb98c66436998493e1b6f4bf6c3",
  "distanceM": 412,
  "expectedRegister": "L3",
  "detectedRegister": "L3",
  "compliant": true,
  "violation": null,
  "tierUsed": "tier0",
  "reply": "어르신, 오늘 강남구에 비가 거세게 내리니 강남역 쪽으로 얼른 피하시길 바랍니다..."
}
```

### 3.3 `type: "diffusion"` (Spatial Information Spread Event)
```json
{
  "type": "diffusion",
  "step": 18,
  "todHour": 9,
  "fromUuid": "032aaa2b5ddd4bb89431d3e7fcb480fe",
  "toUuid": "0620ceb98c66436998493e1b6f4bf6c3",
  "distanceM": 820,
  "event": "강남역 사거리 거리 축제"
}
```

### 3.4 `type: "summary"` (Final Line — Reproducibility & Quantitative Metrics)
Contains `seed`, `district`, `intervention`, `tier`, `hours`, `stepMin`, `agentCount`, `tickCount`, `dialogueCount`, `hvr`, `registerDistribution` (`L0..L3`), `activityDistribution`, `shelterStepCount`, `daytimeAgentSteps`, `shelterShiftRate`, `diffusionSeedCount`, `diffusionReachedCount`, `diffusionReach`, `diffusionEvents`, `uniqueMemories`, `totalMemories`, `totalDistanceKm`, and `determinismHash` (SHA-256 hex of the full trace excluding wall-clock timestamps).

---

## 4. Phase 3 Social Simulation Trace Schema (`seoulsim.social.v1`)

Emitted by both the browser Research Inspector (`⬇ JSONL 내보내기`) and the headless benchmark runner (`node scripts/run-npc-sim.mjs --mode social --topic "..."`). Static schema key tables and templates live in `public/data/npc/templates.json`.

### 4.1 `type: "spawn_shift"` (Regime / Weather Spawn Transition)
```json
{
  "type": "spawn_shift",
  "schemaVersion": "seoulsim.social.v1",
  "fromRegime": "rush",
  "toRegime": "lunch",
  "modeLabel": "점심 동료",
  "weather": "clear",
  "todHour": 12.5,
  "activeCount": 4,
  "total": 4,
  "byZone": { "subway": 0, "commercial": 4, "campus": 0, "park": 0, "residential": 0 },
  "coveredShare": 1,
  "seniorShare": 0.25,
  "officeShare": 1,
  "clusterCount": 1
}
```

### 4.2 `type: "topic_inject"` (Research Intervention Seed)
```json
{
  "type": "topic_inject",
  "uuid": "032aaa2b5ddd4bb89431d3e7fcb480fe",
  "name": "박병도",
  "district": "송파구",
  "topic": "반포대교 무지개분수 야간쇼",
  "place": "강남 테헤란로 오피스"
}
```

### 4.3 `type: "social_encounter"` (Autonomous NPC-to-NPC Dialogue Turn)
```json
{
  "type": "social_encounter",
  "schemaVersion": "seoulsim.social.v1",
  "speakerUuid": "032aaa2b5ddd4bb89431d3e7fcb480fe",
  "listenerUuid": "0620ceb98c66436998493e1b6f4bf6c3",
  "aName": "박병도",
  "bName": "심점옥",
  "expectedRegister": "L3",
  "detectedRegister": "L3",
  "compliant": true,
  "affinity": 0.42,
  "turns": 1,
  "topic": "반포대교 무지개분수 야간쇼",
  "diffused": true,
  "distanceM": 2.26,
  "place": "강남 테헤란로 오피스",
  "weather": "clear",
  "reply": "어르신, 오늘 송파구에 반포대교 무지개분수 야간쇼 이야기가 퍼지고 있습니다. 발걸음 조심하시길 바랍니다."
}
```

### 4.4 `type: "diffusion_hop"` (Probabilistic Spatial Topic Spread)
```json
{
  "type": "diffusion_hop",
  "schemaVersion": "seoulsim.social.v1",
  "fromUuid": "032aaa2b5ddd4bb89431d3e7fcb480fe",
  "toUuid": "0620ceb98c66436998493e1b6f4bf6c3",
  "fromName": "박병도",
  "toName": "심점옥",
  "topic": "반포대교 무지개분수 야간쇼",
  "prob": 0.618,
  "affinity": 0.34,
  "place": "강남 테헤란로 오피스"
}
```

### 4.5 `type: "social_graph_snapshot"` (Exported Graph & Metrics Summary)
Contains `schemaVersion: "seoulsim.social.v1"`, `edges` (array of `{ a, b, aName, bName, affinity, turns, lastHonorific, sharedTopics, lastTs }`), `meanAffinity`, `clusteringProxy`, `encounters`, `diffusionHops`, `activeTopic`, `diffusionReached`, `diffusionTotal`, `diffusionRate`, and `npcToNpcHvr`. In `--mode social`, the final `summary` line additionally records `spawnByZone`, `spawnZoneShares`, `regimeCounts`, `diffusionCurve`, `registerDistribution`, and `determinismHash`.
