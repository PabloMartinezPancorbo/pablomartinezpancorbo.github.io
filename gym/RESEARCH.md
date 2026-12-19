# Retro RL Gym: research roadmap

A living list of what to try next to get the most out of the agents in the Retro RL Gym,
ranked by **expected yield for the effort**. It starts with Lead for All and Super Coin
Picker, the two games where agents are furthest from human play and where the
"train on some levels, test on an unseen one" question is live.

**Future agents (Claude, Codex or anyone else):** please keep this file current. When you
read a paper, run an experiment or notice a failure mode that suggests a high-yield
improvement, add it to the backlog using the template at the end, ranked against what is
already here. Record results, including negative ones, in the experiment log. Prefer
ideas with evidence behind them, and say where the evidence comes from.

## How we measure (keep this fixed so results stay comparable)

- **Training levels and test level.** Lead for All: levels 1 to 4 train, level 5 (The
  Foundry) is the held-out test level. Never use the test level to choose checkpoints,
  tune hyperparameters or shape rewards. Checkpoints are chosen on the training levels
  only (`gym/train/dqn.js` does this).
- **Coin Picker split.** Sunny Meadow and Amber Canyon (L1–2) are training courses; Frostpeak Pass, Moonlit Ruins and Ember Citadel (L3–5) are held out. The two-level curriculum uses one shared network; clean training never consumes test transitions. All-five-level continual learning is an explicitly separate adaptation experiment.
- **Metric.** Lead: percentage of the way to the boss arena; Coin Picker: percentage of the distance to the goal pole. From the normal start, one life, greedy policy (no exploration). Report level-clear rate separately from maximum distance. A clear is 100% even if the character's reference coordinate stops just short of the pole. Record reward, coins, deaths/stalls, decisions and compute separately.
- **Baselines.** Always report random presses and the hand-written runner (Lead: `gym/train/lead-eval.js`) next to any network. For Coin Picker retain original Level 1 checkpoints and a uniform-replay Double DQN control; use a common observation/action interface and budget. The interactive DQN-style preset is not a pure original DQN replication.
- **Seeds.** One training run is an anecdote. Aim for 3–5 independent training seeds per configuration initially, more if uncertainty is large. Report per-course completion, interquartile mean (IQM) across tasks/runs and stratified bootstrap confidence intervals (Agarwal et al., 2021). Ten rollouts of an identical deterministic policy in an effectively deterministic course are a reproducibility check, not ten independent training runs.
- **Same environment as the page.** Train with `gym/train/dqn.js` and adapters in `gym/train/`. Environment and network code are shared; browser/CLI settings, consolidation scheduling and evaluation must be checked for parity rather than assumed identical. Log environment decisions (four physics frames per Coin Picker decision), optimizer updates, validation/specialist evaluation calls, and wall-clock time separately.

## Where we are (13 December 2026)

| Agent (Lead for All) | Training levels 1–4 | Test level 5 (unseen) |
|---|---|---|
| Random presses | 11% | 4% |
| Hand-written runner | 22% | 11% |
| Network trained on level 1 only (1M moves) | 26% | 7% |
| Network trained on levels 1–4 (2M moves, 9 actions) | 22% | 6% |

The second generation (13 actions with every human move, inventory inputs, and a
partial 10 × 8 view versus the full 20 × 16 screen) is training. Early sign: the
partial view learns faster on the training levels than the full screen.

### Super Coin Picker: observed results and checkpoint provenance (13 December 2026)

| Frozen model / experiment | L1 progress / result | L2 progress / result | Status |
|---|---|---|---|
| Original partial-view checkpoint, 800k offline decisions | 80.96%, died | 33.68%, died | Bundled partial model; L1-only training |
| Original full-screen checkpoint, 800k offline decisions | Cleared | 9.08%, stuck | Legacy benchmark, retained in repo |
| Initial warm-start DQN pilot, 5,000 extra decisions per view | Neither candidate certified on both courses | Neither candidate certified on both courses | Negative result; not released |
| Full-screen reward-guided evolutionary fine-tuning on L1–2 | 20/20 complete | 20/20 complete | Released in PR #46; 76 candidates, 90 rollouts, 15,261 extra decisions |
| Best attempted partial-view evolutionary candidate | 86.79%, died | 10/10 complete | Not released: failed L1 acceptance gate |
| User's live-learning observation | — | One completion in 285 attempts (~0.35%), then repeated earlier failures | Discovery without reliable mastery; single observed session, not a controlled benchmark |

The 20/20 figures combine ten certification runs and ten additional engine runs after retrieving the saved serialized checkpoint. The full-screen model (`network-curriculum-screen.json`) is a neural policy, not a scripted controller; its original DQN weights were optimized by episode-level evolutionary search using only L1–2. The partial candidate remains a negative result, not a delivered checkpoint. Repeated fixed-course successes demonstrate **reproducibility on these courses**, not generalisation. The full-screen file records 815,261 total decisions (800,000 original + 15,261 additional); its older `test` field and legacy curve refer to the old benchmark and must not be interpreted as L3–5 results. No new held-out success rates have been established here.

### What the Coin Picker implementation actually does (PRs #40–#52)

- `gym/platformer/game.js`: five fixed courses, four new layouts; original L1 retained. Seven actions, each held for four frames. Partial view: 10 × 8 × 3 tile channels plus five motion/position features (245 inputs); full screen: 20 × 15 × 4 channels plus four scalars (1,204 inputs). Both use MLPs (96/64 or 128/64 hidden units). Reward: newly reached distance, coins and stomps, −0.02 per decision, +30 for goal, −10 for death, −2 for stalling. The running maximum and stall counter are not fully encoded in the current observation.
- `gym/nn.js`: online and target Q networks, Adam, Huber-gradient updates, Double DQN action selection/target evaluation. Other games may still use the simpler base learner.
- `gym/platformer/learning.js`: proportional TD-error prioritization using a Fenwick tree, importance weights, ordinary n-step returns plus five-step elite returns, bounded best trajectories per world and up to four successful observation/action traces. This is a custom Rainbow-inspired learner, not an exact reproduction of Rainbow, DQfD or SIL.
- Stable acting-network weights within each episode; configurable bursts of repeated random actions; periodic greedy evaluation. After a successful trajectory, margin-based imitation trains a candidate while the visible learning loop pauses. A successful neural candidate is tested on three seeded end-to-end runs before becoming a protected per-level specialist.
- The guard evaluates a single shared candidate across its allowed courses and rejects any measured regression; after three consecutive rejections the browser restores the shared incumbent weights without discarding replay. Specialists protect particular courses but can mask shared-policy forgetting. Live play may choose a specialist; frozen evaluation must use a single shared policy without level routing. Current protected specialists are not automatically improved once certified.
- `gym/platformer/app.js` and `index.html`: six modes (frozen, scratch, warm-start × two views), clean vs adaptation learners, per-context histories, optional sound, rolling completion/greedy completion rates, hyperparameter presets, and model/tuning import/export. Browser skill memory uses IndexedDB when available. Imported specialists are re-verified; temporary replay and Adam state are not exported. Imported provenance labels are metadata, not cryptographic proof of training isolation.
- `gym/train/platformer.js` and `platformer-screen.js`: alternate L1–2 by episode; half of training attempts may start at safe positions. Validation starts at the beginning. `gym/train/dqn.js` uses a 10/10 full-start greedy completion gate on each training level before writing an eligible checkpoint; L3–5 evaluation follows selection. The CLI currently does not run the complete browser specialist/consolidation/guard schedule, so parity is an open task.

