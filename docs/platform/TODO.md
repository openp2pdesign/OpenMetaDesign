# Platform split: what is left

After the spike (`platform-split`, see `BOUNDARY-MAP.md` section 10) and the second product (`platform-contract`, see `PRODUCT-CONTRACT.md`). The product lives in `app/imports/product/` and reaches the platform through `app/imports/platform/api.js`.

Done on `platform-contract`: every hook and every part of `projectPage` has a default; the field edit buttons are drawn by the platform; `product.json` with a platform version check; the home and help pages come from the product, or a generic page; OMD's page CSS, brand CSS and icon font are in the product; the language key in `localStorage` comes from `product.json`; `bin/use-product`.

## Still OpenMetaDesign's, in the platform (with a proposal each)

Found by grepping everything outside `app/imports/product` for activit, flow, contradiction, process, participation, OpenMetaDesign, OMD, geocod, leaflet, Google, and by running the template product.

- **Settings and the Admin page.** `GoogleMapsAPIkey` (OMD's geocoding) is in the platform's `lib/collections/settings.js`, `server/bootstrap.js` (its default), `updateSettings(newGoogleMapsAPIKey, newTOS, newPrivacy)` and the Admin page's form, which every product shows. *Proposal:* the product exports `settingsFields` (`SettingsSchema.extend`, like the project schema) and an `adminSettings` template that the Admin page includes, with its own method (OMD: `updateGeocodingSettings`); `updateSettings(newTOS, newPrivacy)` keeps the platform's two. This changes a method's arguments, so the test scripts (`methods-trace.js`, `permissions.js`, `security2.js`) change with it: decide first.
- **Brand styles.** `client/stylesheets/main.css` loads the Dosis and Fira Sans fonts from Google Fonts and sets OMD's colours (orange buttons `#f57f2a`, also in `projects/viz/viz.css`, the tab and legend icons). *Proposal:* a few CSS custom properties (`--brand-primary`, `--brand-font`, `--brand-heading-font`) set by the product's CSS, used by the platform's; the font links move to `brand.headTags`.
- **Public assets.** `public/` holds only OMD's files: `logo/` (with the favicons), `font/icomoon/`, `map/`, the activity-system SVGs (`as_*.svg`, `flow_*.svg`, `contradiction_*.svg`). Meteor serves only `app/public/`. *Proposal:* a product has a `public/` folder; `bin/use-product` copies it to `app/public/product/` (git-ignored in the platform repo), and the product's URLs start with `/product/`. OMD's URLs change, so its brand, templates and CSS change with them.
- **Page title.** `÷÷÷Open Meta Design` (OMD's brand), a known leftover.
- **Dockerfile and docker-compose** say OpenMetaDesign: right for this app; the platform repo will need its own.
- **`package.json`**: `leaflet`, `node-geocoder`, `d3`, `d3-fetch` are OMD's (see `BOUNDARY-MAP.md` section 10).
- **Template names.** OMD's templates keep generic names (`Activities`, `Flows`, `Contradictions`, `Activity`...); only the pages moved on this branch are prefixed (`OmdHome`, `OmdAbout`, `OmdHelp`). *Proposal:* prefix the rest with `Omd`, one family at a time, checked with `project-page.js` and `css-rules.js` as in the split.

Not OMD's, although the grep finds them: `ProjectActivityViz` (the platform's chart of edits and comments), DataTables' `processing` option, the `pre` and `.svg-button` styles (the field buttons), the field editor `EditHtml` (generic: its label is the field's id; an i18n label per field would be better).

## Platform API (see `PRODUCT-CONTRACT.md` section 9)

- `defineProduct({...})`, checked at startup, instead of named exports.
- `editProject(userId, projectId, modifier)`: permission, write, version in one call.
- `currentProject()` and `i18n` in the client API, instead of the globals `thisProject`, `thisProjectID`.
- Tab titles as i18n keys.
- The product's own routes and nav items (contract items 6 and 9 of `BOUNDARY-MAP.md` section 8): neither product needed them yet.
- Template prefix declared in `product.json` and checked; platform version ranges.

## Known bugs and leftovers (behaviour kept as it was)

- `updateDiscussion` records the discussion in the project only when the discussion already existed.
- `Meteor.publish('projects')` and the product's publications send every document to every subscriber (needs a decision).
- ActivityElements written before `fix/data-bugs` may have stale descriptions or `processId` (no rebuild script, by decision).
- Spanish translations are missing or empty for many keys (both platform and product).

## Then

- Cut `OpenMetaPlatform` from this repo: the platform files plus `imports/platform/`, with `imports/product/` coming from each product's repo (`bin/use-product`, or a git submodule at that path), and `test-scripts` split into platform checks (`routes.js`, `security.js`, `permissions.js`, `chat-trace.js` already run against any product) and product checks (OMD's: `methods-trace.js`, `delete-activity.js`, `activity-elements.js`, `discussion-attach.js`, ...; the template's: `notes.js`).
- Publish `../product-template` as the product-template repo on GitHub (not done: local repo only).
