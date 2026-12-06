import { Random } from 'meteor/random';
import { Mongo } from 'meteor/mongo';
import 'meteor/aldeed:collection2/static';
import SimpleSchema from 'meteor/aldeed:simple-schema';
import { autoValueUsername, autoValueVersionsCount } from './auto_values.js';

SimpleSchema.debug = true;

// Collection of Projects
export const Projects = new Mongo.Collection('projects');

// if (Meteor.isServer) {
//     Projects.allow({
//         insert: function(userId, doc) {
//             return true;
//         },
//
//         update: function(userId, doc, fieldNames, modifier) {
//             // The user must be logged in and the document must be owned by the user.
//             return userId && doc.owner === userId;
//         },
//
//         remove: function(userId, doc) {
//             // Can only remove your own documents.
//             return doc.owner === userId;
//         }
//     });
// }

if (Meteor.isServer) {
    Projects.allow({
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
    Projects.allow({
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

// Schemas
// Elaborated from https://gist.github.com/openp2pdesign/dba8cdfa0c4293b2d5e93f6a0835a755
// (the product's sub-schemas and project fields are in imports/product/schemas.js)


// A schema for a comment
export const CommentSchema = new SimpleSchema({
    commentId: {
        type: String
    },
    body: {
        type: String
    },
    createdBy: {
        type: String
    },
    createdByID: {
        type: String
    },
    createdAt: {
        type: Date
    }
});

// A schema for discussions
export const DiscussionSchema = new SimpleSchema({
    projectId: {
        type: String
    },
    roomId: {
        type: String
    },
    attachedTo: {
        type: String
    },
    attachedToDescription: {
        type: String
    },
    icon: {
        type: String
    },
    comments: {
        type: Array,
    },
    'comments.$': CommentSchema,
    numberOfComments: {
        type: Number,
        defaultValue: 0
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

// A schema for a license
export const LicenseSchema = new SimpleSchema({
    title: {
        type: String,
        max: 100
    },
    url: {
        type: String,
        regEx: SimpleSchema.RegEx.Url
    },
    discussion: {
        type: String,
        optional: true
    }
});

// A schema for versioning the project
export const VersionSchema = new SimpleSchema({
    number: {
        type: Number,
        defaultValue: 0
    },
    id: {
        type: String,
        autoValue: function() {
            return Random.id();
        }
    },
    diff: {
        type: String,
        optional: true,
        blackbox: true
    },
    updatedAt: {
        type: Date,
        autoValue: function() {
            return new Date();
        }
    },
    updatedAtBy: {
        type: String,
        autoValue: function() {
            return autoValueUsername(this);
        }
    },
    updatedAtByID: {
        type: String,
        autoValue: function() {
            return this.userId;
        }
    },
});

// A schema for a project: the generic fields. The product adds its own
// (imports/product/schemas.js, projectFields) with ProjectSchema.extend()
export const ProjectSchema = new SimpleSchema({
    title: {
        type: String,
        max: 200
    },
    description: {
        type: String,
        max: 1024
    },
    license: {
        type: LicenseSchema
    },
    release: {
        type: String,
        max: 10
    },
    // The project's owner (server/lib/permissions.js): set when the project
    // is created, never changed by an update (also not by a $set of these
    // fields, such as editProjectField's)
    createdBy: {
        type: String,
        autoValue: function() {
            if (this.isInsert) {
                return autoValueUsername(this);
            }
            this.unset();
        }
    },
    createdByID: {
        type: String,
        autoValue: function() {
            if (this.isInsert) {
                return this.userId;
            }
            this.unset();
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
    versions: {
        type: Array,
    },
    'versions.$': VersionSchema,
    // The number of versions (versions.length): the number inserted with
    // the project (none: createProject's first version is pushed after), then
    // set only by the update that pushes a version
    // (server/lib/save_project_change.js); any other update leaves it alone
    versionsCount: {
        type: Number,
        autoValue: function() {
            if (this.isInsert) {
                var versions = this.field('versions');
                return versions.isSet && Array.isArray(versions.value) ? versions.value.length : 0;
            }
            var versionsCount = autoValueVersionsCount(this);
            if (versionsCount !== undefined) {
                return versionsCount;
            }
            this.unset();
        }
    },
    discussions: {
        type: Array,
        optional: true
    },
    'discussions.$': {
        type: Object,
        blackbox: true
    },
    users: {
        type: Array,
        optional: true
    },
    'users.$': {
        type: Object,
        blackbox: true
    },
});

// The schema is attached in lib/product.js, after the product has added its
// fields to it (imports/product/both.js)
