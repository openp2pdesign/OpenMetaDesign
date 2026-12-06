// The platform's API for the product: the only platform module that product
// code (imports/product/) imports. It re-exports the pieces products can rely
// on; anything else in the app may change without notice.
import { Meteor } from 'meteor/meteor';
// Translations: i18n.__(key), and {{_ "key"}} in templates
export { i18n } from 'meteor/universe:i18n';

// The version of this API (major.minor). A product says which one it was
// written for in its product.json ("platform"); lib/product.js checks it.
export const platformVersion = '0.2';

// Client and server
// The product's declaration: each entry file ends with
// export default defineProduct({ ... }) (lib/define_product.js)
export { defineProduct } from '/lib/define_product.js';
export { Projects, ProjectSchema } from '/lib/collections/projects.js';
export { Settings } from '/lib/collections/settings.js';
export { Discussions } from '/lib/collections/discussions.js';
export { autoValueUsername } from '/lib/collections/auto_values.js';

// Server only (undefined on the client)
const server = Meteor.isServer ? require('/server/lib/platform_api.js') : {};
export const editProject = server.editProject;
export const saveProjectChange = server.saveProjectChange;
export const autoValueContext = server.autoValueContext;
export const updateProjectAsync = server.updateProjectAsync;
export const canEditProject = server.canEditProject;
export const requireLoggedIn = server.requireLoggedIn;
export const requireProjectEditor = server.requireProjectEditor;
export const requireProjectOwnerOrAdmin = server.requireProjectOwnerOrAdmin;
export const autocompleteCursor = server.autocompleteCursor;

// Client only (undefined on the server)
const client = Meteor.isClient ? require('/client/lib/platform_api.js') : {};
export const tabTooltips = client.tabTooltips;
export const inlineDateTimePicker = client.inlineDateTimePicker;
export const pickedDate = client.pickedDate;
export const Tables = client.Tables;
export const Modal = client.Modal;
// The project of the current project page, reactive (undefined elsewhere)
export const currentProject = client.currentProject;
export const currentProjectId = client.currentProjectId;