### Why success can be followed by failure

A successful trajectory is a sequence of actions under particular observations, not evidence that the current Q-network implements that sequence greedily. Epsilon-greedy exploration, delayed rewards, partial observability, correlated samples and interference from new gradients can all reduce reproducibility. Even independent 2% exploration over 400 decisions gives only 0.98^400 ≈ 0.000309 (0.031%) probability of *no* exploratory selections, not the probability of success. Bursts alter that calculation and random actions sometimes coincide with good actions. A historical best-distance line is monotonic by definition, not a monotonic learning curve.

Our observed problem is consistent with detachment/derailment (Go-Explore), distribution shift in imitation (DAgger), and catastrophic forgetting (CLEAR); these are plausible mechanisms, not individually established causal diagnoses. Every completed attempt currently triggers an extra gradient update, but no deep-RL algorithm here guarantees that every future attempt is better. Separate discovery, reproducibility, shared-policy generalisation and specialist retention in the UI and evaluation.

### Literature-to-implementation gap analysis

| Research | What the paper contributes | Current implementation / next experiment |
|---|---|---|
| DQN (Mnih 2015); Double DQN (van Hasselt 2016) | Replay/target networks; reduce overestimation through separate action selection and evaluation | Implemented Double DQN. Test motion channels or frame history instead of relying on a single snapshot; add observation-version migrations. |
| PER (Schaul 2016); Rainbow (Hessel 2018); Revisiting Rainbow (Obando Ceron & Castro 2021) | Priority sampling, bias correction and several complementary DQN extensions; relative gains depend on environment | Implemented proportional PER, fixed beta, n-step and Double DQN; not full Rainbow. Audit target finalization and mixed replay probabilities; compare components separately before adding dueling, NoisyNet and distributional heads. |
| DQfD (Hester 2018); SIL (Oh 2018) | Learn from good demonstrations alongside RL; SIL specifically exploits the learner's own higher-return experiences | Current successful-trace large-margin loss is inspired by these ideas. Retain full returns, prefer useful actions rather than all actions of a lucky run, sample recovery states, and train one shared network on successes across levels. |
| DAgger (Ross 2011) | Collect corrective labels at the states the learner actually visits | Demonstration replay alone may fail when a small error changes subsequent observations. Compare recovery-state correction using a clearly labelled training-only teacher, not an inference-time fallback. |
| Go-Explore (Ecoffet 2021) | Return to promising states before exploring beyond them | Random safe starts are not Go-Explore. Implement reproducible state archive, restore full simulator/RNG state, explore locally, and distil successes into a neural policy evaluated from normal starts. |
| Bootstrapped DQN (Osband 2016); NoisyNet (Fortunato 2018) | Temporally coherent exploration via randomized policies or learnable parameter noise | Action bursts are a cheap heuristic, not either algorithm. Test episode-level exploration and uncertainty-driven approaches against independent epsilon-greedy. |
| CLEAR (Rolnick 2019) | Replay and behavioral cloning to reduce forgetting in continual RL | Protected specialists avoid overwriting weights but do not demonstrate retained skills in the shared network. Compare balanced cross-level replay and distillation of prior policies, measuring forgetting in a single policy. |
| Procgen (Cobbe 2020); RAD (Laskin 2020); DrAC (Raileanu 2021) | Diverse generated environments and appropriate augmentations can improve generalisation | Two fixed training maps are insufficient evidence of transferable skills. Generate solvable courses and fixed disjoint seed sets. Transform observation, player/enemies and labels consistently; do not blindly delete hazards or flip directional actions. |
| Dueling DQN (Wang 2016); distributional RL (Bellemare 2017); R2D2 (Kapturowski 2019) | State-value/action-advantage factorization, return distributions, recurrent replay | Candidate architectures, not implemented. Test simple frame stacking/velocity first; CNN with parameter sharing is a sensible comparison, recurrent sequence replay if temporal ambiguity persists. |
| PPO (Schulman 2017) | Alternative on-policy actor-critic baseline | Compare a small PPO policy with vectorized environments offline. Equal environment interaction and compute reporting; do not claim PPO automatically dominates DQN. |
| Ng, Harada & Russell (1999) | Potential-based shaping under stated MDP assumptions can preserve optimal policies | Current progress/coin/stomp rewards alter the objective. Compare terminal-completion rewards and discount-consistent potential shaping; measure objective completion independently of reward. |
| Henderson (2018); Agarwal (2021) | Reproducibility, uncertainty and robust aggregate evaluation | One seeded learner and repeated deterministic rollouts are insufficient for algorithm comparison. Run a small multi-seed ablation matrix. |

### RL lab settings and portable experiments

Current Balanced preset in `learning.js`; the warm-start browser variant overrides learning rate to 1e-4, initial exploration to 0.10 and decay to 30,000 decisions. The presets are engineering starting points, not literature-optimized hyperparameters.

| Setting | Balanced | First screening values (proposed) |
|---|---:|---|
| Adam learning rate | 0.0002 | 0.00005, 0.0001, 0.0002, 0.0003 |
| Discount gamma | 0.99 | 0.97, 0.99, 0.995 |
| Initial exploration | 0.25 | 0.10, 0.25, 0.45 |
| Final exploration | 0.02 | 0.005, 0.02, 0.05 |
| Exploration decay (decisions) | 60,000 | 30k, 60k, 150k |
| After-success exploration | 0.01 | 0, 0.002, 0.01 |
| Batch size | 24 | 16, 24, 32, 64 |
| Gradient update interval | 4 | 2, 4, 8 |
| Target sync interval | 1,000 | 500, 1,000, 2,000 |
| Ordinary n-step horizon | 3 | 1, 3, 5 |
| PER alpha | 0.6 | 0, 0.4, 0.6, 0.8 |
| Importance beta | 0.4 | 0.4, 1.0, anneal 0.4→1 (proposed) |
| Elite replay fraction | 0.25 | 0, 0.15, 0.25, 0.45 |
| Imitation sample ratio | 0.5 | 0, 0.5, 1 |
| Random-action burst length | 4 | 1, 2, 4, 6 |
| Greedy verification interval (episodes) | 5 | 1, 5, 10 |
| Specialist use fraction | 0.8 | 0, 0.5, 0.8, 0.9 |

