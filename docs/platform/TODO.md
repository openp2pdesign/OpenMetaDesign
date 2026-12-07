# Platform split: what is left

After the spike (`platform-split`, see `BOUNDARY-MAP.md` section 10), the second product (`platform-contract`) and the API changes (`platform-api`, platform 0.2). The contract is `PRODUCT-CONTRACT.md`. The product lives in `app/imports/product/` and reaches the platform through `app/imports/platform/api.js`.

Done on `platform-contract`: every hook and every part of `projectPage` has a default; the field edit buttons are drawn by the platform; `product.json` with a platform version check; the home and help pages come from the product, or a generic page; OMD's page CSS, brand CSS and icon font are in the product; the language key in `localStorage` comes from `product.json`; `bin/use-product`.

Done on `platform-api` (platform 0.2):
- **Settings.** The platform declares `TOS` and `privacy`, the product its `settingsFields` (OMD: `GoogleMapsAPIkey`, secret). `updateSettings(values)` takes an object of declared keys (admins only). The `settings` publication sends only public fields (it sent the Google key to every client, logged out ones included); secret ones go to admins through `adminSettings`. The Admin page draws its form from the declarations. Client writes to `Settings` are denied (admins could write it from the client before).
- **Public assets.** OMD's files moved from `app/public/` to the product's `public/`, served at `/product/` (copied by `scripts/copy-product-public.js`).
- **API.** `defineProduct` checked at startup; `editProject`; `currentProject()`, `currentProjectId()` and `i18n` in the API; tab titles as i18n keys; the template prefix in `product.json`, checked; OMD's templates all prefixed `Omd`.
- **Licence** in `product.json`, reported by `bin/use-product` (the template: MIT; OMD: AGPL-3.0).

## Still OpenMetaDesign's, in the platform (with a proposal each)

- **Brand styles.** `client/stylesheets/main.css` loads the Dosis and Fira Sans fonts from Google Fonts and sets OMD's colours (orange buttons `#f57f2a`, also in `projects/viz/viz.css`, the tab and legend icons). *Proposal:* a few CSS custom properties (`--brand-primary`, `--brand-font`, `--brand-heading-font`) set by the product's CSS, used by the platform's; the font links move to `brand.headTags`.
- **Page title.** `÷÷÷Open Meta Design` (OMD's brand), a known leftover.
- **Dockerfile and docker-compose** say OpenMetaDesign (container, image and project names): right for this app; the platform repo will need its own. Since branch `platform-compose`, `docker-compose.yml` holds only what any product's server needs (proxy, app, MongoDB, with only their variables required); LimeSurvey with MariaDB (`docker-compose.limesurvey.yml`) and Portainer (`docker-compose.portainer.yml`) are optional files, so the platform's compose file can start from the base one.
- **`package.json`**: `leaflet`, `node-geocoder`, `d3`, `d3-fetch` are OMD's (see `BOUNDARY-MAP.md` section 10).

Not OMD's, although a grep finds them: `ProjectActivityViz` (the platform's chart of edits and comments), DataTables' `processing` option, the `pre` and `.svg-button` styles (the field buttons), the field editor `EditHtml` (generic: its label is the field's id; an i18n label per field would be better).

## Platform API, still to do

- The product's own routes and nav items (contract items 6 and 9 of `BOUNDARY-MAP.md` section 8): neither product needed them yet.
- Platform version ranges (`"platform": ">=0.2 <0.4"`) once there is a third platform version.
- `defineProduct` checks types, not the shape of `projectFields` (SimpleSchema checks that when the schema is extended) nor that template names in `projectPage` exist (Blaze renders nothing for a missing one).
- The CSS class prefix (`omd-`, `tpl-`) is a convention, not checked. OMD's CSS classes are not prefixed.
- A product's public file changed while `meteor run` is running is not copied again by itself: run `meteor npm run copy-product-public` (a watcher, or a Meteor build plugin, would do it).

## Known bugs and leftovers (behaviour kept as it was)

- `updateDiscussion` records the discussion in the project only when the discussion already existed.
- `Meteor.publish('projects')` and the product's publications send every document to every subscriber (needs a decision).
- ActivityElements written before `fix/data-bugs` may have stale descriptions or `processId` (no rebuild script, by decision).
- Spanish translations are missing or empty for many keys (both platform and product). The keys added on `platform-api` (settings labels, tab titles) have Spanish texts.
- The Versions tab is not reactive: it shows the versions the project had when the page opened (`Tracker.nonreactive(currentProject)`, as it was with the old global). A new edit shows after a reload.
- A tab's tooltip doesn't change language until the page is drawn again (Bootstrap's tooltip keeps the text it read at start).
- OMD's activity buttons open `Modal.show('ActivityFlows')` and `Modal.show('ActivityIssues')`: there are no such templates, so the `.flows-button` and `.issues-button` handlers do nothing (they were like that before the split).
- OMD's `logo/favicon/manifest.json` lists its icons at the site root (`/android-icon-36x36.png`...), where they never were: the web app manifest's icons don't load (also before the move to `/product/`).
- OMD's geocoding errors (a wrong key, an address not found) reach the client as a generic 500, not as a `Meteor.Error` with a reason.
- OMD's `editActivity`, `editActivityNewProcess` and `editActivityLocation` change a shallow copy of the project, so the version's diff is probably taken against an already-changed `processes` array (read in the code, not checked; kept as it was, since `methods-trace.js` compares the dumps).

## Then

- Cut `OpenMetaPlatform` from this repo: the platform files plus `imports/platform/`, with `imports/product/` coming from each product's repo (`bin/use-product`, or a git submodule at that path), and `test-scripts` split into platform checks (`routes.js`, `security.js`, `permissions.js`, `chat-trace.js`, `settings.js`, `assets.js` already run against any product) and product checks (OMD's: `methods-trace.js`, `delete-activity.js`, `activity-elements.js`, `discussion-attach.js`, ...; the template's: `notes.js`).
- Publish `../OpenMetaTemplate` as the OpenMetaTemplate repo on GitHub (not done: local repo only).
