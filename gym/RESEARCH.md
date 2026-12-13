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
- **Metric.** Percentage of the way to the boss arena from the start, one life, greedy
  policy (no exploration). Also report the share of attempts that clear the level.
- **Baselines.** Always report random presses and the hand-written runner in
  `gym/train/lead-eval.js` next to any network.
- **Seeds.** One training run is an anecdote. Aim for 3 to 5 seeds per configuration and
  report the interquartile mean with a confidence interval (Agarwal et al., 2021).
- **Same code as the page.** Train with `gym/train/dqn.js` and the adapters in
  `gym/train/`, which use the exact environment and network code the browser runs.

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

## Backlog, highest yield first

| # | Idea | Why we expect it to help | Evidence | Effort | Status |
|---|---|---|---|---|---|
| 1 | **Many procedurally generated training levels**, keeping the five hand-made levels as tests | Four levels is far too few to generalise; agents memorise them. This is the biggest lever on the unseen level. | Procgen: agents need roughly 500–1,000 training levels before they generalise to new ones, and overfit strongly to small training sets (Cobbe et al., 2020) | Medium: a level generator in `stages.js` built from the existing pieces, themes and enemy mixes | Proposed |
| 2 | **Motion in the observation**: add the previous frame's robot and projectile layers (or their velocities) | A single snapshot does not show which way a bullet or robot is moving, so dodging is guesswork | DQN stacks the last four frames because a single frame lacks velocity (Mnih et al., 2015) | Small | Proposed |
| 3 | **Go-Explore-style starts**: archive the furthest and most novel states reached and start attempts from them | Late sections and bosses are rarely reached, so they are rarely practised. The simulator can save and restore any state. | Go-Explore: remember visited states, return to promising ones, then explore (Ecoffet et al., 2021) | Small to medium | Partly done: random safe starts |
| 4 | **Finish Rainbow**: dueling heads, n-step returns in offline training, noisy nets, distributional values | Each fixes a different failure mode; together they beat any single one | Rainbow (Hessel et al., 2018); its ablations rank prioritised replay and multi-step returns as the most important parts | Medium | Double DQN done. Prioritised replay and best-run replay only in the browser learners (`gym/platformer/learning.js`). |
| 5 | **Data augmentation** of the grid (random shifts or crops, dropout of cells) | Forces features that survive small changes, which helps on unseen levels | RAD: random crop and cutout improve Procgen generalisation, sometimes more than doubling the training levels (Laskin et al., 2020); DrAC picks augmentations automatically (Raileanu et al., 2021) | Small | Proposed |
| 6 | **Several seeds with intervals**: 3 to 5 runs per configuration, interquartile mean and bootstrap confidence intervals | Our differences of a few percentage points may be noise | Agarwal et al., 2021 (NeurIPS outstanding paper, `rliable`) | Small, mostly compute | Proposed |
| 7 | **Convolutional network** over the grid instead of a flat MLP | The same robot means the same thing anywhere on screen, which should transfer to new layouts | DQN's convolutional network; Procgen also finds larger models generalise better | Large: needs a conv layer in `gym/nn.js` and a JS training loop fast enough | Proposed |
| 8 | **Train longer** (10M+ moves offline) | We train for 1–2M moves; published agents use 25M–200M | Procgen trains for 200M steps; DrAC reports at 25M | Small, compute only | Proposed |
| 9 | **Partial versus full view** as a deliberate experiment, at equal training budget and seeds | Smaller inputs learn faster but see less. Which generalises better? | Our own early result on Lead for All; Super Coin Picker's attention maps | Small | Running |
| 10 | **Reward checks**: compare progress-only, score-only and mixed rewards, and log what the agent actually does (e.g. how often it uses grenades) | Reward shaping can produce unintended behaviour | Our own finding: the level-1 agent throws grenades almost only at bosses | Small | Proposed |

## Adding an idea (template)

```
| N | **Short name**: what to change | Why it should help here | Source (paper, link or our own experiment) | Small / Medium / Large | Proposed |
```

Rank it by expected gain on the unseen test level divided by effort. Move it into the
experiment log once tried, with the result and the commit or pull request.

## Experiment log

| Date | Change | Result | Where |
|---|---|---|---|
| 2026-12-13 | Lead for All agent, level 1, 9 actions, jump released after 3 frames | Stuck at 42 tiles: short hops could not climb the first wall | Fixed before merge |
| 2026-12-13 | Jump held for the whole move, retrained on level 1 (1M moves) | 91 of 173 tiles, clears level 1 in 20% of attempts | PR #43 |
| 2026-12-13 | Trained on levels 1–4 (2M moves), level 5 held out | 22% on training levels, 6% on level 5: no better than level-1-only on the unseen level | PR #47 |

## References

- Mnih et al. (2015). Human-level control through deep reinforcement learning. *Nature* 518.
- Hessel et al. (2018). Rainbow: Combining improvements in deep reinforcement learning. AAAI. arXiv:1710.02298
- Cobbe et al. (2020). Leveraging procedural generation to benchmark reinforcement learning. ICML. arXiv:1912.01588
- Laskin et al. (2020). Reinforcement learning with augmented data. arXiv:2004.14990
- Raileanu et al. (2021). Automatic data augmentation for generalization in deep RL. arXiv:2006.12862
- Ecoffet et al. (2021). First return, then explore. *Nature* 590.
- Agarwal et al. (2021). Deep reinforcement learning at the edge of the statistical precipice. NeurIPS. arXiv:2108.13264
