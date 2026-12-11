// OpenMetaDesign product: the methods that edit activities, flows and
// contradictions, and geocode activities. Since platform 0.4 they all go
// through the platform's item operations (addItem, updateItem, removeItem,
// moveItem): the user is checked, only the item is written, with the
// per-field check, the copy collections follow (items.js: itemChanged) and
// each operation is one version. They keep their names and arguments, and
// return the operation's result ({ status: 'ok' | 'conflict' | 'not-found',
// ... }).
//
// The modals save with the item operations directly (the form helper sends
// each changed field with the value it started from). The methods that take
// a whole activity, flow or contradiction (editActivity, updateFlow,
// updateContradiction...) compare it with the item as it is now and save the
// fields that differ, starting from the stored values: the last save wins,
// field by field, as before but without touching the other fields.
import { check, Match } from 'meteor/check';
import { EJSON } from 'meteor/ejson';
import { Settings, addItem, updateItem, removeItem, moveItem, findItem, Projects, requireProjectEditor } from '/imports/platform/api.js';
import { ELEMENTS } from './items.js';
const NodeGeocoder = require('node-geocoder');

const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);
const getPath = (doc, path) => path.split('.').reduce((value, key) => (value === null || value === undefined) ? undefined : value[key], doc);
const isEmpty = value => value === null || value === undefined || value === '';
const same = (a, b) => (isEmpty(a) && isEmpty(b)) || EJSON.equals(a, b, { keyOrderSensitive: false });

// The fields a whole item gives, path by path
const EDITABLE = {
    activities: ['title', 'description', 'participation', 'time.start', 'time.end'].concat(ELEMENTS.map(e => e + '.description')),
    flows: ['title', 'description', 'resource', 'type', 'weight', 'firstNode', 'secondNode'],
    contradictions: ['title', 'description', 'firstNode', 'secondNode']
};
// The parts of an activity's location a user writes (the rest comes from
// geocoding)
const LOCATION_FIELDS = ['street', 'number', 'postalcode', 'city', 'country', 'url'];
const ADDRESS_FIELDS = ['street', 'number', 'postalcode', 'city', 'country'];

// { path: { from: stored, to: given } } for the paths whose value differs
const changesFrom = function(stored, given, paths) {
    const changes = {};
    paths.forEach(function(path) {
        const to = getPath(given, path);
        if (to === undefined) return;
        const from = getPath(stored, path);
        if (!same(from, to)) changes[path] = { from: from === undefined ? null : from, to: to };
    });
    return changes;
};

// Saves the fields of a whole item that differ from the stored ones
const saveWhole = async function(userId, projectId, kind, itemId, data) {
    check(projectId, String);
    check(itemId, String);
    check(data, Match.Where(isPlainObject));
    const found = await findItem(projectId, kind, itemId);
    if (!found) return { status: 'not-found' };
    const changes = changesFrom(found.item, data, EDITABLE[kind]);
    if (!Object.keys(changes).length) return { status: 'ok', applied: [], conflicts: {} };
    return updateItem(userId, projectId, kind, itemId, changes);
};

// A new item: only the fields a user gives (ids, numbers and levels are the
// server's)
const newItem = function(kind, data) {
    check(data, Match.Where(isPlainObject));
    const item = {};
    if (kind === 'activities') {
        ['title', 'description', 'participation', 'time', 'location'].forEach(f => { if (data[f] !== undefined) item[f] = data[f]; });
        ELEMENTS.forEach(function(element) {
            const given = data[element];
            const description = isPlainObject(given) ? given.description : given;
            item[element] = { title: element, description: description, id: 'set by prepareItem' };
        });
    } else {
        EDITABLE[kind].forEach(f => { if (data[f] !== undefined) item[f] = data[f]; });
    }
    return item;
};

// Moves an activity to the process with this id; `from`: the process title
// the user started from (default: the stored one)
const moveActivity = async function(userId, projectId, activityId, processId, from) {
    check(projectId, String);
    check(activityId, String);
    check(processId, String);
    const found = await findItem(projectId, 'activities', activityId);
    if (!found) return { status: 'not-found' };
    const project = await Projects.findOneAsync({ '_id': projectId }, { fields: { 'processes.id': 1, 'processes.title': 1 } });
    const process = project && (project.processes || []).find(p => p.id === processId);
    if (!process) return { status: 'not-found' };
    if (found.parentId === processId) return { status: 'ok', moved: false, applied: [], conflicts: {} };
    return moveItem(userId, projectId, 'activities', activityId, {
        parentId: processId,
        fields: {
            processId: { from: found.item.processId, to: process.id },
            processTitle: { from: from === undefined ? found.item.processTitle : from, to: process.title }
        }
    });
};

