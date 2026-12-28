# OpenMetaDesign: instructions for Claude Code

OpenMetaDesign (OMD) is a platform for collaboratively designing collaborative design processes. Author and owner: Massimo Menichinelli (openp2pdesign). Licence: AGPL-3.0 (see `LICENSE`). It is the app behind his doctoral research, so its name, repo and DOI (concept DOI 10.5281/zenodo.2530359, in `CITATION.cff`) stay as they are.

## Two repos

Since December 2026 this repo holds only OMD's **product**: the folder that **OpenMetaPlatform** (`../OpenMetaPlatform`, its own repo, with its own `CLAUDE.md`) loads from its product slot `app/imports/product/`. The platform has the accounts, roles, projects, permissions, discussions, versions, chat, layout, Admin page, Docker files and the product contract (`docs/platform/PRODUCT-CONTRACT.md` there). The history before the split is the whole app's (the product's files were moved from `app/imports/product/` to the root with `git mv`).

- Work on OMD inside the platform: `bin/use-product <this repo's URL or folder>` (with `--ref <branch>`) clones it into the slot; edit, commit and push there (`git -C app/imports/product ...`). Platform changes go to the platform repo, in their own commits.
- `product.json` declares the platform API it needs (`"platform": "0.5"`); keep it equal to the platform's `platformVersion` (`app/imports/platform/api.js` there).
- Templates start with `Omd` (`prefix` in `product.json`). Import templates explicitly (`.html`, `.css`, `.js`); declare implicit globals in `ui/globals.js`. Product code reaches the platform only through `/imports/platform/api.js`, and changes a project only through the platform's item operations (`addItem`, `updateItem`, `removeItem`, `moveItem`: activities, flows, contradictions, processes) or `editProject`.
- OMD's npm dependencies (`d3` v7, `leaflet`, `node-geocoder`) are in its own `package.json` and `package-lock.json` (keep them in step: `meteor npm install --package-lock-only`); the platform installs them in the slot. `moment`, `pnotify` and `deep-diff` are peer dependencies: the platform's copies.
- OMD's colours, fonts (IBM Plex Sans for all text, IBM Plex Mono for monospace text, Dosis only for the brand name with its mark; self-hosted in `public/fonts/`, never Google Fonts; set by the author on 2026-12-12) and 14px base are in `tokens.json` (W3C Design Tokens format, also read by the website); its name and logos there must stay equal to `brand.js`'s. Use `var(--omp-*)` in OMD's CSS rather than a copy of a value.
- OMD's SVG drawings in `public/` have no live text: their words are outlined (paths), because an SVG shown as `<img>` can't use the page's fonts. To change one, outline its new text with `scripts/outline-svg-text.py` (IBM Plex Sans, from `public/fonts/`); see `docs/SVG-DRAWINGS.md`. Text that D3 draws at run time is in the page and takes its font from the CSS (`--omp-font-body`).
- Imports use absolute Meteor paths (`/imports/product/...`): they resolve once the product is in the slot.

## Rules

- **Blaze stays.** Do not rewrite the UI, replace templates or change what users see unless asked.
- **Meteor 3 means async on the server.** No synchronous collection calls on the server.
- **Security.** All writes go through Meteor methods that check the user and their role (through the platform's `editProject` and permission helpers). Never trust client input. Never commit `.env` or any secret.
- **Dependencies.** Ask before adding or upgrading one, and say why.
- **Git.** Work on a branch, make small commits, and never push or merge without asking. Do not create tags or GitHub releases without asking: every release is archived on Zenodo and gets a DOI.
- **Say what you verified.** Report separately what you ran (and how) and what you only read in the code.

## OMD's rules on top of the platform's

- Methods that write activities, flows or contradictions select them by id and project id, so that an editor of one project can't reach another's.
- Since platform 0.4 they go through the item operations (`methods.js`; the platform's `docs/platform/REALTIME.md`, sections 11 to 14): one item written, a per-field check (`{ field: { from, to } }`; a conflict is returned, not thrown), one version per operation. The methods keep their names and arguments; those that take a whole item save only the fields that differ.
- `items.js` declares the item kinds (`items`) and the server hooks: `prepareItem` (a new activity's element ids and process, a flow's activities and a contradiction's elements checked, its level computed), `prepareChanges` (refuses the fields an update may not change: an activity's process, number, element ids and titles, a contradiction's level; checks a flow's new activities and a contradiction's new elements), `itemChanged` (keeps `Activities`, `ActivityElements`, `Flows`, `Contradictions` in step; after a contradiction's element changed, settles its level from the elements stored then, and returns it to be recorded in the same version: computed before the write, two users changing the two elements at once stored a wrong level).
- Nested fields: an update may change a path into an object field: `time.start`, `time.end`, `<element>.description` (`subject.description`...), `location.<part>`; versions record them with `/` (`time/start`).
- The edit modals (activity edit and location tabs, flow and contradiction edit tabs; `ui/modals/project/item_forms.js`) use the platform's form helper `formSession`: inputs carry `data-field` (no `value=` bound to the project), select2 selects are followed, the date pickers are widgets (`dateTimeWidget`, from the API), numbers are read as numbers; the activity's process is a move (`moveActivity`, from the process title the form showed), the location tab saves with `editActivityLocationFields` (geocoding first).
- The project page is the platform's shell (`"layout": "shell"` in `product.json`; contract, section 4). Its views are in `ui/projects/project_page.js`: the timeline first (for now, a decision of the author), then the activities, locations, flows and contradictions; community is in the Overview. Only the open view is in the page: what the views read is subscribed by the page (`subscriptions` there), never by a view, and the timeline's and the map's zoom and position are remembered while the project is open (`ui/projects/view_state.js`). Items are edited in OMD's modals, not in the Details tab (no `itemForms`). Never change the shell from here.
- D3 and Leaflet views draw through the platform's `redrawFrom` (the timeline, with `zoomKeeper`; the map's markers, keeping its view), never with a bare `Tracker.autorun`; listeners on `window` or `document` are removed when the template goes.
- `editableProjectFields`: `community`, `designers`.
- Settings: `GoogleMapsAPIkey` is secret (admins only, through `adminSettings`); geocoding reads it on the server.

## Testing

OMD's scripts against the running app are in `tests/app/` (see its `README.md`): run by the platform's suite (OpenMetaPlatform's `tests/`: `tests/run <script>`, `tests/checkpoint.sh <label>`, with OMD in the slot), listed in `tests/app/suite.json` with OMD's settings fields. They are `methods-trace.js`, `project-page.js`, `brand-texts.js` (traces compared with a reference run), `delete-activity.js`, `versions.js`, `create-project.js`, `activity-elements.js`, `chat-avatar.js`, `discussion-attach.js`, `geocoding-key.js`, `timeline-redraw.js`, `flow-weight.js`, `modal-presence.js`, `presence-focus.js`, `checklist.js` (checks), and `modal-shots.js` (screenshots of every modal tab, for the platform's `tests/pixel-diff.js`). The platform's `tests/realtime-items.js` also tests OMD's items (two users at once: activities, flows, contradictions, nested fields, deleting an activity, moves through the modal). Traces and screenshots go to the platform's `tests/traces/` (not in git). Unit tests of pure logic, if any, are `tests/**/*.test.js` (run by the platform's `bin/check-product`): don't name the `tests/app/` scripts so.

## Known leftovers

- OMD's mark is `÷÷÷` (`brand.js`'s `mark`, and the same in `tokens.json`): the platform writes it before the title (page title `÷÷÷Open Meta Design`) and the name. The ÷÷÷ in the SVG logos is drawn by OMD itself: change them together. Its home, help and about pages write the name with `<span class="logoOMD">{{> BrandName}}</span>` (the platform's template: `<span class="brand-name"><span class="brand-mark">÷÷÷</span>OpenMetaDesign</span>`, in Dosis), no longer `.logoOMD::after`.
- The `ActivityElements` collection is a copy of the elements embedded in the project's activities, kept in step by the activity methods. Documents written before `fix/data-bugs` may still have stale descriptions or `processId` (no rebuild script, by decision).
- More in the platform's `docs/platform/TODO.md`.
