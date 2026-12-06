# The product contract (platform 0.1)

What a product must give the platform, and what it gets from it. Written from what the minimal second product, the template product (`../product-template`: projects with notes), actually needed, checked against OpenMetaDesign's product (`app/imports/product/`). Branch `platform-contract`, December 2026.

A product is a folder, not a Meteor package: the platform's slot `app/imports/product/`. Put one there with `bin/use-product <git URL or folder>` (see the script's header). Meteor loads nothing in `imports/` by itself: the platform imports the product's entry files.

## 1. Files

| File | Required | What it is | Imported by |
|---|---|---|---|
| `product.json` | yes | `name` (lowercase, no spaces), `title`, `description`, `version`, `platform`: the platform API version it is written for, `major.minor` | `lib/product.js` (checked at startup), `client/lib/i18n.js`, `bin/use-product` |
| `both.js` | yes | Client and server: extends the project schema, defines the product's collections, imports its i18n files, exports `brand` | `lib/product.js`, before `Projects.attachSchema` |
| `server.js` | yes | Imports `both.js`; methods, publications; exports the optional server hooks (section 3) | `server/product.js` |
| `client.js` | yes | Imports `both.js` and every template (`.html`, `.css`, `.js`, explicitly); exports `projectPage` and `pages` (section 4) | `client/product.js` |
| `brand.js` | yes, through `both.js` | `export const brand` (section 5) | `both.js` |
| `i18n/<lang>.i18n.json` | no | The product's texts, imported by `both.js` | `both.js` |
| `README.md`, anything else | no | | |

`bin/use-product` refuses a product without `product.json`, `both.js`, `server.js` or `client.js`, or written for another platform version; so does the app at startup (`lib/product.js`: "The product X is written for platform Y, this is platform Z").

## 2. The project schema

The platform's `ProjectSchema` has the generic fields: `title`, `description`, `release`, `license`, `createdBy`, `createdByID`, `createdAt`, `users`, `versions`, `versionsCount`, and the stats. The product adds its own in `both.js`, before the platform attaches the schema:

```js
import { ProjectSchema } from '/imports/platform/api.js';
ProjectSchema.extend({ notes: { type: String, max: 10000, optional: true } });
```

- Make the product's fields optional, or give them in `initialProject()` (section 3).
- collection2 cleans every write: empty strings are removed (`removeEmptyStrings`) and strings trimmed. A field set to `''` is not stored; `$set: { notes: '' }` removes it. The template's notes are absent on a new project, and saving blank notes clears them.
- Write the project only through the platform's `updateProjectAsync` and then `saveProjectChange` (section 6).

## 3. Server hooks (`server.js`), all optional

`server/product.js` gives a default for each one the product doesn't export.

| Export | Called by | Default |
|---|---|---|
| `initialProject()` → object | `createProject`: the product's fields of a new project | `{}` |
| `editableProjectFields` → array of field names | `editProjectField`: the product's fields the generic field editor may change, besides `title`, `description`, `release`, `license` | `[]` |
| `async removeProjectData(projectId)` | `deleteProject`: removes the product's own documents of the project | nothing |
| `async discussionTarget(attachedTo)` → `{ description, icon }` or undefined | `updateDiscussion`, for a new discussion: what it is attached to, if that is one of the product's elements | undefined |
| `async discussionAdded(projectId, elementId, discussionId, writeOptions)` | `updateDiscussion`, when the discussion already existed: records it in the product's element (select by `_id` *and* `projectId`) | nothing |

The template uses none of them. OpenMetaDesign uses all five.

## 4. Client (`client.js`)

```js
export const projectPage = {
    tabs: [{ id: 'view-notes', title: 'The notes of this project', icon: 'fa fa-sticky-note', template: 'TplNotesTab', order: 10 }],
    visualization: null,   // template name: the big area above the tabs (OMD: VizVisualization)
    info: null,            // template name: the column next to the description (OMD: ProjectCommunity)
    events: {},            // an event map added to the project page (ProjectsViz)
    subscriptions: []      // publications the project page subscribes to
};
export const pages = { home: null, help: null };   // template names
```

