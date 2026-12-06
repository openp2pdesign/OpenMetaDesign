# OpenMetaDesign boundary map (draft 2)

Written 2026-12-06 for the OpenMetaPlatform split.

**Basis.** The `app/` folder of OpenMetaDesign at commit `9d69f32` (Meteor 3.6.2, Blaze, Bootstrap 5.3.9). Nothing was run. I read these files in full or in part: `lib/routes.js`, `lib/methods.js`, `lib/accounts.js` (head), `lib/collections/projects.js` and `settings.js` (schemas), `lib/controllers/viz_controller.js`, `server/publish.js`, `server/methods.js` (method list, `createProject`, `editProjectField`), `server/bootstrap.js`, `server/roles.js`, `server/accounts.js`, `client/templates/layouts/master_layout/master_layout.html`, `projects/viz/viz.html`, `home.html`, `about.html` (head), `client/lib/tables.js` and `globals.js` (heads), `client/head.html`. Everything else is classified from its file name, size and neighbours, so treat those rows as proposals to check.

**Classes.** `P` platform: shared by every app. `X` product: OpenMetaDesign-specific, moves to the `openmetadesign` product package. `S` split: one file holds both, and must be cut.

**Size.** All 327 files in `client/`, `lib/`, `server/`, `i18n/` and `public/` are covered by a row below (checked with a script). Counting source files only (no vendored CSS, SVG, JSON or images): 125 files and 3,922 lines are platform, 90 files and 6,646 lines are product, and 27 files and 4,237 lines need a split. About a third of the split lines are `server/methods.js` and `lib/collections/projects.js`, so the first real work is in those two files.

## 1. The seam that matters

Every domain method in `server/methods.js` ends with the same block, repeated about 15 times:

1. `diff(oldVersion, newVersion)` with `deep-diff`, pushed to `versions[]`
2. add the user to `users[]` with `$addToSet`
3. insert an `EditStats` row
4. call `resampleStats(projectId)`

That block is the platform's contract for "a project changed". It becomes one platform function, for example `saveProjectChange({ projectId, oldDoc, userId })`, and every product method calls it. Until it exists the product cannot be separated, because the version history, user list and statistics would otherwise be copied into each product.

## 2. Server

| Path | Class | Note |
|---|---|---|
| `server/accounts.js` | P | `onCreateUser`: profile copy, username and e-mail normalization |
| `server/roles.js` | P | first user is admin, others `default` |
| `server/bootstrap.js` | S | default `Settings`: `TOS` and `privacy` are P, `GoogleMapsAPIkey` is X (maps) |
| `server/lib/` | P | `autoValueContext`, `updateProjectAsync` |
| `server/migrations/` | P | one-off roles migration, can be dropped from products |
| `server/publish.js` | S | P: `projects`, `myprojects`, `usersList`, roles publication, `adminUsers`, `settings`, `discussions`, `projectstats`, `autocompleteProjects`, `autocompleteUsers`, `invitedUsersToProjects`. X: `activities`, `activityelements`, `flows`, `contradictions`, `autocompleteActivities`, `autocompleteActivityElements` |
| `server/methods.js` | S | see the table below (1776 lines) |

Methods in `server/methods.js`:

| Method(s) | Class | Note |
|---|---|---|
| `autocompleteUsernames`, `deleteAdmin`, `addAdmin`, `deleteUser`, `updateUserFirstName`, `updateUserLastName`, `updateUserBio`, `updateUserEmail`, `updateSettings` | P | `requireAdmin` and `requireSelfOrAdmin` helpers are P |
| `createProject` | S | generic scaffold (stats, invited-users document, first version) is P; the default project body (4 processes, 3 separators, `community`, `designers`) is X, returned by a product `initialProject()` |
| `deleteProject` | P | removes stats; the product needs a hook to remove its own collections |
| `editProjectField` | P | generic fields; product fields `community` and `designers` go through it today |
| `updateDiscussion`, `updateInvitedUsersToProject` | P | |
| `resampleStats` helper | P | |
| `addActivity`, `editActivity`, `editActivityNewProcess`, `editActivityLocation`, `deleteActivity`, `deleteActivityButNotFlowsContradictions` | X | `editActivityLocation` uses `node-geocoder` |
| `addFlow`, `updateFlow`, `deleteFlow` | X | |
| `addContradiction`, `updateContradiction`, `deleteContradiction`, `contradictionLevel` helper | X | |

