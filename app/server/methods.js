/*****************************************************************************/
/*  Server Methods */
/*****************************************************************************/

import { Accounts } from 'meteor/accounts-base';
import moment from 'moment';
import { Projects } from '../lib/collections/projects.js';
import { Activities } from '../lib/collections/activities.js';
import { ActivityElements } from '../lib/collections/activity_elements.js';
import { Settings } from '../lib/collections/settings.js';
import { Flows } from '../lib/collections/flows.js';
import { Contradictions } from '../lib/collections/contradictions.js';
import { Discussions } from '../lib/collections/discussions.js';
import { ProjectStats } from '../lib/collections/projectstats.js';
import { EditStats } from '../lib/collections/editstats.js';
import { CommentStats } from '../lib/collections/commentstats.js';
import { InvitedUsersToProjects } from '../lib/collections/invited_users_to_projects.js';
import { autoValueContext, updateProjectAsync } from './lib/auto_value_context.js';
let diff = require('deep-diff');
const NodeGeocoder = require('node-geocoder');

// A function that resample stats
var resampleStats = async function(projectId) {
    // Check how long the editing has been active
    var firstEditEvent = await EditStats.findOneAsync({
        "projectId": projectId
    }, {
        sort: {
            "date": 1
        }
    });
    var lastEditEvent = await EditStats.findOneAsync({
        "projectId": projectId
    }, {
        sort: {
            "date": -1
        }
    });
    // Check how long the commenting has been active
    var firstCommentEvent = await CommentStats.findOneAsync({
        "projectId": projectId
    }, {
        sort: {
            "date": 1
        }
    });
    var lastCommentEvent = await CommentStats.findOneAsync({
        "projectId": projectId
    }, {
        sort: {
            "date": -1
        }
    });
    // Check the duration of edits and comments, pick the longer one for plotting
    var duration;
    var firstEditEventDate = moment(firstEditEvent.date);
    var lastEditEventDate = moment(lastEditEvent.date);
    var editDuration = moment.duration(lastEditEventDate.diff(firstEditEventDate));
    // Check if there are comments, there is always at least 1 edit (creation of project)
    if (typeof firstCommentEvent !== "undefined" || typeof lastCommentEvent !== "undefined") {
        var firstCommentEventDate = moment(firstCommentEvent.date);
        var lastCommentEventDate = moment(lastCommentEvent.date);
        var commentDuration = moment.duration(lastCommentEventDate.diff(firstCommentEventDate));
        if (editDuration > commentDuration) {
            duration = editDuration;
        } else {
            duration = commentDuration;
        }
    } else {
        duration = editDuration;
    }
    // Prepare the resample (aggregation) accordingly
    if (duration.asMonths() > 4) {
        // if more than 4 months, then resample by months
        var pipeline = [{
                "$match": {
                    "projectId": projectId
                }
            },
            {
                "$project": {
                    "value": "$value",
                    "fullDate": "$date"
                }
            },
            {
                "$group": {
                    "_id": {
                        "year": {
                            "$year": "$fullDate"
                        },
                        "month": {
                            "$month": "$fullDate"
                        },
                    },
                    "sum": {
                        "$sum": "$value"
                    },
                    "date": {
                        "$first": "$fullDate"
                    }
                }
            }
        ];
    }
    if (duration.asDays() > 5 && duration.asMonths() < 4) {
        // if less than 3 months, then resample by days (if more than 5 days)
        var pipeline = [{
                "$match": {
                    "projectId": projectId
                }
            },
            {
                "$project": {
                    "value": "$value",
                    "fullDate": "$date"
                }
            },
            {
                "$group": {
                    "_id": {
                        "year": {
                            "$year": "$fullDate"
                        },
                        "month": {
                            "$month": "$fullDate"
                        },
                        "day": {
                            "$dayOfMonth": "$fullDate"
                        },
                    },
                    "sum": {
                        "$sum": "$value"
                    },
                    "date": {
                        "$first": "$fullDate"
                    }
                }
            }
        ];
    }
    if (duration.asDays() < 5 && duration.asHours() > 3) {
        // if less than 5 days and more than 3 hours, then resample by hours
        var pipeline = [{
                "$match": {
                    "projectId": projectId
                }
            },
            {
                "$project": {
                    "value": "$value",
                    "fullDate": "$date"
                }
            },
            {
                "$group": {
                    "_id": {
                        "year": {
                            "$year": "$fullDate"
                        },
                        "month": {
                            "$month": "$fullDate"
                        },
                        "day": {
                            "$dayOfMonth": "$fullDate"
                        },
                        "hour": {
                            "$hour": "$fullDate"
                        }
                    },
                    "sum": {
                        "$sum": "$value"
                    },
                    "date": {
                        "$first": "$fullDate"
                    }
                }
            }
        ];
    } else {
        // if less than 3 hours, then resample by 10 minutes
        var pipeline = [{
                "$match": {
                    "projectId": projectId
                }
            },
            {
                "$project": {
                    "value": "$value",
                    "fullDate": "$date"
                }
            },
            {
                "$group": {
                    "_id": {
                        "year": {
                            "$year": "$fullDate"
                        },
                        "month": {
                            "$month": "$fullDate"
                        },
                        "day": {
                            "$dayOfMonth": "$fullDate"
                        },
                        "hour": {
                            "$hour": "$fullDate"
                        },
                        //Resample by 1 minute
                        // "minute": {
                        //     "$minute": "$fullDate"
                        // }
                        // Resample by 10 minutes
                        "interval": {
                            "$subtract": [{
                                    "$minute": "$fullDate"
                                },
                                {
                                    "$mod": [{
                                        "$minute": "$fullDate"
                                    }, 10]
                                }
                            ]
                        }
                    },
                    "sum": {
                        "$sum": "$value"
                    },
                    "date": {
                        "$first": "$fullDate"
                    }
                }
            }
        ];
    }

    // Aggregate (resample)
    var aggregatedEdits = await EditStats.rawCollection().aggregate(pipeline).toArray();
    var aggregatedComments = await CommentStats.rawCollection().aggregate(pipeline).toArray();
    // Sort the stats by time
    var aggregatedEditsSorted = aggregatedEdits.sort(function(a, b) {
        var c = new Date(a.date);
        var d = new Date(b.date);
        return c - d;
    });
    var aggregatedCommentsSorted = aggregatedComments.sort(function(a, b) {
        var c = new Date(a.date);
        var d = new Date(b.date);
        return c - d;
    });
    // Convert the result to the BriteCharts-formatted ProjectStat collection
    // Analyze the aggregated edits and get data
    var aggregatedEditsValues = [];
    for (let element in aggregatedEdits) {
        aggregatedEditsValues.push({
            "value": aggregatedEdits[element].sum,
            "date": aggregatedEdits[element].date
        });
    }
    // Analyze the aggregated comments and get data
    var aggregatedCommentsValues = [];
    if (typeof firstCommentEvent !== "undefined" || typeof lastCommentEvent !== "undefined") {
        for (let element in aggregatedComments) {
            aggregatedCommentsValues.push({
                "value": aggregatedComments[element].sum,
                "date": aggregatedComments[element].date
            });
        }
    }
    // Create a new ProjectStats document
    var newStatData = {
        "projectId": projectId,
        "dataByTopic": [{
            "topic": 1,
            "dates": aggregatedEditsValues,
            "topicName": "Edits"
        }, {
            "topic": 2,
            "dates": aggregatedCommentsValues,
            "topicName": "Comments"
        }, ]
    };
    // Update ProjectStats for the current project
    await ProjectStats.updateAsync({
        'projectId': projectId
    }, {
        '$set': newStatData
    });
}

