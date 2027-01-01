import assert from 'node:assert/strict';
import { createCampaign, applyCampaignAction, evaluateCampaign } from '../public/journey/local-heritage/steward-campaign.js';
import { recordEvidence, startEvidence, validateEvidence, rewindEvidence, migrateEvidence } from '../public/journey/local-heritage/steward-evidence.js';

const campaign = createCampaign(['seoul-bukchon'], '봄', '보행');
const key = 'seoul-bukchon:봄';
const issue = campaign.cases[key].issues[0];
let updated = applyCampaignAction(campaign, key, 'inspect', issue.id);
assert.equal(updated.cases[key].evidence.entries.length, 1);
assert.equal(updated.cases[key].evidence.actions.length, 1);
assert.equal(validateEvidence(updated.cases[key].evidence, updated.cases[key].issues).valid, false);
const log = startEvidence('x', '봄');
const withOne = recordEvidence(log, issue, '현장 사진');
assert.equal(recordEvidence(withOne, issue, '현장 사진').entries.length, 1);
assert.equal(rewindEvidence(withOne, 1).actions.length, 0);
assert.equal(migrateEvidence(null, 'x', '봄').v, 1);
assert.ok(evaluateCampaign(updated).evidenceMissing > 0);
console.log('local heritage evidence: ok');
