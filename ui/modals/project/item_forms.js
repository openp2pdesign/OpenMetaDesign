// What OMD's edit forms share (platform 0.4): the item as it is now in the
// project (reactive, for the platform's form helper), the notices, and what
// a save's result means for the user.
import 'pnotify/dist/pnotify.css';
import PNotify from 'pnotify';
import { Projects } from '/imports/platform/api.js';

PNotify.prototype.options.styling = "fontawesome";

// The item as it is now (reactive): an activity (in any process), a flow or a
// contradiction; undefined once it is deleted
export const projectItem = function(projectId, kind, itemId) {
    const project = Projects.findOne({ '_id': projectId });
    if (!project) return undefined;
    if (kind === 'activities') {
        for (const process of project.processes || []) {
            const activity = (process.activities || []).find(item => item.id === itemId);
            if (activity) return activity;
        }
        return undefined;
    }
    return (project[kind] || []).find(item => item.id === itemId);
};

// Who saved the project last (named when a field changes under the user)
export const lastEditor = function(projectId) {
    const project = Projects.findOne({ '_id': projectId }, { fields: { 'lastUpdatedBy': 1 } });
    return project && project.lastUpdatedBy;
};

// A notice, as OMD's modals have always shown them
export const notify = function(type, text, icon) {
    const notice = new PNotify({
        type: type,
        title: type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Notice',
        text: text,
        icon: icon,
        addclass: 'pnotify stack-topright',
        animate: {
            animate: true,
            in_class: 'slideInDown',
            out_class: 'slideOutUp'
        },
        buttons: {
            closer: true,
            sticker: false
        }
    });
    notice.get().click(function() {
        notice.remove();
    });
};

// After a save of the form helper: true if it was saved (or nothing had
// changed). A conflict leaves the form open, its notices under the fields; a
// deleted item is said once.
export const savedOrSaid = function(result, texts) {
    if (result.status === 'ok' || result.status === 'unchanged') {
        notify('success', texts.saved, texts.icon);
        return true;
    }
    if (result.status === 'conflict') {
        notify('notice', 'Someone else changed this meanwhile: the form shows both values.', texts.icon);
    } else if (result.status === 'not-found') {
        notify('error', 'Someone else deleted this meanwhile: it was not saved.', texts.icon);
    } else {
        notify('error', texts.failed || 'There was an error in saving.', texts.icon);
    }
    return false;
};

// One result for several saves (the activity's process and its other
// fields)
export const combineResults = function(results) {
    if (results.some(r => r.status === 'not-found')) return { status: 'not-found' };
    const combined = { status: 'ok', applied: [], conflicts: {} };
    results.forEach(function(r) {
        combined.applied = combined.applied.concat(r.applied || []);
        Object.assign(combined.conflicts, r.conflicts || {});
        if (r.status === 'conflict') combined.status = 'conflict';
    });
    return combined;
};
