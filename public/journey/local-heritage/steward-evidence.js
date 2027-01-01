export const evidenceVersion = 1;

function key(item) {
  return [item?.issueId || '', item?.source || '', item?.choice || ''].join('|');
}

export function startEvidence(siteId, season) {
  return { v: evidenceVersion, siteId, season, entries: [], actions: [], cursor: 0 };
}

export function recordEvidence(log, issue, source, choice = 'confirm') {
  if (!log || !issue) return log;
  const entry = {
    id: issue.id,
    issueId: issue.id,
    kind: issue.kind,
    source: source || issue.evidence,
    choice,
    severity: issue.severity,
    at: (log.entries?.length || 0) + 1
  };
  const entries = [...(log.entries || [])];
  if (!entries.some(item => key(item) === key(entry))) entries.push(entry);
  return { ...log, entries, cursor: entries.length };
}

export function recordAction(log, action, value) {
  if (!log) return log;
  const actions = [...(log.actions || []), { action, value, at: (log.actions?.length || 0) + 1 }];
  return { ...log, actions, cursor: actions.length };
}

export function validateEvidence(log, issues = []) {
  const entries = log?.entries || [];
  const required = new Set(issues.map(issue => issue.id));
  const found = new Set(entries.map(item => item.issueId));
  const missing = [...required].filter(id => !found.has(id));
  const duplicateKeys = entries.length - new Set(entries.map(key)).size;
  const ordered = entries.every((item, index) => item.at === index + 1);
  return {
    valid: missing.length === 0 && duplicateKeys === 0 && ordered,
    missing,
    duplicateKeys,
    ordered,
    count: entries.length
  };
}

export function rewindEvidence(log, count = 1) {
  if (!log) return log;
  const keep = Math.max(0, (log.actions || []).length - Math.max(0, count));
  return { ...log, actions: (log.actions || []).slice(0, keep), cursor: keep };
}

export function snapshotEvidence(log) {
  return JSON.parse(JSON.stringify(log || startEvidence('', '')));
}

export function migrateEvidence(raw, siteId, season) {
  const base = startEvidence(siteId, season);
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    v: evidenceVersion,
    siteId: raw.siteId || siteId,
    season: raw.season || season,
    entries: Array.isArray(raw.entries) ? raw.entries : [],
    actions: Array.isArray(raw.actions) ? raw.actions : []
  };
}
