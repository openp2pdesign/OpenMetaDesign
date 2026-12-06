import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';
import { ActivitySchema } from './projects';
import { ActivityElementSchema } from './projects';

SimpleSchema.debug = true;

// Collection of Activity Elements: a copy of the elements of the activities
// embedded in each project, read by the contradiction modals and the timeline
export const ActivityElements = new Mongo.Collection('activityelements');


if (Meteor.isServer) {
    ActivityElements.allow({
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
    ActivityElements.allow({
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

// A schema for an activity element
const ActivityElementSeparateSchema = new SimpleSchema({
    projectId: {
        type: String,
    },
    processId: {
        type: String,
    },
    activityId: {
        type: String,
    },
    activityElementData: {
        type: ActivityElementSchema
    },
    activityNumber: {
        type: Number
    }
});

// Attach the ActivityElementSeparateSchema to the ActivityElements collection
ActivityElements.attachSchema(ActivityElementSeparateSchema);
