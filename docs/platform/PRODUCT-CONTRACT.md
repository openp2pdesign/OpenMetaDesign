# The product contract (platform 0.2)

What a product must give the platform, and what it gets from it. Written from what the minimal second product, the template product (`../OpenMetaTemplate`: projects with notes), needed on branch `platform-contract` (platform 0.1), and changed on branch `platform-api` (platform 0.2, December 2026): one declaration per entry file (`defineProduct`), `editProject`, settings fields, a `public/` folder, translatable tabs, a template prefix and a licence in `product.json`. Checked against OpenMetaDesign's product (`app/imports/product/`).

A product is a folder, not a Meteor package: the platform's slot `app/imports/product/`. Put one there with `bin/use-product <git URL or folder>` (see the script's header). Meteor loads nothing in `imports/` by itself: the platform imports the product's entry files.

## 1. Files

| File | Required | What it is | Imported by |
|---|---|---|---|
| `product.json` | yes | `name` (lowercase, no spaces), `title`, `description`, `version`, `platform` (the platform API version it is written for, `major.minor`), `prefix` (of its template names, a capitalised word: `Omd`, `Tpl`), `license` (section 9) | `lib/product.js` (checked at startup), `client/lib/i18n.js`, `bin/use-product` |
| `both.js` | yes | Client and server: the product's collections and i18n files; ends with `export default defineProduct({ brand, projectFields, settingsFields })` | `lib/product.js` |
| `server.js` | yes | Imports `both.js`; methods, publications; ends with `export default defineProduct({ ...server hooks })` (section 3) | `server/product.js` |
| `client.js` | yes | Imports `both.js` and every template (`.html`, `.css`, `.js`, explicitly); ends with `export default defineProduct({ projectPage, pages })` (section 4) | `client/product.js` |
| `brand.js` | no | The brand (section 5), usually kept apart and imported by `both.js` | `both.js` |
| `public/` | no | Static files, served at `/product/...` (section 6) | copied by `bin/use-product` |
| `i18n/<lang>.i18n.json` | no | The product's texts, imported by `both.js` | `both.js` |
| `LICENSE`, `README.md`, anything else | no | | |

`bin/use-product` refuses a product without `product.json`, `both.js`, `server.js` or `client.js`, without `prefix`, written for another platform version, or with a template whose name doesn't start with the prefix; it warns when `license` is missing. The app refuses to start for the same reasons (`lib/product.js`: "The product X is written for platform Y, this is platform Z"; `client/product.js`: "The product X has templates without its prefix").

## 2. `defineProduct`

Each entry file ends with `export default defineProduct({ ... })` (from `/imports/platform/api.js`), with the keys of that file:

| Key | File | Type | Default |
|---|---|---|---|
| `brand` | `both.js` | object, required (section 5) | |
| `projectFields` | `both.js` | SimpleSchema fields, added to the project schema | `{}` |
| `settingsFields` | `both.js` | array (section 7) | `[]` |
| `initialProject`, `editableProjectFields`, `removeProjectData`, `discussionTarget`, `discussionAdded` | `server.js` | section 3 | section 3 |
| `projectPage`, `pages` | `client.js` | section 4 | section 4 |

`defineProduct` checks its argument when it is called, at startup: an unknown key (a typo such as `removeProjectDta`) or a value of the wrong type throws, naming the key. The platform's loaders then check that each file declared only its own keys ("`initialProject` belongs in the product's server.js, not in client.js") and that the file has a declaration at all. On the client, every tab title and settings label must be an i18n key with an English text. Nothing falls back to a default silently any more, except for keys that are left out.

The product's own modules (collections, schemas) may still be named exports of `both.js`: its other files import them from there.

## 3. The project

The platform's `ProjectSchema` has the generic fields: `title`, `description`, `release`, `license`, `createdBy`, `createdByID`, `createdAt`, `users`, `versions`, `versionsCount`, and the stats. The product adds its own with `projectFields` in `both.js`; the platform extends the schema with them before it attaches it:

```js
export default defineProduct({
    brand: brand,
    projectFields: { notes: { type: String, max: 10000, optional: true } }
});
```

