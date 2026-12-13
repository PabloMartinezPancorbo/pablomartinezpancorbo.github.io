# Notes for agents working in this repository

This is Pablo Martinez Pancorbo's public portfolio site (GitHub Pages). It also hosts the
Retro RL Gym in `gym/`: browser games with reinforcement-learning agents trained offline
with the same code the pages run (`gym/train/`).

## Retro RL Gym research

Before changing how an agent learns or is evaluated, read `gym/RESEARCH.md`. It holds:

- the evaluation rules (training levels versus the held-out test level, seeds, baselines)
- the ranked backlog of improvement ideas, with evidence
- the experiment log

**When you find a high-yield idea** (from a paper, an experiment or an observed failure),
add it to the backlog there, ranked by expected gain on the unseen test level for the
effort, with its source. Log every experiment you run, including negative results.

## Working style

- Ship progress in small pull requests and merge them as they work. Don't hold
  everything back until the end.
- Never use a held-out test level to pick checkpoints or tune anything.
- Everything here is public: keep private project names and internal code names off the site.
