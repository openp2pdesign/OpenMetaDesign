// OpenMetaDesign product: the methods that edit activities, flows and
// contradictions, and geocode activities. Each one goes through the
// platform's editProject: the user is checked first, then the change is made
// (the project, and the product's own collections), then the version saved.
import { Settings, autoValueContext, editProject } from '/imports/platform/api.js';
import { Activities, ActivityElements, Flows, Contradictions } from './both.js';
const NodeGeocoder = require('node-geocoder');

// A function for getting the level of a contradiction between two activity
// elements of the project (an element of another project is refused: its
// title would show through the level)
var contradictionLevel = async function(projectId, firstNode, secondNode) {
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
            '_id': firstNode,
            'projectId': projectId
        })
        var secondActivityElement = await ActivityElements.findOneAsync({
            '_id': secondNode,
            'projectId': projectId
        })
        if (!firstActivityElement || !secondActivityElement) {
            throw new Meteor.Error('not-found', 'There is no such activity element in this project.');
        }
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

Meteor.methods({
    'addActivity': async function(projectId, processId, activityData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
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
                await update({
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
        }, {
            afterVersion: async (update) => {
                // Update activities count
                await update({}, {
                    $set: {
                        'activitiesCount': activityData.number
                    }
                });
            }
        });
    },
    'editActivity': async function(projectId, processId, activityId, activityData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            var thisProjectNewProcess = _.clone(thisProject);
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
                await update({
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
        }, {
            beforeStats: async () => {
                // Update activities collection
                await Activities.updateAsync({
                    '_id': activityId,
                    'projectId': projectId
                }, {
                    $set: {
                        'activityData': activityData
                    }
                }, await autoValueContext(this.userId));
                // Update activity elements collection
                for (let element in activityData) {
                    if (element == "subject" || element == "object" || element == "outcome" || element == "tools" || element == "rules" || element == "roles" || element == "community") {
                        await ActivityElements.updateAsync({
                            "_id": activityData[element].id,
                            "activityId": activityId,
                            "projectId": projectId
                        }, {
                            $set: {
                                'activityElementData': activityData[element]
                            }
                        });
                    }
                }
            }
        });
    },
    'editActivityNewProcess': async function(projectId, oldProcessId, newProcessId, activityId, activityData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            var thisProjectNewProcess = _.clone(thisProject);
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
                await update({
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
                await update({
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
        }, {
            beforeStats: async () => {
                // Update activities collection
                await Activities.updateAsync({
                    '_id': activityId,
                    'projectId': projectId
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
                            "_id": activityData[element].id,
                            "activityId": activityId,
                            "projectId": projectId
                        }, {
                            $set: {
                                "processId": newProcessId,
                                'activityElementData': activityData[element]
                            }
                        });
                    }
                }
            }
        });
    },
    'editActivityLocation': async function(projectId, processId, activityId, activityLocationData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            var thisProjectNewProcess = _.clone(thisProject);
            // Get all the data of the activity
            var activityData = (await Activities.findOneAsync({
                '_id': activityId,
                'projectId': projectId
            })).activityData;
            // Geocode the coordinates, add them
            var activityAddress = activityLocationData.street + " " + activityLocationData.number + " " + activityLocationData.postalcode + " " + activityLocationData.city + " " + activityLocationData.country;
            // The Google Maps API key, set by an admin on the Admin page:
            // without it Google refuses every request (REQUEST_DENIED), so
            // stop here with an error the client gets (nothing is saved)
            var onlySettingsDoc = await Settings.findOneAsync();
            var apiKey = onlySettingsDoc && onlySettingsDoc.GoogleMapsAPIkey;
            if (!apiKey) {
                throw new Meteor.Error('geocoding-no-key', 'Geocoding needs a Google Maps API key: an admin can set it on the Admin page.');
            }
            var geo = NodeGeocoder({
                provider: "google",
                apiKey: apiKey
            });
            // Geocode request: a refused request or an address with no
            // result is an error for the client, not an exception
            var result;
            try {
                result = await geo.geocode(activityAddress);
            } catch (error) {
                throw new Meteor.Error('geocoding-failed', 'The address could not be geocoded: ' + error.message);
            }
            if (!result || !result.length) {
                throw new Meteor.Error('geocoding-not-found', 'No place was found for this address.');
            }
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
                await update({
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
        }, {
            beforeStats: async () => {
                // Update activities collection
                await Activities.updateAsync({
                    '_id': activityId,
                    'projectId': projectId
                }, {
                    $set: {
                        'activityData.location': activityLocationData
                    }
                }, await autoValueContext(this.userId));
            }
        });
    },
    'deleteActivity': async function(projectId, processId, activityId) {
        // The flows and contradictions to remove, found in the change below
        var flowIds, contradictionIds;
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Update the whole document with an updated process
            var thisProcess = "";
            thisProcess = _.find(thisProject.processes, function(obj) {
                return obj.id === processId;
            });
            var thisActivity = _.find(thisProcess.activities, function(obj) {
                return obj.id === activityId;
            });
            var thisNewActivities = thisProcess.activities.filter(function(obj) {
                return obj.id !== activityId;
            });
            // The flows connected to the activity (they join activities), and
            // the contradictions connected to it (they join activity elements:
            // subject, object...)
            var elementIds = [];
            if (thisActivity) {
                for (let element of ["subject", "object", "outcome", "tools", "rules", "roles", "community"]) {
                    if (thisActivity[element] && thisActivity[element].id) {
                        elementIds.push(thisActivity[element].id);
                    }
                }
            }
            flowIds = (thisProject.flows || []).filter(function(flow) {
                return flow.firstNode === activityId || flow.secondNode === activityId;
            }).map(function(flow) {
                return flow.id;
            });
            contradictionIds = (thisProject.contradictions || []).filter(function(contradiction) {
                return elementIds.includes(contradiction.firstNode) || elementIds.includes(contradiction.secondNode) ||
                    contradiction.firstNode === activityId || contradiction.secondNode === activityId;
            }).map(function(contradiction) {
                return contradiction.id;
            });
            // Apply changes by updating the whole Project: the activity, its
            // flows and its contradictions go in one update (one version)
            try {
                await update({
                    'processes.id': processId
                }, {
                    $set: {
                        'processes.$.activities': thisNewActivities
                    },
                    $pull: {
                        'flows': {
                            'id': {
                                $in: flowIds
                            }
                        },
                        'contradictions': {
                            'id': {
                                $in: contradictionIds
                            }
                        }
                    }
                });
            } catch (error) {
                throw new Meteor.Error("method_error", error.reason);
            }
            console.log("Activity", activityId, "deleted from process", processId, "of project", projectId, "with", flowIds.length, "flows and", contradictionIds.length, "contradictions successfully.");
        }, {
            beforeStats: async () => {
                // Delete the activity, its activity elements, flows and
                // contradictions in their own collections
                await Activities.removeAsync({
                    '_id': activityId,
                    'projectId': projectId
                });
                await ActivityElements.removeAsync({
                    "activityId": activityId,
                    "projectId": projectId
                });
                await Flows.removeAsync({
                    '_id': {
                        $in: flowIds
                    },
                    'projectId': projectId
                });
                await Contradictions.removeAsync({
                    '_id': {
                        $in: contradictionIds
                    },
                    'projectId': projectId
                });
            }
        });
    },
    'deleteActivityButNotFlowsContradictions': async function(projectId, processId, activityId) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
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
                await update({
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
        }, {
            beforeStats: async () => {
                // Delete activities and activity elements
                await Activities.removeAsync({
                    '_id': activityId,
                    'projectId': projectId
                });
                await ActivityElements.removeAsync({
                    "activityId": activityId,
                    "projectId": projectId
                });
            }
        });
    },
    'addFlow': async function(projectId, flowData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Add a flow, and add its _id to the project
            var newFlowId = await Flows.insertAsync({
                'projectId': projectId,
                'flowData': flowData,
            }, await autoValueContext(this.userId));
            flowData.id = newFlowId;
            // Apply changes by updating the Project
            try {
                await update({}, {
                    $push: {
                        'flows': flowData
                    }
                });
            } catch (error) {
                throw new Meteor.Error("method_error", error.reason);
            }
            console.log("Flow", flowData.id, "added to project", projectId, "successfully.");
        });
    },
    'updateFlow': async function(projectId, flowId, flowData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Apply changes by updating the Project
            try {
                await update({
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
        }, {
            beforeStats: async () => {
                // Update flow in its own collection
                await Flows.updateAsync({
                    'projectId': projectId,
                    '_id': flowId
                }, {
                    $set: {
                        "flowData": flowData
                    }
                }, await autoValueContext(this.userId));
            }
        });
    },
    'deleteFlow': async function(flowId, projectId) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Apply changes by updating the Project
            try {
                await update({}, {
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
        }, {
            beforeStats: async () => {
                // Delete flow in its own collection
                await Flows.removeAsync({
                    '_id': flowId,
                    'projectId': projectId
                });
            }
        });
    },
    'addContradiction': async function(projectId, contradictionData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Add the level
            contradictionData.level = await contradictionLevel(projectId, contradictionData.firstNode, contradictionData.secondNode);
            // Add a contradiction, and add its _id to the project
            var newContradictionId = await Contradictions.insertAsync({
                "projectId": projectId,
                "contradictionData": contradictionData,
            }, await autoValueContext(this.userId));
            contradictionData.id = newContradictionId;
            // Apply changes by updating the Project
            try {
                await update({}, {
                    $push: {
                        "contradictions": contradictionData
                    }
                });
            } catch (error) {
                throw new Meteor.Error("method_error", error.reason);
            }
            console.log("Contradiction", contradictionData.id, "added to project", projectId, "successfully.");
        });
    },
    'updateContradiction': async function(projectId, contradictionId, contradictionData) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Add the level
            contradictionData.level = await contradictionLevel(projectId, contradictionData.firstNode, contradictionData.secondNode);
            // Apply changes by updating the Project
            try {
                await update({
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
        }, {
            beforeStats: async () => {
                // Update contradiction in its own collection
                await Contradictions.updateAsync({
                    'projectId': projectId,
                    '_id': contradictionId
                }, {
                    $set: {
                        "contradictionData": contradictionData
                    }
                }, await autoValueContext(this.userId));
            }
        });
    },
    'deleteContradiction': async function(contradictionId, projectId) {
        // editProject: checks the user, makes the change below, then saves the new version, user, stats (and this method's own writes in between)
        await editProject(this.userId, projectId, async (thisProject, update) => {
            // Apply changes by updating the Project
            try {
                await update({}, {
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
        }, {
            beforeStats: async () => {
                // Delete contradiction in its own collection
                await Contradictions.removeAsync({
                    '_id': contradictionId,
                    'projectId': projectId
                });
            }
        });
    }
});