## 3. Shared code (lib)

| Path | Class | Note |
|---|---|---|
| `lib/accounts.js` | P | `AccountsTemplates` fields; terms URL still a TODO |
| `lib/normalize_username.js` | P | |
| `lib/validation.js` | P | `validateEmail`, `validateUsername` (implicit globals; `validateUsername` calls a sync `findOne`, so it only works on the client in Meteor 3) |
| `lib/methods.js` | P | `userExists` |
| `lib/routes.js` | S | P: `/`, `admin`, `me`, `tos`, `privacy`, `help`, `login`, `projects/list`. `projects/:_id` is P, but must render the product's project template |
| `lib/controllers/` | P | `VizController` only subscribes to `projects` and requires login |
| `lib/collections/projects.js` | S | generic fields: `title`, `description`, `license`, `release`, `createdBy*`, `createdAt`, `lastUpdated*`, `versions`, `versionsCount`, `discussions`, `users`. Product fields: `designers`, `community`, `processes`, `separators`, `flows`, `contradictions`, `activitiesCount`. Also holds the Location, TimeInterval, Activity, Process, Flow, Contradiction sub-schemas (all X) |
| `lib/collections/settings.js` | S | `TOS`, `privacy` are P; `GoogleMapsAPIkey` is X |
| `lib/collections/discussions.js` | P | `attachedTo` is a string, so it is generic; also configures `SimpleChat` |
| `lib/collections/projectstats.js` | P | |
| `lib/collections/editstats.js` | P | |
| `lib/collections/commentstats.js` | P | |
| `lib/collections/invited_users_to_projects.js` | P | |
| `lib/collections/auto_values.js` | P | |
| `lib/collections/activities.js` | X | separate collection, besides the array embedded in `projects` |
| `lib/collections/activity_elements.js` | X | |
| `lib/collections/contradictions.js` | X | |
| `lib/collections/flows.js` | X | |

## 4. Client: templates

