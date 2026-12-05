// Moves role data from the alanning:roles 1.x format to the 3.x format.
//
// 1.x: users.roles = ['admin'] and roles = { _id: <random>, name: 'admin' }
// 3.x: role-assignment = { user: { _id }, role: { _id: 'admin' }, scope: null, ... }
//      and roles = { _id: 'admin', children: [] }
//
// It runs at every startup and does nothing once the data is migrated, so it
// is safe to run twice. It uses the package's own migration functions, which
// are synchronous: it must run on Meteor 2.x, before the move to Meteor 3.
import { Meteor } from 'meteor/meteor';
import { Roles } from 'meteor/alanning:roles';

const APP_ROLES = ['admin', 'default'];

Meteor.startup(async function () {
    const oldRoles = await Meteor.roles.find({ name: { $exists: true } }).countAsync();
    const oldUsers = await Meteor.users.find({ roles: { $ne: null } }).countAsync();

    if (oldRoles > 0 || oldUsers > 0) {
        console.log(`Roles migration: ${oldRoles} roles and ${oldUsers} users in the alanning:roles 1.x/2.x format.`);

        // Step 1 (1.x -> 2.x): roles get their name as _id, users.roles becomes
        // [{ _id: 'admin', scope: null, assigned: true }].
        Roles._forwardMigrate();

        // _forwardMigrate2 skips assignments to roles that don't exist, so create
        // every role found on users first: no assignment is lost.
        const names = await Meteor.users.rawCollection().distinct('roles._id');
        for (const name of names.concat(APP_ROLES)) {
            await Roles.createRoleAsync(name, { unlessExists: true });
        }

        // Step 2 (2.x -> 3.x): assignments move to role-assignment and
        // users.roles is removed.
        Roles._forwardMigrate2();

        const counts = [];
        for (const role of APP_ROLES) {
            counts.push(`${role}: ${await Meteor.roleAssignment.find({ 'role._id': role }).countAsync()}`);
        }
        console.log(`Roles migration: done. Assignments: ${counts.join(', ')}; total ${await Meteor.roleAssignment.find().countAsync()}.`);
    }

    // On an empty database too.
    for (const role of APP_ROLES) {
        await Roles.createRoleAsync(role, { unlessExists: true });
    }
});
