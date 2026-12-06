// What the product draws on the platform's project page
// (client/templates/projects/viz): its tabs (shown with the platform's,
// ordered by `order`), its main visualization, its column next to the
// description, its events and its subscriptions.
export const projectPage = {
    tabs: [{
        id: 'view-activities',
        title: 'View all the activities in this project',
        icon: 'icomoon-activity-negative',
        template: 'Activities',
        order: 10
    }, {
        id: 'view-locations',
        title: 'View locations of the activities',
        icon: 'fa fa-globe',
        template: 'VizLocations',
        order: 20
    }, {
        id: 'view-flows',
        title: 'View all the Flows in this project',
        icon: 'fa fa-random',
        template: 'Flows',
        order: 40
    }, {
        id: 'view-contradictions',
        title: 'View all the Contradictions in this project',
        icon: 'fa fa-exclamation-triangle',
        template: 'Contradictions',
        order: 50
    }],
    visualization: 'VizVisualization',
    info: 'ProjectCommunity',
    // The buttons of the activities in the visualization
    events: {
        'click .activity-button': function(event) {
            event.preventDefault();
            // Check the data embedded in the button
            item = event.currentTarget.outerHTML;
            dataActivityMode = $(item).attr("data-activity-mode");
            dataProcessId = $(item).attr("data-process-id");
            dataActivityId = $(item).attr("data-activity-id");
            if (dataActivityMode == "edit") {
                // Edit button
                Modal.show('Activity', function() {
                    return {
                        "project": thisProject._id,
                        "process": dataProcessId,
                        "activity": dataActivityId,
                        "mode": "edit"
                    }
                });
            } else if (dataActivityMode == "add") {
                // Add button
                Modal.show('Activity', function() {
                    return {
                        "project": thisProject._id,
                        "process": dataProcessId,
                        "activity": dataActivityId,
                        "mode": "add"
                    }
                });
            }
        },
        'click .discuss-button': function(event) {
            event.preventDefault();
            Modal.show('ActivityDiscuss');
        },
        'click .flows-button': function(event) {
            event.preventDefault();
            Modal.show('ActivityFlows');
        },
        'click .issues-button': function(event) {
            event.preventDefault();
            Modal.show('ActivityIssues');
        },
        'click .delete-button': function(event) {
            event.preventDefault();
            // Check the data embedded in the button
            item = event.currentTarget.outerHTML;
            dataActivityId = $(item).attr("data-activity-id");
            // If there's an activity id, delete it
            if (dataActivityId) {
                Modal.show('ActivityDelete', function(event) {
                    return {
                        "project": thisProject._id,
                        "activity": dataActivityId
                    }
                });
            }
        }
    },
    // The activity elements, for the contradictions in the visualization
    subscriptions: ['activityelements']
};
