import { addRepair, createCase, scorePlan, siteById, sites } from './steward-model.js';
import { eventImpact, eventsForSeason, migrateEvents } from './steward-events.js';
import { buildAccessibleRoute, scheduleSeason } from './steward-route.js';
import { autoAllocate, evaluateAllocation, migrateAllocation } from './steward-resources.js';
import { recordAction, recordEvidence, startEvidence, validateEvidence, migrateEvidence } from './steward-evidence.js';

export const campaignVersion = 1;

const validIds = ids => [...new Set((ids || []).filter(id => sites.some(site => site.id === id)))];

export function createCampaign(ids, season, mode = '보행', budget = 300) {
  const selected = validIds(ids);
  const route = buildAccessibleRoute(selected, selected[0], mode);
  const schedule = scheduleSeason(selected, season, mode);
  const cases = Object.fromEntries(selected.map(id => {
    const state = createCase(id, season);
    return [id + ':' + season, { ...state, route: route.stops, evidence: startEvidence(id, season) }];
  }));
  const required = Object.values(cases).reduce((sum, state) => sum + Number(state.budget || 0), 0);
  const campaign = {
    v: campaignVersion,
    selected,
    season,
    mode,
    budget,
    route,
    schedule,
    cases,
    spent: 0,
    required,
    completed: false,
    events: eventsForSeason(season, selected.join(',')),
    future: {}
  };
  campaign.allocation = autoAllocate(campaign).plan;
  return campaign;
}

export function applyCampaignAction(campaign, key, action, value) {
  if (!campaign || !campaign.cases?.[key]) return campaign;
  const current = campaign.cases[key];
  let next = current;
  if (action === 'inspect') {
    const issue = current.issues.find(item => item.id === value);
    next = issue
      ? { ...current, issues: current.issues.map(item => item.id === value ? { ...item, discovered: true } : item), evidence: recordEvidence(current.evidence, issue, issue.evidence) }
      : current;
  } else if (action === 'repair') {
    next = addRepair(current, value);
  }
  next = { ...next, evidence: recordAction(next.evidence, action, value) };
  const cases = { ...campaign.cases, [key]: next };
  return { ...campaign, cases, updatedAt: Date.now() };
}

export function evaluateCampaign(campaign) {
  const states = Object.values(campaign?.cases || {});
  const results = states.map(scorePlan);
  const evidence = states.map(state => validateEvidence(state.evidence, state.issues));
  const evidenceComplete = evidence.every(item => item.valid);
  const evidenceMissing = evidence.reduce((sum, item) => sum + item.missing.length, 0);
  const complete = states.length > 0 && results.every(result => result.complete) && evidenceComplete;
  const score = results.length ? Math.round(results.reduce((sum, result) => sum + result.score, 0) / results.length) : 0;
  const budgetUsed = states.reduce((sum, state) => sum + Number(state.spent || 0), 0);
  const withinBudget = budgetUsed <= Number(campaign?.budget || 0);
  const accessible = campaign?.route?.accessible !== false;
  const resources = evaluateAllocation(campaign?.allocation, campaign);
  const impact = eventImpact(campaign?.events);
  const resourcePenalty = resources.feasible ? 0 : 15;
  const eventPenalty = impact.unresolved * 8 + impact.deferred * 3;
  return {
    score: Math.max(0, Math.min(100, score - (withinBudget ? 0 : 20) - (accessible ? 0 : 15) - resourcePenalty - eventPenalty)),
    complete: complete && withinBudget && accessible && resources.feasible && impact.unresolved === 0,
    sites: states.length,
    budgetUsed,
    budget: Number(campaign?.budget || 0),
    accessible,
    resources,
    impact,
    evidenceMissing,
    reasons: [
      ...results.flatMap(result => result.reasons),
      ...resources.reasons,
      ...(impact.unresolved ? ['계절 사건을 먼저 해결해야 합니다'] : []),
      ...(evidenceMissing ? ['모든 문제의 증거를 연결해야 합니다'] : []),
      ...(!withinBudget ? ['캠페인 예산을 초과했습니다'] : []),
      ...(!accessible ? ['접근성 경로를 다시 선택해야 합니다'] : [])
    ]
  };
}

export function campaignSummary(campaign) {
  const result = evaluateCampaign(campaign);
  return {
    sites: result.sites,
    stops: campaign?.route?.stops || [],
    distance: campaign?.route?.distance || 0,
    days: campaign?.schedule?.days || 0,
    tasks: campaign?.schedule?.tasks?.length || 0,
    score: result.score,
    complete: result.complete,
    budgetUsed: result.budgetUsed,
    budget: result.budget,
    people: result.resources.people,
    resourceCost: result.resources.cost,
    resourcesFeasible: result.resources.feasible,
    events: result.impact.unresolved + result.impact.deferred,
    eventDays: result.impact.days,
    evidenceMissing: result.evidenceMissing,
    evidenceMissing: result.evidenceMissing
  };
}

export function migrateCampaign(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const selected = validIds(source.selected);
  const base = createCampaign(selected, source.season, source.mode, Number(source.budget) || 300);
  const cases = { ...base.cases, ...(source.cases || {}) };
  return {
    ...base,
    ...source,
    v: campaignVersion,
    selected,
    cases,
    route: source.route || base.route,
    schedule: source.schedule || base.schedule,
    future: source.future || {},
    allocation: migrateAllocation(source.allocation, selected),
    events: migrateEvents(source.events, source.season, selected.join(',')),
    cases: Object.fromEntries(Object.entries(cases).map(([key, state]) => [key, {
      ...state,
      evidence: migrateEvidence(state.evidence, state.siteId, state.season)
    }]))
  };
}

export function siteNames(campaign) {
  return (campaign?.route?.stops || []).map(id => siteById(id).name);
}
