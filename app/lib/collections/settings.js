export const Settings = new Mongo.Collection('settings');

import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';

// Async: on the server, alanning:roles 4 reads roles asynchronously
// (allow-deny waits for the result).
Settings.allow({
    insert: async function(userId) {
        // Can only insert if admin.
        return await Roles.userIsInRoleAsync(userId, ['admin']);
    },

    update: async function(userId) {
        // Can only update if admin.
        return await Roles.userIsInRoleAsync(userId, ['admin']);
    },

    remove: async function(userId) {
        // Can only remove if admin.
        return await Roles.userIsInRoleAsync(userId, ['admin']);
    }
});

const SettingsSchema = new SimpleSchema({
    GoogleMapsAPIkey: {
        type: String
    },
    TOS: {
        type: String
    },
    privacy: {
        type: String
    }
});

// Attach the SettingsSchema to the settings collection
Settings.attachSchema(SettingsSchema);