| Path | Class | Note |
|---|---|---|
| `client/templates/layouts/` | S | nav items: P (me, projects, admin, help, sign out); the logo and the brand are branding |
| `client/templates/home/` | S | slogan text is branding, the structure is P |
| `client/templates/about/` | S | all text is OMD (research citation); the page itself is P |
| `client/templates/app_help/` | S | the page is P, the help text is X |
| `client/templates/admin/` | P | |
| `client/templates/login/` | P | |
| `client/templates/me/` | P | |
| `client/templates/privacy_page/` | P | |
| `client/templates/t_o_s_page/` | P | |
| `client/templates/shared/` | P | |
| `client/templates/forms/` | P | `datepicker`, `i18n_dropdown` |
| `client/templates/discussion_input/` | P | |
| `client/templates/autocomplete/user_pill/` | P | |
| `client/templates/autocomplete/project_pill/` | P | |
| `client/templates/autocomplete/not_found_pill/` | P | |
| `client/templates/autocomplete/activity_pill/` | X | |
| `client/templates/autocomplete/activity_element_pill/` | X | |
| `client/templates/buttons/discussion_buttons/` | P | |
| `client/templates/buttons/edit_project/` | P | |
| `client/templates/buttons/edit_user/` | P | |
| `client/templates/buttons/join_project/` | P | |
| `client/templates/buttons/user_roles/` | P | |
| `client/templates/buttons/activities_buttons/` | X | |
| `client/templates/buttons/contradiction_buttons/` | X | |
| `client/templates/buttons/flow_buttons/` | X | |
| `client/templates/modals/change_password/` | P | |
| `client/templates/modals/confirm_user_delete/` | P | |
| `client/templates/modals/generic_modal/` | P | |
| `client/templates/modals/invite_users_to_project/` | P | |
| `client/templates/modals/user_profile_edit/` | P | |
| `client/templates/modals/project/confirm_project_delete/` | P | |
| `client/templates/modals/project/discuss_modal/` | P | |
| `client/templates/modals/project/edit_html/` | S | generic editor for project text fields; `community` and `designers` are X |
| `client/templates/modals/project/activity/` | X | |
| `client/templates/modals/project/activity_delete/` | X | |
| `client/templates/modals/project/activity_discuss/` | X | thin wrapper over the platform discussion |
| `client/templates/modals/project/activity_edit/` | X | 365 lines of JS |
| `client/templates/modals/project/activity_help/` | X | |
| `client/templates/modals/project/activity_location/` | X | |
| `client/templates/modals/project/activity_view/` | X | |
| `client/templates/modals/project/activity_where/` | X | |
| `client/templates/modals/project/contradiction/` | X | |
| `client/templates/modals/project/contradiction_edit/` | X | |
| `client/templates/modals/project/contradiction_help/` | X | |
| `client/templates/modals/project/contradiction_view/` | X | |
| `client/templates/modals/project/flow/` | X | |
| `client/templates/modals/project/flow_edit/` | X | |
| `client/templates/modals/project/flow_help/` | X | |
| `client/templates/modals/project/flow_view/` | X | |
| `client/templates/projects/list/` | P | no product references (checked) |
| `client/templates/projects/discuss/` | P | |
| `client/templates/projects/discussions/` | P | no product references (checked) |
| `client/templates/projects/project_activity_viz/` | P | edit-statistics chart (`britecharts`); reads `Projects` and `ProjectStats` only (checked) |
| `client/templates/projects/viz_json/` | P | shows the project document as JSON (checked) |
| `client/templates/projects/viz_versions/` | P | reads `thisProject.versions` only (checked); it relies on the implicit global `thisProject` |
| `client/templates/projects/viz/` | S | project page shell: title, release, description are P; `community` and the tab set are X |
| `client/templates/projects/activities/` | X | |
| `client/templates/projects/flows/` | X | |
| `client/templates/projects/contradictions/` | X | |
| `client/templates/projects/viz_locations/` | X | `leaflet`, geocoded data |
| `client/templates/projects/viz_visualization/` | X | the D3 timeline: 1276 lines of JS plus `d3.timeline.js` |

## 5. Client: libraries, styles, head

| Path | Class | Note |
|---|---|---|
| `client/lib/bootstrap.js` | P | |
| `client/lib/bootstrap/` | P | vendored `bootstrap.css`, 12,064 lines: check why it is committed |
| `client/lib/data_table/` | P | |
| `client/lib/datetimepicker.js` | P | |
| `client/lib/datetimepicker/` | P | |
| `client/lib/globals.js` | S | implicit globals: `thisProject`, `thisActivity`, `thisFlowID`... are almost all X |
| `client/lib/i18n.js` | P | contains the OMD brand string |
| `client/lib/init.js` | P | |
| `client/lib/modal.js` | P | |
| `client/lib/save_profile_field.js` | P | |
| `client/lib/select2.js` | P | |
| `client/lib/select2/` | P | |
| `client/lib/tab_tooltips.js` | P | |
| `client/lib/tables.js` | S | `Tables.Projects`, `Tables.InvitedProjects` and the user table are P; `Tables.Activities`, `Tables.Flows`, `Tables.Contradictions` are X |
| `client/stylesheets/` | S | `main.css` mixes platform styles and OMD brand colours |
| `client/head.html` | S | title and description are branding; favicons are branding |
| `client/collections/` | P | empty |

## 6. i18n and public assets

| Path | Class | Note |
|---|---|---|
| `i18n/en/` | S | 150 keys in one flat namespace; activity, flow and contradiction keys are X, the rest P. `en.i18n_old.json` is empty |
| `i18n/es/` | S | 125 keys, the same split |
| `public/logo/` | X | brand: becomes the product's logo and favicon set |
| `public/font/` | X | the icon font and SVGs for the 7 activity elements |
| `public/map/` | X | |
| `public/as_activity_label.svg` | X | the activity-system SVGs (`as_*`, `flow_*`, `contradiction_*`, `process_*`) |
| `public/participation_viz_app.svg` | X | |

## 7. npm dependencies

