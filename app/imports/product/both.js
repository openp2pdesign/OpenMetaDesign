// OpenMetaDesign product, client and server: its collections and schemas.
// Imported by the platform's lib/product.js. The product reaches platform
// code only through imports/platform/api.js.
import { ProjectSchema } from '/imports/platform/api.js';
import { projectFields } from './schemas.js';

export * from './schemas.js';
export { Activities } from './collections/activities.js';
export { ActivityElements } from './collections/activity_elements.js';
export { Flows } from './collections/flows.js';
export { Contradictions } from './collections/contradictions.js';

// The product's fields of the project document, added before the platform
// attaches the schema to Projects
ProjectSchema.extend(projectFields);
