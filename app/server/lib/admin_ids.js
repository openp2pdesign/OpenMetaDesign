import { Meteor } from 'meteor/meteor';

// The ids of the users in the admin role, kept up to date by an observer
// on the role assignments, so that isAdmin() can answer synchronously.
// alanning:roles 4 has only Roles.userIsInRoleAsync on the server; use
// that wherever the caller can wait. isAdmin() is for the users table's
// allow (server/tabular_allow.js): aldeed:tabular 3.0.0-rc.5 awaits allow
// in tabular_getInfo but not in tabular_genericPub, where a Promise would
// count as allowed.
const adminIds = new Set();

// Same assignments as Roles.userIsInRoleAsync(userId, 'admin'): the admin
// role, directly or inherited, in the global scope.
await Meteor.roleAssignment.find(
    { 'inheritedRoles._id': 'admin', scope: null },
    { fields: { user: 1 } }
).observeAsync({
    added(doc) { adminIds.add(doc.user._id); },
    removed(doc) { adminIds.delete(doc.user._id); },
});

export function isAdmin(userId) {
    return !!userId && adminIds.has(userId);
}
