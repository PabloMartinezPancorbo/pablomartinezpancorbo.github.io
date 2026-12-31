// One core: gets candidates, runs them through the tests, sends back the scores.
import { Bench, Mind, Hold, ENGINE } from './engine.js'; import { score } from './learn.js';
let bench, mind; onmessage = async ({ data: d }) => { try { if (d.robot) { const mj = await (await import(ENGINE)).default(); bench = new Bench(mj, d.robot); mind = d.mind ? new Mind(d.mind) : new Hold; postMessage({ ready: 1 }) } else postMessage({ id: d.id, ...score(bench, mind, d.tests, d.w) }) } catch (e) { postMessage({ error: String(e.message || e) }) } };