// One result for several operations: not-found if one was, else a conflict
// if one was (with all the fields applied and in conflict), else ok
const combine = function(results) {
    if (results.some(r => r.status === 'not-found')) return { status: 'not-found' };
    const combined = { status: 'ok', applied: [], conflicts: {} };
    results.forEach(function(r) {
        combined.applied = combined.applied.concat(r.applied || []);
        Object.assign(combined.conflicts, r.conflicts || {});
        if (r.status === 'conflict') combined.status = 'conflict';
        if (r.moved !== undefined) combined.moved = r.moved;
    });
    return combined;
};

// The geocoded place of an address (Google's geocoding API, its key set by an
// admin on the Admin page: without it Google refuses every request, so stop
// here with an error the client gets: nothing is saved)
const geocode = async function(location) {
    const address = ADDRESS_FIELDS.map(f => location[f] === undefined || location[f] === null ? '' : location[f]).join(' ');
    const settings = await Settings.findOneAsync();
    const apiKey = settings && settings.GoogleMapsAPIkey;
    if (!apiKey) {
        throw new Meteor.Error('geocoding-no-key', 'Geocoding needs a Google Maps API key: an admin can set it on the Admin page.');
    }
    const geo = NodeGeocoder({ provider: 'google', apiKey: apiKey });
    let result;
    try {
        result = await geo.geocode(address);
    } catch (error) {
        throw new Meteor.Error('geocoding-failed', 'The address could not be geocoded: ' + error.message);
    }
    if (!result || !result.length) {
        throw new Meteor.Error('geocoding-not-found', 'No place was found for this address.');
    }
    return { latitude: result[0].latitude, longitude: result[0].longitude, address: result[0].formattedAddress, geocodedData: result[0] };
};

// Saves changes of an activity's location ({ 'location.street': { from, to }, ... }):
// when the address changes, the place is geocoded first and saved with it
const saveLocation = async function(userId, projectId, activityId, changes) {
    const found = await findItem(projectId, 'activities', activityId);
    if (!found) return { status: 'not-found' };
    const stored = found.item.location || {};
    const all = Object.assign({}, changes);
    if (Object.keys(changes).some(path => ADDRESS_FIELDS.includes(path.split('.')[1]))) {
        const location = Object.assign({}, stored);
        Object.keys(changes).forEach(path => { location[path.split('.')[1]] = changes[path].to; });
        const place = await geocode(location);
        Object.keys(place).forEach(function(field) {
            all['location.' + field] = { from: stored[field] === undefined ? null : stored[field], to: place[field] };
        });
    }
    return updateItem(userId, projectId, 'activities', activityId, all);
};

// The location changes a user may send
const checkLocationChanges = function(changes) {
    check(changes, Match.Where(c => isPlainObject(c) && Object.keys(c).length > 0));
    Object.keys(changes).forEach(function(path) {
        const parts = path.split('.');
        if (parts.length !== 2 || parts[0] !== 'location' || !LOCATION_FIELDS.includes(parts[1]) || !isPlainObject(changes[path]) || !('to' in changes[path])) {
            throw new Meteor.Error('invalid-field', 'The field ' + path + ' cannot be changed here.');
        }
    });
};

