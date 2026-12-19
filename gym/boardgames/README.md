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
