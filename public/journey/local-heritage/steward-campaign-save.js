import { migrateCampaign } from './steward-campaign.js';

export const campaignSaveKey = 'seoulworld-rpg.local-heritage.campaign.v1';

export function readCampaign(storage = globalThis.localStorage) {
  try {
    return migrateCampaign(JSON.parse(storage?.getItem(campaignSaveKey) || '{}'));
  } catch {
    return migrateCampaign(null);
  }
}

export function writeCampaign(campaign, storage = globalThis.localStorage) {
  const next = { ...migrateCampaign(campaign), updatedAt: Date.now() };
  try {
    storage?.setItem(campaignSaveKey, JSON.stringify(next));
  } catch {
    return false;
  }
  return true;
}

function newer(left, right) {
  return Number(left?.updatedAt || 0) >= Number(right?.updatedAt || 0) ? left : right;
}

export function mergeCampaigns(local, remote) {
  const left = migrateCampaign(local);
  const right = migrateCampaign(remote);
  const keys = new Set([...Object.keys(left.cases || {}), ...Object.keys(right.cases || {})]);
  const cases = {};
  for (const key of keys) cases[key] = newer(left.cases?.[key], right.cases?.[key]);
  return {
    ...right,
    ...left,
    v: 1,
    selected: [...new Set([...(right.selected || []), ...(left.selected || [])])],
    cases,
    future: { ...(right.future || {}), ...(left.future || {}) },
    updatedAt: Math.max(Number(left.updatedAt || 0), Number(right.updatedAt || 0))
  };
}

export function recoverCampaignText(text) {
  try {
    return migrateCampaign(JSON.parse(text));
  } catch {
    return null;
  }
}
