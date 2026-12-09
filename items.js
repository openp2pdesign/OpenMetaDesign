// OpenMetaDesign product: its item arrays for the platform's item operations
// (platform 0.4: addItem, updateItem, removeItem, moveItem), and the hooks
// that keep its copy collections (Activities, ActivityElements, Flows,
// Contradictions) in step with the project document, in the same operation.
// OMD's methods (methods.js) and its modals write through the item
// operations, so these hooks run for every change of an activity, flow or
// contradiction.
import { Random } from 'meteor/random';
import { Projects } from '/imports/platform/api.js';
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
export const ELEMENTS = ['subject', 'object', 'outcome', 'tools', 'rules', 'roles', 'community'];

// The level of a contradiction between two activity elements of the project
// (an element of another project is refused: its title would show through
// the level). See for example: KARANASIOS, S., RIISLA, K. and SIMEONOVA, B.,
// 2017. Exploring the use of contradictions in activity theory studies: An
// interdisciplinary review. Presented at the 33rd EGOS Colloquium: The Good
// Organization, Copenhagen, July 6-8th.
// https://dspace.lboro.ac.uk/dspace-jspui/bitstream/2134/26026/1/PDF.pdf
export const contradictionLevel = async function(projectId, firstNode, secondNode) {
    // The same element: primary
    if (firstNode === secondNode) {
        const element = await ActivityElements.findOneAsync({ '_id': firstNode, 'projectId': projectId });
        if (!element) throw new Meteor.Error('not-found', 'There is no such activity element in this project.');
        return 'primary';
    }
    const first = await ActivityElements.findOneAsync({ '_id': firstNode, 'projectId': projectId });
    const second = await ActivityElements.findOneAsync({ '_id': secondNode, 'projectId': projectId });
    if (!first || !second) {
        throw new Meteor.Error('not-found', 'There is no such activity element in this project.');
    }
    // Two elements of one activity: secondary
    if (first.activityId === second.activityId) return 'secondary';
    // The objects of two activities (a more advanced version of the
    // activity): tertiary; otherwise quaternary
    if (first.activityElementData.title === 'object' && second.activityElementData.title === 'object') return 'tertiary';
    return 'quaternary';
};

// A flow joins two activities of the project
const requireActivities = async function(projectId, ids) {
    for (const id of ids) {
        if (typeof id !== 'string' || !(await Activities.findOneAsync({ '_id': id, 'projectId': projectId }, { fields: { '_id': 1 } }))) {
            throw new Meteor.Error('not-found', 'There is no such activity in this project.');
        }
    }
};

// The new item, as written by addItem:
// - an activity: its elements get their ids (the _ids of their
//   ActivityElements documents), its processId and processTitle are its
//   process's;
// - a flow: its two activities must be in the project;
// - a contradiction: its level, from its two elements.
export const prepareItem = async function(kind, item, context) {
    const prepared = Object.assign({}, item);
    if (kind === 'activities') {
        ELEMENTS.forEach(function(element) {
            if (prepared[element] && typeof prepared[element] === 'object') {
                prepared[element] = Object.assign({}, prepared[element], { title: element, id: Random.id() });
            }
        });
        const project = await Projects.findOneAsync({ '_id': context.projectId }, { fields: { 'processes.id': 1, 'processes.title': 1 } });
        const process = project && (project.processes || []).find(p => p.id === context.parentId);
        if (process) {
            prepared.processId = process.id;
            prepared.processTitle = process.title;
        }
    } else if (kind === 'flows') {
        await requireActivities(context.projectId, [prepared.firstNode, prepared.secondNode]);
    } else if (kind === 'contradictions') {
        prepared.level = await contradictionLevel(context.projectId, prepared.firstNode, prepared.secondNode);
    }
    return prepared;
};

// The fields an update may not change: an activity's process (moveItem
// changes it), its number, and its elements' ids and titles (only their
// descriptions); a contradiction's level (it follows from its elements)
const FIXED = {
    activities: field => ['processId', 'processTitle', 'number'].includes(field) || ELEMENTS.includes(field) ||
        ELEMENTS.some(element => field === element + '.id' || field === element + '.title'),
    contradictions: field => field === 'level'
};

// The changes of an update, as written by updateItem: refuses the fixed
// fields; a flow's new activities must be in the project; a contradiction's
// new elements give it its level (computed with the other element as it is
// now).
export const prepareChanges = async function(kind, itemId, changes, context) {
    const fixed = FIXED[kind];
    Object.keys(changes).forEach(function(field) {
        if (fixed && fixed(field)) {
            throw new Meteor.Error('invalid-field', 'The field ' + field + ' cannot be changed here.');
        }
    });
    if (kind === 'flows') {
        await requireActivities(context.projectId, ['firstNode', 'secondNode'].filter(f => changes[f]).map(f => changes[f].to));
    }
    if (kind === 'contradictions' && (changes.firstNode || changes.secondNode)) {
        const node = f => changes[f] ? changes[f].to : context.item[f];
        const level = await contradictionLevel(context.projectId, node('firstNode'), node('secondNode'));
        if (level !== context.item.level) {
            return Object.assign({}, changes, { level: { from: context.item.level, to: level } });
        }
    }
    return changes;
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
            // An element changed (a path into it: 'subject.description'):
            // its ActivityElements document, from the activity as it is now
            for (const element of ELEMENTS.filter(e => Object.keys(change.fields || {}).some(f => f === e || f.startsWith(e + '.')))) {
                const data = change.item && change.item[element];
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