// A function for getting the level of a contradiction
var contradictionLevel = async function(firstNode, secondNode) {
    // Compute the level of contradiction
    // See for example:
    //KARANASIOS, S., RIISLA, K. and SIMEONOVA, B., 2017. Exploring the use of contradictions in activity theory studies: An interdisciplinary review. Presented at the 33rd EGOS Colloquium: The Good Organization, Copenhagen, July 6-8th.
    //https://dspace.lboro.ac.uk/dspace-jspui/bitstream/2134/26026/1/PDF.pdf
    var level = 0;
    // if id is == then the activity elements are the same, then it's primary
    if (firstNode === secondNode) {
        level = "primary";
    } else {
        // Otherwise, load full activity elements and keep checking
        var firstActivityElement = await ActivityElements.findOneAsync({
            '_id': firstNode
        })
        var secondActivityElement = await ActivityElements.findOneAsync({
            '_id': secondNode
        })
        // if id is != but activity is == then it's secondary level
        if (firstActivityElement.activityId === secondActivityElement.activityId) {
            level = "secondary";
        } else {
            // if id is != and activity is != then:
            // if the second is a more advanced version of this activity
            // that means, they connect the same object, it's ternary
            if (firstActivityElement.activityElementData.title === "object" && secondActivityElement.activityElementData.title === "object") {
                level = "tertiary";
            } else {
                // otherwise it's a quaternary level
                level = "quaternary";
            }
        }
    }
    return level;
}