Meteor.methods({
    // ---------------- activities
    'addActivity': async function(projectId, processId, activityData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        check(processId, String);
        return addItem(this.userId, projectId, 'activities', newItem('activities', activityData), { parentId: processId });
    },
    'editActivity': async function(projectId, processId, activityId, activityData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return saveWhole(this.userId, projectId, 'activities', activityId, activityData);
    },
    'editActivityNewProcess': async function(projectId, oldProcessId, newProcessId, activityId, activityData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        const moved = await moveActivity(this.userId, projectId, activityId, newProcessId);
        if (moved.status === 'not-found') return moved;
        return combine([moved, await saveWhole(this.userId, projectId, 'activities', activityId, activityData)]);
    },
    // The activity modal's process field: the process (by its title, as the
    // modal shows it) and the title the user started from
    'moveActivity': async function(projectId, activityId, change) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        check(change, { from: Match.Maybe(String), to: String });
        const project = await Projects.findOneAsync({ '_id': projectId }, { fields: { 'processes.id': 1, 'processes.title': 1 } });
        const process = project && (project.processes || []).find(p => p.title === change.to);
        if (!process) return { status: 'not-found' };
        return moveActivity(this.userId, projectId, activityId, process.id, change.from);
    },
    'editActivityLocation': async function(projectId, processId, activityId, activityLocationData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        check(activityId, String);
        check(activityLocationData, Match.Where(isPlainObject));
        const found = await findItem(projectId, 'activities', activityId);
        if (!found) return { status: 'not-found' };
        const changes = changesFrom({ location: found.item.location || {} }, { location: activityLocationData }, LOCATION_FIELDS.map(f => 'location.' + f));
        if (!Object.keys(changes).length) return { status: 'ok', applied: [], conflicts: {} };
        return saveLocation(this.userId, projectId, activityId, changes);
    },
    // The location tab: the changed fields, each with the value it started from
    'editActivityLocationFields': async function(projectId, activityId, changes) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        check(activityId, String);
        checkLocationChanges(changes);
        return saveLocation(this.userId, projectId, activityId, changes);
    },
    // Deletes an activity with the flows and contradictions that join it: one
    // removal, one version (the activity, and the others in its cascade)
    'deleteActivity': async function(projectId, processId, activityId) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        check(activityId, String);
        const found = await findItem(projectId, 'activities', activityId);
        if (!found) return { status: 'not-found' };
        const project = await Projects.findOneAsync({ '_id': projectId }, { fields: { 'flows': 1, 'contradictions': 1 } });
        const elementIds = ELEMENTS.map(e => found.item[e] && found.item[e].id).filter(Boolean);
        const flowIds = (project.flows || []).filter(f => f.firstNode === activityId || f.secondNode === activityId).map(f => f.id);
        const contradictionIds = (project.contradictions || []).filter(c => elementIds.includes(c.firstNode) || elementIds.includes(c.secondNode) ||
            c.firstNode === activityId || c.secondNode === activityId).map(c => c.id);
        const result = await removeItem(this.userId, projectId, 'activities', activityId, {
            with: flowIds.map(id => ({ kind: 'flows', itemId: id })).concat(contradictionIds.map(id => ({ kind: 'contradictions', itemId: id })))
        });
        if (result.status !== 'ok') return result;
        const flows = result.removed.filter(r => r.kind === 'flows').length;
        const contradictions = result.removed.filter(r => r.kind === 'contradictions').length;
        console.log('Activity', activityId, 'deleted from project', projectId, 'with', flows, 'flows and', contradictions, 'contradictions.');
        return Object.assign(result, { flows: flows, contradictions: contradictions });
    },
    'deleteActivityButNotFlowsContradictions': async function(projectId, processId, activityId) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return removeItem(this.userId, projectId, 'activities', activityId);
    },
    // ---------------- flows
    'addFlow': async function(projectId, flowData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return addItem(this.userId, projectId, 'flows', newItem('flows', flowData));
    },
    'updateFlow': async function(projectId, flowId, flowData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return saveWhole(this.userId, projectId, 'flows', flowId, flowData);
    },
    'deleteFlow': async function(flowId, projectId) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return removeItem(this.userId, projectId, 'flows', flowId);
    },
    // ---------------- contradictions (the level is computed: items.js)
    'addContradiction': async function(projectId, contradictionData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return addItem(this.userId, projectId, 'contradictions', newItem('contradictions', contradictionData));
    },
    'updateContradiction': async function(projectId, contradictionId, contradictionData) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return saveWhole(this.userId, projectId, 'contradictions', contradictionId, contradictionData);
    },
    'deleteContradiction': async function(contradictionId, projectId) {
        check(projectId, String);
        await requireProjectEditor(this.userId, projectId);
        return removeItem(this.userId, projectId, 'contradictions', contradictionId);
    }
});
