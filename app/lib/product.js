// Loads the product (imports/product/) on client and server: its
// collections and schemas, and its declaration (both.js's defineProduct):
// its brand, its fields of the project document and its settings fields.
// Then the project schema, generic fields plus the product's, is attached to
// Projects, and the settings schema to Settings.
import { Projects, ProjectSchema } from './collections/projects.js';
import { Settings, platformSettingsFields, settingsSchema } from './collections/settings.js';
import { platformVersion } from '/imports/platform/api.js';
import { productDefinition } from './define_product.js';
import productInfo from '/imports/product/product.json';
import * as both from '/imports/product/both.js';

// The product's product.json: its name, title, and the platform API version
// it was written for (major.minor), which must be this one
export const product = productInfo;
if (String(productInfo.platform) !== platformVersion) {
    throw new Error('The product ' + productInfo.name + ' is written for platform ' + productInfo.platform + ', this is platform ' + platformVersion + '.');
}

// Its templates' prefix (checked on the client, client/product.js)
if (typeof productInfo.prefix !== 'string' || !/^[A-Z][A-Za-z0-9]*$/.test(productInfo.prefix)) {
    throw new Error('The product ' + productInfo.name + ' needs a "prefix" in product.json, a capitalised word (e.g. Tpl): its templates\' names start with it.');
}

const definition = productDefinition(both, 'both');

// The product's brand, for server/brand.js and client/brand.js
export const brand = definition.brand;

// The settings fields: the product's first (as on the Admin page), then the
// platform's
export const settingsFields = (definition.settingsFields || []).concat(platformSettingsFields);
Settings.attachSchema(settingsSchema(settingsFields));

ProjectSchema.extend(definition.projectFields || {});
Projects.attachSchema(ProjectSchema);
