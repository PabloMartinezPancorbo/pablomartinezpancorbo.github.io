# Chess and Checkers · Retro RL Gym

Two adversarial, deterministic, perfect-information environments built in plain JavaScript. The pages are `gym/chess/` and `gym/checkers/`; both load the shared code in this folder.

| Model | Learns from | Search |
| --- | --- | --- |
| A | Monte Carlo: the discounted final result | none |
| B | TD(0): the next position of the same player | none |
| C | Search visits (policy) and the final result (value) | PUCT tree search |

All three start from random weights and learn in the browser. Random and minimax (depth 2 or 3) are fixed baselines.

## Files

- `rules.js` rules of both games. `agent.js` features, the base agent and minimax. `arena.js` Models A and B. `alpha.js` Model C and its league.
- `duel-app.js` is the page: board, play and watch modes, and one decision panel per colour. `alpha-ui.js` is the Model C lab. `board.css`, `arena.css` and `alpha.css` style them.
- `arena-worker.js` and `alpha-worker.js` train in the background.
- `app.js` (with `worker.js`), `arena-app.js` and `alpha-arena-app.js` are earlier front ends. No page loads them any more.

- Chess: legal orthodox moves, check/checkmate, stalemate, castling, en passant, all four promotions, material draws. The Gym automatically adjudicates threefold repetition and fifty moves without pawn moves/captures rather than implementing a claim interface.
- Checkers: English/American rules, 8×8 board, mandatory captures, complete multi-jump moves, forward-moving men, short kings, crowning ends a jump. Gym draws: threefold repetition or 80 half-moves without a capture or man move.
- Training/evaluation: games reaching 180 chess or 140 checkers half-moves are counted as draws for bounded compute; ordinary interactive play does not use these limits.

## Base agent

This section describes the network and training that Model A builds on.

A shared 146 → 32 → 16 → 1 MLP evaluates a legal move's resulting board from the moving side's perspective. Features encode board occupancy and signed piece types, material counts, advancement/centrality, side to move, quiet-move counter and a summary of castling rights. It is an approximate state representation (no full history or exact en-passant encoding). The output is tanh-bounded, ranking **legal** afterstates by predicted discounted return. The agent receives no search-generated labels or heuristic rewards. Unlike a fixed-action DQN, the same network scores any number of legal moves.

After each episode, experience replay samples afterstates labelled by terminal outcome (+1, 0, −1), discounted by 0.995 per remaining half-move. Adam updates the mean squared error on samples. Epsilon decays from 55% to 10% over 800 games. Training uses either random, depth-2 alpha-beta minimax, or self-play opponents, alternating the measured side. When using self-play both sides supply experience. The neural policy itself never invokes minimax.

Three distributions: standard board; random legal opening of 0–8 half-moves; randomly assembled legal KQ/KR vs K chess endgames or reduced-material checkers endgames. Training and evaluation use distinct seeded random streams, and evaluation uses a fixed reproducible seed, alternates sides and never updates the weights. The user can choose test positions independently of training positions; a fixed test seed is a reproducibility benchmark, not a guarantee of generalization.

Workers isolate training from human play; each game persists its own network weights and basic training metrics in local storage. Replay and optimizer state do not survive reload. Training statistics aggregate all selected regimes since reset, so they are not a controlled comparison. Use frozen evaluation for comparisons. Fresh weights are not pretrained; no strength/Elo claim is made.

## Rules and base agent tests

Run `node gym/boardgames/test.js` from the portfolio repository root. It checks standard chess and Kiwipete perft through depth 3, pinned en passant, promotions, castling transit safety, checkmate/stalemate, repetition, forced multi-jump and crowning, randomized start legality, model updates and deterministic frozen evaluation with unchanged network parameters.


## Models A and B: competitive arena

The two independent network profiles are **Model A (Monte Carlo)** and **Model B (TD(0))**. Each uses the same 146 → 32 → 16 → 1 MLP, distinct parameters, Adam state, replay memory, exploration schedule, statistics, and learning updates. Model A uses discounted game outcomes. Model B learns from the next recorded afterstate of the same player using a detached target network (hard copy every 40 optimisation steps), and uses discounted outcome at the end of a trajectory. No heuristic labels are injected into either learner.

- **Competitive co-training:** A and B compete with epsilon-greedy exploration; colours alternate; both collect their own transitions, learn from the shared zero-sum outcome only after the episode ends, and keep separate weights.
- **Solo:** random, minimax depth 2, self-play, or frozen current rival. Historical-rival league samples up to six frozen rival checkpoints (one at every tenth learned game). Archives last for the worker session; the last saved live network is restored as an initial checkpoint after a reload.
- **Visible match:** freeze the selected weights at the first move. Each side can be A, B, either Model C checkpoint, random, or minimax depth 2/3. Matches run at a slow, normal or fast move delay, or one move at a time with Step. White and Black each have their own decision panel, which logs the actually selected move, all legal candidate scores, and actual intermediate activations for selected neural candidates. For minimax, it reports visited nodes, cutoffs and the principal variation under the fixed-depth heuristic (search does not model repetition history). Random displays uniform move probabilities.
- **Human or watched games:** optional learning from completed games, including player resignation. Only the participating neural models update, from their own afterstates and outcome. No imitation labels for human moves. Abandoned matches do not update weights. Worker serialises updates; completed matches arriving during frozen evaluation wait until it ends.
- **Evaluation:** both models frozen. Each pair uses the same independently seeded starting board and reverses colours. Evaluation never changes weights. Recent results record model, update count, opponent, starting distribution and score. Repeated use of this fixed benchmark is not a proof of generalisation; use other test distributions to detect regressions.

