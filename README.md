# Demystifying Thinking With Images

Project website for the paper *Demystifying Thinking With Images*.

Live site: https://irisicy4.github.io/DemistifyTWI/

The site is static and has no build step: `index.html` and the files in `assets/`.
Open `index.html` in a browser to view it locally.

The numbers in `assets/data.js` are generated from the results workbook of the
paper by `shared/gen/build_site_data.py` in the paper repository. They are not
edited by hand; to update them, rerun that script from the root of the paper
repository with this file as its argument:

    python3 shared/gen/build_site_data.py ../DemistifyTWI/assets/data.js

The text of the page is the wording of the paper (`shared/nat/*.tex`).
