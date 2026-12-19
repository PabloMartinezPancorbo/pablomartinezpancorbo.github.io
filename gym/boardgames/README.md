# Chess and Checkers · Retro RL Gym

Two adversarial, deterministic, perfect-information environments built in plain JavaScript.

- Chess: legal orthodox moves, check/checkmate, stalemate, castling, en passant, all four promotions, material draws. The Gym automatically adjudicates threefold repetition and fifty moves without pawn moves/captures rather than implementing a claim interface.
- Checkers: English/American rules, 8×8 board, mandatory captures, complete multi-jump moves, forward-moving men, short kings, crowning ends a jump. Gym draws: threefold repetition or 80 half-moves without a capture or man move.
- Training/evaluation: games reaching 180 chess or 140 checkers half-moves are counted as draws for bounded compute; ordinary interactive play does not use these limits.

## Agent

A shared 146 → 32 → 16 → 1 MLP evaluates a legal move's resulting board from the moving side's perspective. Features encode board occupancy and signed piece types, material counts, advancement/centrality, side to move, quiet-move counter and a summary of castling rights. It is an approximate state representation (no full history or exact en-passant encoding). The output is tanh-bounded, ranking **legal** afterstates by predicted discounted return. The agent receives no search-generated labels or heuristic rewards. Unlike a fixed-action DQN, the same network scores any number of legal moves.

After each episode, experience replay samples afterstates labelled by terminal outcome (+1, 0, −1), discounted by 0.995 per remaining half-move. Adam updates the mean squared error on samples. Epsilon decays from 55% to 10% over 800 games. Training uses either random, depth-2 alpha-beta minimax, or self-play opponents, alternating the measured side. When using self-play both sides supply experience. The neural policy itself never invokes minimax.

Three distributions: standard board; random legal opening of 0–8 half-moves; randomly assembled legal KQ/KR vs K chess endgames or reduced-material checkers endgames. Training and evaluation use distinct seeded random streams, and evaluation uses a fixed reproducible seed, alternates sides and never updates the weights. The user can choose test positions independently of training positions; a fixed test seed is a reproducibility benchmark, not a guarantee of generalization.

Workers isolate training from human play; each game persists its own network weights and basic training metrics in local storage. Replay and optimizer state do not survive reload. Training statistics aggregate all selected regimes since reset, so they are not a controlled comparison. Use frozen evaluation for comparisons. Fresh weights are not pretrained; no strength/Elo claim is made.

## Verification

Run `node gym/boardgames/test.js` from the portfolio repository root. It checks standard chess and Kiwipete perft through depth 3, pinned en passant, promotions, castling transit safety, checkmate/stalemate, repetition, forced multi-jump and crowning, randomized start legality, model updates and deterministic frozen evaluation with unchanged network parameters.


## Competitive arena (v2)

The two independent network profiles are **Model A (Monte Carlo)** and **Model B (TD(0))**. Each uses the same 146 → 32 → 16 → 1 MLP, distinct parameters, Adam state, replay memory, exploration schedule, statistics, and learning updates. Model A uses discounted game outcomes. Model B learns from the next recorded afterstate of the same player using a detached target network (hard copy every 40 optimisation steps), and uses discounted outcome at the end of a trajectory. No heuristic labels are injected into either learner.

- **Competitive co-training:** A and B compete with epsilon-greedy exploration; colours alternate; both collect their own transitions, learn from the shared zero-sum outcome only after the episode ends, and keep separate weights.
- **Solo:** random, minimax depth 2, self-play, or frozen current rival. Historical-rival league samples up to six frozen rival checkpoints (one at every tenth learned game). Archives last for the worker session; the last saved live network is restored as an initial checkpoint after a reload.
- **Visible match:** freeze the selected weights at the first move. Each side can be A, B, random, or minimax depth 2/3. The decision panel logs the actually selected move, all legal candidate scores, and actual intermediate activations for selected neural candidates. For minimax, it reports visited nodes, cutoffs and the principal variation under the fixed-depth heuristic (search does not model repetition history). Random displays uniform move probabilities.
- **Human or watched games:** optional learning from completed games, including player resignation. Only the participating neural models update, from their own afterstates and outcome. No imitation labels for human moves. Abandoned matches do not update weights. Worker serialises updates; completed matches arriving during frozen evaluation wait until it ends.
- **Evaluation:** both models frozen. Each pair uses the same independently seeded starting board and reverses colours. Evaluation never changes weights. Recent results record model, update count, opponent, starting distribution and score. Repeated use of this fixed benchmark is not a proof of generalisation; use other test distributions to detect regressions.

Training samples show actual replay entries (board, side, move, final reward, initial value, target, subsequent value). The example is guaranteed to enter the first minibatch; other samples also contribute to updates. The network visual displays actual nodes, and one strongest active contribution per downstream node, not a full connectivity matrix. Saved weights and basic metrics survive reload; replay, optimiser and target-network state are recreated, and historical archives are session-local.

Recommended progression: short random endgames against random opponents, then varied legal opening games, competitive co-training, and frozen-rival/league games. Measure against fixed baselines, not only each other. Repeated competitive training does not guarantee game-theoretically optimal play or monotonic improvement; the current small afterstate networks have limited features and do not perform neural tree search. A future policy/value network with neural MCTS and champion evaluation gates would be closer to the AlphaZero approach.

Test with `node gym/boardgames/test.js` and `node gym/boardgames/worker-test.js`. The latter executes the same worker scripts under Node and checks co-training, independent model updates, learning from a completed player game, frozen evaluation and a frozen league rival.

### Tactical training distribution

Chess now defaults to an explicit tactical curriculum option, useful when ordinary random endgames almost always draw and terminal rewards are sparse. The position generator filters legal endgames for an immediate winning move, but never gives that move or any label to the neural policy. Checkers also supports tactical positions (including forced captures). The agents still choose from the full legal action set, and only game outcomes supply rewards. Standard starts, random openings and ordinary endgames remain direct options. Evaluate on the same distribution for before/after comparisons and on broader positions to test transfer; tactical strength is not general game strength.