Training samples show actual replay entries (board, side, move, final reward, initial value, target, subsequent value). The example is guaranteed to enter the first minibatch; other samples also contribute to updates. The network visual displays actual nodes, and one strongest active contribution per downstream node, not a full connectivity matrix. Saved weights and basic metrics survive reload; replay, optimiser and target-network state are recreated, and historical archives are session-local.

Recommended progression: short random endgames against random opponents, then varied legal opening games, competitive co-training, and frozen-rival/league games. Measure against fixed baselines, not only each other. Repeated competitive training does not guarantee game-theoretically optimal play or monotonic improvement; the current small afterstate networks have limited features and do not perform neural tree search. Model C, below, adds a policy/value network, tree search and promotion gates.

Test with `node gym/boardgames/test.js` and `node gym/boardgames/worker-test.js`. The latter executes the same worker scripts under Node and checks co-training, independent model updates, learning from a completed player game, frozen evaluation and a frozen league rival.

### Tactical training distribution

Chess defaults to an explicit tactical curriculum option (checkers defaults to random legal openings), useful when ordinary random endgames almost always draw and terminal rewards are sparse. The position generator filters legal endgames for an immediate winning move, but never gives that move or any label to the neural policy. Checkers also supports tactical positions (including forced captures). The agents still choose from the full legal action set, and only game outcomes supply rewards. Standard starts, random openings and ordinary endgames remain direct options. Evaluate on the same distribution for before/after comparisons and on broader positions to test transfer; tactical strength is not general game strength.


## Model C: browser-scale AlphaZero-inspired policy/value search

Model C uses a single shared 158 → 32 → 16 → 2 MLP. The input includes signed board and summary features, side-to-move, castling/en-passant/repetition features and action features. The two outputs are a policy logit and a tanh value. The value is computed on the current board from the side-to-move perspective. The policy logits are computed on each legal afterstate (with move features), then softmax-normalised across legal actions. This variable-action scorer is a compact adaptation rather than the original fixed chess policy tensor and residual convolutional architecture.

For each move, PUCT selects edges using Q + 1.5 P sqrt(N_parent)/(1+N_edge). Each simulation expands one leaf at most, uses its neural position value, or the exact result for terminal nodes, and alternates sign while backing up. Search carries a copy of the actual repetition history. Selection is by visit counts at evaluation; training adds 25% Dirichlet root noise and samples visits during the first 16 moves. The full root visit distribution becomes the policy target; game outcome in {-1,0,+1} from the recorded side becomes the value target. The policy objective is cross-entropy over all legal moves, and the value objective is squared error. Shared weights receive both gradients through Adam, averaging over positions rather than legal-action rows. No search labels generated by minimax are used in the neural policy.

Training runs entirely in a Web Worker using configurable search budgets (8–128 simulations), bounded episodes (180 chess / 140 checkers plies), a replay ring of up to 1,000 positions, and small minibatches. Modes: challenger self-play, current champion, sampled historical champions, frozen Model A/B, random and minimax. The human/agent arena can select either Model C checkpoint alongside A/B and fixed baselines. Visible matches freeze all network weights on the first move and optionally submit only the actual Model C search traces and terminal result to the challenger. The champion is never directly trained by a player's game.

### Champion protection and persistent league

The initial champion has random weights and is explicitly untrained. At configurable intervals, or by manual request, freeze challenger and champion; evaluate on paired opening/tactical/endgame distributions, reversed colours and identical simulation budgets without exploration or updates. Gate seeds rotate reproducibly by tournament attempt. Promotion requires score (wins + draws/2)/games >= 0.60, at least two wins and more wins than losses. Failing a gate preserves the champion and continues training the challenger. Successful promotion archives the displaced champion; the latest six displaced champions and the active champion are included in the persistent league. League training alternates current champion and a sampled older champion when an archive is available.

The challenger, champion, archive, tournament records and recent benchmarks are stored in browser localStorage independently per game, under a new key that preserves A/B weights. The optimizer moments and replay buffer are not persisted. The independent frozen benchmark uses a separate fixed seed to compare snapshots against random, minimax and A/B without promoting anyone. Small promotion tournaments are noisy, so passing a gate is evidence under that test distribution only, not a guarantee of superior or optimal play.

### Inspection and reproducibility

Live decision displays report actual root visit counts, original neural priors, search Q-values, visited branches, principal variation, depth and expanded nodes. The activation canvas displays actual position-value and selected-candidate policy forward passes of the shared MLP. Training displays outcome and visit targets and before/after values of an actual minibatch sample. Search count and weights remain inspectable; a large simulation budget is slower on mobile.

Run `node gym/boardgames/alpha-test.js` and `node gym/boardgames/alpha-worker-test.js`. They test prior/visit normalisation, legal choices, deterministic frozen search, root noise, neural policy/value gradients, terminal negamax backup and repetition draws, independent self-play updates, completed-human-match learning, frozen benchmarks, actual tournaments, immutable champion protection, promotion criteria and persistent archive restoration. This is not a pretrained superhuman agent nor an exact reimplementation of AlphaZero.

### Page test

`duel-ui-test.cjs` drives both pages in a real browser at three widths and checks the two decision panels. It needs Playwright and Chromium: start `python3 -m http.server 8765` at the repository root, then run `node gym/boardgames/duel-ui-test.cjs`.
