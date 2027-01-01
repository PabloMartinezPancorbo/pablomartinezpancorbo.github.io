# Notes for agents working in this repository

This is Pablo Martinez Pancorbo's public portfolio site (GitHub Pages). It also hosts the
Retro RL Gym in `gym/`: browser games with reinforcement-learning agents trained offline
with the same code the pages run (`gym/train/`).

It also hosts Madrid Libre in `madrid-libre/`: an open-world 3D game with no reinforcement
learning. Read `madrid-libre/README.md` before changing it. Any new text must be added to all
15 files in `madrid-libre/lang/`; check them with `python3 madrid-libre/tools/lang_check.py`.

And 日本語の旅 (Nihongo no tabi) in `nihongo-no-tabi/`: a Japanese course from kana to JLPT N1. Its content is built
from `nihongo-no-tabi/jlpt/source`; run `node --test nihongo-no-tabi/tests/*.test.js` after a change.

And Ice Cream World in `ice-cream-world/`: a 3D ice cream factory that explains AWS networking. Read its
`README.md` first; run `node ice-cream-world/tests/sim.test.mjs` after changing `js/sim.js`.

And Turnaround in `turnaround/`: a photo and video to 3D model app. `turnaround/index.html` is a built file; don't edit it by
hand. Its source is in a separate repository, which builds it with `python3 build.py --site`. The same goes for
`turnaround/making/` (field notes) and `turnaround/models/` (a network the app loads; keep its path).

And Kao Forge in `kao-forge/`: a 3D anime character maker, open source (code MIT, characters CC BY 4.0). The folder is built from a
separate repository with `python3 tools/web.py <this repo>/kao-forge`; don't edit it by hand. Presets must stay original characters.

And the Robotics Lab in `robotics-lab/`: `live/` is the lab itself, one app, copied from its own repository with `python3 tools/publish.py <this repo>`; don't edit it by hand. `index.html` and `hands.html` are reports built there by `tools/make_report.py` and `tools/make_hands_page.py`. The field notes in `making/` live here. All of them share `live/lab.css` and the bar in `live/shell.js`.

Field notes (why a project exists, with evidence and what broke) are in `making/` next to each project: Madrid Libre, Nihongo no tabi and Kao Forge. The Kao Forge ones are built from its own repository too.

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
- Never put AI session links (such as `claude.ai/code/session_…` or a `Claude-Session:` line)
  in commit messages, pull request descriptions, comments or files. A `Co-authored-by` line is fine.