| Package | Class | Note |
|---|---|---|
| `bootstrap`, `@popperjs/core`, `jquery`, `moment`, `select2`, `tributejs`, `pnotify`, `pretty-checkbox`, `datatables.net-bs5`, `@eonasdan/tempus-dominus`, `deep-diff`, `highlight.js`, `bcrypt`, `buffer`, `meteor-node-stubs`, `@babel/runtime` | P | |
| `britecharts` | P | used by the statistics chart; check which `d3` major it needs |
| `d3` (^5.16), `d3-fetch`, `d3-selection` | X | the OMD timeline is written for D3 v5 |
| `leaflet`, `node-geocoder` | X | locations |

Atmosphere packages in `app/.meteor/packages`: all of them are P (accounts, roles, `useraccounts:bootstrap`, `universe:i18n`, `aldeed:*`, `jparker:gravatar`, iron-router, `cesarve:simple-chat`).

## 8. Product contract, version 0

What a product has to provide, from this map:

1. `product.json`: name, title, the platform version range it works with.
2. Schema: fields added to the project document, and `initialProject()`, which `createProject` merges into the generic scaffold.
3. Methods: registered by the product; they call `saveProjectChange(...)` and a permission helper from the platform.
4. Collections and publications of its own (here: activities, flows, contradictions).
5. A project page: one template the platform route `projects/:_id` renders, plus a list of extra tabs the platform adds beside its own (discussions, versions, JSON, activity statistics).
6. Optional routes, nav items and settings fields.
7. Brand: logo files, favicon set, theme tokens (colours, fonts), `head` title and description.
8. Texts: i18n files in its own keys, and the home, about and help pages.
9. A hook to delete its own data when a project is deleted.

## 9. Findings and risks

- **Globals.** The code relies on globals: controllers (`VizController`...), `Router`, `Roles`, `AccountsTemplates`, `newUserRole`, and the implicit globals in `client/lib/globals.js`. In a Meteor package, globals have to be exported explicitly with `api.export`, and the project-page code in `viz_visualization.js` uses a dozen shared variables. This is the most likely thing to break in the spike.
- **Template names.** Blaze templates share one global namespace, so product templates need a prefix (`Omd...`) to avoid clashing with platform ones.
- **Visibility of projects.** `Meteor.publish('projects')` returns every project to every client that subscribes. Check whether that is intended, because the platform must own the visibility rule for all products.
- **D3 version.** The platform's statistics chart (`britecharts`) and the product's timeline both use D3. Upgrading D3 in one place can break the other.
- **Leftovers.** `client/head.html` has the title `÷÷÷Open Meta Design`; the two `*_old.json` i18n files are empty; the `allow` blocks in `lib/collections/projects.js` for the client do nothing (the server denies all writes); the commented-out "new project" nav item.
- **Vendored CSS.** `client/lib/bootstrap/bootstrap.css` (12,064 lines) is committed although `bootstrap` is also an npm dependency.

## 10. The spike (done, branch `platform-split`)

**Correction to draft 1.** The product is **not** a Meteor package: a package cannot import the app's code, and the product needs the platform's collections, `saveProjectChange` and permission helpers. The product is a folder inside the app, `app/imports/product/`, which Meteor never loads by itself.

### The layout

| File | What it is |
|---|---|
| `imports/product/both.js` | entry point, client and server: collections, schemas (adds its project fields with `ProjectSchema.extend`), brand, i18n |
| `imports/product/server.js` | entry point, server: methods, publications, and what the product adds to the platform's project methods (`project.js`) |
| `imports/product/client.js` | entry point, client: implicit globals, templates (each `.html`, `.css`, `.js` imported explicitly), tables, and `projectPage` |
| `imports/platform/api.js` | the only platform module the product imports. Client and server: `Projects`, `ProjectSchema`, `Settings`, `Discussions`, `autoValueUsername`. Server only: `saveProjectChange`, `autoValueContext`, `updateProjectAsync`, `canEditProject`, `requireLoggedIn`, `requireProjectEditor`, `requireProjectOwnerOrAdmin`, `autocompleteCursor`. Client only: `tabTooltips`, `inlineDateTimePicker`, `pickedDate`, `Tables`. The one-sided exports come from `server/lib/platform_api.js` and `client/lib/platform_api.js` through `require()` behind `Meteor.isServer` / `Meteor.isClient`: they are `undefined` on the other side, and no server file reaches the client bundle (checked). |
| `lib/product.js`, `server/product.js`, `client/product.js` | the platform's entry files: they import the product's entry points. `lib/product.js` attaches the project schema after the product has extended it, and re-exports the brand. |

