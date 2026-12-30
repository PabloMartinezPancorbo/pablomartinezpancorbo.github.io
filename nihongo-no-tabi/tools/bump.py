"""Files carry their version in the address (?v=). After a change, this raises the version of every changed file, of every file that names it, and so on up to index.html.
Run it once, just before committing: python3 tools/bump.py [branch to compare with, default origin/main]"""
import re, subprocess, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; base = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
git = lambda *a: subprocess.run(['git', *a], cwd=R, capture_output=True, text=True).stdout.split('\n')
names = {x for x in git('diff', '--name-only', '--relative', base) + git('ls-files', '-o', '--exclude-standard') if x.startswith('jlpt/') and not x.startswith('jlpt/source')}
files = [R / 'index.html', R / 'sw.js', *sorted((R / 'jlpt').glob('*.js'))]; files = [f for f in files if f.name != 'data.js']; text = {f: f.read_text() for f in files}; old = {}
for f in files:
    t = subprocess.run(['git', 'show', f'{base}:./{f.relative_to(R)}'], cwd=R, capture_output=True, text=True).stdout
    for m in re.finditer(r"([\w\-/.]+\.(?:js|css|json|bin|webp))\?v=(\d+)", t): old[m[1].split('/')[-1]] = max(old.get(m[1].split('/')[-1], 0), int(m[2]))
todo, done = {n.split('/')[-1] for n in names}, set()
while todo:
    n = todo.pop(); done.add(n)
    if n not in old: continue
    for f in files:
        t = re.sub(r"(?<![\w\-])(" + re.escape(n) + r")\?v=\d+", lambda m: f"{m[1]}?v={old[n] + 1}", text[f])
        if t != text[f]:
            text[f] = t
            if f.name not in done: todo.add(f.name)
for f in files: f.write_text(text[f])
print('raised:', ', '.join(sorted(n for n in done if n in old)))
