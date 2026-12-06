# Platform split: what is left

After the spike on branch `platform-split` (see `BOUNDARY-MAP.md`, section 10). The product lives in `app/imports/product/` and reaches the platform through `app/imports/platform/api.js`. Still to do before the platform can be cut into its own repo:

## Still mixed (S) in the platform's files

- **Settings.** `GoogleMapsAPIkey` (product: geocoding and maps) sits next to `TOS` and `privacy` in `lib/collections/settings.js`, `server/bootstrap.js` (defaults), `updateSettings` (one method with three arguments) and the Admin page form. The product needs a way to add its settings fields.
- **`edit_html` modal.** The generic editor of project text fields also edits the product's `community` and `designers`; `editableProjectFields` already comes from the product, the modal's labels and fields don't.
- **Home, about and help pages.** Their structure is platform, their text (slogan, research citation, help on activities, flows, contradictions) is OpenMetaDesign's. They need slots filled by product templates or texts.
- **Styles.** `client/stylesheets/main.css` mixes platform styles with the brand: the `.logoOMD` wordmark (`content: "÷÷÷OpenMetaDesign"`), colours, the Dosis font. Theme tokens (colours, fonts) for the brand are not designed yet.
- **Head.** The icon font (`icomoon`, the product's) is still linked from `client/head.html`.

## Assets

- `public/logo/`, `public/font/`, `public/map/` and the activity-system SVGs are the product's, but Meteor serves only `app/public/`. The brand points at them by URL. A product in its own repo needs a way to ship assets: copied into `public/` at build time, or served by the platform from the product's folder.

## Contract

- A `product.json` (name, title, the platform version range it works with) does not exist yet.
- Template names: the product's templates keep generic names (`Activities`, `Flows`, `Contradictions`, `Activity`...). Blaze has one namespace, so a second product, or a platform template with the same name, would clash. Prefix them (`Omd...`) when a second product exists.
- The product's own routes, nav items and settings fields (contract items 6 and 9 of section 8): none were needed by OpenMetaDesign, so no hook exists yet.
- npm dependencies stay in `app/package.json` (see section 10 for what a separate `package.json` would need).

## Known bugs and leftovers found during the spike (behaviour kept as it was)

- `discussionAdded` (`imports/product/project.js`, was in `updateDiscussion`): its updates select `'_id': thisDocument`, the whole document instead of its id, so a discussion's id is never written into the flow, contradiction or activity.
- `updateDiscussion` records the discussion in the project only when the discussion already existed.
- `Meteor.publish('projects')` and the product's publications send every document to every subscriber.
- ActivityElements written before `fix/data-bugs` may have stale descriptions or `processId` (no rebuild script, by decision).
- Spanish translations are missing or empty for many keys (both platform and product).

## Then

- Cut `OpenMetaPlatform` from this repo: the platform files plus `imports/platform/`, with `imports/product/` coming from each product's repo (for example a git submodule at that path), and `test-scripts` split into platform and product checks.
