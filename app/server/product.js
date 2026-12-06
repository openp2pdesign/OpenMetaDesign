// Loads the product's server code (imports/product/server.js), and gives
// server/methods.js what the product adds to the project methods. Every hook
// is optional: a product that doesn't export one gets the default here.
import * as product from '/imports/product/server.js';

// The product's fields of a new project (createProject)
export const initialProject = product.initialProject || function() {
    return {};
};
// The product's fields that editProjectField can change
export const editableProjectFields = product.editableProjectFields || [];
// Removes the product's own documents of a project (deleteProject)
export const removeProjectData = product.removeProjectData || async function(projectId) {};
// What a new discussion is attached to, if it is one of the product's
// elements: { description, icon }, or undefined (updateDiscussion)
export const discussionTarget = product.discussionTarget || async function(attachedTo) {
    return undefined;
};
// Records a discussion in the product's element (updateDiscussion)
export const discussionAdded = product.discussionAdded || async function(projectId, elementId, discussionId, writeOptions) {};
