# OpenMetaDesign: instructions for Claude Code

OpenMetaDesign is a platform for collaboratively designing collaborative design processes. Author and owner: Massimo Menichinelli (openp2pdesign). Licence: AGPL-3.0 (see `LICENSE`). It is the app behind his doctoral research, so its name, repo and DOI stay as they are.

## Stack

Read from the repo in December 2026. Check against `app/.meteor/release` and `app/package.json` if in doubt.

- Meteor 3.6.2, with **Blaze** templates (not React). Bootstrap 5.3.9 from npm. Routing with `vlasky:galvanized-iron-router`. Accounts with `useraccounts:bootstrap` and `alanning:roles` 4.
- Chat: `cesarve:simple-chat`, a **git submodule** in `app/packages/simple-chat` (fork `openp2pdesign/simple-chat`, branches `master` and `meteor3`; 0.6.x adds the server options used in `server/chat.js`). It is a separate repo: do not edit it without asking.
- The project visualization is a D3 v5 timeline (`app/imports/product/ui/projects/viz_visualization/`). Maps use Leaflet and `node-geocoder`. The edit-statistics chart uses ECharts (modular imports, `project_activity_viz/`).
- `client/lib/bootstrap/bootstrap.css`, `client/lib/select2/select2.css` and `client/lib/datetimepicker/tempus-dominus.css` are not in git: `app/scripts/copy-vendor-css.js` copies them from `node_modules` on `postinstall` (or `meteor npm run copy-css`), so that Meteor merges them before the app's CSS. `app/scripts/` is in `.meteorignore`.
- `app/public/product/` is not in git either: `app/scripts/copy-product-public.js` copies the product's `public/` folder there on `postinstall` (or `meteor npm run copy-product-public`, `bin/use-product`, the Dockerfile). OMD's logos, favicons, icon font and SVGs are in `app/imports/product/public/` and served at `/product/...`. After changing one, copy again.
- Production: `docker-compose.yml` at the repo root (nginx proxy manager, the Meteor bundle, MongoDB: what any server needs); optional files added with `-f` or `COMPOSE_FILE` in `.env`: `docker-compose.limesurvey.yml` (LimeSurvey with MariaDB), `docker-compose.portainer.yml`; `docker-compose.local.yml` (and `docker-compose.limesurvey.local.yml`) publish on localhost for tests. `app/Dockerfile` installs with `meteor npm ci`, so `package-lock.json` must always match `package.json`.

## Running it

```
cd app
meteor npm install
meteor run          # http://localhost:3000
```

- Always use `meteor npm`, never a separate `npm`. Stop `meteor run` before installing packages.
- The first user who registers becomes admin. Geocoding needs a Google API key, set on the Admin page.
- If `app/packages/simple-chat` is empty: `git submodule update --init`.

## Rules

- **Blaze stays.** Do not rewrite the UI, replace templates or change what users see unless asked. An earlier React port lost the chat, layout and icons and was rejected.
- **Meteor 3 means async on the server.** Use `findOneAsync`, `insertAsync`, `updateAsync`, `removeAsync`, `countAsync`, `fetchAsync`, `Meteor.callAsync`, `Roles.*Async`. No synchronous collection calls on the server.
- **Security.** All writes go through Meteor methods that check the user and their role (client-side writes are denied). Never trust client input. Never commit `.env` or any secret. Do not run `npm audit fix --force`.
- **Dependencies.** Ask before adding or upgrading one, and say why. Keep `package-lock.json` in sync.
- **Git.** Work on a branch, make small commits, and never push or merge without asking. Do not create tags or GitHub releases without asking: every release is archived on Zenodo and gets a DOI.
- **Say what you verified.** Report separately what you ran (and how) and what you only read in the code.

## Permissions

Checked on the server in every method, first, with `this.userId` (`app/server/lib/permissions.js`). Decided by the owner:

