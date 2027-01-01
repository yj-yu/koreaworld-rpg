// Example agent (JavaScript module): a deliberately simple change to the rule model, to show the contract.
// It keeps every rule answer except two: in conversations it never tells news (news cannot spread by talk),
// and in surveys it always gives the middle answer. Run it and compare with the rule baseline:
//   node research/kit/bench.mjs --agent module:research/kit/examples/contrarian-agent.mjs --out out/kit/contrarian
//   node research/kit/compare.mjs out/kit/rule out/kit/contrarian
// The expected differences (lower news reach, zero answer entropy, lower trait fidelity) are a sanity check that
// the metrics respond to the agent. A real agent would call a model here instead.
export default {
  name: 'example-contrarian',
  async ask({ kind, fallback }) {
    if (kind === 'dialogue') return { ...fallback, share: [] };
    if (kind === 'survey') return { answer: 3 };
    return null; // keep the rule answer for interview, plan, reflection
  },
  async decide({ options, fallback }) {
    // prefers being alone: never picks a social action when another option exists
    if (['chat', 'phone_call'].includes(fallback.action)) return { action: options.find(o => !['chat', 'phone_call'].includes(o)) || fallback.action, reason: 'prefers quiet' };
    return null;
  },
};
