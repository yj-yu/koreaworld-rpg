import assert from 'node:assert/strict';
import { createCampaign, applyCampaignAction, campaignSummary, evaluateCampaign, migrateCampaign } from '../public/journey/local-heritage/steward-campaign.js';

const campaign = createCampaign(['seoul-bukchon', 'suwon-hwaseong'], '여름', '보행', 400);
assert.equal(campaign.selected.length, 2);
assert.equal(campaign.schedule.tasks.length, 8);
assert.equal(campaign.route.accessible, true);
const key = 'seoul-bukchon:여름';
const issue = campaign.cases[key].issues[0].id;
const inspected = applyCampaignAction(campaign, key, 'inspect', issue);
assert.equal(inspected.cases[key].issues[0].discovered, true);
const summary = campaignSummary(inspected);
assert.equal(summary.sites, 2);
assert.ok(summary.distance > 0);
const recovered = migrateCampaign({ ...inspected, future: { marker: true } });
assert.deepEqual(recovered.future, { marker: true });
assert.equal(evaluateCampaign(recovered).sites, 2);
console.log('local heritage stewardship campaign: ok');
