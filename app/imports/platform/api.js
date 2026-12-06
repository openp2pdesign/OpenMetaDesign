// The platform's API for the product: the only platform module that product
// code (imports/product/) imports. It re-exports the pieces products can rely
// on; anything else in the app may change without notice.
export { Projects, ProjectSchema } from '/lib/collections/projects.js';
export { autoValueUsername } from '/lib/collections/auto_values.js';