Do **not** run the full Cartesian product. First screen presets, then ablate one mechanism at a time at matched budgets and seeds, then refine the most influential parameters. The DQN-style preset disables ordinary multi-step/PER emphasis/elite imitation/specialist use, but still has stable acting weights, greedy verification and guard logic; construct a true baseline separately. Changes to gamma/horizon clear incompatible replay; changing alpha rebuilds priorities; applying settings resets Adam. Distinguish an episode-level verification from a specialist-protected episode and report shared-policy performance separately.

Use Save / load experiment to export exact float32 model/target weights, configuration, applied tuning history, imported tuning lineage, counters, visited levels, best shared checkpoint and available specialists. Tuning-only imports leave weights unchanged. Model imports require matching architecture, action space, environment version and training scope, with specialist re-verification. Export formats: `coin-picker-weights-v1` and `coin-picker-tuning-v1`. This is model portability, not a full reproducible training checkpoint: replay, successful traces, optimizer moments, RNG and environment state are not included in the JSON weight export. Browser-local skill storage is separate.

## Composable modules

Build each improvement once as a small module any game can use, then switch it on per
game. Modules live in `gym/rl/`, work in Node (for offline training) and the browser,
and don't depend on each other:

| Module | What it does | Backlog idea |
|---|---|---|
| `gym/rl/stats.js` (`GymStats`) | Interquartile mean and bootstrap confidence intervals | 6 |
| `gym/rl/motion.js` (`GymMotion.wrap`) | Wraps any environment so it also sees the previous decision's copy of chosen layers | 2 |
| `gym/rl/frontier.js` (`GymFrontier.Frontier`) | Starts some attempts just before where recent attempts ended (a light step towards Go-Explore; not full state restore) | 3 |
| `gym/rl/dueling.js` (`GymDueling.wrap`) | Swaps a DQN agent's network for a dueling one (Q = V + A − mean A) | 4 |
| `gym/rl/champion.js` (`GymChampion`) | Champion and challenger: the shown policy is only replaced by a frozen challenger that, on fixed greedy runs, is better in strict priority order (progress and never losing a cleared run, then speed, then coins/Pb). Used by Lead for All's learning modes; Super Coin Picker has its own equivalent (protected mode with the Guard in `gym/platformer/learning.js`), so converge both on one shared module. | Monotonic shown performance |
| `gym/rl/snapshot.js` (`GymSnapshot`) | Save and restore any game's full state (classes, Maps, cycles, seeded random generators) | 3 |
| `gym/rl/goexplore.js` (`GymGoExplore`) | Go-Explore: archive of cells with saved states; return, then explore; returns a move list that replays exactly | 3 |
| `gym/rl/lookahead.js` (`GymLookahead`) | Look-ahead with the simulator: one-step `plan` and a receding-horizon `Planner` (random shooting with plan reuse) | Look-ahead agent |
| `gym/rl/imitation.js` (`GymImitation`) | Sparse dataset, cross-entropy behavioural cloning, DAgger corrections from a solver | Imitation |
| `gym/lead/solver.js` (`LeadSolver`) | Lead for All's cells, scores, rollout policy and the hybrid look-ahead `Agent` (planner, plus Go-Explore search at bosses or when every plan ends in death) | — |
| `gym/rl/variants.js` (`GymVariants`) | Makes random, checked-beatable variations of a level from game-specific mutators; seeded pools keep training and validation seeds disjoint | 1 |
| `gym/platformer/variants.js` (`CoinVariants`) | Super Coin Picker's mutators for levels 1–2 (gap widths, new gaps, stone steps, brick rows, enemy and coin moves, swaps, additions and removals) and a beatable check; plays variations through a temporary extra level slot, so `game.js` is unchanged | 1 |
| `gym/lead/variants.js` (`LeadVariants`) | Lead for All's mutators (walls, gaps, new structures, clutter, robot moves, swaps and density) and a beatable check | 1 |
| `gym/train/chase-eval.js`, `chase-experiment.js`, `chase-behaviour.js` | Lantern Maze held-out evaluation (200 fixed wisp seeds, baselines), behaviour measures (jitter, danger, hunter/prey distances) and the results file for the page | — |
| `gym/rl/modes.js` (`GymModes`) | One behaviour per mode, switched by a gate on one input: `heads` (shared body, one output layer per mode) or `experts` (separate networks). Wraps a DQNAgent like `GymDueling`. Used by Lantern Maze (gate: pale timer) | — |
| `gym/rl/afterstate.js` (`GymAfterstate`) | Afterstate learning: a table (`TableAgent`) or network (`NetAgent`, replay + target copy) scores the situation each option leads to, V(afterstate), and picks the best reward + discount × V. For any game that can list its options as resulting states. Used by Brick Fall. | — |

`gym/platformer/learning.js` is used by both Super Coin Picker and Lead for All; move it
into `gym/rl/` once Super Coin Picker's lab work on it settles, so nothing in flight breaks.

## Backlog, highest yield first

