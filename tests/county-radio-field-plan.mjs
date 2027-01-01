import assert from 'node:assert/strict';
import { catalogue } from '../public/journey/rural/radio/stories.js';
import { desks, empty } from '../public/journey/rural/radio/desk.js';
import {
  CAMPAIGN_SIZE, assertCampaign, campaignStats, completion, nextClue,
  normalizeCampaign, planNext, replayEvents, returnPlan, routeForStory,
  storyStatus, storyTasks, validateLocations, visitGuard,
} from '../public/journey/rural/radio/field-plan.js';

const locations = Object.fromEntries(Object.keys(catalogue).map((id, n) => [id, {
  interview: { name: id + '-interview', lat: 35 + n / 1000, lon: 126 + n / 1000 },
  record: { name: id + '-record', lat: 35.001 + n / 1000, lon: 126.001 + n / 1000 },
}]));
const start = empty();
assert.equal(Object.keys(catalogue).length, CAMPAIGN_SIZE);
assert.equal(validateLocations(catalogue, locations, desks).length, 0);
assert.equal(campaignStats(start, catalogue, desks).published, 0);
assert.equal(nextClue(start, Object.keys(catalogue)[0]), 'interview');
assert.equal(storyStatus(start, Object.keys(catalogue)[0]), 'unvisited');
assert.equal(storyTasks(start, Object.keys(catalogue)[0], locations).length, 2);
assert.equal(planNext(start, catalogue, locations, locations[Object.keys(catalogue)[0]].interview, desks).kind, 'fieldwork');
assert.equal(planNext(start, catalogue, locations, locations[Object.keys(catalogue)[0]].interview, desks).next.id, Object.keys(catalogue)[0]);
assert.equal(visitGuard(start, Object.keys(catalogue)[0], 'interview', locations,
  locations[Object.keys(catalogue)[0]].interview).ok, true);
assert.equal(visitGuard(start, Object.keys(catalogue)[0], 'interview', locations,
  { lat: 37, lon: 129 }).error, 'away');
assert.equal(visitGuard(start, Object.keys(catalogue)[0], 'interview', locations,
  locations[Object.keys(catalogue)[0]].interview).error, 'duplicate');

const one = { ...start, stories: { [Object.keys(catalogue)[0]]: { clues: 3, date: null, mistakes: 0 } } };
assert.equal(nextClue(one, Object.keys(catalogue)[0]), 'edit');
assert.equal(storyStatus(one, Object.keys(catalogue)[0]), 'ready-to-edit');
assert.equal(planNext(one, catalogue, locations, null, desks).kind, 'edit');
const route = routeForStory(one, Object.keys(catalogue)[0], locations, null);
assert.equal(route.canEdit, true);
const projected = returnPlan(start, catalogue, locations, locations[Object.keys(catalogue)[0]].interview, desks);
assert.equal(projected.return.name, locations[Object.keys(catalogue)[0]].record.name);

const doneStories = Object.fromEntries(Object.keys(catalogue).map(id => [id, {
  clues: 3, date: 1, mistakes: 0,
}]));
const done = { ...start, stories: doneStories, editions: desks.map((_, desk) => ({ desk, order: [], date: 1 })),
  show: { round: 4, retries: 0 } };
const normalized = normalizeCampaign(done, catalogue, desks);
assert.equal(normalized.editions, 4);
assert.equal(normalized.show.round, 4);
assert.equal(replayEvents(done, catalogue, desks).length, 24 * 3 + 4 + 4);
assert.equal(completion(done, catalogue, desks).complete, true);
assert.equal(assertCampaign(done, catalogue, locations, desks).ok, true);
const broken = { ...done, stories: { ...doneStories, extra: { clues: 0, date: null } } };
assert.equal(assertCampaign(broken, catalogue, locations, desks).ok, false);
assert.equal(validateLocations(catalogue, { ...locations, [Object.keys(catalogue)[0]]: {
  interview: locations[Object.keys(catalogue)[0]].interview,
  record: locations[Object.keys(catalogue)[0]].interview,
}}, desks)[0].error, 'duplicate-place');
assert.equal(visitGuard(start, 'missing', 'interview', locations, null).error, 'unknown-story');
console.log('County Radio field plan: 24-site resume, route, replay and completion checks passed.');
