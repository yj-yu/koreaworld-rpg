---
name: add-city-rpg
description: Extend ETAVERSE's existing campus engine to a real city or neighborhood, with evidence-based geography and shared travel.
---
# City world workflow
1. Start from yj-yu/world-rpg-template, not a new renderer. Use the documented pinned public engine snapshot in upstream/ once verified; university repositories remain independent. Check source revision, license and existing target repo; preserve its history and local content. Use a separate staging directory for migrations.
2. Create world.json from examples/city-world.json; set unique id matching hub and SCHOOL.id, bilingual name, actual origin and bbox, world type, feature flags. Validate with python3 tools/validate_world.py world.json.
3. Adapt tools/site.json from the world manifest. If an existing compressed OSM source is available, use the optional rpg-core tools/prepare_city.py to stage it without overwriting the current world; see rpg-core/docs/CITY-STAGING.md. The existing fetch_osm.py and build_campus.py generate campus.json with real terrain. For a city without a campus boundary omit campus_way/relation/poly. Do not reuse example campus data, raw tile cache, school quests or mascot.
4. Adapt school.js as compatibility adapter; set actual public-road spawn in local meters (east +x, south +z), city titles, bilingual quests. City modules must not assume university enrollment or campus access. Disable school-specific activities and combat around real schools; use safe exploration, transit, photography, public parks, fictional errands. Feature flags are a contract to implement and test, not currently wired into the engine.
5. Read real-world-reconstruction skill and docs/ASSETS.md. Verify the imported asset inventory before use. Prioritize actual building footprints, height evidence, terrain, road lanes and sidewalks, then permitted imagery, GLB landmarks, materials, lighting and LOD. Do not claim measured accuracy for estimated geometry.
6. Reuse existing KRPG hooks, camera/player, vehicle, clock, weather, minimap, UI, travel, multiplayer where compatible. Keep save keys and rooms namespaced by world id. Use existing hub games.json and passport format; register only after reviewing the live deployment. Shared passport is not a seamless multiplayer world transfer across origins.
7. Verify JS syntax, JSON, boot, mobile, collision, public-road spawn, travel and multiplayer if enabled. Compare actual screenshots at matching public viewpoints. Record measurements and missing evidence in HANDOFF.md. Push validated changes to main without force.
8. Upstream generic improvements to the template, not city-specific buildings. Use gen/sync.py --dry only for compatible campus layouts; do not run it blindly on city repos. Review diff and preserve city adapters. Add contribution instructions for prompts, licensed photos, models and code; review all inputs before execution.

## 필수 복제 우선 검사 / Copy-first gate
작업 전 저장소의 `CLAUDE.md` Copy-First 원칙을 읽는다. 이미 구현된 엔진 및 공용 기능의 원본 SHA, 복제 대상, 지역별 차이와 테스트를 기록한다. 접근 제한이나 구현 누락을 이유로 기존 기능을 새로 작성하지 않고 검증된 호환판과 최소 어댑터를 우선 사용한다.