| # | Idea | Games | Why we expect it to help | Evidence | Effort | Status |
|---|---|---|---|---|---|---|
| 1 | **Many procedurally generated training levels** with disjoint validation and test seeds | Super Coin Picker, Lead for All (Maze already does this) | Fixed levels encourage layout overfitting; sample diverse solvable obstacles and enemies. Retain existing game-specific splits for comparable benchmarks. | Procgen (Cobbe et al., 2020): generalisation depends on training diversity; no universal minimum number of maps. | Medium: generators using existing pieces and themes | Proposed |
| 2 | **Motion in the observation**: add the previous frame's robot and projectile layers (or their velocities) | Invaders, Super Coin Picker, Lead for All | A single snapshot does not show which way a bullet or robot is moving, so dodging is guesswork | DQN stacks the last four frames because a single frame lacks velocity (Mnih et al., 2015) | Small | Proposed |
| 3 | **Go-Explore-style starts**: archive the furthest and most novel states reached and start attempts from them | Super Coin Picker, Lead for All | Late sections and bosses are rarely reached, so they are rarely practised. The simulator can save and restore any state. | Go-Explore: remember visited states, return to promising ones, then explore (Ecoffet et al., 2021) | Small to medium | Partly done: random safe starts |
| 4 | **Audit and finish Rainbow-inspired components**: dueling heads, NoisyNet, distributional values | All | Complementary mechanisms can help, but test effects on our small environments | Rainbow (Hessel et al., 2018); Revisiting Rainbow (Obando Ceron & Castro, 2021) | Medium | Coin Picker has Double DQN, proportional PER, importance weights and n-step in shared learner; Lead and other games need separate parity checks. |
| 5 | **Data augmentation** of the grid (random shifts or crops, dropout of cells) | Maze, Super Coin Picker, Lead for All | Forces features that survive small changes, which helps on unseen levels | RAD: random crop and cutout improve Procgen generalisation, sometimes more than doubling the training levels (Laskin et al., 2020); DrAC picks augmentations automatically (Raileanu et al., 2021) | Small | Proposed |
| 6 | **Several seeds with intervals**: 3 to 5 runs per configuration, interquartile mean and bootstrap confidence intervals | All | Our differences of a few percentage points may be noise | Agarwal et al., 2021 (NeurIPS outstanding paper, `rliable`) | Small, mostly compute | Proposed |
| 7 | **Convolutional network** over the grid instead of a flat MLP | Snake, Maze, Invaders, Super Coin Picker, Lead for All | The same robot means the same thing anywhere on screen, which should transfer to new layouts | DQN's convolutional network; Procgen also finds larger models generalise better | Large: needs a conv layer in `gym/nn.js` and a JS training loop fast enough | Proposed |
| 8 | **Train longer** (10M+ moves offline) | All | We train for 1–2M moves; published agents use 25M–200M | Procgen trains for 200M steps; DrAC reports at 25M | Small, compute only | Proposed |
| 9 | **Partial versus full view** as a deliberate experiment, at equal training budget and seeds | Super Coin Picker, Lead for All | Smaller inputs learn faster but see less. Which generalises better? | Our own early result on Lead for All; Super Coin Picker's attention maps | Small | Running |
| 10 | **Reward checks**: compare progress-only, score-only and mixed rewards, and log what the agent actually does (e.g. how often it uses grenades) | All | Reward shaping can produce unintended behaviour | Our own finding: the level-1 agent throws grenades almost only at bosses | Small | Proposed |
| 11 | **Wisp heading and n-step returns for Lantern Maze** | Lantern Maze | The network (80% eaten, 13% cleared) is behind a hand-written rule (84%, 51%). Its 22 inputs give distances but not which way each wisp is moving, so a wisp walking away looks as dangerous as one closing in; deaths are delayed rewards a one-step target propagates slowly | Motion matters (idea 2; Mnih et al., 2015); n-step returns speed up credit assignment (Rainbow, Hessel et al., 2018). Our own runs: 0.6M and 1.5M moves give the same validation (0.83–0.85), so more of the same training is not the bottleneck | Small | Proposed |
| 13 | **Lantern Maze: routes + window in one network, and select checkpoints on clears too** | Lantern Maze | The window (with wisp motion) eats most but never clears; routes clear but dodge worse. Together they cover each other's gap. Validation share eaten ranked the never-clearing window higher, so add clear rate to the validation score | Our routes-vs-window experiment (Dec 2026) | Small | Tried: eats most, clears less than routes |
| 14 | **Lantern Maze: last-move input, more seeds and longer** | Lantern Maze | The only change that cut back-and-forth jitter (13% → 9%) without costing score, from one seed | Our behaviour experiments (Dec 2026) | Small | Done: 2 seeds, shipped (reversals 13% → 6%) |
| 15 | **Mode-gated network: separate hunter and prey heads, switched by the pale timer** | Lantern Maze, any game with power-ups | The user wants two distinct behaviours; no network so far closes in on pale wisps (they stay closer to dangerous ones). One shared set of weights has to learn opposite responses to the same wisp inputs depending on one timer input. Gating by mode makes that structure explicit. Also check whether hunting is worth it under the current rewards (+10 per pale wisp vs +1 per seed) | Mixture-of-experts gating (Jacobs et al., 1991); options / sub-policies (Sutton, Precup & Singh, 1999) | Medium | Tried: no hunting; the rules don't reward it |
| 16 | **Lantern Maze: make hunting worth it** (escalating pale-wisp reward 10, 20, 40, 80 within one lantern, as in the arcade original; or fewer lanterns) | Lantern Maze | Under the current rewards chasing pale wisps doubles wisps eaten but halves clears for the same return, so not hunting is the rational policy; a hunter/prey split can only appear if the game rewards it. Changes the game, so it needs the owner's call | Our one-brain-or-two experiment (Dec 2026) | Small | Proposed |
| 12 | **Harder Brick Fall** (no 500-brick cap, or a 10-wide well with garbage rows) | Brick Fall | The afterstate network clears 246 of the 250 rows the cap allows on unseen brick sequences, so the benchmark is saturated and cannot separate better agents | Our own result; Tetris RL literature uses uncapped games or lines-per-game over long runs (e.g. Gabillon, Ghavamzadeh & Scherrer, 2013) | Small | Proposed |

### Immediate engineering/research priorities (Coin Picker; apply to Lead when appropriate)

These P0 items precede expensive training sweeps. They are code-review findings or proposed experiments, not completed fixes.

| Priority | Idea | Concrete implementation and acceptance test | Evidence / motivation | Effort | Status |
|---|---|---|---|---|---|
| P0 | **Correct ordinary n-step replay semantics** | In `Learner.remember`, the base call may update before pending multi-step targets are finalized. Queue transitions until horizon/terminal, insert once, handle explicit truncation/switch/reset without crossing episode boundaries. Compare hand-calculated discounted returns, terminal flags and ring wrap. | Current code inspection; Rainbow | Small | Partial implementation; audit needed |
| P0 | **Make PER correction precise and observable** | Log priority histogram, effective sample size and sampling fractions; verify Fenwick sampling against known distributions. Current within-batch normalization and unweighted elite mixture are not an exact globally corrected uniform-replay estimator. Compare beta annealing and fixed beta; report mixture distribution explicitly. | Schaul; current implementation | Small | Implemented approximation; ablation pending |
| P0 | **Fix evaluation/training accounting** | Separate historical best, live practice, shared greedy, specialist greedy, and holdout scores. Log active policy ID, epsilon/burst and attempt type. A verified specialist completing a course must not inflate evidence that the shared network mastered it. Log validation decisions and gradient count. | Observed 1/285 completion; Agarwal | Small | Partial UI; needs dedicated shared-policy curve |
| P0 | **Reproduce experiment end-to-end** | Seed browser initialization, action RNG, replay sampling, environment and evaluator independently; save run manifest (commit, level seed, observation/action schema, reward definition, all settings, evaluation budget). Add automated browser UI/import/download smoke test. | Henderson; Agarwal; current exports | Small–medium | Exact weight round-trip tested; full replay and browser verification pending |
| P0 | **Separate selection, certification and held-out test** | Select on training/validation only; for generated environments use independent validation seeds. Lock configs/checkpoint before final L3–5 evaluation. Repeatedly tuning after observing test performance contaminates that test set: reserve fresh test seeds. | Procgen; existing gate | Small | Fixed-course isolation implemented; protocol expansion needed |
| P1 | **State-return curriculum (Go-Explore inspired)** | Build training-only archive keyed by level, progress band, player motion and hazard context; retain RNG, enemies, coins, timers and other mutable state. Sample frontier states and replay starts; demonstrate exact restoration. Measure unique bins and full-start clearance. Never use privileged restore at test time. | Ecoffet; current safe starts | Medium | Proposed |
| P1 | **Consolidate the shared policy** | Retain diverse successes and near-success recoveries across levels with discounted returns. Apply margin loss / return-filtered self-imitation or Q/logit distillation from protected specialists; accept shared candidates based on per-course greedy performance and held-out-free validation. Do not force all updates to improve every level instantly: compare Pareto archive and periodic promotion. | DQfD, SIL, CLEAR, DAgger | Medium | Specialist consolidation done; shared consolidation not benchmarked |
| P1 | **Fix consolidation retry and throughput** | Instrument candidate fit steps and verification failures, expose progress while gameplay pauses. Bound attempts, avoid repeatedly fitting a failing candidate without new data, validate imported specialists before trust. Re-check offline vs browser paths: CLI passes no Env to Learner and does not tick the consolidation state machine. | Current code inspection | Small–medium | Proposed |
| P1 | **Observation state and temporal consistency** | Compare velocity/motion channels, jump-held/cooldown, sub-tile position and relevant timers or frame stacks; preserve consistent schema and add new version rather than silently changing checkpoint inputs. Audit partial/full features for missing state (including enemy direction and progress-dependent reward). | DQN, R2D2; code review | Medium | Proposed |
| P1 | **Certified partial-view checkpoint** | Warm-start, train on balanced L1–2/full and safe starts; try the above fixes; evaluate serialized weights 10/10 on each normal start, zero exploration. Preserve legacy checkpoint until both pass. Then measure L3–5 once on locked weights. | Failed partial candidate at 86.79% L1 | Compute + medium | Open |
| P2 | **Model portability v2 and experiment comparison** | Export optional compressed replay/elite demos, Adam state, RNG state, actual steps, training manifest and version; import into matching schema, verify output parity and deterministic continuation. Add file checksum and clear distinction between trusted local verification and claimed metadata. Compare multiple saved runs on same chart. | PR #52; reproducibility literature | Medium | Weights/settings import/export done; full resume proposed |
| P2 | **Alternative architecture/algorithm** | Compare spatial CNN + scalar features with matched parameter/compute budgets; dueling head, distributional targets or recurrent replay as separate ablations; PPO offline as a separate baseline. | Rainbow, Dueling, C51, R2D2, PPO | Large | Proposed |

