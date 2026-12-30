# Sculpted animals

`horse.py`, `cat.py`, `fox.py` and `oni.py` describe each body as muscles and bones that melt into one another; `sculpt.c` turns that into one smooth skin.
Each writes a file in `jlpt/pelt/`, with colour, shade, hair length, the way the hair lies, and which bone moves what. `jlpt/pelt.js` reads them and grows the hair.

    gcc -O3 -march=native -ffast-math sculpt.c -o sculpt -lm -lpthread
    node oni-bones.mjs      # only before oni.py: reads the demon's proportions from creatures.js
    python3 horse.py        # needs numpy

`people.py` makes the heads, hands and feet of the people of the road, into `jlpt/flesh.js`.

After a change, raise the `?v=` of that file in `jlpt/pelt.js`.
