import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';
import { autoValueUsername } from '/imports/platform/api.js';
import { ActivitySchema } from '../schemas.js';

SimpleSchema.debug = true;

// Collection of Activities, for the autocomplete
export const Activities = new Mongo.Collection('activities');


if (Meteor.isServer) {
    Activities.allow({
        insert: function(userId, doc) {
            return false;
        },

        update: function(userId, doc, fieldNames, modifier) {
            return false;
        },

        remove: function(userId, doc) {
            return false;
        }
    });
}

if (Meteor.isClient) {
    Activities.allow({
        insert: function(userId, doc) {
            return true;
        },

        update: function(userId, doc, fieldNames, modifier) {
            return true;
        },

        remove: function(userId, doc) {
            return true;
        }
    });
}

// A schema for an activity for the autocomplete
const ActivitySeparateSchema = new SimpleSchema({
    projectId: {
        type: String,
    },
    processId: {
        type: String,
    },
    activityData: {
        type: ActivitySchema
    },
    createdBy: {
        type: String,
        autoValue: function() {
            return autoValueUsername(this);
        }
    },
    createdByID: {
        type: String,
        autoValue: function() {
            return this.userId;
        }
    },
    createdAt: {
        type: Date,
        autoValue: function() {
            if (this.isInsert) {
                return new Date();
            }
        }
    },
    lastUpdatedAt: {
        type: Date,
        autoValue: function() {
            return new Date();
        }
    },
    lastUpdatedBy: {
        type: String,
        autoValue: function() {
            return autoValueUsername(this);
        }
    },
    lastUpdatedByID: {
        type: String,
        autoValue: function() {
            return this.userId;
        }
    },
});

// Attach the ActivitySeparateSchema to the Activities collection
Activities.attachSchema(ActivitySeparateSchema);
