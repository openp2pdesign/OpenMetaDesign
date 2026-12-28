// OpenMetaDesign product, server: its methods and publications, and what it
// adds to the platform's project methods. Imported by the platform's
// server/product.js.
import { WebAppInternals } from 'meteor/webapp';
import { defineProduct } from '/imports/platform/api.js';
import './both.js';
import { asset } from './paths.js';
import './methods.js';
import './publications.js';
import { prepareItem, prepareChanges, itemChanged, actions } from './items.js';
import { initialProject, editableProjectFields, removeProjectData, discussionTarget, discussionAdded } from './project.js';

// The icon font of the activity systems, in every page's head. Not in brand.js:
// its address comes from paths.js, and the website reads brand.js, which can't
// import it
const iconFont = '<link href="' + asset('font/icomoon/style.css') + '" rel="stylesheet" />';
WebAppInternals.registerBoilerplateDataCallback('omd-icon-font', function(request, data) {
    data.dynamicHead = (data.dynamicHead || '') + iconFont + '\n';
});

export default defineProduct({
    initialProject: initialProject,
    editableProjectFields: editableProjectFields,
    removeProjectData: removeProjectData,
    discussionTarget: discussionTarget,
    discussionAdded: discussionAdded,
    // The platform's item operations: new activities' element ids, flows'
    // activities checked, contradictions' levels, and the copy collections
    // kept in step (items.js)
    prepareItem: prepareItem,
    prepareChanges: prepareChanges,
    itemChanged: itemChanged,
    // The list of a project's actions: the kinds' names, the automatic fields
    actions: actions
});
