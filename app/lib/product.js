// Loads the product (imports/product/) on client and server: its
// collections and schemas, and its fields of the project document. Then the
// project schema, generic fields plus the product's, is attached to Projects.
import { Projects, ProjectSchema } from './collections/projects.js';
import { platformVersion } from '/imports/platform/api.js';
import productInfo from '/imports/product/product.json';
import '/imports/product/both.js';

// The product's product.json: its name, title, and the platform API version
// it was written for (major.minor), which must be this one
export const product = productInfo;
if (String(productInfo.platform) !== platformVersion) {
    throw new Error('The product ' + productInfo.name + ' is written for platform ' + productInfo.platform + ', this is platform ' + platformVersion + '.');
}

// The product's brand, for server/brand.js and client/brand.js
export { brand } from '/imports/product/both.js';

Projects.attachSchema(ProjectSchema);
