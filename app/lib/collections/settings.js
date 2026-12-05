export const Settings = new Mongo.Collection('settings');

import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';

Settings.allow({
    insert: function(userId) {
        // Can only insert if admin.
        return Roles.userIsInRole(userId, ['admin']);
    },

    update: function(userId) {
        // Can only update if admin.
        return Roles.userIsInRole(userId, ['admin']);
    },

    remove: function(userId) {
        // Can only remove if admin.
        return Roles.userIsInRole(userId, ['admin']);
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
