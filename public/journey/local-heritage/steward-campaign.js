import { createCase, scorePlan, siteById, sites } from './steward-model.js';
import { buildAccessibleRoute, scheduleSeason } from './steward-route.js';

export const campaignVersion = 1;

const validIds = ids => [...new Set((ids || []).filter(id => sites.some(site => site.id === id)))];

export function createCampaign(ids, season, mode = '보행', budget = 300) {
  const selected = validIds(ids);
  const route = buildAccessibleRoute(selected, selected[0], mode);
  const schedule = scheduleSeason(selected, season, mode);
  const cases = Object.fromEntries(selected.map(id => {
    const state = createCase(id, season);
    return [id + ':' + season, { ...state, route: route.stops }];
  }));
  const required = Object.values(cases).reduce((sum, state) => sum + Number(state.budget || 0), 0);
  return {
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
    future: {}
  };
}

export function applyCampaignAction(campaign, key, action, value) {
  if (!campaign || !campaign.cases?.[key]) return campaign;
  const current = campaign.cases[key];
  const next = action === 'inspect'
    ? { ...current, issues: current.issues.map(issue => issue.id === value ? { ...issue, discovered: true } : issue) }
    : action === 'repair'
      ? { ...current, order: current.order.includes(value) ? current.order : [...current.order, value] }
      : current;
  const cases = { ...campaign.cases, [key]: next };
  return { ...campaign, cases, updatedAt: Date.now() };
}

export function evaluateCampaign(campaign) {
  const states = Object.values(campaign?.cases || {});
  const results = states.map(scorePlan);
  const complete = states.length > 0 && results.every(result => result.complete);
  const score = results.length ? Math.round(results.reduce((sum, result) => sum + result.score, 0) / results.length) : 0;
  const budgetUsed = states.reduce((sum, state) => sum + Number(state.spent || 0), 0);
  const withinBudget = budgetUsed <= Number(campaign?.budget || 0);
  const accessible = campaign?.route?.accessible !== false;
  return {
    score: Math.max(0, Math.min(100, score - (withinBudget ? 0 : 20) - (accessible ? 0 : 15))),
    complete: complete && withinBudget && accessible,
    sites: states.length,
    budgetUsed,
    budget: Number(campaign?.budget || 0),
    accessible,
    reasons: [
      ...results.flatMap(result => result.reasons),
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
    budget: result.budget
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
    future: source.future || {}
  };
}

export function siteNames(campaign) {
  return (campaign?.route?.stops || []).map(id => siteById(id).name);
}
