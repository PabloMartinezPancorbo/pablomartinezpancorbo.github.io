# Deep Reinforcement Learning Lab — living roadmap

Status: proposed roadmap, 19 December 2026. This complements [RESEARCH.md](RESEARCH.md), which remains the source of experimental results and existing research backlog. Do not treat proposed algorithms or environments as delivered.

## Mission
Build a browser-accessible, scientifically reproducible laboratory for learning, training, visualising and comparing reinforcement learning families. Use real neural training, not scripted behaviour or synthetic results. Share environment and learner implementations between browser and Node training. Keep compute modest by default.

## Existing inventory
The canonical gym currently lives in this repository under gym/. Existing directories include blocks, chase, invaders, lead, maze, platformer and pong. Snake is already integrated through the sibling snake/ directory, linked from the gym homepage, sharing gym/nn.js, viz.js, display.js and offline training adapters. Shared components include nn.js, core.js, display.js, viz.js, rl/ and train/. RESEARCH.md documents Double DQN, online/target networks, Adam, Huber updates, prioritized replay, n-step returns, imitation and champion/guard mechanisms. rl/dueling.js, goexplore.js, snapshot.js, lookahead.js, imitation.js and stats.js exist; audit integration and fidelity before marking algorithms complete. Existing Coin Picker learner is Rainbow-inspired, not a faithful full Rainbow implementation. No new benchmark results are claimed here.

## Algorithm backlog
All unchecked items require implementation or verification, unit tests, reproducible training, documentation and integration.
### P0 — shared foundations and representative families
- [ ] Common environment and agent contracts: reset(seed), step(action), observation/action specs, terminated vs truncated, act, observe, update, save/load, frozen evaluation.
- [ ] Random and scripted controls; tabular Q-learning and SARSA educational baselines.
- [ ] Audit existing DQN/Double DQN; implement faithful original DQN baseline independently of guard/imitation enhancements.
- [ ] REINFORCE with discounted returns and optional baseline. Initial no-baseline implementation and learner registry committed in `888f7da`; integration, persistent tests, baseline variant and full delivery gates remain open.
- [ ] A2C with policy/value heads and advantage estimation.
- [ ] PPO with clipped objective, GAE, rollout buffer, entropy and value losses, minibatch epochs, KL diagnostics.
- [ ] Common benchmark runner, seed management, checkpoint selection and browser/CLI parity.
### P1 — practical extensions and continuous control
- [ ] Dueling DQN integration and ablation; prioritized replay, n-step, NoisyNet, C51 and full Rainbow composition.
- [ ] SAC (continuous, twin critics, entropy temperature, replay and target updates).
- [ ] TD3 (twin critics, delayed actor updates, target smoothing); DDPG as historical baseline.
- [ ] Dyna-Q and learned dynamics with model predictive control; distinguish simulator lookahead from learned model.
- [ ] A3C or parallel rollout variant; document differences from A2C.
- [ ] CNN encoder and frame stacking; recurrent PPO for partial observation.
### P2 — research extensions
- [ ] QR-DQN and distributional value learning; recurrent DQN/R2D2.
- [ ] Dreamer-style latent world models, MuZero-style learned dynamics and search, MBPO.
- [ ] Offline RL (CQL, IQL), Decision Transformer.
- [ ] Imitation (BC, DAgger, GAIL), hindsight replay, RND/ICM exploration, hierarchical skills.
- [ ] Multi-agent RL (MAPPO, QMIX); preference learning and RLHF/RLAIF educational sandbox.
- [ ] Continual learning and shared-policy retention (CLEAR-inspired replay/distillation).
Model-free value methods and policy gradients are distinct families; actor-critic combines both. Model-based methods may also use actor-critic. PPO is not universally superior, and SAC is off-policy. DQN primarily handles discrete actions.

## Environment roadmap
- [ ] Preserve and regression-test all existing games, including Maze Runner and Super Coin Picker.
- [ ] Add CartPole, Mountain Car and Pendulum as inexpensive reference tasks.
- [ ] Add Lunar Lander (discrete/continuous variants), racing, robotic arm and simplified quadruped.
- [ ] Procedural mazes and platformers with disjoint train/validation/test seeds.
- [ ] Structured state, local partial observations, raw pixels/CNN; clearly distinguish tile-channel encodings from pixels.
- [x] Snake is already integrated; preserve its existing URL and shared training infrastructure. Do not duplicate the legacy Python project.
- [ ] Optional FPS adapter after source/licence/interface audit; no duplicate learner engines.

