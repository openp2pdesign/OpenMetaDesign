/*****************************************************************************/
/*  Server Methods */
/*****************************************************************************/

import { Accounts } from 'meteor/accounts-base';
import { Projects } from '../lib/collections/projects.js';
import { Settings } from '../lib/collections/settings.js';
import { Discussions } from '../lib/collections/discussions.js';
import { ProjectStats } from '../lib/collections/projectstats.js';
import { EditStats } from '../lib/collections/editstats.js';
import { CommentStats } from '../lib/collections/commentstats.js';
import { InvitedUsersToProjects } from '../lib/collections/invited_users_to_projects.js';
import { autoValueContext, updateProjectAsync } from './lib/auto_value_context.js';
import { saveProjectChange, resampleStats } from './lib/save_project_change.js';
import { editProject } from './lib/edit_project.js';
import { requireLoggedIn, requireAdmin, requireSelfOrAdmin, requireProjectEditor, requireProjectOwnerOrAdmin } from './lib/permissions.js';
import { initialProject, editableProjectFields as productEditableFields, removeProjectData, discussionTarget, discussionAdded } from './product.js';
import { settingsFields } from '../lib/product.js';
let diff = require('deep-diff');

// The fields of a project that editProjectField can change: the generic ones
// and the product's
const editableProjectFields = ['title', 'description', 'release', 'license'].concat(productEditableFields);

