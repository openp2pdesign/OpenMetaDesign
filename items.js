// OpenMetaDesign product: its item arrays for the platform's item operations
// (platform 0.4: addItem, updateItem, removeItem, moveItem), and the hooks
// that keep its copy collections (Activities, ActivityElements, Flows,
// Contradictions) in step with the project document, in the same operation.
// OMD's own methods (methods.js) still write as before; these hooks only run
// for the platform's item operations.
import { Random } from 'meteor/random';
import { Activities, ActivityElements, Flows, Contradictions } from './both.js';

// The arrays of the project document whose items are changed one at a time
// (both.js: defineProduct's items)
export const items = {
    processes: { path: 'processes', label: 'title', name: 'Process' },
    activities: { path: 'activities', parent: 'processes', counter: 'activitiesCount', numberField: 'number', label: 'title', name: 'Activity' },
    flows: { path: 'flows', label: 'title', name: 'Flow' },
    contradictions: { path: 'contradictions', label: 'title', name: 'Contradiction' }
};

// The seven elements of an activity, each also a document of ActivityElements
const ELEMENTS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];

// A new activity's elements get their ids here (they are the _ids of their
// ActivityElements documents, as addActivity's are)
export const prepareItem = async function(kind, item, context) {
    if (kind !== 'activities') return item;
    const prepared = Object.assign({}, item);
    ELEMENTS.forEach(function(element) {
        if (prepared[element] && typeof prepared[element] === 'object') {
            prepared[element] = Object.assign({}, prepared[element], { id: Random.id() });
        }
    });
    return prepared;
};

// The copy of each kind: its collection, and the field that holds the item
// (a function: both.js and this file import each other, so the collections
// are read when a hook runs, not when this file loads)
const copyOf = kind => ({
    activities: { collection: Activities, field: 'activityData' },
    flows: { collection: Flows, field: 'flowData' },
    contradictions: { collection: Contradictions, field: 'contradictionData' }
})[kind];

// $set / $unset of the changed fields under `prefix`
const fieldsModifier = function(prefix, fields) {
    const modifier = {};
    Object.keys(fields).forEach(function(field) {
        const to = fields[field].to;
        if (to === null || to === undefined || to === '') {
            modifier.$unset = Object.assign(modifier.$unset || {}, { [prefix + field]: '' });
        } else {
            modifier.$set = Object.assign(modifier.$set || {}, { [prefix + field]: to });
        }
    });
    return modifier;
};

// After each item operation: the same change in the copy collections. An
// update writes only the fields it changed (two updates of different fields
// at the same moment can't undo each other in the copy).
export const itemChanged = async function(change) {
    const copy = copyOf(change.kind);
    if (!copy) return;
    const { projectId, itemId, writeOptions } = change;
    const selector = { '_id': itemId, 'projectId': projectId };
    if (change.op === 'add') {
        const doc = { '_id': itemId, 'projectId': projectId, [copy.field]: change.item };
        if (change.kind === 'activities') doc.processId = change.parentId;
        await copy.collection.insertAsync(doc, writeOptions);
        if (change.kind === 'activities') {
            for (const element of ELEMENTS) {
                const data = change.item[element];
                if (!data || !data.id) continue;
                await ActivityElements.insertAsync({
                    '_id': data.id,
                    'activityId': itemId,
                    'processId': change.parentId,
                    'projectId': projectId,
                    'activityNumber': change.item.number,
                    'activityElementData': data
                });
            }
        }
    } else if (change.op === 'update' || change.op === 'move') {
        const modifier = fieldsModifier(copy.field + '.', change.fields || {});
        if (change.op === 'move' && change.kind === 'activities') {
            modifier.$set = Object.assign(modifier.$set || {}, { 'processId': change.parentId });
        }
        if (Object.keys(modifier).length) {
            await copy.collection.updateAsync(selector, modifier, writeOptions);
        }
        if (change.kind === 'activities') {
            for (const element of ELEMENTS.filter(e => change.fields && change.fields[e])) {
                const data = change.fields[element].to;
                if (data && data.id) {
                    await ActivityElements.updateAsync({ '_id': data.id, 'projectId': projectId }, { $set: { 'activityElementData': data } });
                }
            }
            if (change.op === 'move') {
                await ActivityElements.updateAsync({ 'activityId': itemId, 'projectId': projectId }, { $set: { 'processId': change.parentId } }, { multi: true });
            }
        }
    } else if (change.op === 'remove') {
        await copy.collection.removeAsync(selector);
        if (change.kind === 'activities') {
            await ActivityElements.removeAsync({ 'activityId': itemId, 'projectId': projectId });
        }
    }
};
