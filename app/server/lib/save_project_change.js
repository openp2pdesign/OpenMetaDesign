// What every project method does after it changes a project: the project's
// version history, its list of users and its edit statistics.
import moment from 'moment';
import { Projects } from '../../lib/collections/projects.js';
import { ProjectStats } from '../../lib/collections/projectstats.js';
import { EditStats } from '../../lib/collections/editstats.js';
import { CommentStats } from '../../lib/collections/commentstats.js';
import { updateProjectAsync } from './auto_value_context.js';
const diff = require('deep-diff');

// A function that resample stats
export const resampleStats = async function(projectId) {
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
};

// Pushes a version numbered versions.length + 1 and sets versionsCount to
// the new length, in one update that only applies if the project still has
// that many versions: if another edit pushed one in the meantime, nothing is
// written and it tries again with the new length. So two edits at the same
// time never get the same number.
const pushVersion = async function(userId, projectId, versionDiff) {
    for (let attempt = 0; attempt < 20; attempt++) {
        var project = await Projects.findOneAsync({
            '_id': projectId
        }, {
            fields: {
                'versions.number': 1
            }
        });
        if (!project) {
            throw new Meteor.Error('not-found', 'There is no such project.');
        }
        var length = project.versions.length;
        var updated = await updateProjectAsync(userId, {
            '_id': projectId,
            'versions': {
                $size: length
            }
        }, {
            $push: {
                "versions": {
                    "number": length + 1,
                    "diff": versionDiff
                }
            }
        }, {}, length + 1);
        if (updated) {
            return length + 1;
        }
    }
    throw new Meteor.Error('version-conflict', 'The project is being changed by others: try again.');
};

// Records a change to a project, after the method has written it:
// 1. pushes a new version to versions[], with the deep-diff between oldDoc
//    and the project as it is now, numbered versions.length + 1 (so numbers
//    go 1, 2, 3... and versionsCount is versions.length; see pushVersion)
// 2. adds the user to users[]
// 3. counts one edit in EditStats and resamples the project's stats.
// Some methods write their own documents between these steps: afterVersion
// runs between 1 and 2, beforeStats between 2 and 3, so that the writes
// happen in the order they always have.
// versionDiff (optional): the version's diff, already computed (createProject's
// first version), instead of the one between oldDoc and the project.
export const saveProjectChange = async function({ projectId, oldDoc, userId, afterVersion, beforeStats, versionDiff }) {
    // Save the version of the changes in the Project
    if (versionDiff === undefined) {
        var newVersion = await Projects.findOneAsync({
            '_id': projectId
        });
        versionDiff = JSON.stringify(diff(oldDoc, newVersion));
    }
    await pushVersion(userId, projectId, versionDiff);
    if (afterVersion) {
        await afterVersion();
    }
    // Add the user to the list of users of the project (the user of the
    // method being run, as before: the same user as userId)
    var currentUser = await Meteor.userAsync();
    await updateProjectAsync(userId, {
        '_id': projectId
    }, {
        $addToSet: {
            "users": {
                "id": currentUser._id,
                "username": currentUser.username
            }
        }
    });
    if (beforeStats) {
        await beforeStats();
    }
    // Update the stats
    await EditStats.insertAsync({
        'projectId': projectId,
        "value": 1,
        "date": new Date(),
    });
    await resampleStats(projectId);
};