## Interactive UI
- [ ] Algorithm selector with compatible environment/action/observation combinations.
- [ ] Network diagrams showing actual activations, weights, gradients, Q-values, action probabilities, critic estimates and world-model predictions as appropriate.
- [ ] Frozen pretrained, scratch and warm-start modes; explicit clean training vs adaptation.
- [ ] Algorithm-specific hyperparameters: learning rate, gamma, architecture, batch size, replay capacity, epsilon, target sync, PPO clip/GAE/rollout length, entropy, SAC temperature, TD3 noise/delay.
- [ ] Model and tuning import/export with schema/version validation; full resumable checkpoints additionally include optimizer, RNG, replay/rollout and environment state where applicable.
- [ ] Side-by-side evaluation, live reward/progress/clear rate/loss curves, resource use and held-out results. Label any demonstration data as synthetic.
- [ ] Responsive mobile UI, optional retro visual and sound toggles, pause/cancel and compute limits.

## Benchmark protocol
Preserve existing RESEARCH.md protocol. Coin Picker trains L1–2, holds L3–5 out; Lead trains L1–4, holds L5 out. Select checkpoints and tune only on training/validation, never test. Frozen shared-policy evaluation must disable exploration, updates and specialist routing (for stochastic policies explicitly specify sampling vs deterministic mode). Report specialist performance separately. Use common observation/action/reward definitions, matched environment interactions and separately measured optimizer updates, wall time, memory and inference latency. Report reward, completion, distance, coins, deaths, sample efficiency, forgetting and robustness. Start with 3–5 independent training seeds; increase to 10+ for stronger claims, use IQM and bootstrap confidence intervals where appropriate. Repeated deterministic rollouts are not independent training seeds. Keep negative results and exact checkpoint lineage. No guarantee of monotonic learning; champion selection only protects measured performance on its selection suite.

## Compute strategy
Start with small MLPs (32–128 units), vector observations and tiny reference environments. Run smoke tests and short pilots locally before larger training; use successive halving and one-factor ablations rather than exhaustive grids. Reuse shared modules and cached checkpoints. Browser workers and bounded batches should keep UI responsive. CNNs, recurrent agents and world models are opt-in research workloads. Do not rely on GitHub Actions as the only validation mechanism.

## Repository and product strategy — owner decision, 19 December 2026
Deep Reinforcement Learning Lab is the umbrella research and experimentation platform. Retro RL Gym retains its name, retro visual identity and existing public URL as the dedicated gaming section. Both are distinct user-facing experiences backed by one canonical implementation in the portfolio repository. Do not create a separate repository or migrate existing code without a subsequent explicit decision.

Planned lab sections:
- Retro RL Gym: Snake, Maze Runner, Pong, Super Coin Picker, Lead for All, Invaders, Lantern Maze and Brick Fall.
- Physics and control: CartPole, Mountain Car, Pendulum, Lunar Lander.
- Robotics and autonomy: robotic arms, locomotion, navigation and racing.
- Optimisation and decision-making: scheduling, resource allocation and simulated operations.
- Research workbench: algorithm comparisons, ablations, training curves, checkpoint management and reproducible benchmarks.

Keep a common learner registry, environment interface, training engine and experiment format across sections. Add a lab landing page and cross-navigation in a future implementation milestone; preserve /gym/ and /snake/ URLs. Noetarium remains an educational consumer. The legacy standalone snakeproject remains untouched; the portfolio Snake already uses shared gym infrastructure. FPS remains a possible future adapter. Avoid duplicating models, checkpoints or learners. Python interoperability can be added within the canonical repository if justified.

## Delivery gates
For each algorithm: reference equations and paper; deterministic unit tests (including target/advantage/loss math); tiny environment learning smoke test; independent seed results with controls; frozen evaluation and serialization round trip; browser/CLI parity; UI and documentation. Record commit, config, seeds, environment version, hardware, budget, results and limitations in experiment logs. Mark done only after gates pass.

## Primary references
- DQN: https://doi.org/10.1038/nature14236
- Double DQN: https://arxiv.org/abs/1509.06461
- Dueling: https://arxiv.org/abs/1511.06581
- A3C: https://arxiv.org/abs/1602.01783
- GAE: https://arxiv.org/abs/1506.02438
- PPO: https://arxiv.org/abs/1707.06347
- Rainbow: https://arxiv.org/abs/1710.02298
- SAC: https://arxiv.org/abs/1801.01290
- TD3: https://arxiv.org/abs/1802.09477
- MuZero: https://arxiv.org/abs/1911.08265
- Decision Transformer: https://arxiv.org/abs/2106.01345
- DreamerV3: https://arxiv.org/abs/2301.04104
- Reliable evaluation: https://arxiv.org/abs/2108.13264
- Reference implementations: https://github.com/vwxyzjn/cleanrl ; https://github.com/DLR-RM/stable-baselines3 ; https://github.com/Farama-Foundation/Gymnasium

