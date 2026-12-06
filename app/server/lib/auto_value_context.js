// Write options carrying what the schemas' autoValue functions need from the
// database (see lib/collections/auto_values.js): collection2 runs autoValue
// synchronously, so the values are loaded here first, with await, and passed
// with collection2's `extendAutoValueContext` option.
import { Projects } from '../../lib/collections/projects.js';

// For writes to activities, flows and contradictions (and projects inserts):
// the username of the user making the change
export const autoValueContext = async function(userId) {
    var user = await Meteor.users.findOneAsync({
        '_id': userId
    }, {
        fields: {
            'username': 1
        }
    });
    return {
        extendAutoValueContext: {
            username: user.username
        }
    };
};

// Updates a project, with the username for its autoValues. `versionsCount`
// (only for the update that pushes a version, see save_project_change.js)
// is the project's number of versions after the update.
export const updateProjectAsync = async function(userId, selector, modifier, options, versionsCount) {
    var writeOptions = Object.assign(await autoValueContext(userId), options);
    if (versionsCount !== undefined) {
        writeOptions.extendAutoValueContext.versionsCount = versionsCount;
    }
    return Projects.updateAsync(selector, modifier, writeOptions);
};
