// Values for the schemas' autoValue functions that come from the database.
//
// collection2 runs autoValue functions synchronously, so they can't read the
// database themselves (from Meteor 3 on, the server only has findOneAsync).
// The server code loads these values before writing and passes them with
// collection2's `extendAutoValueContext` option (see server/lib/auto_value_context.js);
// here they are read from the autoValue context (`this`).

// The username of the user making the change
export const autoValueUsername = function(context) {
    if (typeof context.username !== 'string') {
        throw new Error('No username for the autoValue: pass autoValueContext() as the write options.');
    }
    return context.username;
};

// The number of versions of the project before this update
export const autoValueVersionsLength = function(context) {
    if (typeof context.versionsLength !== 'number') {
        throw new Error('No versionsLength for the autoValue: update projects with updateProjectAsync().');
    }
    return context.versionsLength;
};