## Implementation log — 19 December 2026
- `888f7da`: added `gym/rl/learners.js`, a shared discrete-action registry for existing Double DQN and new episodic REINFORCE, using the existing MLP/Adam implementation. Supports stochastic training, greedy evaluation and weight-only serialization. Not wired into game UI yet.
- Executed isolated JavaScript smoke tests using repository nn.js: five seeded two-action bandit runs, 500 one-step episodes each, reward +1 for action 1 and -1 otherwise, one constant input, hidden layer 8, learning rate 0.01, default gamma 0.99. Initial optimal-action probabilities: 0.378346, 0.502965, 0.756598, 0.251313, 0.817092. Final: 0.999452, 0.999116, 0.999450, 0.998026, 0.999654. All exceeded 0.95; weight round trips preserved probability exactly; discounted return test [1,2,3], gamma 0.5 yielded [2.75,3.5,3]. This is a smoke test, not a game benchmark or independent replication. No browser/CLI integration tests or full optimizer checkpoint support yet.
- Next: persist tests, implement A2C and PPO, add a bounded common rollout runner and integrate an algorithm selector into one existing environment before expanding to all games.

## Maze navigation research priority — 19 December 2026
- Random solvable maze each episode, retain weights; BFS validates and scores, never supplies actions. Explicit disjoint train/validation/test seed sets; no test tuning.
- P0: compare episodic count bonus beta/sqrt(N), advantage normalization, entropy, learned baseline and curriculum (3/5/7/10/14 rooms, validation-gated progression, retain easier tasks). Preserve original baseline; report shaped and extrinsic rewards separately. Count bonuses can change optimal policy; evaluate without bonuses.
- P0: A2C/PPO with GAE, short rollouts, gradient clipping, KL diagnostics, termination/truncation distinction. P1: recurrent memory or explicit explored-map observations, matched observation ablations. P2: RND/ICM, RAPID-style exploration imitation, optional expert imitation separately labelled.
- Report escape rate, coverage, bumps, revisits, steps/shortest, interactions and wall time; frozen policy stochastic and greedy separately. Require multiple training seeds before promotion; no guaranteed monotonic improvement.
- Implemented opt-in count bonus (d6e5f66) and advantage normalization (a9524ec); not enabled in live UI pending evidence. Pilot: [{"enhanced":false,"escapes":16,"coverage":0.6392214195619771,"steps":2208,"test":14},{"enhanced":true,"escapes":19,"coverage":0.6484806788212362,"steps":2107,"test":13}]. One training seed 42, 30 training mazes seeds 1–30, 20 frozen stochastic evaluation mazes seeds 1001–1020, 3x3 rooms, hidden [16], baseline, entropy .03, gamma .995, lr .001, enhanced novelty .06. Combined ablation cannot isolate effects; pilot not certification.
- References: https://proceedings.neurips.cc/paper/2017/file/3a20f62a0af1aa152670bab3c602feed-Paper.pdf ; https://arxiv.org/abs/2101.08152 ; https://arxiv.org/abs/1911.01417 ; https://arxiv.org/abs/2012.08621
- UI: architecture/algorithm/training mode separate; fixed layout for all live metrics, optional decimal precision.

## PPO implementation pilot
- Commit 17dd013: experimental PPO with separate actor/critic, clipped surrogate, normalized GAE, shuffled minibatches, entropy and termination-aware bootstrapping. GAE arithmetic test passed; three bandit seeds after 512 decisions reached optimal-action probabilities .988805, .994113, .996794.
- Maze pilot: [{"seed":42,"train":33,"test":14,"steps":2049},{"seed":43,"train":28,"test":13,"steps":2168},{"seed":44,"train":22,"test":15,"steps":2535}]. 40 training mazes (seeds 1–40), 20 frozen stochastic evaluation mazes (1001–1020), 3x3 rooms, hidden [16], lr .001, gamma .99, default PPO settings. Evaluation sampling uses agent RNG after training. No claim of superiority or large-maze readiness. Curriculum, persistent tests, gradient clipping, KL diagnostics and UI remain pending.

## Live PPO and curriculum integration
- 12e2512 / 5adc9a9: PPO and REINFORCE live selector, separate architecture/algorithm controls, fixed probability table, random solvable mazes and progressive curriculum 3/5/7/10/14 rooms capped by selected size. Promotion now requires 18/20 training escapes and 18/20 fresh greedy validation escapes, without updates during validation. Validation is not a final test; random browser seeds are not persisted yet. Browser rendering and actual curriculum progression not verified. Spatial memory, independent final evaluation and persistent tests remain open.

## Maintenance
Update this roadmap as implementation progresses; record empirical outcomes in RESEARCH.md or linked experiment logs. First milestone: audit existing learners and establish shared contracts, then implement REINFORCE, A2C and PPO alongside faithful DQN controls.
