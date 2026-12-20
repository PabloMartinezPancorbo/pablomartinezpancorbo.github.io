'use strict';
// Play an LLM agent against the tactics opponent on the evaluation draws.
//   ANTHROPIC_API_KEY=... node train/arena-llm.js llm 10 [model]          the model picks every order
//   ANTHROPIC_API_KEY=... node train/arena-llm.js llm-search 10 [model]   the model proposes 3 plans, search picks
//   node train/arena-llm.js mock 10                                       no model: answers built from the tactics plan, to test the plumbing
// OPENAI_API_KEY (and optionally OPENAI_BASE_URL) uses an OpenAI-compatible chat endpoint instead.
const A = require('../arena/arena.js'), AG = require('../arena/agents.js'), G = require('../core.js'), E = require('./arena-eval.js');

async function anthropic(prompt, model) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {method: 'POST',
    headers: {'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01'},
    body: JSON.stringify({model, max_tokens: 400, messages: [{role: 'user', content: prompt}]})});
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
  return j.content.map(c => c.text || '').join('');
}
async function openai(prompt, model) {
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const r = await fetch(base + '/chat/completions', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + process.env.OPENAI_API_KEY},
    body: JSON.stringify({model, messages: [{role: 'user', content: prompt}]})});
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
  return j.choices[0].message.content;
}
// a stand-in model: reads the menus back and answers with the tactics plan, so parsing and ordering are exercised
function mockAsk(battleRef) {
  return async prompt => {
    const b = battleRef.b, side = battleRef.side, orders = A.plan(b, side, 1);
    const toJson = os => ({orders: os.map(o => { const f = b.find(o.key); return {fighter: f.name, option: AG.encodeAction(b, f, o.action)}; })});
    return prompt.includes('"plans"') ? 'Here you go: ' + JSON.stringify({plans: [toJson(orders), toJson(A.plan(b, side, 0))]}) : JSON.stringify(toJson(orders));
  };
}
async function main() {
  const mode = process.argv[2] || 'mock', draws = +(process.argv[3] || 5);
  const model = process.argv[4] || (process.env.OPENAI_API_KEY ? 'gpt-4o-mini' : 'claude-haiku-5-5');
  const ref = {};
  const ask = mode === 'mock' ? mockAsk(ref) : process.env.ANTHROPIC_API_KEY ? p => anthropic(p, model) : process.env.OPENAI_API_KEY ? p => openai(p, model) : null;
  if (!ask) throw new Error('Set ANTHROPIC_API_KEY or OPENAI_API_KEY, or use mode "mock".');
  const agent = AG.llmAgent(ask, {mode: mode === 'mock' ? 'llm' : mode, random: G.seeded(5)});
  let score = 0, games = 0;
  for (let k = 0; k < draws; k++) for (const swap of [false, true]) {
    const d = E.draw(20000 + k), teams = swap ? [d.teams[1], d.teams[0]] : d.teams;
    const b = new A.Battle({format: d.format, teams, random: G.seeded((20000 + k + (swap ? 0.5 : 0)) * 7 + 1)});
    while (b.winner == null && b.round < 60) { ref.b = b; ref.side = 0; const mine = await agent.plan(b, 0); b.playRound([mine, A.plan(b, 1, 1)]); }
    score += b.winner === 0 ? 1 : b.winner === 1 ? 0 : 0.5; games++;
    console.log(`game ${games}: ${b.winner === 0 ? 'win' : b.winner === 1 ? 'loss' : 'draw'} (${d.format}v${d.format})`);
  }
  console.log(JSON.stringify({mode, model: mode === 'mock' ? null : model, games, winRate: score / games, calls: agent.stats.calls, repairedOrders: agent.stats.repaired, error: agent.stats.error || null}));
}
main().catch(e => { console.error(e.message); process.exit(1); });
