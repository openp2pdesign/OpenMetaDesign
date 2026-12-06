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

// The project's number of versions after this update, given only by the
// update that pushes a version (undefined for any other update)
export const autoValueVersionsCount = function(context) {
    return typeof context.versionsCount === 'number' ? context.versionsCount : undefined;
};
