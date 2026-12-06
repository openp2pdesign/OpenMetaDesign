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
// and icon of the product's element with this id, or undefined
export const discussionTarget = async function(attachedTo) {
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
    }
    if (attachedToDescription) {
        return {
            description: attachedToDescription,
            icon: icon
        };
    }
};

// Records a discussion in the product's element it is attached to
// (updateDiscussion, only when the discussion already existed). Kept as it
// was: the updates select '_id': thisDocument (the whole document), so they
// match nothing.
export const discussionAdded = async function(thisElement, discussionId, writeOptions) {
    var thisDiscussion = {
        _id: discussionId
    };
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
};
