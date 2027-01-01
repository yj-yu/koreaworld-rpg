import assert from 'node:assert/strict';
import { createCampaign, evaluateCampaign } from '../public/journey/local-heritage/steward-campaign.js';
import { eventImpact, eventsForSeason, migrateEvents, resolveEvent } from '../public/journey/local-heritage/steward-events.js';

const events = eventsForSeason('여름', 'seoul-bukchon');
assert.equal(events.length, 2);
assert.equal(events[0].resolved, false);
const prepared = resolveEvent(events[0], 'prepare');
assert.equal(prepared.resolved, true);
assert.equal(prepared.days, 0);
assert.equal(eventImpact([prepared]).unresolved, 0);
const restored = migrateEvents([prepared], '여름', 'seoul-bukchon');
assert.equal(restored[0].resolved, true);
const campaign = createCampaign(['seoul-bukchon'], '여름', '보행', 500);
const pending = evaluateCampaign(campaign);
assert.equal(pending.complete, false);
assert.ok(pending.impact.unresolved > 0);
console.log('local heritage seasonal events: ok');