- Anonymous users can call no method except the account ones (`userExists`, Accounts).
- Create a project: any logged-in user.
- Edit a project: an admin, its owner (`project.createdByID`, set on insert only) or a user invited to it (its `InvitedUsersToProjects` document, `users[].userId`). `project.users[]` is only the history of who edited: it gives no rights.
- Delete a project, change its invited users: the owner or an admin.
- Admin methods (`addAdmin`, `deleteAdmin`, `deleteUser`, `updateSettings`): admins only. The `updateUser*` methods: the user or an admin.
- Settings: `updateSettings(values)` takes an object of declared settings fields (the platform's `TOS`, `privacy`; the product's `settingsFields`), strings only; an unknown key is `Meteor.Error('invalid-field')`; an empty value removes the field. The `settings` publication sends only public fields, to everyone; secret ones (OMD's `GoogleMapsAPIkey`) go to admins only, through `adminSettings`. Client writes to `Settings` are denied.
- Reading is unchanged: everything is published to every logged-in user, except the secret settings fields (admins only).
- Methods that write activities, flows or contradictions select them by id and project id, so that an editor of one project can't reach another's.
- `project.createdByID` and `createdBy` are set on insert only: no update changes them (an explicit `$set` is stripped).
- `editProjectField` changes only `title`, `description`, `release`, `license`, `community`, `designers`; any other field is a `Meteor.Error('invalid-field')`.
- Comments (`updateDiscussion`): the author and the date come from the server (logged-in user, server time), never from the arguments.
- Chat (`server/chat.js`, simple-chat's `canPost`, `requireLogin`, `usernameFromUser`, `nameFromUser`, `avatarFromUser`): only the editors of the room's project can post, checked before the message is saved; joining, receipts and views need a logged-in user; usernames, display names and avatars (the Gravatar of the account's email, not the client-writable `profile.avatar`) come from the server.

`../test-scripts/permissions.js` checks all of this.

## Testing

The repo has no automated tests. Regression scripts live **outside** the repo, in `../test-scripts` (Playwright and raw DDP; see its `README.md`). Run the app first, with the dev user described there.

- `checklist.js`: the regression checklist of the UI.
- `methods-trace.js <out.json>`: calls every project method on a fresh project and dumps the resulting documents. Run it before and after any change to `server/methods.js` and diff the two dumps.
- `chat-trace.js`, `security.js`, `security2.js`: the chat, and methods and publications as anonymous, normal and admin users.
- `permissions.js`: the permission rules above, as owner, invited, not invited, admin and anonymous users.
- `settings.js`: who receives which settings field, `updateSettings`, the Admin page form, OMD's geocoding reading the key on the server (with `SERVER_LOG` set to `meteor run`'s output).
- `assets.js`: every file of the product's `public/` answers at `/product/...` with its own bytes, and every `/product/` URL of the product's code exists.
- `checkpoint.sh <label>` runs them all and compares them with the references (it also checks that the copied CSS files exist).
- `delete-activity.js`, `versions.js`, `create-project.js`, `activity-elements.js`, `chat-avatar.js`, `discussion-attach.js`: deleting an activity with its flows and contradictions, version numbering (also with parallel edits), project creation, the ActivityElements copies, the chat avatar from the server, a discussion's id recorded in its activity, flow or contradiction.

## Platform plan (in progress)

OpenMetaDesign is being split into a shared platform and products, so that other apps can reuse accounts, roles, projects list, discussions, versions, layout and chat, and differ only in branding and in what a project is and how it is edited.

- **OpenMetaDesign** stays the name of this app. **OpenMetaPlatform** will be a new repo for the shared code, extracted from this one. Other apps (such as OpenActivitySystems) become further products. The website, openmetadesign.org, documents the platform and all the apps.
- Each product is a folder inside the app, `app/imports/product/`, **not a Meteor package** (a package can't import app code). Its entry points `both.js`, `server.js`, `client.js` are imported by the platform's `lib/product.js`, `server/product.js`, `client/product.js`. Product code imports the platform only through `app/imports/platform/api.js`. The contract is `docs/platform/PRODUCT-CONTRACT.md` (platform 0.2).
- The map of which file is platform, product or needs splitting is in `docs/platform/BOUNDARY-MAP.md`. Read it before moving or splitting code.
- First step, done: `saveProjectChange` (`app/server/lib/save_project_change.js`) is the platform function for "a project changed": it pushes the version (numbered `versions.length + 1`, atomically, so numbers go 1, 2, 3... and `versionsCount` equals `versions.length`), adds the user to `users[]`, counts the edit and resamples the stats. `createProject` uses it; every other project method goes through `editProject` (`app/server/lib/edit_project.js`: permission check, write, `saveProjectChange`).
- Done, on branch `platform-split`: the product's collections, schemas, methods, publications, templates, tables, globals, brand and texts are in `app/imports/product/`. Check every change with `../test-scripts/checkpoint.sh <label>` (all scripts, compared with the baseline).
- Rules for product code: import templates explicitly (`.html`, `.css`, `.js`); nothing in the platform may read a product template at load time; product CSS comes after the platform's in the cascade; declare implicit globals in `imports/product/ui/globals.js`.
- Done, on branch `platform-contract`: a second, minimal product (`../OpenMetaTemplate`, its own local git repo, MIT-licensed: projects with notes) runs on the platform. `bin/use-product <git URL or folder>` puts a product in the slot and copies its `public/` (`--force` replaces it, refusing if work would be lost; `--copy` copies a git repo's working tree); to get OMD's back: `rm -rf app/imports/product && git checkout -- app/imports/product && (cd app && meteor npm run copy-product-public)`.
- Done, on branch `platform-api` (platform 0.2): each product entry file ends with `export default defineProduct({...})`, checked at startup (unknown key, wrong file, wrong type); `editProject`; settings fields (above); the product's `public/` at `/product/`; `currentProject()`, `currentProjectId()` and `i18n` in the client API (no more `thisProject` global in the platform); tab titles and settings labels are i18n keys; `product.json` has `prefix` (every product template starts with it: OMD's are `Omd...`, the template's `Tpl...`) and `license` (a product keeps its own licence, compatible with the platform's AGPL-3.0).
- The test scripts read `BASE` (default `http://localhost:3000`; MongoDB on its port + 1). `routes.js`, `security.js`, `permissions.js`, `chat-trace.js`, `settings.js` and `assets.js` (with `APP=<app folder>`) run against any product; `notes.js` is the template product's. Run the template product on port 3100 in a worktree (`git worktree add --detach`, symlink `app/node_modules` and `app/packages/simple-chat`, `bin/use-product --copy --force ../OpenMetaTemplate`).
- What is left: `docs/platform/TODO.md`.

## Known leftovers

- The page title is `÷÷÷Open Meta Design` (`imports/product/brand.js`, put in the head by `server/brand.js`).
- `Meteor.publish('projects')` sends all projects to every subscriber. Do not change that during the split: it needs a decision first.
- The `ActivityElements` collection is a copy of the elements embedded in the project's activities, kept in step by the activity methods. Documents written before `fix/data-bugs` may still have stale descriptions or `processId` (no rebuild script, by decision).