### The contract, version 1 (what the product exports)

*Superseded by `PRODUCT-CONTRACT.md` (platform 0.1, branch `platform-contract`, written after a second product ran on the platform: optional hooks with defaults, `pages`, `product.json`; then platform 0.2, branch `platform-api`: `defineProduct`, `editProject`, settings fields, `public/`, template prefix, licence).*

1. Schema: `projectFields` (added to `ProjectSchema` before `attachSchema`), sub-schemas, its own collections.
2. Server (`server.js`): its methods and publications; `initialProject()` (the product fields of a new project, merged by `createProject` in the same key order), `editableProjectFields` (for `editProjectField`), `removeProjectData(projectId)` (for `deleteProject`), `discussionTarget(id)` and `discussionAdded(id, discussionId, writeOptions)` (for `updateDiscussion`).
3. Client (`client.js`): `projectPage` = `{ tabs, visualization, info, events, subscriptions }`. The project page shows the product's tabs with the platform's (discussions 30, JSON 60, versions 70), ordered by `order`; renders `visualization` and `info` with `Template.dynamic`; adds `events` to `ProjectsViz`; subscribes to `subscriptions`. It adds its tables to `Tables`.
4. Brand (`brand.js`): name, title, description, logos, head tags (favicons...). `server/brand.js` puts the head tags in the served page (`WebAppInternals.registerBoilerplateDataCallback`, `dynamicHead`); `{{brand.*}}` in templates (`client/brand.js`).
5. Texts: `imports/product/i18n/<locale>.i18n.json`, merged by universe:i18n with the platform's `i18n/` (no namespace: `{{_ "key"}}` unchanged).

### What we learned

- **Load order.** Eagerly loaded `.html` templates are registered before any app JS runs; imported ones only when imported. `client/lib/tables.js` read `Template.ActivitiesButtons` when it loaded, so moving the buttons alone left the tables without their Actions column. Anything that reads a product template at load time must live in the product, after the template's import.
- **CSS.** CSS imported by modules goes after all eagerly loaded CSS in the cascade. 30 pairs of rules changed order; none changes a computed style (same values, decided by specificity, or modals rendered in `body`, outside `.viz`). A product's CSS must not rely on its position among the platform's.
- **Globals.** The product declares its own implicit globals (`imports/product/ui/globals.js`); the platform keeps `thisProjectID`, `thisProject`, `item`.
- **Hidden coupling.** `updateDiscussion` (platform) looked up and wrote activities, flows and contradictions: now two product hooks.

### npm dependencies

They stay in `app/package.json` (the simple option, which works). Product only: `d3`, `d3-fetch`, `leaflet`, `node-geocoder` (`d3-selection` is not imported anywhere). Shared: `deep-diff`, `moment`, `pnotify`. A separate `imports/product/package.json` would need: its own `node_modules` (Meteor resolves imports by walking up from the importing file, so nested `node_modules` work), an install step in the Dockerfile and `postinstall`, its own lock file, and care with shared libraries: a second copy of `jquery` would not have the `select2` and Bootstrap plugins the product's templates use on the platform's `$`. npm workspaces (`"workspaces": ["imports/product"]` in `app/package.json`) would keep one lock file and hoist shared versions; not tried.

### Checked after every step

`test-scripts/checkpoint.sh <step>`: methods-trace (identical dump), permissions, delete-activity, versions, create-project, activity-elements, chat-avatar, chat-trace, security, security2, project-page (tabs, tables and buttons, timeline, map, templates), routes (every route, anonymous and logged in), brand-texts (served head, translations), checklist. All as before at steps 1, 2, 3a, 3b, 3c and 4 (at 4, brand-texts first differed only in the order translations were added; the test now sorts them).

What is left is in `docs/platform/TODO.md`.
