// Loads the product (imports/product/) on client and server: its
// collections and schemas, and its fields of the project document. Then the
// project schema, generic fields plus the product's, is attached to Projects.
import { Projects, ProjectSchema } from './collections/projects.js';
import '/imports/product/both.js';

// The product's brand, for server/brand.js and client/brand.js
export { brand } from '/imports/product/both.js';

Projects.attachSchema(ProjectSchema);
