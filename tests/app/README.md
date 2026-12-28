# OpenMetaDesign's tests against the running app

Scripts run by the platform's test suite (OpenMetaPlatform's `tests/`, see its `README.md`) with OpenMetaDesign in the product slot and the app running. They are not app code (Meteor ignores `tests/` folders) and not unit tests (no `*.test.js`: `bin/check-product` doesn't run them).

From the platform's repo, once (`meteor npm ci` in `tests/`):

```
tests/run delete-activity.js          # one script
tests/checkpoint.sh baseline          # all, platform's and OMD's: the reference run
tests/checkpoint.sh my-change         # again after a change, compared with baseline
```

`suite.json` tells the platform's `checkpoint.sh` which scripts to run (`run`; `trace`: the file it records, compared with the reference run; without `trace` the script must end with `ALL PASS`; `timeout` in seconds) and OMD's settings fields (`settings`, read by the platform's `settings.js`).

| Script | Kind | What it checks |
|---|---|---|
| `methods-trace.js <out.json> [waitMs]` | trace | calls every project method on a fresh project and dumps the documents (ids and dates normalised); compare two dumps before and after a change to the methods |
| `project-page.js <out.json>` | trace | the project page (the platform's shell) with an activity, a flow, a contradiction and a discussion: the views' names and icons, the first one, table rows and buttons, the timeline's SVG, the map, the templates, page errors |
| `brand-texts.js <out.json>` | trace | the served head's tags, the document title, the navbar logos, every en/es translation |
| `delete-activity.js` | check | deleting an activity removes only its flows and contradictions, with one version and one edit |
| `versions.js` | check | versions numbered 1..n, also with parallel edits on separate connections |
| `create-project.js` | check | the creator is in `users[]`, the creation is version 1 and the first edit |
| `activity-elements.js` | check | the `ActivityElements` copies follow `editActivity` and moves to another process |
| `chat-avatar.js` | check | a chat message's avatar comes from the server |
| `discussion-attach.js` | check | a discussion's id is recorded in its activity, flow or contradiction (same project only) |
| `geocoding-key.js [out.json]` | check | geocoding reads the secret key on the server (needs the network; `SERVER_LOG`: no exception in meteor run's output) |
| `timeline-redraw.js` | check | the timeline on the platform's `redrawFrom`: no redraw left running after the page, redrawn only when what it draws changes, the zoom kept across a remote edit; the map too, each in its own view |
| `flow-weight.js` | check | the flow view's line is scaled by the weights of its own project's flows, not of every flow the browser has (an admin has every project's) |
| `modal-presence.js` | check | the activity, location, flow and contradiction modals on the platform's form helper, two users: "is editing" markers (text, select2, date picker), live values, conflicts, a move in the modal, the level recomputed, a deleted item (screenshots `omd-presence-*.png`, `omd-conflict-activity.png`, `omd-deleted-flow.png`) |
| `presence-focus.js` | check | "is editing" markers in the activity modal, users A, B and B again in a second window: one field at a time (quick moves, after typing), gone on blur (a click outside, the modal closed, a real tab switch, a date picked then a text field), per session (the same account in two windows; never one's own), both directions, a reload with a field focused, the presence swept, a slow connection, a heartbeat out of order |
| `modal-shots.js <dir or out.json>` | trace | screenshots of every tab of every modal (edit and add) for the platform's `tests/pixel-diff.js`; with a `.json` file the pictures go to `modal-shots/` beside it, and the file lists them |
| `view-shots.js <dir>` | by hand | screenshots of every view, every modal (OMD's by tab, and the platform's) and the platform's pages at 1440, 1024 and 390px, always of the same projects, for `tests/pixel-diff.js`; not in `suite.json` |
| `checklist.js` | check | the UI regression checklist, with the community's edit button, the zoom of the timeline and of the map kept when another view is shown, and the map opened directly by its address (every item but the console, 12, must be OK; screenshots in the platform's `tests/traces/screenshots/`) |

They `require('omp/helpers.js')` (the platform's `tests/omp/`) and `playwright-core` (the platform's `tests/node_modules`): `tests/run` and `checkpoint.sh` put both on `NODE_PATH`.
