// OpenMetaDesign product: what it adds to the platform's project methods
// (server/methods.js, through server/product.js)
import { Activities, ActivityElements, Flows, Contradictions } from './both.js';

// The product's fields of a new project (createProject)
export const initialProject = function() {
    return {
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
        "contradictions": []
    };
};

// The product's fields that editProjectField can change
export const editableProjectFields = ['community', 'designers'];

// Removes the product's own documents of a project (deleteProject)
export const removeProjectData = async function(projectId) {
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
};

// What a new discussion is attached to (updateDiscussion): the description
// and icon of the product's element with this id in this project, or
// undefined. (Only in this project: another project's element would show its
// title to the editors of this one.)
export const discussionTarget = async function(attachedTo, projectId) {
    var attachedToDescription = "";
    var icon = "";
    var selector = {
        '_id': attachedTo,
        'projectId': projectId
    };
    // Get the type of the element to which the discussion is attached
    var attachedFlow = await Flows.findOneAsync(selector);
    var attachedContradiction = await Contradictions.findOneAsync(selector);
    var attachedActivity = await Activities.findOneAsync(selector);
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
    }
    if (attachedToDescription) {
        return {
            description: attachedToDescription,
            icon: icon
        };
    }
};

// Records a discussion in the product's element of this project it is
// attached to (updateDiscussion, when the discussion already existed)
export const discussionAdded = async function(projectId, elementId, discussionId, writeOptions) {
    var targets = [
        [Contradictions, 'contradictionData.discussion'],
        [Flows, 'flowData.discussion'],
        [Activities, 'activityData.discussion']
    ];
    for (const [collection, field] of targets) {
        var selector = {
            '_id': elementId,
            'projectId': projectId
        };
        if (await collection.findOneAsync(selector)) {
            await collection.updateAsync(selector, {
                $set: {
                    [field]: discussionId
                }
            }, writeOptions);
        }
    }
};