- Make the product's fields optional, or give them in `initialProject()`.
- collection2 cleans every write: empty strings are removed (`removeEmptyStrings`) and strings trimmed. A field set to `''` is not stored; `$set: { notes: '' }` removes it. The template's notes are absent on a new project, and saving blank notes clears them.
- Change a project only through `editProject` (section 8): it checks the user, writes and records the version.

Server hooks, all optional (`server/product.js` gives a default for each one the product leaves out):

| Key | Called by | Default |
|---|---|---|
| `initialProject()` → object | `createProject`: the product's fields of a new project | `{}` |
| `editableProjectFields` → array of field names | `editProjectField`: the product's fields the generic field editor may change, besides `title`, `description`, `release`, `license` | `[]` |
| `async removeProjectData(projectId)` | `deleteProject`: removes the product's own documents of the project | nothing |
| `async discussionTarget(attachedTo)` → `{ description, icon }` or undefined | `updateDiscussion`, for a new discussion: what it is attached to, if that is one of the product's elements | undefined |
| `async discussionAdded(projectId, elementId, discussionId, writeOptions)` | `updateDiscussion`, when the discussion already existed: records it in the product's element (select by `_id` *and* `projectId`) | nothing |

The template uses none of them (`export default defineProduct({})`). OpenMetaDesign uses all five.

## 4. Client (`client.js`)

```js
export default defineProduct({
    projectPage: {
        tabs: [{ id: 'view-notes', title: 'tpl_notes_tab_title', icon: 'fa fa-sticky-note', template: 'TplNotesTab', order: 10 }],
        visualization: null,   // template name: the big area above the tabs (OMD: OmdVizVisualization)
        info: null,            // template name: the column next to the description (OMD: OmdProjectCommunity)
        events: {},            // an event map added to the project page (ProjectsViz)
        subscriptions: []      // publications the project page subscribes to
    },
    pages: { home: null, help: null }   // template names
});
```

