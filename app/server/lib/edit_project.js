// editProject: what every method that changes a project does, in one call,
// so that a method can't forget a step: the permission check (an admin, the
// owner or an invited user), the write and the new version (saveProjectChange:
// version, users[], edit stats).
//
//   await editProject(userId, projectId, { $set: { notes: notes } });
//
// or, when the method computes its change from the project, writes several
// times or writes other collections too (after the check, before the
// version), a function:
//
//   await editProject(userId, projectId, async function(project, update) {
//       // project: the project as it was (the version's diff is against it)
//       await update({ 'processes.id': processId }, { $set: { ... } });
//   }, { beforeStats: async () => { ... } });
//
// update(selector, modifier, updateOptions) writes this project only: the
// selector's _id is always projectId. options: afterVersion(update) and
// beforeStats(update), run by saveProjectChange after the new version and
// before the stats; with a modifier object, also selector and updateOptions.
// Returns what the function returns.
import { Projects } from '../../lib/collections/projects.js';
import { requireProjectEditor } from './permissions.js';
import { updateProjectAsync } from './auto_value_context.js';
import { saveProjectChange } from './save_project_change.js';

export const editProject = async function(userId, projectId, change, options = {}) {
    await requireProjectEditor(userId, projectId);
    const project = await Projects.findOneAsync({
        '_id': projectId
    });
    const update = function(selector, modifier, updateOptions) {
        return updateProjectAsync(userId, Object.assign({}, selector, {
            '_id': projectId
        }), modifier, updateOptions);
    };
    let result;
    if (typeof change === 'function') {
        result = await change(project, update);
    } else {
        await update(options.selector || {}, change, options.updateOptions);
    }
    await saveProjectChange({
        projectId: projectId,
        oldDoc: project,
        userId: userId,
        afterVersion: options.afterVersion && (() => options.afterVersion(update)),
        beforeStats: options.beforeStats && (() => options.beforeStats(update))
    });
    return result;
};
