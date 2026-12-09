// OpenMetaDesign product, client and server: its collections and schemas.
// Imported by the platform's lib/product.js. The product reaches platform
// code only through imports/platform/api.js.
import { defineProduct } from '/imports/platform/api.js';
import { projectFields } from './schemas.js';
import { brand } from './brand.js';
import { items } from './items.js';
// Its design tokens (colours, fonts and their files, name and logos), also
// read by the project website
import tokens from './tokens.json';

export * from './schemas.js';
export { brand };
// The product's texts (the platform's are in i18n/)
import './i18n/en.i18n.json';
import './i18n/es.i18n.json';
export { Activities } from './collections/activities.js';
export { ActivityElements } from './collections/activity_elements.js';
export { Flows } from './collections/flows.js';
export { Contradictions } from './collections/contradictions.js';

export default defineProduct({
    brand: brand,
    tokens: tokens,
    // The product's fields of the project document, added by the platform
    // before it attaches the schema to Projects
    projectFields: projectFields,
    // Its item arrays, for the platform's item operations (items.js)
    items: items,
    // The product's settings, on the Admin page: the key of Google's
    // geocoding API, used on the server only (methods.js), so secret: only
    // admins receive it
    settingsFields: [{
        key: 'GoogleMapsAPIkey',
        label: 'omd_settings_google_key',
        type: 'text',
        secret: true,
        link: {
            url: 'https://developers.google.com/maps/documentation/geocoding/get-api-key',
            label: 'omd_get_api_key',
            icon: 'fa fa-map-marker'
        }
    }]
});