### Practical experiment sequence

1. **Correctness gate:** finalize n-step targets before learning; test terminal vs truncation, priority sampling and serialization. Keep game mechanics unchanged. Record unit/integration tests in the log.
2. **Baseline:** legacy uniform-replay Double DQN; enhanced DQN with no imitation/specialists; balanced preset; consolidation preset; exploration preset. Run both observation types with the same predeclared training seeds (e.g. 7, 17, 37, 61, 89), interaction budgets and full-start evaluation schedule. Scratch vs warm-start are different experimental arms.
3. **Ablations:** PER on/off, n=1 vs 3/5, success imitation on/off, bursts=1 vs 4, state-return starts on/off, specialist routing on/off (report separately). Start with affordable 100k-decision screening, extend promising configurations to 800k, 2M and beyond only when justified. Report gradient updates and time; do not compare raw decisions to Atari frames without conversion.
4. **Generalisation:** add procedural levels in stages (e.g. 10, 50, 200, 500 distinct train seeds; counts are hypotheses), prove solvability with a verifier, preserve independent validation/test pools. Track local hazard success (pit crossing, obstacle jumps, enemy encounters), full-start clear rate, progress IQM and uncertainty. No new hyperparameter choice based on final held-out levels.
5. **Retention:** train on one group, adapt on another; evaluate the same shared weights on earlier groups before/after adaptation. Report forgetting per group (previous best minus current performance), improvement and forward transfer relative to scratch. Separately report the specialist ensemble; it is a useful deployment strategy, not proof of universal policy learning.
6. **Release:** preserve prior checkpoints, publish only reproducibly certified artifacts with source commit, exact weights/config, scope, run logs and test procedure. A passing training-course gate is necessary for our target, not evidence of robust unseen-course performance.

## Adding an idea (template)

```
| N | **Short name**: what to change | Which games | Why it should help here | Source (paper, link or our own experiment) | Small / Medium / Large | Proposed |
```

Rank it by expected gain on the unseen test level divided by effort. Move it into the
experiment log once tried, with the result and the commit or pull request.

## Experiment log

