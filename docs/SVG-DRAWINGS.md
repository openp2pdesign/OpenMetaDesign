# OMD's SVG drawings

OMD's `public/` has two kinds of SVG: drawings shown as `<img>` (the activity system's elements, the label images of the activity, flow and contradiction modals, the help illustrations, the logos, the map icons) and the `nolabel` drawings that the flow and contradiction views load inline with D3 (`loadSVG`). The `font/` folder and `map/activityIcon*.svg` hold glyphs of OMD's icon font (SVG `<font>` definitions, no text).

## No live text

No SVG in `public/` has live text (`<text>`): every word in a drawing is outlined, drawn as paths, so it looks the same on every machine and needs no installed font. An SVG shown as `<img>` can't use the page's webfonts, so live text in it is drawn with whatever font the viewer has.

- The logos (`logo/OMD_logo_*.svg`): `÷÷÷OpenMetaDesign` in Dosis Bold, outlined when they were drawn (a `<g aria-label="÷÷÷OpenMetaDesign">` of paths).
- The 13 drawings below: outlined from IBM Plex Sans on 2026-12-12 (commit "SVG drawings: text outlined from IBM Plex Sans"). Until then they named `'Fira Sans'`, OMD's old font, and most viewers saw a fallback sans.

| Drawing | Shown in | Text | Plex weight |
|---|---|---|---|
| `as_activity_label.svg`, `as_subject_label.svg`, `as_object_label.svg`, `as_outcome_label.svg`, `as_tools_label.svg`, `as_community_label.svg`, `as_roles_label.svg`, `as_rules_label.svg`, `process_label.svg` | the activity modal (`activity_view.html`) and its help (`activity_help.html`) | the element's name | Regular 400 |
| `as_full_label.svg` | activity help | the seven elements' names | Regular 400 |
| `participation_viz_app.svg` | activity help | Community, Designers, participation level | Regular 400 |
| | | Customer / Front-Office / Back-Office / Support activities | Medium 500 |
| `flow_label.svg` | flow help (`flow_help.html`) | flow | Regular 400 |
| `contradiction_label.svg` | contradiction help (`contradiction_help.html`) | contradiction | Regular 400 |

Each of them has `role="img"`, an `aria-label` and a `<title>` with its words (in reading order), each outlined word group an `aria-label`, and a comment naming the font: IBM Plex Sans 3.006, Copyright IBM Corp., SIL Open Font License 1.1 (`public/fonts/OFL-IBMPlexSans.txt`). The OFL restricts the font software, not documents made with it (OFL FAQ); the comment names the font anyway.

The text that D3 draws at run time (the timeline, the flow and contradiction views) is live text in the page, not in these files: it inherits the page's font (`--omp-font-body`, IBM Plex Sans), and sets no font of its own except FontAwesome for icons.

## How they were made

`scripts/outline-svg-text.py` (Python, fontTools; Meteor ignores `scripts/`) replaces each `<text>` of the files it is given with a `<g>` holding one `<path>`, at the same position, size, anchor and fill, from OMD's own `public/fonts/IBMPlexSans-*.woff2`:

```
python3 scripts/outline-svg-text.py public/<drawing>.svg
```

- It shapes as Chrome does for these Latin labels: the font's `cmap`, its `liga` ligatures (Plex has only fi: "Office" is f + fi) and its `kern` pairs.
- Weights: `normal`/400 to Regular, 500 to Medium (300, 600, 700 to Light, SemiBold, Bold).
- It refuses what it does not handle (a transform on the text itself, tspans that are not plain lines, letter-spacing, italics) rather than guess.
- Reading `.woff2` needs Python's `brotli` module besides fontTools (or point `--fonts` at a folder with the same fonts as `.ttf`). Neither is a dependency of OMD or of the platform.

To change a word in one of these drawings: take the drawing with live text from git (the parent of the commit above), edit it in Inkscape, and outline it again with the script; or edit the outlined file and outline only the new text. Don't leave live text in a drawing.

## How they were checked (2026-12-12)

In Chrome (Playwright, with the platform's `tests/`), each drawing before and after, at 1x and 2x (and 8x for the shapes of the glyphs):

- Against the same drawing with live text in the IBM Plex Sans webfont, the outlines differ only on the edges of the glyphs (Chrome rasterizes glyphs and paths differently): at 8x, 0.02 to 0.14% of the pixels by more than half their range. With kerning and ligatures switched off in a copy of the script, the difference grows two to three times in every word with a kerning pair (community, outcome, contradiction, roles, tools, flow, process, the participation drawing) and stays the same in those without one (activity, object, rules, subject): the check sees them, and the outlines have them as Chrome does, "fi" in "Office" included.
- Before (Fira Sans) and after: only the text changed. As an `<img>` and inline they draw the same.
- Fit: at these sizes Plex is not wider than Fira, except Front-Office and Back-Office (Medium), 3.5 px wider, with 37 px left on each side of their card. Every label keeps a margin in its box (the narrowest, "community", 4 px on each side, as before). "Community" in `participation_viz_app.svg` touches the left edge of the drawing (0.06 mm past it), as it did with Fira; not changed.
- In the app: the platform's `tests/pixel-diff.js` on OMD's `tests/app/modal-shots.js` before and after shows changes only where the drawings are (the help tabs, the activity view), and the whole suite (`tests/checkpoint.sh svgfonts --against fontplex2`, new database) passes.