// Throws unless the user calling the method is an admin.
var requireAdmin = async function(userId) {
    if (!userId || !await Roles.userIsInRoleAsync(userId, 'admin')) {
        throw new Meteor.Error('not-authorized', 'Only admins can do this.');
    }
};

// Throws unless the user calling the method is the user to change, or an admin.
var requireSelfOrAdmin = async function(userId, targetUserId) {
    if (!userId || (userId !== targetUserId && !await Roles.userIsInRoleAsync(userId, 'admin'))) {
        throw new Meteor.Error('not-authorized', 'You can only change your own profile.');
    }
};

Meteor.methods({
    // Usernames starting with the given text, for the chat @-mention menu.
    // Only usernames go to the client.
    'autocompleteUsernames': async function(prefix) {
        check(prefix, Match.Where(p => typeof p === 'string' && p.length <= 100));
        if (!this.userId) {
            throw new Meteor.Error('not-authorized', 'You must be logged in.');
        }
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
    'updateSettings': async function(newGoogleMapsAPIKey, newTOS, newPrivacy) {
        check(newGoogleMapsAPIKey, String);
        check(newTOS, String);
        check(newPrivacy, String);
        await requireAdmin(this.userId);
        // There is only one doc for settings...
        var onlySettingsDoc = await Settings.findOneAsync();
        await Settings.updateAsync({
            '_id': onlySettingsDoc._id
        }, {
            $set: {
                'GoogleMapsAPIkey': newGoogleMapsAPIKey,
                'TOS': newTOS,
                'privacy': newPrivacy
            }
        });
    },
    'createProject': async function() {
        // Default empty project, without version diff
        var newProject = {
            "title": "Title...",
            "license": {
                "title": "CC-BY",
                "url": "https://creativecommons.org/licenses/by/4.0/"
            },
            "description": "Description...",
            "release": "0.1",
            "community": "Describe the community that will be affected by this project or for which this project is developed for.",
            "designers": "Describe the designers participate in this project.",
            "processes": [{
                "title": "Customer activities",
                "activities": []
            }, {
                "title": "Front-Office activities",
                "activities": []
            }, {
                "title": "Back-Office activities",
                "activities": []
            }, {
                "title": "Support activities",
                "activities": []
            }],
            "separators": [{
                "first": "Customer activities",
                "second": "Front-Office activities",
                "text": "Line of interaction"
            }, {
                "first": "Front-Office activities",
                "second": "Back-Office activities",
                "text": "Line of external visibility"
            }, {
                "first": "Back-Office activities",
                "second": "Support activities",
                "text": "Line of internal interaction"
            }],
            "flows": [],
            "contradictions": [],
            //"users": [ Meteor.userId() ],
            "versions": [{
                "number": 1,
                "diff": "First version"
            }]
        }
        // Get the first version diff
        var differences = diff({}, newProject);
        // Store it as a string
        newProject.versions[0].diff = JSON.stringify(differences);
        // Get back the value with: JSON.parse()
        // Save the the first version of the project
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
        // Return the project id
        return projectId;
    },
    'deleteProject': async function(projectId) {
        // First check if it exists...
        let projectFoundId = await Projects.findOneAsync({
            '_id': projectId
        });
        if (projectFoundId) {
            await Projects.removeAsync({
                '_id': projectId
            });
            await Activities.removeAsync({
                "projectId": projectId
            });
            await ActivityElements.removeAsync({
                "projectId": projectId
            });
            await Flows.removeAsync({
                "projectId": projectId
            });
            await Contradictions.removeAsync({
                "projectId": projectId
            });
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
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Set up the changes to be implemented
        var fields = {};
        fields[field] = fieldData;
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId
            }, {
                $set: fields
            });
        } catch (error) {
            throw new Meteor.Error("method_error", "Error", error.reason, "while updating the", field, "field in project", projectId, ".");
        }
        console.log("Field", field, "updated in project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'addActivity': async function(projectId, processId, activityData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        var writeOptions = await autoValueContext(this.userId);
        // Add activity number
        activityData.number = thisProject.activitiesCount + 1;
        // Add data to activities collection
        activityData.id = "newIdToBeReplaced";
        var activityId = await Activities.insertAsync({
            "processId": processId,
            "projectId": projectId,
            "activityData": activityData,
        }, writeOptions);
        // Add the real activity ID to the activity data, update
        activityData.id = activityId;
        await Activities.updateAsync({
            '_id': activityId
        }, {
            $set: {
                "activityData": activityData
            }
        }, writeOptions);
        // Add data to activity elements collection
        for (let element in activityData) {
            if (element == "subject" || element == "object" || element == "outcome" || element == "tools" || element == "rules" || element == "roles" || element == "community") {
                await ActivityElements.insertAsync({
                    "activityId": activityId,
                    "processId": processId,
                    "projectId": projectId,
                    "activityNumber": activityData.number,
                    "activityElementData": activityData[element]
                });
            }
        }
        // Add the real activity element ID to the activity data, update
        var activityElementsAdded = await ActivityElements.find({
            'activityId': activityId
        }).fetchAsync();
        for (let document in activityElementsAdded) {
            // Update the main activity data with new ids
            activityData[activityElementsAdded[document].activityElementData.title].id = activityElementsAdded[document]._id;
            // Update activity elements with new ids
            await ActivityElements.updateAsync({
                'activityId': activityId,
                '_id': activityElementsAdded[document]._id
            }, {
                $set: {
                    "activityElementData.id": activityElementsAdded[document]._id
                }
            });

        }
        // Add the real activity element ID to the activity data, update
        await Activities.updateAsync({
            '_id': activityId
        }, {
            $set: {
                "activityData": activityData
            }
        }, writeOptions);
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': processId
            }, {
                $push: {
                    'processes.$.activities': activityData
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "added to process", processId, "of project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Update activities count
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $set: {
                'activitiesCount': activityData.number
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'editActivity': async function(projectId, processId, activityId, activityData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var thisProjectNewProcess = _.clone(thisProject);
        var oldVersion = thisProject;
        // Add the activity ID to the activity data
        activityData.id = activityId;
        // Update the whole document with an updated process
        var thisProcess = "";
        var thisProcess = _.find(thisProjectNewProcess.processes, function(obj) {
            return obj.id === processId;
        });
        var thisActivity = _.find(thisProcess.activities, function(obj) {
            return obj.id === activityId;
        });
        for (let activity in thisProcess.activities) {
            if (thisProcess.activities[activity].id == activityId) {
                thisProcess.activities[activity] = activityData;
            }
        }
        // Apply changes by updating the whole Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': processId
            }, {
                $set: {
                    'processes.$.activities': thisProcess.activities
                }
            });
        } catch (error) {
            console.log(error);
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "updated in process", processId, "of project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update activities collection
        await Activities.updateAsync({
            '_id': activityId
        }, {
            $set: {
                'activityData': activityData
            }
        }, await autoValueContext(this.userId));
        // Update activity elements collection
        for (let element in activityData) {
            if (element == "subject" || element == "object" || element == "outcome" || element == "tools" || element == "rules" || element == "roles" || element == "community") {
                await ActivityElements.updateAsync({
                    "activityId": activityId,
                    "activityElementId": activityData[element].id,
                }, {
                    $set: {
                        'activityElementData': activityData[element]
                    }
                });
            }
        }
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'editActivityNewProcess': async function(projectId, oldProcessId, newProcessId, activityId, activityData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var thisProjectNewProcess = _.clone(thisProject);
        var oldVersion = thisProject;
        // Add the activity ID to the activity data
        activityData.id = activityId;
        // Update the whole document with an updated process
        var thisProcess = "";
        var thisOldProcess = _.find(thisProjectNewProcess.processes, function(obj) {
            return obj.id === oldProcessId;
        });
        var thisNewProcess = _.find(thisProjectNewProcess.processes, function(obj) {
            return obj.id === newProcessId;
        });
        var thisActivity = _.find(thisProcess.activities, function(obj) {
            return obj.id === activityId;
        });
        thisNewProcess.activities.push(activityData);
        var thisOldProcessNewActivities = thisOldProcess["activities"].filter(function( obj ) {
            return obj.id !== activityId;
        });
        thisOldProcess.activities = thisOldProcessNewActivities;
        // Update old process in the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': oldProcessId
            }, {
                $set: {
                    'processes.$.activities': thisOldProcess.activities
                }
            });
        } catch (error) {
            console.log(error);
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "moved from process", newProcessId, "of project", projectId, "successfully.");
        // Update new process in the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': newProcessId
            }, {
                $set: {
                    'processes.$.activities': thisNewProcess.activities
                }
            });
        } catch (error) {
            console.log(error);
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "moved to process", newProcessId, "of project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update activities collection
        await Activities.updateAsync({
            '_id': activityId
        }, {
            $set: {
                "processId": newProcessId,
                'activityData': activityData
            }
        }, await autoValueContext(this.userId));
        // Update activity elements collection
        for (let element in activityData) {
            if (element == "subject" || element == "object" || element == "outcome" || element == "tools" || element == "rules" || element == "roles" || element == "community") {
                await ActivityElements.updateAsync({
                    "activityId": activityId,
                    "processId": newProcessId,
                    "activityElementId": activityData[element].id,
                }, {
                    $set: {
                        'activityElementData': activityData[element]
                    }
                });
            }
        }
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'editActivityLocation': async function(projectId, processId, activityId, activityLocationData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var thisProjectNewProcess = _.clone(thisProject);
        var oldVersion = thisProject;
        // Get all the data of the activity
        var activityData = (await Activities.findOneAsync({
            '_id': activityId
        })).activityData;
        // Geocode the coordinates, add them
        var activityAddress = activityLocationData.street + " " + activityLocationData.number + " " + activityLocationData.postalcode + " " + activityLocationData.city + " " + activityLocationData.country;
        var options = {
            provider: 'google',
            // Optional depending on the providers
            //apiKey: 'YOUR_API_KEY', // for Mapquest, OpenCage, Google Premier
            formatter: null // 'gpx', 'string', ...
        };
        // Add Google Maps API key, if it is stored in Settings
        var onlySettingsDoc = await Settings.findOneAsync();
        if (onlySettingsDoc.GoogleMapsAPIkey) {
            var geo = NodeGeocoder({
                provider: "google",
                apiKey: onlySettingsDoc.GoogleMapsAPIkey
            });
        } else {
            var geo = NodeGeocoder({
                provider: "google"
            });
        }
        // Geocode request
        var result = await geo.geocode(activityAddress);
        activityLocationData.latitude = result[0].latitude;
        activityLocationData.longitude = result[0].longitude;
        activityLocationData.address = result[0].formattedAddress;
        activityLocationData.geocodedData = result[0];
        // Add the activity location to the activity data
        activityData.location = activityLocationData;
        // Update the whole document with an updated process
        var thisProcess = "";
        var thisProcess = _.find(thisProjectNewProcess.processes, function(obj) {
            return obj.id === processId;
        });
        var thisActivity = _.find(thisProcess.activities, function(obj) {
            return obj.id === activityId;
        });
        for (let activity in thisProcess.activities) {
            if (thisProcess.activities[activity].id == activityId) {
                thisProcess.activities[activity] = activityData;
            }
        }
        // Apply changes by updating the whole Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': processId
            }, {
                $set: {
                    'processes.$.activities': thisProcess.activities
                }
            });
        } catch (error) {
            console.log(error);
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "updated in process", processId, "of project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update activities collection
        await Activities.updateAsync({
            '_id': activityId
        }, {
            $set: {
                'activityData.location': activityLocationData
            }
        }, await autoValueContext(this.userId));
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'deleteActivity': async function(projectId, processId, activityId) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Update the whole document with an updated process
        var thisProcess = "";
        thisProcess = _.find(thisProject.processes, function(obj) {
            return obj.id === processId;
        });
        var thisNewActivities = thisProcess.activities.filter(function(obj) {
            return obj.id !== activityId;
        });
        // Apply changes by updating the whole Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': processId
            }, {
                $set: {
                    'processes.$.activities': thisNewActivities
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "deleted from process", processId, "of project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Delete activities and activity elements
        await Activities.removeAsync({
            '_id': activityId
        });
        await ActivityElements.removeAsync({
            "activityId": activityId
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
        // Remove associated flows
        for (let flow in thisProject.flows) {
            if (thisProject.flows[flow].firstNode == activityId) {
                await Meteor.callAsync('deleteFlow', thisProject.flows[flow]._id, projectId);
            }
            if (thisProject.flows[flow].secondNode == activityId) {
                await Meteor.callAsync('deleteFlow', thisProject.flows[flow]._id, projectId);
            }
        }
        // Remove associated contradictions
        for (let contradiction in thisProject.contradictions) {
            if (thisProject.contradictions[contradiction].firstNode == activityId) {
                await Meteor.callAsync('deleteContradiction', thisProject.contradictions[contradiction]._id, projectId);
            }
            if (thisProject.contradictions[contradiction].secondNode == activityId) {
                await Meteor.callAsync('deleteContradiction', thisProject.contradictions[contradiction]._id, projectId);
            }
        }
    },
    'deleteActivityButNotFlowsContradictions': async function(projectId, processId, activityId) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Update the whole document with an updated process
        var thisProcess = "";
        thisProcess = _.find(thisProject.processes, function(obj) {
            return obj.id === processId;
        });
        var thisNewActivities = thisProcess.activities.filter(function(obj) {
            return obj.id !== activityId;
        });
        // Apply changes by updating the whole Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'processes.id': processId
            }, {
                $set: {
                    'processes.$.activities': thisNewActivities
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Activity", activityId, "deleted from process", processId, "of project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Delete activities and activity elements
        await Activities.removeAsync({
            '_id': activityId
        });
        await ActivityElements.removeAsync({
            "activityId": activityId
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'addFlow': async function(projectId, flowData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Add a flow, and add its _id to the project
        var newFlowId = await Flows.insertAsync({
            'projectId': projectId,
            'flowData': flowData,
        }, await autoValueContext(this.userId));
        flowData.id = newFlowId;
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId
            }, {
                $push: {
                    'flows': flowData
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Flow", flowData.id, "added to project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'updateFlow': async function(projectId, flowId, flowData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'flows.id': flowId
            }, {
                $set: {
                    'flows.$': flowData
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Flow", flowId, "updated in project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update flow in its own collection
        await Flows.updateAsync({
            'projectId': projectId,
            '_id': flowId
        }, {
            $set: {
                "flowData": flowData
            }
        }, await autoValueContext(this.userId));
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'deleteFlow': async function(flowId, projectId) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId
            }, {
                $pull: {
                    'flows': {
                        'id': flowId
                    }
                }
            }, {
                getAutoValues: false
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Flow", flowId, "deleted from project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Delete flow in its own collection
        await Flows.removeAsync(flowId);
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'addContradiction': async function(projectId, contradictionData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Add the level
        contradictionData.level = await contradictionLevel(contradictionData.firstNode, contradictionData.secondNode);
        // Add a contradiction, and add its _id to the project
        var newContradictionId = await Contradictions.insertAsync({
            "projectId": projectId,
            "contradictionData": contradictionData,
        }, await autoValueContext(this.userId));
        contradictionData.id = newContradictionId;
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId
            }, {
                $push: {
                    "contradictions": contradictionData
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Contradiction", contradictionData.id, "added to project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'updateContradiction': async function(projectId, contradictionId, contradictionData) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Add the level
        contradictionData.level = await contradictionLevel(contradictionData.firstNode, contradictionData.secondNode);
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId,
                'contradictions.id': contradictionId
            }, {
                $set: {
                    'contradictions.$': contradictionData
                }
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Contradiction", contradictionId, "updated in project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Update contradiction in its own collection
        await Contradictions.updateAsync({
            'projectId': projectId,
            '_id': contradictionId
        }, {
            $set: {
                "contradictionData": contradictionData
            }
        }, await autoValueContext(this.userId));
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'deleteContradiction': async function(contradictionId, projectId) {
        // Load the Project
        var thisProject = await Projects.findOneAsync({
            '_id': projectId
        });
        var oldVersion = thisProject;
        // Apply changes by updating the Project
        try {
            await updateProjectAsync(this.userId, {
                '_id': projectId
            }, {
                $pull: {
                    'contradictions': {
                        'id': contradictionId
                    }
                }
            }, {
                getAutoValues: false
            });
        } catch (error) {
            throw new Meteor.Error("method_error", error.reason);
        }
        console.log("Contradiction", contradictionId, "deleted from project", projectId, "successfully.");
        // Save the version of the changes in the Project
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        var differences = diff(oldVersion, newVersion);
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $push: {
                "versions": {
                    "number": thisProject.versionsCount + 1,
                    "diff": JSON.stringify(differences)
                }
            }
        });
        // Add the user to the list of users of the project
        var currentUser = await Meteor.userAsync();
        await updateProjectAsync(this.userId, {
            '_id': projectId
        }, {
            $addToSet: {
                "users": {
                    "id": currentUser._id,
                    "username": currentUser.username
                }
            }
        });
        // Delete contradiction in its own collection
        await Contradictions.removeAsync({
            '_id': contradictionId
        });
        // Update the stats
        await EditStats.insertAsync({
            'projectId': projectId,
            "value": 1,
            "date": new Date(),
        });
        await resampleStats(projectId);
    },
    'updateDiscussion': async function(roomId, discussionData) {
        // Get the project id from the roomId
        var projectId = roomId.split("-")[0];
        var writeOptions = await autoValueContext(this.userId);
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
            // Get the type of the element to which the discussion is attached
            var attachedFlow = await Flows.findOneAsync({
                '_id': attachedTo
            });
            var attachedContradiction = await Contradictions.findOneAsync({
                '_id': attachedTo
            });
            var attachedActivity = await Activities.findOneAsync({
                '_id': attachedTo
            });
            if (typeof attachedFlow !== "undefined") {
                attachedToDescription = "Flow: " + attachedFlow.flowData.title;
                icon = "fa fa-random";
            } else if (typeof attachedContradiction !== "undefined") {
                attachedToDescription = "Contradiction: " + attachedContradiction.contradictionData.title;
                icon = "fa fa-exclamation-triangle";
            } else if (typeof attachedActivity !== "undefined") {
                var thisActivityDiscussed = attachedActivity;
                attachedToDescription = "Activity #" + thisActivityDiscussed.activityData.number + ": " + thisActivityDiscussed.activityData.title;
                icon = "icomoon-activity";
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
            // Add the discussion id to contradictions, flows or activities
            // Contradictions
            var thisDocument = await Contradictions.findOneAsync({
                '_id': thisElement
            });
            if (typeof thisDocument !== "undefined") {
                // Update the data
                await Contradictions.updateAsync({
                    '_id': thisDocument
                }, {
                    $set: {
                        'contradictionData.discussion': thisDiscussion._id
                    }
                }, writeOptions);
            }
            // Flows
            var thisDocument = await Flows.findOneAsync({
                '_id': thisElement
            });
            if (typeof thisDocument !== "undefined") {
                // Update the data
                await Flows.updateAsync({
                    '_id': thisDocument
                }, {
                    $set: {
                        'flowData.discussion': thisDiscussion._id
                    }
                }, writeOptions);
            }
            // Activities
            var thisDocument = await Activities.findOneAsync({
                '_id': thisElement
            });
            if (typeof thisDocument !== "undefined") {
                // Update the data
                await Activities.updateAsync({
                    '_id': thisDocument
                }, {
                    $set: {
                        'activityData.discussion': thisDiscussion._id
                    }
                }, writeOptions);
            }
        }
    },
    'updateInvitedUsersToProject': async function(projectId, users) {
        var usersObjects = [];
        // Get the user id from the username
        for (let user in users) {
            usersObjects.push({
                "username": users[user],
                "userId": (await Meteor.users.findOneAsync({
                    "username": users[user]
                }))._id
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