Meteor.methods({
    // Usernames starting with the given text, for the chat @-mention menu.
    // Only usernames go to the client.
    'autocompleteUsernames': async function(prefix) {
        check(prefix, Match.Where(p => typeof p === 'string' && p.length <= 100));
        requireLoggedIn(this.userId);
        var escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var users = await Meteor.users.find({
            'username': { $regex: '^' + escaped, $options: 'i' }
        }, {
            fields: { 'username': 1 },
            sort: { 'username': 1 },
            limit: 8
        }).fetchAsync();
        return users.map(u => ({ username: u.username }));
    },
    'deleteAdmin': async function(userId) {
        check(userId, String);
        await requireAdmin(this.userId);
        await Roles.removeUsersFromRolesAsync(userId, 'admin');
    },
    'addAdmin': async function(userId) {
        check(userId, String);
        await requireAdmin(this.userId);
        await Roles.addUsersToRolesAsync(userId, 'admin');
    },
    'deleteUser': async function(userId) {
        check(userId, String);
        await requireAdmin(this.userId);
        await Meteor.users.removeAsync({
            '_id': userId
        });
        // Its role assignments too (alanning:roles doesn't remove them)
        await Meteor.roleAssignment.removeAsync({
            'user._id': userId
        });
    },
    'updateUserFirstName': async function(userId, newFirstName) {
        check(userId, String);
        check(newFirstName, String);
        await requireSelfOrAdmin(this.userId, userId);
        await Meteor.users.updateAsync({
            '_id': userId
        }, {
            $set: {
                "profile.firstName": newFirstName
            }
        });
    },
    'updateUserLastName': async function(userId, newLastName) {
        check(userId, String);
        check(newLastName, String);
        await requireSelfOrAdmin(this.userId, userId);
        await Meteor.users.updateAsync({
            '_id': userId
        }, {
            $set: {
                "profile.lastName": newLastName
            }
        });
    },
    'updateUserBio': async function(userId, newBio) {
        check(userId, String);
        check(newBio, String);
        await requireSelfOrAdmin(this.userId, userId);
        await Meteor.users.updateAsync({
            '_id': userId
        }, {
            $set: {
                "profile.bio": newBio
            }
        });
    },
    'updateUserEmail': async function(userId, newEmail) {
        check(userId, String);
        check(newEmail, String);
        await requireSelfOrAdmin(this.userId, userId);
        if (!validateEmail(newEmail)) {
            throw new Meteor.Error('invalid-email', 'This is not a valid e-mail address.');
        }
        // Accounts looks e-mails up ignoring case, as at login
        const owner = await Accounts.findUserByEmail(newEmail);
        if (owner && owner._id !== userId) {
            throw new Meteor.Error('email-exists', 'This e-mail is already used by another account.');
        }
        await Meteor.users.updateAsync({
            '_id': userId
        }, {
            $set: {
                "emails.0.address": newEmail
            }
        });
    },
    // Saves settings: an object { key: value } with some of the declared
    // settings fields (the platform's and the product's, lib/product.js),
    // each a string; an empty one (or only spaces) removes the field.
    // Admins only; an unknown key is refused, and nothing is saved.
    'updateSettings': async function(values) {
        await requireAdmin(this.userId);
        check(values, Match.Where(v => v !== null && typeof v === 'object' && !Array.isArray(v)));
        const declared = settingsFields.map(field => field.key);
        Object.keys(values).forEach(function(key) {
            if (!declared.includes(key)) {
                throw new Meteor.Error('invalid-field', 'There is no setting ' + key + '.');
            }
            check(values[key], String);
        });
        const update = {};
        const remove = {};
        declared.filter(key => key in values).forEach(function(key) {
            if (values[key].trim() === '') {
                remove[key] = '';
            } else {
                update[key] = values[key];
            }
        });
        const modifier = {};
        if (Object.keys(update).length) {
            modifier.$set = update;
        }
        if (Object.keys(remove).length) {
            modifier.$unset = remove;
        }
        if (Object.keys(modifier).length === 0) {
            return;
        }
        // There is only one settings document
        var onlySettingsDoc = await Settings.findOneAsync();
        if (onlySettingsDoc) {
            await Settings.updateAsync({
                '_id': onlySettingsDoc._id
            }, modifier);
        } else {
            await Settings.insertAsync(update);
        }
    },
    'createProject': async function() {
        requireLoggedIn(this.userId);
        // Default empty project, without version diff
        var newProject = {
            "title": "Title...",
            "license": {
                "title": "CC-BY",
                "url": "https://creativecommons.org/licenses/by/4.0/"
            },
            "description": "Description...",
            "release": "0.1",
            // The product's fields (in this order, for the first version's diff)
            ...initialProject(),
            //"users": [ Meteor.userId() ],
            "versions": [{
                "number": 1,
                "diff": "First version"
            }]
        }
        // Get the first version diff (from an empty project to this one, as
        // it always was), stored as a string: get it back with JSON.parse()
        var differences = diff({}, newProject);
        var firstVersionDiff = JSON.stringify(differences);
        // Save the project; its first version is pushed by saveProjectChange
        // below, like every other change
        newProject.versions = [];
        var projectId = await Projects.insertAsync(newProject, await autoValueContext(this.userId));
        console.log("Project", projectId, "created successfully.");
        // Create the Project stats with a first Edit
        var firstStatData = {
            "projectId": projectId,
            "dataByTopic": [{
                "topic": 1,
                "dates": [{
                    "value": 1,
                    "date": new Date(),
                }, ],
                "topicName": "Edits"
            }, {
                "topic": 2,
                "dates": [],
                "topicName": "Comments"
            }, ]
        };
        await ProjectStats.insertAsync(firstStatData);
        // Add the document for storing the invited users to this project
        var firstInvitedUsers = {
            "projectId": projectId,
            "text": "",
            "users": []
        }
        await InvitedUsersToProjects.insertAsync(firstInvitedUsers);
        // Version 1, the creator in users[], the creation as the first edit
        // in the stats
        await saveProjectChange({
            projectId: projectId,
            oldDoc: {},
            userId: this.userId,
            versionDiff: firstVersionDiff
        });
        // Return the project id
        return projectId;
    },
    'deleteProject': async function(projectId) {
        await requireProjectOwnerOrAdmin(this.userId, projectId);
        // First check if it exists...
        let projectFoundId = await Projects.findOneAsync({
            '_id': projectId
        });
        if (projectFoundId) {
            await Projects.removeAsync({
                '_id': projectId
            });
            // The product's own documents of the project
            await removeProjectData(projectId);
            await Discussions.removeAsync({
                "projectId": projectId
            });
            await ProjectStats.removeAsync({
                "projectId": projectId
            });
            await EditStats.removeAsync({
                "projectId": projectId
            });
            await CommentStats.removeAsync({
                "projectId": projectId
            });
            await InvitedUsersToProjects.removeAsync({
                "projectId": projectId
            });
        } else {
            console.log("Cannot found project", projectId);
        }
    },
    'editProjectField': async function(projectId, field, fieldData) {
        await requireProjectEditor(this.userId, projectId);
        // Only the project's own texts: the other fields (versions, users,
        // processes...) are written by their own methods
        if (!editableProjectFields.includes(field)) {
            throw new Meteor.Error('invalid-field', 'This field of the project cannot be edited here.');
        }
        // Set up the changes to be implemented
        var fields = {};
        fields[field] = fieldData;
        // The change, then the new version, user, stats
        await editProject(this.userId, projectId, async (thisProject, update) => {
            try {
                await update({}, {
                    $set: fields
                });
            } catch (error) {
                throw new Meteor.Error("method_error", "Error", error.reason, "while updating the", field, "field in project", projectId, ".");
            }
            console.log("Field", field, "updated in project", projectId, "successfully.");
        });
    },
    'updateDiscussion': async function(roomId, discussionData) {
        // The room of a discussion is <projectId>-<element>: only the
        // project's editors can add to it (also when the chat calls this
        // method, with the user who sent the message)
        check(roomId, String);
        await requireProjectEditor(this.userId, roomId.split("-")[0]);
        // Get the project id from the roomId
        var projectId = roomId.split("-")[0];
        var writeOptions = await autoValueContext(this.userId);
        // The comment's author is the logged-in user and its date the
        // server's time, whatever the arguments say; only the comment's id
        // and body are kept
        check(discussionData, Match.ObjectIncluding({
            commentId: String,
            body: String
        }));
        discussionData = {
            "commentId": discussionData.commentId,
            "body": discussionData.body,
            "createdBy": writeOptions.extendAutoValueContext.username,
            "createdByID": this.userId,
            "createdAt": new Date()
        };
        // Look for existing discussions
        var existingDiscussion = await Discussions.findOneAsync({
            'roomId': roomId
        });
        if (typeof existingDiscussion !== "undefined") {
            // If the discussion exists, update it
            try {
                await Discussions.updateAsync({
                    '_id': existingDiscussion._id
                }, {
                    $push: {
                        'comments': discussionData
                    }
                }, writeOptions);
            } catch (error) {
                throw new Meteor.Error("method_error", error.reason);
            }
            console.log("Discussion in room", roomId, "updated in project", projectId, "successfully.");
            // Update the stats
            await CommentStats.insertAsync({
                'projectId': projectId,
                "value": 1,
                "date": new Date(),
            });
            await resampleStats(projectId);
            // Update the number of comments in the discussion ($inc: right
            // also when two comments are saved at the same time)
            await Discussions.updateAsync({
                '_id': existingDiscussion._id
            }, {
                $inc: {
                    'numberOfComments': 1
                }
            }, writeOptions);
        } else {
            var attachedTo = roomId.split("-")[1];
            var attachedToDescription = "";
            var icon = "";
            // What the discussion is attached to: one of the product's
            // elements, or else a field of the project
            var target = await discussionTarget(attachedTo);
            if (target) {
                attachedToDescription = target.description;
                icon = target.icon;
            } else {
                attachedToDescription = attachedTo.charAt(0).toUpperCase() + attachedTo.substr(1);
                icon = "fa fa-book";
            }
            // Create the discussion and add the data
            try {
                await Discussions.insertAsync({
                    "roomId": roomId,
                    "projectId": projectId,
                    "attachedTo": attachedTo,
                    "attachedToDescription": attachedToDescription,
                    "comments": [discussionData],
                    "numberOfComments": 1,
                    "icon": icon,
                }, writeOptions);
            } catch (error) {
                throw new Meteor.Error("method_error", error.reason);
            }
            console.log("Discussion in room", roomId, "updated in project", projectId, "successfully.");
            // Update the stats
            await CommentStats.insertAsync({
                'projectId': projectId,
                "value": 1,
                "date": new Date(),
            });
            await resampleStats(projectId);
        }
        // Save the id of the discussion in the project and specific element.
        // Only when the discussion already existed: the insert of a new one
        // used to run with a callback, finishing after this lookup, so a new
        // discussion was never found here. That outcome is kept as it was.
        var thisDiscussion = typeof existingDiscussion !== "undefined" ? await Discussions.findOneAsync({
            'roomId': roomId
        }) : undefined;
        if (typeof thisDiscussion !== "undefined") {
            var thisElement = roomId.split("-")[1];
            var thisDiscussionData = {
                "attachedTo": thisElement,
                "discussion": thisDiscussion._id
            }
            // Add it to the list of discussions
            await updateProjectAsync(this.userId, {
                '_id': projectId
            }, {
                $push: {
                    'discussions': thisDiscussionData
                }
            });
            // The product records it in its own documents
            await discussionAdded(projectId, thisElement, thisDiscussion._id, writeOptions);
        }
    },
    'updateInvitedUsersToProject': async function(projectId, users) {
        await requireProjectOwnerOrAdmin(this.userId, projectId);
        check(users, [String]);
        var usersObjects = [];
        // Get the user id from the username
        for (let user in users) {
            var invitedUser = await Meteor.users.findOneAsync({
                "username": users[user]
            });
            if (!invitedUser) {
                throw new Meteor.Error('user-not-found', 'There is no user ' + users[user] + '.');
            }
            usersObjects.push({
                "username": users[user],
                "userId": invitedUser._id
            });
        }
        // Apply changes by updating the document
        try {
            await InvitedUsersToProjects.updateAsync({
                'projectId': projectId
            }, {
                $set: {
                    'users': usersObjects
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", "Error", error.reason, "while updating invited users in project", projectId, ".");
        }
        console.log("Invited users to project", projectId, "updated successfully.");
    },
});
