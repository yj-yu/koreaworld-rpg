import assert from 'node:assert/strict';
import { createCampaign } from '../public/journey/local-heritage/steward-campaign.js';
import { mergeCampaigns, recoverCampaignText, readCampaign, writeCampaign } from '../public/journey/local-heritage/steward-campaign-save.js';

const localStorage = {
  data: new Map(),
  getItem(key) { return this.data.get(key) || null; },
  setItem(key, value) { this.data.set(key, value); }
};
const local = createCampaign(['seoul-bukchon'], '봄', '보행');
local.updatedAt = 20;
local.cases['seoul-bukchon:봄'].updatedAt = 20;
local.future = { marker: true };
assert.equal(writeCampaign(local, localStorage), true);
assert.equal(readCampaign(localStorage).selected[0], 'seoul-bukchon');
const remote = createCampaign(['suwon-hwaseong'], '봄', '보행');
remote.updatedAt = 10;
remote.cases['suwon-hwaseong:봄'].updatedAt = 30;
const merged = mergeCampaigns(local, remote);
assert.deepEqual(merged.future, { marker: true });
assert.deepEqual(merged.selected.sort(), ['seoul-bukchon', 'suwon-hwaseong'].sort());
assert.equal(merged.cases['suwon-hwaseong:봄'].siteId, 'suwon-hwaseong');
assert.ok(recoverCampaignText(JSON.stringify(merged)));
assert.equal(recoverCampaignText('{broken'), null);
console.log('local heritage campaign save: ok');
