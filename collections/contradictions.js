import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';
import { autoValueUsername } from '/imports/platform/api.js';
import { ContradictionSchema } from '../schemas.js';

export const Contradictions = new Mongo.Collection('contradictions');


if (Meteor.isServer) {
    Contradictions.allow({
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
    Contradictions.allow({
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

// A schema for contradictions
const ContradictionsSeparateSchema = new SimpleSchema({
    projectId: {
        type: String,
    },
    contradictionData: {
        type: ContradictionSchema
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

// Attach the ContradictionsSeparateSchema to the Contradictions collection
Contradictions.attachSchema(ContradictionsSeparateSchema);