Everything is optional (`client/product.js` fills in the defaults); `projectPage` and each tab are checked for unknown keys too.
- **Tabs.** Shown with the platform's own tabs, Discussions (30), JSON (60) and Versions (70), sorted by `order`. `title` is an **i18n key** (the tab's tooltip): the platform's are `tab_discussions`, `tab_json`, `tab_versions`.
- **Pages.** `pages.home` replaces the whole home page. `pages.help` replaces the help page. Without them, the platform shows a generic home (the brand's title and description, and a sign-in button) and a generic help page.
- **Project fields.** The project page draws the edit buttons of the project's fields itself: every `<span class="html-edit-button" id="html-edit-button-<field>">` in the page, the product's included. A click opens the platform's field editor (`EditHtml`), which also has the field's discussion.
- **Template names** share one namespace with the platform's and with each other: each must start with the product's `prefix` (`product.json`). The client checks it at startup, with the templates registered while the product's `client.js` loads (`imports/platform/template_names.js`); `bin/use-product` checks the `<template name="...">` of the product's `.html` files. Give CSS classes the same prefix in lowercase (`tpl-...`, `omd-...`: not checked).
- **The current project** is `currentProject()` (the document, reactive) and `currentProjectId()`, from the platform API; undefined outside a project page. The platform no longer has the globals `thisProject` and `thisProjectID` (OpenMetaDesign still uses variables with those names, declared as its own in `ui/globals.js`).

## 5. Brand

```js
export const brand = {
    name: 'OpenMetaTemplate',            // the product's name in texts
    title: 'OpenMetaTemplate',           // the page title
    description: '...',                  // the meta description, and the generic home's slogan
    logo: { small: url, large: url },    // the navbar's logos ({{brand.logo.small}})
    headTags: ['<link rel="icon" ...>']  // added to every page's head, after the CSS links
};
```

`name`, `title` and `description` are required, `logo` and `headTags` optional; no other key. All of it is in the served HTML (`server/brand.js`). Templates read it with `{{brand.*}}`. URLs of the product's own files start with `/product/` (section 6).

## 6. Public files

A product's `public/` folder is copied to `app/public/product/` and served at `/product/<path>`: `public/logo/OMD_logo_small.svg` is `/product/logo/OMD_logo_small.svg`. The copy is made by `app/scripts/copy-product-public.js`, which runs on `meteor npm install` (postinstall), on `meteor npm run copy-product-public`, in `bin/use-product` and in the Dockerfile; `app/public/product/` is not in git, and `app/imports/product/public/` is in `.meteorignore`. **After changing a file in the product's `public/`, run `meteor npm run copy-product-public`**: Meteor serves the copy.

- Write absolute URLs (`/product/...`). A relative one (`../as_activity_label.svg`) resolves against the page's URL.
- Inside a CSS file in `public/`, relative URLs resolve against the CSS file, as usual (OMD's icon font: `/product/font/icomoon/style.css` loads `fonts/icomoon.woff`).
- `app/public/` itself holds only the platform's own files (none yet).
- Meteor answers an unknown path with the app's HTML page and a 200, so a missing file doesn't show as a 404 (`../test-scripts/assets.js` compares bytes).

## 7. Settings

The settings document (`Settings`, one document, flat: `{ _id, TOS, privacy, <product's keys> }`) holds the platform's fields and the product's. A product declares its own in `both.js`:

```js
settingsFields: [{
    key: 'GoogleMapsAPIkey',            // a word; not TOS, privacy or _id
    label: 'omd_settings_google_key',   // an i18n key
    type: 'text',                       // text or textarea
    secret: true,                       // true: only admins receive it
    link: { url: 'https://...', label: 'omd_get_api_key', icon: 'fa fa-map-marker' }   // optional: a button next to the field
}]
```

- The platform's own fields are `TOS` and `privacy` (textarea, public).
- **The Admin page** draws its form from the declarations: the product's fields first, then the platform's.
- **`updateSettings(values)`** (admins only): an object with some of the declared keys, each a string. An unknown key is refused (`Meteor.Error('invalid-field')`), a wrong type too (`Match failed`), and nothing is saved. An empty value (or only spaces) removes the field.
- **Who receives them:** the `settings` publication sends the public fields to every client (also logged out: the terms of service and privacy pages); `adminSettings` sends the secret ones to admins only. A field stored but not declared (say, another product's) goes to no one. Client writes to `Settings` are denied.
- **Reading them:** on the client, `Settings.findOne()` has the public fields (and, on the Admin page, the secret ones); on the server, `await Settings.findOneAsync()` has all of them (OMD's geocoding reads `GoogleMapsAPIkey` there).
- A new settings document gets `'...'` for the platform's fields; the product's fields are absent until an admin sets them.

## 8. Platform API (`/imports/platform/api.js`)

The product imports platform code only from here. The **bold** names are the ones the template product uses.

| Side | Export | What |
|---|---|---|
| both | `platformVersion` | `'0.2'` |
| both | **`defineProduct`** | the declaration (section 2) |
| both | **`Projects`**, `ProjectSchema`, **`Settings`**, `Discussions` | collections and the project schema |
| both | **`i18n`** | universe:i18n: `i18n.__('key')`; in templates `{{_ "key"}}` |
| both | `autoValueUsername` | for the product's own schemas' `createdBy` fields |
| server | **`editProject(userId, projectId, change, options)`** | see below |
| server | `requireProjectEditor(userId, projectId)`, `requireLoggedIn(userId)`, `requireProjectOwnerOrAdmin(userId, projectId)`, `canEditProject(userId, projectId)` | the permission rules: each throws `Meteor.Error('not-authorized')` |
| server | `updateProjectAsync`, `saveProjectChange` | the two halves of `editProject`, for special cases |
| server | `autoValueContext(userId)` | write options for the product's own collections' autoValues |
| server | `autocompleteCursor` | for autocomplete publications |
| client | **`currentProject()`**, **`currentProjectId()`** | the project of the current project page (reactive) |
| client | **`Modal`** | `Modal.show(templateName, data)`, `Modal.hide(templateInstance)` |
| client | `Tables`, `tabTooltips`, `inlineDateTimePicker`, `pickedDate` | the platform's tables and form helpers |

**`editProject`** checks that the user can edit the project (an admin, its owner or an invited user), makes the change, and saves the new version (numbered, with the diff against the project as it was), adds the user to `users[]` and counts the edit. The template's method is one call:

```js
await editProject(this.userId, projectId, { $set: { notes: notes } });
```

When the change is computed from the project, written in several steps, or writes the product's own collections too, pass a function. It runs after the check; `update(selector, modifier, updateOptions)` writes this project only (its `_id` is always added to the selector):

```js
await editProject(this.userId, projectId, async (project, update) => {
    const flowId = await Flows.insertAsync({ projectId: projectId, flowData: flowData });
    await update({}, { $push: { flows: Object.assign(flowData, { id: flowId }) } });
}, {
    beforeStats: async (update) => { /* after the version and users[], before the stats */ },
    afterVersion: async (update) => { /* right after the version */ }
});
```

With a modifier object, `options` may also have `selector` (e.g. `{ 'processes.id': processId }` for a positional `$`) and `updateOptions`. `editProject` returns what the function returns. OpenMetaDesign's twelve methods and the platform's `editProjectField` use it.

## 9. Licence

The platform (this repo, later OpenMetaPlatform) is licensed under the AGPL-3.0. A product running on it is served together with it, as one program; each product keeps its own licence, as long as that licence is compatible with the AGPL-3.0 (MIT, BSD, Apache-2.0, LGPL-3.0, GPL-3.0 and AGPL-3.0 are; GPL-2.0-only is not). Say which one in `product.json`, as an SPDX identifier: `"license": "MIT"` (the template), `"license": "AGPL-3.0"` (OpenMetaDesign). `bin/use-product` reports it and warns when it is missing; put the licence's text in the product's `LICENSE` file.

## 10. npm dependencies

They go in the platform's `app/package.json`; a product has no `package.json` of its own (the template needs none; OpenMetaDesign uses `d3`, `d3-fetch`, `leaflet`, `node-geocoder`). `bin/use-product` warns if a product has one. See `BOUNDARY-MAP.md` section 10 for what a separate one would need.

## 11. What changed from platform 0.1

A product written for 0.1 needs these changes (OpenMetaTemplate's commit "Product Template 0.2.0" shows all of them):

1. `product.json`: `"platform": "0.2"`, a `"prefix"`, a `"license"`.
2. `both.js`: `export default defineProduct({ brand, projectFields })` instead of `ProjectSchema.extend(...)` and `export { brand }`.
3. `server.js`: `export default defineProduct({ initialProject, ... })` instead of named exports (`export default defineProduct({})` with no hooks).
4. `client.js`: `export default defineProduct({ projectPage, pages })` instead of named exports.
5. Tab titles: i18n keys.
6. Templates: renamed with the prefix.
7. `thisProject` / `thisProjectID` → `currentProject()` / `currentProjectId()`; `i18n` from the platform API.
8. Methods: `editProject` instead of `requireProjectEditor` + `updateProjectAsync` + `saveProjectChange` (these still work).
9. Static files: in `public/`, with `/product/` URLs.
10. `updateSettings` takes an object (`{ TOS, privacy, ... }`), not three strings.

## 12. What the second product taught us (platform 0.1)

Found by running the platform with the template product (`../test-scripts`: `notes.js`, and `routes.js`, `security.js`, `permissions.js`, `chat-trace.js` with `BASE=http://localhost:3100`), and fixed on `platform-contract` or `platform-api`:

1. **Hooks were silently required**: a missing named import is just `undefined`. Every hook got a default; now the declaration is checked too (section 2).
2. **A missing `events` map broke every page.** All of `projectPage` has defaults.
3. **The platform's field edit buttons were drawn by OMD's timeline.** The project page draws them now.
4. **The help page was empty, with no error**, and the home page was OMD's. Both are product pages, with generic fallbacks.
5. **Empty strings are not stored** (collection2's cleaning, section 3).
6. **Implicit globals** (`thisProject`, `i18n`): now `currentProject()` and `i18n` in the API.
7. **The Admin page showed OMD's "Google's Geocoding API Key"**, and the settings publication sent the key to every client, logged out ones included: now declared settings fields, secret ones for admins only (section 7).
8. **Tab titles couldn't be translated**: now i18n keys.
9. **The test scripts assumed OMD**: they read `BASE` (MongoDB on its port + 1); `permissions.js` and `chat-trace.js` check only the platform's rules with another product.

Still open: see `TODO.md`.