| Date | Change | Result | Where |
|---|---|---|---|
| 2026-12-13 | Lead for All agent, level 1, 9 actions, jump released after 3 frames | Stuck at 42 tiles: short hops could not climb the first wall | Fixed before merge |
| 2026-12-13 | Jump held for the whole move, retrained on level 1 (1M moves) | 91 of 173 tiles, clears level 1 in 20% of attempts | PR #43 |
| 2026-12-13 | Trained on levels 1–4 (2M moves), level 5 held out | 22% on training levels, 6% on level 5: no better than level-1-only on the unseen level | PR #47 |
| 2026-12-13 | Second generation: 13 actions, inventory inputs, partial (10 × 8) vs full (20 × 16) view, levels 1–4, 2M moves each, one seed | Test level 5 (IQM over 10 runs): full 21% [14–24], partial 7% [6–12], runner 10%, random 6%. Training levels: full 27%, partial 26%. Partial learned faster early; full generalised better. | Lead v2 PR |
| 2026-12-13 | Five Coin Picker courses and RL audio; original course parity | Four new layouts traversable by rule-based engine playtests; 2,000 baseline moves unchanged; no claim of neural mastery | [#39](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/39), [#40](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/40) |
| 2026-12-13 | Frozen, scratch and transfer modes; L1–2 curriculum / L3–5 holdout | Exact checkpoint clone and frozen-weight preservation; 653 curriculum checks; full offline retraining not complete | [#41](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/41), [#42](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/42) |
| 2026-12-13 | Baseline checkpoint evaluation, 5k additional RL decisions each, release gate | Neither view cleared both courses; gate rejected both without overwriting files | [#44](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/44) |
| 2026-12-13 | Elite replay, continual learning, regression guard | 38 checks passed on memory/update/guard behavior; no long-run convergence evidence | [#45](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/45) |
| 2026-12-13 | Reward-guided evolutionary fine-tuning | Full-screen 20/20 each L1–2; partial candidate 10/10 L2, ~87% L1; partial not shipped | [#46](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/46) |
| 2026-12-13 | User-observed live failure to consolidate | One clear in 285 attempts (~0.35%); historical maximum hid low repeatability; no controlled causal attribution | User screenshot / session report |
| 2026-12-13 | Skill consolidation, protected neural specialists, browser-local persistence | 26 assertions; real full-view L1–2 replay after destroying working weights and export/import; toy lucky-run consolidation. Real browser IndexedDB not tested; specialist retention differs from shared mastery | [#48](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/48) |
| 2026-12-13 | PER, n-step, exploration bursts, 17 controls, model + tuning portability | 42 assertions: arithmetic, real environment smoke learning, exact Float32 round-trip, tuning history, invalid file rejection. No controlled improvement curve; browser file UI unverified | [#52](https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/pull/52) |
| 2026-12-13 | Lead v3: practise on 200 random variations per training level (arm A); arm B adds motion, dueling and frontier starts; full view, 2M moves, one seed each | Level 5 IQM: fixed-level v2 21% [14–24], A 20% [16–24], B 13% [13–13]. New variations of 1–4: v2 20%, A 21%, B 19%. Fixed 1–4: v2 26%, A 31%, B 26%. No clear generalisation gain yet; B's combined changes hurt. Next: bolder variations, 3+ seeds, one idea at a time. | Lead v3 PR |
| 2026-12-13 | Bold variations (strength 2: splices, robot mixes, bridged gaps; 1,000 per level) vs fixed levels, full view, 2M moves, **3 seeds each** | IQM across runs [95% bootstrap]: level 5 (unseen) bold 19% [17–24] vs fixed 16% [13–21]; new bold variations of 1–4: 18% [16–19] vs 15% [14–16]; fixed 1–4: 26% [22–28] vs 27% [26–29]. Small, consistent generalisation gain with a slight loss on the training levels; intervals overlap on level 5. | Bold results PR |
| 2026-12-19 | **Lantern Maze** (new maze chase): Double DQN, 22 inputs (per direction: wall, closeness of nearest seed, lantern, wisp, pale wisp; plus pale timer and seeds left), 64-64, 3 seeds (0.6M, 0.6M, 1.5M moves); checkpoint by validation (wisp seed 999); test on 200 other wisp seeds | Validation 0.83 / 0.83 / 0.85 maze eaten. Test (eaten, cleared): seed 7 83% / 15%, seed 11 79% / 32%, seed 23 80% / 13%. Shipped seed 23 (best validation; test not used to choose). Baselines on the same test: random 7% / 0%, nearest-seed chaser 49% / 6%, hand-written seed-and-flee rule 84% / 51%. Lookup tables in the browser (3 runs × 3,000 attempts, learning rate 0.05, discount 0.8): seeing wisps within 5 steps ~46% eaten, blind ~11%; learning rate 0.2 with discount 0.95 was unstable (death penalty noise) | Lantern Maze + Brick Fall PR |
| 2026-12-19 | **Lantern Maze: routes vs window.** Same Double DQN, rewards and 600k-move budget, seeds 7 and 11 per arm. Routes: 22 inputs (per-direction corridor distances), 64-64. Window: 9 × 9 window around the hero in 5 layers (walls, seeds, lanterns, wisps, pale wisps) + the wisp layer a move ago (`GymMotion`) + pale timer, seeds left, nearest-seed direction = 492 inputs, 128-64. Checkpoint by validation; test on wisp seeds 20000–20199 (`gym/train/chase-eval.js`) | Maze eaten (test): window 87% / 87%, routes 83% / 79%. Mazes cleared: window **0% / 0%**, routes 14% / 32%. Window attempts last ~330 moves vs ~190 and 197/200 end caught with a median of 11 seeds left: it dodges well up close but cannot find the last seeds outside its view (direction only, no distance). Validation (0.88–0.89 vs 0.83) ranked the window first, so share eaten alone is a misleading selection metric here | Routes vs window PR |
| 2026-12-19 | **Lantern Maze: routes + window ("both", 514 inputs, 128-64)**, 600k moves, seeds 7 and 11, checkpoints on 0.5 × eaten + 0.5 × cleared. Control: window retrained with the same rule | Both: 89% / 88% eaten, 12.5% / 2% cleared, fewest seeds left behind (4.8 per 100 moves). Window with the clears rule picked the identical checkpoint (no checkpoint ever cleared), so the rule is not what holds the window back. More inputs did not combine into more clears at this budget | Routes + window PR |
| 2026-12-19 | **Lantern Maze behaviour** (user report: back-and-forth jitter, hugging dangerous wisps, no hunter vs prey modes). New `gym/train/chase-behaviour.js` on the 200 held-out attempts: reversals, moves within 3 steps of a dangerous wisp, mean distance to pale vs dangerous wisps, seeds left near walked cells | Confirmed: routes 11–13% reversals, 15% near danger, pale wisps 9.3–9.8 steps vs dangerous 6.1–6.3 (closer to the dangerous ones: no hunter mode); window 18% / 35%; both 10–12% / 30%. **Fixes tried (seed 7, 600k each):** routes2 (+ last move, wisp-closing flags, straight 8-step danger scale) with Ng et al. (1999) potential shaping: jitter 7%, near danger 9–12%, but eats only 63% and leaves twice the seeds; same inputs without shaping 60%; dropping any single new input still 44–57%; dropping all three 81% / 16% (recovers). Original inputs + shaping (wisp weight 3): 84% / 15%, behaviour unchanged; weight 1: 80% / 10%. **Original inputs + last move only: 81% / 14.5%, reversals 8.7% (down from 13%)**: the one change that cut jitter without hurting. Nothing produced a hunter mode | Routes + window PR |
| 2026-12-19 | **Lantern Maze: one brain or two** (`gym/rl/modes.js`, gate = pale timer). Inputs: 22 route numbers + last move (26). Arms: one MLP 64-64; two heads (shared 64-64 body, prey and hunter output layers); two experts (separate 64-64 MLPs). 600k moves, seeds 7 and 11, checkpoints on 0.5 × eaten + 0.5 × cleared | One network 84% / 83% eaten, 27% / 16% cleared, reversals 8% / 6%; two heads 85% / 76%, 17% / 18%; two experts 75% / 75%, 12% / 11%. **No arm hunts**: pale-wisp distance 8.8–9.8 vs dangerous 6.0–6.6 in all six. Cause is the rules: a hand-written seed-and-flee rule that also chases pale wisps eats 5.7 wisps an attempt (vs 2.6) but clears 27% (vs 50%), same total reward (145 vs 144); wisps are pale for ~47% of moves, so hunter data is not scarce. Networks already eat ~3.2 pale wisps an attempt opportunistically. Shipped: the one-network last-move model as the page's main route network (validation pick, seed 11: 83% / 16%, reversals 6%, vs 80% / 13%, 13% before); the two-heads model (seed 7) as "two modes" | One brain or two PR |
| 2026-12-19 | **Brick Fall** (new falling-block puzzle, 8 × 16 well, 7-bag, 500-brick cap): afterstate TD(0) network, 16 inputs (rows cleared, holes, aggregate height, bumpiness, max height, wells, row and column transitions, 8 column heights), 32-32-1, 150k bricks, one seed; checkpoint by 10 validation sequences, test on 20 different sequences | Test: 245.7 rows per game (cap 250), every test game survived all 500 bricks. Take-off came after ~500 games (~25k bricks) once exploration ended. Baselines: random 0.05 rows, hand-written linear rule (−0.51 height, −0.36 holes, −0.18 bumpiness, +0.76 lines) 194 rows (20 other sequences). Lookup tables (3 runs × 600 games): height-only (16 buckets) 9 rows, holes-and-bumps (~180 buckets) 5 rows: more buckets learned slower. Benchmark is saturated: see backlog 12 | Lantern Maze + Brick Fall PR |
| 2026-12-19 | Snake: wide-view network beside the 7 × 7 one. Inputs (307): 11 × 11 window, whole board as 13 × 13 blocks of 3 × 3 (egocentric), flood-fill room and tail reachability after each move, tail position, apple/heading/length. MLP 307→128→64→4, same rewards and DQN settings, same budgets (walls 1.5M, wormholes 600k moves), seed 7, one run each | 500 fresh greedy test games: walls **76.0** (median 77, best 114) vs 7 × 7 net 39.0 (best 73); wormholes **87.2** (median 89, best 121) vs 54.6 (best 95). Fixes the late-game self-trap that a local window cannot see. One seed only: run 3+ seeds and an ablation (board view alone vs flood-fill inputs alone) before attributing the gain. Trainer now saves its best checkpoint to `<output>.partial` during training. | Snake wide-view PR |
| 2026-12-19 | Snake wide view, version 2 (replaces the version above on the page, at Pablo's request): one egocentric window, one square per board square, always showing the whole board (39 × 39 walls, 21 × 21 wormholes): body 1, tail 0.5, apple −1, wall line 1, beyond the wall 0; plus room/tail-reachability after each move and apple/heading/length. Half the training games start with a snake 10–199 long (random stretch of a zigzag); validation and test games start normally. 1536 (walls) / 456 (wormholes) → 128 → 64 → 4, compact replay, same budgets, seed 7 | 500 fresh greedy test games: walls **67.1** (median 69, best 111) vs version 1 76.0 vs 7 × 7 39.0; wormholes **95.1** (median 98, best 141) vs version 1 87.2 vs 54.6. Two changes at once (view and long starts): ablate. Walls probably under-trained for 1.5k inputs; next: a convolutional first layer (weights shared across squares, suits a 1:1 grid), longer budget, 3+ seeds. | Snake wide-view v2 PR |

### Test course version 6 (Coin Picker)

Levels 3–5 were replaced by distinct hand-authored obstacle grammars: Frostpeak Pass (elevated terraces and suspended bridges), Moonlit Ruins (ceiling-constrained halls, brick passages and enemy chambers), and Ember Citadel (isolated platforms and a high fortress finish). The L1–2 training maps, physics and observation schema are unchanged. Engine-only planning and route replay cleared the three new courses in 294, 320 and 362 decisions respectively; these are feasibility checks, not trained neural policy results. 2,000 training-environment parity checks passed, and the certified full-screen checkpoint still cleared L1 and L2. Prior v5 test-world scores must not be pooled with v6 scores. Browser adaptation memory is versioned separately; clean L1–2 memory and compatible clean model exports remain usable. Visual browser QA is pending.

### Intentional jumping: reward shaping and behavioural efficiency

The objective is to complete unfamiliar courses reliably, quickly and with high gameplay score. Jumping has an opportunity cost: while airborne the player cannot initiate another ordinary jump and has less control over momentum. Jumping on a completely clear flat corridor may add risk without increasing score or progress. The goal is **not** to minimize all jumps or to hard-code a movement policy.

Implemented in `platformer/game.js` and the shared learning/UI code:
- Count actual takeoff events, not jump-button presses, and conservatively flag avoidable jumps when the nearby ground is flat and supported, with no overhead obstacle, gap, live enemy (including an approaching shell), elevated uncollected coin or nearby goal in the inspected envelope. Ground-level coins remain collectible by walking. Ambiguous situations are exempt.
- New live-training hyperparameter `jumpPenalty` in [0,1], default 0.15 reward units per flagged takeoff; DQN-style baseline and legacy imported settings use 0. This is a heuristic auxiliary cost, not a proof that a jump is unnecessary or a policy-invariant potential-based shaping term. No action is masked and no physics or observation schema changed. The simulator can inspect hazards beyond the partial-view observation; investigate reward/observation ambiguity during ablations.
- Store the flag alongside new successful demonstration transitions; skip known avoidable takeoffs in imitation when the penalty is active. Existing demonstrations without flags and certified specialist policies may still contain inefficient behaviour; do not infer that mastery of completion implies optimal efficiency. Changing the penalty clears incompatible reward replay and elite returns while retaining learned weights and protected skills.
- Show flagged takeoffs / total takeoffs over the last 20 attempts, including frozen runs. The shared-policy guard, when the penalty is positive, compares completed-run utility using game score plus its existing remaining-time bonus minus 200 × jumpPenalty × flagged takeoffs, while preserving course progress. The CLI uses completion-dominant validation with the same score/time/jump trade-off among clears. 200 converts reward units to a coin's score scale; the coefficient is an engineering hypothesis. Configure offline with `COIN_JUMP_PENALTY=0` for an ablation.
- Frozen weights, manual play and the L1–5 layouts remain unchanged. The environment version is still course-v6; new offline artifacts carry rewardVersion intentional-jumps-v1. Legacy tuning files migrate to zero penalty.

Engine checks: 766 assertions passed, including synthetic flat-terrain, obstacle, pit, enemy, elevated-coin and goal scenarios for both observation types, held-button accounting, reward-only differences, exact frozen trajectory parity, configuration migration and replay invalidation. The existing full-screen checkpoint cleared L1 (313 decisions, 23 takeoffs, 0 flagged) and L2 (417 decisions, 29 takeoffs, 0 flagged). These counts measure this conservative classifier, not proof that every jump was optimal. No new model has been trained to convergence with this reward.

**Next experiment:** compare jumpPenalty = 0, 0.05, 0.15, 0.30 at matched seeds and interaction budgets, report shared greedy completion, score excluding time bonus, completion time, jump counts, flagged jumps per 100 decisions and unnecessary-jump rate on successful episodes separately. Compare hazard-specific success and aerial deaths; avoid rewarding inaction or fewer jumps at the expense of completion. Test procedural environments with variable flat stretches and randomly placed hazards/coins, and later improve the heuristic via observation-consistent hazard prediction and learned counterfactual value of jumping. A lower jump count alone is not success.

### Protected fine-tuning: completion, progress, time, coins (v19)

**Objective hierarchy:** preserve completion first; for incomplete runs maximize furthest progress; for completed runs minimize decisions to goal, then maximize coins, then gameplay score. The comparison is lexicographic, per course, not a weighted average: a coin gain cannot offset a slower clear, and a gain on one course cannot hide a regression on another. Faster clears may trade away coins under this strict speed-first ordering.

The pre-trained browser fine-tuning modes now show a protected shared incumbent, with fixed weights and no exploration. A separate off-screen candidate collects experience; its training reward uses a stronger goal bonus (+60), stronger death penalty (-20), per-decision time cost (0.05), and smaller coin/stomp rewards (0.10/0.05). These are experimental shaping coefficients, not the actual promotion rule. Every five candidate episodes, evaluate a frozen candidate against the incumbent from full starts on both training courses (or all five courses in explicit adaptation mode), using the same deterministic simulator randomness. Promote only if every evaluated course is at least as good and one improves. After three rejected evaluations, reset working weights to the incumbent while retaining replay. Candidate failures do not pollute the visible policy chart. Protected fine-tuning does not select level-specific specialist weights. Exports put incumbent weights first and experimental weights separately. Offline warm-start checkpoint selection also compares each seeded run to the initial checkpoint and subsequent accepted checkpoint; it must satisfy the existing completion gate.

**Engine verification:** 118 assertions; the saved full-screen policy cleared L1 in 313 decisions (20.87 simulated seconds, 28 coins) and L2 in 417 decisions (27.8 simulated seconds, 36 coins). A deliberately destroyed candidate was rejected, identical weights were not promoted, and the incumbent continued to clear L2. The comparator rejected lost progress, lost completion, slower clears and fewer coins at equal speed. Physics parity tested under both reward schemes. No new trained improvement or guarantee on novel states; browser integration and long-run sample efficiency remain unverified. Strict per-course monotonic promotion can be conservative and slow; compare against tolerance/Pareto alternatives only as separate experiments.

### Lead for All: look-ahead agent reaches 100% on training levels (Dec 2026)

- **Go-Explore** (`gym/rl/goexplore.js` + `gym/lead/solver.js`) solves every training level from start to clear, bosses included; solutions replay exactly from snapshots. Levels 1 and 3 need about 400k simulator steps, level 2 about 474k, level 4 about 877k.
- **Plain look-ahead (MPC planner, horizon 40, 24 samples)** clears levels 1–2 but dies in boss fights: every sampled future ends in death near the Mammoth, Hydra and Core. A longer horizon (70/96) did not help.
- **Hybrid look-ahead agent** (`LeadSolver.Agent`): MPC while running, then a Go-Explore search from the exact current state when a boss fight starts or when every visible plan dies. Result on 5 evaluation seeds per level (1001–1005, not the seeds used to build anything): **level 1 5/5, level 2 5/5, level 3 5/5, level 4 5/5 = 100% of training levels.** Wall time 34–136 s per level batch on 2 CPU cores.
- **Behavioural cloning from raw Go-Explore demos failed** (action accuracy 0.57, 0/20 clears): the demos are noisy. Next: use the hybrid agent as the DAgger expert on the network's own states (`gym/train/lead-imitate.js`), so the pure network learns from clean, consistent labels.
- Level 5 (unseen) with the hybrid agent: evaluation still running at the time of writing; the plain planner reached the Core boss but died there.

## References

- Mnih et al. (2015). Human-level control through deep reinforcement learning. *Nature* 518.
- Hessel et al. (2018). Rainbow: Combining improvements in deep reinforcement learning. AAAI. arXiv:1710.02298
- Cobbe et al. (2020). Leveraging procedural generation to benchmark reinforcement learning. ICML. arXiv:1912.01588
- Laskin et al. (2020). Reinforcement learning with augmented data. arXiv:2004.14990
- Raileanu et al. (2021). Automatic data augmentation for generalization in deep RL. arXiv:2006.12862
- Ecoffet et al. (2021). First return, then explore. *Nature* 590.
- Agarwal et al. (2021). Deep reinforcement learning at the edge of the statistical precipice. NeurIPS. arXiv:2108.13264

### Additional primary research for Coin Picker

- van Hasselt, Guez & Silver (2016). [Deep Reinforcement Learning with Double Q-learning](https://arxiv.org/abs/1509.06461). AAAI.
- Schaul et al. (2016). [Prioritized Experience Replay](https://arxiv.org/abs/1511.05952). ICLR.
- Hester et al. (2018). [Deep Q-learning from Demonstrations](https://arxiv.org/abs/1704.03732). AAAI.
- Oh et al. (2018). [Self-Imitation Learning](https://proceedings.mlr.press/v80/oh18b.html). ICML.
- Ross, Gordon & Bagnell (2011). [A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning](https://proceedings.mlr.press/v15/ross11a.html). AISTATS (DAgger).
- Rolnick et al. (2019). [Experience Replay for Continual Learning](https://proceedings.neurips.cc/paper_files/paper/2019/hash/fa7cdfad1a5aaf8370ebeda47a1ff1c3-Abstract.html). NeurIPS (CLEAR).
- Osband et al. (2016). [Deep Exploration via Bootstrapped DQN](https://arxiv.org/abs/1602.04621). NeurIPS.
- Fortunato et al. (2018). [Noisy Networks for Exploration](https://arxiv.org/abs/1706.10295). ICLR.
- Wang et al. (2016). [Dueling Network Architectures for Deep Reinforcement Learning](https://proceedings.mlr.press/v48/wangf16.html). ICML.
- Bellemare, Dabney & Munos (2017). [A Distributional Perspective on Reinforcement Learning](https://proceedings.mlr.press/v70/bellemare17a.html). ICML.
- Kapturowski et al. (2019). [Recurrent Experience Replay in Distributed Reinforcement Learning](https://openreview.net/pdf/387fb2fcee8f74c53cf707a9856f40c458f33933.pdf). ICLR (R2D2).
- Obando Ceron & Castro (2021). [Revisiting Rainbow: Promoting more Insightful and Inclusive Deep Reinforcement Learning Research](https://proceedings.mlr.press/v139/ceron21a.html). ICML.
- Schulman et al. (2017). [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347).
- Henderson et al. (2018). [Deep Reinforcement Learning that Matters](https://arxiv.org/abs/1709.06560). AAAI.
- Ng, Harada & Russell (1999). [Policy Invariance under Reward Transformations: Theory and Application to Reward Shaping](https://people.eecs.berkeley.edu/~pabbeel/cs287-fa09/readings/NgHaradaRussell-shaping-ICML1999.pdf). ICML.

### Linked foundational references (also listed above)

[DQN](https://www.nature.com/articles/nature14236) · [Rainbow](https://arxiv.org/abs/1710.02298) · [Procgen](https://proceedings.mlr.press/v119/cobbe20a.html) · [RAD](https://arxiv.org/abs/2004.14990) · [DrAC](https://arxiv.org/abs/2006.12862) · [Go-Explore](https://www.nature.com/articles/s41586-020-03157-9) · [Statistical Precipice / rliable](https://agarwl.github.io/rliable/).

Research record: literature and source-code inspection on 2026-12-13, based on repository main at `bdf8384f5e2146040e765b8efdcd0dee25a22871`. This is a living engineering review, not a systematic literature review or a new benchmark run.
