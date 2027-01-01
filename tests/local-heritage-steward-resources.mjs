import assert from 'node:assert/strict';
import { createCampaign, evaluateCampaign } from '../public/journey/local-heritage/steward-campaign.js';
import { autoAllocate, evaluateAllocation, migrateAllocation } from '../public/journey/local-heritage/steward-resources.js';

const campaign = createCampaign(['seoul-bukchon', 'suwon-hwaseong'], '가을', '보행', 500);
const automatic = autoAllocate(campaign);
assert.equal(automatic.missing.length, 0);
assert.equal(automatic.feasible, true);
assert.equal(automatic.people, 10);
const result = evaluateCampaign({ ...campaign, allocation: automatic.plan });
assert.equal(result.resources.feasible, true);
const broken = migrateAllocation({ 기록관: { sites: ['unknown'], people: 99 } }, campaign.selected);
const failed = evaluateAllocation(broken, campaign);
assert.equal(failed.feasible, false);
assert.ok(failed.reasons.length > 0);
console.log('local heritage resources: ok');
