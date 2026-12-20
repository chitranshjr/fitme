# fitme

a local-first meal diary for tracking daily nutrition alongside changes in body composition.

## run locally

with python 3.9 or newer, run

```sh
python3 build.py
python3 server.py
```

open http://127.0.0.1:8765/ on the same computer. no package installation required. the single-user server stores entries in fitme.sqlite. keep it on loopback and use a trusted computer. there is no login, encryption layer or cloud sync.

alternatively, open the generated fitme.html directly. this uses separate browser storage that may be cleared when switching browsers or moving the file.

## first session

1. select a date and add foods with calories and grams of protein, carbs, fat and fibre. use the same meal name to group dishes.
2. finish the day to see a simple protein and fibre check. the targets are illustrative, not a personalized assessment of energy balance.
3. switch between nutrients in the seven-day chart. add a scan to compare future readings against the first.
4. export a private json backup before switching devices. restoring replaces the current journal.

## development

edit app.js and style.css, then rerun the build. react 18.3.1 and htm 3.1.1 are bundled with licenses in vendor. seed.json must remain empty. keep personal data, backups and generated builds out of git.
