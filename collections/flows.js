import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';
import { autoValueUsername } from '/imports/platform/api.js';
import { FlowSchema } from '../schemas.js';

export const Flows = new Mongo.Collection('flows');


if (Meteor.isServer) {
    Flows.allow({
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
    Flows.allow({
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

// A schema for flows
const FlowsSeparateSchema = new SimpleSchema({
    projectId: {
        type: String,
    },
    flowData: {
        type: FlowSchema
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

// Attach the FlowSeparateSchema to the Flows collection
Flows.attachSchema(FlowsSeparateSchema);
