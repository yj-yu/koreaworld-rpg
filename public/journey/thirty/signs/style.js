import { baseStyles } from '../transfer/style.js';

export const style = baseStyles('.ts-signs') + `
.ts-signs .wf-head, .ts-signs .wf-buttons, .ts-signs .wf-history li, .ts-signs .wf-choice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 7px;
}
.ts-signs .wf-buttons button { flex: 1 auto; padding-inline: 6px; }
.ts-signs .wf-head { margin-block: 8px; }
.ts-signs .wf-note, .ts-signs .wf-riders, .ts-signs .wf-layout, .ts-signs .wf-side,
.ts-signs .wf-editor { display: grid; gap: 8px; }
.ts-signs .wf-layout { gap: 14px; align-items: start; }
.ts-signs .wf-riders { grid-template-columns: repeat(auto-fit, minmax(min(80px,100%),1fr)); margin-bottom: 10px; }
.ts-signs .wf-riders button { font-size: 13px; padding: 6px 3px; display: grid; align-content: center; gap: 2px; }
.ts-signs button[aria-pressed=true], .ts-signs button.wf-primary {
  color: #0f2e2b;
  background: var(--tt-accent);
  border-color: transparent;
  font-weight: 700;
}
.ts-signs .wf-feedback { color: var(--tt-gold); min-height: 12px; margin-block: 5px; }
.ts-signs .wf-ok { color: var(--tt-accent); }
.ts-signs .wf-gold { color: var(--tt-gold); }
.ts-signs .wf-error { color: #ffb4ac; }
.ts-signs .wf-sub { color: var(--tt-sub); font-size: 13px; }
.ts-signs .wf-floor {
  aspect-ratio: 5 / 3;
  width: 100%;
  position: relative;
  container-type: inline-size;
}
.ts-signs .wf-floor svg { width: 100%; display: block; border-radius: 12px; }
.ts-signs .wf-floor .wf-fork {
  position: absolute;
  transform: translate(-50%,-50%);
  width: clamp(44px, 12cqw, 59px);
  height: clamp(44px, 12cqw, 59px);
  padding: 1px;
  display: grid;
  align-content: center;
  justify-content: center;
  border: 2px solid #7196b7;
  font-variant-numeric: tabular-nums;
}
.ts-signs .wf-fork strong { font-size: 16px; }
.ts-signs .wf-fork span { font-size: 12px; line-height: 1.1; }
.ts-signs .wf-floor .wf-here { border-color: var(--tt-gold); }
.ts-signs .wf-floor .wf-fork:focus-visible { outline: 2px solid white; outline-offset: 0; }
.ts-signs .wf-editor, .ts-signs .wf-outcome {
  padding: 12px;
  background: var(--tt-bg);
  border: 1px solid var(--tt-border);
  border-radius: 11px;
}
.ts-signs .wf-editor .wf-head { margin: 0; }
.ts-signs .wf-choice strong { color: var(--tt-accent); font-size: 16px; }
.ts-signs .wf-choice span { font-size: 13px; }
.ts-signs .wf-suggested { outline: 2px solid var(--tt-gold); outline-offset: 1px; }
.ts-signs .wf-help { margin-top: 12px; }
.ts-signs .wf-help:not([open]) > :not(summary) { display: none; }
.ts-signs .wf-help summary { padding: 11px; }
.ts-signs .wf-help p { margin-top: 8px; }
.ts-signs .wf-history { padding: 0; list-style: none; }
.ts-signs .wf-history li { padding: 6px; border-top: 1px solid var(--tt-border); }
.ts-signs .wf-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(96px, 1.2fr);
  gap: 7px;
  align-items: center;
  color: var(--tt-sub);
}
.ts-signs .wf-field input, .ts-signs .wf-field select, .ts-signs textarea {
  display: block;
  width: 100%;
  min-height: 44px;
  font: inherit;
  color: var(--tt-ink);
  background: #102238;
  border: 1px solid var(--tt-border);
  padding: 7px;
  border-radius: 8px;
}
.ts-signs .wf-field input:focus-visible, .ts-signs .wf-field select:focus-visible, .ts-signs textarea:focus-visible {
  outline: 2px solid var(--tt-gold);
}
.ts-signs textarea { resize: vertical; margin-block: 9px; font-family: monospace; }
.ts-signs .wf-checks { display: grid; gap: 8px; }
.ts-signs .wf-checks button { width: 100%; margin-top: 8px; }
@container (min-width: 655px) {
  .ts-signs .wf-layout { grid-template-columns: minmax(0,1.32fr) minmax(265px,1fr); gap: 16px; }
}
`;