Everything is optional (`client/product.js` fills in the defaults).
- **Tabs.** They are shown with the platform's own tabs, Discussions (30), JSON (60) and Versions (70), sorted by `order`. `title` is plain text: it becomes the tab's tooltip, not an i18n key.
- **Pages.** `pages.home` replaces the whole home page. `pages.help` replaces the help page. Without them, the platform shows a generic home (the brand's title and description, and a sign-in button) and a generic help page.
- **Project fields.** The project page draws the edit buttons of the project's fields itself: every `<span class="html-edit-button" id="html-edit-button-<field>">` in the page, the product's included. A click opens the platform's field editor (`EditHtml`), which also has the field's discussion.
- **Template names** share one namespace with the platform's and with each other. Give the product's a prefix (`Tpl...`, CSS classes `tpl-...`). OpenMetaDesign's older templates don't have one yet (see TODO).

## 5. Brand (`brand.js`)

```js
export const brand = {
    name: 'Product Template',            // the product's name in texts
    title: 'Product Template',           // the page title
    description: '...',                  // the meta description, and the generic home's slogan
    logo: { small: url, large: url },    // the navbar's logos ({{brand.logo.small}})
    headTags: ['<link rel="icon" ...>']  // added to every page's head, after the CSS links
};
```

All of it is in the served HTML (`server/brand.js`). Templates read it with `{{brand.*}}`. A product has no `public/` folder of its own (see TODO), so the template's logo and favicon are inline SVG (`data:` URIs). OpenMetaDesign's point to files in `app/public/`.

## 6. Platform API (`/imports/platform/api.js`)

The product imports platform code only from here. The **bold** names are the ones the template product used.

| Side | Export | What |
|---|---|---|
| both | `platformVersion` | `'0.1'` |
| both | **`Projects`**, **`ProjectSchema`**, `Settings`, `Discussions` | collections and the project schema (extend it in `both.js`) |
| both | `autoValueUsername` | for the product's own schemas' `createdBy` fields |
| server | **`requireProjectEditor(userId, projectId)`** | throws `Meteor.Error('not-authorized')` unless the user is an admin, the project's owner or invited to it. Call it first. |
| server | `requireLoggedIn(userId)`, `requireProjectOwnerOrAdmin(userId, projectId)`, `canEditProject(userId, project)` | the other permission rules |
| server | **`updateProjectAsync(userId, selector, modifier)`** | updates a project with what its schema's autoValues need |
| server | **`saveProjectChange({ projectId, oldDoc, userId })`** | after the write: pushes the numbered version (the diff against `oldDoc`), adds the user to `users[]`, counts the edit and resamples the stats. Options for special cases: `afterVersion`, `beforeStats`, `versionDiff`. |
| server | `autoValueContext(userId)` | write options for the product's own collections' autoValues |
| server | `autocompleteCursor` | for autocomplete publications |
| client | **`Modal`** | `Modal.show(templateName, data)`, `Modal.hide(templateInstance)` |
| client | `Tables`, `tabTooltips`, `inlineDateTimePicker`, `pickedDate` | the platform's tables and form helpers |

The template's method is four lines of platform calls:

```js
await requireProjectEditor(this.userId, projectId);
const oldDoc = await Projects.findOneAsync({ _id: projectId });
await updateProjectAsync(this.userId, { _id: projectId }, { $set: { notes: notes } });
await saveProjectChange({ projectId: projectId, oldDoc: oldDoc, userId: this.userId });
```

Not in the API, but used (see section 8): the client globals `thisProject` and `thisProjectID` (the project of the current page), and `i18n` (import it from `meteor/universe:i18n`).

## 7. npm dependencies

They go in the platform's `app/package.json`; a product has no `package.json` of its own (the template needs none; OpenMetaDesign uses `d3`, `d3-fetch`, `leaflet`, `node-geocoder`). `bin/use-product` warns if a product has one. See `BOUNDARY-MAP.md` section 10 for what a separate one would need.

## 8. What surprised us

Found by running the platform with the template product (`../test-scripts`: `notes.js`, and `routes.js`, `security.js`, `permissions.js`, `chat-trace.js` with `BASE=http://localhost:3100`):

1. **Hooks were silently required.** A product without `removeProjectData` or `discussionTarget` made `deleteProject` and `updateDiscussion` fail with a 500. A missing named import from an ES module is just `undefined` at load time, with no error. `deleteProject` had already deleted the project, so its stats were left behind. Now every hook has a default.
2. **A missing `events` map broke every page** ("Event map has to be an object", thrown by `Template.ProjectsViz.events(undefined)`). Now all of `projectPage` has defaults.
3. **The platform's field edit buttons were drawn by OMD's timeline** (D3, in `viz_visualization.js`). Without the timeline, title, release and description could not be edited. The project page draws them now.
4. **The help page was empty, with no error**: it included OMD's `ActivityHelp`, `FlowHelp` and `ContradictionHelp`, and Blaze rendered nothing. The home page showed OMD's slogan and research. Both are product pages now, with generic fallbacks.
5. **Empty strings are not stored** (collection2's cleaning, section 2): an `initialProject()` that returns `notes: ''` does nothing.
6. **Implicit globals.** The product reads `thisProject` and gets `Modal` (now exported) from the platform's client globals. `i18n` is not a global in imported code.
7. **The Admin page still shows OMD's "Google's Geocoding API Key"** (settings are not split yet, see TODO).
8. **Tab titles can't be translated.** They are plain strings, so the template's `tpl_notes_tab_title` key is not used.
9. **The test scripts assumed OMD:**
   - they all ran against port 3000 (now `BASE`, with MongoDB on its port + 1);
   - `permissions.js` and `chat-trace.js` built OMD activities, flows and contradictions (now only with OMD; with another product they check the platform's rules and the description's chat).

## 9. What to change in the platform API, now that there are two products

Proposals, not done:

- **One declaration instead of scattered named exports:** `defineProduct({ schema, initialProject, removeProjectData, ..., projectPage, pages })`. It would check its argument at startup: an unknown key (a typo) or a wrong type fails loudly, instead of a default silently taking over.
- **`editProject(userId, projectId, modifier)`:** the four calls above in one, so a product can't forget the permission check or the version. OMD's methods repeat the same sequence, with extra steps that `afterVersion` and `beforeStats` already cover.
- **`currentProject()` and `i18n` in the client API**, instead of the globals `thisProject` and `thisProjectID`.
- **Tabs with an i18n key** (`titleKey`) instead of a plain `title`.
- **Settings fields:** the product extends the settings schema and adds a section to the Admin page. `updateSettings` keeps only the terms of service and the privacy policy (see TODO).
- **Assets:** a product's `public/` folder, copied by `bin/use-product` to `app/public/product/` (see TODO).
- **Template prefix in `product.json`** (`"prefix": "Tpl"`), checked at startup against the templates the product registers.
- **Version ranges** (`"platform": ">=0.1 <0.3"`) once there is a second platform version.
